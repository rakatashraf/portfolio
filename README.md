# Rakat World — Interactive 2D RPG Portfolio

**Live (after deploy):** https://rakatashraf.github.io/portfolio/
**Repo:** https://github.com/rakatashraf/portfolio (empty repo supplied by Rakat 2026-12-04; live site is the project page https://rakatashraf.github.io/portfolio/).
**Stack:** GitHub Pages (static) + Phaser 3 + Supabase free tier (Postgres, Auth, Storage). **$0/month. No FastAPI, no Java.**

Rakat Bin Ashraf — final-semester CSE student at BAUET — presented as a
top-down pixel village he guides you through. **Quick Access Mode is the
primary interface**: the full portfolio is plain semantic HTML on the same
page, readable by search engines and screen readers without playing anything.
Adventure Mode is the same content, explored.

## Architecture

```
Visitor (browser)
  │
  ├─ https://rakatashraf.github.io/portfolio/            GitHub Pages (static, free)
  │    ├─ index.html        Quick Access portfolio (static HTML — SEO + a11y)
  │    ├─ js/game.js       Phaser 3 village, Option C sprite, dialogue
  │    ├─ content.json     Source of truth (mirrors Supabase seed)
  │    └─ js/supabase-config.js   PUBLIC anon key only — never a service key
  │
  └─ Supabase (free tier) ── Postgres + Auth + Storage
       ├─ Tables: profiles, experiences, projects, skills, education,
       │   research_items, achievements, certifications, publications,
       │   announcements, dialogues, media
       ├─ Row Level Security: anon reads PUBLISHED rows only;
       │   only rakatbinashraf@gmail.com (signed in) can write.
       └─ Storage bucket "media": public read, admin-only write (CVs, screenshots)

Admin (unlisted, not linked anywhere public, noindex, robots-disallowed)
  └─ https://rakatashraf.github.io/portfolio/studio-q7x2/   — clean dashboard, NOT game-styled
       Sign in with rakatbinashraf@gmail.com + password (Supabase Auth).
       CRUD + publish/unpublish + reorder + media/CV upload + dialogue editor.
```

## What is in this repo (Slice 1)

| Path | What it is |
|---|---|
| `index.html` | Quick Access portfolio (all sections, static HTML) + game section + SEO meta, Open Graph, JSON-LD |
| `content.json` | Single source of truth for all portfolio content, with `published` / `placeholder` status per item |
| `css/style.css` | Quick Access + game chrome styling, responsive, reduced-motion support |
| `js/content.js` | Search filter, mode toggle, contact-form notice, content.json loader |
| `js/game.js` | Phaser 3 top-down village: WASD/arrows, click-to-move, touch joystick, proximity dialogue, progress (localStorage), pause, fullscreen, sound (WebAudio, off by default), volume |
| `js/supabase-config.js` | Placeholder config — paste Project URL + **anon** key here (step 5 below) |
| `assets/rakat-sprite.png` | Placeholder sprite sheet, Option C palette (navy sweater, white collar, dark jeans, white sneakers), 4 rows × 3 frames of 32×48 |
| `assets/rakat-portrait.png` | Hero portrait (idle frame, 4×) |
| `assets/CHARACTER.md` | Character spec — Option C canonical |
| `supabase/schema.sql` | All tables + seed data matching `content.json` |
| `supabase/rls-policies.sql` | RLS: public reads published only; sole admin writes |
| `supabase/README.md` | Beginner-friendly Supabase setup for Rakat (20 min) |
| `studio-q7x2/` | Unlisted admin dashboard (login + CRUD + publish + media upload) |
| `.github/workflows/deploy.yml` | GitHub Pages deploy on push to `main` |
| `robots.txt`, `sitemap.xml` | SEO; admin path disallowed + noindex |

## Immersive 3D Room (branch `feature/immersive-3d-portfolio` — NOT merged)

**Entry:** `index.html` → "Enter My 3D Room" → `3d/` (live at
`https://rakatashraf.github.io/portfolio/3d/` once this branch merges).
**Stack:** vanilla Three.js `0.160.0` via CDN import map. No React, no bundler,
no build step, no paid services — still $0/month, still GitHub Pages.

| Path | What it is |
|---|---|
| `3d/index.html` | 3D experience shell: loading screen, intro mode select (Guided Tour / Explore / Quick Portfolio), HUD, dialogue + zone panels, minimap, WebGL-failure fallback |
| `3d/js/main.js` | Wiring: renderer (pixelRatio capped 2 / 1.5 mobile, one shadow light), intro cinematic, HUD, zone panels from `content.json` |
| `3d/js/room.js` | Procedural room: bed, desk + dual monitors, bookshelves, "Build. Innovate. Lead." sign, "Rakat Ashraf" banner, Goals whiteboard, beanbags, rug, rocket, plants; 8 zone hotspots A–H |
| `3d/js/avatar.js` | Procedural pivot-jointed avatar (charcoal hoodie, gray tee, olive cargo pants, gray sneakers; swept-up hair, trimmed beard); idle / walk / wave / point / talk / sit / turn |
| `3d/js/tour.js` | Guided tour: avatar walks waypoints, camera lerps, dialogue from `content.json`; next/prev/pause/resume/skip/replay/restart/exit |
| `3d/js/dialogue.js` | Typewriter dialogue panel + `content.json` loader (published rows only) |
| `3d/js/controls.js` | Explore mode: WASD/arrows, click-to-move, touch joystick, click objects, orbit drag, collision |
| `3d/docs/LIMITATIONS.md` | Honest limits — read before judging the 3D against the references |
| `3d/docs/TEST-REPORT-3D.md` | Test evidence (static + runtime smoke; live-browser checks listed, not claimed) |
| `3d/CONTRACT.md` | Shared module contract the three builders worked to |

**Honest limitation (disclosed on the site too):** there is no true
image-to-3D reconstruction here — no Blender was available on the build
machine and no reconstruction service was used. The avatar and room are
**procedural Three.js models built in code** from the two Gemini reference
images: stylized, semi-realistic, correct outfit colours and layout — **not**
a photorealistic scan of Rakat's face or body. The hero portrait (his real
photo) stays in Quick Portfolio. See `3d/docs/LIMITATIONS.md`.

## Setup & deploy (Rakat)

1. **Repo:** `rakatashraf/portfolio`, public, empty (supplied by Rakat).
   Push this folder's contents to `main` (or copy it in). The workflow in
   `.github/workflows/deploy.yml` deploys automatically.
2. **Enable Pages:** repo → Settings → Pages → Source: **GitHub Actions**.
   First deploy takes ~1–2 min. Verify at https://rakatashraf.github.io/portfolio/
3. **Supabase:** follow `supabase/README.md` exactly (create project →
   run `schema.sql` → run `rls-policies.sql` → create admin user
   `rakatbinashraf@gmail.com` → create public bucket `media` → paste the
   Project URL + **anon** key into `js/supabase-config.js` → push).
4. **Verify admin:** open `/studio-q7x2/`, sign in, unpublish one item,
   check it disappears from the public site, publish it again.
5. **Upload the CV:** admin → Profile → Media upload the current one-page
   Bible-format CV PDF → paste its public URL into `cv_url`. Until then the
   contact section says the download is a placeholder.

## Admin guide (summary)

- **Add/edit:** open a tab (Experience, Projects, Skills, …), Edit, change
  fields, Save. Lists (responsibilities, skills, …) are one item per line.
- **Publish / unpublish:** toggle per row — unpublished rows are invisible to
  the public site immediately (RLS), no deploy needed. Drafts never leak.
- **Reorder:** change `order_index` (lowest first).
- **Dialogue:** the Dialogue tab edits what Rakat says at each district.
- **CV / screenshots:** Profile tab → upload to `media` → paste the public URL.
- **Log out** from the top bar when done. Never share the admin URL publicly.

## Verified facts & link corrections (do not “fix” these back)

- Lupus Cortex live: **https://lupuscortexdata.tech**, repo
  `rakatashraf/lupus-cortex-project`. `lupus-cortex.vercel.app` returns
  **402 DEPLOYMENT_DISABLED** — never link it. Repo `lupuscortex` is not the
  current repo.
- AgriFusion BD live: **https://rakatashraf.github.io/AgriFusionBD/**, repo
  `rakatashraf/AgriFusionBD`. Lowercase `/agri-fusion-bd/` is **404**.
  Public name is **AgriFusion BD only** — “FieldShift” appears only as a
  document filename inside that repo, never in the public UI.
- ManyDial: worked **with** `/v1/portal/callerId` and
  `/v1/portal/call/dispatch` — never built them. No API development claimed.
- Dhulikona: Managing Director, **not founder**. Never use the old
  “Founded and led the organisation from inception” wording.
- Certifications (verified from the Coursera PDFs in `workspace/user/files/`):
  Intro to Software Product Management (Alberta, 26 Feb 2025,
  `G6KFWOFPCBV8`); Mastering Data Analysis in Excel (Duke, 23 Mar 2025,
  `WV5WM1X11AGZ`); Agile with Atlassian Jira (Atlassian, 3 Apr 2025,
  `RVZ60649PHZY`). All online non-credit via Coursera.
- Character: **Option C** — navy sweater over white collared shirt, dark
  jeans, white sneakers; short black hair, side part; trimmed beard.
- Admin email: `rakatbinashraf@gmail.com`. No password is stored anywhere.

## Standing rules carried into this repo

- **Bible CV rule:** every CV uses the one-page Bible-format CV as base.
  The site links a CV only after it is uploaded via admin; no other CV
  version is linked.
- **No invented content:** sections with no supplied data (publications,
  research items, testimonials) are empty states / placeholders in both
  `content.json` and the database. Project results/methodology fields say
  “To be added in admin” where no verified metrics exist. No R², yield, or
  accuracy figures are claimed anywhere.

## Known gaps / still to do (Slice 3+)

1. **Sprite is programmatic pixel art** in the Option C palette
   (`scripts/build_sprite.py`, 10 rows: walk ×4 + talk/think/celebrate/
   wave/jump/interact). A hand-drawn sheet in the same 32×48 layout drops
   in as a file swap — no code change needed.
2. **Contact form is wired, but the Edge Function is not deployed yet** —
   it needs Rakat to run supabase/README.md step 7 (CLI deploy + secret).
   Until then the form keeps its honest "not connected yet" notice.
3. **Live Supabase reads are wired, but no Supabase project exists yet** —
   the site falls back to static HTML + `content.json` until the project
   is created and `js/supabase-config.js` is filled in. Live behaviour
   (published-row override, contact delivery, admin CRUD) is untested
   against a real project — that is the first post-creation test.
4. **Project screenshots/demos** — none supplied; add via admin media library.
5. **Coursework, awards detail, publications, testimonials** — placeholders
   until Rakat adds them in admin.
6. **CV download** — placeholder until the Bible CV PDF is uploaded (step 5 above).
7. **No push to GitHub and no Supabase project yet** — both need Rakat:
   create the repo, and create the Supabase project with `supabase/README.md`.

## Backup & recovery

- **Code:** this repo (GitHub) is the backup. Every change is a commit.
- **Content:** `content.json` is the human-readable backup of the seed.
  Supabase free tier keeps daily database backups for 7 days; also export
  CSVs monthly from Table Editor (see `supabase/README.md`).
- **If Supabase is lost:** re-run `schema.sql` + `rls-policies.sql` in a new
  project, re-paste the keys, re-upload media. The public site keeps working
  from its static HTML + `content.json` in the meantime.
- **If the admin password is lost:** Supabase Dashboard → Authentication →
  Users → reset password for `rakatbinashraf@gmail.com`. Never store it in the repo.
