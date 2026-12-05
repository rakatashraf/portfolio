# Rakat Bin Ashraf — Portfolio

Cinematic professional 3D portfolio: **https://rakatashraf.github.io/portfolio/**

React + TypeScript + Vite + Three.js / React Three Fiber / Drei + GSAP.
Static GitHub Pages deploy — the built output is committed to the branch root.

## Concept

**Cinematic Intelligence.** The signature object is the **Intelligence Nexus** — four
interconnected procedural forms for the four professional pillars (Product & Strategy;
Business & Leadership; Data & AI; Technology & Innovation), built with real Three.js
geometry. No pre-rendered images posed as 3D.

## Develop

```bash
cd app
npm install
npm run dev      # Vite dev server
npm run build    # tsc + vite build -> app/dist/
```

The built site in `app/dist/` is copied to the branch root for Pages deployment
(`index.html`, `404.html`, `assets/`). `404.html` is the spa-github-pages fallback
so deep links (`/work/lupus-cortex`) survive refresh.

## Content

All site content lives in `app/src/content.ts`, derived from the verified record
(`content.json` on main before the redesign + Master CV facts user-verified
2026-12-05). Content rules: no invented figures, no revenue/conversion numbers,
Dhulikona = Managing Director (never founder), ManyDial = worked *with* API
endpoints (never built them), the skin-cancer review is an unpublished manuscript,
the thesis is in progress. See `docs/RESEARCH.md`.

## History

The previous MY WORLD 2D adventure-game portfolio is preserved for rollback on
branch `archive/my-world-2d` (main at 48b8837, PR #4). This redesign (branch
`redesign/professional-3d-portfolio`, PR #5) replaces it entirely on the main site.

## Docs

- `docs/RESEARCH.md` — Phase 1 research + content audit
- `docs/QA-GATE-3D.md` — independent QA gate (GO conditional; all conditions fixed + re-tested)
- `docs/DESIGN-SYSTEM.md` — tokens, type, motion
- `docs/ASSET-MANIFEST.md` — asset inventory
- `docs/PROGRESS.md` — build log
