# Rakat Bin Ashraf — professional portfolio v2
React, TypeScript, Vite, GitHub Pages. Light editorial, evidence-led public site. Optional sourced 3D on case-study pages. No database.

## Develop
cd app; npm ci; node scripts/seed-content.mjs; npm run build

The public site loads root portfolio-data.json; content.ts is validated emergency fallback only. The seed script populates an empty manifest once. Routine updates are through /portfolio/studio/ (fine-grained GitHub owner token with Contents read/write) and commit the manifest to the deployment branch. Private drafts are downloaded locally; never commit secrets or unpublished material. Public commits and media are visible in Git history.

Build artifacts are copied to the branch root. Dedicated redesign/portfolio-professional-v2 preview workflow runs validation and syncs generated output only to that branch. Do not merge without approval.

See docs/PROFESSIONAL-V2.md and docs/CONTENT-OPERATIONS.md.