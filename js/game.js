/* game.js — engine for MY WORLD.
   Vanilla canvas 2D + DOM overlays (deliberate: no engine, no CDN, no vendor
   binary — see 2d/docs/CONTRACT.md). Follows develop-web-game (small deltas,
   render_game_to_text + advanceTime, Playwright verification), game-designer
   (core loop: click -> walk -> talk/panel), game-universe-studio (manifest),
   audio-design (synthesized Web Audio cues, gain <= 0.2). */
(function () {
  "use strict";

  /* --- Geometry: stage 1280x720; scene is the room drawn 1699x720;
     the camera pans x 0..419 and follows Rakat. --- */
  var STAGE_W = 1280, STAGE_H = 720;
  var SCENE_W = 1699, SCENE_H = 720;
  var FLOOR_Y = 655;
  var CHAR_H = 290;
  var WALK_SPEED = 140; // scene px per second
  var SAVE_KEY = "rakatworld-save-v1";

  var canvas, ctx;
  var images = {}; // room, front, three_quarter, side, back, portrait
  var loaded = 0, total = 0;
  var mode = "loading"; // loading | intro | room | os | panel
  var rafId = null;
  var lastT = 0;
  var time = 0; // game clock (seconds)
  var introT = 0;

  var player = {
    x: 700, facing: "front", view: "front",
    moving: false, targetX: null, onArrive: null,
    bobPhase: 0, glanceT: 0, glanceUntil: 0, sitting: false
  };
  var camera = { x: 0 };
  var visited = {};
  var settings = { sound: true, textSpeed: "normal", reduceMotion: false };
  var content = null;

  var motes = [];
  for (var i = 0; i < 24; i++) {
    motes.push({
      x: 100 + Math.random() * 1500,
      y: 120 + Math.random() * 500,
      r: 0.8 + Math.random() * 1.8,
      speed: 4 + Math.random() * 8,
      phase: Math.random() * Math.PI * 2,
      alpha: 0.05 + Math.random() * 0.09
    });
  }

  /* --- Hotspots (scene coords). action: dialogue node id. --- */
  var HOTSPOTS = [
    { id: "bed", label: "Bed — About me", rect: [340, 420, 640, 660], approach: 500, node: "bed" },
    { id: "posters", label: "Posters — Research interests", rect: [290, 240, 470, 420], approach: 400, node: "posters" },
    { id: "journal", label: "Bookshelf — My journal", rect: [620, 260, 740, 460], approach: 690, node: "journal" },
    { id: "computer", label: "Computer — Discover my projects", rect: [780, 300, 1010, 480], approach: 890, node: "computer" },
    { id: "whiteboard", label: "Whiteboard — Explore my goals", rect: [1130, 190, 1290, 420], approach: 1210, node: "whiteboard" },
    { id: "beanbag", label: "Beanbag — Take a break", rect: [1320, 520, 1500, 660], approach: 1410, node: "beanbag" },
    { id: "door", label: "Door — Say goodbye", rect: [1460, 280, 1580, 560], approach: 1500, node: "door" }
  ];
  var PANEL_TO_HOTSPOT = { os: "computer", journal: "journal", whiteboard: "whiteboard", posters: "posters", phone: "door" };

  /* --- Audio (synthesized, Web Audio only). --- */
  var audioCtx = null;
  function ensureAudio() {
    if (!audioCtx) {
      try { audioCtx = new (window.AudioContext || window.webkitAudioContext)(); } catch (e) { audioCtx = null; }
    }
    if (audioCtx && audioCtx.state === "suspended") audioCtx.resume();
    return audioCtx;
  }
  function playCue(name) {
    if (!settings.sound) return;
    var ac = ensureAudio();
    if (!ac) return;
    var t = ac.currentTime;
    function tone(type, f0, f1, dur, gain, delay) {
      var o = ac.createOscillator(), g = ac.createGain();
      o.type = type;
      o.frequency.setValueAtTime(f0, t + (delay || 0));
      if (f1 && f1 !== f0) o.frequency.exponentialRampToValueAtTime(Math.max(20, f1), t + (delay || 0) + dur);
      g.gain.setValueAtTime(0, t + (delay || 0));
      g.gain.linearRampToValueAtTime(gain, t + (delay || 0) + 0.01);
      g.gain.exponentialRampToValueAtTime(0.0001, t + (delay || 0) + dur);
      o.connect(g); g.connect(ac.destination);
      o.start(t + (delay || 0));
      o.stop(t + (delay || 0) + dur + 0.05);
    }
    if (name === "click") tone("square", 880, 660, 0.06, 0.06);
    else if (name === "footstep") tone("sine", 120 + Math.random() * 20, 70, 0.09, 0.10);
    else if (name === "page") tone("triangle", 300, 180, 0.12, 0.08);
    else if (name === "chime") { tone("sine", 880, 880, 0.15, 0.10); tone("sine", 1320, 1320, 0.3, 0.08, 0.12); }
    else if (name === "farewell") { tone("sine", 660, 660, 0.2, 0.08); tone("sine", 990, 990, 0.35, 0.08, 0.18); }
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
    o.connect(g); g.connect(ac.destination);
    o.start(); lfo.start();
  }

  /* --- Save / load --- */
  function save() {
    try {
      localStorage.setItem(SAVE_KEY, JSON.stringify({
        version: 1, visited: visited, playerX: Math.round(player.x), settings: settings
      }));
    } catch (e) {}
  }
  function load() {
    try {
      var s = JSON.parse(localStorage.getItem(SAVE_KEY) || "null");
      if (!s) return null;
      visited = s.visited || {};
      settings = Object.assign({ sound: true, textSpeed: "normal", reduceMotion: false }, s.settings || {});
      if (s.playerX) player.x = s.playerX;
      return s;
    } catch (e) { return null; }
  }

  /* --- Asset loading --- */
  var ASSETS = [
    ["room", "assets/room.jpg"],
    ["front", "assets/character/front.png"],
    ["three_quarter", "assets/character/three_quarter.png"],
    ["side", "assets/character/side.png"],
    ["back", "assets/character/back.png"],
    ["portrait", "assets/rakat-photo.png"]
  ];
  function loadAssets(onDone) {
    total = ASSETS.length;
    loaded = 0;
    var bar = document.getElementById("loading-bar-fill");
    var label = document.getElementById("loading-label");
    ASSETS.forEach(function (a) {
      var img = new Image();
      img.onload = function () {
        images[a[0]] = img;
        loaded += 1;
        if (bar) bar.style.width = Math.round(loaded / total * 100) + "%";
        if (label) label.textContent = "Loading the room… " + loaded + "/" + total;
        if (loaded === total) onDone();
      };
      img.onerror = function () {
        // Room image is essential; character views degrade to a silhouette.
        loaded += 1;
        if (a[0] === "room") showLoadError();
        if (loaded === total) onDone();
      };
      img.src = a[1];
    });
  }
  function showLoadError() {
    var err = document.getElementById("loading-error");
    if (err) err.classList.remove("hidden");
  }

  /* --- Stage scaling (letterboxed 16:9) --- */
  function fitStage() {
    var stage = document.getElementById("stage");
    var scale = Math.min(window.innerWidth / STAGE_W, window.innerHeight / STAGE_H);
    stage.style.transform = "translate(-50%, -50%) scale(" + scale + ")";
  }

  /* --- Update / render --- */
  function update(dt) {
    time += dt;
    // walking
    if (player.moving && player.targetX != null) {
      var dx = player.targetX - player.x;
      var step = WALK_SPEED * dt;
      if (Math.abs(dx) <= step) {
        player.x = player.targetX;
        player.moving = false;
        player.targetX = null;
        player.view = "front";
        player.facing = "front";
        var cb = player.onArrive;
        player.onArrive = null;
        if (cb) cb();
      } else {
        player.x += Math.sign(dx) * step;
        player.view = "side";
        player.facing = dx > 0 ? "right" : "left";
        var prevStep = Math.floor(player.bobPhase / Math.PI);
        player.bobPhase += dt * 9;
        // footstep cue roughly every half-bob
        if (Math.floor(player.bobPhase / Math.PI) !== prevStep) {
          playCue("footstep");
        }
      }
    } else if (!settings.reduceMotion) {
      player.bobPhase += dt * 1.6; // idle breathing
      // occasional glance around (life-sim beat)
      if (time > player.glanceT) {
        player.glanceUntil = time + 2;
        player.glanceT = time + 11 + Math.random() * 6;
      }
      player.view = (time < player.glanceUntil) ? "three_quarter" : "front";
    }
    // camera follows
    var targetCam = Math.max(0, Math.min(SCENE_W - STAGE_W, player.x - STAGE_W / 2));
    camera.x += (targetCam - camera.x) * Math.min(1, dt * 5);
    // dust motes drift
    if (!settings.reduceMotion) {
      motes.forEach(function (m) {
        m.y -= m.speed * dt * 0.3;
        m.x += Math.sin(time * 0.4 + m.phase) * 6 * dt;
        if (m.y < 100) { m.y = 640; m.x = 100 + Math.random() * 1500; }
      });
    }
    // intro fade
    if (mode === "intro") {
      introT += dt;
      if (introT > 2.1) {
        mode = "room";
        startDialogue("welcome");
      }
    }
  }

  function drawWhiteboardPatch() {
    // The board in the shipped room.jpg is blank; draw the 3 verified goals.
    // Clipped to the board interior so text can never spill onto the wall.
    // All coords are scene coords: translate by the camera like the room.
    var x0 = 1136, y0 = 183, x1 = 1283, y1 = 406;
    var goals = (window.RakatPanels && window.RakatPanels.goals()) || [];
    ctx.save();
    ctx.translate(-camera.x, 0);
    ctx.beginPath();
    ctx.rect(x0, y0, x1 - x0, y1 - y0);
    ctx.clip();
    ctx.fillStyle = "#2b2b33";
    ctx.font = "bold 14px Georgia, serif";
    ctx.fillText("Goals", x0 + 8, y0 + 19);
    ctx.font = "10px 'Segoe Print','Bradley Hand','Comic Sans MS',cursive";
    var y = y0 + 40;
    goals.forEach(function (g) {
      ctx.strokeStyle = "#2b2b33";
      ctx.lineWidth = 1.2;
      ctx.strokeRect(x0 + 8, y - 8, 9, 9);
      ctx.fillStyle = "#2b2b33";
      var lines = wrapText(g.text, 104);
      lines.forEach(function (ln, i) { ctx.fillText(ln, x0 + 22, y + i * 11); });
      y += 11 * lines.length + 13;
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

  function drawCharacter() {
    var img = images[player.view] || images.front;
    if (!img) {
      // silhouette fallback if a view failed to load
      ctx.save();
      ctx.fillStyle = "#2b2b33";
      ctx.beginPath();
      ctx.ellipse(player.x - camera.x, FLOOR_Y - 140, 42, 140, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
      return;
    }
    var scale = (player.sitting ? CHAR_H * 0.78 : CHAR_H) / img.naturalHeight;
    var w = img.naturalWidth * scale;
    var h = player.sitting ? CHAR_H * 0.78 : CHAR_H;
    var bob = settings.reduceMotion ? 0 : Math.sin(player.bobPhase) * (player.moving ? 5 : 1.5);
    var tilt = settings.reduceMotion ? 0 : (player.moving ? Math.sin(player.bobPhase) * 0.026 : 0);
    var sx = player.x - camera.x;
    // shadow
    ctx.save();
    ctx.fillStyle = "rgba(10,6,4,0.28)";
    ctx.beginPath();
    ctx.ellipse(sx, FLOOR_Y + 4, 34 - Math.abs(bob) * 0.8, 8, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
    // body
    ctx.save();
    ctx.translate(sx, FLOOR_Y - h + bob);
    ctx.rotate(tilt);
    if (player.view === "side" && player.facing === "left") {
      ctx.translate(w, 0);
      ctx.scale(-1, 1);
    }
    ctx.drawImage(img, -w / 2, 0, w, h);
    ctx.restore();
  }

  function render() {
    if (!ctx) return;
    ctx.clearRect(0, 0, STAGE_W, STAGE_H);
    // room
    if (images.room) {
      ctx.drawImage(images.room, -camera.x, 0, SCENE_W, SCENE_H);
    } else {
      ctx.fillStyle = "#1a1410";
      ctx.fillRect(0, 0, STAGE_W, STAGE_H);
    }
    // warm light flicker (fairy lights / lamp)
    if (!settings.reduceMotion) {
      ctx.save();
      ctx.globalCompositeOperation = "lighter";
      var glows = [[400, 210, 90], [580, 445, 70], [1250, 200, 80]];
      glows.forEach(function (g, i) {
        var a = 0.05 + 0.035 * Math.sin(time * 2.1 + i * 2.4);
        var grad = ctx.createRadialGradient(g[0] - camera.x, g[1], 4, g[0] - camera.x, g[1], g[2]);
        grad.addColorStop(0, "rgba(255,190,90," + a + ")");
        grad.addColorStop(1, "rgba(255,190,90,0)");
        ctx.fillStyle = grad;
        ctx.fillRect(g[0] - camera.x - g[2], g[1] - g[2], g[2] * 2, g[2] * 2);
      });
      ctx.restore();
    }
    // whiteboard goals patch
    if (images.room) drawWhiteboardPatch();
    // dust motes
    if (!settings.reduceMotion) {
      ctx.save();
      motes.forEach(function (m) {
        ctx.globalAlpha = m.alpha * (0.7 + 0.3 * Math.sin(time + m.phase));
        ctx.fillStyle = "#ffe9b0";
        ctx.beginPath();
        ctx.arc(m.x - camera.x, m.y, m.r, 0, Math.PI * 2);
        ctx.fill();
      });
      ctx.restore();
    }
    drawCharacter();
    // intro black fade + lights-on warm wash
    if (mode === "intro") {
      var blackA = Math.max(0, 1 - introT / 1.2);
      var warmA = Math.max(0.12, 0.55 - introT * 0.45);
      if (blackA > 0) {
        ctx.fillStyle = "rgba(5,3,2," + blackA + ")";
        ctx.fillRect(0, 0, STAGE_W, STAGE_H);
      } else if (warmA > 0.12) {
        ctx.fillStyle = "rgba(255,170,80," + (warmA - 0.12) + ")";
        ctx.fillRect(0, 0, STAGE_W, STAGE_H);
      }
    }
  }

  function loop(t) {
    rafId = requestAnimationFrame(loop);
    var dt = Math.min(0.05, (t - lastT) / 1000 || 0.016);
    lastT = t;
    update(dt);
    render();
  }

  /* --- Input: hover tooltips + click-to-move / hotspot use --- */
  function canvasPos(ev) {
    var r = canvas.getBoundingClientRect();
    return {
      x: (ev.clientX - r.left) * (STAGE_W / r.width),
      y: (ev.clientY - r.top) * (STAGE_H / r.height)
    };
  }
  function hotspotAt(mx, my) {
    var sx = mx + camera.x;
    for (var i = 0; i < HOTSPOTS.length; i++) {
      var h = HOTSPOTS[i];
      if (sx >= h.rect[0] && sx <= h.rect[2] && my >= h.rect[1] && my <= h.rect[3]) return h;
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
        tip.style.left = (p.x + 14) + "px";
        tip.style.top = (p.y - 10) + "px";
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
      var p = canvasPos(ev);
      var h = hotspotAt(p.x, p.y);
      if (h) {
        walkTo(h.approach, function () { startDialogue(h.node); });
      } else {
        var sx = Math.max(120, Math.min(1600, p.x + camera.x));
        walkTo(sx, null);
      }
    });
  }

  function walkTo(sceneX, onArrive) {
    player.sitting = false;
    player.targetX = sceneX;
    player.moving = true;
    player.onArrive = onArrive || null;
  }

  function startDialogue(nodeId) {
    // only hotspot visits count toward the tour (welcome/phone are not hotspots)
    var isHotspot = HOTSPOTS.some(function (h) { return h.id === nodeId; });
    if (isHotspot) {
      visited[nodeId] = true;
      save();
      updateHud();
    }
    // beanbag: Rakat sits (front view at 0.78 scale) until the dialogue ends
    var done = null;
    if (nodeId === "beanbag") {
      player.sitting = true;
      done = function () { player.sitting = false; };
    }
    if (window.RakatDialogue) window.RakatDialogue.start(nodeId, done);
  }

  function openPanel(name) {
    if (PANEL_TO_HOTSPOT[name]) {
      visited[PANEL_TO_HOTSPOT[name]] = true;
      save();
      updateHud();
    }
    if (name === "os") {
      if (window.RakatOS) window.RakatOS.open();
      return;
    }
    if (window.RakatPanels) window.RakatPanels.open(name);
  }

  function runCommand(cmd) {
    var parts = cmd.split(":");
    if (parts[0] === "walk" && parts[1]) {
      var h = null;
      HOTSPOTS.forEach(function (x) { if (x.id === parts[1]) h = x; });
      if (h) walkTo(h.approach, function () { startDialogue(h.node); });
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
    fitStage();
    window.addEventListener("resize", fitStage);
    var saved = load();
    var enterBtn = document.getElementById("enter-room");
    var continueBtn = document.getElementById("continue-game");
    if (saved) continueBtn.classList.remove("hidden");
    if (window.RakatDialogue) window.RakatDialogue.init();
    if (window.RakatOS) window.RakatOS.init();
    if (window.RakatPanels) window.RakatPanels.init();
    bindInput();
    bindHud();
    loadAssets(function () {
      document.getElementById("loading-label").textContent = "The room is ready.";
      enterBtn.disabled = false;
      if (saved) continueBtn.disabled = false;
    });
    enterBtn.addEventListener("click", function () {
      startIntro(false);
    });
    continueBtn.addEventListener("click", function () {
      startIntro(true);
    });
    updateHud();
    lastT = performance.now();
    rafId = requestAnimationFrame(loop);
  }

  function startIntro(isContinue) {
    ensureAudio();
    roomTone();
    playCue("click");
    document.getElementById("loading-screen").classList.add("hidden");
    mode = "intro";
    introT = 0;
    if (!isContinue) {
      player.x = 700;
      visited = {};
      save();
      updateHud();
    }
  }

  function bindHud() {
    function bind(id, fn) {
      var el = document.getElementById(id);
      if (el) el.addEventListener("click", function () { ensureAudio(); fn(); });
    }
    bind("hud-journal", function () { if (!inputLocked()) openPanel("journal"); });
    bind("hud-goals", function () { if (!inputLocked()) openPanel("whiteboard"); });
    bind("hud-phone", function () { if (!inputLocked()) startDialogue("phone"); });
    bind("hud-sound", function () {
      settings.sound = !settings.sound;
      save();
      syncSoundBtn();
    });
    bind("hud-settings", function () { if (!inputLocked()) openPanel("settings"); });
    bind("hud-help", function () { if (!inputLocked()) openPanel("help"); });
    syncSoundBtn();
  }
  function syncSoundBtn() {
    var b = document.getElementById("hud-sound");
    if (b) b.textContent = settings.sound ? "♪ Sound on" : "♪ Sound off";
  }

  /* --- Test hooks (develop-web-game) --- */
  function renderGameToText() {
    return JSON.stringify({
      mode: mode,
      player: { x: Math.round(player.x), y: FLOOR_Y, facing: player.facing, view: player.view, moving: player.moving },
      camera: { x: Math.round(camera.x) },
      openPanel: (window.RakatPanels && window.RakatPanels.isOpen()) ? "panel" : ((window.RakatOS && window.RakatOS.isOpen()) ? "os" : null),
      dialogueActive: !!(window.RakatDialogue && window.RakatDialogue.active()),
      visited: Object.keys(visited).sort(),
      visitedCount: Object.keys(visited).length,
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
    startDialogue: startDialogue,
    openPanel: openPanel,
    runCommand: runCommand,
    setMode: setMode,
    playCue: playCue,
    textSpeedMs: textSpeedMs,
    visitedFlags: function () { return Object.assign({}, visited); },
    settings: function () { return Object.assign({}, settings); },
    setSound: function (v) { settings.sound = !!v; save(); syncSoundBtn(); },
    setTextSpeed: function (v) { settings.textSpeed = v; save(); },
    setReduceMotion: function (v) { settings.reduceMotion = !!v; save(); },
    setContent: function (d) { content = d; },
    state: function () { return { mode: mode, x: player.x, visited: visited }; },
    updateHud: updateHud
  };
  window.render_game_to_text = renderGameToText;
  window.advanceTime = advanceTime;

  document.addEventListener("DOMContentLoaded", boot);
})();
