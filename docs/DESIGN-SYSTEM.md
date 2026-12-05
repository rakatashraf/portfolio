# DESIGN SYSTEM — Cinematic Intelligence

Source of truth in code: `app/src/index.css` (tokens) + `app/index.html` (fonts/meta).
Brief §09–§10, §25. Kage/Vanta Rift principles only — no copied branding, copy, or art.

## Colour

| Token | Value | Use |
|---|---|---|
| `--bg` | `#090C10` | Primary background |
| `--bg-2` | `#171D25` | Secondary background / panels |
| `--bg-3` | `#1F2833` | Tertiary surface |
| `--text` | `#F2F0E9` | Primary text (bone) |
| `--text-2` | `#C9CFD6` | Secondary text |
| `--muted` | `#A2ABB7` | Muted text — 8.44:1 on `--bg` |
| `--muted-2` | `#7D8896` | Faint text — 5.44:1 on `--bg` |
| `--accent` | `#67CFCA` | Primary accent (teal) — 10.6:1 on `--bg` |
| `--accent-deep` | `#3FA8A3` | Accent on **dark** only — 6.85:1 on `--bg` |
| `--accent-on-paper` | `#166F6A` | Accent on **light** only — 5.29:1 on `--paper` |
| `--gold` | `#D8B25C` | Rare highlight (achievement markers) |
| `--paper` | `#F4F1E8` | Light editorial sections |
| `--ink` | `#14181D` | Text on light sections |
| `--ink-2` | `#3D454E` | Secondary text on light — 8.61:1 |
| `--ink-muted` | `#5D6874` | Muted text on light — 5.03:1 |

All text/background pairs verified ≥ 4.5:1 (WCAG 2.2 AA). Do not use
`--accent-deep` on light backgrounds (2.53:1 — fails); use `--accent-on-paper`.

## Typography

Max two families + mono (brief §10). All self-hosted woff2 in `public/fonts/`
(Manrope + Space Grotesk variable, IBM Plex Mono 400/500 — SIL OFL 1.1).
No external font requests.

| Role | Family | Notes |
|---|---|---|
| Display / headings | Space Grotesk 500–700 | `--font-display` |
| Body / UI | Manrope 400–800 | `--font-sans` |
| Labels / eyebrows / code | IBM Plex Mono 400/500 | `--font-mono`, 0.18em tracking, uppercase for eyebrows |

Scale: xs 0.72 · sm 0.85 · base 1 · lg 1.125 · xl 1.375 · 2xl 1.75 · 3xl 2.375 ·
4xl 3.25 · 5xl 4.5 (rem). Display headings use `clamp()` for fluid sizing.

## Layout

- 12-column desktop grid, `--wrap: 1200px`, `--wrap-wide: 1360px`.
- Sections: `padding: 6rem 0` (`--space-12`), generous but purposeful.
- Light editorial sections (`.section-light`) used sparingly: About intro + Vision.
- Buttons: `.btn` (filled teal pill) / `.btn-ghost` (outline) / `.btn-small`.
- Radius 10px (16px large), shadow `--shadow-lg` for elevated panels only.

## Motion (brief §25)

- Hover 150–250ms · UI state 200–400ms · reveals 350–650ms · scene ~800ms.
- One reveal only: opacity + 14–16px rise (IntersectionObserver / GSAP ScrollTrigger).
- 3D: pointer parallax (damped), gentle idle sway, no spinning, no mouse-follow.
- `prefers-reduced-motion: reduce` — all animation off, content immediately visible,
  Nexus renders a single static frame.

## 3D — The Intelligence Nexus

Four procedural forms (slab / open torus arc / faceted icosahedron / beam) joined
by a luminous spine, brushed-metallic PBR (metalness 0.85, roughness 0.35),
warm key + teal rim light. One shared R3F canvas, DPR capped [1, 1.75], paused
offscreen, disposed on unmount. Clicking a form selects its pillar (wired to the
Services tabs on Home). WebGL-unavailable → static inline SVG + the same HTML
pillar buttons. No information lives only inside the canvas.
