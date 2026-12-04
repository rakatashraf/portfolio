// main.js — wires the 3D portfolio experience together.
// Renderer (antialias, pixelRatio capped 2 / 1.5 mobile, PCFSoft shadows,
// ONE shadow-casting directional light), scene + fog, isometric camera,
// loading -> intro cinematic -> mode select -> Guided Tour / Explore /
// Quick Portfolio. Zone panels are fed from content.json (published only).
// No audio files: optional WebAudio soft chime only after a user gesture,
// mute button, default off. Keyboard: Esc close, M mute, F fullscreen, H help.

import * as THREE from 'three';
import { buildRoom } from './room.js';
import { createAvatar } from './avatar.js';
import { Dialogue, loadContent } from './dialogue.js';
import { Tour } from './tour.js';
import { createControls } from './controls.js';

const REDUCED_MOTION =
  typeof window !== 'undefined' &&
  typeof window.matchMedia === 'function' &&
  window.matchMedia('(prefers-reduced-motion: reduce)').matches;
const IS_MOBILE =
  typeof window !== 'undefined' &&
  typeof window.matchMedia === 'function' &&
  window.matchMedia('(max-width: 640px)').matches;

const DEFAULT_CAM_POS = new THREE.Vector3(6.5, 5.5, 7.5);
const DEFAULT_CAM_LOOK = new THREE.Vector3(0, 0.8, 0);
const INTRO_CAM_POS = new THREE.Vector3(8, 7, 10);

// The 3 REAL goals (CONTRACT.md) — the only whiteboard goals ever shown.
const REAL_GOALS = [
  'BMI 23 — lean athletic build',
  'Money under control — debt-free with savings',
  'Parallel skill growth: blockchain / cybersecurity / design / sales',
];

const INTEREST_FILTERS = [
  { label: 'AI', test: /artificial intelligence|\bAI\b|safety|responsible AI/i },
  { label: 'Space & Earth', test: /space|planetary|geospatial|earth observation/i },
  { label: 'Entrepreneurship', test: /startup|entrepreneur|business|management/i },
  { label: 'Product', test: /product/i },
];

// ---------------------------------------------------------------- helpers
function $(id) {
  return document.getElementById(id);
}

function esc(value) {
  return String(value == null ? '' : value)
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

function fmtMonth(dateStr) {
  if (!dateStr || typeof dateStr !== 'string') return '';
  const m = dateStr.match(/^(\d{4})-(\d{2})/);
  if (!m) return esc(dateStr);
  const months = [
    'Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun',
    'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec',
  ];
  const month = months[Number(m[2]) - 1] || '';
  return `${month} ${m[1]}`;
}

function dateRange(start, end, isCurrent) {
  const s = fmtMonth(start);
  const e = isCurrent ? 'Present' : fmtMonth(end);
  if (!s && !e) return '';
  if (!s) return e;
  if (!e) return s;
  return `${s} – ${e}`;
}

function listItems(items) {
  const rows = Array.isArray(items) ? items.filter(Boolean) : [];
  if (rows.length === 0) return '';
  return `<ul>${rows.map((i) => `<li>${esc(i)}</li>`).join('')}</ul>`;
}

function chips(items) {
  const rows = Array.isArray(items) ? items.filter(Boolean) : [];
  if (rows.length === 0) return '';
  return `<p class="chips">${rows.map((i) => `<span class="chip">${esc(i)}</span>`).join('')}</p>`;
}

function extLink(url, label) {
  if (!url) return '';
  return `<a href="${esc(url)}" target="_blank" rel="noopener noreferrer">${esc(label)}</a>`;
}

// ---------------------------------------------------------------- state
let renderer = null;
let scene = null;
let camera = null;
let room = null;
let avatar = null;
let dialogue = null;
let tour = null;
let controls = null;
let content = null;
let mode = 'loading'; // loading | intro | select | tour | explore
let introDone = false;
let introT = 0;
let muted = true; // default off
let audioCtx = null;
let shadowLight = null;
let quality = 'Auto';

const rig = {
  position: INTRO_CAM_POS.clone(),
  look: DEFAULT_CAM_LOOK.clone(),
};

// ---------------------------------------------------------------- audio
function ensureAudio() {
  if (muted) return null;
  try {
    if (!audioCtx) {
      const AC = window.AudioContext || window.webkitAudioContext;
      if (!AC) return null;
      audioCtx = new AC();
    }
    if (audioCtx.state === 'suspended') audioCtx.resume().catch(() => {});
    return audioCtx;
  } catch (_err) {
    return null;
  }
}

function playChime() {
  if (muted) return;
  const ctx = ensureAudio();
  if (!ctx) return;
  try {
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = 'sine';
    osc.frequency.setValueAtTime(660, ctx.currentTime);
    osc.frequency.exponentialRampToValueAtTime(880, ctx.currentTime + 0.12);
    gain.gain.setValueAtTime(0.0001, ctx.currentTime);
    gain.gain.exponentialRampToValueAtTime(0.05, ctx.currentTime + 0.02);
    gain.gain.exponentialRampToValueAtTime(0.0001, ctx.currentTime + 0.35);
    osc.connect(gain);
    gain.connect(ctx.destination);
    osc.start();
    osc.stop(ctx.currentTime + 0.4);
  } catch (_err) {
    /* audio is best-effort */
  }
}

function setMuted(value) {
  muted = !!value;
  const btn = $('btn-mute');
  if (btn) {
    btn.textContent = muted ? 'Sound: Off' : 'Sound: On';
    btn.setAttribute('aria-pressed', String(!muted));
  }
  if (!muted) ensureAudio();
}

// ---------------------------------------------------------------- quality
function applyQuality(value) {
  quality = value || 'Auto';
  if (!renderer) return;
  const dpr = window.devicePixelRatio || 1;
  let ratio;
  let shadows = true;
  if (quality === 'Low') {
    ratio = 1;
    shadows = false;
  } else if (quality === 'Medium') {
    ratio = 1.5;
    shadows = true;
  } else if (quality === 'High') {
    ratio = 2;
    shadows = true;
  } else {
    // Auto: cap 2 on desktop, 1.5 on mobile.
    ratio = Math.min(dpr, IS_MOBILE ? 1.5 : 2);
    shadows = true;
  }
  renderer.setPixelRatio(ratio);
  renderer.shadowMap.enabled = shadows;
  if (shadowLight) shadowLight.castShadow = shadows;
  if (scene) {
    scene.traverse((obj) => {
      if (obj.material) obj.material.needsUpdate = true;
    });
  }
}

// ---------------------------------------------------------------- zone panels
function zonePanelHTML(key) {
  const c = content || {};
  const profile = c.profile || {};
  const empty = '<p class="empty-state">Nothing published here yet.</p>';

  if (key === 'entrance') {
    const edu = Array.isArray(c.education) ? c.education : [];
    const eduHTML =
      edu.length > 0
        ? edu
            .map(
              (e) =>
                `<li><strong>${esc(e.degree || '')}</strong><br>${esc(
                  e.institution || '',
                )}<br><span class="muted">${esc(
                  dateRange(e.start_date, e.end_date, false),
                )}</span></li>`,
            )
            .join('')
        : '';
    return `
      <p class="panel-role">${esc(profile.role || '')}</p>
      <p>${esc(profile.bio || '')}</p>
      <p class="muted">${esc(profile.location || '')}${
        profile.availability ? ` · ${esc(profile.availability)}` : ''
      }</p>
      <h3>Education</h3>
      ${eduHTML ? `<ul>${eduHTML}</ul>` : empty}`;
  }

  if (key === 'projects') {
    const projects = Array.isArray(c.projects) ? c.projects : [];
    if (projects.length === 0) return empty;
    return projects
      .map(
        (p) => `
      <article class="project">
        <h3>${esc(p.name || '')}</h3>
        <p class="panel-role">${esc(p.tagline || '')}</p>
        <p>${esc(p.overview || '')}</p>
        ${chips(p.technologies)}
        <p class="links">${extLink(p.live_url, 'Live site')}${
          p.live_url && p.repo_url ? ' · ' : ''
        }${extLink(p.repo_url, 'Repository')}</p>
      </article>`,
      )
      .join('');
  }

  if (key === 'experience') {
    const exps = Array.isArray(c.experiences) ? c.experiences : [];
    if (exps.length === 0) return empty;
    return `<ul class="exp-list">${exps
      .map(
        (e) => `<li>
        <strong>${esc(e.title || '')}</strong> — ${esc(e.organization || '')}<br>
        <span class="muted">${esc(dateRange(e.start_date, e.end_date, e.is_current))}</span>
        <p>${esc(e.summary || '')}</p>
        ${listItems(e.achievements)}
      </li>`,
      )
      .join('')}</ul>`;
  }

  if (key === 'achievements') {
    const achs = Array.isArray(c.achievements) ? c.achievements : [];
    const certs = Array.isArray(c.certifications) ? c.certifications : [];
    const achHTML =
      achs.length > 0
        ? `<h3>Achievements</h3><ul>${achs
            .map(
              (a) => `<li><strong>${esc(a.title || '')}</strong> — ${esc(
                a.organization || '',
              )}${a.date ? ` <span class="muted">(${esc(a.date)})</span>` : ''}<br>${esc(
                a.description || '',
              )}</li>`,
            )
            .join('')}</ul>`
        : '';
    const certHTML =
      certs.length > 0
        ? `<h3>Certifications</h3><ul>${certs
            .map(
              (cert) => `<li><strong>${esc(cert.title || '')}</strong> — ${esc(
                cert.issuer || '',
              )}${cert.platform ? ` via ${esc(cert.platform)}` : ''}${
                cert.completed
                  ? ` <span class="muted">(${esc(fmtMonth(cert.completed))})</span>`
                  : ''
              }<br>${extLink(cert.verify_url, 'Verify credential')}</li>`,
            )
            .join('')}</ul>`
        : '';
    if (!achHTML && !certHTML) return empty;
    return achHTML + certHTML;
  }

  if (key === 'skills') {
    const groups = Array.isArray(c.skills) ? c.skills : [];
    if (groups.length === 0) return empty;
    return groups
      .map(
        (g) => `<h3>${esc(g.category || '')}</h3>${chips(g.items)}`,
      )
      .join('');
  }

  if (key === 'interests') {
    const interests = Array.isArray(c.research_interests) ? c.research_interests : [];
    const sections = INTEREST_FILTERS.map((f) => {
      const hits = interests.filter((i) => f.test.test(i));
      return { label: f.label, hits };
    }).filter((s) => s.hits.length > 0);
    if (sections.length === 0) return empty;
    return sections
      .map((s) => `<h3>${esc(s.label)}</h3>${chips(s.hits)}`)
      .join('');
  }

  if (key === 'goals') {
    return `<p>What's on the whiteboard right now:</p><ul>${REAL_GOALS.map(
      (g) => `<li>${esc(g)}</li>`,
    ).join('')}</ul>`;
  }

  if (key === 'contact') {
    const email = profile.email || '';
    return `
      <p>Want to work together, or just say hello?</p>
      <ul>
        <li>Email: ${email ? `<a href="mailto:${esc(email)}">${esc(email)}</a>` : '—'}</li>
        <li>LinkedIn: ${extLink(profile.linkedin, 'linkedin.com/in/rakatashraf1')}</li>
        <li>GitHub: ${extLink(profile.github, 'github.com/rakatashraf')}</li>
      </ul>
      ${profile.cvNote ? `<p class="muted">${esc(profile.cvNote)}</p>` : ''}`;
  }

  return empty;
}

const ZONE_TITLES = {
  entrance: 'About Me',
  projects: 'Projects',
  experience: 'Experience',
  achievements: 'Achievements & Certifications',
  skills: 'Skills',
  interests: 'Interests',
  goals: 'Goals',
  contact: 'Contact',
};

function showZonePanel(key) {
  const panel = $('zone-panel');
  const titleEl = $('zone-panel-title');
  const bodyEl = $('zone-panel-body');
  if (!panel || !titleEl || !bodyEl) return;
  titleEl.textContent = ZONE_TITLES[key] || key;
  bodyEl.innerHTML = zonePanelHTML(key);
  panel.hidden = false;
}

function hideZonePanel() {
  const panel = $('zone-panel');
  if (panel) panel.hidden = true;
}

function closeAllPanels() {
  hideZonePanel();
  const help = $('help-overlay');
  if (help) help.hidden = true;
  if (dialogue) dialogue.hide();
}

// ---------------------------------------------------------------- HUD / menu / minimap
function zoneByKey(key) {
  return room && Array.isArray(room.zones)
    ? room.zones.find((z) => z && z.key === key)
    : null;
}

function updateHUD(zone) {
  const zoneEl = $('hud-zone');
  if (zoneEl) zoneEl.textContent = zone ? zone.title : 'Explore mode';
  const menu = $('zone-menu');
  if (menu) {
    menu.querySelectorAll('[data-zone-key]').forEach((btn) => {
      const active = !!zone && btn.getAttribute('data-zone-key') === zone.key;
      btn.classList.toggle('active', active);
      btn.setAttribute('aria-current', active ? 'true' : 'false');
    });
  }
}

function updateTourProgress() {
  const wrap = $('tour-progress');
  const fill = $('tour-progress-fill');
  const text = $('tour-progress-text');
  if (!tour || !tour.isActive) {
    if (wrap) wrap.hidden = true;
    return;
  }
  const p = tour.progress;
  if (wrap) wrap.hidden = false;
  if (fill) fill.style.width = `${((p.index + 1) / p.total) * 100}%`;
  if (text) text.textContent = `Stop ${p.index + 1} of ${p.total}`;
}

function buildZoneMenu() {
  const menu = $('zone-menu');
  if (!menu || !room || !Array.isArray(room.zones)) return;
  menu.innerHTML = '';
  room.zones.forEach((zone) => {
    const btn = document.createElement('button');
    btn.type = 'button';
    btn.className = 'zone-btn';
    btn.setAttribute('data-zone-key', zone.key);
    btn.textContent = `${zone.id} · ${ZONE_TITLES[zone.key] || zone.title}`;
    btn.addEventListener('click', () => onZoneChosen(zone.key));
    menu.appendChild(btn);
  });
}

function buildMinimap() {
  const map = $('minimap');
  if (!map || !room || !Array.isArray(room.zones)) return;
  map.querySelectorAll('.minimap-zone').forEach((n) => n.remove());
  room.zones.forEach((zone) => {
    const dot = document.createElement('button');
    dot.type = 'button';
    dot.className = 'minimap-zone';
    dot.title = zone.title;
    dot.setAttribute('aria-label', zone.title);
    dot.setAttribute('data-zone-key', zone.key);
    const left = ((zone.stand.x + 4) / 8) * 100;
    const top = ((zone.stand.z + 3) / 6) * 100;
    dot.style.left = `${left}%`;
    dot.style.top = `${top}%`;
    dot.addEventListener('click', () => onZoneChosen(zone.key));
    map.appendChild(dot);
  });
}

function updateMinimap() {
  const dot = $('minimap-avatar');
  const map = $('minimap');
  if (!dot || !map || !avatar) return;
  const p = typeof avatar.position === 'function' ? avatar.position() : avatar.group.position;
  if (!p) return;
  dot.style.left = `${((p.x + 4) / 8) * 100}%`;
  dot.style.top = `${((p.z + 3) / 6) * 100}%`;
}

function onZoneChosen(key) {
  const zone = zoneByKey(key);
  if (!zone) return;
  playChime();
  if (mode === 'tour' && tour) {
    tour.goToZone(key);
    return;
  }
  // Explore mode: walk over and open the panel.
  if (avatar && typeof avatar.walkTo === 'function' && zone.stand) {
    const p = avatar.walkTo(zone.stand.clone());
    if (p && typeof p.catch === 'function') p.catch(() => {});
  }
  showZonePanel(key);
  updateHUD(zone);
}

// ---------------------------------------------------------------- modes
function setMode(next) {
  mode = next;
  const tourBar = $('tour-controls');
  if (tourBar) tourBar.hidden = mode !== 'tour';
  const joystick = $('joystick');
  if (joystick) joystick.hidden = mode !== 'explore';
  if (controls) controls.setEnabled(mode === 'explore');
  updateTourProgress();
}

function startTour() {
  const select = $('mode-select');
  if (select) select.hidden = true;
  hideZonePanel();
  // Clear the intro welcome line (and any queued duplicate of it) so the
  // entrance stop presents it exactly once and the first Continue advances.
  if (dialogue) dialogue.hide();
  setMode('tour');
  if (tour) tour.start();
  updateTourProgress();
}

function enterExplore() {
  const select = $('mode-select');
  if (select) select.hidden = true;
  hideZonePanel();
  if (dialogue) dialogue.hide();
  setMode('explore');
  updateHUD(null);
  if (avatar && typeof avatar.setState === 'function') {
    try {
      avatar.setState('idle');
    } catch (_err) {
      /* cosmetic */
    }
  }
}

function skipIntro() {
  if (introDone) return;
  introDone = true;
  rig.position.copy(DEFAULT_CAM_POS);
  rig.look.copy(DEFAULT_CAM_LOOK);
  const loading = $('loading-screen');
  if (loading) loading.hidden = true;
  const skipBtn = $('btn-skip-intro');
  if (skipBtn) skipBtn.hidden = true;
  const select = $('mode-select');
  if (select) select.hidden = false;
  mode = 'select';
  if (avatar && typeof avatar.setState === 'function') {
    try {
      avatar.setState('wave');
    } catch (_err) {
      /* cosmetic */
    }
  }
  const welcome =
    (content && content.dialogues && content.dialogues.welcome) ||
    "Hey! Welcome to my world. I'm Rakat.";
  if (dialogue) dialogue.show(welcome, 'Rakat');
}

// ---------------------------------------------------------------- fullscreen / help
function toggleFullscreen() {
  try {
    if (!document.fullscreenElement) {
      document.documentElement.requestFullscreen().catch(() => {});
    } else {
      document.exitFullscreen().catch(() => {});
    }
  } catch (_err) {
    /* fullscreen unavailable — ignore */
  }
}

function toggleHelp(force) {
  const help = $('help-overlay');
  if (!help) return;
  const show = typeof force === 'boolean' ? force : help.hidden;
  help.hidden = !show;
}

// ---------------------------------------------------------------- init
function showWebGLFallback() {
  const loading = $('loading-screen');
  if (loading) loading.hidden = true;
  const fallback = $('webgl-fallback');
  if (fallback) fallback.hidden = false;
  const skipBtn = $('btn-skip-intro');
  if (skipBtn) skipBtn.hidden = true;
}

async function init() {
  // WebGL availability check.
  let webglOK = false;
  try {
    const test = document.createElement('canvas');
    webglOK = !!(
      window.WebGLRenderingContext &&
      (test.getContext('webgl2') || test.getContext('webgl'))
    );
  } catch (_err) {
    webglOK = false;
  }
  if (!webglOK) {
    showWebGLFallback();
    return;
  }

  const container = $('scene-container');
  if (!container) {
    showWebGLFallback();
    return;
  }

  // Content first (with a timeout so a slow fetch cannot stall the scene).
  const statusEl = $('loading-status');
  try {
    content = await Promise.race([
      loadContent(),
      new Promise((resolve) =>
        window.setTimeout(
          () =>
            resolve({
              profile: {},
              dialogues: {},
              projects: [],
              experiences: [],
              achievements: [],
              certifications: [],
              education: [],
              skills: [],
              research_interests: [],
              site: {},
            }),
          5000,
        ),
      ),
    ]);
  } catch (_err) {
    content = {
      profile: {},
      dialogues: {},
      projects: [],
      experiences: [],
      achievements: [],
      certifications: [],
      education: [],
      skills: [],
      research_interests: [],
      site: {},
    };
  }

  if (statusEl) statusEl.textContent = 'Building the room…';

  try {
    renderer = new THREE.WebGLRenderer({ antialias: true });
  } catch (_err) {
    showWebGLFallback();
    return;
  }
  renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, IS_MOBILE ? 1.5 : 2));
  renderer.setSize(container.clientWidth || 1, container.clientHeight || 1);
  renderer.shadowMap.enabled = true;
  renderer.shadowMap.type = THREE.PCFSoftShadowMap;
  container.appendChild(renderer.domElement);

  scene = new THREE.Scene();
  scene.background = new THREE.Color(0x0b1b3a);
  scene.fog = new THREE.Fog(0x0b1b3a, 18, 34);

  camera = new THREE.PerspectiveCamera(
    45,
    (container.clientWidth || 1) / (container.clientHeight || 1),
    0.1,
    100,
  );
  camera.position.copy(rig.position);
  camera.lookAt(rig.look);

  // Lights: hemisphere fill + ONE shadow-casting directional light.
  scene.add(new THREE.HemisphereLight(0xfff2dd, 0x1a2438, 0.9));
  shadowLight = new THREE.DirectionalLight(0xffe6b8, 1.6);
  shadowLight.position.set(5, 8, 4);
  shadowLight.castShadow = true;
  shadowLight.shadow.mapSize.set(2048, 2048);
  shadowLight.shadow.camera.left = -6;
  shadowLight.shadow.camera.right = 6;
  shadowLight.shadow.camera.top = 6;
  shadowLight.shadow.camera.bottom = -6;
  shadowLight.shadow.camera.near = 1;
  shadowLight.shadow.camera.far = 25;
  shadowLight.shadow.bias = -0.0005;
  scene.add(shadowLight);

  room = buildRoom(scene, content);
  avatar = createAvatar();
  scene.add(avatar.group);
  const entrance = zoneByKey('entrance');
  if (entrance && entrance.stand) {
    avatar.group.position.copy(entrance.stand);
  } else {
    avatar.group.position.set(0, 0, 2.2);
  }

  dialogue = new Dialogue($('dialogue-panel'));

  tour = new Tour({
    avatar,
    zones: room.zones,
    dialogue,
    rig,
    content,
    onZone: (zone) => {
      showZonePanel(zone.key);
      updateHUD(zone);
      updateTourProgress();
      playChime();
    },
    onTourEnd: () => {
      if (mode === 'tour') enterExplore();
    },
  });

  controls = createControls({
    renderer,
    camera,
    avatar,
    room,
    rig,
    onInteract: (zoneKey) => onZoneChosen(zoneKey),
    onEscape: () => closeAllPanels(),
  });

  buildZoneMenu();
  buildMinimap();
  const nameEl = $('hud-name');
  if (nameEl) {
    nameEl.textContent =
      (content && content.profile && content.profile.name) || 'Rakat Bin Ashraf';
  }

  // HUD / overlay wiring.
  const muteBtn = $('btn-mute');
  if (muteBtn) muteBtn.addEventListener('click', () => setMuted(!muted));
  setMuted(true);
  const qualitySel = $('quality-select');
  if (qualitySel) {
    qualitySel.addEventListener('change', () => applyQuality(qualitySel.value));
  }
  applyQuality('Auto');
  const fsBtn = $('btn-fullscreen');
  if (fsBtn) fsBtn.addEventListener('click', toggleFullscreen);
  const helpBtn = $('btn-help');
  if (helpBtn) helpBtn.addEventListener('click', () => toggleHelp(true));
  const helpClose = $('btn-close-help');
  if (helpClose) helpClose.addEventListener('click', () => toggleHelp(false));
  const skipBtn = $('btn-skip-intro');
  if (skipBtn) skipBtn.addEventListener('click', skipIntro);
  const tourBtn = $('btn-mode-tour');
  if (tourBtn) tourBtn.addEventListener('click', startTour);
  const exploreBtn = $('btn-mode-explore');
  if (exploreBtn) exploreBtn.addEventListener('click', enterExplore);
  const dlgNext = $('btn-dialogue-next');
  if (dlgNext) {
    dlgNext.addEventListener('click', () => {
      if (dialogue && !dialogue.next() && mode === 'tour' && tour) tour.next();
    });
  }
  const dlgClose = $('btn-dialogue-close');
  if (dlgClose) dlgClose.addEventListener('click', () => dialogue && dialogue.hide());
  const panelClose = $('btn-close-panel');
  if (panelClose) panelClose.addEventListener('click', hideZonePanel);
  const prevBtn = $('btn-tour-prev');
  if (prevBtn) prevBtn.addEventListener('click', () => tour && tour.prev());
  const nextBtn = $('btn-tour-next');
  if (nextBtn) {
    nextBtn.addEventListener('click', () => {
      if (!tour) return;
      if (tour.progress.index >= tour.progress.total - 1) {
        tour.exit();
      } else {
        tour.next();
      }
    });
  }
  const pauseBtn = $('btn-tour-pause');
  if (pauseBtn) {
    pauseBtn.addEventListener('click', () => {
      if (!tour) return;
      if (tour.isPaused) {
        tour.resume();
        pauseBtn.textContent = 'Pause';
      } else {
        tour.pause();
        pauseBtn.textContent = 'Resume';
      }
    });
  }
  const skipTourBtn = $('btn-tour-skip');
  if (skipTourBtn) skipTourBtn.addEventListener('click', () => tour && tour.skip());
  const exitTourBtn = $('btn-tour-exit');
  if (exitTourBtn) exitTourBtn.addEventListener('click', () => tour && tour.exit());
  const replayBtn = $('btn-tour-replay');
  if (replayBtn) replayBtn.addEventListener('click', () => tour && tour.replay());

  window.addEventListener('keydown', (e) => {
    if (e.key === 'Escape') closeAllPanels();
    else if (e.code === 'KeyM') setMuted(!muted);
    else if (e.code === 'KeyF') toggleFullscreen();
    else if (e.code === 'KeyH') toggleHelp();
  });

  window.addEventListener('resize', () => {
    if (!renderer || !camera) return;
    const w = container.clientWidth || 1;
    const h = container.clientHeight || 1;
    camera.aspect = w / h;
    camera.updateProjectionMatrix();
    renderer.setSize(w, h);
  });

  // Intro cinematic: dolly from (8,7,10) to the isometric default.
  mode = 'intro';
  const loading = $('loading-screen');
  if (loading) loading.hidden = true;
  if (REDUCED_MOTION) {
    skipIntro();
  } else {
    introT = 0;
    if (avatar && typeof avatar.setState === 'function') {
      try {
        avatar.setState('wave');
      } catch (_err) {
        /* cosmetic */
      }
    }
  }

  animate();
}

// ---------------------------------------------------------------- loop
const clock = new THREE.Clock();
let lastMinimapUpdate = 0;

function animate() {
  requestAnimationFrame(animate);
  const dt = Math.min(clock.getDelta(), 0.05);

  if (avatar && typeof avatar.update === 'function') {
    try {
      avatar.update(dt);
    } catch (_err) {
      /* avatar animation must not kill the loop */
    }
  }

  if (mode === 'intro' && !introDone) {
    introT += dt / 2.5;
    const t = Math.min(introT, 1);
    const eased = t * t * (3 - 2 * t);
    rig.position.lerpVectors(INTRO_CAM_POS, DEFAULT_CAM_POS, eased);
    if (t >= 1) skipIntro();
  } else if (mode === 'tour' && tour) {
    tour.update(dt);
  } else if (mode === 'explore' && controls) {
    controls.update(dt);
  }

  if (camera) {
    camera.position.copy(rig.position);
    camera.lookAt(rig.look);
  }

  const now = performance.now();
  if (now - lastMinimapUpdate > 120) {
    lastMinimapUpdate = now;
    updateMinimap();
  }

  if (renderer && scene && camera) renderer.render(scene, camera);
}

document.addEventListener('DOMContentLoaded', () => {
  init().catch(() => showWebGLFallback());
});
