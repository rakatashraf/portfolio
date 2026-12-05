/* panels.js — room panels for MY WORLD (remaster).
   Journal (real skill tree with SVG connectors, 3 spreads), posters,
   whiteboard, phone, restart (in-world confirm step), tour index,
   settings. All content from content.json via setContent(); nothing is
   invented. The whiteboard carries exactly the three verified goals
   (AUD-32). Focus trap + focus return (AUD-06). */
(function () {
  "use strict";

  /* The three verified goals — the single source of truth, also drawn
     onto the wall by game.js via goals(). Visitor check-offs are the
     visitor's own progress this visit, never Rakat's achievements. */
  var GOALS = [
    { id: "g-bmi", text: "BMI 23 — lean, athletic build", detail: "Training, food and sleep, measured weekly. The number is the goal; the habits are the work." },
    { id: "g-money", text: "Money under control — debt-free, with savings", detail: "Every taka accounted for. Debt-free first, savings growing second." },
    { id: "g-skills", text: "Parallel skill growth in blockchain, cybersecurity, design and sales", detail: "Four tracks at once, a little every week — not one at a time." }
  ];
  var goalChecked = {};

  var data = null;
  var current = null;
  var lastFocus = null;
  var journalSpread = 0;

  function $(id) { return document.getElementById(id); }
  function esc(s) { return String(s == null ? "" : s).replace(/[&<>"']/g, function (c) { return { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]; }); }
  function fmtDate(d) {
    if (!d) return "";
    var p = String(d).split("-");
    var MONTHS = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];
    return p.length >= 2 ? MONTHS[Number(p[1]) - 1] + " " + p[0] : String(d);
  }
  function dateRange(r) {
    var s = fmtDate(r.start_date), e = r.is_current ? "Present" : fmtDate(r.end_date);
    return s + (e ? " – " + e : "");
  }
  function published(rows) { return (rows || []).filter(function (r) { return r.status === "published"; }); }

  function init() {
    document.querySelectorAll("[data-close-panel]").forEach(function (b) {
      b.addEventListener("click", function () { close(); });
    });
    document.addEventListener("keydown", function (ev) {
      if (!current) return;
      if (ev.key === "Escape") { ev.preventDefault(); close(); return; }
      if (ev.key === "Tab") {
        var panel = $("panel-" + current);
        if (!panel) return;
        var f = panel.querySelectorAll("button, a[href], input, textarea, select, [tabindex]");
        var vis = Array.prototype.filter.call(f, function (el) { return el.offsetParent !== null && !el.disabled; });
        if (!vis.length) return;
        var first = vis[0], last = vis[vis.length - 1];
        if (ev.shiftKey && document.activeElement === first) { ev.preventDefault(); last.focus(); }
        else if (!ev.shiftKey && document.activeElement === last) { ev.preventDefault(); first.focus(); }
      }
    });
    /* settings controls */
    var vol = $("setting-volume");
    if (vol) vol.addEventListener("input", function () {
      if (window.RakatGame) window.RakatGame.setVolume(vol.value / 100);
      var lab = $("setting-volume-val");
      if (lab) lab.textContent = vol.value + "%";
    });
    var mute = $("setting-mute");
    if (mute) mute.addEventListener("change", function () {
      if (window.RakatGame) window.RakatGame.setSound(!mute.checked);
    });
    var music = $("setting-music");
    if (music) music.addEventListener("change", function () {
      if (window.RakatGame) window.RakatGame.setMusic(music.checked);
    });
    var ts = $("setting-text-speed");
    if (ts) ts.addEventListener("change", function () {
      if (window.RakatGame) window.RakatGame.setTextSpeed(ts.value);
    });
    var rm = $("setting-reduce-motion");
    if (rm) rm.addEventListener("change", function () {
      if (window.RakatGame) window.RakatGame.setReduceMotion(rm.checked);
    });
    var q = $("setting-quality");
    if (q) q.addEventListener("change", function () {
      document.body.setAttribute("data-quality", q.value);
    });
    var unstuck = $("setting-unstuck");
    if (unstuck) unstuck.addEventListener("click", function () {
      if (window.RakatGame) window.RakatGame.walkToPoint(1300, 660);
      close();
    });
    var sr = $("setting-restart");
    if (sr) sr.addEventListener("click", function () { open("restart"); });
    /* restart confirm step (AUD-22) */
    var rYes = $("restart-confirm-yes");
    if (rYes) rYes.addEventListener("click", function () {
      try { localStorage.removeItem("rakatworld-save-v1"); } catch (e) {}
      location.reload();
    });
    var rNo = $("restart-confirm-no");
    if (rNo) rNo.addEventListener("click", function () { close(); });
    /* phone: CV download + contact form */
    var cv = $("phone-cv-btn");
    if (cv) cv.addEventListener("click", downloadCv);
    var send = $("phone-send");
    if (send) send.addEventListener("click", submitPhoneForm);
    /* tour index jump buttons */
    document.querySelectorAll("#panel-tour [data-jump]").forEach(function (b) {
      b.addEventListener("click", function () {
        var j = b.getAttribute("data-jump");
        close(true);
        if (j === "projects") { if (window.RakatGame) window.RakatGame.openPanel("os"); if (window.RakatOS) window.RakatOS.openFolder("projects"); }
        else if (j === "experience") { if (window.RakatGame) window.RakatGame.openPanel("os"); if (window.RakatOS) window.RakatOS.openFolder("experience"); }
        else if (j === "skills" || j === "certs") { journalSpread = 0; open("journal"); }
        else if (j === "resume") { if (window.RakatGame) window.RakatGame.openPanel("os"); if (window.RakatOS) window.RakatOS.openFolder("resume"); }
        else if (j === "contact") open("phone");
        else if (j === "goals") open("whiteboard");
      });
    });
    /* journal page turn */
    var jp = $("journal-prev"), jn = $("journal-next");
    if (jp) jp.addEventListener("click", function () { journalSpread = Math.max(0, journalSpread - 1); renderJournal(true); });
    if (jn) jn.addEventListener("click", function () { journalSpread = Math.min(2, journalSpread + 1); renderJournal(true); });
  }

  function setContent(d) { data = d; }
  function goals() { return GOALS.slice(); }

  /* --- CV download: real Bible-format PDF; honest when not yet uploaded --- */
  function downloadCv() {
    var note = $("phone-cv-note");
    fetch("assets/Rakat_Bin_Ashraf.pdf", { method: "HEAD" }).then(function (r) {
      if (r.ok) {
        var a = document.createElement("a");
        a.href = "assets/Rakat_Bin_Ashraf.pdf";
        a.download = "Rakat_Bin_Ashraf.pdf";
        document.body.appendChild(a); a.click(); a.remove();
        if (note) note.textContent = "Downloading my one-page CV.";
      } else {
        if (note) note.textContent = "The CV file isn't on the site yet — email me at rakatbinashraf@gmail.com and I'll send it directly.";
      }
    }).catch(function () {
      if (note) note.textContent = "Couldn't reach the CV file — email me at rakatbinashraf@gmail.com and I'll send it directly.";
    });
  }

  function submitPhoneForm() {
    var name = ($("phone-name") || {}).value || "";
    var email = ($("phone-email") || {}).value || "";
    var msg = ($("phone-message") || {}).value || "";
    var status = $("phone-status");
    if (!msg.trim()) { if (status) status.textContent = "Write a short message first."; return; }
    if (window.RakatContent && window.RakatContent.submitContact) {
      window.RakatContent.submitContact({ name: name, email: email, message: msg }, function (ok, note) {
        if (status) status.textContent = note;
      });
    } else {
      var body = encodeURIComponent((name ? "From: " + name + "\n" : "") + (email ? "Reply to: " + email + "\n\n" : "") + msg);
      window.location.href = "mailto:rakatbinashraf@gmail.com?subject=" + encodeURIComponent("Hello from MY WORLD") + "&body=" + body;
      if (status) status.textContent = "Opening your email app with the message ready — nothing is sent until you press send.";
    }
  }

  /* --- journal: 3 spreads, SVG skill tree on spread 0 --- */
  function renderJournal(turn) {
    var body = $("journal-body");
    if (!body || !data) return;
    var spread = journalSpread;
    var html = "";
    if (spread === 0) {
      html += "<h3>The Innovation Lab — skills I actually use</h3>" + skillTreeSvg() +
        "<h4>Certifications</h4><ul class='journal-list'>" +
        published(data.certifications).map(function (c) {
          var code = c.verify_url ? c.verify_url.split("/").pop() : null;
          return "<li><strong>" + esc(c.title) + "</strong> — " + esc(c.issuer) + ", " + (c.completed ? fmtDate(c.completed) : "date not supplied") + (code ? " · verify " + esc(code) : "") + "</li>";
        }).join("") + "</ul>";
    } else if (spread === 1) {
      var ed = published(data.education)[0];
      html += "<h3>The Academy</h3>";
      if (ed) {
        html += "<p><strong>" + esc(ed.degree) + "</strong> — " + esc(ed.institution) + "<br>" + esc(dateRange(ed)) + "</p>" +
          (ed.thesis ? "<p><strong>Thesis (in progress):</strong> " + esc(ed.thesis) + "</p>" : "") +
          (ed.coursework && ed.coursework.length ? "<p><strong>Coursework:</strong> " + esc(ed.coursework.join(", ")) + "</p>" : "") +
          (ed.notes ? "<p>" + esc(ed.notes) + "</p>" : "");
      }
      html += "<h4>Learning journey</h4><p>Computer science at BAUET, in class 8 AM to 3 PM, building from 4 PM onwards. Product management, data and AI — learned by shipping, not by collecting certificates.</p>";
    } else {
      html += "<h3>Milestones</h3><ul class='journal-list'>" +
        published(data.achievements).map(function (a) {
          return "<li><strong>" + esc(a.title) + "</strong> — " + esc(a.description) + "</li>";
        }).join("") + "</ul>";
      if (data.research_items && data.research_items.length) {
        var it = data.research_items[0];
        html += "<h4>Manuscript</h4><div class='journal-card'><strong>" + esc(it.title) + "</strong><p>" + esc(it.role || "") + " · " + esc(it.kind || "manuscript") + "</p><p>" + esc(it.notes || "") + "</p><p class='journal-fine'>A manuscript is work in progress — not a published paper, and never presented as one.</p></div>";
      }
    }
    if (turn) {
      body.classList.add("page-turn");
      setTimeout(function () { body.innerHTML = html; body.classList.remove("page-turn"); }, 180);
    } else body.innerHTML = html;
    var lbl = $("journal-page-label");
    if (lbl) lbl.textContent = "Spread " + (spread + 1) + " of 3";
    var pv = $("journal-prev"), nx = $("journal-next");
    if (pv) pv.disabled = spread === 0;
    if (nx) nx.disabled = spread === 2;
  }

  /* Skill tree: content.json `skills` is [{category, items[]}]. */
  function skillTreeSvg() {
    var cats = data.skills || [];
    if (!cats.length) return "<p class='journal-fine'>No skills supplied yet.</p>";
    var W = 780, rowH = 34, pad = 16;
    var total = 0;
    cats.forEach(function (c) { total += Math.max(1, (c.items || []).length); });
    var H = Math.max(220, total * rowH + pad * 2 + 20);
    var y = pad + 14, nodes = [], links = [];
    cats.forEach(function (c) {
      var items = c.items || [];
      var cy = y + (items.length * rowH) / 2 - rowH / 2;
      nodes.push({ x: 18, y: cy, w: 190, label: c.category, cat: true });
      items.forEach(function (s, si) {
        var sy = y + si * rowH;
        nodes.push({ x: 420, y: sy, w: 340, label: s, cat: false });
        links.push({ x1: 208, y1: cy + 12, x2: 420, y2: sy + 12 });
      });
      y += Math.max(1, items.length) * rowH + 14;
    });
    var svg = "<svg class='skill-tree' viewBox='0 0 " + W + " " + H + "' role='img' aria-label='Skill tree: categories on the left, skills on the right'>";
    links.forEach(function (l) {
      var mx = (l.x1 + l.x2) / 2;
      svg += "<path d='M" + l.x1 + " " + l.y1 + " C " + mx + " " + l.y1 + ", " + mx + " " + l.y2 + ", " + l.x2 + " " + l.y2 + "' fill='none' stroke='#8a6d3b' stroke-width='2'/>";
    });
    nodes.forEach(function (n) {
      svg += "<g><rect x='" + n.x + "' y='" + n.y + "' width='" + n.w + "' height='24' rx='11' fill='" + (n.cat ? "#14100C" : "#F5EFE3") + "' stroke='#14100C' stroke-width='2'/>" +
        "<text x='" + (n.x + 12) + "' y='" + (n.y + 16) + "' font-size='12' font-family='Georgia, serif' fill='" + (n.cat ? "#F5EFE3" : "#14100C") + "'>" + esc(n.label) + "</text></g>";
    });
    return svg + "</svg>";
  }

  /* --- posters --- */
  var WALL_POSTERS = [
    { title: "AI for a Better Tomorrow", motif: "bulb", line: "The belief the whole room is built on: AI should make life better, not just faster." },
    { title: "Smart Cities, Sustainable Planet", motif: "city", line: "The Lupus Cortex poster — cities understood through data, planned for people." },
    { title: "Game On.", motif: "pad", line: "Games aren't a break from the work. For me, they're part of how I learn to build." },
    { title: "Earth", motif: "globe", line: "The planet, seen from above — the same view the satellite projects start from." }
  ];
  var MOTIFS = {
    bulb: '<svg viewBox="0 0 48 48" aria-hidden="true"><path d="M24 6a13 13 0 0 0-8 23c2 2 3 4 3 7h10c0-3 1-5 3-7A13 13 0 0 0 24 6z" fill="#E8B84B" stroke="#14100C" stroke-width="2.5"/><path d="M20 40h8M21 44h6" stroke="#14100C" stroke-width="2.5"/></svg>',
    city: '<svg viewBox="0 0 48 48" aria-hidden="true"><path d="M8 42V20h8v22M20 42V10h10v32M34 42V24h8v18" fill="#2E7D32" stroke="#14100C" stroke-width="2"/><path d="M4 42h40" stroke="#14100C" stroke-width="2.5"/></svg>',
    pad: '<svg viewBox="0 0 48 48" aria-hidden="true"><path d="M14 16h20a10 10 0 0 1 9 14l-3 8a6 6 0 0 1-10-2h-12a6 6 0 0 1-10 2l-3-8A10 10 0 0 1 14 16z" fill="#F5EFE3" stroke="#14100C" stroke-width="2.5"/><path d="M16 24h8M20 20v8" stroke="#14100C" stroke-width="2"/><circle cx="31" cy="23" r="2" fill="#14100C"/><circle cx="35" cy="27" r="2" fill="#14100C"/></svg>',
    globe: '<svg viewBox="0 0 48 48" aria-hidden="true"><circle cx="24" cy="24" r="17" fill="#7fb3d5" stroke="#14100C" stroke-width="2.5"/><path d="M12 20c5-4 10 2 14-2 3-3 8-1 10 2 1 6-4 10-8 8-4-2-8 2-12 0-3-2-5-5-4-8z" fill="#2E7D32"/></svg>',
    book: '<svg viewBox="0 0 48 48" aria-hidden="true"><path d="M8 10h14a4 4 0 0 1 4 4v26H12a4 4 0 0 1-4-4z" fill="#F5EFE3" stroke="#14100C" stroke-width="2.5"/><path d="M40 10H26a4 4 0 0 0-4 4v26h14a4 4 0 0 0 4-4z" fill="#F5EFE3" stroke="#14100C" stroke-width="2.5"/></svg>'
  };
  function renderPosters() {
    var body = $("posters-body");
    if (!body || !data) return;
    var html = "<h3>The wall</h3><div class='poster-grid'>" +
      WALL_POSTERS.map(function (p) {
        return "<div class='poster-card'><span class='poster-motif'>" + MOTIFS[p.motif] + "</span><strong>" + esc(p.title) + "</strong><p>" + esc(p.line) + "</p></div>";
      }).join("") + "</div>" +
      "<h3>Research interests</h3><div class='poster-grid'>" +
      (data.research_interests || []).map(function (r) {
        return "<div class='poster-card'><span class='poster-motif'>" + MOTIFS.book + "</span><strong>" + esc(r) + "</strong><p>One of the questions this room is built around. No papers on it yet — when there are, they'll appear here first.</p></div>";
      }).join("") + "</div>";
    if (data.research_items && data.research_items.length) {
      var it = data.research_items[0];
      html += "<h3>Manuscript</h3><div class='journal-card'><strong>" + esc(it.title) + "</strong><p>" + esc(it.role || "") + " · " + esc(it.kind || "manuscript") + "</p><p>" + esc(it.notes || "") + "</p><p class='journal-fine'>A manuscript is work in progress — not a published paper, and never presented as one.</p></div>";
    }
    body.innerHTML = html;
  }

  /* --- whiteboard --- */
  function renderWhiteboard() {
    var body = $("whiteboard-body");
    if (!body) return;
    body.innerHTML = "<p class='whiteboard-note'>Three goals. Only these three — the real list. Tap one to check it off: that's your progress this visit, not mine. I don't mark my own goals complete here.</p>" +
      GOALS.map(function (g) {
        return "<button type='button' class='goal-row' data-goal='" + g.id + "' aria-pressed='" + (!!goalChecked[g.id]) + "'>" +
          "<span class='goal-box'>" + (goalChecked[g.id] ? "✓" : "") + "</span>" +
          "<span class='goal-text'><strong>" + esc(g.text) + "</strong><span>" + esc(g.detail) + "</span></span></button>";
      }).join("");
    body.querySelectorAll(".goal-row").forEach(function (b) {
      b.addEventListener("click", function () {
        var id = b.getAttribute("data-goal");
        goalChecked[id] = !goalChecked[id];
        if (window.RakatGame) window.RakatGame.playCue("marker");
        renderWhiteboard();
      });
    });
  }

  /* --- phone: contact rows from profile, rendered on open --- */
  function renderPhone() {
    var rows = $("phone-rows");
    if (!rows || !data) return;
    var p = data.profile || {};
    rows.innerHTML =
      "<a class='phone-row' href='" + esc(p.linkedin || "https://www.linkedin.com/in/rakatashraf1") + "' target='_blank' rel='noopener'><span class='phone-icon'>in</span><span>LinkedIn</span><span class='phone-handle'>/in/rakatashraf1</span></a>" +
      "<a class='phone-row' href='" + esc(p.github || "https://github.com/rakatashraf") + "' target='_blank' rel='noopener'><span class='phone-icon'>GH</span><span>GitHub</span><span class='phone-handle'>@rakatashraf</span></a>" +
      "<a class='phone-row' href='mailto:" + esc(p.email || "rakatbinashraf@gmail.com") + "'><span class='phone-icon'>@</span><span>Email</span><span class='phone-handle'>" + esc(p.email || "rakatbinashraf@gmail.com") + "</span></a>" +
      "<a class='phone-row' href='tel:" + esc((p.phone || "").replace(/[\s-]/g, "")) + "'><span class='phone-icon'>☏</span><span>Phone</span><span class='phone-handle'>" + esc(p.phone || "") + "</span></a>";
    var note = $("phone-cv-note");
    if (note && p.cvNote) note.textContent = p.cvNote;
  }

  /* --- open / close --- */
  function open(name) {
    if (!data && name !== "settings" && name !== "restart" && name !== "tour") return;
    lastFocus = document.activeElement;
    if (current && current !== name) close(true);
    current = name;
    var panel = $("panel-" + name);
    if (!panel) { current = null; return; }
    if (name === "journal") { journalSpread = 0; renderJournal(); }
    else if (name === "posters") renderPosters();
    else if (name === "whiteboard") renderWhiteboard();
    else if (name === "phone") renderPhone();
    else if (name === "settings") syncSettings();
    panel.classList.remove("hidden");
    if (window.RakatGame) window.RakatGame.setMode("panel");
    var first = panel.querySelector("button:not([disabled]), a[href], input, textarea, select");
    if (first) first.focus();
  }
  function close(silent) {
    if (!current) return;
    var panel = $("panel-" + current);
    if (panel) panel.classList.add("hidden");
    current = null;
    if (window.RakatGame && !silent) {
      window.RakatGame.setMode("room");
      window.RakatGame.playCue("click");
    }
    var back = lastFocus;
    lastFocus = null;
    if (!silent && back && back.isConnected && typeof back.focus === "function") {
      try { back.focus(); } catch (e) {}
    } else if (!silent) {
      var inv = window.RakatGame && window.RakatGame.lastInvoker ? window.RakatGame.lastInvoker() : null;
      if (inv && inv.isConnected) { try { inv.focus(); } catch (e) {} }
      else { var cv = document.getElementById("game-canvas"); if (cv) cv.focus(); }
    }
  }
  function isOpen() { return current !== null; }
  function syncSettings() {
    if (!window.RakatGame) return;
    var s = window.RakatGame.settings();
    var vol = $("setting-volume");
    if (vol) { vol.value = Math.round(s.volume * 100); var lab = $("setting-volume-val"); if (lab) lab.textContent = vol.value + "%"; }
    var mute = $("setting-mute"); if (mute) mute.checked = !s.sound;
    var music = $("setting-music"); if (music) music.checked = !!s.music;
    var ts = $("setting-text-speed"); if (ts) ts.value = s.textSpeed;
    var rm = $("setting-reduce-motion"); if (rm) rm.checked = !!s.reduceMotion;
  }

  window.RakatPanels = {
    init: init,
    open: open,
    close: close,
    isOpen: isOpen,
    setContent: setContent,
    goals: goals,
    renderJournal: renderJournal
  };
})();
