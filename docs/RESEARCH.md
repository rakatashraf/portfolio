# RESEARCH — Professional 3D Portfolio Redesign (Phase 1)

**Subject:** Rakat Bin Ashraf — BAUET CSE final-semester student, Rajshahi, Bangladesh
**Date:** 2026-12-05 · **Status:** Phase 1 research + content audit only. No build, no push, no merge.
**Live site being retired:** https://rakatashraf.github.io/portfolio/ (MY WORLD 2D game, main HEAD `48b8837`, PR #4)
**Replacement:** cinematic professional 3D portfolio — React + TypeScript + Vite + Three.js / R3F / Drei / GSAP.
Concept: "Cinematic Intelligence". Signature object: "The Intelligence Nexus" (four interconnected forms = four pillars).

## Sources used

| Source | What it grounded |
|---|---|
| `main/content.json` (copy of main's content.json) | Every content fact below, cited by key |
| `BRIEF.md` (§01–§39, 2026-12-05) | 11 homepage sections, design system, hard rules |
| Master CV facts (USER-VERIFIED 2026-12-05 ~00:58) | Thesis, Lupus/Hult/AgriFusion results, Gemini certs, expanded skills |
| Bible CV (md5 `7ee7adcf`, 1 page A4) | Canonical CV doc; dates as printed there |
| Live checks 2026-12-05 (text fetch, no login) | `lupuscortexdata.tech`, `rakatashraf.github.io/AgriFusionBD/`, GitHub profile + repos, `threeui.com`, `github.com/MengTo/threeui` |

**Source key in §1:** `cj:` = content.json key · `MCV` = Master CV (user-verified) · `BCV` = Bible CV · `LIVE` = fetched live 2026-12-05 · `GH` = public GitHub.

---

## 0. Hard rules (standing — any violation is a build blocker)

1. **Dhulikona:** Managing Director, NEVER founder. The old "Founded and led the organisation from inception" wording is wrong and must never be used. (`cj: experiences.exp-dhulikona` already states this correctly.)
2. **ManyDial:** worked **WITH** the `/v1/portal/callerId` and `/v1/portal/call/dispatch` endpoints — NEVER "built the API". (`cj: experiences.exp-manydial` notes state this correctly.)
3. **No R² / yield / accuracy figures.** None are supplied anywhere verified; never invent them. (`cj: projects.proj-lupus.results`, `proj-agrifusion.results` state this explicitly.)
4. **No revenue / conversion numbers** (brief). ⚠️ CONFLICT — see F1–F3: content.json itself carries three such figures. Default: **drop from the public site** until Rakat explicitly confirms each one.
5. **No invented partnerships, jobs, mentors, budgets** — especially Inception Games. (`cj: experiences.exp-inception` notes.)
6. **Skin-cancer manuscript is NOT a published paper.** It is an unpublished 4-page IEEE-format manuscript, first author, 114 papers reviewed, 39 references. Never list under "Publications". (`cj: research_items.ri-skincancer`.)
7. **The 3 personal goals from the game whiteboard (BMI 23, debt-free/money, skill growth) are PRIVATE** and must NOT appear on the public site. They are not in content.json — keep it that way.
8. **Public name "AgriFusion BD" only** — never FieldShift. (Repo contains a `FieldShift_Project_Report_and_Architecture.docx` — see F6; never link or surface it.)
9. **Lupus live = https://lupuscortexdata.tech; repo = `lupus-cortex-project`.** Never link `lupus-cortex.vercel.app` (402 DEPLOYMENT_DISABLED) or repo `lupuscortex` (superseded). Never link `/agri-fusion-bd/` (404); correct AgriFusion live URL is `/AgriFusionBD/`.
10. **LinkedIn/Facebook: public info only.** No login, no scraping, no private content. If inaccessible, use repo/CV evidence.
11. **ThreeUI: Community components only.** No Pro bypass, no purchases (§4).
12. **Thesis = in progress, never completed.** Hallmate has no live URL and no repo in content.json — see F5 (repo exists; live URL still none).

---

## 1. Verified content model — by the 11 homepage sections

### §1 — Hero
- Name: **Rakat Bin Ashraf** (`cj: profile.name`, `cj: site.name`)
- Tagline: "Product · Data · AI — building technology that serves people" (`cj: site.tagline`)
- Role line: "CSE Student · Product & Data · AI" (`cj: profile.role`)
- Location: Rajshahi, Bangladesh (`cj: profile.location`)
- Availability: "Classes 8:00 AM – 3:00 PM; available for work from 4:00 PM" (`cj: profile.availability`)
- CTAs (per brief): Explore Work / Let's Collaborate. Nexus sculpture = the four pillars (§6 below).
- Do NOT use: game dialogue ("Hey! Welcome to my world…"), character description, room copy.

### §2 — Professional introduction
- Bio (verbatim-safe, `cj: profile.bio`): "Final-semester Computer Science and Engineering student at Bangladesh Army University of Engineering & Technology (BAUET), interested in combining technology, business, management and innovation. Experience spans business development and e-commerce operations, startup leadership, student-organisation leadership, product design, and applied AI research projects in urban and agricultural intelligence. Thesis in progress: Intrusion Detection System in Smart Home."
- Short description (`cj: site.description`): "…working across product management, business development, data analytics and AI — with two flagship projects in urban intelligence and agricultural intelligence."
- Photo: **real photo only — never generate a fake photo of him** (brief). No photo file is named in content.json; Rakat to supply/select.
- Education anchor: BSc CSE, BAUET, Jun 2023 – Jun 2027, final semester (`cj: education.edu-bauet-bsc`; BCV date range).

### §3 — Services & capabilities (4 categories, Vanta-Rift-style interactive tabs)
No "services" list exists in content.json — the four tab categories should be the four pillars (§6), each grounded in verified experience/skills below. **Label unestablished offerings as capabilities, not paid services** (brief). No clients, no engagements, no prices are claimed anywhere — none may be invented.
- Product & Strategy → SPM cert, Nuralis product design, ManyDial BD, product innovation interest.
- Business & Leadership → Dhulikona MD, Hult COO-track, Brain Bee Advisor, Inception Ambassador.
- Data & AI → Lupus, AgriFusion, ML tooling, thesis, skin-cancer review.
- Technology & Innovation → FastAPI/REST, Android/Java, geospatial + NASA data stack, Agile/Jira.

### §4 — Selected projects (full case-study pages, deep links)

**Lupus Cortex** (`cj: projects.proj-lupus`; MCV; LIVE)
- Tagline: "AI-powered urban intelligence and smart-city wellbeing platform."
- What: NASA Earth observation data, 30 indicators, 2015–2025; data cleaning, feature engineering, predictive modelling, evaluation; RAG-based AI interaction; 3D City Builder. Audience: urban planners and researchers. Role: Creator / lead developer.
- Tech: Python, Machine Learning, Geospatial Data Analysis, RAG/LLMs, NASA Earth Observation Data, 3D City Builder, JavaScript.
- Live: https://lupuscortexdata.tech (`LIVE` 2026-12-05: "Advanced Urban Intelligence"; 9 domain indices + HWI; Gemini AI insights; drag-to-rotate 3D; evidence-first workflow — "Model-backed results only"; scenario analysis / urban-planning use cases). Repo: https://github.com/rakatashraf/lupus-cortex-project (`GH`: public, MIT, 47 commits, main; root has `backend/model_service`, `app.py`, `chatbot.js`, `dashboard.js`, `map.js`, `nasa3d.js`, terrain/3D files, `CNAME`; **no README.md** — the repo README renders the LICENSE text only, see F7).
- Result: **2nd runner-up, Software Showcasing, BAUET Tech Fair 2025** (MCV + `cj: achievements.ach-lupus-techfair`).
- ⚠️ Reconcile before writing the case study: content.json says "30 indicators" while the live platform shows 11 indices (9 domain + HWI) — see F15.

**AgriFusion BD** (`cj: projects.proj-agrifusion`; MCV; LIVE)
- Tagline: "Agricultural intelligence platform for Bangladesh."
- What: NASA HLS + SMAP satellite data for NDVI and soil-moisture monitoring across **100 km² of Rajshahi, 2020–2026**; Random Forest next-NDVI model evaluated on holdout; farmer-focused interface. Audience: farmers and agricultural decision-makers in Bangladesh. Role: Creator / lead developer.
- Tech: Python, NASA Satellite Data, Predictive Modeling, Geospatial Data Analysis, JavaScript.
- Live: https://rakatashraf.github.io/AgriFusionBD/ (`LIVE`: "compares your current crop rotation against two locally feasible alternatives — combining NASA observations, local agronomy guidance and optional rover measurements"; 3 fields, 6 crops, 2 rovers, 2 languages; NASA POWER rainfall + temperature, plus HLS vegetation; explicit disclaimer — "Supports decisions; does not guarantee yield, profit or soil-health improvement… design-baseline demonstration; it is not a promise of real yield or profit").
- Repo: https://github.com/rakatashraf/AgriFusionBD (`GH`: public, 40 commits, main; dirs `AI`, `backend`, `frontend`, `frontend-backend`, `nginx`, `rover`, `scripts`; `docker-compose.yml`, `plan.md`; **no README.md** surfaced — see F7).
- Results: none verified — do not invent yield/accuracy figures.
- ⚠️ See F6 (FieldShift docx inside this repo — never surface).

**Hallmate** (`cj: projects.proj-hallmate`; MCV; GH)
- "Integrated Hall Management System as an Android app." Audience: hall residents and administrators. Tech: Android, Java. Role: Creator / lead developer. No live URL.
- ⚠️ content.json says "No live URL or repo supplied" — outdated: public repo **https://github.com/rakatashraf/HallMate** exists (`GH`: Java, created 2025-05-19, 5 commits; Gradle/Kotlin-DSL Android project; README is just "# HallMate"). Add the repo link; still no live URL — do not invent one.

### §5 — Professional experience (interactive timeline)
Ordered as in content.json (suggested timeline order: chronological):

| Role · Org | Dates | Verified substance |
|---|---|---|
| Assistant Director of Graphics · Futuregen Bangladesh | Dec 2021 – Dec 2022 | Designed marketing materials/promotional content; visual storytelling. **Best Employee award** (date not supplied). (`cj: exp-futuregen`, `ach-futuregen-best`) |
| Managing Director · Dhulikona Bangladesh | Mar 2024 – Jan 2025 | Led operations, management and marketing. **NOT founder.** (`cj: exp-dhulikona`) |
| Product Designer Intern · Nuralis AI | Nov 2024 – Jan 2025 | Social media content, product presentation, user-focused design. (`cj: exp-nuralis`) |
| Business Development Manager Intern · ManyDial | Mar 2026 – Jul 2026 (testing Mar; official 1 Apr – 31 Jul 2026) | E-commerce call automation: worked WITH COD-confirmation / cancellation / order-status API workflows (`/v1/portal/callerId`, `/v1/portal/call/dispatch` — never built them); Odoo CRM sales + customer workflows; BD/client outreach for e-commerce merchants. (`cj: exp-manydial`) |
| Advisor · Bangladesh Brain Bee | May 2026 – present | Coordinates organizers + Campus Ambassadors; online competition, **~500 participants**. (`cj: exp-brainbee`) |
| Chief of Operations, Organizing Committee · Hult Prize at BAUET | 2026–27 term, current | Progression: Executive Officer → Deputy Head → Head of Startup Coordination Team → Chief of Operations. Sponsorship outreach, external judge engagement, startup ecosystem/coordination. Step dates not supplied. (`cj: exp-hult`) |
| BAUET Campus Ambassador · Inception Games Ltd. | dates not supplied | Campus representation; esports ecosystem + technology initiatives; **built a talent plan for Inception Games (Nov 2026)**. No partnerships/jobs/mentors/budgets. (`cj: exp-inception`) |

### §6 — Skills & tools explorer (no arbitrary percentages)
Four categories, exactly as `cj: skills` (keep the "Figma (Intermediate)" qualifier as given; it is the only proficiency marker supplied):
- **Programming and Development:** Python, C++, Golang, JavaScript, HTML, CSS, Backend Development, API Integration, Git and GitHub, FastAPI, REST API.
- **Data and AI:** Data Analysis, Data Processing, Feature Engineering, Predictive Modeling, Machine Learning, Model Evaluation, AI Tools and LLMs, Geospatial Data Analysis, Scientific Computing, scikit-learn, pandas, TensorFlow, MATLAB.
- **Business and Management:** Business Development, Product Management, Project Management, Business Strategy, Market Research, Sales and Marketing, Partnership Development, Startup Operations, Team Leadership, Stakeholder Management, Odoo CRM.
- **Design and Productivity:** Canva, Figma (Intermediate), Adobe Illustrator, Google Gemini, LLM tools, Excel, Google Sheets, Microsoft 365, G-Suite.
- BCV adds (not in content.json skills, usable as corroboration): C, Project Management, "Vibe coding tools + LLM models", PowerPoint. Do not add any skill not in content.json / MCV / BCV.

### §7 — Research & interests
- Thesis (in progress): **"Intrusion Detection System in Smart Home"** (MCV; `cj: education.edu-bauet-bsc.thesis`). Never present as completed.
- Manuscript (NOT a publication): **"Deep Learning for Skin Cancer: A Chronological Review"** — first author, unpublished 4-page IEEE-format manuscript, 114 papers reviewed, 39 references (`cj: research_items.ri-skincancer`). Label: "Unpublished manuscript".
- Research interests (`cj: research_interests`, 9): AI safety and governance; Responsible AI; Usable security and privacy; Human-centered technology; Geospatial intelligence; Earth and planetary sciences; Technology startups; Global business and management; Product innovation.
- Coursework (`cj: education.edu-bauet-bsc.coursework`): Human-Computer Interaction; Computer and Cybersecurity; Software Engineering; Information System Design; Software Development Project.
- `cj: publications` is `[]` and its placeholder note says no publications were supplied — keep the empty state; invent nothing.

### §8 — Vision, mission & goals (professional only)
- **Gap: content.json contains NO vision/mission/goals text.** Nothing in this section may be drafted from the game whiteboard (the 3 personal goals are private and excluded by rule 7). Options: Rakat supplies 2–4 sentences, or the section is omitted/merged into §2 until he does. Do not draft professional goals on his behalf.

### §9 — Achievements & certifications (verified only, verification links)
Achievements (`cj: achievements`):
- 2nd Runner-Up, Khulna — NASA Space Apps Challenge 2024. Team Lead, Demeters Crew; Khulna regional 2nd runner-up, progressed to global round. (MCV)
- 2nd Runner-Up — Tech Fair 2025, Software Showcasing (Lupus Cortex), BAUET. (MCV)
- 2nd Runner-Up — Hult Prize 2024, BAUET (team; advanced to international round). (MCV)
- 1st Runner-Up — Hult Prize 2025, BAUET (team; advanced to national round). (MCV)
- Best Employee — Futuregen Bangladesh (date not supplied; show dateless or get the date).

Certifications (`cj: certifications`):
- Introduction to Software Product Management — University of Alberta, Coursera, 26 Feb 2025. Verify: https://coursera.org/verify/G6KFWOFPCBV8 (instructor Kenny Wong, Assoc. Prof. Computing Science; online non-credit).
- Mastering Data Analysis in Excel — Duke University, Coursera, 23 Mar 2025. Verify: https://coursera.org/verify/WV5WM1X11AGZ (online non-credit).
- Agile with Atlassian Jira — Atlassian, Coursera, 3 Apr 2025. Verify: https://coursera.org/verify/RVZ60649PHZY (online non-credit).
- Gemini Certified Student / Educator / Faculty — Google (MCV). ⚠️ No completion dates, no verify URLs in content.json — present dateless/linkless, or obtain proof; do not invent dates (F9).
- Coursera PDFs verified 2026-12-04 from source files; verify URLs above are as recorded in content.json (not re-clicked live in this phase).

### §10 — Insights
- **No verified public writing was supplied.** `cj: publications` = `[]`, `cj: testimonials` = `[]` (both placeholders say nothing supplied; show empty state until added via admin). Per brief: build the system, omit empty listings. Do not seed with LinkedIn posts — LinkedIn content was not accessible without login (§5), and re-posting social copy as "Insights" needs Rakat's selection.

### §11 — Contact
- Email: **rakatbinashraf@gmail.com** (`cj: profile.email`) — primary contact, with honest email fallback.
- LinkedIn: https://www.linkedin.com/in/rakatashraf1 · GitHub: https://github.com/rakatashraf (`cj: profile`).
- **Supabase was NEVER created — no live backend, no form submission.** Contact must be an email fallback (e.g. mailto + copy-address); never show a fake "message sent" success.
- Phone `+880 18560-66755` is in `cj: profile.phone` and on the Bible CV. Recommendation: do NOT display it on the public site (email + LinkedIn only); Rakat to decide (F14).
- CV download: one-page Bible-format CV (md5 `7ee7adcf`) — the downloadable résumé. References (Kazi Hasib, Md. Momenul Haque, Samran Rahman Lushan) live in `cj: references` but are **CV references, NOT site content** — never publish referees' emails/phones on the site (F13).

---

## 2. Flagged items — correct, relabel, or drop

| # | Item | Location | Issue | Action |
|---|---|---|---|---|
| F1 | "Approximately BDT 150,000 in sales during the internship" | `cj: experiences.exp-manydial.achievements` | Brief forbids revenue/conversion numbers; this is a personal sales figure, not company revenue, but it reads as one. | **Needs Rakat's call.** Default DROP from public site. If kept, frame exactly as personal sales closed during the internship, never as company revenue. |
| F2 | "+20% public engagement" | `cj: experiences.exp-dhulikona.achievements` | Engagement-uplift % = conversion-type metric under the brief's ban; also unattributed to a measurement source. | **Needs Rakat's call.** Default: qualitative wording only ("grew public engagement") or drop. |
| F3 | "+15% engagement" | `cj: experiences.exp-futuregen.achievements` | Same as F2. | Same as F2. |
| F4 | "~500 participants" (Brain Bee) | `cj: experiences.exp-brainbee.achievements` | Event scale, not revenue/conversion — keepable. | Keep as "around 500 participants in an online competition". |
| F5 | Hallmate `repo_url: null`, "No live URL or repo supplied" | `cj: projects.proj-hallmate` | Outdated: public repo https://github.com/rakatashraf/HallMate exists (Java, 2025-05-19, 5 commits). | **Correct:** add repo URL. Still no live URL — do not invent one. |
| F6 | `FieldShift_Project_Report_and_Architecture.docx` in AgriFusionBD repo root | GH `rakatashraf/AgriFusionBD` | Internal codename artifact; public name is AgriFusion BD only. | Never link/surface the file or the FieldShift name. (Repo hygiene note for Rakat, not a site item.) |
| F7 | No README.md in either flagship repo | GH `lupus-cortex-project`, `AgriFusionBD` | Case-study pages cannot cite a repo README; Lupus README renders LICENSE text only. | Ground case studies from live sites + content.json + code structure (§1.§4). Do not claim a README exists. |
| F8 | LinkedIn slug mismatch | `cj: profile.linkedin` = `/in/rakatashraf1` vs GitHub profile link `/in/rakat-ashraf` | Two different slugs in circulation. | Verify canonical slug before publishing; publish one only. `/in/rakatashraf1` resolves (title confirms name + Inception Games). |
| F9 | Gemini certs: no dates, no verify URLs | `cj: certifications` (3× Gemini) | Cannot show date or verification link. | Present dateless/linkless, or obtain proof. Do not invent dates. |
| F10 | Hult progression dates missing | `cj: experiences.exp-hult` | Timeline needs dates; only the 2026–27 term is dated. | Show term + progression undated, or get step dates from Rakat. |
| F11 | Inception: no dates at all | `cj: experiences.exp-inception` | Timeline entry undated; "Partnership Development" skill must not imply a partnership exists. | Show dateless (or get dates); describe the concrete artifact (talent plan, Nov 2026) only. |
| F12 | Game copy in content.json | `cj: dialogues`, `cj: announcements`, `cj: site.character` | "Welcome to MY WORLD", "this room", character turnaround description — all retired-game copy. | **Drop entirely.** Do not carry any of it into the new site. |
| F13 | Referee contact details | `cj: references` (Kazi / Momenul / Samran) | Personal emails + phone numbers; CV-only. | **Never publish on the site.** Names/roles may appear on the downloadable CV only. |
| F14 | Phone on public site? | `cj: profile.phone` +880 18560-66755 | Publicly listing a personal phone is a privacy call, not a content fact. | Recommend email + LinkedIn only; Rakat decides. |
| F15 | "30 indicators" vs live "11 indices" | `cj: projects.proj-lupus.methodology` vs LIVE `lupuscortexdata.tech` | 30 indicators (dataset/model scope, 2015–2025) vs 11 live indices (9 domain + HWI) — different scopes, easily misread as a contradiction. | Reconcile with Rakat: describe 30 indicators as the modelling dataset and 11 indices as the live platform's served set; never present both bare. |
| F16 | AgriFusion "RF next-NDVI on holdout" | `cj: projects.proj-agrifusion.methodology` | Correct but thin — no metric may be added (rule 3). | Describe method + scope + the live site's own no-guarantee disclaimer; no performance numbers. |
| F17 | Insights/testimonials empty | `cj: publications`, `cj: testimonials` = `[]` | No verified public writing or recommendations supplied. | Build the system; omit empty listings (§1.§10). |
| F18 | Thesis dating | `cj: education.edu-bauet-bsc` | "Final semester", end Jun 2027, thesis in progress. | Always "in progress / expected Jun 2027" framing; never "completed". |
| F19 | ManyDial date display | `cj: experiences.exp-manydial` | March testing vs official 1 Apr – 31 Jul 2026; BCV prints Mar–Jul 2026. | Timeline prints "Mar 2026 – Jul 2026" (BCV). Detail can note testing Mar, official Apr–Jul. |
| F20 | Futuregen Best Employee dateless | `cj: achievements.ach-futuregen-best` | Date not supplied. | Show dateless, or get the date from Rakat. |

**Nothing in content.json claims Dhulikona founder or ManyDial API authorship** — both notes already carry the correct guardrails. The live violations to fix are F5 (stale Hallmate repo field) and the F1–F3 numbers question, plus F12/F13 (game copy + referee contacts must not migrate).

---

## 3. Kage / Vanta Rift — component adaptation plan

Method note: `threeui.com` pages are JS-rendered; text fetch returned only short descriptions ("Loading ThreeUI…"). Detail below is grounded in the search-indexed component pages, the Kage build-prompt record, and the Vanta Rift page-text snapshot — the build team should inspect the live pages in a real browser before adapting (browser task, parent to arrange).

### 3.1 Kage — what it is
- A five-chapter night walk through a fictional Kyoto mountain temple: Mountain Gate → Tranquil Garden → Craftsmanship → Afterglow → Manifesto. Single-page cinematic WebGL experience; "an editorial art book moving through a live 3D world, not a conventional product landing page."
- Fixed full-viewport Three.js canvas as the environmental layer; temple, torii, stairs, lanterns, moon, terrain, trees, fog, rain, drifting leaves, embers built procedurally. **One continuous scroll-driven camera path** — each section a new composed shot, not a hard scene replacement.
- Restrained bloom, film grain, vignette, depth haze, warm shoji light, cold moonlight, large vermilion moon. Palette: near-black, blue-charcoal, warm amber, bone white, vermilion.
- Working anchor navigation, mobile navigation, responsive layouts, semantic landmarks, accessible labels; custom cursor for fine pointers only.
- ThreeUI facts: full HTML + DOM/CSS + Three.js runtime; 15 images / 3.4 MB; heading font Onest (default), heading 46 / body 17, heading weight 400, body 300, tracking −0.012; controls: headingFont, bodyFont, headingWeight, bodyWeight, primaryColor, headingSize, bodySize, headingLetterSpacing. Standalone open-source repo: `MengTo/kage`.

### 3.2 Vanta Rift — what it is
- "A space expedition landing page with gameplay tabs, world sections and an interactive shuttle panel." Creator: Aksonvady Phomhome; source: Aura (https://vanta-rift.aura.build/).
- **Gameplay Tabs section:** three gameplay tabs with authored imagery, keyboard navigation, responsive layout (2 images / 636 KB; 12 KB page + code).
- **Expedition Button:** compact button with a rolling label + arrow (3 KB, 0 images).
- Copy snapshot (to be avoided, not reused): "Cross the Unknown", "The universe broke. *We kept going.*", "A thousand years ago, the Rift silenced the stars…", Wayfinders, "Your crew. Your consequences.", "Follow the signal. *Or become one.*", "Proof of *the impossible.*", "Answer *the unknown.*"

### 3.3 What to take (principles + mechanics only)

| Reference element | Portfolio adaptation |
|---|---|
| Kage: scroll-driven continuous camera path, one composed shot per section | The Intelligence Nexus: a fixed-canvas 3D sculpture whose camera glides between four composed shots as the visitor scrolls pillars/sections — no hard scene cuts |
| Kage: fixed full-viewport canvas as environmental layer | Same architecture: WebGL canvas behind DOM content; content stays semantic HTML (accessible, SEO-readable) |
| Kage: chapter pacing (hero → threshold → gardens → craft → afterlight → closing) | Pacing model for the 11 sections: hero → introduction → capabilities → projects → experience → skills → research → vision → achievements → insights → contact; each a distinct "shot" with breathing room |
| Kage: editorial typography (large display heading, light body, tight tracking) | Display + body + mono-label type system within the brief's 2-fonts + mono rule; large editorial headlines, generous leading |
| Kage: restrained bloom / grain / vignette / depth haze; near-black palette | Atmosphere treatment for the Nexus canvas, mapped onto the brief palette (#090C10 / #171D25 bg, #F2F0E9 text, #A2ABB7 muted, #67CFCA accent) — restrained, never fogging legibility |
| Kage: anchor nav, mobile nav, semantic landmarks, accessible labels | Nav + landmarks + reduced-motion support (brief QA §36–37) |
| Vanta Rift: 3 gameplay tabs, keyboard-navigable, responsive | **Services §3:** four pillar tabs (Product & Strategy / Business & Leadership / Data & AI / Technology & Innovation), keyboard-navigable, each tab a full panel with verified content; reuse the pattern for case-study sub-tabs |
| Vanta Rift: numbered world sections (01/02/03) + coordinate-style metadata labels | Info-panel pattern: numbered section markers + factual metadata chips (e.g. "Rajshahi · 100 km² · 2020–2026", "30 indicators · 2015–2025") — real data as labels, never decoration |
| Vanta Rift: interactive shuttle panel | Interactive Nexus panel: clicking a pillar form highlights its content + routes to the matching tab/section |
| Vanta Rift: expedition button (rolling label + arrow) | Hero + section CTA micro-interaction: rolling label + arrow on "Explore Work" / "Let's Collaborate" / "Download CV" — same motion language, own copy |
| Vanta Rift: "world sections" with personnel/field-recordings archives | Case-study page structure: problem → method → evidence → results → live/repo links, with an evidence/provenance strip (Lupus "evidence-first" language is Rakat's own) |

### 3.4 What NOT to retain
- **Kage:** temple / torii / Kyoto / Japanese theming; vermilion moon; rain, leaves, embers; "Kage" name; five-chapter temple narrative; manifesto-footer copy; AI-generated temple imagery. Nothing Japanese, nothing temple, nothing mystical.
- **Vanta Rift:** space / mission / expedition narrative; Wayfinder / crew / rift / signal copy; "Cross the Unknown" and all quoted headlines above; starship/shuttle imagery; any game framing (no "gameplay", no "missions", no player language). The portfolio is a professional consultancy/product-leader brand, not a game.
- **Both:** original copy, original branding, original imagery, original narratives. Take structure, motion, pacing, and interaction patterns only. Do not paste either landing page in as a template — the Nexus and the content are original.

---

## 4. ThreeUI Community vs Pro — findings

**Repo:** https://github.com/MengTo/threeui — public, MIT, created 2026-08-21, 7,617 stars / 703 forks, 22 commits (checked 2026-12-05; HEAD `68802d5`).

**What the README says (current):**
- "The open-source, login-free edition of ThreeUI. It uses the same application shell, layout, navigation, browse grid, search, themes, responsive behavior, component pages, live renderers, controls, variant picker, and source tabs as the main project."
- **"The catalog is the only product-level difference: Pro and Beta components are removed. Every Community component keeps all of its free variants and controls."**
- Included: **50 Community parent components, 111 Community routes, 141 free variant records + 23 singletons (164 browse results)**, complete Community implementation source + required assets. "No authentication, account state, checkout runtime, Pro implementation, or Beta implementation." `Get Pro` links to https://threeui.com/pricing.
- Install: `npm install @designcodeio/threeui`, then e.g. `import { KageLandingPage } from "@designcodeio/threeui"; import "@designcodeio/threeui/style.css";` (subpath imports available for a smaller graph, e.g. `@designcodeio/threeui/components/AtTheHorizon`). Components rendering full HTML documents expect runtime files at the same root-relative URLs as the preview — copy needed files from `node_modules/@designcodeio/threeui/lib-dist/assets/` into the app's `public/` directory, or override `sourceUrl` / `assetBaseUrl` props where available.
- **Pro source access:** "Pro implementation source is deliberately not published to npm. Active ThreeUI Pro members authenticate through the browser and download an entitled source bundle with the public CLI: `npx @designcodeio/threeui-cli add cross-beam`. The CLI uses OAuth with PKCE, stores its refreshable session with owner-only permissions, checks the account entitlement on every server request, and refuses to overwrite changed project files unless `--force` is supplied."
- **License:** application code, Community component code, and ThreeUI-authored Community imagery are MIT; bundled open fonts SIL OFL 1.1; bundled Three.js runtime MIT; remote catalog thumbnails/previews from threeui.com are NOT redistributed by the repo. Check `ASSET-LICENSES.md`, `FONT-LICENSES.md`, `THIRD_PARTY_NOTICES.md` before reusing images/fonts.
- Sync process: the public repo is refreshed from a separately held main-project snapshot with a fail-closed sync that filters Pro and Beta before generating the public import graph; report at `public/community-sync-report.json`.

**Component status for this project:**
- **`kage-landing-page` — CONFIRMED Community.** Listed in the public `community-sync-report.json` (generated 2026-08-31, source commit `6b65f2d`) with controls headingFont/bodyFont/weights/primaryColor/sizes/letterSpacing. That snapshot also records 108 Pro parents + 23 Beta parents excluded — i.e. the filter is real and Kage passed it.
- **Vanta Rift landing page / gameplay tabs / expedition button — ALMOST CERTAINLY Community, must be confirmed at install time.** They are NOT in the 2026-08-31 sync snapshot (they were added Nov 2026 — the Nov 2026 browse page lists them), but their threeui.com pages show the standard public-npm install pattern (`npm install @designcodeio/threeui` + import from the package) and carry **no PRO badge**, while sibling components on the same browse pages ARE explicitly tagged PRO ("AZURA · Journey Button PRO", "VANTA · Explore Button PRO", "VANTA · Motorcycle PRO"). Caveat: the checked-in sync report is stale (43 parents at 2026-08-31 vs 50 in the current README), so the build team must verify at install: the export must exist in `@designcodeio/threeui`. **If any install step asks for login, OAuth, or an entitlement, stop — that component is Pro. Never bypass, never purchase.**
- **Hard line:** no Pro source, no CLI entitlement workaround, no purchases, no copying Pro-only components from the live site's previews. If a needed piece turns out to be Pro, rebuild the pattern from scratch (the patterns in §3.3 are all implementable without Pro source).

---

## 5. Profile-access notes (public only; no login, no credentials, no scraping)

- **GitHub — https://github.com/rakatashraf — REACHABLE, public.** Name "Rakat Bin Ashraf", bio "🎯 Focusing". Public links on profile: facebook `rakat.ashraf.3`, linkedin `in/rakat-ashraf` (≠ content.json slug — see F8), twitter `@rakat_ashraf` (not checked; out of brief scope). Achievements: Pull Shark, YOLO. Repos listed (highlights):
  - `portfolio` (JavaScript, updated 5 Dec 2026) — the live site repo.
  - `AgriFusionBD` (TypeScript, 13 Nov 2026) — flagship.
  - `lupus-cortex-project` (JavaScript, MIT, 8 Nov 2026) — flagship.
  - `parlour-booking-management` (Java, MIT, 28 Nov 2026) — see below.
  - `earthdata-downloader` (TypeScript, 26 Sep 2026) — NASA data-pipeline tooling.
  - `lupuscortex` (JS, MIT, 14 Oct 2026) and `agri-fusion-bd` (Svelte, MIT, 3 Oct 2026) — **superseded duplicates; never link.**
  - `lupus-cortexdata` (TypeScript, 11 Oct 2026); `Urban-Planning--Lupus-Cortex` (Oct 2025, MIT); `Departmental-Portfolio-` (Firebase, Oct 2025); `HallMate` (Java, 19 May 2025); utilities `birthday`, `Excel-file-number-cleaner`, `valentine`.
- **Additional repo worth showcasing (with Rakat's OK, as a secondary project, NOT a flagship): `parlour-booking-management`.** README-verified: "Development preview… native Android Java/XML with MVVM, Spring Boot REST API, MySQL, Firebase FCM/Storage and SSLCommerz adapters"; 15 commits, 3 releases; "build-verified development implementation, **not yet a launched commercial product**"; CI-verified, security/quality audit 2026-10-17 fixed all critical/high defects; production IAM/credentials/hosting still pending. Showcase ONLY with that exact framing — never as a launched product or a client engagement.
- **Supporting, not showcase:** `earthdata-downloader` — cite inside the Lupus/AgriFusion case studies as pipeline tooling, not as a standalone project.
- **Do NOT showcase:** `birthday`, `valentine`, `Excel-file-number-cleaner` (trivial utilities); superseded `lupuscortex` / `agri-fusion-bd`; `Departmental-Portfolio-` (coursework-scale; only if Rakat asks).
- **LinkedIn — https://www.linkedin.com/in/rakatashraf1 — URL resolves, content NOT accessible.** Logged-out fetch returns only a generic feed (unrelated posts, Bengali UI); the page title confirms the name and an Inception Games association, but headline, experience, education, and posts are login-gated. **No login attempted, none to be attempted.** Fall back to CV/content.json evidence. No LinkedIn fact beyond the URL itself is used in this report.
- **Facebook — https://www.facebook.com/rakat.ashraf.3 — profile exists, almost no public data.** Account type "professional", 118 followers; no bio, posts, or details accessible via public fetch. No login/scraping. Usable only as a contact link if Rakat wants it.
- **Live sites verified 2026-12-05:** `lupuscortexdata.tech` live (see §1.§4); `rakatashraf.github.io/AgriFusionBD/` live (see §1.§4). `lupus-cortex.vercel.app` = 402, `…/agri-fusion-bd/` = 404 — never link.

---

## 6. Four-pillar mapping (verified support only)

| Pillar | Supporting experience | Supporting projects / proof |
|---|---|---|
| **Product & Strategy** | Product Designer Intern, Nuralis AI (Nov 2024–Jan 2025); Business Development Manager Intern, ManyDial (Mar–Jul 2026); Intro to Software Product Management, Univ. of Alberta / Coursera (26 Feb 2025, verify G6KFWOFPCBV8) | Lupus Cortex + AgriFusion BD as products (problem → method → evidence → live); product-innovation research interest; coursework: Information System Design, Software Development Project |
| **Business & Leadership** | Managing Director, Dhulikona (Mar 2024–Jan 2025); Chief of Operations, Hult Prize at BAUET (2026–27; rose EO → Deputy Head → Head of Startup Coordination → COO); Advisor, Bangladesh Brain Bee (May 2026–; ~500 participants); Campus Ambassador, Inception Games (talent plan, Nov 2026); Asst. Director of Graphics, Futuregen (Dec 2021–Dec 2022; Best Employee) | Hult 2024 2nd runner-up + 2025 1st runner-up (team); sponsorship outreach, judge engagement, stakeholder management (skills); Business Strategy / Startup Operations / Team Leadership (skills) |
| **Data & AI** | ManyDial (Odoo CRM + API workflows); Mastering Data Analysis in Excel, Duke / Coursera (23 Mar 2025, verify WV5WM1X11AGZ) | **Lupus Cortex** (NASA EO, 30 indicators, 2015–2025; RAG; 3D City Builder; Tech Fair 2025 2nd runner-up); **AgriFusion BD** (HLS+SMAP, Rajshahi 100 km², 2020–2026; RF next-NDVI on holdout); thesis "Intrusion Detection System in Smart Home" (in progress); skin-cancer review manuscript (first author, 114 papers, 39 refs); ML stack: scikit-learn, pandas, TensorFlow, MATLAB; `earthdata-downloader` pipeline tooling |
| **Technology & Innovation** | Agile with Atlassian Jira, Atlassian / Coursera (3 Apr 2025, verify RVZ60649PHZY); Gemini Certified Student / Educator / Faculty (Google) | FastAPI, REST API, Backend Development, API Integration; Android/Java (Hallmate; Parlour Booking & Management — secondary); Git/GitHub; geospatial + NASA data stack; NASA Space Apps 2024 2nd runner-up Khulna → global round (Demeters Crew, Team Lead) |

**Cross-cutting:** BSc CSE, BAUET (Jun 2023–Jun 2027, final semester); coursework incl. HCI, Computer & Cybersecurity, Software Engineering; research interests (§1.§7); design tooling (Figma Intermediate, Canva, Illustrator).

---

## 7. Open questions for Rakat (build team — do not guess)

1. F1–F3: keep or drop "BDT 150,000 sales", "+20% engagement" (Dhulikona), "+15% engagement" (Futuregen)? Default is drop.
2. §8 vision/mission/goals: supply text, or omit the section until supplied?
3. Gemini certs: dates / verification links available?
4. Hult step dates + Inception dates for the timeline; Futuregen Best Employee date?
5. F15: Lupus "30 indicators" (dataset) vs live "11 indices" — confirm the framing.
6. Phone on the public site — yes or no? (Recommend no; email + LinkedIn only.)
7. Canonical LinkedIn slug: `/in/rakatashraf1` or `/in/rakat-ashraf`?
8. Parlour Booking & Management as a 4th (secondary) project — yes or no?
9. Which real photo for §2, and is the CV download the Bible PDF (md5 `7ee7adcf`)?
10. Insights (§10): any verified public writing to seed, or launch with the system empty?

---

*End of Phase 1 research. Next: build team uses this document + BRIEF.md as the content/design authority. Nothing here authorizes a build, push, or merge.*
