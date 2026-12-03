/* Studio — admin dashboard for Rakat World.
   Auth: Supabase Auth (email + password). Only rakatbinashraf@gmail.com
   can write — enforced server-side by Row Level Security, not by this UI.
   No secrets are stored here. If Supabase is not configured, the dashboard
   shows the "not configured" state and does nothing else. */
(function () {
  "use strict";
  var cfg = window.SUPABASE_CONFIG || {};
  var ADMIN_EMAIL = window.SUPABASE_ADMIN_EMAIL || "rakatbinashraf@gmail.com";
  var notCfg = document.getElementById("not-configured");
  var loginView = document.getElementById("login-view");
  var appView = document.getElementById("app-view");
  var authState = document.getElementById("auth-state");
  var logoutBtn = document.getElementById("btn-logout");

  if (!cfg.url || !cfg.anonKey) { notCfg.hidden = false; authState.textContent = "Not configured"; return; }
  if (typeof supabase === "undefined") {
    notCfg.hidden = false;
    notCfg.querySelector("p").textContent = "The Supabase library (CDN) did not load. Check your connection and reload.";
    authState.textContent = "Library failed to load"; return;
  }
  var client = supabase.createClient(cfg.url, cfg.anonKey);

  /* Table definitions: field types — text | textarea | date | number | bool | list (one per line)
     `order` / `created` say which columns exist, so list ordering never
     queries a column a table does not have (profiles has neither;
     announcements and contact_messages have created_at only). */
  var TABLES = [
    { key: "profiles", label: "Profile", hint: "Your name, bio, contact details. One row. cv_url is the public URL of the current CV in Storage.", pk: "id",
      fields: ["name|text", "role|text", "bio|textarea", "location|text", "availability|text", "email|text", "phone|text", "linkedin|text", "github|text", "cv_url|text"] },
    { key: "experiences", label: "Experience", hint: "Roles, responsibilities, achievements, outcomes. Unpublish to hide without deleting. Order = order_index (lowest first) — use ↑ ↓ to reorder.", pk: "id", order: true, created: true,
      fields: ["slug|text", "title|text", "organization|text", "summary|textarea", "responsibilities|list", "achievements|list", "outcomes|list", "skills|list", "start_date|date", "end_date|date", "is_current|bool", "notes|textarea", "order_index|number", "published|bool"] },
    { key: "projects", label: "Projects", hint: "Full project records. Fields left as “To be added in admin” show on the site — fill them before publishing new projects.", pk: "id", order: true, created: true,
      fields: ["slug|text", "name|text", "tagline|text", "overview|textarea", "problem|textarea", "audience|text", "role|text", "technologies|list", "features|list", "architecture|textarea", "methodology|textarea", "results|textarea", "roadmap|textarea", "live_url|text", "repo_url|text", "notes|textarea", "order_index|number", "published|bool"] },
    { key: "skills", label: "Skills", hint: "One row per category. Items: one skill per line.", pk: "id", order: true,
      fields: ["category|text", "items|list", "order_index|number", "published|bool"] },
    { key: "education", label: "Education", hint: "Degrees and academic records.", pk: "id", order: true, created: true,
      fields: ["degree|text", "institution|text", "start_date|date", "end_date|date", "notes|textarea", "order_index|number", "published|bool"] },
    { key: "research_items", label: "Research", hint: "Papers, proposals, reports, conference items. kind: paper | proposal | report | conference | interest. Empty until you add records — nothing is invented.", pk: "id", order: true, created: true,
      fields: ["kind|text", "title|text", "description|textarea", "link|text", "year|number", "order_index|number", "published|bool"] },
    { key: "achievements", label: "Achievements", hint: "Awards, competitions, recognition.", pk: "id", order: true, created: true,
      fields: ["title|text", "organization|text", "description|textarea", "date_text|text", "notes|textarea", "order_index|number", "published|bool"] },
    { key: "certifications", label: "Certifications", hint: "Verified certificates only — include the verify URL.", pk: "id", order: true, created: true,
      fields: ["title|text", "issuer|text", "platform|text", "completed|date", "verify_url|text", "notes|textarea", "order_index|number", "published|bool"] },
    { key: "publications", label: "Publications", hint: "Empty until you add records — nothing is invented.", pk: "id", order: true, created: true,
      fields: ["title|text", "authors|text", "venue|text", "year|number", "link|text", "notes|textarea", "order_index|number", "published|bool"] },
    { key: "announcements", label: "Announcements", hint: "Site announcement banner text. Only published rows show.", pk: "id", created: true,
      fields: ["text|textarea", "published|bool"] },
    { key: "dialogues", label: "Character dialogue", hint: "What Rakat says in the game, per district. key is fixed (e.g. welcome, experience, projects-lupus).", pk: "key",
      fields: ["key|text", "text|textarea"] },
    { key: "contact_messages", label: "Messages", hint: "Inbox from the public contact form. Read-only in practice — delete spam here. Visitors can never read these (RLS: insert-only for anon).", pk: "id", created: true,
      fields: ["name|text", "email|text", "message|textarea"] }
  ];
  var current = TABLES[1]; // Experience first — the most-edited table
  var editing = null; // row being edited, or "new"

  function esc(s) { return String(s == null ? "" : s).replace(/[&<>"']/g, function (c) { return { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]; }); }
  function listToText(v) { return Array.isArray(v) ? v.join("\n") : (v || ""); }
  function textToList(v) { return v.split("\n").map(function (s) { return s.trim(); }).filter(Boolean); }
  function rowTitle(t, r) {
    if (t.key === "profiles") return r.name || "Profile";
    if (t.key === "dialogues") return r.key;
    if (t.key === "skills") return r.category;
    if (t.key === "announcements") return (r.text || "").slice(0, 80);
    if (t.key === "contact_messages") return (r.name || "?") + " — " + (r.message || "").slice(0, 80);
    return r.title || r.name || r.degree || r.slug || "(untitled)";
  }
  function rowSub(t, r) {
    var bits = [];
    if (r.organization) bits.push(r.organization);
    if (r.issuer) bits.push(r.issuer);
    if (r.start_date || r.end_date) bits.push((r.start_date || "?") + " → " + (r.end_date || (r.is_current ? "Present" : "?")));
    if (r.order_index != null) bits.push("order " + r.order_index);
    return bits.join(" · ");
  }

  function renderTabs() {
    var nav = document.getElementById("tabs");
    nav.innerHTML = "";
    TABLES.forEach(function (t) {
      var b = document.createElement("button");
      b.type = "button"; b.textContent = t.label;
      b.setAttribute("aria-pressed", String(t === current));
      b.addEventListener("click", function () { current = t; editing = null; renderAll(); });
      nav.appendChild(b);
    });
  }

  async function loadRows() {
    var q = client.from(current.key).select("*");
    // Only order by columns the table actually has (Slice 2 fix: profiles
    // has no order_index/created_at, announcements has no order_index —
    // ordering by a missing column made those tabs fail to load at all).
    if (current.key === "dialogues") q = q.order("key", { ascending: true });
    else {
      if (current.order) q = q.order("order_index", { ascending: true, nullsFirst: false });
      if (current.created) q = q.order("created_at", { ascending: current.key === "contact_messages" ? false : true });
    }
    var res = await q;
    if (res.error) throw res.error;
    return res.data || [];
  }

  /* Swap order_index with the neighbouring row (reorder). */
  async function moveRow(rows, idx, dir) {
    var other = rows[idx + dir];
    if (!other) return;
    var a = rows[idx], b = other;
    var ao = a.order_index == null ? idx : a.order_index;
    var bo = b.order_index == null ? idx + dir : b.order_index;
    var r1 = await client.from(current.key).update({ order_index: bo }).eq(current.pk, a[current.pk]);
    if (r1.error) { alert("Reorder failed: " + r1.error.message); return; }
    var r2 = await client.from(current.key).update({ order_index: ao }).eq(current.pk, b[current.pk]);
    if (r2.error) alert("Reorder partially failed: " + r2.error.message);
    renderAll();
  }

  async function renderAll() {
    renderTabs();
    document.getElementById("table-title").textContent = current.label;
    document.getElementById("table-hint").textContent = current.hint;
    document.getElementById("media-panel").hidden = current.key !== "profiles";
    var list = document.getElementById("list");
    var editor = document.getElementById("editor");
    editor.hidden = true; editor.innerHTML = "";
    list.innerHTML = "<p class='muted'>Loading…</p>";
    try {
      var rows = await loadRows();
      // Overview counts — select("*") with head:true: dialogues has no
      // `id` column, so counting by id failed for that tab (Slice 2 fix).
      var counts = await Promise.all(TABLES.map(async function (t) {
        var r = await client.from(t.key).select("*", { count: "exact", head: true });
        return t.label + ": " + (r.count != null ? r.count : "?");
      }));
      document.getElementById("overview").innerHTML = "<strong>Overview.</strong> " + counts.join(" · ") +
        "<br><span class='muted'>Signed in as " + esc(ADMIN_EMAIL) + ". Public site: https://rakatashraf.github.io/portfolio/ — changes appear after refresh (published rows only).</span>";
      list.innerHTML = "";
      if (!rows.length) list.innerHTML = "<p class='empty'>No records yet. Click “+ Add new”.</p>";
      rows.forEach(function (r, idx) {
        var div = document.createElement("div"); div.className = "row";
        var pub = r.published === undefined ? "" : "<span class='badge " + (r.published ? "pub" : "draft") + "'>" + (r.published ? "Published" : "Draft") + "</span>";
        div.innerHTML = "<div><div class='title'>" + esc(rowTitle(current, r)) + "</div><div class='sub'>" + esc(rowSub(current, r)) + "</div></div>" + pub;
        var acts = document.createElement("div"); acts.className = "actions";
        if (current.order) {
          var upBtn = document.createElement("button"); upBtn.className = "btn btn-small btn-ghost"; upBtn.type = "button"; upBtn.textContent = "↑"; upBtn.title = "Move up"; upBtn.disabled = idx === 0;
          upBtn.addEventListener("click", function () { moveRow(rows, idx, -1); });
          acts.appendChild(upBtn);
          var dnBtn = document.createElement("button"); dnBtn.className = "btn btn-small btn-ghost"; dnBtn.type = "button"; dnBtn.textContent = "↓"; dnBtn.title = "Move down"; dnBtn.disabled = idx === rows.length - 1;
          dnBtn.addEventListener("click", function () { moveRow(rows, idx, 1); });
          acts.appendChild(dnBtn);
        }
        var editBtn = document.createElement("button"); editBtn.className = "btn btn-small"; editBtn.textContent = "Edit"; editBtn.type = "button";
        editBtn.addEventListener("click", function () { openEditor(r); });
        acts.appendChild(editBtn);
        if (r.published !== undefined) {
          var pubBtn = document.createElement("button"); pubBtn.className = "btn btn-small btn-ghost"; pubBtn.type = "button";
          pubBtn.textContent = r.published ? "Unpublish" : "Publish";
          pubBtn.addEventListener("click", async function () {
            var pk = current.pk; var patch = {}; patch.published = !r.published;
            var res = await client.from(current.key).update(patch).eq(pk, r[pk]);
            if (res.error) alert("Save failed: " + res.error.message); else renderAll();
          });
          acts.appendChild(pubBtn);
        }
        if (current.key !== "profiles") {
          var delBtn = document.createElement("button"); delBtn.className = "btn btn-small btn-danger"; delBtn.type = "button"; delBtn.textContent = "Delete";
          delBtn.addEventListener("click", async function () {
            if (!confirm("Delete “" + rowTitle(current, r) + "” permanently? This cannot be undone from here — restore from a Supabase backup if needed.")) return;
            var res = await client.from(current.key).delete().eq(current.pk, r[current.pk]);
            if (res.error) alert("Delete failed: " + res.error.message); else renderAll();
          });
          acts.appendChild(delBtn);
        }
        div.appendChild(acts); list.appendChild(div);
      });
      if (current.key === "profiles") renderMedia();
    } catch (e) { list.innerHTML = "<p class='error'>Could not load: " + esc(e.message) + "</p>"; }
  }

  function openEditor(row) {
    editing = row || "new";
    var form = document.getElementById("editor");
    form.hidden = false; form.innerHTML = "";
    var h = document.createElement("h3"); h.textContent = (row ? "Edit: " : "New: ") + rowTitle(current, row || {});
    form.appendChild(h);
    current.fields.forEach(function (spec) {
      var parts = spec.split("|"); var name = parts[0], type = parts[1];
      var val = row ? row[name] : (type === "bool" ? false : (type === "number" ? 0 : ""));
      var label = document.createElement("label"); label.textContent = name;
      if (type === "bool") {
        label.className = "check-row";
        var cb = document.createElement("input"); cb.type = "checkbox"; cb.name = name; cb.checked = !!val;
        label.appendChild(cb);
      } else if (type === "textarea" || type === "list") {
        var ta = document.createElement("textarea"); ta.name = name;
        ta.value = type === "list" ? listToText(val) : (val || "");
        ta.placeholder = type === "list" ? "One item per line" : "";
        label.appendChild(ta);
      } else {
        var inp = document.createElement("input"); inp.name = name;
        inp.type = type === "date" ? "date" : type === "number" ? "number" : "text";
        inp.value = val == null ? "" : val;
        if (name === "key" && row) inp.readOnly = true;
        label.appendChild(inp);
      }
      form.appendChild(label);
    });
    var save = document.createElement("button"); save.className = "btn"; save.type = "submit"; save.textContent = "Save";
    var cancel = document.createElement("button"); cancel.className = "btn btn-ghost"; cancel.type = "button"; cancel.textContent = "Cancel";
    cancel.addEventListener("click", function () { form.hidden = true; form.innerHTML = ""; });
    form.appendChild(save); form.appendChild(cancel);
    form.onsubmit = async function (ev) {
      ev.preventDefault();
      var data = {};
      current.fields.forEach(function (spec) {
        var parts = spec.split("|"); var name = parts[0], type = parts[1];
        var el = form.elements[name]; if (!el) return;
        if (type === "bool") data[name] = el.checked;
        else if (type === "list") data[name] = textToList(el.value);
        else if (type === "number") data[name] = el.value === "" ? null : Number(el.value);
        else data[name] = el.value === "" ? null : el.value;
      });
      var res;
      if (editing === "new") res = await client.from(current.key).insert(data);
      else res = await client.from(current.key).update(data).eq(current.pk, editing[current.pk]);
      if (res.error) alert("Save failed: " + res.error.message);
      else { alert("Saved. Published rows appear on the public site after refresh."); renderAll(); }
    };
    form.scrollIntoView({ behavior: "smooth", block: "start" });
  }

  async function renderMedia() {
    var box = document.getElementById("media-list");
    if (!box) return;
    var res = await client.from("media").select("*").order("created_at", { ascending: false }).limit(20);
    if (res.error) { box.innerHTML = "<p class='error'>Media list failed: " + esc(res.error.message) + "</p>"; return; }
    box.innerHTML = (res.data || []).map(function (m) {
      return "<p><a href='" + esc(m.public_url || "#") + "'>" + esc(m.file_name) + "</a> — " + esc(m.alt_text || "") + "</p>";
    }).join("") || "<p class='muted'>No media uploaded yet.</p>";
  }

  var uploadBtn = document.getElementById("btn-upload");
  if (uploadBtn) uploadBtn.addEventListener("click", async function () {
    var file = document.getElementById("file-input").files[0];
    var status = document.getElementById("upload-status");
    if (!file) { status.textContent = "Choose a file first."; return; }
    status.textContent = "Uploading…";
    var path = "uploads/" + Date.now() + "-" + file.name.replace(/[^A-Za-z0-9._-]/g, "_");
    var up = await client.storage.from("media").upload(path, file, { upsert: false });
    if (up.error) { status.textContent = "Upload failed: " + up.error.message + " — did you create the public bucket “media” (see supabase/README.md step 4)?"; return; }
    var pub = client.storage.from("media").getPublicUrl(path);
    await client.from("media").insert({ file_name: file.name, storage_path: path, public_url: pub.data.publicUrl, alt_text: file.name, kind: file.type.includes("pdf") ? "cv" : "other" });
    status.textContent = "Uploaded. Public URL: " + pub.data.publicUrl + " — paste it into the profile cv_url field for a CV.";
    renderMedia();
  });

  document.getElementById("btn-new").addEventListener("click", function () { openEditor(null); });

  /* --- Auth --- */
  async function refreshSession() {
    var s = await client.auth.getSession();
    var user = s.data.session && s.data.session.user;
    if (user) {
      if (user.email !== ADMIN_EMAIL) {
        await client.auth.signOut();
        authState.textContent = "Signed in as the wrong account — signed out.";
        loginView.hidden = false; appView.hidden = true; logoutBtn.hidden = true; return;
      }
      authState.textContent = "Signed in: " + user.email;
      loginView.hidden = true; appView.hidden = false; logoutBtn.hidden = false;
      renderAll();
    } else {
      authState.textContent = "Not signed in";
      loginView.hidden = false; appView.hidden = true; logoutBtn.hidden = true;
    }
  }
  document.getElementById("login-form").addEventListener("submit", async function (ev) {
    ev.preventDefault();
    var err = document.getElementById("login-error"); err.textContent = "";
    var email = document.getElementById("login-email").value.trim();
    var password = document.getElementById("login-password").value;
    var res = await client.auth.signInWithPassword({ email: email, password: password });
    if (res.error) err.textContent = "Sign-in failed: " + res.error.message;
    else refreshSession();
  });
  logoutBtn.addEventListener("click", async function () { await client.auth.signOut(); refreshSession(); });
  client.auth.onAuthStateChange(function () { refreshSession(); });
  refreshSession();
})();
