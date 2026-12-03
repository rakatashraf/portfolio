/* game.js — Rakat World, Phaser 3 top-down village (Slice 2).
   All art is generated procedurally at runtime (no external tiles, no
   copyrighted assets). The player sprite is assets/rakat-sprite.png:
   10 rows x 3 frames of 32x48 — Option C palette (navy sweater, white
   collar, dark jeans, white sneakers), built by scripts/build_sprite.py:
   rows 0-3 walk down/left/right/up (frame 0 idle, 1-2 walk; run reuses
   the walk cycle faster), rows 4-9 talk / think / celebrate / wave /
   jump / interact. See assets/CHARACTER.md.
   The game NEVER gates content: every district links to the plain-HTML
   section of the same name, and Quick Access Mode works without it. */
(function () {
  "use strict";
  var REDUCED = window.matchMedia && window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  var dialogueEl = document.getElementById("dialogue");
  var dialogueText = document.getElementById("dialogue-text");
  var progressEl = document.getElementById("progress");
  var fallback = document.getElementById("game-fallback");

  var DIALOGUES = (window.RAKAT_CONTENT && window.RAKAT_CONTENT.dialogues) || {
    welcome: "Hey! Welcome to my world. I'm Rakat. Let's explore what I've been building.",
    education: "This is the Academy — my BAUET journey and what I'm learning.",
    experience: "Here you'll find my professional journey, leadership experience, and the organizations I've worked with.",
    skills: "The Innovation Lab — the tools and skills I actually use. Pick a category to see more.",
    "projects-lupus": "This is Lupus Cortex, one of my AI-powered urban intelligence projects. Want to explore how it works?",
    "projects-agrifusion": "This is AgriFusion BD — agricultural intelligence for Bangladesh, built on NASA satellite data.",
    research: "The Research Library — AI safety, responsible AI, usable security, and geospatial intelligence.",
    achievements: "Achievement Mountain — competitions and recognition along the way.",
    future: "Future City — where I'm headed next: responsible AI, geospatial intelligence, and building products that matter.",
    contact: "Contact Station — the fastest way to reach me is LinkedIn or email. My CV is one click away."
  };

  /* Districts: x, y, w, h (world px), label, dialogue key, page anchor */
  var DISTRICTS = [
    { id: "home",       x: 700, y: 560, w: 200, h: 120, label: "Home Base",        key: "welcome",            anchor: "#about" },
    { id: "education",  x: 120, y: 120, w: 220, h: 140, label: "Education Academy", key: "education",         anchor: "#education" },
    { id: "experience", x: 1180, y: 120, w: 260, h: 140, label: "Career City",     key: "experience",        anchor: "#experience" },
    { id: "skills",     x: 120, y: 900, w: 220, h: 140, label: "Innovation Lab",   key: "skills",            anchor: "#skills" },
    { id: "lupus",      x: 620, y: 80,  w: 200, h: 120, label: "Lupus Cortex",     key: "projects-lupus",    anchor: "#projects" },
    { id: "agrifusion", x: 1180, y: 900, w: 240, h: 140, label: "AgriFusion BD",    key: "projects-agrifusion", anchor: "#projects" },
    { id: "research",   x: 620, y: 1020, w: 220, h: 120, label: "Research Library", key: "research",         anchor: "#research" },
    { id: "achievements", x: 1380, y: 560, w: 180, h: 120, label: "Achievement Mt.", key: "achievements",    anchor: "#achievements" },
    { id: "contact",    x: 60,  y: 560, w: 180, h: 120, label: "Contact Station",  key: "contact",           anchor: "#contact" }
  ];

  var visited = {};
  try { visited = JSON.parse(localStorage.getItem("rakatworld-visited") || "{}"); } catch (e) { visited = {}; }
  var guideOn = true, paused = false, soundOn = false, volume = 0.5;
  var audioCtx = null, musicTimer = null, gainNode = null;

  function updateProgress() {
    var n = Object.keys(visited).length;
    if (progressEl) progressEl.textContent = "Districts visited: " + n + " / " + DISTRICTS.length;
    try { localStorage.setItem("rakatworld-visited", JSON.stringify(visited)); } catch (e) {}
  }
  function showDialogue(text) {
    if (!dialogueEl) return;
    dialogueText.textContent = text;
    dialogueEl.hidden = false;
    playEmote("talk", 1800);
  }
  function hideDialogue() { if (dialogueEl) dialogueEl.hidden = true; }
  var closeBtn = document.getElementById("dialogue-close");
  if (closeBtn) closeBtn.addEventListener("click", hideDialogue);

  /* --- Tiny WebAudio SFX + optional chiptune loop (no audio files) --- */
  function beep(freq, dur) {
    if (!soundOn) return;
    try {
      audioCtx = audioCtx || new (window.AudioContext || window.webkitAudioContext)();
      gainNode = gainNode || audioCtx.createGain();
      gainNode.gain.value = volume * 0.15;
      gainNode.connect(audioCtx.destination);
      var o = audioCtx.createOscillator(); o.type = "square"; o.frequency.value = freq;
      o.connect(gainNode); o.start(); o.stop(audioCtx.currentTime + (dur || 0.12));
    } catch (e) {}
  }
  function toggleMusic(on) {
    if (!on) { if (musicTimer) { clearInterval(musicTimer); musicTimer = null; } return; }
    var notes = [523, 659, 784, 659, 587, 659, 784, 880];
    var i = 0;
    musicTimer = setInterval(function () { beep(notes[i++ % notes.length], 0.22); }, 260);
  }

  /* --- Joystick (touch) --- */
  var joy = { x: 0, y: 0, active: false };
  var joyEl = document.getElementById("joystick");
  if (joyEl) {
    var stick = joyEl.querySelector(".stick");
    function joyMove(ev) {
      var r = joyEl.getBoundingClientRect();
      var cx = r.left + r.width / 2, cy = r.top + r.height / 2;
      var dx = (ev.clientX - cx) / (r.width / 2), dy = (ev.clientY - cy) / (r.height / 2);
      var len = Math.hypot(dx, dy); if (len > 1) { dx /= len; dy /= len; }
      joy.x = dx; joy.y = dy; joy.active = true;
      if (stick) stick.style.transform = "translate(" + dx * 32 + "px," + dy * 32 + "px)";
    }
    joyEl.addEventListener("pointerdown", function (ev) { joyEl.setPointerCapture(ev.pointerId); joyMove(ev); });
    joyEl.addEventListener("pointermove", function (ev) { if (joy.active) joyMove(ev); });
    ["pointerup", "pointercancel"].forEach(function (t) {
      joyEl.addEventListener(t, function () { joy.x = 0; joy.y = 0; joy.active = false; if (stick) stick.style.transform = ""; });
    });
  }

  window.RakatGame = {
    setDialogues: function (d) { DIALOGUES = Object.assign(DIALOGUES, d); },
    focus: function () { var c = document.getElementById("game-container"); if (c) c.scrollIntoView({ behavior: "smooth" }); }
  };

  if (typeof Phaser === "undefined") {
    if (fallback) fallback.hidden = false;
    return; /* Quick Access Mode still works — game is optional. */
  }

  var WORLD_W = 1600, WORLD_H = 1200;
  var clickTarget = null, player = null, sceneRef = null, emoteUntil = 0;

  /* Play a one-shot emote animation (talk / think / celebrate / wave /
     jump / interact — sprite rows 4-9). Movement cancels it; while it
     runs and the player is idle, update() leaves the animation alone. */
  function playEmote(key, ms) {
    if (!player || !sceneRef) return;
    if (!sceneRef.anims.exists(key)) return;
    emoteUntil = Date.now() + (ms || 1200);
    player.anims.play(key, true);
  }

  function makeTextures(scene) {
    var g = scene.make.graphics({ x: 0, y: 0, add: false });
    g.fillStyle(0x79a85b, 1).fillRect(0, 0, 32, 32);
    g.fillStyle(0x6b9a4e, 1).fillRect(0, 0, 32, 4).fillRect(0, 28, 32, 4);
    g.generateTexture("grass", 32, 32);
    g.clear(); g.fillStyle(0xd9c48a, 1).fillRect(0, 0, 32, 32);
    g.fillStyle(0xc9b478, 1).fillRect(0, 0, 32, 3);
    g.generateTexture("path", 32, 32);
    g.clear(); g.fillStyle(0x5b8dc9, 1).fillRect(0, 0, 32, 32);
    g.fillStyle(0x4a7db8, 1).fillRect(0, 0, 32, 6);
    g.generateTexture("water", 32, 32);
    g.clear(); g.fillStyle(0x2e7d32, 1).fillCircle(16, 14, 13);
    g.fillStyle(0x6d4c41, 1).fillRect(13, 20, 6, 12);
    g.generateTexture("tree", 32, 32);
    g.destroy();
  }

  function buildWorld(scene) {
    // Grass base
    for (var x = 0; x < WORLD_W / 32; x++)
      for (var y = 0; y < WORLD_H / 32; y++)
        scene.add.image(x * 32 + 16, y * 32 + 16, "grass").setDepth(0);
    // Central plaza + cross paths
    for (var px = 0; px < WORLD_W / 32; px++) { scene.add.image(px * 32 + 16, 600, "path").setDepth(1); }
    for (var py = 0; py < WORLD_H / 32; py++) { scene.add.image(800, py * 32 + 16, "path").setDepth(1); }
    // Pond (decor, bottom-left of centre)
    for (var wx = 18; wx < 24; wx++) for (var wy = 26; wy < 30; wy++)
      scene.add.image(wx * 32 + 16, wy * 32 + 16, "water").setDepth(1);
    // Trees around the edges (decor)
    var treeSpots = [[60,60],[1540,60],[60,1140],[1540,1140],[300,300],[1300,300],[300,900],[1300,900],[500,1100],[1100,1100]];
    treeSpots.forEach(function (t) { scene.add.image(t[0], t[1], "tree").setDepth(2); });
    // District buildings: coloured block + roof + label + sign
    var colors = { home: 0x1d3a8a, education: 0x0f766e, experience: 0xb45309, skills: 0x6d28d9, lupus: 0x0e7490, agrifusion: 0x15803d, research: 0x9d174d, achievements: 0xa16207, contact: 0x1e40af };
    DISTRICTS.forEach(function (d) {
      var c = colors[d.id] || 0x334155;
      var body = scene.add.rectangle(d.x + d.w / 2, d.y + d.h / 2, d.w, d.h, c).setDepth(2);
      scene.add.rectangle(d.x + d.w / 2, d.y + 14, d.w, 28, 0x1a2233).setDepth(3);
      var label = scene.add.text(d.x + d.w / 2, d.y + d.h / 2 + 8, d.label, {
        fontFamily: "monospace", fontSize: "15px", color: "#ffffff", align: "center",
        backgroundColor: "rgba(0,0,0,0.45)", padding: { x: 6, y: 3 }
      }).setOrigin(0.5).setDepth(4);
      label.setInteractive({ useHandCursor: true });
      label.on("pointerdown", function () {
        if (d._armed) { location.hash = d.anchor; hideDialogue(); return; }
        visitDistrict(d, scene);
      });
      d.zone = scene.add.zone(d.x + d.w / 2, d.y + d.h / 2, d.w + 60, d.h + 60).setDepth(1);
      scene.physics.add.existing(d.zone, true);
    });
    // Welcome sign at spawn
    scene.add.text(800, 700, "Rakat World — walk to a glowing district!", {
      fontFamily: "monospace", fontSize: "15px", color: "#1a2233",
      backgroundColor: "#f2c94c", padding: { x: 8, y: 5 }
    }).setOrigin(0.5).setDepth(4);
  }

  function visitDistrict(d, scene) {
    var first = !visited[d.id];
    visited[d.id] = true; updateProgress();
    if (guideOn || first) showDialogue(DIALOGUES[d.key] || d.label);
    if (first) playEmote("celebrate", 1200);
    beep(880, 0.15);
    if (scene) {
      var link = scene.add.text(d.x + d.w / 2, d.y - 24, "Open section ↓ (click label again to go)", {
        fontFamily: "monospace", fontSize: "13px", color: "#ffffff",
        backgroundColor: "rgba(29,58,138,0.9)", padding: { x: 6, y: 3 }
      }).setOrigin(0.5).setDepth(5);
      scene.time.delayedCall(4000, function () { link.destroy(); });
      // Second click on the label navigates to the section.
      d._armed = true;
      scene.time.delayedCall(6000, function () { d._armed = false; });
    }
  }

  var config = {
    type: Phaser.AUTO,
    parent: "game-container",
    width: 960, height: 560,
    backgroundColor: "#79a85b",
    physics: { default: "arcade", arcade: { debug: false } },
    scene: {
      preload: function () { this.load.spritesheet("rakat", "assets/rakat-sprite.png", { frameWidth: 32, frameHeight: 48 }); },
      create: function () {
        sceneRef = this;
        makeTextures(this);
        buildWorld(this);
        this.physics.world.setBounds(0, 0, WORLD_W, WORLD_H);
        this.cameras.main.setBounds(0, 0, WORLD_W, WORLD_H);
        player = this.physics.add.sprite(800, 660, "rakat", 0).setScale(2).setDepth(10);
        player.setCollideWorldBounds(true);
        player.body.setSize(20, 30);
        var anims = [
          ["walk-down", 0, 2], ["walk-left", 3, 5], ["walk-right", 6, 8], ["walk-up", 9, 11],
          ["talk", 12, 14], ["think", 15, 17], ["celebrate", 18, 20],
          ["wave", 21, 23], ["jump", 24, 26], ["interact", 27, 29]
        ];
        anims.forEach(function (a) {
          this.anims.create({ key: a[0], frames: this.anims.generateFrameNumbers("rakat", { start: a[1], end: a[2] }), frameRate: REDUCED ? 4 : 8, repeat: -1 });
        }, this);
        playEmote("wave", 1200);
        this.cameras.main.startFollow(player, true, 0.08, 0.08);
        this.cameras.main.setZoom(1);
        this._keys = this.input.keyboard.addKeys("W,A,S,D,UP,DOWN,LEFT,RIGHT,SHIFT");
        // Click-to-move
        this.input.on("pointerdown", function (pointer) {
          if (paused) return;
          var world = this.cameras.main.getWorldPoint(pointer.x, pointer.y);
          clickTarget = { x: world.x, y: world.y };
          hideDialogue();
        }, this);
        this.input.keyboard.on("keydown-E", function () { playEmote("interact", 900); nearestDistrict(); });
        this.input.keyboard.on("keydown-SPACE", function () { playEmote("interact", 900); nearestDistrict(); });
        this.input.keyboard.on("keydown-J", function () { playEmote("jump", 700); beep(520, 0.12); });
        this.input.keyboard.on("keydown-P", function () { togglePause(); });
        this.input.keyboard.on("keydown-F", function () { toggleFullscreen(); });
        this.input.keyboard.on("keydown-M", function () { setSound(!soundOn); });
        updateProgress();
        if (guideOn) showDialogue(DIALOGUES.welcome);
      },
      update: function () {
        if (!player || paused) return;
        var keys = this._keys || this.input.keyboard.addKeys("W,A,S,D,UP,DOWN,LEFT,RIGHT,SHIFT");
        var vx = 0, vy = 0;
        if (keys.A.isDown || keys.LEFT.isDown) vx = -1;
        if (keys.D.isDown || keys.RIGHT.isDown) vx = 1;
        if (keys.W.isDown || keys.UP.isDown) vy = -1;
        if (keys.S.isDown || keys.DOWN.isDown) vy = 1;
        if (joy.active) { vx = joy.x; vy = joy.y; }
        if (vx === 0 && vy === 0 && clickTarget) {
          var dx = clickTarget.x - player.x, dy = clickTarget.y - player.y;
          if (Math.hypot(dx, dy) < 10) { clickTarget = null; }
          else { vx = dx / Math.hypot(dx, dy); vy = dy / Math.hypot(dx, dy); }
        }
        if (vx === 0 && vy === 0) {
          player.setVelocity(0, 0);
          if (Date.now() < emoteUntil) return; // let the emote finish
          player.anims.stop(); player.setFrame(player._lastFrame || 0); return;
        }
        emoteUntil = 0; // moving cancels any emote
        var speed = (keys.SHIFT.isDown ? 260 : 160);
        var len = Math.hypot(vx, vy); vx /= len; vy /= len;
        player.setVelocity(vx * speed, vy * speed);
        var anim, frame;
        if (Math.abs(vx) > Math.abs(vy)) { anim = vx > 0 ? "walk-right" : "walk-left"; frame = vx > 0 ? 6 : 3; }
        else { anim = vy > 0 ? "walk-down" : "walk-up"; frame = vy > 0 ? 0 : 9; }
        player._lastFrame = frame;
        player.anims.play(anim, true);
        // Proximity: entering a district zone triggers its dialogue once per visit.
        DISTRICTS.forEach(function (d) {
          var cx = d.x + d.w / 2, cy = d.y + d.h / 2;
          if (Math.abs(player.x - cx) < d.w / 2 + 30 && Math.abs(player.y - cy) < d.h / 2 + 30) {
            if (!d._inside) { d._inside = true; visitDistrict(d, sceneRef); }
          } else d._inside = false;
        });
      }
    }
  };

  function nearestDistrict() {
    if (!player) return;
    var best = null, bestD = 1e9;
    DISTRICTS.forEach(function (d) {
      var dist = Math.hypot(player.x - (d.x + d.w / 2), player.y - (d.y + d.h / 2));
      if (dist < bestD) { bestD = dist; best = d; }
    });
    if (best && bestD < 260) {
      if (best._armed) { location.hash = best.anchor; hideDialogue(); }
      else visitDistrict(best, sceneRef);
    }
  }
  function togglePause() {
    paused = !paused;
    var b = document.getElementById("btn-pause");
    if (b) { b.textContent = paused ? "Resume" : "Pause"; b.setAttribute("aria-pressed", String(paused)); }
    if (sceneRef) { if (paused) sceneRef.physics.world.pause(); else sceneRef.physics.world.resume(); }
  }
  function toggleFullscreen() {
    var wrap = document.getElementById("game-wrap");
    if (!wrap) return;
    if (document.fullscreenElement) document.exitFullscreen();
    else if (wrap.requestFullscreen) wrap.requestFullscreen();
  }
  function setSound(on) {
    soundOn = on;
    var b = document.getElementById("btn-sound");
    if (b) { b.textContent = "Sound: " + (on ? "on" : "off"); b.setAttribute("aria-pressed", String(on)); }
    toggleMusic(on);
    if (on) beep(660, 0.1);
  }

  /* Toolbar wiring */
  var startBtn = document.getElementById("btn-start");
  var game = null, started = false;
  function startGame() {
    if (started) return; started = true;
    try { game = new Phaser.Game(config); }
    catch (e) { if (fallback) { fallback.hidden = false; fallback.textContent = "Adventure Mode could not start (" + e.message + "). Quick Access Mode below has everything."; } }
    if (startBtn) startBtn.textContent = "Adventure running — walk with WASD / arrows";
  }
  if (startBtn) startBtn.addEventListener("click", startGame);
  var pauseBtn = document.getElementById("btn-pause");
  if (pauseBtn) pauseBtn.addEventListener("click", togglePause);
  var fsBtn = document.getElementById("btn-fullscreen");
  if (fsBtn) fsBtn.addEventListener("click", toggleFullscreen);
  var soundBtn = document.getElementById("btn-sound");
  if (soundBtn) soundBtn.addEventListener("click", function () { setSound(!soundOn); });
  var vol = document.getElementById("volume");
  if (vol) vol.addEventListener("input", function () { volume = vol.value / 100; });
  var guideBtn = document.getElementById("btn-guide");
  if (guideBtn) guideBtn.addEventListener("click", function () {
    guideOn = !guideOn;
    guideBtn.textContent = "Guide: " + (guideOn ? "on" : "off");
    guideBtn.setAttribute("aria-pressed", String(guideOn));
    if (!guideOn) hideDialogue();
  });
  // Auto-start when the visitor scrolls the game into view in Adventure Mode.
  var observer = new IntersectionObserver(function (entries) {
    entries.forEach(function (en) { if (en.isIntersecting && document.body.classList.contains("adventure")) startGame(); });
  }, { threshold: 0.2 });
  var gc = document.getElementById("game-container");
  if (gc) observer.observe(gc);
  updateProgress();
})();
