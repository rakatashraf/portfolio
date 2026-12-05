/* character.js — Rakat Rig: procedural 2D skeletal character for MY WORLD.
   The source art is a static turnaround (four views, no walk frames), so a
   true frame-by-frame cycle cannot be cut from it. This module is a
   code-drawn skeletal rig built FROM the turnaround: same face, hair,
   beard, skin tone, charcoal hooded jacket over grey tee, olive cargo
   pants, grey sneakers, same proportions (measured from
   assets/character/front.png). It gives real articulated animation —
   walk (all directions), idle, sit, type, read, reach, wave, present,
   phone, relax — with foot planting driven by distance travelled, so the
   planted foot does not slide. Honest limit: these are procedural vector
   frames in the character's style, not hand-drawn frame-by-frame art;
   see 2d/docs/LIMITATIONS.md. The turnaround PNGs remain the character
   master and are kept in assets/character/ as source reference — and,
   since the QA gate (2026-12-05), the game draws the real turnaround
   cut-outs for standing idle (see drawSprite / setCharacterImage), so
   the character at rest IS the hand-drawn art; the rig is used for
   walking, gestures and sitting, where no drawn frames exist.
   Palette locks (ASSET-MANIFEST): jacket #2E2E33, tee #6B6F75, cargo
   #7A7A55, skin #C98A5E, sneakers #4A4A4E, hair #1E1B18.
   Units: normalized, height = 1.0, origin at the feet centre, y UP.
   Screen: sx = x, sy = feetY - u * H. */
(function () {
  "use strict";

  var SKIN = "#C98A5E", SKIN_D = "#A96B42", SKIN_L = "#D99B6E";
  var HAIR = "#1E1B18", INK = "#14100C";
  var JACKET = "#2E2E33", JACKET_L = "#4A4A4E", JACKET_D = "#1E1E22";
  var TEE = "#6B6F75", CARGO = "#7A7A55", CARGO_D = "#5C5C3F", CARGO_L = "#8F8F68";
  var SHOE = "#4A4A4E", SHOE_D = "#333336", SOLE = "#C9C9C4", LACE = "#D8D8D2";
  var HOOD = "#3A3A40";

  /* Proportions (fractions of height, from front.png row profile):
     head 0.01–0.235, neck 0.235–0.26, shoulders 0.26, jacket hem 0.53,
     hips 0.55, knees 0.74, ankles 0.93, shoes 0.93–1.00.
     Shoulder width 0.31, hip width 0.26, head width 0.135. */
  var P = {
    headTop: 0.99, chin: 0.765, neck: 0.745, shoulder: 0.74, hem: 0.47,
    hip: 0.45, knee: 0.26, ankle: 0.07,
    shoulderW: 0.155, hipW: 0.125, headW: 0.068,
    thigh: 0.19, shin: 0.19, upperArm: 0.155, forearm: 0.145
  };

  function clamp(v, a, b) { return Math.max(a, Math.min(b, v)); }
  function lerp(a, b, t) { return a + (b - a) * t; }
  function sstep(t) { t = clamp(t, 0, 1); return t * t * (3 - 2 * t); }

  /* --- low-level drawing helpers (all in normalized rig space) --- */
  function Rig(ctx, feetX, feetY, H, mirror) {
    this.c = ctx; this.fx = feetX; this.fy = feetY; this.H = H;
    this.m = mirror ? -1 : 1;
  }
  Rig.prototype.X = function (x) { return this.fx + x * this.m * this.H; };
  Rig.prototype.Y = function (u) { return this.fy - u * this.H; };
  Rig.prototype.W = function (w) { return w * this.H; };
  /* outlined capsule limb between two rig points */
  Rig.prototype.limb = function (x1, u1, x2, u2, w, color, dark) {
    var c = this.c;
    c.lineCap = "round"; c.lineJoin = "round";
    c.strokeStyle = INK; c.lineWidth = this.W(w + 0.012);
    c.beginPath(); c.moveTo(this.X(x1), this.Y(u1)); c.lineTo(this.X(x2), this.Y(u2)); c.stroke();
    c.strokeStyle = dark || color; c.lineWidth = this.W(w);
    c.beginPath(); c.moveTo(this.X(x1), this.Y(u1)); c.lineTo(this.X(x2), this.Y(u2)); c.stroke();
  };
  Rig.prototype.disc = function (x, u, r, color, outline) {
    var c = this.c;
    c.beginPath(); c.arc(this.X(x), this.Y(u), this.W(r), 0, Math.PI * 2);
    if (outline) { c.fillStyle = INK; c.fill(); }
    c.beginPath(); c.arc(this.X(x), this.Y(u), this.W(Math.max(0.001, r - (outline ? 0.006 : 0))), 0, Math.PI * 2);
    c.fillStyle = color; c.fill();
  };
  Rig.prototype.poly = function (pts, color, outlineW) {
    var c = this.c;
    c.beginPath();
    pts.forEach(function (p, i) {
      var X = this.X(p[0]), Y = this.Y(p[1]);
      if (i === 0) c.moveTo(X, Y); else c.lineTo(X, Y);
    }, this);
    c.closePath();
    c.fillStyle = color; c.fill();
    if (outlineW) { c.strokeStyle = INK; c.lineWidth = this.W(outlineW); c.lineJoin = "round"; c.stroke(); }
  };
  Rig.prototype.ellipse = function (x, u, rx, ry, color, outlineW) {
    var c = this.c;
    c.beginPath(); c.ellipse(this.X(x), this.Y(u), this.W(rx), this.W(ry), 0, 0, Math.PI * 2);
    c.fillStyle = color; c.fill();
    if (outlineW) { c.strokeStyle = INK; c.lineWidth = this.W(outlineW); c.stroke(); }
  };

  /* --- face --- */
  function drawFaceFront(r, hx, hu, s, blink, opts) {
    opts = opts || {};
    var c = r.c;
    /* head */
    r.ellipse(hx, hu, 0.068 * s, 0.082 * s, SKIN, 0.006);
    /* ears */
    r.ellipse(hx - 0.068 * s, hu + 0.005, 0.012 * s, 0.02 * s, SKIN, 0.004);
    r.ellipse(hx + 0.068 * s, hu + 0.005, 0.012 * s, 0.02 * s, SKIN, 0.004);
    /* hair: swept-up volume, sideburns into beard */
    c.beginPath();
    c.moveTo(r.X(hx - 0.070 * s), r.Y(hu + 0.02));
    c.quadraticCurveTo(r.X(hx - 0.075 * s), r.Y(hu + 0.115 * s), r.X(hx - 0.045 * s), r.Y(hu + 0.125 * s));
    c.quadraticCurveTo(r.X(hx - 0.02 * s), r.Y(hu + 0.105 * s), r.X(hx + 0.01 * s), r.Y(hu + 0.118 * s));
    c.quadraticCurveTo(r.X(hx + 0.05 * s), r.Y(hu + 0.125 * s), r.X(hx + 0.072 * s), r.Y(hu + 0.11 * s));
    c.quadraticCurveTo(r.X(hx + 0.075 * s), r.Y(hu + 0.02), r.X(hx + 0.062 * s), r.Y(hu + 0.01));
    c.quadraticCurveTo(r.X(hx + 0.05 * s), r.Y(hu + 0.055 * s), r.X(hx + 0.02 * s), r.Y(hu + 0.045 * s));
    c.quadraticCurveTo(r.X(hx - 0.02 * s), r.Y(hu + 0.038 * s), r.X(hx - 0.05 * s), r.Y(hu + 0.05 * s));
    c.quadraticCurveTo(r.X(hx - 0.065 * s), r.Y(hu + 0.02), r.X(hx - 0.070 * s), r.Y(hu + 0.02));
    c.closePath(); c.fillStyle = HAIR; c.fill();
    /* hair strands: a swept fringe + side part, so the cap is not flat */
    c.strokeStyle = "#3a352f"; c.lineWidth = r.W(0.003);
    c.beginPath(); c.moveTo(r.X(hx - 0.045 * s), r.Y(hu + 0.115 * s));
    c.quadraticCurveTo(r.X(hx - 0.02 * s), r.Y(hu + 0.085 * s), r.X(hx - 0.005 * s), r.Y(hu + 0.10 * s)); c.stroke();
    c.beginPath(); c.moveTo(r.X(hx + 0.01 * s), r.Y(hu + 0.118 * s));
    c.quadraticCurveTo(r.X(hx + 0.03 * s), r.Y(hu + 0.085 * s), r.X(hx + 0.045 * s), r.Y(hu + 0.10 * s)); c.stroke();
    /* eyebrows: thick, straight */
    r.limb(hx - 0.040 * s, hu + 0.028, hx - 0.014 * s, hu + 0.030, 0.006, HAIR);
    r.limb(hx + 0.014 * s, hu + 0.030, hx + 0.040 * s, hu + 0.028, 0.006, HAIR);
    /* eyes: smaller whites than the first pass (they read googly at zoom);
       upper lash line, pupil set slightly high */
    var eyeH = blink ? 0.0015 : 0.0075;
    [[-0.027, 0.012], [0.027, 0.012]].forEach(function (e) {
      r.ellipse(hx + e[0] * s, hu + e[1] * s, 0.009 * s, eyeH * s, "#F5EFE3", 0.002);
      if (!blink) {
        r.disc(hx + e[0] * s, hu + (e[1] + 0.001) * s, 0.004 * s, "#241c14");
        c.strokeStyle = INK; c.lineWidth = r.W(0.0025);
        c.beginPath(); c.moveTo(r.X(hx + (e[0] - 0.009) * s), r.Y(hu + (e[1] + 0.007) * s));
        c.lineTo(r.X(hx + (e[0] + 0.009) * s), r.Y(hu + (e[1] + 0.007) * s)); c.stroke();
      }
    });
    /* nose */
    c.strokeStyle = SKIN_D; c.lineWidth = r.W(0.004);
    c.beginPath(); c.moveTo(r.X(hx), r.Y(hu + 0.008)); c.lineTo(r.X(hx - 0.004 * s), r.Y(hu - 0.018)); c.lineTo(r.X(hx + 0.004 * s), r.Y(hu - 0.018)); c.stroke();
    /* beard: full, connected — jaw + chin + moustache. The inner top
       edge dips at the centre so the mouth sits on skin, not inside the
       black mass (QA: the first pass hid the mouth entirely). */
    c.beginPath();
    c.moveTo(r.X(hx - 0.062 * s), r.Y(hu + 0.01));
    c.quadraticCurveTo(r.X(hx - 0.066 * s), r.Y(hu - 0.055 * s), r.X(hx - 0.035 * s), r.Y(hu - 0.075 * s));
    c.quadraticCurveTo(r.X(hx), r.Y(hu - 0.085 * s), r.X(hx + 0.035 * s), r.Y(hu - 0.075 * s));
    c.quadraticCurveTo(r.X(hx + 0.066 * s), r.Y(hu - 0.055 * s), r.X(hx + 0.062 * s), r.Y(hu + 0.01));
    c.quadraticCurveTo(r.X(hx + 0.05 * s), r.Y(hu - 0.018), r.X(hx + 0.028 * s), r.Y(hu - 0.038));
    c.quadraticCurveTo(r.X(hx), r.Y(hu - 0.046), r.X(hx - 0.028 * s), r.Y(hu - 0.038));
    c.quadraticCurveTo(r.X(hx - 0.05 * s), r.Y(hu - 0.018), r.X(hx - 0.062 * s), r.Y(hu + 0.01));
    c.closePath(); c.fillStyle = HAIR; c.fill();
    /* mouth: on skin above the beard dip, with a lip line */
    c.strokeStyle = "#5a2e22"; c.lineWidth = r.W(0.0045);
    c.beginPath(); c.moveTo(r.X(hx - 0.016 * s), r.Y(hu - 0.032)); c.quadraticCurveTo(r.X(hx), r.Y(hu - 0.028), r.X(hx + 0.016 * s), r.Y(hu - 0.032)); c.stroke();
    /* moustache */
    r.limb(hx - 0.024 * s, hu - 0.018, hx + 0.024 * s, hu - 0.018, 0.007, HAIR);
  }

  function drawFaceSide(r, hx, hu, s, blink) {
    var c = r.c;
    /* head profile: egg-shaped, face front at +x, small nose bump */
    c.beginPath();
    c.moveTo(r.X(hx - 0.052 * s), r.Y(hu + 0.10 * s));
    c.quadraticCurveTo(r.X(hx + 0.02 * s), r.Y(hu + 0.115 * s), r.X(hx + 0.052 * s), r.Y(hu + 0.06 * s));
    c.quadraticCurveTo(r.X(hx + 0.062 * s), r.Y(hu + 0.035 * s), r.X(hx + 0.058 * s), r.Y(hu + 0.015 * s));
    c.quadraticCurveTo(r.X(hx + 0.068 * s), r.Y(hu + 0.005 * s), r.X(hx + 0.060 * s), r.Y(hu - 0.005 * s)); /* nose tip */
    c.quadraticCurveTo(r.X(hx + 0.052 * s), r.Y(hu - 0.012 * s), r.X(hx + 0.050 * s), r.Y(hu - 0.025 * s));
    c.quadraticCurveTo(r.X(hx + 0.035 * s), r.Y(hu - 0.055 * s), r.X(hx + 0.005 * s), r.Y(hu - 0.075 * s));
    c.quadraticCurveTo(r.X(hx - 0.04 * s), r.Y(hu - 0.08 * s), r.X(hx - 0.055 * s), r.Y(hu - 0.03 * s));
    c.quadraticCurveTo(r.X(hx - 0.058 * s), r.Y(hu + 0.04 * s), r.X(hx - 0.052 * s), r.Y(hu + 0.10 * s));
    c.closePath(); c.fillStyle = SKIN; c.fill();
    c.strokeStyle = INK; c.lineWidth = r.W(0.005); c.stroke();
    /* hair: swept back over the crown, sideburn into beard */
    c.beginPath();
    c.moveTo(r.X(hx - 0.058 * s), r.Y(hu + 0.02));
    c.quadraticCurveTo(r.X(hx - 0.062 * s), r.Y(hu + 0.12 * s), r.X(hx - 0.005 * s), r.Y(hu + 0.122 * s));
    c.quadraticCurveTo(r.X(hx + 0.045 * s), r.Y(hu + 0.115 * s), r.X(hx + 0.058 * s), r.Y(hu + 0.055 * s));
    c.quadraticCurveTo(r.X(hx + 0.045 * s), r.Y(hu + 0.085 * s), r.X(hx + 0.005 * s), r.Y(hu + 0.07 * s));
    c.quadraticCurveTo(r.X(hx - 0.035 * s), r.Y(hu + 0.055 * s), r.X(hx - 0.05 * s), r.Y(hu + 0.03 * s));
    c.closePath(); c.fillStyle = HAIR; c.fill();
    /* beard along jaw */
    c.beginPath();
    c.moveTo(r.X(hx - 0.052 * s), r.Y(hu - 0.005));
    c.quadraticCurveTo(r.X(hx - 0.048 * s), r.Y(hu - 0.065 * s), r.X(hx - 0.005 * s), r.Y(hu - 0.078 * s));
    c.quadraticCurveTo(r.X(hx + 0.038 * s), r.Y(hu - 0.062 * s), r.X(hx + 0.050 * s), r.Y(hu - 0.018 * s));
    c.quadraticCurveTo(r.X(hx + 0.028 * s), r.Y(hu - 0.032 * s), r.X(hx), r.Y(hu - 0.036 * s));
    c.quadraticCurveTo(r.X(hx - 0.032 * s), r.Y(hu - 0.028 * s), r.X(hx - 0.052 * s), r.Y(hu - 0.005));
    c.closePath(); c.fillStyle = HAIR; c.fill();
    /* ear, brow, eye — ear small and set back so it never reads as a
       second eye at zoom (QA: the first pass drew a tall oval up front) */
    r.ellipse(hx - 0.022 * s, hu + 0.005, 0.009 * s, 0.014 * s, SKIN_D, 0.003);
    r.limb(hx + 0.028 * s, hu + 0.032, hx + 0.052 * s, hu + 0.030, 0.006, HAIR);
    if (!blink) {
      r.ellipse(hx + 0.036 * s, hu + 0.015, 0.008 * s, 0.006 * s, "#F5EFE3", 0.002);
      r.disc(hx + 0.040 * s, hu + 0.015, 0.0035 * s, "#241c14");
      c.strokeStyle = INK; c.lineWidth = r.W(0.0025);
      c.beginPath(); c.moveTo(r.X(hx + 0.028 * s), r.Y(hu + 0.021)); c.lineTo(r.X(hx + 0.046 * s), r.Y(hu + 0.021)); c.stroke();
    }
    /* mouth + chin: the profile needs a mouth, or the beard reads as a mask */
    c.strokeStyle = "#5a2e22"; c.lineWidth = r.W(0.0035);
    c.beginPath(); c.moveTo(r.X(hx + 0.038 * s), r.Y(hu - 0.030)); c.lineTo(r.X(hx + 0.050 * s), r.Y(hu - 0.030)); c.stroke();
  }

  function drawHeadBack(r, hx, hu, s) {
    var c = r.c;
    r.ellipse(hx, hu, 0.066 * s, 0.08 * s, HAIR, 0.006);
    /* hair texture lines */
    c.strokeStyle = "#3a352f"; c.lineWidth = r.W(0.003);
    for (var i = -2; i <= 2; i++) {
      c.beginPath(); c.moveTo(r.X(hx + i * 0.02 * s), r.Y(hu + 0.07 * s));
      c.quadraticCurveTo(r.X(hx + i * 0.022 * s), r.Y(hu), r.X(hx + i * 0.018 * s), r.Y(hu - 0.05 * s)); c.stroke();
    }
    /* hood resting on shoulders */
    r.poly([[-0.075, hu - 0.14 + 0.745], [0.075, hu - 0.14 + 0.745], [0.06, hu - 0.10 + 0.745], [-0.06, hu - 0.10 + 0.745]], HOOD, 0.005);
  }

  /* --- torso --- */
  function drawTorsoFront(r, bob, lean, breathe) {
    var c = r.c;
    var sh = P.shoulder + bob, hem = P.hem + bob * 0.4;
    /* hood behind neck */
    r.poly([[-0.075, 0.76], [0.075, 0.76], [0.055, 0.70], [-0.055, 0.70]], HOOD, 0.005);
    /* jacket body: shoulders wide, waist gently tapered, hem slightly flared */
    c.beginPath();
    c.moveTo(r.X(-0.152), r.Y(sh));
    c.quadraticCurveTo(r.X(-0.158), r.Y(0.62), r.X(-0.132), r.Y(hem));
    c.lineTo(r.X(0.132), r.Y(hem));
    c.quadraticCurveTo(r.X(0.158), r.Y(0.62), r.X(0.152), r.Y(sh));
    c.quadraticCurveTo(r.X(0.08), r.Y(sh + 0.02), r.X(0.045), r.Y(sh + 0.005));
    c.lineTo(r.X(-0.045), r.Y(sh + 0.005));
    c.quadraticCurveTo(r.X(-0.08), r.Y(sh + 0.02), r.X(-0.152), r.Y(sh));
    c.closePath(); c.fillStyle = JACKET; c.fill();
    c.strokeStyle = INK; c.lineWidth = r.W(0.006); c.stroke();
    /* side shading: soft darker panels at the jacket edges */
    c.fillStyle = "rgba(0,0,0,0.18)";
    c.beginPath();
    c.moveTo(r.X(-0.152), r.Y(sh));
    c.quadraticCurveTo(r.X(-0.158), r.Y(0.62), r.X(-0.132), r.Y(hem));
    c.lineTo(r.X(-0.105), r.Y(hem));
    c.quadraticCurveTo(r.X(-0.125), r.Y(0.62), r.X(-0.12), r.Y(sh + 0.01));
    c.closePath(); c.fill();
    c.beginPath();
    c.moveTo(r.X(0.152), r.Y(sh));
    c.quadraticCurveTo(r.X(0.158), r.Y(0.62), r.X(0.132), r.Y(hem));
    c.lineTo(r.X(0.105), r.Y(hem));
    c.quadraticCurveTo(r.X(0.125), r.Y(0.62), r.X(0.12), r.Y(sh + 0.01));
    c.closePath(); c.fill();
    /* grey tee at the collar */
    c.beginPath();
    c.moveTo(r.X(-0.045), r.Y(sh + 0.005));
    c.lineTo(r.X(0.045), r.Y(sh + 0.005));
    c.lineTo(r.X(0.038), r.Y(0.60));
    c.lineTo(r.X(-0.038), r.Y(0.60));
    c.closePath(); c.fillStyle = TEE; c.fill();
    /* zipper */
    c.strokeStyle = "#9AA0A6"; c.lineWidth = r.W(0.004);
    c.beginPath(); c.moveTo(r.X(0), r.Y(sh + 0.005)); c.lineTo(r.X(0), r.Y(hem)); c.stroke();
    /* chest pockets + zips: the turnaround has horizontal zip pockets on
       the chest and vertical zips at the sides — draw them, not bare lines */
    c.strokeStyle = JACKET_D; c.lineWidth = r.W(0.004);
    c.beginPath(); c.moveTo(r.X(-0.115), r.Y(0.66)); c.lineTo(r.X(-0.06), r.Y(0.66)); c.stroke();
    c.beginPath(); c.moveTo(r.X(0.06), r.Y(0.66)); c.lineTo(r.X(0.115), r.Y(0.66)); c.stroke();
    c.strokeStyle = "#9AA0A6"; c.lineWidth = r.W(0.003);
    c.beginPath(); c.moveTo(r.X(-0.088), r.Y(0.66)); c.lineTo(r.X(-0.088), r.Y(0.668)); c.stroke();
    c.beginPath(); c.moveTo(r.X(0.088), r.Y(0.66)); c.lineTo(r.X(0.088), r.Y(0.668)); c.stroke();
    /* vertical side zips */
    c.beginPath(); c.moveTo(r.X(-0.108), r.Y(0.55)); c.lineTo(r.X(-0.112), r.Y(0.62)); c.stroke();
    c.beginPath(); c.moveTo(r.X(0.108), r.Y(0.55)); c.lineTo(r.X(0.112), r.Y(0.62)); c.stroke();
    /* leather sheen: soft diagonal highlights so the jacket is not a flat slab */
    c.strokeStyle = "rgba(255,255,255,0.10)"; c.lineWidth = r.W(0.006);
    c.beginPath(); c.moveTo(r.X(-0.10), r.Y(0.70)); c.quadraticCurveTo(r.X(-0.07), r.Y(0.60), r.X(-0.05), r.Y(0.52)); c.stroke();
    c.beginPath(); c.moveTo(r.X(0.10), r.Y(0.70)); c.quadraticCurveTo(r.X(0.07), r.Y(0.60), r.X(0.05), r.Y(0.52)); c.stroke();
    /* hem band */
    c.strokeStyle = JACKET_D; c.lineWidth = r.W(0.003);
    c.beginPath(); c.moveTo(r.X(-0.132), r.Y(hem + 0.012)); c.lineTo(r.X(0.132), r.Y(hem + 0.012)); c.stroke();
    /* drawstrings */
    c.strokeStyle = "#C9C9C4"; c.lineWidth = r.W(0.003);
    c.beginPath(); c.moveTo(r.X(-0.05), r.Y(0.735)); c.lineTo(r.X(-0.055), r.Y(0.68)); c.stroke();
    c.beginPath(); c.moveTo(r.X(0.05), r.Y(0.735)); c.lineTo(r.X(0.055), r.Y(0.68)); c.stroke();
    /* breathing: chest highlight shifts with breathe */
    if (breathe) {
      c.fillStyle = "rgba(255,255,255,0.05)";
      c.beginPath(); c.ellipse(r.X(0), r.Y(0.66), r.W(0.09), r.W(0.05), 0, 0, Math.PI * 2); c.fill();
    }
    void lean;
  }

  function drawTorsoSide(r, bob, lean) {
    var c = r.c;
    var sh = P.shoulder + bob, hem = P.hem + bob * 0.4;
    /* hood behind neck */
    r.poly([[-0.075, 0.76], [-0.02, 0.76], [-0.03, 0.70], [-0.07, 0.70]], HOOD, 0.005);
    /* jacket profile: chest forward (+x), back at -x */
    c.beginPath();
    c.moveTo(r.X(-0.085), r.Y(sh));
    c.quadraticCurveTo(r.X(-0.10), r.Y(0.62), r.X(-0.085), r.Y(hem));
    c.lineTo(r.X(0.075), r.Y(hem));
    c.quadraticCurveTo(r.X(0.095), r.Y(0.60), r.X(0.085), r.Y(sh));
    c.quadraticCurveTo(r.X(0.03), r.Y(sh + 0.02), r.X(-0.02), r.Y(sh + 0.01));
    c.quadraticCurveTo(r.X(-0.06), r.Y(sh + 0.015), r.X(-0.085), r.Y(sh));
    c.closePath(); c.fillStyle = JACKET; c.fill();
    c.strokeStyle = INK; c.lineWidth = r.W(0.006); c.stroke();
    /* tee sliver at collar */
    c.beginPath();
    c.moveTo(r.X(0.01), r.Y(sh + 0.008)); c.lineTo(r.X(0.055), r.Y(sh + 0.005));
    c.lineTo(r.X(0.05), r.Y(0.64)); c.lineTo(r.X(0.015), r.Y(0.64)); c.closePath();
    c.fillStyle = TEE; c.fill();
    /* zipper + pocket */
    c.strokeStyle = "#9AA0A6"; c.lineWidth = r.W(0.004);
    c.beginPath(); c.moveTo(r.X(0.055), r.Y(sh)); c.lineTo(r.X(0.06), r.Y(hem)); c.stroke();
    c.strokeStyle = JACKET_D; c.lineWidth = r.W(0.004);
    c.beginPath(); c.moveTo(r.X(-0.05), r.Y(0.66)); c.lineTo(r.X(0.01), r.Y(0.66)); c.stroke();
    /* lean: shift head forward slightly is handled by caller */
    void lean;
  }

  function drawTorsoBack(r, bob) {
    var c = r.c;
    var sh = P.shoulder + bob, hem = P.hem + bob * 0.4;
    c.beginPath();
    c.moveTo(r.X(-0.155), r.Y(sh));
    c.quadraticCurveTo(r.X(-0.16), r.Y(0.60), r.X(-0.145), r.Y(hem));
    c.lineTo(r.X(0.145), r.Y(hem));
    c.quadraticCurveTo(r.X(0.16), r.Y(0.60), r.X(0.155), r.Y(sh));
    c.quadraticCurveTo(r.X(0.06), r.Y(sh + 0.025), r.X(-0.06), r.Y(sh + 0.025));
    c.closePath(); c.fillStyle = JACKET; c.fill();
    c.strokeStyle = INK; c.lineWidth = r.W(0.006); c.stroke();
    /* hood */
    c.beginPath();
    c.moveTo(r.X(-0.075), r.Y(sh + 0.02));
    c.quadraticCurveTo(r.X(-0.08), r.Y(sh + 0.09), r.X(0), r.Y(sh + 0.10));
    c.quadraticCurveTo(r.X(0.08), r.Y(sh + 0.09), r.X(0.075), r.Y(sh + 0.02));
    c.closePath(); c.fillStyle = HOOD; c.fill(); c.stroke();
    /* centre seam + shoulder seams */
    c.strokeStyle = JACKET_D; c.lineWidth = r.W(0.003);
    c.beginPath(); c.moveTo(r.X(0), r.Y(sh + 0.05)); c.lineTo(r.X(0), r.Y(hem)); c.stroke();
  }

  /* --- legs: two-segment, angles from straight-down, + = forward --- */
  function legPoints(hipX, hipU, hipA, kneeA) {
    var kx = hipX + Math.sin(hipA) * P.thigh;
    var ku = hipU - Math.cos(hipA) * P.thigh;
    var sa = hipA - kneeA;
    var ax = kx + Math.sin(sa) * P.shin;
    var au = ku - Math.cos(sa) * P.shin;
    return { knee: [kx, ku], ankle: [ax, au] };
  }
  function drawShoeFront(r, ax, au, s) {
    /* sneaker, front view: rounded toe box, white midsole, laces, toe cap —
       the first pass was a plain dark ellipse (QA: "white-rectangle shoes"). */
    var c = r.c;
    c.beginPath();
    c.moveTo(r.X(ax - 0.030 * s), r.Y(au + 0.012));
    c.lineTo(r.X(ax - 0.032 * s), r.Y(au - 0.008));
    c.quadraticCurveTo(r.X(ax - 0.030 * s), r.Y(au - 0.020), r.X(ax), r.Y(au - 0.020));
    c.quadraticCurveTo(r.X(ax + 0.030 * s), r.Y(au - 0.020), r.X(ax + 0.032 * s), r.Y(au - 0.008));
    c.lineTo(r.X(ax + 0.030 * s), r.Y(au + 0.012));
    c.closePath(); c.fillStyle = SHOE; c.fill();
    c.strokeStyle = INK; c.lineWidth = r.W(0.004); c.stroke();
    /* white midsole + dark outsole line */
    c.fillStyle = SOLE; c.fillRect(r.X(ax - 0.031 * s), r.Y(au + 0.006), r.W(0.062 * s), r.W(0.007));
    c.strokeStyle = SHOE_D; c.lineWidth = r.W(0.002);
    c.beginPath(); c.moveTo(r.X(ax - 0.031 * s), r.Y(au + 0.012)); c.lineTo(r.X(ax + 0.031 * s), r.Y(au + 0.012)); c.stroke();
    /* laces: three short bars across the vamp */
    c.strokeStyle = LACE; c.lineWidth = r.W(0.003);
    for (var i = 0; i < 3; i++) {
      var ly = au - 0.016 + i * 0.006;
      c.beginPath(); c.moveTo(r.X(ax - 0.013 * s), r.Y(ly)); c.lineTo(r.X(ax + 0.013 * s), r.Y(ly)); c.stroke();
    }
    /* toe cap seam */
    c.strokeStyle = SHOE_D; c.lineWidth = r.W(0.0025);
    c.beginPath(); c.moveTo(r.X(ax - 0.026 * s), r.Y(au + 0.002));
    c.quadraticCurveTo(r.X(ax), r.Y(au - 0.004), r.X(ax + 0.026 * s), r.Y(au + 0.002)); c.stroke();
  }
  function drawShoeSide(r, ax, au, toe, s) {
    var c = r.c;
    c.beginPath();
    c.moveTo(r.X(ax - 0.035 * s * toe), r.Y(au + 0.012));
    c.lineTo(r.X(ax + 0.045 * s * toe), r.Y(au + 0.012));
    c.quadraticCurveTo(r.X(ax + 0.055 * s * toe), r.Y(au + 0.005), r.X(ax + 0.045 * s * toe), r.Y(au - 0.012));
    c.lineTo(r.X(ax - 0.02 * s * toe), r.Y(au - 0.015));
    c.quadraticCurveTo(r.X(ax - 0.038 * s * toe), r.Y(au - 0.005), r.X(ax - 0.035 * s * toe), r.Y(au + 0.012));
    c.closePath(); c.fillStyle = SHOE; c.fill();
    c.strokeStyle = INK; c.lineWidth = r.W(0.004); c.stroke();
    /* sole + laces */
    c.fillStyle = SOLE; c.fillRect(r.X(Math.min(ax - 0.035 * s * toe, ax + 0.045 * s * toe)), r.Y(au + 0.008), r.W(0.08 * s), r.W(0.007));
    c.strokeStyle = LACE; c.lineWidth = r.W(0.003);
    for (var i = 0; i < 3; i++) {
      c.beginPath(); c.moveTo(r.X(ax + (0.005 + i * 0.012) * s * toe), r.Y(au - 0.004));
      c.lineTo(r.X(ax + (0.008 + i * 0.012) * s * toe), r.Y(au - 0.012)); c.stroke();
    }
  }

  function drawLegsFront(r, pose, bob) {
    /* pose: {hipL, kneeL, hipR, kneeR} angles in the picture plane (small) */
    var hipU = P.hip + bob;
    [["L", -1], ["R", 1]].forEach(function (side) {
      var sgn = side[1];
      var hipA = pose["hip" + side[0]] || 0, kneeA = pose["knee" + side[0]] || 0.05;
      var hipX = sgn * 0.055;
      var pts = legPoints(hipX, hipU, hipA * 0.6, kneeA);
      r.limb(hipX, hipU, pts.knee[0], pts.knee[1], 0.052, CARGO);
      r.limb(pts.knee[0], pts.knee[1], pts.ankle[0], pts.ankle[1], 0.042, CARGO);
      /* cargo pocket flap */
      r.poly([[hipX - 0.028 * sgn + 0.0, hipU - 0.06], [hipX + 0.028 * sgn, hipU - 0.06], [hipX + 0.026 * sgn, hipU - 0.11], [hipX - 0.026 * sgn, hipU - 0.11]], CARGO_D, 0.003);
      drawShoeFront(r, pts.ankle[0], Math.max(0.012, pts.ankle[1]), 1);
    });
  }

  function drawLegsSide(r, pose, bob, toeDir) {
    var hipU = P.hip + bob;
    /* far leg first (darker), then near leg */
    [["far", CARGO_D], ["near", CARGO]].forEach(function (cfg) {
      var key = cfg[0] === "far" ? "F" : "N";
      var hipA = pose["hip" + key] || 0, kneeA = pose["knee" + key] || 0.05;
      var hipX = (cfg[0] === "far" ? -0.018 : 0.012) * toeDir;
      var pts = legPoints(hipX, hipU, hipA, kneeA);
      r.limb(hipX, hipU, pts.knee[0], pts.knee[1], 0.05, cfg[1]);
      r.limb(pts.knee[0], pts.knee[1], pts.ankle[0], pts.ankle[1], 0.04, cfg[1]);
      /* cargo pocket on near leg */
      if (cfg[0] === "near") {
        r.poly([[pts.knee[0] - 0.028, (hipU + pts.knee[1]) / 2 + 0.03], [pts.knee[0] + 0.028, (hipU + pts.knee[1]) / 2 + 0.03], [pts.knee[0] + 0.026, (hipU + pts.knee[1]) / 2 - 0.02], [pts.knee[0] - 0.026, (hipU + pts.knee[1]) / 2 - 0.02]], CARGO_D, 0.003);
      }
      drawShoeSide(r, pts.ankle[0], Math.max(0.012, pts.ankle[1]), toeDir, 1);
    });
  }

  /* --- arms: shoulder/elbow angles; front view uses x-offsets --- */
  function drawArmsFront(r, pose, bob) {
    var shU = P.shoulder + bob;
    [["L", -1], ["R", 1]].forEach(function (side) {
      var sgn = side[1], k = side[0];
      var a = pose["arm" + k] || {};
      var shX = sgn * 0.138, elX = shX - sgn * 0.018 + (a.elX || 0), elU = shU - (a.elU || 0.14);
      var wrX = elX - sgn * 0.008 + (a.wrX || 0), wrU = elU - (a.wrU || 0.13);
      /* shoulder cap so the sleeve joins the jacket */
      r.disc(shX, shU + 0.005, 0.032, JACKET, true);
      r.limb(shX, shU, elX, elU, 0.046, JACKET);
      r.limb(elX, elU, wrX, wrU, 0.038, JACKET);
      r.disc(wrX, wrU - 0.01, 0.02, SKIN, true);
    });
  }
  function drawArmsSide(r, pose, bob, toeDir) {
    var shU = P.shoulder + bob;
    /* far arm (darker, slightly behind), then near arm */
    [["far", JACKET_D], ["near", JACKET]].forEach(function (cfg) {
      var k = cfg[0] === "far" ? "F" : "N";
      var a = pose["arm" + k] || {};
      var shX = (cfg[0] === "far" ? -0.045 : 0.045) * toeDir;
      var shA = a.sh || 0, elA = a.el || 0.15;
      var elX = shX + Math.sin(shA) * P.upperArm * toeDir;
      var elU = shU - Math.cos(shA) * P.upperArm;
      var wrA = shA - elA;
      var wrX = elX + Math.sin(wrA) * P.forearm * toeDir;
      var wrU = elU - Math.cos(wrA) * P.forearm;
      r.limb(shX, shU, elX, elU, 0.042, cfg[1]);
      r.limb(elX, elU, wrX, wrU, 0.035, cfg[1]);
      r.disc(wrX, wrU - 0.008, 0.019, SKIN, true);
    });
  }

  /* --- walk cycle: phase p in [0,1); one cycle = 2 steps.
     Phase is advanced by DISTANCE travelled (game passes distance),
     so the planted foot does not slide. --- */
  function walkPose(p, amp) {
    amp = amp == null ? 1 : amp;
    var A = 0.5 * amp, K = 1.05 * amp;
    function leg(q) {
      var hip = A * Math.sin(2 * Math.PI * q);
      var knee;
      if (q < 0.5) knee = K * Math.pow(Math.sin(Math.PI * q / 0.5), 1.1);
      else knee = 0.06 + 0.25 * Math.pow(Math.sin(Math.PI * (q - 0.5) / 0.5), 2) * 0.4;
      return { hip: hip, knee: knee };
    }
    var L = leg(p), R = leg((p + 0.5) % 1);
    var bob = -0.012 * Math.cos(4 * Math.PI * p);
    return {
      hipF: L.hip, kneeF: L.knee, hipN: R.hip, kneeN: R.knee,
      armF: { sh: -0.45 * R.hip, el: 0.25 }, armN: { sh: -0.45 * L.hip, el: 0.25 },
      bob: bob, lean: 0.06
    };
  }
  function walkPoseFront(p) {
    var s = Math.sin(2 * Math.PI * p);
    return {
      hipL: 0.10 * s, kneeL: 0.25 * Math.max(0, s), hipR: -0.10 * s, kneeR: 0.25 * Math.max(0, -s),
      armL: { elX: 0.02 * s, elU: 0.14, wrX: 0.03 * s, wrU: 0.13 },
      armR: { elX: -0.02 * s, elU: 0.14, wrX: -0.03 * s, wrU: 0.13 },
      bob: -0.010 * Math.cos(4 * Math.PI * p), sway: 0.018 * s, lean: 0.03
    };
  }

  /* --- seated poses (explicit joints, real weight transfer) --- */
  function sitPose(kind, t) {
    /* kind: 'chair' | 'beanbag'; t = seconds for micro-motion */
    if (kind === "beanbag") {
      var breathe = Math.sin(t * 1.4) * 0.004;
      return {
        /* QA fix: seatU is hip height above the floor. A real chair seat
           sits at ~30% of standing height (standing knee 0.26); the old
           0.47 put the hips at standing hip height, so the seated figure
           was ~95% of standing height with 0.45-long shins — stilts.
           Beanbag seat is lower still (~20%). */
        seated: true, seatU: 0.20, recline: 0.42, breathe: breathe,
        hipF: 0.85, kneeF: 1.15, hipN: 0.95, kneeN: 1.05,
        armF: { sh: 0.5, el: 1.1 }, armN: { sh: 0.35, el: 1.25 },
        bob: breathe, lean: 0.42, controller: true
      };
    }
    /* chair: upright, thighs horizontal, shins vertical. seatU 0.30 =
       real chair-seat height (~standing knee height); see note above. */
    return {
      seated: true, seatU: 0.30, recline: 0.08, breathe: Math.sin(t * 1.4) * 0.003,
      hipF: 1.45, kneeF: 1.45, hipN: 1.5, kneeN: 1.4,
      armF: { sh: 0.55, el: 1.15 }, armN: { sh: 0.55, el: 1.15 },
      bob: 0, lean: 0.08
    };
  }

  /* --- main draw --- */
  /* opts: {x, y, h, view: 'front'|'side'|'back'|'three_quarter', facing: 'left'|'right',
     pose: 'idle'|'walk'|'sit-chair'|'sit-beanbag'|'type'|'read'|'reach'|'wave'|'present'|'phone'|'stretch'|'relax',
     phase, time, blink, typing (bool), page (0..1 page-turn), look (head yaw -1..1)} */
  function draw(ctx, o) {
    var H = o.h || 250;
    var mirror = (o.view === "side" && o.facing === "left") || (o.view === "three_quarter" && o.facing === "left");
    var r = new Rig(ctx, o.x, o.y, H, mirror);
    var toeDir = 1; /* side view always faces +x in rig space; mirror flips */
    var pose = o.pose || "idle";
    var p = o.phase || 0, t = o.time || 0;
    var blink = !!o.blink;
    var breathe = Math.sin(t * 1.6) * 0.006;
    var bob = breathe * 0.5;
    var lean = 0;
    var headU = P.chin + 0.08, headX = 0;

    /* ---- shadow is drawn by the game (ground contact), not here ---- */

    if (pose === "walk" && o.view === "side") {
      var w = walkPose(p);
      bob = w.bob; lean = w.lean;
      /* legs (far first) */
      drawLegsSide(r, w, bob, toeDir);
      /* torso + head */
      drawTorsoSide(r, bob, lean);
      drawArmsSide(r, w, bob, toeDir);
      drawFaceSide(r, 0.01 + lean * 0.1, headU + bob, 1, blink);
      return;
    }
    if (pose === "walk") {
      var wf = walkPoseFront(p);
      bob = wf.bob; lean = wf.lean;
      var sway = wf.sway || 0;
      ctx.save(); ctx.translate(sway * H, 0);
      drawLegsFront(r, wf, bob);
      drawTorsoFront(r, bob, lean, true);
      drawArmsFront(r, wf, bob);
      if (o.view === "back") drawHeadBack(r, 0, headU + bob, 1);
      else drawFaceFront(r, 0, headU + bob, 1, blink);
      ctx.restore();
      return;
    }
    if (pose === "sit-chair" || pose === "type" || pose === "sit-bed") {
      var sc = sitPose("chair", t);
      drawSeated(r, sc, o, "chair");
      return;
    }
    if (pose === "sit-beanbag" || pose === "relax") {
      var sb = sitPose("beanbag", t);
      drawSeated(r, sb, o, "beanbag");
      return;
    }
    if (pose === "read") {
      /* standing, book held at chest, head tilted down */
      drawLegsFront(r, { hipL: 0, kneeL: 0.05, hipR: 0, kneeR: 0.05 }, bob);
      drawTorsoFront(r, bob, 0.05, true);
      /* arms bent holding a book */
      r.limb(-0.15, P.shoulder + bob, -0.10, 0.58, 0.045, JACKET);
      r.limb(-0.10, 0.58, -0.02, 0.60, 0.038, JACKET);
      r.limb(0.15, P.shoulder + bob, 0.10, 0.58, 0.045, JACKET);
      r.limb(0.10, 0.58, 0.02, 0.60, 0.038, JACKET);
      drawBook(r, 0, 0.60, o.page || 0);
      drawFaceFront(r, 0, headU + bob - 0.008, 1, blink);
      return;
    }
    if (pose === "reach") {
      drawLegsSide(r, { hipF: 0.08, kneeF: 0.08, hipN: -0.06, kneeN: 0.1 }, bob, toeDir);
      drawTorsoSide(r, bob, 0.12);
      /* near arm extended forward/up */
      r.limb(0.045, P.shoulder + bob, 0.16, 0.82, 0.042, JACKET);
      r.limb(0.16, 0.82, 0.24, 0.86, 0.035, JACKET);
      r.disc(0.24, 0.85, 0.019, SKIN, true);
      /* far arm down */
      r.limb(-0.045, P.shoulder + bob, -0.05, 0.58, 0.042, JACKET_D);
      r.limb(-0.05, 0.58, -0.045, 0.44, 0.035, JACKET_D);
      drawFaceSide(r, 0.02, headU + bob, 1, blink);
      return;
    }
    if (pose === "wave") {
      drawLegsFront(r, { hipL: 0, kneeL: 0.05, hipR: 0, kneeR: 0.05 }, bob);
      drawTorsoFront(r, bob, 0, true);
      /* left arm down, right arm raised waving */
      r.limb(-0.15, P.shoulder + bob, -0.16, 0.58, 0.045, JACKET);
      r.limb(-0.16, 0.58, -0.155, 0.44, 0.038, JACKET);
      r.disc(-0.155, 0.43, 0.02, SKIN, true);
      var wv = Math.sin(t * 7) * 0.12;
      r.limb(0.15, P.shoulder + bob, 0.20, 0.92, 0.045, JACKET);
      r.limb(0.20, 0.92, 0.16 + wv, 1.02, 0.038, JACKET);
      r.disc(0.16 + wv, 1.01, 0.02, SKIN, true);
      drawFaceFront(r, 0, headU + bob, 1, blink);
      return;
    }
    if (pose === "present") {
      drawLegsFront(r, { hipL: 0, kneeL: 0.05, hipR: 0, kneeR: 0.05 }, bob);
      drawTorsoFront(r, bob, 0, true);
      /* both arms forward, palms up, holding a certificate/board */
      r.limb(-0.15, P.shoulder + bob, -0.08, 0.62, 0.045, JACKET);
      r.limb(-0.08, 0.62, -0.02, 0.66, 0.038, JACKET);
      r.limb(0.15, P.shoulder + bob, 0.08, 0.62, 0.045, JACKET);
      r.limb(0.08, 0.62, 0.02, 0.66, 0.038, JACKET);
      drawCertificate(r, 0, 0.66);
      drawFaceFront(r, 0, headU + bob, 1, blink);
      return;
    }
    if (pose === "phone") {
      drawLegsFront(r, { hipL: 0, kneeL: 0.05, hipR: 0, kneeR: 0.05 }, bob);
      drawTorsoFront(r, bob, 0, true);
      /* right hand holds phone to ear */
      r.limb(-0.15, P.shoulder + bob, -0.16, 0.58, 0.045, JACKET);
      r.limb(-0.16, 0.58, -0.155, 0.44, 0.038, JACKET);
      r.disc(-0.155, 0.43, 0.02, SKIN, true);
      r.limb(0.15, P.shoulder + bob, 0.13, 0.68, 0.045, JACKET);
      r.limb(0.13, 0.68, 0.075, 0.82, 0.038, JACKET);
      r.poly([[0.055, 0.80], [0.085, 0.80], [0.085, 0.88], [0.055, 0.88]], "#8a8f96", 0.003);
      r.poly([[0.060, 0.815], [0.080, 0.815], [0.080, 0.865], [0.060, 0.865]], "#232329", 0);
      drawFaceFront(r, -0.008, headU + bob, 1, blink);
      return;
    }
    if (pose === "stretch") {
      /* idle stretch: both arms up, torso arch */
      drawLegsFront(r, { hipL: 0.05, kneeL: 0.08, hipR: -0.05, kneeR: 0.08 }, bob);
      drawTorsoFront(r, bob - 0.008, -0.06, true);
      var st = Math.sin(Math.min(1, (o.stretchT || 0)) * Math.PI) * 0.05;
      r.limb(-0.15, P.shoulder + bob, -0.20, 0.95 + st, 0.045, JACKET);
      r.limb(-0.20, 0.95 + st, -0.18, 1.04 + st, 0.038, JACKET);
      r.limb(0.15, P.shoulder + bob, 0.20, 0.95 + st, 0.045, JACKET);
      r.limb(0.20, 0.95 + st, 0.18, 1.04 + st, 0.038, JACKET);
      drawFaceFront(r, 0, headU + bob + 0.01, 1, blink);
      return;
    }
    /* ---- idle (front / three-quarter / back / side standing) ---- */
    var glance = o.look || 0; /* -1..1 head turn */
    if (o.view === "side") {
      drawLegsSide(r, { hipF: 0.02, kneeF: 0.04, hipN: -0.02, kneeN: 0.04 }, bob, toeDir);
      drawTorsoSide(r, bob, 0);
      drawArmsSide(r, { armF: { sh: 0.05, el: 0.18 }, armN: { sh: 0.02, el: 0.15 } }, bob, toeDir);
      drawFaceSide(r, 0.01, headU + bob, 1, blink);
      return;
    }
    if (o.view === "back") {
      drawLegsFront(r, { hipL: 0, kneeL: 0.05, hipR: 0, kneeR: 0.05 }, bob);
      drawTorsoBack(r, bob);
      drawArmsFront(r, { armL: {}, armR: {} }, bob);
      drawHeadBack(r, 0, headU + bob, 1);
      return;
    }
    /* front / three-quarter idle: slight 3/4 shift when glancing */
    var shift = glance * 0.02;
    ctx.save();
    if (o.view === "three_quarter") ctx.translate(0.012 * H * (mirror ? -1 : 1), 0);
    drawLegsFront(r, { hipL: 0, kneeL: 0.05, hipR: 0, kneeR: 0.05 }, bob);
    drawTorsoFront(r, bob, 0, true);
    drawArmsFront(r, { armL: {}, armR: {} }, bob);
    drawFaceFront(r, shift, headU + bob, 1, blink);
    ctx.restore();
  }

  function drawBook(r, x, u, pageTurn) {
    var c = r.c;
    /* open book: two parchment pages */
    c.save();
    c.translate(r.X(x), r.Y(u));
    c.rotate(-0.06 + (pageTurn || 0) * 0.25);
    c.fillStyle = "#F5EFE3"; c.strokeStyle = INK; c.lineWidth = r.W(0.004);
    c.beginPath(); c.moveTo(0, 0); c.lineTo(-r.W(0.055), -r.W(0.012)); c.lineTo(-r.W(0.055), r.W(0.028)); c.lineTo(0, r.W(0.038)); c.closePath(); c.fill(); c.stroke();
    c.beginPath(); c.moveTo(0, 0); c.lineTo(r.W(0.055), -r.W(0.012)); c.lineTo(r.W(0.055), r.W(0.028)); c.lineTo(0, r.W(0.038)); c.closePath(); c.fill(); c.stroke();
    c.strokeStyle = "#8a6d3b"; c.lineWidth = r.W(0.002);
    for (var i = 0; i < 3; i++) {
      c.beginPath(); c.moveTo(-r.W(0.048), r.W(0.004 + i * 0.008)); c.lineTo(-r.W(0.008), r.W(0.008 + i * 0.008)); c.stroke();
      c.beginPath(); c.moveTo(r.W(0.008), r.W(0.008 + i * 0.008)); c.lineTo(r.W(0.048), r.W(0.004 + i * 0.008)); c.stroke();
    }
    c.restore();
  }

  function drawCertificate(r, x, u) {
    var c = r.c;
    c.save(); c.translate(r.X(x), r.Y(u));
    c.fillStyle = "#F5EFE3"; c.strokeStyle = INK; c.lineWidth = r.W(0.005);
    c.beginPath(); c.rect(-r.W(0.085), -r.W(0.02), r.W(0.17), r.W(0.11)); c.fill(); c.stroke();
    c.strokeStyle = "#C9A227"; c.lineWidth = r.W(0.003);
    c.beginPath(); c.rect(-r.W(0.075), -r.W(0.012), r.W(0.15), r.W(0.094)); c.stroke();
    c.fillStyle = "#2E2E33";
    c.fillRect(-r.W(0.04), -r.W(0.002), r.W(0.08), r.W(0.006));
    c.fillRect(-r.W(0.055), r.W(0.014), r.W(0.11), r.W(0.004));
    c.fillRect(-r.W(0.045), r.W(0.026), r.W(0.09), r.W(0.004));
    c.fillStyle = "#C9A227";
    c.beginPath(); c.arc(r.W(0.055), r.W(0.055), r.W(0.012), 0, Math.PI * 2); c.fill();
    c.restore();
  }

  /* --- seated drawing: hips at seat height, thighs forward, shins down --- */
  function drawSeated(r, sc, o, kind) {
    var c = r.c;
    var seatU = sc.seatU, bob = sc.bob || 0;
    var typing = o.pose === "type";
    var side = (o.view === "side");
    var recline = sc.recline || 0;
    /* legs: hip -> knee (forward, knees visible) -> ankle (down, feet forward) */
    var hipX = 0, hipU = seatU;
    var kneeX = 0.17, kneeU = seatU + (kind === "beanbag" ? 0.08 : 0.02);
    var ankX = 0.19, ankU = 0.05; /* shoe sole just above the floor line */
    if (kind === "beanbag") { kneeU = seatU + 0.12; ankX = 0.15; }
    if (side) {
      /* far leg darker, slightly back */
      r.limb(-0.02, hipU, kneeX - 0.06, kneeU, 0.058, CARGO_D);
      r.limb(kneeX - 0.06, kneeU, ankX - 0.06, ankU, 0.048, CARGO_D);
      r.disc(kneeX - 0.06, kneeU, 0.032, CARGO_D, true);
      drawShoeSide(r, ankX - 0.06, ankU, 1, 1);
      r.limb(0.01, hipU, kneeX, kneeU, 0.06, CARGO);
      r.limb(kneeX, kneeU, ankX, ankU, 0.05, CARGO);
      r.disc(kneeX, kneeU, 0.033, CARGO, true);
      drawShoeSide(r, ankX, ankU, 1, 1);
    } else {
      r.limb(-0.05, hipU, -0.11, kneeU, 0.058, CARGO);
      r.limb(-0.11, kneeU, -0.11, ankU, 0.048, CARGO);
      r.disc(-0.11, kneeU, 0.032, CARGO, true);
      drawShoeFront(r, -0.11, ankU, 1);
      r.limb(0.05, hipU, 0.11, kneeU, 0.058, CARGO);
      r.limb(0.11, kneeU, 0.11, ankU, 0.048, CARGO);
      r.disc(0.11, kneeU, 0.032, CARGO, true);
      drawShoeFront(r, 0.11, ankU, 1);
    }
    /* torso: seated, slight recline shifts the shoulders back/up */
    var shU = seatU + 0.28 + bob, shX = -recline * 0.06;
    var hemU = seatU + 0.02;
    if (side) {
      /* profile torso: narrower, chest forward toward the facing direction */
      c.beginPath();
      c.moveTo(r.X(shX - 0.07), r.Y(shU));
      c.quadraticCurveTo(r.X(shX - 0.09), r.Y(seatU + 0.14), r.X(shX - 0.07), r.Y(hemU));
      c.lineTo(r.X(shX + 0.09), r.Y(hemU));
      c.quadraticCurveTo(r.X(shX + 0.10), r.Y(seatU + 0.14), r.X(shX + 0.08), r.Y(shU));
      c.quadraticCurveTo(r.X(shX + 0.02), r.Y(shU + 0.02), r.X(shX - 0.07), r.Y(shU));
      c.closePath(); c.fillStyle = JACKET; c.fill();
      c.strokeStyle = INK; c.lineWidth = r.W(0.006); c.stroke();
      /* tee at the chest */
      c.beginPath();
      c.moveTo(r.X(shX + 0.03), r.Y(shU + 0.005)); c.lineTo(r.X(shX + 0.085), r.Y(shU + 0.005));
      c.lineTo(r.X(shX + 0.085), r.Y(seatU + 0.10)); c.lineTo(r.X(shX + 0.03), r.Y(seatU + 0.10)); c.closePath();
      c.fillStyle = TEE; c.fill();
    } else {
      c.beginPath();
      c.moveTo(r.X(shX - 0.155), r.Y(shU));
      c.quadraticCurveTo(r.X(shX - 0.16), r.Y(seatU + 0.14), r.X(shX - 0.145), r.Y(hemU));
      c.lineTo(r.X(shX + 0.145), r.Y(hemU));
      c.quadraticCurveTo(r.X(shX + 0.16), r.Y(seatU + 0.14), r.X(shX + 0.155), r.Y(shU));
      c.quadraticCurveTo(r.X(shX + 0.06), r.Y(shU + 0.02), r.X(shX - 0.06), r.Y(shU + 0.02));
      c.closePath(); c.fillStyle = JACKET; c.fill();
      c.strokeStyle = INK; c.lineWidth = r.W(0.006); c.stroke();
      /* tee + zipper */
      c.beginPath();
      c.moveTo(r.X(shX - 0.045), r.Y(shU + 0.005)); c.lineTo(r.X(shX + 0.045), r.Y(shU + 0.005));
      c.lineTo(r.X(shX + 0.038), r.Y(seatU + 0.10)); c.lineTo(r.X(shX - 0.038), r.Y(seatU + 0.10)); c.closePath();
      c.fillStyle = TEE; c.fill();
      c.strokeStyle = "#9AA0A6"; c.lineWidth = r.W(0.004);
      c.beginPath(); c.moveTo(r.X(shX), r.Y(shU)); c.lineTo(r.X(shX), r.Y(hemU)); c.stroke();
    }
    /* arms */
    if (typing) {
      /* forearms forward to the keyboard, fingers tapping */
      var tap = Math.sin((o.time || 0) * 14) * 0.004;
      r.limb(shX - 0.15, shU, shX - 0.10, seatU + 0.16, 0.045, JACKET);
      r.limb(shX - 0.10, seatU + 0.16, shX + 0.02, seatU + 0.17 + tap, 0.038, JACKET);
      r.limb(shX + 0.15, shU, shX + 0.10, seatU + 0.16, 0.045, JACKET);
      r.limb(shX + 0.10, seatU + 0.16, shX + 0.22, seatU + 0.17 - tap, 0.038, JACKET);
      /* mouse in the right hand */
      r.ellipse(shX + 0.24, seatU + 0.16, 0.02, 0.012, "#2E2E33", 0.003);
    } else if (kind === "beanbag") {
      /* right hand holds a controller, left arm rests on the bag */
      r.limb(shX - 0.15, shU, shX - 0.16, seatU + 0.12, 0.045, JACKET);
      r.limb(shX - 0.16, seatU + 0.12, shX - 0.10, seatU + 0.06, 0.038, JACKET);
      r.limb(shX + 0.15, shU, shX + 0.10, seatU + 0.14, 0.045, JACKET);
      r.limb(shX + 0.10, seatU + 0.14, shX + 0.02, seatU + 0.16, 0.038, JACKET);
      /* controller */
      c.save(); c.translate(r.X(shX + 0.02), r.Y(seatU + 0.16)); c.rotate(-0.15);
      c.fillStyle = "#232329"; c.strokeStyle = INK; c.lineWidth = r.W(0.003);
      c.beginPath(); c.rect(-r.W(0.035), -r.W(0.012), r.W(0.07), r.W(0.03)); c.fill(); c.stroke();
      c.fillStyle = "#E8B84B"; c.beginPath(); c.arc(r.W(0.018), 0, r.W(0.004), 0, Math.PI * 2); c.fill();
      c.restore();
    } else if (side) {
      /* chair idle in profile: near arm rests on the thigh, far arm darker behind it */
      r.limb(shX - 0.03, shU, shX - 0.01, seatU + 0.10, 0.042, JACKET_D);
      r.limb(shX - 0.01, seatU + 0.10, kneeX - 0.06, kneeU + 0.02, 0.036, JACKET_D);
      r.limb(shX + 0.02, shU, shX + 0.06, seatU + 0.10, 0.045, JACKET);
      r.limb(shX + 0.06, seatU + 0.10, kneeX, kneeU + 0.02, 0.038, JACKET);
      r.disc(kneeX, kneeU + 0.02, 0.019, SKIN, true);
    } else {
      /* chair idle: hands resting on thighs */
      r.limb(shX - 0.15, shU, shX - 0.12, seatU + 0.10, 0.045, JACKET);
      r.limb(shX - 0.12, seatU + 0.10, shX - 0.09, kneeU + 0.02, 0.038, JACKET);
      r.limb(shX + 0.15, shU, shX + 0.12, seatU + 0.10, 0.045, JACKET);
      r.limb(shX + 0.12, seatU + 0.10, shX + 0.09, kneeU + 0.02, 0.038, JACKET);
    }
    /* neck: short and wide, chin to collar — the head sits on the torso, never on a stalk */
    var headU = shU + 0.11 + bob;
    r.limb(shX + (side ? 0.02 : 0), shU + 0.01, shX + (side ? 0.02 : 0), headU - 0.03, 0.034, SKIN);
    /* head */
    if (side) drawFaceSide(r, shX + 0.02, headU, 1, !!o.blink);
    else drawFaceFront(r, shX, headU, 1, !!o.blink);
  }

  /* --- turnaround cut-outs for standing idle (QA gate 2026-12-05) ---
     The rig cannot match the turnaround's hand-drawn technique, so when
     the character is standing still the game draws the real cut-out PNG
     (front/side/back/three_quarter) instead. The rig takes over for walk,
     gestures and sitting, where no drawn frames exist; game.js crossfades
     between the two on pose change. Images are registered by game.js via
     setCharacterImage(); without them drawSprite returns false and the
     caller falls back to the rig. Known artifacts in the source PNGs
     (AUD-29, deferred): a faint ghost shoe under the side view, a grid
     sliver on the three-quarter view — both negligible at game scale. */
  var charImgs = {};
  var portraitImg = null;
  function setCharacterImage(view, img) { charImgs[view] = img; }
  function setPortraitSource(img) { portraitImg = img; }
  function drawSprite(ctx, o) {
    var img = charImgs[o.view];
    if (!img || !img.naturalWidth) return false;
    var aspect = img.naturalWidth / img.naturalHeight;
    var w = o.h * aspect;
    var bob = (o.bob || 0);
    ctx.save();
    if (o.alpha != null) ctx.globalAlpha = o.alpha;
    var mirror = (o.view === "side" && o.facing === "left") || (o.view === "three_quarter" && o.facing === "left");
    if (mirror) {
      ctx.translate(o.x, o.y - bob);
      ctx.scale(-1, 1);
      ctx.drawImage(img, -w / 2, -o.h, w, o.h);
    } else {
      ctx.drawImage(img, o.x - w / 2, o.y - o.h - bob, w, o.h);
    }
    ctx.restore();
    return true;
  }

  /* --- dialogue portrait: drawn bust, same rig, same face --- */
  function renderPortrait(size) {
    size = size || 240;
    var cv = document.createElement("canvas");
    cv.width = size; cv.height = size;
    var ctx = cv.getContext("2d");
    /* warm parchment backdrop disc */
    ctx.fillStyle = "#241c14"; ctx.fillRect(0, 0, size, size);
    var g = ctx.createRadialGradient(size / 2, size * 0.42, size * 0.1, size / 2, size * 0.5, size * 0.75);
    g.addColorStop(0, "#3a2c1c"); g.addColorStop(1, "#171208");
    ctx.fillStyle = g; ctx.fillRect(0, 0, size, size);
    if (portraitImg && portraitImg.naturalWidth) {
      /* QA fix: the portrait is the real turnaround front view (bust crop),
         not the rig's crude head — the dialogue box is the most-seen UI. */
      ctx.drawImage(portraitImg, 18, 0, 241, 330, -12, -8, 264, 360);
      return cv.toDataURL("image/png");
    }
    var H = size * 1.9; /* bust fills the frame */
    /* feet sit well below the frame so the head (hu 0.845) lands at
       ~0.32 of the frame height: fy = 0.32*size + 0.845*H. */
    var r = new Rig(ctx, size / 2, size * 1.925, H, false);
    /* neck (bridges chin to collar) */
    ctx.fillStyle = SKIN;
    ctx.fillRect(r.X(-0.032), r.Y(0.80), r.W(0.064), r.Y(0.70) - r.Y(0.80));
    /* shoulders + jacket */
    ctx.beginPath();
    ctx.moveTo(r.X(-0.20), r.Y(0.52));
    ctx.quadraticCurveTo(r.X(-0.21), r.Y(0.68), r.X(-0.16), r.Y(0.72));
    ctx.lineTo(r.X(0.16), r.Y(0.72));
    ctx.quadraticCurveTo(r.X(0.21), r.Y(0.68), r.X(0.20), r.Y(0.52));
    ctx.quadraticCurveTo(r.X(0.07), r.Y(0.55), r.X(-0.07), r.Y(0.55));
    ctx.closePath(); ctx.fillStyle = JACKET; ctx.fill();
    ctx.strokeStyle = INK; ctx.lineWidth = r.W(0.006); ctx.stroke();
    ctx.beginPath();
    ctx.moveTo(r.X(-0.05), r.Y(0.55)); ctx.lineTo(r.X(0.05), r.Y(0.55));
    ctx.lineTo(r.X(0.04), r.Y(0.66)); ctx.lineTo(r.X(-0.04), r.Y(0.66)); ctx.closePath();
    ctx.fillStyle = TEE; ctx.fill();
    drawFaceFront(r, 0, 0.845, 1.05, false);
    return cv.toDataURL("image/png");
  }

  /* --- model sheet: grid of views + poses for visual verification --- */
  function renderSheet(ctx, W, Hh) {
    ctx.fillStyle = "#1A1410"; ctx.fillRect(0, 0, W, Hh);
    var cells = [
      ["Front idle", { view: "front", pose: "idle", time: 1 }],
      ["Three-quarter", { view: "three_quarter", pose: "idle", time: 1 }],
      ["Side idle", { view: "side", pose: "idle", time: 1 }],
      ["Back", { view: "back", pose: "idle", time: 1 }],
      ["Walk 0.00", { view: "side", pose: "walk", phase: 0 }],
      ["Walk 0.25", { view: "side", pose: "walk", phase: 0.25 }],
      ["Walk 0.50", { view: "side", pose: "walk", phase: 0.5 }],
      ["Walk 0.75", { view: "side", pose: "walk", phase: 0.75 }],
      ["Walk front", { view: "front", pose: "walk", phase: 0.25 }],
      ["Sit chair", { view: "front", pose: "sit-chair", time: 1 }],
      ["Type", { view: "front", pose: "type", time: 1.3 }],
      ["Sit beanbag", { view: "front", pose: "sit-beanbag", time: 1 }],
      ["Read", { view: "front", pose: "read", time: 1 }],
      ["Wave", { view: "front", pose: "wave", time: 1.2 }],
      ["Present", { view: "front", pose: "present", time: 1 }],
      ["Phone", { view: "front", pose: "phone", time: 1 }]
    ];
    var cols = 8, rows = 2, cw = W / cols, ch = Hh / rows;
    cells.forEach(function (cell, i) {
      var cx = (i % cols) * cw, cy = Math.floor(i / cols) * ch;
      ctx.strokeStyle = "#3a2c1c"; ctx.lineWidth = 1;
      ctx.strokeRect(cx + 0.5, cy + 0.5, cw - 1, ch - 1);
      ctx.fillStyle = "#E8B84B"; ctx.font = "13px Georgia, serif";
      ctx.fillText(cell[0], cx + 8, cy + 18);
      var h = ch * 0.78;
      draw(ctx, Object.assign({ x: cx + cw / 2, y: cy + ch * 0.92, h: h }, cell[1]));
    });
  }

  // Segment endpoints stay in the coordinate system of the inked turnaround.
  // Only the along-bone axis changes length, preserving sleeve and trouser width.
  function drawArticulated(ctx, atlas, o) {
    var view = o.view === "back" ? "back" : o.view === "front" ? "front" : "three_quarter";
    var parts = window.RakatParts[view], j = parts.joints;
    var mirror = o.facing === "left" ? -1 : 1;
    var walk = o.walk, sit = o.sit, phase = o.phase * 2 * Math.PI;
    var side = view === "three_quarter", t = o.time, pose = o.pose;
    var breath = Math.sin(t * 1.7) * (o.still ? 0 : 2);
    var pelvisY = sit * (pose === "sit-beanbag" || pose === "relax" ? 222 : 178);
    var pelvisX = side ? -sit * 115 : 0;
    var torsoX = pelvisX + (pose === "type" ? 18 : pose === "relax" ? -12 : 0) * sit;
    var body = [j.axis + pelvisX, 400 + pelvisY];
    var top = [j.axis + torsoX, 150 + pelvisY + breath];
    function bone(name, a, b) {
      var p = parts[name], dx = b[0]-a[0], dy = b[1]-a[1];
      ctx.save(); ctx.translate(a[0], a[1]);
      ctx.rotate(Math.atan2(dy,dx));
      ctx.scale(Math.hypot(dx,dy)/Math.hypot(p[8],p[9]), 1);
      ctx.rotate(-Math.atan2(p[9],p[8]));
      ctx.drawImage(atlas,p[0],p[1],p[2],p[3],p[4],p[5],p[6],p[7]);
      ctx.restore();
    }
    function blend(a,b,k) { return [lerp(a[0],b[0],k),lerp(a[1],b[1],k)]; }
    function elbow(a,b,l1,l2,bend) {
      var dx=b[0]-a[0],dy=b[1]-a[1],d=Math.max(1,Math.hypot(dx,dy));
      var along=clamp((d*d+l1*l1-l2*l2)/(2*d),0,l1);
      var out=Math.sqrt(Math.max(0,l1*l1-along*along))*bend;
      return [a[0]+(dx*along-dy*out)/d,a[1]+(dy*along+dx*out)/d];
    }
    function leg(i) {
      var hip=j.hips[i], knee=j.knees[i], ankle=j.ankles[i], toe=j.toes[i];
      var p=(o.phase+i*.5)%1;
      // During stance, the foot travels backward by one world step as the hips advance.
      var stride=(p<.5 ? .5-p*2 : -.5+(p-.5)*2)*o.stride;
      var lift=p>.5 ? Math.sin((p-.5)*Math.PI*2)*48*walk : 0;
      var h=[hip[0]+pelvisX,hip[1]+pelvisY];
      var a=[ankle[0]+(side?stride*walk:0)+sit*(side?36:(i?25:-25)),ankle[1]-lift];
      var k=[knee[0]+(side?stride*.5*walk+lift*.8:10*Math.sin(phase+i*Math.PI)*walk),knee[1]-lift*.7];
      k=blend(k,[h[0]+(side?140:(i?50:-50)),h[1]+32],sit);
      bone("thigh"+i,h,k);bone("shin"+i,k,a);
      bone("shoe"+i,a,[a[0]+toe[0]-ankle[0],a[1]+toe[1]-ankle[1]-lift*.15]);
    }
    var palms=[];
    function arm(i) {
      var sh=j.shoulders[i],el=j.elbows[i],hand=j.hands[i];
      var s=[sh[0]+torsoX,sh[1]+pelvisY+breath], swing=Math.sin(phase+i*Math.PI)*walk;
      var rest=[hand[0]+torsoX+(side?88:19)*swing,hand[1]+pelvisY-16*Math.abs(swing)];
      var e=[el[0]+torsoX+swing*39,el[1]+pelvisY], target=rest;
      var axis=j.axis+torsoX, level=pelvisY+breath, move=o.gesture;
      if (sit) {
        target=blend(rest,[axis+(side?105:(i?82:-82)),level+391],sit);
      }
      if (pose==="type") {
        var mouse=i===0 && Math.sin(t*1.35)>.42;
        target=[axis+(mouse?236:198)+i*19,level+217+(mouse?Math.sin(t*4)*4:Math.sin(t*8+i*2)*7)];
      } else if (pose==="read" || pose==="present") target=[axis+61+(i?64:-57),level+270+i*14];
      else if (pose==="phone" && !i) target=[axis+49,level+195];
      else if (["write","reach","switch","handle"].includes(pose) && !i)
        target=[axis+(pose==="write"?146+Math.sin(t*4)*13:162),level+(pose==="write"?125+Math.sin(t*6)*9:pose==="switch"?232:187)];
      else if (pose==="wave" && !i) target=[axis+118+Math.sin(t*9)*29,level+67];
      else if (pose==="stretch") target=[axis+(i?115:-115),level+45];
      var weight=Math.max(sit,move);
      var palm=blend(rest,target,weight);
      var bent=elbow(s,palm,121,141,i===0?1:-1);
      e=blend(e,bent,weight);
      bone("arm"+i+"Upper",s,e);bone("arm"+i+"Lower",e,palm);
      palms[i]=palm;
    }
    ctx.save();ctx.translate(o.x,o.y);ctx.scale(mirror*o.h/784,o.h/784);
    ctx.translate(-j.axis,-(view==="back"?782:788));
    leg(1);leg(0);arm(1);bone("body",body,top);
    // Briefly compress only the eye strip, preserving the original brows and beard.
    if(o.blink && view!=="back") {
      var eye=parts.body, ey=view==="front"?72:69;
      var ex=view==="front"?125:125, ew=view==="front"?52:48;
      var rx=eye[4]+j.axis, ry=eye[5]+400;
      var u=eye[0]+(ex-rx)*eye[2]/eye[6], v=eye[1]+(ey-ry)*eye[3]/eye[7];
      ctx.drawImage(atlas,u,v-4,ew*eye[2]/eye[6],3,ex+torsoX,ey+pelvisY+breath-2,ew,7);
    }
    arm(0);
    var palm=palms[0], prop=new Rig(ctx,palm[0],palm[1],800,false);
    if(o.gesture>.46 && pose==="present") drawCertificate(prop,.074,.013);
    if(o.gesture>.46 && pose==="read") {
      ctx.save();ctx.translate(palm[0],palm[1]);ctx.scale(.2+.8*o.gesture,1);
      drawBook(new Rig(ctx,0,0,800,false),.052,.018,Math.max(0,Math.sin(t*2.2)));
      ctx.restore();
    }
    if(o.gesture>.55 && pose==="phone") {
      ctx.fillStyle="#211e24";ctx.fillRect(palm[0]-12,palm[1]-35,25,42);
      ctx.fillStyle="#89a8af";ctx.fillRect(palm[0]-9,palm[1]-31,19,30);
    }
    if(o.gesture>.55 && pose==="write") {
      ctx.strokeStyle="#353147";ctx.lineWidth=5;ctx.beginPath();ctx.moveTo(palm[0],palm[1]);ctx.lineTo(palm[0]+19,palm[1]-11);ctx.stroke();
    }
    ctx.restore();
  }

  window.RakatRig = {
    drawArticulated: drawArticulated,
    draw: draw,
    drawSprite: drawSprite,
    setCharacterImage: setCharacterImage,
    setPortraitSource: setPortraitSource,
    renderPortrait: renderPortrait,
    renderSheet: renderSheet,
    walkPose: walkPose,
    palette: { skin: SKIN, hair: HAIR, jacket: JACKET, tee: TEE, cargo: CARGO, shoe: SHOE }
  };
})();
