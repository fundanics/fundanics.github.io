// FUNDANICS static site generator. Run from repo root: node tools/build.mjs
// Output is plain HTML/CSS/JS with relative links (works on GitHub Pages /fundanics/ and on Render root).
import fs from 'node:fs';
import path from 'node:path';
import { SITE, REPO, ZENODO, DOI, BUILD_DATE, STATUSES, CLASSES, DOMAINS, RECORDS } from './content.mjs';

const OUT = path.resolve(import.meta.dirname, '..');
const GH_PERSONAL = 'https://github.com/ontologicalcipher', GH_ORG = 'https://github.com/fundanics';
const OC_URL = 'https://ontologicalcipher.github.io/'; // canonical URL read from that site's <link rel="canonical">
const ZENODO_UPLOADS = 'https://zenodo.org/me/uploads?q=&f=shared_with_me%3Afalse&l=list&p=1&s=10&sort=newest'; // owner's logged-in page, not a public profile
const INDEX = JSON.parse(fs.readFileSync(path.join(OUT, 'data/research.json'), 'utf8')).entries;
const ext = (h, t) => `<a class="ext" href="${esc(h)}" target="_blank" rel="noopener noreferrer">${t}<span class="sr"> (external site, opens in a new tab)</span></a>`;
const write = (p, s) => { const f = path.join(OUT, p); fs.mkdirSync(path.dirname(f), { recursive: true }); fs.writeFileSync(f, s); };
const esc = s => String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
const statusCls = k => STATUSES.find(s => s.key === k).cls;
const badge = k => `<span class="badge ${statusCls(k)}">${esc(k)}</span>`;
const slug = n => n.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '');
const domSlug = n => DOMAINS.find(d => d.name === n).slug;

const NAV = [['', 'Home'], ['research/', 'Research'], ['about/', 'About'], ['contact/', 'Contact']];

function layout({ title, desc, depth, page, body, scripts = [], crumbs = '', ld = '' }) {
  const r = depth ? '../'.repeat(depth) : './';
  const canon = SITE + page;
  const cur = h => (h === '' ? page === '' : page === h) ? ' aria-current="page"' : (h === 'research/' && page.startsWith('hypothesis/')) ? ' aria-current="true"' : '';
  const nav = NAV.map(([h, t]) => `<a href="${r}${h}"${cur(h)}>${t}</a>`).join('');
  const fullTitle = page === '' ? title : `${title} — FUNDANICS`;
  return `<!doctype html>
<html lang="en">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>${esc(fullTitle)}</title>
<meta name="description" content="${esc(desc)}">
<link rel="canonical" href="${canon}">
<meta property="og:type" content="website"><meta property="og:site_name" content="FUNDANICS"><meta property="og:title" content="${esc(fullTitle)}"><meta property="og:description" content="${esc(desc)}"><meta property="og:url" content="${canon}">
<meta name="theme-color" content="#080a0e">
<link rel="icon" href="${r}assets/favicon.svg" type="image/svg+xml">
<link rel="stylesheet" href="${r}assets/css/style.css?v=fundanics-atlas-global-dark-20261216">
${ld}</head>
<body>
<a class="skip" href="#main">Skip to main content</a>
<header class="site-header"><div class="wrap hbar">
<a class="brand" href="${r}">FUNDANICS</a>
<button class="menu-btn" id="menu-btn" aria-expanded="false" aria-controls="site-nav">Menu</button>
<nav class="nav" id="site-nav" aria-label="Primary">${nav}</nav></div></header>
<main id="main">
${(crumbs + body).replace(/<pre class="eq"/g, '<pre class="eq" tabindex="0"')}
</main>
<footer class="site-footer"><div class="wrap">
<div class="fgrid">
<div><h2>FUNDANICS</h2><p>Independent Scientific Research &amp; Theoretical Exploration</p></div>
<div><h2>Online Presence</h2><ul><li>${ext(GH_PERSONAL, 'Personal GitHub')}</li><li>${ext(GH_ORG, 'FUNDANICS GitHub')}</li><li>${ext(OC_URL, 'Ontological Cipher')}</li><li>${ext(ZENODO_UPLOADS, 'Zenodo uploads (owner account)')}</li></ul></div>
<div><h2>Site</h2><ul><li><a href="${r}">Home</a></li><li><a href="${r}research/">Research</a></li><li><a href="${r}about/">About</a></li><li><a href="${r}contact/">Contact</a></li></ul></div>
<div><h2>Also</h2><ul><li><a href="${r}investigations/">Investigations</a></li><li><a href="${r}domains/">Domains</a></li><li><a href="${r}publications/">Publications</a></li><li><a href="${r}laboratory/">Laboratory</a></li></ul></div>
</div>
<p class="legal">FUNDANICS is an independent research initiative. It holds no institutional accreditation and claims none. Content is research in progress unless a page states otherwise. Licence: see the ${ext(REPO + '/blob/main/LICENSE', 'repository licence')}.</p>
</div></footer>
<script src="${r}assets/js/nav.js?v=fundanics-atlas-global-dark-20261216" defer></script>
${scripts.map(s => `<script src="${r}assets/js/${s}" defer></script>`).join('\n')}
</body>
</html>
`;
}

const head = (eyebrow, h1, lead, crumbsHtml = '') => `<div class="pagehead"><div class="wrap">${crumbsHtml}<p class="eyebrow">${eyebrow}</p><h1>${h1}</h1>${lead ? `<p class="lead">${lead}</p>` : ''}</div></div>`;
const crumb = (r, trail) => `<nav class="crumbs" aria-label="Breadcrumb"><a href="${r}">Home</a>${trail.map(([h, t]) => ` / ${h ? `<a href="${h}">${t}</a>` : t}`).join('')}</nav>`;

// ---------- numerics for the homepage figure (real J0) ----------
const J0 = x => { const n = 600, h = Math.PI / n; let s = 1 + Math.cos(x * Math.sin(Math.PI)); for (let i = 1; i < n; i++) s += (i % 2 ? 4 : 2) * Math.cos(x * Math.sin(i * h)); return s * h / 3 / Math.PI; };
const zeroN = n => { let a = (n - .25) * Math.PI - .4, b = (n - .25) * Math.PI + .4; for (let i = 0; i < 60; i++) { const m = (a + b) / 2; if (J0(a) * J0(m) <= 0) b = m; else a = m; } return (a + b) / 2; };
function figure() {
  const W = 560, H = 300, L = 40, R = 12, T = 14, B = 34, xm = 15, y0 = -.5, y1 = 1.05;
  const X = v => (L + v / xm * (W - L - R)).toFixed(1), Y = v => (T + (y1 - v) / (y1 - y0) * (H - T - B)).toFixed(1);
  let d = ''; for (let v = 0; v <= xm + 1e-9; v += .1) d += (v === 0 ? 'M' : 'L') + X(v) + ' ' + Y(J0(v));
  let grid = ''; for (let i = 0; i <= 15; i += 3) grid += `<line x1="${X(i)}" y1="${T}" x2="${X(i)}" y2="${H - B}" stroke="#e2e4e7"/><text x="${X(i)}" y="${H - 16}" font-size="12" fill="#555c66" text-anchor="middle">${i}</text>`;
  [-.4, 0, .4, .8].forEach(y => grid += `<line x1="${L}" y1="${Y(y)}" x2="${W - R}" y2="${Y(y)}" stroke="${y === 0 ? '#1b1f24' : '#e2e4e7'}"/><text x="${L - 6}" y="${(+Y(y) + 4)}" font-size="12" fill="#555c66" text-anchor="end">${y.toFixed(1)}</text>`);
  const zs = [1, 2, 3, 4, 5].map(zeroN), dots = zs.map((z, i) => `<circle cx="${X(z)}" cy="${Y(0)}" r="4" fill="#8c2b2b"/>${i < 3 ? `<text x="${X(z)}" y="${+Y(0) + 18}" font-size="11" fill="#8c2b2b" text-anchor="middle">${z.toFixed(3)}</text>` : ''}`).join('');
  return `<svg viewBox="0 0 ${W} ${H}" role="img" aria-labelledby="figt figd" xmlns="http://www.w3.org/2000/svg"><title id="figt">Plot of the Bessel function J0(x)</title><desc id="figd">J0 decreases from 1 at x=0, crossing zero at 2.405, 5.520 and 8.654, with decaying oscillations.</desc>${grid}<path d="${d}" fill="none" stroke="#1f3f8f" stroke-width="2.2"/>${dots}<text x="${W - R}" y="${H - 3}" font-size="12" fill="#444b54" text-anchor="end">x = K/ħω</text><text x="${L + 6}" y="${T + 12}" font-size="13" fill="#444b54">J₀(x)</text></svg>`;
}

// ---------- shared pieces ----------
const recUrl = r => `hypothesis/${r.slug}/`;
const rowHtml = (r, rel, hl = 3) => `<article class="row"><div class="id">${r.id}<br>${r.date}</div><div><h${hl}><a href="${rel}${recUrl(r)}">${esc(r.title)}</a></h${hl}><p>${esc(r.short)}</p>${r.domains.map(d => `<a class="tag" href="${rel}domains/${domSlug(d)}/">${esc(d)}</a>`).join('')}<span class="tag">${esc(r.cls)}</span></div>${badge(r.status)}</article>`;


// ================= HOME =================
{
  const body = `<section class="dark-home">
  <div class="wrap dark-hero">
    <p class="dark-kicker">SCIENTIFIC RESEARCH PLATFORM <span>EST. 2026</span></p>
    <div class="dark-grid">
      <div class="dark-copy">
        <p class="dark-index">FUNDANICS / INDEPENDENT RESEARCH</p>
        <h1>Exploring<br>Fundamental<br><em>Possibilities.</em></h1>
        <p class="dark-lead">An independent platform for investigating physics, matter, time, fields and emergent phenomena.</p>
        <div class="dark-actions">
          <a class="dark-button" href="./research/">Explore Research <span>↗</span></a>
          <a class="dark-outline" href="./about/">Our Approach</a>
        </div>
      </div>
      <div class="orbital-stage orbital-interactive" id="orbital-stage" aria-label="Interactive three-dimensional Earth. Drag to rotate, scroll to zoom, or use the controls." tabindex="0">
        <div class="orbital-cross" aria-hidden="true"></div>
        <div class="orbital-core" aria-hidden="true"><span class="core-texture"></span><span class="core-glint"></span></div>
        <span class="orbit orbit-a" aria-hidden="true"></span><span class="orbit orbit-b" aria-hidden="true"></span><span class="orbit orbit-c" aria-hidden="true"></span>
        <span class="orbital-node node-a" aria-hidden="true"></span><span class="orbital-node node-b" aria-hidden="true"></span><span class="orbital-node node-c" aria-hidden="true"></span>
        <canvas class="orbital-canvas" id="orbital-canvas" aria-hidden="true"></canvas>
        <div class="orbital-controls"><button type="button" id="orbit-reset" aria-label="Reset Earth view" title="Reset view">↺</button><button type="button" id="orbit-pause" aria-label="Pause Earth rotation" title="Pause rotation">Ⅱ</button></div>
        <p class="orbital-hint">DRAG TO ROTATE <span>·</span> SCROLL TO ZOOM</p>
        <div class="orbital-caption"><span>FIG. 001</span><span>FIELD / MATTER / MOTION</span></div>
      </div>
      <nav class="dark-index-nav" aria-label="Research areas">
        <a href="./research/"><span>01</span>Research<i>↗</i></a>
        <a href="./investigations/"><span>02</span>Investigations<i>↗</i></a>
        <a href="./domains/"><span>03</span>Domains<i>↗</i></a>
        <a href="./laboratory/"><span>04</span>Laboratory<i>↗</i></a>
      </nav>
    </div>
    <div class="dark-bottom">
      <a href="./research/"><span class="dark-symbol">⌘</span><span><b>Research</b><small>Indexed papers and records</small></span></a>
      <a href="./investigations/"><span class="dark-symbol">∿</span><span><b>Investigations</b><small>Questions under examination</small></span></a>
      <a href="./publications/"><span class="dark-symbol">⌑</span><span><b>Publications</b><small>Manuscripts and releases</small></span></a>
      <a href="./laboratory/"><span class="dark-symbol">△</span><span><b>Laboratory</b><small>Models and research tools</small></span></a>
    </div>
    <div class="dark-lower">
      <div><p class="dark-kicker">01 / THE INITIATIVE</p><h2>Curiosity is the beginning.<br><em>Evidence is the discipline.</em></h2></div>
      <div><p>FUNDANICS develops scientific questions through literature review, conceptual analysis and mathematical modelling. We distinguish established results from hypotheses, state assumptions, and document what remains unverified.</p><a class="dark-text-link" href="./about/">Discover our approach <span>↗</span></a></div>
    </div>
    <div class="dark-links">
      <span>FUNDANICS / ONLINE PRESENCE</span>
      <div>
        <a href="https://github.com/fundanics" target="_blank" rel="noopener noreferrer">GitHub <small>github.com/fundanics</small></a>
        <a href="https://github.com/ontologicalcipher" target="_blank" rel="noopener noreferrer">Researcher <small>github.com/ontologicalcipher</small></a>
        <a href="https://zenodo.org/records/24654528" target="_blank" rel="noopener noreferrer">Zenodo <small>Research record</small></a>
        <a href="https://ontologicalcipher.github.io/" target="_blank" rel="noopener noreferrer">Ontological Cipher <small>Independent platform</small></a>
      </div>
    </div>
  </div>
</section>`;
  write('index.html', layout({ title: 'FUNDANICS — Independent Scientific Research', desc: 'Independent scientific research exploring physics, matter, time, fields and emergent phenomena through theory, mathematical modelling and investigation.', depth: 0, page: '', body,
    ld: `<script type="application/ld+json">${JSON.stringify({ '@context': 'https://schema.org', '@type': 'ResearchOrganization', name: 'FUNDANICS', url: SITE, founder: { '@type': 'Person', name: 'Kratik Sharma' }, sameAs: [GH_ORG, GH_PERSONAL, OC_URL] })}</script>\n` }));
}

// ================= RESEARCH REPOSITORY =================
const entryHtml = (e, rel) => {
  const p = e.publication;
  const doc = e.document ? `<a class="go" href="${rel}${e.document.path}">${esc(e.document.label)} →</a>` : `<span class="muted">Research document: to be added.</span>`;
  const pub = p && p.platform ? `Publication: ${esc(p.platform)}${p.date ? ' · ' + esc(p.date) : ''}` : 'Publication: To be updated.';
  const doi = p && p.doi ? `DOI: <a href="https://doi.org/${esc(p.doi)}">${esc(p.doi)}</a>` : 'DOI: To be assigned.';
  return `<article class="entry" id="${esc(e.slug)}"><h2><span class="no">${esc(e.index)}</span> — <a href="${rel}${e.page}">${esc(e.title)}</a></h2><p class="desc">${esc(e.description)}</p><p class="doc">${doc}</p><p class="pubmeta${p && p.platform ? '' : ' muted'}">${pub}<br>${doi}</p></article>`;
};
{
  const body = head('Repository', 'Research Repository', 'Indexed research papers, theoretical investigations and scientific publications. Each entry links to its research page and, where one exists, its document.') + `
<div class="wrap" id="research-app" data-root="../"><div class="entries" id="entries">${INDEX.filter(e => e.document && e.document.path).map(e => entryHtml(e, '../')).join('') || '<p class="empty">No research papers have been added yet.</p>'}</div></div><div style="height:4rem"></div>`;
  write('research/index.html', layout({ title: 'Research Repository', desc: 'Index of FUNDANICS research papers, theoretical investigations and scientific publications, with links to each document and its publication details.', depth: 1, page: 'research/', body, scripts: ['research.js'] }));
}

// ================= INVESTIGATIONS INDEX =================
{
  const steps = ['Original question', 'Existing scientific knowledge', 'Proposed mechanism', 'Mathematical formulation', 'Assumptions', 'Physical constraints', 'Contradictions and limitations', 'Testable predictions', 'Experimental requirements', 'Current conclusion'];
  const body = head('Theoretical investigations', 'Investigations', 'Developing unconventional scientific ideas under a fixed structure, so that every idea states what would count against it.') + `
<div class="wrap" style="padding-top:2rem"><div class="rows">${RECORDS.map(r => rowHtml(r, '../', 2)).join('')}</div>
<section class="block" style="margin-top:3rem"><div class="two"><div><h2>The investigation structure</h2><p>Every investigation page uses the same ten fields, plus evidence, references and a version history. A field that has not been developed says so plainly and lists what is needed; nothing is filled in to look complete.</p></div>
<ol>${steps.map(s => `<li>${s}</li>`).join('')}</ol></div></section></div>`;
  write('investigations/index.html', layout({ title: 'Theoretical Investigations', desc: 'FUNDANICS theoretical investigations: structured development of unconventional scientific ideas with explicit assumptions, constraints and testable predictions.', depth: 1, page: 'investigations/', body }));
}

// ================= RECORD PAGES =================
const SEC = [
  ['abstract', 'Abstract'], ['question', 'Original question'], ['knowledge', 'Existing scientific knowledge'], ['mechanism', 'Proposed mechanism and methodology'],
  ['math', 'Mathematical formulation'], ['assumptions', 'Assumptions'], ['constraints', 'Physical constraints'], ['limits', 'Contradictions and limitations'],
  ['predictions', 'Testable predictions'], ['experiments', 'Experimental requirements'], ['evidence', 'Evidence'], ['conclusion', 'Current conclusion'], ['refs', 'References'], ['history', 'Version history'],
];
for (const r of RECORDS) {
  const s = r.sections, rel = '../../';
  const pend = r.needs ? `<p class="pending"><b>Not yet developed in this record.</b> Needed: ${esc(r.needs)}</p>` : `<p class="pending"><b>Not yet developed in this record.</b></p>`;
  const content = {
    abstract: `<p>${r.abstract}</p>`,
    refs: r.refs.length ? `<ol class="refs">${r.refs.map(x => `<li>${x}</li>`).join('')}</ol>${r.refsNote ? `<p class="cite">${r.refsNote}</p>` : ''}` : `<p class="pending"><b>No references compiled yet.</b> References will be added only when they are used, and only from sources that have been checked.</p>`,
    history: `<table class="data"><thead><tr><th>Version</th><th>Date</th><th>Change</th></tr></thead><tbody>${r.history.map(h => `<tr><td>${h.v}</td><td>${h.date}</td><td>${esc(h.note)}</td></tr>`).join('')}</tbody></table>`,
    evidence: s.evidence || `<p class="pending"><b>No evidence entered.</b> This record contains no experimental data and no verified result.</p>`,
  };
  const secHtml = SEC.map(([k, t], i) => `<section id="${k}"><h2><span class="n">${String(i + 1).padStart(2, '0')}</span>${t}</h2>${content[k] || s[k] || pend}</section>`).join('');
  const toc = SEC.map(([k, t]) => `<li><a href="#${k}">${t}</a></li>`).join('');
  const ent = INDEX.find(e => e.slug === r.slug), pb = ent && ent.publication;
  const ph = t => `<span class="muted">${t}</span>`;
  const pubinfo = ent ? `<section class="pubinfo" aria-labelledby="pi"><h2 id="pi">Publication information</h2><dl class="meta"><div><dt>Platform</dt><dd>${pb && pb.platform ? (pb.url ? `<a href="${esc(pb.url)}">${esc(pb.platform)}</a>` : esc(pb.platform)) : ph('To be updated')}</dd></div><div><dt>DOI</dt><dd>${pb && pb.doi ? `<a href="https://doi.org/${esc(pb.doi)}">${esc(pb.doi)}</a>` : ph('To be assigned')}</dd></div><div><dt>Publication date</dt><dd>${pb && pb.date ? esc(pb.date) : ph('To be updated')}</dd></div><div><dt>Document</dt><dd>${ent.document ? `<a href="${ent.document.path.replace('hypothesis/' + r.slug + '/', '')}">PDF</a>` : ph('To be added')}</dd></div><div style="grid-column:1/-1"><dt>Citation</dt><dd>${pb && pb.citation ? esc(pb.citation) : ph('To be updated')}</dd></div></dl></section>` : '';
  const links = r.links ? `<p class="actions" style="margin:.8rem 0 0">${r.links.map(([t, h]) => `<a class="btn ghost" href="${h}">${esc(t)}</a>`).join('')}</p>` : '';
  const body = head('Research record · ' + r.id, esc(r.title), esc(r.short), crumb(rel, [[rel + 'investigations/', 'Investigations'], [null, r.acronym || r.title]])) + `
<div class="wrap"><div style="padding-top:1.4rem">${badge(r.status)}</div>
<dl class="meta"><div><dt>Identifier</dt><dd>${r.id}</dd></div><div><dt>Domain</dt><dd>${r.domains.map(d => `<a href="${rel}domains/${domSlug(d)}/">${esc(d)}</a>`).join(', ')}</dd></div><div><dt>Evidence class</dt><dd>${r.cls}</dd></div><div><dt>Author</dt><dd>${esc(r.author)}</dd></div><div><dt>Date</dt><dd>${r.date}</dd></div><div><dt>Version</dt><dd>${r.version}</dd></div></dl>
${r.banner ? `<div class="banner" role="note">${r.banner}</div>` : (r.needs ? `<div class="banner" role="note">This record is a structured scaffold. Fields marked “not yet developed” are intentionally empty rather than filled with unsupported content.</div>` : '')}
${pubinfo}
<div class="rec"><nav class="toc" aria-label="On this page"><ol>${toc}</ol></nav><article>${secHtml}</article></div></div>`;
  write(`hypothesis/${r.slug}/index.html`, layout({ title: r.title, desc: r.short + ' Status: ' + r.status + '.', depth: 2, page: recUrl(r), body }));
}

// ================= DOMAINS =================
{
  const recsFor = n => RECORDS.filter(r => r.domains.includes(n));
  const idx = head('Scientific domains', 'Domains', 'Ten areas of science and engineering in which FUNDANICS records are organized.') + `<div class="wrap" style="padding:2rem var(--pad) 4rem"><div class="cols">${DOMAINS.map(d => `<a class="cell" href="./${d.slug}/"><h2>${d.name}</h2><p>${d.scope}</p><p style="margin-top:.6rem;color:var(--ink-3)">${recsFor(d.name).length} record${recsFor(d.name).length === 1 ? '' : 's'}</p></a>`).join('')}</div></div>`;
  write('domains/index.html', layout({ title: 'Scientific Domains', desc: 'FUNDANICS scientific domains: physics, mathematics, aerospace, mechanical engineering, chemistry, biology, energy, materials, AI and interdisciplinary research.', depth: 1, page: 'domains/', body: idx }));
  for (const d of DOMAINS) {
    const rs = recsFor(d.name);
    const body = head('Scientific domain', d.name, d.scope, crumb('../../', [['../', 'Domains'], [null, d.name]])) + `<div class="wrap" style="padding:2rem var(--pad) 4rem"><div class="two"><div><h2>Questions that belong here</h2><ul>${d.q.map(q => `<li>${q}</li>`).join('')}</ul><p style="color:var(--ink-3);font-size:.9rem">These are scope examples, not research results.</p></div>
<div><h2>FUNDANICS records in this domain</h2>${rs.length ? `<div class="rows">${rs.map(r => rowHtml(r, '../../')).join('')}</div>` : `<p class="empty">No FUNDANICS record is assigned to ${d.name} yet.</p>`}</div></div></div>`;
    write(`domains/${d.slug}/index.html`, layout({ title: d.name, desc: `FUNDANICS ${d.name}: ${d.scope}`, depth: 2, page: `domains/${d.slug}/`, body }));
  }
}

// ================= PUBLICATIONS =================
{
  const pubs = INDEX.filter(e => e.publication && e.publication.platform);
  const items = pubs.map(e => { const p = e.publication; return `<article class="entry" id="${esc(e.slug)}"><h2>${esc(e.full_title)}</h2><p class="desc">${esc(e.author)}</p><p class="desc">${esc(e.description)}</p><p class="pubmeta">${esc(p.platform)}${p.date ? ' · ' + esc(p.date) : ''}${p.doi ? ` · DOI <a href="https://doi.org/${esc(p.doi)}">${esc(p.doi)}</a>` : ''}</p><p class="doc">${e.document ? `<a class="go" href="../${e.document.path}">PDF →</a> ` : ''}${p.url ? `<a class="go" href="${esc(p.url)}">${esc(p.platform)} record →</a> ` : ''}<a class="go" href="../${e.page}">Research page →</a></p>${p.citation ? `<h3>Citation</h3><pre class="eq" id="cite-${esc(e.slug)}">${esc(p.citation)}</pre><button class="btn ghost" type="button" data-copy="cite-${esc(e.slug)}">Copy citation</button>` : ''}</article>`; }).join('');
  const body = head('Archive', 'Publications', 'Documents that have a formal publication record. An entry appears here only when its publication details exist.') + `<div class="wrap"><div class="entries">${items || '<p class="empty">No formally published documents yet.</p>'}</div><p style="padding:2rem 0 4rem"><a class="go" href="../research/">All research →</a></p></div>`;
  write('publications/index.html', layout({ title: 'Publications', desc: 'FUNDANICS documents with a formal publication record.', depth: 1, page: 'publications/', body }));
}

// ================= LABORATORY =================
{
  const f = (id, label, val, step = 'any', min = '') => `<div><label for="${id}">${label}</label><input id="${id}" type="number" value="${val}" step="${step}"${min !== '' ? ` min="${min}"` : ''} inputmode="decimal"></div>`;
  const o = (id, label) => `<dt>${label}</dt><dd id="${id}">—</dd>`;
  const body = head('Digital laboratory', 'Laboratory', 'Four working tools. Each computes the result it displays, states its model, and says where the model stops being valid.') + `
<div class="wrap" style="padding-top:2rem">
<section class="tool" id="tool-floquet" aria-labelledby="t1"><h2 id="t1">Floquet tunnelling explorer<span class="simp">Simplified model</span></h2>
<p>For the periodically driven 1D tight-binding lattice of the FADH baseline, computes J<sub>eff</sub> = J·J₀(K/ħω) and the growth of a single-site wavepacket, ⟨Δn²⟩ = 2 (J<sub>eff</sub>t/ħ)². <i>Valid for non-interacting, single-band, high-frequency driving (ħω ≫ J). It does not model heating or micromotion.</i> Enter K and ħω in the same energy unit.</p>
<div class="grid"><div class="fields">${f('f-K', 'Drive amplitude K', 2.4048, '0.01', 0)}${f('f-hw', 'Photon energy ħω', 1, '0.01', 0.001)}${f('f-J', 'Bare tunnelling J', 0.1, '0.01', 0)}
<div class="out"><dl>${o('o-x', 'x = K/ħω')}${o('o-j0', 'J₀(x)')}${o('o-jeff', 'J_eff')}${o('o-zero', 'Nearest zero')}${o('o-spread', '⟨Δn²⟩ / (Jt/ħ)²')}</dl></div><p id="f-warn" role="status" style="color:var(--s-disproven);margin:0"></p></div>
<div><canvas id="f-canvas" width="640" height="360" role="img" aria-label="Plot of J0(x) with the current x marked by a dashed line"></canvas><p class="cite" style="margin-top:.5rem">Zeros: <span class="mono" id="zeros"></span></p></div></div></section>

<section class="tool" id="tool-vehicle" aria-labelledby="t2"><h2 id="t2">Vehicle momentum and power bounds<span class="simp">Simplified model</span></h2>
<p>Standard lower bounds for the vehicle record: weight to be supported, ideal hover power by momentum theory, cruise drag power, and the power needed if thrust came only from emitted radiation. <i>These are bounds, not a design: they assume ideal actuator-disk lift and constant drag coefficient.</i></p>
<div class="grid"><div class="fields">${f('v-m', 'Mass (kg)', 100, 'any', 0)}${f('v-g', 'Gravity (m/s²)', 9.81, '0.01', 0)}${f('v-A', 'Actuator disk area A (m²)', 1, 'any', 0.0001)}${f('v-rho', 'Air density ρ (kg/m³)', 1.225, '0.001', 0.001)}${f('v-cd', 'Drag coefficient C_d', 0.5, '0.01', 0)}${f('v-Af', 'Frontal area (m²)', 1, 'any', 0)}${f('v-v', 'Speed (km/h)', 500, 'any', 0)}</div>
<div class="out"><dl>${o('p-T', 'Weight / required lift T')}${o('p-hover', 'Ideal hover power  T^1.5/√(2ρA)')}${o('p-vel', 'Speed')}${o('p-drag', 'Drag force  ½ρC_dA v²')}${o('p-dragP', 'Drag power')}${o('p-rad', 'Power if thrust were radiation only (T·c)')}${o('p-radT', 'Radiation thrust per watt (1/c)')}</dl></div></div></section>

<section class="tool" id="tool-dipole" aria-labelledby="t3"><h2 id="t3">Dipole force scale<span class="simp">Simplified model</span></h2>
<p>For two coaxial, aligned point magnetic dipoles, F = 3μ₀m₁m₂/(2πr⁴). Given a target force and separation, computes the required product of moments, the moment each would need if equal, and compares it to a reference strongly magnetized sphere. <i>Valid only for r much larger than the sphere size; static fields only; the force is internal to the pair and does not support the pair’s weight.</i></p>
<div class="grid"><div class="fields">${f('d-F', 'Target force F (N)', 981, 'any', 0)}${f('d-r', 'Separation r (m)', 500, 'any', 0.001)}<p class="cite">Reference sphere: NdFeB, radius 1 m, magnetization ≈ 1×10⁶ A/m (assumed round figure for scale only).</p></div>
<div class="out"><dl>${o('d-prod', 'Required m₁m₂')}${o('d-eq', 'Each moment if equal')}${o('d-ref', 'Reference sphere moment')}${o('d-ratio', 'Required ÷ reference')}${o('d-fref', 'Force between two reference spheres at this r')}</dl></div></div></section>

<section class="tool" id="tool-relation" aria-labelledby="t4"><h2 id="t4">Numerical relation checker (SDSF)<span class="simp">Simplified model</span></h2>
<p>Evaluates a proposed linear relation R = c·D★ with uncertainty propagation and compares a measured R. Defaults use the recorded coefficient 389.17; <b>D★ and R are not yet defined in the SDSF record</b>, so the default numbers are placeholders for the arithmetic only. <i>One consistent data point is not evidence for a relation; use independent data not used to fix c.</i></p>
<div class="grid"><div class="fields">${f('r-D', 'D★ value', 1)}${f('r-sD', 'σ(D★)', 0.01, 'any', 0)}${f('r-c', 'Coefficient c', 389.17)}${f('r-sc', 'σ(c)', 0.01, 'any', 0)}${f('r-Rm', 'Measured R', 389)}${f('r-sR', 'σ(R)', 1, 'any', 0)}</div>
<div class="out"><dl>${o('r-pred', 'Predicted R = c·D★')}${o('r-diff', 'Measured − predicted')}${o('r-z', 'Deviation')}</dl><p id="r-msg" role="status" style="margin:.8rem 0 0"></p></div></div></section>
<noscript><p class="empty">The laboratory tools need JavaScript.</p></noscript>
</div><div style="height:3rem"></div>`;
  write('laboratory/index.html', layout({ title: 'Laboratory', desc: 'FUNDANICS laboratory: working calculators for Floquet tunnelling, vehicle momentum and power bounds, dipole force scale and numerical relation checking.', depth: 1, page: 'laboratory/', body, scripts: ['lab.js'] }));
}

// ================= ABOUT =================
{
  const body = head('Institution', 'About FUNDANICS', 'An independent initiative exploring fundamental questions about physical reality through inquiry, mathematical modelling and original hypothesis development.') + `
<div class="wrap" style="padding:2rem var(--pad) 4rem"><div class="two"><div>
<h2>Philosophy</h2><p>Question the established. Examine the unexplored. Verify through science. Established knowledge is examined, not dismissed; new ideas are developed, not assumed.</p>
<h2>Mission and long-term vision</h2><p>To host original investigations, mathematical models, technical publications, interactive scientific tools, experimental records and, in time, collaborative research, in one place with consistent standards.</p>
<h2>Research methodology</h2><p>Each investigation identifies a question, establishes relevant foundations, develops a model with explicit assumptions, derives consequences, and determines what evidence could support or falsify the proposal.</p>
<h2>Scientific integrity</h2><ul><li>No fabricated citations, data, equations or results.</li><li>Separation of established science from mathematical results, hypotheses and speculation.</li><li>Limitations and contradictions are stated in the record, not buried.</li><li>No claim of institutional accreditation. FUNDANICS is independent and unaffiliated.</li><li>AI tools may assist drafting and computation; their output is never treated as evidence.</li></ul></div>
<div><h2>Research standards</h2><p><b>Status</b> (what we believe about the claim)</p><table class="data"><tbody>${STATUSES.map(s => `<tr><td>${badge(s.key)}</td><td>${s.def}</td></tr>`).join('')}</tbody></table>
<p><b>Evidence class</b> (what kind of work it is)</p><table class="data"><tbody>${CLASSES.map(c => `<tr><td><b>${c.key}</b></td><td>${c.def}</td></tr>`).join('')}</tbody></table>
<h2>Other sections</h2><p><a href="../investigations/">Investigations</a> · <a href="../domains/">Domains</a> · <a href="../publications/">Publications</a> · <a href="../laboratory/">Laboratory</a></p><h2>Founder</h2><p>Founded by Kratik Sharma (Ontological Cipher). <a href="https://github.com/ontologicalcipher">github.com/ontologicalcipher</a></p></div></div></div>`;
  write('about/index.html', layout({ title: 'About', desc: 'About FUNDANICS: institutional philosophy, research methodology, scientific integrity standards, mission and long-term vision.', depth: 1, page: 'about/', body }));
}

// ================= CONTACT =================
{
  const opt = a => a.map(x => `<option>${x}</option>`).join('');
  const body = head('Collaboration', 'Contact and Collaboration', 'Propose a collaboration, submit research for consideration, report an error, or ask a question.') + `
<div class="wrap" style="padding:2rem var(--pad) 4rem"><div class="two"><form id="contact-form" data-issues="${REPO}/issues/new" class="fields" aria-label="Collaboration and submission">
<div><label for="kind">Type</label><select id="kind" name="kind" required>${opt(['Collaboration', 'Research submission', 'Correction', 'Question'])}</select></div>
<div><label for="domain">Domain</label><select id="domain" name="domain">${opt(DOMAINS.map(d => d.name))}</select></div>
<div><label for="name">Name / affiliation (optional)</label><input id="name" name="name" type="text" autocomplete="name"></div>
<div><label for="subject">Subject</label><input id="subject" name="subject" type="text" required></div>
<div><label for="message">Message</label><textarea id="message" name="message" required></textarea></div>
<button class="btn" type="submit">Prepare GitHub issue</button>
<div id="contact-out" hidden class="banner" role="status">Your message is ready. <a href="${REPO}/issues/new" target="_blank" rel="noopener">Open the prefilled issue on GitHub</a> and press “Submit new issue” there. A GitHub account is required.</div></form>
<div><h2>How this works</h2><p>This site has no server, so nothing is sent from this page. The form builds a prefilled issue in the FUNDANICS repository, which is the project’s public contact channel.</p><p class="banner">Issues are <b>public</b>. Do not include private information.</p><p>Submissions should state the question, the assumptions, the equations or data, and what would count against the proposal. See the <a href="../about/">research standards</a>.</p><p><a href="${REPO}/issues">Existing issues</a> · <a href="https://github.com/ontologicalcipher">GitHub profile</a></p></div></div></div>`;
  write('contact/index.html', layout({ title: 'Contact and Collaboration', desc: 'Contact FUNDANICS to propose a collaboration, submit research, report an error or ask a question.', depth: 1, page: 'contact/', body }));
}

// ================= 404 =================
{
  let h = layout({ title: 'Page not found', desc: 'Page not found.', depth: 0, page: '404.html', body: head('Error 404', 'Page not found', 'That address does not exist on FUNDANICS. Return to the research repository or the home page.') + `<div class="wrap" style="padding:2rem var(--pad) 5rem"><p class="actions"><a class="btn" href="research/">Research Repository</a><a class="btn ghost" href="./">Home</a></p></div>` });
  // 404 is served at arbitrary depths: set <base> to the site root before any relative URL.
  h = h.replace('<link rel="canonical"', '<script>document.write(\'<base href="\'+(location.pathname.indexOf("/fundanics/")===0?"/fundanics/":"/")+\'">\')</script>\n<link rel="canonical"');
  write('404.html', h);
}

// ================= static files =================
write('assets/favicon.svg', `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 64 64"><rect width="64" height="64" fill="#1b1f24"/><path d="M18 16h30v8H27v8h17v8H27v12h-9z" fill="#fff"/><rect x="44" y="44" width="6" height="6" fill="#6c8cff"/></svg>\n`);
const urls = ['', 'research/', 'investigations/', 'domains/', 'publications/', 'laboratory/', 'about/', 'contact/', ...RECORDS.map(recUrl), ...DOMAINS.map(d => `domains/${d.slug}/`)];
write('sitemap.xml', `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n${urls.map(u => `  <url><loc>${SITE}${u}</loc><lastmod>${BUILD_DATE}</lastmod></url>`).join('\n')}\n</urlset>\n`);
write('robots.txt', `User-agent: *\nAllow: /\n\nSitemap: ${SITE}sitemap.xml\n`);
write('.nojekyll', '');
write('render.yaml', `services:\n  - type: web\n    name: fundanics\n    runtime: static\n    buildCommand: echo "static site, no build"\n    staticPublishPath: .\n    headers:\n      - path: /*\n        name: X-Content-Type-Options\n        value: nosniff\n      - path: /*\n        name: Referrer-Policy\n        value: strict-origin-when-cross-origin\n`);
console.log('built', urls.length + 1, 'pages');
