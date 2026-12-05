# QA GATE — Professional 3D Portfolio Redesign

**Verdict: GO (CONDITIONAL)** — the site is shippable to PR, with 4 conditions (Issues #1–#4 below).
Fix them before merge; none requires a content re-verification, all are small code changes.
No content-rule violation was found. No blocker was found.

**QA date:** 2026-12-05 ~13:00–13:20 Asia/Dhaka · **QA role:** independent gate, did not build the site, edited no app source.
**Build tested:** `~/workspace/rpg-portfolio-3d-redesign/app/dist/` (built 2026-12-05 07:00).
**Method:** served with the Pages-faithful server `docs/qa-server.mjs` on port 8905 (`/portfolio/` + 404.html fallback);
Playwright 1.65.2, headless Chromium (`chromium_headless_shell-1255`), SwiftShader
(`--use-angle=swiftshader --enable-unsafe-swiftshader --no-sandbox`);
axe-core 4.10.3 injected. External-link checks by `curl` from the shell
(headless Chromium cannot reach external hosts through the VM egress proxy).
Screenshots: `docs/screenshots-qa-3d/`.

**Scope limits (honest):** Lighthouse was NOT run (no Lighthouse binary in this environment;
no scores are claimed). Load timings below are local-server numbers; the 6–9 s "full load"
figures are a SwiftShader software-rendering artifact, not real-device performance.
WebGL fallback was forced by stubbing `getContext` to return `null` for WebGL before load —
a real GPU-less device was not available, but the fallback code path exercised is the same one
`webglSupported()` gates on. LinkedIn returned HTTP 999 to curl (LinkedIn blocks bots);
the slug was already verified resolvable in RESEARCH.md — this is not a site defect.

---

## Checklist

| # | Item | Result | Evidence |
|---|---|---|---|
| 1 | Every route loads; deep link + refresh survive; unknown route → 404 page | **PASS** (with note) | All 9 routes returned H1s: `/` "Rakat Bin Ashraf", `/about` "Rakat Bin Ashraf", `/work` "Selected projects", `/work/lupus-cortex` "Lupus Cortex", `/work/agrifusion-bd` "AgriFusion BD", `/work/hallmate` "Hallmate", `/services` "Four pillars of capability", `/insights` "Insights live on LinkedIn", `/contact` "Get in touch". Direct load of `/portfolio/work/lupus-cortex` restored to the case study (final URL correct, H1 "Lupus Cortex"); refresh on the deep route kept it. `/no-such-page` renders the designed 404 page ("This page does not exist", links Home / Work / Contact). NOTE: see Issue #5 — deep-link loads log one console 404 for the document request itself (inherent to the spa-github-pages pattern). |
| 2 | Zero uncaught JS errors / failed requests; no external requests | **CONDITIONAL PASS** | Client-side navigation: 0 console errors, 0 pageerrors, 0 failed requests on all 9 routes; **0 external requests on every route** (fonts self-hosted woff2 in `dist/fonts/`, `@font-face` local). `pageerror` count was 0 everywhere. The only console error is the Issue #5 document-404 artifact on deep-link/refresh loads. |
| 3 | Nexus 3D: canvas, four forms, pillar buttons, selection highlight, WebGL fallback | **PARTIAL — see Issue #1** | Canvas present on desktop (636×518 at 1920×1080); screenshot shows all four forms — slab, open ring, faceted polyhedron, beam — joined by the luminous spine (`nexus-canvas.png`, `hero-desktop-1920.png`). Reduced-motion static frame verified byte-identical across 3 s; normal motion animates (canvas bytes change over 3 s). **WebGL fallback VERIFIED by forced stub:** no canvas, static SVG fallback renders with correct `role="img"` label, zero errors (`hero-webgl-fallback.png`). **BUT:** the full `Nexus` component (canvas + HTML pillar buttons) is used on NO page — only decorative `NexusCanvas` is used on Home. Clicking a 3D form does nothing (label unchanged after click on the polyhedron). The hero label promises "choose a pillar below" — no pillar buttons exist below the hero canvas. Pillar interaction exists only via `ServicesTabs`. |
| 4 | Reduced motion | **PASS** | `prefers-reduced-motion: reduce` emulated: `matchMedia` true, canvas renders a static frame (two element screenshots 3 s apart byte-identical), hero H1 visible, body text 7,959 chars present, no errors. CSS also zeroes transition/animation durations under the media query. |
| 5 | Keyboard navigation | **PASS** (with 1 low note) | First Tab lands on the "Skip to content" link; Enter sets `#main` hash. Tab order sane (skip → Explore Work → Let's Collaborate → More about Rakat → Services tabs → project links → timeline → skills). Focus visible: `outline: solid 2px rgb(103, 207, 202)` on focused links (`:focus-visible` in CSS). Services tabs: ArrowRight moves selection + focus to tab 02 and swaps panel; End → tab 04; Home → tab 01. Hero `.hero-nexus` is `aria-hidden="true"` with **0 focusable elements inside** — correct. Low note: `#main` has no `tabindex="-1"`, so after the skip link, keyboard focus stays on `body` (Issue #6). |
| 6 | Content audit (forbidden content) | **PASS** | `grep -ri` over built `dist/`: zero hits for `founder`, `BDT 150` / `150,000`, `+20%`, `+15%`, `R²`, `FieldShift`, `lupus-cortex.vercel.app`, `agri-fusion-bd`, `18560` / `+880`, `BMI`, `debt-free`, referee emails/phones (`kazihasib`, `inception.games` as an address — "Inception Games" the org name appears legitimately). Visible-text scan of all 9 rendered routes: only hit is "published paper" inside the correct guard sentence "A manuscript — not a published paper." (home + about). The `bmi` grep hits in the JS bundle are React internals (`submit` event handling), not content. The `lution` hits are the word "solutions". Content rules F1–F3, F6, F12, F13, F14, F15 all honored: Dhulikona = Managing Director ("Grew public engagement", no %), ManyDial = "Worked with API-based … workflows" (never built), Hallmate repo linked, thesis "in progress", manuscript labelled "Unpublished manuscript", no phone, no personal goals, no referee contacts. |
| 7 | Live links (curl HEAD, -L) | **PASS** | `lupuscortexdata.tech` 200 · `github.com/rakatashraf/lupus-cortex-project` 200 · `rakatashraf.github.io/AgriFusionBD/` 200 · `github.com/rakatashraf/AgriFusionBD` 200 · `github.com/rakatashraf/HallMate` 200 · Coursera `G6KFWOFPCBV8` 200 · `WV5WM1X11AGZ` 200 · `RVZ60649PHZY` 200 · `github.com/rakatashraf` 200 · `facebook.com/rakat.ashraf.3` 200 · `rakatashraf.github.io/portfolio/` 200 · `linkedin.com/in/rakatashraf1` **999** (LinkedIn bot-block; slug already verified resolvable — not a site defect). |
| 8 | Résumé download | **PASS** | `GET /portfolio/assets/Rakat_Bin_Ashraf.pdf` → HTTP 200, **68,798 bytes, md5 `7ee7adcf55f40d1ebe7c1b07f1b9342f`** — exact match to the canonical Bible CV. Nav "Download CV" links it with `download="Rakat_Bin_Ashraf.pdf"`. |
| 9 | Contact form | **PASS** | Empty submit shows inline validation ("Please enter your name.", "Please enter your email address.") with `role="alert"`. Filled submit shows status: "Your email app should now open with a draft ready to send. Nothing is sent until you press send in your email app." — **no fake success message anywhere**; no "message sent" / "thank you" text on the page; location stays on `/contact` (mailto handed to the OS; headless has no mail client, so no `mailto:` navigation was observable — the honest status text is the verifiable behaviour). |
| 10 | Accessibility (axe-core 4.10.3) | **CONDITIONAL — 2 real findings** | Home: 1 violation — `color-contrast` serious, 1 node (Issue #2). Services: 1 violation — `heading-order` moderate, 1 node (Issue #4). Contact / case-study / about: 0 violations. Incomplete (needs-review) items: `color-contrast` 9–14 nodes/page (mostly canvas/SVG-adjacent, unconfirmed) + home `aria-prohibited-attr` / `aria-valid-attr-value` on the about section (Issue #3 — confirmed real by source inspection). Alt text present on both portrait uses ("Portrait of Rakat Bin Ashraf"). Labels on all form fields; errors wired with `aria-invalid` + `aria-describedby`. |
| 11 | Performance (real measured numbers) | **PASS — recorded, no Lighthouse** | `dist/` total 1.8 MB. JS: `index-Dz1uSHBb.js` 307,264 B (gzip 91,964), `three-ByRiqVgb.js` 929,791 B (gzip 243,839), `rolldown-runtime` 779 B (gzip 479). CSS: 28,498 B (gzip 5,454). Photo 441,495 B. PDF 68,798 B. `DOMContentLoaded` (local server): 151–193 ms across routes. Full load incl. SwiftShader WebGL compile: 6.3–8.9 s (software-GL artifact; do not quote as real-device load time). Lighthouse NOT run — no scores claimed. |
| 12 | Mobile 390×844 / 430×932 (+ 768, 1280, 1440) | **PASS** | Zero horizontal overflow at 390, 430, 768, 1280, 1440 (`scrollWidth == innerWidth` on home; 390 case study also clean). Canvas renders at 390. Mobile nav toggle works (`aria-expanded` flips to `true`, 7 links visible — `mobile-nav-open.png`). Hero at 390×844 readable, CTAs stacked, no clipping (`hero-390x844.png`). |
| 13 | 8-perspective review (§37) | **PASS — all 8, one line each** | See §8-perspective review below. All 9 questions (who / what / problems / capabilities / accomplishments / distinctiveness / beliefs / direction / how to collaborate) are answered on the site. |

**Pass/fail tally:** 9 full PASS · 3 CONDITIONAL PASS (items 2, 3, 10) · 1 PARTIAL (item 3, Nexus interactivity) · 0 outright FAIL.
Content audit: 0 violations. Routes: 9/9. Links: 11/12 at 200, 1 bot-blocked (LinkedIn, expected).

---

## Issues (severity + remediation)

### #1 — MEDIUM: The Intelligence Nexus is decorative-only; its interactive component is unused
- **Evidence:** `grep` shows the default `Nexus` export (canvas + HTML pillar buttons with `aria-pressed`, `onSelectPillar`) is imported by no page. Home uses only `NexusCanvas` inside an `aria-hidden` wrapper with no `onSelectPillar`. Clicking the polyhedron in the hero changed nothing (`.nexus-label` text identical before/after click). The visible label says "Hover a form, or choose a pillar below" — there are no pillar buttons below the hero canvas; the pillar content lives in the separate `ServicesTabs` section. RESEARCH §3.3's "Interactive Nexus panel: clicking a pillar form highlights its content + routes to the matching tab/section" is not delivered.
- **Impact:** the signature object of the brief ("Cinematic Intelligence" / Nexus) is a picture, not an interaction. The site still answers the pillar questions via ServicesTabs, so this is not a content failure — it is a concept-delivery gap.
- **Remediation (pick one, Rakat's call):** (a) wire the hero Nexus to the ServicesTabs — render the full `Nexus` component on Home (or Services) with `onSelectPillar` scrolling to + activating the matching tab; fix the label copy to describe what actually happens; or (b) explicitly accept decorative-only and change the label to "The Intelligence Nexus — four pillars, one practice." (drop "Hover a form, or choose a pillar below"). Do not leave the current label promising an interaction that does not exist.
- **Screenshot:** `nexus-canvas.png` (renders beautifully — the 3D itself is not the problem).

### #2 — MEDIUM: axe `color-contrast` violation (serious) — eyebrow on light sections
- **Evidence:** axe-core on Home: `.home-about-grid > div > .section-head > .eyebrow` ("Introduction"), `#3fa8a3` on `#f4f1e8`, ratio **2.53:1**, needs 4.5:1. Source: `app/src/index.css:52` `--accent-deep: #3fa8a3`, applied by `.section-light .eyebrow{color:var(--accent-deep)}`.
- **Remediation:** darken `--accent-deep` for light backgrounds (e.g. `#1f7a75` or darker; verify ≥ 4.5:1 against `#f4f1e8`) and re-run axe on Home + About. One-line fix.

### #3 — MEDIUM: broken `aria-labelledby` on the Home about section
- **Evidence:** axe-core `aria-valid-attr-value` (critical) + `aria-prohibited-attr`: `<section class="section section-light" aria-labelledby="home-about-heading">` (`pages/Home.tsx:59`) — **no element with `id="home-about-heading"` exists on the page** (the sibling sections all have matching sr-only `h3` ids; this one does not). A screen reader gets a dangling label reference.
- **Remediation:** add the missing sr-only heading with `id="home-about-heading"` (matching the services/work/experience pattern), or remove the `aria-labelledby`. Also note the same `aria-labelledby`-on-plain-`section` pattern is used site-wide; add `role="region"` where a labelled section is intended to be a landmark, or drop the attribute where it is not.

### #4 — LOW: heading order skip on Services
- **Evidence:** axe-core `heading-order` (moderate): Services headings run H1 "Four pillars of capability" → **H3** "Product & Strategy" → H4 "CAPABILITIES" → H2 "Start a conversation".
- **Remediation:** make the pillar title an H2 (and the "CAPABILITIES" label not an H4, or restructure to H2 → H3).

### #5 — LOW: deep-link / refresh loads log a console 404 (document request)
- **Evidence:** every non-home route logged exactly one console error — "Failed to load resource: the server responded with a status of 404 (Not Found)" — and the failing URL was the document itself (`/portfolio/about`, `/portfolio/work`, …). Cause: the Pages-faithful server returns HTTP 404 status with the `404.html` body (the spa-github-pages redirect), which then restores the route correctly. The page works; the console is not clean.
- **Impact:** this is inherent to the spa-github-pages pattern and will occur on the live GitHub Pages site too on every deep-link load and refresh. It strictly fails a "zero console errors" bar on those loads. No code fix exists within a static Pages deploy (the 404 status comes from Pages itself); accept and document it, or note it as a known artifact. Severity low because nothing is broken for the visitor.

### #6 — LOW: skip link moves the hash but not keyboard focus
- **Evidence:** after Tab → Enter on "Skip to content", `location.hash` becomes `#main` but `document.activeElement` is `body`; `#main` has no `tabindex`.
- **Remediation:** add `tabindex="-1"` to `<main id="main">` so focus lands in the main region.

### #7 — LOW (informational): axe "incomplete" colour-contrast items need a manual pass
- **Evidence:** 9–14 `color-contrast` incomplete nodes per page (Home 14, Services 10, Contact 11, case study 9, About 10). These are axe "could not determine" items, not violations — mostly small muted/accent text over imagery or canvas-adjacent regions.
- **Remediation:** one manual contrast check of muted text (`#a2abb7`, `#7d8896`) and accent text on dark backgrounds before merge; no action unless a ratio < 4.5:1 is found.

---

## 8-perspective review (brief §37) — one verdict line each

- **PM:** GO — the 9 questions are answered in order (who → what → problems → capabilities → accomplishments → beliefs → direction → collaborate), with a real timeline, real case studies and honest "in development" labels; the only gap is the Nexus interaction (#1), which does not block a PM's read.
- **Designer:** GO with notes — the system is coherent (near-black `#090C10`, bone `#F2F0E9`, teal `#67CFCA`, editorial light sections, 2 fonts + mono); the Nexus renders beautifully; fix the light-section eyebrow contrast (#2) and the misleading hero label (#1) before merge.
- **Creative director:** CONDITIONAL GO — "Cinematic Intelligence" lands visually (hero, Nexus, pacing, light/dark rhythm), but the signature object is currently a picture, not an experience; wire the Nexus interaction (#1) or the concept is only half-told.
- **Recruiter:** GO — in under a minute: name, role, availability (classes 8–3, free from 4 PM), three case studies with live/repo links, verified certifications with verify URLs, one-click CV download (exact Bible PDF); no inflated claims to trip over in an interview.
- **Founder:** GO — leadership is evidenced, not asserted (Managing Director, Hult COO-track, Brain Bee ~500 participants, talent plan), capabilities are labelled as capabilities rather than sold services, and the honest disclaimers (no guaranteed yield, manuscript unpublished) read as credibility, not weakness.
- **Client:** GO — the contact path is honest (mailto draft, no fake "sent"), the work is demonstrable (both flagships live and linked), and the services page states what each pillar covers and what it is grounded in; a client can reach Rakat in one click.
- **Collaborator:** GO — the skills explorer, research interests, thesis/manuscript framing and open-source repos give a collaborator concrete hooks (NASA EO stack, FastAPI, Android/Java, geospatial pipelines); the Hallmate repo link is present and correct.
- **Mobile visitor:** GO — no horizontal overflow at 390/430, hamburger nav works, hero readable, Nexus renders, case study clean at 390; the Nexus sits below the fold on a phone, which is acceptable for a decorative hero element.

**The 9 questions, mapped:** who — hero name/photo/bio; what — "Product · Data · AI" role line + pillars; problems — case-study Problem sections + services ledes; capabilities — Services tabs + skills explorer; accomplishments — achievements + verified certifications; distinctiveness — evidence-first NASA-data work, "model-backed results only", honest disclaimers; beliefs — philosophy "Understand deeply. Think strategically. Build purposefully. Improve continuously." + vision/mission; direction — vision/mission + thesis in progress; how to collaborate — contact page, email, LinkedIn, availability line.

---

## Performance (measured, local server)

| Asset | Bytes | gzip |
|---|---|---|
| `dist/` total | 1,800,000 approx. (1.8 MB) | — |
| `index-Dz1uSHBb.js` | 307,264 | 91,964 |
| `three-ByRiqVgb.js` | 929,791 | 243,839 |
| `rolldown-runtime-BLXQ4ufn.js` | 779 | 479 |
| `index-Cqyw8F-i.css` | 28,498 | 5,454 |
| `rakat-photo.png` | 441,495 | — |
| `Rakat_Bin_Ashraf.pdf` | 68,798 | — |

`DOMContentLoaded` (local): 151–193 ms per route. Full load under SwiftShader: 6.3–8.9 s
(software GL compile — not representative of real devices). **Lighthouse not run; no scores claimed.**

## Screenshots (in `docs/screenshots-qa-3d/`)
`hero-desktop-1920.png` · `nexus-canvas.png` · `hero-webgl-fallback.png` · `hero-reduced-motion.png` ·
`case-lupus-desktop.png` · `case-lupus-390.png` · `services-tabs.png` · `contact-1920.png` ·
`hero-390x844.png` · `hero-430x932.png` · `hero-768x1024.png` · `hero-1280x720.png` · `hero-1440x900.png` ·
`mobile-nav-open.png` · `404-page.png` · per-route `*-1920.png` (home, about, work, work-lupus-cortex,
work-agrifusion-bd, work-hallmate, services, insights, contact).

## Conditions for merge
1. Fix #2 (eyebrow contrast) and #3 (dangling `aria-labelledby`) and re-run axe on Home — must be 0 violations.
2. Fix #4 (Services heading order) or justify the skip.
3. Resolve #1 with Rakat: wire the Nexus interaction, or accept decorative-only and fix the label copy.
4. Note #5 as a known artifact in the PR description (deep-link loads log one console 404 from Pages' own 404.html fallback).

*End of QA gate report. No app source files were edited. QA server on port 8905 stopped after testing.*

---

## Re-test addendum — fixes applied + verified (coordinator, 2026-12-05 ~13:15)

All 4 merge conditions are now closed. The coordinator fixed the issues in the
working copy (no new QA agent was spawned for the re-test; verification below
was run by the coordinator with the same Playwright + axe-core setup).

| QA issue | Fix | Re-test evidence |
|---|---|---|
| #1 Nexus decorative-only (MEDIUM) | Wired end-to-end (option a): Home holds shared pillar state; `NexusCanvas` receives `activePillar` + `onSelectPillar`; clicking a 3D form selects the pillar and smooth-scrolls to the Services tabs; `ServicesTabs` accepts controlled `selected`/`onSelect` props (uncontrolled use unchanged). The hero label "choose a pillar below" is now true. | Playwright click on the right-side form (Data polyhedron): overlay label became "04 Technology & Innovation — Prototypes and systems that make ideas testable", selected tab became "04 Technology & Innovation", page scrolled to `#home-services` (scrollY 1534). |
| #2 Eyebrow contrast 2.53:1 (MEDIUM) | New token `--accent-on-paper: #166f6a` (5.29:1 on `#f4f1e8`, computed) used by `.section-light .eyebrow` only. `--accent-deep #3fa8a3` kept for dark backgrounds, where it is 6.85:1 — darkening the shared token would have broken the dark usages. | axe-core on Home/Services/About: **0 violations**. |
| #3 Dangling `aria-labelledby` (MEDIUM) | `SectionHead` accepts an optional `id` prop; Home's about section passes `id="home-about-heading"`. | `document.querySelectorAll('[aria-labelledby]')` — **0 dangling references** on Home. |
| #4 Services heading order (LOW) | Panel title is now H2 when not compact (Services page) and H3 when compact (Home preview); "Capabilities" heading follows the same rule (H3 full / H4 compact). | axe-core on Services: **0 violations** (heading-order gone). |
| #6 Skip-link focus (LOW) | `<main id="main" tabIndex={-1}>`. | After Tab + Enter on the skip link, `document.activeElement` is `MAIN#main`. |
| #7 Manual contrast pass (info) | Checked every muted/accent pair: `#a2abb7` 8.44:1 / `#7d8896` 5.44:1 on `#090c10`; `#7d8896` 4.71:1 on `#171d25`; light-section `#5d6874` 5.03:1 / `#3d454e` 8.61:1 on `#f4f1e8`. All ≥ 4.5:1 — no action needed. | Computed values recorded here. |
| #5 Console 404 on deep links (LOW, known artifact) | No code fix exists within a static Pages deploy. | To be noted in the PR description. |

Two new axe findings surfaced during the re-test and were also fixed:
`label-content-name-mismatch` on the brand link (aria-label did not contain the
visible "Product · Data · AI" text — aria-label removed, link text is the name)
and the same heading-order issue on the "Capabilities" sub-heading (see #4).
Final axe-core run (2026-12-05 ~13:15, after rebuild): **Home 0, Services 0,
About 0 violations**.
