/* supabase.js — live reads from Supabase (public site).
   Plain PostgREST fetch — no extra library, no extra weight.
   - Only runs when js/supabase-config.js has a url + anon key.
   - Anon key is safe to publish: RLS limits it to SELECT on published
     rows only (supabase/rls-policies.sql). No service-role key anywhere.
   - On ANY failure (not configured, offline, bad key, empty result) it
     resolves to null and the caller keeps the static HTML / content.json.
     It never blanks a section and never throws to the page.
   - contact_messages is deliberately NOT readable here (insert-only). */
(function () {
  "use strict";
  var cfg = window.SUPABASE_CONFIG || {};
  var BASE = (cfg.url || "").replace(/\/$/, "");
  var KEY = cfg.anonKey || "";

  function configured() { return !!(BASE && KEY); }

  function headers() {
    return { "apikey": KEY, "Authorization": "Bearer " + KEY, "Accept": "application/json" };
  }

  /* GET published rows from one table. `orderBy` is a column name.
     Tables without a `published` column (profiles, dialogues) pass
     published=false to skip the filter. Returns null on any failure. */
  async function fetchPublished(table, orderBy, published) {
    if (!configured()) return null;
    try {
      var url = BASE + "/rest/v1/" + table + "?select=*";
      if (published !== false) url += "&published=eq.true";
      if (orderBy) url += "&order=" + encodeURIComponent(orderBy) + ".asc";
      var r = await fetch(url, { headers: headers() });
      if (!r.ok) return null;
      var data = await r.json();
      if (!Array.isArray(data) || !data.length) return null;
      return data;
    } catch (e) { return null; }
  }

  /* Fetch every public table the site renders, in parallel.
     Returns an object with only the tables that loaded, or {} when
     Supabase is not configured / unreachable. */
  async function fetchAllLive() {
    if (!configured()) return {};
    var jobs = {
      profiles: fetchPublished("profiles", null, false),
      experiences: fetchPublished("experiences", "order_index"),
      projects: fetchPublished("projects", "order_index"),
      skills: fetchPublished("skills", "order_index"),
      education: fetchPublished("education", "order_index"),
      research_items: fetchPublished("research_items", "order_index"),
      achievements: fetchPublished("achievements", "order_index"),
      certifications: fetchPublished("certifications", "order_index"),
      publications: fetchPublished("publications", "order_index"),
      announcements: fetchPublished("announcements", "created_at"),
      dialogues: fetchPublished("dialogues", "key", false)
    };
    var keys = Object.keys(jobs);
    var results = await Promise.all(keys.map(function (k) { return jobs[k]; }));
    var live = {};
    keys.forEach(function (k, i) { if (results[i]) live[k] = results[i]; });
    return live;
  }

  window.RakatSupabase = {
    configured: configured,
    fetchPublished: fetchPublished,
    fetchAllLive: fetchAllLive
  };
})();
