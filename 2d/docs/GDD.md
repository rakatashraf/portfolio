# MY WORLD — Game Design Document (short form)

## Premise
The visitor is a guest in Rakat's room at night. Rakat is here, alive: he
walks where you click, talks in first person, and shows you his work through
the objects of his room. The portfolio is the room; the room is the portfolio.

## Core loop
- **Moment-to-moment (0–30 s):** click somewhere → Rakat walks there (real
  walk cycle, footstep sounds synced to contacts, A* route around the
  furniture) → tooltip names the object → click it → he walks over, sits /
  reaches / turns, dialogue or a panel opens → real content, first person.
- **Session (5–15 min):** visit all seven hotspots. The HUD tracks visited
  spots ("Explored N of 7"); the door/phone ends the visit with the farewell.
  A 60-second Quick Tour (4 stops, skippable) covers the same ground for a
  recruiter in a hurry.
- **Long-term:** none — this is a portfolio, not a game-as-service. A save
  remembers visited spots and settings so a returning visitor picks up where
  they left off.

## Verbs
Walk (click-to-move), Look (hover tooltip), Use (click hotspot), Talk
(dialogue Continue / choices). No inventory, no puzzles, no fail states —
the first success (opening the computer) is guaranteed by the intro.

## Hotspots and what they open
| Hotspot | Opens | Content source |
|---|---|---|
| Computer (desk) | Simulated desktop OS | content.json projects, experiences, research_interests, certifications |
| Bookshelf / journal | Book spread: skill tree + journal | skills, certifications, achievements |
| Whiteboard | Goals checklist (animated checks) | the 3 verified goals only |
| Bed | About dialogue | profile.bio, education, availability |
| Posters | Research interests wall | research_interests |
| Beanbag | Rest beat + idle dialogue | flavour only, no claims |
| Door | Farewell + phone/contact panel | profile contact, LinkedIn/GitHub/email |

## Dialogue system (dialogue-systems: custom JSON runner)
Nodes: `{ speaker, line, choices[], next, set, end }`. Lines are string-table
IDs resolved from content.json `dialogues` plus hotspot scripts in
`js/dialogue.js`. Variables: `visited.*` flags, `tourComplete`. Choices appear
only when their condition passes. Typewriter text; Continue advances.

## Character (character-designer: silhouette + palette lock)
One character: a procedural 2D skeletal vector rig (`js/character.js`) drawn
from the uploaded turnaround (charcoal hooded jacket over grey tee, olive
cargo pants, grey sneakers; short black hair swept up, thick straight
eyebrows, full connected beard and moustache, medium brown skin). Palette
locked: jacket `#2E2E33`, tee `#6B6F75`, cargo `#7A7A55`, skin `#C98A5E`,
sneakers `#4A4A4E`, hair `#1E1B18`. Height 250 px (69% of the door).
Poses: idle (breathing, blinking), walk side + front (phase by distance,
foot planting), sit-chair/type (profile at the desk), sit-bed and
sit-beanbag (front, facing the visitor), read, reach, wave, present, phone,
stretch, relax. Turn and sit/stand transitions crossfade (poseBlend).
Model sheet: `docs/screenshots-remaster/rig-model-sheet.png`. Honest limit:
the rig is drawn code, not frame-by-frame sprites — see LIMITATIONS.md.

## Simulated OS (skeuomorphic-ui + desktop-principles)
RakatOS 2.0, hand-drawn ink/gold/parchment idiom (Georgia serif, inline SVG
icons, no system sans-serif, no grey Win-95 chrome). Menu bar
(System/File/View/Window/Help) — every item does something visible. Window
manager: drag, minimize, maximize, focus, taskbar with restore. Internal
browser: tabs, address bar (`rakatos://…`), back/forward, loading states;
complete internal project pages (title, tagline, problem, audience, role,
overview, features, methodology, results, technologies, sandboxed-iframe
live preview with a graceful fallback, external links only as explicit
optional actions). File manager (projects/experience/research/résumé),
certificate viewer (verify codes + links), résumé folder with references,
research folder with the manuscript presented honestly. "Return to Room"
reverses the camera transition; progress is kept. Wallpaper: a hand-drawn
atlas painted on a canvas at runtime.

## Audio (audio-design, Web Audio only, no files)
Generative ambient bed (original chords + pentatonic plucks — no licence
issue) plus synthesized cues: varied footsteps synced to walk contacts, sit/
stand, typing, mouse clicks, monitor activation, marker writing, door,
book/page, UI. Peak gain ≤ 0.2. AudioContext resumes on first gesture;
volume slider + mute (stops everything) persist in settings. No third-party
sound script is used (the claude-animation `sound.mjs` injection vector is
avoided entirely).

## Accessibility (game-ui-ux)
All panels are real DOM (keyboard navigable, focus trapped while open —
verified: Tab wraps inside the journal panel — Esc closes, focus returns to
the invoking control). Keyboard movement (arrows/WASD), number keys 1–7 jump
to hotspots, Places menu + tour index for fast access. Settings: text speed,
reduce motion (stops ambient motion, makes camera shots instant), sound
on/off, volume, quality. `aria-live="polite"` on dialogue text; semantic
HTML for text; visible focus. Loading screen, error states and the "no
content" states are all in-world (a pinned note, an empty shelf — never a
browser alert or a bare page). Portrait is a real 720×1280 layout with a
zoomed camera and bottom-centred HUD, not a scaled-down 16:9.

## Tuning (measured where stated, hypotheses otherwise)
- Walk speed 140 px/s (scene coords). Camera follow lerp 0.08.
- Typewriter 28 ms/char (normal), 12 ms (fast), 55 ms (slow) — ~38 ms/char
  observed in the headless shell.
- Intro fade 1.2 s black → room; "lights on" warm overlay 0.9 s.
- Dialogue portrait: the drawn rig (`renderPortrait()`), not the photo.
- Camera: computer zoom 2.0 (held with `holdY` 440), portrait zoom 1.6,
  shot easing 0.9 s.
- FPS: 34.8 fps measured over 5 s on the SwiftShader headless shell
  (harness artifact, not a device measurement). Real-device FPS unmeasured.

## What is NOT in the game (honest limits — see LIMITATIONS.md)
No frame-by-frame walk cycle (none exists in the source art); the character
is a procedural skeletal rig, not sprites. No separate sitting art — seated
poses are rig poses. The OS, journal and whiteboard are interactive
recreations of the video, not the video itself. The room image is the real
reference art; the fan/plants/curtains do not move; there is no foreground
occlusion; the dialogue box covers the character's lower body during seated
dialogues. The live-preview iframes in RakatOS are unverified from the VM
(egress proxy blocks the live sites).
