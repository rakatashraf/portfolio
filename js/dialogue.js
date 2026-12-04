/* dialogue.js — dialogue runner + scripts for MY WORLD.
   Follows the dialogue-systems skill: a small JSON graph runner (nodes with
   line / choices / next / set / end / open / command), a string table
   resolved from content.json `dialogues` plus local hotspot scripts, and one
   variable store (visited flags) the runner reads and writes. No Ink/Yarn —
   the graph is small and the site must stay dependency-free.
   Continue is a tiny state machine: typing -> click completes the line;
   waiting -> click runs the pending action (advance / open panel / choices). */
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
    achievements: "Achievement Mountain — competitions and recognition along the way.",
    research: "The Research Library — AI safety, responsible AI, usable security, and geospatial intelligence.",
    contact: "Contact Station — the fastest way to reach me is LinkedIn or email. My CV is one click away.",
    future: "Future City — where I'm headed next: responsible AI, geospatial intelligence, and building products that matter."
  };

  /* --- Dialogue graph. `line` is a string-table ID; `say` is a literal
     line. `set` writes flags; `if` gates a choice; `open` asks the game to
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
          { text: "I'll look around first", to: "end" }
        ]
      },
      go_computer: {
        speaker: "Rakat",
        say: "On my way.",
        command: "walk:computer",
        next: "end"
      },
      computer: {
        speaker: "Rakat",
        say: "Let's see what we've been building.",
        open: "os",
        next: "end"
      },
      journal: {
        speaker: "Rakat",
        line: "skills",
        open: "journal",
        next: "end"
      },
      whiteboard: {
        speaker: "Rakat",
        say: "These are the three things I'm actually working towards. No shortcuts, no noise — just the real list.",
        open: "whiteboard",
        next: "end"
      },
      bed: {
        speaker: "Rakat",
        line: "education",
        next: "bed_bio"
      },
      bed_bio: {
        speaker: "Rakat",
        say: "Final-semester CSE at BAUET, in class from 8 in the morning to 3 — and building from 4 onwards. I live in Rajshahi, and I work across product, data and AI.",
        next: "end"
      },
      posters: {
        speaker: "Rakat",
        line: "research",
        open: "posters",
        next: "end"
      },
      beanbag: {
        speaker: "Rakat",
        say: "Best seat in the house. I come here to think — and to recharge before the next build.",
        next: "end"
      },
      door: {
        speaker: "Rakat",
        say: "Heading out already? Here's how to reach me — and thanks for visiting.",
        next: "farewell"
      },
      farewell: {
        speaker: "Rakat",
        say: "Thanks for visiting! Let's build together.",
        open: "phone",
        next: "end"
      },
      phone: {
        speaker: "Rakat",
        say: "LinkedIn is fastest, email works too. Or leave a note right here and I'll get back to you.",
        open: "phone",
        next: "end"
      },
      end: { end: true }
    }
  };

  var vars = {};
  var current = null;
  var onDone = null;
  var typing = null; // { timer, finish }
  var pendingContinue = null; // function to run on Continue once the line is fully shown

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

  function resolve(node) {
    if (node.line && STRINGS[node.line]) return STRINGS[node.line];
    if (node.say) return node.say;
    return "";
  }

  function evalCond(cond) {
    if (!cond) return true;
    var neg = cond.charAt(0) === "!";
    var key = neg ? cond.slice(1) : cond;
    var val = key.split(".").reduce(function (o, k) { return o && o[k]; }, vars);
    return neg ? !val : !!val;
  }

  function applySet(set) {
    if (!set) return;
    Object.keys(set).forEach(function (k) {
      var parts = k.split(".");
      var o = vars;
      for (var i = 0; i < parts.length - 1; i++) {
        o[parts[i]] = o[parts[i]] || {};
        o = o[parts[i]];
      }
      o[parts[parts.length - 1]] = set[k];
    });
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

  function showLine(node) {
    nameplate.textContent = (node.speaker || "Rakat").toUpperCase();
    choicesEl.innerHTML = "";
    choicesEl.classList.add("hidden");
    contBtn.classList.remove("hidden");
    box.classList.remove("hidden");
    var speed = (window.RakatGame && window.RakatGame.textSpeedMs()) || 28;
    typewriter(resolve(node), speed, function () {
      // line fully shown: decide what Continue does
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
        return;
      }
      pendingContinue = function () { goto(node.next || "end"); };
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
  }

  function goto(id) {
    var node = GRAPH.nodes[id];
    if (!node || node.end) { close(); return; }
    current = id;
    applySet(node.set);
    if (node.command && window.RakatGame) {
      window.RakatGame.runCommand(node.command);
    }
    if (node.line || node.say) {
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
    vars = Object.assign({}, GRAPH.vars);
    if (window.RakatGame) {
      vars.visited = window.RakatGame.visitedFlags();
    }
    box.classList.remove("hidden");
    goto(nodeId || GRAPH.start);
  }

  function close() {
    if (typing) finishTyping();
    box.classList.add("hidden");
    current = null;
    pendingContinue = null;
    var d = onDone;
    onDone = null;
    if (d) d();
  }

  function active() { return current !== null; }

  window.RakatDialogue = {
    init: init,
    start: start,
    close: close,
    active: active,
    setDialogues: setDialogues,
    vars: function () { return vars; }
  };
})();
