# MY WORLD — 2D Adventure-Game Portfolio — Contract

## What this is
The entire website is one hand-drawn 2D classic point-and-click adventure game.
There is no static portfolio page anywhere: no hero section, no nav bar, no
stacked sections, no scrolling page, no generic cards, no SaaS dashboard, no 3D,
no pixel art. The visitor enters Rakat's room, walks Rakat around by clicking,
and discovers his work through in-world objects.

## Stack (deliberate choices)
- **Vanilla canvas 2D + DOM overlays. No engine, no CDN, no vendor binary.**
  The game is one room image + one procedural character rig + DOM panels
  (dialogue, simulated OS, journal, whiteboard, phone). Phaser/PixiJS would
  add a ~1 MB vendor file that cannot travel through the contents API and
  would need a browser upload; vanilla canvas does everything this game needs
  and keeps every shipped file a small text file. Renderer decision recorded
  per the Phase 1 report §2b/§2e (pick ONE renderer; this is the pick).
  **Remaster decision (2026-12-05): the renderer stands.** The character is
  a procedural 2D skeletal vector rig (`js/character.js`) drawn from the
  turnaround — no engine, no sprite atlas, no migration. A frame-by-frame
  sprite pipeline was evaluated and rejected: the source art has no walk
  frames, and the rig gives interpolated skeletal motion (walk/idle/sit/
  type/read/present/phone) with foot planting by distance travelled, which
  the static views could not.
- **content.json is the single content source** (same file as the old site).
  The game fetches it at load; Supabase live rows override in memory when
  configured (js/supabase.js, unchanged). Nothing is hard-coded that
  content.json already says.
- **GitHub Pages, $0/month, static files only.** No build step.

## Files (this branch)
- `index.html` — the game shell (replaces the old static page).
- `css/game.css` — all game styling (replaces `css/style.css`).
- `js/game.js` — engine: loader, intro, camera (shots/zoom/follow), navmesh
  A* pathfinding, hotspots, walking, idle FSM, Quick Tour, save, settings,
  audio, test hooks.
- `js/character.js` — the procedural 2D skeletal vector rig (NEW in the
  remaster): poses, walk cycle, seated poses, `renderPortrait()`,
  `renderSheet()`. Palette locked to the turnaround.
- `js/dialogue.js` — dialogue runner (JSON graph, string-table lines from
  content.json `dialogues` + hotspot scripts) + typewriter UI. Branching
  with conditional first-visit/revisit variants and real choices.
- `js/os.js` — RakatOS 2.0: hand-drawn ink/gold/parchment desktop, window
  manager, internal browser, file manager, certificate viewer.
- `js/panels.js` — journal (SVG skill tree), whiteboard, posters, phone/
  contact, settings, help, tour index, restart confirm.
- `js/content.js` — slim loader + script-generated FALLBACK (regenerated
  from content.json, never hand-edited).
- `js/supabase.js`, `js/supabase-config.js` — unchanged.
- `assets/room.jpg` — room backdrop (whiteboard text painted out, see below).
- `assets/character/{front,three_quarter,side,back}.png` — the turnaround,
  source reference for the rig only; never rendered in-world.
- `assets/rakat-photo.png` — his real photo, résumé view only (AUD-16).
- `assets/Rakat_Bin_Ashraf.pdf` — the canonical Bible-format CV for
  download (BINARY asset: must be uploaded via the browser flow; the
  contents API cannot carry it).
- `2d/docs/` — this contract, `GDD.md`, `LIMITATIONS.md`, `TEST-REPORT-2D.md`,
  `TEST-REPORT-REMASTER.md`, `AUDIT-REGISTER.md`, `ASSET-MANIFEST.json`.

## Deleted on this branch (old static site)
`css/style.css`, `js/game.js` (old Phaser RPG), `assets/rakat-sprite.png`,
`assets/rakat-portrait.png`, `assets/CHARACTER.md`, `scripts/build_sprite.py`.
Kept untouched: `content.json`, `supabase/`, `studio-q7x2/` (admin),
`.nojekyll`, `robots.txt`, `sitemap.xml`, `js/supabase.js`,
`js/supabase-config.js`. `README.md` and `TESTING.md` rewritten for the game.

## The room (scene geometry — pixel-measured from room.jpg, 2026-12-05)
- Stage 1280×720 landscape (16:9), 720×1280 portrait (logical; camera zoom
  1.6). Scene is the room image drawn at 1699×720; the camera pans
  horizontally (x 0–419) and follows Rakat.
- Floor (feet) y 545–705 (navmesh band). Spawn (1300, 660), open floor.
  Character height CHAR_H = 250 px (69% of the 360 px door).
- Door: scene x 1327–1493, y 185–545 (360 tall). Whiteboard: x 1141–1286,
  y ~145–415 (patch `[1148,188,1280,408]`). Beanbag x ~1330–1550, y 540–700.
  Coffee table x 870–1230, y 590–720. Bed x 270–~983. Desk x ~747–1150,
  monitors x 870–1080, y 340–430. Bookshelf x 660–790, y 180–460. Posters
  x 310–655, y 250–400. Window x 800–1080, y 230–360.
- Navigation: grid A* over a 138×16 navmesh (10 px cells); bed polygon +
  rect obstacles for nightstand, chair, desk pedestal, low cabinet, coffee
  table, beanbag, floor plant, laundry basket, closets. Verified connected
  (Node check 2026-12-05): 910 walkable cells, all reachable from spawn,
  A* 56/56 approach-point pairs.
- Hotspots (scene coords): Bed/About (500, 668), Posters (400, 668),
  Journal (700, 668), Computer (860, 648), Whiteboard (1250, 645),
  Beanbag (1425, 700), Door (1505, 650).
- Camera: follow (zoom-aware), shots with easing; computer zoom holds 2.0
  with `holdY` 440 so the seated profile clears the dialogue box. No
  foreground occlusion masks (removed — they hid seated torsos; see
  LIMITATIONS.md).

## Whiteboard rule (absolute)
The shipped `assets/room.jpg` has the reference whiteboard's text painted
over (gradient sampled from the board). The game draws the board's content at
runtime from the 3 verified goals only: BMI 23 lean athletic build; money
under control (debt-free + savings); parallel skill growth in blockchain /
cybersecurity / design / sales. The reference's other list ("DU IBA MBA",
"Work at INSEAD / LBS", "Graduate with Excellence", "Travel the World",
"Improve CGPA", "Win Hult Prize", "Get Great Internships") appears NOWHERE —
not in pixels, not in text, not in code comments.

## Content rules (standing)
- Only verified content from content.json / the Bible CV record.
- Lupus Cortex: https://lupuscortexdata.tech, repo lupus-cortex-project.
- AgriFusion BD: https://rakatashraf.github.io/AgriFusionBD/, repo AgriFusionBD.
  Public name "AgriFusion BD" only — NEVER "FieldShift".
- NO R² / yield / accuracy figures. No partnerships, jobs, budgets,
  testimonials, publications — empty states where content.json has none.
- Dialogue is first person as Rakat. Video dialogue lines ("Let's see what
  we've been building.", "Thanks for visiting! Let's build together.") are
  reused as dialogue.

## Test hooks (develop-web-game)
`window.render_game_to_text()` → JSON state; `window.advanceTime(ms)` →
deterministic stepping; `window.RakatGame` → `boot/start/walkTo/walkToPoint/
startDialogue/openPanel/runCommand/setMode/playCue/textSpeedMs/visitedFlags/
settings/setSound/setTextSpeed/setReduceMotion/setVolume/setMusic/setContent/
state/updateHud/startTour/endTour/returnFromComputer/lastInvoker/hotspots/
findPath/navWalkable/charH/depthScale/cancelBehavior`. Verification:
node --check, content audit, Playwright headless Chromium, zero console
errors. See TEST-REPORT-REMASTER.md.
