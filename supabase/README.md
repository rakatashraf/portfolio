# Supabase setup — Rakat World (beginner-friendly)

**For:** Rakat Bin Ashraf — sole admin account: **rakatbinashraf@gmail.com**
**Cost:** $0 (Supabase free tier). **Time:** about 20 minutes.
**You do NOT need to write code.** You only click through the Supabase dashboard
and paste the two SQL files in this folder.

> No password is stored anywhere in this repo. You choose your admin password
> in the Supabase dashboard (step 3) and keep it in your password manager.
> Never share it, and never paste it into any file.

## Step 1 — Create the project (5 min)

1. Go to https://supabase.com/dashboard and sign in (or create a free account
   with `rakatbinashraf@gmail.com`).
2. Click **New project**.
3. Name: `rakat-world` — any name works. Database password: generate a strong
   one and save it in your password manager (this is the *database* password,
   different from your login password — you will not need it day to day).
4. Region: pick **Singapore (ap-southeast-1)** — closest to Bangladesh.
5. Click **Create new project** and wait ~2 minutes for it to finish.

## Step 2 — Create the tables and seed content (5 min)

1. In the left sidebar, open **SQL Editor** → **New query**.
2. Open the file `supabase/schema.sql` from this repo, copy its entire contents,
   paste into the query box, click **Run**. You should see “Success. No rows returned.”
3. Open a second **New query**, paste the entire contents of
   `supabase/rls-policies.sql`, click **Run**.
4. Check: open **Table Editor** in the sidebar — you should see tables
   `profiles, experiences, projects, skills, education, research_items,
   achievements, certifications, publications, announcements, dialogues, media, contact_messages`.
   `experiences` should have 7 rows, `projects` 2 rows, `certifications` 3 rows.
   `publications` and `research_items` are intentionally empty (nothing was supplied).
   `contact_messages` starts empty — it fills up only when someone uses the contact form.

## Step 3 — Create the sole admin user (3 min)

1. Left sidebar → **Authentication** → **Users** → **Add user** → **Create new user**.
2. Email: `rakatbinashraf@gmail.com`. Password: choose a strong one, save it in
   your password manager. Turn **OFF** “Auto Confirm User”? — leave it ON
   (confirm the user) so you can sign in immediately.
3. Click **Create user**.
4. Nobody else gets an account. If anyone else ever needs access, that is a
   deliberate decision — do not add users casually.

## Step 4 — Create the media bucket (3 min)

1. Left sidebar → **Storage** → **New bucket**. Name: `media`. Tick **Public bucket**.
2. Click **Create bucket**.
3. Open the bucket → **Policies** → **New policy** (or use the SQL Editor):
   - SELECT (read): allow public — `bucket_id = 'media'`
   - INSERT / UPDATE / DELETE: only the admin — use the `public.is_admin()`
     function (already created by `rls-policies.sql`).
   See the comment at the bottom of `supabase/rls-policies.sql` for the exact rules.
4. The admin dashboard uploads CVs and project screenshots here; the public
   site only reads the public URLs.

## Step 5 — Connect the website (2 min)

1. Left sidebar → **Project Settings** (gear icon) → **API**.
2. Copy two values: **Project URL** (e.g. `https://abcdefghijkl.supabase.co`)
   and the **anon `public`** key. **Do NOT copy the `service_role` key.**
3. In the repo, open `js/supabase-config.js` and paste those two values into
   `url` and `anonKey`. Commit and push — the anon key is safe to publish,
   because Row Level Security only lets it read *published* rows.
4. The admin dashboard reads the same two values from that file. No other
   configuration exists.

## Step 6 — Test it (2 min)

1. Open the admin dashboard at the unlisted path (see main README — do not
   share this URL publicly): `https://rakatashraf.github.io/portfolio/studio-q7x2/`
2. Sign in with `rakatbinashraf@gmail.com` and your password.
3. You should see your 7 experiences, 2 projects and 3 certifications.
4. Test: unpublish one item → save → check the public site (after a refresh)
   — it must disappear. Publish it again → it comes back.
5. Test the security: sign out, then open the same admin URL in a private
   browser window — you must see only the login screen, never the content editor.
   And try opening `https://<your-project>.supabase.co/rest/v1/experiences?published=eq.false`
   without signing in — it must return an empty list (drafts are invisible).

## Step 7 — Deploy the contact form Edge Function (5 min, needs the Supabase CLI)

The contact form posts to `supabase/functions/contact/index.ts`. It is
deployed separately from the website:

1. Install the Supabase CLI once: `npm install -g supabase` (or see
   https://supabase.com/docs/guides/cli).
2. From this repo folder: `supabase login` then `supabase link --project-ref <your-project-ref>`
   (the ref is the subdomain of your Project URL, e.g. `abcdefghijkl`).
3. Set the server-side secret — this is the ONLY place the service-role key
   ever goes (never in the repo, never in the browser):
   `supabase secrets set SUPABASE_SERVICE_ROLE_KEY=<service_role key from Project Settings → API>`
4. Deploy: `supabase functions deploy contact --no-verify-jwt`
   (`--no-verify-jwt` is intentional: anyone may *submit* the form; the
   function validates the input and only the admin can *read* messages.)
5. Test: submit the contact form on the live site → it should say
   "Message sent". Check Studio → Messages tab → your message is there.
   Until this step is done, the form keeps its honest "not connected yet"
   notice and visitors use email / LinkedIn instead.

## If something goes wrong

- **“Not configured yet” in the admin dashboard:** `js/supabase-config.js`
  still has empty `url` / `anonKey` — repeat step 5.
- **Login fails:** check the email is exactly `rakatbinashraf@gmail.com` and
  the user is confirmed in Authentication → Users. Use **Forgot password**
  on the Supabase login page — never ask anyone else to reset it for you.
- **“Row Level Security” / 401 errors on save:** the signed-in email must match
  the admin email in `rls-policies.sql` exactly. Re-run that file if in doubt.
- **Tables missing:** re-run `schema.sql` — it is safe to run twice.

## Backup (do this monthly)

Supabase Dashboard → **Database** → **Backups** (free tier: daily backups are
kept for 7 days by Supabase). Additionally, export a copy yourself:
**Table Editor → any table → ⋯ → Export as CSV**, and keep `content.json`
in this repo as the human-readable source of truth. The repo itself is the
backup of the website code — see the main README.
