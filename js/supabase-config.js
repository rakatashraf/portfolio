/* Supabase configuration — PUBLIC anon key only.
   NEVER put a service-role key in this file, in any frontend file, or in the repo.
   The anon key is safe to publish: Row Level Security limits it to SELECT on
   published rows only (see supabase/rls-policies.sql). Admin writes happen only
   after Supabase Auth login, from the admin dashboard.
   Setup: copy these values from Supabase Dashboard → Project Settings → API,
   after running supabase/schema.sql + supabase/rls-policies.sql.
   For local testing you may create js/supabase-config.local.js with the same
   shape; it is git-ignored and overrides this file if present. */
window.SUPABASE_CONFIG = {
  url: "",      // e.g. "https://abcdefghijkl.supabase.co"
  anonKey: ""   // the "anon public" key — NOT the service_role key
};
window.SUPABASE_ADMIN_EMAIL = "rakatbinashraf@gmail.com"; // sole admin account (no password stored anywhere)
