# Deploying FUNDANICS

The site is plain static files. No build step is required to deploy; `node tools/build.mjs` only regenerates pages from `tools/content.mjs`.

## Edit and rebuild
```bash
node tools/build.mjs                       # Node 18+; regenerates all pages, sitemap, data
python3 tools/test.py                      # optional; needs: pip install playwright && playwright install chromium
python3 -m http.server 8000                # preview at http://localhost:8000/
```
Edit research content in `tools/content.mjs` (never edit generated `*.html` by hand; changes will be overwritten). Styles: `assets/css/style.css`. Tools: `assets/js/lab.js`.

## Appearance and language preferences

The public site offers a shared **Night / Day / Auto** control. Night preserves the existing warm, dark FUNDANICS visual identity and is the first-visit default. Day switches the public pages to a light palette. Auto follows the operating-system colour preference. The selected mode is saved in browser local storage.

The header language selector offers 36 languages: Arabic, Bengali, Chinese (Simplified and Traditional), Dutch, Filipino, French, German, Greek, Gujarati, Hebrew, Hindi, Indonesian, Italian, Japanese, Kannada, Korean, Malayalam, Malay, Marathi, Nepali, Persian, Polish, Portuguese, Punjabi, Russian, Spanish, Swahili, Swedish, Tamil, Telugu, Thai, Turkish, Ukrainian, Urdu and Vietnamese. English remains the original language.

Selecting a language opens the current page in Google Translate's full-page website translation flow. This is machine translation, not human-reviewed scientific translation. Equations, technical terms, citations and scientific nuance can be mistranslated. Use the English original as the authoritative research text. Availability of website translation can vary by region and browser; the browser's built-in page translation is an alternative.

## GitHub Pages
1. Repository **Settings → Pages**.
2. Source: **Deploy from a branch**, branch `main`, folder `/ (root)`. Save.
3. After a minute the site is at `https://fundanics.github.io/`.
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


## Cloudflare Pages and live research database

Production hosting is Cloudflare Pages at **https://fundanics.pages.dev/**. The project is connected to this repository's `main` branch and rebuilds with:

```bash
node tools/build.mjs
```

The public site reads its catalogue from the Supabase view `public.public_research_catalogue` using the project's publishable key. This key is intentionally public and is restricted by PostgreSQL Row Level Security. Do not place a Supabase secret/service-role key in site assets, GitHub, or browser JavaScript.

The live catalogue powers the Research Repository, Investigations, Publications, Domains and individual domain/record metadata. Pre-rendered HTML and `data/research.json` remain as an offline fallback. Research PDFs remain hosted with the static site; Supabase Storage is not used for the current catalogue.

Database project: `yxwvtwioyefnvopwbpfk` (Mumbai region, Free plan). Schema changes should be applied as reviewed Supabase migrations. Keep RLS enabled for every table in exposed schemas, and test public access as the `anon` role after changes.

The GitHub Pages URL is retained only as a fallback until the production domain migration is fully complete.

## Research administration

The private administration console is available at **https://fundanics.pages.dev/admin/**.

- Sign-in uses a one-time Supabase email link sent to the invited and email-confirmed administrator account. Invite `thefundanics@gmail.com` from Supabase Dashboard → Authentication → Users before first login; the console does not permit public sign-up.
- In Supabase Dashboard → Authentication → URL Configuration, set the Site URL to `https://fundanics.pages.dev` and add `https://fundanics.pages.dev/admin/` to the Redirect URLs allow-list.
- The database function `public.is_fundanics_admin()` authorizes only the signed-in `thefundanics@gmail.com` email claim. The check is performed again by PostgreSQL RLS on all nine research tables.
- Anonymous users remain read-only. The browser uses only the Supabase publishable key; never add a service-role or secret key to this repository.
- The console edits research records, authors, domains, paper metadata, publication metadata and references, and creates version snapshots.
- New records use the shared dynamic detail route `record.html?slug=<slug>`. Existing hand-authored detail pages remain unchanged.
- PDF files are not uploaded from the admin console. Add PDFs to the GitHub repository and enter their repository path in the paper metadata.

After modifying database policies, run the Supabase Security Advisor and test that the designated administrator can write while other signed-in users cannot.
