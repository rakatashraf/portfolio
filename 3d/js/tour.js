// tour.js — guided tour across the 8 room zones (A..H).
// The avatar WALKS between zone stands via avatar.walkTo; the camera lerps
// to each zone's cameraPos/cameraLook; dialogue lines come from content.json.
// Contract: export class Tour { constructor({avatar, zones, dialogue, onZone}) }
//   start/next/prev/pause/resume/skip/replay/restart/exit/goToZone(key),
//   progress = { index, total: 8 }.
// Extra (optional, backwards-compatible) constructor options: rig {position, look}
//   (shared camera rig vectors owned by main.js), content (loaded content.json),
//   onTourEnd callback.

import * as THREE from 'three';

const REDUCED_MOTION =
  typeof window !== 'undefined' &&
  typeof window.matchMedia === 'function' &&
  window.matchMedia('(prefers-reduced-motion: reduce)').matches;

// Zone key -> content.json dialogues key.
const DIALOGUE_KEY = {
  entrance: 'welcome',
  projects: 'projects-lupus',
  experience: 'experience',
  achievements: 'achievements',
  skills: 'skills',
  interests: 'research',
  goals: 'future',
  contact: 'contact',
};

export class Tour {
  constructor({ avatar, zones, dialogue, onZone, rig, content, onTourEnd } = {}) {
    this.avatar = avatar || null;
    this.zones = Array.isArray(zones) ? zones : [];
    this.dialogue = dialogue || null;
    this.onZone = typeof onZone === 'function' ? onZone : null;
    this.rig = rig || null;
    this.content = content || null;
    this.onTourEnd = typeof onTourEnd === 'function' ? onTourEnd : null;
    this.index = -1; // -1 = not started
    this.active = false;
    this.paused = false;
    this._walkToken = 0;
    this._camTargetPos = null;
    this._camTargetLook = null;
    this._goingTo = -1;
    this._pendingArrive = false; // arrival presentation deferred while paused
  }

  get total() {
    return 8;
  }

  get progress() {
    return { index: Math.max(0, this.index), total: 8 };
  }

  get currentZone() {
    return this.index >= 0 && this.index < this.zones.length
      ? this.zones[this.index]
      : null;
  }

  get isActive() {
    return this.active;
  }

  get isPaused() {
    return this.paused;
  }

  start() {
    if (this.zones.length === 0) return false;
    this.active = true;
    this.paused = false;
    this.index = -1;
    return this._goToIndex(0);
  }

  restart() {
    return this.start();
  }

  /** Re-present the current zone (walk there again + repeat its dialogue). */
  replay() {
    if (!this.active || this.index < 0) return this.start();
    return this._goToIndex(this.index);
  }

  next() {
    if (!this.active || this.paused) return false;
    if (this.index >= this.zones.length - 1) {
      this.exit();
      return true;
    }
    return this._goToIndex(this.index + 1);
  }

  prev() {
    if (!this.active || this.paused) return false;
    if (this.index <= 0) return false;
    return this._goToIndex(this.index - 1);
  }

  pause() {
    this.paused = true;
  }

  resume() {
    this.paused = false;
    // If the avatar arrived while paused, present that stop now.
    if (this._pendingArrive && this.currentZone) {
      this._pendingArrive = false;
      this._presentZone(this.currentZone);
    }
  }

  /** Skip the rest of the tour and hand control to explore mode. */
  skip() {
    this.exit();
  }

  exit() {
    this.active = false;
    this.paused = false;
    this.index = -1;
    this._goingTo = -1;
    this._pendingArrive = false;
    this._walkToken += 1;
    this._camTargetPos = null;
    this._camTargetLook = null;
    if (this.dialogue) this.dialogue.hide();
    if (typeof this.onTourEnd === 'function') this.onTourEnd();
  }

  goToZone(key) {
    if (!this.active) return false;
    const i = this.zones.findIndex((z) => z && z.key === key);
    if (i === -1) return false;
    return this._goToIndex(i);
  }

  /** Called every frame from main.js — lerps the camera rig toward the target. */
  update(dt) {
    if (!this.active || !this.rig || !this._camTargetPos || !this._camTargetLook) {
      return;
    }
    if (REDUCED_MOTION) {
      this.rig.position.copy(this._camTargetPos);
      this.rig.look.copy(this._camTargetLook);
      return;
    }
    const t = 1 - Math.exp(-2.2 * Math.max(0, dt || 0.016));
    this.rig.position.lerp(this._camTargetPos, t);
    this.rig.look.lerp(this._camTargetLook, t);
  }

  _dialogueFor(zone) {
    const dialogues =
      this.content && this.content.dialogues ? this.content.dialogues : {};
    // Projects stop covers BOTH projects — never only the Lupus line.
    if (zone.key === 'projects') {
      const lupus = dialogues['projects-lupus'] || '';
      const agri = dialogues['projects-agrifusion'] || '';
      const combined = [lupus, agri].filter(Boolean).join(' ');
      if (combined) return combined;
    }
    const key = DIALOGUE_KEY[zone.key] || 'welcome';
    return dialogues[key] || dialogues.welcome || zone.title || '';
  }

  /** Face the focus object, switch to talk pose, show the zone dialogue. */
  _presentZone(zone) {
    if (this.avatar && typeof this.avatar.faceTo === 'function' && zone.focus) {
      try {
        // Focus meshes are nested inside room subgroups, so their local
        // .position is NOT world space — use the world position instead.
        const focusTarget =
          zone.focus.getWorldPosition
            ? zone.focus.getWorldPosition(new THREE.Vector3())
            : zone.focus.position || zone.focus;
        this.avatar.faceTo(focusTarget);
      } catch (_err) {
        /* facing is cosmetic */
      }
    }
    if (this.avatar && typeof this.avatar.setState === 'function') {
      try {
        this.avatar.setState('talk');
      } catch (_err) {
        /* cosmetic */
      }
    }
    if (this.dialogue) {
      this.dialogue.show(this._dialogueFor(zone), 'Rakat');
    }
  }

  _goToIndex(i) {
    if (i < 0 || i >= this.zones.length) return false;
    if (this.paused) return false;
    const zone = this.zones[i];
    if (!zone) return false;
    this.index = i;
    this._goingTo = i;
    const token = ++this._walkToken;

    // Camera target for this zone (lerped in update()).
    if (zone.cameraPos) {
      this._camTargetPos = zone.cameraPos.clone
        ? zone.cameraPos.clone()
        : new THREE.Vector3(zone.cameraPos.x, zone.cameraPos.y, zone.cameraPos.z);
    }
    if (zone.cameraLook) {
      this._camTargetLook = zone.cameraLook.clone
        ? zone.cameraLook.clone()
        : new THREE.Vector3(zone.cameraLook.x, zone.cameraLook.y, zone.cameraLook.z);
    }

    // Notify the host (HUD, zone panel, minimap) immediately.
    if (this.onZone) {
      try {
        this.onZone(zone, i);
      } catch (_err) {
        /* host callback must never break the tour */
      }
    }

    const stand = zone.stand;
    const arrive = () => {
      if (token !== this._walkToken || this._goingTo !== i) return;
      // Paused mid-walk: hold the presentation until resume().
      if (this.paused) {
        this._pendingArrive = true;
        return;
      }
      this._presentZone(zone);
    };

    if (this.avatar && typeof this.avatar.walkTo === 'function' && stand) {
      const target =
        stand.clone && typeof stand.clone === 'function'
          ? stand.clone()
          : new THREE.Vector3(stand.x || 0, 0, stand.z || 0);
      let p = null;
      try {
        p = this.avatar.walkTo(target);
      } catch (_err) {
        p = null;
      }
      if (p && typeof p.then === 'function') {
        p.then(arrive).catch(() => arrive());
      } else {
        arrive();
      }
    } else {
      arrive();
    }
    return true;
  }
}
