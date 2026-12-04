# TESTING.md — MY WORLD (2D adventure game, 2026-12-04)

How this was tested, what passed, and what could NOT be tested without
a live Supabase project / a real phone / a merged PR.

**Full report:** `2d/docs/TEST-REPORT-2D.md` (5 probes, screenshots
01–21 in the local `docs/screenshots/` folder — never pushed).
**Honest limits:** `2d/docs/LIMITATIONS.md`.

## How to re-run (local)

```bash
# 1. Serve the working copy
cd ~/workspace/rpg-portfolio-2d
python3 -m http.server 8902 --bind 127.0.0.1

# 2. Playwright (already installed in /tmp/pwtest)
cd /tmp/pwtest
node probe1.mjs   # load, intro, welcome, first walk, OS open
node probe2.mjs   # OS folders, journal, whiteboard audit, phone, bed, door farewell
node probe3.mjs   # posters, beanbag, settings, help, save/continue
node probe-mobile4.mjs  # 390x844 plain viewport, tap-to-move
node probe-sit.mjs      # beanbag sit pose
```

Chromium headless shell 1255, `--use-angle=swiftshader
--enable-unsafe-swiftshader`. SwiftShader is ~10 fps, so game time runs
~0.5× real time — use `window.advanceTime(ms)` to step walks/intro;
the typewriter runs on real time, so allow real waits for dialogue.
The test hooks `render_game_to_text()` and `advanceTime(ms)` are exposed
on `window` for this purpose.

## Static checks (all pass)

| Check | Command | Result |
|---|---|---|
| JS syntax, all files | `node --check js/game.js js/dialogue.js js/os.js js/panels.js js/content.js js/supabase.js js/supabase-config.js` | OK, all 7 |
| content.json parses | `python3 -m json.tool content.json > /dev/null` | OK |
| Manifest parses | `python3 -m json.tool 2d/docs/ASSET-MANIFEST.json > /dev/null` | OK |
| No service-role key in frontend | `grep -rn service_role js/ index.html studio-q7x2/` | 0 hits. Only mention is a warning comment in `js/supabase-config.js`. The Edge Function reads `SUPABASE_SERVICE_ROLE_KEY` from its server-side env only |

## Probe results (2026-12-04, all PASS, 0 console errors, 0 failed requests)

- **Probe 1** — loading, intro dark→lights-on, welcome dialogue with 2
  choices, walk to computer (player 700→890, camera 60→250), OS opens.
- **Probe 2** — OS Experience (7 files, ManyDial ~BDT 150,000 sales,
  Lupus link to lupuscortexdata.tech), journal skill tree + certifications,
  whiteboard **exactly the 3 goals, forbidden list empty**, phone panel,
  bed, door farewell "Thanks for visiting! Let's build together."
- **Probe 3** — posters (9 cards), beanbag, settings (sound off, fast
  text), help (Esc closes), save/continue across reload (state restored
  exactly).
- **Probe 4 (mobile)** — 390×844 plain viewport fits exactly
  (scale 0.305, canvas 390×219); tap-to-move 700→1020. Note: Playwright's
  `isMobile: true` emulation reports `innerWidth` 835 in the headless
  shell — a harness artifact, not a game bug (see LIMITATIONS.md).
- **Probe 5 (sit)** — beanbag draws the character at 0.78 scale; pose
  clears on dialogue close / walk.

## Content checks

- External `href`s in the game are exactly the verified set: Coursera
  verify links `G6KFWOFPCBV8`, `WV5WM1X11AGZ`, `RVZ60649PHZY`;
  `github.com/rakatashraf`, `github.com/rakatashraf/AgriFusionBD`,
  `github.com/rakatashraf/lupus-cortex-project`, `lupuscortexdata.tech`,
  `rakatashraf.github.io/AgriFusionBD/`, `linkedin.com/in/rakatashraf1`.
- `grep -c "vercel|FieldShift|agri-fusion-bd"` on served game HTML:
  **0 matches**. No R² / yield / accuracy figures anywhere.
- The whiteboard audit (probe 2) greps the whole rendered page for all 7
  unverified goals ("DU IBA MBA", "Work at INSEAD / LBS", "Graduate with
  Excellence", "Travel the World", "Improve CGPA", "Win Hult Prize",
  "Get Great Internships") — **0 matches**.

## Accessibility / mobile (verified in probes)

- Reduced motion: `prefers-reduced-motion` disables dust/flicker/bob
  (`game.js` `reduceMotion` setting); a Reduce motion toggle is in
  Settings.
- Keyboard: the game is click/tap-first; HUD buttons, panels, dialogue
  choices and the contact form are real DOM controls (tabbable,
  labelled). Esc closes panels.
- Contrast: gold #E8B84B on ink #14100C = 10.27:1; body text 16.53:1
  (both WCAG AA).
- Mobile: 16:9 stage letterboxes on portrait phones with a rotate hint;
  tap-to-move verified (probe 4).

## Supabase live-read fallback (Node stub test, `/tmp/sb-test.js` — from the old site, unchanged code)

`js/supabase.js` loaded in Node with a stubbed `fetch`:
- T1 configured + experiences returns 1 row, other tables 404 →
  `fetchAllLive()` returns only `experiences`; request URL is
  `…/rest/v1/experiences?select=*&published=eq.true&order=order_index.asc`
  (published filter present on every published table).
- T2 fetch throws (offline) → `{}` (no throw, game keeps working from
  `content.json`).
- T3 empty config → `configured()` false, `{}`.
- T4 401 → `fetchPublished` returns `null`.
Conclusion: unconfigured / offline / bad-key states all degrade to the
game's embedded content silently.

## NOT tested — needs Rakat (do these first after setup)

1. **Live Supabase round-trip:** create the project, run `schema.sql` +
   `rls-policies.sql`, paste keys, then check: public site overrides
   sections from published rows; unpublishing hides a row; drafts are
   invisible to anon; admin sign-in / wrong-account sign-out / save /
   publish / reorder / delete / media upload to bucket `media`.
2. **Edge Function:** `supabase functions deploy contact --no-verify-jwt`
   + secret (README step 7 in `supabase/README.md`), then submit the live
   contact form and check Studio → Messages.
3. **SQL execution:** no `psql` locally — `schema.sql` /
   `rls-policies.sql` were reviewed and balance-checked, never run
   against a real database.
4. **A real phone / tablet:** only the 390×844 emulation, which fits.
5. **GitHub Pages deploy of the branch:** the PR is not merged; the live
   site is untouched. After merge, verify the branch deploy + upload the
   6 binary assets via the web UI (see the PR description).
