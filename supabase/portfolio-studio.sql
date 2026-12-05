-- Apply after the existing schema and RLS SQL, or to a clean project.
-- New content tables are independent of the legacy gaming tables.
create table if not exists public.portfolio_editors (user_id uuid primary key references auth.users(id) on delete cascade);
alter table public.portfolio_editors enable row level security;
revoke all on public.portfolio_editors from anon, authenticated;
create or replace function public.is_portfolio_editor() returns boolean
language sql stable security definer set search_path = '' as $$
  select exists(select 1 from public.portfolio_editors where user_id = auth.uid());
$$;
revoke all on function public.is_portfolio_editor() from public, anon;
grant execute on function public.is_portfolio_editor() to authenticated;
create table if not exists public.portfolio_entries (
  kind text not null check (kind in ('profile','project','experience','pillar','goal','article','credential')),
  key text not null check (length(key) between 1 and 200),
  data jsonb not null check (jsonb_typeof(data)='object' and octet_length(data::text)<=200000),
  primary key(kind,key)
);
create table if not exists public.portfolio_drafts (like public.portfolio_entries including all);
alter table public.portfolio_entries enable row level security;
alter table public.portfolio_drafts enable row level security;
revoke all on public.portfolio_entries, public.portfolio_drafts from anon,authenticated;
grant select on public.portfolio_entries to anon,authenticated;
grant insert,update,delete on public.portfolio_entries to authenticated;
grant select,insert,update,delete on public.portfolio_drafts to authenticated;
drop policy if exists portfolio_public_read on public.portfolio_entries;
create policy portfolio_public_read on public.portfolio_entries for select to anon,authenticated using (true);
drop policy if exists portfolio_editor_write on public.portfolio_entries;
create policy portfolio_editor_write on public.portfolio_entries for all to authenticated using (public.is_portfolio_editor()) with check (public.is_portfolio_editor());
drop policy if exists portfolio_private_drafts on public.portfolio_drafts;
create policy portfolio_private_drafts on public.portfolio_drafts for all to authenticated using (public.is_portfolio_editor()) with check (public.is_portfolio_editor());

create table if not exists public.contact_messages (
  id uuid primary key default gen_random_uuid(),name text not null,email text not null,message text not null,created_at timestamptz not null default now()
);
alter table public.contact_messages enable row level security;
drop policy if exists anon_insert_only on public.contact_messages;
drop policy if exists admin_all on public.contact_messages;
drop policy if exists portfolio_inbox_read on public.contact_messages;
revoke all on public.contact_messages from anon,authenticated;
grant select on public.contact_messages to authenticated;
create policy portfolio_inbox_read on public.contact_messages for select to authenticated using(public.is_portfolio_editor());
create index if not exists portfolio_contact_created_idx on public.contact_messages(created_at);
create index if not exists portfolio_contact_email_idx on public.contact_messages(lower(email),created_at);
create or replace function public.submit_portfolio_contact(p_name text,p_email text,p_message text) returns boolean
language plpgsql security definer set search_path = '' as $$
begin
  if p_name is null or p_email is null or p_message is null or length(trim(p_name)) not between 1 and 100 or length(trim(p_email)) not between 3 and 200 or length(trim(p_message)) not between 1 and 2000 then return false; end if;
  perform pg_catalog.pg_advisory_xact_lock(39102741);
  if (select count(*) from public.contact_messages where created_at>now()-interval '10 minutes')>=30 then return false; end if;
  if (select count(*) from public.contact_messages where lower(email)=lower(trim(p_email)) and created_at>now()-interval '1 hour')>=4 then return false; end if;
  insert into public.contact_messages(name,email,message) values(trim(p_name),lower(trim(p_email)),trim(p_message));
  return true;
end;
$$;
revoke all on function public.submit_portfolio_contact(text,text,text) from public,anon,authenticated;
grant execute on function public.submit_portfolio_contact(text,text,text) to service_role;
-- After creating a verified owner account and disabling public sign-ups, explicitly authorize its UUID:
-- insert into public.portfolio_editors(user_id) values ('<OWNER_AUTH_USER_UUID>') on conflict do nothing;

-- Structured content manager: public snapshots and private drafts.
create table if not exists public.portfolio_collections (
 section text primary key check(section in ('profile','projects','experiences','pillars','skills','research','interests','coursework','education','achievements','certificates','goals','articles')),
 items jsonb not null check(jsonb_typeof(items)='array' and jsonb_array_length(items)<=100 and octet_length(items::text)<=200000)
);
create table if not exists public.portfolio_collection_drafts (like public.portfolio_collections including all);
alter table public.portfolio_collections enable row level security;
alter table public.portfolio_collection_drafts enable row level security;
revoke all on public.portfolio_collections,public.portfolio_collection_drafts from anon,authenticated;
grant select on public.portfolio_collections to anon,authenticated;
grant insert,update,delete on public.portfolio_collections to authenticated;
grant select,insert,update,delete on public.portfolio_collection_drafts to authenticated;
drop policy if exists collection_public_read on public.portfolio_collections;
create policy collection_public_read on public.portfolio_collections for select to anon,authenticated using(true);
drop policy if exists collection_owner_write on public.portfolio_collections;
create policy collection_owner_write on public.portfolio_collections for all to authenticated using(public.is_portfolio_editor()) with check(public.is_portfolio_editor());
drop policy if exists collection_private_drafts on public.portfolio_collection_drafts;
create policy collection_private_drafts on public.portfolio_collection_drafts for all to authenticated using(public.is_portfolio_editor()) with check(public.is_portfolio_editor());
grant delete on public.contact_messages to authenticated;
drop policy if exists portfolio_inbox_delete on public.contact_messages;
create policy portfolio_inbox_delete on public.contact_messages for delete to authenticated using(public.is_portfolio_editor());
insert into storage.buckets(id,name,public,file_size_limit,allowed_mime_types)
values('portfolio-media','portfolio-media',true,15728640,array['image/png','image/jpeg','image/webp','application/pdf'])
on conflict(id) do update set public=true,file_size_limit=15728640,allowed_mime_types=excluded.allowed_mime_types;
drop policy if exists portfolio_media_owner_read on storage.objects;
create policy portfolio_media_owner_read on storage.objects for select to authenticated using(bucket_id='portfolio-media' and public.is_portfolio_editor());
drop policy if exists portfolio_media_owner_insert on storage.objects;
create policy portfolio_media_owner_insert on storage.objects for insert to authenticated with check(bucket_id='portfolio-media' and public.is_portfolio_editor());
drop policy if exists portfolio_media_owner_delete on storage.objects;
create policy portfolio_media_owner_delete on storage.objects for delete to authenticated using(bucket_id='portfolio-media' and public.is_portfolio_editor());
