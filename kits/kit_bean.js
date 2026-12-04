// kit_bean.js — char.bean (alias char.stick): stickman western 2D (cabeza ovalada enorme) en tarjeta (billboard) dentro del mundo 3D.
// Mismos canales, poses, emotes, acciones y habla sincronizada que el stickman anterior; cambia solo el dibujo (Canvas2D, contorno grueso color tinta + sombreado plano).
import { register, EASE } from '../engine/core.js';

const D = Math.PI / 180;

// ── canales de pose (todos en grados salvo indicación) ──
// shX: abducción del brazo (0 colgando, 90 lateral, 180 arriba) · fwX: elevación frontal · elX: codo · hpX: cadera adelante · lgX: apertura pierna · knX: rodilla
const BASE = { shL: 8, shR: 8, fwL: 0, fwR: 0, elL: 10, elR: 10, hpL: 0, hpR: 0, lgL: 4, lgR: 4, knL: 0, knR: 0, lean: 0, twist: 0, sway: 0, hRx: 0, hRy: 0, hRz: 0,
  smile: 0.5, mouth: 0, mw: 1, brA: 0, brY: 0, brL: 0, eye: 1, eyeL: 1, eyeX: 0, eyeY: 0, blush: 0, pupil: 1, lid: 0, teeth: 0, tongue: 0, sweat: 0, worry: 0 };

export const POSES = {
  stand: {},
  relaxed: { shL: 14, shR: 14, elL: 25, elR: 25, sway: 2 },
  cheer: { shL: 160, shR: 160, elL: 15, elR: 15, smile: 1, mouth: 0.5, lean: -4 },
  victory: { shL: 150, shR: 150, elL: 0, elR: 0, lgL: 14, lgR: 14, lean: -6, smile: 1, mouth: 0.4 },
  armsOut: { shL: 90, shR: 90, elL: 0, elR: 0 },
  hips: { shL: 40, shR: 40, elL: 110, elR: 110, fwL: 0, fwR: 0, lgL: 8, lgR: 8 },
  point: { shR: 20, fwR: 90, elR: 0 },
  pointUp: { shR: 165, elR: 0, fwR: 0 },
  shrug: { shL: 35, shR: 35, elL: 95, elR: 95, fwL: 15, fwR: 15, hRz: 8, smile: -0.1, brY: 0.03, brA: -14 },
  think: { shR: 10, fwR: 60, elR: 110, shL: 14, elL: 30, hRz: 6, hRx: -6, smile: 0, brL: 0.04, eyeX: 0.6, eyeY: 0.6 },
  arms_crossed: { shL: 10, shR: 10, fwL: 60, fwR: 60, elL: 125, elR: 125, smile: 0.1 },
  facepalm: { shR: 5, fwR: 100, elR: 80, hRx: 22, smile: -0.4, eye: 0.3, lean: 6 },
  hands_head: { shL: 130, shR: 130, fwL: 20, fwR: 20, elL: 120, elR: 120, smile: -0.5, mouth: 0.5, brA: -10, brY: 0.04 },
  scared: { shL: 25, shR: 25, fwL: 55, fwR: 55, elL: 120, elR: 120, lean: -4, hRx: -4, smile: -0.5, mouth: 0.7, mw: 0.8, brA: -18, brY: 0.05, eye: 1.3 },
  sad: { shL: 4, shR: 4, elL: 8, elR: 8, lean: 14, hRx: 22, smile: -0.8, brA: -16, brY: 0.02, eye: 0.85 },
  angry: { shL: 22, shR: 22, fwL: 35, fwR: 35, elL: 100, elR: 100, lean: 8, smile: -0.7, brA: 22, mouth: 0.15, eye: 0.8 },
  flex: { shL: 80, shR: 80, elL: 140, elR: 140, fwL: 10, fwR: 10, lgL: 10, lgR: 10, smile: 0.9, lean: -3 },
  sit: { hpL: 90, hpR: 90, knL: 90, knR: 90, shL: 12, shR: 12, elL: 40, elR: 40, fwL: 20, fwR: 20, lgL: 3, lgR: 3 },
  sit_type: { hpL: 90, hpR: 90, knL: 90, knR: 90, shL: 12, shR: 12, fwL: 55, fwR: 55, elL: 85, elR: 85, lean: 8, hRx: 10 },
  crouch: { hpL: 55, hpR: 55, knL: 105, knR: 105, lean: 25, fwL: 30, fwR: 30, shL: 15, shR: 15, elL: 50, elR: 50 },
  run: { lean: 12, elL: 90, elR: 90, fwL: 30, fwR: -30, shL: 6, shR: 6 },
  slump: { lean: 28, hRx: 28, shL: 2, shR: 2, elL: 5, elR: 5, smile: -0.4, eye: 0.5, knL: 8, knR: 8, hpL: 6, hpR: 6 },
  proud: { lean: -8, hRx: -8, shL: 35, shR: 35, elL: 100, elR: 100, smile: 0.7, brY: 0.02, hpL: 0, lgL: 9, lgR: 9 },
  salute: { shR: 15, fwR: 130, elR: 55, smile: 0.2 },
  hold: { shR: 14, fwR: 55, elR: 75, shL: 10, elL: 15 },
  hold2: { shL: 18, shR: 18, fwL: 60, fwR: 60, elL: 70, elR: 70 },
  carry: { shL: 12, shR: 12, fwL: 70, fwR: 70, elL: 60, elR: 60, lean: -3 },
  sleep: { lean: 18, hRx: 25, shL: 3, shR: 3, eye: 0.05, smile: 0.1, sway: 3 },
  reach: { shR: 25, fwR: 150, elR: 0, lean: 10 },
  lookup: { hRx: -24, smile: 0.2 },
  tpose: { shL: 90, shR: 90, elL: 0, elR: 0 },
};

export const EMOTES = {
  neutral: { smile: 0.1, mouth: 0, mw: 1, brA: 0, brY: 0, brL: 0, eye: 1, blush: 0 },
  happy: { smile: 0.9, mouth: 0, brY: 0.02, eye: 1, blush: 0.3 },
  laugh: { smile: 1, mouth: 0.8, mw: 1.2, eye: 0.25, brY: 0.03, blush: 0.5 },
  sad: { smile: -0.8, mouth: 0, brA: -16, brY: 0.02, eye: 0.85 },
  cry: { smile: -1, mouth: 0.45, mw: 1.1, brA: -20, brY: 0.03, eye: 0.4 },
  angry: { smile: -0.7, mouth: 0.15, brA: 24, brY: -0.01, eye: 0.8 },
  surprised: { smile: 0, mouth: 0.75, mw: 0.7, brY: 0.07, eye: 1.35 },
  scared: { smile: -0.5, mouth: 0.6, mw: 0.9, brA: -20, brY: 0.06, eye: 1.3 },
  smug: { smile: 0.7, mouth: 0, brL: 0.05, brA: 6, eye: 0.7, eyeX: 0.5 },
  sleepy: { smile: 0, mouth: 0, eye: 0.12, brY: -0.01 },
  think: { smile: 0, mouth: 0, brL: 0.04, eye: 1, eyeX: 0.7, eyeY: 0.6 },
  love: { smile: 0.9, mouth: 0, blush: 1, brY: 0.03, eye: 1.15 },
  confused: { smile: -0.15, mouth: 0, brL: 0.06, brA: -8, eyeX: -0.5 },
  wink: { smile: 0.8, eyeL: 0.05, blush: 0.2 },
  deadpan: { smile: 0, mouth: 0, eye: 0.7 },
  panic: { smile: -0.4, mouth: 0, teeth: 1, mw: 1.1, brA: -20, brY: 0.07, eye: 1.4, pupil: 0.4, sweat: 1, worry: 1 },
  malice: { smile: 0.8, lid: 0.5, brA: 20, brL: 0.03, eyeX: 0.4 },
  calm: { smile: 0.4, lid: 0.45 },
  tense: { smile: 0.5, teeth: 1, brA: -10, brL: 0.04, pupil: 0.7, sweat: 1 },
  gag: { smile: 0.8, tongue: 1, eyeL: 0.05 },
  excited: { smile: 1, mouth: 0.55, mw: 1.1, brY: 0.06, eye: 1.25, blush: 0.4 },
};

export const HATS = ['none', 'widebrim', 'sheriff', 'visor', 'cap', 'tophat', 'crown', 'beanie', 'party', 'santa', 'helmet', 'cowboy', 'chef', 'headband'];
export const HAIRS = ['none', 'short', 'spiky', 'long', 'bun', 'mohawk'];
export const GLASSES = ['none', 'round', 'shades', 'nerd'];
export const OUTFITS = ['none', 'fringe', 'sheriff', 'tshirt', 'suit', 'dress', 'hoodie', 'vest'];

const POSE_KEYS = Object.keys(BASE);
const emoteKeys = ['smile', 'mouth', 'mw', 'brA', 'brY', 'brL', 'eye', 'eyeL', 'eyeX', 'eyeY', 'blush', 'pupil', 'lid', 'teeth', 'tongue', 'sweat', 'worry'];
// Orden de llegada al cambiar de pose: primero el apoyo (cadera/piernas), luego
// el torso, después los brazos y por último la cabeza. Crea un pequeño "overlap"
// que evita que todo el cuerpo se mueva como un bloque rígido.
const POSE_ORDER = ['lean', 'twist', 'sway', 'hpL', 'hpR', 'knL', 'knR', 'shL', 'shR', 'fwL', 'fwR', 'elL', 'elR', 'hRx', 'hRy', 'hRz'];

function wordMouth(ws, t) {
  for (const w of ws) {
    if (t >= w.s - 0.02 && t <= w.e + 0.03) {
      const u = Math.min(1, Math.max(0, (t - w.s) / Math.max(0.05, w.e - w.s)));
      const syl = Math.max(1, Math.round(w.n.length / 2.6));
      const v = Math.abs(Math.sin(u * Math.PI * syl));
      return 0.18 + 0.7 * v ** 0.8;
    }
  }
  return 0;
}

// ───────────────────────── render 2D de la tarjeta (estilo "2D en mundo 3D") ─────────────────────────
// Esqueleto 3D (mismos canales que siempre) → proyección ortográfica con el giro respecto a la cámara → dibujo Canvas2D en una tarjeta 600×1000.
// Cabeza ovalada (~45 % de la altura), torso cápsula, piernas gruesas largas sin pies, manos de guante, contorno color tinta uniforme y sombreado plano según el sol.
const INK = '#241726';
const LW = 12;
const SHADE = 'rgba(40,30,90,.24)', LIGHT = 'rgba(255,255,255,.22)';
let LSIDE = 1; // 1 = luz desde la derecha de pantalla
const U = { HW: 270, HH: 325, LEG: 135, FOOT: 8, TORSO: 150, SH_Y: 118, SH_W: 40, HIP_W: 24, ARM1: 100, ARM2: 95, GROUND: 975, CX: 300, CW: 600, CHT: 1000 };
const K = 1.9 / 735; // metros por px de tarjeta (adulto = 735 px = 1.9 m)
const cosS = (a) => [Math.cos(a), Math.sin(a)];
const Rx = (a) => { const [c, s] = cosS(a); return [[1, 0, 0], [0, c, -s], [0, s, c]]; };
const Ry = (a) => { const [c, s] = cosS(a); return [[c, 0, s], [0, 1, 0], [-s, 0, c]]; };
const Rz = (a) => { const [c, s] = cosS(a); return [[c, -s, 0], [s, c, 0], [0, 0, 1]]; };
const mm = (A, B) => A.map((r) => [0, 1, 2].map((j) => r[0] * B[0][j] + r[1] * B[1][j] + r[2] * B[2][j]));
const mv = (M, v) => [M[0][0] * v[0] + M[0][1] * v[1] + M[0][2] * v[2], M[1][0] * v[0] + M[1][1] * v[1] + M[1][2] * v[2], M[2][0] * v[0] + M[2][1] * v[1] + M[2][2] * v[2]];
const ad = (a, b) => [a[0] + b[0], a[1] + b[1], a[2] + b[2]];
const wrap180 = (x) => ((x % 360) + 540) % 360 - 180;

function hash(s) { let h = 2166136261; for (let i = 0; i < s.length; i++) { h ^= s.charCodeAt(i); h = Math.imul(h, 16777619); } return h >>> 0; }
function blinkClosed(inst, t) { // parpadeos cada 0.5–2.3 s, duran 4 frames (determinista por id)
  const b = inst.blinks;
  while (b.last < t + 4) { b.last += 0.5 + b.rnd() * 1.8; b.list.push(b.last); }
  for (let i = b.list.length - 1; i >= 0; i--) { if (b.list[i] <= t) return t - b.list[i] < 4 / 30; }
  return false;
}
const lcg = (seed) => { let s = seed || 1; return () => ((s = (Math.imul(s, 1664525) + 1013904223) >>> 0) / 4294967296); };

// ── primitivas de dibujo con contorno uniforme y terminaciones redondeadas ──
function inkShape(g, path, fill, lw = LW) {
  g.fillStyle = fill; path(); g.fill();
  g.lineWidth = lw; g.strokeStyle = INK; g.lineJoin = 'round'; g.lineCap = 'round'; path(); g.stroke();
}
function limb(g, pts, w, col) {
  const line = (dx = 0) => { g.beginPath(); g.moveTo(pts[0].x + dx, pts[0].y); for (let i = 1; i < pts.length; i++) g.lineTo(pts[i].x + dx, pts[i].y); };
  g.lineCap = 'round'; g.lineJoin = 'round';
  g.strokeStyle = INK; g.lineWidth = w + 2 * LW - 4; line(); g.stroke();
  g.strokeStyle = col || INK; g.lineWidth = w; line(); g.stroke();
  if (w > 14) { g.strokeStyle = SHADE; g.lineWidth = w * 0.42; line(-LSIDE * w * 0.26); g.stroke(); g.strokeStyle = LIGHT; g.lineWidth = w * 0.14; line(LSIDE * w * 0.22); g.stroke(); }
}
const beanPath = (g, W, H) => { g.beginPath(); g.ellipse(0, 0, W / 2, H / 2, 0, 0, Math.PI * 2); g.closePath(); }; // cabeza ovalada
function drawHair(g, p, W, H, phase) { // phase 'back' | 'front'
  const hc = p.hairColor, kind = p.hair; if (!hc || kind === 'none') return;
  const fill = (path) => inkShape(g, path, hc, LW - 3);
  if (phase === 'back') {
    if (kind === 'long') fill(() => { g.beginPath(); g.moveTo(-W * 0.55, -H * 0.2); g.quadraticCurveTo(-W * 0.62, H * 0.75, -W * 0.3, H * 0.8); g.lineTo(W * 0.3, H * 0.8); g.quadraticCurveTo(W * 0.62, H * 0.75, W * 0.55, -H * 0.2); g.quadraticCurveTo(0, -H * 0.9, -W * 0.55, -H * 0.2); g.closePath(); });
    return;
  }
  if (kind === 'mohawk') { for (let i = 0; i < 5; i++) { const x = (i - 2) * 22; fill(() => { g.beginPath(); g.moveTo(x - 14, -H * 0.4); g.lineTo(x, -H * (0.72 + (i % 2) * 0.08)); g.lineTo(x + 14, -H * 0.4); g.closePath(); }); } return; }
  g.save(); beanPath(g, W, H); g.clip();
  fill(() => { g.beginPath(); g.moveTo(-W, -H); g.lineTo(W, -H); g.lineTo(W, -H * 0.2); g.quadraticCurveTo(W * 0.3, -H * 0.36, 0, -H * 0.16); g.quadraticCurveTo(-W * 0.3, -H * 0.38, -W, -H * 0.2); g.closePath(); });
  g.restore();
  if (kind === 'spiky') for (let i = 0; i < 5; i++) { const x = (i - 2) * 38; fill(() => { g.beginPath(); g.moveTo(x - 22, -H * 0.42); g.lineTo(x + (i - 2) * 6, -H * (0.74 - Math.abs(i - 2) * 0.06)); g.lineTo(x + 22, -H * 0.42); g.closePath(); }); }
  if (kind === 'bun') fill(() => { g.beginPath(); g.arc(0, -H * 0.62, W * 0.17, 0, 7); });
}
function drawHat(g, p, W, H) {
  const hc = p.hatColor, k = p.hat; if (!k || k === 'none') return;
  const f = (path, col = hc) => inkShape(g, path, col, LW - 2);
  const top = -H * 0.46;
  const dome = (r, y, c = hc) => f(() => { g.beginPath(); g.ellipse(0, y, r, r * 0.8, 0, Math.PI, 0); g.closePath(); }, c);
  const rect = (x, y, w, h, c = hc, r = 8) => f(() => { g.beginPath(); g.roundRect(x, y, w, h, r); }, c);
  switch (k) {
    case 'widebrim': case 'sheriff': {
      const col = k === 'sheriff' && hc === '#3b6fd6' ? '#ecdcb4' : k === 'widebrim' && hc === '#3b6fd6' ? '#1b181d' : hc;
      const band = p.hatBand || (k === 'sheriff' ? '#7a4a2c' : '#e0a92e');
      f(() => { g.beginPath(); g.moveTo(-W * 0.8, top + 12); g.quadraticCurveTo(-W * 0.55, top + 58, 0, top + 50); g.quadraticCurveTo(W * 0.55, top + 58, W * 0.8, top + 12); g.quadraticCurveTo(W * 0.4, top + 22, 0, top + 18); g.quadraticCurveTo(-W * 0.4, top + 22, -W * 0.8, top + 12); g.closePath(); }, col);
      const crown = () => { g.beginPath(); g.moveTo(-W * 0.37, top + 32); g.quadraticCurveTo(-W * 0.4, top - 80, -W * 0.22, top - 82); g.quadraticCurveTo(0, top - 50, W * 0.22, top - 82); g.quadraticCurveTo(W * 0.4, top - 80, W * 0.37, top + 32); g.quadraticCurveTo(0, top + 46, -W * 0.37, top + 32); g.closePath(); };
      f(crown, col);
      g.save(); crown(); g.clip(); g.fillStyle = band; g.fillRect(-W, top + 4, W * 2, 26); g.restore();
      g.lineWidth = LW; g.strokeStyle = INK; crown(); g.stroke();
      break;
    }
    case 'visor': f(() => { g.beginPath(); g.moveTo(-W * 0.5, top + 62); g.quadraticCurveTo(0, top + 30, W * 0.5, top + 62); g.quadraticCurveTo(W * 0.72, top + 118, 0, top + 108); g.quadraticCurveTo(-W * 0.72, top + 118, -W * 0.5, top + 62); g.closePath(); }, hc === '#3b6fd6' ? '#3f9e6a' : hc); break;
    case 'cap': dome(W * 0.5, top + 30); rect(-W * 0.1, top + 22, W * 0.62, 14, hc, 6); break;
    case 'tophat': rect(-W * 0.62, top + 10, W * 1.24, 18); rect(-W * 0.36, top - 120, W * 0.72, 134); rect(-W * 0.36, top - 14, W * 0.72, 22, p.accent || '#d62839', 2); break;
    case 'crown': f(() => { g.beginPath(); g.moveTo(-W * 0.36, top + 24); g.lineTo(-W * 0.4, top - 44); g.lineTo(-W * 0.2, top - 14); g.lineTo(0, top - 56); g.lineTo(W * 0.2, top - 14); g.lineTo(W * 0.4, top - 44); g.lineTo(W * 0.36, top + 24); g.closePath(); }, '#ffd23f'); break;
    case 'beanie': dome(W * 0.54, top + 36); rect(-W * 0.54, top + 28, W * 1.08, 28, hc, 12); f(() => { g.beginPath(); g.arc(0, top - 40, 20, 0, 7); }, '#ffffff'); break;
    case 'party': f(() => { g.beginPath(); g.moveTo(-W * 0.26, top + 30); g.lineTo(6, top - 130); g.lineTo(W * 0.26, top + 30); g.closePath(); }); f(() => { g.beginPath(); g.arc(6, top - 134, 13, 0, 7); }, '#ffd23f'); break;
    case 'santa': f(() => { g.beginPath(); g.moveTo(-W * 0.5, top + 36); g.quadraticCurveTo(-W * 0.2, top - 120, W * 0.45, top - 70); g.lineTo(W * 0.5, top + 36); g.closePath(); }, '#d62839'); rect(-W * 0.54, top + 24, W * 1.08, 26, '#ffffff', 12); f(() => { g.beginPath(); g.arc(W * 0.46, top - 66, 20, 0, 7); }, '#ffffff'); break;
    case 'helmet': dome(W * 0.58, top + 44); rect(-W * 0.58, top + 36, W * 1.16, 20, hc, 8); break;
    case 'cowboy': f(() => { g.beginPath(); g.ellipse(0, top + 30, W * 0.82, 20, 0, 0, 7); }); rect(-W * 0.34, top - 50, W * 0.68, 84, hc, 22); break;
    case 'chef': rect(-W * 0.4, top - 30, W * 0.8, 64, '#ffffff', 10); f(() => { g.beginPath(); g.ellipse(0, top - 52, W * 0.5, 44, 0, 0, 7); }, '#ffffff'); break;
    case 'headband': rect(-W * 0.5, top + 34, W, 18, hc, 8); break;
    default: break;
  }
}

function drawFace(g, F) { // F: {at(lx,ly)→{x,y,v,sx,rot}, B, blink, open, p, W, H, t}
  const { B, p, W, H } = F, at = F.at;
  const feat = (lx, ly, fn, minV = 0.12) => { const q = at(lx, ly); if (q.v < minV) return; g.save(); g.translate(q.x, q.y); g.rotate(q.rot); g.scale(q.sx, 1); fn(); g.restore(); };
  const eyeOpen = Math.max(0.04, B.eye ?? 1) * (F.blink ? 0.08 : 1);
  const sep = W * 0.17, EY = -4;
  g.lineCap = 'round'; g.lineJoin = 'round';
  // suciedad / textura de piel
  if (p.dirt) { const r = lcg(41); g.fillStyle = 'rgba(120,78,52,.4)'; for (let i = 0; i < 26; i++) feat((r() - 0.5) * W * 0.8, 20 + r() * H * 0.3, () => { g.beginPath(); g.arc(0, 0, 2 + r() * 3.5, 0, 7); g.fill(); }); }
  if ((B.blush || 0) > 0.05) for (const s of [-1, 1]) feat(s * W * 0.28, 42, () => { g.globalAlpha = Math.min(1, B.blush) * 0.45; g.fillStyle = '#ef7d7a'; g.beginPath(); g.ellipse(0, 0, 24, 14, 0, 0, 7); g.fill(); });
  for (const sgn of [-1, 1]) {
    const k = sgn === 1 ? 1 : (B.eyeL ?? 1), e = eyeOpen * k;
    const big = Math.min(1.4, Math.max(1, B.eye ?? 1)), r = 35 * big;
    feat(sgn * sep, EY, () => {
      g.strokeStyle = INK; g.lineWidth = LW;
      if (e < 0.28) { g.beginPath(); g.moveTo(-26, 4); g.quadraticCurveTo(0, (B.eye ?? 1) > 0.2 && !F.blink ? -14 : 10, 26, 4); g.stroke(); return; }
      const ry = r * Math.min(1, e);
      const ball = () => { g.beginPath(); g.ellipse(0, 0, r, ry, 0, 0, 7); };
      g.fillStyle = '#ffffff'; ball(); g.fill();
      g.save(); ball(); g.clip();
      g.fillStyle = INK; g.beginPath(); g.arc((B.eyeX || 0) * r * 0.45, -(B.eyeY || 0) * ry * 0.45 + ry * 0.15, 9 * Math.max(0.3, B.pupil ?? 1), 0, 7); g.fill();
      const lid = Math.max(0, Math.min(0.85, B.lid || 0));
      if (lid > 0.02) { const y = -ry + 2 * ry * lid; g.fillStyle = p.skin; g.fillRect(-r - 4, -ry - 4, 2 * r + 8, y + ry + 4); g.beginPath(); g.moveTo(-r, y); g.lineTo(r, y); g.stroke(); }
      g.restore(); ball(); g.stroke();
    });
    const by = EY - 58 * big - (B.brY || 0) * 367 - (sgn === 1 ? (B.brL || 0) * 367 : 0) + (e < 0.3 ? 20 : 0) + (B.lid || 0) * 22;
    feat(sgn * sep, by, () => { g.rotate(-sgn * (B.brA || 0) * D); g.strokeStyle = INK; g.lineWidth = 22; g.beginPath(); g.moveTo(-30, 2); g.quadraticCurveTo(0, -6, 30, sgn * 2); g.stroke(); }, 0.08);
    if ((B.worry || 0) > 0.3) feat(sgn * (sep + 50), EY + 38, () => { g.strokeStyle = INK; g.lineWidth = 4; for (let i = 0; i < 2; i++) { g.beginPath(); g.moveTo(-10, i * 12); g.quadraticCurveTo(0, i * 12 + 7, 10, i * 12); g.stroke(); } });
  }
  if (p.nose) feat(0, 38, () => { g.strokeStyle = INK; g.lineWidth = 6; g.beginPath(); g.arc(0, 0, 10, 0.2, Math.PI * 0.9); g.stroke(); });
  const smile = Math.max(-1, Math.min(1.3, B.smile ?? 0.1)), open = F.open, mw = B.mw ?? 1, MY = p.mustache ? 96 : 82;
  feat(0, MY, () => {
    g.strokeStyle = INK; g.lineWidth = LW - 2;
    if (open > 0.07) {
      const rx = 32 * mw * (smile > 0.5 ? 1.2 : 1), ry = Math.max(5, open * 34);
      const m = () => { g.beginPath(); g.ellipse(0, ry * 0.4, rx, ry, 0, 0, 7); };
      g.fillStyle = '#3a1218'; m(); g.fill(); g.save(); m(); g.clip(); g.fillStyle = '#ff7a90'; g.beginPath(); g.ellipse(0, ry * 1.2, rx * 0.65, ry * 0.55, 0, 0, 7); g.fill(); g.restore(); m(); g.stroke();
    } else if ((B.teeth || 0) > 0.5) { // rejilla de dientes
      const w = 52 * mw;
      const m = () => { g.beginPath(); g.roundRect(-w, -17, w * 2, 36, 16); };
      g.fillStyle = '#ffffff'; m(); g.fill(); g.lineWidth = 4; g.beginPath(); g.moveTo(-w, 1); g.lineTo(w, 1); for (let x = -w + w / 3; x < w - 4; x += w / 3) { g.moveTo(x, -17); g.lineTo(x, 19); } g.stroke(); g.lineWidth = LW - 2; m(); g.stroke();
    } else { g.beginPath(); g.moveTo(-34 * mw, 0); g.quadraticCurveTo(0, smile * 40, 34 * mw, -(B.lid || 0) * 16); g.stroke(); }
    if ((B.tongue || 0) > 0.4) { const y = smile * 18; g.fillStyle = '#ff7a90'; g.beginPath(); g.moveTo(-2, y); g.quadraticCurveTo(-4, y + 46, 18, y + 44); g.quadraticCurveTo(40, y + 40, 32, y - 2); g.closePath(); g.fill(); g.stroke(); }
  });
  if (p.mustache) feat(0, 66, () => { // manillar: las puntas siguen a la sonrisa
    const lift = smile * 22;
    g.fillStyle = p.mustacheColor; g.strokeStyle = INK; g.lineWidth = 6;
    for (const s of [-1, 1]) { g.beginPath(); g.moveTo(0, -10); g.bezierCurveTo(s * 34, -24, s * 52, 12, s * 78, -lift - 6); g.quadraticCurveTo(s * 90, -lift - 24, s * 76, -lift - 22); g.bezierCurveTo(s * 104, -lift - 18, s * 80, 28 - lift * 0.4, s * 46, 20); g.quadraticCurveTo(s * 18, 20, 0, 6); g.closePath(); g.fill(); g.stroke(); }
  });
  if (p.straw) feat(30, MY + 4, () => { g.strokeStyle = INK; g.lineWidth = 11; g.beginPath(); g.moveTo(0, 0); g.quadraticCurveTo(50, 8, 100, 44); g.stroke(); g.strokeStyle = '#e8c25a'; g.lineWidth = 5; g.stroke(); });
  if ((B.sweat || 0) > 0.3) feat(W * 0.34, -66, () => { g.fillStyle = '#8fd0ff'; g.strokeStyle = INK; g.lineWidth = 5; g.beginPath(); g.moveTo(0, -30); g.quadraticCurveTo(22, 4, 14, 16); g.quadraticCurveTo(0, 30, -14, 16); g.quadraticCurveTo(-22, 4, 0, -30); g.fill(); g.stroke(); }, 0.05);
}

function drawCard(inst, B, ctx2) {
  const { g, S, th, p, extra, t, hipY, pose } = ctx2;
  const W = U.HW, H = U.HH;
  g.setTransform(S, 0, 0, S, 0, 0); g.clearRect(0, 0, U.CW, U.CHT);
  const Y = Ry(th), Rt = pose.Rt;
  // la cabeza gira menos que el cuerpo (cartoon: caras casi siempre legibles); de espaldas (>~140°) sí gira entera
  const sm = (a, b, x) => { const u = Math.max(0, Math.min(1, (x - a) / (b - a))); return u * u * (3 - 2 * u); };
  const Rh = mm(Ry(th * (0.5 + 0.5 * sm(1.7, 2.6, Math.abs(th)))), pose.Rh);
  const P = (q) => { const r = mv(Y, q); return { x: U.CX + r[0], y: U.GROUND - r[1], z: r[2] }; };
  const legs = pose.legs.map((l) => ({ hip: P(l.hipP), knee: P(l.knee), ank: P(l.ank) }));
  const arms = pose.arms.map((a) => ({ sh: P(a.s0), elb: P(a.elb), wr: P(a.wr) }));
  const neck = P(pose.neck), hc = P(pose.hc), hipC = P([0, hipY, 0]);
  const sc = p.shirt || '#d8362f', outfit = p.outfit || 'tshirt', pants = p.pants || '';
  const front = Math.cos(th);
  g.save(); g.translate(U.CX, U.GROUND); g.rotate(-(B.rz || 0) * D); g.translate(-U.CX, -U.GROUND);
  // ─ brazos de atrás
  const armDraw = (a, i) => {
    const sl = outfit === 'suit' || outfit === 'hoodie';
    const hand = () => { // mano de guante: palma + pulgar
      const ang = Math.atan2(a.wr.y - a.elb.y, a.wr.x - a.elb.x);
      g.save(); g.translate(a.wr.x, a.wr.y); g.rotate(ang); g.fillStyle = p.gloves || p.skin; g.strokeStyle = INK; g.lineWidth = 7;
      g.beginPath(); g.ellipse(2, -13, 8, 13, 0.6, 0, 7); g.fill(); g.stroke(); g.beginPath(); g.ellipse(10, 2, 21, 16, 0, 0, 7); g.fill(); g.stroke();
      g.lineWidth = 4; g.beginPath(); g.moveTo(15, -2); g.lineTo(30, -2); g.moveTo(15, 7); g.lineTo(28, 8); g.stroke(); g.restore();
    };
    if (sl) limb(g, [a.sh, a.elb, a.wr], 32, sc);
    else { if (outfit === 'tshirt' || outfit === 'fringe' || outfit === 'sheriff') { const e = { x: a.sh.x + (a.elb.x - a.sh.x) * 0.46, y: a.sh.y + (a.elb.y - a.sh.y) * 0.46 }; limb(g, [a.sh, a.elb, a.wr], 22, p.color); limb(g, [a.sh, e], 36, sc); } else limb(g, [a.sh, a.elb, a.wr], 22, p.color); }
    hand();
  };
  const aZ = arms.map((a) => (a.elb.z + a.wr.z) / 2);
  arms.forEach((a, i) => { if (aZ[i] < 0) armDraw(a, i); });
  // ─ piernas
  const order = legs.map((l, i) => i).sort((a, b) => legs[a].ank.z - legs[b].ank.z);
  for (const i of order) { const l = legs[i]; limb(g, [l.hip, l.knee, l.ank], 30, pants || p.color); }
  // ─ torso cápsula / judía
  if (outfit !== 'none') {
    const a = arms[0].sh, b = arms[1].sh;
    const cx = (a.x + b.x) / 2, sw = Math.max(Math.abs(a.x - b.x) / 2 + 14, 52), hw = Math.max(52 * (0.7 + 0.3 * Math.abs(front)), 40);
    const sy = Math.min(a.y, b.y) - 26, hy = hipC.y + 14, hx = hipC.x, tx = (neck.x - cx) * 0.4, h = hy - sy;
    const dress = outfit === 'dress', by = dress ? hy + 78 : hy, bw = dress ? hw + 44 : hw;
    const body = () => { g.beginPath(); g.moveTo(cx + tx, sy); g.bezierCurveTo(cx + sw * 1.05, sy, cx + sw, sy + h * 0.35, hx + bw * 0.96, sy + h * 0.6); g.bezierCurveTo(hx + bw * 1.1, by + 4, hx + bw * 0.6, by + 8, hx, by + 8); g.bezierCurveTo(hx - bw * 0.6, by + 8, hx - bw * 1.1, by + 4, hx - bw * 0.96, sy + h * 0.6); g.bezierCurveTo(cx - sw, sy + h * 0.35, cx - sw * 1.05, sy, cx + tx, sy); g.closePath(); };
    inkShape(g, body, sc);
    g.save(); body(); g.clip();
    g.fillStyle = SHADE; g.beginPath(); g.ellipse(hx - LSIDE * sw * 1.25, sy + h * 0.6, sw * 0.8, h * 1.1, 0, 0, 7); g.fill();
    g.fillStyle = LIGHT; g.beginPath(); g.ellipse(cx + LSIDE * sw * 0.7, sy + h * 0.25, sw * 0.18, h * 0.3, 0, 0, 7); g.fill();
    if (front > 0.2) {
      if (outfit === 'fringe') { // canesú con fleco rojo-blanco
        const yy = sy + h * 0.3;
        for (let x = cx - sw, k = 0; x < cx + sw; x += 13, k++) { const dip = 26 * (1 - Math.abs(x - cx) / sw); g.strokeStyle = k % 2 ? '#fff6e8' : '#8f1f22'; g.lineWidth = 8; g.beginPath(); g.moveTo(x, yy + dip); g.lineTo(x, yy + dip + 24); g.stroke(); }
        g.strokeStyle = '#fff6e8'; g.lineWidth = 7; g.beginPath(); g.moveTo(cx - sw, yy - 2); g.lineTo(cx, yy + 28); g.lineTo(cx + sw, yy - 2); g.stroke();
      }
      if (outfit === 'sheriff' || outfit === 'vest') for (const s of [-1, 1]) {
        const lap = () => { g.beginPath(); g.moveTo(cx + s * 12, sy); g.lineTo(cx + s * sw * 1.3, sy); g.lineTo(cx + s * sw * 1.3, by + 20); g.lineTo(cx + s * 22, by + 20); g.closePath(); };
        g.fillStyle = p.accent || '#7a4a2c'; g.strokeStyle = INK; g.lineWidth = LW - 2; lap(); g.fill(); g.stroke();
        if (s === -LSIDE) { g.fillStyle = SHADE; lap(); g.fill(); }
        g.setLineDash([10, 9]); g.strokeStyle = 'rgba(255,240,220,.7)'; g.lineWidth = 3; g.beginPath(); g.moveTo(cx + s * 30, sy + 14); g.lineTo(cx + s * 36, by + 4); g.stroke(); g.setLineDash([]);
      }
      if (outfit === 'suit') { g.fillStyle = '#ffffff'; g.beginPath(); g.moveTo(cx - 24, sy); g.lineTo(cx + 24, sy); g.lineTo(cx, sy + h * 0.5); g.closePath(); g.fill(); g.strokeStyle = p.accent || '#d62839'; g.lineWidth = 12; g.beginPath(); g.moveTo(cx, sy + 8); g.lineTo(cx, sy + h * 0.42); g.stroke(); }
    }
    if (p.belt) { g.fillStyle = '#2a1c18'; g.fillRect(cx - sw * 2, by - 28, sw * 4, 24); if (front > 0.2) inkShape(g, () => { g.beginPath(); g.roundRect(hx - 19, by - 33, 38, 33, 6); }, '#cfd6de', 6); }
    g.restore(); g.lineWidth = LW; g.strokeStyle = INK; body(); g.stroke();
    if (outfit === 'hoodie') { g.lineWidth = 7; g.beginPath(); g.ellipse(cx, sy + 10, 40, 15, 0, 0, Math.PI); g.stroke(); }
    if (p.badge && front > 0.2) { const x = cx + sw * 0.46, y = sy + h * 0.38; inkShape(g, () => { g.beginPath(); for (let i = 0; i < 10; i++) { const a2 = -Math.PI / 2 + (i * Math.PI) / 5, r = i % 2 ? 10 : 23; g.lineTo(x + Math.cos(a2) * r, y + Math.sin(a2) * r); } g.closePath(); }, '#ffd04a', 5); }
  } else limb(g, [neck, hipC], 14, p.color);
  limb(g, [neck, { x: hc.x, y: hc.y + H * 0.42 }], 22, p.color);
  // ─ cabeza
  const ey = mv(Rh, [0, 1, 0]), ex = mv(Rh, [1, 0, 0]), roll = Math.atan2(ey[0], ey[1]);
  const backFace = mv(Rh, [0, 0, 1])[2] < -0.15;
  g.save(); g.translate(hc.x, hc.y); g.rotate(roll);
  drawHair(g, p, W, H, 'back');
  inkShape(g, () => beanPath(g, W, H), p.skin);
  { g.save(); beanPath(g, W, H); g.clip();
    g.fillStyle = 'rgba(80,90,170,.22)'; g.beginPath(); g.ellipse(-LSIDE * W * 0.38, H * 0.12, W * 0.42, H * 0.62, 0, 0, 7); g.fill();
    g.fillStyle = 'rgba(80,90,170,.16)'; g.fillRect(-W, H * 0.3, W * 2, H);
    g.fillStyle = 'rgba(255,255,255,.45)'; g.beginPath(); g.ellipse(LSIDE * W * 0.2, -H * 0.28, W * 0.16, H * 0.08, LSIDE * -0.5, 0, 7); g.fill();
    g.restore(); g.lineWidth = LW + 2; g.strokeStyle = INK; beanPath(g, W, H); g.stroke(); }
  if (backFace) { if (p.hair && p.hair !== 'none') { g.save(); beanPath(g, W, H); g.clip(); g.fillStyle = p.hairColor; g.fillRect(-W, -H, W * 2, H * (p.hair === 'long' ? 1.9 : 1.35)); g.restore(); g.lineWidth = 6; g.strokeStyle = INK; beanPath(g, W, H); g.stroke(); } }
  drawHair(g, p, W, H, 'front');
  g.restore();
  if (!backFace) {
    const at = (lx, ly) => { // punto sobre el elipsoide de la cabeza → pantalla
      const a = W / 2, b = H / 2, c = 100, nx = lx / a, ny = ly / b, nz = Math.sqrt(Math.max(0, 1 - nx * nx - ny * ny));
      const q = mv(Rh, [lx, -ly, c * nz]), n = mv(Rh, [nx / a, -ny / b, nz / c]), nl = Math.hypot(n[0], n[1], n[2]) || 1;
      return { x: hc.x + q[0], y: hc.y - q[1], v: n[2] / nl, sx: Math.max(0.22, n[2] / nl), rot: Math.atan2(-ex[1], ex[0]) };
    };
    drawFace(g, { at, B, blink: ctx2.blink, open: ctx2.open, p, W, H, t });
    if (p.glasses && p.glasses !== 'none') {
      const q = at(0, -4), sep = W * 0.17, r = p.glasses === 'nerd' ? 42 : 38;
      g.save(); g.translate(q.x, q.y); g.rotate(q.rot); g.scale(q.sx, 1); g.lineWidth = p.glasses === 'nerd' ? 6 : 5; g.strokeStyle = INK;
      for (const s of [-1, 1]) { g.beginPath(); if (p.glasses === 'nerd') g.roundRect(s * sep - r, -r, r * 2, r * 1.7, 6); else g.arc(s * sep, 0, r, 0, 7); if (p.glasses === 'shades') { g.fillStyle = '#16121c'; g.fill(); } g.stroke(); }
      g.beginPath(); g.moveTo(-sep + r, -2); g.lineTo(sep - r, -2); g.stroke(); g.restore();
    }
  }
  g.save(); g.translate(hc.x, hc.y); g.rotate(roll); drawHat(g, p, W, H); g.restore();
  // ─ brazos de delante
  arms.forEach((a, i) => { if (aZ[i] >= 0) armDraw(a, i); });
  g.restore();
}

// vestuario por personaje: preset rellena solo lo que la escena no haya cambiado
export const PRESETS = {
  eddie: { outfit: 'fringe', shirt: '#d8362f', hat: 'widebrim', hatColor: '#1b181d', mustache: true, belt: true },
  sheriff: { outfit: 'sheriff', shirt: '#2f6f6c', accent: '#7a4a2c', hat: 'sheriff', hatColor: '#ecdcb4', mustache: true, straw: true, badge: true, belt: true },
  telegraph: { outfit: 'fringe', shirt: '#d8362f', hat: 'visor', hatColor: '#3f9e6a', mustache: true, belt: true },
  diner_purple: { outfit: 'tshirt', shirt: '#7b4fa8', hat: 'widebrim', hatColor: '#6b4226', hatBand: '#3f2616' },
  diner_yellow: { outfit: 'tshirt', shirt: '#eab632', hat: 'widebrim', hatColor: '#1b181d', hatBand: '#c0302b' },
  rider: { outfit: 'tshirt', shirt: '#3f78c4', hat: 'sheriff', hatColor: '#ecdcb4' },
};
const dress = (p) => { const out = { ...p }; for (const [k, v] of Object.entries(PRESETS[p.preset] || {})) if (p[k] === undefined || p[k] === DEF.params[k]) out[k] = v; return out; };

function build(H, p) {
  const T = H.T, root = H.grp([]);
  const S0 = 1.5;
  const canvas = document.createElement('canvas'); canvas.width = U.CW * S0; canvas.height = U.CHT * S0;
  const tex = new T.CanvasTexture(canvas); tex.colorSpace = T.SRGBColorSpace; tex.generateMipmaps = false; tex.minFilter = T.LinearFilter; tex.magFilter = T.LinearFilter;
  const mat = new T.MeshBasicMaterial({ map: tex, alphaTest: 0.5, side: T.DoubleSide, toneMapped: false });
  try { mat.alphaToCoverage = true; } catch (_) { /* opcional */ }
  const card = new T.Mesh(new T.PlaneGeometry(U.CW * K, U.CHT * K), mat);
  card.position.y = (U.GROUND - U.CHT / 2) * K; card.userData.noink = true; root.add(card);
  const shadow = H.circle(0.3, '#2b2060', { rx: -90, y: 0.012 }); shadow.scale.set(1, 1, 1);
  shadow.material.transparent = true; shadow.material.opacity = 0.45; shadow.material.depthWrite = false; shadow.userData.nodepth = true; root.add(shadow);
  const J = {}; for (const k of ['hip', 'chest', 'back', 'head', 'top', 'handL', 'handR', 'footL', 'footR']) { J[k] = H.grp([]); root.add(J[k]); }
  root.userData.rig = { card, mat, tex, canvas, S: S0, shadow, key: '' };
  return { obj: root, joints: J, rig: root.userData.rig };
}

function apply(inst, v, L, t, ent) {
  const R = inst.rig, B = { ...v }, p = dress(ent.p), eng = ent.eng;
  if (!inst.blinks) { inst.blinks = { last: 0.4, list: [], rnd: lcg(hash(ent.id || 'x')) }; inst.tmp = new eng.T.Vector3(); }
  const w = (k) => B[k] ?? 0;
  // capas aditivas
  let mouthT = null, headNod = 0, headShake = 0, extra = {};
  const add = (k, x) => { extra[k] = (extra[k] || 0) + x; };
  for (const l of L) {
    const a = l.a, ph = (hz) => 2 * Math.PI * hz * l.lt;
    switch (l.n) {
      case 'talk': {
        mouthT = wordMouth(a.ws || [], t);
        add('hRx', Math.sin(ph(2.2)) * 2.5 * l.env); add('hRz', Math.sin(ph(1.3)) * 2 * l.env);
        if (a.hands !== false) { add('fwR', 10 * l.env + Math.sin(ph(1.7)) * 8 * l.env); add('elR', 24 * l.env + Math.sin(ph(2.1)) * 10 * l.env); add('shR', 6 * l.env); add('fwL', 4 * l.env + Math.sin(ph(1.4) + 1) * 5 * l.env); add('elL', 10 * l.env); }
        break;
      }
      case 'walk': {
        const cyc = a.cycles ?? 2, run = !!a.run;
        const phase = 2 * Math.PI * cyc * (l.lt / Math.max(l.dur, 1e-3));
        const s = Math.sin(phase), cph = Math.cos(phase), stride = a.stride ?? 1;
        const A = (run ? 52 : 30) * stride * l.env;
        // Piernas: la cadera alterna y la rodilla se dobla solo en el aire.
        // El exponente 1.4 hace el apoyo más seco y el paso más elástico.
        add('hpL', A * s); add('hpR', -A * s);
        add('knL', (run ? 78 : 44) * l.env * Math.max(0, Math.sin(phase + 1.15)) ** 1.4);
        add('knR', (run ? 78 : 44) * l.env * Math.max(0, Math.sin(phase + Math.PI + 1.15)) ** 1.4);
        // Brazos en oposición; al correr el codo va más cerrado y el hombro
        // se abre un poco para que las manos no se crucen con la cara.
        const armA = (run ? 52 : 26) * stride * l.env;
        add('fwL', -armA * s); add('fwR', armA * s);
        if (run) { add('elL', 62 * l.env); add('elR', 62 * l.env); add('shL', 6 * l.env); add('shR', 6 * l.env); add('lean', 12 * l.env); }
        // Cadera/hombros en contrafase, cabeza con retardo y rebote a 2x.
        add('twist', (run ? 9 : 5) * s * l.env);
        add('sway', (run ? 5 : 3.5) * s * l.env);
        add('hRz', (run ? 2.5 : 1.5) * s * l.env);
        add('hRx', (run ? 3 : 1.6) * Math.sin(phase * 2) * l.env);
        extra.bounce = (extra.bounce || 0) + Math.abs(cph) * (run ? 0.12 : 0.05) * l.env;
        break;
      }
      case 'wave': add('shR', 150 * l.env - 8 * l.env); add('elR', 20 * l.env + Math.sin(ph(a.hz ?? 3)) * 35 * l.env); add('fwR', 0); add('shR', Math.sin(ph(a.hz ?? 3)) * 10 * l.env); break;
      case 'nod': headNod += Math.sin(ph(a.hz ?? 2.4)) * (a.amp ?? 14) * l.env; break;
      case 'nope': headShake += Math.sin(ph(a.hz ?? 3)) * (a.amp ?? 22) * l.env; break;
      case 'clap': { const s = (Math.sin(ph(a.hz ?? 4)) + 1) / 2; ['L', 'R'].forEach((k) => { add('fw' + k, 80 * l.env); add('el' + k, 70 * l.env); add('sh' + k, (-4 + (1 - s) * 22) * l.env); }); add('smile', 0.4); break; }
      case 'laugh': add('lean', -8 * l.env + Math.sin(ph(5)) * 3 * l.env); add('hRx', -10 * l.env + Math.sin(ph(5)) * 4 * l.env); extra.mouthMin = 0.6; extra.bounce = (extra.bounce || 0) + Math.abs(Math.sin(ph(5))) * 0.05 * l.env; add('smile', 1); break;
      case 'cry': add('lean', 10 * l.env + Math.sin(ph(6)) * 2 * l.env); add('shL', 0); extra.mouthMin = 0.35 + 0.15 * Math.sin(ph(6)); add('fwL', 55 * l.env); add('elL', 130 * l.env); add('fwR', 55 * l.env); add('elR', 130 * l.env); break;
      case 'dance': {
        const hz = a.hz ?? 2, s = Math.sin(ph(hz)), c = Math.cos(ph(hz));
        const style = a.style || 'bounce';
        if (style === 'bounce') { add('shL', 100 * l.env * (0.5 + 0.5 * s)); add('shR', 100 * l.env * (0.5 - 0.5 * s)); add('hpL', 18 * s * l.env); add('hpR', -18 * s * l.env); add('sway', 8 * s * l.env); extra.bounce = (extra.bounce || 0) + Math.abs(s) * 0.08 * l.env; }
        else if (style === 'disco') { add('shR', 170 * l.env); add('shL', 10 * l.env); add('sway', 10 * s * l.env); add('twist', 25 * c * l.env); add('hpL', 14 * s * l.env); add('hpR', -14 * s * l.env); add('elR', 20 * l.env); extra.bounce = (extra.bounce || 0) + Math.abs(c) * 0.05 * l.env; }
        else if (style === 'robot') { const q = (x) => Math.round(x * 2) / 2; add('shL', 90 * l.env); add('shR', 90 * l.env); add('elL', (80 + 60 * Math.sign(s)) * l.env); add('elR', (80 - 60 * Math.sign(s)) * l.env); add('twist', 25 * Math.sign(c) * l.env); add('hRz', 12 * Math.sign(s) * l.env); }
        else { /* floss/swing */ add('shL', 40 * l.env); add('shR', 40 * l.env); add('fwL', 70 * s * l.env); add('fwR', -70 * s * l.env); add('twist', 30 * s * l.env); add('sway', 12 * s * l.env); extra.bounce = (extra.bounce || 0) + Math.abs(c) * 0.06 * l.env; }
        break;
      }
      case 'jump': { const u = Math.min(1, l.lt / Math.max(l.dur, 1e-3)); const air = Math.sin(Math.PI * u); add('hpL', 25 * air); add('hpR', 5 * air); add('knL', 50 * air); add('knR', 30 * air); add('shL', 70 * air); add('shR', 70 * air); break; }
      case 'tremble': add('sway', Math.sin(ph(18)) * (a.amp ?? 3) * l.env); break;
      default: break;
    }
  }
  for (const k in extra) if (!['bounce', 'mouthMin'].includes(k)) B[k] = (B[k] ?? 0) + extra[k];

  const bounce = extra.bounce || 0;
  // ── esqueleto → proyección → tarjeta ──
  const th = (wrap180((v.ry || 0) - (eng.camAz || 0)) * Math.PI) / 180;
  const ext = (h, k) => U.LEG * (Math.cos(h * D) + Math.cos((h - k) * D));
  const hipY = Math.max(ext(w('hpL'), w('knL')), ext(w('hpR'), w('knR')), U.LEG * 0.4) + U.FOOT + bounce / K;
  const breathe = Math.sin(t * 2.2) * 2;
  const Rt = mm(mm(Rx(w('lean') * D), Ry(w('twist') * D)), Rz(w('sway') * D));
  const T3 = (q) => ad([0, hipY, 0], mv(Rt, q));
  const legs = [[1, 'L'], [-1, 'R']].map(([sx, k]) => {
    const R1 = mm(Rx(-w('hp' + k) * D), Rz(sx * w('lg' + k) * D)), R2 = mm(R1, Rx(w('kn' + k) * D));
    const hipP = [sx * U.HIP_W, hipY, 0], knee = ad(hipP, mv(R1, [0, -U.LEG, 0])), ank = ad(knee, mv(R2, [0, -U.LEG, 0]));
    return { hipP, knee, ank };
  });
  const arms = [[1, 'L'], [-1, 'R']].map(([sx, k]) => {
    const R1 = mm(Rt, mm(Rx(-w('fw' + k) * D), Rz(sx * w('sh' + k) * D))), R2 = mm(R1, Rx(-w('el' + k) * D));
    const s0 = T3([sx * U.SH_W, U.SH_Y + breathe, 0]), elb = ad(s0, mv(R1, [0, -U.ARM1, 0])), wr = ad(elb, mv(R2, [0, -U.ARM2, 0]));
    return { s0, elb, wr };
  });
  const Rh = mm(Rt, mm(Rx((w('hRx') + headNod) * D), mm(Ry((w('hRy') + headShake) * D), Rz(w('hRz') * D))));
  const neck = T3([0, U.TORSO + breathe, 0]), hc = ad(neck, mv(Rh, [0, U.HH / 2, 0]));
  // cara
  const open = mouthT !== null ? Math.max(mouthT, w('mouth')) : Math.max(w('mouth'), extra.mouthMin || 0);
  const blink = blinkClosed(inst, t);
  // resolución de la tarjeta según lo cerca que esté de cámara (nítida en primeros planos)
  const wp = ent.root.getWorldPosition(inst.tmp), dcam = Math.max(0.3, eng.camera.position.distanceTo(wp));
  const ppm = eng.Ht / (2 * dcam * Math.tan((eng.camera.fov * D) / 2)), need = ppm * K * Math.max(0.3, ent.root.scale.x || 1);
  const want = [1, 1.5, 2, 2.5].find((l) => l >= need * 0.9) || 2.5;
  if (want > R.S || want < R.S * 0.5) {
    const T = eng.T, c = document.createElement('canvas'); c.width = U.CW * want; c.height = U.CHT * want;
    const tx = new T.CanvasTexture(c); tx.colorSpace = T.SRGBColorSpace; tx.generateMipmaps = false; tx.minFilter = T.LinearFilter; tx.magFilter = T.LinearFilter;
    R.tex?.dispose?.(); R.canvas = c; R.tex = tx; R.mat.map = tx; R.mat.needsUpdate = true; R.S = want; R.key = '';
  }
  if (!R.reg) { eng.cardMats.add(R.mat); R.reg = true; }
  const op = v.op ?? 1, fading = op < 0.999;
  if (R.fading !== fading) { R.fading = fading; R.mat.alphaTest = fading ? 0 : 0.5; R.mat.transparent = fading; try { R.mat.alphaToCoverage = !fading; } catch (_) { /* */ } R.mat.needsUpdate = true; }
  LSIDE = Math.sin(((eng.lookDef?.sun?.az ?? 75) * Math.PI) / 180) >= 0 ? 1 : -1;
  const q8 = (x) => Math.round(x * 4);
  const key = [...POSE_KEYS.map((k) => q8(w(k))), q8(th * 57.3), q8(open * 4), blink ? 1 : 0, q8(bounce * 100), q8(B.rz || 0), R.S, q8((B.eyeX || 0) * 4), LSIDE].join(',');
  if (key !== R.key) {
    R.key = key;
    drawCard(inst, B, { g: R.canvas.getContext('2d'), S: R.S, th, p, extra, t, hipY, blink, open, pose: { Rt, Rh, legs, arms, neck, hc } });
    R.tex.needsUpdate = true;
  }
  // joints (en metros, plano de la tarjeta) para attach de props
  const Yr = Ry(th), jp = (q, z = 0.06) => { const r = mv(Yr, q); return [r[0] * K, r[1] * K, z]; };
  const set = (g, a) => g.position.set(a[0], a[1], a[2]);
  set(inst.joints.handL, jp(arms[0].wr)); set(inst.joints.handR, jp(arms[1].wr));
  set(inst.joints.footL, jp(legs[0].ank)); set(inst.joints.footR, jp(legs[1].ank));
  set(inst.joints.hip, jp([0, hipY, 0])); set(inst.joints.chest, jp(T3([0, 90, 0]), 0.1)); set(inst.joints.back, jp(T3([0, 90, 0]), -0.1));
  set(inst.joints.head, jp(hc)); set(inst.joints.top, jp(ad(hc, mv(Rh, [0, U.HH / 2 + 24, 0]))));
  R.shadow.position.y = 0.012 - (v.ay || 0); R.shadow.scale.setScalar(Math.max(0.4, 1 - (v.ay || 0) * 0.25));
}

const dirTo = (c, to) => c.eng.angleTo(c.e, to, c.t);

let ACT;
const DEF = {
  desc: 'Stickman western 2D (cabeza ovalada enorme, torso cápsula, piernas gruesas, contorno de tinta y sombreado plano). preset: eddie|sheriff|telegraph|diner_purple|diner_yellow|rider. en una tarjeta que mira a cámara dentro del mundo 3D. Rig completo + habla sincronizada.',
  billboard: true,
  params: { preset: 'none', color: '#2b2540', skin: '#eef0f8', shoes: '#241726', outfit: 'tshirt', shirt: '#d8362f', pants: '', accent: '', hat: 'none', hatColor: '#3b6fd6', hair: 'none', hairColor: '#3a2a1e', glasses: 'none', gloves: '#e9e6ef', nose: false, mustache: false, mustacheColor: '#241726', straw: false, badge: false, belt: false, dirt: false, hatBand: '' },
  opts: { preset: ['none', ...Object.keys(PRESETS)], outfit: OUTFITS, hat: HATS, hair: HAIRS, glasses: GLASSES },
  chans: { ...BASE },
  dd: { pose: 0.35, emote: 0.2, walk: 1.2, jump: 0.6, wave: 1.5, talk: 1, look: 0.25 },
  build: (H, p) => build(H, p),
  update: (v, L, t, ent) => apply(ent.inst, v, L, t, ent),
  actions: ACT = {
    pose(c, a) {
      const pn = a.name || a.pose || 'stand';
      const P = POSES[pn];
      if (!P) return c.err(`pose "${pn}" no existe.${''} Poses: ${Object.keys(POSES).join('|')}`);
      const target = { ...BASE, ...Object.fromEntries(emoteKeys.map((k) => [k, c.get(k)])), ...P };
      // las poses no pisan la cara si no la definen (la cara la controla emote)
      // Llegada escalonada: el cuerpo arranca antes que brazos y cabeza.
      const base = Math.max(0.16, c.d * 0.82);
      for (const k of POSE_KEYS) {
        if (emoteKeys.includes(k) && P[k] === undefined) continue;
        const i = POSE_ORDER.indexOf(k);
        const delay = i < 0 ? 0 : Math.min(0.10, i * 0.007);
        const limb = /^(sh|fw|el)/.test(k);
        c.tw(k, target[k], base + delay, limb ? EASE.back : EASE.out);
      }
    },
    emote(c, a) {
      const en = a.name || a.emote || 'neutral';
      const E = EMOTES[en];
      if (!E) return c.err(`emote "${en}" no existe. Emotes: ${Object.keys(EMOTES).join('|')}`);
      const target = { smile: 0.1, mouth: 0, mw: 1, brA: 0, brY: 0, brL: 0, eye: 1, eyeL: 1, eyeX: 0, eyeY: 0, blush: 0, pupil: 1, lid: 0, teeth: 0, tongue: 0, sweat: 0, worry: 0, ...E };
      for (const k of emoteKeys) c.tw(k, target[k], Math.min(c.d, 0.4));
      if (en === 'laugh') c.layer('laugh', {}, a.d ?? 1.2);
      if (en === 'cry') c.layer('cry', {}, a.d ?? 1.5);
      if (en === 'scared') c.layer('tremble', { amp: 2.5 }, a.d ?? 1.2);
    },
    talk(c, a) {
      const dur = c.has ? c.d : 2;
      c.layer('talk', { ws: c.words(c.t, c.t + dur), hands: a.hands }, dur);
    },
    walk(c, a) {
      const run = !!a.run, from = [c.get('x'), c.get('z')];
      let to = a.to;
      if (typeof to === 'string') { const p = c.eng.entPos(to, c.t); if (!p) return c.err(`walk.to: entidad "${to}" no existe`); to = [p[0] + (a.off?.[0] || 0), 0, p[2] + (a.off?.[2] || 0)]; }
      if (!to) return c.err('walk necesita to:[x,y,z] o "id"');
      const tx = to[0] ?? from[0], tz = to[2] ?? from[1];
      const dist = Math.hypot(tx - from[0], tz - from[1]);
      const dur = c.has ? c.d : Math.max(0.4, dist / (run ? 3.6 : 1.5));
      if (dist > 0.05 && a.turn !== false) { const ang = (Math.atan2(tx - from[0], tz - from[1]) * 180) / Math.PI; c.tw('ry', c.get('ry') + (((ang - c.get('ry') + 540) % 360) - 180), Math.min(0.2, dur / 3), EASE.out); }
      c.tw('x', tx, dur, EASE.lin); c.tw('z', tz, dur, EASE.lin);
      if (to[1] !== undefined && to[1] !== null) c.tw('y', to[1], dur, EASE.lin);
      c.layer('walk', { cycles: Math.max(1, dist / (run ? 1.6 : 0.8)), run }, dur);
      if (a.face) c.tw('ry', dirTo(c, a.face) ?? 0, 0.25, EASE.out, c.t + dur);
      return dur;
    },
    run(c, a) { return ACT.walk(c, { ...a, run: true }); },
    jump(c, a) {
      const d = c.has ? c.d : 0.6, h = a.h ?? 0.9;
      const pre = Math.min(0.14, d * 0.22), air = Math.max(0.18, d - pre);
      // Anticipación: se agacha antes de despegar.
      c.tw('sy', 0.88, pre * 0.7, EASE.out);
      c.tw('sx', 1.08, pre * 0.7, EASE.out);
      // Despegue: estirón.
      c.tw('sy', 1.10, 0.10, EASE.out, c.t + pre);
      c.tw('sx', 0.94, 0.10, EASE.out, c.t + pre);
      // Vuelo (empieza tras la anticipación).
      c.layer('arc', { h }, air, c.t + pre);
      c.layer('jump', {}, air, c.t + pre);
      // Aterrizaje: squash y recuperación con rebote.
      c.tw('sy', 0.86, 0.08, EASE.in, c.t + d);
      c.tw('sx', 1.10, 0.08, EASE.in, c.t + d);
      c.tw('sy', 1, 0.20, EASE.back, c.t + d + 0.08);
      c.tw('sx', 1, 0.20, EASE.back, c.t + d + 0.08);
    },
    wave(c, a) { c.layer('wave', { hz: a.hz }, c.has ? c.d : 1.5); },
    nod(c, a) { c.layer('nod', a, c.has ? c.d : 0.8); },
    nope(c, a) { c.layer('nope', a, c.has ? c.d : 0.9); },
    clap(c, a) { c.layer('clap', a, c.has ? c.d : 1.5); },
    laugh(c, a) { c.layer('laugh', a, c.has ? c.d : 1.5); [['smile', 1], ['mouth', 0.7], ['eye', 0.3]].forEach(([k, v]) => { c.tw(k, v, 0.15); c.tw(k, 0.5, 0.3, EASE.io, c.t + (c.has ? c.d : 1.5)); }); c.tw('mouth', 0, 0.3, EASE.io, c.t + (c.has ? c.d : 1.5)); c.tw('eye', 1, 0.3, EASE.io, c.t + (c.has ? c.d : 1.5)); },
    cry(c, a) { c.layer('cry', a, c.has ? c.d : 2); },
    dance(c, a) { c.layer('dance', a, c.has ? c.d : 3); },
    tremble(c, a) { c.layer('tremble', a, c.has ? c.d : 1); },
    look(c, a) {
      const ang = dirTo(c, a.at ?? a.to ?? 'cam');
      if (ang === null) return c.err('look.at inválido (entidad/"cam"/[x,y,z])');
      const rel = ((ang - c.get('ry') + 540) % 360) - 180;
      c.tw('hRy', Math.max(-70, Math.min(70, rel)));
      c.tw('eyeX', Math.max(-1, Math.min(1, rel / 60)));
      if (a.up !== undefined) c.tw('hRx', -a.up);
    },
    pointAt(c, a) {
      const tgt = typeof a.at === 'string' ? c.eng.entPos(a.at, c.t) : a.at;
      if (!tgt) return c.err('pointAt.at: entidad o [x,y,z] requerido');
      const me = [c.get('x'), c.get('y') + 1.2, c.get('z')];
      const ang = (Math.atan2(tgt[0] - me[0], tgt[2] - me[2]) * 180) / Math.PI;
      const rel = ((ang - c.get('ry') + 540) % 360) - 180;
      c.tw('shR', 20 + Math.abs(rel) * 0.0); c.tw('fwR', 90 + Math.max(-30, Math.min(60, ((tgt[1] - me[1]) / Math.max(0.5, Math.hypot(tgt[0] - me[0], tgt[2] - me[2]))) * 40))); c.tw('elR', 0);
      c.tw('hRy', Math.max(-60, Math.min(60, rel)), c.d);
      if (Math.abs(rel) > 50) c.tw('ry', c.get('ry') + rel * 0.8, c.d * 1.5);
    },
    reset(c) { for (const k of POSE_KEYS) c.tw(k, BASE[k]); },
  },
  doc: {
    lists: { 'pose.name': Object.keys(POSES), 'emote.name': Object.keys(EMOTES), 'dance.style': ['bounce', 'disco', 'robot', 'floss'] },
    note: 'Cara: emote{name}. Cuerpo: pose{name}. Habla: talk{until:"@palabra>"} (boca sincronizada). Mueve: walk/run{to,stride,run}, jump{h}, wave, point(pose point) / pointAt{at}, look{at}, nod, nope, clap, laugh, cry, dance{style:bounce|disco|robot|floss}, tremble, reset. Sostener cosas: [t,"objeto.attach",{to:"id",joint:"handR"}]. Joints: head handL handR footL footR chest back top hip',
  },
};
register('char', 'bean', DEF);
register('char', 'stick', { ...DEF, hidden: true }); // alias: las escenas antiguas con char.stick siguen valiendo
export const STICK_POSES = Object.keys(POSES);
export const STICK_EMOTES = Object.keys(EMOTES);