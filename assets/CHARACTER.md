# Rakat — character specification (Option C, canonical)

**Status:** CHOSEN by Rakat on 2026-12-04. Option C is the canonical look.
Options A (navy blazer) and B (teal shirt) are NOT used.

## Look
- Navy crew-neck sweater over a white collared shirt
- Dark jeans, white sneakers
- Hair swept UP with real volume on top (quiff, short sides) — NO side part
- Thicker, straight eyebrows
- FULLER beard — dark, connected across the jaw and chin; thick moustache
  joined to the beard at the corners; fuller chin coverage
- Slightly warmer / lighter skin than the old CV photo suggested

## Reference — NEW canonical photo (2026-12-04)
- `workspace/user/media_library/image/Rakat_Bin_Ashraf.png` (1152×1152,
  uploaded 2026-12-04). Copy:
  `workspace/goals/interactive-2d-rpg-portfolio-website/files/character-drafts/rakat-photo-hires-2026-12-04.png`
- This photo REPLACES the old CV photo
  (`workspace/user/files/cv_bible/cv_photo.png`) as the face reference.
  Compared with the old photo it shows: hair swept up with volume
  (quiff, short sides, no neat side part), thicker straight eyebrows,
  a fuller connected beard with a thick moustache, and warmer/lighter
  skin. The old sprite's side part and thin trimmed beard were wrong
  and have been removed.
- Skin tone was sampled from the new photo (forehead/cheeks ≈ #FEBAA7
  under bright flash) and pulled back to a warmer mid-tone (#D89B6B)
  so it reads as his skin in pixel art rather than as washed-out
  flash lighting.
- Draft sheet (4 views, not shipped as the final sprite):
  `workspace/goals/interactive-2d-rpg-portfolio-website/files/character-drafts/`
  `media-generation-rakat-character-option-c-smart-0-4bdc5ee0-76b0-48a2-b3c1-ced966dfb145.webp`
  The draft is a reference only — its four views are different sizes and
  anti-aliased, so it cannot be cut into a clean sprite grid.

## Honest likeness note
32×48 pixel art matches his identifiable features — swept-up quiff,
thick straight brows, full connected beard, warmer skin, Option C
outfit — but it is not photorealistic and never claims to be. His
actual likeness is on the site as a real photo: the hero uses
`assets/rakat-photo.png`, cropped from the hi-res photo above.

## Sprite (programmatic pixel art, same palette)
- `assets/rakat-sprite.png` — 96×480 px sheet, 10 rows × 3 frames of 32×48,
  built by `scripts/build_sprite.py` (run it to regenerate):
  row 0 walk-down, 1 walk-left, 2 walk-right, 3 walk-up — frame 0 idle,
  frames 1–2 walk. Run reuses the walk cycle at higher speed (Shift).
  row 4 talk, 5 think, 6 celebrate, 7 wave, 8 jump, 9 interact —
  all down-facing. Rows 0–3 keep the exact Slice 1 layout, so no
  Slice 1 code broke when the new rows were added.
- 2026-12-04 rebuild (from the new photo): hair is 2–3 px taller with
  a textured swept-up top edge and short sides; eyebrows are thicker
  and straight; the beard band is darker and fuller, runs down the jaw
  sides, and has chin coverage below the mouth line, with the moustache
  joined to it at the corners; skin is warmer (#D89B6B). Outfit
  unchanged (Option C). Every frame was verified non-blank
  (665–791 opaque px per frame) and the sheet was visually inspected
  at 8× zoom (down / left / up idle frames).
- The sheet is drawn directly in the Option C palette, frame by frame,
  so every frame is sharp and on-grid. It is deliberately simple blocky
  pixel art — a hand-drawn replacement sheet in the same palette, same
  layout, and same 32×48 frames can drop in without any code change.
  It is NOT a blurry AI image: no generated image is shipped as a sprite.
- `assets/rakat-portrait.png` — the down/idle frame scaled 4×. Kept in
  the repo for the game dialogue box; the hero now uses the real photo.
- `assets/rakat-photo.png` — 800×800 head-and-shoulders crop of the
  hi-res photo (centre crop (150, 30)–(1000, 880), Lanczos resize,
  optimised PNG, 432 KB), used in the hero. This is 100% Rakat.
- `js/game.js` wires the emotes: dialogue shows → talk; first visit to a
  district → celebrate; game start → wave; `E`/`Space` → interact;
  `J` → jump. Moving cancels an emote; idle lets it finish.

## Animation states
- Implemented: idle, walk down/left/right/up, run (Shift, faster walk
  cycle), talk, think, celebrate, wave, jump, interact.
- The same sprite is used in the game and the dialogue box; the hero
  shows the real photo. Never use a different character image in any
  section.

## Palette
- Sweater navy `#1F3A8A` / dark `#16296B` · Collar white `#F2F2ED`
- Skin `#D89B6B` / shadow `#B57A4E` · Hair `#12100F` · Beard `#2E1F16`
- Jeans `#26303D` · Sneakers `#EDEDE8` · Outline `#14100E`
