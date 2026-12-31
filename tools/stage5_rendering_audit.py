#!/usr/bin/env python3
"""Static audit for FUNDANICS Stage 5 local PBR/HDR integration."""
from pathlib import Path
import re, sys, xml.etree.ElementTree as ET
ROOT=Path(__file__).resolve().parents[1]
html=(ROOT/'index.html').read_text(encoding='utf-8')
checks=[]
def check(ok,msg):
    checks.append((bool(ok),msg))
check("import('./assets/js/three.module.r160.js')" in html,'pinned local Three.js r160 import')
loader=html[html.find('async function loadThree()'):html.find('function makeCanvasTexture')]
check('cdn.jsdelivr.net' not in loader and 'unpkg.com' not in loader,'no remote Three.js CDN fallback')
for marker,label in [('registerArchivePbrMaterial','material registration'),('SRGBColorSpace','base-colour colour space'),('NoColorSpace','linear data-map colour space'),('normalMap','normal mapping'),('roughnessMap','roughness mapping'),('PMREMGenerator','PMREM environment conversion'),('decodeRadianceHDR','Radiance RGBE decoder'),('scene.environment','scene environment assignment'),('fundanicsShared','shared texture lifetime guard')]:
    check(marker in html,label)
materials=['oak-aged','brick-fired','mortar-limestone','leather-finegrain','paper-archival']
for name in materials:
    for role in ['basecolor','normal','roughness']:
        p=ROOT/'assets'/'textures'/f'{name}-{role}.svg'
        ok=p.is_file()
        if ok:
            try: ET.parse(p)
            except ET.ParseError: ok=False
        check(ok,f'valid local map {p.name}')
hdr=ROOT/'assets'/'textures'/'fundanics-archive-interior.hdr'
check(hdr.is_file() and hdr.read_bytes().startswith(b'#?RADIANCE\n'),'local Radiance HDR header')
for needle,label in [('themeBulbControl','existing theme control preserved'),('createBirdPlumageTexture','current procedural bird retained'),('readerCanvas','current research reader retained'),('hypothesisForm','current hypothesis form retained')]:
    check(needle in html,label)
failed=[m for ok,m in checks if not ok]
for ok,msg in checks: print(('PASS' if ok else 'FAIL')+' '+msg)
print(f'\n{len(checks)-len(failed)}/{len(checks)} checks passed')
sys.exit(1 if failed else 0)
