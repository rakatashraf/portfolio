# ASSET MANIFEST — Professional 3D Portfolio Redesign

Branch: `redesign/professional-3d-portfolio` · Built output committed to branch root.

## Built site (branch root — from `app/dist/`)

| Path | Bytes | Source | Notes |
|---|---|---|---|
| `index.html` | ~4,300 | `app/index.html` | SPA entry, meta/OG/JSON-LD, noscript fallback |
| `404.html` | 1,137 | `app/public/404.html` | spa-github-pages deep-link fallback |
| `favicon.svg` | 429 | `app/public/favicon.svg` | Original "R" monogram, brand colours |
| `robots.txt` | 84 | `app/public/robots.txt` | |
| `sitemap.xml` | 991 | `app/public/sitemap.xml` | 9 routes |
| `assets/index-<hash>.js` | 307,660 | Vite build | App bundle (gzip 93 KB) |
| `assets/three-<hash>.js` | 929,791 | Vite build | three/R3F/Drei chunk (gzip 247 KB) |
| `assets/rolldown-runtime-<hash>.js` | 779 | Vite build | |
| `assets/index-<hash>.css` | 28,498 | Vite build | (gzip 5.4 KB) |
| `assets/rakat-photo.png` | 441,495 | Repo `assets/rakat-photo.png` (main) | REAL photo — never generated |
| `assets/Rakat_Bin_Ashraf.pdf` | 68,798 | `~/workspace/user/files/` | Bible CV, md5 `7ee7adcf55f40d1ebe7c1b07f1b9342f` |
| `fonts/Manrope-400.woff2` | 24,532 | Google Fonts (OFL 1.1) | Variable font, weight range 200–800 |
| `fonts/SpaceGrotesk-500.woff2` | 22,288 | Google Fonts (OFL 1.1) | Variable font, weight range 300–700 |
| `fonts/IBMPlexMono-400.woff2` | 14,648 | Google Fonts (OFL 1.1) | |
| `fonts/IBMPlexMono-500.woff2` | 14,904 | Google Fonts (OFL 1.1) | |

Fonts live at branch-root `fonts/` (copied from `app/public/fonts/`), NOT under
`assets/` — the `@font-face` URLs in the built CSS are `/portfolio/fonts/...`.

Total `dist/`: ~1.8 MB. No external requests at runtime (fonts self-hosted).

## Binary upload note (for the push)

The contents API cannot carry binaries (argv limit) — and the two JS chunks
(307 KB / 930 KB) exceed the single-argument limit too. Those 10 files
(`assets/*.js` ×3, `assets/*.css`, `assets/rakat-photo.png`,
`assets/Rakat_Bin_Ashraf.pdf`, `fonts/*.woff2` ×4) go up via the GitHub web-UI
browser flow. Everything else (HTML, source, docs) goes via the contents API.

## Source (branch `app/`)

Vite + React 19 + TypeScript app. Key files: `src/content.ts` (all site content),
`src/components/Nexus.tsx` (Intelligence Nexus), `src/pages/*.tsx` (8 routes),
`src/index.css` (design tokens). `node_modules/` is NOT committed.

## Retired (deleted from the branch — preserved on `archive/my-world-2d`)

`content.json` (contained referee emails/phones — must not stay publicly served),
`js/`, `css/`, `2d/`, `studio-q7x2/`, `TESTING.md`, `progress.md`,
`assets/room.jpg`, `assets/os-wallpaper.jpg`, `assets/character/*.png`.
Kept: `supabase/` (SQL definitions, untouched), `docs/screenshots-qa/` (retired-game
QA evidence, harmless documentation).

## Licences

- Fonts: SIL Open Font License 1.1 (Google Fonts).
- three.js / R3F / Drei / GSAP / React: MIT (via npm).
- spa-github-pages redirect scripts: MIT.
- All site content: Rakat Bin Ashraf's verified record.

## Professional V2 additions
- app/public/assets/character/guide.png: original character recovered from archive/my-world-2d, assets/character/front.png (unchanged; owner-supplied artwork).
- Existing project repository images remain evidence, not falsely described as application screenshots. Hallmate uses a text-only overview until an original screenshot is supplied.
- Self-hosted Kenney GLBs retained; loaded only after optional case-study demo action. Existing ThreeUI source retained but not mounted in the editorial homepage. See app/public/assets/models/SOURCES.md and threeui/LICENSE.txt.
- Existing CV is processed for public-contact privacy during the preview build; the original remains in repository history. See QA artifacts for a rendered public CV.
