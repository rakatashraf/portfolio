// avatar.js — procedural stylized avatar for Rakat Ashraf's immersive 3D portfolio.
//
// HONEST LIMITATION: this avatar is built entirely in code from a reference
// image (a Gemini-generated character turnaround). It is a PROCEDURAL,
// stylized figure — NOT a photorealistic scan or reconstruction of the real
// person. No photo texture is used; the face is deliberately simple.
//
// Contract: 3d/CONTRACT.md — export createAvatar() -> { group, height,
// setState, update, walkTo, faceTo, pointAt, sitAt, stand, isWalking,
// position }. Group origin at the feet; faces +Z at rotation.y = 0.
// Total height 1.75 m. Vanilla Three.js ES module, no other imports.

import * as THREE from 'three';

// ---- Palette (from CONTRACT.md) -------------------------------------------
const COL = {
  hoodie: 0x2e3138, // charcoal zip-up hoodie
  tee: 0x4a4d52,    // dark gray T-shirt
  cargo: 0x6b6b4a,  // olive cargo trousers
  shoe: 0x8a8d91,   // gray sneakers
  sole: 0xe8e8e8,   // light soles
  skin: 0xd89b6b,   // warm medium-brown skin
  hair: 0x1a1a1a,   // dark hair / beard
  zip: 0xb9bcc2,    // zip teeth + drawstring tips
  dark: 0x111111,   // eyes
};

const HEIGHT = 1.75;
const HIP_Y = 0.95;        // standing hip-pivot height
const WALK_ARRIVE = 0.05;  // walkTo stops within this distance (m)
const POINT_HOLD = 2.5;    // seconds the point pose is held

const STATES = ['idle', 'walk', 'wave', 'point', 'talk', 'sit', 'turn'];

// Shortest signed angular difference, wrapped to [-PI, PI].
function angleDiff(a, b) {
  let d = (a - b) % (Math.PI * 2);
  if (d > Math.PI) d -= Math.PI * 2;
  if (d < -Math.PI) d += Math.PI * 2;
  return d;
}

// Frame-rate-independent approach: cur moves toward target, ~k per second.
function approach(cur, target, k, dt) {
  return cur + (target - cur) * (1 - Math.exp(-k * dt));
}

export function createAvatar() {
  // ---- Shared materials / geometries (kept small, reused) -----------------
  const mat = {
    hoodie: new THREE.MeshStandardMaterial({ color: COL.hoodie, roughness: 0.92 }),
    tee: new THREE.MeshStandardMaterial({ color: COL.tee, roughness: 0.95 }),
    cargo: new THREE.MeshStandardMaterial({ color: COL.cargo, roughness: 0.95 }),
    shoe: new THREE.MeshStandardMaterial({ color: COL.shoe, roughness: 0.7 }),
    sole: new THREE.MeshStandardMaterial({ color: COL.sole, roughness: 0.6 }),
    skin: new THREE.MeshStandardMaterial({ color: COL.skin, roughness: 0.65 }),
    hair: new THREE.MeshStandardMaterial({ color: COL.hair, roughness: 0.85 }),
    zip: new THREE.MeshStandardMaterial({ color: COL.zip, roughness: 0.4, metalness: 0.4 }),
    dark: new THREE.MeshStandardMaterial({ color: COL.dark, roughness: 0.5 }),
  };

  const geo = {
    upperArm: new THREE.CylinderGeometry(0.05, 0.045, 0.27, 10),
    forearm: new THREE.CylinderGeometry(0.042, 0.038, 0.25, 10),
    hand: new THREE.BoxGeometry(0.07, 0.11, 0.035),
    thigh: new THREE.CylinderGeometry(0.085, 0.07, 0.43, 10),
    shin: new THREE.CylinderGeometry(0.065, 0.055, 0.42, 10),
    cargoPocket: new THREE.BoxGeometry(0.03, 0.13, 0.11),
    shoe: new THREE.BoxGeometry(0.11, 0.07, 0.27),
    sole: new THREE.BoxGeometry(0.12, 0.03, 0.29),
    brow: new THREE.BoxGeometry(0.038, 0.009, 0.012),
    eye: new THREE.SphereGeometry(0.011, 8, 8),
  };

  const group = new THREE.Group();
  group.name = 'avatar';

  function mesh(g, m, x = 0, y = 0, z = 0, name = '') {
    const o = new THREE.Mesh(g, m);
    o.position.set(x, y, z);
    o.castShadow = true;
    if (name) o.name = name;
    return o;
  }

  // ---- Hips (root of the body; origin = hip pivots, y = HIP_Y) ------------
  const hips = new THREE.Group();
  hips.position.y = HIP_Y;
  hips.name = 'hips';
  group.add(hips);

  // Pelvis / seat of the hoodie.
  const pelvis = mesh(new THREE.BoxGeometry(0.38, 0.16, 0.23), mat.hoodie, 0, 0.0, 0, 'pelvis');
  hips.add(pelvis);

  // ---- Torso (hoodie) ------------------------------------------------------
  const torso = new THREE.Group();
  torso.position.y = 0.08; // just above the pelvis
  torso.name = 'torso';
  hips.add(torso);

  // Main hoodie body: 0.95 -> ~1.47.
  const hoodieBody = mesh(new THREE.BoxGeometry(0.42, 0.46, 0.24), mat.hoodie, 0, 0.23, 0, 'hoodieBody');
  torso.add(hoodieBody);
  // Dark-gray tee showing through the open zip.
  const tee = mesh(new THREE.BoxGeometry(0.16, 0.42, 0.012), mat.tee, 0, 0.24, 0.122, 'tee');
  torso.add(tee);
  // Zip teeth flanking the tee.
  torso.add(mesh(new THREE.BoxGeometry(0.012, 0.42, 0.008), mat.zip, -0.088, 0.24, 0.124, 'zipL'));
  torso.add(mesh(new THREE.BoxGeometry(0.012, 0.42, 0.008), mat.zip, 0.088, 0.24, 0.124, 'zipR'));
  // Kangaroo pocket, low on the front.
  torso.add(mesh(new THREE.BoxGeometry(0.30, 0.15, 0.03), mat.hoodie, 0, 0.06, 0.125, 'kangarooPocket'));
  // Hood bump resting at the back of the neck (visible from behind).
  const hood = mesh(new THREE.SphereGeometry(0.115, 12, 10), mat.hoodie, 0, 0.47, -0.10, 'hood');
  hood.scale.set(1.15, 0.75, 0.85);
  torso.add(hood);
  // Collar ring at the neck.
  const collar = mesh(new THREE.CylinderGeometry(0.095, 0.11, 0.05, 12), mat.hoodie, 0, 0.475, 0, 'collar');
  torso.add(collar);
  // Drawstrings hanging from the collar.
  const stringGeo = new THREE.CylinderGeometry(0.006, 0.006, 0.13, 6);
  torso.add(mesh(stringGeo, mat.zip, -0.06, 0.40, 0.125, 'drawstringL'));
  torso.add(mesh(stringGeo, mat.zip, 0.06, 0.40, 0.125, 'drawstringR'));

  // ---- Head ----------------------------------------------------------------
  const head = new THREE.Group();
  head.position.y = 0.60; // neck top, relative to torso group
  head.name = 'head';
  torso.add(head);

  // Neck.
  head.add(mesh(new THREE.CylinderGeometry(0.05, 0.055, 0.10, 10), mat.skin, 0, -0.03, 0, 'neck'));
  // Skull: slightly tall sphere, skin.
  const skull = mesh(new THREE.SphereGeometry(0.105, 18, 14), mat.skin, 0, 0.09, 0, 'skull');
  skull.scale.set(0.95, 1.12, 1.0);
  head.add(skull);
  // Hair: cap covering the top and back, short at the sides.
  const hairCap = mesh(new THREE.SphereGeometry(0.108, 18, 14), mat.hair, 0, 0.115, -0.015, 'hairCap');
  hairCap.scale.set(0.97, 0.85, 1.0);
  head.add(hairCap);
  // Swept-up quiff: volume on top, pushed up and slightly forward.
  const quiff = mesh(new THREE.SphereGeometry(0.085, 14, 10), mat.hair, 0, 0.20, 0.02, 'quiff');
  quiff.scale.set(1.0, 0.55, 1.05);
  quiff.rotation.x = -0.25;
  head.add(quiff);
  // Trimmed beard: a flattened half-torus hugging the jaw line.
  const beard = mesh(
    new THREE.TorusGeometry(0.082, 0.022, 8, 16, Math.PI),
    mat.hair, 0, 0.045, 0.012, 'beard',
  );
  beard.rotation.x = Math.PI / 2 - 0.35; // open side up, hugging the chin
  beard.rotation.z = Math.PI;            // arc across the front of the jaw
  head.add(beard);
  // Moustache: small dark bar on the upper lip.
  head.add(mesh(new THREE.BoxGeometry(0.055, 0.012, 0.014), mat.hair, 0, 0.045, 0.098, 'moustache'));
  // Straight eyebrows.
  const browL = mesh(geo.brow, mat.hair, -0.038, 0.125, 0.096, 'browL');
  const browR = mesh(geo.brow, mat.hair, 0.038, 0.125, 0.096, 'browR');
  head.add(browL, browR);
  // Eyes: small dark spheres (stylized, no texture).
  head.add(mesh(geo.eye, mat.dark, -0.038, 0.105, 0.092, 'eyeL'));
  head.add(mesh(geo.eye, mat.dark, 0.038, 0.105, 0.092, 'eyeR'));
  // Nose hint: tiny skin box on the face front.
  head.add(mesh(new THREE.BoxGeometry(0.022, 0.045, 0.025), mat.skin, 0, 0.075, 0.10, 'nose'));

  // ---- Arms (shoulder pivots -> upper arm -> forearm -> hand) --------------
  function buildArm(side) { // side: -1 left, +1 right
    const shoulder = new THREE.Group();
    shoulder.position.set(0.245 * side, 0.42, 0);
    shoulder.name = side < 0 ? 'shoulderL' : 'shoulderR';
    torso.add(shoulder);
    // Upper arm (hoodie sleeve), pivot at the shoulder, hangs down -Y.
    const upper = mesh(geo.upperArm, mat.hoodie, 0, -0.135, 0, side < 0 ? 'upperArmL' : 'upperArmR');
    shoulder.add(upper);
    // Elbow pivot at the end of the upper arm.
    const elbow = new THREE.Group();
    elbow.position.y = -0.27;
    elbow.name = side < 0 ? 'elbowL' : 'elbowR';
    shoulder.add(elbow);
    elbow.add(mesh(geo.forearm, mat.hoodie, 0, -0.125, 0, side < 0 ? 'forearmL' : 'forearmR'));
    // Hand (skin), just past the forearm.
    elbow.add(mesh(geo.hand, mat.skin, 0, -0.30, 0, side < 0 ? 'handL' : 'handR'));
    return { shoulder, elbow };
  }
  const armL = buildArm(-1);
  const armR = buildArm(1);

  // ---- Legs (hip pivots -> thigh -> shin -> sneaker) -----------------------
  function buildLeg(side) { // side: -1 left, +1 right
    const hip = new THREE.Group();
    hip.position.set(0.11 * side, -0.02, 0);
    hip.name = side < 0 ? 'hipL' : 'hipR';
    hips.add(hip);
    hip.add(mesh(geo.thigh, mat.cargo, 0, -0.215, 0, side < 0 ? 'thighL' : 'thighR'));
    // Cargo pocket on the OUTER thigh.
    hip.add(mesh(geo.cargoPocket, mat.cargo, 0.085 * side, -0.20, 0.01, side < 0 ? 'cargoPocketL' : 'cargoPocketR'));
    // Knee pivot at the end of the thigh.
    const knee = new THREE.Group();
    knee.position.y = -0.43;
    knee.name = side < 0 ? 'kneeL' : 'kneeR';
    hip.add(knee);
    knee.add(mesh(geo.shin, mat.cargo, 0, -0.21, 0, side < 0 ? 'shinL' : 'shinR'));
    // Sneaker: gray upper + light sole, toe forward (+Z).
    knee.add(mesh(geo.shoe, mat.shoe, 0, -0.44, 0.05, side < 0 ? 'shoeL' : 'shoeR'));
    knee.add(mesh(geo.sole, mat.sole, 0, -0.485, 0.05, side < 0 ? 'soleL' : 'soleR'));
    return { hip, knee };
  }
  const legL = buildLeg(-1);
  const legR = buildLeg(1);

  // ---- Animation state ------------------------------------------------------
  let state = 'idle';
  let time = 0;
  let walkPhase = 0;
  let targetYaw = 0;          // group.rotation.y lerps toward this
  let pointTimer = 0;
  let lookTimer = 2;          // idle head look-around timer
  let headYawTarget = 0;
  let sitToken = 0;           // invalidates a pending sitAt after stand()/re-sit
  let walkJob = null;         // { target: THREE.Vector3, speed, resolve }
  const turnWaiters = [];     // resolvers waiting for the yaw to settle

  // Current joint pose; every frame each value lerps toward its state target.
  const P = {
    shLx: 0, shLz: 0.08, shRx: 0, shRz: -0.08,
    elLx: -0.25, elRx: -0.25, elRz: 0,
    hipLx: 0, hipRx: 0, kneeLx: 0.05, kneeRx: 0.05,
    headX: 0, headY: 0, torsoX: 0, torsoZ: 0, torsoSY: 1, hipsY: HIP_Y,
  };

  function setState(name) {
    if (!STATES.includes(name)) return;
    state = name;
    if (name !== 'point') pointTimer = 0;
  }

  function finishWalk() {
    if (!walkJob) return;
    const job = walkJob;
    walkJob = null;
    setState('idle');
    job.resolve();
  }

  function cancelWalk() {
    // Resolve the previous walk cleanly so its Promise never hangs.
    if (!walkJob) return;
    const job = walkJob;
    walkJob = null;
    job.resolve();
  }

  function walkTo(target, speed = 1.4) {
    cancelWalk(); // a new walk replaces the old one
    return new Promise((resolve) => {
      const dest = new THREE.Vector3(target.x, 0, target.z);
      // Already there (or effectively there): resolve at once, no NaN direction.
      const dx0 = dest.x - group.position.x;
      const dz0 = dest.z - group.position.z;
      if (Math.hypot(dx0, dz0) <= WALK_ARRIVE) {
        setState('idle');
        resolve();
        return;
      }
      walkJob = { target: dest, speed: Math.max(0.1, speed), resolve };
      setState('walk');
    });
  }

  function faceTo(target) {
    const dx = target.x - group.position.x;
    const dz = target.z - group.position.z;
    if (Math.hypot(dx, dz) < 1e-6) return; // no direction: keep current facing
    targetYaw = Math.atan2(dx, dz);
  }

  function waitForTurn() {
    return new Promise((resolve) => {
      if (Math.abs(angleDiff(targetYaw, group.rotation.y)) < 0.03) {
        resolve();
        return;
      }
      turnWaiters.push(resolve);
    });
  }

  function pointAt(target) {
    faceTo(target);
    setState('point');
    pointTimer = POINT_HOLD;
  }

  async function sitAt(chairPos, chairRotY) {
    const token = ++sitToken;
    await walkTo(chairPos);
    if (token !== sitToken) return; // superseded by stand() / another sitAt
    targetYaw = chairRotY;
    await waitForTurn();
    if (token !== sitToken) return;
    setState('sit');
  }

  function stand() {
    sitToken++; // invalidate any pending sitAt
    cancelWalk(); // stop any in-progress walk to a chair
    setState('idle');
  }

  // ---- Per-frame pose targets ----------------------------------------------
  function computeTargets(t) {
    const T = {
      shLx: 0, shLz: 0.08, shRx: 0, shRz: -0.08,
      elLx: -0.25, elRx: -0.25, elRz: 0,
      hipLx: 0, hipRx: 0, kneeLx: 0.05, kneeRx: 0.05,
      headX: 0, headY: headYawTarget, torsoX: 0, torsoZ: 0, torsoSY: 1, hipsY: HIP_Y,
    };
    const s = Math.sin(walkPhase);

    if (state === 'idle' || state === 'turn') {
      // Breathing: torso scaleY +/-1.5%, gentle arm sway.
      T.torsoSY = 1 + Math.sin(t * 1.8) * 0.015;
      T.shLx = Math.sin(t * 1.8) * 0.04;
      T.shRx = Math.sin(t * 1.8 + 0.6) * 0.04;
      T.headX = Math.sin(t * 0.9) * 0.03;
    } else if (state === 'walk') {
      // Legs swing +/-0.55 rad, arms opposite +/-0.4 rad, slight bob + lean.
      T.hipLx = s * 0.55;
      T.hipRx = -s * 0.55;
      T.kneeLx = Math.max(0, -s) * 0.85 + 0.05;
      T.kneeRx = Math.max(0, s) * 0.85 + 0.05;
      T.shLx = -s * 0.4;
      T.shRx = s * 0.4;
      T.elLx = -0.35;
      T.elRx = -0.35;
      T.torsoX = 0.07;
      T.torsoZ = Math.sin(walkPhase) * 0.03;
      T.hipsY = HIP_Y + Math.abs(Math.cos(walkPhase)) * 0.02;
      T.headY = 0;
    } else if (state === 'wave') {
      // Right arm raised out to the side, hand swaying.
      T.shRz = 2.3;
      T.elRx = -0.35;
      T.elRz = Math.sin(t * 7) * 0.35;
      T.shLx = -0.15;
      T.shLz = 0.25;
      T.headX = -0.05;
    } else if (state === 'point') {
      // Right arm extended forward toward the target (we face it first).
      T.shRx = -1.5;
      T.elRx = -0.05;
      T.shLx = -0.1;
      T.headY = 0;
    } else if (state === 'talk') {
      // Small head nods + light right-hand gestures.
      T.headX = Math.sin(t * 3.2) * 0.08;
      T.headY = Math.sin(t * 1.7) * 0.12;
      T.shRx = -0.55 + Math.sin(t * 2.5) * 0.25;
      T.elRx = -0.7 + Math.sin(t * 2.5 + 1) * 0.2;
      T.shLx = -0.25;
      T.elLx = -0.5;
    } else if (state === 'sit') {
      // Seated: hips/knees ~90 deg, torso upright with a slight lean.
      T.hipsY = 0.55;
      T.hipLx = -1.45;
      T.hipRx = -1.45;
      T.kneeLx = 1.45;
      T.kneeRx = 1.45;
      T.torsoX = 0.12;
      T.elLx = -0.5;
      T.elRx = -0.5;
      T.shLx = -0.15;
      T.shRx = -0.15;
      T.headY = 0;
    }
    return T;
  }

  function applyPose() {
    armL.shoulder.rotation.x = P.shLx;
    armL.shoulder.rotation.z = P.shLz;
    armR.shoulder.rotation.x = P.shRx;
    armR.shoulder.rotation.z = P.shRz;
    armL.elbow.rotation.x = P.elLx;
    armR.elbow.rotation.x = P.elRx;
    armR.elbow.rotation.z = P.elRz;
    legL.hip.rotation.x = P.hipLx;
    legR.hip.rotation.x = P.hipRx;
    legL.knee.rotation.x = P.kneeLx;
    legR.knee.rotation.x = P.kneeRx;
    head.rotation.x = P.headX;
    head.rotation.y = P.headY;
    torso.rotation.x = P.torsoX;
    torso.rotation.z = P.torsoZ;
    torso.scale.y = P.torsoSY;
    hips.position.y = P.hipsY;
  }

  function update(dtRaw) {
    const dt = Math.min(Math.max(dtRaw || 0, 0), 0.05); // clamp huge frames
    time += dt;

    // --- Walking: move the group, face the movement direction ---------------
    if (walkJob) {
      const dx = walkJob.target.x - group.position.x;
      const dz = walkJob.target.z - group.position.z;
      const dist = Math.hypot(dx, dz);
      if (dist <= WALK_ARRIVE) {
        group.position.x = walkJob.target.x;
        group.position.z = walkJob.target.z;
        finishWalk();
      } else {
        const step = walkJob.speed * dt;
        if (step >= dist) {
          group.position.x = walkJob.target.x;
          group.position.z = walkJob.target.z;
          finishWalk();
        } else {
          // Feet move WITH the body: position advances at walk speed while the
          // legs swing at a matching stride rate (no sliding).
          const nx = dx / dist;
          const nz = dz / dist;
          group.position.x += nx * step;
          group.position.z += nz * step;
          targetYaw = Math.atan2(nx, nz);
          walkPhase += dt * walkJob.speed * (Math.PI * 2 / 0.7);
        }
      }
    }

    // --- Smooth yaw toward targetYaw -----------------------------------------
    const yawErr = angleDiff(targetYaw, group.rotation.y);
    group.rotation.y += yawErr * (1 - Math.exp(-6 * dt));
    if (Math.abs(yawErr) < 0.03) {
      while (turnWaiters.length) turnWaiters.shift()();
    }

    // --- Idle head look-around: pick a new glance every few seconds ---------
    if (state === 'idle') {
      lookTimer -= dt;
      if (lookTimer <= 0) {
        headYawTarget = (Math.random() * 2 - 1) * 0.35;
        lookTimer = 2.5 + Math.random() * 2.5;
      }
    } else {
      headYawTarget = 0;
    }

    // --- Point pose holds ~2.5 s, then returns to idle -----------------------
    if (state === 'point') {
      pointTimer -= dt;
      if (pointTimer <= 0) setState('idle');
    }

    // --- Blend joints toward the state targets (no snaps) --------------------
    const T = computeTargets(time);
    const k = 10; // per-second blend rate
    for (const key of Object.keys(P)) {
      P[key] = approach(P[key], T[key], k, dt);
    }
    applyPose();
  }

  return {
    group,
    height: HEIGHT,
    setState,
    update,
    walkTo,
    faceTo,
    pointAt,
    sitAt,
    stand,
    isWalking: () => walkJob !== null,
    position: () => group.position,
  };
}
