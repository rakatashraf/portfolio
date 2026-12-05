# MY WORLD — Limitations (honest disclosure)

Read this before judging the build against the reference video. Everything
below is a known, accepted limit — not a bug found later. Rewritten for the
remaster (2026-12-05); the pre-remaster version is in git history.

## Animation — what the rig is, and is not
- **The character is a hybrid (QA gate 2026-12-05). Standing idle — the
  state the visitor sees most, and every dialogue — draws the real
  turnaround cut-outs (`assets/character/*.png`: front/side/back/
  three_quarter), so the character at rest IS the hand-drawn art, with a
  0.25 s crossfade from the rig when a walk or gesture ends. The
  procedural 2D skeletal vector rig (`js/character.js`) is used for
  walking, gestures and sitting, where no drawn frames exist: idle
  (breathing, blinking), walk side + front (phase advances by distance
  travelled, so the feet plant instead of sliding), sit/stand, reach,
  read, type, present, wave, phone, stretch, relax. The rig is built
  from the turnaround (same face, hair, beard, skin, charcoal hooded
  jacket over grey tee, olive cargo pants, grey sneakers; proportions
  measured from `assets/character/front.png`) — but it is vector art in
  the character's style, not hand-drawn frame-by-frame art, and at 2×
  zoom the walk and seated side-profile still read as vector. That is
  the known residual (QA-GATE-REMASTER.md R1); closing it needs drawn
  walk/sit frames, which do not exist in the source assets. Model sheet:
  `docs/screenshots-qa/qa-39-rig-model-sheet-fixed.png`.**
- **Seated poses are rig poses, not drawn sitting frames.** `sit-bed`,
  `sit-beanbag` and `sit-chair`/`type` bend the knees, lower the hips and
  transfer weight; they are not the standing sprite shrunk. Seat heights
  are real: chair seat at 0.30 of standing height, beanbag at 0.20 (the
  first pass used 0.47/0.36, which made the seated figure ~95% of
  standing height with stilt shins — fixed at the QA gate). The bed and
  beanbag sit face the visitor (front view); the desk sit is a profile
  (side view, facing the monitor). The neck is a short skin bridge from chin
  to collar; at extreme zoom it is visibly a drawn shape, as is the whole rig.
- **Standing up steps off the furniture.** After a bed/beanbag dialogue
  closes (and after the tour-end line), the character walks onto open
  floor instead of standing in place on the painted bed/beanbag; old
  saves that restore onto the beanbag are reset to the spawn point.
  Spawn is the open rug between the bed foot and the coffee table
  (870, 685) — the old spawn (1300, 660) stood on the painted beanbag.
- **The room is a single still image (`assets/room.jpg`).** The moving parts
  are overlays: window light drift, monitor flicker, fairy-light twinkle,
  lamp breathing, dust motes, camera drift. The ceiling fan, plants and
  curtains do NOT move — they are pixels in the reference art, not separate
  layers (AUD-11 partial). The fan hotspot gives a dialogue beat instead.
- **No foreground occlusion.** The character is always drawn on top of the
  room. An earlier foreground-mask pass was removed: it drew the room image
  over the seated character and hid his torso. The character is in front of
  the furniture at every approach point, so no mask is needed there; walking
  behind furniture (e.g. behind the coffee table) does not occlude him
  (AUD-13 partial). Depth is conveyed by floor-y scaling (0.92–1.08) only.
- **Dialogue covers the character's lower body.** The dialogue box is a DOM
  overlay at the bottom of the stage. During a seated dialogue the visitor
  sees the head and torso (the computer zoom is framed so the seated
  profile clears the box); the legs and feet are behind the box until the
  dialogue closes. This matches the reference video's framing and is
  accepted, not a bug. At monitor zoom the in-room whiteboard text is
  hidden (it would land under the HUD as clipped fragments); the painted
  board itself still shows.

## Assets
- **The room image is the real reference art** (user-uploaded). Its
  whiteboard text was painted over with a gradient sampled from the board;
  the game draws the 3 verified goals on the board at runtime, so the goals
  are never baked into pixels. Board geometry was re-measured from pixels
  this session (scene x 1141–1286, y ~145–415; door x 1327–1493, y 185–545).
- **Garbled AI text in the room art is left as-is** (AUD-21 deferred): the
  SDG 11 caption under the NASA logo (~scene x 1100–1140, y 360–400) and the
  small captions under the Inception/BAUET logos are garbled in the source
  art. A paint-over risks visible patching artifacts; revisit only if the
  room art is re-cut into layers.
- **Character PNGs are reference only now — except for standing idle.**
  The turnaround PNGs in `assets/character/` still carry their extraction
  artifacts (ghost shoe on the side view, grid sliver on the three-quarter
  view, jacket halo — AUD-29 deferred): since the QA gate they ARE rendered
  for standing idle and the dialogue portrait, where the artifacts are
  imperceptible at game scale; the rig still draws walking, gestures and
  sitting. Cleaning them would not change anything the visitor sees at
  normal scale.
- **The dialogue portrait is the real turnaround front view** (bust crop
  of `assets/character/front.png`, registered by the game once it loads;
  rig-drawn bust only before the PNG arrives). Rakat's real photo appears
  only in the résumé view inside RakatOS.
- **The OS wallpaper** is a hand-drawn atlas painted on a canvas at runtime
  (graticule + stylised continents + compass rose) — no longer the 200×130
  upscale from the old build.

## The simulated OS, journal and whiteboard
- These are **interactive recreations, not the reference video**. RakatOS
  has a working window manager, file manager, internal browser with tabs,
  certificate viewer, résumé and research views, all with real verified
  content. Project live previews are sandboxed iframes where the site
  permits embedding; where embedding is blocked (X-Frame-Options/CSP) the
  browser shows an honest fallback note, and the full case study stays
  inside the game. The live sites could NOT be verified from this VM (egress
  proxy blocks them); the iframe path is unproven here and must be checked
  on a real connection.
- **Music is generative, not recorded.** The ambient bed is original Web
  Audio (chords + pentatonic plucks, no licence issue); all SFX are
  synthesized. There is no recorded music or voice.
- The journal is three spreads, not a flippable book of many pages. The
  whiteboard holds exactly the 3 verified goals — never any other list.

## Content
- **Supabase is not configured** (same standing item as the old site). The
  contact form uses the Edge Function when configured; until then it opens
  a prefilled email with an honest note — it never fakes a successful
  submission.
- **The CV download is the real Bible-format PDF**
  (`assets/Rakat_Bin_Ashraf.pdf`, md5 `7ee7adcf55f40d1ebe7c1b07f1b9342f`),
  with a HEAD check and an honest email fallback. It is a binary asset: the
  contents API cannot carry it, so it must be uploaded to the branch by the
  parent's browser flow before the PR is complete.
- **Publications / research items are empty states** — content.json has
  none, so the game says so instead of inventing any. The skin-cancer item
  is presented honestly as a manuscript, never as a publication.
- **No performance figures are claimed anywhere** — no R², yield or
  accuracy numbers, per the standing rule.

## Platform
- **Portrait is a real layout** (logical stage 720×1280, camera zoom 1.6,
  bottom-centred HUD, full-width panel sheets), not a scaled-down 16:9.
  The rotate tip shows persistently in portrait until dismissed.
- **SwiftShader measurements are harness artifacts, never device
  performance.** Measured 2026-12-05 on the headless shell: 34.8 fps over
  5 s in room mode with the welcome dialogue open. Real-device FPS was not
  measured from this VM. The `advanceTime(ms)` hook exists so tests can step
  the game deterministically regardless of frame rate.
- **Live-site interactive play could not be verified from this VM** (egress
  proxy `ERR_TUNNEL_CONNECTION_FAILED`); all findings are from the local
  copy served on port 8903. The live preview iframes in RakatOS are
  unverified for the same reason.
