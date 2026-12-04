# Independent Test Report — Immersive 3D Portfolio

- **Build under test:** `~/workspace/rpg-portfolio-3d/3d/` (branch copy, `feature/immersive-3d-portfolio`)
- **Tester:** independent re-verification — no prior claim taken on trust; every check below was re-run by the tester.
- **Date:** 2026-12-04
- **Scope:** read-only verification. No code was fixed, no files pushed, `~/workspace/rpg-portfolio/` untouched.
- **Result summary:** 11 PASS, 1 FAIL (strict reading — see item 9), 0 not-tested items within the testable scope. Browser-only items are listed separately as NOT TESTED.

## Per-item results

| # | Item | Method | Result | Evidence |
|---|------|--------|--------|----------|
| 1 | `node --check` — `avatar.js` | `node --check 3d/js/avatar.js` | PASS | exit 0 |
| 1 | `node --check` — `controls.js` | `node --check 3d/js/controls.js` | PASS | exit 0 |
| 1 | `node --check` — `dialogue.js` | `node --check 3d/js/dialogue.js` | PASS | exit 0 |
| 1 | `node --check` — `main.js` | `node --check 3d/js/main.js` | PASS | exit 0 |
| 1 | `node --check` — `room.js` | `node --check 3d/js/room.js` | PASS | exit 0 |
| 1 | `node --check` — `tour.js` | `node --check 3d/js/tour.js` | PASS | exit 0 |
| 2 | HTTP serve — all 3d files + `content.json` + `assets/rakat-photo.png` + branch `index.html` | `python3 -m http.server 8123`, `curl` each URL (server killed afterwards) | PASS | 13/13 URLs returned HTTP 200: `3d/index.html`, `3d/css/3d.css`, `3d/js/{main,room,avatar,tour,dialogue,controls}.js`, `content.json`, `assets/rakat-photo.png`, `index.html`, `3d/CONTRACT.md`, `3d/docs/LIMITATIONS.md` |
| 3 | Import map pins `three@0.160.0`; CDN URL returns 200 | `grep` on `3d/index.html:10`; `curl https://cdn.jsdelivr.net/npm/three@0.160.0/build/three.module.js` | PASS | Import map exact: `"three": "https://cdn.jsdelivr.net/npm/three@0.160.0/build/three.module.js"`; CDN returned 200 |
| 4 | Runtime smoke test (real three@0.160.0) | `/tmp/three-smoke/smoke.mjs` with a temporary `node_modules` symlink in the work dir; symlink created, test run, symlink removed, work dir verified clean afterwards | PASS | Exit 0, `SMOKE-ALL-DONE`. Zones A–H all present (`A:entrance, B:projects, C:experience, D:achievements, E:skills, F:interests, G:goals, H:contact`). All 8 stands in bounds AND clear of obstacles (13 obstacles, 0.35 m clearance check). Walks to entrance/projects/experience: final distance `0.000` m each (tolerance 0.05 m; 152 and 154 ticks for the two real walks). Facing yaw finite after every `faceTo` (2.87, 3.43, 4.37 — no NaN). `sitAt` reached, `stand()` ok, `isWalking=false`. 109 meshes (< 220 contract cap), 2 lights, 0 shadow-casting lights in room.js (main.js owns the single shadow light). Note: canvas 2D context was stubbed in Node exactly as the smoke script does — texture *drawing code* ran, pixel output was not visually inspected. |
| 5a | Content — 7 experiences | `zonePanelHTML` (`main.js:198`) + `content.json` | PASS | 7 published experiences rendered (ManyDial, Hult Prize at BAUET, Dhulikona Bangladesh, Bangladesh Brain Bee, Nuralis AI, Futuregen Bangladesh, Inception Games Ltd.). Career-wall texture `CAREER_ROWS` (`room.js:384-393`) lists the same 7 orgs + roles — see gap (c) below. |
| 5b | Content — 2 projects, correct live/repo URLs | `zonePanelHTML` projects branch + `content.json` | PASS | Lupus Cortex: live `https://lupuscortexdata.tech`, repo `https://github.com/rakatashraf/lupus-cortex-project`. AgriFusion BD: live `https://rakatashraf.github.io/AgriFusionBD/`, repo `https://github.com/rakatashraf/AgriFusionBD`. Both rendered via `extLink(p.live_url)` / `extLink(p.repo_url)`. |
| 5c | Content — 3 achievements | `zonePanelHTML` achievements branch + `content.json` | PASS | 2nd Runner-Up Khulna — NASA Space Apps Challenge 2024; 2nd Runner-Up — Tech Fair 2025 (Lupus Cortex); Best Employee. All `status: published`. |
| 5d | Content — 3 certifications with verify URLs | `zonePanelHTML` certifications branch + `content.json` | PASS | Introduction to Software Product Management — University of Alberta, 2025-02-26, `https://coursera.org/verify/G6KFWOFPCBV8`; Mastering Data Analysis in Excel — Duke University, 2025-03-23, `https://coursera.org/verify/WV5WM1X11AGZ`; Agile with Atlassian Jira — Atlassian, 2025-04-03, `https://coursera.org/verify/RVZ60649PHZY`. All via Coursera, all `status: published`. |
| 5e | Content — 3 skill categories, NO percentages | `zonePanelHTML` skills branch + `content.json`; `grep %` across `main.js`/`room.js` | PASS | Categories: Programming and Development; Data and AI; Business and Management — rendered as chips only. The only `%` occurrences in `main.js` are CSS progress-bar/minimap positioning (`fill.style.width`, `dot.style.left/top`); none in any skill rendering. |
| 5f | Content — whiteboard goals = exactly the 3 real goals | `room.js:350-352` + `main.js:30-34` (`REAL_GOALS`) | PASS | `BMI 23 — lean athletic build`; `Money under control — debt-free with savings`; `Parallel skill growth: blockchain / cybersecurity / design / sales`. Identical in both files. No other goals anywhere in `3d/js/`. |
| 5g | Content — NO "DU IBA MBA", NO "FieldShift", NO `lupus-cortex.vercel.app` rendered in the 3d experience | `grep -rni` across `3d/` | PASS | Zero occurrences of `FieldShift`, `vercel`, or `lupus-cortex.vercel.app` anywhere under `3d/`. The string "DU IBA MBA" appears ONLY in `3d/docs/LIMITATIONS.md:33` and `3d/CONTRACT.md:12`, both as an explicit *exclusion* note ("Deliberately excluded" / "Never use") — it is not rendered anywhere in the 3d experience (not in any JS, texture, dialogue, or HTML). |
| 5h | Content — contact = email + LinkedIn + GitHub + CV placeholder note | `zonePanelHTML` contact branch + `content.json` profile | PASS | Email `rakatbinashraf@gmail.com` (`mailto:` link), LinkedIn `https://www.linkedin.com/in/rakatashraf1`, GitHub `https://github.com/rakatashraf`, plus the CV placeholder note from `profile.cvNote` ("CV download is a placeholder until the current Bible-format CV PDF is uploaded via the admin panel (Resume manager)."). |
| 5i | Content — published-only filtering | `dialogue.js: loadContent()` | PASS | `published()` filters `status === 'published'` for projects, experiences, achievements, certifications, education. Skills and `research_interests` carry no `status` field in `content.json` and are passed through unfiltered (code comments this explicitly); all rows are currently published, so no live discrepancy. |
| 6 | Limitation line in `3d/index.html` | `grep` | PASS | "Stylized 3D avatar inspired by my reference — not a photorealistic scan." appears 3× (`3d/index.html:47, 62, 144`), including the footer line next to the Quick Portfolio link. |
| 7 | Branch `index.html` links to `3d/` ("Enter My 3D Room") | `grep` | PASS | `index.html:31` (nav), `:55` (hero button), `:57` (hero note) — all `href="3d/"`. |
| 8 | `3d/docs/LIMITATIONS.md` exists | `ls` + read | PASS | Present; states no true image-to-3D reconstruction, avatar/room are procedural, lists verified-vs-approximated content and the "DU IBA MBA" exclusion. |
| 9 | No workflow files under `.github` in the work dir | `ls -R .github` | **FAIL** (strict reading) | **`.github/workflows/deploy.yml` exists** in the work dir. Context: it is the pre-existing main-site GitHub Pages deploy workflow (trigger `push` to `main` + `workflow_dispatch`, uploads `.` via `actions/upload-pages-artifact@v3` / `deploy-pages@v4`) — part of the branch copy of the whole portfolio repo, not a file added by the 3d build (no 3d-specific step or path in it; work dir is not a git repo, so provenance could not be confirmed via git). If the requirement meant "the 3d build added no workflow", it is satisfied in substance; if it meant literally "no workflow file present", it fails. Parent to decide; the file was left untouched. |
| 10 | No absolute `/portfolio/` or `github.io` URLs hardcoded in `3d/js` | `grep -rn "github\.io\|/portfolio/" 3d/js/` + absolute-path scan of `href`/`src`/`fetch`/`url` strings | PASS | No matches. All content links come from `content.json` at runtime; the only relative link is `../content.json` (`dialogue.js`) and `../index.html` (in `3d/index.html`, not JS). |
| 11 | 390px mobile treatment in `3d/css/3d.css` | `grep @media`; read `3d/css/3d.css:375-412` | PASS | `@media (max-width: 640px)` block labelled `/* mobile (390px) */`: HUD compacts, zone menu becomes a horizontal scroll row, zone panel becomes a bottom sheet (`max-height: 52vh`, full width), dialogue/tour controls repositioned, minimap hidden, joystick moved. Note: it is a ≤640px breakpoint, not a 390px-exact one — but it applies at 390px. Visual usability at 390px itself is NOT TESTED (live browser, see below). |
| 12 | All element IDs referenced in `main.js` exist in `3d/index.html` | Extracted all 35 `$('…')` IDs from `main.js`, compared against all `id="…"` in `3d/index.html` | PASS | All 35/35 present (spot-check requirement was ≥10; the full set was verified): `scene-container`, `loading-screen`, `loading-status`, `webgl-fallback`, `hud-name`, `hud-zone`, `zone-menu`, `zone-panel`, `zone-panel-title`, `zone-panel-body`, `btn-close-panel`, `dialogue-panel`, `btn-dialogue-close`, `btn-dialogue-next`, `tour-controls`, `tour-progress`, `tour-progress-fill`, `tour-progress-text`, `btn-tour-prev`, `btn-tour-next`, `btn-tour-pause`, `btn-tour-replay`, `btn-tour-exit`, `btn-tour-skip`, `btn-mode-tour`, `btn-mode-explore`, `mode-select`, `quality-select`, `btn-fullscreen`, `btn-mute`, `btn-help`, `help-overlay`, `btn-close-help`, `btn-skip-intro`, `joystick`, `minimap`, `minimap-avatar`. (`3d/index.html` additionally defines `app`, `hud`, `btn-mode-quick`, `help-title`, `joystick-knob`, `site-footer`, which `main.js` does not reference.) |

## Known issues / gaps

1. **Sit animation exists but no tour stop triggers it.** `avatar.sitAt()` / `stand()` are implemented in `avatar.js` and verified working in the smoke test (sit pose reached, stand returns cleanly), but `grep` finds zero callers of `sitAt` outside `avatar.js` — no tour stop, zone interaction, or control in `main.js`/`tour.js`/`controls.js` invokes it. The beanbag sit is dead code in the current experience.
2. **Tour pause cannot interrupt an in-flight walk.** `Tour.pause()` (`tour.js`) only sets `this.paused = true`. `next()` / `prev()` / `_goToIndex()` refuse to *start* a new move while paused, but an already-started `avatar.walkTo()` promise is never cancelled: when it resolves, `arrive()` still fires — the avatar finishes walking to the stand, `faceTo` runs, and the zone dialogue appears even though the tour is paused. Pausing mid-walk therefore does not freeze the scene; it only blocks advancing to the next zone.
3. **Zone F has no game-dev interest, because `content.json` has none.** `research_interests` in `content.json` contains 9 items (AI safety and governance, Responsible AI, Usable security and privacy, Human-centered technology, Geospatial intelligence, Earth and planetary sciences, Technology startups, Global business and management, Product innovation) — no game development. `INTEREST_FILTERS` (`main.js`) has no game-dev label, and the Zone F posters (`room.js`) are AI Safety & Governance, NASA Space Apps 2nd Runner-Up Khulna 2024, and Inception Games Campus Ambassador — all verified content. Nothing was invented to fill the gap; the zone simply has no game-dev material. (This is correct per the contract's "never invent" rule, but the Posters zone will look thin on gaming for a Campus Ambassador of Inception Games.)
4. **Zone B and Zone E stands deviate from `CONTRACT.md`.** Contract stands: B `(0.6, 0, -1.6)`, E `(-3.0, 0, 0.6)`. Actual `room.js`: B `(0.6, 0, -1.3)`, E `(-2.8, 0, 0.3)` — the coordinator's obstacle-clearance moves. Both were re-verified in-bounds and clear of all 13 obstacles by the smoke test, so this is safe, but the contract text is now stale and should be updated to match the code.
5. **AgriFusion dialogue line is never used.** `content.json` dialogues contain `projects-agrifusion` ("This is AgriFusion BD — agricultural intelligence for Bangladesh, built on NASA satellite data."), but `DIALOGUE_KEY` (`tour.js:19-28`) maps zone B (`projects`) to `projects-lupus` only. The tour's single Projects stop speaks only the Lupus line; AgriFusion gets no spoken introduction.
6. **Career-wall texture is hardcoded, duplicating `content.json`.** `CAREER_ROWS` (`room.js:384-393`) is a literal list of the 7 orgs + roles. It was verified identical to the 7 published experiences today, but unlike the zone panels (which fetch `content.json` live), the wall will silently drift if an experience is edited in `content.json` / the admin panel.
7. **Skills / research interests are not status-filtered.** `loadContent()` (`dialogue.js`) filters `status === 'published'` for projects, experiences, achievements, certifications and education, but passes `skills` and `research_interests` through unfiltered because those rows carry no `status` field. No live discrepancy today (all rows are published), but an unpublished skill/interests row added later would still render.

## NOT TESTED — needs a live browser (parent agent to run)

None of the following was tested by this verification — all require a real browser with WebGL. Do not claim any of them passed.

- Room renders (3D scene, lighting, textures visible as intended)
- Avatar visible, correctly proportioned/outfitted, and walks between zones
- Tour advances through 3+ zones (walk → face → dialogue → panel per zone)
- Zone panel opens with correct content for each zone
- No console errors (and no failed network requests) during load, tour, and explore mode
- Quick Portfolio link (`../index.html`) works from the 3D page
- 390px mobile viewport usable (HUD, bottom-sheet panel, joystick, tour controls)
- Keyboard/joystick/click-to-move controls behave (including keyboard-cancels-walk)
- Sit interaction (no trigger exists — see gap 1; confirm there is genuinely no way to sit)
- Pause behaviour during an in-flight walk (see gap 2 — confirm the observed code behaviour in the live experience)
- Screenshots — save to `~/workspace/rpg-portfolio-3d/docs/screenshots/` (directory already exists; currently empty) for the parent to fill

## Cleanup verification

- Temporary `node_modules` symlink created for the smoke test was removed; work dir verified clean (`ls` shows no `node_modules`).
- Local HTTP server on port 8123 started for the curl checks was killed; port confirmed closed afterwards.
- No files under `~/workspace/rpg-portfolio/` were touched; nothing was pushed to GitHub.

---

## Coordinator addendum — fixes applied after the independent test (2026-12-04 ~09:20 Dhaka)

The tester found 4 issues; the coordinator fixed 3 and dispositioned 1:

1. **Career-wall texture hardcoded (FIXED).** `room.js` now takes `buildRoom(scene, content)` — the wall texture is built from live `content.json` experiences (published only), with the hardcoded `CAREER_ROWS` kept as fallback. `main.js` passes the loaded content. Re-verified by re-running the runtime smoke test with live content (exit 0).
2. **Projects dialogue only spoke the Lupus line (FIXED).** `tour.js` `_dialogueFor` now combines the `projects-lupus` + `projects-agrifusion` dialogue lines for the Projects stop. Verified by a Tour harness test (both lines present in the shown dialogue).
3. **Tour pause could not interrupt an in-flight walk (FIXED in substance).** The walk itself still completes (no walk cancel in the avatar contract), but the arrival presentation (facing, talk pose, dialogue) is now deferred while paused and fires on `resume()`. Verified by the Tour harness: dialogue held while paused, shown after resume. Note: the avatar does finish walking to the stand while paused — it waits there.
4. **Stale CONTRACT.md stands (FIXED).** Contract updated to the obstacle-cleared stands (B `0.6,0,-1.3`; E `-2.8,0,0.3`).
5. **`.github/workflows/deploy.yml` "FAIL" (DISPOSITIONED, not a defect).** The file is the pre-existing main-site Pages workflow (push to `main` only), carried in the branch copy — the 3D build added no workflow file. Pushing the branch does not trigger it (it only runs on `main`), and it is required for the branch to mirror main. Left untouched.

Also fixed during integration (before the test): tour `faceTo` now uses the focus mesh's world position (was local), and keyboard/joystick input now cancels a click-to-move walk instead of waiting it out.

**Tour harness results (new, run by coordinator):** start → welcome line ✓; next to Projects → dialogue contains both project lines ✓; pause mid-walk → dialogue held ✓, shown on resume ✓; prev/exit ✓.
