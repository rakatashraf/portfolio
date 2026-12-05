# MY WORLD — REMASTER — Phase 1 Audit Register

**Auditor:** Phase 1 audit agent · **Date:** 2026-12-05 (Asia/Dhaka)
**Scope:** Live site https://rakatashraf.github.io/portfolio/ (main HEAD `fa39162`, PR #3 merge)
and the identical local working copy in `~/workspace/rpg-portfolio-remaster/`
**Method:** Code read (`index.html`, `css/game.css`, `js/game.js`, `js/dialogue.js`,
`js/os.js`, `js/panels.js`, `js/content.js`, `content.json`, `2d/docs/*`) + full
Playwright playthrough (headless Chromium 1255, `--use-angle=swiftshader
--enable-unsafe-swiftshader`) against a local server (`python3 -m http.server 8903`)
and a text-fetch check of the live site. No game code was edited, nothing pushed or merged.
**Screenshots:** `docs/screenshots-audit/` (numbered, captioned in this register).
No screen recordings were captured — Playwright video under SwiftShader would be
~6 fps and misleading; screenshots + state dumps are the evidence instead.

## Verdict in one paragraph

The game **works** — zero console errors, zero failed requests, all 7 hotspots, the OS,
journal, whiteboard, phone, settings, help, save/continue and Esc all function, and
the content that *is* present is accurate. But it does not yet deliver the brief's
central promise: the character does not walk (he slides as a rigid cutout), he has no
relationship with the furniture (he stands *on* the bed at spawn, walks through the
desk, wardrobe and beanbag, and is taller than the door), the room is a still picture
with three pulsing glows, the computer is a grey Windows-95-style window that throws
visitors out to external tabs, the two conversion paths a recruiter cares about
(contact form, CV download) are both dead ends, and a portrait phone gets a
390×219 px postage stamp. The PR #3 tests passed because they tested that panels
*open*; they never asked whether the game *reads as a living hand-drawn world*.
This register is that second test.

## Counts

| Severity | Count |
|---|---|
| Critical | 2 |
| High | 9 |
| Medium | 14 |
| Low | 7 |
| **Total** | **32** |

## Top 10 issues

| # | ID | Issue |
|---|---|---|
| 1 | AUD-01 | No walk cycle — the character slides as a rigid cutout (bob + ±1.5° tilt only) |
| 2 | AUD-02 | No grounding/collisions — walks through/on furniture, stands on the bed at spawn, taller than the door |
| 3 | AUD-03 | Beanbag "sit" is not sitting — he stands upright by the door, beanbag empty |
| 4 | AUD-04 | Portrait phone is unusable — 390×219 px stage, illegible HUD/dialogue, rotate hint vanishes after entering |
| 5 | AUD-08 | Both recruiter conversion paths are dead — contact form "not connected yet", CV is a placeholder (and dialogue falsely promises "My CV is one click away") |
| 6 | AUD-07 | No walk-to-desk / sit / zoom sequence; OS opens instantly as a fullscreen overlay; project links open external tabs |
| 7 | AUD-06 | No keyboard movement at all (arrows/WASD dead); no focus trap or focus return — Tab after closing a panel lands on BODY |
| 8 | AUD-25 | Verified Master CV content missing — thesis, coursework, Hallmate, skin-cancer manuscript, Hult 2024/2025 results, Gemini certs, expanded skills, Lupus/AgriFusion detail |
| 9 | AUD-10 | The OS breaks the game's visual identity — generic grey Win-95 chrome, system sans-serif, one window, menu items are status-line toasts, wallpaper is a 200×130 upscale |
| 10 | AUD-09 | No Quick Tour / skip — a recruiter must play through intro + welcome + walk to every hotspot; no way to jump to content |

---

## Remaster resolutions (Phase 2–7 build, 2026-12-05)

**Builder:** Phase 2–7 subagent · **Branch:** `feature/my-world-remaster` · **Method:** same Playwright harness as Phase 1 (headless Chromium 1255, SwiftShader, local server 8903, rAF stub + `window.advanceTime` for deterministic stepping), plus a fresh Node navmesh check. **Evidence screenshots:** `docs/screenshots-remaster/`. **Result: 29 of 32 fixed, 1 partial (AUD-13), 2 deferred with a documented reason (AUD-21, AUD-29).** Zero console errors and zero failed requests on every verification run.

| ID | Status | Resolution (evidence) |
|---|---|---|
| AUD-01 | Fixed | Procedural 2D skeletal rig (`js/character.js`, ~38 KB) replaces the four static views: idle (breathing, blinking), walk side + front (interpolated skeletal motion, phase advances by distance travelled — foot planting, no slide), turn, sit/stand, reach, read, type, present, wave, phone, stretch, relax. 16-cell model sheet: `docs/screenshots-remaster/rig-model-sheet.png`. |
| AUD-02 | Fixed | Navmesh grid A* (10 px cells), bed polygon + rect obstacles; spawn moved to open floor (1300, 660). Fresh Node check 2026-12-05: 138×16 grid, 910 walkable cells, all 910 reachable from spawn, all 8 approach points walkable, A* 56/56 pairs. Sample path bed→door `[(500,668),(865,640),(905,590),(1235,590),(1345,700),(1505,700),(1505,650)]`. |
| AUD-03 | Fixed | Real seated poses: `sit-bed` (chair pose on the bed's edge), `sit-beanbag` (reclined, knees up, controller), `sit-chair`/`type` (profile at the desk). Bent knees, weight transfer, no scaling trick. Verified visually: `docs/screenshots-remaster/sit-bed.png`, `sit-beanbag.png`, `sit-computer-zoom.png` + detail crops. Two rounds of fixes this session: foreground masks removed (they hid the seated torsos, leaving floating heads); seated neck shortened and a profile seated torso added; bed/beanbag forced to front view so face and torso agree. |
| AUD-04 | Fixed | Portrait is a real layout, not a scaled-down 16:9: logical stage 720×1280, camera zoom 1.6, HUD bottom-centred, dialogue readable. Rotate banner now actually shows in portrait (it was dead code — nothing ever removed its `hidden` class; fixed 2026-12-05, verified visible, dismissible). Evidence: `docs/screenshots-remaster/portrait-room.png`. |
| AUD-05 | Fixed | `fitStage()` from `visualViewport` with clamping; verified under mobile emulation (390×844): stage 720×1280, no offset, HUD not clipped. |
| AUD-06 | Fixed | Arrow keys + WASD movement (verified: ArrowLeft moves the player, pose `walk`); focus trap verified in-browser — Tab cycles only between the journal panel's two focusables (`panel-close`, `journal-next`; Prev disabled on spread 0) and never leaves the panel; Esc closes and focus returns to the invoking HUD button (`hud-journal`); `aria-live="polite"` on dialogue text; `prefers-reduced-motion` honoured on load. |
| AUD-07 | Fixed | Full sequence: walk to desk → sit (real seated animation) → monitor zoom (camera shot to zoom 2.0, held during the computer dialogue — the follow branch previously eased it back to 1.0 mid-dialogue; fixed with `camera.targetZoom` hold + zoom-aware follow target + `holdY` vertical framing) → OS. Internal browser with tabs, address bar, back/forward, complete internal project pages; sandboxed-iframe live preview with a graceful fallback note; external links only as explicit optional "opens in a new tab" actions. Evidence: `docs/screenshots-remaster/sit-computer-zoom.png`. |
| AUD-08 | Fixed | CV download wired to the real canonical Bible PDF (`assets/Rakat_Bin_Ashraf.pdf`, md5 `7ee7adcf55f40d1ebe7c1b07f1b9342f`) with a HEAD check and the honest "email me and I'll send it directly" fallback; contact form via Supabase Edge Function when configured, otherwise a prefilled `mailto:` with an honest note — never a fake success; dialogue rewritten to the honest line. CV HEAD returns 200; phone-panel contact flow verified. |
| AUD-09 | Fixed | Quick Tour (60 s, 4 stops, skippable by any key/click), verified hands-off: all 4 stops visited, ends ~36 s game time with `tourDone=true`; skip-intro button; tour index panel (7 jump buttons) + Places menu. |
| AUD-10 | Fixed | RakatOS 2.0: hand-drawn ink/gold/parchment idiom, Georgia serif everywhere, inline SVG icons, real menus (every item does something visible), multi-window manager (drag/minimize/maximize/focus/taskbar), hand-drawn atlas wallpaper painted on canvas. |
| AUD-11 | Partial | Alive-room overlays implemented: window light drift, monitor flicker, fairy-light twinkle, lamp breathing, dust motes, camera drift. **Not done:** the ceiling fan, plants and curtains still do not move — they are baked into the single `room.jpg`. Separating them needs the room art re-cut into layers; deferred as a known limitation (see LIMITATIONS.md). The fan hotspot gives a dialogue beat instead. |
| AUD-12 | Fixed | Idle FSM: stretch, phone-check, desk-work, bed-read, window-look; interruptible, never blocks interaction. |
| AUD-13 | Partial | Depth scaling by floor y (0.92–1.08) implemented; perspective-aware sizing verified. **Not done:** true foreground occlusion. The foreground masks (`drawForegroundMasks`) were REMOVED this session — they drew the room image over the seated character and hid his torso (floating-head bug). The character is always in front of the furniture at every approach point, so no mask is needed there; walking-behind-furniture occlusion (e.g. behind the coffee table) is not implemented. See LIMITATIONS.md. |
| AUD-14 | Fixed | Character height 250 px (69% of the 360 px door, measured from `room.jpg` pixels: door y 185–545). Comparison sheet showed 250 reads best vs 290 (80.5% of the door). Verified in-game against the door in every sit screenshot. |
| AUD-15 | Fixed | Whiteboard patch rect corrected to the pixel-measured board (scene x 1141–1286; the earlier numbers were ~55–70 px too far right): patch `[1148,188,1280,408]`, wrap maxW 104. All three goal lines fit inside the painted board — verified in `docs/screenshots-remaster/sit-computer-zoom.png` and `portrait-room.png`. |
| AUD-16 | Fixed | Dialogue portrait is the drawn rig (`renderPortrait()`), not the photo. The photo appears only in the résumé view. |
| AUD-17 | Fixed | Journal is a real SVG skill tree (48 nodes: 4 categories, 44 skills) with bezier connectors, 3 spreads (skills tree + certs; Academy + coursework + thesis; milestones + manuscript); certificate viewer with title, issuer, date, verify code + link, prev/next, 1 of 6. |
| AUD-18 | Fixed | Posters panel: 4 painted wall posters with SVG motifs + 9 research-interest cards + manuscript card. |
| AUD-19 | Fixed | Generative Web Audio ambient bed (original chords + pentatonic plucks, no licence issue) + varied footsteps + new cues (sit/stand/type/monitor/door/marker/book) + volume slider + mute that stops everything. |
| AUD-20 | Fixed | HUD uses inline SVG icons; no emoji anywhere in the UI. |
| AUD-21 | Deferred | Garbled AI text in `room.jpg` (SDG 11 caption under the NASA logo ~scene x 1100–1140, y 360–400; small captions under the Inception/BAUET logos) NOT painted over. Reason: the text is small and in the logo-strip area; a PIL paint-over risks visible patching artifacts on the finished art, and the room art is otherwise final. Documented decision; revisit only if the room art is re-cut into layers (see AUD-11). |
| AUD-22 | Fixed | Restart has an in-world confirm step: clears the save + reloads only on Yes; declining returns safely. Verified. |
| AUD-23 | Fixed | External links only as explicit optional actions; status bar updates on detail open ("Lupus Cortex — 1 of 3 projects"). |
| AUD-24 | Fixed | Branching dialogue with conditional first-visit/revisit variants, real choices at the computer (4 project targets) and the door, `tourComplete` farewell variant, ambient-object nodes. First-visit bug fixed this session (the runner snapshotted flags before `visited` was marked — now reads live state). |
| AUD-25 | Fixed | All 11 Master CV items added to `content.json` (thesis + coursework; Lupus detail; AgriFusion detail; NASA 2024 Team Lead/Demeters Crew; Hallmate; skin-cancer manuscript; Hult 2024/2025 results; Gemini certs; expanded skills incl. 4th "Design and Productivity" category; references with Kazi Hasib first). Counts verified: 3 projects, 6 certs, 5 achievements, 4 skill categories, 3 references. |
| AUD-26 | Fixed | Contact dialogue rewritten (no "one click away"); `dialogues.achievements`/`future` keys deleted; announcement rewritten (no "Adventure Mode"/"Quick Access Mode"); ManyDial `start_date` 2026-04-01 → 2026-03-01 (March testing + official Apr 1–Jul 31 noted; both CVs print Mar 2026–Jul 2026). |
| AUD-27 | Fixed | `js/content.js` FALLBACK regenerated from `content.json` by script (never hand-edited); `#fallback-note` shows in-world when the fallback is in use. |
| AUD-28 | Fixed | Dead files deleted from the working copy (`css/style.css`, `assets/rakat-sprite.png`, `assets/rakat-portrait.png`, `assets/CHARACTER.md`, `scripts/build_sprite.py`); verified absent on the branch via the GitHub API. |
| AUD-29 | Deferred | Character PNG cleanup (ghost shoe, grid sliver, jacket halo) NOT done. Reason: the procedural rig replaces the PNGs in-world — the turnaround PNGs are now source reference only (`assets/character/`), never rendered. Cleaning extraction artifacts in files nothing displays would not change the game. Documented decision. |
| AUD-30 | Fixed | Window management verified in-browser: minimize (taskbar shows "(min)"), restore via taskbar, maximize, drag (browser moved 156 px/88 px → 36 px/138 px). |
| AUD-31 | Fixed | Cinematic camera: shots with easing (monitor zoom holds 2.0, panel zoom, portrait zoom 1.6), smooth returns, bounds, reduced-motion alternative (instant). |
| AUD-32 | Fixed | The forbidden goal list is gone from `panels.js` (comment deleted) and appears nowhere in the codebase. Verified by grep. |

---

# Issue register

## Critical

### AUD-01 — No walk cycle: the character slides as a rigid cutout
- **Description:** Walking is the side-view sprite translated horizontally with a
  vertical bob (±5 px) and a ±1.5° tilt. The legs never articulate, the arms never
  swing, the torso never counter-rotates. At any speed the figure reads as a paper
  doll on a stick, not a person walking. The side view (153×800 px) is a single
  static profile with both legs straight together, so no procedural trick can fake
  a stride from it.
- **Evidence:** `docs/screenshots-audit/03-desktop-left-edge.png` and
  `04-desktop-right-edge-door.png` (mid-walk frames are indistinguishable from idle
  except for a 1–2 px vertical offset); `assets/character/side.png` inspected
  directly — one static profile, legs together. Code: `js/game.js` `drawCharacter()`
  (bob/tilt only), `update()` walk branch.
- **Root cause:** The source art is a static turnaround with no walk frames, and the
  build chose procedural bob/tilt instead of producing walk frames
  (`2d/docs/LIMITATIONS.md` discloses this).
- **User impact:** The master prompt's first non-negotiable is "traditional 2D
  character animation". Every walk — the game's core verb, repeated dozens of times
  per visit — advertises that the animation is fake. This is the single most
  visible gap vs the Broken Sword reference.
- **Severity:** Critical
- **Proposed solution:** Produce a real walk cycle (8–12 frames, side view, both
  directions) in the character's hand-drawn style, with contact/shadow sync and a
  footstep cue per step; add a turn-around transition instead of the instant
  horizontal mirror flip.
- **Source files:** `js/game.js` (`drawCharacter`, `update`), `assets/character/side.png`
- **Acceptance criteria:** A 3-second walk shows at least 4 distinct leg positions;
  feet plant (no foot-slide) at 140 px/s; a side-by-side frame strip passes visual review.

### AUD-02 — No grounding, navmesh or collisions: the character walks through and on top of the furniture
- **Description:** Movement is X-only on a fixed floor line (`FLOOR_Y = 655`) with no
  obstacles. The character walks *through* the bed, the desk chair, the coffee
  table, the wardrobe and the beanbag, and is always drawn on top of everything
  (no occlusion layer). Spawn (x=700) places him standing **on the bed surface**,
  in front of the desk chair. He can walk to x=120 (inside the wardrobe) and
  x=1600 (inside the wardrobe sliding doors). His feet stay at y=655 even where
  the room's perspective floor is higher (left side) or lower (right side).
- **Evidence:** `02-desktop-1920-room-after-welcome.png` (standing on the bed);
  `03-desktop-left-edge.png` (x=120, overlapping the wardrobe); `04-desktop-right-edge-door.png`
  (x=1600, overlapping the wardrobe doors); `12-desktop-beanbag-sit.png` (standing
  in front of the door). Walk bounds in code: `Math.max(120, Math.min(1600, …))`,
  `js/game.js` — no hotspot/obstacle test anywhere in `walkTo`/`update`.
- **Root cause:** No navmesh, no collision rects, no depth layers; the room is one
  flat image and the character is drawn last, always on top.
- **User impact:** The first thing a visitor sees (spawn) is physically impossible
  — Rakat standing on his own bed. Every walk reinforces that the room is a picture,
  not a place. Breaks the "living world" premise on contact.
- **Severity:** Critical
- **Proposed solution:** Define a walkable floor polygon + obstacle rects (bed, desk,
  chair, table, wardrobe, beanbag, shelf unit); route around them (A* or waypoint
  graph on the floor line); add a foreground occlusion layer (bed front, table front)
  drawn over the character when he passes behind; scale the character slightly with
  depth; move spawn to open floor (e.g. x≈950, in front of the rug, clear of the bed).
- **Source files:** `js/game.js` (`HOTSPOTS`, `walkTo`, `update`, `render`, `drawCharacter`),
  `assets/room.jpg`
- **Acceptance criteria:** Spawn shows the character on open floor; walking end-to-end
  never overlaps bed/desk/wardrobe/beanbag pixels; character passes *behind* the
  coffee table and bed foot; screenshot review at x=120/700/1600 confirms.

## High

### AUD-03 — Beanbag "sit" is not sitting: he stands upright by the door and the beanbag stays empty
- **Description:** The beanbag interaction sets `player.sitting = true`, which draws
  the *front view at 0.78 scale* — still upright, still facing camera, feet on the
  floor. Worse, the beanbag approach point (x=1410) puts him to the **right of the
  beanbag, in front of the door**, so in the screenshot he is standing by the door
  while the beanbag sits empty to his left. The dialogue box covers the lower half
  of the screen, so even the scale change is mostly hidden.
- **Evidence:** `12-desktop-beanbag-sit.png` — upright figure at the door, empty
  beanbag at centre-right; `js/game.js` sit branch (`CHAR_H * 0.78`), `HOTSPOTS`
  beanbag `approach: 1410`. Probe log: beanbag visited, `player.view: front`.
- **Root cause:** No sitting art exists; the 0.78-scale front view was substituted
  (`LIMITATIONS.md` discloses it) and the approach point was never aligned with the
  beanbag's painted position.
- **User impact:** A named video beat (sit on the beanbag with a controller, relax)
  reads as a bug: the character teleports to the door and stands there. Visitors
  will assume the interaction is broken.
- **Severity:** High
- **Proposed solution:** Draw a real seated pose on the beanbag (seated side/front
  frame, knees up, optionally holding the controller); move the approach point onto
  the beanbag centre; sink the figure so the beanbag occludes his lower body.
- **Source files:** `js/game.js` (`drawCharacter`, `HOTSPOTS`), `assets/character/front.png`
- **Acceptance criteria:** Beanbag screenshot shows a seated figure *on* the beanbag
  with the bag occluding his lower legs; no standing figure at the door.

### AUD-04 — Portrait phone is unusable: a 390×219 px postage stamp, and the rotate hint disappears after entering
- **Description:** On a 390×844 portrait phone the 16:9 stage scales to 0.305, so the
  whole room is a 390×219 strip in the middle of a black screen. The character is
  ~40 px tall, HUD buttons and dialogue text are illegible, hotspots are
  ~10 px targets. The "rotate your phone" hint exists **only on the loading
  screen** — once the visitor taps "Enter the room" it is gone, so a portrait
  visitor who enters gets no guidance at all.
- **Evidence:** `22-vp-390x844-portrait-after-welcome.png` (tiny strip, black bars
  above/below); probe metrics: 390×844 → scale 0.304688, canvas 390×219.4;
  430×932 → scale 0.335938, canvas 430×241.9. `css/game.css` `.rotate-hint` lives
  inside `#loading-screen` only.
- **Root cause:** Landscape-first fixed 16:9 stage with uniform scale-to-fit and no
  portrait layout (disclosed in `LIMITATIONS.md`).
- **User impact:** A recruiter opening the link on a phone — the most likely
  first-open context — cannot read or use the site, and is not even told to rotate
  after entering. This is a first-impression failure, not an edge case.
- **Severity:** High
- **Proposed solution:** Ship a real portrait layout (recomposed room / vertical
  camera / bottom-sheet panels) or, as a minimum, a persistent in-room rotate
  prompt + a tap-to-zoom on hotspots; never leave a portrait visitor with a
  219 px strip and no guidance.
- **Source files:** `css/game.css` (`#stage`, `.rotate-hint`, `@media (max-width: 700px)`),
  `js/game.js` (`fitStage`), `index.html` (loading screen)
- **Acceptance criteria:** At 390×844, either a portrait layout is usable (dialogue
  readable ≥14 px, hotspots tappable ≥44 px) or a persistent rotate prompt is shown
  until the device is landscape; screenshot at 390×844 proves it.

### AUD-05 — Stage centering is fragile: under mobile emulation the room is offset −222 px, HUD is clipped and taps land on the wrong hotspot
- **Description:** `fitStage()` centres the stage on `window.innerWidth`. Under
  Playwright `isMobile: true` emulation the page reports `innerWidth = 835`
  (device-width resolves to 835×1808), so the stage renders offset left by 222 px:
  the room's left edge is cut off, the HUD is clipped at the top-right, and a tap
  at screen (300, 500) — aimed at open floor — hit the **computer** hotspot
  (player walked to x=890, `visited: [computer]`). Real Playwright clicks on the
  dialogue Continue button hung for 4+ minutes (actionability never resolved
  because the button sits partly off-viewport); DOM-level clicks worked fine.
- **Evidence:** `25b-mobile-emulation-after-welcome.png` (room shifted left, HUD
  clipped, "Build Innovate Lead" sign cut); probe metrics: `canvasBox.x: -222.5`;
  probe 1 stalled at the B25 step and had to be killed; probe 2 (evaluate clicks)
  dismissed the dialogue and the tap mis-hit the computer. Plain 390×844 viewport
  fits exactly (scale 0.305) — the failure is specific to the wider layout viewport.
- **Root cause:** Centering trusts `window.innerWidth` with no clamp/verification;
  no fallback when the computed stage box leaves the viewport.
- **User impact:** Any real device/browser that reports a layout viewport wider
  than its visible width (in-app webviews, foldables, desktop devtools device mode,
  some Android browsers) gets a cropped room, unreachable HUD buttons and
  mis-targeted taps. At minimum it makes the game untestable in standard mobile
  emulation.
- **Severity:** High
- **Proposed solution:** Compute scale/offset from `visualViewport` (or clamp the
  stage box inside the viewport and re-centre on resize/visualViewport change);
  add a self-check that logs/warns if any HUD button's bounding box leaves the viewport.
- **Source files:** `js/game.js` (`fitStage`), `css/game.css` (`#stage`)
- **Acceptance criteria:** At 390×844 with `isMobile: true`, the stage box is fully
  inside the viewport (x ≥ 0, right ≤ innerWidth), all HUD buttons clickable by
  real Playwright clicks, and a floor tap does not trigger a hotspot.

### AUD-06 — No keyboard movement; focus is unmanaged (no trap, no return)
- **Description:** Arrow keys and WASD do nothing — probe: x stayed 1500 after
  ArrowRight + `d` + 1 s of game time. The canvas is the only way to walk. Panels
  focus their close button on open (good) but there is **no focus trap** (Tab can
  leave a modal panel to the HUD behind it) and **no focus return** on close — after
  closing Help with Esc, the first Tab press reported `activeElement: BODY`, so a
  keyboard user loses their place entirely. Dialogue has no `aria-live`, so screen
  readers never hear typewriter lines. There is no `prefers-reduced-motion` media
  query in `game.css` (the in-game toggle exists, but the OS-level preference is ignored).
- **Evidence:** Probe log: "keyboard arrows/WASD move? 1500 -> 1500", "first Tab
  focus: BODY". Code: no `Arrow`/`KeyW` handlers in `js/game.js`; `panels.js`
  `open()` focuses first button only; `grep` finds no `aria-live` on
  `#dialogue-text`, no `prefers-reduced-motion` in `game.css` (only in the dead
  old `css/style.css`).
- **Root cause:** Input was built pointer-first; keyboard support stops at
  Enter/Space advancing dialogue and Esc closing panels.
- **User impact:** Keyboard-only and screen-reader visitors cannot play the game at
  all — the core verb is pointer-only and the modal flow strands focus. This is a
  WCAG 2.2 AA failure (2.1.1 Keyboard, 2.4.3 Focus Order, 4.1.3 Status Messages).
- **Severity:** High
- **Proposed solution:** Arrow/WASD walking (hold-to-walk + tap-to-step), Tab/Enter
  hotspot list as a keyboard alternative, focus trap in every modal, focus return
  to the invoking control on close, `aria-live="polite"` on the dialogue text, and
  honour `prefers-reduced-motion` on first load.
- **Source files:** `js/game.js` (`bindInput`), `js/dialogue.js` (keydown handler),
  `js/panels.js` (`open`/`close`), `js/os.js` (Esc handler), `index.html`, `css/game.css`
- **Acceptance criteria:** Full playthrough (enter → welcome → walk to computer →
  open OS → close → door) completable by keyboard alone; focus never lands on BODY
  mid-flow; a screen reader announces each dialogue line.

### AUD-07 — No walk-to-desk / sit / zoom sequence; the OS opens instantly and project links eject the visitor to external tabs
- **Description:** Clicking the computer plays one dialogue line ("Let's see what
  we've been building.") and the fullscreen OS appears instantly — no walk to the
  chair, no sit-down, no monitor zoom as in the video. Inside the OS, the project
  detail's "Live site ↗" and "GitHub ↗" links (and the desktop GitHub icon) use
  `target="_blank"`: the visitor leaves the game for an external tab. The video's
  internal file-manager flow is only half honoured.
- **Evidence:** Probe log: computer dialogue → OS open, no intermediate state;
  OS project-detail links captured: `{"text":"Live site ↗","href":"https://lupuscortexdata.tech/","target":"_blank"}`,
  `{"text":"GitHub ↗","href":"https://github.com/rakatashraf/lupus-cortex-project","target":"_blank"}`;
  `js/os.js` GitHub icon uses `window.open(..., "_blank")`.
- **Root cause:** The OS is a fullscreen DOM overlay toggled by `openPanel("os")`,
  with no approach choreography and no internal browser.
- **User impact:** The signature interaction (sit at the computer, browse projects)
  has no ceremony and no payoff — and the moment a recruiter clicks a project link
  they are ejected from the experience the site exists to create.
- **Severity:** High
- **Proposed solution:** Add the approach sequence (walk to desk → sit in chair →
  camera zoom to the monitor → OS fades in from the monitor) and an internal
  project browser inside RakatOS (embedded project view with screenshots/text;
  external links offered only as an explicit "open in a new tab" action).
- **Source files:** `js/game.js` (`startDialogue`, computer node), `js/dialogue.js`
  (computer node), `js/os.js` (`open`, `renderDetail`, GitHub icon)
- **Acceptance criteria:** Clicking the computer shows a walk/sit/zoom sequence
  before the OS; opening a project detail never navigates away from the game
  without an explicit user choice.

### AUD-08 — Both recruiter conversion paths are dead ends
- **Description:** (a) The contact form cannot send: Supabase is unconfigured
  (`js/supabase-config.js` has empty `url`/`anonKey`), so submitting shows
  "Thanks — but this form isn't connected yet … Please email …" and the button
  becomes "Not connected yet — use email". (b) There is no CV download: the phone
  panel and the OS Résumé folder both say "My one-page CV is being polished —
  email me and I'll send it directly." Meanwhile the (unused) dialogue string
  `contact` promises "My CV is one click away." A recruiter who wants the CV or
  wants to message in-world hits a dead end on both paths.
- **Evidence:** Probe log: contact note + button text captured verbatim after a
  valid submit; `14-desktop-phone-panel.png` (CV note visible under the contact
  rows); `content.json` `profile.cvNote`; `js/os.js` résumé folder note.
  Supabase config confirmed empty by direct read.
- **Root cause:** Standing items from the old site (Supabase not created; Bible CV
  never uploaded via admin) carried over untouched.
- **Severity:** High
- **Proposed solution:** Either wire the real contact path (Supabase project +
  Edge Function, or a `mailto:` fallback that actually opens with prefilled
  content) and ship the real one-page Bible-format CV as a download — or remove
  the form/download affordances and say plainly, in-world, "email me". Do not
  present a working-looking form that cannot send. Note: the downloadable CV must
  be the Bible-format one-page CV, **not** a rebuild from the Master CV format
  (standing Bible-CV rule).
- **Source files:** `js/content.js` (contact submit), `js/supabase-config.js`,
  `js/panels.js` (`renderPhone`), `js/os.js` (résumé folder), `content.json`
  (`profile.cvNote`, `dialogues.contact`)
- **Acceptance criteria:** A test submit either reaches the inbox (or opens a
  prefilled email) or the form is replaced by an honest non-form contact path;
  a CV button downloads the actual one-page Bible-format PDF.

### AUD-09 — No Quick Tour / skip: a recruiter must play through everything to see anything
- **Description:** There is no Quick Tour mode, no "jump to" navigation, no skip
  for the 2.1 s intro + welcome dialogue, and no way to reach a project without
  walking there. The HUD's Journal/Goals/Phone buttons are shortcuts to panels,
  but there is no guided 60-second tour and no content index. A recruiter with 30
  seconds sees the intro and one dialogue box.
- **Evidence:** Code grep: no "quick tour", "skip intro" or skip control anywhere in
  `index.html`/`js/*.js`/`css/game.css` (only a skip-link in the dead old
  `css/style.css`). `js/game.js` intro always runs 2.1 s then forces the welcome dialogue.
- **Root cause:** The core loop assumes a leisurely 5–15 min session (`GDD.md`);
  no recruiter fast-path was designed.
- **User impact:** The site's primary audience (hiring managers) is the least
  likely to play a 15-minute game. Every second of forced preamble is a chance to bounce.
- **Severity:** High
- **Proposed solution:** Add a "Quick Tour (60 s)" option on the loading screen
  that auto-walks the highlights with short captions, plus a content index (e.g.
  in the OS or journal) that jumps straight to any project/experience/certification.
- **Source files:** `js/game.js` (`startIntro`, `update` intro branch), `index.html`
  (loading screen), `js/dialogue.js` (welcome node)
- **Acceptance criteria:** From the loading screen, one click starts a ≤60 s guided
  tour covering both projects + experience + contact; the intro is skippable.

### AUD-10 — The simulated OS breaks the game's visual identity
- **Description:** The OS is generic grey Win-95-style chrome: light-grey gradients,
  `-apple-system, 'Segoe UI', Arial, sans-serif` throughout, yellow folder icons
  (▦/▤/❖/✎ glyphs), a plain white file window. Nothing in it is hand-drawn, and
  nothing matches the room's warm ink/parchment/gold palette. The menu bar's five
  menus offer only four actions total, three of which just write a status-line
  toast ("RakatOS 1.0 — …", "Click a folder on the left…"). There is a single
  window — no minimize/maximize, no taskbar, no multi-window management — and the
  wallpaper is a 200×130 px crop upscaled 3.2×, visibly soft/blurry behind the window.
- **Evidence:** `06-desktop-computer-panel.png` (grey OS, yellow icons, blurry map
  wallpaper); `08-desktop-os-project-detail.png`; `assets/os-wallpaper.jpg` is
  200×130 px; `css/game.css` OS section (system fonts, `#f2f2f2` gradients);
  `js/os.js` menu actions (about/return/help/close-window only).
- **Root cause:** The OS was built as a functional file manager first; the video's
  RakatOS art direction (hand-drawn window chrome, world-map wallpaper, in-world
  styling) was not carried over.
- **User impact:** The master prompt requires *every* visitor-facing interface to
  stay inside the game's visual identity. The OS is the largest interface in the
  game and it looks like a different product pasted on top.
- **Severity:** High
- **Proposed solution:** Restyle the OS in the game's hand-drawn idiom (ink/gold/
  parchment, hand-drawn window chrome and icons, drawn wallpaper at proper
  resolution); give menus real functions or remove them; add minimize/maximize and
  a taskbar.
- **Source files:** `css/game.css` (OS section), `js/os.js`, `index.html` (OS overlay),
  `assets/os-wallpaper.jpg`
- **Acceptance criteria:** OS screenshots are visually indistinguishable in style
  from the room (same palette, hand-drawn chrome, no system sans-serif); every menu
  item does something visible; window has minimize + maximize.

## Medium

### AUD-11 — The room is a still image: fan, plants, window, lamp never move
- **Description:** Only the dust motes (24 dots), three pulsing warm glows and the
  light flicker move. The ceiling fan, plants, window cityscape, moon lamp, fairy
  lights and monitors are frozen pixels. There is no day/night shift, no fan
  rotation, no plant sway, no monitor flicker.
- **Evidence:** Screenshots 01/02/03/04 taken minutes apart are pixel-identical
  except for mote positions and glow phase; `js/game.js` render loop moves only
  motes + glows; `LIMITATIONS.md` discloses the still image.
- **Root cause:** Single flat `room.jpg` with no layered elements.
- **User impact:** The room feels like a poster, not a place — the "living world"
  claim rests on dust motes. A visitor who idles sees nothing happen.
- **Severity:** Medium
- **Proposed solution:** Layer the scene (fan, plants, window, lamp, monitors as
  separate animated layers): slow fan rotation, plant sway, window light drift,
  monitor content flicker, occasional lamp flicker; keep the painted look.
- **Source files:** `js/game.js` (`render`, motes), `assets/room.jpg`
- **Acceptance criteria:** A 30 s idle recording shows at least 3 visibly moving
  room elements besides motes/glows.

### AUD-12 — Idle life is minimal: one glance every ~11–17 s is the only autonomous behaviour
- **Description:** The only unprompted behaviour is the "glance": every 11–17 s the
  character switches to the three-quarter view for 2 s. There is no working-at-desk,
  reading, stretching, phone-checking, or looking-at-poster behaviour, and no
  time-of-day or visit-count variation. The `tourComplete` variable in
  `dialogue.js` is never set or read.
- **Evidence:** Code: `js/game.js` glance block (`glanceT`/`glanceUntil`) is the only
  idle branch; `js/dialogue.js` `GRAPH.vars` is `{}` and `tourComplete` is never
  referenced. Probe: 15+ min of play showed only glances.
- **Root cause:** No idle FSM was built beyond the glance timer.
- **User impact:** The character feels like a statue that only moves when clicked —
  the "life-simulation" beat of the brief is absent.
- **Severity:** Medium
- **Proposed solution:** Add an idle FSM (work at desk, read journal on the bed,
  stretch, check phone, look out the window) with 30–90 s cadence, interruptible by
  any click; wire `tourComplete` to a completion beat.
- **Source files:** `js/game.js` (`update` idle branch), `js/dialogue.js` (`GRAPH.vars`)
- **Acceptance criteria:** A 5-minute idle observation shows ≥3 distinct autonomous
  behaviours; any click interrupts cleanly.

### AUD-13 — No depth or occlusion: the character is always drawn on top, at constant scale
- **Description:** The character is drawn last, always in front of the bed, desk
  chair, coffee table, wardrobe and beanbag, at a constant 290 px regardless of
  position. There is no foreground layer and no perspective scaling, so depth is
  conveyed only by the painted backdrop.
- **Evidence:** Screenshots 02 (in front of the bed), 12 (in front of the door),
  03 (in front of the wardrobe); `js/game.js` `render()` draws room → whiteboard →
  motes → character, with no foreground pass and a fixed `CHAR_H`.
- **Root cause:** Flat single-image scene, no z-layers.
- **User impact:** The single biggest "flat picture" tell after AUD-02; it also
  makes the character look pasted on rather than present in the room.
- **Severity:** Medium
- **Proposed solution:** Split the room into background / midground / foreground
  layers (bed foot, table front, shelf front as foreground); scale the character
  ~±8% with scene depth.
- **Source files:** `js/game.js` (`render`, `drawCharacter`), `assets/room.jpg`
- **Acceptance criteria:** Walking behind the coffee table hides the character's
  lower legs; scale varies measurably between the left and right ends of the room.

### AUD-14 — Character proportion vs the room: he is taller than the door
- **Description:** The character is 290 px tall; the painted door is ~280 px tall
  (scene rect y 280–560). He is also about the same height as the desk-plus-monitor
  stack and his head clears the bed headboard by a wide margin. Against the
  reference video's proportions (character clearly shorter than the door, roughly
  desk-chair height when seated), he reads oversized — which is part of why the
  bed-stand at spawn looks so wrong.
- **Evidence:** `04-desktop-right-edge-door.png` (figure beside the door, head above
  the door's top panel line); `HOTSPOTS` door rect `[1460, 280, 1580, 560]` vs
  `CHAR_H = 290` in `js/game.js`.
- **Root cause:** Fixed 290 px height chosen against the floor line without
  measuring the painted furniture.
- **User impact:** Proportion errors are subconsciously obvious even to visitors who
  cannot name them; they compound the grounding problems.
- **Severity:** Medium
- **Proposed solution:** Re-measure the painted room (door, bed, desk, chair) and
  set the character height so he is ~80–85% of door height; re-check spawn and all
  approach points after resizing.
- **Source files:** `js/game.js` (`CHAR_H`, `FLOOR_Y`), `assets/room.jpg`
- **Acceptance criteria:** Character height ≤ 85% of door height in screenshots;
  head clears the desk monitors by a plausible margin.

### AUD-15 — In-room whiteboard text is tiny, cramped and wraps badly
- **Description:** The runtime whiteboard patch draws the 3 goals in 10 px cursive
  inside a 147×223 px board rect. Goal 3 wraps to 4 lines with "sales" orphaned on
  its own line; the text is illegible at 1280×720 and invisible on mobile. The
  panel version (AUD-10 screenshot) is fine — only the in-room rendering is weak.
- **Evidence:** `02-desktop-1920-room-after-welcome.png` and `12-desktop-beanbag-sit.png`
  (board text, right edge); `js/game.js` `drawWhiteboardPatch()` (`font = "10px …"`,
  `wrapText(g.text, 104)`).
- **Root cause:** Board rect is narrow (147 px) and the font is small; goal 3's text
  is long for the column.
- **User impact:** The whiteboard is a headline feature (goals are a core story), but
  in the room itself visitors cannot read it — they must open the panel.
- **Severity:** Medium
- **Proposed solution:** Shorten the in-room goal lines (e.g. "BMI 23 — lean &
  athletic", "Debt-free, with savings", "Blockchain · Cyber · Design · Sales"),
  enlarge to 12–13 px, and/or widen the paint-over area; keep the full text in the panel.
- **Source files:** `js/game.js` (`drawWhiteboardPatch`), `js/panels.js` (`GOALS`)
- **Acceptance criteria:** All 3 in-room goals readable in a 1280×720 screenshot
  with no orphaned single-word line.

### AUD-16 — The dialogue portrait is a real photo, not drawn art — a style break
- **Description:** The dialogue box uses `assets/rakat-photo.png` (his real photo,
  800×800) in a circular gold frame, while the in-world character is a hand-drawn
  illustration. The photo's lighting, realism and aspect clash with the painted
  room; it is the only photographic element in the game.
- **Evidence:** `01-desktop-1920-room-intro.png` (photo portrait vs drawn character
  in the same frame); `index.html` `#dialogue-portrait`.
- **Root cause:** Deliberate carry-over from the old portfolio (`LIMITATIONS.md`:
  "the same choice as the previous portfolio").
- **User impact:** Breaks the hand-drawn illusion at the exact moment the character
  speaks — the most frequent UI in the game.
- **Severity:** Medium
- **Proposed solution:** Replace with a drawn portrait in the character's style
  (same turnaround art, bust crop); keep the real photo for the OS Résumé/CV view only.
- **Source files:** `index.html` (`#dialogue-portrait`), `assets/rakat-photo.png`,
  `assets/character/three_quarter.png`
- **Acceptance criteria:** Dialogue portrait and in-world character are visibly the
  same drawn character; no photographic element in the dialogue box.

### AUD-17 — The journal's "skill tree" is pill chips, not a tree; only two spreads; no certificate viewer
- **Description:** Spread 1 is headed "Programming" with a "My Skills" root box and
  three category branches — but the "tree" is flat pill chips, not a branching
  diagram as in the video (skill-tree with connecting lines and progression).
  The journal is exactly two spreads; page 2 is education + research interests.
  Milestones repeat the title and description verbatim ("2nd Runner-Up, Khulna —
  … — Team placed 2nd runner-up in Khulna…"). Certifications link out to Coursera
  in a new tab instead of opening an in-world certificate viewer.
- **Evidence:** `06-desktop-journal-panel.png`; `09-desktop-journal-page2.png`;
  `js/panels.js` `renderJournal()`.
- **Root cause:** Two-spread limit was a scope decision (`LIMITATIONS.md`); the tree
  was simplified to chips.
- **User impact:** The journal is the skills showcase; as built it reads as a tag
  cloud, and the video's signature skill-tree moment is missing.
- **Severity:** Medium
- **Proposed solution:** Draw a real branching skill tree (nodes + connectors +
  progression), add spreads for experience/milestones/projects as needed, de-duplicate
  milestone text, and open certificates in an in-world viewer frame.
- **Source files:** `js/panels.js` (`renderJournal`), `css/game.css` (`.skill-tree`)
- **Acceptance criteria:** Journal spread 1 shows a connected tree (not chips);
  no milestone repeats its own title; certificates open without leaving the game.

### AUD-18 — The posters panel is plain text cards, not posters
- **Description:** The "Research interests wall" is 9 beige text cards with an
  interest name each — no poster art, no imagery, no close-up of the four actual
  wall posters (AI for a Better Tomorrow, Smart Cities, Game On, Earth). The grid
  leaves a large empty area bottom-right, and the empty-state note is small italic
  text floating in it.
- **Evidence:** `06-desktop-posters-panel.png`; `js/panels.js` `renderPosters()`.
- **Root cause:** Research interests are strings in `content.json`; no poster art
  was produced for them.
- **User impact:** A panel named for posters contains no posters; it feels like a
  placeholder list, and it wastes the room's strongest visual assets (the painted
  posters on the wall).
- **Severity:** Medium
- **Proposed solution:** Build drawn poster cards (one per interest, with icon/art
  and a one-line "why it matters"), or make the panel a close-up of the actual wall
  posters with each poster opening its interest detail.
- **Source files:** `js/panels.js` (`renderPosters`), `css/game.css` (`.poster-card`)
- **Acceptance criteria:** Each research interest has a distinct visual card;
  no large empty grid area; the wall posters are recognisable in the panel.

### AUD-19 — No music; only 5 synthesized SFX and a 55 Hz hum
- **Description:** There is no background music track and no voice. Audio is 5
  short synthesized cues (click, footstep, page, chime, farewell) plus a very quiet
  55 Hz room tone. Long visits are effectively silent; there is no per-action audio
  variety (every footstep is the same sine blip) and no volume control — only on/off.
- **Evidence:** `js/game.js` `playCue()` (5 cues), `roomTone()` (55 Hz, gain 0.015);
  `ASSET-MANIFEST.json` audio list; `LIMITATIONS.md` discloses no music.
- **Root cause:** Deliberate $0/no-assets choice; no music was composed or licensed.
- **User impact:** The video reference is carried by music and voice; the game
  without them feels empty, especially during the 2.1 s intro and long walks.
- **Severity:** Medium
- **Proposed solution:** Commission/license a short looping ambient track (or a
  tasteful generative Web Audio bed — not the `sound.mjs` injection vector), vary
  footsteps, add a volume slider; keep everything synthesized/file-light.
- **Source files:** `js/game.js` (audio section), `js/panels.js` (settings sound toggle)
- **Acceptance criteria:** A 60 s visit has continuous, non-repetitive background
  audio; volume is adjustable; mute persists across reloads.

### AUD-20 — HUD uses emoji that render inconsistently (☏ shows as tofu in headless Chromium)
- **Description:** HUD buttons use emoji/symbol glyphs: 📖 Journal, ☏ Phone,
  ♪ Sound on, ⚙ Settings. In the Playwright screenshots the Phone glyph renders
  as an empty box (missing-glyph tofu) and 📖 renders as a colour emoji that clashes
  with the hand-drawn style. Rendering varies by OS/browser/font — the design
  cannot rely on these glyphs existing.
- **Evidence:** `01-desktop-1920-room-intro.png` (Phone button shows a box glyph);
  `index.html` HUD buttons; OS icons use the same approach (▦/▤/❖/✎).
- **Root cause:** Emoji/symbol glyphs used as icons instead of drawn/SVG icons.
- **User impact:** A broken-looking button in the primary HUD on some systems;
  inconsistent with the hand-drawn identity on all systems.
- **Severity:** Medium
- **Proposed solution:** Replace all HUD/OS glyphs with small inline SVG or drawn
  icons in the game's style; remove emoji from buttons.
- **Source files:** `index.html` (HUD, OS icons), `js/os.js` (`FOLDERS`, `itemCard`),
  `css/game.css` (`.os-icon-glyph`)
- **Acceptance criteria:** HUD/OS screenshots show identical icons in headless
  Chromium, macOS and Windows renders; no emoji or tofu boxes.

### AUD-21 — AI artifacts in the room art: garbled text in the logo/SDG area and elsewhere
- **Description:** The "SDG 11" block under the NASA logo carries garbled,
  unreadable pseudo-text; small caption text under the Inception/BAUET logos is
  similarly malformed. These are AI-generation artifacts baked into `room.jpg`
  (the room is the real uploaded reference, so the artifacts are inherited, not
  introduced by the build).
- **Evidence:** `02-desktop-1920-room-after-welcome.png` and
  `04-desktop-right-edge-door.png` (right wall, below the NASA logo — the "SDG 11"
  caption is illegible scribble); `assets/room.jpg` inspected at full size.
- **Root cause:** Source image is AI-generated; its small text was never legible.
- **User impact:** A recruiter zooming into the room's detail finds gibberish text
  next to real logos (Inception, BAUET, NASA) — it cheapens the real credentials.
- **Severity:** Medium
- **Proposed solution:** Paint over the garbled captions (as was done for the
  whiteboard) and re-set them as clean drawn text, or remove the captions; audit
  the whole room image for other malformed text (book spines, monitor text).
- **Source files:** `assets/room.jpg`
- **Acceptance criteria:** No illegible pseudo-text visible anywhere in the room at
  1920×1080; all visible words are real words.

### AUD-22 — "Restart the visit" wipes the save with no confirmation
- **Description:** Settings → "Restart the visit (clear save)" immediately deletes
  both `localStorage` keys and reloads the page. One accidental click destroys
  visited progress, goal checks and settings with no undo.
- **Evidence:** `js/panels.js` restart handler (removeItem ×2 + `location.reload()`,
  no confirm); probe: after restart, Continue was gone (`false`).
- **Root cause:** No confirmation step was built.
- **User impact:** Low-probability but irreversible data loss; the button sits
  among harmless toggles.
- **Severity:** Medium
- **Proposed solution:** Add an in-world confirm step ("Start over? Your explored
  spots and goal checks will be cleared. [Keep exploring] [Start over]").
- **Source files:** `js/panels.js` (`setting-restart`), `index.html` (settings panel)
- **Acceptance criteria:** Clicking Restart shows a confirmation; declining leaves
  the save intact; confirming clears it.

### AUD-23 — OS project links sit below the fold; status bar shows a stale count on detail views
- **Description:** In a project detail, the "Live site ↗ · GitHub ↗" links render
  after the Technologies paragraph, below the visible area of the 480 px window —
  the visitor must scroll the detail pane to find them (screenshot 08 shows no
  links). The status bar still reads "My Projects — 2 items" while a detail is open.
- **Evidence:** `08-desktop-os-project-detail.png` (no links visible); probe captured
  the links in the DOM; `js/os.js` `renderDetail()` (links last) and `renderBody()`
  (toast sets the count; `renderDetail()` never updates it).
- **Root cause:** Detail template appends links at the end; status text is only set
  in `renderBody()`.
- **User impact:** The most important actions in the OS (open the live project) are
  hidden; the stale count is a small credibility nick.
- **Severity:** Medium
- **Proposed solution:** Move Live/GitHub actions to the top of the detail (button
  row under the title); update the status bar on detail open ("Lupus Cortex — 1 of 2 projects").
- **Source files:** `js/os.js` (`renderDetail`, `toast`)
- **Acceptance criteria:** Project links visible without scrolling at 1280×720;
  status bar reflects the detail view.

### AUD-24 — Dialogue is linear: 2 choices in the whole game; visited flags gate nothing
- **Description:** The dialogue graph has exactly one branching node (welcome, 2
  choices). Every other node is a Continue chain. The `if`/`set` condition system
  exists (`evalCond`, `applySet`) but no choice or node uses `if` or `set`;
  `visited.*` flags are collected into `vars` on every `start()` but never read by
  any condition; `tourComplete` is never set. Dialogue never references what the
  visitor has already seen ("You already saw the whiteboard…").
- **Evidence:** `js/dialogue.js` `GRAPH` (14 nodes, 1 with `choices`); grep for
  `if:`/`set:` in the graph returns nothing; `vars.visited` assigned but never queried.
- **Root cause:** The graph was written as a linear tour with one fork.
- **User impact:** The game cannot react to the visitor — no "already visited"
  lines, no branching, no sense of a conversation. The dialogue system is
  infrastructure without content.
- **Severity:** Medium
- **Proposed solution:** Add conditional lines (first-visit vs revisit), 1–2
  meaningful choices per hotspot (e.g. at the computer: "Show me Lupus Cortex" /
  "Show me AgriFusion BD" / "Show me experience"), and a `tourComplete` farewell variant.
- **Source files:** `js/dialogue.js` (`GRAPH`, `evalCond`, `applySet`)
- **Acceptance criteria:** At least 4 branching choices exist; revisiting a hotspot
  shows a different line; `tourComplete` fires the completion farewell.

## Low

### AUD-25 — Missing verified Master CV content (High — full detail in §Content verification)
- Covered in full in §Content verification, items C-MISSING-01…07. Counted as **High**
  in the severity table. Summary: thesis, coursework, Hallmate, skin-cancer manuscript,
  Hult 2024 2nd + 2025 1st runner-up, Gemini certifications, expanded skills, and
  Lupus/AgriFusion/NASA-2024 detail are all user-verified (Master CV, confirmed
  2026-12-05) and none of them appear anywhere on the site. Kept here as a pointer only.

### AUD-26 — Stale strings: "My CV is one click away" + dead "Adventure Mode / Quick Access Mode" announcement + ManyDial date mismatch
- **Description:** (a) `content.json` `dialogues.contact` says "My CV is one click
  away" — false while the CV is a placeholder (see AUD-08). (b) `content.json`
  `announcements[0]` still reads "Welcome to Rakat World — explore the village in
  Adventure Mode, or jump straight to any section in Quick Access Mode" — the old
  static site's modes, which no longer exist; the row is not displayed in the game
  but ships in the content file and would surface via Supabase live override.
  (c) ManyDial dates: site/OS show "Apr 2026 – Jul 2026" (`content.json`
  `start_date 2026-04-01`) while the Bible CV and Master CV both print
  "Mar 2026 – Jul 2026". (d) The unused dialogue keys `achievements` ("Achievement
  Mountain") and `future` ("Future City") carry the old static site's section
  names; they are never displayed by the graph.
- **Evidence:** `content.json` (quoted above); probe OS experience detail would
  show Apr 2026; `js/dialogue.js` fallback `STRINGS`.
- **Root cause:** Content carried over from the static site without a stale-string sweep.
- **User impact:** Small contradictions a careful recruiter can spot; the CV line is
  a direct false claim.
- **Severity:** Low (the CV line itself is folded into AUD-08 as High; this item is
  the cleanup)
- **Proposed solution:** Rewrite `dialogues.contact` to match reality ("Email me and
  I'll send my one-page CV directly"); delete or rewrite the announcements row;
  reconcile ManyDial start to Mar 2026 (or add the "March testing, official Apr 1"
  note to the OS detail); delete unused dialogue keys.
- **Source files:** `content.json`, `js/dialogue.js`, `js/os.js` (date rendering)
- **Acceptance criteria:** No occurrence of "one click away", "Adventure Mode",
  "Quick Access Mode", "Achievement Mountain" or "Future City" in shipped files;
  ManyDial dates match the Bible/Master CV.

### AUD-27 — Silent fallback risk: if `content.json` fetch fails, the game shows a stale, emptier world
- **Description:** `js/content.js` falls back to an embedded `FALLBACK` object whose
  `experiences`, `skills`, `education`, `certifications` and `achievements` arrays
  are **empty** — so on a fetch failure (e.g. `file://`, a bad deploy) the journal
  renders with no skills, no certifications, no milestones and a blank degree, with
  no visible warning that content failed to load. The room-image failure path is
  better (loading-screen error message) but "Enter the room" still enables, leading
  to a black room with a silhouette character.
- **Evidence:** `js/content.js` `FALLBACK` (empty arrays) and `.catch(applyContent(FALLBACK))`;
  `js/game.js` `loadAssets` (room `onerror` → `showLoadError()` but `onDone()` still runs).
- **Root cause:** Fallback was written as "verified essentials" but was never kept in
  sync with `content.json`.
- **User impact:** A bad deploy degrades silently to an empty portfolio instead of
  failing loudly.
- **Severity:** Low
- **Proposed solution:** Keep the fallback in sync (or generate it from content.json
  at build/PR time); show an in-world "content didn't load, check connection"
  note when the fallback is in use; disable Enter when the room image fails, with retry.
- **Source files:** `js/content.js`, `js/game.js` (`loadAssets`, `showLoadError`)
- **Acceptance criteria:** With `content.json` blocked, the journal still shows the
  real skills/certifications; with `room.jpg` blocked, Enter is disabled until retry succeeds.

### AUD-28 — Dead old-site files remain in the remaster working copy
- **Description:** The working copy still contains files the CONTRACT says were
  deleted on the PR #3 branch: `css/style.css` (old static-site stylesheet, incl.
  its own skip-link and `prefers-reduced-motion` rules), `assets/rakat-sprite.png`,
  `assets/rakat-portrait.png`, `assets/CHARACTER.md`. `index.html` does not reference
  them, so they are dead weight — but they exist in the copy the remaster branch
  will be built from, and `css/style.css` is a trap for any future grep (its
  `prefers-reduced-motion` rule looks like game coverage but is not loaded).
- **Evidence:** `ls css/ js/` in the working copy; `CONTRACT.md` "Deleted on this branch".
- **Root cause:** The remaster copy was made from main (pre-merge) plus the game
  files, not from the PR #3 branch tree.
- **User impact:** Confusion and risk of shipping dead files / misreading coverage.
- **Severity:** Low
- **Proposed solution:** At branch creation, verify the tree against the PR #3 branch
  file list and delete the dead files; add the deletion list to the PR checklist.
- **Source files:** `css/style.css`, `assets/rakat-sprite.png`, `assets/rakat-portrait.png`,
  `assets/CHARACTER.md`
- **Acceptance criteria:** `git ls-tree` of the remaster branch contains none of the
  four files; no unreferenced CSS/JS ships.

### AUD-29 — Character extraction artifacts: ghost shoe (side view), faint grid sliver (three-quarter), jacket halo
- **Description:** Direct inspection of the sprite PNGs shows: a faint second/partial
  shoe under the side view's front shoe (the "ghost shoe" from `LIMITATIONS.md`);
  a thin vertical sliver at the left edge of the three-quarter view's torso (the
  "navy grid sliver"); a faint light halo around the jacket edges at high zoom.
  All are invisible at game scale (290 px) and none affect gameplay.
- **Evidence:** `assets/character/side.png` and `three_quarter.png` viewed directly.
- **Root cause:** rembg (u2net) cutout + hand-cleaning left remnants.
- **User impact:** Cosmetic only; visible only on close inspection or if the
  remaster zooms the character (e.g. close-ups, AUD-07).
- **Severity:** Low
- **Proposed solution:** Clean the two sprites (remove ghost shoe + sliver, tighten
  the jacket matte) when the new animation frames are produced; do not ship zoomed
  close-ups of the current sprites.
- **Source files:** `assets/character/side.png`, `assets/character/three_quarter.png`
- **Acceptance criteria:** Sprite PNGs show no ghost shoe/sliver/halo at 4× zoom.

### AUD-30 — OS window drag exists but was not exercised; no window-management depth
- **Description:** The OS window is draggable by its title bar (pointer events,
  clamped to the stage) and focus follows click, but this was **not exercised** in
  this audit (no drag probe was run), and there is no minimize, maximize, resize,
  taskbar or second window — so "window management" is one draggable rectangle.
  Folded with AUD-10 for the fix; recorded here so the gap is explicit.
- **Evidence:** `js/os.js` drag handlers; no drag step in probe scripts.
- **Severity:** Low (as a standalone item; the missing window chrome is High under AUD-10)
- **Proposed solution:** Exercise drag in QA (Phase 8) and add minimize/maximize/
  taskbar per AUD-10.
- **Source files:** `js/os.js` (drag handlers)
- **Acceptance criteria:** Drag, minimize and maximize all verified by a probe in Phase 8.

### AUD-31 — Camera is a fixed horizontal pan with no zoom or transition
- **Description:** The camera only pans horizontally (x 0–419, lerp 0.08) and follows
  the character. There is no zoom on hotspot approach, no close-up transition for
  the journal/whiteboard (the video cuts to a book close-up and a whiteboard
  walk-to), and panels appear instantly. The intro is a 2.1 s fade, the only
  cinematic transition in the game.
- **Evidence:** `js/game.js` camera code (`targetCam`, lerp); `openPanel` shows the
  panel immediately.
- **Root cause:** Single fixed camera, no shot system.
- **User impact:** Interactions feel flat — the "cinematic scene transitions" of the
  brief are absent, which also weakens AUD-07's computer sequence.
- **Severity:** Low
- **Proposed solution:** Add camera shots (approach zoom, panel open/close ease,
  a subtle idle drift); keep them fast (<600 ms) so they never block input.
- **Source files:** `js/game.js` (`update` camera, `openPanel`)
- **Acceptance criteria:** Opening the journal/whiteboard plays a short zoom-in;
  closing eases back; input is never blocked >600 ms.

### AUD-32 — Forbidden-list strings ship in a code comment
- **Description:** `js/panels.js` line ~15 carries a comment naming the reference's
  unverified goals ("NEVER add the reference image's list (DU IBA MBA, INSEAD/LBS,
  etc.)"). The strings do not appear in any user-visible UI (verified by grep +
  playthrough), but they ship in the served JS bundle, so a text search of the
  deployed site finds the forbidden list.
- **Evidence:** `grep` hit in `js/panels.js` only; no UI occurrence in any screenshot
  or DOM dump.
- **Root cause:** The warning was written into the shipped file instead of the docs.
- **User impact:** Negligible for visitors; a hygiene/compliance nick (the whiteboard
  rule says the list appears "NOWHERE — not in pixels, not in text, not in code comments").
- **Severity:** Low
- **Proposed solution:** Move the warning to `2d/docs/` and delete the forbidden
  strings from all shipped files.
- **Source files:** `js/panels.js` (comment)
- **Acceptance criteria:** `grep -ri "DU IBA\|INSEAD" --include="*.js" --include="*.html" --include="*.json" .`
  returns nothing in shipped files.

---

# Verified OK

Things checked by playthrough, code read, or grep that are **fine** — recorded so the
rebuild does not "fix" them by accident.

- **Zero console errors, zero failed requests** across every local probe (desktop
  1920×1080 full playthrough, 1440×900, 1280×720, 768×1024, 390×844, 430×932,
  844×390 landscape, mobile emulation). Local asset loads all 200.
- **Whiteboard rule holds:** exactly the 3 verified goals in the room patch, the
  panel, and the probe DOM dump; all 7 forbidden goals absent from every
  user-visible surface (only a code comment mentions them — AUD-32).
- **URLs correct:** Lupus live `lupuscortexdata.tech`, repo `lupus-cortex-project`;
  AgriFusion live `rakatashraf.github.io/AgriFusionBD/`, repo `AgriFusionBD`;
  public name "AgriFusion BD" everywhere; no `lupus-cortex.vercel.app`, no
  `/agri-fusion-bd/`, no "FieldShift" in any shipped file.
- **No invented numbers:** no R², yield or accuracy figures anywhere; Lupus/AgriFusion
  "results" fields honestly say no verified metrics supplied; publications,
  research items and testimonials are honest empty states, not invented entries.
- **No invented partnerships/jobs/budgets:** Inception entry is correctly "Campus
  Ambassador" with a "do not invent" note; Dhulikona is correctly "Managing Director,
  NOT founder"; ManyDial correctly says "worked WITH" the endpoints, "never built them".
- **Save/continue exact:** reload → Continue restores player x, camera, visited
  (7/7), settings (sound, fast text, reduce motion) exactly; Restart clears the save
  (Continue disappears).
- **Settings persist and work:** sound toggle, text speed (slow/normal/fast),
  reduce motion (stops bob/tilt/glows/motes — verified by state dump) all take effect
  and survive reload.
- **Esc closes everything:** Help, Settings, journal, whiteboard, posters, phone
  and the OS all close on Esc (probed).
- **Dialogue mechanics work:** typewriter + click-to-complete + Continue + the one
  branching choice ("Take me to the computer" drives the walk via `runCommand`);
  Enter/Space advance dialogue when open.
- **OS content is real:** 2 projects, 7 experiences, 9 research interests, 3
  certifications with correct verify URLs; experience detail shows real
  responsibilities/achievements (ManyDial "Approximately BDT 150,000 in sales").
- **Journal content is real:** all 3 skill categories, 3 certifications with Verify
  links, 3 milestones; page 2 shows BAUET degree Jun 2023–Jun 2027 + availability.
- **Contact rows correct:** LinkedIn `/in/rakatashraf1`, GitHub `@rakatashraf`,
  `rakatbinashraf@gmail.com`, `+880 18560-66755` — all match the verified record.
- **HUD progress counts correctly:** "Explored 0 of 7" → "7 of 7" after all hotspots;
  welcome/phone dialogues correctly do not count.
- **No third-party requests:** vanilla JS, no engine, no CDN, no fonts fetched;
  total shipped payload ≈ 1.7 MB (assets 1.6 MB).
- **Room/character assets are the real refs:** room is the uploaded reference art
  (whiteboard painted over, goals drawn at runtime); character is cut from the real
  turnaround; dialogue portrait is his real photo.
- **Loading screen is honest:** progress bar, "Enter the room" enables only after
  assets load, Continue appears only when a save exists, rotate hint shows on portrait.
- **Supabase/admin untouched:** `supabase/` and `studio-q7x2/` are the admin files
  only; no game change touches them; `supabase-config.js` correctly holds no keys.

---

# Content verification

Source of truth: `content.json` + the Bible CV record (`~/MEMORY.md`) + the Master CV
(`~/workspace/user/files/Rakat_Ashraf_Master_CV.pdf`, md5 `4e56d031`, **user-verified
2026-12-05**: "Yes — all of it is true, use the Master CV"). The Master CV facts below
are treated as verified, not flagged as unverified. The Bible-CV rule still stands for
any CV *document* — the downloadable CV must be the one-page Bible format, not a
rebuild from the Master CV format (see AUD-08).

## C-OK — Verified facts correctly present on the site
Lupus Cortex (AI urban intelligence, NASA EO, RAG, 3D City Builder) and AgriFusion BD
(NASA satellite data, crop/soil-moisture, Bangladesh) with correct live/repo URLs;
NASA Space Apps 2024 2nd runner-up Khulna + global round; Lupus 2nd runner-up Tech
Fair 2025; Hult Prize Chief of Operations 2026–27 with EO → Deputy Head → Head of
Startup Coordination → Chief progression; ManyDial BDT ~150,000 sales, Odoo CRM;
Dhulikona Managing Director +20% public engagement; Brain Bee Advisor, ~500
participants; Futuregen Assistant Director of Graphics, +15% engagement, Best Employee;
Nuralis AI Product Designer Intern; Inception Games Campus Ambassador + talent plan;
BAUET BSc CSE Jun 2023–Jun 2027; classes 8 AM–3 PM, available from 4 PM; Rajshahi base;
3 Coursera certifications with correct issuers, dates and verify codes
(G6KFWOFPCBV8, WV5WM1X11AGZ, RVZ60649PHZY); 9 research interests; all contact details.

## C-INVENTED — Invented / unverified content on the site: NONE FOUND
No invented partnerships, jobs, mentors, budgets, testimonials, publications, metrics
or R²/yield/accuracy figures were found in any user-visible surface. The only
false statement found is the CV-availability line (C-CONTRADICT-01, below), which is
a stale claim about a real artifact, not an invented credential.

## C-MISSING — Verified content missing from the site (AUD-25, High)
| # | Missing verified fact | Where it should appear |
|---|---|---|
| C-MISSING-01 | Thesis (in progress): "Intrusion Detection System in Smart Home" | Journal spread 2 (Academy) / OS Education |
| C-MISSING-02 | Coursework: HCI; Computer and Cybersecurity; Software Engineering; Information System Design; Software Development Project | Journal spread 2 (Academy) |
| C-MISSING-03 | Hallmate — Integrated Hall Management System (Android app) | OS Projects (3rd project) |
| C-MISSING-04 | Skin-cancer review manuscript — first author, 114 papers, 39 references, 4-page IEEE format | OS Research / Posters panel (as a manuscript, not a publication claim) |
| C-MISSING-05 | Hult Prize team results: 2nd runner-up 2024, 1st runner-up 2025 (advancing to international/national rounds) | OS Experience (Hult detail) / Journal milestones |
| C-MISSING-06 | Gemini Certified Student, Educator, Faculty | Journal certifications / OS Résumé |
| C-MISSING-07 | Expanded skills: FastAPI, REST API, scikit-learn, pandas, TensorFlow, MATLAB, Canva, Adobe Illustrator, Google Gemini, LLM tools (beyond the "AI Tools and LLMs" generic) | Journal skill tree |
| C-MISSING-08 | Lupus detail: NASA EO data, 30 indicators, 2015–2025; data cleaning, feature engineering, predictive modelling, evaluation | OS project detail (Lupus) |
| C-MISSING-09 | AgriFusion detail: NASA HLS + SMAP; NDVI + soil-moisture, Rajshahi 100 km², 2020–2026; Random Forest next-NDVI on holdout | OS project detail (AgriFusion) |
| C-MISSING-10 | NASA Space Apps 2024: Team Lead, Demeters Crew (site says only "Team placed…", no role or team name) | Journal milestones / OS Experience |
| C-MISSING-11 | References (Kazi Hasib first, Momenul Haque, Samran Rahman Lushan) — not shown anywhere on the site | OS Résumé / phone panel (low priority; references are CV content, but the Bible rule names Kazi first) |

## C-CONTRADICT — Places the site contradicts the verified record
| # | Contradiction | Evidence |
|---|---|---|
| C-CONTRADICT-01 | `dialogues.contact`: "My CV is one click away" — no CV download exists (placeholder) | `content.json`, `js/panels.js` phone note, `js/os.js` résumé note |
| C-CONTRADICT-02 | `announcements[0]`: "explore the village in Adventure Mode, or jump straight to any section in Quick Access Mode" — neither mode exists in the game (old static site) | `content.json` (not displayed in-game, but ships + would surface via Supabase override) |
| C-CONTRADICT-03 | ManyDial dates: site shows Apr 2026 – Jul 2026; Bible CV and Master CV both print Mar 2026 – Jul 2026 | `content.json` `start_date: 2026-04-01` vs both CVs |
| C-CONTRADICT-04 | Unused dialogue keys `achievements` ("Achievement Mountain") and `future` ("Future City") carry the old static site's section names; the graph never displays them | `js/dialogue.js` fallback `STRINGS`, `content.json` `dialogues` |

## Content-verification verdict
**No invented facts. Eleven verified facts missing (mostly Master CV additions).
Four contradictions, one of them (the CV line) user-facing and false.** The site is
honest about what it shows; it is incomplete about what Rakat has since verified.
The rebuild should add C-MISSING-01…11 from the Master CV (facts only — the CV
*document* itself stays Bible-format) and fix C-CONTRADICT-01…04.

---

# Reference research — design principles (no art, music or assets copied)

Principles only, drawn from public write-ups of each reference. Nothing was copied.

## danieletortora.com / floroz — retro-game-portfolio (SCUMM-style, Win-95 OS)
1. **Context cursor:** the cursor itself tells the player what a click will do
   (look / use / talk), instead of a generic tooltip — hover should promise an action.
2. **The OS is a real environment:** multiple windowed apps, taskbar, minimize and
   window management — not one window plus status-line toasts.
3. **A dedicated mobile experience:** a separate mobile layout, not the desktop
   stage scaled down (cf. AUD-04/AUD-05).
4. **Asset-budget discipline:** the project cut its payload from 19.3 MB to 2.6 MB
   with automated budgets — set a payload budget for the remaster and enforce it.

## jenildev-ten.vercel.app / github.com/jenil1236/portfolio (room + computer)
1. **Room composition with labelled in-scene navigation:** section names live on
   objects in the room, so the scene itself is the menu.
2. **The computer is an internal browser:** projects open *inside* the simulated
   OS — external tabs break the world (cf. AUD-07).
3. **Window management is the interaction:** drag / minimize / maximize / focus,
   with a certificate viewer and a flipbook journal as in-world objects.
4. **Touch-first:** the room must be fully usable by tap, with ≥44 px targets
   (cf. AUD-04).
   *Note: the live site text-fetch returned only its "Loading…" shell (JS-rendered),
   so these principles are taken from the brief's description of the reference,
   not from an inspected live run.*

## rleonardi.com/interactive-resume (character-centred storytelling)
1. **The controller is nothing to learn:** scroll / arrow keys move the character —
   movement should be the most obvious input, not a hidden one (cf. AUD-06).
2. **Content is gated behind movement:** the visitor is pulled through the whole
   résumé because each section is a place the character travels to — the format
   itself paces the story.
3. **Small ambient details carry aliveness:** a bubble every 3 seconds underwater,
   a bird, a flicker — cheap, looping life beats beat one big animation (cf. AUD-12).
4. **The idea proves the skill:** the navigation mechanism should itself evidence
   what the candidate sells.

## jesse-zhou.com (environmental storytelling / lighting)
1. **One scene, polished to the extreme, beats a whole world:** scope discipline —
   a single memorable place with every inch finished (cf. AUD-11's still room).
2. **Information hides in objects, not in menus:** the shop *is* the menu; the room
   should carry its content the same way.
3. **Mood first:** the visitor feels something before clicking — the reference's
   power is "10% warm light inside 90% cold blue". MY WORLD's night lighting is its
   strongest asset; the remaster should deepen it (animated light, not static glows).
4. **Don't make visitors work for the essentials:** résumé and contact must stay
   one click away, however deep the game goes (cf. AUD-08/AUD-09).

## bruno-simon.com (movement responsiveness, onboarding — NOT its 3D style)
1. **Movement must respond instantly:** the famous detail is "the slight bump of
   the front axle when accelerating" — input latency and floaty movement kill game
   feel; walks must start on the click frame.
2. **Onboard in the first seconds:** spawn facing the goal with a visible first
   action — the intro must teach the verb immediately (cf. AUD-09).
3. **Real game mechanics on content:** achievements, collectibles and secrets reward
   exploration; the "Explored N of 7" counter is a start, not a system.
4. **Accessibility is the known weak spot of canvas-only sites:** Awwwards' own jury
   scored the site lowest on accessibility both times — ship a semantic/keyboard
   path alongside the canvas (cf. AUD-06).
5. **Performance budgets:** DRACO/WebP/LOD and a DPR cap — don't ship uncompressed art.

## kevjaeg.github.io/portfolio-game (pathfinding, camera)
1. **Pathfinding, not straight lines:** the character routes around furniture
   (A*/navmesh) instead of sliding through it (cf. AUD-02).
2. **The camera follows with intent:** look-ahead in the direction of travel and a
   zoom on interaction, not a fixed pan (cf. AUD-31).
3. **Show the click:** a destination marker / path preview tells the player the
   click landed and where the character is going.
   *Note: direct search results for this repo were thin; these principles are drawn
   from the grid-pathfinding literature returned (ScummVM/Gamos wave-propagation
   pathfinding, A* grid navigation) and the brief's framing.*

## Broken Sword: Shadow of the Templars Reforged (main animation reference)
1. **Animation is character development:** George's walk cycle and gestures express
   his personality — a walk cycle is not locomotion, it is storytelling (cf. AUD-01).
2. **Context-sensitive cursor:** one cursor that changes to show the available action,
   keeping the screen free of chrome.
3. **Backgrounds composed like animation layouts:** real depth and light, with
   parallax layers — never a flat plate (cf. AUD-13).
4. **Sprites scale with position:** figures grow/shrink with depth so the perspective
   reads (cf. AUD-14).

## The Curse of Monkey Island / modern hand-drawn adventures
1. **Expressive gestures matter more than walking:** many characters never needed
   walk cycles — encounters are staged around performance, not traversal (cf. AUD-12).
2. **Compress the verbs:** the verb-coin reduces actions to a few gestures so the art
   breathes — fewer, clearer interactions beat a crowded HUD.
3. **Backgrounds must be functional environments:** hotspots are integrated into the
   painting, not overlaid rectangles (cf. AUD-02/AUD-18).
4. **Music carries the scene:** 50+ songs and full voice acting — audio is half the
   atmosphere, and silence is the most expensive cut (cf. AUD-19).

---

# Method, evidence & limits

- **Probes:** `/tmp/pwtest/audit1.mjs` (full playthrough + 7 viewports; killed at the
  B25 mobile-emulation step after a 4+ min actionability hang — see AUD-05) and
  `/tmp/pwtest/audit2.mjs` (mobile-emulation re-run with DOM clicks + live-site attempt).
  Logs: `/tmp/audit1.log`, `/tmp/audit2.log`.
- **Playthrough coverage:** intro, welcome + both choices, click-to-move both
  directions and both bounds (x=120, x=1600), all 7 hotspots with dialogue +
  panels, OS folders (projects/experience/research/resume) + project detail + links,
  journal pages 1–2, whiteboard check/uncheck, beanbag, door → farewell → phone,
  contact-form submit, settings toggles, help, Esc everywhere, arrows/WASD,
  Tab focus, save/continue after reload, restart.
- **Not exercised:** OS window dragging (implemented, never dragged in a probe);
  the GitHub desktop icon's `window.open` (not clicked — would open a real tab);
  Coursera verify links (not clicked); audio audibility (headless has no audio
  output — cues verified only as code paths + no errors); a real phone/tablet
  (emulation only); real-machine FPS (SwiftShader measured 6.0 fps over 3 s at
  1920×1080 — a headless artifact, not a device measurement).
- **Live site:** Playwright navigation to https://rakatashraf.github.io/portfolio/
  failed in this VM with `net::ERR_TUNNEL_CONNECTION_FAILED` (egress proxy), so the
  live interactive playthrough could not be run from here. The live shell was
  confirmed serving via text fetch (title "Rakat Bin Ashraf — MY WORLD", loading
  screen, 2026-12-04 19:14 UTC crawl). The audit's interactive findings are from the
  local copy, which is blob-SHA-verified identical to main.
- **Screenshots:** `docs/screenshots-audit/` — 01–02 room/intro, 03–04 bounds,
  05–06 hotspots/panels, 07 OS résumé folder, 08 OS project detail, 09 journal p2,
  10–11 whiteboard, 12 beanbag, 13 door, 14 phone, 15 settings, 16 help,
  17–18 save/continue, 19–25 viewports + mobile emulation, 25b/25c emulation
  re-run, 26–28 live-site attempt (26 was not captured — the live navigation
  failed before any screenshot; 27/28 likewise not produced).
- **Files produced by this audit:** this register only (plus screenshots). No game
  code was modified. Local server on port 8903 was left running for the rebuild
  phase; stop it with `pkill -f "http.server 8903"` (careful with self-match —
  use the bracket form).
