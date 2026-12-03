# TESTING.md — Rakat World (Slice 2 + character rebuild, 2026-12-04)

How this was tested, what passed, and what could NOT be tested without
a live Supabase project / GitHub repo. Re-run after every change.

## 0. Character rebuild — new hi-res photo (2026-12-04, latest)

Canonical face reference changed from the old CV photo to
`workspace/user/media_library/image/Rakat_Bin_Ashraf.png` (1152×1152,
uploaded 2026-12-04). The new photo shows: hair swept UP with volume
(quiff, short sides, no side part), thicker straight eyebrows, a fuller
connected beard with a thick moustache, warmer/lighter skin.
`scripts/build_sprite.py` was updated accordingly: hair 2–3 px taller
with a textured swept-up top edge and short sides, no side-part notch;
eyebrows thicker and straight; beard band darker (#2E1F16) and fuller,
running down the jaw sides with chin coverage below the mouth line and
the moustache joined at the corners; skin warmer (#D89B6B, sampled from
the photo's forehead/cheeks ≈ #FEBAA7 and pulled back from the flash
wash-out). Outfit unchanged (Option C).
- Regenerated `assets/rakat-sprite.png`: still 96×480, 10 rows × 3
  frames of 32×48; every frame verified non-blank (665–791 opaque px).
- Visually inspected at 8× zoom (down / left / up idle frames): quiff
  volume, thick straight brows and full beard all read clearly. One
  defect found and fixed during inspection: the up-view hair highlight
  rendered as a full-width grey band (looked like a headband) — replaced
  with a small swept highlight patch and re-verified.
- Hero portrait is now the REAL photo: `assets/rakat-photo.png`
  (800×800 head-and-shoulders crop (150,30)–(1000,880), Lanczos resize,
  optimised PNG, 432 KB), wired into `index.html` hero
  (`class="hero-photo"`, `image-rendering:auto`, 220×220 display) with
  new CSS in `css/style.css:41`. The sprite portrait
  (`assets/rakat-portrait.png`, down/idle frame 4×) is kept in the repo
  for the game dialogue box. Local serve: all asset paths 200, hero
  `src` is `assets/rakat-photo.png`.
- Honest note (also in `assets/CHARACTER.md`): 32×48 pixel art matches
  his identifiable features but is not photorealistic — the real photo
  is used for the portrait so his actual likeness is on the site.

## 1. Static checks (run locally, all pass)

| Check | Command | Result |
|---|---|---|
| JS syntax, all files | `node --check js/game.js js/content.js js/supabase.js js/supabase-config.js studio-q7x2/admin.js` | OK, all 5 |
| content.json parses | `python3 -m json.tool content.json > /dev/null` | OK |
| Sprite dimensions | PIL: `assets/rakat-sprite.png` | 96×480 = 3 cols × 10 rows of 32×48 = 30 frames; game.js uses frames 0–29 |
| Sprite frames non-empty | opaque-pixel count per frame | 665–791 px in every frame (no blank frame) — re-verified after the 2026-12-04 rebuild |
| Hero photo | PIL + local serve | `assets/rakat-photo.png` 800×800, serves 200, wired in hero (see §0) |
| SQL balance | paren count, table/policy counts | schema.sql: 13 `CREATE TABLE`, parens 104/104 balanced; rls-policies.sql: 13 `ENABLE ROW LEVEL SECURITY`, 26 policies, parens 81/81 |
| No service-role key in frontend | `grep -rn service_role js/ index.html studio-q7x2/` | 0 hits. Only mention is a warning comment in `js/supabase-config.js`. The Edge Function reads `SUPABASE_SERVICE_ROLE_KEY` from its server-side env only (3 references, all `Deno.env.get` / headers — never a literal key) |

## 2. Local serve (python http.server, port 8141 — character rebuild)

Every path returned **200**: `/`, `/index.html`, `/content.json`,
`/js/game.js`, `/js/content.js`, `/js/supabase.js`, `/js/supabase-config.js`,
`/css/style.css`, `/assets/rakat-sprite.png`, `/assets/rakat-portrait.png`,
`/assets/rakat-photo.png`, plus the Slice 2 run on port 8137 (all 19 paths
200, `/nonexistent` → 404). Served HTML hero `src` is exactly
`assets/rakat-photo.png`. (The serve command exits with SIGTERM from the
cleanup kill of its own background server — the 200s above were all
printed before that.)

## 2b. Local serve (python http.server, port 8137 — Slice 2)

Every path returned **200**: `/`, `/index.html`, `/content.json`,
`/js/game.js`, `/js/content.js`, `/js/supabase.js`, `/js/supabase-config.js`,
`/css/style.css`, `/assets/rakat-sprite.png`, `/assets/rakat-portrait.png`,
`/studio-q7x2/`, `/studio-q7x2/index.html`, `/studio-q7x2/admin.js`,
`/studio-q7x2/admin.css`, `/supabase/schema.sql`, `/supabase/rls-policies.sql`,
`/supabase/functions/contact/index.ts`, `/robots.txt`, `/sitemap.xml`, `/README.md`.
`/nonexistent` correctly returned **404**. (First attempt failed only
because the log path `/tmp/mmvc_verify/` did not exist; retried with
`/tmp/http8137.log` and all 200s above are from the successful run.)

## 3. Link / content checks (served HTML)

- External `href`s in served `index.html` — exactly the verified set:
  Coursera verify links `G6KFWOFPCBV8`, `WV5WM1X11AGZ`, `RVZ60649PHZY`
  (Agile code is `RVZ60649PHZY` — confirmed from the uploaded PDF);
  `github.com/rakatashraf`, `github.com/rakatashraf/AgriFusionBD`,
  `github.com/rakatashraf/lupus-cortex-project`, `lupuscortexdata.tech`,
  `rakatashraf.github.io/AgriFusionBD/`, `linkedin.com/in/rakatashraf1`.
- `grep -c "vercel|FieldShift|agri-fusion-bd"` on served HTML: **0 matches**.
  The only occurrences of those strings anywhere in the repo are in
  non-rendered notes (`content.json` notes fields, `schema.sql` notes,
  `README.md`) that say "do NOT link" — they never appear in the public UI.
- `content.json` contains all three correct Coursera verify codes.

## 4. Supabase live-read fallback (Node stub test, `/tmp/sb-test.js`)

`js/supabase.js` loaded in Node with a stubbed `fetch`:
- T1 configured + experiences returns 1 row, other tables 404 →
  `fetchAllLive()` returns only `experiences`; request URL is
  `…/rest/v1/experiences?select=*&published=eq.true&order=order_index.asc`
  (published filter present on every published table).
- T2 fetch throws (offline) → `{}` (no throw, static HTML stays).
- T3 empty config → `configured()` false, `{}`.
- T4 401 → `fetchPublished` returns `null`.
Conclusion: unconfigured / offline / bad-key states all degrade to the
static site silently. Live override only replaces a section when its
table actually returns rows.

## 5. Admin — bugs found and fixed in Slice 2 (code review)

- **Bug 1 (would have broken 2 tabs):** `loadRows()` ordered every table
  by `order_index` then `created_at`, but `profiles` has neither column
  and `announcements` has no `order_index` — those tabs would have failed
  to load. Fixed: per-table `order`/`created` flags in `TABLES`.
- **Bug 2 (wrong overview counts):** overview counted with
  `.select("id", …)` but `dialogues` has no `id` column. Fixed:
  `.select("*", { count: "exact", head: true })`.
- **Verified by reading `admin.js` against `schema.sql`:** all 12 tables
  (profiles, experiences, projects, skills, education, research_items,
  achievements, certifications, publications, announcements, dialogues,
  contact_messages) have matching field lists; `media` is covered by the
  upload panel + `renderMedia()` (file_name, storage_path, public_url,
  alt_text, kind all match the schema). Reorder is now real: ↑/↓ buttons
  swap `order_index` with the neighbouring row (previously only editable
  as a number).
- **Wrong-account behaviour (code review, admin.js `refreshSession`):**
  a signed-in user whose email is not `rakatbinashraf@gmail.com` is
  signed out immediately and shown the login screen; the editor never
  renders. RLS (`is_admin()`) enforces the same server-side.
- **Contact messages tab:** new "Messages" tab reads `contact_messages`
  (admin-only SELECT via RLS); anon can only INSERT, never SELECT.

## 6. Accessibility / mobile (code review + static checks)

- Reduced motion: `css/style.css:82` has a
  `@media (prefers-reduced-motion: reduce)` block; `js/game.js` halves
  animation frame rate (8 → 4) when reduced motion is set.
- Keyboard-only: skip link to `#quick-access`, all nav is plain links,
  game controls are real `<button>`s with `aria-pressed`, search input
  has an `aria-label`. Game keys: WASD/arrows, Shift run, E/Space
  interact, J jump, P pause, F fullscreen, M mute.
- Mobile: `<meta name="viewport">` on both pages; touch joystick
  (`pointerdown/move/up`) in `js/game.js`; layout is responsive CSS.
- No live-browser test was run (no browser in this environment) — see §8.

## 7. Sprite (visual check)

`scripts/build_sprite.py` output was rendered at 8× and inspected
(2026-12-04 rebuild from the hi-res photo): swept-up quiff with volume,
thick straight brows, full connected beard with chin coverage, warmer
skin, navy sweater, white collar, dark jeans, white sneakers — Option C,
consistent across all 30 frames. Walk frames move the feet (shoe offset
fixed during Slice 2 review). One up-view highlight defect found and
fixed in this rebuild (grey band → small patch). The old side part and
thin trimmed beard are gone.
The AI draft was NOT shipped as a sprite: its views are different sizes
and anti-aliased, so it cannot form a clean grid (see `assets/CHARACTER.md`).
The hero portrait is the real photo (`assets/rakat-photo.png`), not pixels.

## 8. NOT tested — needs Rakat (do these first after setup)

1. **Live Supabase round-trip:** create the project, run `schema.sql` +
   `rls-policies.sql`, paste keys, then check: public site overrides
   sections from published rows; unpublishing hides a row; drafts are
   invisible to anon (`/rest/v1/experiences?published=eq.false` → `[]`);
   admin sign-in / wrong-account sign-out / save / publish / reorder /
   delete / media upload to bucket `media`.
2. **Edge Function:** `supabase functions deploy contact --no-verify-jwt`
   + secret (README step 7), then submit the live contact form and check
   Studio → Messages. `deno check` was not available locally, so the
   function's TypeScript was reviewed but not executed.
3. **SQL execution:** no `psql` locally — `schema.sql` /
   `rls-policies.sql` were reviewed and balance-checked, never run
   against a real database.
4. **Live browser test:** Phaser game start, WASD movement, district
   dialogue, emotes (talk/celebrate/wave/jump/interact), touch joystick,
   and the game on a real phone viewport. The game code paths were
   syntax-checked and frame-number-checked only.
5. **GitHub Pages deploy:** repo `rakatashraf.github.io` does not exist
   yet; Actions workflow (`.github/workflows/deploy.yml`) is untested
   until the first push.
