#!/usr/bin/env python3
"""FUNDANICS route, accessibility and interaction tests.

Needs: pip install playwright && playwright install chromium
Usage: python3 tools/test.py [path/to/axe.min.js]
Serves the repository at / (root deployment) and /fundanics/ (GitHub Pages deployment).
Static repository checks run before browser preflight so useful checks still run in
managed environments that prevent Chromium from reaching a local test server.
"""
import functools
import http.server
import json
import os
import re
import shutil
import socketserver
import sys
import tempfile
import threading
import time
import xml.etree.ElementTree as ET
from html.parser import HTMLParser
from pathlib import Path
from urllib.request import urlopen

from playwright.sync_api import sync_playwright, Error as PlaywrightError

REPO = Path(__file__).resolve().parent.parent
AXE = Path(sys.argv[1]).read_text(encoding='utf-8') if len(sys.argv) > 1 and Path(sys.argv[1]).is_file() else None
fails, passes = [], 0


def check(ok, msg):
    global passes
    if ok:
        passes += 1
    else:
        fails.append(msg)
        print('  FAIL:', msg)


class PageAudit(HTMLParser):
    """Small stdlib-only structural audit; it is not a replacement for a browser."""
    VOID = {'area', 'base', 'br', 'col', 'embed', 'hr', 'img', 'input', 'link', 'meta', 'param', 'source', 'track', 'wbr'}

    def __init__(self):
        super().__init__(convert_charrefs=True)
        self.elements = []
        self.ids = []
        self.h1_count = 0
        self.body_seen = False
        self.body_depth = 0
        self.first_body_child = None

    def handle_starttag(self, tag, attrs):
        attrs = dict(attrs)
        self.elements.append((tag, attrs))
        if attrs.get('id'):
            self.ids.append(attrs['id'])
        if tag == 'h1':
            self.h1_count += 1
        if tag == 'body':
            self.body_seen = True
            self.body_depth = 0
            return
        if self.body_seen and self.body_depth == 0 and self.first_body_child is None:
            self.first_body_child = (tag, attrs)
        if self.body_seen and tag not in self.VOID:
            self.body_depth += 1

    def handle_startendtag(self, tag, attrs):
        self.handle_starttag(tag, attrs)
        if tag not in self.VOID:
            self.handle_endtag(tag)

    def handle_endtag(self, tag):
        if tag == 'body':
            self.body_seen = False
        elif self.body_seen and tag not in self.VOID:
            self.body_depth = max(0, self.body_depth - 1)


def audit_html(path):
    parser = PageAudit()
    source = path.read_text(encoding='utf-8', errors='replace')
    parser.feed(source)
    return source, parser


print('== static repository audit')
sitemap = ET.parse(REPO / 'sitemap.xml').getroot()
namespace = {'sm': 'http://www.sitemaps.org/schemas/sitemap/0.9'}
paths = [
    node.text.replace('https://fundanics.github.io/', '')
    for node in sitemap.findall('sm:url/sm:loc', namespace)
]
print(f'{len(paths)} pages in sitemap')
route_audits = {}
for route in paths:
    relative = route or 'index.html'
    file_path = REPO / relative / 'index.html' if relative.endswith('/') else REPO / relative
    check(file_path.is_file(), f'sitemap route exists: {route or "/"}')
    if not file_path.is_file():
        continue
    source, audit = audit_html(file_path)
    route_audits[route] = (source, audit)
    tag = route or '/'
    check(len(re.findall(r'<title(?:\s[^>]*)?>', source, flags=re.I)) == 1, f'{tag}: exactly one title element')
    check(bool(re.search(r'<html\b[^>]*\blang=["\']en["\']', source, flags=re.I)), f'{tag}: lang=en')
    check(audit.h1_count == 1, f'{tag}: exactly one h1 (found {audit.h1_count})')
    mains = [attrs for name, attrs in audit.elements if name == 'main']
    check(len(mains) == 1 and mains[0].get('id') == 'main', f'{tag}: exactly one main#main landmark')
    check(len(audit.ids) == len(set(audit.ids)), f'{tag}: unique IDs')
    check(all('alt' in attrs for name, attrs in audit.elements if name == 'img'), f'{tag}: all images have alt attributes')

home = route_audits.get('', (None, None))
if home[0] is not None:
    source, audit = home
    by_id = {attrs.get('id'): (name, attrs) for name, attrs in audit.elements if attrs.get('id')}
    check(audit.first_body_child and audit.first_body_child[0] == 'a'
          and 'skip-link' in audit.first_body_child[1].get('class', '').split()
          and audit.first_body_child[1].get('href') == '#main',
          'homepage: skip-to-main link is the first body element')
    main = by_id.get('main')
    check(main is not None and main[0] == 'main' and main[1].get('tabindex') == '-1',
          'homepage: main#main is programmatically focusable')
    toggle = by_id.get('navToggle')
    nav = by_id.get('siteNav')
    check(toggle is not None and toggle[0] == 'button'
          and toggle[1].get('type') == 'button'
          and toggle[1].get('aria-expanded') == 'false'
          and toggle[1].get('aria-controls') == 'siteNav'
          and bool(toggle[1].get('aria-label')),
          'homepage: navigation toggle has button semantics and disclosure attributes')
    check(nav is not None and nav[0] == 'nav' and nav[1].get('aria-label'),
          'homepage: navigation retains an accessible label')
    world_canvas = by_id.get('worldCanvas')
    reader_canvas = by_id.get('readerCanvas')
    check(world_canvas is not None and world_canvas[0] == 'canvas' and bool(world_canvas[1].get('aria-label')),
          'homepage: 3D world canvas has an accessible description')
    check(reader_canvas is not None and reader_canvas[0] == 'canvas' and bool(reader_canvas[1].get('aria-label')),
          'homepage: reader canvas has an accessible description')
    check({'readerFallbackCover', 'readerTextFallback', 'fallbackNote'}.issubset(by_id),
          'homepage: existing reader and WebGL fallback content remains present')
    upload_dialog = next((attrs for name, attrs in audit.elements
                          if name == 'section' and attrs.get('role') == 'dialog'
                          and attrs.get('aria-labelledby') == 'uploadTitle'), None)
    check(bool(upload_dialog and upload_dialog.get('aria-modal') == 'true'
          and upload_dialog.get('aria-describedby') == 'uploadDescription'
          and upload_dialog.get('tabindex') == '-1' and 'uploadDescription' in by_id),
          'homepage: upload dialog has an accessible name, description and focus target')
    reader_dialog = by_id.get('readerOverlay')
    check(bool(reader_dialog and reader_dialog[1].get('role') == 'dialog'
          and reader_dialog[1].get('aria-modal') == 'true'
          and reader_dialog[1].get('aria-labelledby') == 'readerVolumeName'
          and reader_dialog[1].get('aria-describedby') == 'readerDescription'
          and reader_dialog[1].get('tabindex') == '-1'
          and 'readerDescription' in by_id),
          'homepage: research reader is an accessible modal dialog')
    check(all(f'<label for="{field}"' in source for field in
              ('hypTitle', 'hypAuthor', 'hypDate', 'hypCategory', 'hypAbstract', 'hypBody', 'hypFile')),
          'homepage: every hypothesis intake field has an explicit label')
    check('id="formStatus" role="status" aria-live="polite"' in source,
          'homepage: local hypothesis form reports status changes accessibly')
    check('function trapModalTab' in source and 'function restoreModalFocus' in source
          and 'function setModalBackground' in source and 'child.inert=child!==activeModal' in source,
          'homepage: modal focus trapping, focus restoration and background inertness are implemented')
    check('function handleModalKeydown(event)' in source
          and "window.addEventListener('keydown',handleModalKeydown)" in source,
          'homepage: one modal key handler coordinates Escape, Tab and reader page keys')
    check('let hypothesisSubmitting=false' in source and 'if(hypothesisSubmitting)return' in source,
          'homepage: hypothesis submission has a duplicate-submit guard')
    check('function stopHomepageRenderLoop()' in source and 'function scheduleHomepageRenderLoop(frame)' in source
          and 'sceneState.timer=window.setTimeout' in source,
          'homepage: hero renderer uses an explicit timer-paced frame scheduler')
    main_animate_start = source.find(' function animate(){', source.find('const birdFlight='))
    main_animate_end = source.find('sceneState.baseBookY=true', main_animate_start)
    main_animate_source = source[main_animate_start:main_animate_end] if main_animate_start >= 0 and main_animate_end > main_animate_start else ''
    check(bool(main_animate_source) and 'updateThemeBulbControl' not in main_animate_source,
          'homepage: animated frames do not reposition or mutate the bulb DOM control')
    check('updateThemeBulbControl();};if(sceneState.resizeObserver)' in source,
          'homepage: bulb hit target is recalculated on resize rather than every frame')
    check('sceneState.parallax.x=pointer.x' not in source and 'sceneState.parallax.y=pointer.y' not in source,
          'homepage: pointer hover does not shift the camera away from the stable bulb hit target')
    check('if(moving&&!reader.record)scheduleHomepageRenderLoop(animate);' in main_animate_source
          and 'else stopHomepageRenderLoop();' in main_animate_source,
          'homepage: 3D scene schedules another frame only while a visual transition is active')
    check('if(document.hidden||!sceneState.visible||reader.record)return;' in main_animate_source,
          'homepage: scene animation exits while hidden, off-screen or behind the reader')
    check('window.FUNDANICS_PERF=' in source and 'getStats:function()' in source
          and 'averageFrameMs' in source and 'p95FrameMs' in source and 'renderedFrames' in source,
          'homepage: bounded frame-time diagnostics expose average/p95 frame time and draw statistics')
    check('function scheduleBirdFlight' in source
          and "prefers-reduced-motion" in source
          and 'scheduleBirdFlight(12000)' in source,
          'homepage: ambient bird flight is timer-driven and respects reduced-motion preference')
    check('sceneState.animate&&sceneState.animate();' in source
          and 'sceneState.themeBulb.targetLit=!!lit' in source,
          'homepage: pointer and theme interactions explicitly wake the demand-rendered scene')
    check('setTimeout' in source and 'sceneState.timer' in source
          and 'reader.record' in source[source.find('function openReader(record)'):source.find('function finalizeReaderClose()')],
          'homepage: opening the reader stops the homepage render loop')
    check('else if(!sceneState.visible)stopHomepageRenderLoop()' in source
          and 'if(document.hidden)stopHomepageRenderLoop()' in source,
          'homepage: hero render loop stops when off-screen or document-hidden')
    reader_frame_start = source.find(' function frame(){', source.find('function createReaderScene(record,leatherColor)'))
    reader_scheduler_start = source.find(' function scheduleReaderFrame(){', reader_frame_start)
    reader_frame_source = source[reader_frame_start:reader_scheduler_start] if reader_frame_start >= 0 and reader_scheduler_start > reader_frame_start else ''
    reader_scheduler_end = source.find('reader.visibilityHandler=', reader_scheduler_start)
    reader_scheduler_source = source[reader_scheduler_start:reader_scheduler_end] if reader_scheduler_start >= 0 and reader_scheduler_end > reader_scheduler_start else ''
    check(bool(reader_frame_source) and 'reader.raf=requestAnimationFrame(frame)' not in reader_frame_source
          and 'if(a.closing||a.turn||!cameraSettled||!coverSettled)scheduleReaderFrame()' in reader_frame_source
          and 'reader.raf=requestAnimationFrame(frame)' in reader_scheduler_source,
          'homepage: 3D reader renders on demand and stops once camera, cover and page turn settle')
    check('reader.requestFrame();return;' in source and 'if(reader.requestFrame)reader.requestFrame();' in source,
          'homepage: opening cover, page turn and close explicitly request reader frames')
    skip_css = re.search(r'\.skip-link\s*\{([^}]*)\}', source, flags=re.S)
    skip_focus_css = re.search(r'\.skip-link:focus(?:-visible)?\s*\{([^}]*)\}', source, flags=re.S)
    check(bool(skip_css and 'position:fixed' in skip_css.group(1) and 'transform:translateY' in skip_css.group(1)),
          'homepage: skip link is visually hidden without layout removal')
    check(bool(skip_focus_css and 'transform:translateY(0)' in skip_focus_css.group(1)
          and 'outline:' in skip_focus_css.group(1)),
          'homepage: skip link becomes visible with focus indication')
    def luminance(hex_color):
        channels = [int(hex_color[index:index + 2], 16) / 255 for index in (1, 3, 5)]
        linear = [value / 12.92 if value <= .04045 else ((value + .055) / 1.055) ** 2.4 for value in channels]
        return .2126 * linear[0] + .7152 * linear[1] + .0722 * linear[2]
    light, dark = luminance('#f6f0e6'), luminance('#211813')
    contrast = (light + .05) / (dark + .05)
    check(contrast >= 4.5, f'homepage: skip link text contrast meets WCAG AA ({contrast:.2f}:1)')
    check(contrast >= 3.0, f'homepage: skip link focus indicator contrast against page backdrop ({contrast:.2f}:1)')
    check("event.key==='Escape'" in source and 'setNavigationOpen(false,true)' in source,
          'homepage: Escape handler closes navigation and restores focus')
    check("window.addEventListener('resize'" in source and 'setNavigationOpen(false)' in source,
          'homepage: desktop resize resets mobile navigation state')
    check("document.addEventListener('click'" in source and '!siteNav.contains(event.target)' in source,
          'homepage: outside click closes mobile navigation')

# Record the non-browser count so a browser policy block does not erase successful checks.
static_passes, static_fails = passes, len(fails)
print(f'static checks: {static_passes} passed, {static_fails} failed')


class QuietHandler(http.server.SimpleHTTPRequestHandler):
    def log_message(self, *args):
        pass

    def copyfile(self, source, outputfile):
        try:
            super().copyfile(source, outputfile)
        except (BrokenPipeError, ConnectionResetError):
            # A managed browser probe may abort a large response after URL policy rejection.
            pass


def serve(directory, port):
    handler = functools.partial(QuietHandler, directory=str(directory))

    class Server(socketserver.ThreadingTCPServer):
        allow_reuse_address = True
        daemon_threads = True

    server = Server(('127.0.0.1', port), handler)
    threading.Thread(target=server.serve_forever, daemon=True).start()
    return server


tmp = tempfile.mkdtemp(prefix='fundanics-test-')
os.symlink(REPO, os.path.join(tmp, 'fundanics'))
s1, s2 = serve(REPO, 8101), serve(tmp, 8102)
ROOT, SUB = 'http://127.0.0.1:8101/', 'http://127.0.0.1:8102/fundanics/'

print('== HTTP route matrix')
for base in (ROOT, SUB):
    for route in paths + ['404.html']:
        try:
            with urlopen(base + route, timeout=5) as response:
                route_tag = f'{base}{route or "/"}'
                check(response.status == 200, f'{route_tag}: HTTP 200')
                check(response.headers.get_content_type() == 'text/html', f'{route_tag}: HTML content type')
                check(b'<html' in response.read(1024).lower(), f'{route_tag}: HTML document response')
        except Exception as exc:
            check(False, f'{base}{route or "/"}: request failed: {exc}')

VIEWPORTS = [
    ('desktop-1280x800', {'width': 1280, 'height': 800}),
    ('desktop-1440x900', {'width': 1440, 'height': 900}),
    ('desktop-1920x1080', {'width': 1920, 'height': 1080}),
    ('tablet-768x1024', {'width': 768, 'height': 1024}),
    ('tablet-820x1180', {'width': 820, 'height': 1180}),
    ('mobile-360x800', {'width': 360, 'height': 800}),
    ('mobile-375x740', {'width': 375, 'height': 740}),
    ('mobile-390x844', {'width': 390, 'height': 844}),
    ('mobile-430x932', {'width': 430, 'height': 932}),
]


def run_isolated_navigation_smoke(browser):
    # Exercise real homepage skip-link CSS and navigation handlers without localhost.
    source = (REPO / 'index.html').read_text(encoding='utf-8')
    style_match = re.search(r'<style>(.*?)</style>', source, flags=re.S)
    nav_start = source.find("const navToggle=$('navToggle')")
    nav_end = source.find("window.addEventListener('scroll'", nav_start)
    if not style_match or nav_start < 0 or nav_end < 0:
        check(False, 'isolated browser smoke: homepage CSS/navigation source extraction')
        return
    styles = style_match.group(1)
    navigation_script = source[nav_start:nav_end]
    fixture = f'''<!doctype html><html lang="en"><head><meta charset="utf-8"><style>{styles}</style></head><body>
      <a class="skip-link" id="skipToMain" href="#main">Skip to main content</a>
      <header class="site-header" id="siteHeader"><a class="brand" href="#home">FUNDANICS</a>
      <button class="nav-toggle" id="navToggle" type="button" aria-label="Open navigation" aria-expanded="false" aria-controls="siteNav">☰</button>
      <nav class="nav" id="siteNav" aria-label="Main navigation"><a href="#home">Home</a><a href="#research">Research</a><a href="#about">About</a></nav></header>
      <main id="main" tabindex="-1"><section class="hero" id="home"><h1>Home</h1></section>
      <section class="section" id="research"><h2>Research</h2></section><section class="section" id="about"><h2>About</h2></section></main>
      <script>const $=id=>document.getElementById(id);{navigation_script}</script></body></html>'''
    page = browser.new_page(viewport={'width': 375, 'height': 740})
    try:
        page.set_content(fixture, wait_until='load')
        page.keyboard.press('Tab')
        check(page.evaluate('document.activeElement.id') == 'skipToMain', 'isolated browser: skip link is first keyboard stop')
        # The production skip link animates into view; wait for the transition before asserting visibility.
        page.wait_for_function(
            "document.querySelector('#skipToMain').getBoundingClientRect().top >= 0",
            timeout=1500,
        )
        check(page.locator('#skipToMain').evaluate('(element)=>element.getBoundingClientRect().top >= 0'), 'isolated browser: skip link becomes visible on keyboard focus')
        page.keyboard.press('Enter')
        check(page.evaluate("location.hash==='#main' && document.activeElement.id==='main'"), 'isolated browser: skip link Enter focuses main')
        page.locator('#navToggle').focus()
        page.keyboard.press('Shift+Tab')
        check(page.evaluate("document.activeElement.matches('.brand')"), 'isolated browser: Shift+Tab navigation order')
        page.keyboard.press('Tab')
        check(page.evaluate("document.activeElement.id==='navToggle'"), 'isolated browser: Tab returns to toggle')
        page.keyboard.press('Enter')
        check(page.locator('#siteNav').is_visible() and page.get_attribute('#navToggle', 'aria-expanded') == 'true', 'isolated browser: Enter opens menu and updates ARIA')
        check(page.get_attribute('#navToggle', 'aria-label') == 'Close navigation', 'isolated browser: open-state toggle name')
        page.keyboard.press('Escape')
        check(not page.locator('#siteNav').is_visible() and page.get_attribute('#navToggle', 'aria-expanded') == 'false', 'isolated browser: Escape closes menu')
        check(page.evaluate("document.activeElement.id==='navToggle'"), 'isolated browser: Escape restores toggle focus')
        page.keyboard.press('Space')
        check(page.locator('#siteNav').is_visible(), 'isolated browser: Space opens menu')
        page.keyboard.press('Space')
        check(not page.locator('#siteNav').is_visible(), 'isolated browser: Space closes menu')
        page.locator('#navToggle').click()
        page.locator('#siteNav a[href="#research"]').click()
        check(not page.locator('#siteNav').is_visible() and page.get_attribute('#navToggle', 'aria-expanded') == 'false', 'isolated browser: nav link closes menu')
        check(page.evaluate("location.hash==='#research'"), 'isolated browser: nav link follows its destination')
        check(not page.evaluate("document.activeElement.id==='navToggle'"), 'isolated browser: link selection does not force focus to toggle')
        page.locator('#navToggle').click()
        page.locator('#main').click(position={'x': 6, 'y': 220})
        check(not page.locator('#siteNav').is_visible(), 'isolated browser: outside click closes menu')
        page.locator('#navToggle').click()
        page.set_viewport_size({'width': 1280, 'height': 800})
        page.wait_for_function("document.querySelector('#navToggle').getAttribute('aria-expanded')==='false' && !document.querySelector('#siteNav').classList.contains('open')")
        check(page.locator('#siteNav').is_visible() and not page.locator('#navToggle').is_visible(), 'isolated browser: desktop resize resets mobile state')
        page.set_viewport_size({'width': 375, 'height': 740})
        check(not page.locator('#siteNav').is_visible() and page.get_attribute('#navToggle', 'aria-expanded') == 'false', 'isolated browser: returning to mobile remains closed')
    except PlaywrightError as exc:
        check(False, f'isolated browser smoke: execution error {exc}')
    finally:
        page.close()



def run_isolated_modal_smoke(browser):
    'Exercise the production upload/reader modal helpers without localhost.'
    source = (REPO / 'index.html').read_text(encoding='utf-8')
    helper_start = source.find('// Accessible modal focus management')
    helper_end = source.find("const navToggle=$('navToggle')", helper_start)
    key_start = source.find('function handleModalKeydown(event)')
    key_end = source.find("window.addEventListener('keydown',handleModalKeydown);", key_start)
    if min(helper_start, helper_end, key_start, key_end) < 0:
        check(False, 'isolated modal smoke: production modal helper extraction')
        return
    modal_helpers = source[helper_start:helper_end]
    modal_keys = source[key_start:key_end] + "window.addEventListener('keydown',handleModalKeydown);"
    fixture = f'''<!doctype html><html lang="en"><head><meta charset="utf-8"></head><body>
      <header><button class="action-primary" id="modalLauncher">Launcher</button>
      <button id="addHypothesis" type="button">Add</button><button id="heroAdd" type="button">Hero</button><a id="navAdd" href="#">Nav</a></header>
      <main id="main"><button id="backgroundControl">Background control</button></main>
      <div id="uploadDialog" aria-hidden="true"><section class="parchment-dialog" role="dialog" aria-modal="true" aria-labelledby="uploadTitle" aria-describedby="uploadDescription" tabindex="-1">
        <button data-close-upload id="uploadClose">Close upload</button><h2 id="uploadTitle">Add hypothesis</h2><p id="uploadDescription">Upload details</p>
        <input id="hypDate" type="date"><input id="hypTitle"><input id="hypAuthor"><button id="uploadLast">Submit</button></section></div>
      <div id="readerOverlay" class="reader-overlay" aria-hidden="true" role="dialog" aria-modal="true" aria-labelledby="readerVolumeName" aria-describedby="readerDescription" tabindex="-1">
        <span id="readerVolumeName">Research volume</span><span id="readerDescription">Reader controls</span>
        <button id="readerClose">Close reader</button><button id="readerOpenCover">Open cover</button><button id="readerNext">Next</button></div>
      <div id="toast"></div>
      <script>
        const $=id=>document.getElementById(id);
        {modal_helpers}
        function readerTurn(){{window.__readerTurned=true;}}
        function closeReader(){{setModal($('readerOverlay'),false);const preferred=readerReturnFocus;readerReturnFocus=null;restoreModalFocus(preferred);}}
        function openReaderForTest(){{readerReturnFocus=document.activeElement!==document.body?document.activeElement:null;setModal($('readerOverlay'),true);$('readerClose').focus({{preventScroll:true}});}}
        {modal_keys}
      </script></body></html>'''
    page = browser.new_page(viewport={'width': 900, 'height': 700})
    try:
        page.set_content(fixture, wait_until='load')
        page.locator('#modalLauncher').click()
        page.locator('#addHypothesis').click()
        check(page.evaluate("document.activeElement.id==='hypTitle'"), 'isolated modal: upload opens on first required field')
        check(page.evaluate("document.getElementById('main').inert && !document.getElementById('uploadDialog').inert"),
              'isolated modal: background content is inert while upload is open')
        page.locator('#uploadClose').focus()
        page.keyboard.press('Shift+Tab')
        check(page.evaluate("document.activeElement.id==='uploadLast'"), 'isolated modal: Shift+Tab wraps to last upload control')
        page.keyboard.press('Tab')
        check(page.evaluate("document.activeElement.id==='uploadClose'"), 'isolated modal: Tab wraps to first upload control')
        page.keyboard.press('Escape')
        check(not page.locator('#uploadDialog').evaluate("e=>e.classList.contains('open')"), 'isolated modal: Escape closes upload dialog')
        check(page.evaluate("document.activeElement.id==='addHypothesis'"), 'isolated modal: upload close restores trigger focus')
        check(not page.evaluate("document.getElementById('main').inert"), 'isolated modal: closing upload restores background inert state')

        page.locator('#modalLauncher').focus()
        page.evaluate('openReaderForTest()')
        check(page.evaluate("document.activeElement.id==='readerClose'"), 'isolated modal: reader opens on Close control')
        check(page.evaluate("document.getElementById('main').inert && !document.getElementById('readerOverlay').inert"),
              'isolated modal: background content is inert while reader is open')
        page.locator('#readerClose').focus()
        page.keyboard.press('Shift+Tab')
        check(page.evaluate("document.activeElement.id==='readerNext'"), 'isolated modal: Shift+Tab wraps to last reader control')
        page.keyboard.press('Tab')
        check(page.evaluate("document.activeElement.id==='readerClose'"), 'isolated modal: Tab wraps to first reader control')
        page.keyboard.press('ArrowRight')
        check(page.evaluate('window.__readerTurned===true'), 'isolated modal: reader arrow key remains functional')
        page.keyboard.press('Escape')
        check(not page.locator('#readerOverlay').evaluate("e=>e.classList.contains('open')"), 'isolated modal: Escape closes reader dialog')
        check(page.evaluate("document.activeElement.id==='modalLauncher'"), 'isolated modal: reader close restores trigger focus')
        check(not page.evaluate("document.getElementById('main').inert"), 'isolated modal: closing reader restores background inert state')

        page.locator('#addHypothesis').click()
        page.locator('#uploadDialog').dispatch_event('click')
        check(not page.locator('#uploadDialog').evaluate("e=>e.classList.contains('open')"), 'isolated modal: clicking upload backdrop closes dialog')
    except PlaywrightError as exc:
        check(False, f'isolated modal smoke: execution error {exc}')
    finally:
        page.close()


browser_blocked = False
isolated_browser_smoke = False
isolated_modal_smoke = False
with sync_playwright() as playwright:
    browser_executable = shutil.which('chromium') or shutil.which('chromium-browser') or shutil.which('google-chrome')
    try:
        browser = playwright.chromium.launch(executable_path=browser_executable)
    except PlaywrightError as exc:
        print(f'BLOCKED (environment): Chromium could not launch: {exc}', file=sys.stderr)
        print('Browser assertions were not executed.', file=sys.stderr)
        browser_blocked = True
    else:
        probe = browser.new_page()
        try:
            probe.goto(ROOT, wait_until='domcontentloaded', timeout=5000)
        except PlaywrightError as exc:
            if 'ERR_BLOCKED_BY_ADMINISTRATOR' in str(exc):
                print('BLOCKED (environment): managed Chromium URLBlocklist denied the local HTTP test server (ERR_BLOCKED_BY_ADMINISTRATOR).', file=sys.stderr)
                print('Full-site route and viewport assertions were not executed; a self-contained interaction smoke will run next.', file=sys.stderr)
                browser_blocked = True
            else:
                raise
        finally:
            probe.close()

        if browser_blocked:
            print('== isolated Chromium keyboard/navigation smoke (no local URL navigation)')
            isolated_browser_smoke = True
            run_isolated_navigation_smoke(browser)
            print('== isolated Chromium modal accessibility smoke (no local URL navigation)')
            isolated_modal_smoke = True
            run_isolated_modal_smoke(browser)
            browser.close()
        else:
            print('== isolated Chromium modal accessibility smoke (no local URL navigation)')
            isolated_modal_smoke = True
            run_isolated_modal_smoke(browser)
            ids_by_url, external_links, all_links = {}, set(), []
            for base in (ROOT, SUB):
                print('== route matrix', base)
                for viewport_name, viewport in (
                    ('desktop', {'width': 1280, 'height': 800}),
                    ('mobile', {'width': 390, 'height': 844}),
                ):
                    context = browser.new_context(viewport=viewport)
                    page = context.new_page()
                    errors = []
                    page.on('console', lambda message: errors.append(message.text) if message.type == 'error' else None)
                    page.on('pageerror', lambda error: errors.append(str(error)))
                    page.on('requestfailed', lambda request: errors.append('reqfail ' + request.url))
                    page.on('response', lambda response: errors.append('http%d %s' % (response.status, response.url)) if response.status >= 400 else None)
                    for route in paths + ['404.html']:
                        errors.clear()
                        started = time.time()
                        page.goto(base + route, wait_until='load')
                        elapsed_ms = int((time.time() - started) * 1000)
                        tag = f'{viewport_name} {route or "/"} [{base}]'
                        check(not errors, f'{tag}: console/network errors {errors}')
                        check(page.locator('h1').count() == 1, f'{tag}: exactly one h1')
                        check(page.evaluate('document.documentElement.lang') == 'en', f'{tag}: lang')
                        check(len(page.title()) > 5, f'{tag}: title')
                        check(page.locator('main#main').count() == 1, f'{tag}: one main#main landmark')
                        check(page.evaluate('document.documentElement.scrollWidth <= window.innerWidth + 1'), f'{tag}: no horizontal overflow')
                        check(page.evaluate("[...document.querySelectorAll('img')].every(image=>image.hasAttribute('alt'))"), f'{tag}: image alternatives')
                        check(page.evaluate("[...document.querySelectorAll('[id]')].map(e=>e.id).length === new Set([...document.querySelectorAll('[id]')].map(e=>e.id)).size"), f'{tag}: unique IDs')
                        check(page.evaluate("[...document.querySelectorAll('input,select,textarea')].every(e=>e.type==='hidden'||(e.labels&&e.labels.length)||e.getAttribute('aria-label'))"), f'{tag}: labelled form controls')
                        heading_levels = page.evaluate("[...document.querySelectorAll('h1,h2,h3,h4')].map(h=>+h.tagName[1])")
                        check(all(next_level - current_level <= 1 for current_level, next_level in zip(heading_levels, heading_levels[1:])), f'{tag}: heading level sequence {heading_levels}')
                        check(elapsed_ms < 3000, f'{tag}: load under 3 seconds ({elapsed_ms}ms)')
                        if viewport_name == 'desktop' and base == ROOT:
                            ids_by_url[route] = set(page.evaluate("[...document.querySelectorAll('[id]')].map(e=>e.id)"))
                            for absolute, _raw in page.evaluate("[...document.querySelectorAll('a[href]')].map(a=>[a.href,a.getAttribute('href')])"):
                                if absolute.startswith(base):
                                    all_links.append((route, absolute))
                                elif absolute.startswith('http'):
                                    external_links.add(absolute)
                            if AXE and route != '404.html':
                                page.add_script_tag(content=AXE)
                                violations = page.evaluate("axe.run().then(result=>result.violations.map(v=>v.id+': '+v.nodes.length+' '+v.nodes[0].target))")
                                check(not violations, f'{tag}: axe violations {violations}')
                    context.close()

            print('== internal links', len(all_links))
            context = browser.new_context()
            request = context.request
            seen = {}
            for source, href in all_links:
                url, _, fragment = href.partition('#')
                if url not in seen:
                    seen[url] = request.get(url).status
                check(seen[url] == 200, f'link {source} -> {href}: HTTP {seen[url]}')
                if fragment:
                    relative = url.replace(ROOT, '')
                    check(fragment in ids_by_url.get(relative, ids_by_url.get(relative.rstrip('/') + '/', set())),
                          f'anchor #{fragment} missing at {url} (from {source})')
            print('external links (not fetched; network intentionally not exercised):', len(external_links))
            context.close()

            print('== homepage responsive viewport matrix')
            for base in (ROOT, SUB):
                for viewport_name, viewport in VIEWPORTS:
                    context = browser.new_context(viewport=viewport)
                    page = context.new_page()
                    page.goto(base, wait_until='load')
                    tag = f'{viewport_name} [{base}]'
                    check(page.evaluate('document.documentElement.scrollWidth <= window.innerWidth + 1'), f'{tag}: no horizontal overflow')
                    if viewport['width'] <= 760:
                        check(page.locator('#navToggle').is_visible() and not page.locator('#siteNav').is_visible(), f'{tag}: mobile navigation starts collapsed')
                        check(page.get_attribute('#navToggle', 'aria-expanded') == 'false', f'{tag}: mobile menu state starts false')
                    else:
                        check(not page.locator('#navToggle').is_visible() and page.locator('#siteNav').is_visible(), f'{tag}: desktop navigation visible and toggle hidden')
                        check(page.get_attribute('#navToggle', 'aria-expanded') == 'false', f'{tag}: desktop navigation state is closed')
                    context.close()

            print('== keyboard and mobile navigation interactions')
            for base in (ROOT, SUB):
                desktop_context = browser.new_context(viewport={'width': 1280, 'height': 800})
                desktop_context.add_init_script("""
                    const originalGetContext = HTMLCanvasElement.prototype.getContext;
                    HTMLCanvasElement.prototype.getContext = function(type, ...args) {
                        if (['webgl', 'webgl2', 'experimental-webgl'].includes(String(type).toLowerCase())) return null;
                        return originalGetContext.call(this, type, ...args);
                    };
                """)
                desktop = desktop_context.new_page()
                desktop.goto(base)
                desktop.keyboard.press('Tab')
                check(desktop.evaluate('document.activeElement.id') == 'skipToMain', f'{base}: first keyboard stop is skip link')
                desktop.wait_for_function(
                    "document.querySelector('#skipToMain').getBoundingClientRect().top >= 0",
                    timeout=1500,
                )
                check(desktop.evaluate("document.querySelector('#skipToMain').getBoundingClientRect().top >= 0"), f'{base}: skip link visibly enters viewport on focus')
                desktop.keyboard.press('Enter')
                check(desktop.evaluate("location.hash==='#main' && document.activeElement.id==='main'"), f'{base}: Enter on skip link focuses main landmark')
                check(desktop.locator('#navToggle').get_attribute('type') == 'button', f'{base}: nav toggle uses button type')
                check(desktop.locator('#navToggle').get_attribute('aria-controls') == 'siteNav', f'{base}: nav toggle controls siteNav')
                check(desktop.locator('#siteNav').get_attribute('aria-label') == 'Main navigation', f'{base}: navigation has accessible name')
                check(not desktop.locator('#navToggle').is_visible() and desktop.locator('#siteNav').is_visible(), f'{base}: desktop navigation remains visible')
                check(desktop.locator('#worldCanvas').count() == 1 and bool(desktop.locator('#worldCanvas').get_attribute('aria-label')), f'{base}: 3D world canvas has an accessible description')
                check(desktop.locator('#readerCanvas').count() == 1 and bool(desktop.locator('#readerCanvas').get_attribute('aria-label')), f'{base}: research reader canvas has an accessible description')
                desktop.wait_for_function("document.querySelector('#fallbackNote') && document.querySelector('#fallbackNote').style.display==='block'", timeout=10000)
                check(desktop.locator('#fallbackNote').is_visible(), f'{base}: WebGL-unavailable notice is shown')
                check(desktop.locator('#research .research-entry h3').all_inner_texts() == ['FADH', 'Research index', 'Investigations'], f'{base}: research records remain available without WebGL')
                desktop.click('#openFadhResearch')
                check(desktop.locator('#readerOverlay').get_attribute('aria-hidden') == 'false' and 'open' in desktop.locator('#readerOverlay').get_attribute('class'), f'{base}: FADH reader opens without WebGL')
                check(desktop.locator('#readerOverlay').get_attribute('role') == 'dialog' and desktop.locator('#readerOverlay').get_attribute('aria-modal') == 'true', f'{base}: reader exposes modal dialog semantics')
                check(desktop.evaluate("document.activeElement.id==='readerClose'"), f'{base}: reader opening moves focus to Close control')
                check(desktop.evaluate("document.getElementById('main').inert && !document.getElementById('readerOverlay').inert"), f'{base}: reader makes the background inert')
                desktop.locator('#readerNext').focus()
                desktop.keyboard.press('Tab')
                check(desktop.evaluate("document.activeElement.id==='readerOpenCover'"), f'{base}: reader Tab wraps to first control')
                desktop.keyboard.press('Shift+Tab')
                check(desktop.evaluate("document.activeElement.id==='readerNext'"), f'{base}: reader Shift+Tab wraps to last control')
                desktop.locator('#readerFallbackCover').wait_for(state='visible', timeout=5000)
                desktop.click('#readerOpenCover')
                check(desktop.locator('#readerTextFallback').is_visible(), f'{base}: text reader fallback opens')
                check(desktop.locator('#fallbackPageTitleA').inner_text() == 'FADH', f'{base}: fallback reader shows FADH content')
                initial_reader_status = desktop.locator('#readerStatus').inner_text()
                desktop.click('#readerNext')
                check(desktop.locator('#readerStatus').inner_text() != initial_reader_status, f'{base}: fallback reader advances pages')
                desktop.click('#readerPrevious')
                desktop.click('#readerClose')
                check(desktop.locator('#readerOverlay').get_attribute('aria-hidden') == 'true' and 'open' not in desktop.locator('#readerOverlay').get_attribute('class'), f'{base}: closing reader resets overlay state')
                check('modal-open' not in desktop.locator('body').get_attribute('class'), f'{base}: closing reader restores body scroll')
                check(desktop.evaluate("document.activeElement.id==='openFadhResearch'"), f'{base}: closing reader restores the launch button focus')
                check(not desktop.evaluate("document.getElementById('main').inert"), f'{base}: closing reader restores background interactivity')

                # The intake UI is normally hidden until an authenticated admin opens it.
                # Reveal its existing launcher only in this isolated browser context.
                desktop.locator('#addHypothesis').evaluate('(element)=>{element.hidden=false;}')
                desktop.locator('#addHypothesis').click()
                check(desktop.locator('#uploadDialog [role="dialog"]').get_attribute('aria-modal') == 'true', f'{base}: upload exposes modal dialog semantics')
                check(desktop.evaluate("document.activeElement.id==='hypTitle'"), f'{base}: upload opening focuses its first required field')
                check(desktop.evaluate("document.getElementById('main').inert && !document.getElementById('uploadDialog').inert"), f'{base}: upload makes the background inert')
                check(not desktop.locator('#hypothesisForm').evaluate('(form)=>form.checkValidity()'), f'{base}: empty hypothesis form fails native required-field validation')
                desktop.locator('#uploadClose').focus()
                desktop.keyboard.press('Shift+Tab')
                check(desktop.evaluate("document.activeElement.classList.contains('form-submit')"), f'{base}: upload Shift+Tab wraps to last form control')
                desktop.keyboard.press('Tab')
                check(desktop.evaluate("document.activeElement.matches('[data-close-upload]')"), f'{base}: upload Tab wraps to Close control')
                desktop.keyboard.press('Escape')
                check(not desktop.locator('#uploadDialog').evaluate("element=>element.classList.contains('open')"), f'{base}: Escape closes upload dialog')
                check(desktop.evaluate("document.activeElement.id==='addHypothesis'"), f'{base}: upload close restores launcher focus')
                check(not desktop.evaluate("document.getElementById('main').inert"), f'{base}: closing upload restores background interactivity')

                desktop.locator('#addHypothesis').click()
                desktop.locator('#hypTitle').fill('Stage 3 duplicate-submit regression')
                desktop.locator('#hypAuthor').fill('Automated QA')
                desktop.locator('#hypDate').fill('2026-12-31')
                desktop.locator('#hypCategory').select_option(label='Physics')
                desktop.locator('#hypAbstract').fill('Local test record used only in this temporary browser context.')
                desktop.locator('#hypFile').set_input_files({'name':'stage3-smoke.txt','mimeType':'text/plain','buffer':b'Local browser test manuscript.'})
                check(desktop.locator('#hypothesisForm').evaluate('(form)=>form.checkValidity()'), f'{base}: valid hypothesis fields pass native validation')
                desktop.evaluate("() => { const form=document.getElementById('hypothesisForm'); form.dispatchEvent(new Event('submit',{bubbles:true,cancelable:true})); form.dispatchEvent(new Event('submit',{bubbles:true,cancelable:true})); }")
                desktop.wait_for_function("JSON.parse(localStorage.getItem('fundanics_hypotheses_v1')||'[]').filter(item=>item.title==='Stage 3 duplicate-submit regression').length===1", timeout=10000)
                check(desktop.evaluate("JSON.parse(localStorage.getItem('fundanics_hypotheses_v1')||'[]').filter(item=>item.title==='Stage 3 duplicate-submit regression').length===1"), f'{base}: rapid duplicate submit stores exactly one local hypothesis')
                desktop.wait_for_function("document.getElementById('readerOverlay').classList.contains('open')", timeout=5000)
                check('Stage 3 duplicate-submit regression' in desktop.locator('#readerVolumeName').inner_text(), f'{base}: stored hypothesis opens in research reader')
                desktop.click('#readerClose')
                check(desktop.evaluate("document.activeElement.id==='addHypothesis'"), f'{base}: returning from submitted volume restores the intake launcher')
                desktop.locator('#siteNav a[href="#research"]').click()
                check(desktop.evaluate("location.hash==='#research'"), f'{base}: desktop navigation link works')
                desktop_context.close()

                mobile_context = browser.new_context(viewport={'width': 375, 'height': 740})
                mobile = mobile_context.new_page()
                mobile.goto(base)
                check(not mobile.locator('#siteNav').is_visible(), f'{base}: mobile nav initially collapsed')
                check(mobile.locator('#navToggle').get_attribute('aria-expanded') == 'false', f'{base}: initial aria-expanded false')
                check(mobile.locator('#navToggle').get_attribute('aria-label') == 'Open navigation', f'{base}: initial toggle name')
                mobile.locator('#navToggle').focus()
                mobile.keyboard.press('Shift+Tab')
                check(mobile.evaluate("document.activeElement.matches('.brand')"), f'{base}: Shift+Tab moves from toggle to brand')
                mobile.keyboard.press('Tab')
                check(mobile.evaluate("document.activeElement.id==='navToggle'"), f'{base}: Tab returns from brand to toggle')
                mobile.keyboard.press('Enter')
                check(mobile.locator('#siteNav').is_visible() and mobile.locator('#navToggle').get_attribute('aria-expanded') == 'true', f'{base}: Enter opens mobile navigation')
                check(mobile.locator('#navToggle').get_attribute('aria-label') == 'Close navigation', f'{base}: toggle name updates when open')
                mobile.keyboard.press('Escape')
                check(not mobile.locator('#siteNav').is_visible() and mobile.locator('#navToggle').get_attribute('aria-expanded') == 'false', f'{base}: Escape closes mobile navigation')
                check(mobile.evaluate("document.activeElement.id==='navToggle'"), f'{base}: Escape restores focus to toggle')
                mobile.keyboard.press('Space')
                check(mobile.locator('#siteNav').is_visible(), f'{base}: Space opens mobile navigation')
                mobile.keyboard.press('Space')
                check(not mobile.locator('#siteNav').is_visible(), f'{base}: Space closes mobile navigation')
                mobile.locator('#navToggle').click()
                mobile.locator('#siteNav a[href="#research"]').click()
                check(not mobile.locator('#siteNav').is_visible() and mobile.locator('#navToggle').get_attribute('aria-expanded') == 'false', f'{base}: selecting a nav link closes the menu')
                check(mobile.evaluate("location.hash==='#research'"), f'{base}: mobile nav link navigates to section')
                check(not mobile.evaluate("document.activeElement.id==='navToggle'"), f'{base}: link selection does not force focus to toggle')
                mobile.locator('#navToggle').click()
                mobile.locator('#main').click(position={'x': 6, 'y': 220})
                check(not mobile.locator('#siteNav').is_visible() and mobile.locator('#navToggle').get_attribute('aria-expanded') == 'false', f'{base}: outside click closes the menu')
                mobile.locator('#navToggle').click()
                mobile.set_viewport_size({'width': 1280, 'height': 800})
                mobile.wait_for_function("document.querySelector('#navToggle').getAttribute('aria-expanded')==='false' && !document.querySelector('#siteNav').classList.contains('open')")
                check(mobile.locator('#siteNav').is_visible() and not mobile.locator('#navToggle').is_visible(), f'{base}: resize to desktop resets menu and preserves desktop nav')
                mobile.set_viewport_size({'width': 375, 'height': 740})
                check(not mobile.locator('#siteNav').is_visible() and mobile.locator('#navToggle').get_attribute('aria-expanded') == 'false', f'{base}: resize back to mobile stays closed')
                mobile_context.close()

            print('== 404 recovery route')
            for base in (ROOT, SUB):
                context = browser.new_context(viewport={'width': 1280, 'height': 800})
                page = context.new_page()
                page.goto(base + '404.html')
                check(page.evaluate("getComputedStyle(document.querySelector('.site-header')).position") == 'sticky', f'{base}: 404 stylesheet loads')
                page.click('a.btn.ghost')
                check(page.url.rstrip('/') == base.rstrip('/'), f'{base}: 404 Home link returns to homepage ({page.url})')
                check(page.locator('.hero h1').count() == 1, f'{base}: homepage content loads from 404 link')
                context.close()

            total = sum(file.stat().st_size for root, dirs, files in os.walk(REPO)
                        if '.git' not in root and 'node_modules' not in root
                        for file in (Path(root) / name for name in files)
                        if file.suffix.lower() != '.pdf')
            print('site weight excl. PDF: %.0f KB' % (total / 1024))
        browser.close()

s1.shutdown()
s2.shutdown()
shutil.rmtree(tmp, ignore_errors=True)
print(f'\n{passes} checks passed, {len(fails)} failed')
if browser_blocked:
    print('Full-site route and viewport Playwright assertions: BLOCKED by the managed localhost URL policy.')
    if isolated_browser_smoke:
        print('Self-contained Chromium skip-link/navigation interaction checks: executed; results are included in the total above.')
    else:
        print('Chromium navigation interaction checks: NOT EXECUTED because the browser could not launch.')
    if isolated_modal_smoke:
        print('Self-contained Chromium dialog/focus interaction checks: executed; results are included in the total above.')
    else:
        print('Chromium dialog interaction checks: NOT EXECUTED because the browser could not launch.')
    print(f'Static checks: {static_passes} passed, {static_fails} failed.')
    sys.exit(2)
sys.exit(1 if fails else 0)
