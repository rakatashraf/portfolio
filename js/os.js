/* os.js — the simulated desktop OS for MY WORLD.
   Follows skeuomorphic-ui (tactile windows, layered gradients, pressed
   states) + desktop-principles (hover affordances, window focus, keyboard
   shortcuts). All content comes from content.json via setContent(); nothing
   is invented. The OS is a full-stage overlay; "Return to Room" closes it. */
(function () {
  "use strict";

  var data = null; // content.json
  var overlay, winBody, winTitle, sidebar, statusEl, clockEl;
  var currentFolder = "projects";
  var currentDetail = null;

  function $(id) { return document.getElementById(id); }
  function esc(s) { return String(s == null ? "" : s).replace(/[&<>"']/g, function (c) { return { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]; }); }
  function fmtDate(d) {
    if (!d) return "";
    var p = String(d).split("-");
    var MONTHS = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];
    if (p.length >= 2) return MONTHS[Number(p[1]) - 1] + " " + p[0];
    return String(d);
  }
  function dateRange(r) {
    var s = fmtDate(r.start_date), e = r.is_current ? "Present" : fmtDate(r.end_date);
    if (!s && !e) return "";
    return s + (e ? " – " + e : "");
  }
  function published(rows) {
    return (rows || []).filter(function (r) { return r.status === "published"; });
  }

  var FOLDERS = [
    { id: "projects", label: "My Projects", icon: "▦" },
    { id: "experience", label: "Work Experience", icon: "▤" },
    { id: "research", label: "Research", icon: "❖" },
    { id: "resume", label: "Résumé", icon: "✎" }
  ];

  function init() {
    overlay = $("os-overlay");
    winBody = $("os-window-body");
    winTitle = $("os-window-title");
    sidebar = $("os-sidebar");
    statusEl = $("os-status");
    clockEl = $("os-clock");
    if (!overlay) return;

    $("os-return").addEventListener("click", function () { close(); });
    $("os-window-close").addEventListener("click", function () { close(); });

    // desktop icons
    document.querySelectorAll("#os-desktop .os-icon").forEach(function (el) {
      el.addEventListener("click", function () {
        var section = el.getAttribute("data-section");
        if (section === "github") {
          window.open("https://github.com/rakatashraf", "_blank", "noopener");
          return;
        }
        openFolder(section);
        document.querySelectorAll("#os-desktop .os-icon").forEach(function (i) { i.classList.remove("selected"); });
        el.classList.add("selected");
      });
    });

    // menu bar dropdowns
    document.querySelectorAll("#os-menubar .os-menu > button").forEach(function (btn) {
      btn.addEventListener("click", function (ev) {
        ev.stopPropagation();
        var menu = btn.parentElement;
        var wasOpen = menu.classList.contains("open");
        document.querySelectorAll("#os-menubar .os-menu").forEach(function (m) { m.classList.remove("open"); });
        if (!wasOpen) menu.classList.add("open");
      });
    });
    document.addEventListener("click", function () {
      document.querySelectorAll("#os-menubar .os-menu").forEach(function (m) { m.classList.remove("open"); });
    });
    document.querySelectorAll("#os-menubar [data-action]").forEach(function (item) {
      item.addEventListener("click", function () {
        var a = item.getAttribute("data-action");
        if (a === "about") toast("RakatOS 1.0 — Rakat's room, running as a portfolio. Hand-drawn, zero tracking.");
        else if (a === "return") close();
        else if (a === "help") toast("Click a folder on the left, then a file. Double-click is not needed — one click opens.");
        else if (a === "close-window") close();
      });
    });

    // draggable window (title bar)
    var bar = $("os-window-bar");
    var drag = null;
    bar.addEventListener("pointerdown", function (ev) {
      if (ev.target.closest("button")) return;
      var win = $("os-window");
      var r = win.getBoundingClientRect();
      drag = { dx: ev.clientX - r.left, dy: ev.clientY - r.top };
      win.style.position = "absolute";
      bar.setPointerCapture(ev.pointerId);
    });
    bar.addEventListener("pointermove", function (ev) {
      if (!drag) return;
      var win = $("os-window");
      var stage = $("stage").getBoundingClientRect();
      var x = ev.clientX - stage.left - drag.dx;
      var y = ev.clientY - stage.top - drag.dy;
      x = Math.max(-40, Math.min(stage.width - 120, x));
      y = Math.max(0, Math.min(stage.height - 60, y));
      win.style.left = x + "px";
      win.style.top = y + "px";
      win.style.transform = "none";
    });
    bar.addEventListener("pointerup", function () { drag = null; });

    // clock
    var tick = function () {
      if (!clockEl) return;
      var d = new Date();
      var h = d.getHours(), m = String(d.getMinutes()).padStart(2, "0");
      var ap = h >= 12 ? "PM" : "AM";
      h = h % 12 || 12;
      clockEl.textContent = h + ":" + m + " " + ap;
    };
    tick();
    setInterval(tick, 15000);

    // Esc closes the OS
    document.addEventListener("keydown", function (ev) {
      if (ev.key === "Escape" && overlay && !overlay.classList.contains("hidden")) close();
    });
  }

  function setContent(d) { data = d; }

  function toast(msg) {
    if (statusEl) statusEl.textContent = msg;
  }

  function open(section) {
    if (!overlay) return;
    overlay.classList.remove("hidden");
    if (window.RakatGame) window.RakatGame.setMode("os");
    openFolder(section || "projects");
    if (window.RakatGame) window.RakatGame.playCue("click");
  }

  function close() {
    if (!overlay) return;
    overlay.classList.add("hidden");
    if (window.RakatGame) window.RakatGame.setMode("room");
    if (window.RakatGame) window.RakatGame.playCue("click");
  }

  function isOpen() {
    return overlay && !overlay.classList.contains("hidden");
  }

  function openFolder(id) {
    currentFolder = id;
    currentDetail = null;
    renderSidebar();
    renderBody();
  }

  function renderSidebar() {
    sidebar.innerHTML = FOLDERS.map(function (f) {
      return "<button type='button' class='os-folder" + (f.id === currentFolder ? " active" : "") +
        "' data-folder='" + f.id + "'><span class='os-folder-icon'>" + f.icon + "</span>" + esc(f.label) + "</button>";
    }).join("");
    sidebar.querySelectorAll(".os-folder").forEach(function (b) {
      b.addEventListener("click", function () { openFolder(b.getAttribute("data-folder")); });
    });
  }

  function itemCard(icon, title, sub, id, kind) {
    return "<button type='button' class='os-file' data-kind='" + kind + "' data-id='" + esc(id) + "'>" +
      "<span class='os-file-icon'>" + icon + "</span>" +
      "<span class='os-file-name'>" + esc(title) + "</span>" +
      (sub ? "<span class='os-file-sub'>" + esc(sub) + "</span>" : "") +
      "</button>";
  }

  function renderBody() {
    if (!data) { winBody.innerHTML = "<p class='os-empty'>Loading content…</p>"; return; }
    var html = "";
    if (currentDetail) { renderDetail(); return; }
    if (currentFolder === "projects") {
      winTitle.textContent = "My Projects";
      html = published(data.projects).map(function (p) {
        return itemCard("▦", p.name, p.tagline || "", p.id, "project");
      }).join("");
    } else if (currentFolder === "experience") {
      winTitle.textContent = "Work Experience";
      html = published(data.experiences).map(function (e) {
        return itemCard("▤", e.title, e.organization + (dateRange(e) ? " · " + dateRange(e) : ""), e.id, "experience");
      }).join("");
    } else if (currentFolder === "research") {
      winTitle.textContent = "Research";
      html = "<div class='os-note'>Research interests — click an interest to see it in context. Publications and papers: none supplied yet, so this shelf is honest about being empty.</div>";
      html += (data.research_interests || []).map(function (r, i) {
        return itemCard("❖", r, "", "ri-" + i, "interest");
      }).join("");
      if (!data.research_items || !data.research_items.length) {
        html += "<p class='os-empty'>No papers, proposals or conference records supplied yet — add via admin.</p>";
      }
      if (!data.publications || !data.publications.length) {
        html += "<p class='os-empty'>No publications supplied yet.</p>";
      }
    } else if (currentFolder === "resume") {
      winTitle.textContent = "Résumé";
      html = "<div class='os-note'>Certifications — verify each one on Coursera. My one-page CV is being polished; email me and I'll send it directly.</div>";
      html += published(data.certifications).map(function (c) {
        return itemCard("✎", c.title, c.issuer + " · " + fmtDate(c.completed), c.id, "cert");
      }).join("");
    }
    winBody.innerHTML = "<div class='os-grid'>" + html + "</div>";
    winBody.querySelectorAll(".os-file").forEach(function (b) {
      b.addEventListener("click", function () {
        currentDetail = { kind: b.getAttribute("data-kind"), id: b.getAttribute("data-id") };
        renderDetail();
      });
    });
    toast(FOLDERS.find(function (f) { return f.id === currentFolder; }).label + " — " +
      (winBody.querySelectorAll(".os-file").length) + " items");
  }

  function renderDetail() {
    var d = currentDetail, html = "";
    var back = "<button type='button' class='os-back' id='os-back'>← Back</button>";
    if (d.kind === "project") {
      var p = published(data.projects).find(function (x) { return x.id === d.id; });
      if (!p) { openFolder(currentFolder); return; }
      winTitle.textContent = p.name;
      html = "<h3>" + esc(p.name) + "</h3>" +
        (p.tagline ? "<p class='os-tagline'>" + esc(p.tagline) + "</p>" : "") +
        (p.overview ? "<p>" + esc(p.overview) + "</p>" : "") +
        (p.features && p.features.length ? "<h4>What it does</h4><ul>" + p.features.map(function (f) { return "<li>" + esc(f) + "</li>"; }).join("") + "</ul>" : "") +
        (p.technologies && p.technologies.length ? "<p><strong>Technologies:</strong> " + esc(p.technologies.join(", ")) + "</p>" : "") +
        "<p>" + (p.live_url ? "<a href='" + esc(p.live_url) + "' target='_blank' rel='noopener'>Live site ↗</a>" : "") +
        (p.live_url && p.repo_url ? " · " : "") +
        (p.repo_url ? "<a href='" + esc(p.repo_url) + "' target='_blank' rel='noopener'>GitHub ↗</a>" : "") + "</p>";
    } else if (d.kind === "experience") {
      var e = published(data.experiences).find(function (x) { return x.id === d.id; });
      if (!e) { openFolder(currentFolder); return; }
      winTitle.textContent = e.organization;
      html = "<h3>" + esc(e.title) + " — " + esc(e.organization) + "</h3>" +
        "<p class='os-dates'>" + esc(dateRange(e)) + (e.is_current ? " · Current" : "") + "</p>" +
        (e.summary ? "<p>" + esc(e.summary) + "</p>" : "") +
        (e.responsibilities && e.responsibilities.length ? "<h4>Responsibilities</h4><ul>" + e.responsibilities.map(function (r) { return "<li>" + esc(r) + "</li>"; }).join("") + "</ul>" : "") +
        (e.achievements && e.achievements.length ? "<h4>Achievements</h4><ul>" + e.achievements.map(function (r) { return "<li>" + esc(r) + "</li>"; }).join("") + "</ul>" : "") +
        (e.skills && e.skills.length ? "<p><strong>Skills:</strong> " + esc(e.skills.join(", ")) + "</p>" : "");
    } else if (d.kind === "interest") {
      var r = (data.research_interests || [])[Number(d.id.split("-")[1])];
      winTitle.textContent = "Research";
      html = "<h3>" + esc(r) + "</h3><p>One of my research interests. No papers on this yet — when there are, they'll appear here first.</p>";
    } else if (d.kind === "cert") {
      var c = published(data.certifications).find(function (x) { return x.id === d.id; });
      if (!c) { openFolder(currentFolder); return; }
      winTitle.textContent = c.title;
      html = "<h3>" + esc(c.title) + "</h3>" +
        "<p>" + esc(c.issuer) + (c.platform ? ", via " + esc(c.platform) : "") +
        (c.completed ? " · Completed " + esc(c.completed) : "") + " · Online non-credit course.</p>" +
        (c.verify_url ? "<p><a href='" + esc(c.verify_url) + "' target='_blank' rel='noopener'>Verify on Coursera ↗</a></p>" : "");
    }
    winBody.innerHTML = back + "<div class='os-detail'>" + html + "</div>";
    $("os-back").addEventListener("click", function () {
      currentDetail = null;
      renderBody();
    });
  }

  window.RakatOS = {
    init: init,
    open: open,
    close: close,
    isOpen: isOpen,
    setContent: setContent
  };
})();
