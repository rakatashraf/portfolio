# MY WORLD — Game Design Document (short form)

## Premise
The visitor is a guest in Rakat's room at night. Rakat is here, alive: he
walks where you click, talks in first person, and shows you his work through
the objects of his room. The portfolio is the room; the room is the portfolio.

## Core loop
- **Moment-to-moment (0–30 s):** click somewhere → Rakat walks there (bob,
  tilt, footsteps) → tooltip names the object → click it → dialogue or a
  panel opens → real content, first person.
- **Session (5–15 min):** visit all six hotspots. The journal tracks visited
  spots; the door/phone ends the visit with the farewell.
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
One character, four views from the uploaded turnaround (charcoal jacket, grey
tee, olive cargo, grey sneakers). Idle: front view, breathing bob. Walk: side
view, bob + ±1.5° tilt, flipped for left. Talk: three-quarter view. Sit:
front view at 0.78 scale on the beanbag. Back view: door-exit beats.

## Simulated OS (skeuomorphic-ui + desktop-principles)
Menu bar (System/File/View/Window/Help), desktop icons, one file-manager
window ("My Projects") with sidebar folders and a file grid. "Return to Room"
red button always visible. Wallpaper: world-map crop from the room's monitor.
Windows are draggable by their title bars; focus follows click.

## Audio (audio-design, Web Audio only, no files)
Synthesized cues only: click, footstep, page turn, goal chime, farewell
arpeggio, soft room tone. Peak gain ≤ 0.2. AudioContext resumes on first
gesture; a settings toggle silences everything. No third-party sound script
is used (the claude-animation `sound.mjs` injection vector is avoided
entirely).

## Accessibility (game-ui-ux)
All panels are real DOM (keyboard navigable, focus trapped while open, Esc
closes). Settings: text speed, reduce motion (stops bob/tilt/ambient motion),
sound on/off. Loading screen, error states and the "no content" states are
all in-world (a pinned note, a desk letter, an empty shelf — never a browser
alert or a bare page).

## Tuning (all values are hypotheses until the Playwright pass)
- Walk speed 140 px/s (scene coords). Camera follow lerp 0.08.
- Typewriter 28 ms/char (normal), 12 ms (fast), 55 ms (slow).
- Intro fade 1.2 s black → room; "lights on" warm overlay 0.9 s.
- Dialogue portrait: his real photo (`assets/rakat-photo.png`).

## What is NOT in the game (honest limits — see LIMITATIONS.md)
No frame-by-frame walk cycle (none exists in the source art); the walk is a
procedural bob/tilt on the side view. No separate sitting art. The OS,
journal and whiteboard are interactive recreations of the video, not the
video itself. The room image is the real reference art; the character is
cut out of the real turnaround.
