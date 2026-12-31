# FUNDANICS — Stage 2 engineering repair status

**Date:** 31 December 2026  
**Scope:** Backup recovery documentation, backup workflow security/reliability, homepage test repair, and local backup verification.

## Completed changes

### Backup recovery documentation

- Rewrote `docs/BACKUP_AND_RECOVERY.md` to document the three GitHub repository secrets: `SUPABASE_DB_URL`, `SUPABASE_SERVICE_ROLE_KEY`, and `BACKUP_PASSPHRASE`.
- Added safe download/decryption instructions that let GPG prompt for the passphrase instead of placing it in command arguments or shell history.
- Documented gzip/archive checks, extraction, `SHA256SUMS.txt` verification, and a restore procedure against a separate disposable Supabase project.
- Documented the Storage bucket settings and object-manifest checks, plus configuration that is not included in this logical backup.
- Explicitly documented that losing the passphrase makes artifacts encrypted with it unrecoverable; changing the GitHub secret affects future backups only.

### Workflow security and reliability

- Scoped `SUPABASE_DB_URL` to the database export step, `SUPABASE_SERVICE_ROLE_KEY` to the Storage export step, and `BACKUP_PASSPHRASE` to the encryption step. No job-wide secret environment remains.
- Pinned Supabase CLI to `3.8.0` using `supabase/setup-cli@v3` instead of tracking `latest`.
- Updated database dump connection arguments to the CLI v3 `--remote` form.
- Added up to three database-export attempts with bounded backoff. Added 60-second request timeouts and up to three attempts for transient Storage listing/download failures; non-retryable HTTP errors fail immediately.
- Added job and step timeouts, strict shell error handling, and explicit missing-secret validation.
- Preserved the encryption-before-upload sequence. GPG uses AES-256 and receives the passphrase through stdin. The plaintext archive and staging tree are removed before artifact upload; a failure cleanup trap removes partial plaintext/encrypted output. The artifact action receives only the `.tar.gz.gpg` path.

### Test repair

- Inspected the actual `index.html` homepage and replaced the obsolete `.go[href$="research/"]` / `Explore Research` expectation with an assertion for the visible `Open research index ↗` link targeting `./research/`.
- Updated homepage navigation and mobile-menu selectors to the current `#siteNav` and `#navToggle` implementation.
- Added a browser preflight in `tools/test.py` so managed-browser URL restrictions are reported as an environment blocker rather than an application assertion failure.

## Verification performed

### Commands and test harnesses executed

```bash
python3 -m py_compile tools/test.py
node --check scripts/backup-storage.mjs
python3 tools/test.py
```

A Python/PyYAML audit parsed `.github/workflows/supabase-backup.yml`, checked the per-step secret scopes, CLI version, timeout and encryption/upload ordering, then ran `bash -n` against each inline Bash run block. A static Python check compared the research link assertion against `index.html` and checked all 24 sitemap paths. Two isolated local mock harnesses exercised the Node Storage exporter (local HTTP 503/502 responses) and the workflow database retry function (one injected first-attempt failure). A disposable temporary directory harness executed the workflow's actual encryption step with a randomly generated test-only passphrase, then decrypted and checksum-verified its archive.

### Passed

| Check | Result |
|---|---|
| `python3 -m py_compile tools/test.py` | Passed. |
| `node --check scripts/backup-storage.mjs` | Passed. |
| Workflow YAML parse and structural audit | Passed: secret scopes, CLI pin, timeouts, artifact path and encryption-before-upload order checked. |
| `bash -n` on workflow Bash run blocks | Passed. |
| Homepage source assertion | Passed: current `./research/` link text is `Open research index ↗`; obsolete assertion is absent. |
| Sitemap file check | Passed: all 24 sitemap paths resolve to repository files. |
| Storage retry mock | Passed: a local mock returned HTTP 503 for listing and HTTP 502 for download once each; the exporter retried both, downloaded the fixture, and wrote a matching SHA-256 manifest. |
| Database retry mock | Passed: a disposable mock failed the first database dump, then completed the retry and generated `roles.sql`, `schema.sql`, and `data.sql`. |
| Workflow encryption-step smoke test | Passed: the actual workflow encryption block created an AES-256 `.tar.gz.gpg` using a disposable passphrase; plaintext staging was removed; decryption and `sha256sum --check` succeeded. |

The local mocks used a local HTTP server and disposable test values only. No production Supabase URL, database password, service-role key, or production backup passphrase was used or requested.

### Browser suite — blocked by environment

Command executed: `python3 tools/test.py`.

Result: **exit code 2 — environment blocker**. Managed Chromium policy has `URLBlocklist: ["*"]` and blocks the local test server with `ERR_BLOCKED_BY_ADMINISTRATOR`. The suite stopped in its preflight before any application assertions ran. This is not evidence of an application failure, but it also means the browser assertions have not passed. Re-run the full desktop/mobile and route suite in a browser environment that permits localhost access.

### Not performed / not claimed

- The GitHub Actions workflow has not been run against the live Supabase project.
- No live Supabase database backup or live restoration has been verified.
- No restore into a separate Supabase recovery project has yet been performed; the procedure is documented for a manual test.
- Visual/browser behavior, responsive layouts, and all Playwright assertions remain unverified because the managed browser blocked localhost.

## Remaining manual GitHub Actions steps

1. In the repository, open **Settings → Secrets and variables → Actions** and add `SUPABASE_DB_URL`, `SUPABASE_SERVICE_ROLE_KEY`, and a strong `BACKUP_PASSPHRASE` (at least 32 characters). Keep a protected recovery copy of the passphrase outside GitHub.
2. Run **Actions → FUNDANICS database and Storage backup → Run workflow**. Confirm the run succeeds and the uploaded artifact is the encrypted `.tar.gz.gpg` file only.
3. Download an artifact, decrypt it using the protected passphrase, validate gzip/tar contents and checksums, then complete a recovery drill against a separate disposable Supabase project. Do not test a restore against production.
4. Review historical GitHub Actions artifacts and remove any older unencrypted backup artifacts through the GitHub Actions UI. This repair does not delete previously uploaded artifacts.
5. Run `python3 tools/test.py` in a browser environment without the localhost URL block and resolve any application assertions it reports.

## Files changed in this stage

- `.github/workflows/supabase-backup.yml`
- `docs/BACKUP_AND_RECOVERY.md`
- `scripts/backup-storage.mjs`
- `tools/test.py`
- `IMPLEMENTATION_STATUS.md`

The pre-existing `_headers` caching adjustment was retained and not changed in this stage. No new package dependencies were added. No other feature, graphics, game, or general 32-item website work was undertaken; those areas are outside this focused repair.

## Stop condition

The requested repository-side repairs and local smoke tests are complete. Stop here pending the manual GitHub Actions configuration, live backup, separate-project recovery drill, and browser-suite run described above.

---

# Stage 3 — Accessibility, Navigation and Regression Testing

**Date:** 31 December 2026  
**Baseline:** `fundanics-stage2-repaired.zip`  
**Baseline SHA-256:** `ee10814851928ab4beeb9233949844a724cfaf68446ef0abfc61429468dcaa81`  
**Scope:** Homepage skip navigation, main landmark, mobile navigation state/keyboard behaviour, and regression-test coverage. Stage 2 backup/security files were preserved.

## Repository state and inspection

- Extracted the supplied Stage 2 archive into a separate working directory; the original archive was not modified.
- The supplied ZIP does not include a `.git` directory. `git status --short --branch` was attempted and returned `fatal: not a git repository`; branch state, commit history and archive-origin uncommitted changes therefore could not be inspected.
- Inspected the current homepage structure, full inline homepage CSS/JavaScript, mobile/desktop navigation CSS, existing navigation event handlers, `tools/test.py`, the sitemap, the 404 document, route landmark structure, asset inventory, README/deployment guidance and the existing implementation status.
- Audited all 24 sitemap HTML pages for document language/title, H1 count, main landmark, duplicate IDs and image-alt attributes. Inventoried the existing CSS/JavaScript assets and syntax-checked the JavaScript sources.
- `tools/build.mjs` is a mutating static-site generator, not a non-destructive production build. It regenerates site HTML from `tools/content.mjs` and does not reproduce the current bespoke 3D homepage. It was not run because it would overwrite the current deployed page structure and invalidate the focused repair. The deployment guide states that no build step is required to deploy the existing static files.

## Defects identified

1. The homepage had one `<main>` landmark, but it had no `id="main"` or programmatic focus target.
2. The homepage did not provide a skip-to-main-content link.
3. `#navToggle` lacked `type="button"` and `aria-controls="siteNav"`.
4. Navigation open/close behaviour was split between independent click handlers. It did not handle Escape, focus restoration, outside clicks or state reset when resizing to desktop.
5. The browser test suite covered only basic click toggling for mobile navigation. Its 404 Home-link assertion targeted a `.home` selector that the current homepage does not use.

## Changes implemented

### Homepage accessibility

- Added `#skipToMain` as the first element inside `<body>`, linking to `#main`.
- Added a focusable programmatic target using `<main id="main" tabindex="-1">`.
- Added a fixed, off-screen resting style for the skip link; keyboard focus moves it into view without changing layout flow.
- Added a clear focus outline. The foreground/background colour contrast calculated for the skip-link text is **15.38:1**, above WCAG AA's 4.5:1 text threshold.
- Preserved the existing visual design and section IDs.

### Mobile navigation

- Added `type="button"` and `aria-controls="siteNav"` to `#navToggle`; retained its initial `aria-expanded="false"` and accessible name.
- Replaced the separate toggle/link handlers with one `setNavigationOpen()` state function.
- The function synchronizes the `.open` class, `aria-expanded` and the toggle's accessible name (`Open navigation` / `Close navigation`).
- Added Escape handling that closes an open mobile menu and restores focus to `#navToggle`.
- Navigation-link activation closes the menu without forcibly moving focus to the toggle.
- Clicking outside the toggle/navigation closes the menu.
- Resizing to desktop closes and resets the mobile menu; returning to mobile leaves it closed. Desktop navigation remains visible independently of the toggle.

### Regression tests

- Extended `tools/test.py` with standard-library static checks that execute before browser preflight, so static verification is not lost when browser navigation is policy-blocked.
- Added structural checks across the sitemap: one title, English language, one H1, exactly one `main#main`, unique IDs and image-alt attributes.
- Added homepage checks for skip-link ordering, main focusability, navigation attributes, canvas accessible names, fallback elements, focus styling, contrast and the Escape/outside-click/resize handlers.
- Added local HTTP route checks for all sitemap pages plus `404.html` under both root and `/fundanics/` deployment layouts.
- Expanded the full Playwright suite to cover the supplied desktop/tablet/mobile viewport dimensions, full mobile keyboard/disclosure behaviour, skip-link focus, link selection, outside click, resizing, the 404 Home route, canvas descriptions and the existing no-WebGL reader fallback. These full-site browser tests are present but remain blocked in this environment, as detailed below.
- Corrected the 404 Home regression assertion to verify return to the actual homepage instead of looking for an absent `.home` selector. Existing FADH, research-index and laboratory assertions were retained.

## Commands executed and results

```bash
unzip -q -o /mnt/data/fundanics-stage2-repaired.zip -d /mnt/data/fundanics-stage3-work
python3 -m py_compile tools/test.py
while IFS= read -r file; do node --check "$file"; done < <(find assets/js tools -type f \( -name '*.js' -o -name '*.mjs' \) -print | sort)
node --check /tmp/fundanics-stage3-inline.js
node --check scripts/backup-storage.mjs
python3 tools/test.py
```

- Python syntax: **passed**.
- JavaScript syntax: **17 passed, 0 failed** (16 existing files under `assets/js/` and `tools/`, plus the extracted inline homepage script). The backup Storage exporter syntax check also passed separately.
- `tools/test.py`: **349 checks passed, 0 failed** among checks that could run. The script exits with code **2** to report the full-site browser-suite environment blocker; this is not a zero exit code and is not reported as a complete browser-suite pass.

### Executed check breakdown

| Check group | Result |
|---|---:|
| Static repository checks over 24 sitemap pages and homepage-specific accessibility contracts | 182 passed, 0 failed |
| Local HTTP checks for 24 sitemap pages plus `404.html`, under both deployment layouts (status, content type and HTML response) | 150 passed, 0 failed |
| Self-contained Chromium keyboard/navigation smoke using the actual homepage CSS and extracted navigation handler code in an in-memory page | 17 passed, 0 failed |
| **Total executed checks** | **349 passed, 0 failed** |

The isolated Chromium smoke verified: skip link as the first keyboard stop; visibility on focus; Enter moving focus to `main`; Tab/Shift+Tab order; Enter and Space disclosure activation; ARIA/name synchronization; Escape closing and restoring focus; link activation closing without focus being forced to the toggle; outside-click closure; and resize reset between mobile and desktop.

## Failed, blocked, skipped and unattempted tests

- **Failed:** None among the 349 executed checks.
- **Blocked:** The full-site Playwright suite's first local-server navigation returned `ERR_BLOCKED_BY_ADMINISTRATOR` from managed Chromium. The Stage 2 environment record documents a Chromium `URLBlocklist` policy of `[*]`. The runner stops full-site browser navigation after this single preflight failure rather than retrying it. The isolated `set_content` Chromium smoke is still executable and passed.
- **Not executed due to that blocker:** Full route-by-route browser assertions, all nine full-page viewport renders, browser-based axe scans, visual screenshot review, real Three.js/WebGL renderer success, the full-site forced-no-WebGL reader fallback scenario, and browser-observed JavaScript/network errors across deployed root/subdirectory pages.
- **Not attempted:** An axe-core scan because no axe script was supplied. A separate Firefox/WebKit browser could not be found in the environment. The mutating `node tools/build.mjs` generator was not run because it would regenerate/overwrite the current custom homepage; no deploy build is required for this static output.

## Files changed

- `index.html` — skip link, focusable main landmark, navigation disclosure semantics and unified navigation state handling.
- `tools/test.py` — static/HTTP preflight checks, nine-size responsive test matrix, keyboard/mobile navigation regression coverage, 3D fallback checks and corrected 404 Home assertion.
- `IMPLEMENTATION_STATUS.md` — this Stage 3 record; the complete Stage 2 section above was retained unchanged.

No dependencies were added or removed. No research paper, data, PDF, route content, 3D renderer implementation, deployment secret, backup workflow or recovery procedure was changed. The Stage 2 workflow and `docs/BACKUP_AND_RECOVERY.md` were compared against the baseline archive and are byte-identical.

## Remaining verification and next action

Run `python3 tools/test.py` in a browser environment that permits the local HTTP test server. Then verify the nine viewport sizes, full route interactions, reader fallback, actual WebGL rendering where supported, and axe-core accessibility results. Review rendered screenshots before claiming visual verification.

**Stage 3 source repairs are implemented. Full-site browser and visual verification remain environment-blocked; no claim is made that those tests passed.**

---

## Stage 3 verification follow-up — skip-link transition timing

**Date:** 31 December 2026  
**Scope:** Correct a timing-sensitive browser assertion; no application behaviour or styling changed.

### Defect and repair

- The initial Stage 3 regression run reported 348 passed and 1 failed. The failing isolated Chromium assertion measured the skip link's final viewport position immediately after keyboard focus, while the production CSS animates the link into view.
- Updated `tools/test.py` to wait (up to 1.5 seconds) for `#skipToMain` to enter the viewport before asserting its final visible position.
- Applied the same transition-aware wait to the full-site desktop Playwright assertion, so that the full-browser test will not repeat the same timing race when run in an unrestricted browser environment.
- No source HTML, CSS, JavaScript, research content, backup workflow, credentials or deployment settings were changed in this follow-up.

### Verification performed

Commands executed from the repository root:

```bash
python3 -m py_compile tools/test.py
node --check scripts/backup-storage.mjs
python3 tools/test.py
```

Results:

- Python syntax validation: **passed**.
- Backup Storage exporter JavaScript syntax: **passed**.
- `tools/test.py`: **349 checks passed, 0 failed** among executed checks.
  - Static repository checks: **182 passed, 0 failed**.
  - HTTP route checks: **150 passed, 0 failed**.
  - Isolated Chromium keyboard/navigation smoke: **17 passed, 0 failed**.
- The test command returned exit code **2** because managed Chromium still blocks localhost navigation with `ERR_BLOCKED_BY_ADMINISTRATOR`. Full-site Playwright route and viewport assertions did not execute. This environment blocker is not counted as an application test pass or failure.

### Remaining limitation

Run the full Playwright route, responsive viewport, visual rendering, Three.js/WebGL and accessibility scans in a browser environment that permits localhost navigation. Those checks remain unverified here.

### Files changed in this follow-up

- `tools/test.py` — transition-aware waits added to both the isolated skip-link smoke and full-site desktop Playwright assertion.
- `IMPLEMENTATION_STATUS.md` — this follow-up record.

**Follow-up result:** The previously failing executable skip-link smoke now passes. The complete browser suite remains environment-blocked.

---

## Follow-up — Skip-link animation test repair and GitHub synchronization

**Date:** 31 December 2026  
**Repository:** `fundanics/fundanics.github.io`  
**Branch:** `main`

### Test correction

The earlier isolated skip-link check asserted that the link had entered the viewport immediately after keyboard focus. The production link uses a 180 ms CSS transform transition, so the immediate geometry read could occur before the transition completed.

- Added a bounded Playwright `wait_for_function` for the skip link's top edge to reach the viewport before checking visibility.
- Applied the same wait to the full-site desktop skip-link assertion.
- The wait is bounded to 1.5 seconds; a genuinely stuck or invisible link still fails.

### Local verification

- Python compilation: passed.
- Backup Storage exporter JavaScript syntax: passed.
- `tools/test.py`: **349 checks passed, 0 failed** among checks that executed.
  - Static repository checks: **182 passed, 0 failed**.
  - HTTP route checks: **150 passed, 0 failed**.
  - Isolated Chromium keyboard/navigation smoke: **17 passed, 0 failed**.
- The test command still returns exit code **2** because managed Chromium blocks localhost navigation with `ERR_BLOCKED_BY_ADMINISTRATOR`. Full-site Playwright route, viewport, actual WebGL and visual assertions remain unverified.

### Remote synchronization

- Updated `index.html` on `main` with the Stage 3 skip link, focusable main landmark, navigation ARIA attributes, Escape handling, focus restoration, outside-click handling and desktop-resize reset.
- The remote homepage had newer Day/Night theme and language controls than the Stage 3 baseline archive. The Stage 3 changes were merged into the newer remote homepage; the newer theme/language script reference was preserved.
- Updated `tools/test.py` on `main` with the complete Stage 3 regression suite and transition-aware skip-link waits.
- This status file records the synchronization; no production Supabase credentials or deployment secrets were accessed.

**GitHub commits:**
- Homepage/accessibility and mobile navigation: `7146e9a0e3c125a4b92c5a4d8484750f8aa43a04`
- Regression suite and animation-aware assertion: `d802b6c915db9d769869573c60f1248a96262fad`

**Remaining limitation:** The browser-managed localhost block still prevents the complete Playwright suite from running end-to-end. No full browser pass, full visual test, or actual WebGL render is claimed.


---

## Stage 3 follow-up — Accessible modal dialogs and duplicate-submit protection

**Date:** 31 December 2026  
**Repository:** `fundanics/fundanics.github.io`  
**Branch:** `main`

### Source-of-truth decision

The supplied `fundanics-stage2-repaired(1).zip` was inspected as the requested Stage 2 baseline. The live `main` branch contains later committed homepage work (including the 3D environment, theme bulb, bird and adaptive rendering changes), so the older archive was not copied over the branch. This follow-up was applied to the current branch without reverting those later changes.

### Defects identified

- The hypothesis intake overlay already had `role="dialog"` and `aria-modal`, but it lacked an accessible description reference, a programmatic focus target, focus trapping and return-focus handling.
- The research reader overlay had no dialog role, modal semantics, accessible name/description relationship, focus trap or focus restoration.
- Opening either overlay did not make the rest of the document inert, so keyboard and assistive-technology users could still reach background controls.
- The reader and upload Escape behavior shared a compact global handler with no Tab-trap behavior.
- The asynchronous manuscript-read path had no in-flight submission lock. Two submit events arriving while a file read was pending could create duplicate local records.

### Changes implemented

- Added `aria-describedby="uploadDescription"` and `tabindex="-1"` to the existing upload dialog, and assigned the existing dialog-introduction paragraph the matching ID.
- Exposed `#readerOverlay` as an accessible modal dialog with `aria-modal`, `aria-labelledby="readerVolumeName"`, `aria-describedby="readerDescription"` and a programmatic focus target.
- Added shared modal focusable-element discovery and Tab/Shift+Tab wrapping for both existing overlays.
- Added an inert-state snapshot for body-level background elements. Opening a modal makes other page regions inert; closing it restores each element's original inert state.
- Added return-focus restoration to the modal trigger, with the existing hero archive action as a fallback when the original trigger is no longer visible.
- Unified Escape, Tab and reader-arrow handling in one modal key handler. Reader close animation keeps focus within the modal until cleanup is complete.
- Added an in-flight submission guard around the existing local hypothesis form's asynchronous file-read and storage operation. Existing validation, file-size limits, localStorage format and shelf behavior remain unchanged.
- Extended static, isolated Chromium and full-site Playwright regression assertions for dialog naming, focus, inertness, keyboard wrapping, form validation and rapid duplicate submissions.

### Verification performed

The patched working copy was based on the supplied Stage 3 repaired snapshot, rather than a byte-for-byte checkout of the newer live branch.

- Python test syntax: **passed** (`python3 -m py_compile tools/test.py`).
- JavaScript syntax: **16 files passed** under `assets/js/` and `tools/`.
- Inline homepage JavaScript: **passed** syntax validation after the modal changes.
- Backup Storage exporter syntax: **passed** (`node --check scripts/backup-storage.mjs`).
- `tools/test.py`: **372 checks passed, 0 failed** among checks that could execute:
  - Static repository checks: **189 passed, 0 failed**.
  - HTTP route matrix: **150 passed, 0 failed** across the 24 sitemap pages plus `404.html`, for both root and `/fundanics/` path layouts.
  - Isolated Chromium navigation/skip-link checks: **17 passed**.
  - Isolated Chromium modal/focus checks: **16 passed**. These used the production modal helper and key-handler source in a self-contained browser page, without localhost navigation.
- The test command exits with code **2** because managed Chromium blocks the full-site local HTTP preflight with `ERR_BLOCKED_BY_ADMINISTRATOR`. This is recorded as an environment block, not a product failure or a full browser pass.

### Failed, blocked, skipped and unverified

- **Failed:** none among the 372 executed checks.
- **Blocked:** full-site Playwright navigation to the local test server. The browser's managed URL policy rejects localhost.
- **Not executed because of that block:** deployed root/subdirectory browser interactions, full route-by-route browser assertions, all nine full-page responsive screenshots, browser-observed console/network errors, actual Three.js/WebGL rendering on the deployed branch, and deployed reader/upload interaction checks.
- **Not attempted:** axe-core scan; no axe script was supplied. Firefox/WebKit verification was not performed.
- **Not claimed:** a visual regression pass, a full-site browser pass, or a measured performance/FPS result.

### Files changed in this follow-up

- `index.html` — upload and reader dialog semantics, focus/inert management, unified modal keyboard handling, and duplicate-submit protection.
- `tools/test.py` — static modal/form assertions, isolated Chromium modal smoke, and full-site reader/upload interaction assertions.
- `IMPLEMENTATION_STATUS.md` — this follow-up record.

No Stage 2 backup workflow, encryption/recovery procedure, Supabase version pin, retry/timeout logic, cleanup behavior, production secret, database, research paper, citation, equation or route content was modified.

### Remaining manual verification

Run `python3 tools/test.py` in an environment where Chromium is permitted to navigate to the local test server. Then inspect the existing responsive viewport matrix, root and subdirectory routes, the 3D/WebGL reader and fallback, and browser-based accessibility results. The committed test suite now contains the assertions; those full-site checks remain unverified until that environment restriction is removed.

**Follow-up outcome:** Modal keyboard accessibility and duplicate-submit protection are implemented and syntax-checked. The supplied Stage 3 working-copy test run has 372 passed and 0 failed among executed checks; full-site browser and visual verification remain blocked by the managed localhost policy.


## Stage 5 — PBR materials and local HDR environment (ported to canonical branch)

The Stage 5 rendering work was ported onto the current `fundanics/fundanics.github.io` homepage rather than replacing it with an older archive. The existing dark/light theme controls, current procedural songbird, mobile/device profile, archive navigation and research reader remain in place.

- Added 15 original locally stored SVG PBR maps covering oak, fired brick, limestone mortar, leather and archival paper: base colour (sRGB), normal (linear data) and roughness (linear data).
- Added a locally generated Radiance RGBE environment source, decoded to float data and converted to a PMREM render target at runtime. No remote HDR or texture CDN dependency is used.
- Registered scene and reader materials with shared PBR maps while preserving per-book spine text, page text, reader cover artwork and bird plumage. Shared PBR textures are excluded from per-book/per-reader cleanup to prevent accidental disposal of live resources.
- Changed Three.js loading to the pinned local r160 module only; the fallback no longer silently loads a remote CDN copy.
- Added static audit tooling and `docs/STAGE5_RENDERING.md` documenting asset provenance, color-space rules and manual rendering checks.

### Validation and limits

The Stage 5 audit script was added to the repository but has not yet been executed against this remote branch. Before push, source markers for the PBR registry, local SVG texture loader, Radiance decoder, PMREM conversion, theme controls, current procedural bird and reader were checked through the GitHub source view; all 15 map paths were present in the pushed tree. The locally generated 32×16 Radiance RGBE RLE file was validated separately and its Git blob SHA matches the local file byte-for-byte. The generated SVG assets are local and contain no third-party textures or models. The HDR decoder expects Radiance RGBE RLE with `-Y` / `+X` orientation. Browser rendering, visual comparisons, FPS, GPU-memory measurements and hardware performance remain unverified in this environment; do not interpret static checks as proof of photorealism or frame-rate improvement. Full visual acceptance still requires real WebGL browser testing at the listed viewports.


---

## WebGL interaction-stability follow-up — timer-paced homepage and on-demand reader

**Date:** 31 December 2026  
**Repository:** `fundanics/fundanics.github.io`  
**Branch:** `main`

### Changes implemented

- Replaced the homepage's continuously queued requestAnimationFrame chain with a timer-paced scheduler. It requests the next browser animation frame only when the configured render interval is due.
- Centralized homepage render-loop cancellation. The 3D hero stops rendering when its canvas leaves the viewport, the document is hidden, the WebGL context is lost, or the research reader opens. It resumes when the hero is visible and the reader closes.
- Removed per-frame projection and inline style writes for the hanging bulb's HTML hit target. Its projected position is calculated on initial layout and canvas resize only, keeping the interactive button's DOM position stable while the 3D bulb animates.
- Changed the 3D reader to render on demand. It draws on opening, continues only while the camera/cover is moving or a page is turning, and stops after those transitions settle. Opening the cover, turning a page and closing the reader explicitly request frames.
- Added reader pause/resume behavior for document visibility changes and cleanup for pending timers, animation-frame IDs and the reader visibility listener.
- Added source regression assertions for timer-paced homepage rendering, stable bulb DOM positioning, off-screen/hidden pausing and the reader idle-stop condition.
- Updated the generated homepage script cache key so a future build does not restore the older script reference.

### Source verification

- Both inline homepage JavaScript blocks passed JavaScript syntax validation using the current GitHub `main` source.
- Source-level checks passed for the homepage timer scheduler, removal of per-frame bulb DOM writes, resize-only bulb positioning, off-screen/hidden pause, reader stop/resume behavior, test assertions and generated script cache-key consistency.
- The source checks were repeated after a concurrent Stage 5 PBR/HDR merge into `main`; the interaction-stability code and regression assertions remain present in the merged branch.
- The test suite source was updated, but `python3 tools/test.py` was **not executed** against this exact merged branch in this environment. Do not claim the new regression checks have run.

### TinyFish live browser verification

Tested URL: [https://fundanics.github.io/](https://fundanics.github.io/)  
Date reported by TinyFish: 31 December 2026.

- **Passed:** homepage loaded; the hero WebGL canvas reported class `is-ready`; the 3D scene, theme bulb button and FADH reader launcher were present; no console-visible errors were reported.
- **Blocked:** direct theme-bulb click and reader open/close journey. TinyFish's `elements_currently_on_page` result was empty, so its element-ID click interface could not target the controls. A separate attempt to use CSS selectors and runtime DOM evaluation was blocked because those capabilities are not exposed by the connected TinyFish browser tools.
- **Not tested:** mobile viewport; the browser tool did not expose viewport resizing in the earlier run, and the latest direct-selector run was intentionally restricted to desktop actions.
- **Not measured:** FPS, frame-time distribution, GPU memory and actual pause/resume behavior while off-screen. No performance metric is claimed.

The earlier stale-element/page-context timeout was not repeated in the latest homepage-load observation, but direct control interaction remains unverified. The browser limitation is not evidence that the controls pass or fail.

### Data and security boundaries

- No hypothesis was submitted, no manuscript uploaded, no book removed and no production data changed during TinyFish QA.
- The Stage 2 Supabase backup workflow and Storage exporter were not modified by this follow-up.
- The concurrent Stage 5 PBR/HDR merge remains part of the branch; this follow-up did not overwrite it.

### Remaining verification

Run `python3 tools/test.py` from a full checkout of the current `main` branch in an environment where Playwright's Chromium can access its local test server. Then test the bulb and reader through a browser with supported DOM interaction, and measure frame pacing on the target 4 GB device. Full browser interaction, mobile rendering, actual WebGL pause/resume and measured performance remain unverified.

**Outcome:** Interaction-stability fixes and regression assertions are present in the current `main` branch. Homepage WebGL initialization and initial desktop rendering passed TinyFish observation; bulb/reader interactions remain blocked by TinyFish's current control interface.
