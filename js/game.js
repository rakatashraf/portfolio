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
  var CHAR_H = 285;
  var WALK_SPEED = 140; /* scene px per second */
  var WALK_SPEED_Y = 95;
  var STRIDE = 55; /* scene px per step; walk phase advances by distance */
  var SAVE_KEY = "rakatworld-save-v1";
  var SPAWN = { x: 1204, y: 667 };
  var sequence = null, sequenceTime = 0, seatWeight = 0, gaitWeight = 0;
  var journalLamp = true, doorAngle = 0, monitorOn = false, releaseSeat = null;
  var SEATS = { computer: [817,593], bed: [857,625], beanbag: [1353,690] };
  var MONITOR = { x: 930, y: 374, w: 112, h: 64 };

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
    { id:"bed", label:"Bed — My story", rect:[247,455,840,712], approach:{x:857,y:582}, node:"bed", pose:"sit-bed" },
    { id:"posters", label:"Posters — Research", rect:[260,274,612,413], approach:{x:858,y:577}, node:"posters", pose:"look" },
    { id:"journal", label:"Bookshelf — My journal", rect:[644,216,729,447], approach:{x:1093,y:575}, node:"journal", pose:"reach" },
    { id:"computer", label:"Computer — Projects", rect:[730,325,1080,475], approach:{x:880,y:572}, node:"computer" },
    { id:"whiteboard", label:"Whiteboard — Goals", rect:[1129,179,1300,429], approach:{x:1216,y:586}, node:"whiteboard", pose:"write" },
    { id:"beanbag", label:"Beanbag — Take a break", rect:[1239,550,1467,699], approach:{x:1222,y:655}, node:"beanbag", pose:"sit-beanbag" },
    { id:"door", label:"Door — Say goodbye", rect:[1336,199,1476,546], approach:{x:1314,y:546}, node:"door", pose:"handle" },
    { id:"certificates", label:"Certificate folio", rect:[1155,483,1225,521], approach:{x:1154,y:581}, pose:"present" },
    { id:"phone", label:"Phone — Contact", rect:[1159,594,1185,613], approach:{x:1200,y:626}, node:"phone", pose:"phone" }
  ];
  var AMBIENT = [
    { id:"window", label:"Window — Night over Rajshahi", rect:[735,220,1030,324], node:"window", approach:{x:926,y:578} },
    { id:"lamp", label:"Moon lamp", rect:[571,406,644,471], node:"lamp", approach:{x:1075,y:576}, pose:"switch" },
    { id:"sign", label:"Build · Innovate · Lead", rect:[373,139,550,252], node:"sign", approach:{x:856,y:576} },
    { id:"books", label:"Books — Reading stack", rect:[902,603,1110,714], node:"books", approach:{x:967,y:579}, pose:"read" },
    { id:"plant", label:"Plant", rect:[161,389,243,616], node:"plant", approach:{x:868,y:577} },
    { id:"fan", label:"Ceiling fan", rect:[740,0,1012,96], node:"fan", approach:{x:994,y:577} }
  ];
  var PANEL_TO_HOTSPOT = { os:"computer", journal:"journal", whiteboard:"whiteboard", posters:"posters", phone:"phone" };
  var NAV = { minX: 130, maxX: 1540, minY: 535, maxY: 710, cell: 5 };
  var OBSTACLES = [
    {type:"poly",pts:[[0,460],[550,465],[716,518],[805,548],[847,580],[873,619],[738,720],[0,720]]},
    {type:"poly",pts:[[648,460],[815,460],[824,546],[852,559],[866,575],[844,579],[795,555],[650,526]]},
    {type:"rect",r:[935,450,1066,568]},
    {type:"poly",pts:[[1070,450],[1295,456],[1290,540],[1242,579],[1080,555]]},
    {type:"poly",pts:[[898,589],[1166,595],[1202,720],[742,720]]},
    {type:"poly",pts:[[1237,626],[1251,579],[1282,551],[1354,540],[1420,549],[1451,576],[1467,627],[1461,675],[1438,695],[1377,707],[1291,698],[1249,680]]},
    {type:"rect",r:[1500,0,1699,552]}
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
    return null;
  }
  /* A* (8-direction, no corner cutting) + line-of-sight smoothing. */
  function findPath(x0, y0, x1, y1) {
    var start = nearestWalkable(x0, y0), goal = nearestWalkable(x1, y1);
    if (!start || !goal || !navWalkable(x0,y0)) return [];
    var sc = Math.floor((start.x - NAV.minX) / NAV.cell), sr = Math.floor((start.y - NAV.minY) / NAV.cell);
    var gc = Math.floor((goal.x - NAV.minX) / NAV.cell), gr = Math.floor((goal.y - NAV.minY) / NAV.cell);
    function key(c, r) { return r * navCols + c; }
    function h(c, r) { var dx = gc - c, dy = gr - r; return Math.sqrt(dx * dx + dy * dy); }
    var open = [{ c: sc, r: sr, g: 0, f: h(sc, sr), parent: null }];
    var best = {}, closed = {};
    best[key(sc, sr)] = 0;
    var goalNode = null, guard = 0;
    while (open.length && guard++ < navGrid.length * 8) {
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
    if (!goalNode) return [];
    var cells = [];
    for (var nd = goalNode; nd; nd = nd.parent) cells.unshift(nd);
    var pts = cells.map(function (nd) {
      return { x: NAV.minX + nd.c * NAV.cell + NAV.cell / 2, y: NAV.minY + nd.r * NAV.cell + NAV.cell / 2 };
    });
    pts.unshift(start);
    pts.push(goal);
    // Visit every crossed grid boundary, including both neighbours at a corner.
    function los(a,b) {
      var dx=b.x-a.x, dy=b.y-a.y;
      var cell=navCell(a.x,a.y), c=cell%navCols, r=Math.floor(cell/navCols);
      var sx=Math.sign(dx), sy=Math.sign(dy);
      var tx=dx ? (NAV.minX+(c+(sx>0?1:0))*NAV.cell-a.x)/dx : Infinity;
      var ty=dy ? (NAV.minY+(r+(sy>0?1:0))*NAV.cell-a.y)/dy : Infinity;
      var end=navCell(b.x,b.y);
      while (key(c,r)!==end) {
        if (Math.min(tx,ty)>1+1e-9) return false;
        if (Math.abs(tx-ty)<1e-9) {
          if (navGrid[key(c+sx,r)] || navGrid[key(c,r+sy)]) return false;
          c+=sx;r+=sy;tx+=NAV.cell/Math.abs(dx);ty+=NAV.cell/Math.abs(dy);
        } else if (tx<ty) { c+=sx;tx+=NAV.cell/Math.abs(dx); }
        else { r+=sy;ty+=NAV.cell/Math.abs(dy); }
        if(c<0||r<0||c>=navCols||r>=navRows||navGrid[key(c,r)]) return false;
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
      if (!navWalkable(player.x, player.y)) { player.x = SPAWN.x; player.y = SPAWN.y; }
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
    var entries = { room:"assets/room.jpg", actor:"assets/character/articulated.webp", portrait:"assets/character/front.png" };
    total=Object.keys(entries).length; loaded=0;
    var failed=false;
    Object.keys(entries).forEach(function(key) {
      var img=new Image();
      img.onload=function() {
        if(failed) return;
        images[key]=img;
        if(key==="portrait") { window.RakatRig.setPortraitSource(img); refreshPortrait(); }
        document.getElementById("loading-bar-fill").style.width=(++loaded/total*100)+"%";
        if(loaded===total) { document.getElementById("loading-label").textContent="The room is ready."; onDone(true); }
      };
      img.onerror=function() {
        if(failed) return;
        failed=true;showLoadError();
        document.getElementById("loading-label").textContent="Could not load "+entries[key]+".";
        onDone(false);
      };
      img.src=entries[key];
    });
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

  }
  function depthScale(y) {
    return 0.92 + clamp((y - NAV.minY) / (NAV.maxY - NAV.minY), 0, 1) * 0.12;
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
  function walkToPoint(x, y, onArrive, autonomous) {
    if (!autonomous) cancelBehavior();
    player.sitSpot = null;
    if (player.pose !== "idle" && player.pose !== "walk") setPose("idle");
    var path = findPath(player.x, player.y, x, y);
    if (!path.length) { stopWalking(); return false; }
    player.path = path; player.pathI = 0;
    player.moving = true;
    player.onArrive = onArrive || null;
    return true;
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
    var sitting=!!player.sitSpot && player.pose!=="stand";
    seatWeight=clamp(seatWeight+(sitting?1:-1)*dt/.52,0,1);
    gaitWeight=clamp(gaitWeight+(player.moving?1:-1)*dt/.14,0,1);
    doorAngle=clamp(doorAngle+((player.pose==="wave")?1:-1)*dt*2,0,1);
    if(releaseSeat && !seatWeight) { var done=releaseSeat; releaseSeat=null; player.sitSpot=null; setPose("idle"); done(); }
    if(sequence) { sequenceTime-=dt; if(sequenceTime<=0) nextBeat(); }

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
      var moved = 0, oldX=player.x, oldY=player.y;
      if(kx && ky) { nx=lerp(player.x,nx,Math.SQRT1_2); ny=lerp(player.y,ny,Math.SQRT1_2); }
      if (navWalkable(nx, player.y)) { moved += Math.abs(nx - player.x); player.x = nx; }
      if (navWalkable(player.x, ny)) { moved += Math.abs(ny - player.y) * 0.6; player.y = ny; }
      if (moved > 0) {
        player.moving = true;
        player.idleT = 0;
        if (kx > 0) { player.facing = "right"; player.view = "side"; }
        else if (kx < 0) { player.facing = "left"; player.view = "side"; }
        else if (ky < 0) { player.facing = "back"; player.view = "back"; }
        else { player.facing = "front"; player.view = "front"; }
        stepPhase(Math.hypot(player.x-oldX,player.y-oldY));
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
          if(d>0) stepPhase(d);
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
      if (player.pose === "idle" && !sequence) {
        if (time > player.glanceT) {
          player.glanceUntil = time + 2;
          player.glanceT = time + 11 + Math.random() * 6;
        }
        if (player.facing === "front") player.view = time < player.glanceUntil ? "three_quarter" : "front";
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
      if (camera.holdX != null) tx = camera.holdX;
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
        walkToPoint(880, 572, function () {
          setPose("sit-chair", { spot: "computer" });
          playCue("sit");
          player.behaviorStep = 2;
          player.behaviorT = 0;
        },true);
      } else if (player.behaviorStep === 2) {
        setPose("type");
        if (Math.random() < dt * 2) playCue("type");
        if (t > 14) {
          player.behaviorStep = 3;
          standUp(function(){ walkToPoint(SPAWN.x, SPAWN.y, function(){player.behavior=null;},true); });
        }
      }
    } else if (b === "bedread") {
      if (player.behaviorStep === 0) {
        player.behaviorStep = 1;
        walkToPoint(857, 582, function () {
          setPose("sit-bed", { spot: "bed" });
          playCue("sit");
          player.behaviorStep = 2;
          player.behaviorT = 0;
        },true);
      } else if (player.behaviorStep === 2) {
        setPose("read");
        if (t > 12) {
          standUp();
          player.behavior = null;
        }
      }
    } else if (b === "window") {
      if (player.behaviorStep === 0) {
        player.behaviorStep = 1;
        walkToPoint(926, 578, function () {
          player.facing = "back"; player.view = "back";
          player.behaviorStep = 2;
          player.behaviorT = 0;
        },true);
      } else if (player.behaviorStep === 2 && t > 5) {
        player.facing = "front"; player.view = "front";
        player.behavior = null;
      }
    }
  }

  /* --- Quick Tour --- */
  var TOUR_STOPS = [
    { x: 880, y: 572, say: "This is my desk — where the projects live. Let me open the computer.", open: "os", hold: 7 },
    { x: 1093, y: 575, say: "The bookshelf is my journal — skills, certifications, milestones.", open: "journal", hold: 6 },
    { x: 1216, y: 586, say: "Three goals, and only these three. No noise.", open: "whiteboard", hold: 5 },
    { x: 1222, y: 655, say: "And the beanbag — where I recharge. When you're ready, the door is how you reach me.", open: "phone", hold: 6 }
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
    stopWalking(); sequence=null; releaseSeat=null; player.sitSpot=null; seatWeight=0; setPose("idle");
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
    if (monitorOn && camera.zoom > 2.2) return;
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
  // Restore only opaque furniture silhouettes in front of the actor.
  var OCCLUDERS = [
    {depth:711, pts:[[898,590],[1164,596],[1200,720],[741,720]]},
    {depth:594, pts:[[973,589],[971,579],[953,574],[967,566],[963,554],[983,561],[992,548],[1002,558],[1013,552],[1010,565],[1032,564],[1016,579],[1007,590],[1004,611],[978,611]]},
    {depth:574,pts:[[696,400],[721,385],[755,390],[777,436],[797,474],[798,504],[785,527],[813,519],[832,514],[841,521],[832,533],[795,548],[768,550],[711,524],[704,512],[718,487],[705,445]]},
    {depth:619,pts:[[654,502],[746,523],[801,546],[834,567],[855,593],[870,618],[842,641],[742,720],[587,720]]}
  ];
  function drawForegroundMasks() {
    if(!images.room) return;
    OCCLUDERS.forEach(function(m,i){
      if(player.y>=m.depth || (i===2 && player.sitSpot==="computer") || (i===3 && player.sitSpot==="bed")) return;
      ctx.save();ctx.beginPath();m.pts.forEach(function(v,k){ if(k)ctx.lineTo(v[0],v[1]);else ctx.moveTo(v[0],v[1]); });
      ctx.closePath();ctx.clip();ctx.drawImage(images.room,0,0,SCENE_W,SCENE_H);ctx.restore();
    });
  }
  function drawCharacter() {
    if(!images.actor) return;
    var k=sstep(seatWeight), seat=SEATS[player.sitSpot];
    var x=seat?lerp(player.x,seat[0],k):player.x, y=seat?lerp(player.y,seat[1],k):player.y;
    var h=CHAR_H*depthScale(player.y), pose=player.pose;
    var view=player.view, facing=player.facing;
    if(seat) { view=player.sitSpot==="beanbag"?"front":"three_quarter"; facing="right"; }
    ctx.save();ctx.translate(x,y-1);ctx.scale(1,.20);
    var shadow=ctx.createRadialGradient(0,0,2,0,0,39);
    shadow.addColorStop(0,"rgba(22,14,19,.51)");shadow.addColorStop(1,"rgba(22,14,19,0)");
    ctx.fillStyle=shadow;ctx.fillRect(-40,-40,80,80);ctx.restore();
    var gesture=["type","present","read","reach","phone","write","wave","handle","switch","stretch"].indexOf(pose)>=0;
    window.RakatRig.drawArticulated(ctx,images.actor,{ x:x,y:y,h:h,pose:pose,view:view,facing:facing,
      sit:k,walk:gaitWeight,phase:player.walkPhase%1,stride:STRIDE*784/h,time:time,still:settings.reduceMotion,
      gesture:gesture?sstep(player.poseT/.42):0,blink:time<player.blinkUntil });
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
      var flick = (monitorOn?.19:.035) + 0.012 * Math.sin(time * 7.3) + 0.012 * Math.sin(time * 13.7);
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
    var list = AMBIENT.concat(HOTSPOTS);
    for (var i = 0; i < list.length; i++) {
      var h = list[i];
      if (mx >= h.rect[0] && mx <= h.rect[2] && my >= h.rect[1] && my <= h.rect[3]) return h;
    }
    return null;
  }
  function inputLocked() {
    return !!sequence || !!releaseSeat || mode !== "room" || (window.RakatDialogue && window.RakatDialogue.active()) ||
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
        var bounds=canvas.getBoundingClientRect();
        tip.style.left=clamp((ev.clientX-bounds.left)*STAGE_W/bounds.width+12,4,STAGE_W-245)+"px";
        tip.style.top=clamp((ev.clientY-bounds.top)*STAGE_H/bounds.height-36,2,STAGE_H-45)+"px";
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
        walkToPoint(p.x,p.y,null);
      }
    });
    document.addEventListener("keydown", function (ev) {
      if (ev.target && (ev.target.tagName === "INPUT" || ev.target.tagName === "TEXTAREA")) return;
      keys[ev.code] = true;
      if (!inputLocked() && ["ArrowLeft", "ArrowRight", "ArrowUp", "ArrowDown", "Space"].indexOf(ev.code) >= 0) ev.preventDefault();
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

  // Each beat is driven by the game clock. Nothing fires after leaving its sequence.
  function nextBeat() {
    if(!sequence || !sequence.length) { sequence=null; return; }
    var beat=sequence.shift();sequenceTime=beat[0];
    if(!sequence.length) sequence=null;
    beat[1]();
  }
  function beats(list) { sequence=list;nextBeat(); }
  function standUp(done) {
    if(!player.sitSpot) { setPose("idle");if(done)done();return; }
    setPose("stand");playCue("stand");releaseSeat=done || function(){};
  }
  function useHotspot(h) {
    if(h.id==="computer") { startComputerSequence();return; }
    walkToPoint(h.approach.x,h.approach.y,function(){
      player.facing="right";player.view="three_quarter";player.idleT=0;
      var seat=h.id==="bed" || h.id==="beanbag";
      var steps=[[.64,function(){
        var first=(h.id==="certificates" || h.id==="phone")?"reach":h.pose || "look";
        setPose(first,seat?{spot:h.id}:{});if(seat)playCue("sit");
      }]];
      if(h.id==="door") steps.push([.85,function(){ setPose("wave");playCue("door"); }]);
      if(h.id==="lamp") steps.push([.3,function(){ journalLamp=!journalLamp;playCue("click"); }]);
      if(h.id==="journal" || h.id==="certificates" || h.id==="phone") {
        steps.push([.8,function(){setPose(h.id==="journal"?"read":h.pose);playCue(h.id==="journal"?"page":"click");}]);
      }
      steps.push([0,function(){
        if(h.id==="certificates") {
          visited.certificates=true;updateHud();save();
          var cert=content && (content.certifications||[]).find(function(c){return c.status==="published";});
          if(cert){window.RakatOS.open("resume");window.RakatOS.openCert(cert.id);} else openPanel("journal");
        } else startDialogue(h.node,function(){
          player.idleT=0;if(mode==="room") standUp();
        });
      }]);
      beats(steps);
    });
  }
  function monitorShot() {
    var z=portrait?2.55:2.35, left=MONITOR.x-STAGE_W/(2*z);
    camera.holdX=left;camera.holdY=MONITOR.y;camera.targetZoom=z;
    cameraShot(left,MONITOR.y,z,.78);
  }
  function startComputerSequence(section) {
    var h=HOTSPOTS[3];
    walkToPoint(h.approach.x,h.approach.y,function(){
      beats([[.64,function(){setPose("sit-chair",{spot:"computer"});playCue("sit");}],
        [.8,function(){setPose("type");playCue("type");}],
        [settings.reduceMotion?.04:.8,function(){monitorOn=true;playCue("monitor");monitorShot();}],
        [0,function(){
          visited.computer=true;save();updateHud();
          window.RakatOS.open(section || "projects");
        }]]);
    });
  }
  function monitorOrigin() {
    var vw=STAGE_W/camera.zoom,vh=STAGE_H/camera.zoom;
    var left=clamp(camera.x,0,Math.max(0,SCENE_W-vw));
    var top=vh>=SCENE_H?(SCENE_H-vh)/2:clamp(camera.y-vh/2,0,SCENE_H-vh);
    var el=document.getElementById("os-overlay");
    el.style.setProperty("--screen-x",((MONITOR.x-left)*camera.zoom/STAGE_W*100)+"%");
    el.style.setProperty("--screen-y",((MONITOR.y-top)*camera.zoom/STAGE_H*100)+"%");
    el.style.setProperty("--screen-w",MONITOR.w*camera.zoom/STAGE_W);
    el.style.setProperty("--screen-h",MONITOR.h*camera.zoom/STAGE_H);
  }
  function returnFromComputer() {
    monitorOn=false;cameraFollow();standUp();player.idleT=0;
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
    bind("hud-journal", function () { if (!inputLocked()) useHotspot(HOTSPOTS[2]); });
    bind("hud-goals", function () { if (!inputLocked()) useHotspot(HOTSPOTS[4]); });
    bind("hud-phone", function () { if (!inputLocked()) useHotspot(HOTSPOTS[8]); });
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
    monitorOrigin: monitorOrigin,
    computerActive: function(){return monitorOn;},
    startComputerSequence: startComputerSequence,
    usePlace:function(id){var h=HOTSPOTS.find(function(o){return o.id===id;});if(h)useHotspot(h);},
    standUp: standUp,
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
