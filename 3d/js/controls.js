// controls.js — explore-mode controls for the 3D room.
// Contract: export function createControls({renderer, camera, avatar, room, onInteract})
//   WASD/arrows move the avatar (camera follows), click-to-move (raycast floor),
//   click object -> onInteract(zoneKey), touch joystick + tap-to-interact,
//   Escape closes panels, setEnabled(bool), update(dt); clamp inside ROOM bounds
//   and push out of obstacle circles. Pointer drag orbits the camera slightly
//   in explore mode (clamped azimuth/elevation, never through walls).
// Extra optional options: rig {position, look} (shared camera rig owned by
// main.js — if omitted, the camera itself is driven), onEscape callback.

import * as THREE from 'three';

export const ROOM_BOUNDS = { minX: -3.6, maxX: 3.6, minZ: -2.6, maxZ: 2.6 };
const AVATAR_RADIUS = 0.35;
const MOVE_SPEED = 2.1; // m/s, keyboard / joystick
const FLOOR_Y = 0;

// Default isometric offset, from the contract default camera:
// pos (6.5, 5.5, 7.5), lookAt (0, 0.8, 0).
const DEFAULT_AZIMUTH = Math.atan2(6.5, 7.5);
const DEFAULT_ELEVATION = Math.atan2(4.7, Math.hypot(6.5, 7.5));
const DEFAULT_DISTANCE = Math.hypot(6.5, 4.7, 7.5);
const AZIMUTH_RANGE = 0.85;
const ELEVATION_MIN = 0.22;
const ELEVATION_MAX = 0.95;

/** Clamp (x, z) to the walkable room and push out of obstacle circles. */
export function clampToRoom(x, z, obstacles) {
  let cx = Math.min(ROOM_BOUNDS.maxX, Math.max(ROOM_BOUNDS.minX, x));
  let cz = Math.min(ROOM_BOUNDS.maxZ, Math.max(ROOM_BOUNDS.minZ, z));
  const list = Array.isArray(obstacles) ? obstacles : [];
  for (const o of list) {
    if (!o || typeof o.x !== 'number' || typeof o.z !== 'number') continue;
    const r = (typeof o.r === 'number' ? o.r : 0.5) + AVATAR_RADIUS;
    const dx = cx - o.x;
    const dz = cz - o.z;
    const d2 = dx * dx + dz * dz;
    if (d2 < r * r && d2 > 1e-8) {
      const d = Math.sqrt(d2);
      cx = o.x + (dx / d) * r;
      cz = o.z + (dz / d) * r;
    } else if (d2 <= 1e-8) {
      cx = o.x + r;
    }
  }
  // Re-clamp after push-out so an obstacle near a wall cannot eject the avatar.
  cx = Math.min(ROOM_BOUNDS.maxX, Math.max(ROOM_BOUNDS.minX, cx));
  cz = Math.min(ROOM_BOUNDS.maxZ, Math.max(ROOM_BOUNDS.minZ, cz));
  return { x: cx, z: cz };
}

export function createControls({
  renderer,
  camera,
  avatar,
  room,
  onInteract,
  onEscape,
  rig,
} = {}) {
  const dom = renderer && renderer.domElement ? renderer.domElement : null;
  const obstacles = room && Array.isArray(room.obstacles) ? room.obstacles : [];
  const interactables =
    room && Array.isArray(room.interactables) ? room.interactables : [];

  // Camera rig: main.js owns { position, look } vectors and applies them to
  // the camera each frame. Fall back to driving the camera directly.
  const lookTarget = new THREE.Vector3(0, 0.8, 0);
  const rigState = rig || {
    position: camera ? camera.position : new THREE.Vector3(6.5, 5.5, 7.5),
    look: lookTarget,
  };

  let enabled = false;
  let azimuth = DEFAULT_AZIMUTH;
  let elevation = DEFAULT_ELEVATION;
  const keys = new Set();
  const joyVec = { x: 0, y: 0 }; // -1..1, y forward = -1 (up on screen)
  const raycaster = new THREE.Raycaster();
  const floorPlane = new THREE.Plane(new THREE.Vector3(0, 1, 0), -FLOOR_Y);
  const pointerNDC = new THREE.Vector2();

  let dragStart = null; // { x, y, time, moved }
  let orbiting = false;

  function avatarPos() {
    if (avatar && avatar.group && avatar.group.position) return avatar.group.position;
    if (avatar && typeof avatar.position === 'function') return avatar.position();
    return null;
  }

  function setAvatarPos(x, z) {
    const p = avatarPos();
    if (!p) return;
    const c = clampToRoom(x, z, obstacles);
    p.x = c.x;
    p.z = c.z;
    p.y = FLOOR_Y;
  }

  function faceDirection(dx, dz) {
    if (!avatar || !avatar.group) return;
    if (dx * dx + dz * dz < 1e-6) return;
    avatar.group.rotation.y = Math.atan2(dx, dz);
  }

  function applyCamera(dt) {
    const p = avatarPos();
    if (!p) return;
    const target = new THREE.Vector3(p.x, p.y + 0.8, p.z);
    const horizontal = Math.cos(elevation) * DEFAULT_DISTANCE;
    const desired = new THREE.Vector3(
      target.x + Math.sin(azimuth) * horizontal,
      target.y + Math.sin(elevation) * DEFAULT_DISTANCE,
      target.z + Math.cos(azimuth) * horizontal,
    );
    // Smooth follow; snap on the first frames (dt large / first call).
    const t = 1 - Math.exp(-6 * Math.max(0, dt || 0.016));
    rigState.position.lerp(desired, t);
    rigState.look.lerp(target, t);
  }

  function moveAvatar(dx, dz, dt) {
    const p = avatarPos();
    if (!p || (dx === 0 && dz === 0)) return;
    const len = Math.hypot(dx, dz);
    const nx = dx / len;
    const nz = dz / len;
    const step = MOVE_SPEED * dt;
    setAvatarPos(p.x + nx * step, p.z + nz * step);
    faceDirection(nx, nz);
    if (avatar && typeof avatar.setState === 'function') {
      try {
        avatar.setState('walk');
      } catch (_err) {
        /* cosmetic */
      }
    }
  }

  function inputVector() {
    let x = 0;
    let z = 0;
    // Screen-relative: camera looks from south-east, so "up" on screen is
    // roughly toward -z/-x. Use camera azimuth so movement matches the view.
    const fwdX = -Math.sin(azimuth);
    const fwdZ = -Math.cos(azimuth);
    const rightX = Math.cos(azimuth);
    const rightZ = -Math.sin(azimuth);
    if (keys.has('KeyW') || keys.has('ArrowUp')) {
      x += fwdX;
      z += fwdZ;
    }
    if (keys.has('KeyS') || keys.has('ArrowDown')) {
      x -= fwdX;
      z -= fwdZ;
    }
    if (keys.has('KeyA') || keys.has('ArrowLeft')) {
      x -= rightX;
      z -= rightZ;
    }
    if (keys.has('KeyD') || keys.has('ArrowRight')) {
      x += rightX;
      z += rightZ;
    }
    // Joystick: up on the stick = forward.
    if (joyVec.x !== 0 || joyVec.y !== 0) {
      x += rightX * joyVec.x + fwdX * -joyVec.y;
      z += rightZ * joyVec.x + fwdZ * -joyVec.y;
    }
    return { x, z };
  }

  function pickAt(clientX, clientY) {
    if (!dom || !camera) return null;
    const rect = dom.getBoundingClientRect();
    pointerNDC.set(
      ((clientX - rect.left) / rect.width) * 2 - 1,
      -((clientY - rect.top) / rect.height) * 2 + 1,
    );
    raycaster.setFromCamera(pointerNDC, camera);
    if (interactables.length > 0) {
      const hits = raycaster.intersectObjects(interactables, true);
      if (hits.length > 0) {
        let obj = hits[0].object;
        while (obj) {
          if (obj.userData && obj.userData.zoneKey) return { zoneKey: obj.userData.zoneKey };
          obj = obj.parent;
        }
      }
    }
    const floorHit = new THREE.Vector3();
    if (raycaster.ray.intersectPlane(floorPlane, floorHit)) {
      return { floor: floorHit };
    }
    return null;
  }

  function handleTap(clientX, clientY) {
    const hit = pickAt(clientX, clientY);
    if (!hit) return;
    if (hit.zoneKey) {
      if (typeof onInteract === 'function') onInteract(hit.zoneKey);
      return;
    }
    if (hit.floor && avatar && typeof avatar.walkTo === 'function') {
      const c = clampToRoom(hit.floor.x, hit.floor.z, obstacles);
      const target = new THREE.Vector3(c.x, FLOOR_Y, c.z);
      try {
        const p = avatar.walkTo(target);
        if (p && typeof p.catch === 'function') p.catch(() => {});
      } catch (_err) {
        /* walkTo failure must not break input */
      }
    }
  }

  // ---- DOM listeners -------------------------------------------------------
  function onKeyDown(e) {
    if (!enabled) {
      if (e.code === 'Escape' && typeof onEscape === 'function') onEscape();
      return;
    }
    if (e.code === 'Escape') {
      if (typeof onEscape === 'function') onEscape();
      return;
    }
    const moveKeys = [
      'KeyW',
      'KeyA',
      'KeyS',
      'KeyD',
      'ArrowUp',
      'ArrowDown',
      'ArrowLeft',
      'ArrowRight',
    ];
    if (moveKeys.includes(e.code)) {
      keys.add(e.code);
      e.preventDefault();
    }
  }

  function onKeyUp(e) {
    keys.delete(e.code);
  }

  function onPointerDown(e) {
    if (!enabled || !dom) return;
    dragStart = { x: e.clientX, y: e.clientY, time: Date.now(), moved: 0 };
    orbiting = false;
    try {
      dom.setPointerCapture(e.pointerId);
    } catch (_err) {
      /* not critical */
    }
  }

  function onPointerMove(e) {
    if (!enabled || !dragStart) return;
    const dx = e.clientX - dragStart.x;
    const dy = e.clientY - dragStart.y;
    dragStart.moved = Math.max(dragStart.moved, Math.hypot(dx, dy));
    if (dragStart.moved > 8) {
      orbiting = true;
      azimuth = THREE.MathUtils.clamp(
        azimuth - dx * 0.004,
        DEFAULT_AZIMUTH - AZIMUTH_RANGE,
        DEFAULT_AZIMUTH + AZIMUTH_RANGE,
      );
      elevation = THREE.MathUtils.clamp(
        elevation + dy * 0.003,
        ELEVATION_MIN,
        ELEVATION_MAX,
      );
      dragStart.x = e.clientX;
      dragStart.y = e.clientY;
    }
  }

  function onPointerUp(e) {
    if (!enabled || !dragStart) return;
    const wasTap =
      dragStart.moved <= 8 && Date.now() - dragStart.time < 500 && !orbiting;
    dragStart = null;
    orbiting = false;
    if (wasTap) handleTap(e.clientX, e.clientY);
  }

  // ---- Touch joystick (bottom-left, #joystick / #joystick-knob) ------------
  const joyEl = typeof document !== 'undefined' ? document.getElementById('joystick') : null;
  const knobEl = typeof document !== 'undefined' ? document.getElementById('joystick-knob') : null;
  let joyPointerId = null;

  function joySetFromEvent(e) {
    if (!joyEl) return;
    const rect = joyEl.getBoundingClientRect();
    const cx = rect.left + rect.width / 2;
    const cy = rect.top + rect.height / 2;
    const radius = rect.width / 2;
    let dx = (e.clientX - cx) / radius;
    let dy = (e.clientY - cy) / radius;
    const len = Math.hypot(dx, dy);
    if (len > 1) {
      dx /= len;
      dy /= len;
    }
    joyVec.x = dx;
    joyVec.y = dy;
    if (knobEl) {
      knobEl.style.transform = `translate(calc(-50% + ${dx * 28}px), calc(-50% + ${dy * 28}px))`;
    }
  }

  function joyReset() {
    joyPointerId = null;
    joyVec.x = 0;
    joyVec.y = 0;
    if (knobEl) knobEl.style.transform = 'translate(-50%, -50%)';
  }

  function onJoyDown(e) {
    if (!enabled) return;
    joyPointerId = e.pointerId;
    try {
      joyEl.setPointerCapture(e.pointerId);
    } catch (_err) {
      /* not critical */
    }
    joySetFromEvent(e);
    e.preventDefault();
    e.stopPropagation();
  }

  function onJoyMove(e) {
    if (joyPointerId === null || e.pointerId !== joyPointerId) return;
    joySetFromEvent(e);
    e.preventDefault();
  }

  if (typeof window !== 'undefined') {
    window.addEventListener('keydown', onKeyDown);
    window.addEventListener('keyup', onKeyUp);
  }
  if (dom) {
    dom.addEventListener('pointerdown', onPointerDown);
    dom.addEventListener('pointermove', onPointerMove);
    dom.addEventListener('pointerup', onPointerUp);
    dom.addEventListener('pointercancel', onPointerUp);
  }
  if (joyEl) {
    joyEl.addEventListener('pointerdown', onJoyDown);
    joyEl.addEventListener('pointermove', onJoyMove);
    joyEl.addEventListener('pointerup', joyReset);
    joyEl.addEventListener('pointercancel', joyReset);
  }

  function update(dt) {
    if (!enabled) return;
    // Keyboard/joystick takes over immediately: cancel any click-to-move
    // walk (avatar.walkTo resolves the superseded walk) instead of waiting.
    let walking = avatar && typeof avatar.isWalking === 'function' && avatar.isWalking();
    const v = inputVector();
    if (walking && (v.x !== 0 || v.z !== 0) && avatar && typeof avatar.walkTo === 'function') {
      try {
        const p = avatarPos();
        const cancel = avatar.walkTo(new THREE.Vector3(p.x, 0, p.z));
        if (cancel && typeof cancel.catch === 'function') cancel.catch(() => {});
      } catch (_err) {
        /* walk cancel is best-effort */
      }
      walking = false;
    }
    if (!walking && (v.x !== 0 || v.z !== 0)) {
      moveAvatar(v.x, v.z, dt);
    } else if (!walking) {
      if (avatar && typeof avatar.setState === 'function') {
        try {
          avatar.setState('idle');
        } catch (_err) {
          /* cosmetic */
        }
      }
    }
    applyCamera(dt);
  }

  function setEnabled(value) {
    enabled = !!value;
    if (!enabled) {
      keys.clear();
      joyReset();
      dragStart = null;
    }
  }

  function resetCamera() {
    azimuth = DEFAULT_AZIMUTH;
    elevation = DEFAULT_ELEVATION;
  }

  return {
    update,
    setEnabled,
    resetCamera,
    get enabled() {
      return enabled;
    },
    clampToRoom: (x, z) => clampToRoom(x, z, obstacles),
  };
}
