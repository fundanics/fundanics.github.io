# FUNDANICS site rebuild — change log (2026-12-16)

## Preserved, unchanged
- `hypothesis/fadh/paper/FUNDANICS_FADH.pdf` (the FADH manuscript, v1.0)
- `LICENSE`, `CITATION.cff`
- Git history of every existing file

## Moved
- `index.html` (the FADH summary page) → `hypothesis/fadh/index.html`, via `git mv`, so file history follows it.
  The old page linked to `paper/FUNDANICS_FADH.pdf`, which did not exist next to it (the PDF lives in `hypothesis/fadh/paper/`). After the move this relative link is correct. The old page's content (research question, model result, status, "does not claim" statement) is preserved inside the new FADH record.

## Changed
- `README.md`: original text kept in full; a "Website" section was appended.
- `hypothesis/fadh/index.html`: now the full FADH research record. Its model, predictions, rejection criteria and 15 references are taken from the manuscript text itself.

## Added
- Site: home, Research (search + filters), Investigations, 10 Domain pages, Publications, Laboratory (4 tools), About, Contact, custom 404.
- Research records: FAME, FADH, SDSF, Time as Friction, Liquid Memory, Alternating Spherical Field Propulsion and Levitation Vehicle.
- `assets/` (one stylesheet, three small scripts, favicon), `data/research.json`, `sitemap.xml`, `robots.txt`, `.nojekyll`, `render.yaml`.
- `tools/` — `content.mjs` (all content), `build.mjs` (generator), `test.py` (test suite).

## Content integrity decisions
- **FAME, SDSF, Time as Friction, Liquid Memory** contain only what was stated (names, one-line questions, the SDSF relation as written). All other fields say "not yet developed" and list what is needed. No equations, results or citations were invented.
- **FADH** uses only the manuscript's own content and its own verified reference list.
- **Vehicle**: contains standard established physics (momentum conservation incl. field momentum, Earnshaw's theorem, actuator-disk hover power, dipole force) used as constraints and scale checks. No propulsion mechanism is claimed. Reference targets (100 kg, 500 m, 500 km/h) are labelled author-chosen reference values.
- **Statuses**: FADH, FAME, SDSF, Time as Friction, Liquid Memory = HYPOTHESIS; Vehicle = UNDER INVESTIGATION. Change them in `tools/content.mjs` if you disagree.
- The manuscript is described as not peer-reviewed (a Zenodo deposit). Correct this if wrong.
- "Author" is set to Kratik Sharma (Ontological Cipher) per `CITATION.cff` / README. The manuscript title page says "FUNDANICS Theoretical Research Group".

## Decisions you may want to revisit
- Visual theme: white/silver/charcoal with a single indigo accent, as in the brief (the earlier dark theme is gone).
- No MathJax: formulas are Unicode/preformatted text to avoid dependencies.
- Contact form builds a prefilled GitHub issue (no server exists). Add a mailto or form service if you want private contact.
- Sitemap and canonical URLs assume `https://fundanics.github.io/`. If the Render URL is the primary one, change `SITE` in `tools/content.mjs` and rebuild.

## Testing performed (tools/test.py, Chromium, run 2026-12-16)
1,869 checks, 0 failures, on all 24 sitemap pages plus 404.html, at 1280px and 375px, served both at `/` (Render-style) and under `/fundanics/` (GitHub Pages-style):
console and network errors, one h1, lang, landmarks, heading order, form labels, no horizontal overflow, load time, axe-core accessibility audit (includes colour contrast), all 672 internal links and anchors resolve, search, every filter, sort, reset, URL parameters, header search, laboratory numerics against known values (J₀(1)=0.7651977, first three zeros of J₀, hover/drag power, dipole scale), contact-form link, copy button, mobile menu, 404 asset paths.

**Not tested:** the 10 external links (no network in the build sandbox), Safari/Firefox, real screen readers, and live deployment. The site weighs about 300 KB excluding the PDF, but was not benchmarked on a 4 GB machine.


---
# Homepage redesign: minimal research index (2026-12-16, second pass)

## Changed
- **Homepage** is now: header (wordmark; Home, Research, About, Contact), introduction, Research Repository entrance (`Explore Research →`), short About, Online Presence, footer. Removed: hero figure, status rail, portfolio list, featured research, publications block, statistics, announcements.
- **Research repository** (`/research/`) is a plain journal-style list: index number, short title (links to the research page), short description, document link, publication line and DOI line. Search and filters were removed. Entries without a document show "Research document: to be added" (no dead link); unpublished entries show "Publication: To be updated." and "DOI: To be assigned."
- **`data/research.json`** is now hand-edited and is the source of truth for the index (the build no longer overwrites it). The page pre-renders from it and re-renders from it in the browser.
- **Each research page** gained a separate "Publication information" block (platform, DOI, date, document, citation) read from the same file.
- **Publications page** now lists only entries that have a real publication record.
- **Header** simplified (no search box, no tagline). The earlier sections (Investigations, Domains, Publications, Laboratory) still exist and are reachable from the footer and About page.
- **Renamed** `hypothesis/spherical-field-vehicle/` → `hypothesis/spherical-field-propulsion/` to match your suggested structure. The old path had never been pushed or deployed.

## Real data used (nothing invented)
- FADH: platform Zenodo, DOI 10.5281/zenodo.24654528, release date 2026-11-29 (from `CITATION.cff`), citation assembled from those fields. All other entries have no publication data.
- **Ontological Cipher URL**: `https://ontologicalcipher.github.io/`. Confirmed by cloning `ontologicalcipher/ontologicalcipher.github.io` and reading its `<link rel="canonical">`.
- **Zenodo**: your supplied uploads link is used exactly as given and labelled "owner account". No public Zenodo profile URL exists in the repository; the only public item is the FADH record, shown separately: https://zenodo.org/records/24654528

## Testing (second pass)
1,773 checks, 0 failures, same method as before (both hosting paths, desktop and 375px, axe-core, all 566 internal links). New checks: exact header navigation, home contains no figures/stats/badges and does not mention any paper, exact external hrefs with `target=_blank` and `rel=noopener`, entry markup and placeholders, DOI shown only where real, document link only where a document exists, record-page publication block, and that adding an entry to `data/research.json` alone adds it to the index.
External link reachability from the build sandbox: github.com/ontologicalcipher and github.com/fundanics return HTTP 200. Zenodo, doi.org and ontologicalcipher.github.io are not reachable from the sandbox, so they were not fetched; the Zenodo uploads page also requires your login.


## Research repository refinement (2026-12-16)

- The Research Repository now lists only entries with an actual document path. This keeps the paper index limited to papers that visitors can read; undeveloped concepts remain accessible through Investigations and their individual records.
- The build pre-renders only document-backed entries, and the browser refresh applies the same rule to `data/research.json`.
- The test suite now checks that unpublished concepts do not appear in the paper index and that adding a document-backed JSON entry adds a paper.

## Post-refinement verification

- `node tools/build.mjs`: completed; 25 pages generated.
- JavaScript syntax checks (`node --check` for the generator and all site scripts): passed.
- Python syntax check for `tools/test.py`: passed.
- `data/research.json`: valid JSON; six research records remain available to their individual investigation pages.
- Static HTML audit: 25 HTML pages parsed; 529 local links/assets checked; zero missing local paths or fragment targets.
- Browser automation was attempted with the system Chromium, but this environment blocks both local HTTP and `file://` navigation with `ERR_BLOCKED_BY_ADMINISTRATOR`. The Playwright interaction, screenshot, and accessibility runs therefore remain unverified in this environment. The automated suite is retained for execution on a normal local machine.


## Pendant bulb theme control (2026-12-31)

- Replaced the short lead with a long, three-strand braided cloth cord that rises behind the sticky navigation to the top of the hero. Added a small ceiling canopy.
- Anchored the lamp's gentle sway at the ceiling point, instead of rotating around the bulb's centre. Enlarged the glass envelope slightly and softened the filament and halo response.
- Added a device-aware render budget for 4 GB-class systems: lower pixel ratio, 1024 px shadows, reduced procedural textures and anisotropy, smaller quote texture limits, disabled MSAA and low-power WebGL preference.
- Applied the same render budget to the 3D book reader. Kept instanced brick geometry, the physical shelves, books, bird, window and bulb intact.
- Preserved the existing Night / Day / Auto theme controller and full removal of Google Translate redirection.


## Songbird realism pass (2026-12-31)

- Rebuilt the shelf bird around a compact chestnut songbird silhouette with warmer body shading, mirrored eye/cheek details, a separated upper/lower bill, nostrils, crown feathers and a six-feather tail fan.
- Added curved, tapered feather geometry with a central ridge. Wing primaries, secondaries, coverts and breast plumage are instanced and share geometry/materials to limit draw calls.
- Added forward toes, rear toes and claws so the feet read as gripping the oak shelf. Lowered the perch target to bring the toe tips into contact with the shelf surface.
- Added subtle breathing, head attention, blinking and shoulder-driven wing motion while preserving the existing smooth flight/return sequence.
- Feather counts and sphere segment counts follow the 4 GB low-memory profile. The bird remains geometry-based and uses the existing scene lighting; no external texture or image asset is required.


## Smoothness and render-budget repair (2026-12-31)

- Replaced the previous 4 GB render budget that still retained a large real-time shadow pass. The low-memory tier now disables dynamic shadows, uses a 1.0 pixel-ratio cap, 512 px procedural textures, 4,500 noise marks, 4× anisotropy, and a 30 FPS frame cap while keeping antialiasing enabled.
- Added medium/high tiers (45/55 FPS caps) plus a runtime fallback that disables shadows and reduces render scale after sustained slow frames.
- Fixed the homepage animation loop to read clock delta once per rendered frame and reuse it for camera and book easing. This restores consistent motion timing and removes repeated clock reads from the per-book loop.
- Throttled book raycasts to 48 ms and bulb screen-position/layout work to 100 ms.
- Added a soft pre-rendered bird contact shadow for the no-realtime-shadow tier, and a procedural feather-grain map. Low-memory bird surfaces use standard materials instead of more expensive physical shading.
- Applied adaptive pixel ratio, antialiasing and shadow settings to both the hero renderer and the 3D book reader.


## Interaction stability and on-demand WebGL (2026-12-31)

- Replaced the homepage's perpetual requestAnimationFrame callback chain with a timer-paced frame scheduler. The scheduler requests a browser animation frame only when the next render interval is due.
- Centralized homepage loop cancellation. The hero renderer now stops when the canvas leaves the viewport, the tab is hidden, WebGL context is lost, or the 3D research reader opens; it resumes only when the hero is visible and the reader closes.
- Removed per-frame DOM projection and style writes for the hanging bulb hit target. The target is positioned on initial layout and recalculated on canvas resize only, making the interactive HTML button stable while the Three.js scene animates.
- Changed the 3D reader from a perpetual animation loop to on-demand rendering. It draws on open, continues while cover/camera/page-turn animation is active, then stops when those transitions settle. Open-cover, page-turn and close actions explicitly restart it.
- Added pause/resume handling for the reader while the document is hidden, plus cleanup of pending timers and animation-frame IDs when the reader closes or is rebuilt.
- Extended repository regression checks for the scheduler, visibility pause, stable bulb target and idle reader stop condition.

- Removed hover-driven camera parallax from the hero so the resize-positioned bulb hit target remains aligned with the rendered pendant; book raycasting and hover highlighting remain active.


## Demand-rendered WebGL interaction repair (2026-12-31)

- Changed the homepage renderer from perpetual scheduled frames to an on-demand loop. The scene renders a frame when idle and schedules further frames only during active camera, book, bulb, pull/return or bird-flight transitions.
- The loop stops when the hero is outside the viewport, the browser tab is hidden, or the 3D research reader opens. It restarts on pointer/hover interaction, resize, theme changes, tab visibility or viewport re-entry.
- Removed perpetual idle bird breathing/head/tail animation and bulb swing. The bird now schedules occasional flights with a timer and respects `prefers-reduced-motion`; the perched state consumes no animation frames.
- Kept pointer interaction independent of camera parallax. Hover raycasts are throttled; hover scaling wakes the renderer only for the transition. The bulb's DOM hit target is not repositioned in the animation loop and sits above the WebGL canvas with explicit pointer events.
- Added `window.FUNDANICS_PERF.getStats()` to inspect observed FPS, average/p95 frame interval, frame count, draw calls, triangles, pixel ratio and visibility state without uploading telemetry.
- Added regression assertions for idle-stop behavior, pause conditions, event wake-up, reduced-motion bird scheduling and performance diagnostics.
