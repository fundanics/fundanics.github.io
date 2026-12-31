#!/usr/bin/env python3
"""FUNDANICS Solar Observatory homepage and route regression checks.

Runs without third-party packages. Requires Python 3 and Node.js.
This suite checks source contracts and the numerical FPS controller. It does
not certify WebGL shader compilation, GPU performance, or visual quality.
"""
from __future__ import annotations

import json
import re
import shutil
import subprocess
import sys
import tempfile
import threading
import time
import urllib.error
import urllib.request
import xml.etree.ElementTree as ET
from html.parser import HTMLParser
from http.server import SimpleHTTPRequestHandler, ThreadingHTTPServer
from pathlib import Path
from functools import partial

ROOT = Path(__file__).resolve().parent.parent
HOME = ROOT / "index.html"
SITEMAP = ROOT / "sitemap.xml"
FAILURES: list[str] = []
PASSES = 0


def check(condition: bool, label: str) -> None:
    global PASSES
    if condition:
        PASSES += 1
        print("PASS:", label)
    else:
        FAILURES.append(label)
        print("FAIL:", label)


class AuditParser(HTMLParser):
    VOID = {
        "area", "base", "br", "col", "embed", "hr", "img", "input",
        "link", "meta", "param", "source", "track", "wbr",
    }

    def __init__(self) -> None:
        super().__init__(convert_charrefs=True)
        self.elements: list[tuple[str, dict[str, str | None]]] = []
        self.ids: list[str] = []
        self.h1_count = 0
        self.mains: list[dict[str, str | None]] = []
        self.first_body_child: tuple[str, dict[str, str | None]] | None = None
        self.body = False
        self.depth = 0

    def handle_starttag(self, tag: str, attrs) -> None:
        a = dict(attrs)
        self.elements.append((tag, a))
        if a.get("id"):
            self.ids.append(str(a["id"]))
        if tag == "h1":
            self.h1_count += 1
        if tag == "main":
            self.mains.append(a)
        if tag == "body":
            self.body = True
            self.depth = 0
            return
        if self.body and self.depth == 0 and self.first_body_child is None:
            self.first_body_child = (tag, a)
        if self.body and tag not in self.VOID:
            self.depth += 1

    def handle_endtag(self, tag: str) -> None:
        if tag == "body":
            self.body = False
        elif self.body and tag not in self.VOID:
            self.depth = max(0, self.depth - 1)


def read_html(path: Path) -> tuple[str, AuditParser]:
    source = path.read_text(encoding="utf-8", errors="replace")
    parser = AuditParser()
    parser.feed(source)
    parser.close()
    return source, parser


def main() -> int:
    print("== FUNDANICS static route audit ==")
    if not HOME.is_file():
        print("ERROR: index.html not found")
        return 2
    if not SITEMAP.is_file():
        print("ERROR: sitemap.xml not found")
        return 2

    sitemap = ET.parse(SITEMAP).getroot()
    ns = {"sm": "http://www.sitemaps.org/schemas/sitemap/0.9"}
    routes = [
        node.text.replace("https://fundanics.github.io/", "")
        for node in sitemap.findall("sm:url/sm:loc", ns)
        if node.text
    ]
    check(bool(routes), "sitemap contains at least one route")

    for route in routes:
        relative = route or "index.html"
        file_path = ROOT / relative / "index.html" if relative.endswith("/") else ROOT / relative
        exists = file_path.is_file()
        check(exists, f"sitemap route exists: /{route}")
        if not exists:
            continue
        source, audit = read_html(file_path)
        tag = "/" + route
        check(len(re.findall(r"<title(?:\s[^>]*)?>", source, re.I)) == 1,
              f"{tag}: exactly one title")
        check(bool(re.search(r"<html\b[^>]*\blang=[\"']en[\"']", source, re.I)),
              f"{tag}: lang=en")
        check(audit.h1_count == 1, f"{tag}: exactly one h1")
        check(len(audit.mains) == 1 and audit.mains[0].get("id") == "main",
              f"{tag}: exactly one main#main")
        check(len(audit.ids) == len(set(audit.ids)), f"{tag}: unique IDs")
        check(all("alt" in attrs for name, attrs in audit.elements if name == "img"),
              f"{tag}: all img elements have alt attributes")

    source, audit = read_html(HOME)
    by_id = {
        attrs.get("id"): (tag, attrs)
        for tag, attrs in audit.elements
        if attrs.get("id")
    }

    print("== Solar homepage contracts ==")
    first = audit.first_body_child
    check(bool(first and first[0] == "a"
               and "skip-link" in str(first[1].get("class", "")).split()
               and first[1].get("href") == "#main"),
          "homepage: skip-to-main is the first body element")
    main = by_id.get("main")
    check(bool(main and main[0] == "main" and main[1].get("tabindex") == "-1"),
          "homepage: main landmark is programmatically focusable")
    check(audit.h1_count == 1, "homepage: one visible page heading")
    check(all(key in by_id for key in (
        "stage", "btn-theme", "btn-nav", "btn-settings", "nav-popover",
        "settings-popover", "diagnostics-panel", "btn-explore",
        "research-drawer", "drawer-backdrop", "static-fallback",
        "fallback-records", "context-banner", "quality-select",
        "btn-run-tests", "tab-records", "tab-models",
    )), "homepage: scene, settings, diagnostics, research and fallback controls exist")

    nav = by_id.get("nav-popover")
    check(bool(nav and nav[0] == "nav" and nav[1].get("aria-label")),
          "homepage: primary navigation has an accessible name")
    check(bool(by_id.get("btn-nav")
               and by_id["btn-nav"][1].get("aria-controls") == "nav-popover"
               and by_id["btn-nav"][1].get("aria-expanded") == "false"),
          "homepage: navigation disclosure attributes are present")
    check(bool(by_id.get("research-drawer")
               and by_id["research-drawer"][1].get("aria-label")),
          "homepage: research archive has an accessible label")
    check(bool(by_id.get("stage")
               and by_id["stage"][1].get("role") == "region"
               and by_id["stage"][1].get("aria-label")),
          "homepage: 3D stage has a text alternative")
    check(bool(re.search(r"\.skip-link:focus(?:-visible)?\s*\{[^}]*transform:\s*translateY\(0\)", source, re.S)),
          "homepage: skip link becomes visible when focused")

    for route in (
        "./", "./research/", "./domains/", "./investigations/",
        "./laboratory/", "./publications/", "./about/", "./contact/",
    ):
        check(f'href="{route}"' in source, f"homepage: navigation includes {route}")

    records_match = re.search(
        r"const RESEARCH_RECORDS\s*=\s*\[(.*?)\n\s*\];",
        source, re.S
    )
    records_text = records_match.group(1) if records_match else ""
    record_ids = re.findall(r"id:\s*'FND-2026-\d{3}'", records_text)
    record_codes = re.findall(r"code:\s*'([A-Z]+)'", records_text)
    check(len(record_ids) == 6, "homepage: all six FUNDANICS research records are present")
    check(set(record_codes) == {"FAME", "FADH", "SDSF", "TAF", "LMEM", "SFP"},
          "homepage: research record identifiers are preserved")

    print("== Rendering and physics source contracts ==")
    module_match = re.search(r"<script type=\"module\">(.*?)</script>", source, re.S)
    module = module_match.group(1) if module_match else ""
    check(bool(module), "homepage: module script exists")
    check('"three": "./assets/js/three.module.r160.js"' in source,
          "homepage: Three.js core is self-hosted")
    check('"three/addons/": "./assets/js/three/addons/"' in source
          and "three/addons/controls/OrbitControls.js" in module,
          "homepage: OrbitControls is self-hosted")
    check("cdn.jsdelivr.net" not in source and "unpkg.com" not in source,
          "homepage: no runtime CDN dependency")
    check(all(token in module for token in (
        "PHOTOSPHERE_FRAG", "blackbody(", "worleyF2F1",
        "CORONA_FRAG", "PROMINENCE_FRAG",
    )), "homepage: photosphere, blackbody, granulation, corona and prominence shaders exist")
    check("uOpacity" in module and "prominenceUniforms.uOpacity.value" in module,
          "homepage: adaptive prominence opacity reaches its shader")
    check("smoothstep(1.0, 0.82" not in module,
          "homepage: no reversed-edge prominence smoothstep")
    check("visibilitychange" in module and "webglcontextlost" in module
          and "webglcontextrestored" in module,
          "homepage: visibility pause and WebGL context recovery hooks exist")
    check("prefers-reduced-motion" in module and "prefersReducedMotion ? 0.0" in module,
          "homepage: reduced-motion preference disables autonomous animation")
    check("SlidingWindowFPSMonitor" in module and "AdaptiveQualityController" in module
          and "lowThreshold: 45" in module and "recoveryThreshold: 55" in module,
          "homepage: FPS-window and adaptive-quality controllers exist")
    check("https://science.nasa.gov/sun/facts/" not in module,
          "homepage: no accidental live-data claim is embedded in the renderer")

    print("== JavaScript syntax and FPS controller unit tests ==")
    node = shutil.which("node")
    if not node:
        check(False, "Node.js is installed for JavaScript syntax tests")
    elif module:
        with tempfile.TemporaryDirectory(prefix="fundanics-test-") as tmp:
            module_path = Path(tmp) / "homepage.mjs"
            module_path.write_text(module, encoding="utf-8")
            result = subprocess.run([node, "--check", str(module_path)],
                                    capture_output=True, text=True)
            check(result.returncode == 0,
                  "homepage module passes node --check" + (": " + result.stderr.strip() if result.returncode else ""))

            start = module.find("class SlidingWindowFPSMonitor")
            end = module.find("/* =========================================================================\n       4. SHARED")
            fps_ok = False
            if start >= 0 and end > start:
                unit_source = module[start:end] + "\nconsole.log(JSON.stringify(runFPSTestSuite()));\n"
                unit_path = Path(tmp) / "fps-tests.mjs"
                unit_path.write_text(unit_source, encoding="utf-8")
                run = subprocess.run([node, str(unit_path)], capture_output=True, text=True)
                try:
                    results = json.loads(run.stdout.strip().splitlines()[-1])
                    fps_ok = run.returncode == 0 and len(results) == 9 and all(row[0] for row in results)
                except Exception:
                    results = []
                check(fps_ok, f"FPS controller: all nine numerical tests pass ({sum(bool(r[0]) for r in results)}/9)")
            else:
                check(False, "FPS controller test source is extractable")

    print("== Local HTTP route smoke test ==")
    class QuietHandler(SimpleHTTPRequestHandler):
        def log_message(self, *args):
            pass

    handler = partial(QuietHandler, directory=str(ROOT))
    server = ThreadingHTTPServer(("127.0.0.1", 0), handler)
    thread = threading.Thread(target=server.serve_forever, daemon=True)
    thread.start()
    base = f"http://127.0.0.1:{server.server_port}/"
    for route in routes:
        request_route = route or ""
        try:
            with urllib.request.urlopen(base + request_route, timeout=5) as response:
                check(response.status == 200, f"HTTP route responds: /{route}")
                if route == "":
                    body = response.read(512).lower()
                    check(b"<!doctype html" in body or b"<html" in body,
                          "HTTP homepage serves an HTML document")
        except Exception as exc:
            check(False, f"HTTP route responds: /{route} ({exc})")
    server.shutdown()
    server.server_close()

    print()
    print(f"RESULT: {PASSES} passed, {len(FAILURES)} failed")
    if FAILURES:
        print("Failures:")
        for item in FAILURES:
            print(" -", item)
        return 1
    print("NOTE: This suite does not validate actual GPU shader compilation, visual fidelity, or device FPS.")
    return 0


if __name__ == "__main__":
    raise SystemExit(main())