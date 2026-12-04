# MY WORLD — 2D Adventure-Game Portfolio — Contract

## What this is
The entire website is one hand-drawn 2D classic point-and-click adventure game.
There is no static portfolio page anywhere: no hero section, no nav bar, no
stacked sections, no scrolling page, no generic cards, no SaaS dashboard, no 3D,
no pixel art. The visitor enters Rakat's room, walks Rakat around by clicking,
and discovers his work through in-world objects.

## Stack (deliberate choices)
- **Vanilla canvas 2D + DOM overlays. No engine, no CDN, no vendor binary.**
  The game is one room image + one walking character + DOM panels (dialogue,
  simulated OS, journal, whiteboard, phone). Phaser/PixiJS would add a
  ~1 MB vendor file that cannot travel through the contents API and would need
  a browser upload; vanilla canvas does everything this game needs and keeps
  every shipped file a small text file. Renderer decision recorded per the
  Phase 1 report §2b/§2e (pick ONE renderer; this is the pick).
- **content.json is the single content source** (same file as the old site).
  The game fetches it at load; Supabase live rows override in memory when
  configured (js/supabase.js, unchanged). Nothing is hard-coded that
  content.json already says.
- **GitHub Pages, $0/month, static files only.** No build step.

## Files (this branch)
- `index.html` — the game shell (replaces the old static page).
- `css/game.css` — all game styling (replaces `css/style.css`).
- `js/game.js` — engine: loader, intro, camera, character, hotspots, walking,
  idle life, save, settings, audio, test hooks.
- `js/dialogue.js` — dialogue runner (JSON graph, string-table lines from
  content.json `dialogues` + hotspot scripts) + typewriter UI.
- `js/os.js` — the simulated desktop OS (menu bar, icons, file manager).
- `js/panels.js` — journal, whiteboard, posters, phone/contact, settings, help.
- `js/content.js` — new slim loader (replaces the old static-page loader).
- `js/supabase.js`, `js/supabase-config.js` — unchanged.
- `assets/room.jpg` — room backdrop (whiteboard text painted out, see below).
- `assets/character/{front,three_quarter,side,back}.png` — Rakat, cut out of
  the uploaded turnaround with rembg (u2net) + hand-cleaned edges.
- `assets/os-wallpaper.jpg` — world-map crop from the room's right monitor.
- `assets/rakat-photo.png` — his real photo, dialogue portrait (unchanged).
- `2d/docs/` — this contract, `GDD.md`, `LIMITATIONS.md`, `TEST-REPORT-2D.md`,
  `ASSET-MANIFEST.json`.

## Deleted on this branch (old static site)
`css/style.css`, `js/game.js` (old Phaser RPG), `assets/rakat-sprite.png`,
`assets/rakat-portrait.png`, `assets/CHARACTER.md`, `scripts/build_sprite.py`.
Kept untouched: `content.json`, `supabase/`, `studio-q7x2/` (admin),
`.nojekyll`, `robots.txt`, `sitemap.xml`, `js/supabase.js`,
`js/supabase-config.js`. `README.md` and `TESTING.md` rewritten for the game.

## The room (scene geometry)
- Stage 1280×720 (16:9), letterboxed. Scene is the room image drawn at
  1699×720; the camera pans horizontally (x 0–419) and follows Rakat.
- Floor line (feet) y ≈ 655. Rakat is ~290 px tall on screen.
- Hotspots (scene coords): Bed/About, Desk computer (OS), Bookshelf/Journal,
  Posters (research), Whiteboard (goals), Beanbag (rest), Door (farewell).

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
deterministic stepping; `window.RakatGame` → `start/walkTo/openPanel/
closePanel/state/setDialogues`. Verification: node --check, content audit,
Playwright headless Chromium, zero console errors. See TEST-REPORT-2D.md.
