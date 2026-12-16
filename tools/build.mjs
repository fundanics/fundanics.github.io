// FUNDANICS static site generator. Run from repo root: node tools/build.mjs
// Output is plain HTML/CSS/JS with relative links (works on GitHub Pages /fundanics/ and on Render root).
import fs from 'node:fs';
import path from 'node:path';
import { SITE, REPO, ZENODO, DOI, BUILD_DATE, STATUSES, CLASSES, DOMAINS, RECORDS, PUBLICATIONS, PUB_TYPES } from './content.mjs';

const OUT = path.resolve(import.meta.dirname, '..');
const write = (p, s) => { const f = path.join(OUT, p); fs.mkdirSync(path.dirname(f), { recursive: true }); fs.writeFileSync(f, s); };
const esc = s => String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
const statusCls = k => STATUSES.find(s => s.key === k).cls;
const badge = k => `<span class="badge ${statusCls(k)}">${esc(k)}</span>`;
const slug = n => n.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '');
const domSlug = n => DOMAINS.find(d => d.name === n).slug;

const NAV = [['research/', 'Research'], ['investigations/', 'Investigations'], ['domains/', 'Domains'], ['publications/', 'Publications'], ['laboratory/', 'Laboratory'], ['about/', 'About'], ['contact/', 'Contact']];

function layout({ title, desc, depth, page, body, scripts = [], crumbs = '', ld = '' }) {
  const r = depth ? '../'.repeat(depth) : './';
  const canon = SITE + page;
  const nav = NAV.map(([h, t]) => `<a href="${r}${h}"${page.startsWith(h) ? ' aria-current="page"' : ''}>${t}</a>`).join('');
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
<meta name="theme-color" content="#ffffff">
<link rel="icon" href="${r}assets/favicon.svg" type="image/svg+xml">
<link rel="stylesheet" href="${r}assets/css/style.css">
${ld}</head>
<body>
<a class="skip" href="#main">Skip to main content</a>
<header class="site-header"><div class="wrap hbar">
<a class="brand" href="${r}">FUNDANICS<small>Independent Research Platform</small></a>
<button class="menu-btn" id="menu-btn" aria-expanded="false" aria-controls="site-nav">Menu</button>
<nav class="nav" id="site-nav" aria-label="Primary">${nav}
<form class="hsearch" role="search" action="${r}research/" method="get"><label class="sr" for="hq" style="position:absolute;left:-999px">Search research</label><input id="hq" type="search" name="q" placeholder="Search research" autocomplete="off"><button type="submit">Search</button></form>
</nav></div></header>
<main id="main">
${(crumbs + body).replace(/<pre class="eq"/g, '<pre class="eq" tabindex="0"')}
</main>
<footer class="site-footer"><div class="wrap">
<div class="fgrid">
<div><h2>FUNDANICS</h2><p>Question the established. Examine the unexplored. Verify through science.</p><p>An independent research initiative founded by Kratik Sharma.</p></div>
<div><h2>Explore</h2><ul><li><a href="${r}research/">Research</a></li><li><a href="${r}investigations/">Investigations</a></li><li><a href="${r}domains/">Domains</a></li><li><a href="${r}publications/">Publications</a></li></ul></div>
<div><h2>Platform</h2><ul><li><a href="${r}laboratory/">Laboratory</a></li><li><a href="${r}about/">About</a></li><li><a href="${r}contact/">Contact</a></li><li><a href="${r}sitemap.xml">Sitemap</a></li></ul></div>
<div><h2>Elsewhere</h2><ul><li><a href="${REPO}">Repository</a></li><li><a href="https://github.com/ontologicalcipher">github.com/ontologicalcipher</a></li><li><a href="https://github.com/fundanics">github.com/fundanics</a></li><li><a href="https://ontologicalcipher.github.io">ontologicalcipher.github.io</a></li><li><a href="${ZENODO}">Zenodo</a></li></ul></div>
</div>
<p class="legal">FUNDANICS is an independent research initiative. It holds no institutional accreditation and claims none. Content is research in progress unless a record states otherwise; see each record’s status and evidence class. Research documents are licensed as stated in the <a href="${REPO}/blob/main/LICENSE">repository licence</a>.</p>
</div></footer>
<script src="${r}assets/js/nav.js" defer></script>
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

// ---------- research index data ----------
const dataset = [
  ...RECORDS.map(r => ({ id: r.id, title: r.title, acronym: r.acronym || '', type: 'Investigation', domains: r.domains, status: r.status, statusCls: statusCls(r.status), cls: r.cls, author: r.author, date: r.date, abstract: r.abstract.replace(/<[^>]+>/g, ''), url: recUrl(r), keywords: r.keywords })),
  ...PUBLICATIONS.map(p => ({ id: p.id, title: p.title, acronym: 'FADH', type: p.type, domains: p.domains, status: p.status, statusCls: statusCls(p.status), cls: p.cls, author: p.authors, date: p.date, abstract: p.abstract, url: 'publications/#' + p.id.toLowerCase(), keywords: p.keywords })),
].map(d => ({ ...d, allStatuses: STATUSES.map(s => s.key), allClasses: CLASSES.map(c => c.key) }));
write('data/research.json', JSON.stringify(dataset.map(({ allStatuses, allClasses, ...d }) => d), null, 2) + '\n');

// ================= HOME =================
{
  const stats = [[RECORDS.length, 'research records'], [PUBLICATIONS.length, 'published manuscript'], [4, 'working laboratory tools'], [DOMAINS.length, 'scientific domains'], [STATUSES.length, 'status categories']];
  const body = `
<section class="hero"><div class="wrap hero-grid">
<div><p class="eyebrow">Independent Scientific Research &amp; Exploration Platform</p>
<h1>FUNDANICS</h1>
<p class="lead">A research platform for unexplored scientific questions, mathematical and theoretical models, and the honest examination of what is and is not yet known.</p>
<p class="motto">Question the established.<br>Examine the unexplored.<br>Verify through science.</p>
<div class="actions"><a class="btn" href="./research/">Browse research</a><a class="btn ghost" href="./laboratory/">Open the laboratory</a></div></div>
<figure class="hero-fig fig" style="margin:0">${figure()}<figcaption><b>Figure 1.</b> J₀(x), the factor that renormalizes nearest-neighbour tunnelling in the FADH baseline model, J<sub>eff</sub> = J·J₀(K/ħω). Established Floquet physics; computed numerically. Zeros marked (first: 2.405).</figcaption></figure>
</div></section>

<section class="block"><div class="wrap"><p class="eyebrow">Epistemic standard</p><h2>Every claim carries its status</h2>
<p class="lead" style="margin-bottom:1.6rem">FUNDANICS never presents speculation as fact. Each record is labelled with one of five statuses, and with the kind of evidence behind it.</p>
<div class="rail">${STATUSES.map(s => `<div>${badge(s.key)}<br>${s.def}</div>`).join('')}</div></div></section>

<section class="block soft"><div class="wrap"><div class="sec-head"><div><p class="eyebrow">Active investigations</p><h2>Research portfolio</h2></div><a href="./research/">All research →</a></div>
<div class="rows">${RECORDS.map(r => rowHtml(r, './')).join('')}</div></div></section>

<section class="block"><div class="wrap two">
<div><p class="eyebrow">Featured research</p><h2>FADH: the Atomic Decoupling Hypothesis</h2>
<p>Can a controlled time-periodic drive temporarily and reversibly modify effective interactions in an atomic system? The Floquet baseline is established physics: tunnelling in a driven lattice is renormalized by a Bessel function. The extension to selective, reversible modification of broader interactions is an unverified hypothesis, with a falsifiable experimental roadmap.</p>
<div class="actions"><a class="btn" href="./hypothesis/fadh/">Read the record</a><a class="btn ghost" href="./laboratory/#tool-floquet">Try the J<sub>eff</sub> tool</a></div></div>
<div><p class="eyebrow">Recent publications</p><h2>Publications</h2>
${PUBLICATIONS.map(p => `<p><b>${esc(p.title)}</b><br><span style="color:var(--ink-3);font-size:.9rem">${esc(p.authors)} · ${p.date} · v${p.version}</span></p><p><a href="${ZENODO}">Zenodo record</a> · <a href="${DOI}">DOI</a> · <a href="./hypothesis/fadh/paper/FUNDANICS_FADH.pdf">PDF</a></p>`).join('')}
<p><a href="./publications/">Publication archive →</a></p></div>
</div></section>

<section class="block soft"><div class="wrap"><div class="sec-head"><div><p class="eyebrow">Scientific disciplines</p><h2>Domains</h2></div><a href="./domains/">All domains →</a></div>
<div class="cols">${DOMAINS.map(d => `<a class="cell" href="./domains/${d.slug}/"><h3>${d.name}</h3><p>${d.scope}</p></a>`).join('')}</div></div></section>

<section class="block"><div class="wrap two">
<div><p class="eyebrow">Platform facts</p><h2>The record, counted</h2><p style="color:var(--ink-3);font-size:.9rem">Counts are generated from the site’s own data. No usage or impact statistics are claimed.</p>
<div class="stats">${stats.map(([n, l]) => `<div class="stat"><b>${n}</b><span>${l}</span></div>`).join('')}</div></div>
<div><p class="eyebrow">Editorial announcements</p><h2>Notes</h2><ul class="news">
<li><time datetime="2026-12-16">2026-12-16</time><span>FUNDANICS rebuilt as a research platform: searchable repository, six research records, domain pages and a laboratory of working tools. The FADH summary page moved to <a href="./hypothesis/fadh/">hypothesis/fadh/</a>.</span></li>
<li><time datetime="2026-11-29">2026-11-29</time><span>FADH manuscript v1.0 released on <a href="${ZENODO}">Zenodo</a>.</span></li></ul></div>
</div></section>`;
  write('index.html', layout({ title: 'FUNDANICS — Independent Scientific Research & Exploration Platform', desc: 'FUNDANICS is an independent scientific research platform: theoretical investigations, mathematical models, publications and working laboratory tools, with strict separation of established science from hypothesis.', depth: 0, page: '', body,
    ld: `<script type="application/ld+json">${JSON.stringify({ '@context': 'https://schema.org', '@type': 'ResearchOrganization', name: 'FUNDANICS', url: SITE, founder: { '@type': 'Person', name: 'Kratik Sharma' }, sameAs: ['https://github.com/ontologicalcipher/fundanics', 'https://github.com/fundanics'] })}</script>\n` }));
}

// ================= RESEARCH REPOSITORY =================
{
  const body = head('Repository', 'Research', 'Search and filter every FUNDANICS record and publication. Status and evidence class are shown on each entry.') + `
<div class="wrap" id="research-app" data-root="../">
<form id="search-form" class="filters" role="search" aria-label="Filter research" action="#" onsubmit="return false">
<div class="q"><label for="q">Search</label><input id="q" type="search" placeholder="Title, ID, keyword, domain…" autocomplete="off"></div>
<div><label for="f-domain">Domain</label><select id="f-domain"><option value="">All</option></select></div>
<div><label for="f-status">Status</label><select id="f-status"><option value="">All</option></select></div>
<div><label for="f-class">Evidence class</label><select id="f-class"><option value="">All</option></select></div>
<div><label for="f-type">Type</label><select id="f-type"><option value="">All</option></select></div>
<div><label for="f-sort">Sort</label><select id="f-sort"><option value="id">Identifier</option><option value="newest">Newest</option><option value="title">Title</option></select></div>
<div><button type="button" class="btn ghost" id="f-reset">Reset</button></div>
</form>
<p class="count" id="count" role="status" aria-live="polite"></p>
<div class="rows" id="results"></div>
<noscript><div class="empty">Search and filters need JavaScript. Browse the <a href="../investigations/">investigations</a> directly.</div></noscript>
<script type="application/json" id="research-data">${JSON.stringify(dataset).replace(/</g, '\\u003c')}</script>
</div><div style="height:4rem"></div>`;
  write('research/index.html', layout({ title: 'Research', desc: 'Searchable FUNDANICS research repository with filters for scientific domain, status and evidence class.', depth: 1, page: 'research/', body, scripts: ['research.js'] }));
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
  const links = r.links ? `<p class="actions" style="margin:.8rem 0 0">${r.links.map(([t, h]) => `<a class="btn ghost" href="${h}">${esc(t)}</a>`).join('')}</p>` : '';
  const body = head('Research record · ' + r.id, esc(r.title), esc(r.short), crumb(rel, [[rel + 'investigations/', 'Investigations'], [null, r.acronym || r.title]])) + `
<div class="wrap"><div style="padding-top:1.4rem">${badge(r.status)}</div>
<dl class="meta"><div><dt>Identifier</dt><dd>${r.id}</dd></div><div><dt>Domain</dt><dd>${r.domains.map(d => `<a href="${rel}domains/${domSlug(d)}/">${esc(d)}</a>`).join(', ')}</dd></div><div><dt>Evidence class</dt><dd>${r.cls}</dd></div><div><dt>Author</dt><dd>${esc(r.author)}</dd></div><div><dt>Date</dt><dd>${r.date}</dd></div><div><dt>Version</dt><dd>${r.version}</dd></div></dl>
${r.banner ? `<div class="banner" role="note">${r.banner}</div>` : (r.needs ? `<div class="banner" role="note">This record is a structured scaffold. Fields marked “not yet developed” are intentionally empty rather than filled with unsupported content.</div>` : '')}
${links}
<div class="rec"><nav class="toc" aria-label="On this page"><ol>${toc}</ol></nav><article>${secHtml}</article></div></div>`;
  write(`hypothesis/${r.slug}/index.html`, layout({ title: r.title, desc: r.short + ' Status: ' + r.status + '.', depth: 2, page: recUrl(r), body }));
}

// ================= DOMAINS =================
{
  const recsFor = n => RECORDS.filter(r => r.domains.includes(n));
  const idx = head('Scientific domains', 'Domains', 'Ten areas of science and engineering in which FUNDANICS records are organized.') + `<div class="wrap" style="padding:2rem var(--pad) 4rem"><div class="cols">${DOMAINS.map(d => `<a class="cell" href="./${d.slug}/"><h2>${d.name}</h2><p>${d.scope}</p><p style="margin-top:.6rem;color:var(--ink-3)">${recsFor(d.name).length} record${recsFor(d.name).length === 1 ? '' : 's'}</p></a>`).join('')}</div></div>`;
  write('domains/index.html', layout({ title: 'Scientific Domains', desc: 'FUNDANICS scientific domains: physics, mathematics, aerospace, mechanical engineering, chemistry, biology, energy, materials, AI and interdisciplinary research.', depth: 1, page: 'domains/', body: idx }));
  for (const d of DOMAINS) {
    const rs = recsFor(d.name), pubs = PUBLICATIONS.filter(p => p.domains.includes(d.name));
    const body = head('Scientific domain', d.name, d.scope, crumb('../../', [['../', 'Domains'], [null, d.name]])) + `<div class="wrap" style="padding:2rem var(--pad) 4rem"><div class="two"><div><h2>Questions that belong here</h2><ul>${d.q.map(q => `<li>${q}</li>`).join('')}</ul><p style="color:var(--ink-3);font-size:.9rem">These are scope examples, not research results.</p></div>
<div><h2>FUNDANICS records in this domain</h2>${rs.length ? `<div class="rows">${rs.map(r => rowHtml(r, '../../')).join('')}</div>` : `<p class="empty">No FUNDANICS record is assigned to ${d.name} yet.</p>`}
${pubs.length ? `<h3 style="margin-top:1.5rem">Publications</h3><ul>${pubs.map(p => `<li><a href="../../publications/#${p.id.toLowerCase()}">${esc(p.title)}</a></li>`).join('')}</ul>` : ''}</div></div></div>`;
    write(`domains/${d.slug}/index.html`, layout({ title: d.name, desc: `FUNDANICS ${d.name}: ${d.scope}`, depth: 2, page: `domains/${d.slug}/`, body }));
  }
}

// ================= PUBLICATIONS =================
{
  const bib = `@misc{sharma2026fadh,\n  author    = {Sharma, Kratik},\n  title     = {The FUNDANICS Atomic Decoupling Hypothesis (FADH): Theoretical Foundations, Floquet-Engineered Coupling Modulation, and an Experimental Verification Roadmap},\n  year      = {2026},\n  version   = {1.0},\n  publisher = {Zenodo},\n  doi       = {10.5281/zenodo.24654528},\n  url       = {${ZENODO}}\n}`;
  const groups = PUB_TYPES.map(t => {
    const items = PUBLICATIONS.filter(p => p.type === t);
    return `<section class="block" style="padding:2rem 0"><h2>${t}${t.endsWith('s') ? '' : 's'}</h2>${items.length ? items.map(p => `<article id="${p.id.toLowerCase()}" class="row"><div class="id">${p.id}<br>${p.date}<br>v${p.version}</div><div><h3>${esc(p.title)}</h3><p>${esc(p.authors)}</p><p>${esc(p.abstract)}</p><p>${p.doi ? `DOI <a href="${DOI}">${p.doi}</a> · ` : ''}<a href="${ZENODO}">Zenodo</a> · <a href="../hypothesis/fadh/paper/FUNDANICS_FADH.pdf">PDF</a> · <a href="../hypothesis/${p.record}/">Research record</a></p><span class="tag">${p.cls}</span><span class="tag">Not peer-reviewed</span></div>${badge(p.status)}</article>`).join('') : '<p class="empty" style="text-align:left">No entries yet.</p>'}</section>`;
  }).join('');
  const body = head('Archive', 'Publications', 'Research papers, technical reports, scientific notes, experimental records and reviews. Entries appear only when a document exists.') + `<div class="wrap">${groups}
<section class="block" style="padding:2rem 0 4rem"><h2>Cite the FADH manuscript</h2><pre class="eq" id="bib">${esc(bib)}</pre><button class="btn ghost" data-copy="bib" type="button">Copy BibTeX</button> <a class="btn ghost" href="${REPO}/blob/main/CITATION.cff">CITATION.cff</a></section></div>`;
  write('publications/index.html', layout({ title: 'Publications', desc: 'FUNDANICS publication archive: research papers, technical reports, scientific notes, experimental records and reviews.', depth: 1, page: 'publications/', body }));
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
<h2>Founder</h2><p>Founded by Kratik Sharma (Ontological Cipher). <a href="https://github.com/ontologicalcipher">github.com/ontologicalcipher</a></p></div></div></div>`;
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
  let h = layout({ title: 'Page not found', desc: 'Page not found.', depth: 0, page: '404.html', body: head('Error 404', 'Page not found', 'That address does not exist on FUNDANICS. Try search, or return to the home page.') + `<div class="wrap" style="padding:2rem var(--pad) 5rem"><form action="research/" method="get" role="search" class="actions"><label for="nq" style="position:absolute;left:-999px">Search research</label><input id="nq" type="search" name="q" placeholder="Search research" style="max-width:24rem"><button class="btn" type="submit">Search</button><a class="btn ghost" href="./">Home</a></form></div>` });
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
