// room.js — ROOM BUILDER owns this file only.
// Builds Rakat Ashraf's isometric bedroom-office (open south side) per 3d/CONTRACT.md.
// Vanilla Three.js ES module. All textures are canvas-generated in code.
// Professional facts (banner tagline, career wall, whiteboard goals, poster
// labels) come ONLY from ../content.json — see notes inline. No invented data.
import * as THREE from 'three';

export const ROOM = { minX: -3.6, maxX: 3.6, minZ: -2.6, maxZ: 2.6 };

// ---------------------------------------------------------------- palette
const COL = {
  wall: 0xE8E2D6,
  floorWood: 0x8A6B4A,
  floorDark: 0x6E5238,
  navy: 0x1E2A5A,
  navyLight: 0x3A4A8A,
  nightBlue: 0x0B1B3A,
  lampAmber: 0xFFB45E,
  purple: 0x7B5CFF,
  pink: 0xFF5C8A,
  charcoal: 0x2E3138,
  darkGray: 0x4A4D52,
  walnut: 0x5A4632,
  walnutDark: 0x46351F,
  white: 0xF5F2EA,
  black: 0x141414,
  gold: 0xD4AF37,
  terracotta: 0xB5654A,
  leaf: 0x3E7A3A,
  leafDark: 0x2E5E2A,
  slate: 0x1F2733,
  teal: 0x2E8B8B,
  orange: 0xE86A2C,
  beanbag: 0x232338,
};

// ------------------------------------------------------- tiny deterministic RNG
function rng(seed) {
  let s = seed >>> 0;
  return () => {
    s = (s * 1664525 + 1013904223) >>> 0;
    return s / 4294967296;
  };
}

// ------------------------------------------------------------ canvas helpers
function canvasTexture(w, h, draw, repeat) {
  const c = document.createElement('canvas');
  c.width = w;
  c.height = h;
  const ctx = c.getContext('2d');
  draw(ctx, w, h);
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = 4;
  if (repeat) {
    tex.wrapS = THREE.RepeatWrapping;
    tex.wrapT = THREE.RepeatWrapping;
    tex.repeat.set(repeat[0], repeat[1]);
  }
  return tex;
}

function wrapText(ctx, text, maxWidth) {
  const words = String(text).split(' ');
  const lines = [];
  let line = '';
  for (const w of words) {
    const test = line ? line + ' ' + w : w;
    if (ctx.measureText(test).width > maxWidth && line) {
      lines.push(line);
      line = w;
    } else {
      line = test;
    }
  }
  if (line) lines.push(line);
  return lines;
}

// Simplified world-map blobs (normalised coords, 0..1) — decorative only.
const CONTINENTS = [
  [0.21, 0.30, 0.14, 0.14], // North America
  [0.29, 0.66, 0.07, 0.17], // South America
  [0.55, 0.53, 0.09, 0.19], // Africa
  [0.56, 0.25, 0.07, 0.08], // Europe
  [0.74, 0.30, 0.16, 0.16], // Asia
  [0.84, 0.75, 0.07, 0.07], // Australia
];

function drawWorldMap(ctx, w, h, landColor, dotColor) {
  ctx.fillStyle = landColor;
  for (const [nx, ny, nrx, nry] of CONTINENTS) {
    ctx.beginPath();
    ctx.ellipse(nx * w, ny * h, nrx * w, nry * h, 0, 0, Math.PI * 2);
    ctx.fill();
  }
  // Glowing city dots (fixed seeded positions near the landmasses).
  const r = rng(7);
  ctx.fillStyle = dotColor;
  for (let i = 0; i < 26; i++) {
    const c = CONTINENTS[i % CONTINENTS.length];
    const x = (c[0] + (r() - 0.5) * c[2] * 1.4) * w;
    const y = (c[1] + (r() - 0.5) * c[3] * 1.4) * h;
    ctx.beginPath();
    ctx.arc(x, y, 2.5 + r() * 2, 0, Math.PI * 2);
    ctx.fill();
  }
}

// ------------------------------------------------------------- texture makers
function woodTexture() {
  return canvasTexture(512, 512, (ctx, w, h) => {
    ctx.fillStyle = '#8A6B4A';
    ctx.fillRect(0, 0, w, h);
    const r = rng(11);
    // Planks.
    for (let y = 0; y < h; y += 64) {
      ctx.fillStyle = 'rgba(0,0,0,0.18)';
      ctx.fillRect(0, y, w, 3);
      ctx.fillStyle = 'rgba(255,255,255,0.05)';
      ctx.fillRect(0, y + 3, w, 2);
      // Grain streaks.
      ctx.strokeStyle = 'rgba(60,40,20,0.25)';
      ctx.lineWidth = 1;
      for (let i = 0; i < 14; i++) {
        const gy = y + 6 + r() * 54;
        ctx.beginPath();
        ctx.moveTo(0, gy);
        ctx.bezierCurveTo(w * 0.3, gy + (r() - 0.5) * 8, w * 0.7, gy + (r() - 0.5) * 8, w, gy);
        ctx.stroke();
      }
      // Plank joints.
      const jx = r() * w;
      ctx.fillStyle = 'rgba(0,0,0,0.18)';
      ctx.fillRect(jx, y, 3, 64);
    }
  }, [3, 2]);
}

function checkTexture() {
  return canvasTexture(256, 256, (ctx, w, h) => {
    ctx.fillStyle = '#1E2A5A';
    ctx.fillRect(0, 0, w, h);
    ctx.strokeStyle = '#3A4A8A';
    ctx.lineWidth = 5;
    for (let i = 0; i <= 4; i++) {
      const p = (i * w) / 4;
      ctx.beginPath(); ctx.moveTo(p, 0); ctx.lineTo(p, h); ctx.stroke();
      ctx.beginPath(); ctx.moveTo(0, p); ctx.lineTo(w, p); ctx.stroke();
    }
    ctx.strokeStyle = 'rgba(255,255,255,0.35)';
    ctx.lineWidth = 1.5;
    for (let i = 0; i <= 8; i++) {
      const p = (i * w) / 8;
      ctx.beginPath(); ctx.moveTo(p, 0); ctx.lineTo(p, h); ctx.stroke();
      ctx.beginPath(); ctx.moveTo(0, p); ctx.lineTo(w, p); ctx.stroke();
    }
  }, [3, 2]);
}

function rugTexture() {
  return canvasTexture(512, 384, (ctx, w, h) => {
    ctx.fillStyle = '#1E2A5A';
    ctx.fillRect(0, 0, w, h);
    // Border.
    ctx.strokeStyle = '#8A93C8';
    ctx.lineWidth = 10;
    ctx.strokeRect(14, 14, w - 28, h - 28);
    ctx.strokeStyle = '#3A4A8A';
    ctx.lineWidth = 3;
    ctx.strokeRect(30, 30, w - 60, h - 60);
    // Diamond lattice.
    ctx.strokeStyle = 'rgba(200,205,240,0.55)';
    ctx.lineWidth = 2;
    const s = 48;
    for (let x = -h; x < w + h; x += s) {
      ctx.beginPath(); ctx.moveTo(x, 0); ctx.lineTo(x + h, h); ctx.stroke();
      ctx.beginPath(); ctx.moveTo(x + h, 0); ctx.lineTo(x, h); ctx.stroke();
    }
    // Small diamonds at lattice crossings.
    ctx.fillStyle = '#FFB45E';
    for (let x = s; x < w; x += s) {
      for (let y = s; y < h; y += s) {
        if (((x + y) / s) % 2 === 0) {
          ctx.save();
          ctx.translate(x, y);
          ctx.rotate(Math.PI / 4);
          ctx.fillRect(-5, -5, 10, 10);
          ctx.restore();
        }
      }
    }
  });
}

function windowTexture() {
  return canvasTexture(256, 384, (ctx, w, h) => {
    const g = ctx.createLinearGradient(0, 0, 0, h);
    g.addColorStop(0, '#060D24');
    g.addColorStop(0.7, '#0B1B3A');
    g.addColorStop(1, '#16294D');
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, w, h);
    // Stars.
    const r = rng(21);
    ctx.fillStyle = '#FFFFFF';
    for (let i = 0; i < 60; i++) {
      ctx.globalAlpha = 0.3 + r() * 0.7;
      ctx.fillRect(r() * w, r() * h * 0.55, 2, 2);
    }
    ctx.globalAlpha = 1;
    // Moon.
    ctx.fillStyle = '#F2EAD8';
    ctx.beginPath();
    ctx.arc(w * 0.78, h * 0.16, 18, 0, Math.PI * 2);
    ctx.fill();
    // City skyline with lit windows.
    ctx.fillStyle = '#050A18';
    let x = 0;
    while (x < w) {
      const bw = 22 + r() * 30;
      const bh = 40 + r() * 90;
      ctx.fillRect(x, h - bh, bw, bh);
      ctx.fillStyle = '#FFB45E';
      for (let wy = h - bh + 8; wy < h - 10; wy += 14) {
        for (let wx = x + 5; wx < x + bw - 6; wx += 11) {
          if (r() > 0.55) ctx.fillRect(wx, wy, 4, 6);
        }
      }
      ctx.fillStyle = '#050A18';
      x += bw + 4;
    }
  });
}

function lupusScreenTexture() {
  return canvasTexture(512, 320, (ctx, w, h) => {
    ctx.fillStyle = '#0B1B3A';
    ctx.fillRect(0, 0, w, h);
    ctx.fillStyle = '#7B5CFF';
    ctx.fillRect(0, 0, w, 6);
    ctx.fillStyle = '#FFFFFF';
    ctx.font = 'bold 40px Arial, sans-serif';
    ctx.fillText('Lupus Cortex', 24, 52);
    ctx.fillStyle = '#9FB4D8';
    ctx.font = '20px Arial, sans-serif';
    ctx.fillText('Urban Intelligence Dashboard', 24, 82);
    // Label chips (no invented numbers — labels only).
    const labels = ['Air Quality', 'Vegetation', 'Wellbeing'];
    ctx.font = 'bold 17px Arial, sans-serif';
    labels.forEach((t, i) => {
      const x = 24 + i * 160;
      ctx.fillStyle = '#1B2F5E';
      ctx.fillRect(x, 100, 142, 34);
      ctx.strokeStyle = '#7B5CFF';
      ctx.lineWidth = 1.5;
      ctx.strokeRect(x, 100, 142, 34);
      ctx.fillStyle = '#C9D6F2';
      ctx.fillText(t, x + 12, 123);
    });
    // Bar chart.
    const bars = [0.45, 0.7, 0.55, 0.9, 0.65, 0.8, 0.5];
    const bx = 24, by = 280, bw = 26, gap = 14, maxH = 110;
    bars.forEach((v, i) => {
      ctx.fillStyle = i % 2 ? '#4DD0E1' : '#7B5CFF';
      const bh = v * maxH;
      ctx.fillRect(bx + i * (bw + gap), by - bh, bw, bh);
    });
    // Line chart.
    ctx.strokeStyle = '#4DD0E1';
    ctx.lineWidth = 3;
    ctx.beginPath();
    const pts = [[290, 250], [330, 210], [370, 235], [410, 185], [450, 205], [488, 165]];
    pts.forEach(([x, y], i) => (i === 0 ? ctx.moveTo(x, y) : ctx.lineTo(x, y)));
    ctx.stroke();
    ctx.fillStyle = '#FFB45E';
    pts.forEach(([x, y]) => {
      ctx.beginPath();
      ctx.arc(x, y, 4, 0, Math.PI * 2);
      ctx.fill();
    });
    ctx.fillStyle = '#9FB4D8';
    ctx.font = '16px Arial, sans-serif';
    ctx.fillText('Trends', 290, 150);
  });
}

function mapScreenTexture() {
  return canvasTexture(512, 320, (ctx, w, h) => {
    ctx.fillStyle = '#0A1A33';
    ctx.fillRect(0, 0, w, h);
    drawWorldMap(ctx, w, h, '#1E6E6E', '#7B5CFF');
    // Highlight ring over South Asia / Bangladesh.
    ctx.strokeStyle = '#FFB45E';
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.arc(w * 0.72, h * 0.42, 16, 0, Math.PI * 2);
    ctx.stroke();
    ctx.fillStyle = '#FFB45E';
    ctx.beginPath();
    ctx.arc(w * 0.72, h * 0.42, 5, 0, Math.PI * 2);
    ctx.fill();
    // Title bar.
    ctx.fillStyle = 'rgba(5,10,24,0.75)';
    ctx.fillRect(0, 0, w, 54);
    ctx.fillStyle = '#FFFFFF';
    ctx.font = 'bold 30px Arial, sans-serif';
    ctx.fillText('AgriFusion BD', 18, 36);
    ctx.fillStyle = '#9FB4D8';
    ctx.font = '17px Arial, sans-serif';
    ctx.fillText('NASA Satellite Data · Bangladesh', 250, 36);
  });
}

function bannerTexture() {
  return canvasTexture(1024, 192, (ctx, w, h) => {
    ctx.fillStyle = '#141824';
    ctx.fillRect(0, 0, w, h);
    drawWorldMap(ctx, 300, h, '#2A3247', '#4A5568');
    ctx.fillStyle = '#FFFFFF';
    ctx.font = 'bold 76px Arial, sans-serif';
    ctx.fillText('Rakat Ashraf', 320, 96);
    ctx.fillStyle = '#FFB45E';
    ctx.font = '30px Arial, sans-serif';
    // Role line from content.json profile.role ("CSE Student · Product & Data · AI").
    ctx.fillText('Product · Data · AI', 322, 152);
    ctx.fillStyle = '#7B5CFF';
    ctx.fillRect(320, 168, 220, 4);
  });
}

function signTexture() {
  return canvasTexture(512, 256, (ctx, w, h) => {
    ctx.fillStyle = '#1A1A22';
    ctx.fillRect(0, 0, w, h);
    ctx.fillStyle = '#FFB45E';
    ctx.shadowColor = '#FFB45E';
    ctx.shadowBlur = 22;
    ctx.font = 'bold 64px Arial, sans-serif';
    ctx.fillText('Build.', 36, 78);
    ctx.fillText('Innovate.', 36, 148);
    ctx.fillText('Lead.', 36, 218);
    ctx.shadowBlur = 0;
  });
}

// The 3 REAL goals — from CONTRACT.md / content.json. Never add others.
const REAL_GOALS = [
  'BMI 23 — lean athletic build',
  'Money under control — debt-free with savings',
  'Parallel skill growth: blockchain / cybersecurity / design / sales',
];

function whiteboardTexture() {
  return canvasTexture(512, 384, (ctx, w, h) => {
    ctx.fillStyle = '#FAFAF7';
    ctx.fillRect(0, 0, w, h);
    ctx.strokeStyle = '#D8D8D2';
    ctx.lineWidth = 2;
    for (let y = 0; y < h; y += 32) {
      ctx.beginPath(); ctx.moveTo(0, y); ctx.lineTo(w, y); ctx.stroke();
    }
    ctx.fillStyle = '#1F2733';
    ctx.font = 'bold 44px Arial, sans-serif';
    ctx.fillText('Goals', 28, 56);
    ctx.strokeStyle = '#7B5CFF';
    ctx.lineWidth = 3;
    ctx.beginPath(); ctx.moveTo(28, 70); ctx.lineTo(150, 70); ctx.stroke();
    ctx.font = '26px Arial, sans-serif';
    ctx.fillStyle = '#22303F';
    let y = 118;
    for (const goal of REAL_GOALS) {
      ctx.strokeStyle = '#22303F';
      ctx.lineWidth = 2.5;
      ctx.strokeRect(30, y - 24, 24, 24);
      const lines = wrapText(ctx, goal, w - 100);
      lines.forEach((ln, i) => ctx.fillText(ln, 68, y + i * 32));
      y += lines.length * 32 + 26;
    }
  });
}

// Career wall — 7 experiences, org + role only. Values mirror content.json;
// buildRoom() prefers live content when passed, so the board cannot drift.
const CAREER_ROWS = [
  ['ManyDial', 'Business Development Manager Intern'],
  ['Hult Prize at BAUET', 'Chief of Operations'],
  ['Dhulikona Bangladesh', 'Managing Director'],
  ['Bangladesh Brain Bee', 'Advisor'],
  ['Nuralis AI', 'Product Designer Intern'],
  ['Futuregen Bangladesh', 'Assistant Director of Graphics'],
  ['Inception Games Ltd.', 'BAUET Campus Ambassador'],
];

function careerTexture(rows) {
  const list = Array.isArray(rows) && rows.length > 0 ? rows : CAREER_ROWS;
  return canvasTexture(512, 640, (ctx, w, h) => {
    ctx.fillStyle = '#1F2733';
    ctx.fillRect(0, 0, w, h);
    ctx.fillStyle = '#FFB45E';
    ctx.font = 'bold 40px Arial, sans-serif';
    ctx.fillText('Career Wall', 28, 58);
    ctx.fillStyle = '#7B5CFF';
    ctx.fillRect(28, 74, 150, 4);
    let y = 128;
    for (const [org, role] of list) {
      ctx.fillStyle = '#FFB45E';
      ctx.beginPath();
      ctx.arc(38, y - 8, 6, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#FFFFFF';
      ctx.font = 'bold 28px Arial, sans-serif';
      ctx.fillText(org, 58, y);
      ctx.fillStyle = '#B9C4D8';
      ctx.font = '22px Arial, sans-serif';
      ctx.fillText(role, 58, y + 30);
      y += 72;
    }
  });
}

function posterAITexture() {
  return canvasTexture(256, 384, (ctx, w, h) => {
    ctx.fillStyle = '#0B1B3A';
    ctx.fillRect(0, 0, w, h);
    const r = rng(31);
    const nodes = [];
    for (let i = 0; i < 14; i++) nodes.push([30 + r() * (w - 60), 30 + r() * 190]);
    ctx.strokeStyle = 'rgba(77,208,225,0.5)';
    ctx.lineWidth = 1.5;
    for (let i = 0; i < nodes.length; i++) {
      for (let j = i + 1; j < nodes.length; j++) {
        const dx = nodes[i][0] - nodes[j][0];
        const dy = nodes[i][1] - nodes[j][1];
        if (dx * dx + dy * dy < 90 * 90) {
          ctx.beginPath(); ctx.moveTo(nodes[i][0], nodes[i][1]); ctx.lineTo(nodes[j][0], nodes[j][1]); ctx.stroke();
        }
      }
    }
    ctx.fillStyle = '#4DD0E1';
    for (const [x, y] of nodes) {
      ctx.beginPath(); ctx.arc(x, y, 5, 0, Math.PI * 2); ctx.fill();
    }
    ctx.fillStyle = '#FFFFFF';
    ctx.font = 'bold 72px Arial, sans-serif';
    ctx.fillText('AI', 24, 310);
    ctx.fillStyle = '#9FB4D8';
    ctx.font = '20px Arial, sans-serif';
    ctx.fillText('Safety & Governance', 24, 344);
  });
}

function posterSpaceTexture() {
  return canvasTexture(256, 384, (ctx, w, h) => {
    ctx.fillStyle = '#060D24';
    ctx.fillRect(0, 0, w, h);
    const r = rng(41);
    ctx.fillStyle = '#FFFFFF';
    for (let i = 0; i < 50; i++) {
      ctx.globalAlpha = 0.3 + r() * 0.7;
      ctx.fillRect(r() * w, r() * h * 0.6, 2, 2);
    }
    ctx.globalAlpha = 1;
    // Earth arc.
    ctx.fillStyle = '#2E6FB0';
    ctx.beginPath();
    ctx.arc(w / 2, h + 60, 150, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#3E8E5A';
    ctx.beginPath();
    ctx.ellipse(w * 0.4, h - 40, 45, 22, 0.4, 0, Math.PI * 2);
    ctx.fill();
    ctx.beginPath();
    ctx.ellipse(w * 0.65, h - 70, 30, 16, -0.3, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#FFFFFF';
    ctx.font = 'bold 30px Arial, sans-serif';
    ctx.fillText('NASA', 24, 60);
    ctx.fillText('Space Apps', 24, 96);
    ctx.fillStyle = '#FFB45E';
    ctx.font = 'bold 20px Arial, sans-serif';
    ctx.fillText('2nd Runner-Up', 24, 140);
    ctx.fillStyle = '#C9D6F2';
    ctx.font = '18px Arial, sans-serif';
    ctx.fillText('Khulna · 2024', 24, 166);
  });
}

function posterGamingTexture() {
  return canvasTexture(256, 384, (ctx, w, h) => {
    ctx.fillStyle = '#141824';
    ctx.fillRect(0, 0, w, h);
    // Neon gamepad outline.
    ctx.strokeStyle = '#7B5CFF';
    ctx.lineWidth = 6;
    ctx.shadowColor = '#7B5CFF';
    ctx.shadowBlur = 16;
    ctx.beginPath();
    ctx.roundRect(28, 90, 200, 110, 40);
    ctx.stroke();
    ctx.fillStyle = '#FF5C8A';
    ctx.beginPath(); ctx.arc(78, 140, 10, 0, Math.PI * 2); ctx.fill();
    ctx.beginPath(); ctx.arc(178, 140, 10, 0, Math.PI * 2); ctx.fill();
    ctx.beginPath(); ctx.arc(178, 168, 10, 0, Math.PI * 2); ctx.fill();
    ctx.beginPath(); ctx.arc(150, 154, 10, 0, Math.PI * 2); ctx.fill();
    ctx.shadowBlur = 0;
    ctx.fillStyle = '#FFFFFF';
    ctx.font = 'bold 30px Arial, sans-serif';
    ctx.fillText('Inception', 24, 270);
    ctx.fillText('Games', 24, 306);
    ctx.fillStyle = '#9FB4D8';
    ctx.font = '18px Arial, sans-serif';
    ctx.fillText('Campus Ambassador · BAUET', 24, 342);
  });
}

// ============================================================================
// buildRoom
// ============================================================================
export function buildRoom(scene, content) {
  // Career rows come from live content.json when available (published only),
  // so the wall texture can never drift from the zone panels.
  const careerRows =
    content && Array.isArray(content.experiences)
      ? content.experiences
          .filter((e) => e && e.status !== 'draft' && e.status !== 'archived')
          .map((e) => [e.organization || '', e.title || ''])
          .filter(([org, role]) => org && role)
      : [];
  const careerRowsFinal = careerRows.length > 0 ? careerRows : CAREER_ROWS;
  const group = new THREE.Group();
  group.name = 'room';
  scene.add(group);

  const interactables = [];

  // ---- geometry caches (reuse) ----
  const geoCache = new Map();
  function boxGeo(w, h, d) {
    const k = `b${w}|${h}|${d}`;
    if (!geoCache.has(k)) geoCache.set(k, new THREE.BoxGeometry(w, h, d));
    return geoCache.get(k);
  }
  function planeGeo(w, h) {
    const k = `p${w}|${h}`;
    if (!geoCache.has(k)) geoCache.set(k, new THREE.PlaneGeometry(w, h));
    return geoCache.get(k);
  }
  function cylGeo(rt, rb, h, seg = 20) {
    const k = `c${rt}|${rb}|${h}|${seg}`;
    if (!geoCache.has(k)) geoCache.set(k, new THREE.CylinderGeometry(rt, rb, h, seg));
    return geoCache.get(k);
  }
  function sphGeo(r, ws = 20, hs = 14) {
    const k = `s${r}|${ws}|${hs}`;
    if (!geoCache.has(k)) geoCache.set(k, new THREE.SphereGeometry(r, ws, hs));
    return geoCache.get(k);
  }

  // ---- shared materials ----
  const M = {
    wall: new THREE.MeshStandardMaterial({ color: COL.wall, roughness: 0.95 }),
    floor: new THREE.MeshStandardMaterial({ map: woodTexture(), roughness: 0.8 }),
    walnut: new THREE.MeshStandardMaterial({ color: COL.walnut, roughness: 0.8 }),
    walnutDark: new THREE.MeshStandardMaterial({ color: COL.walnutDark, roughness: 0.85 }),
    charcoal: new THREE.MeshStandardMaterial({ color: COL.charcoal, roughness: 0.7 }),
    darkGray: new THREE.MeshStandardMaterial({ color: COL.darkGray, roughness: 0.6, metalness: 0.2 }),
    black: new THREE.MeshStandardMaterial({ color: COL.black, roughness: 0.6 }),
    white: new THREE.MeshStandardMaterial({ color: COL.white, roughness: 0.7 }),
    navy: new THREE.MeshStandardMaterial({ color: COL.navy, roughness: 0.9 }),
    check: new THREE.MeshStandardMaterial({ map: checkTexture(), roughness: 0.9 }),
    gold: new THREE.MeshStandardMaterial({ color: COL.gold, roughness: 0.25, metalness: 0.9 }),
    terracotta: new THREE.MeshStandardMaterial({ color: COL.terracotta, roughness: 0.9 }),
    leaf: new THREE.MeshStandardMaterial({ color: COL.leaf, roughness: 0.9 }),
    leafDark: new THREE.MeshStandardMaterial({ color: COL.leafDark, roughness: 0.9 }),
    orange: new THREE.MeshStandardMaterial({ color: COL.orange, roughness: 0.5 }),
    beanbag: new THREE.MeshStandardMaterial({ color: COL.beanbag, roughness: 0.95 }),
    frame: new THREE.MeshStandardMaterial({ color: 0x2A2A30, roughness: 0.5 }),
    glass: new THREE.MeshBasicMaterial({ map: windowTexture() }),
    lampGlow: new THREE.MeshStandardMaterial({
      color: COL.lampAmber, emissive: COL.lampAmber, emissiveIntensity: 1.6, roughness: 0.4,
    }),
    neonPurple: new THREE.MeshStandardMaterial({
      color: COL.purple, emissive: COL.purple, emissiveIntensity: 2.0, roughness: 0.4,
    }),
    neonPink: new THREE.MeshStandardMaterial({
      color: COL.pink, emissive: COL.pink, emissiveIntensity: 2.0, roughness: 0.4,
    }),
  };

  function screenMat(tex) {
    return new THREE.MeshStandardMaterial({
      map: tex, emissive: 0xffffff, emissiveMap: tex, emissiveIntensity: 0.85, roughness: 0.4,
    });
  }
  function canvasMat(tex, emissiveIntensity = 0) {
    const m = new THREE.MeshStandardMaterial({ map: tex, roughness: 0.85 });
    if (emissiveIntensity > 0) {
      m.emissive = new THREE.Color(0xffffff);
      m.emissiveMap = tex;
      m.emissiveIntensity = emissiveIntensity;
    }
    return m;
  }

  // ---- mesh helpers ----
  function add(parent, geo, mat, name, x, y, z, rotY = 0, rotX = 0, rotZ = 0) {
    const m = new THREE.Mesh(geo, mat);
    m.name = name;
    m.position.set(x, y, z);
    m.rotation.set(rotX, rotY, rotZ);
    parent.add(m);
    return m;
  }
  function tag(mesh, zoneKey) {
    mesh.userData.zoneKey = zoneKey;
    interactables.push(mesh);
    return mesh;
  }

  // ============================================================ SHELL
  // Floor (top surface y = 0).
  add(group, boxGeo(8.3, 0.1, 6.3), M.floor, 'floor', 0, -0.05, 0);
  // North wall (z = -3) built around the window opening x -0.3..1.5, y 1.2..2.4.
  add(group, boxGeo(3.7, 3.0, 0.15), M.wall, 'wallNorthLeft', -2.15, 1.5, -3.075);
  add(group, boxGeo(2.5, 3.0, 0.15), M.wall, 'wallNorthRight', 2.75, 1.5, -3.075);
  add(group, boxGeo(1.8, 1.2, 0.15), M.wall, 'wallNorthBelowWindow', 0.6, 0.6, -3.075);
  add(group, boxGeo(1.8, 0.6, 0.15), M.wall, 'wallNorthAboveWindow', 0.6, 2.7, -3.075);
  // West + east walls. NO south wall (open side).
  add(group, boxGeo(0.15, 3.0, 6.3), M.wall, 'wallWest', -4.075, 1.5, 0);
  add(group, boxGeo(0.15, 3.0, 6.3), M.wall, 'wallEast', 4.075, 1.5, 0);
  // Baseboards.
  add(group, boxGeo(8.0, 0.12, 0.03), M.white, 'baseboardNorth', 0, 0.06, -2.91);
  add(group, boxGeo(0.03, 0.12, 6.0), M.white, 'baseboardWest', -3.91, 0.06, 0);
  add(group, boxGeo(0.03, 0.12, 6.0), M.white, 'baseboardEast', 3.91, 0.06, 0);

  // Night window: frame + glass (city lights drawn in the canvas texture).
  add(group, boxGeo(1.94, 0.07, 0.06), M.frame, 'windowFrameTop', 0.6, 2.42, -2.96);
  add(group, boxGeo(1.94, 0.07, 0.06), M.frame, 'windowFrameBottom', 0.6, 1.18, -2.96);
  add(group, boxGeo(0.07, 1.31, 0.06), M.frame, 'windowFrameLeft', -0.33, 1.8, -2.96);
  add(group, boxGeo(0.07, 1.31, 0.06), M.frame, 'windowFrameRight', 1.53, 1.8, -2.96);
  add(group, boxGeo(0.04, 1.2, 0.04), M.frame, 'windowMullion', 0.6, 1.8, -2.94);
  add(group, planeGeo(1.8, 1.2), M.glass, 'windowGlass', 0.6, 1.8, -2.98);

  // ============================================================ BED (south-west)
  const bed = new THREE.Group();
  bed.name = 'bedGroup';
  bed.position.set(-2.7, 0, 1.7);
  group.add(bed);
  add(bed, boxGeo(2.0, 0.28, 1.5), M.walnutDark, 'bedFrame', 0, 0.14, 0);
  add(bed, boxGeo(0.1, 1.0, 1.5), M.walnutDark, 'bedHeadboard', -1.02, 0.5, 0);
  add(bed, boxGeo(1.9, 0.18, 1.42), M.white, 'bedMattress', 0, 0.37, 0);
  add(bed, boxGeo(1.25, 0.1, 1.46), M.check, 'bedBlanket', 0.32, 0.46, 0);
  add(bed, boxGeo(0.5, 0.14, 0.62), M.check, 'bedPillowLeft', -0.68, 0.52, -0.36, 0, 0, 0.18);
  add(bed, boxGeo(0.5, 0.14, 0.62), M.check, 'bedPillowRight', -0.68, 0.52, 0.36, 0, 0, 0.18);
  add(bed, boxGeo(0.34, 0.34, 0.13), M.navy, 'bedThrowPillow', -0.6, 0.58, 0, 0, 0, 0.25);

  // Bedside table + warm spherical lamp.
  add(group, boxGeo(0.4, 0.5, 0.4), M.walnut, 'bedsideTable', -3.68, 0.25, 0.75);
  add(group, cylGeo(0.06, 0.08, 0.08), M.black, 'bedsideLampBase', -3.68, 0.54, 0.75);
  add(group, sphGeo(0.11), M.lampGlow, 'bedsideLampGlobe', -3.68, 0.68, 0.75);

  // ============================================================ DESK + WORKSTATION
  const desk = new THREE.Group();
  desk.name = 'deskGroup';
  desk.position.set(0.6, 0, -2.55);
  group.add(desk);
  add(desk, boxGeo(2.0, 0.06, 0.7), M.walnut, 'deskTop', 0, 0.74, 0);
  add(desk, boxGeo(0.06, 0.72, 0.65), M.walnutDark, 'deskLegLeft', -0.95, 0.37, 0);
  add(desk, boxGeo(0.06, 0.72, 0.65), M.walnutDark, 'deskLegRight', 0.95, 0.37, 0);
  add(desk, boxGeo(0.5, 0.6, 0.6), M.walnutDark, 'deskDrawers', 0.7, 0.32, 0);
  add(desk, boxGeo(0.55, 0.03, 0.2), M.black, 'deskKeyboard', 0, 0.79, 0.2);
  add(desk, boxGeo(0.06, 0.03, 0.1), M.black, 'deskMouse', 0.55, 0.79, 0.2);
  add(desk, cylGeo(0.045, 0.04, 0.1), M.terracotta, 'deskMug', -0.85, 0.82, 0.2);
  // Stack of books on the desk.
  add(desk, boxGeo(0.3, 0.05, 0.22), M.navy, 'deskBook1', -0.8, 0.8, -0.22);
  add(desk, boxGeo(0.26, 0.04, 0.2), M.orange, 'deskBook2', -0.8, 0.845, -0.22, 0.15);
  // Desk lamp (warm globe).
  add(desk, cylGeo(0.07, 0.09, 0.05), M.black, 'deskLampBase', 0.88, 0.795, -0.23);
  add(desk, sphGeo(0.09), M.lampGlow, 'deskLampGlobe', 0.88, 0.92, -0.23);
  // Small desk plant.
  add(desk, cylGeo(0.07, 0.05, 0.1), M.terracotta, 'deskPlantPot', 0.9, 0.82, 0.12);
  add(desk, sphGeo(0.09), M.leaf, 'deskPlantFoliage', 0.9, 0.95, 0.12);

  // Dual monitors (each: bezel + emissive screen + stand).
  function monitor(name, x, rotY, screenTex) {
    const g = new THREE.Group();
    g.name = name + 'Group';
    g.position.set(x, 0, -2.72);
    g.rotation.y = rotY;
    group.add(g);
    add(g, boxGeo(0.64, 0.4, 0.03), M.black, name + 'Bezel', 0, 1.16, 0);
    const screen = add(g, planeGeo(0.6, 0.36), screenMat(screenTex), name + 'Screen', 0, 1.16, 0.017);
    add(g, boxGeo(0.05, 0.2, 0.04), M.black, name + 'StandNeck', 0, 0.88, -0.02);
    add(g, boxGeo(0.26, 0.02, 0.16), M.black, name + 'StandFoot', 0, 0.78, 0);
    return screen;
  }
  const monitorLupusScreen = monitor('monitorLupus', 0.15, 0.12, lupusScreenTexture());
  const monitorMapScreen = monitor('monitorMap', 1.05, -0.12, mapScreenTexture());

  // Ergonomic black office chair (facing the desk, i.e. north).
  const chair = new THREE.Group();
  chair.name = 'officeChair';
  chair.position.set(0.6, 0, -1.75);
  group.add(chair);
  add(chair, boxGeo(0.5, 0.08, 0.5), M.black, 'chairSeat', 0, 0.45, 0);
  add(chair, boxGeo(0.5, 0.62, 0.08), M.black, 'chairBackrest', 0, 0.82, 0.24, 0, 0, 0);
  chair.children[1].rotation.x = 0.12;
  add(chair, cylGeo(0.04, 0.04, 0.42), M.darkGray, 'chairPole', 0, 0.24, 0);
  add(chair, cylGeo(0.3, 0.32, 0.04), M.darkGray, 'chairBase', 0, 0.03, 0);
  add(chair, boxGeo(0.06, 0.04, 0.4), M.black, 'chairArmLeft', -0.27, 0.62, 0);
  add(chair, boxGeo(0.06, 0.04, 0.4), M.black, 'chairArmRight', 0.27, 0.62, 0);

  // ============================================================ BOOKSHELVES (west wall)
  function bookshelf(name, x, z, width, shelfYs) {
    const g = new THREE.Group();
    g.name = name + 'Group';
    g.position.set(x, 0, z);
    group.add(g);
    const half = width / 2;
    const sideL = add(g, boxGeo(0.34, 2.0, 0.06), M.walnut, name + 'SideSouth', 0, 1.0, -half + 0.03);
    add(g, boxGeo(0.34, 2.0, 0.06), M.walnut, name + 'SideNorth', 0, 1.0, half - 0.03);
    add(g, boxGeo(0.34, 0.05, width), M.walnut, name + 'Top', 0, 1.98, 0);
    add(g, boxGeo(0.34, 0.05, width), M.walnut, name + 'Bottom', 0, 0.05, 0);
    for (let i = 0; i < shelfYs.length; i++) {
      add(g, boxGeo(0.32, 0.04, width - 0.08), M.walnut, `${name}Shelf${i + 1}`, 0, shelfYs[i], 0);
    }
    return { group: g, sideInner: sideL, shelfYs, width };
  }
  const shelfWest = bookshelf('bookshelfWest', -3.82, 0.0, 1.1, [0.45, 0.95, 1.45]);
  const shelfNW = bookshelf('bookshelfNW', -3.82, -2.5, 0.9, [0.5, 1.05]);

  // Books as ONE InstancedMesh across both shelves (varied colours/heights).
  const bookGeo = new THREE.BoxGeometry(0.22, 1, 0.055);
  const bookMat = new THREE.MeshStandardMaterial({ roughness: 0.85 });
  const bookSpots = [];
  function planBooks(shelf, count) {
    const r = rng(shelf.width * 100 + 5);
    for (const sy of shelf.shelfYs) {
      let z = -shelf.width / 2 + 0.12;
      while (z < shelf.width / 2 - 0.1) {
        const bw = 0.045 + r() * 0.03;
        const bh = 0.26 + r() * 0.09;
        bookSpots.push({ x: shelf.group.position.x, y: sy + 0.02 + bh / 2, z: shelf.group.position.z + z + bw / 2, h: bh, w: bw, lean: r() > 0.92 ? (r() - 0.5) * 0.25 : 0 });
        z += bw + 0.008;
        if (bookSpots.length > 90) break;
      }
    }
  }
  planBooks(shelfWest, 0);
  planBooks(shelfNW, 0);
  const books = new THREE.InstancedMesh(bookGeo, bookMat, bookSpots.length);
  books.name = 'books';
  const dummy = new THREE.Object3D();
  const bookPalette = [0x8A2E2E, 0x2E5E8A, 0x2E6E4A, 0xC8A03A, 0x5A3A7A, 0xB5654A, 0x3A3A3A, 0x7A8A99];
  const br = rng(99);
  bookSpots.forEach((b, i) => {
    dummy.position.set(b.x, b.y, b.z);
    dummy.scale.set(1, b.h, b.w / 0.055);
    dummy.rotation.set(0, 0, b.lean);
    dummy.updateMatrix();
    books.setMatrixAt(i, dummy.matrix);
    books.setColorAt(i, new THREE.Color(bookPalette[Math.floor(br() * bookPalette.length)]));
  });
  books.instanceMatrix.needsUpdate = true;
  if (books.instanceColor) books.instanceColor.needsUpdate = true;
  group.add(books);

  // ============================================================ WALL FEATURES
  // "Build. Innovate. Lead." illuminated sign — west wall above the bed.
  add(group, boxGeo(0.06, 0.62, 1.9), M.black, 'signBacking', -3.93, 2.35, 1.7);
  const signSurface = add(
    group, planeGeo(1.8, 0.55),
    canvasMat(signTexture(), 1.4), 'signBuild', -3.89, 2.35, 1.7, Math.PI / 2
  );

  // "Rakat Ashraf" banner with world map — north wall above the window.
  add(group, boxGeo(2.8, 0.5, 0.05), M.black, 'bannerBacking', 0.6, 2.66, -2.94);
  const bannerSurface = add(
    group, planeGeo(2.7, 0.45),
    canvasMat(bannerTexture(), 0.35), 'bannerRakat', 0.6, 2.66, -2.91
  );

  // Career wall board — west wall, north section (7 verified roles).
  add(group, boxGeo(0.05, 1.2, 1.6), M.walnutDark, 'careerBoardBacking', -3.94, 1.6, -1.35);
  const careerSurface = add(
    group, planeGeo(1.5, 1.1),
    canvasMat(careerTexture(careerRowsFinal), 0.15), 'careerBoard', -3.91, 1.6, -1.35, Math.PI / 2
  );

  // Goals whiteboard — east wall (the 3 REAL goals only).
  add(group, boxGeo(0.06, 1.32, 1.94), M.darkGray, 'whiteboardFrame', 3.93, 1.6, -0.5);
  const whiteboardSurface = add(
    group, planeGeo(1.82, 1.2),
    canvasMat(whiteboardTexture(), 0.08), 'whiteboard', 3.89, 1.6, -0.5, -Math.PI / 2
  );

  // Posters — north wall, west of the window (verified labels only).
  const posterAI = add(group, planeGeo(0.72, 1.0), canvasMat(posterAITexture(), 0.25), 'posterAI', -2.7, 1.7, -2.92);
  const posterSpace = add(group, planeGeo(0.72, 1.0), canvasMat(posterSpaceTexture(), 0.25), 'posterSpace', -1.9, 1.7, -2.92);
  const posterGaming = add(group, planeGeo(0.72, 1.0), canvasMat(posterGamingTexture(), 0.25), 'posterGaming', -1.1, 1.7, -2.92);

  // ============================================================ TROPHY SHELF (north wall, east)
  add(group, boxGeo(1.1, 0.05, 0.32), M.walnut, 'trophyShelf', 2.7, 1.72, -2.86);
  const trophyProfile = [
    new THREE.Vector2(0.0, 0), new THREE.Vector2(0.09, 0), new THREE.Vector2(0.09, 0.02),
    new THREE.Vector2(0.035, 0.03), new THREE.Vector2(0.03, 0.16), new THREE.Vector2(0.05, 0.2),
    new THREE.Vector2(0.11, 0.26), new THREE.Vector2(0.115, 0.3), new THREE.Vector2(0.1, 0.32),
    new THREE.Vector2(0.0, 0.32),
  ];
  const trophyGeo = new THREE.LatheGeometry(trophyProfile, 20);
  const trophy1 = add(group, trophyGeo, M.gold, 'trophyNASA', 2.35, 1.745, -2.86);
  const trophy2 = add(group, trophyGeo, M.gold, 'trophyTechFair', 2.7, 1.745, -2.86);
  const trophy3 = add(group, trophyGeo, M.gold, 'trophyFuturegen', 3.05, 1.745, -2.86);

  // ============================================================ ROCKET (NE corner shelf, east wall)
  add(group, boxGeo(0.34, 0.05, 0.9), M.walnut, 'rocketShelf', 3.82, 1.5, -2.3);
  const rocket = new THREE.Group();
  rocket.name = 'rocketGroup';
  rocket.position.set(3.68, 1.525, -2.3);
  group.add(rocket);
  const rocketBody = add(rocket, cylGeo(0.09, 0.09, 0.42), M.white, 'rocketBody', 0, 0.21, 0);
  add(rocket, new THREE.ConeGeometry(0.09, 0.18, 20), M.orange, 'rocketNose', 0, 0.51, 0);
  for (let i = 0; i < 3; i++) {
    const a = (i / 3) * Math.PI * 2;
    add(rocket, boxGeo(0.02, 0.18, 0.1), M.orange, `rocketFin${i + 1}`,
      Math.sin(a) * 0.09, 0.09, Math.cos(a) * 0.09, a);
  }
  add(rocket, cylGeo(0.035, 0.035, 0.02, 12), new THREE.MeshStandardMaterial({ color: COL.nightBlue, roughness: 0.2, metalness: 0.4 }),
    'rocketWindow', 0.09, 0.32, 0, 0, 0, Math.PI / 2);

  // ============================================================ RUG + COFFEE TABLE
  const rug = add(group, planeGeo(3.4, 2.4),
    new THREE.MeshStandardMaterial({ map: rugTexture(), roughness: 0.95 }),
    'rug', 0, 0.012, 0.6, 0, -Math.PI / 2);
  const coffeeTable = new THREE.Group();
  coffeeTable.name = 'coffeeTableGroup';
  coffeeTable.position.set(0, 0, 0.9);
  group.add(coffeeTable);
  const coffeeTableTop = add(coffeeTable, boxGeo(1.15, 0.05, 0.62), M.walnut, 'coffeeTableTop', 0, 0.38, 0);
  add(coffeeTable, boxGeo(0.05, 0.36, 0.56), M.walnutDark, 'coffeeTableLegLeft', -0.5, 0.19, 0);
  add(coffeeTable, boxGeo(0.05, 0.36, 0.56), M.walnutDark, 'coffeeTableLegRight', 0.5, 0.19, 0);
  add(coffeeTable, boxGeo(0.32, 0.05, 0.24), M.navy, 'coffeeTableBook1', -0.2, 0.43, 0);
  add(coffeeTable, boxGeo(0.28, 0.04, 0.22), M.orange, 'coffeeTableBook2', -0.2, 0.475, 0, 0.2);
  add(coffeeTable, cylGeo(0.06, 0.045, 0.09), M.terracotta, 'coffeeTablePlantPot', 0.35, 0.45, 0.1);
  add(coffeeTable, sphGeo(0.08), M.leaf, 'coffeeTablePlant', 0.35, 0.56, 0.1);

  // ============================================================ BEANBAGS (east / south-east)
  function beanbag(name, x, z, symbolMat) {
    const g = new THREE.Group();
    g.name = name + 'Group';
    g.position.set(x, 0, z);
    group.add(g);
    const bag = add(g, sphGeo(0.45, 24, 18), M.beanbag, name, 0, 0.27, 0);
    bag.scale.set(1, 0.62, 1);
    const symbol = add(g, new THREE.TorusGeometry(0.15, 0.02, 10, 28), symbolMat,
      name + 'NeonSymbol', 0, 0.52, 0, 0, -Math.PI / 2 + 0.35, 0);
    symbol.rotation.x = -Math.PI / 2 + 0.35;
    return { bag, symbol };
  }
  const bb1 = beanbag('beanbagPurple', 2.9, 1.6, M.neonPurple);
  const bb2 = beanbag('beanbagPink', 2.2, 2.3, M.neonPink);

  // ============================================================ PLANTS (corners + desk)
  function plant(name, x, z, scale = 1) {
    const g = new THREE.Group();
    g.name = name + 'Group';
    g.position.set(x, 0, z);
    group.add(g);
    add(g, cylGeo(0.16 * scale, 0.12 * scale, 0.28 * scale), M.terracotta, name, 0, 0.14 * scale, 0);
    add(g, sphGeo(0.22 * scale), M.leaf, name + 'Foliage1', 0, 0.45 * scale, 0);
    add(g, sphGeo(0.15 * scale), M.leafDark, name + 'Foliage2', 0.12 * scale, 0.58 * scale, 0.06 * scale);
    add(g, sphGeo(0.13 * scale), M.leaf, name + 'Foliage3', -0.11 * scale, 0.55 * scale, -0.05 * scale);
  }
  plant('plantSW', -3.55, 2.65);
  plant('plantSE', 3.55, 2.65);

  // ============================================================ LIGHTING (emissive + 2 cheap PointLights, NO shadows)
  const lampLight1 = new THREE.PointLight(COL.lampAmber, 5, 6, 2);
  lampLight1.name = 'lampLightBedside';
  lampLight1.position.set(-3.5, 1.1, 0.75);
  group.add(lampLight1);
  const lampLight2 = new THREE.PointLight(COL.purple, 3, 5, 2);
  lampLight2.name = 'lampLightDesk';
  lampLight2.position.set(0.6, 1.8, -2.0);
  group.add(lampLight2);

  // ============================================================ ZONES A–H
  const zones = [
    {
      id: 'A', key: 'entrance', title: 'Entrance — About Me',
      stand: new THREE.Vector3(0, 0, 2.2),
      cameraPos: new THREE.Vector3(3.5, 2.6, 5.5),
      cameraLook: new THREE.Vector3(0, 1.0, 2.0),
      focus: bannerSurface,
    },
    {
      id: 'B', key: 'projects', title: 'Workstation — Projects',
      stand: new THREE.Vector3(0.6, 0, -1.3),
      cameraPos: new THREE.Vector3(2.4, 2.3, 0.6),
      cameraLook: new THREE.Vector3(0.6, 1.2, -2.7),
      focus: monitorLupusScreen,
    },
    {
      id: 'C', key: 'experience', title: 'Career Wall — Experience',
      stand: new THREE.Vector3(-3.0, 0, -1.0),
      cameraPos: new THREE.Vector3(-0.9, 2.0, 0.4),
      cameraLook: new THREE.Vector3(-3.9, 1.6, -1.35),
      focus: careerSurface,
    },
    {
      id: 'D', key: 'achievements', title: 'Trophy Cabinet — Achievements',
      stand: new THREE.Vector3(2.6, 0, -2.0),
      cameraPos: new THREE.Vector3(1.0, 2.1, 0.3),
      cameraLook: new THREE.Vector3(3.0, 1.7, -2.7),
      focus: trophy2,
    },
    {
      id: 'E', key: 'skills', title: 'Bookshelves — Skills',
      stand: new THREE.Vector3(-2.8, 0, 0.3),
      cameraPos: new THREE.Vector3(-0.6, 2.0, 1.8),
      cameraLook: new THREE.Vector3(-3.8, 1.2, 0.0),
      focus: shelfWest.sideInner,
    },
    {
      id: 'F', key: 'interests', title: 'Posters — Interests',
      stand: new THREE.Vector3(-1.6, 0, -2.2),
      cameraPos: new THREE.Vector3(0.4, 2.0, -0.2),
      cameraLook: new THREE.Vector3(-1.9, 1.6, -2.9),
      focus: posterSpace,
    },
    {
      id: 'G', key: 'goals', title: 'Whiteboard — Goals',
      stand: new THREE.Vector3(2.9, 0, -0.5),
      cameraPos: new THREE.Vector3(1.0, 2.0, 1.3),
      cameraLook: new THREE.Vector3(3.9, 1.6, -0.5),
      focus: whiteboardSurface,
    },
    {
      id: 'H', key: 'contact', title: 'Contact — Say Hello',
      stand: new THREE.Vector3(0, 0, 2.4),
      cameraPos: new THREE.Vector3(3.2, 2.6, 5.2),
      cameraLook: new THREE.Vector3(0, 1.0, 0.9),
      focus: coffeeTableTop,
    },
  ];

  // ============================================================ INTERACTABLES
  tag(bannerSurface, 'entrance');
  tag(monitorLupusScreen, 'projects');
  tag(monitorMapScreen, 'projects');
  tag(careerSurface, 'experience');
  tag(signSurface, 'experience');
  tag(trophy1, 'achievements');
  tag(trophy2, 'achievements');
  tag(trophy3, 'achievements');
  tag(rocketBody, 'achievements');
  tag(shelfWest.sideInner, 'skills');
  tag(shelfNW.sideInner, 'skills');
  tag(books, 'skills');
  tag(posterAI, 'interests');
  tag(posterSpace, 'interests');
  tag(posterGaming, 'interests');
  tag(bb1.bag, 'interests');
  tag(bb1.symbol, 'interests');
  tag(bb2.bag, 'interests');
  tag(bb2.symbol, 'interests');
  tag(whiteboardSurface, 'goals');
  tag(coffeeTableTop, 'contact');
  tag(rug, 'contact');

  // Every zone focus carries its zone key.
  for (const z of zones) z.focus.userData.zoneKey = z.key;

  // ============================================================ OBSTACLES (collision circles)
  // Note: the office chair is intentionally NOT an obstacle — zone B's
  // contract stand (0.6, 0, -1.6) is the chair position (avatar sits there).
  const obstacles = [
    { x: -3.15, z: 1.7, r: 0.85 },  // bed (head half; two circles fit the
    { x: -2.25, z: 1.7, r: 0.85 },  //   2.0 x 1.5 frame better than one fat
                                    //   circle, which would swallow zone E's stand)
    { x: 0.6, z: -2.55, r: 0.85 },  // desk (r keeps B stand 1.25 m clear)
    { x: -3.82, z: 0.0, r: 0.7 },   // bookshelf west
    { x: -3.82, z: -2.5, r: 0.6 },  // bookshelf NW
    { x: -3.68, z: 0.75, r: 0.4 },  // bedside table
    { x: 0, z: 0.9, r: 0.75 },      // coffee table
    { x: 2.9, z: 1.6, r: 0.55 },    // beanbag 1
    { x: 2.2, z: 2.3, r: 0.55 },    // beanbag 2
    { x: 3.68, z: -2.3, r: 0.5 },   // rocket shelf
    { x: 2.7, z: -2.86, r: 0.4 },   // trophy shelf
    { x: -3.55, z: 2.65, r: 0.4 },  // plant SW
    { x: 3.55, z: 2.65, r: 0.4 },   // plant SE
  ];

  return { group, zones, obstacles, interactables };
}
