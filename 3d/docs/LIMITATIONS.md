# Limitations — 3D immersive portfolio (branch `feature/immersive-3d-portfolio`)

Read this before judging the 3D experience against the reference images.

## Honest limitation: no true image-to-3D reconstruction

There is **no true image-to-3D reconstruction** in this build. No Blender is
installed on the build machine, and no image-to-3D reconstruction service was
available. The avatar and the room are **procedural Three.js models built in
code** from the two Gemini reference images:

- **Avatar:** a stylized, semi-realistic, pivot-jointed figure with the correct
  outfit (charcoal zip-up hoodie, dark gray tee, olive cargo trousers with
  thigh pockets, gray sneakers), swept-up dark hair, trimmed beard and
  moustache, and warm skin tone. It is **not** a photorealistic scan or a
  reconstruction of Rakat's face or body, and it is never presented as one —
  on the site itself: *"Stylized 3D avatar inspired by my reference — not a
  photorealistic scan."*
- **Room:** a procedural reconstruction of the reference room's layout,
  furniture, lighting and branding (bed, desk + dual monitors, bookshelves,
  "Build. Innovate. Lead." sign, "Rakat Ashraf" banner, Goals whiteboard,
  beanbags, rug, rocket, plants). Dimensions and small details are
  approximated from the isometric reference views, not measured from a 3D scan.

## What is verified vs. approximated

- **Verified (from `content.json` only):** all experience roles, projects,
  achievements, certifications, skills, education, contact links, and the
  three Goals-whiteboard goals. Nothing was invented for these.
- **Approximated:** room dimensions, furniture proportions, poster artwork,
  book titles, monitor screen contents (stylized dashboards), plant and
  rocket details, and the avatar's facial features.
- **Deliberately excluded:** "DU IBA MBA" and other whiteboard text visible in
  the reference image — unverified, so not shown. Any logo visible in the
  reference image was only used if it matches a verified affiliation (BAUET,
  NASA Space Apps, Inception Games).

## Known technical limits

- Vanilla Three.js (vendored `3d/vendor/three.module.js`, pinned `three@0.160.0`), no build step; the 3D
  experience has no CDN dependency and loads fully offline (vendored 2026-12-04 after the VM proxy blocked headless-Chromium CDN access).
  Without WebGL it falls back to the Quick Portfolio (the existing `index.html`).
- No voice narration recordings exist; narration is text dialogue only, with an
  optional WebAudio chime (off by default). No voice cloning is used.
- No real 3D model files (GLB/GLTF) are shipped — everything is generated in
  code at runtime, which keeps the branch at $0 and dependency-free but caps
  visual fidelity at stylized/semi-realistic.
- Performance targets (~60 FPS desktop, ~30 FPS mobile) are targets, not
  guarantees; quality settings (Auto/Low/Medium/High) let visitors trade
  fidelity for speed.

## If this is ever revisited

With Blender (or a licensed image-to-3D service) available, the avatar and
room could be rebuilt as true modelled assets and dropped into the same
`room.js` / `avatar.js` interfaces — the tour, dialogue, zones and HUD would
not need to change.
