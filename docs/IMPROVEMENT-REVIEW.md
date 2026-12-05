# Professional portfolio — follow-up improvement

Source audit at main c9535c01ba902b12b7afc5d1c268099c9aa2dbbd. Live URL was unavailable to this session, so no new visual browser testing is claimed.

Changes: keyboard-accessible hero Nexus selection, evidence-led hero links, project illustrations integrated into cards and case studies, on-demand real Three.js conceptual models with native controls, service problem/approach/deliverables and inquiry prefill, skill-to-project and role matching, professional direction, clearer visitor-facing copy, client-side route metadata, and a branch-only build workflow.

The proposed professional direction and potential deliverables are positioning suggestions, not accomplished work or confirmed client engagements. 3D illustrations are schematic, not real research data or verified product screenshots.

Remaining: actual project screenshots and certificate files, original articles, production contact backend and authenticated content management. Do not fabricate these or expose archived private data. Route-specific social previews require prerendering. Browser visual/keyboard/mobile regression testing, real-device performance and deployment remain required before merge.

Build workflow writes generated output only to the dedicated improvement branch; main remains untouched.

## Follow-up
The previous CI build compiled successfully but static validation failed because photo, CV and fonts existed only at the deployment root, not Vite public. Existing binary blobs are now reused in app/public. Added HTTP 200 route entry pages, real Chromium regression workflow, verified repository evidence links, a public article/credential manifest and optional contact Edge Function integration. The old Supabase configuration was empty; deployment and owner authorization of a backend remain prerequisites. No original posts or certificates are fabricated. GitHub-authenticated editing is available through the repository; a separate CMS is not claimed.