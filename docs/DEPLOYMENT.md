# Deploying FUNDANICS

The site is plain static files. No build step is required to deploy; `node tools/build.mjs` only regenerates pages from `tools/content.mjs`.

## Edit and rebuild
```bash
node tools/build.mjs                       # Node 18+; regenerates all pages, sitemap, data
python3 tools/test.py                      # optional; needs: pip install playwright && playwright install chromium
python3 -m http.server 8000                # preview at http://localhost:8000/
```
Edit research content in `tools/content.mjs` (never edit generated `*.html` by hand; changes will be overwritten). Styles: `assets/css/style.css`. Tools: `assets/js/lab.js`.

## GitHub Pages
1. Repository **Settings → Pages**.
2. Source: **Deploy from a branch**, branch `main`, folder `/ (root)`. Save.
3. After a minute the site is at `https://ontologicalcipher.github.io/fundanics/`.
All links are relative, so the `/fundanics/` subpath works. `.nojekyll` is included.

## Render (Static Site)
1. **New → Static Site**, connect `ontologicalcipher/fundanics`.
2. Build command: leave empty (or `echo static`). Publish directory: `.`
(`render.yaml` is included if you prefer a Blueprint.) The site then serves from the domain root; links work unchanged.

## Publishing these changes
```bash
cd fundanics
git status
git push origin main
```
The changes are already committed on a local branch in the delivered folder (see the commit message). Review `git show --stat HEAD` first.

## Adding a paper to the research index
1. Put the document in the paper's directory, e.g. `hypothesis/<slug>/paper/<file>.pdf`.
2. Append an entry to `data/research.json` (copy an existing one). Set `index`, `slug`, `title`, `description`, `page`, and `document`. **Only entries with a real document path appear in the Research Repository**; concepts without a paper stay in Investigations, not in the paper index. Leave `publication` as `null` until publication details exist; then fill `platform`, `doi`, `date`, `url`, and `citation`. Never enter a DOI or date that does not exist.
3. If the paper needs its own research page, add a record in `tools/content.mjs` with the same `slug`.
4. `node tools/build.mjs`, then `python3 tools/test.py`.
The research page re-renders its list from `data/research.json` in the browser, so on a deployed site the index follows the JSON; the build also pre-renders it for no-JS visitors and search engines.

## Adding a research record
Add an object to `RECORDS` in `tools/content.mjs` (copy FAME as a minimal template), run `node tools/build.mjs`, then `python3 tools/test.py`. Leave unwritten fields out of `sections`: the page will show "not yet developed". Update `status` only when the evidence supports it.
