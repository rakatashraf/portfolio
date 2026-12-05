-- Rakat World — Row Level Security (run AFTER supabase/schema.sql)
-- Principle: the public website can ONLY read rows where published = true.
-- Only the signed-in admin (rakatbinashraf@gmail.com) can write anything.
-- The anon key in js/supabase-config.js is safe to publish because of this.
-- NO service-role key is used anywhere in the website or admin dashboard.

alter table public.profiles        enable row level security;
alter table public.experiences     enable row level security;
alter table public.projects        enable row level security;
alter table public.skills          enable row level security;
alter table public.education       enable row level security;
alter table public.research_items  enable row level security;
alter table public.achievements    enable row level security;
alter table public.certifications  enable row level security;
alter table public.publications    enable row level security;
alter table public.announcements   enable row level security;
alter table public.dialogues       enable row level security;
alter table public.media           enable row level security;
alter table public.contact_messages enable row level security;  -- Slice 2

-- One admin email. The auth.users row for this email is the ONLY writer.
-- (auth.jwt() ->> 'email') is the signed-in user's email from Supabase Auth.
create or replace function public.is_admin() returns boolean as $$
  select coalesce((auth.jwt() ->> 'email') = 'rakatbinashraf@gmail.com', false);
$$ language sql stable security definer;

-- Helper: drop a policy if it exists, so this file is re-runnable.
do $$ declare t text; p text; begin
  for t in select unnest(array['profiles','experiences','projects','skills','education','research_items','achievements','certifications','publications','announcements','dialogues','media','contact_messages']) loop
    for p in select unnest(array['public_read_published','admin_all','anon_insert_only']) loop
      execute format('drop policy if exists %I on public.%I', p, t);
    end loop;
  end loop;
end $$;

-- Public: read published rows only. Drafts / unpublished rows are invisible.
-- (profiles + dialogues have no "published" flag: they are public by design,
--  but still read-only for anon — only the admin can change them.)
create policy public_read_published on public.profiles       for select using (true);
create policy public_read_published on public.dialogues      for select using (true);
create policy public_read_published on public.experiences    for select using (published = true);
create policy public_read_published on public.projects       for select using (published = true);
create policy public_read_published on public.skills         for select using (published = true);
create policy public_read_published on public.education      for select using (published = true);
create policy public_read_published on public.research_items for select using (published = true);
create policy public_read_published on public.achievements   for select using (published = true);
create policy public_read_published on public.certifications for select using (published = true);
create policy public_read_published on public.publications   for select using (published = true);
create policy public_read_published on public.announcements  for select using (published = true);
create policy public_read_published on public.media          for select using (true);

-- Admin: full write access, only when signed in as rakatbinashraf@gmail.com.
-- Applies to every table, all operations (insert / update / delete).
create policy admin_all on public.profiles       for all using (public.is_admin()) with check (public.is_admin());
create policy admin_all on public.experiences    for all using (public.is_admin()) with check (public.is_admin());
create policy admin_all on public.projects       for all using (public.is_admin()) with check (public.is_admin());
create policy admin_all on public.skills         for all using (public.is_admin()) with check (public.is_admin());
create policy admin_all on public.education      for all using (public.is_admin()) with check (public.is_admin());
create policy admin_all on public.research_items for all using (public.is_admin()) with check (public.is_admin());
create policy admin_all on public.achievements   for all using (public.is_admin()) with check (public.is_admin());
create policy admin_all on public.certifications for all using (public.is_admin()) with check (public.is_admin());
create policy admin_all on public.publications   for all using (public.is_admin()) with check (public.is_admin());
create policy admin_all on public.announcements  for all using (public.is_admin()) with check (public.is_admin());
create policy admin_all on public.dialogues      for all using (public.is_admin()) with check (public.is_admin());
create policy admin_all on public.media          for all using (public.is_admin()) with check (public.is_admin());
-- Contact messages: admin reads/deletes; anon can only INSERT, never SELECT.
create policy admin_all on public.contact_messages for all using (public.is_admin()) with check (public.is_admin());
-- Public contact inserts must go through the validated, rate-limited Edge Function.
-- Do not recreate a direct anonymous INSERT policy.

-- Storage bucket "media" (create in Dashboard → Storage → New bucket, name: media, PUBLIC).
-- Then, in Storage → Policies, add:
--   SELECT: public read (bucket_id = 'media')
--   INSERT / UPDATE / DELETE: only when public.is_admin() is true.
-- The admin dashboard uploads CVs and screenshots to this bucket; the public
-- site only ever reads the public URLs it returns.
