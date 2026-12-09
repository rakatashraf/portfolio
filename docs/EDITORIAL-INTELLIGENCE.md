# Editorial Intelligence — portfolio product brief
## Objective
Recruiters must understand Rakat's product/technology positioning, find CV and contact, and reach credible project evidence without scrolling through a résumé. Secondary audiences: collaborators, technical reviewers, research peers. Do not claim seniority, invented metrics, client outcomes or personality traits. Facebook and LinkedIn supplied URLs were inaccessible to the audit; positioning derives from owner-verified content and project records, not inferred personal traits.
## Findings and changes
- Homepage previously led with a generic title and long summary before work; lead with a short value proposition and selected work, then overview, capabilities and supporting evidence. Keep complete experience, skills, education, recognition and research.
- Consistent image-first, text-second work cards; remove alternating reading order, preserve original screenshots with contain rather than destructive crop. Keep real product status and role. No fabricated KPIs. Next: add verified decision/trade-off narratives and user validation if provided.
- Dedicated capability photos remain separate from case studies. Avoid further stock decoration; use existing real portrait and project screenshots.
- Unified brand palette and button hierarchy, accessible focus styling, predictable navigation, restrained elevation, mobile layouts and reduced-motion support. Keep explicit pause motion controls.
- Studio: coherent light workspace, clear active navigation, visible dirty status and link to published site; disable publish when no changes; preserve GitHub owner auth, commit conflict protection, existing content, media, backups, messages and no database.
- Fix poor no-JS contrast and remove eager Three preload from public entry HTML (existing JS imports may still require Three; measure rather than assume).
## Color / typography
| Token | Hex | Use |
|---|---|---|
| Canvas | #FAF9F6 | public warm paper |
| Surface | #FFFFFF | cards and forms |
| Section | #F0F1ED | secondary grouping |
| Ink | #182722 | headings |
| Secondary | #364943 | text |
| Muted | #53635D | metadata |
| Teal | #236458 | action, links |
| Teal deep | #194B42 | hover |
| Hero | #14241F | cinematic stage |
| Hero accent | #B9E6D6 | CTA and accent |
| Border | #D7DCD6 | grouping; forms #A9B8B0 |
| Warning | #67470C on #FFF4DE | unpublished draft |
| Error | #A12C28 | error text |
Typography: self-hosted [Manrope](https://fonts.google.com/specimen/Manrope), [Space Grotesk](https://fonts.google.com/specimen/Space+Grotesk), [IBM Plex Mono](https://fonts.google.com/specimen/IBM+Plex+Mono), SIL OFL. Use Space Grotesk for headings, Manrope for text, mono sparingly for metadata. Spacing 4/8/12/16/24/32/48/80px; cards 12–16px, controls 8px, glass CTA pill. 44px touch targets. Keep semantic heading order and normal DOM reading order.
## Reference mapping
- [Vanta Rift](https://threeui.com/landing-pages/vanta-rift-landing-page): capability tabs, project-evidence split, action sheen. Preserve existing accessible keyboard tabs.
- [Kage](https://threeui.com/landing-pages/kage-landing-page): camera-spline chapter experience with scroll-to-chapter progress and keyboard-accessible chapter buttons, opt-in inside capabilities, not mandatory scroll; retain sourced Kenney assets and reduced-motion fallback.
- [Sylva](https://threeui.com/hero/sylva): existing sourced botanical scene in research with pause controls, iframe only when in view and enabled.
- [Constellation Field](https://threeui.com/backgrounds/constellation-field): existing lightweight canvas in hero/contact; dim for readable content, pause/offscreen/reduced motion.
- [Glass AI Button](https://threeui.com/buttons/glass-ai-button): tactile glass rim, subtle sheen/press on primary hero and contact CTA, no misleading AI branding.
These are adapted interaction patterns, not pixel-perfect clones; reference interactive previews could not be rendered in this audit. Existing MIT source notice retained.
## Benchmarks
- [Adham Dannaway](https://www.adhamdannaway.com/): clear design/development identity and immediate work; avoid generic multi-role headline.
- [Simon Pan](https://simonpan.com/): detailed case study role, research, decisions and outcomes; reference via [Adobe's portfolio review](https://blog.adobe.com/en/publish/2017/07/31/10-inspiring-ux-portfolios). Direct site inaccessible.
- [Work & Co](https://work.co/): concrete projects and outcomes before broad service catalogue.
- [Instrument](https://www.instrument.com/): work taxonomy and focus across disciplines, not a client roster we can claim.
- [Linear](https://linear.app/): clear product proposition and functional workspace hierarchy; translate to Studio, not clone.
## Assets (all retained and locally hosted)
- Portrait / CV: owner's repository; project covers and galleries: project evidence; see [asset manifest](ASSET-MANIFEST.md).
- Product photo: https://www.pexels.com/photo/person-writing-on-white-paper-3471423/
- Business photo: https://www.pexels.com/photo/business-partners-having-a-meeting-at-the-office-7433848/
- Data photo: https://www.pexels.com/photo/crop-analyst-typing-on-laptop-while-working-with-graphs-4405367/
- Technology photo: https://www.pexels.com/photo/programming-code-on-laptop-screen-6424590/
- [Pexels license](https://www.pexels.com/license/): illustrative only, no implied endorsement.
- [Kenney commercial city kit](https://kenney.nl/assets/city-kit-commercial), [furniture](https://kenney.nl/assets/furniture-kit), [nature](https://kenney.nl/assets/nature-kit), [CC0](https://creativecommons.org/publicdomain/zero/1.0/). Local model list in app/public/assets/models/SOURCES.md.
- ThreeUI community scene: threeui/LICENSE.txt (MIT); preserve attribution. No new downloaded assets needed for this evidence-first direction.
- Optional future icon library: [Lucide](https://lucide.dev/icons/) ([license](https://lucide.dev/license)); no new runtime dependency introduced.
## Acceptance / verification
- Check 320, 375, 768, 1024, 1366, 1920px, keyboard tab order, nav current state, focus, form errors, dialogs, no horizontal overflow, mobile controls and all project/media links.
- Target WCAG 2.2 AA (normal text >=4.5:1; large >=3:1; UI >=3:1) https://www.w3.org/WAI/WCAG22/quickref/ ; not a compliance certification.
- Target LCP <=2.5s, INP <=200ms, CLS <=0.1 at 75th percentile: https://web.dev/articles/vitals. No measured values asserted.
- Confirm all four distinct capability photos decode, no optional project illustrations, Kage/Sylva opt-in and pause, Constellation pause, glass CTA, Studio sign-in with mocked GitHub, draft indicator, publishing conflict, media and backup.
- This change includes source and matching targeted deployed bundle edits because the connector environment cannot run npm or load GitHub Pages. Build/lint/Playwright/live deployment require independent execution; existing smoke test remains in repo. No claim of live visual QA. Next build should regenerate bundles from source; use existing Vite pipeline.

The Kage-inspired chapter stage now updates the camera and selected chapter from scroll position, with direct chapter navigation and compact reduced-motion fallback. The browser smoke test now checks DOM order, palette and draft controls. The emitted JS passed a syntax-only V8 parse with static import/export declarations stripped; full build/browser tests are still pending.

Navigation now prioritizes Work before About. Calculated WCAG contrast ratios: ink/canvas 14.75:1, muted/canvas 6.02:1, teal/canvas 6.57:1, white/teal 6.92:1, mint/dark 11.79:1, warning text/background 7.75:1. These are token calculations, not an end-to-end accessibility audit.
