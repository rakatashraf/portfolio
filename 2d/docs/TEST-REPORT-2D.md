# MY WORLD — Test Report (2D adventure game)

Date: 2026-12-04 (Asia/Dhaka). Method: Playwright headless Chromium
(Chromium headless shell 1255, `--use-angle=swiftshader
--enable-unsafe-swiftshader`) against a local server
(`python3 -m http.server 8902` on 127.0.0.1, serving the working copy).
Desktop viewport 1280×800; mobile 390×844. Bar: zero console errors,
zero failed requests. SwiftShader runs ~10 fps, so game time is ~0.5×
real time there — walks/intro were stepped with `window.advanceTime(ms)`
and dialogue (real-time typewriter) was given real waits.

Screenshots 01–21 live in `docs/screenshots/` (local only, never pushed).
Probe scripts: `/tmp/pwtest/probe1.mjs`, `probe2.mjs`, `probe3.mjs`,
`probe-mobile.mjs`, `probe-sit.mjs`.

## Probe 1 — load, intro, welcome, first walk, OS open — PASS
- Loading screen shows; "Enter the room" enables once assets load.
- Intro fades dark → lights on; room renders with the character idle.
- Welcome dialogue shows 2 choices ("Take me to the computer",
  "I'll look around first").
- Click-to-move to the computer: player x 700 → 890, camera 60 → 250,
  visited `["computer"]`.
- Dialogue "Let's see what we've been building." plays; the simulated OS
  opens ("My Projects", 2 files).
- **Console errors: 0. Failed requests: 0.**

## Probe 2 — OS, journal, whiteboard, phone, bed, door farewell — PASS
- Choice "Take me to the computer" drives the walk via `runCommand`.
- OS Experience folder: 7 files; ManyDial detail reads
  "Approximately BDT 150,000 in sales"; Lupus Cortex detail carries the
  live link (1 link to lupuscortexdata.tech). OS closes via
  "Return to Room".
- Journal opens with the full skill tree (Python etc.) + certifications;
  page 2 shows BAUET.
- Whiteboard shows **exactly the 3 verified goals**; the forbidden-list
  audit (all 7 unverified goals) is **empty**. Checking a goal updates
  progress to "1 of 3 checked".
- Phone dialogue + panel with LinkedIn/GitHub/Email/Phone rows; contact
  form with Supabase unconfigured shows the graceful "not connected yet"
  note.
- Bed dialogue (2 lines) plays and closes.
- Door: after panning right (player x 1200, camera 419, door at screen
  x 1093), door dialogue "Heading out already? Here's how to reach
  me…" shows, farewell "Thanks for visiting! Let's build together."
  shows, then the phone panel opens.
- Final state: mode `panel`, visited [bed, computer, door, journal,
  whiteboard] — 5 of 7 (posters + beanbag exercised in probe 3).
- **Console errors: 0. Failed requests: 0.**

## Probe 3 — posters, beanbag, settings, help, save/continue — PASS
- Posters hotspot: dialogue "The Research Library — AI safety,
  responsible…", panel opens with **9 cards** (all 9 research interests)
  + the empty-state publications note.
- Beanbag hotspot: dialogue "Best seat in the house. I come here to
  think —…", closes cleanly.
- Settings: sound toggle flips to "Sound: Off"; text speed "Fast"
  becomes active.
- Help: opens; **Esc closes it**.
- Save/continue: reload → "Continue" button visible → click → state
  restored exactly (player x 1410, camera 419, visited
  [beanbag, posters], settings sound off + fast text); welcome dialogue
  replays on continue.
- **Console errors: 0.**

## Probe 4 — mobile 390×844 — PASS (with one emulation caveat)
- Loading screen fits; rotate hint shows on portrait; intro and welcome
  dialogue render.
- **Emulation caveat:** Playwright's `isMobile: true` context reports
  `window.innerWidth = 835` (the headless shell resolves
  `device-width` to 835×1808), so the stage overflows there. A plain
  390×844 viewport — what a real phone reports — fits exactly
  (scale 0.304688, canvas 390×219, x 0). This is a test-harness
  artifact, not a game bug; see `LIMITATIONS.md`.
- Tap-to-move (plain viewport, touch): player x 700 → 1020 after one
  floor tap; dialogue no longer blocks input once dismissed.
- **Console errors: 0.**

## Probe 5 — beanbag sit pose — PASS
- On the beanbag dialogue the character draws at 0.78 scale (head at
  stage y ≈ 418 vs standing 365); the pose clears when the dialogue
  closes or the player walks away.
- **Console errors: 0.**

## Bugs found and fixed during testing
1. `startDialogue` counted the welcome node as a visited hotspot
   ("Explored 1 of 7" on load) — only hotspot ids count now.
2. The whiteboard patch was drawn without the `-camera.x` offset and
   spilled text onto the door — now translated with the camera and
   clipped to the board rect (x 1136–1283, y 183–406).
3. Door/farewell node order — the farewell line now plays before the
   phone panel opens.
4. Journal skill tree rendered empty — skills rows in content.json carry
   no `status` field, so the `published()` filter dropped them; the
   journal now reads `data.skills` directly.
5. Probe-only: the first probe's Continue clicks raced the typewriter —
   fixed in the probes with a `continueDialogue()` helper (clicks until
   choices appear or the box closes).
6. Beanbag had no sit pose — added (front view at 0.78 scale, cleared on
   dialogue end / walk).

## Not yet exercised
- The contact form with a real Supabase project (Supabase is not set
  up — the graceful fallback is what was tested).
- A real phone / tablet (only the 390×844 emulation, which fits; the
  isMobile quirk above is a headless-shell artifact).
- The GitHub Pages deploy of the branch (the PR is not merged; the live
  site is untouched).
