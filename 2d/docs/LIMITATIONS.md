# MY WORLD — Limitations (honest disclosure)

Read this before judging the build against the reference video. Everything
below is a known, accepted limit — not a bug found later.

## Animation
- **No frame-by-frame walk cycle.** The source art is a static turnaround
  (four views, no walk frames). Walking is the side view + a procedural bob,
  a ±1.5° tilt, a squash shadow and footstep sounds. It reads as walking at
  game scale, but the legs never articulate.
- **No separate sitting art.** The beanbag "sit" is the front view drawn at
  0.78 scale with its feet on the floor — a stylized seated pose, not a drawn
  sitting frame. While its dialogue is open, the beanbag itself sits partly
  behind the dialogue box (same framing as the reference video).
- **The room is a still image.** The fairy-light glow, dust motes, light
  flicker and the whiteboard patch are the only moving parts of the scene.
  The ceiling fan, plants and window do not move — they are pixels in the
  reference art, not separate layers.

## Assets
- **The room image is the real reference art** (user-uploaded). Its
  whiteboard text was painted over with a gradient sampled from the board;
  the game draws the 3 verified goals on the board at runtime, so the goals
  are never baked into pixels.
- **The character is cut out of the real turnaround** (rembg u2net +
  hand-cleaned edges: a navy grid sliver on the three-quarter view, a ghost
  shoe under the side view). Edges are clean at game scale; at 4× zoom you
  may see a faint halo on the jacket.
- **The dialogue portrait is Rakat's real photo** (`assets/rakat-photo.png`),
  not a drawn portrait — the same choice as the previous portfolio.
- **The OS wallpaper** is a crop of the world map from the room's own right
  monitor, upscaled 3.2× — soft by design (it is a wallpaper).

## The simulated OS, journal and whiteboard
- These are **interactive recreations of the video, not the video itself**.
  The OS has a working file manager (projects, experience, research,
  résumé) with real content; the menu bar items mostly show a status-line
  note rather than opening sub-windows. The journal is two spreads, not a
  flippable book of many pages. The whiteboard holds exactly the 3 verified
  goals.
- **No recorded music or voice.** All audio is synthesized Web Audio
  (clicks, footsteps, page turns, chimes). There is no background music
  track — the room tone is a very quiet 55 Hz hum.

## Content
- **Supabase is not configured** (same standing item as the old site). The
  contact form shows an honest in-world note and points to email/LinkedIn
  until the project is created and the Edge Function deployed.
- **The CV download is a placeholder** (same as the old site): the form
  says the one-page CV is being polished and to email for it.
- **Publications / research items are empty states** — content.json has
  none, so the game says so instead of inventing any.

## Platform
- **Landscape-first.** The stage is fixed 16:9 and letterboxed. On a
  portrait phone the room is small with a "rotate your phone" hint; the
  game is fully playable but the full view needs landscape.
- **Headless-test note:** Playwright's mobile emulation (`isMobile: true`)
  resolves `device-width` to 835 px in the headless shell, so the stage
  overflows there. A plain 390×844 viewport (what a real phone reports)
  fits exactly (scale 0.305, canvas 390×219) and tap-to-move works.
- **SwiftShader is ~10 fps headless**, so game time runs at ~0.5× real
  time there; the `advanceTime(ms)` hook exists so tests can step the
  game deterministically. On a real machine the loop runs at display rate.
