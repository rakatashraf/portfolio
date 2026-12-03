#!/usr/bin/env python3
"""Build assets/rakat-sprite.png — Rakat, Option C, pixel art, 32x48 frames.

WHY PROGRAMMATIC: the Option C draft (an AI-generated reference image in
workspace/goals/.../character-drafts/) cannot be cut into a clean sprite
grid — its four views are different sizes, anti-aliased and not on a grid.
Shipping a blurry, misaligned crop as the game sprite would look worse
than crisp pixel art drawn to the grid. This script draws the character
directly in the Option C palette, frame by frame, so every frame is sharp,
on-grid, and identical in style. A hand-drawn replacement sheet in the
same layout (see assets/CHARACTER.md) drops in as a file swap.

CANONICAL FACE (updated 2026-12-04 from the hi-res photo
workspace/user/media_library/image/Rakat_Bin_Ashraf.png, 1152x1152):
hair swept UP with real volume on top (quiff, short sides, NO side part),
thicker straight eyebrows, FULLER beard — dark, connected across the jaw
and chin, thick moustache joined to the beard at the corners, fuller chin
coverage — and slightly warmer/lighter skin than the old CV photo. The
old side-part + thin trimmed beard is wrong and is NOT used here.
Skin tone was sampled from the photo (forehead/cheeks ~#FEBAA7 under
bright flash) and pulled back to a warmer mid-tone so it reads as his
skin in pixel art, not as the washed-out flash lighting.

Layout: 10 rows x 3 cols, each frame 32x48. Sheet is 96x480.
  row 0 down    row 1 left    row 2 right   row 3 up
      frame 0 idle, frames 1-2 walk (run reuses the walk cycle, faster)
  row 4 talk    row 5 think   row 6 celebrate
  row 7 wave    row 8 jump    row 9 interact   (all down-facing)
Palette (Option C, from assets/CHARACTER.md):
  sweater navy #1F3A8A, dark #16296B, collar white #F2F2ED,
  skin #D89B6B, skin shadow #B57A4E, hair #12100F, beard #2E1F16,
  jeans #26303D, jeans dark #1B222C, sneakers #EDEDE8, outline #14100E.
Run: python3 scripts/build_sprite.py  (writes assets/rakat-sprite.png
and assets/rakat-portrait.png — the down/idle frame scaled 4x).
"""
from PIL import Image

W, H = 32, 48
NAVY = (31, 58, 138)
NAVY_D = (22, 41, 107)
WHITE = (242, 242, 237)
SKIN = (216, 155, 107)
SKIN_D = (181, 122, 78)
HAIR = (18, 16, 15)
HAIR_HI = (62, 54, 50)
BEARD = (46, 31, 22)
JEANS = (38, 48, 61)
JEANS_D = (27, 34, 44)
SHOE = (237, 237, 232)
SHOE_D = (201, 201, 194)
OUT = (20, 16, 14)
EYE = (20, 16, 14)


def rect(im, x, y, w, h, c):
    """Fill rect, clipped to the 32x48 frame (x/y are frame-local)."""
    for yy in range(max(0, y), min(H, y + h)):
        for xx in range(max(0, x), min(W, x + w)):
            im.putpixel((xx, yy), c)


def draw_frame(direction="down", variant=None):
    """variant: dict with keys dy, head_dx, mouth (0 closed,1 open,2 wide),
    arm_l, arm_r ('down'|'swing_f'|'swing_b'|'up'|'wave'|'chin'|'reach'),
    leg_l, leg_r ('stand'|'fwd'|'back'|'tuck'|'crouch'), lean."""
    v = variant or {}
    dy = v.get("dy", 0)
    hdx = v.get("head_dx", 0)
    mouth = v.get("mouth", 0)
    im = Image.new("RGBA", (W, H), (0, 0, 0, 0))
    ox = 0  # frame origin x (always 0; caller pastes at grid position)

    def R(x, y, w, h, c):
        rect(im, x + ox, y + dy, w, h, c)

    # ---- legs + shoes (drawn first, torso overlaps tops) ----
    leg_l = v.get("leg_l", "stand")
    leg_r = v.get("leg_r", "stand")

    def leg(x, kind, shoe_x):
        if kind == "fwd":   # leg stepped forward (toward viewer in down view)
            R(x, 31, 6, 11, JEANS)
            R(shoe_x - 1, 42, 7, 4, SHOE)
            R(shoe_x - 1, 45, 7, 1, SHOE_D)
        elif kind == "back":  # leg stepped back
            R(x + 1, 31, 6, 10, JEANS_D)
            R(shoe_x + 1, 41, 7, 4, SHOE)
            R(shoe_x + 1, 44, 7, 1, SHOE_D)
        elif kind == "tuck":  # airborne: knees bent, shoes up
            R(x, 31, 6, 7, JEANS)
            R(shoe_x, 38, 7, 4, SHOE)
        elif kind == "crouch":
            R(x, 32, 6, 9, JEANS)
            R(shoe_x, 41, 7, 4, SHOE)
        else:  # stand
            R(x, 31, 6, 11, JEANS)
            R(shoe_x, 42, 7, 4, SHOE)
            R(shoe_x, 45, 7, 1, SHOE_D)

    if direction in ("down", "up"):
        leg(10, leg_l, 9)
        leg(16, leg_r, 16)
    else:  # profile: legs stride along x
        if leg_l == "fwd":
            leg(8, "fwd", 7)
        elif leg_l == "back":
            leg(11, "back", 10)
        else:
            leg(10, leg_l, 9)
        if leg_r == "fwd":
            leg(17, "fwd", 16)
        elif leg_r == "back":
            leg(14, "back", 13)
        else:
            leg(16, leg_r, 16)

    # ---- torso: navy sweater ----
    if direction == "up":
        R(7, 17, 18, 14, NAVY)
        R(7, 30, 18, 2, NAVY_D)          # hem
        R(23, 17, 2, 14, NAVY_D)         # side shade
        R(10, 16, 12, 2, WHITE)          # collar from behind
    elif direction in ("left", "right"):
        R(8, 17, 16, 14, NAVY)
        R(8, 30, 16, 2, NAVY_D)
        R(11, 16, 8, 2, WHITE)           # collar (profile)
    else:  # down
        R(7, 17, 18, 14, NAVY)
        R(7, 30, 18, 2, NAVY_D)
        R(23, 17, 2, 14, NAVY_D)
        R(11, 16, 3, 4, WHITE)           # collar left
        R(18, 16, 3, 4, WHITE)           # collar right
        R(15, 17, 2, 3, SKIN_D)          # neck V

    # ---- arms ----
    def arm_down(side):
        x = 4 if side == "l" else 25
        R(x, 18, 3, 13, NAVY)
        R(x, 31, 3, 3, SKIN)              # hand

    def arm_swing(side, fwd):
        x = (4 if side == "l" else 25) + (1 if fwd else -1)
        R(x, 18, 3, 12, NAVY)
        R(x, 30, 3, 3, SKIN)

    def arm_up(side):
        # arm raised above shoulder
        x = 4 if side == "l" else 25
        R(x, 8, 3, 10, NAVY)
        R(x, 5, 3, 3, SKIN)

    def arm_wave():
        R(25, 8, 3, 10, NAVY)
        R(26, 5, 3, 3, SKIN)
        R(24, 4, 2, 2, SKIN)             # waving fingers

    def arm_chin():
        # right hand up to the chin (thinking)
        R(25, 18, 3, 6, NAVY)
        R(24, 14, 4, 4, SKIN)

    def arm_reach():
        # right arm extended forward (to the viewer's right)
        R(24, 19, 7, 3, NAVY)
        R(30, 19, 2, 3, SKIN)

    arm_l = v.get("arm_l", "down")
    arm_r = v.get("arm_r", "down")
    if direction in ("left", "right"):
        # profile: one arm visible, on the body
        if arm_r == "up":
            arm_up("r")
        elif arm_r == "reach":
            arm_reach()
        elif arm_r == "swing_f":
            arm_swing("r", True)
        elif arm_r == "swing_b":
            arm_swing("r", False)
        else:
            arm_down("r")
    else:
        for side, kind in (("l", arm_l), ("r", arm_r)):
            if kind == "up":
                arm_up(side)
            elif kind == "wave":
                arm_wave()
            elif kind == "chin":
                arm_chin()
            elif kind == "reach":
                arm_reach()
            elif kind == "swing_f":
                arm_swing(side, True)
            elif kind == "swing_b":
                arm_swing(side, False)
            else:
                arm_down(side)

    # ---- head ----
    hx = 9 + hdx
    if direction == "up":
        R(hx, 1, 14, 13, HAIR)            # back of head: all hair, taller
        R(hx + 3, 0, 4, 1, HAIR)          # quiff peak from behind
        R(hx + 8, 0, 3, 1, HAIR)
        R(hx + 5, 2, 4, 1, HAIR_HI)       # small swept highlight, not a band
        R(hx - 1, 9, 2, 3, SKIN)          # ears
        R(hx + 13, 9, 2, 3, SKIN)
        R(hx, 14, 14, 2, SKIN_D)          # neck
    elif direction == "left":
        R(hx, 3, 13, 12, SKIN)            # face block
        # hair: swept-up quiff, short at the back — taller than before
        R(hx + 2, 0, 4, 1, HAIR)          # quiff peak
        R(hx, 1, 13, 4, HAIR)             # volume on top
        R(hx + 10, 1, 3, 8, HAIR)         # hair at back
        R(hx + 4, 2, 3, 1, HAIR_HI)
        R(hx - 2, 9, 3, 3, SKIN)          # nose (faces left)
        R(hx + 2, 7, 3, 1, HAIR)          # thick straight brow
        R(hx + 3, 8, 2, 2, EYE)           # eye
        # beard: full jaw + chin coverage, thick moustache
        R(hx, 11, 12, 5, BEARD)           # beard along jaw and chin
        R(hx + 3, 13, 4, 1, SKIN)         # mouth line
        R(hx + 4, 15, 6, 1, BEARD)        # chin bottom
        R(hx + 4, 16, 6, 1, SKIN_D)       # neck
    elif direction == "right":
        R(hx, 3, 13, 12, SKIN)
        R(hx + 7, 0, 4, 1, HAIR)          # quiff peak
        R(hx, 1, 13, 4, HAIR)
        R(hx, 1, 3, 8, HAIR)
        R(hx + 6, 2, 3, 1, HAIR_HI)
        R(hx + 12, 9, 3, 3, SKIN)         # nose (faces right)
        R(hx + 8, 7, 3, 1, HAIR)          # thick straight brow
        R(hx + 8, 8, 2, 2, EYE)
        R(hx + 1, 11, 12, 5, BEARD)
        R(hx + 6, 13, 4, 1, SKIN)
        R(hx + 4, 15, 6, 1, BEARD)
        R(hx + 4, 16, 6, 1, SKIN_D)
    else:  # down
        R(hx, 3, 14, 12, SKIN)
        # hair: swept-UP quiff — taller than the old side-part cap, textured
        # top edge, short sides (hair only at the temples, skin below them).
        # No side-part notch anywhere.
        R(hx + 4, 0, 3, 1, HAIR)          # quiff peaks
        R(hx + 9, 0, 3, 1, HAIR)
        R(hx + 1, 1, 12, 3, HAIR)         # volume on top
        R(hx, 2, 2, 6, HAIR)              # short sides
        R(hx + 12, 2, 2, 6, HAIR)
        R(hx + 5, 2, 4, 1, HAIR_HI)       # swept fringe highlight
        R(hx + 2, 3, 2, 1, HAIR_HI)
        # ears
        R(hx - 1, 9, 2, 3, SKIN)
        R(hx + 13, 9, 2, 3, SKIN)
        # eyebrows: thick, straight (as in the photo)
        R(hx + 2, 7, 4, 1, HAIR)
        R(hx + 8, 7, 4, 1, HAIR)
        # eyes
        R(hx + 3, 9, 2, 2, EYE)
        R(hx + 9, 9, 2, 2, EYE)
        # beard: FULL — jaw band, thick moustache joined to it at the
        # corners, and chin coverage below the mouth line.
        R(hx, 11, 14, 4, BEARD)
        R(hx, 12, 2, 3, BEARD)            # jaw sides run down
        R(hx + 12, 12, 2, 3, BEARD)
        R(hx + 3, 15, 8, 1, BEARD)        # chin bottom
        if mouth == 0:
            R(hx + 5, 13, 4, 1, SKIN)     # closed mouth line
        elif mouth == 1:
            R(hx + 5, 13, 4, 2, (90, 50, 40))  # mouth open
        else:
            R(hx + 5, 13, 4, 2, (90, 50, 40))  # wide open (talking)
        R(hx + 4, 16, 6, 1, SKIN_D)       # neck shadow
    # outline: 1px dark edge on the head sides (crisp pixel look)
    R(hx - 1, 4, 1, 10, OUT)
    R(hx + 14, 4, 1, 10, OUT)
    return im


ROWS = [
    # (direction, [frame variants]) — rows 0-3 keep the Slice 1 layout exactly
    ("down",  [{}, {"leg_l": "fwd", "leg_r": "back", "arm_l": "swing_b", "arm_r": "swing_f"},
               {"leg_l": "back", "leg_r": "fwd", "arm_l": "swing_f", "arm_r": "swing_b"}]),
    ("left",  [{}, {"leg_l": "fwd", "leg_r": "back", "arm_r": "swing_f"},
               {"leg_l": "back", "leg_r": "fwd", "arm_r": "swing_b"}]),
    ("right", [{}, {"leg_l": "fwd", "leg_r": "back", "arm_r": "swing_f"},
               {"leg_l": "back", "leg_r": "fwd", "arm_r": "swing_b"}]),
    ("up",    [{}, {"leg_l": "fwd", "leg_r": "back"},
               {"leg_l": "back", "leg_r": "fwd"}]),
    ("down",  [{}, {"mouth": 1, "dy": -1}, {"mouth": 2, "arm_r": "swing_f"}]),          # talk
    ("down",  [{}, {"arm_r": "chin"}, {"arm_r": "chin", "head_dx": 1}]),                # think
    ("down",  [{"arm_l": "up", "arm_r": "up"},
               {"arm_l": "up", "arm_r": "up", "dy": -1},
               {"arm_l": "up", "arm_r": "up", "dy": -2, "leg_l": "tuck", "leg_r": "tuck"}]),  # celebrate
    ("down",  [{"arm_r": "wave"}, {"arm_r": "wave", "dy": -1},
               {"arm_r": "wave", "head_dx": 1}]),                                        # wave
    ("down",  [{"dy": 2, "leg_l": "crouch", "leg_r": "crouch"},
               {"dy": -4, "leg_l": "tuck", "leg_r": "tuck"},
               {"dy": 1, "leg_l": "crouch", "leg_r": "crouch"}]),                        # jump
    ("down",  [{}, {"arm_r": "reach"}, {"arm_r": "reach", "head_dx": 1}]),               # interact
]

ROW_NAMES = ["walk-down", "walk-left", "walk-right", "walk-up",
             "talk", "think", "celebrate", "wave", "jump", "interact"]


def main():
    sheet = Image.new("RGBA", (W * 3, H * len(ROWS)), (0, 0, 0, 0))
    for r, (direction, frames) in enumerate(ROWS):
        for c, variant in enumerate(frames):
            frame = draw_frame(direction, variant)
            sheet.paste(frame, (c * W, r * H))
    sheet.save("assets/rakat-sprite.png")
    portrait = draw_frame("down", {}).resize((128, 192), Image.NEAREST)
    portrait.save("assets/rakat-portrait.png")
    print("wrote assets/rakat-sprite.png", sheet.size)
    print("wrote assets/rakat-portrait.png", portrait.size)
    print("rows:", ", ".join(f"{i}:{n}" for i, n in enumerate(ROW_NAMES)))


if __name__ == "__main__":
    main()
