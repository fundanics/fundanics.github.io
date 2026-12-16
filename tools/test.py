#!/usr/bin/env python3
"""FUNDANICS site tests. Needs: pip install playwright && playwright install chromium
Usage: python3 tools/test.py [path/to/axe.min.js]
Serves the repo twice: at / (Render-style) and under /fundanics/ (GitHub Pages-style)."""
import http.server, socketserver, threading, sys, os, re, json, functools, shutil, tempfile, time
from urllib.parse import urljoin, urlparse
from playwright.sync_api import sync_playwright

REPO = os.path.abspath(os.path.join(os.path.dirname(__file__), '..'))
AXE = open(sys.argv[1]).read() if len(sys.argv) > 1 and os.path.exists(sys.argv[1]) else None
fails, passes = [], 0
def check(ok, msg):
    global passes
    if ok: passes += 1
    else: fails.append(msg); print('  FAIL:', msg)

class Q(http.server.SimpleHTTPRequestHandler):
    def log_message(self, *a): pass
def serve(directory, port):
    h = functools.partial(Q, directory=directory)
    class S(socketserver.ThreadingTCPServer): allow_reuse_address = True; daemon_threads = True
    s = S(('127.0.0.1', port), h)
    threading.Thread(target=s.serve_forever, daemon=True).start(); return s

tmp = tempfile.mkdtemp()
os.symlink(REPO, os.path.join(tmp, 'fundanics'))
s1, s2 = serve(REPO, 8101), serve(tmp, 8102)
ROOT, SUB = 'http://127.0.0.1:8101/', 'http://127.0.0.1:8102/fundanics/'

sm = open(os.path.join(REPO, 'sitemap.xml')).read()
paths = [u.replace('https://ontologicalcipher.github.io/fundanics/', '') for u in re.findall(r'<loc>(.*?)</loc>', sm)]
print(len(paths), 'pages in sitemap')

with sync_playwright() as p:
    browser = shutil.which("chromium") or shutil.which("chromium-browser") or shutil.which("google-chrome")
    b = p.chromium.launch(executable_path=browser)
    ids_by_url, external, all_links = {}, set(), []
    for base in (ROOT, SUB):
        print('== base', base)
        for vp, size in (('desktop', {'width': 1280, 'height': 800}), ('mobile', {'width': 375, 'height': 740})):
            ctx = b.new_context(viewport=size); pg = ctx.new_page()
            errs = []
            pg.on('console', lambda m: errs.append(m.text) if m.type == 'error' else None)
            pg.on('pageerror', lambda e: errs.append(str(e)))
            pg.on('requestfailed', lambda r: errs.append('reqfail ' + r.url))
            pg.on('response', lambda r: errs.append('http%d %s' % (r.status, r.url)) if r.status >= 400 else None)
            for path in paths + ['404.html']:
                errs.clear(); t0 = time.time()
                pg.goto(base + path, wait_until='load')
                ms = int((time.time() - t0) * 1000)
                tag = f'{vp} {path or "/"}'
                check(not errs, f'{tag}: console/network errors {errs}')
                check(pg.locator('h1').count() == 1, f'{tag}: expected one h1')
                check(pg.evaluate('document.documentElement.lang') == 'en', f'{tag}: lang')
                check(len(pg.title()) > 5, f'{tag}: title')
                check(pg.locator('main#main').count() == 1, f'{tag}: main landmark')
                check(pg.evaluate('document.documentElement.scrollWidth <= window.innerWidth + 1'), f'{tag}: horizontal overflow')
                check(pg.evaluate("[...document.querySelectorAll('img')].every(i=>i.hasAttribute('alt'))"), f'{tag}: img alt')
                check(pg.evaluate("""[...document.querySelectorAll('input,select,textarea')].every(e=>e.type=='hidden'||e.labels&&e.labels.length||e.getAttribute('aria-label'))"""), f'{tag}: unlabeled control')
                lv = pg.evaluate("[...document.querySelectorAll('h1,h2,h3,h4')].map(h=>+h.tagName[1])")
                check(all(b2 - a2 <= 1 for a2, b2 in zip(lv, lv[1:])), f'{tag}: heading level skip {lv}')
                check(ms < 3000, f'{tag}: slow load {ms}ms')
                if vp == 'desktop' and base == ROOT:
                    ids_by_url[path] = set(pg.evaluate("[...document.querySelectorAll('[id]')].map(e=>e.id)"))
                    for a in pg.evaluate("[...document.querySelectorAll('a[href]')].map(a=>[a.href,a.getAttribute('href')])"):
                        (all_links if a[0].startswith(base) else None) and None
                        if a[0].startswith(base): all_links.append((path, a[0]))
                        elif a[0].startswith('http'): external.add(a[0])
                    if AXE and path != '404.html':
                        pg.add_script_tag(content=AXE)
                        res = pg.evaluate("axe.run().then(r=>r.violations.map(v=>v.id+': '+v.nodes.length+' '+v.nodes[0].target))")
                        check(not res, f'{tag}: axe {res}')
            ctx.close()
    # ---- links
    print('== internal links', len(all_links))
    ctx = b.new_context(); req = ctx.request; seen = {}
    for src, href in all_links:
        u, _, frag = href.partition('#')
        if u not in seen: seen[u] = req.get(u).status
        check(seen[u] == 200, f'link {src} -> {href}: HTTP {seen[u]}')
        if frag:
            rel = u.replace(ROOT, '')
            if rel.endswith('/') or rel == '': pass
            check(frag in ids_by_url.get(rel, ids_by_url.get(rel.rstrip('/') + '/', set())), f'anchor #{frag} missing at {u} (from {src})')
    print('external links (not fetched, no network):', len(external))
    # ---- interactions
    ctx = b.new_context(viewport={'width': 1280, 'height': 800}); pg = ctx.new_page()
    errs = []; pg.on('pageerror', lambda e: errs.append(str(e)))
    for base in (ROOT, SUB):
        print('== interactions', base)
        # ---- home: minimal structure, no promotion
        pg.goto(base)
        check(pg.locator('.site-header .nav a').all_inner_texts() == ['Home', 'Research', 'About', 'Contact'], 'header nav is exactly Home/Research/About/Contact')
        check([t.strip() for t in pg.locator('main h2').all_text_contents()] == ['Research Repository', 'About', 'Online Presence'], 'home sections')
        check(pg.locator('main svg, main canvas, main img, main .stat, main .badge').count() == 0, 'home has no figures/stats/badges')
        check('FADH' not in pg.locator('main').inner_text(), 'home does not mention any paper')
        check(pg.locator('a.go[href$="research/"]').inner_text().startswith('Explore Research'), 'explore link')
        pres = pg.evaluate("[...document.querySelectorAll('#online-presence a.ext')].map(a=>[a.textContent.replace(/ \\(external.*/,''),a.href,a.target,a.rel])")
        want = {'Personal GitHub': 'https://github.com/ontologicalcipher', 'FUNDANICS GitHub': 'https://github.com/fundanics', 'Ontological Cipher': 'https://ontologicalcipher.github.io/',
                'Zenodo Research': 'https://zenodo.org/me/uploads?q=&f=shared_with_me%3Afalse&l=list&p=1&s=10&sort=newest', 'zenodo.org/records/24654528': 'https://zenodo.org/records/24654528'}
        check({a: h for a, h, *_ in pres} == want, 'online presence hrefs ' + str(pres))
        check(all(t == '_blank' and 'noopener' in r for _, _, t, r in pres), 'external links open new tab safely')
        check(pg.locator('footer a.ext').count() == 5, 'footer external links')
        # ---- research index
        pg.goto(base + 'research/')
        rows = pg.locator('#entries .entry'); check(rows.count() == 1, 'only papers with an uploaded document appear')
        check(pg.locator('#entries h2').all_inner_texts() == ['01 — FADH'], 'repository contains only the existing FADH paper')
        check(pg.locator('#fame').count() == 0 and pg.locator('#sdsf').count() == 0, 'unpublished concepts stay out of the paper repository')
        check(pg.locator('#fadh .go').get_attribute('href').endswith('hypothesis/fadh/paper/FUNDANICS_FADH.pdf'), 'FADH document link')
        check('10.5281/zenodo.24654528' in pg.locator('#fadh').inner_text(), 'FADH DOI shown')
        pg.click('#fadh h2 a'); check(pg.url.endswith('hypothesis/fadh/') and pg.locator('.pubinfo').count() == 1, 'title opens research page with publication info')
        check('10.5281/zenodo.24654528' in pg.locator('.pubinfo').inner_text(), 'record page DOI')
        pg.goto(base + 'hypothesis/sdsf/'); check('To be assigned' in pg.locator('.pubinfo').inner_text(), 'record placeholder')
        # index is generated from data/research.json: serve a modified copy with a 7th entry
        pg.route('**/data/research.json', lambda route: route.fulfill(content_type='application/json', body=json.dumps({'entries': json.load(open(os.path.join(REPO, 'data/research.json')))['entries'] + [{'index': '07', 'slug': 'new', 'title': 'Test Paper', 'description': 'd', 'page': 'hypothesis/fadh/', 'document': {'label': 'Read Research Paper', 'path': 'hypothesis/fadh/paper/FUNDANICS_FADH.pdf'}, 'publication': None}]})))
        pg.goto(base + 'research/'); pg.wait_for_selector('#new'); check(pg.locator('#entries .entry').count() == 2, 'JSON-driven index adds a paper when its document is supplied')
        pg.unroute('**/data/research.json')
        pg.goto(base + 'publications/'); check(pg.locator('.entry').count() == 1, 'publications lists only the published item')
        # lab
        pg.goto(base + 'laboratory/')
        j0 = pg.evaluate('FUNDANICS_LAB.J0'.replace('FUNDANICS_LAB.J0', '[0,1,2.404825557695773,5].map(x=>FUNDANICS_LAB.J0(x))'))
        check(abs(j0[0] - 1) < 1e-9 and abs(j0[1] - 0.7651976866) < 1e-8 and abs(j0[2]) < 1e-8 and abs(j0[3] - (-0.1775967713)) < 1e-8, f'J0 values {j0}')
        z = pg.evaluate('[1,2,3].map(n=>FUNDANICS_LAB.zero(n))'); check(abs(z[0]-2.404826)<1e-5 and abs(z[1]-5.520078)<1e-5 and abs(z[2]-8.653728)<1e-5, f'zeros {z}')
        check(abs(float(pg.inner_text('#o-j0'))) < 1e-4, 'floquet at x1: J0~0 ' + pg.inner_text('#o-j0'))
        pg.fill('#f-K', '0'); check(pg.inner_text('#o-j0') == '1' and pg.inner_text('#o-spread') == '2', 'floquet K=0')
        pg.fill('#f-hw', '0.2'); check('Outside' in pg.inner_text('#f-warn'), 'regime warning')
        check(pg.inner_text('#p-T').startswith('981'), 'weight ' + pg.inner_text('#p-T'))
        check(abs(float(pg.inner_text('#p-hover').split()[0]) - 19.64) < 0.1, 'hover power ' + pg.inner_text('#p-hover'))
        check(abs(float(pg.inner_text('#p-dragP').split()[0]) - 820.4) < 5, 'drag power ' + pg.inner_text('#p-dragP'))
        eq = pg.inner_text('#d-eq'); check(eq.startswith('1.01') or eq.startswith('1.0'), 'dipole equal moment ' + eq)
        pg.fill('#r-Rm', '389.17'); check(pg.inner_text('#r-z').startswith('0'), 'relation exact -> 0σ ' + pg.inner_text('#r-z'))
        # contact + copy + menu
        pg.goto(base + 'contact/'); pg.fill('#subject', 'Test'); pg.fill('#message', 'Hello & goodbye'); pg.click('#contact-form button[type=submit]')
        href = pg.get_attribute('#contact-out a', 'href'); check('issues/new?title=' in href and 'Hello%20%26%20goodbye' in href, 'contact href ' + href)
        pg.goto(base + 'publications/'); pg.click('[data-copy]'); check(errs == [], 'copy button errors ' + str(errs))
        m = b.new_context(viewport={'width': 375, 'height': 740}).new_page(); m.goto(base)
        check(not m.locator('#site-nav').is_visible(), 'mobile nav hidden'); m.click('#menu-btn'); check(m.locator('#site-nav').is_visible() and m.get_attribute('#menu-btn', 'aria-expanded') == 'true', 'mobile nav opens')
        m.keyboard.press('Escape'); check(not m.locator('#site-nav').is_visible(), 'escape closes nav')
        # 404 asset resolution
        pg.goto(base + '404.html'); check(pg.evaluate("getComputedStyle(document.querySelector('.site-header')).position") == 'sticky', '404 css loads'); pg.click('a.btn.ghost'); check(pg.locator('.home').count() == 1, '404 home link')
    # sizes
    tot = sum(os.path.getsize(os.path.join(dp, f)) for dp, _, fs in os.walk(REPO) if '.git' not in dp and 'node_modules' not in dp for f in fs if not f.endswith('.pdf'))
    print('site weight excl. PDF: %.0f KB' % (tot / 1024))
    b.close()
print(f'\n{passes} checks passed, {len(fails)} failed')
sys.exit(1 if fails else 0)
