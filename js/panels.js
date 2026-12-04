/* panels.js — journal, whiteboard, posters, phone/contact, settings, help.
   All panels are real DOM inside the game universe (game-ui-ux: layout,
   scaling, focus, accessibility minimums). Content comes from content.json
   via setContent(); the 3 whiteboard goals are the verified goals from the
   record (MEMORY.md) — they are NOT in content.json yet and must move there
   via admin; they are hard-coded here with that citation, never invented. */
(function () {
  "use strict";

  var data = null;
  var currentPanel = null;
  var journalPage = 0;

  /* The 3 verified goals ONLY (MEMORY.md — Rakat's real goals).
     NEVER add the reference image's list (DU IBA MBA, INSEAD/LBS, etc.). */
  var GOALS = [
    { id: "goal-bmi", text: "BMI 23 — a lean, athletic build" },
    { id: "goal-money", text: "Money under control — debt-free, with savings" },
    { id: "goal-skills", text: "Parallel skill growth — blockchain, cybersecurity, design, sales" }
  ];

  function $(id) { return document.getElementById(id); }
  function esc(s) { return String(s == null ? "" : s).replace(/[&<>"']/g, function (c) { return { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]; }); }
  function fmtDate(d) {
    if (!d) return "";
    var p = String(d).split("-");
    var MONTHS = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];
    if (p.length >= 2) return MONTHS[Number(p[1]) - 1] + " " + p[0];
    return String(d);
  }
  function published(rows) {
    return (rows || []).filter(function (r) { return r.status === "published"; });
  }
  function goalsChecked() {
    try {
      var s = JSON.parse(localStorage.getItem("rakatworld-goals") || "{}");
      return s;
    } catch (e) { return {}; }
  }
  function saveGoals(s) {
    try { localStorage.setItem("rakatworld-goals", JSON.stringify(s)); } catch (e) {}
  }

  function init() {
    document.querySelectorAll("[data-close-panel]").forEach(function (b) {
      b.addEventListener("click", function () { close(); });
    });
    document.addEventListener("keydown", function (ev) {
      if (ev.key === "Escape" && currentPanel) close();
    });
    // journal paging
    var prev = $("journal-prev"), next = $("journal-next");
    if (prev) prev.addEventListener("click", function () { journalPage = Math.max(0, journalPage - 1); renderJournal(); });
    if (next) next.addEventListener("click", function () { journalPage = Math.min(1, journalPage + 1); renderJournal(); });
    // settings
    var sound = $("setting-sound"), motion = $("setting-motion");
    if (sound) sound.addEventListener("click", function () {
      var g = window.RakatGame;
      if (!g) return;
      g.setSound(!g.settings().sound);
      syncSettings();
    });
    if (motion) motion.addEventListener("click", function () {
      var g = window.RakatGame;
      if (!g) return;
      g.setReduceMotion(!g.settings().reduceMotion);
      syncSettings();
    });
    document.querySelectorAll("[data-text-speed]").forEach(function (b) {
      b.addEventListener("click", function () {
        var g = window.RakatGame;
        if (!g) return;
        g.setTextSpeed(b.getAttribute("data-text-speed"));
        syncSettings();
      });
    });
    var restart = $("setting-restart");
    if (restart) restart.addEventListener("click", function () {
      try {
        localStorage.removeItem("rakatworld-save-v1");
        localStorage.removeItem("rakatworld-goals");
      } catch (e) {}
      window.location.reload();
    });
  }

  function setContent(d) {
    data = d;
    renderJournal();
    renderPosters();
    renderPhone();
  }

  function open(name) {
    close(true);
    currentPanel = name;
    var el = document.querySelector("[data-panel='" + name + "']");
    if (!el) return;
    if (name === "journal") { journalPage = 0; renderJournal(); }
    if (name === "whiteboard") renderWhiteboard();
    if (name === "settings") syncSettings();
    el.classList.remove("hidden");
    $("panel-overlay").classList.remove("hidden");
    if (window.RakatGame) window.RakatGame.setMode("panel");
    if (window.RakatGame) window.RakatGame.playCue("page");
    var first = el.querySelector("button");
    if (first) first.focus();
  }

  function close(silent) {
    document.querySelectorAll("[data-panel]").forEach(function (el) { el.classList.add("hidden"); });
    var ov = $("panel-overlay");
    if (ov) ov.classList.add("hidden");
    if (currentPanel && !silent) {
      if (window.RakatGame) window.RakatGame.setMode("room");
      if (window.RakatGame) window.RakatGame.playCue("click");
    }
    currentPanel = null;
  }

  function isOpen() { return currentPanel !== null; }

  /* --- Journal: two spreads. Spread 0: skill tree + Skill Journal.
     Spread 1: education (Academy) + milestones. --- */
  function renderJournal() {
    var left = $("journal-left"), right = $("journal-right");
    if (!left || !right || !data) return;
    if (journalPage === 0) {
      left.innerHTML = "<h3>Programming</h3><div class='skill-tree'>" +
        "<div class='tree-root'>My Skills</div>" +
        // NB: skills rows in content.json carry no `status` field, so they
        // are NOT filtered by published() (unlike experiences/projects).
        (data.skills || []).map(function (cat) {
          return "<div class='tree-branch'><h4>" + esc(cat.category) + "</h4><div class='tree-leaves'>" +
            (cat.items || []).map(function (it) { return "<span class='tree-leaf'>" + esc(it) + "</span>"; }).join("") +
            "</div></div>";
        }).join("") + "</div>";
      var certs = published(data.certifications);
      var ach = published(data.achievements);
      right.innerHTML = "<h3>Skill Journal</h3>" +
        "<h4>Certifications</h4>" +
        (certs.length ? "<ul>" + certs.map(function (c) {
          return "<li><strong>" + esc(c.title) + "</strong> — " + esc(c.issuer) +
            (c.verify_url ? " · <a href='" + esc(c.verify_url) + "' target='_blank' rel='noopener'>Verify ↗</a>" : "") + "</li>";
        }).join("") + "</ul>" : "<p>None yet.</p>") +
        "<h4>Milestones</h4>" +
        (ach.length ? "<ul>" + ach.map(function (a) {
          return "<li><strong>" + esc(a.title) + "</strong> — " + esc(a.description || "") + "</li>";
        }).join("") + "</ul>" : "<p>None yet.</p>");
      $("journal-page-label").textContent = "Page 1 of 2";
    } else {
      var edu = (data.education || [])[0] || {};
      left.innerHTML = "<h3>The Academy</h3>" +
        "<p><strong>" + esc(edu.degree || "") + "</strong></p>" +
        "<p>" + esc(edu.institution || "") + "</p>" +
        "<p>" + esc(fmtDate(edu.start_date)) + (edu.end_date ? " – " + esc(fmtDate(edu.end_date)) : "") + "</p>" +
        "<p>Final semester. Classes 8 AM – 3 PM; available for work from 4 PM. Based in Rajshahi, Bangladesh.</p>";
      right.innerHTML = "<h3>What I'm learning</h3>" +
        "<p>Product management, business development, data analytics and AI — and how they fit together in real products.</p>" +
        "<h4>Research interests</h4><p>" + esc((data.research_interests || []).join(" · ")) + "</p>";
      $("journal-page-label").textContent = "Page 2 of 2";
    }
  }

  /* --- Whiteboard: exactly the 3 verified goals. Checks animate in. --- */
  function renderWhiteboard() {
    var list = $("whiteboard-list");
    if (!list) return;
    var checked = goalsChecked();
    list.innerHTML = GOALS.map(function (g) {
      var on = !!checked[g.id];
      return "<li><button type='button' class='wb-goal' data-goal='" + g.id + "' aria-pressed='" + on + "'>" +
        "<span class='wb-box'>" + (on ?
          "<svg viewBox='0 0 24 24' class='wb-check'><path d='M4 13 L10 19 L20 6' fill='none' stroke='#2e7d32' stroke-width='3' stroke-linecap='round'/></svg>" : "") +
        "</span><span class='wb-text'>" + esc(g.text) + "</span></button></li>";
    }).join("");
    var n = GOALS.filter(function (g) { return checked[g.id]; }).length;
    $("whiteboard-progress").textContent = n + " of 3 checked — the real list, nothing else.";
    list.querySelectorAll(".wb-goal").forEach(function (b) {
      b.addEventListener("click", function () {
        var s = goalsChecked();
        var id = b.getAttribute("data-goal");
        s[id] = !s[id];
        saveGoals(s);
        if (window.RakatGame) window.RakatGame.playCue(s[id] ? "chime" : "click");
        renderWhiteboard();
      });
    });
  }

  /* --- Posters: research interests as poster cards. --- */
  function renderPosters() {
    var grid = $("posters-grid");
    if (!grid || !data) return;
    grid.innerHTML = (data.research_interests || []).map(function (r) {
      return "<article class='poster-card'><h4>" + esc(r) + "</h4></article>";
    }).join("") +
    "<p class='panel-note'>No publications or papers supplied yet — when there are, they'll hang here first.</p>";
  }

  /* --- Phone: contact rows + form. --- */
  function renderPhone() {
    var rows = $("phone-rows");
    if (!rows || !data) return;
    var p = data.profile || {};
    rows.innerHTML =
      "<a class='phone-row' href='" + esc(p.linkedin || "https://www.linkedin.com/in/rakatashraf1") + "' target='_blank' rel='noopener'><span class='phone-icon'>in</span><span>LinkedIn</span><span class='phone-handle'>/in/rakatashraf1</span></a>" +
      "<a class='phone-row' href='" + esc(p.github || "https://github.com/rakatashraf") + "' target='_blank' rel='noopener'><span class='phone-icon'>GH</span><span>GitHub</span><span class='phone-handle'>@rakatashraf</span></a>" +
      "<a class='phone-row' href='mailto:" + esc(p.email || "rakatbinashraf@gmail.com") + "'><span class='phone-icon'>@</span><span>Email</span><span class='phone-handle'>" + esc(p.email || "rakatbinashraf@gmail.com") + "</span></a>" +
      "<a class='phone-row' href='tel:" + esc((p.phone || "").replace(/[\s-]/g, "")) + "'><span class='phone-icon'>☏</span><span>Phone</span><span class='phone-handle'>" + esc(p.phone || "") + "</span></a>" +
      "<p class='panel-note'>My one-page CV is being polished — email me and I'll send it directly.</p>";
  }

  function syncSettings() {
    var g = window.RakatGame;
    if (!g) return;
    var s = g.settings();
    var sound = $("setting-sound");
    if (sound) sound.textContent = "Sound: " + (s.sound ? "On" : "Off");
    var motion = $("setting-motion");
    if (motion) motion.textContent = "Reduce motion: " + (s.reduceMotion ? "On" : "Off");
    document.querySelectorAll("[data-text-speed]").forEach(function (b) {
      b.classList.toggle("active", b.getAttribute("data-text-speed") === s.textSpeed);
    });
  }

  window.RakatPanels = {
    init: init,
    open: open,
    close: close,
    isOpen: isOpen,
    setContent: setContent,
    goals: function () { return GOALS.slice(); }
  };
})();
