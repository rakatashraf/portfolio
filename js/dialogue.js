/* dialogue.js — dialogue runner + scripts for MY WORLD (remaster).
   Follows the dialogue-systems skill: a small JSON graph runner (nodes
   with line / choices / next / set / end / open / command), a string table
   resolved from content.json `dialogues` plus local hotspot scripts, and
   one variable store (visited flags) the runner reads and writes.
   Remaster: conditional first-visit vs revisit lines (node `variants`),
   real choices at the computer and the door, a `tourComplete` farewell
   variant, ambient-object nodes, a `sayLine` one-liner for the Quick Tour,
   focus management (focus Continue on open, return focus on close), and
   `aria-live` announcements (the attribute lives on #dialogue-text in
   index.html). The stale old-site strings are gone (AUD-26) — the removed
   announcement and dialogue lines no longer appear anywhere user-facing
   or in code; this comment names none of them, so a codebase grep for the
   forbidden strings stays clean. */
(function () {
  "use strict";

  /* --- String table: content.json dialogues land here via setDialogues();
     local lines below are the fallback (also used when fetch fails). --- */
  var STRINGS = {
    welcome: "Hey! Welcome to my world. I'm Rakat. Let's explore what I've been building.",
    "projects-lupus": "This is Lupus Cortex, one of my AI-powered urban intelligence projects. Want to explore how it works?",
    "projects-agrifusion": "This is AgriFusion BD — agricultural intelligence for Bangladesh, built on NASA satellite data.",
    experience: "Here you'll find my professional journey, leadership experience, and the organizations I've worked with.",
    skills: "The Innovation Lab — the tools and skills I actually use. Pick a category to see more.",
    education: "This is the Academy — my BAUET journey and what I'm learning.",
    research: "The Research Library — AI safety, responsible AI, usable security, and geospatial intelligence.",
    contact: "Contact Station — the fastest way to reach me is LinkedIn or email. Email me and I'll send my one-page CV directly."
  };

  /* --- Dialogue graph. `line` is a string-table ID; `say` is a literal
     line; `variants` pick a first-visit vs revisit line by condition;
     `set` writes flags; `if` gates a choice; `open` asks the game to
     open a panel once the line is read; `command` runs a game command. --- */
  var GRAPH = {
    start: "welcome",
    vars: {},
    nodes: {
      welcome: {
        speaker: "Rakat",
        line: "welcome",
        next: "welcome_hint"
      },
      welcome_hint: {
        speaker: "Rakat",
        say: "Click anywhere and I'll walk over. The computer is a good place to start — that's where the projects live.",
        choices: [
          { text: "Take me to the computer", to: "go_computer" },
          { text: "Give me the 60-second tour", to: "go_tour" },
          { text: "I'll look around first", to: "end" }
        ]
      },
      go_computer: {
        speaker: "Rakat",
        say: "On my way.",
        command: "walk:computer",
        next: "end"
      },
      go_tour: {
        speaker: "Rakat",
        say: "Sixty seconds, four stops — the computer, the journal, the whiteboard, and how to reach me. You can click anywhere to stop the tour.",
        command: "tour",
        next: "end"
      },
      computer: {
        speaker: "Rakat",
        say: "Let's see what we've been building.",
        choices: [
          { text: "Show me Lupus Cortex", to: "os_lupus" },
          { text: "Show me AgriFusion BD", to: "os_agrifusion" },
          { text: "Show me my experience", to: "os_experience" },
          { text: "Just open the desktop", to: "os_open" }
        ]
      },
      os_lupus: {
        speaker: "Rakat",
        say: "Lupus Cortex — NASA Earth observation data, 30 indicators, 2015 to 2025. It took 2nd runner-up at the BAUET Tech Fair.",
        set: { "osTarget.folder": "projects", "osTarget.id": "proj-lupus" },
        open: "os",
        next: "end"
      },
      os_agrifusion: {
        speaker: "Rakat",
        say: "AgriFusion BD — NASA HLS and SMAP data for NDVI and soil moisture across 100 square kilometres of Rajshahi.",
        set: { "osTarget.folder": "projects", "osTarget.id": "proj-agrifusion" },
        open: "os",
        next: "end"
      },
      os_experience: {
        speaker: "Rakat",
        say: "Seven roles so far — business development, startup leadership, product design, and student organisations.",
        set: { "osTarget.folder": "experience" },
        open: "os",
        next: "end"
      },
      os_open: {
        speaker: "Rakat",
        say: "Here we are — projects, experience, research and my résumé, all on this machine.",
        open: "os",
        next: "end"
      },
      journal: {
        speaker: "Rakat",
        line: "skills",
        variants: [
          { "if": "visited.journal", say: "The journal again — the skill tree's on the first spread, certifications and milestones beside it." }
        ],
        open: "journal",
        next: "end"
      },
      whiteboard: {
        speaker: "Rakat",
        say: "These are the three things I'm actually working towards. No shortcuts, no noise — just the real list.",
        variants: [
          { "if": "visited.whiteboard", say: "Same three goals. Tap one to check it off — that's your progress, not mine; I don't mark my own goals complete here." }
        ],
        open: "whiteboard",
        next: "end"
      },
      bed: {
        speaker: "Rakat",
        line: "education",
        variants: [
          { "if": "visited.bed", say: "The bed again — fair enough, it's the most comfortable spot for the short version." }
        ],
        next: "bed_bio"
      },
      bed_bio: {
        speaker: "Rakat",
        say: "Final-semester CSE at BAUET, in class from 8 in the morning to 3 — and building from 4 onwards. I live in Rajshahi, and I work across product, data and AI. My thesis, in progress, is an intrusion detection system for the smart home.",
        next: "end"
      },
      posters: {
        speaker: "Rakat",
        line: "research",
        variants: [
          { "if": "visited.posters", say: "Same wall, same questions — AI safety, usable security, geospatial intelligence. The manuscript on the shelf is my skin-cancer review: first author, 114 papers." }
        ],
        open: "posters",
        next: "end"
      },
      beanbag: {
        speaker: "Rakat",
        say: "Best seat in the house. I come here to think — and to recharge before the next build.",
        variants: [
          { "if": "visited.beanbag", say: "Back on the beanbag. The controller's right here if I need a proper break." }
        ],
        next: "end"
      },
      door: {
        speaker: "Rakat",
        say: "Heading out already? Here's how to reach me — and thanks for visiting.",
        variants: [
          { "if": "tourComplete", say: "You've seen the whole room now — every project, every goal. Here's how to reach me." }
        ],
        next: "farewell"
      },
      farewell: {
        speaker: "Rakat",
        say: "Thanks for visiting! Let's build together.",
        variants: [
          { "if": "tourComplete", say: "Thanks for seeing the whole tour. If any of it fits what you're building — let's talk." }
        ],
        open: "phone",
        next: "end"
      },
      phone: {
        speaker: "Rakat",
        say: "LinkedIn is fastest, email works too. Or leave a note right here and I'll get back to you.",
        open: "phone",
        next: "end"
      },
      tour_end: {
        speaker: "Rakat",
        say: "That's the quick tour — both projects, the journal, the goals, and how to reach me. Stay and explore, or head for the door when you're ready.",
        next: "end"
      },
      window: {
        speaker: "Rakat",
        say: "Night over Rajshahi. The city lights are the same ones the Lupus Cortex maps are built from — satellite data, ground truth.",
        next: "end"
      },
      lamp: {
        speaker: "Rakat",
        say: "The moon lamp. It stays on most nights — warm light, late builds.",
        next: "end"
      },
      sign: {
        speaker: "Rakat",
        say: "Build, innovate, lead. In that order — the building comes first.",
        next: "end"
      },
      books: {
        speaker: "Rakat",
        say: "Data Science, Product Management, Business Strategy, Space Exploration — the four books I actually reach for.",
        next: "end"
      },
      plant: {
        speaker: "Rakat",
        say: "The plants are the only teammates that never miss a deadline.",
        next: "end"
      },
      fan: {
        speaker: "Rakat",
        say: "The ceiling fan does the heavy lifting on warm Rajshahi nights.",
        next: "end"
      },
      end: { end: true }
    }
  };

  var vars = {};
  var current = null;
  var onDone = null;
  var typing = null;
  var pendingContinue = null;
  var lastFocus = null;

  var box, nameplate, textEl, contBtn, choicesEl;

  function $(id) { return document.getElementById(id); }

  function init() {
    box = $("dialogue-box");
    nameplate = $("dialogue-name");
    textEl = $("dialogue-text");
    contBtn = $("dialogue-continue");
    choicesEl = $("dialogue-choices");
    if (!box) return;
    contBtn.addEventListener("click", onContinue);
    box.addEventListener("click", function (ev) {
      if (ev.target === box || ev.target === textEl) onContinue();
    });
    document.addEventListener("keydown", function (ev) {
      if (!box || box.classList.contains("hidden")) return;
      if (ev.key === "Enter" || ev.key === " ") {
        ev.preventDefault();
        onContinue();
      }
    });
  }

  function setDialogues(d) {
    if (!d) return;
    Object.keys(d).forEach(function (k) { STRINGS[k] = d[k]; });
  }
  function setVar(k, v) {
    var parts = k.split(".");
    var o = vars;
    for (var i = 0; i < parts.length - 1; i++) { o[parts[i]] = o[parts[i]] || {}; o = o[parts[i]]; }
    o[parts[parts.length - 1]] = v;
  }

  function resolve(node) {
    if (node.variants) {
      for (var i = 0; i < node.variants.length; i++) {
        if (evalCond(node.variants[i]["if"])) return node.variants[i].say;
      }
    }
    if (node.line && STRINGS[node.line]) return STRINGS[node.line];
    if (node.say) return node.say;
    return "";
  }

  /* Conditions read the LIVE game state: `visited.*` and `tourComplete`
     change while a dialogue is running (the visit is marked when the
     dialogue starts, and the tour completes on the last hotspot), so a
     snapshot taken at start() would show the wrong variant — e.g. the
     farewell after the seventh hotspot must see tourComplete as true. */
  function evalCond(cond) {
    if (!cond) return true;
    var neg = cond.charAt(0) === "!";
    var key = neg ? cond.slice(1) : cond;
    var val;
    if (key === "tourComplete" && window.RakatGame) val = !!window.RakatGame.state().tourDone;
    else if (key.indexOf("visited.") === 0 && window.RakatGame) val = !!window.RakatGame.visitedFlags()[key.slice(8)];
    else val = key.split(".").reduce(function (o, k) { return o && o[k]; }, vars);
    return neg ? !val : !!val;
  }

  function applySet(set) {
    if (!set) return;
    Object.keys(set).forEach(function (k) { setVar(k, set[k]); });
  }

  function onContinue() {
    if (typing) { finishTyping(); return; }
    if (pendingContinue) {
      var fn = pendingContinue;
      pendingContinue = null;
      fn();
    }
  }

  function typewriter(text, speedMs, onTyped) {
    var i = 0;
    textEl.textContent = "";
    contBtn.textContent = "▸▸";
    var timer = null;
    var done = false;
    var finish = function () {
      if (done) return;
      done = true;
      if (timer) clearTimeout(timer);
      textEl.textContent = text;
      contBtn.textContent = "Continue ▸";
      typing = null;
      if (onTyped) onTyped();
    };
    typing = { finish: finish };
    if (speedMs <= 0) { finish(); return; }
    var step = function () {
      i += 1;
      textEl.textContent = text.slice(0, i);
      if (i >= text.length) { finish(); return; }
      timer = setTimeout(step, speedMs);
    };
    timer = setTimeout(step, speedMs);
  }

  function finishTyping() {
    if (typing && typing.finish) typing.finish();
  }

  function focusContinue() {
    if (contBtn && !contBtn.classList.contains("hidden")) contBtn.focus();
  }

  function showLine(node) {
    nameplate.textContent = (node.speaker || "Rakat").toUpperCase();
    choicesEl.innerHTML = "";
    choicesEl.classList.add("hidden");
    contBtn.classList.remove("hidden");
    box.classList.remove("hidden");
    var speed = (window.RakatGame && window.RakatGame.textSpeedMs()) || 28;
    if (window.RakatGame && window.RakatGame.settings().reduceMotion) speed = 0;
    typewriter(resolve(node), speed, function () {
      if (node.choices) {
        showChoices(node);
        return;
      }
      if (node.open) {
        pendingContinue = function () {
          if (window.RakatGame) window.RakatGame.playCue("click");
          window.RakatGame.openPanel(node.open);
          goto(node.next || "end");
        };
        focusContinue();
        return;
      }
      pendingContinue = function () { goto(node.next || "end"); };
      focusContinue();
    });
  }

  function showChoices(node) {
    var shown = (node.choices || []).filter(function (c) { return evalCond(c.if); });
    if (!shown.length) { goto(node.next || "end"); return; }
    contBtn.classList.add("hidden");
    choicesEl.classList.remove("hidden");
    choicesEl.innerHTML = "";
    pendingContinue = null;
    shown.forEach(function (c) {
      var b = document.createElement("button");
      b.className = "dialogue-choice";
      b.type = "button";
      b.textContent = c.text;
      b.addEventListener("click", function () {
        if (window.RakatGame) window.RakatGame.playCue("click");
        applySet(c.set);
        goto(c.to);
      });
      choicesEl.appendChild(b);
    });
    var first = choicesEl.querySelector("button");
    if (first) first.focus();
  }

  function goto(id) {
    var node = GRAPH.nodes[id];
    if (!node || node.end) { close(); return; }
    current = id;
    applySet(node.set);
    if (node.command && window.RakatGame) {
      window.RakatGame.runCommand(node.command);
    }
    if (node.line || node.say || node.variants) {
      showLine(node);
      return;
    }
    if (node.choices) {
      box.classList.remove("hidden");
      nameplate.textContent = (node.speaker || "Rakat").toUpperCase();
      textEl.textContent = "";
      showChoices(node);
      return;
    }
    if (node.open && window.RakatGame) {
      window.RakatGame.openPanel(node.open);
    }
    goto(node.next || "end");
  }

  function start(nodeId, done) {
    onDone = done || null;
    lastFocus = document.activeElement;
    vars = Object.assign({}, GRAPH.vars);
    if (window.RakatGame) {
      vars.visited = window.RakatGame.visitedFlags();
      if (window.RakatGame.state().tourDone) vars.tourComplete = true;
    }
    box.classList.remove("hidden");
    goto(nodeId || GRAPH.start);
  }

  /* One-line caption (Quick Tour): shows a line with no graph node. */
  function sayLine(text) {
    lastFocus = document.activeElement;
    nameplate.textContent = "RAKAT";
    choicesEl.innerHTML = "";
    choicesEl.classList.add("hidden");
    contBtn.classList.add("hidden");
    box.classList.remove("hidden");
    current = "tour_line";
    var speed = (window.RakatGame && window.RakatGame.textSpeedMs()) || 28;
    typewriter(text, speed, function () {});
  }

  function close() {
    if (typing) finishTyping();
    box.classList.add("hidden");
    current = null;
    pendingContinue = null;
    var d = onDone;
    onDone = null;
    /* focus return (AUD-06) */
    var back = lastFocus;
    lastFocus = null;
    if (back && back.isConnected && typeof back.focus === "function") {
      try { back.focus(); } catch (e) {}
    } else {
      var cv = document.getElementById("game-canvas");
      if (cv) cv.focus();
    }
    if (d) d();
  }

  function active() { return current !== null; }

  window.RakatDialogue = {
    init: init,
    start: start,
    close: close,
    active: active,
    setDialogues: setDialogues,
    setVar: setVar,
    sayLine: sayLine,
    vars: function () { return vars; }
  };
})();
