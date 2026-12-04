# MY WORLD — Rakat Bin Ashraf's 2D adventure-game portfolio

**Live (after merge):** https://rakatashraf.github.io/portfolio/
**Repo:** https://github.com/rakatashraf/portfolio
**Stack:** GitHub Pages (static) + vanilla canvas 2D + Supabase free tier
(Postgres, Auth, Storage, Edge Function). **$0/month. No build step.**

The whole site is one hand-drawn 2D point-and-click adventure game —
Rakat's room, his character, his projects. There is no static website
anywhere: no hero section, no nav bar, no stacked sections, no generic
cards. Visitors walk around the room, click hotspots, open the simulated
desktop OS, read the journal, check the whiteboard and say goodbye on the
phone.

## How to play

- Click the floor to walk. Hover hotspots for tooltips; click to interact.
- **Computer** — simulated desktop OS: menu bar, file manager with
  Projects / Work Experience / Research / Résumé, Return to Room.
- **Journal** (bookshelf) — programming skill tree, certifications,
  education.
- **Whiteboard** — the 3 verified goals, with animated checkmarks.
- **Bed** — about / bio dialogue. **Posters** — research interests.
- **Beanbag** — sit and think. **Door** — the farewell sequence.
- **Phone** — LinkedIn / GitHub / Email / Phone + contact form.
- HUD: Journal, Goals, Phone, Sound, Settings, Help. Progress and
  settings persist in localStorage (`rakatworld-save-v1`).

## What is in this repo

| Path | What it is |
|---|---|
| `index.html` | Game shell: 1280×720 stage, canvas, dialogue box, HUD, OS overlay, panels, loading screen |
| `css/game.css` | Hand-drawn game styling, gold-on-ink, WCAG AA, responsive 16:9 stage |
| `js/game.js` | Engine: loader, intro (dark → lights on), camera pan, click-to-move, whiteboard patch, ambience, save |
| `js/dialogue.js` | Dialogue graph runner (nodes, choices, typewriter, Continue) |
| `js/os.js` | Simulated desktop OS: menu bar + live clock, desktop icons, draggable file manager |
| `js/panels.js` | Journal, whiteboard, posters, phone, settings, help |
| `js/content.js` | Slim loader: fetches `content.json`, embedded fallback, Supabase live override, contact-form submit |
| `content.json` | Single source of truth for all portfolio content |
| `assets/room.jpg` | The room — real reference art (whiteboard text painted out; goals drawn at runtime) |
| `assets/character/{front,three_quarter,side,back}.png` | Rakat cut out of the real turnaround (rembg u2net + hand-cleaned) |
| `assets/os-wallpaper.jpg` | OS wallpaper — world map cropped from the room's right monitor |
| `assets/rakat-photo.png` | Rakat's real photo — dialogue portrait |
| `2d/docs/` | `CONTRACT.md` (renderer decision), `GDD.md`, `ASSET-MANIFEST.json`, `LIMITATIONS.md`, `TEST-REPORT-2D.md` |
| `supabase/` | `schema.sql`, `rls-policies.sql`, `README.md`, Edge Function `contact/` |
| `studio-q7x2/` | Unlisted admin dashboard (login + CRUD + publish + media upload) |
| `js/supabase.js`, `js/supabase-config.js` | Supabase client + placeholder config |
| `.nojekyll` | Disables Jekyll — Pages serves the static site as-is (do not remove) |
| `robots.txt`, `sitemap.xml` | SEO; admin path disallowed + noindex |

**Renderer decision (locked):** vanilla canvas 2D + DOM overlays — no
engine, no CDN, no vendor binary. The game is one room image + one walking
character + DOM panels; Phaser/PixiJS would add a ~1 MB vendor file that
cannot travel through the contents API. See `2d/docs/CONTRACT.md`.

**Binary assets are NOT in this push** (the contents API cannot carry
them): `assets/room.jpg`, `assets/character/*.png`,
`assets/os-wallpaper.jpg`. They are uploaded through the GitHub web UI
after the PR opens — see the PR description.

## Setup & deploy (Rakat)

1. **Merge the PR** (only you decide). Pages deploys from `main`, root.
   Verify at https://rakatashraf.github.io/portfolio/
2. **Supabase:** follow `supabase/README.md` exactly (create project →
   run `schema.sql` → run `rls-policies.sql` → create admin user
   `rakatbinashraf@gmail.com` → create public bucket `media` → paste the
   Project URL + **anon** key into `js/supabase-config.js` → push).
3. **Verify admin:** open `/studio-q7x2/`, sign in, unpublish one item,
   check it disappears from the public site, publish it again.
4. **Upload the CV:** admin → Profile → Media upload the current one-page
   Bible-format CV PDF → paste its public URL into `cv_url`. Until then the
   contact form says the download is a placeholder.

## Admin guide (summary)

- **Add/edit:** open a tab (Experience, Projects, Skills, …), Edit, change
  fields, Save. Lists (responsibilities, skills, …) are one item per line.
- **Publish / unpublish:** toggle per row — unpublished rows are invisible to
  the public site immediately (RLS), no deploy needed. Drafts never leak.
- **Reorder:** change `order_index` (lowest first).
- **Dialogue:** the Dialogue tab edits what Rakat says at each hotspot.
- **CV / screenshots:** Profile tab → upload to `media` → paste the public URL.
- **Log out** from the top bar when done. Never share the admin URL publicly.

## Verified facts & link corrections (do not “fix” these back)

- Lupus Cortex live: **https://lupuscortexdata.tech**, repo
  `rakatashraf/lupus-cortex-project`. `lupus-cortex.vercel.app` returns
  **402 DEPLOYMENT_DISABLED** — never link it. Repo `lupuscortex` is not the
  current repo.
- AgriFusion BD live: **https://rakatashraf.github.io/AgriFusionBD/**, repo
  `rakatashraf/AgriFusionBD`. Lowercase `/agri-fusion-bd/` is **404**.
  Public name is **AgriFusion BD only** — never “FieldShift”.
- ManyDial: worked **with** API endpoints — never built them.
- Dhulikona: Managing Director, **not founder**. Never use the old
  “Founded and led the organisation from inception” wording.
- Certifications (verified from the Coursera PDFs in `workspace/user/files/`):
  Intro to Software Product Management (Alberta, 26 Feb 2025,
  `G6KFWOFPCBV8`); Mastering Data Analysis in Excel (Duke, 23 Mar 2025,
  `WV5WM1X11AGZ`); Agile with Atlassian Jira (Atlassian, 3 Apr 2025,
  `RVZ60649PHZY`). All online non-credit via Coursera.
- **Whiteboard rule (absolute):** the whiteboard shows EXACTLY the 3
  verified goals — BMI 23 lean athletic build; money under control
  (debt-free + savings); parallel skill growth in blockchain /
  cybersecurity / design / sales. Never the reference's other list
  ("DU IBA MBA", "Work at INSEAD / LBS", …).
- Admin email: `rakatbinashraf@gmail.com`. No password is stored anywhere.

## Standing rules carried into this repo

- **Bible CV rule:** every CV uses the one-page Bible-format CV as base.
  The site links a CV only after it is uploaded via admin; no other CV
  version is linked.
- **No invented content:** sections with no supplied data (publications,
  research items, testimonials) are empty states in both `content.json`
  and the game. No R², yield, or accuracy figures are claimed anywhere.

## Known gaps / still to do

- See `2d/docs/LIMITATIONS.md` (honest limits: procedural walk, no true
  walk cycle, no sitting art, landscape-first, synthesized audio) and
  `2d/docs/TEST-REPORT-2D.md` (Playwright verification, 5 probes, 0
  console errors).
- **Supabase not set up yet** — the contact form shows its honest
  "not connected yet" note until the project is created (step 2 above).
- **CV download** — placeholder until the Bible CV PDF is uploaded (step 4).
- **Project screenshots/demos** — none supplied; add via admin media library.
- **Coursework, awards detail, publications, testimonials** — placeholders
  until Rakat adds them in admin.

## Backup & recovery

- **Code:** this repo (GitHub) is the backup. Every change is a commit.
- **Content:** `content.json` is the human-readable backup of the seed.
  Supabase free tier keeps daily database backups for 7 days; also export
  CSVs monthly from Table Editor (see `supabase/README.md`).
- **If Supabase is lost:** re-run `schema.sql` + `rls-policies.sql` in a new
  project, re-paste the keys, re-upload media. The public site keeps working
  from `content.json` in the meantime.
- **If the admin password is lost:** Supabase Dashboard → Authentication →
  Users → reset password for `rakatbinashraf@gmail.com`. Never store it in the repo.
