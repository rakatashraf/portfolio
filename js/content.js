/* content.js — content loading for MY WORLD.
   content.json is the single source of truth. The game fetches it at load
   and hands it to the dialogue runner, the OS and the panels. If the fetch
   fails (e.g. file://), a compact embedded fallback keeps the game playable
   with the verified essentials. When Supabase is configured, published rows
   override the matching sections in memory (never blanking on failure). */
(function () {
  "use strict";

  /* Minimal verified fallback (mirrors content.json; update both together). */
  var FALLBACK = {
    profile: {
      name: "Rakat Bin Ashraf",
      email: "rakatbinashraf@gmail.com",
      phone: "+880 18560-66755",
      linkedin: "https://www.linkedin.com/in/rakatashraf1",
      github: "https://github.com/rakatashraf",
      location: "Rajshahi, Bangladesh",
      availability: "Classes 8:00 AM – 3:00 PM; available for work from 4:00 PM",
      bio: "Final-semester Computer Science and Engineering student at Bangladesh Army University of Engineering & Technology (BAUET), interested in combining technology, business, management and innovation."
    },
    dialogues: {
      welcome: "Hey! Welcome to my world. I'm Rakat. Let's explore what I've been building.",
      "projects-lupus": "This is Lupus Cortex, one of my AI-powered urban intelligence projects. Want to explore how it works?",
      "projects-agrifusion": "This is AgriFusion BD — agricultural intelligence for Bangladesh, built on NASA satellite data.",
      experience: "Here you'll find my professional journey, leadership experience, and the organizations I've worked with.",
      skills: "The Innovation Lab — the tools and skills I actually use. Pick a category to see more.",
      education: "This is the Academy — my BAUET journey and what I'm learning.",
      research: "The Research Library — AI safety, responsible AI, usable security, and geospatial intelligence.",
      contact: "Contact Station — the fastest way to reach me is LinkedIn or email. My CV is one click away."
    },
    projects: [
      { id: "proj-lupus", name: "Lupus Cortex", tagline: "AI-powered urban intelligence and smart-city wellbeing platform", overview: "AI-powered urban intelligence and smart-city wellbeing platform using geospatial and environmental data analysis, machine learning and predictive analytics, with RAG-based AI interaction, NASA Earth observation integrations and a 3D City Builder.", technologies: ["Python", "Machine Learning", "Geospatial Data Analysis", "RAG / LLMs", "NASA Earth Observation Data", "JavaScript"], live_url: "https://lupuscortexdata.tech", repo_url: "https://github.com/rakatashraf/lupus-cortex-project", status: "published" },
      { id: "proj-agrifusion", name: "AgriFusion BD", tagline: "Agricultural intelligence platform for Bangladesh", overview: "Agricultural intelligence platform integrating NASA satellite data for crop monitoring and agricultural risk analysis, with predictive soil moisture and vegetation analysis and a farmer-focused interface for Bangladesh.", technologies: ["Python", "NASA Satellite Data", "Predictive Modeling", "Geospatial Data Analysis", "JavaScript"], live_url: "https://rakatashraf.github.io/AgriFusionBD/", repo_url: "https://github.com/rakatashraf/AgriFusionBD", status: "published" }
    ],
    experiences: [],
    skills: [],
    education: [],
    certifications: [],
    achievements: [],
    research_interests: ["AI safety and governance", "Responsible AI", "Usable security and privacy", "Human-centered technology", "Geospatial intelligence"],
    research_items: [],
    publications: []
  };

  function applyContent(data) {
    window.RAKAT_CONTENT = data;
    if (window.RakatGame) window.RakatGame.setContent(data);
    if (window.RakatDialogue && data.dialogues) window.RakatDialogue.setDialogues(data.dialogues);
    if (window.RakatOS) window.RakatOS.setContent(data);
    if (window.RakatPanels) window.RakatPanels.setContent(data);
  }

  /* --- Contact form: Edge Function when configured, plain notice otherwise --- */
  function bindContactForm() {
    var form = document.getElementById("contact-form");
    if (!form) return;
    form.addEventListener("submit", function (ev) {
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
        if (note) note.textContent = "Thanks — but this form isn't connected yet (it needs the Supabase Edge Function, see README). Please email rakatbinashraf@gmail.com or message on LinkedIn for now.";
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
  }

  /* --- Load content.json when possible; fall back to FALLBACK --- */
  fetch("content.json").then(function (r) { return r.json(); }).then(function (data) {
    applyContent(data);
    // Live Supabase override (only when configured; silent no-op otherwise)
    if (window.RakatSupabase) {
      window.RakatSupabase.fetchAllLive().then(function (live) {
        if (!live || !Object.keys(live).length) return;
        var merged = Object.assign({}, data);
        ["experiences", "projects", "skills", "education", "certifications", "achievements"].forEach(function (k) {
          if (live[k]) merged[k] = live[k];
        });
        if (live.dialogues) {
          var d = {};
          live.dialogues.forEach(function (row) { d[row.key] = row.text; });
          merged.dialogues = Object.assign({}, data.dialogues, d);
        }
        if (live.announcements && live.announcements.length) {
          merged.announcements = live.announcements;
        }
        applyContent(merged);
      }).catch(function () { /* keep content.json — nothing breaks */ });
    }
  }).catch(function () {
    applyContent(FALLBACK);
  });

  document.addEventListener("DOMContentLoaded", bindContactForm);
})();
