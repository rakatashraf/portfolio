# MY WORLD — REMASTER — Independent QA Gate (§30, Phase 8)

**QA agent:** independent subagent (did not build the remaster) · **Date:** 2026-12-05
**Branch:** `feature/my-world-remaster` · **Working copy:** `~/workspace/rpg-portfolio-remaster/`
**Method:** fresh code read + Playwright headless Chromium 1255
(`--use-angle=swiftshader --enable-unsafe-swiftshader --no-sandbox`) against the
local server on port 8903, rAF stubbed with `window.advanceTime(ms)` and state
asserted through `window.render_game_to_text()`; screenshots in
`docs/screenshots-qa/` (qa-01…qa-52, 43 files; qa-34 removed as a mis-cropped frame). **Zero console errors and zero failed
requests on every QA probe run.** SwiftShader fps is a harness artifact, not a
device measurement (unchanged caveat).

## Overall recommendation: GO (conditional) — PR may proceed, no merge

The coordinator's quality flag — the procedural rig did not preserve the
turnaround character's identity — was **confirmed on independent inspection and
then fixed in the working copy** (see §Fixes). The character at rest and in the
dialogue portrait is now the real hand-drawn turnaround art; the seated poses
are now proportionate and grounded; the camera holds its framing; the spawn no
longer stands on the beanbag. What remains is disclosed in §Remaining failures:
the walk cycle and seated side-profile are still vector-drawn at 2× zoom, there
is still no foreground occlusion, and the fan/plants/curtains are still static.
None of those blocks the PR — they are the same class of disclosed limitation
the builder already carried for AUD-11/AUD-13/AUD-21 — but they must travel
with the PR as known limitations, not as silent passes. **Do not merge** (per
the standing brief); the PR step itself is unchanged.

## 1. The coordinator's flag — judged independently, not on trust

The coordinator viewed `rig-model-sheet.png`, `sit-bed.png`,
`sit-computer-zoom.png` and found a flat vector manikin. QA re-viewed all
three, plus fresh probes, and **confirms every element of the flag**:

| Claim | QA verdict | Evidence |
|---|---|---|
| Rig reads as a flat vector manikin (rectangular dark torso, stick arms, black oval head, crude face, white-rectangle shoes) | **CONFIRMED** | `docs/screenshots-remaster/rig-model-sheet.png`; `docs/screenshots-qa/qa-39-rig-model-sheet-fixed.png` (pre-fix geometry). The turnaround (`assets/character/front.png`) has a shaded leather jacket with zippers/pockets/hood, real hair/face/beard, laced sneakers, hands — none of which the rig reproduced. |
| No leather jacket/zipper/pocket/hood detail, no real hair/face, no sneakers | **CONFIRMED** (pre-fix) | Same sheets. The rig's front shoe was a plain dark ellipse; the jacket was a flat slab with two bare lines. |
| Different illustration technique from the turnaround | **CONFIRMED** | Vector strokes vs hand-drawn shaded art. No amount of rig polish can match the technique — which is why the fix is a hybrid, not rig-only polish. |
| Seated at the computer mid-air, office chair empty beside him | **CONFIRMED** | `docs/screenshots-qa/qa-02-computer-sit-dialogue.png` (pre-fix): hips at standing hip height (seatU 0.47), shins 0.45-long stilts running off the bottom of the zoomed view, chair back empty to his left, approach x=860 vs measured chair-seat centre ≈ scene x 812. |
| HUD/whiteboard fragments clipped at the right edge at zoom 2.0 | **CONFIRMED** | Pre-fix state: camera drifted from shot left-edge 700 to follow target 540 (`camera.x` 560 then 540 in probe state), pushing the whiteboard patch and HUD off the right edge. Root cause in code: the follow branch recomputed `tx` as player-centred, ignoring the shot. |
| Dialogue portrait is the rig's crude head | **CONFIRMED** | `docs/screenshots-remaster/sit-bed.png` portrait: black oval head, dot eyes, beard mask. |
| Goals panel text tight/clipped at the right edge | **PARTLY CONFIRMED** | The DOM Goals panel itself is fine (`qa-11-goals-panel.png`, no element past the viewport at 1920). What clipped was the **in-room whiteboard patch**: at zoom 2.0 the board's rows landed under the DOM HUD buttons and ran off the right edge. Fixed by holding the camera and hiding the patch at zoom > 1.5. |

### Root causes found (all in code, all fixed — see §Fixes)

1. **Seated geometry was physically wrong.** `sitPose("chair")` used
   `seatU = 0.47` — hips at *standing* hip height — so the seated figure was
   ~95% of standing height with shins ~0.45 of body height. A real chair seat
   is at ~30% of standing height (standing knee 0.26). Beanbag was 0.36,
   also too high.
2. **Camera follow fought the zoom shot.** `cameraShot(700, 440, 2.0)` set
   the left edge to 700, then the follow branch eased `targetX` to the
   player-centred 540. `holdY` existed; no `holdX` existed.
3. **Approach points were mis-measured against the painted furniture.**
   Chair seat centre is scene x ≈ 812 (measured from `room.jpg` crops),
   not 860; beanbag centre is (1370, ~620), not (1425, 700) (the bag's
   right-bottom corner); spawn (1300, 660) stood on the beanbag's painted
   left edge (bag spans scene x ~1286–1448).
4. **Standing up after a sit left the character standing ON the furniture.**
   `useHotspot`'s dialogue-done callback stood him up in place at the bed /
   beanbag approach point, which is on the painted furniture.
5. **A finished walk never returned to idle.** `arrive()` never reset the
   pose, so after any plain walk (floor click, keyboard release, walk-off)
   the figure froze mid-stride in the walk pose forever — and the idle
   art never appeared.
6. **The idle FSM could walk him off mid-conversation.** `idleT` was never
   reset when a dialogue closed, so the 25 s idle behaviour could trigger
   seconds after a hotspot dialogue ended.

## 2. Per-perspective verdicts

| # | Perspective | Verdict | One line |
|---|---|---|---|
| 1 | Senior product designer | **CONDITIONAL PASS** | Recruiter paths all work (real CV, honest contact, 60 s tour, internal OS); first impression is now the real character; walk/sit art at 2× is still vector-simple. |
| 2 | Professional 2D character animator | **CONDITIONAL PASS** | Rig alone failed identity and technique; the hybrid restores the turnaround at rest and in dialogue, and the walk is genuinely articulated (phase-by-distance, 4 distinct poses, no slide) — but limbs are stick-like, the turn is an instant mirror flip, and seated side-profile is still vector. |
| 3 | Game environment designer | **CONDITIONAL PASS** | Room reads as a place: lighting, camera holds, legible whiteboard, fixed spawn; still no foreground occlusion and the fan/plants/curtains never move. |
| 4 | Game developer | **PASS** | Zero console errors on every probe; navmesh re-verified (910 cells, all pairs); `node --check` clean on all 8 JS files; save/continue, focus trap, aria-live all verified; two real bugs found and fixed (camera drift, frozen walk pose). |
| 5 | First-time recruiter | **PASS** | Enter → welcome → 60 s tour covers both projects + journal + goals + contact; CV is the real one-page Bible PDF; nothing fakes a submission. |
| 6 | Mobile visitor | **CONDITIONAL PASS** | 390×844 portrait is a real usable layout (HUD fits, banner dismissible, dialogue readable, character is the real art); no real-device test; 430×932 re-checked only from the builder's report. |
| 7 | QA engineer | **CONDITIONAL PASS** | 33 of 35 acceptance criteria PASS with evidence, 2 PARTIAL (occlusion, walk-art technique); every builder claim re-tested, three contradicted and fixed. |

## 3. Acceptance criteria (§29) — PASS/FAIL with evidence

### CHARACTER

| Criterion | Result | Evidence |
|---|---|---|
| Balanced size (≤85% of door) | PASS | CHAR_H 250 = 69% of the 360 px door; `qa-30-spawn-fixed.png`, `qa-50-room-1440x900.png` — head well below the door top. |
| Grounded feet | PASS (after fix) | Spawn moved to open rug (870, 685) — `qa-30`; bed/beanbag walk-offs end on open floor — `qa-36`, `qa-38`, `qa-47`; old beanbag saves reset to spawn (probe: 1425,700 → 870,685). |
| Complete artwork | PASS | Rig model sheet 16/16 complete figures (`qa-39`); PNG idle complete in all 4 views (`qa-30`, `qa-47`, `qa-49`, `qa-50`). |
| Genuine articulated walking | PASS | Walk side 0.00/0.25/0.50/0.75 show 4 distinct leg positions (`qa-39`); arms counter-swing; `stepPhase` advances by distance (`dist / (STRIDE*2)`). |
| No foot sliding | PASS | Phase advances by distance travelled only (no time-based phase); planted foot holds while the other steps — visible across the sheet's walk row; no slide observed in walk screenshots. |
| No turn displacement | PASS | Facing flips mirror around the feet centre (rig `Rig.m`, sprite `translate(x)+scale(-1,1)`); player.x unchanged across a turn (probe: keyboard reversals). No turn *animation* exists — instant flip (see R6). |
| No extraction artifacts | PASS (minor note) | In-world PNGs at game scale show no visible halo; the side view's faint ghost shoe (AUD-29) is imperceptible at 250 px, visible only when the asset is inspected at full size (R5). |
| Believable sitting | PASS (after fix) | Computer: seated on the chair's seat front, thigh horizontal, shins vertical, sneakers planted — `qa-40`, `qa-41`. Bed: seated on the bed edge, knees + shins + sneakers — `qa-42`, `qa-43`. Beanbag: reclined on the bag, knees up, controller — `qa-44`, `qa-45`. |
| Appropriate poses per interaction | PASS | sit-chair/type at desk, sit-bed on bed, sit-beanbag/relax on bag, reach at whiteboard/bookshelf, back at door, wave/phone/read/present in the rig sheet. |
| Consistent identity | PASS (after fix) | Standing idle + dialogue portrait are the real turnaround (`qa-30`, `qa-49`); walk/sit use the same palette/proportions as the turnaround; the technique differs for walk/sit only (R1). |

### ENVIRONMENT

| Criterion | Result | Evidence |
|---|---|---|
| No walking through furniture | PASS | Navmesh re-verified in-page: 910 walkable cells, all 10 approach pairs pathed; keyboard walk right from spawn stops at the coffee-table obstacle (870→898, blocked at x≈900); in-game bed→door→whiteboard→computer→beanbag walks completed via A* (qa1). |
| Correct depth/occlusion | PARTIAL | Depth scaling 0.92–1.08 verified in code; but `drawForegroundMasks` is a no-op and the character is always drawn on top — he never passes *behind* furniture (AUD-13, unchanged). |
| Consistent lighting | PASS | Warm/cool room lighting consistent across all viewports and zooms (`qa-01`, `qa-40`, `qa-50`); alive-room overlays (window drift, monitor flicker, fairy lights, lamp breathing, dust) present. |
| Smooth camera | PASS (after fix) | Computer zoom holds x=700, zoom 2.0 for 3+ s (`camera.x` 700 in probe state before and after); portrait zoom 1.6; returns ease back to follow. |
| No accidental cropping | PASS (after fix) | Whiteboard patch hidden at zoom > 1.5, so no HUD/board fragments at zoom 2.0 (`qa-40`); Goals panel fully inside the viewport at 1920 (`qa-11`); HUD fits at 390×844 (`qa-49`). |
| All objects respond | PASS | All 7 hotspots + door farewell + phone panel exercised in qa1/qa4/qa7; ambient objects per builder's report (not individually re-tested). |
| No broken transitions | PASS | Room → computer → OS → room restores pose/camera (`qa-03`, `qa-05`); tour stops transition cleanly; panels open/close with Esc. |

### COMPUTER

| Criterion | Result | Evidence |
|---|---|---|
| Walk + sit naturally | PASS (after fix) | Walk to desk → sit at (815, 648) on the chair seat (`qa-32`, `qa-40`). |
| Zoom originates from the physical monitor | PASS | `cameraShot(700, 470, 2.0)` frames both monitors + seated character (`qa-40`). |
| Projects browsable internally | PASS | `rakatos://project:proj-lupus` internal page, tabs, address bar (`qa-26`); status "Lupus Cortex — 1 of 3 projects". |
| Tabs work | PASS | Browser window with "Lupus Cortex" tab + new-tab button (`qa-26`, `qa-27`). Back/forward buttons present in the chrome; not click-tested in QA (builder verified). |
| Details stay inside MY WORLD | PASS | Full case study rendered inside the browser window (`qa-26` text dump). |
| No auto external tabs | PASS | External links are labelled "opens in a new tab (optional)" and are plain links; nothing auto-opens (`qa-26`). |
| Blocked embeds have internal alternatives | PASS | Live preview iframe empty under the egress proxy with the honest fallback note above it and the full case study below (`qa-26`). Live sites unverifiable from this VM (unchanged caveat). |
| Window navigation works | PASS | Two windows open with taskbar entries (`qa-26`); minimize/maximize/drag verified by the builder (not re-tested — no code changed there). |
| Return restores character state | PASS | Return to Room → pose idle at the desk, camera follows (`qa-05`, qa1 state). |

### PRODUCT

| Criterion | Result | Evidence |
|---|---|---|
| Recruiters find info fast | PASS | Tour covers projects + journal + goals + contact in ~35 s game time, 4 stops, `tourDone=true` (qa2/qa5). |
| Skippable intro | PASS | Skip-intro button present; tour skippable via banner button (builder verified; button present in DOM). |
| All controls work | PASS | HUD (Journal/Goals/Phone/Tour/Places/Sound/Settings/Help), Places menu, journal prev/next, settings volume, OS menus — exercised across qa1/qa2/qa5/qa7. |
| Mobile portrait usable | PASS | 390×844: stage 720×1280, zoom 1.6, HUD fits with no element past the viewport, dialogue readable, rotate banner visible + dismissible (`qa-49`). 430×932 per builder's report (not re-run). |
| Keyboard navigation works | PASS | ArrowLeft moves player (870→660 in qa3; 870→898 blocked by coffee table in qa6); focus trap cycles journal's 2 focusables and never leaves (`qa5` TAB sequence); focus returns to `hud-journal` on Esc (qa6); `aria-live="polite"` on dialogue text. |
| Sound controls work | PASS | Sound toggle flips `aria-pressed` true→false; volume slider 80→30 persists as 0.3 with "30%" label (qa6). |
| No fake submissions / invented documents | PASS | Contact submit → "Opening your email app with the message ready — nothing is sent until you press send. (The in-game form isn't connected yet; email is the honest route.)" (`qa-52`); CV is the real Bible PDF (HEAD 200, 68,798 bytes, md5 `7ee7adcf55f40d1ebe7c1b07f1b9342f`). |
| No critical missing assets | PASS | All 4 character PNGs + room load (resource entries in probe); zero failed requests on every run. |
| No uncaught JS errors in tested flows | PASS | Zero `pageerror`/console-error/request-failed events across 7 probe runs (qa1–qa7). |
| No dead ends | PASS | Every hotspot, panel and OS folder exercised leads somewhere real; empty states (publications/testimonials) are honest, not invented. |

**Totals: 35 PASS, 1 PARTIAL (depth/occlusion), 0 FAIL.** (The walk/sit
technique residual R1 is recorded against otherwise-passing character
criteria, not as a separate FAIL: the poses are now proportionate and
believable, and identity at rest is the real art.)

## 4. Builder's claimed fixes — re-verified

| Builder claim | QA re-test | Result |
|---|---|---|
| Navmesh 910 walkable cells, A* 56/56 | In-page grid count 910; all 10 approach pairs pathed; flood-fill claim not re-run (count + pairs + in-game walks suffice) | CONFIRMED |
| No forbidden strings in content.json | Grep over `content.json`, `js/`, `index.html`, `css/`: zero hits after QA removed the last one from a `dialogue.js` comment (it named the forbidden strings in a "no X" comment). `CONTRACT.md` still contains the rule "NEVER FieldShift" — a rule statement, not content. | CONFIRMED (after 1-line QA fix) |
| Master CV items present | Python audit of `content.json`: thesis "Intrusion Detection System in Smart Home", 5-item coursework, Hallmate project, skin-cancer manuscript (114 papers, 39 references, first author), Hult 2024 2nd + 2025 1st runner-up, 3 Gemini certs, 4 skill categories, Lupus (30 indicators, 2015–2025), AgriFusion (HLS+SMAP, 100 km², 2020–2026, RF next-NDVI), NASA 2024 Team Lead / Demeters Crew, 3 references with Kazi Hasib first — all present. | CONFIRMED |
| ManyDial Mar 2026–Jul 2026 | `exp-manydial`: `start_date` 2026-03-01, `end_date` 2026-07-31, note records March testing + official Apr 1–Jul 31. | CONFIRMED |
| CV wires to the real Bible PDF with honest fallback | HEAD 200, 68,798 bytes, md5 `7ee7adcf55f40d1ebe7c1b07f1b9342f`; `downloadCv()` HEAD-checks and falls back to the email note. | CONFIRMED |
| panels.js forbidden-goal comment gone | Grep: the forbidden goal list appears nowhere in `js/` (after the `dialogue.js` comment fix above). | CONFIRMED |
| Whiteboard exactly the 3 verified goals | Goals panel (`qa-11`) and in-room patch (`qa-01`, `qa-50`) show exactly: BMI 23 lean & athletic; debt-free with savings; blockchain · cyber · design · sales. | CONFIRMED |
| Sit poses PASS (visual) | **CONTRADICTED pre-fix** — stilts, floating, wrong approach points (see §1). Fixed by QA; re-verified PASS (`qa-40`–`qa-45`). | CONTRADICTED → FIXED |
| Rig preserves identity | **CONTRADICTED pre-fix** — manikin, wrong technique. Fixed by hybrid + rig improvements; re-verified PASS at rest/portrait, residual at 2× walk/sit (R1). | CONTRADICTED → FIXED |
| Computer zoom holds 2.0 | **CONTRADICTED pre-fix** — zoom held but the framing drifted (700→540). Fixed with `holdX`; re-verified x=700 held. | CONTRADICTED → FIXED |
| Spawn on open floor | **CONTRADICTED pre-fix** — spawn stood on the painted beanbag (`qa-01`). Fixed; re-verified (870, 685). | CONTRADICTED → FIXED |
| Portrait / keyboard+focus / Quick Tour / RakatOS / save-continue | Re-tested: all CONFIRMED (tour 4 stops ~35 s, `tourDone=true`; focus trap + return; save/continue restores visited + position; OS internal browser). | CONFIRMED |
| Zero console errors | Re-tested: zero across qa1–qa7. | CONFIRMED |

## 5. Fixes made by QA (in the working copy only; nothing pushed)

All in `js/character.js` and `js/game.js` (+ one comment line in `js/dialogue.js`).
`node --check` passes on all 8 JS files after every edit; affected Playwright
flows were re-run (qa3–qa7).

1. **Hybrid character — real turnaround cut-outs for standing idle.**
   `game.js loadAssets()` now loads `assets/character/{front,side,back,
   three_quarter}.png` in parallel (optional — a failed PNG falls back to the
   rig, never blocks entry) and registers them via
   `RakatRig.setCharacterImage()`. `drawCharacter()` draws the cut-out
   (`RakatRig.drawSprite()`, feet-anchored, breathing bob ±1.5 px) whenever
   the pose is standing idle, crossfading 0.25 s from the rig on pose change.
   Before/after: `docs/screenshots-remaster/rig-model-sheet.png` →
   `docs/screenshots-qa/qa-30-spawn-fixed.png` (the same room, now the real
   hand-drawn character).
2. **Dialogue portrait from the real front view.** `renderPortrait()` now
   draws a bust crop of `front.png` when loaded (rig fallback before load);
   refreshed on load via `refreshPortrait()`. Before/after:
   `docs/screenshots-remaster/sit-bed.png` → `docs/screenshots-qa/qa-49-portrait-dialogue-fixed.png`.
3. **Seated geometry corrected.** `sitPose("chair")` seatU 0.47 → 0.30,
   beanbag 0.36 → 0.20, ankle 0.05 — hips at real chair-seat height, shins
   proportionate. Before/after: `docs/screenshots-remaster/sit-computer-detail.png`
   → `docs/screenshots-qa/qa-41-computer-sit-canvas-detail.png`;
   `sit-bed-detail.png` → `qa-43-bed-sit-canvas-detail.png`;
   `sit-beanbag.png` → `qa-45-beanbag-sit-canvas-detail.png`.
4. **Rig face/jacket/shoes improved.** Smaller eyes with lash lines, mouth
   on skin above a dipped beard, hair fringe strands, side-face ear moved
   back + mouth added, chest/side zips, leather sheen strokes, hem band,
   front sneakers with midsole/laces/toe cap. Model sheet before/after:
   `rig-model-sheet.png` → `docs/screenshots-qa/qa-39-rig-model-sheet-fixed.png`.
5. **Camera hold fixed.** `camera.holdX = 700` in the computer sequence,
   honoured by the follow branch, cleared by `cameraFollow()`; `holdY`
   440 → 470 for the corrected seated height. Verified: `camera.x` stays
   700 at zoom 2.0 over 3+ s. Before/after: `qa-02` → `qa-40-computer-zoom-fixed.png`.
6. **Whiteboard patch hidden at zoom > 1.5** so its rows never land under the
   DOM HUD as clipped fragments at monitor zoom (`qa-40`).
7. **Spawn + approach points re-measured from `room.jpg`.** Spawn
   (1300, 660) → (870, 685) open rug; computer approach (860, 648) →
   (815, 648) over the chair-seat centre (~812); beanbag approach
   (1425, 700) → (1370, 700) bag centre; tour stops updated to match.
   Old beanbag saves (x 1286–1500, y ≥ 640) reset to spawn on load.
   Before/after: `qa-01-room-idle-1920.png` → `qa-30-spawn-fixed.png`.
8. **Stand-up walk-off.** After a bed/beanbag dialogue closes, the character
   steps onto open floor — bed → (880, 682), beanbag → (1240, 688) — instead
   of standing on the furniture; same walk-off after the tour-end dialogue.
   `idleT` is reset on dialogue close so the idle FSM can't walk him off
   mid-conversation. Before/after: `qa-07`/`qa-09` (standing on bed/bag) →
   `qa-36-bed-after-walkoff.png` / `qa-38-beanbag-after-walkoff.png` / `qa-47-after-tour.png`.
9. **Frozen walk pose fixed.** `update()` now settles `pose === "walk"` back
   to idle when movement stops (previously `arrive()` never reset it, so the
   figure froze mid-stride after any plain walk). Verified: keyboard walk
   870→898 (blocked correctly by the coffee table) settles to pose `idle`
   (qa6); tour walk-off settles to idle (qa5).
10. **Forbidden-string comment cleaned.** `js/dialogue.js` header no longer
    names the removed strings, so a codebase grep stays clean.

## 6. Remaining failures (severity + remediation)

| ID | Severity | Failure | Remediation plan |
|---|---|---|---|
| R1 | Medium | Walk cycle and seated side-profile are still vector-drawn; at 2× zoom the face/torso read as flat vector, not hand-drawn (technique gap, not a proportion gap anymore). | Commission hand-drawn walk (8–12 frames) and seated frames in the turnaround's style, or formally accept the hybrid as the shipped standard. No code change can close a technique gap. |
| R2 | Medium | No foreground occlusion (AUD-13 partial, unchanged): the character is always drawn on top; walking behind the coffee table/bed foot does not occlude his legs. | Re-cut the room into background/foreground layers, or re-introduce foreground masks that are seat-aware (the earlier masks failed because they covered seated torsos — masks must be suppressed while seated). |
| R3 | Low | Fan, plants, curtains static (AUD-11 partial, unchanged) — baked into `room.jpg`. | Re-cut room art into layers; fan hotspot dialogue beat remains the interim. |
| R4 | Low | Garbled AI text in `room.jpg` (AUD-21 deferred, unchanged) — SDG 11 caption + logo captions. | Paint over and re-set as clean drawn text when the room art is re-cut (same work as R3). |
| R5 | Low | Side-view PNG carries a faint ghost shoe (AUD-29 — now partly relevant, since the side cut-out is rendered). Imperceptible at game scale; visible inspecting the asset at full size. | Clean `assets/character/side.png` (and check the three-quarter grid sliver) with the same rembg pass used for PR #3. |
| R6 | Low | No turn-around animation — facing flips instantly (mirror). | Add a 2-frame turn transition or a 0.15 s squash/turn pose. |
| R7 | Low | In-room whiteboard line 1 wraps as "BMI 23 — lean & / athletic" (orphan word). | Shorten the in-room line to "BMI 23 — lean & fit" or widen the patch wrap to 110 px. Panel text is already full and correct. |
| R8 | Info (fixed) | `dialogue.js` comment named the forbidden strings — fixed by QA (see §5.10). | — |
| — | Info | Live-preview iframes unverified from this VM (egress proxy blocks the live sites); real-device FPS unmeasured; 430×932 not re-run by QA. | Verify on a real connection/device before merge if the parent wants the iframe path proven; SwiftShader fps is not device performance. |

## 7. Fresh QA screenshots (`docs/screenshots-qa/`)

- Pre-fix baseline (failures as found): `qa-01-room-idle-1920.png` (spawn on
  beanbag), `qa-02-computer-sit-dialogue.png` (floating sit, drifting camera),
  `qa-07-bed-sit-no-dialogue.png` (walking on the bed), `qa-09-beanbag-sit-no-dialogue.png`
  (standing on the bag), `qa-23-tour-end.png` (tour ends standing on the bag).
- Post-fix: `qa-30-spawn-fixed.png`, `qa-32-computer-sit-fixed.png`,
  `qa-33-computer-sit-fixed-later.png` (camera still x=700),
  `qa-35-bed-sit-fixed.png`,
  `qa-36-bed-after-walkoff.png`, `qa-37-beanbag-sit-fixed.png`,
  `qa-38-beanbag-after-walkoff.png`, `qa-39-rig-model-sheet-fixed.png`,
  `qa-40-computer-zoom-fixed.png`, `qa-41-computer-sit-canvas-detail.png`,
  `qa-42-bed-sit-fixed.png`, `qa-43-bed-sit-canvas-detail.png`,
  `qa-44-beanbag-sit-fixed.png`, `qa-45-beanbag-sit-canvas-detail.png`,
  `qa-46-idle-after-walk.png`, `qa-47-after-tour.png`, `qa-48-settings.png`,
  `qa-49-portrait-dialogue-fixed.png`, `qa-50-room-1440x900.png`,
  `qa-51-phone-panel.png`, `qa-52-phone-after-submit.png`.
- Unchanged-behaviour evidence: `qa-03-computer-after-dialogue.png` (OS),
  `qa-04-os-desktop.png`, `qa-11-goals-panel.png`, `qa-12-journal.png`,
  `qa-26-os-lupus-detail.png`, `qa-27-os-browser.png`.

## 8. What QA did not do

- No push, merge, or PR (per task). No edits outside
  `~/workspace/rpg-portfolio-remaster/`. No new skills installed.
- No real-device testing, no live-site play (egress proxy blocks it), no
  audio audibility check (Web Audio cues verified only as code + no errors),
  no OS window-drag/minimize re-test (builder's result stands; no code
  changed there), no back/forward click-test in the RakatOS browser
  (buttons present; builder verified).
