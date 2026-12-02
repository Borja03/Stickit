// kit_env.js — entornos (env.*) y elementos de pantalla (hud.*).
// HUD: x,y normalizados (-1..1, y arriba; 0,0 centro; subs ocupan y≈-0.28). Tamaño de pantalla 1080×1920.
import { register, EASE } from '../engine/core.js';
import { textTex } from '../engine/textures.js';

const ENV = (name, desc, params, build, more = {}) => register('env', name, { desc, params, build, ...more });
const HUD = (name, desc, params, build, more = {}) => register('hud', name, { desc, params, build, ...more });
const setBg = (e, c, fog) => { const T = e.eng.T; e.eng.scene.background = new T.Color(c); if (fog) e.eng.scene.fog = new T.Fog(c, fog[0], fog[1]); };

// ───────── entornos ─────────
const SKY = { day: ['#7cc7ff', '#e6f6ff', '#7fd36b'], sunset: ['#ff8a5c', '#ffd9a0', '#6bbf6b'], night: ['#0b1030', '#26356b', '#2e5a3a'], snow: ['#b9d7ee', '#f2f8ff', '#ffffff'], desert: ['#8fd3ff', '#fff0c8', '#e8c27a'] };
ENV('field', 'Exterior con cielo, suelo, colinas y nubes. theme: day|sunset|night|snow|desert', { theme: 'day', trees: 5, clouds: 3, ground: '' }, (H, p, e) => {
  const th = SKY[p.theme] || SKY.day, g = H.grp();
  setBg(e, th[1], [18, 55]);
  e.eng.scene.background = H.gradTex([[0, th[0]], [1, th[1]]]);
  g.add(H.circle(60, p.ground || th[2], { rx: -90, y: -0.01, z: -5 }));
  const rnd = H.rng(5);
  [-14, -6, 4, 14].forEach((x, i) => g.add(H.sph(6 + (i % 2) * 2, H.mix(p.ground || th[2], th[1], 0.35), { x, z: -26 - i * 2, y: -3.2, sy: 0.5, out: 0 })));
  for (let i = 0; i < p.trees; i++) { const x = (i - (p.trees - 1) / 2) * 4.2 + (rnd() - 0.5), z = -7 - rnd() * 6; g.add(H.cyl(0.14, 0.18, 1.2, '#8a5a3c', { x, z, y: 0.6 }), H.sph(1.1, p.theme === 'snow' ? '#e9f5ff' : p.theme === 'desert' ? '#8aa84a' : H.mix('#3fa34d', th[2], 0.2), { x, z, y: 2.1 })); }
  for (let i = 0; i < p.clouds; i++) { const c = H.grp([H.sph(1, '#fff', { out: 0 }), H.sph(1.3, '#fff', { x: 1.4, y: 0.2, out: 0 }), H.sph(0.9, '#fff', { x: 2.7, out: 0 })], { x: -12 + i * 9 + rnd() * 3, y: 9 + rnd() * 4, z: -25 }); c.traverse((o) => { if (o.material) { o.material = H.basic(p.theme === 'night' ? '#6c7bb3' : '#ffffff'); } }); g.add(c); }
  if (p.theme === 'night') for (let i = 0; i < 40; i++) g.add(H.sph(0.08, '#fff', { x: (rnd() - 0.5) * 60, y: 6 + rnd() * 18, z: -40, out: 0, basic: true }));
  return g;
}, { opts: { theme: Object.keys(SKY) } });
ENV('room', 'Habitación con pared de fondo, suelo y ventana opcional. theme: warm|cool|dark|office', { theme: 'warm', window: true }, (H, p, e) => {
  const th = { warm: ['#ffe3c2', '#c58b5b', '#b8d8ff'], cool: ['#cfe3ff', '#8fa8c8', '#fff3b0'], dark: ['#2b2f3a', '#1b1d25', '#46507a'], office: ['#e8edf2', '#a7b0bd', '#bfe3ff'] }[p.theme] || ['#ffe3c2', '#c58b5b', '#b8d8ff'];
  setBg(e, th[0], [25, 70]);
  const g = H.grp([H.box(30, 0.2, 18, th[1], { y: -0.1, z: -4, out: 0 }), H.box(30, 12, 0.2, th[0], { y: 6, z: -9, out: 0 }), H.box(0.2, 12, 18, H.mix(th[0], '#000', 0.08), { x: -9, y: 6, z: -4, out: 0 }), H.box(0.2, 12, 18, H.mix(th[0], '#000', 0.08), { x: 9, y: 6, z: -4, out: 0 }), H.box(30, 0.3, 0.1, H.mix(th[1], '#000', 0.15), { y: 0.15, z: -8.9, out: 0 })]);
  if (p.window) g.add(H.box(3, 2.4, 0.1, th[2], { x: 3.5, y: 3.6, z: -8.85, out: 1 }), H.box(0.1, 2.4, 0.12, '#fff', { x: 3.5, y: 3.6, z: -8.8, out: 0 }), H.box(3, 0.1, 0.12, '#fff', { x: 3.5, y: 3.6, z: -8.8, out: 0 }));
  return g;
}, { opts: { theme: ['warm', 'cool', 'dark', 'office'] } });
ENV('city', 'Ciudad de fondo con edificios y calle. theme: day|night', { theme: 'day' }, (H, p, e) => {
  const night = p.theme === 'night', sky = night ? ['#0b1030', '#3a2d6b'] : ['#8fd3ff', '#e6f6ff'];
  setBg(e, sky[1], [25, 80]); e.eng.scene.background = H.gradTex([[0, sky[0]], [1, sky[1]]]);
  const g = H.grp([H.box(80, 0.2, 30, night ? '#2a2d3a' : '#5b6070', { y: -0.1, z: -8, out: 0 }), H.box(80, 0.04, 0.3, '#ffd23f', { y: 0.01, z: -4, out: 0 })]);
  const rnd = H.rng(9), cols = night ? ['#1d2140', '#262b52', '#313868'] : ['#c7d2e0', '#aab7cc', '#e0c3a5', '#9fb3c8'];
  for (let i = -8; i <= 8; i++) { const h = 4 + rnd() * 9, w = 2.2 + rnd() * 1.6, x = i * 3.6 + rnd(), z = -16 - rnd() * 8; const b = H.box(w, h, w, cols[Math.floor(rnd() * cols.length)], { x, y: h / 2, z, out: 0.7 }); g.add(b); for (let k = 0; k < 6; k++) g.add(H.box(0.35, 0.35, 0.05, night && rnd() > 0.4 ? '#ffe28a' : night ? '#3a4070' : '#e8f4ff', { x: x + ((k % 2) - 0.5) * 1.0, y: 1.2 + Math.floor(k / 2) * Math.max(1.2, h / 4), z: z + w / 2 + 0.03, out: 0, basic: true })); }
  return g;
}, { opts: { theme: ['day', 'night'] } });
ENV('stage', 'Escenario oscuro con foco y suelo brillante', { color: '#7b5cff', bg: '#0e0b1f' }, (H, p, e) => {
  setBg(e, p.bg, [14, 40]);
  const g = H.grp([H.cyl(5, 5, 0.2, '#1b1740', { y: -0.1, out: 0 }), H.circle(2.4, p.color, { rx: -90, y: 0.02 }), H.tor(2.4, 0.04, '#ffffff', { rx: 90, y: 0.03, out: 0 }), H.cone(2.6, 11, '#ffffff', { y: 6.5, rx: 180, out: 0, mat: { transparent: true, opacity: 0.08, depthWrite: false } })]);
  return g;
});
ENV('space', 'Espacio con estrellas y planeta', { planet: '#4da3ff' }, (H, p, e) => {
  setBg(e, '#05060f');
  const rnd = H.rng(3), g = H.grp([H.sph(4, p.planet, { x: 9, y: 4, z: -30, out: 0 }), H.tor(6, 0.15, '#ffd9a0', { x: 9, y: 4, z: -30, rx: 75, out: 0 })]);
  for (let i = 0; i < 160; i++) g.add(H.sph(0.06 + rnd() * 0.08, '#ffffff', { x: (rnd() - 0.5) * 70, y: (rnd() - 0.2) * 40, z: -35 - rnd() * 10, out: 0, basic: true }));
  return g;
});
ENV('void', 'Fondo liso con suelo-sombra (estilo infografía). bg, floor', { bg: '#f5f1e8', floor: '#e4dccb', grid: false }, (H, p, e) => {
  setBg(e, p.bg, [30, 90]);
  const g = H.grp([H.circle(40, p.floor, { rx: -90, y: -0.01 })]);
  if (p.grid) for (let i = -10; i <= 10; i++) g.add(H.box(0.02, 0.01, 40, '#00000014', { x: i * 2, out: 0 }), H.box(40, 0.01, 0.02, '#00000014', { z: i * 2, out: 0 }));
  return g;
});

// ───────── HUD ─────────
const FULL = 2600;
HUD('flash', 'Destello/fundido a color a pantalla completa (lo usa fx.flash / fx.fade)', { color: '#ffffff' }, (H, p) => ({ obj: H.pln(FULL, FULL, p.color, { z: 5 }) }), { chans: { vis: 0, op: 0 } });
HUD('vignette', 'Viñeta oscura en bordes (fx.vignette)', { color: '#000000' }, (H, p) => {
  const c = document.createElement('canvas'); c.width = c.height = 256; const g = c.getContext('2d');
  const gr = g.createRadialGradient(128, 128, 60, 128, 128, 182); gr.addColorStop(0, 'rgba(0,0,0,0)'); gr.addColorStop(1, p.color); g.fillStyle = gr; g.fillRect(0, 0, 256, 256);
  const tex = new H.T.CanvasTexture(c); const m = new H.T.Mesh(new H.T.PlaneGeometry(2300, 2300), new H.T.MeshBasicMaterial({ map: tex, transparent: true, depthTest: false })); m.position.z = 4; return { obj: m };
}, { chans: { vis: 0, op: 0 } });
HUD('speed', 'Líneas de velocidad radiales (fx.speed)', { color: '#ffffff' }, (H, p) => {
  const g = H.grp(), rnd = H.rng(2);
  for (let i = 0; i < 38; i++) { const a = (i / 38) * 6.283 + rnd() * 0.1, r0 = 420 + rnd() * 300, len = 500 + rnd() * 500; const m = H.pln(len, 10 + rnd() * 18, p.color, { x: Math.cos(a) * (r0 + len / 2), y: Math.sin(a) * (r0 + len / 2), rz: (a * 180) / Math.PI, z: 3 }); m.material.transparent = true; m.material.opacity = 0.9; g.add(m); }
  return { obj: g };
}, { chans: { vis: 0, op: 0 } });
HUD('bars', 'Bandas cinematográficas (fx.bars)', {}, (H) => {
  const a = H.pln(FULL, 400, '#000', { y: 1160, z: 6 }), b = H.pln(FULL, 400, '#000', { y: -1160, z: 6 });
  return { obj: H.grp([a, b]), a, b };
}, { chans: { vis: 0, v: 0 }, update: (v, L, t, e) => { e.inst.a.position.y = 1160 - v.v * 270; e.inst.b.position.y = -1160 + v.v * 270; } });

const hudText = (name, desc, def, mk) => HUD(name, desc, def, mk, { chans: { tix: 0 }, actions: { swap(c, a) { c.set('tix', a.i ?? 0); } }, update: (v, L, t, e) => { const it = e.inst.obj.userData.items; if (!it) return; const k = Math.max(0, Math.min(it.length - 1, Math.round(v.tix))); it.forEach((m, i) => { m.visible = i === k; }); } });
const planeFor = (H, t, w) => new H.T.Mesh(new H.T.PlaneGeometry(w, (w * t.h) / t.w), new H.T.MeshBasicMaterial({ map: t.tex, transparent: true, depthTest: false }));
const textHud = (H, p, o) => {
  const list = p.texts && p.texts.length ? p.texts : [p.text];
  const g = H.grp(); const items = list.map((s) => { const t = textTex(s, { size: p.size, color: p.color, stroke: p.stroke, bg: p.bg, border: p.border, maxW: p.maxW, sw: p.sw }); const m = planeFor(H, t, Math.min(t.w, 1000)); m.renderOrder = 50; g.add(m); return m; });
  g.userData.items = items; return { obj: g };
};
hudText('title', 'Título grande en pantalla. texts:[..] + swap{i}. pos y: 0.55 arriba, 0 centro', { text: 'TÍTULO', texts: null, size: 130, color: '#ffffff', stroke: '#14141c', bg: '', border: '', maxW: 880, sw: 18 }, (H, p) => textHud(H, p));
hudText('card', 'Tarjeta de texto con fondo (nota, dato, cita). texts:[..] + swap{i}', { text: 'Dato', texts: null, size: 70, color: '#14141c', stroke: '#ffffff', bg: '#ffffff', border: '#14141c', maxW: 760, sw: 0 }, (H, p) => textHud(H, p));
hudText('stamp', 'Sello inclinado (FALSO, TOP SECRET…). Usa rz:-12', { text: 'SELLO', texts: null, size: 150, color: '#e63946', stroke: '', bg: '', border: '#e63946', maxW: 900, sw: 0 }, (H, p) => { const o = textHud(H, p); o.obj.rotation.z = -0.2; return o; });
HUD('emoji', 'Emoji enorme en pantalla (reacciones). e:"😱"', { e: '😱', size: 360 }, (H, p) => { const t = textTex(p.e, { size: 200, sw: 0, stroke: false }); const m = planeFor(H, t, p.size); m.renderOrder = 50; return { obj: m }; });
HUD('counter', 'Contador numérico animado: set{val:N,d}. prefix/suffix/dec', { val: 0, prefix: '', suffix: '', dec: 0, size: 220, color: '#ffffff', stroke: '#14141c', sep: true }, (H, p) => { const m = planeFor(H, textTex('0', { size: p.size, color: p.color, stroke: p.stroke }), 500); m.renderOrder = 50; return { obj: m, m }; },
  { chans: { val: 0 }, actions: { count(c, a) { c.tw('val', a.to ?? 100); } }, update: (v, L, t, e) => {
    const p = e.p, n = v.val, s = p.prefix + (p.sep ? Number(n.toFixed(p.dec)).toLocaleString('es-ES', { minimumFractionDigits: p.dec, maximumFractionDigits: p.dec }) : n.toFixed(p.dec)) + p.suffix;
    if (e.inst.last !== s) { e.inst.last = s; const tx = textTex(s, { size: p.size, color: p.color, stroke: p.stroke }); const m = e.inst.m; m.material.map = tx.tex; m.material.needsUpdate = true; m.geometry.dispose(); m.geometry = new e.eng.T.PlaneGeometry(Math.min(tx.w, 1000), (Math.min(tx.w, 1000) * tx.h) / tx.w); }
  } });
HUD('progress', 'Barra de progreso (set{v:0..1}). label opcional', { color: '#7bff6b', bg: '#14141c', w: 800, h: 60, label: '' }, (H, p) => {
  const back = H.pln(p.w + 16, p.h + 16, '#ffffff', { z: 0 }), bar0 = H.pln(p.w, p.h, p.bg, { z: 1 }), fill = H.pln(p.w, p.h, p.color, { z: 2 }); [back, bar0, fill].forEach((m) => { m.material.depthTest = false; m.renderOrder = 50; });
  const g = H.grp([back, bar0, fill]);
  if (p.label) { const t = textTex(p.label, { size: 60, color: '#fff', stroke: '#14141c' }); const l = planeFor(H, t, Math.min(t.w, 700)); l.position.set(0, p.h + 40, 3); l.renderOrder = 60; g.add(l); }
  return { obj: g, fill };
}, { chans: { v: 0 }, actions: { fill(c, a) { c.tw('v', a.to ?? 1); } }, update: (v, L, t, e) => { const f = e.inst.fill, u = Math.max(0.001, Math.min(1, v.v)); f.scale.x = u; f.position.x = -(e.p.w * (1 - u)) / 2; } });
HUD('arrow', 'Flecha 2D en pantalla apuntando a +Y (rz para girar)', { color: '#ffd93b', size: 260 }, (H, p) => { const sh = new H.T.Shape(); const L = p.size, w = L * 0.55, b = L * 0.2, h = L * 0.45; [[-b, 0], [b, 0], [b, L - h], [w / 2, L - h], [0, L], [-w / 2, L - h], [-b, L - h]].forEach(([x, y], i) => (i ? sh.lineTo(x, y) : sh.moveTo(x, y))); const m = new H.T.Mesh(new H.T.ShapeGeometry(sh), new H.T.MeshBasicMaterial({ color: p.color, depthTest: false })); m.renderOrder = 50; const o = new H.T.Mesh(new H.T.ShapeGeometry(sh), new H.T.MeshBasicMaterial({ color: '#14141c', depthTest: false })); o.scale.setScalar(1.12); o.position.set(0, -L * 0.06, -1); o.renderOrder = 49; return { obj: H.grp([o, m]) }; });
