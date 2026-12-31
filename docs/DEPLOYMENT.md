# Deploying FUNDANICS

The site is plain static files. No build step is required to deploy; `node tools/build.mjs` only regenerates pages from `tools/content.mjs`.

## Edit and rebuild
```bash
node tools/build.mjs                       # Node 18+; regenerates all pages, sitemap, data
python3 tools/test.py                      # optional; needs: pip install playwright && playwright install chromium
python3 -m http.server 8000                # preview at http://localhost:8000/
```
Edit research content in `tools/content.mjs` (never edit generated `*.html` by hand; changes will be overwritten). Styles: `assets/css/style.css`. Tools: `assets/js/lab.js`.

## Appearance and theme control

The public site offers **Night / Day / Auto**. Night preserves the warm FUNDANICS brick-and-brass appearance; Day switches to a softer light palette; Auto follows the visitor's operating-system colour preference. The selected mode is stored in browser local storage.

On the homepage, the theme is controlled by the suspended 3D Edison bulb between the hero statement and the archive shelf. Selecting the bulb cycles through Night, Day and Auto. Other public pages use a compact theme button in the header. The lamp is part of the existing Three.js hero scene and its accessible button tracks the rendered object.

Google Translate website redirection has been removed. FUNDANICS does not embed or call the Google Translate website-translation service.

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


## Adaptive 3D rendering and low-memory profile

The homepage and 3D book reader use three render tiers based on the browser's reported device memory and CPU thread count. A device reporting **4 GB or less**, four or fewer logical CPU threads, or data-saving mode receives the low-memory tier.

| Setting | Low-memory | Medium | High |
|---|---:|---:|---:|
| Render frame cap | 30 FPS | 45 FPS | 55 FPS |
| Device pixel-ratio cap | 1.0 | 1.25 | 1.5 |
| Real-time shadows | Off | On | On |
| Shadow map when enabled | — | 768 px | 1024 px |
| Antialiasing | On | On | On |
| Procedural noise texture | 512 px | 640 px | 768 px |
| Noise marks per texture | 4,500 | 8,000 | 14,000 |
| Oak texture | 1024 × 512 | 1536 × 768 | 2048 × 1024 |
| Anisotropy cap | 4 | 4 | 8 |
| Quote texture max | 2048 px | 4096 px | 8192 px |

The low-memory tier requests a low-power WebGL context and disables real-time shadow maps. The bird retains a soft, pre-rendered contact shadow below its feet so it does not appear to float. Its body and feather materials use simpler standard shading on low-memory devices; a subtle procedural feather-grain texture preserves surface detail. Shared geometry and instanced feather layers keep draw calls lower.

The animation loop reads frame time once, reuses that delta for camera and object motion, throttles raycasts and updates the projected bulb hit-area at 10 Hz rather than forcing layout reads every frame. The medium and high tiers also have a runtime fallback: after sustained slow frames, the homepage disables real-time shadows and reduces render scale by 14%.

The scene is not replaced with a flat fallback: the instanced brick wall, shelves, books, bird, window and pendant remain. Browser memory reporting is approximate; the runtime fallback responds to actual slow frame pacing on devices whose reported specifications overstate their graphics performance.

For a fair performance check, compare the same viewport and camera position on the target device. Record frame pacing during initial load, idle animation, lamp interaction and book opening, including both steady frame rate and brief hitches. The page does not collect or upload visitor performance telemetry.

## Songbird rendering and motion

The shelf bird is constructed from shared sphere and custom feather geometries. Feather blades have tapered profiles and a raised centre line; wing and breast layers use instanced meshes rather than one draw call per feather. The low-memory profile reduces the number of primary, secondary and covert feathers and lowers sphere segment counts. The model remains real Three.js geometry and responds to the scene's existing lighting and shadows.

At rest the bird uses low-amplitude breathing, head attention and blinking. Its existing fly/return cycle uses eased movement and stronger wing strokes. Feet include front and rear toes plus small claws, with the perch height set to bring toe tips to the top surface of the oak shelf.



## Interaction-safe 3D rendering and reader scheduling

The homepage still uses the full 3D scene, but its render loop is timer-paced: one animation-frame callback is requested only after the configured render interval. The loop is cancelled when the hero leaves the viewport, the document becomes hidden, or the research reader opens. It resumes when the hero is visible and the reader closes.

The hanging bulb's accessible HTML button is projected onto the 3D bulb only on initial layout and canvas resize. It is no longer moved or hidden by DOM writes during the animation loop. This keeps its target stable for pointer, keyboard and browser automation interaction.

The research reader is event-driven. It renders once when opened, continues only while the camera/cover is moving or a page is turning, and stops after those animations settle. Opening the cover, flipping a page and closing the reader explicitly request the next animation frames. The reader also pauses while the document is hidden and resumes an unfinished transition when visible again.

The scheduler uses the same device profile frame interval as the homepage. Source checks cover the timer-based scheduler, off-screen/hidden pausing, stable bulb target, and on-demand reader rendering. This reduces unnecessary redraws; it is not a substitute for measured browser frame-time testing on the target device.


The hero does not apply pointer-driven camera parallax. The camera therefore does not drift beneath the bulb's static projected HTML hit area while the visitor moves the pointer. Book hover highlighting is retained through throttled raycasting.



## Demand-driven hero rendering

The homepage's Three.js archive is **render-on-demand**, not an always-running animation loop. It renders once for an idle/initial state and schedules further frames only while an observable transition is active: camera easing, book hover scaling, book pull/return, bulb illumination changes, or a bird flight. The renderer stops when the page is hidden, the hero leaves the viewport, or the research reader opens. It wakes on pointer interaction, theme changes, resize, tab visibility and viewport re-entry.

Idle bird breathing, head motion, feather flapping and bulb swinging are intentionally not updated continuously. The perched bird remains still and schedules an occasional flight using a timer; the timer respects `prefers-reduced-motion` and defers a flight while the hero is hidden or the reader is open. This keeps the environment alive without spending GPU time on perpetual idle animation.

Pointer movement triggers a throttled book raycast and wakes the scene for the short hover transition. It does not move the camera, so the DOM bulb hit target stays fixed and is recalculated only on resize. The bulb button is layered above the canvas and receives its own pointer events. Opening the research reader cancels the homepage frame timer/request; the separate reader renderer only schedules frames while the cover, camera or page is moving.

### Runtime frame diagnostics

The homepage exposes a read-only diagnostic object in the browser developer console:

```js
window.FUNDANICS_PERF.getStats()
```

It returns the selected render tier, target FPS, observed FPS, average and p95 sampled frame interval, number of rendered frames, WebGL draw calls/triangles, actual pixel ratio, shadow state, and page/scene visibility. Samples are collected only across active render frames (gaps longer than 250 ms are excluded), so an idle page does not report the idle pause as a dropped frame. It is diagnostic data, not telemetry; nothing is uploaded.

The low/medium/high device caps remain upper bounds, not FPS guarantees. Actual frame pacing depends on the browser, GPU, viewport and other open applications. Use the diagnostic result on the target device before changing quality settings.

