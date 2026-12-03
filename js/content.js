/* content.js — Quick Access behaviour + content loading.
   The page already contains the full portfolio as static HTML, so it works
   with no JS and no network. This script only ADDS: search filtering,
   mode toggle, contact-form delivery, and live content:
     1. content.json (when served over http(s)) refreshes the announcement
        + dialogue text from the single source of truth.
     2. When Supabase is configured (js/supabase-config.js), published
        rows from Supabase (js/supabase.js) override the matching sections
        — experiences, projects, skills, education, certifications,
        achievements, announcements, dialogues. Live data NEVER removes
        static content on failure: if a table fails to load or comes back
        empty, that section keeps its static HTML untouched. */
(function () {
  "use strict";

  function esc(s) { return String(s == null ? "" : s).replace(/[&<>"']/g, function (c) { return { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]; }); }
  function listHtml(items, tag) {
    if (!items || !items.length) return "";
    return items.map(function (x) { return "<" + tag + ">" + esc(x) + "</" + tag + ">"; }).join("");
  }
  var MONTHS = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];
  function fmtDate(d) {
    if (!d) return "";
    var p = String(d).split("-");
    if (p.length >= 2) return MONTHS[Number(p[1]) - 1] + " " + p[0];
    return String(d);
  }
  function dateRange(r) {
    var s = fmtDate(r.start_date), e = r.is_current ? "Present" : fmtDate(r.end_date);
    if (!s && !e) return "";
    return s + (e ? " – " + e : "");
  }

  /* --- Search: filter cards/sections by text --- */
  var search = document.getElementById("site-search");
  if (search) {
    search.addEventListener("input", function () {
      var q = search.value.trim().toLowerCase();
      document.querySelectorAll("[data-search]").forEach(function (el) {
        el.style.display = !q || (el.dataset.search + " " + el.textContent).toLowerCase().includes(q) ? "" : "none";
      });
      if (q) {
        var first = document.querySelector('[data-search]:not([style*="none"])');
        if (first) first.setAttribute("tabindex", "-1");
      }
    });
  }

  /* --- Adventure / Quick Access mode toggle --- */
  var toggle = document.getElementById("mode-toggle");
  var gameSection = document.getElementById("game");
  function setMode(adventure) {
    document.body.classList.toggle("adventure", adventure);
    if (toggle) {
      toggle.textContent = adventure ? "Quick Access Mode" : "Adventure Mode";
      toggle.setAttribute("aria-pressed", String(adventure));
    }
    if (adventure && gameSection) gameSection.scrollIntoView({ behavior: "smooth", block: "start" });
    try { localStorage.setItem("rakatworld-mode", adventure ? "adventure" : "quick"); } catch (e) {}
  }
  if (toggle) toggle.addEventListener("click", function () {
    setMode(!document.body.classList.contains("adventure"));
    if (window.RakatGame) window.RakatGame.focus();
  });
  var cta = document.getElementById("cta-play");
  if (cta) cta.addEventListener("click", function () { setMode(true); });
  try {
    if (localStorage.getItem("rakatworld-mode") === "adventure") setMode(true);
  } catch (e) {}

  /* --- Contact form: Edge Function when configured, plain notice otherwise --- */
  var form = document.getElementById("contact-form");
  if (form) form.addEventListener("submit", function (ev) {
    ev.preventDefault();
    var note = document.getElementById("contact-note");
    var btn = form.querySelector("button[type=submit]");
    var cfg = window.SUPABASE_CONFIG || {};
    var data = {
      name: form.elements.name.value.trim(),
      email: form.elements.email.value.trim(),
      message: form.elements.message.value.trim()
    };
    if (!data.name || !data.email || !data.message) {
      if (note) note.textContent = "Please fill in your name, email and message.";
      return;
    }
    if (!cfg.url || !cfg.anonKey) {
      if (note) note.textContent = "Thanks — but this form is not connected yet (it needs a Supabase Edge Function, see README). Please email rakatbinashraf@gmail.com or message on LinkedIn for now.";
      if (btn) btn.textContent = "Not connected yet — use email";
      return;
    }
    if (btn) { btn.disabled = true; btn.textContent = "Sending…"; }
    fetch(cfg.url.replace(/\/$/, "") + "/functions/v1/contact", {
      method: "POST",
      headers: { "Content-Type": "application/json", "apikey": cfg.anonKey, "Authorization": "Bearer " + cfg.anonKey },
      body: JSON.stringify(data)
    }).then(function (r) { return r.json().then(function (j) { return { ok: r.ok, body: j }; }); })
    .then(function (res) {
      if (res.ok) {
        if (note) note.textContent = "Message sent — thank you. I'll reply from rakatbinashraf@gmail.com.";
        form.reset();
        if (btn) btn.textContent = "Sent ✓";
      } else {
        if (note) note.textContent = "Could not send that (" + (res.body.error || "server error") + "). Please email rakatbinashraf@gmail.com instead.";
        if (btn) { btn.disabled = false; btn.textContent = "Send message"; }
      }
    }).catch(function () {
      if (note) note.textContent = "Could not reach the contact service. Please email rakatbinashraf@gmail.com instead.";
      if (btn) { btn.disabled = false; btn.textContent = "Send message"; }
    });
  });

  /* --- Live renderers: replace a section's cards ONLY when live rows exist --- */
  function renderExperiences(rows) {
    var list = document.getElementById("experience-list");
    if (!list) return;
    list.innerHTML = rows.map(function (r) {
      var h = "<article class='card' data-search='" + esc(((r.title || "") + " " + (r.organization || "")).toLowerCase()) + "'>" +
        "<h3>" + esc(r.title) + " — " + esc(r.organization) + "</h3>" +
        "<p class='dates'>" + esc(dateRange(r)) + "</p>" +
        (r.summary ? "<p>" + esc(r.summary) + "</p>" : "") +
        (r.responsibilities && r.responsibilities.length ? "<h4>Responsibilities</h4><ul>" + listHtml(r.responsibilities, "li") + "</ul>" : "") +
        (r.achievements && r.achievements.length ? "<h4>Achievements</h4><ul>" + listHtml(r.achievements, "li") + "</ul>" : "") +
        (r.outcomes && r.outcomes.length ? "<h4>Outcomes</h4><ul>" + listHtml(r.outcomes, "li") + "</ul>" : "") +
        "</article>";
      return h;
    }).join("");
  }
  function renderProjects(rows) {
    var wrap = document.querySelector("#projects .cards");
    if (!wrap) return;
    wrap.innerHTML = rows.map(function (r) {
      return "<article class='card' data-search='" + esc(((r.name || "") + " " + (r.tagline || "")).toLowerCase()) + "'>" +
        "<h3>" + esc(r.name) + "</h3>" +
        (r.tagline ? "<p class='tagline'>" + esc(r.tagline) + "</p>" : "") +
        (r.overview ? "<p>" + esc(r.overview) + "</p>" : "") +
        (r.technologies && r.technologies.length ? "<p><strong>Technologies:</strong> " + esc(r.technologies.join(", ")) + "</p>" : "") +
        (r.features && r.features.length ? "<p><strong>Features:</strong></p><ul>" + listHtml(r.features, "li") + "</ul>" : "") +
        "<p>" + (r.live_url ? "<a href='" + esc(r.live_url) + "'>Live site</a>" : "") +
        (r.live_url && r.repo_url ? " · " : "") +
        (r.repo_url ? "<a href='" + esc(r.repo_url) + "'>GitHub</a>" : "") + "</p></article>";
    }).join("");
  }
  function renderSkills(rows) {
    var grid = document.querySelector("#skills .skill-grid");
    if (!grid) return;
    grid.innerHTML = rows.map(function (r) {
      return "<article class='card'><h3>" + esc(r.category) + "</h3><ul class='tags'>" +
        (r.items || []).map(function (i) { return "<li>" + esc(i) + "</li>"; }).join("") + "</ul></article>";
    }).join("");
  }
  function renderEducation(rows) {
    var sec = document.getElementById("education");
    var card = sec && sec.querySelector("article.card");
    if (!card) return;
    var r = rows[0];
    card.innerHTML = "<h3>" + esc(r.degree) + "</h3><p><strong>" + esc(r.institution) + "</strong> · " +
      esc(dateRange(r)) + "</p>" + (r.notes ? "<p>" + esc(r.notes) + "</p>" : "");
  }
  function renderCertifications(rows) {
    var wrap = document.querySelector("#research .cards");
    if (!wrap) return;
    wrap.innerHTML = rows.map(function (r) {
      return "<article class='card'><h4>" + esc(r.title) + "</h4><p>" + esc(r.issuer) +
        (r.platform ? ", via " + esc(r.platform) : "") +
        (r.completed ? " · Completed " + esc(r.completed) : "") + " · Online non-credit course.</p>" +
        (r.verify_url ? "<p><a href='" + esc(r.verify_url) + "'>Verify on Coursera</a></p>" : "") + "</article>";
    }).join("");
  }
  function renderAchievements(rows) {
    var sec = document.getElementById("achievements");
    var ul = sec && sec.querySelector("ul");
    if (!ul) return;
    ul.innerHTML = rows.map(function (r) {
      return "<li><strong>" + esc(r.title) + (r.organization ? " — " + esc(r.organization) : "") + ".</strong> " +
        esc(r.description || "") + (r.date_text ? " (" + esc(r.date_text) + ")" : "") + "</li>";
    }).join("");
  }
  function applyLive(live) {
    window.RAKAT_LIVE = live;
    if (live.dialogues) {
      var d = {};
      live.dialogues.forEach(function (row) { d[row.key] = row.text; });
      if (window.RakatGame) window.RakatGame.setDialogues(d);
    }
    if (live.announcements && live.announcements.length) {
      var hero = document.querySelector(".hero-note");
      if (hero) hero.textContent = live.announcements[0].text + " ";
    }
    if (live.experiences) renderExperiences(live.experiences);
    if (live.projects) renderProjects(live.projects);
    if (live.skills) renderSkills(live.skills);
    if (live.education) renderEducation(live.education);
    if (live.certifications) renderCertifications(live.certifications);
    if (live.achievements) renderAchievements(live.achievements);
  }

  /* --- Load content.json when possible (http(s) only; file:// fetch fails silently) --- */
  fetch("content.json").then(function (r) { return r.json(); }).then(function (data) {
    window.RAKAT_CONTENT = data;
    if (window.RakatGame && data.dialogues) window.RakatGame.setDialogues(data.dialogues);
    if (data.announcements && data.announcements.length) {
      var a = data.announcements.find(function (x) { return x.status === "published"; });
      if (a) {
        var hero = document.querySelector(".hero-note");
        if (hero) hero.textContent = a.text + " ";
      }
    }
  }).catch(function () { /* static HTML is the fallback — nothing breaks */ });

  /* --- Live Supabase override (only when configured; silent no-op otherwise) --- */
  if (window.RakatSupabase) {
    window.RakatSupabase.fetchAllLive().then(function (live) {
      if (live && Object.keys(live).length) applyLive(live);
    }).catch(function () { /* keep static HTML — nothing breaks */ });
  }
})();
