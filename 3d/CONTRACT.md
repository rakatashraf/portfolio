# 3D build — shared module contract (READ FIRST, all builders)

Work dir: `~/workspace/rpg-portfolio-3d/` (branch copy — NEVER edit `~/workspace/rpg-portfolio/`).
Stack: vanilla ES modules + Three.js via CDN import map, pinned `three@0.160.0`
(`https://cdn.jsdelivr.net/npm/three@0.160.0/build/three.module.js` — verified 200).
No React, no bundler, no build step, no new dependencies. All textures are
canvas-generated in code (no binary assets). All professional content comes from
`../content.json` (fetch at runtime, `status === 'published'` rows only).
Never invent experiences, numbers, certs, affiliations, or whiteboard goals.
The 3 REAL goals (whiteboard Zone G only): "BMI 23 — lean athletic build",
"Money under control — debt-free with savings", "Parallel skill growth:
blockchain / cybersecurity / design / sales". Never use "DU IBA MBA" or any
other whiteboard text from the reference image.

## Import map (in 3d/index.html, exact)
```html
<script type="importmap">
{ "imports": { "three": "https://cdn.jsdelivr.net/npm/three@0.160.0/build/three.module.js" } }
</script>
```
Every JS module: `import * as THREE from 'three';` — no other imports except
the sibling modules listed below. All files must pass `node --check`.

## World coordinates (metres, Y up, origin = room centre, floor y = 0)
- Room interior: 8 wide (x: -4..4) × 6 deep (z: -3..3). North wall = z = -3
  (desk + window + dual monitors). South = z = +3 (open side — NO south wall,
  camera looks in from the south-east, isometric).
- Bed: south-west, centred about (-2.6, 0, 1.8), head against west wall.
- Desk: north wall, centred about (0.6, 0, -2.55), dual monitors on it.
- Bookshelves: west wall (x = -3.8) and north-west corner.
- Whiteboard (Goals): east wall (x = +3.8), centred about (3.8, 1.6, -0.5).
- Beanbags: east / south-east floor, about (2.9, 0, 1.6) and (2.2, 0, 2.3).
- Rug: centre (0, 0, 0.6), coffee table on it at (0, 0, 0.9).
- Rocket model: north-east corner shelf (3.2, 0, -2.6). Plants: corners.
- Walkable floor: x in [-3.6, 3.6], z in [-2.6, 2.6], minus furniture footprints
  (bed, desk, shelves, table, beanbags are obstacles — keep a 0.6 m margin).
- Avatar height: 1.75 m. Camera isometric default: position (6.5, 5.5, 7.5),
  lookAt (0, 0.8, 0).

## Colour palette (from references)
- Charcoal hoodie #2E3138, dark gray tee #4A4D52, olive cargo #6B6B4A,
  gray sneakers #8A8D91 (soles #E8E8E8), warm skin #D89B6B, dark hair #1A1A1A.
- Room: walls warm off-white #E8E2D6, floor wood #8A6B4A, bed navy #1E2A5A
  with checkered bedding, rug dark navy geometric, warm lamp amber #FFB45E,
  window night blue #0B1B3A, workstation purple glow #7B5CFF.

## Module contracts

### 3d/js/room.js — ROOM BUILDER owns this file only
`export function buildRoom(scene, content)` → returns:
```js
{
  group,                       // THREE.Group added to scene
  zones: [                     // exactly 8, in tour order A..H
    { id:'A', key:'entrance',   title:'Entrance — About Me',
      stand: new THREE.Vector3(0, 0, 2.2),   // where the avatar stands to present
      cameraPos: new THREE.Vector3(3.5, 2.6, 5.5), cameraLook: new THREE.Vector3(0, 1.0, 2.0),
      focus: new THREE.Object3D },           // the hotspot object (raycast target)
    { id:'B', key:'projects',   title:'Workstation — Projects', stand:(0.6,0,-1.3), ... },
    { id:'C', key:'experience', title:'Career Wall — Experience', stand:(-3.0,0,-1.0), ... },
    { id:'D', key:'achievements', title:'Trophy Cabinet — Achievements', stand:(2.6,0,-2.0), ... },
    { id:'E', key:'skills',     title:'Bookshelves — Skills', stand:(-2.8,0,0.3), ... },
    { id:'F', key:'interests',  title:'Posters — Interests', stand:(-1.6,0,-2.2), ... },
    { id:'G', key:'goals',      title:'Whiteboard — Goals', stand:(2.9,0,-0.5), ... },
    { id:'H', key:'contact',    title:'Contact — Say Hello', stand:(0,0,2.4), ... },
  ],
  obstacles: [ { x, z, r } ],  // circles for collision (furniture footprints)
  interactables: [THREE.Object3D] // all raycastable hotspot meshes (each has userData.zoneKey)
}
```
Also export `export const ROOM = { minX:-3.6, maxX:3.6, minZ:-2.6, maxZ:2.6 };`
Rules: at most ONE shadow-casting light (the main directional/point in main.js
owns shadows — room.js adds NO shadow-casting light, only emissive materials
and lamp meshes). Canvas textures only (monitor screens, banner, whiteboard,
posters, rug pattern, bedding check). All meshes named meaningfully
(e.g. `bed`, `monitorLupus`, `whiteboard`). Keep total meshes < 220, reuse
geometries/materials where possible. No external assets, no font loading.

### 3d/js/avatar.js — AVATAR BUILDER owns this file only
`export function createAvatar()` → returns:
```js
{
  group,            // THREE.Group; group.position is feet on floor; faces +Z at rotation.y = 0
  height: 1.75,
  setState(name),   // 'idle' | 'walk' | 'wave' | 'point' | 'talk' | 'sit' | 'turn'
  update(dt),       // advances animation; call every frame
  walkTo(target: THREE.Vector3, speed=1.4) -> Promise, // walks (legs/arms swing, no sliding: feet move with body), faces movement dir, resolves on arrival
  faceTo(target: THREE.Vector3),  // smooth turn toward a point (lerp rotation)
  pointAt(target: THREE.Vector3), // raise right arm pointing at target for ~2.5 s, then back to idle
  sitAt(chairPos: THREE.Vector3, chairRotY), // walk to chair, sit pose; stand() returns to idle
  stand(),
  isWalking: () => bool,
  position: () => group.position
}
```
Build: pivot-jointed groups (hips → torso → head; shoulders → upperArm → forearm →
hand; hips → thigh → shin → foot). Outfit colours per palette. Head: skin sphere-ish
+ swept-up hair (dark, volume on top, short sides), trimmed beard + moustache
(small dark boxes/torus segments on jaw), straight eyebrows. No face texture
photo — stylized. Idle = breathing (torso scale y ±1.5%, arms sway). Walk = leg
swing ±0.55 rad, opposite arms ±0.4 rad, slight bob. Wave = right arm up, hand
sway. Talk = small head nods + hand gestures. Sit = hips/knees bent ~90°.
Blend: joint angles lerp toward state targets each frame (no snaps).
Honest limitation: this is a PROCEDURAL stylized avatar, not a scan/reconstruction.

### 3d/js/main.js, tour.js, dialogue.js, controls.js, 3d/index.html, 3d/css/3d.css — EXPERIENCE BUILDER owns these
- `dialogue.js`: `export class Dialogue { constructor(panelEl) }` — `show(text, name='Rakat')`
  with typewriter effect (respects reduced motion: instant), `hide()`, `next()`
  queue support; `export function loadContent()` fetches `../content.json` and
  returns parsed data (published only).
- `tour.js`: `export class Tour { constructor({avatar, zones, dialogue, onZone}) }` —
  `start()`, `next()`, `prev()`, `pause()`, `resume()`, `skip()`, `replay()`,
  `restart()`, `exit()`, `goToZone(key)`; avatar WALKS between zone stands
  (uses avatar.walkTo), camera follows (lerp to zone.cameraPos/cameraLook),
  dialogue from content.json dialogues + zone content; `progress` = {index, total:8}.
- `controls.js`: `export function createControls({renderer, camera, avatar, room, onInteract})` —
  WASD/arrows to move avatar (camera follows at offset), click-to-move
  (raycast floor → avatar.walkTo), click object → onInteract(zoneKey),
  touch joystick (bottom-left) + tap-to-interact, Escape closes panels,
  `setEnabled(bool)`, `update(dt)`; clamp avatar inside ROOM bounds and out
  of obstacles (circle push-out). Pointer drag orbits camera slightly in
  explore mode (clamped azimuth/elevation, never through walls).
- `main.js`: wires everything: renderer (antialias, pixelRatio capped 2 / 1.5
  mobile, shadows PCFSoft, ONE shadow-casting directional light), scene,
  fog, isometric camera, loading screen → intro cinematic (camera dolly from
  (8,7,10) to default, avatar wave + welcome dialogue from
  content.json.dialogues.welcome) → mode select (Guided Tour / Explore /
  Quick Portfolio link to `../index.html`). HUD: name, current zone, tour
  progress bar, zone menu (8 buttons), mute, quality select
  (Auto/Low/Medium/High — sets pixelRatio + shadows), fullscreen, help
  overlay, minimap (simple 2D top-down div with avatar dot + zone dots).
  Zone panels: HTML overlay fed from content.json per zone (A about+bio+
  education, B projects with live/repo links, C 7 experiences, D 3
  achievements + 3 certs, E 3 skill categories NO percentages, F interests
  from research_interests (AI, space, game dev, entrepreneurship/product
  only — filter to those), G the 3 real goals, H contact: email
  rakatbinashraf@gmail.com, LinkedIn, GitHub, CV placeholder note from
  content.json profile.cvNote). WebGL failure → show fallback panel linking
  to Quick Portfolio. `prefers-reduced-motion` → skip intro camera move and
  typewriter. Keyboard: Esc closes panel, M mute, F fullscreen, H help.
  No audio files: optional WebAudio soft click/chime only after user gesture,
  with mute button (default muted/off until user enables).

## Shared rules
- Relative paths only (`../content.json`, `../assets/rakat-photo.png` for the
  Quick Portfolio link card — hero photo stays in Quick Portfolio, not in 3D).
- One short limitation line visible in the 3D experience footer/HUD help:
  "Stylized 3D avatar inspired by my reference — not a photorealistic scan."
- No console errors; guard every content.json access (missing fields → empty state).
- Each file: write it, then run `node --check` on it and fix before finishing.
