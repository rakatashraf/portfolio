/* os.js — RakatOS 2.0 for MY WORLD (remaster).
   A hand-drawn simulated desktop in the game's own idiom (ink / gold /
   parchment, Georgia serif, drawn icons — no grey Win-95 chrome, no
   system sans-serif, no emoji glyphs). Real window management: multiple
   windows, drag, minimize, maximize, focus, taskbar. An internal browser
   (tabs, address bar, back/forward) renders every project, experience
   and certificate INSIDE the game — external tabs are never opened by
   core browsing; any departure is an explicit, clearly labelled optional
   action. Live-site previews use a sandboxed iframe where the site
   permits it; where embedding is blocked the page says so and the full
   case study stays readable. All content comes from content.json via
   setContent(); nothing is invented. */
(function () {
  "use strict";

  var data = null;
  var overlay, desktop, taskbar, clockEl, wallpaperCv;
  var windows = []; /* {id, title, el, minimized, maximized, kind} */
  var zTop = 10;
  var activeWin = null;
  var lastFocus = null;
  var browserState = { tabs: [], active: 0 };
  var certIndex = 0;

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

  /* --- drawn SVG icons (inline, game palette, no emoji) --- */
  var ICONS = {
    projects: '<svg viewBox="0 0 48 48" aria-hidden="true"><rect x="6" y="10" width="36" height="28" rx="3" fill="#F5EFE3" stroke="#14100C" stroke-width="2.5"/><path d="M6 18h36" stroke="#14100C" stroke-width="2.5"/><circle cx="14" cy="14" r="2" fill="#E8B84B"/><path d="M12 28l6-6 5 5 4-4 7 7" fill="none" stroke="#2E7D32" stroke-width="2.5"/></svg>',
    experience: '<svg viewBox="0 0 48 48" aria-hidden="true"><rect x="8" y="12" width="32" height="26" rx="3" fill="#F5EFE3" stroke="#14100C" stroke-width="2.5"/><path d="M8 20h32" stroke="#14100C" stroke-width="2.5"/><rect x="14" y="25" width="20" height="3" fill="#14100C"/><rect x="14" y="31" width="14" height="3" fill="#8a6d3b"/></svg>',
    research: '<svg viewBox="0 0 48 48" aria-hidden="true"><circle cx="24" cy="24" r="16" fill="#F5EFE3" stroke="#14100C" stroke-width="2.5"/><path d="M8 24h32M24 8c6 5 6 27 0 32M24 8c-6 5-6 27 0 32" fill="none" stroke="#2E7D32" stroke-width="2"/></svg>',
    resume: '<svg viewBox="0 0 48 48" aria-hidden="true"><rect x="10" y="8" width="28" height="34" rx="2" fill="#F5EFE3" stroke="#14100C" stroke-width="2.5"/><path d="M16 17h16M16 23h16M16 29h10" stroke="#14100C" stroke-width="2.5"/><circle cx="33" cy="33" r="5" fill="#E8B84B" stroke="#14100C" stroke-width="2"/></svg>',
    github: '<svg viewBox="0 0 48 48" aria-hidden="true"><circle cx="24" cy="24" r="17" fill="#14100C"/><path d="M15 18c2-3 5-4 9-4s7 1 9 4c1 2 1 5 0 8-1 4-4 6-9 6s-8-2-9-6c-1-3-1-6 0-8z" fill="#F5EFE3"/><circle cx="20" cy="24" r="2" fill="#14100C"/><circle cx="28" cy="24" r="2" fill="#14100C"/></svg>',
    browser: '<svg viewBox="0 0 48 48" aria-hidden="true"><circle cx="24" cy="24" r="17" fill="#F5EFE3" stroke="#14100C" stroke-width="2.5"/><path d="M7 24h34M24 7c5 5 5 29 0 34M24 7c-5 5-5 29 0 34" fill="none" stroke="#2E7D32" stroke-width="2"/><path d="M12 14l24 20" stroke="#E8B84B" stroke-width="2"/></svg>',
    folder: '<svg viewBox="0 0 48 48" aria-hidden="true"><path d="M6 14h12l4 5h20v19H6z" fill="#E8B84B" stroke="#14100C" stroke-width="2.5"/></svg>',
    file: '<svg viewBox="0 0 48 48" aria-hidden="true"><path d="M12 6h16l10 10v26H12z" fill="#F5EFE3" stroke="#14100C" stroke-width="2.5"/><path d="M28 6v10h10" fill="none" stroke="#14100C" stroke-width="2.5"/><path d="M18 24h12M18 30h12" stroke="#14100C" stroke-width="2.5"/></svg>',
    cert: '<svg viewBox="0 0 48 48" aria-hidden="true"><rect x="8" y="10" width="32" height="24" rx="2" fill="#F5EFE3" stroke="#14100C" stroke-width="2.5"/><path d="M14 18h20M14 24h14" stroke="#14100C" stroke-width="2.5"/><circle cx="32" cy="30" r="6" fill="#E8B84B" stroke="#14100C" stroke-width="2"/><path d="M29 36l-2 6 5-3 5 3-2-6" fill="#E8B84B" stroke="#14100C" stroke-width="1.5"/></svg>'
  };

  var FOLDERS = [
    { id: "projects", label: "My Projects", icon: "projects" },
    { id: "experience", label: "Work Experience", icon: "experience" },
    { id: "research", label: "Research", icon: "research" },
    { id: "resume", label: "Résumé", icon: "resume" }
  ];

  /* --- hand-drawn atlas wallpaper (canvas, painted on open) --- */
  function drawWallpaper() {
    if (!wallpaperCv) return;
    var w = wallpaperCv.clientWidth || 1280, h = wallpaperCv.clientHeight || 720;
    if (wallpaperCv.width !== w || wallpaperCv.height !== h) { wallpaperCv.width = w; wallpaperCv.height = h; }
    var c = wallpaperCv.getContext("2d");
    var g = c.createLinearGradient(0, 0, w, h);
    g.addColorStop(0, "#101c2e"); g.addColorStop(0.55, "#0d1a2c"); g.addColorStop(1, "#12233a");
    c.fillStyle = g; c.fillRect(0, 0, w, h);
    /* graticule */
    c.strokeStyle = "rgba(232,184,75,0.16)"; c.lineWidth = 1;
    for (var x = 0; x <= w; x += w / 12) { c.beginPath(); c.moveTo(x, 0); c.lineTo(x, h); c.stroke(); }
    for (var y = 0; y <= h; y += h / 6) { c.beginPath(); c.moveTo(0, y); c.lineTo(w, y); c.stroke(); }
    /* simplified continents (stylised atlas motif, not a precise map) */
    c.fillStyle = "rgba(232,184,75,0.28)";
    c.strokeStyle = "#E8B84B"; c.lineWidth = 1.6;
    function blob(pts) {
      c.beginPath();
      c.moveTo(pts[0][0] * w, pts[0][1] * h);
      for (var i = 1; i < pts.length; i++) {
        var mx = (pts[i][0] + pts[(i + 1) % pts.length][0]) / 2 * w;
        var my = (pts[i][1] + pts[(i + 1) % pts.length][1]) / 2 * h;
        c.quadraticCurveTo(pts[i][0] * w, pts[i][1] * h, mx, my);
      }
      c.closePath(); c.fill(); c.stroke();
    }
    blob([[0.06, 0.22], [0.16, 0.16], [0.24, 0.20], [0.22, 0.30], [0.14, 0.34], [0.08, 0.30]]); /* N America */
    blob([[0.20, 0.44], [0.26, 0.42], [0.28, 0.52], [0.24, 0.62], [0.19, 0.55]]); /* S America */
    blob([[0.44, 0.34], [0.52, 0.30], [0.58, 0.36], [0.56, 0.48], [0.48, 0.52], [0.43, 0.44]]); /* Africa */
    blob([[0.56, 0.16], [0.72, 0.12], [0.86, 0.18], [0.84, 0.30], [0.68, 0.32], [0.58, 0.26]]); /* Eurasia */
    blob([[0.80, 0.56], [0.88, 0.54], [0.90, 0.62], [0.84, 0.66], [0.79, 0.62]]); /* Australia */
    /* compass rose */
    var cx = w - 90, cy = h - 90;
    c.strokeStyle = "#E8B84B"; c.lineWidth = 2;
    c.beginPath(); c.arc(cx, cy, 34, 0, Math.PI * 2); c.stroke();
    c.beginPath(); c.moveTo(cx, cy - 44); c.lineTo(cx + 7, cy); c.lineTo(cx, cy + 44); c.lineTo(cx - 7, cy); c.closePath();
    c.fillStyle = "#E8B84B"; c.fill();
    c.beginPath(); c.moveTo(cx - 44, cy); c.lineTo(cx, cy - 7); c.lineTo(cx + 44, cy); c.lineTo(cx, cy + 7); c.closePath(); c.fill();
    c.fillStyle = "#F5EFE3"; c.font = "bold 15px Georgia, serif"; c.textAlign = "center";
    c.fillText("N", cx, cy - 50);
    c.font = "italic 13px Georgia, serif";
    c.fillText("RakatOS — the world, from this room", w / 2, h - 18);
  }

  function init() {
    overlay = $("os-overlay");
    desktop = $("os-desktop");
    taskbar = $("os-taskbar");
    clockEl = $("os-clock");
    wallpaperCv = $("os-wallpaper-canvas");
    if (!overlay) return;

    $("os-return").addEventListener("click", function () { close(); });
    document.querySelectorAll("#os-desktop .os-icon").forEach(function (el) {
      el.addEventListener("click", function () {
        var section = el.getAttribute("data-section");
        if (section === "github") { openBrowserPage("github"); return; }
        if (section === "browser") { openBrowserPage("home"); return; }
        openFolderWindow(section);
        document.querySelectorAll("#os-desktop .os-icon").forEach(function (i) { i.classList.remove("selected"); });
        el.classList.add("selected");
      });
    });
    /* menus: every item does something visible (AUD-10) */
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
        if (a === "about") openAboutWindow();
        else if (a === "return") close();
        else if (a === "help") openHelpWindow();
        else if (a === "close-window") { if (activeWin) closeWindow(activeWin.id); }
        else if (a === "min-all") windows.forEach(function (w) { minimizeWindow(w.id, true); });
        else if (a === "show-desktop") windows.forEach(function (w) { minimizeWindow(w.id, true); });
        else if (a === "projects") openFolderWindow("projects");
        else if (a === "browser") openBrowserPage("home");
        else if (a === "tour") { close(); if (window.RakatGame) window.RakatGame.startTour(); }
      });
    });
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
    document.addEventListener("keydown", function (ev) {
      if (ev.key === "Escape" && overlay && !overlay.classList.contains("hidden")) close();
      /* focus trap inside the OS while open (AUD-06) */
      if (ev.key === "Tab" && overlay && !overlay.classList.contains("hidden")) {
        var f = overlay.querySelectorAll("button, a[href], input, [tabindex]");
        var vis = Array.prototype.filter.call(f, function (el) { return el.offsetParent !== null && !el.disabled; });
        if (!vis.length) return;
        var first = vis[0], last = vis[vis.length - 1];
        if (ev.shiftKey && document.activeElement === first) { ev.preventDefault(); last.focus(); }
        else if (!ev.shiftKey && document.activeElement === last) { ev.preventDefault(); first.focus(); }
      }
    });
    window.addEventListener("resize", drawWallpaper);
  }

  function setContent(d) { data = d; }

  function toast(msg) {
    var s = $("os-status");
    if (s) s.textContent = msg;
  }

  /* --- window manager --- */
  function openWindow(opts) {
    var existing = null;
    windows.forEach(function (w) { if (w.id === opts.id) existing = w; });
    if (existing) {
      restoreWindow(existing.id);
      focusWindow(existing.id);
      if (opts.onReopen) opts.onReopen(existing);
      return existing;
    }
    var win = document.createElement("div");
    win.className = "os-win";
    win.setAttribute("role", "dialog");
    win.setAttribute("aria-label", opts.title);
    win.style.left = (opts.left != null ? opts.left : 120 + (windows.length % 4) * 36) + "px";
    win.style.top = (opts.top != null ? opts.top : 60 + (windows.length % 4) * 28) + "px";
    win.style.width = (opts.width || 880) + "px";
    win.style.height = (opts.height || 480) + "px";
    win.innerHTML =
      '<div class="os-win-bar">' +
      '<span class="os-win-icon">' + (ICONS[opts.icon] || ICONS.file) + "</span>" +
      '<span class="os-win-title">' + esc(opts.title) + "</span>" +
      '<button type="button" class="os-win-btn os-min" aria-label="Minimize window">–</button>' +
      '<button type="button" class="os-win-btn os-max" aria-label="Maximize window">▢</button>' +
      '<button type="button" class="os-win-btn os-close" aria-label="Close window">✕</button>' +
      "</div>" +
      '<div class="os-win-body"></div>';
    desktop.appendChild(win);
    var rec = { id: opts.id, title: opts.title, el: win, minimized: false, maximized: false, kind: opts.kind || "app" };
    windows.push(rec);
    win.querySelector(".os-close").addEventListener("click", function () { closeWindow(rec.id); });
    win.querySelector(".os-min").addEventListener("click", function () { minimizeWindow(rec.id); });
    win.querySelector(".os-max").addEventListener("click", function () { toggleMaximize(rec.id); });
    win.addEventListener("pointerdown", function () { focusWindow(rec.id); });
    /* drag by the title bar */
    var bar = win.querySelector(".os-win-bar");
    var drag = null;
    bar.addEventListener("pointerdown", function (ev) {
      if (ev.target.closest("button")) return;
      var r = win.getBoundingClientRect();
      var dr = desktop.getBoundingClientRect();
      drag = { dx: ev.clientX - r.left, dy: ev.clientY - r.top, stageLeft: dr.left, stageTop: dr.top, w: dr.width, h: dr.height };
      try { bar.setPointerCapture(ev.pointerId); } catch (e) {}
    });
    bar.addEventListener("pointermove", function (ev) {
      if (!drag || rec.maximized) return;
      var x = ev.clientX - drag.stageLeft - drag.dx;
      var y = ev.clientY - drag.stageTop - drag.dy;
      x = Math.max(-60, Math.min(drag.w - 140, x));
      y = Math.max(0, Math.min(drag.h - 70, y));
      win.style.left = x + "px";
      win.style.top = y + "px";
    });
    bar.addEventListener("pointerup", function () { drag = null; });
    focusWindow(rec.id);
    renderTaskbar();
    if (opts.render) opts.render(win.querySelector(".os-win-body"), rec);
    return rec;
  }
  function focusWindow(id) {
    windows.forEach(function (w) {
      if (w.id === id) {
        w.el.style.zIndex = ++zTop;
        w.el.classList.add("focused");
        activeWin = w;
      } else w.el.classList.remove("focused");
    });
    renderTaskbar();
  }
  function closeWindow(id) {
    var i = -1;
    windows.forEach(function (w, idx) { if (w.id === id) i = idx; });
    if (i < 0) return;
    windows[i].el.remove();
    windows.splice(i, 1);
    activeWin = windows.length ? windows[windows.length - 1] : null;
    renderTaskbar();
  }
  function minimizeWindow(id, silent) {
    var w = null;
    windows.forEach(function (x) { if (x.id === id) w = x; });
    if (!w) return;
    w.minimized = true;
    w.el.classList.add("minimized");
    renderTaskbar();
  }
  function restoreWindow(id) {
    var w = null;
    windows.forEach(function (x) { if (x.id === id) w = x; });
    if (!w) return;
    w.minimized = false;
    w.el.classList.remove("minimized");
    renderTaskbar();
  }
  function toggleMaximize(id) {
    var w = null;
    windows.forEach(function (x) { if (x.id === id) w = x; });
    if (!w) return;
    w.maximized = !w.maximized;
    w.el.classList.toggle("maximized", w.maximized);
  }
  function renderTaskbar() {
    if (!taskbar) return;
    var html = windows.map(function (w) {
      return "<button type='button' class='os-task-btn" + (activeWin === w && !w.minimized ? " active" : "") + (w.minimized ? " minimized" : "") + "' data-win='" + esc(w.id) + "'>" + esc(w.title) + "</button>";
    }).join("");
    taskbar.innerHTML = html + "<span class='os-task-status'>" + (windows.length ? windows.length + " window" + (windows.length > 1 ? "s" : "") + " open" : "RakatOS 2.0") + "</span>";
    taskbar.querySelectorAll(".os-task-btn").forEach(function (b) {
      b.addEventListener("click", function () {
        var w = null;
        windows.forEach(function (x) { if (x.id === b.getAttribute("data-win")) w = x; });
        if (!w) return;
        if (w.minimized) restoreWindow(w.id);
        focusWindow(w.id);
      });
    });
  }

  /* --- file manager window --- */
  var fmState = { folder: "projects", detail: null };
  function openFolderWindow(folder) {
    fmState.folder = folder || "projects";
    fmState.detail = null;
    openWindow({
      id: "fm", title: "My Projects — RakatOS", icon: "folder", kind: "fm",
      render: function (body) { renderFm(body); },
      onReopen: function () {
        var w = windows.find(function (x) { return x.id === "fm"; });
        if (w) renderFm(w.el.querySelector(".os-win-body"));
      }
    });
  }
  function renderFm(body) {
    if (!data) { body.innerHTML = "<p class='os-empty'>Loading content…</p>"; return; }
    var html = "<div class='os-fm'><div class='os-fm-side'>" +
      FOLDERS.map(function (f) {
        return "<button type='button' class='os-folder" + (f.id === fmState.folder ? " active" : "") + "' data-folder='" + f.id + "'><span class='os-folder-icon'>" + ICONS[f.icon] + "</span>" + esc(f.label) + "</button>";
      }).join("") + "</div><div class='os-fm-main'>";
    if (fmState.folder === "projects") {
      html += "<h3>My Projects</h3>" + published(data.projects).map(function (p) {
        return itemCard("projects", p.name, p.tagline || "", p.id, "project");
      }).join("");
      toast("My Projects — " + published(data.projects).length + " items");
    } else if (fmState.folder === "experience") {
      html += "<h3>Work Experience</h3>" + published(data.experiences).map(function (e) {
        return itemCard("experience", e.title, e.organization + (dateRange(e) ? " · " + dateRange(e) : ""), e.id, "experience");
      }).join("");
      toast("Work Experience — " + published(data.experiences).length + " items");
    } else if (fmState.folder === "research") {
      html += "<h3>Research</h3><div class='os-note'>Research interests — click an interest to see it in context.</div>" +
        (data.research_interests || []).map(function (r, i) { return itemCard("research", r, "", "ri-" + i, "interest"); }).join("");
      if (data.research_items && data.research_items.length) {
        html += "<h4>Manuscripts</h4>" + data.research_items.map(function (it) {
          return itemCard("file", it.title, (it.role || "") + " · " + (it.kind || "manuscript"), it.id, "manuscript");
        }).join("");
      }
      if (!data.publications || !data.publications.length) html += "<p class='os-empty'>No publications supplied yet.</p>";
      toast("Research — " + (data.research_interests || []).length + " interests");
    } else if (fmState.folder === "resume") {
      html += "<h3>Résumé</h3>" +
        "<div class='os-note'>Certifications — verify each one on Coursera. My one-page CV is below.</div>" +
        "<button type='button' class='os-cv-btn' id='os-cv-download'>Download my one-page CV (PDF)</button>" +
        "<p class='os-cv-note' id='os-cv-note'></p>" +
        published(data.certifications).map(function (c) {
          return itemCard("cert", c.title, c.issuer + " · " + (c.completed ? fmtDate(c.completed) : "date not supplied"), c.id, "cert");
        }).join("");
      if (data.references && data.references.length) {
        html += "<h4>References</h4>" + data.references.map(function (r) {
          return "<p class='os-ref'><strong>" + esc(r.name) + "</strong> — " + esc(r.role) + "<br><a href='mailto:" + esc(r.email) + "'>" + esc(r.email) + "</a>" + (r.phone ? " · " + esc(r.phone) : "") + "</p>";
        }).join("");
      }
      toast("Résumé — " + published(data.certifications).length + " certifications");
    }
    html += "</div></div>";
    body.innerHTML = html;
    body.querySelectorAll(".os-folder").forEach(function (b) {
      b.addEventListener("click", function () {
        fmState.folder = b.getAttribute("data-folder");
        fmState.detail = null;
        renderFm(body);
      });
    });
    body.querySelectorAll(".os-file").forEach(function (b) {
      b.addEventListener("click", function () {
        var kind = b.getAttribute("data-kind"), id = b.getAttribute("data-id");
        if (kind === "project") openBrowserPage("project:" + id);
        else if (kind === "experience") openBrowserPage("experience:" + id);
        else if (kind === "interest") openBrowserPage("interest:" + id);
        else if (kind === "cert") openCertViewer(id);
        else if (kind === "manuscript") openBrowserPage("manuscript:" + id);
      });
    });
    var cvBtn = body.querySelector("#os-cv-download");
    if (cvBtn) cvBtn.addEventListener("click", downloadCv);
  }
  function itemCard(icon, title, sub, id, kind) {
    return "<button type='button' class='os-file' data-kind='" + kind + "' data-id='" + esc(id) + "'>" +
      "<span class='os-file-icon'>" + (ICONS[icon] || ICONS.file) + "</span>" +
      "<span class='os-file-name'>" + esc(title) + "</span>" +
      (sub ? "<span class='os-file-sub'>" + esc(sub) + "</span>" : "") +
      "</button>";
  }

  /* --- CV download: wired to the real Bible-format PDF; honest when the
     file is not on the server yet (AUD-08). --- */
  function downloadCv() {
    var note = $("os-cv-note");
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

  /* --- internal browser: tabs, address bar, back/forward, internal pages --- */
  function pageTitle(addr) {
    if (addr === "home") return "RakatOS Browser — Home";
    if (addr === "github") return "GitHub — @rakatashraf";
    if (addr.indexOf("project:") === 0) {
      var p = published(data.projects).find(function (x) { return x.id === addr.slice(8); });
      return p ? p.name : "Project";
    }
    if (addr.indexOf("experience:") === 0) {
      var e = published(data.experiences).find(function (x) { return x.id === addr.slice(11); });
      return e ? e.organization : "Experience";
    }
    if (addr.indexOf("interest:") === 0) return "Research";
    if (addr.indexOf("manuscript:") === 0) return "Manuscript";
    return "RakatOS Browser";
  }
  function openBrowserPage(addr) {
    var existing = windows.find(function (w) { return w.id === "browser"; });
    if (!existing) {
      openWindow({
        id: "browser", title: "RakatOS Browser", icon: "browser", kind: "browser", width: 920, height: 520,
        render: function (body) { renderBrowser(body); }
      });
    }
    navigate(addr);
  }
  function navigate(addr) {
    var w = windows.find(function (x) { return x.id === "browser"; });
    if (!w) { openBrowserPage(addr); return; }
    restoreWindow("browser");
    focusWindow("browser");
    var tab = browserState.tabs[browserState.active];
    if (!tab || tab.history[tab.i] !== addr) {
      if (!tab) { tab = { history: [], i: -1 }; browserState.tabs.push(tab); browserState.active = browserState.tabs.length - 1; }
      tab.history = tab.history.slice(0, tab.i + 1);
      tab.history.push(addr);
      tab.i = tab.history.length - 1;
    }
    renderBrowser(w.el.querySelector(".os-win-body"));
  }
  function browserGo(delta) {
    var tab = browserState.tabs[browserState.active];
    if (!tab) return;
    var ni = tab.i + delta;
    if (ni < 0 || ni >= tab.history.length) return;
    tab.i = ni;
    var w = windows.find(function (x) { return x.id === "browser"; });
    if (w) renderBrowser(w.el.querySelector(".os-win-body"));
  }
  function renderBrowser(body) {
    if (!data) { body.innerHTML = "<p class='os-empty'>Loading content…</p>"; return; }
    var tab = browserState.tabs[browserState.active];
    var addr = tab && tab.history[tab.i] ? tab.history[tab.i] : "home";
    var html = "<div class='os-browser'>" +
      "<div class='os-tabs'>" +
      browserState.tabs.map(function (t, i) {
        return "<button type='button' class='os-tab" + (i === browserState.active ? " active" : "") + "' data-tab='" + i + "'>" + esc(pageTitle(t.history[t.i] || "home")) + "</button>";
      }).join("") +
      "<button type='button' class='os-tab-new' id='os-tab-new' aria-label='New tab'>+</button></div>" +
      "<div class='os-addrbar'>" +
      "<button type='button' id='os-back' aria-label='Back'" + (tab && tab.i > 0 ? "" : " disabled") + ">←</button>" +
      "<button type='button' id='os-fwd' aria-label='Forward'" + (tab && tab.i < tab.history.length - 1 ? "" : " disabled") + ">→</button>" +
      "<span class='os-addr'>rakatos://" + esc(addr) + "</span></div>" +
      "<div class='os-page'>" + renderPage(addr) + "</div></div>";
    body.innerHTML = html;
    body.querySelectorAll(".os-tab").forEach(function (b) {
      b.addEventListener("click", function () {
        browserState.active = Number(b.getAttribute("data-tab"));
        renderBrowser(body);
      });
    });
    var nt = body.querySelector("#os-tab-new");
    if (nt) nt.addEventListener("click", function () {
      browserState.tabs.push({ history: ["home"], i: 0 });
      browserState.active = browserState.tabs.length - 1;
      renderBrowser(body);
    });
    var bk = body.querySelector("#os-back");
    if (bk) bk.addEventListener("click", function () { browserGo(-1); });
    var fw = body.querySelector("#os-fwd");
    if (fw) fw.addEventListener("click", function () { browserGo(1); });
    body.querySelectorAll("[data-nav]").forEach(function (b) {
      b.addEventListener("click", function () { navigate(b.getAttribute("data-nav")); });
    });
    body.querySelectorAll("[data-cert]").forEach(function (b) {
      b.addEventListener("click", function () { openCertViewer(b.getAttribute("data-cert")); });
    });
    var frame = body.querySelector("iframe[data-live]");
    if (frame) {
      var note = body.querySelector("[data-live-note]");
      var done = false;
      frame.addEventListener("load", function () { done = true; if (note) note.textContent = "Live preview above — if it looks empty, the site blocks embedding; the full case study is below."; });
      setTimeout(function () {
        if (!done && note) note.textContent = "The live site is taking a while or blocks embedding — the full case study below has everything.";
      }, 6000);
    }
  }
  function linkRow(url, label) {
    if (!url) return "";
    return "<a class='os-ext-link' href='" + esc(url) + "' target='_blank' rel='noopener'>" + esc(label) + " — opens in a new tab (optional)</a>";
  }
  function renderPage(addr) {
    if (addr === "home") {
      return "<h3>Welcome to the RakatOS browser</h3>" +
        "<p>Everything here lives inside the game. Pick a page — nothing opens a new tab unless you ask it to.</p>" +
        "<div class='os-grid'>" +
        published(data.projects).map(function (p) { return itemCard("projects", p.name, p.tagline || "", p.id, "project"); }).join("") +
        "</div>" +
        "<p><button type='button' class='os-linklike' data-nav='github'>GitHub — @rakatashraf</button> · " +
        "<button type='button' class='os-linklike' data-nav='experience:" + (published(data.experiences)[0] || {}).id + "'>Work experience</button></p>";
    }
    if (addr === "github") {
      return "<h3>GitHub — @rakatashraf</h3>" +
        "<p>GitHub doesn't allow itself to be embedded in another page, so the code lives one optional click away — everything that matters is already written up in the project pages here.</p>" +
        "<ul><li><strong>Lupus Cortex</strong> — lupus-cortex-project</li><li><strong>AgriFusion BD</strong> — AgriFusionBD</li><li><strong>Portfolio (this game)</strong> — portfolio</li></ul>" +
        "<p>" + linkRow("https://github.com/rakatashraf", "Open github.com/rakatashraf") + "</p>";
    }
    if (addr.indexOf("project:") === 0) {
      var p = published(data.projects).find(function (x) { return x.id === addr.slice(8); });
      if (!p) return "<p class='os-empty'>That project isn't here.</p>";
      var total = published(data.projects).length;
      var idx = published(data.projects).indexOf(p) + 1;
      toast(p.name + " — " + idx + " of " + total + " projects");
      var html = "<h3>" + esc(p.name) + "</h3>" +
        (p.tagline ? "<p class='os-tagline'>" + esc(p.tagline) + "</p>" : "") +
        "<p class='os-actions'>" +
        (p.live_url ? linkRow(p.live_url, "Live site") : "") +
        (p.repo_url ? linkRow(p.repo_url, "GitHub repo") : "") +
        ((!p.live_url && !p.repo_url) ? "<span class='os-empty'>No live site or public repo supplied for this project.</span>" : "") +
        "</p>" +
        (p.live_url ? "<p class='os-live-note' data-live-note>Loading the live preview…</p><iframe data-live src='" + esc(p.live_url) + "' sandbox='allow-scripts allow-same-origin allow-forms' title='Live preview of " + esc(p.name) + "'></iframe>" : "") +
        (p.problem && p.problem.indexOf("To be added") !== 0 ? "<h4>The problem</h4><p>" + esc(p.problem) + "</p>" : "") +
        (p.audience ? "<h4>Who it's for</h4><p>" + esc(p.audience) + "</p>" : "") +
        (p.role ? "<h4>My role</h4><p>" + esc(p.role) + "</p>" : "") +
        (p.overview ? "<h4>What it is</h4><p>" + esc(p.overview) + "</p>" : "") +
        (p.features && p.features.length ? "<h4>What it does</h4><ul>" + p.features.map(function (f) { return "<li>" + esc(f) + "</li>"; }).join("") + "</ul>" : "") +
        (p.methodology && p.methodology.indexOf("To be added") !== 0 ? "<h4>How it works</h4><p>" + esc(p.methodology) + "</p>" : "") +
        (p.results ? "<h4>Results &amp; recognition</h4><p>" + esc(p.results) + "</p>" : "") +
        (p.technologies && p.technologies.length ? "<p><strong>Technologies:</strong> " + esc(p.technologies.join(", ")) + "</p>" : "");
      return html;
    }
    if (addr.indexOf("experience:") === 0) {
      var e = published(data.experiences).find(function (x) { return x.id === addr.slice(11); });
      if (!e) return "<p class='os-empty'>That role isn't here.</p>";
      toast(e.organization + " — " + dateRange(e));
      return "<h3>" + esc(e.title) + " — " + esc(e.organization) + "</h3>" +
        "<p class='os-dates'>" + esc(dateRange(e)) + (e.is_current ? " · Current" : "") + "</p>" +
        (e.summary ? "<p>" + esc(e.summary) + "</p>" : "") +
        (e.responsibilities && e.responsibilities.length ? "<h4>Responsibilities</h4><ul>" + e.responsibilities.map(function (r) { return "<li>" + esc(r) + "</li>"; }).join("") + "</ul>" : "") +
        (e.achievements && e.achievements.length ? "<h4>Achievements</h4><ul>" + e.achievements.map(function (r) { return "<li>" + esc(r) + "</li>"; }).join("") + "</ul>" : "") +
        (e.skills && e.skills.length ? "<p><strong>Skills:</strong> " + esc(e.skills.join(", ")) + "</p>" : "");
    }
    if (addr.indexOf("interest:") === 0) {
      var r = (data.research_interests || [])[Number(addr.slice(9).split("-")[1])];
      if (!r) return "<p class='os-empty'>That interest isn't here.</p>";
      return "<h3>" + esc(r) + "</h3><p>One of my research interests. No papers on this yet — when there are, they'll appear here first.</p>";
    }
    if (addr.indexOf("manuscript:") === 0) {
      var it = (data.research_items || []).find(function (x) { return x.id === addr.slice(10); });
      if (!it) return "<p class='os-empty'>That manuscript isn't here.</p>";
      return "<h3>" + esc(it.title) + "</h3>" +
        "<p><strong>" + esc(it.kind || "manuscript") + "</strong> · " + esc(it.role || "") + "</p>" +
        "<p>" + esc(it.notes || "") + "</p>" +
        "<p class='os-note'>A manuscript is work in progress — not a published paper, and never presented as one.</p>";
    }
    return "<p class='os-empty'>Unknown page.</p>";
  }

  /* --- certificate viewer --- */
  function openCertViewer(id) {
    var certs = published(data.certifications);
    var i = 0;
    certs.forEach(function (c, idx) { if (c.id === id) i = idx; });
    certIndex = i;
    openWindow({
      id: "cert", title: "Certificate viewer", icon: "cert", kind: "cert", width: 620, height: 460,
      render: function (body) { renderCert(body); },
      onReopen: function () {
        var w = windows.find(function (x) { return x.id === "cert"; });
        if (w) renderCert(w.el.querySelector(".os-win-body"));
      }
    });
  }
  function renderCert(body) {
    var certs = published(data.certifications);
    if (!certs.length) { body.innerHTML = "<p class='os-empty'>No certifications yet.</p>"; return; }
    var c = certs[certIndex % certs.length];
    var code = c.verify_url ? c.verify_url.split("/").pop() : null;
    body.innerHTML = "<div class='os-cert'>" +
      "<div class='os-cert-frame'><h3>" + esc(c.title) + "</h3>" +
      "<p>" + esc(c.issuer) + (c.platform ? ", via " + esc(c.platform) : "") + "</p>" +
      "<p>Completed " + (c.completed ? esc(c.completed) : "date not supplied") + " · Online non-credit course.</p>" +
      (code ? "<p>Verify code: <strong>" + esc(code) + "</strong></p>" : "<p>No public verification link supplied for this one.</p>") +
      (c.verify_url ? "<p>" + linkRow(c.verify_url, "Verify on Coursera") + "</p>" : "") +
      "</div>" +
      "<div class='os-cert-nav'><button type='button' id='os-cert-prev'>← Previous</button>" +
      "<span>" + (certIndex % certs.length + 1) + " of " + certs.length + "</span>" +
      "<button type='button' id='os-cert-next'>Next →</button></div></div>";
    body.querySelector("#os-cert-prev").addEventListener("click", function () {
      certIndex = (certIndex - 1 + certs.length) % certs.length;
      renderCert(body);
    });
    body.querySelector("#os-cert-next").addEventListener("click", function () {
      certIndex = (certIndex + 1) % certs.length;
      renderCert(body);
    });
  }

  /* --- about / help windows --- */
  function openAboutWindow() {
    openWindow({
      id: "about", title: "About This Room", icon: "resume", kind: "doc", width: 520, height: 340,
      render: function (body) {
        body.innerHTML = "<div class='os-doc'><h3>About this room</h3>" +
          "<p><strong>RakatOS 2.0</strong> — Rakat's room, running as a portfolio. Hand-drawn, zero tracking, no accounts.</p>" +
          "<p>Everything here is real: the projects, the experience, the certifications, the goals. Nothing is invented — if something isn't supplied yet, the room says so.</p>" +
          "<p>Built with vanilla canvas 2D and DOM overlays. The character is a procedural rig drawn from the real turnaround.</p></div>";
      }
    });
  }
  function openHelpWindow() {
    openWindow({
      id: "help", title: "How this works", icon: "file", kind: "doc", width: 520, height: 380,
      render: function (body) {
        body.innerHTML = "<div class='os-doc'><h3>How this works</h3>" +
          "<ul><li>Click a folder on the left, then a file. One click opens.</li>" +
          "<li>Projects open in the browser — tabs, back and forward all work, and nothing leaves the game unless you choose a link marked optional.</li>" +
          "<li>Drag any window by its title bar. Minimize sends it to the taskbar; the square button maximizes.</li>" +
          "<li><strong>Return to Room</strong> (top right, or System menu) takes you back to the room.</li></ul></div>";
      }
    });
  }

  /* --- open / close --- */
  function open(section) {
    if (!overlay) return;
    lastFocus = document.activeElement;
    overlay.classList.remove("hidden");
    overlay.classList.add("os-waking");
    setTimeout(function () { overlay.classList.remove("os-waking"); }, 450);
    if (window.RakatGame) window.RakatGame.setMode("os");
    drawWallpaper();
    if (!windows.length) openFolderWindow(section || "projects");
    else if (section) openFolderWindow(section);
    /* dialogue-chosen deep link (AUD-24) */
    if (window.RakatDialogue) {
      var t = window.RakatDialogue.vars().osTarget;
      if (t && t.folder) {
        if (t.folder === "projects" && t.id) openBrowserPage("project:" + t.id);
        else if (t.folder === "experience") openFolderWindow("experience");
        if (window.RakatDialogue.setVar) window.RakatDialogue.setVar("osTarget", null);
      }
    }
    if (window.RakatGame) window.RakatGame.playCue("monitor");
    var first = overlay.querySelector(".os-win-body button, .os-icon");
    if (first) first.focus();
  }
  function close(silent) {
    if (!overlay) return;
    overlay.classList.add("hidden");
    if (window.RakatGame) {
      window.RakatGame.setMode("room");
      if (!silent) window.RakatGame.playCue("click");
      window.RakatGame.returnFromComputer();
    }
    if (!silent && lastFocus && lastFocus.isConnected && typeof lastFocus.focus === "function") {
      try { lastFocus.focus(); } catch (e) {}
    }
    lastFocus = null;
  }
  function isOpen() {
    return overlay && !overlay.classList.contains("hidden");
  }

  window.RakatOS = {
    init: init,
    open: open,
    close: close,
    isOpen: isOpen,
    setContent: setContent,
    openFolder: openFolderWindow,
    openBrowser: openBrowserPage,
    openCert: openCertViewer,
    windows: function () { return windows.map(function (w) { return { id: w.id, title: w.title, minimized: w.minimized }; }); }
  };
})();
