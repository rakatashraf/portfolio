/* game.js — engine for MY WORLD (remaster).
   Vanilla canvas 2D + DOM overlays (CONTRACT.md: no engine, no CDN).
   Remaster changes vs the 2D build:
   - Character is the Rakat Rig (js/character.js): procedural 2D skeletal
     animation — real walk cycles, sitting, typing, reading — not the four
     static views + bob/tilt. Character height 250 px (69% of the 360 px
     painted door; scale sheet in docs/screenshots-remaster/).
   - Grounding: foot-anchor + grid A* navmesh over the walkable floor,
     obstacle rects/polygon for bed/desk/chair/table/beanbag/wardrobe,
     depth scale by floor y, foreground masks (desk/beanbag/bed) from the
     room image itself, contact shadows.
   - Camera: smooth 2D shots (follow, monitor zoom, panel zoom, portrait
     zoom) with easing; reduced-motion alternative (no zoom/drift).
   - Input: click/tap-to-move, arrow keys + WASD, Places menu, 1–7
     hotspot keys; focus trap + return in modals; aria-live dialogue;
     prefers-reduced-motion honoured on first load.
   - Idle FSM: glance, stretch, phone-check, desk-work, bed-read,
     window-look — interruptible, never blocking.
   - Quick Tour (60 s) + skippable intro + content index (Tour panel).
   - Alive room: window light drift, monitor flicker, fairy-light
     twinkle, lamp breathing, dust motes, camera drift.
   - Audio: generative ambient bed (original Web Audio, no files),
     varied footsteps, sit/stand/type/page/door/monitor cues, volume
     slider + mute that persists.
   Follows develop-web-game (small deltas, render_game_to_text +
   advanceTime, Playwright verification). */
(function () {
  "use strict";

  /* --- Geometry: stage 1280x720 landscape, 720x1280 portrait; scene is
     the room drawn 1699x720; camera pans and zooms. Measurements from
     room.jpg pixels (scene = image x 0.8296): door slab x 1327–1493,
     y 185–545 (360 px), whiteboard x 1141–1286 y ~145–415, beanbag
     x 1330–1550 y 540–700, coffee table x 870–1230 y 590–720,
     desk x 780–1110. --- */
  var LAND_W = 1280, LAND_H = 720, PORT_W = 720, PORT_H = 1280;
  var STAGE_W = 1280, STAGE_H = 720;
  var SCENE_W = 1699, SCENE_H = 720;
  var CHAR_H = 250; /* 69% of the 360 px door; old 290 was 81% */
  var WALK_SPEED = 140; /* scene px per second */
  var WALK_SPEED_Y = 95;
  var STRIDE = 55; /* scene px per step; walk phase advances by distance */
  var SAVE_KEY = "rakatworld-save-v1";
  var SPAWN = { x: 870, y: 685 }; /* QA: open rug between the bed foot and
    the coffee table. The old spawn (1300, 660) stood ON the painted
    beanbag (its left edge is scene x ~1286). */

  function clamp(v, a, b) { return Math.max(a, Math.min(b, v)); }
  function lerp(a, b, t) { return a + (b - a) * t; }
  function sstep(t) { t = clamp(t, 0, 1); return t * t * (3 - 2 * t); }

  var canvas, ctx;
  var images = {}; /* room only; the character is the Rig */
  var loaded = 0, total = 0;
  var mode = "loading"; /* loading | intro | room | os | panel | tour */
  var rafId = null;
  var lastT = 0;
  var time = 0;
  var introT = 0;
  var portrait = false;

  var player = {
    x: SPAWN.x, y: SPAWN.y, facing: "front", view: "front",
    moving: false, path: null, pathI: 0, onArrive: null,
    walkPhase: 0, lastStep: 0,
    pose: "idle", poseT: 0, poseFrom: null, poseBlend: 1,
    blinkT: 0, blinkUntil: 0, glanceT: 0, glanceUntil: 0,
    idleT: 0, behavior: null, behaviorT: 0, behaviorStep: 0,
    sitSpot: null, look: 0
  };
  var camera = { x: 419, y: 360, zoom: 1, targetX: 419, targetY: 360, targetZoom: 1, shot: null };
  var keys = {};
  var visited = {};
  var tourDone = false;
  var settings = { sound: true, textSpeed: "normal", reduceMotion: false, volume: 0.8, music: true };
  var content = null;
  var tour = { active: false, step: 0, stepT: 0, timer: null };
  var lastInvoker = null;

  var motes = [];
  for (var i = 0; i < 24; i++) {
    motes.push({
      x: 100 + Math.random() * 1500, y: 120 + Math.random() * 500,
      r: 0.8 + Math.random() * 1.8, speed: 4 + Math.random() * 8,
      phase: Math.random() * Math.PI * 2, alpha: 0.05 + Math.random() * 0.09
    });
  }
  var fairyLights = [];
  for (var i = 0; i < 26; i++) {
    fairyLights.push({ x: 180 + i * 52 + Math.random() * 20, y: 52 + Math.random() * 26, phase: Math.random() * Math.PI * 2, speed: 0.7 + Math.random() * 1.6 });
  }

  /* --- Hotspots (scene coords, measured from room.jpg). approach = feet
     position the pathfinder targets; pose = the pose played on arrival. --- */
  var HOTSPOTS = [
    { id: "bed", label: "Bed — About me", rect: [280, 430, 890, 650], approach: { x: 500, y: 668 }, node: "bed", pose: "sit-bed" },
    { id: "posters", label: "Posters — Research interests", rect: [300, 240, 660, 410], approach: { x: 400, y: 668 }, node: "posters", pose: "look" },
    { id: "journal", label: "Bookshelf — My journal", rect: [650, 180, 800, 470], approach: { x: 700, y: 668 }, node: "journal", pose: "reach" },
    { id: "computer", label: "Computer — Discover my projects", rect: [780, 300, 1110, 480], approach: { x: 815, y: 648 }, node: "computer", pose: "sit-chair" },
    { id: "whiteboard", label: "Whiteboard — Explore my goals", rect: [1141, 175, 1286, 420], approach: { x: 1250, y: 645 }, node: "whiteboard", pose: "reach" },
    { id: "beanbag", label: "Beanbag — Take a break", rect: [1330, 540, 1520, 705], approach: { x: 1370, y: 700 }, node: "beanbag", pose: "sit-beanbag" },
    { id: "door", label: "Door — Say goodbye", rect: [1327, 185, 1493, 550], approach: { x: 1505, y: 650 }, node: "door", pose: "back" }
  ];
  /* Ambient objects: small dialogue beats, not tour stops. */
  var AMBIENT = [
    { id: "window", label: "Window — Night over Rajshahi", rect: [800, 230, 1080, 360], node: "window" },
    { id: "lamp", label: "Moon lamp", rect: [620, 420, 720, 500], node: "lamp" },
    { id: "sign", label: "Build · Innovate · Lead", rect: [380, 130, 580, 250], node: "sign" },
    { id: "books", label: "Books — Data Science, Product Management…", rect: [990, 600, 1180, 710], node: "books" },
    { id: "plant", label: "Plant", rect: [220, 380, 310, 630], node: "plant" },
    { id: "fan", label: "Ceiling fan", rect: [780, 0, 1000, 110], node: "fan" }
  ];
  var PANEL_TO_HOTSPOT = { os: "computer", journal: "journal", whiteboard: "whiteboard", posters: "posters", phone: "door" };

  /* --- Navmesh: grid A* over the walkable floor. Cell 10 px.
     Obstacles are feet-plane rects + one bed polygon (the bed is a
     parallelogram in perspective). Verified connected by a Node test
     (see 2d/docs/TEST-REPORT-REMASTER.md): every approach point is
     reachable from every other. --- */
  var NAV = { minX: 140, maxX: 1520, minY: 545, maxY: 705, cell: 10 };
  var OBSTACLES = [
    { type: "poly", pts: [[270, 480], [700, 450], [860, 560], [860, 630], [270, 645]] }, /* bed */
    { type: "rect", r: [620, 440, 720, 560] },   /* nightstand */
    { type: "rect", r: [820, 550, 880, 595] },   /* chair base (painted to ~920; trimmed so the bed-foot passage stays open) */
    { type: "rect", r: [1030, 480, 1110, 580] }, /* desk pedestal */
    { type: "rect", r: [1100, 475, 1320, 560] }, /* low cabinet */
    { type: "rect", r: [900, 595, 1225, 720] },  /* coffee table (painted from ~870; trimmed so the passage stays open) */
    { type: "rect", r: [1345, 555, 1495, 695] }, /* beanbag */
    { type: "rect", r: [230, 500, 300, 620] },   /* floor plant */
    { type: "rect", r: [60, 470, 180, 650] },    /* laundry basket */
    { type: "rect", r: [0, 0, 100, 660] },       /* left closet */
    { type: "rect", r: [1520, 0, 1699, 660] }    /* right wardrobe */
  ];
  var navGrid = null, navCols = 0, navRows = 0;
  function pointInPoly(x, y, pts) {
    var inside = false;
    for (var i = 0, j = pts.length - 1; i < pts.length; j = i++) {
      var xi = pts[i][0], yi = pts[i][1], xj = pts[j][0], yj = pts[j][1];
      if (((yi > y) !== (yj > y)) && (x < (xj - xi) * (y - yi) / (yj - yi) + xi)) inside = !inside;
    }
    return inside;
  }
  function buildNav() {
    navCols = Math.ceil((NAV.maxX - NAV.minX) / NAV.cell);
    navRows = Math.ceil((NAV.maxY - NAV.minY) / NAV.cell);
    navGrid = new Uint8Array(navCols * navRows);
    for (var r = 0; r < navRows; r++) {
      for (var c = 0; c < navCols; c++) {
        var x = NAV.minX + c * NAV.cell + NAV.cell / 2;
        var y = NAV.minY + r * NAV.cell + NAV.cell / 2;
        var blocked = false;
        for (var i = 0; i < OBSTACLES.length; i++) {
          var o = OBSTACLES[i];
          if (o.type === "rect") {
            if (x >= o.r[0] && x <= o.r[2] && y >= o.r[1] && y <= o.r[3]) { blocked = true; break; }
          } else if (pointInPoly(x, y, o.pts)) { blocked = true; break; }
        }
        navGrid[r * navCols + c] = blocked ? 1 : 0;
      }
    }
  }
  function navCell(x, y) {
    var c = Math.floor((x - NAV.minX) / NAV.cell), r = Math.floor((y - NAV.minY) / NAV.cell);
    if (c < 0 || r < 0 || c >= navCols || r >= navRows) return -1;
    return r * navCols + c;
  }
  function navWalkable(x, y) {
    var idx = navCell(x, y);
    return idx >= 0 && navGrid[idx] === 0;
  }
  function nearestWalkable(x, y) {
    if (navWalkable(x, y)) return { x: x, y: y };
    for (var rad = NAV.cell; rad <= 220; rad += NAV.cell) {
      for (var a = 0; a < 16; a++) {
        var nx = x + Math.cos(a / 16 * Math.PI * 2) * rad;
        var ny = y + Math.sin(a / 16 * Math.PI * 2) * rad * 0.6;
        if (navWalkable(nx, ny)) return { x: nx, y: ny };
      }
    }
    return { x: SPAWN.x, y: SPAWN.y };
  }
  /* A* (8-direction, no corner cutting) + line-of-sight smoothing. */
  function findPath(x0, y0, x1, y1) {
    var start = nearestWalkable(x0, y0), goal = nearestWalkable(x1, y1);
    var sc = Math.floor((start.x - NAV.minX) / NAV.cell), sr = Math.floor((start.y - NAV.minY) / NAV.cell);
    var gc = Math.floor((goal.x - NAV.minX) / NAV.cell), gr = Math.floor((goal.y - NAV.minY) / NAV.cell);
    function key(c, r) { return r * navCols + c; }
    function h(c, r) { var dx = gc - c, dy = gr - r; return Math.sqrt(dx * dx + dy * dy); }
    var open = [{ c: sc, r: sr, g: 0, f: h(sc, sr), parent: null }];
    var best = {}, closed = {};
    best[key(sc, sr)] = 0;
    var goalNode = null, guard = 0;
    while (open.length && guard++ < 4000) {
      var bi = 0;
      for (var i = 1; i < open.length; i++) if (open[i].f < open[bi].f) bi = i;
      var n = open.splice(bi, 1)[0];
      var nk = key(n.c, n.r);
      if (closed[nk]) continue;
      closed[nk] = true;
      if (n.c === gc && n.r === gr) { goalNode = n; break; }
      for (var dc = -1; dc <= 1; dc++) {
        for (var dr = -1; dr <= 1; dr++) {
          if (!dc && !dr) continue;
          var nc = n.c + dc, nr = n.r + dr;
          if (nc < 0 || nr < 0 || nc >= navCols || nr >= navRows) continue;
          if (navGrid[key(nc, nr)]) continue;
          if (dc && dr && (navGrid[key(n.c + dc, n.r)] || navGrid[key(n.c, n.r + dr)])) continue;
          var ng = n.g + (dc && dr ? 1.414 : 1);
          var kk = key(nc, nr);
          if (best[kk] != null && best[kk] <= ng) continue;
          best[kk] = ng;
          open.push({ c: nc, r: nr, g: ng, f: ng + h(nc, nr), parent: n });
        }
      }
    }
    if (!goalNode) return [goal];
    var cells = [];
    for (var nd = goalNode; nd; nd = nd.parent) cells.unshift(nd);
    var pts = cells.map(function (nd) {
      return { x: NAV.minX + nd.c * NAV.cell + NAV.cell / 2, y: NAV.minY + nd.r * NAV.cell + NAV.cell / 2 };
    });
    pts[0] = { x: start.x, y: start.y };
    pts[pts.length - 1] = { x: goal.x, y: goal.y };
    /* smooth: drop waypoints with a clear line of sight */
    function los(a, b) {
      var dx = b.x - a.x, dy = b.y - a.y, d = Math.sqrt(dx * dx + dy * dy);
      var steps = Math.ceil(d / 5);
      for (var s = 1; s < steps; s++) {
        if (!navWalkable(a.x + dx * s / steps, a.y + dy * s / steps)) return false;
      }
      return true;
    }
    var smooth = [pts[0]], si = 0;
    while (si < pts.length - 1) {
      var sj = pts.length - 1;
      while (sj > si + 1 && !los(pts[si], pts[sj])) sj--;
      smooth.push(pts[sj]);
      si = sj;
    }
    return smooth;
  }

  /* --- Audio: synthesized Web Audio only, no files. Master gain +
     generative ambient bed (original, no licence needed). --- */
  var audioCtx = null, masterGain = null, musicGain = null, musicOn = false, musicTimer = null;
  var CHORDS = [[220.0, 261.6, 329.6, 392.0], [174.6, 220.0, 261.6, 349.2], [196.0, 246.9, 293.7, 392.0], [164.8, 196.0, 246.9, 329.6]];
  var PENTA = [220.0, 261.6, 293.7, 329.6, 392.0, 440.0, 523.3];
  function ensureAudio() {
    if (!audioCtx) {
      try {
        audioCtx = new (window.AudioContext || window.webkitAudioContext)();
        masterGain = audioCtx.createGain();
        masterGain.gain.value = settings.sound ? settings.volume : 0;
        masterGain.connect(audioCtx.destination);
        musicGain = audioCtx.createGain();
        musicGain.gain.value = 0.5;
        musicGain.connect(masterGain);
      } catch (e) { audioCtx = null; }
    }
    if (audioCtx && audioCtx.state === "suspended") audioCtx.resume();
    return audioCtx;
  }
  function applyVolume() {
    if (masterGain) masterGain.gain.value = settings.sound ? settings.volume : 0;
  }
  function playCue(name) {
    if (!settings.sound) return;
    var ac = ensureAudio();
    if (!ac) return;
    var t = ac.currentTime;
    function tone(type, f0, f1, dur, gain, delay, dest) {
      var o = ac.createOscillator(), g = ac.createGain();
      o.type = type;
      o.frequency.setValueAtTime(f0, t + (delay || 0));
      if (f1 && f1 !== f0) o.frequency.exponentialRampToValueAtTime(Math.max(20, f1), t + (delay || 0) + dur);
      g.gain.setValueAtTime(0, t + (delay || 0));
      g.gain.linearRampToValueAtTime(gain, t + (delay || 0) + 0.01);
      g.gain.exponentialRampToValueAtTime(0.0001, t + (delay || 0) + dur);
      o.connect(g); g.connect(dest || masterGain);
      o.start(t + (delay || 0));
      o.stop(t + (delay || 0) + dur + 0.05);
    }
    function noise(dur, gain, freq, delay) {
      var len = Math.floor(ac.sampleRate * dur);
      var buf = ac.createBuffer(1, len, ac.sampleRate);
      var d = buf.getChannelData(0);
      for (var i = 0; i < len; i++) d[i] = (Math.random() * 2 - 1) * (1 - i / len);
      var src = ac.createBufferSource(); src.buffer = buf;
      var f = ac.createBiquadFilter(); f.type = "bandpass"; f.frequency.value = freq; f.Q.value = 1.2;
      var g = ac.createGain(); g.gain.value = gain;
      src.connect(f); f.connect(g); g.connect(masterGain);
      src.start(t + (delay || 0));
    }
    if (name === "click") tone("square", 880, 660, 0.06, 0.05);
    else if (name === "footstep") {
      var f = 105 + Math.random() * 35;
      if (Math.random() < 0.5) tone("sine", f, f * 0.6, 0.09, 0.08);
      else { tone("triangle", f * 1.2, f * 0.7, 0.07, 0.05); noise(0.05, 0.02, 400); }
    } else if (name === "page") { tone("triangle", 300, 180, 0.12, 0.07); noise(0.09, 0.03, 1800, 0.02); }
    else if (name === "chime") { tone("sine", 880, 880, 0.15, 0.08); tone("sine", 1320, 1320, 0.3, 0.06, 0.12); }
    else if (name === "farewell") { tone("sine", 660, 660, 0.2, 0.07); tone("sine", 990, 990, 0.35, 0.06, 0.18); }
    else if (name === "sit") { tone("sine", 140, 70, 0.14, 0.09); noise(0.08, 0.03, 300); }
    else if (name === "stand") { tone("sine", 90, 150, 0.12, 0.07); }
    else if (name === "type") { tone("square", 1200 + Math.random() * 500, 900, 0.03, 0.025); }
    else if (name === "monitor") { tone("sine", 440, 880, 0.18, 0.06); tone("sine", 660, 1320, 0.22, 0.04, 0.08); }
    else if (name === "door") { tone("sine", 180, 90, 0.5, 0.05); noise(0.4, 0.015, 500, 0.05); }
    else if (name === "marker") { noise(0.25, 0.035, 2400); }
    else if (name === "book") { tone("triangle", 320, 200, 0.14, 0.07); noise(0.1, 0.025, 1500, 0.03); }
  }
  function startMusic() {
    if (musicOn || !settings.music || !settings.sound) return;
    var ac = ensureAudio();
    if (!ac) return;
    musicOn = true;
    var chordI = 0;
    function pad() {
      if (!musicOn) return;
      var ch = CHORDS[chordI % CHORDS.length]; chordI++;
      var t = ac.currentTime;
      ch.forEach(function (f, i) {
        var o = ac.createOscillator(), g = ac.createGain(), fl = ac.createBiquadFilter();
        o.type = i < 2 ? "triangle" : "sine";
        o.frequency.value = f * (i === 3 ? 0.5 : 1);
        o.detune.value = (Math.random() - 0.5) * 6;
        fl.type = "lowpass"; fl.frequency.value = 900;
        g.gain.setValueAtTime(0, t);
        g.gain.linearRampToValueAtTime(0.028, t + 2.5);
        g.gain.linearRampToValueAtTime(0.0, t + 8.5);
        o.connect(fl); fl.connect(g); g.connect(musicGain);
        o.start(t); o.stop(t + 8.6);
      });
      musicTimer = setTimeout(pad, 7000);
    }
    pad();
    (function pluck() {
      if (!musicOn) return;
      var ac2 = audioCtx;
      if (ac2 && settings.music && settings.sound) {
        var f = PENTA[Math.floor(Math.random() * PENTA.length)];
        var t = ac2.currentTime;
        var o = ac2.createOscillator(), g = ac2.createGain();
        o.type = "sine"; o.frequency.value = f * 2;
        g.gain.setValueAtTime(0, t);
        g.gain.linearRampToValueAtTime(0.035, t + 0.02);
        g.gain.exponentialRampToValueAtTime(0.0001, t + 1.6);
        o.connect(g); g.connect(musicGain);
        o.start(t); o.stop(t + 1.7);
      }
      setTimeout(pluck, 4000 + Math.random() * 5000);
    })();
  }
  function stopMusic() {
    musicOn = false;
    if (musicTimer) { clearTimeout(musicTimer); musicTimer = null; }
  }
  function roomTone() {
    if (!settings.sound) return;
    var ac = ensureAudio();
    if (!ac || roomTone.started) return;
    roomTone.started = true;
    var o = ac.createOscillator(), g = ac.createGain(), lfo = ac.createOscillator(), lg = ac.createGain();
    o.type = "sine"; o.frequency.value = 55;
    g.gain.value = 0.015;
    lfo.type = "sine"; lfo.frequency.value = 0.07;
    lg.gain.value = 0.008;
    lfo.connect(lg); lg.connect(g.gain);
    o.connect(g); g.connect(masterGain);
    o.start(); lfo.start();
  }

  /* --- Save / load --- */
  function save() {
    try {
      localStorage.setItem(SAVE_KEY, JSON.stringify({
        version: 1, visited: visited, playerX: Math.round(player.x), playerY: Math.round(player.y),
        tourDone: tourDone, settings: settings
      }));
    } catch (e) {}
  }
  function load() {
    try {
      var s = JSON.parse(localStorage.getItem(SAVE_KEY) || "null");
      if (!s) return null;
      visited = s.visited || {};
      tourDone = !!s.tourDone;
      settings = Object.assign({ sound: true, textSpeed: "normal", reduceMotion: false, volume: 0.8, music: true }, s.settings || {});
      if (s.playerX) player.x = s.playerX;
      if (s.playerY) player.y = s.playerY;
      if (!navWalkable(player.x, player.y)) { var p = nearestWalkable(player.x, player.y); player.x = p.x; player.y = p.y; }
      /* QA: saves made at the old spawn / beanbag approach (1300,660) /
         (1425,700) restore the character standing ON the painted beanbag
         (bag spans scene x ~1286–1448, y ~552–693). Step onto open floor. */
      if (player.x >= 1286 && player.x <= 1500 && player.y >= 640) { player.x = SPAWN.x; player.y = SPAWN.y; }
      return s;
    } catch (e) { return null; }
  }

  /* --- Asset loading: room + character cut-outs (QA hybrid) --- */
  function refreshPortrait() {
    try {
      if (window.RakatRig) {
        var el = document.getElementById("dialogue-portrait");
        if (el) el.src = window.RakatRig.renderPortrait(240);
      }
    } catch (e) {}
  }
  function loadAssets(onDone) {
    total = 1; loaded = 0;
    var bar = document.getElementById("loading-bar-fill");
    var label = document.getElementById("loading-label");
    /* Character cut-outs load in parallel and are optional: if a PNG
       fails, the rig draws instead (drawSprite returns false), so a
       missing cut-out never blocks entering the room. */
    ["front", "side", "back", "three_quarter"].forEach(function (v) {
      var cimg = new Image();
      cimg.onload = function () {
        images["char_" + v] = cimg;
        if (window.RakatRig) {
          window.RakatRig.setCharacterImage(v, cimg);
          if (v === "front") { window.RakatRig.setPortraitSource(cimg); refreshPortrait(); }
        }
      };
      cimg.onerror = function () {};
      cimg.src = "assets/character/" + v + ".png";
    });
    var img = new Image();
    img.onload = function () {
      images.room = img; loaded = 1;
      if (bar) bar.style.width = "100%";
      if (label) label.textContent = "The room is ready.";
      onDone(true);
    };
    img.onerror = function () {
      showLoadError();
      if (label) label.textContent = "The room image didn't load.";
      onDone(false);
    };
    img.src = "assets/room.jpg";
  }
  function showLoadError() {
    var err = document.getElementById("loading-error");
    if (err) err.classList.remove("hidden");
    var enter = document.getElementById("enter-room");
    if (enter) enter.disabled = true;
    var retry = document.getElementById("loading-retry");
    if (retry) retry.classList.remove("hidden");
  }

  /* --- Stage scaling: visualViewport, clamped; portrait switches the
     logical stage to 720x1280 with a zoomed camera (AUD-04/05). --- */
  var rotateDismissed = false;
  function fitStage() {
    var stage = document.getElementById("stage");
    var vw = (window.visualViewport && window.visualViewport.width) || window.innerWidth;
    var vh = (window.visualViewport && window.visualViewport.height) || window.innerHeight;
    var wasPortrait = portrait;
    portrait = vh > vw;
    if (portrait) { STAGE_W = PORT_W; STAGE_H = PORT_H; } else { STAGE_W = LAND_W; STAGE_H = LAND_H; }
    if (canvas && (canvas.width !== STAGE_W || canvas.height !== STAGE_H)) {
      canvas.width = STAGE_W; canvas.height = STAGE_H;
    }
    stage.classList.toggle("portrait", portrait);
    /* The rotate tip is persistent in portrait until dismissed (AUD-04):
       it was previously never shown — nothing ever removed its hidden class. */
    var rb = document.getElementById("rotate-banner");
    if (rb) rb.classList.toggle("hidden", !(portrait && !rotateDismissed));
    stage.style.width = STAGE_W + "px";
    stage.style.height = STAGE_H + "px";
    var scale = Math.min(vw / STAGE_W, vh / STAGE_H);
    /* never let the stage box leave the viewport (AUD-05) */
    var sw = STAGE_W * scale, sh = STAGE_H * scale;
    if (sw > vw || sh > vh) scale = Math.min(vw / STAGE_W, vh / STAGE_H);
    stage.style.transform = "translate(-50%, -50%) scale(" + scale + ")";
    if (wasPortrait !== portrait) {
      camera.targetZoom = portrait ? 1.6 : 1;
      if (settings.reduceMotion) camera.zoom = camera.targetZoom;
    }
    if (window.visualViewport) {
      window.visualViewport.addEventListener("resize", fitStage);
    }
  }
  function depthScale(y) {
    return 0.92 + clamp((y - NAV.minY) / (NAV.maxY - NAV.minY), 0, 1) * 0.16;
  }

  /* --- Poses --- */
  function setPose(pose, opts) {
    opts = opts || {};
    if (player.pose === pose && !opts.force) return;
    player.poseFrom = player.pose;
    player.pose = pose;
    player.poseBlend = 0;
    player.poseT = 0;
    if (opts.spot) player.sitSpot = opts.spot;
  }
  function poseName() {
    if (player.pose === "sit-bed") return "sit-chair";
    if (player.pose === "look") return "idle";
    return player.pose;
  }

  /* --- Movement --- */
  function walkToPoint(x, y, onArrive) {
    cancelBehavior();
    player.sitSpot = null;
    if (player.pose !== "idle" && player.pose !== "walk") setPose("idle");
    var p = nearestWalkable(x, y);
    var path = findPath(player.x, player.y, p.x, p.y);
    player.path = path; player.pathI = 0;
    player.moving = true;
    player.onArrive = onArrive || null;
  }
  function walkTo(sceneX, onArrive) {
    walkToPoint(sceneX, player.y, onArrive);
  }
  function stopWalking() {
    player.moving = false;
    player.path = null;
    player.onArrive = null;
  }
  function arrive() {
    player.moving = false;
    player.path = null;
    var cb = player.onArrive;
    player.onArrive = null;
    if (cb) cb();
  }

  /* --- Camera shots --- */
  function cameraShot(x, y, zoom, dur) {
    if (settings.reduceMotion) {
      camera.targetX = x; camera.targetY = y; camera.targetZoom = zoom;
      camera.x = x; camera.y = y; camera.zoom = zoom;
      return;
    }
    camera.shot = { x: x, y: y, zoom: zoom, t: 0, dur: dur || 0.6 };
  }
  function cameraFollow() {
    camera.shot = null;
    camera.holdY = null; /* release any held vertical framing (computer zoom) */
    camera.holdX = null; /* release the held horizontal framing too */
    camera.targetZoom = portrait ? 1.6 : 1;
    camera.targetY = 360;
  }

  /* --- Update --- */
  function update(dt) {
    time += dt;
    player.idleT += dt;
    /* blink */
    if (time > player.blinkT) {
      player.blinkUntil = time + 0.12;
      player.blinkT = time + 2.5 + Math.random() * 3.5;
    }
    /* pose blend */
    if (player.poseBlend < 1) player.poseBlend = Math.min(1, player.poseBlend + dt / 0.25);
    player.poseT += dt;

    /* keyboard movement (hold to walk; 2D within the navmesh) */
    var kx = 0, ky = 0;
    if (!inputLocked() && mode === "room") {
      if (keys.ArrowLeft || keys.KeyA) kx -= 1;
      if (keys.ArrowRight || keys.KeyD) kx += 1;
      if (keys.ArrowUp || keys.KeyW) ky -= 1;
      if (keys.ArrowDown || keys.KeyS) ky += 1;
    }
    if (kx || ky) {
      cancelBehavior();
      if (player.pose !== "idle" && player.pose !== "walk") setPose("idle");
      var nx = player.x + kx * WALK_SPEED * dt;
      var ny = player.y + ky * WALK_SPEED_Y * dt;
      var moved = 0;
      if (navWalkable(nx, player.y)) { moved += Math.abs(nx - player.x); player.x = nx; }
      if (navWalkable(player.x, ny)) { moved += Math.abs(ny - player.y) * 0.6; player.y = ny; }
      if (moved > 0) {
        player.moving = true;
        player.idleT = 0;
        if (kx > 0) { player.facing = "right"; player.view = "side"; }
        else if (kx < 0) { player.facing = "left"; player.view = "side"; }
        else if (ky < 0) { player.facing = "back"; player.view = "back"; }
        else { player.facing = "front"; player.view = "front"; }
        stepPhase(moved);
      } else {
        player.moving = false;
      }
      player.path = null;
      player.onArrive = null;
    } else if (player.moving && player.path) {
      /* path following */
      var target = player.path[player.pathI];
      if (!target) { arrive(); }
      else {
        var dx = target.x - player.x, dy = target.y - player.y;
        var d = Math.sqrt(dx * dx + dy * dy);
        var sp = WALK_SPEED * dt;
        if (d <= sp) {
          player.x = target.x; player.y = target.y;
          player.pathI++;
          if (player.pathI >= player.path.length) arrive();
        } else {
          var step = sp / d;
          var ox = player.x, oy = player.y;
          player.x += dx * step; player.y += dy * step;
          var movedDist = Math.sqrt(Math.pow(player.x - ox, 2) + Math.pow(player.y - oy, 2));
          stepPhase(movedDist);
          if (Math.abs(dx) > Math.abs(dy) * 1.5) {
            player.facing = dx > 0 ? "right" : "left";
            player.view = "side";
          } else if (dy < -Math.abs(dx) * 0.8) {
            player.facing = "back"; player.view = "back";
          } else if (dy > Math.abs(dx) * 0.8) {
            player.facing = "front"; player.view = "front";
          }
        }
      }
    } else if (player.moving && !player.path) {
      player.moving = false;
    }

    /* QA: a finished walk must settle back to idle — arrive() never reset
       the pose, so after any plain walk (floor click, keyboard release,
       the bed/beanbag walk-off) the figure froze mid-stride in the walk
       pose forever and the idle cut-out never appeared. */
    if (!player.moving && player.pose === "walk") setPose("idle");

    /* idle life (FSM-lite): only when truly idle in the room */
    if (!player.moving && mode === "room" && !inputLocked() && !tour.active) {
      if (player.pose === "idle") {
        if (time > player.glanceT) {
          player.glanceUntil = time + 2;
          player.glanceT = time + 11 + Math.random() * 6;
        }
        player.view = (time < player.glanceUntil) ? "three_quarter" : (player.facing === "back" ? "back" : "front");
        if (player.idleT > 25 && !settings.reduceMotion) startIdleBehavior();
      }
    }

    /* idle behavior sequencer */
    if (player.behavior) runBehavior(dt);

    /* camera */
    var vw = STAGE_W / camera.zoom, vh = STAGE_H / camera.zoom;
    var cx, cy;
    if (camera.shot) {
      var s = camera.shot;
      s.t += dt;
      var k = sstep(s.t / s.dur);
      camera.x = lerp(camera.x, s.x, k);
      camera.y = lerp(camera.y, s.y, k);
      camera.zoom = lerp(camera.zoom, s.zoom, k);
      if (s.t >= s.dur) { camera.x = s.x; camera.y = s.y; camera.zoom = s.zoom; camera.shot = null; }
    } else {
      var tx = clamp(player.x - STAGE_W / camera.zoom / 2 + 0, 0, Math.max(0, SCENE_W - STAGE_W / camera.zoom));
      if (portrait) tx = clamp(player.x - vw / 2, 0, SCENE_W - vw);
      else tx = clamp(player.x - STAGE_W / camera.zoom / 2, 0, Math.max(0, SCENE_W - STAGE_W / camera.zoom)); /* zoom-aware: the old zoom-1 formula (STAGE_W/2) dragged the view to x=220 at zoom 2, pushing the monitor off-screen right */
      /* QA: holdX pins the computer zoom's left edge at 700. Without it the
         follow branch eased the shot from 700 to 540 (player-centred) during
         the computer dialogue, clipping the whiteboard/HUD at the right edge
         and shifting the seated character off the chair. */
      if (camera.holdX != null && !portrait) tx = camera.holdX;
      camera.targetX = tx;
      camera.targetY = (camera.holdY != null ? camera.holdY : 360);
      var follow = settings.reduceMotion ? 1 : Math.min(1, dt * 4);
      camera.x += (camera.targetX - camera.x) * follow;
      camera.y += (camera.targetY - camera.y) * follow;
      camera.zoom += (camera.targetZoom - camera.zoom) * Math.min(1, dt * 3);
      /* idle drift */
      if (!settings.reduceMotion && !player.moving && mode === "room") {
        camera.x += Math.sin(time * 0.11) * 0.35 * dt * 10 * 0.1;
      }
    }
    void cx; void cy; void vw; void vh;

    /* dust motes */
    if (!settings.reduceMotion) {
      motes.forEach(function (m) {
        m.y -= m.speed * dt * 0.3;
        m.x += Math.sin(time * 0.4 + m.phase) * 6 * dt;
        if (m.y < 100) { m.y = 640; m.x = 100 + Math.random() * 1500; }
      });
    }
    /* tour steps */
    if (tour.active) runTour(dt);
    /* intro */
    if (mode === "intro") {
      introT += dt;
      if (introT > 2.1) {
        mode = "room";
        var sk = document.getElementById("skip-intro");
        if (sk) sk.classList.add("hidden");
        startDialogue("welcome");
      }
    }
  }
  function stepPhase(dist) {
    var prev = Math.floor(player.walkPhase * 2);
    player.walkPhase += dist / (STRIDE * 2);
    if (Math.floor(player.walkPhase * 2) !== prev) playCue("footstep");
    player.pose = "walk";
  }

  /* --- Idle behaviors --- */
  var BEHAVIORS = ["stretch", "phone", "desk", "bedread", "window"];
  function startIdleBehavior() {
    var b = BEHAVIORS[Math.floor(Math.random() * BEHAVIORS.length)];
    player.behavior = b;
    player.behaviorT = 0;
    player.behaviorStep = 0;
    player.idleT = 0;
  }
  function cancelBehavior() {
    if (!player.behavior) return;
    player.behavior = null;
    if (player.pose !== "idle" && player.pose !== "walk") {
      setPose("idle");
      if (player.sitSpot) { player.sitSpot = null; cameraFollow(); }
    }
  }
  function runBehavior(dt) {
    player.behaviorT += dt;
    var b = player.behavior, t = player.behaviorT;
    if (b === "stretch" || b === "phone") {
      if (player.behaviorStep === 0) {
        setPose(b === "stretch" ? "stretch" : "phone");
        player.behaviorStep = 1;
      } else if (t > (b === "stretch" ? 3 : 4.5)) {
        setPose("idle"); player.behavior = null;
      }
    } else if (b === "desk") {
      if (player.behaviorStep === 0) {
        player.behaviorStep = 1;
        walkToPoint(860, 648, function () {
          setPose("sit-chair", { spot: "computer" });
          playCue("sit");
          player.behaviorStep = 2;
          player.behaviorT = 0;
        });
      } else if (player.behaviorStep === 2) {
        setPose("type");
        if (Math.random() < dt * 2) playCue("type");
        if (t > 14) {
          setPose("idle"); playCue("stand");
          player.behaviorStep = 3;
          walkToPoint(SPAWN.x, SPAWN.y, function () { player.behavior = null; });
        }
      }
    } else if (b === "bedread") {
      if (player.behaviorStep === 0) {
        player.behaviorStep = 1;
        walkToPoint(500, 668, function () {
          setPose("sit-bed", { spot: "bed" });
          playCue("sit");
          player.behaviorStep = 2;
          player.behaviorT = 0;
        });
      } else if (player.behaviorStep === 2) {
        setPose("read");
        if (t > 12) {
          setPose("idle"); playCue("stand");
          player.behavior = null;
        }
      }
    } else if (b === "window") {
      if (player.behaviorStep === 0) {
        player.behaviorStep = 1;
        walkToPoint(950, 585, function () {
          player.facing = "back"; player.view = "back";
          player.behaviorStep = 2;
          player.behaviorT = 0;
        });
      } else if (player.behaviorStep === 2 && t > 5) {
        player.facing = "front"; player.view = "front";
        player.behavior = null;
      }
    }
  }

  /* --- Quick Tour --- */
  var TOUR_STOPS = [
    { x: 815, y: 648, say: "This is my desk — where the projects live. Let me open the computer.", open: "os", hold: 7 },
    { x: 700, y: 668, say: "The bookshelf is my journal — skills, certifications, milestones.", open: "journal", hold: 6 },
    { x: 1250, y: 645, say: "Three goals, and only these three. No noise.", open: "whiteboard", hold: 5 },
    { x: 1370, y: 700, say: "And the beanbag — where I recharge. When you're ready, the door is how you reach me.", open: "phone", hold: 6 }
  ];
  function startTour() {
    tour.active = true;
    tour.step = -1;
    tour.stepT = 0;
    mode = "tour";
    document.getElementById("loading-screen").classList.add("hidden");
    document.getElementById("tour-banner").classList.remove("hidden");
    ensureAudio(); roomTone(); startMusic();
    nextTourStop();
  }
  function nextTourStop() {
    tour.step++;
    tour.stepT = 0;
    if (tour.step >= TOUR_STOPS.length) { endTour(true); return; }
    var s = TOUR_STOPS[tour.step];
    walkToPoint(s.x, s.y, function () {
      if (s.open === "os") {
        /* tour uses the computer without the full sit/zoom ceremony */
        setPose("sit-chair", { spot: "computer" });
        openPanel("os");
      } else if (s.open) {
        setPose(s.open === "journal" ? "reach" : "idle");
        openPanel(s.open);
      }
      if (window.RakatDialogue) window.RakatDialogue.sayLine(s.say);
    });
  }
  function runTour(dt) {
    tour.stepT += dt;
    var s = TOUR_STOPS[tour.step];
    if (!s) return;
    if (tour.stepT > s.hold + 2.5) {
      if (window.RakatPanels) window.RakatPanels.close(true);
      if (window.RakatOS) window.RakatOS.close(true);
      if (window.RakatDialogue) window.RakatDialogue.close();
      setPose("idle");
      nextTourStop();
    }
  }
  function endTour(finished) {
    tour.active = false;
    mode = "room";
    document.getElementById("tour-banner").classList.add("hidden");
    if (window.RakatPanels) window.RakatPanels.close(true);
    if (window.RakatOS) window.RakatOS.close(true);
    if (window.RakatDialogue) window.RakatDialogue.close();
    setPose("idle");
    cameraFollow();
    if (finished) {
      tourDone = true;
      save();
      startDialogue("tour_end", function () {
        /* QA: the tour ends at the beanbag — step off it onto open floor
           once the farewell line closes, instead of standing on the bag. */
        player.idleT = 0;
        if (player.x > 1300 && player.y > 640) walkToPoint(1240, 688);
      });
    }
  }

  /* --- Whiteboard patch (board measured from room.jpg pixels:
     scene x 1141–1286, y ~145–415; patch sits inside it) --- */
  function drawWhiteboardPatch() {
    /* QA: at monitor zoom (2.0) the board's top rows land under the DOM HUD
       buttons and read as clipped fragments — the visitor is looking at the
       desk, not the board, so skip the patch text there. The painted board
       itself still shows. */
    if (camera.zoom > 1.5) return;
    /* Board measured from room.jpg pixels: scene x 1141–1286, y ~145–415.
       Patch sits inside it (1148–1280) so the goal text never runs off
       the painted board's right edge. */
    var x0 = 1148, y0 = 188, x1 = 1280, y1 = 408;
    var goals = (window.RakatPanels && window.RakatPanels.goals()) || [];
    var short = ["BMI 23 — lean & athletic", "Debt-free, with savings", "Blockchain · Cyber · Design · Sales"];
    ctx.save();
    ctx.beginPath();
    ctx.rect(x0, y0, x1 - x0, y1 - y0);
    ctx.clip();
    ctx.fillStyle = "#2b2b33";
    ctx.font = "bold 15px Georgia, serif";
    ctx.fillText("Goals", x0 + 8, y0 + 22);
    ctx.font = "12px 'Segoe Print','Bradley Hand','Comic Sans MS',cursive";
    var y = y0 + 52;
    goals.forEach(function (g, i) {
      ctx.strokeStyle = "#2b2b33";
      ctx.lineWidth = 1.4;
      ctx.strokeRect(x0 + 8, y - 9, 10, 10);
      ctx.fillStyle = "#2b2b33";
      var lines = wrapText(short[i] || g.text, 104);
      lines.forEach(function (ln, j) { ctx.fillText(ln, x0 + 24, y + j * 14); });
      y += 14 * lines.length + 16;
    });
    ctx.restore();
  }
  function wrapText(text, maxW) {
    var words = text.split(" ");
    var lines = [], cur = "";
    words.forEach(function (w) {
      var t = cur ? cur + " " + w : w;
      if (ctx.measureText(t).width > maxW && cur) { lines.push(cur); cur = w; }
      else cur = t;
    });
    if (cur) lines.push(cur);
    return lines;
  }

  /* --- Foreground masks: room-image crops drawn OVER the character when
     he is seated behind furniture (desk / beanbag / bed). The pixels are
     the room's own, so the mask matches the painting exactly. --- */
  function drawForegroundMasks() {
    /* No-op by design (2026-12-05): the character is always IN FRONT of
       the furniture at every approach point (bed edge, beanbag front,
       desk chair), so a foreground mask drawn over him hides his seated
       torso and leaves a floating head. The earlier masks did exactly
       that for sit-bed / sit-beanbag / sit-chair. The room's own
       perspective already reads correctly without them: he sits on the
       bed's edge, on the beanbag, and in front of the desk. */
    return;
  }

  /* --- Character drawing (Rig + contact shadow) --- */
  function drawCharacter() {
    var scale = depthScale(player.y);
    var h = CHAR_H * scale;
    var sx = player.x;
    var feetY = player.y;
    /* contact shadow: planted at the feet, squashes while walking */
    ctx.save();
    var shW = 34 * scale * (player.pose === "walk" ? 1 - 0.08 * Math.abs(Math.sin(player.walkPhase * Math.PI * 2)) : 1);
    ctx.fillStyle = "rgba(10,6,4,0.30)";
    ctx.beginPath();
    ctx.ellipse(sx, feetY + 4, shW, 8 * scale, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
    if (!window.RakatRig) return;
    var blink = time < player.blinkUntil;
    var opts = {
      x: sx, y: feetY, h: h,
      view: player.view, facing: player.facing,
      pose: poseName(), phase: player.walkPhase % 1,
      time: time, blink: blink,
      look: (time < player.glanceUntil) ? 0.7 : 0,
      stretchT: player.pose === "stretch" ? clamp(player.poseT / 1.2, 0, 1) : 0
    };
    if (player.pose === "sit-bed") opts.pose = "sit-chair";
    if (player.pose === "sit-chair" || player.pose === "type") {
      /* seated at the desk: side view facing the monitor */
      opts.view = "side"; opts.facing = "right";
    }
    if (player.pose === "sit-bed" || player.pose === "sit-beanbag" || player.pose === "relax") {
      /* seated on the bed / beanbag: front view facing the visitor, so the
         seated torso and the face agree (the rig's seated torso is front
         except at the desk, where the profile torso is used) */
      opts.view = "front"; opts.facing = "front";
    }
    if (player.pose === "look") opts.view = "three_quarter";
    /* QA hybrid: standing still shows the real turnaround cut-out, so the
       character at rest IS the hand-drawn art. The rig draws walking,
       gestures and sitting. Crossfade between the two on pose change. */
    var idleStanding = (player.pose === "idle" || player.pose === "look") && !player.moving;
    var bobPx = Math.sin(time * 1.6) * 1.5;
    if (idleStanding && player.poseBlend >= 1) {
      if (!window.RakatRig.drawSprite(ctx, { x: sx, y: feetY, h: h, view: player.view, facing: player.facing, bob: bobPx })) {
        window.RakatRig.draw(ctx, opts);
      }
      return;
    }
    /* pose transition: crossfade standing <-> seated (and rig -> cut-out) */
    if (player.poseBlend < 1 && player.poseFrom) {
      ctx.save();
      ctx.globalAlpha = 1 - player.poseBlend;
      var from = Object.assign({}, opts, { pose: player.poseFrom === "sit-bed" ? "sit-chair" : player.poseFrom });
      window.RakatRig.draw(ctx, from);
      ctx.restore();
      if (idleStanding) {
        if (!window.RakatRig.drawSprite(ctx, { x: sx, y: feetY, h: h, view: player.view, facing: player.facing, alpha: player.poseBlend, bob: bobPx })) {
          ctx.save();
          ctx.globalAlpha = player.poseBlend;
          window.RakatRig.draw(ctx, opts);
          ctx.restore();
        }
      } else {
        ctx.save();
        ctx.globalAlpha = player.poseBlend;
        window.RakatRig.draw(ctx, opts);
        ctx.restore();
      }
    } else {
      window.RakatRig.draw(ctx, opts);
    }
  }

  /* --- Render --- */
  function render() {
    if (!ctx) return;
    var vw = STAGE_W / camera.zoom, vh = STAGE_H / camera.zoom;
    var cx = clamp(camera.x + vw / 2, vw / 2, SCENE_W - vw / 2);
    if (vw >= SCENE_W) cx = SCENE_W / 2;
    var cy = clamp(camera.y, vh / 2, SCENE_H - vh / 2);
    if (vh >= SCENE_H) cy = SCENE_H / 2;
    ctx.clearRect(0, 0, STAGE_W, STAGE_H);
    ctx.save();
    ctx.scale(camera.zoom, camera.zoom);
    ctx.translate(-(cx - vw / 2), -(cy - vh / 2));
    /* room */
    if (images.room) ctx.drawImage(images.room, 0, 0, SCENE_W, SCENE_H);
    else { ctx.fillStyle = "#1a1410"; ctx.fillRect(0, 0, SCENE_W, SCENE_H); }
    /* alive room: window light drift */
    if (!settings.reduceMotion) {
      ctx.save();
      ctx.globalCompositeOperation = "lighter";
      var drift = Math.sin(time * 0.07) * 24;
      var lg = ctx.createLinearGradient(820 + drift, 230, 1080 + drift, 560);
      lg.addColorStop(0, "rgba(120,150,255,0.05)");
      lg.addColorStop(1, "rgba(120,150,255,0)");
      ctx.fillStyle = lg;
      ctx.beginPath();
      ctx.moveTo(820 + drift, 230); ctx.lineTo(1080 + drift, 230);
      ctx.lineTo(1150 + drift, 560); ctx.lineTo(880 + drift, 560);
      ctx.closePath(); ctx.fill();
      /* monitor flicker */
      var flick = 0.05 + 0.02 * Math.sin(time * 7.3) + 0.012 * Math.sin(time * 13.7);
      [[920, 385, 70], [1040, 385, 70]].forEach(function (g) {
        var grad = ctx.createRadialGradient(g[0], g[1], 4, g[0], g[1], g[2]);
        grad.addColorStop(0, "rgba(120,190,255," + flick + ")");
        grad.addColorStop(1, "rgba(120,190,255,0)");
        ctx.fillStyle = grad;
        ctx.fillRect(g[0] - g[2], g[1] - g[2], g[2] * 2, g[2] * 2);
      });
      /* warm lamp/fairy glows */
      var glows = [[400, 210, 90], [580, 445, 70], [1250, 200, 80]];
      glows.forEach(function (g, i) {
        var a = 0.05 + 0.035 * Math.sin(time * 2.1 + i * 2.4);
        var grad2 = ctx.createRadialGradient(g[0], g[1], 4, g[0], g[1], g[2]);
        grad2.addColorStop(0, "rgba(255,190,90," + a + ")");
        grad2.addColorStop(1, "rgba(255,190,90,0)");
        ctx.fillStyle = grad2;
        ctx.fillRect(g[0] - g[2], g[1] - g[2], g[2] * 2, g[2] * 2);
      });
      /* fairy lights twinkle along the ceiling cove */
      fairyLights.forEach(function (f) {
        var a = 0.25 + 0.55 * (0.5 + 0.5 * Math.sin(time * f.speed + f.phase));
        ctx.globalAlpha = a;
        ctx.fillStyle = "#ffe9b0";
        ctx.beginPath(); ctx.arc(f.x, f.y, 2.2, 0, Math.PI * 2); ctx.fill();
      });
      ctx.restore();
    }
    if (images.room) drawWhiteboardPatch();
    /* dust motes */
    if (!settings.reduceMotion) {
      ctx.save();
      motes.forEach(function (m) {
        ctx.globalAlpha = m.alpha * (0.7 + 0.3 * Math.sin(time + m.phase));
        ctx.fillStyle = "#ffe9b0";
        ctx.beginPath(); ctx.arc(m.x, m.y, m.r, 0, Math.PI * 2); ctx.fill();
      });
      ctx.restore();
    }
    drawCharacter();
    drawForegroundMasks();
    /* destination marker: shows the click landed */
    if (player.moving && player.path && player.path.length) {
      var dest = player.path[player.path.length - 1];
      ctx.save();
      ctx.strokeStyle = "rgba(232,184,75,0.85)";
      ctx.lineWidth = 2;
      ctx.beginPath(); ctx.arc(dest.x, dest.y, 10 + 3 * Math.sin(time * 5), 0, Math.PI * 2); ctx.stroke();
      ctx.beginPath(); ctx.moveTo(dest.x, dest.y - 14); ctx.lineTo(dest.x, dest.y - 6); ctx.stroke();
      ctx.restore();
    }
    /* intro fade */
    if (mode === "intro") {
      var blackA = Math.max(0, 1 - introT / 1.2);
      var warmA = Math.max(0.12, 0.55 - introT * 0.45);
      if (blackA > 0) { ctx.fillStyle = "rgba(5,3,2," + blackA + ")"; ctx.fillRect(cx - vw / 2, cy - vh / 2, vw, vh); }
      else if (warmA > 0.12) { ctx.fillStyle = "rgba(255,170,80," + (warmA - 0.12) + ")"; ctx.fillRect(cx - vw / 2, cy - vh / 2, vw, vh); }
    }
    ctx.restore();
    /* vignette is CSS */
  }

  function loop(t) {
    rafId = requestAnimationFrame(loop);
    var dt = Math.min(0.05, (t - lastT) / 1000 || 0.016);
    lastT = t;
    update(dt);
    render();
  }

  /* --- Input --- */
  function canvasPos(ev) {
    var r = canvas.getBoundingClientRect();
    /* account for camera zoom + pan: screen -> scene coords */
    var vw = STAGE_W / camera.zoom, vh = STAGE_H / camera.zoom;
    var cx = clamp(camera.x + vw / 2, vw / 2, SCENE_W - vw / 2);
    if (vw >= SCENE_W) cx = SCENE_W / 2;
    var cy = clamp(camera.y, vh / 2, SCENE_H - vh / 2);
    if (vh >= SCENE_H) cy = SCENE_H / 2;
    var px = (ev.clientX - r.left) * (STAGE_W / r.width);
    var py = (ev.clientY - r.top) * (STAGE_H / r.height);
    return {
      x: (cx - vw / 2) + px / camera.zoom,
      y: (cy - vh / 2) + py / camera.zoom
    };
  }
  function hotspotAt(mx, my) {
    var list = HOTSPOTS.concat(AMBIENT);
    for (var i = 0; i < list.length; i++) {
      var h = list[i];
      if (mx >= h.rect[0] && mx <= h.rect[2] && my >= h.rect[1] && my <= h.rect[3]) return h;
    }
    return null;
  }
  function inputLocked() {
    return mode !== "room" || (window.RakatDialogue && window.RakatDialogue.active()) ||
      (window.RakatOS && window.RakatOS.isOpen()) ||
      (window.RakatPanels && window.RakatPanels.isOpen());
  }
  function bindInput() {
    var tip = document.getElementById("tooltip");
    canvas.addEventListener("pointermove", function (ev) {
      if (inputLocked()) { tip.classList.add("hidden"); return; }
      var p = canvasPos(ev);
      var h = hotspotAt(p.x, p.y);
      if (h) {
        tip.textContent = h.label;
        tip.style.left = ((p.x - (camera.x)) * (canvas.clientWidth / STAGE_W) * camera.zoom + 14) + "px";
        tip.style.top = ((p.y - 360) * (canvas.clientHeight / STAGE_H) * camera.zoom - 10) + "px";
        tip.classList.remove("hidden");
        canvas.style.cursor = "pointer";
      } else {
        tip.classList.add("hidden");
        canvas.style.cursor = "crosshair";
      }
    });
    canvas.addEventListener("pointerleave", function () { tip.classList.add("hidden"); });
    canvas.addEventListener("pointerdown", function (ev) {
      if (inputLocked()) return;
      ensureAudio();
      if (tour.active) { endTour(false); return; }
      cancelBehavior();
      player.idleT = 0;
      var p = canvasPos(ev);
      var h = hotspotAt(p.x, p.y);
      if (h) {
        useHotspot(h);
      } else {
        var dest = nearestWalkable(p.x, p.y);
        walkToPoint(dest.x, dest.y, null);
      }
    });
    document.addEventListener("keydown", function (ev) {
      if (ev.target && (ev.target.tagName === "INPUT" || ev.target.tagName === "TEXTAREA")) return;
      keys[ev.code] = true;
      if (["ArrowLeft", "ArrowRight", "ArrowUp", "ArrowDown", "Space"].indexOf(ev.code) >= 0) ev.preventDefault();
      if (tour.active) { endTour(false); return; }
      if (mode === "room" && !inputLocked()) {
        var n = parseInt(ev.key, 10);
        if (n >= 1 && n <= HOTSPOTS.length) {
          var hs = HOTSPOTS[n - 1];
          useHotspot(hs);
        }
      }
    });
    document.addEventListener("keyup", function (ev) { keys[ev.code] = false; });
    window.addEventListener("blur", function () { keys = {}; });
  }

  function useHotspot(h) {
    if (h.node === "computer") {
      startComputerSequence();
      return;
    }
    walkToPoint(h.approach.x, h.approach.y, function () {
      if (h.pose === "sit-beanbag") {
        setPose("sit-beanbag", { spot: "beanbag" });
        playCue("sit");
      } else if (h.pose === "sit-bed") {
        setPose("sit-bed", { spot: "bed" });
        playCue("sit");
      } else if (h.pose === "reach") {
        setPose("reach");
        playCue("book");
      } else if (h.pose === "look") {
        player.facing = "front"; player.view = "three_quarter";
      } else if (h.pose === "back") {
        player.facing = "back"; player.view = "back";
      }
      startDialogue(h.node, function () {
        /* dialogue done: stand back up */
        player.idleT = 0; /* QA: don't let the idle FSM walk him off the
          moment a conversation ends — he just got here on purpose. */
        var spot = player.sitSpot;
        if (player.pose !== "idle" && player.pose !== "walk") {
          setPose("idle");
          playCue("stand");
          player.sitSpot = null;
          cameraFollow();
        }
        /* QA: standing up in place on the bed / beanbag reads as standing
           ON the furniture (both approach points are on the painted
           furniture). Step onto open floor instead. */
        if (spot === "bed") walkToPoint(880, 682);
        else if (spot === "beanbag") walkToPoint(1240, 688);
      });
    });
  }

  /* Computer sequence (AUD-07): walk -> sit -> monitor zoom -> OS. */
  function startComputerSequence() {
    var h = HOTSPOTS[3];
    walkToPoint(h.approach.x, h.approach.y, function () {
      setPose("sit-chair", { spot: "computer" });
      playCue("sit");
      cameraShot(700, 470, 2.0, 0.9); /* left edge 700: monitor (870–1080) + seated character (815) both in the 640-wide zoomed view; y 470 frames the seated torso above the dialogue box (top ~560 screen). QA: 440 was tuned for the old (wrong) 0.47 seat height; with the corrected 0.30 seat the head top sits ~448, so 470 shows more torso. */
      camera.holdY = 470; /* hold the vertical framing after the shot ends, or the follow branch would ease back to y 360 and drop the torso behind the dialogue box */
      camera.holdX = 700; /* QA: hold the horizontal framing too — the follow branch otherwise eases the left edge to 540 and clips the whiteboard/HUD */
      camera.targetZoom = 2.0; /* hold the zoom after the shot ends: the follow branch eases zoom toward targetZoom, so without this the monitor close-up would drift back to wide during the computer dialogue */
      setTimeout(function () {
        playCue("monitor");
        startDialogue("computer", function () {
          openPanel("os");
        });
      }, settings.reduceMotion ? 60 : 850);
    });
  }
  function returnFromComputer() {
    cameraFollow();
    setPose("idle");
    playCue("stand");
    player.sitSpot = null;
  }

  function startDialogue(nodeId, done) {
    var isHotspot = HOTSPOTS.some(function (h) { return h.id === nodeId; });
    /* Start the dialogue BEFORE marking the visit: the runner's
       first-visit vs revisit variants read the live flags, so the
       first visit must still see visited[nodeId] as false. */
    if (window.RakatDialogue) window.RakatDialogue.start(nodeId, done || null);
    if (isHotspot) {
      visited[nodeId] = true;
      if (Object.keys(visited).length >= HOTSPOTS.length && !tourDone) {
        tourDone = true;
        if (window.RakatDialogue) window.RakatDialogue.setVar("tourComplete", true);
      }
      save();
      updateHud();
    }
  }

  function openPanel(name, invoker) {
    lastInvoker = invoker || document.activeElement;
    if (PANEL_TO_HOTSPOT[name]) {
      visited[PANEL_TO_HOTSPOT[name]] = true;
      save();
      updateHud();
    }
    if (name === "os") {
      if (window.RakatOS) window.RakatOS.open();
      return;
    }
    if (name === "tour") {
      if (window.RakatPanels) window.RakatPanels.open("tour");
      return;
    }
    if (window.RakatPanels) window.RakatPanels.open(name);
  }

  function runCommand(cmd) {
    var parts = cmd.split(":");
    if (parts[0] === "walk" && parts[1]) {
      var h = null;
      HOTSPOTS.forEach(function (x) { if (x.id === parts[1]) h = x; });
      if (h) useHotspot(h);
    } else if (parts[0] === "tour") {
      startTour();
    }
  }

  function updateHud() {
    var n = Object.keys(visited).length;
    var el = document.getElementById("hud-progress");
    if (el) el.textContent = "Explored " + n + " of " + HOTSPOTS.length;
  }

  function setMode(m) { mode = m; }
  function textSpeedMs() {
    return { slow: 55, normal: 28, fast: 12 }[settings.textSpeed] || 28;
  }

  /* --- Boot --- */
  function boot() {
    canvas = document.getElementById("game-canvas");
    ctx = canvas.getContext("2d");
    buildNav();
    if (window.matchMedia && window.matchMedia("(prefers-reduced-motion: reduce)").matches) {
      settings.reduceMotion = true;
    }
    var saved = load();
    if (settings.reduceMotion) {
      /* saved setting wins over the media query only if explicitly saved */
      if (saved && saved.settings && saved.settings.reduceMotion === false) settings.reduceMotion = false;
    }
    fitStage();
    window.addEventListener("resize", fitStage);
    if (window.visualViewport) window.visualViewport.addEventListener("resize", fitStage);
    var enterBtn = document.getElementById("enter-room");
    var continueBtn = document.getElementById("continue-game");
    var tourBtn = document.getElementById("quick-tour");
    if (saved) continueBtn.classList.remove("hidden");
    /* drawn dialogue portrait (real turnaround front view once loaded,
       rig fallback before that — AUD-16, QA hybrid) */
    refreshPortrait();
    if (window.RakatDialogue) window.RakatDialogue.init();
    if (window.RakatOS) window.RakatOS.init();
    if (window.RakatPanels) window.RakatPanels.init();
    bindInput();
    bindHud();
    loadAssets(function (ok) {
      if (ok) {
        enterBtn.disabled = false;
        if (saved) continueBtn.disabled = false;
        if (tourBtn) tourBtn.disabled = false;
      }
    });
    enterBtn.addEventListener("click", function () { startIntro(false); });
    continueBtn.addEventListener("click", function () { startIntro(true); });
    if (tourBtn) tourBtn.addEventListener("click", function () { startTour(); });
    var retryBtn = document.getElementById("loading-retry");
    if (retryBtn) retryBtn.addEventListener("click", function () {
      document.getElementById("loading-error").classList.add("hidden");
      retryBtn.classList.add("hidden");
      loadAssets(function (ok) {
        if (ok) { enterBtn.disabled = false; if (saved) continueBtn.disabled = false; if (tourBtn) tourBtn.disabled = false; }
      });
    });
    var skipBtn = document.getElementById("skip-intro");
    if (skipBtn) skipBtn.addEventListener("click", function () {
      if (mode === "intro") { mode = "room"; startDialogue("welcome"); }
    });
    updateHud();
    syncSoundBtn();
    lastT = performance.now();
    rafId = requestAnimationFrame(loop);
  }

  function startIntro(isContinue) {
    ensureAudio();
    roomTone();
    startMusic();
    playCue("click");
    document.getElementById("loading-screen").classList.add("hidden");
    document.getElementById("skip-intro").classList.remove("hidden");
    mode = "intro";
    introT = 0;
    if (!isContinue) {
      player.x = SPAWN.x; player.y = SPAWN.y;
      visited = {};
      tourDone = false;
      save();
      updateHud();
    }
    setTimeout(function () {
      var s = document.getElementById("skip-intro");
      if (s) s.classList.add("hidden");
    }, 2300);
  }

  function bindHud() {
    function bind(id, fn) {
      var el = document.getElementById(id);
      if (el) el.addEventListener("click", function () { ensureAudio(); fn(); });
    }
    bind("hud-journal", function () { if (!inputLocked()) openPanel("journal", this); });
    bind("hud-goals", function () { if (!inputLocked()) openPanel("whiteboard", this); });
    bind("hud-phone", function () { if (!inputLocked()) startDialogue("phone"); });
    bind("hud-tour", function () { if (!inputLocked()) openPanel("tour", this); });
    bind("hud-places", function () {
      var m = document.getElementById("places-menu");
      if (m) m.classList.toggle("hidden");
    });
    bind("hud-sound", function () {
      settings.sound = !settings.sound;
      if (settings.sound) { ensureAudio(); startMusic(); } else stopMusic();
      applyVolume();
      save();
      syncSoundBtn();
    });
    bind("hud-settings", function () { if (!inputLocked()) openPanel("settings", this); });
    bind("hud-help", function () { if (!inputLocked()) openPanel("help", this); });
    document.querySelectorAll("#places-menu button").forEach(function (b) {
      b.addEventListener("click", function () {
        document.getElementById("places-menu").classList.add("hidden");
        var id = b.getAttribute("data-place");
        var h = null;
        HOTSPOTS.forEach(function (x) { if (x.id === id) h = x; });
        if (h && !inputLocked()) useHotspot(h);
      });
    });
    var rotateDismiss = document.getElementById("rotate-dismiss");
    if (rotateDismiss) rotateDismiss.addEventListener("click", function () {
      rotateDismissed = true;
      document.getElementById("rotate-banner").classList.add("hidden");
    });
    var tourSkip = document.getElementById("tour-skip");
    if (tourSkip) tourSkip.addEventListener("click", function () { endTour(false); });
    syncSoundBtn();
  }
  function syncSoundBtn() {
    var b = document.getElementById("hud-sound");
    if (b) {
      b.setAttribute("aria-pressed", settings.sound ? "true" : "false");
      b.querySelector(".hud-label").textContent = settings.sound ? "Sound on" : "Sound off";
    }
  }

  /* --- Test hooks (develop-web-game) --- */
  function renderGameToText() {
    return JSON.stringify({
      mode: mode,
      player: { x: Math.round(player.x), y: Math.round(player.y), facing: player.facing, view: player.view, moving: player.moving, pose: player.pose },
      camera: { x: Math.round(camera.x), zoom: +camera.zoom.toFixed(2) },
      portrait: portrait,
      openPanel: (window.RakatPanels && window.RakatPanels.isOpen()) ? "panel" : ((window.RakatOS && window.RakatOS.isOpen()) ? "os" : null),
      dialogueActive: !!(window.RakatDialogue && window.RakatDialogue.active()),
      visited: Object.keys(visited).sort(),
      visitedCount: Object.keys(visited).length,
      tourDone: tourDone,
      tourActive: tour.active,
      settings: settings
    });
  }
  function advanceTime(ms) {
    var steps = Math.max(1, Math.round(ms / (1000 / 60)));
    for (var i = 0; i < steps; i++) { update(1 / 60); render(); }
  }

  window.RakatGame = {
    boot: boot,
    start: startIntro,
    walkTo: walkTo,
    walkToPoint: walkToPoint,
    startDialogue: startDialogue,
    openPanel: openPanel,
    runCommand: runCommand,
    setMode: setMode,
    playCue: playCue,
    textSpeedMs: textSpeedMs,
    visitedFlags: function () { return Object.assign({}, visited); },
    settings: function () { return Object.assign({}, settings); },
    setSound: function (v) { settings.sound = !!v; if (v) { ensureAudio(); startMusic(); } else stopMusic(); applyVolume(); save(); syncSoundBtn(); },
    setTextSpeed: function (v) { settings.textSpeed = v; save(); },
    setReduceMotion: function (v) { settings.reduceMotion = !!v; save(); if (v) cameraFollow(); },
    setVolume: function (v) { settings.volume = clamp(+v || 0, 0, 1); applyVolume(); save(); },
    setMusic: function (v) { settings.music = !!v; if (v) startMusic(); else stopMusic(); save(); },
    setContent: function (d) { content = d; },
    state: function () { return { mode: mode, x: player.x, y: player.y, visited: visited, tourDone: tourDone }; },
    updateHud: updateHud,
    startTour: startTour,
    endTour: endTour,
    returnFromComputer: returnFromComputer,
    lastInvoker: function () { return lastInvoker; },
    hotspots: function () { return HOTSPOTS.map(function (h) { return { id: h.id, approach: h.approach }; }); },
    findPath: findPath,
    navWalkable: navWalkable,
    charH: function () { return CHAR_H; },
    depthScale: depthScale,
    cancelBehavior: cancelBehavior
  };
  window.render_game_to_text = renderGameToText;
  window.advanceTime = advanceTime;

  document.addEventListener("DOMContentLoaded", boot);
})();
