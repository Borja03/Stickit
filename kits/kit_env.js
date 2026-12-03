// kit_env.js — entornos (env.*) y elementos de pantalla (hud.*).
// HUD: x,y normalizados (-1..1, y arriba; 0,0 centro; subs ocupan y≈-0.28). Tamaño de pantalla 1080×1920.
import { register, EASE } from '../engine/core.js';
import { textTex } from '../engine/textures.js';

const ENV = (name, desc, params, build, more = {}) => register('env', name, { desc, params, build, ...more });
const HUD = (name, desc, params, build, more = {}) => register('hud', name, { desc, params, build, ...more });
const setBg = (e, c, fog) => { const T = e.eng.T; if (e.eng.sky) e.eng.sky.visible = false; e.eng.scene.background = new T.Color(c); if (fog) e.eng.scene.fog = new T.Fog(c, fog[0], fog[1]); };

// ───────── entornos ─────────
const SKY = { day: ['#7cc7ff', '#e6f6ff', '#7fd36b'], sunset: ['#ff8a5c', '#ffd9a0', '#6bbf6b'], night: ['#0b1030', '#26356b', '#2e5a3a'], snow: ['#b9d7ee', '#f2f8ff', '#ffffff'], desert: ['#8fd3ff', '#fff0c8', '#e8c27a'] };
ENV('field', 'Exterior con cielo, suelo, colinas y nubes. theme: day|sunset|night|snow|desert', { theme: 'day', trees: 5, clouds: 3, ground: '' }, (H, p, e) => {
  const th = SKY[p.theme] || SKY.day, g = H.grp(), lk = p.theme === 'day' ? 'day' : p.theme === 'sunset' ? 'golden' : null;
  if (lk) e.eng.setLook(lk, !!e.eng.meta?.bg); else { setBg(e, th[1], [18, 55]); e.eng.scene.background = H.gradTex([[0, th[0]], [1, th[1]]]); }
  g.add(H.circle(lk ? 380 : 60, lk ? (p.ground || '#8fbf6a') : (p.ground || th[2]), { rx: -90, y: -0.01, z: lk ? -60 : -5, out: 0 }));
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

// ── pueblo western: calle de arena en un punto de fuga, fachadas de madera detalladas, porches, farolas con halo, sombras cruzadas y polvo ──
// Código de color por localización: day azul+dorado · blue azul+ámbar · sunset naranja+púrpura · night cobalto
const TOWN = {
  day: { look: 'day', sky: ['#5b9fe2', '#89c7fa'], sand: '#ddb588', shade: '#8f86b8', mesa: '#b4664a', tint: '#ffffff', cloud: '#ffffff', win: '#42567a' },
  blue: { look: 'day', sky: ['#4e69ae', '#8fa6d8'], sand: '#ecaf6f', shade: '#6a5f98', mesa: '#7d5a78', tint: '#c9d2f2', cloud: '#c7d3f4', win: '#2f3f6c' },
  sunset: { look: 'golden', sky: ['#3c375c', '#e7b57d'], sand: '#c18c61', shade: '#5a4672', mesa: '#91584f', tint: '#ffd2a8', cloud: '#f3c3a0', win: '#ffd27a' },
  night: { look: 'day', sky: ['#060c2d', '#1c3389'], sand: '#26386f', shade: '#0b154c', mesa: '#111d5c', tint: '#4a5cb0', cloud: '#34478f', win: '#ffb25a' },
};
const FACADES = [['#4f78a8', 'Photographs', 'Portraits · Tintypes'], ['#a4402f', 'Feed & Livery', 'Hay · Oats · Stables'], ['#8a5a38', 'Gunsmiths', 'Repairs · Ammunition'], ['#e3cfa4', 'First Bank', 'Established 1872'], ['#6f93ad', 'Portraits', 'Family · Weddings'], ['#b5533a', 'Hotel', 'Rooms · Baths · Meals']];
const TRIM = '#efe2c0', DARKWOOD = '#3a2016';
const rgba = (hex, a) => { const n = parseInt(hex.slice(1), 16); return `rgba(${n >> 16},${(n >> 8) & 255},${n & 255},${a})`; };
const canvasTex = (T, cv) => { const t = new T.CanvasTexture(cv); t.colorSpace = T.SRGBColorSpace; return t; };
const facadeTex = (T, [c, name, sub], th, seed, blur) => { // fachada con frontón arqueado (alpha), tablas, cartel, ventanas con marco, sombra del porche
  const W = 700, HH = 1000, cv = document.createElement('canvas'); cv.width = W; cv.height = HH; const g = cv.getContext('2d');
  let s = seed; const rnd = () => ((s = (s * 16807) % 2147483647) / 2147483647);
  if (blur) g.filter = `blur(${blur}px)`;
  const front = () => { g.beginPath(); g.moveTo(0, 120); g.lineTo(60, 120); g.quadraticCurveTo(W / 2, -40, W - 60, 120); g.lineTo(W, 120); g.lineTo(W, HH); g.lineTo(0, HH); g.closePath(); };
  g.save(); front(); g.clip();
  g.fillStyle = c; g.fillRect(0, 0, W, HH);
  for (let y = 20; y < HH; y += 24) { g.fillStyle = `rgba(255,255,255,${0.03 + rnd() * 0.06})`; g.fillRect(0, y, W, 9); g.fillStyle = 'rgba(30,15,40,.32)'; g.fillRect(0, y + 21, W, 3); for (let x = ((y / 24) % 2) * 90 + rnd() * 40; x < W; x += 170 + rnd() * 70) { g.fillStyle = 'rgba(30,15,40,.22)'; g.fillRect(x, y, 3, 21); } }
  let gr = g.createLinearGradient(0, 0, 0, HH); gr.addColorStop(0, 'rgba(255,250,235,.2)'); gr.addColorStop(0.45, 'rgba(255,255,255,0)'); gr.addColorStop(1, 'rgba(40,25,80,.38)'); g.fillStyle = gr; g.fillRect(0, 0, W, HH);
  g.restore();
  g.strokeStyle = TRIM; g.lineWidth = 16; g.lineCap = 'round'; g.beginPath(); g.moveTo(0, 128); g.lineTo(60, 128); g.quadraticCurveTo(W / 2, -30, W - 60, 128); g.lineTo(W, 128); g.stroke();
  for (const x of [0, W - 34]) { g.fillStyle = TRIM; g.fillRect(x, 128, 34, HH); g.fillStyle = 'rgba(60,40,90,.28)'; g.fillRect(x + 24, 128, 10, HH); }
  // cartel con sombra, doble marco, nombre + subtítulo
  g.fillStyle = 'rgba(20,10,30,.35)'; g.fillRect(82, 178, 564, 200);
  g.fillStyle = TRIM; g.fillRect(68, 160, 564, 196); g.strokeStyle = '#5a3a26'; g.lineWidth = 10; g.strokeRect(68, 160, 564, 196); g.strokeStyle = 'rgba(90,58,38,.6)'; g.lineWidth = 3; g.strokeRect(88, 180, 524, 156);
  g.save(); g.translate(W / 2, 240); g.rotate((rnd() - 0.5) * 0.03); g.fillStyle = DARKWOOD; g.textAlign = 'center'; g.textBaseline = 'middle';
  g.font = '900 92px Rockwell, "Roboto Slab", Georgia, serif'; g.fillText(name.toUpperCase(), 0, 0, 500);
  g.font = '700 28px Georgia, serif'; g.fillText(sub.toUpperCase().split('').join(' '), 0, 72, 440); g.restore();
  // cornisa con dentículos
  g.fillStyle = TRIM; g.fillRect(34, 392, W - 68, 22); g.fillStyle = 'rgba(30,15,40,.35)'; g.fillRect(34, 414, W - 68, 6);
  for (let x = 46; x < W - 50; x += 28) { g.fillStyle = TRIM; g.fillRect(x, 420, 14, 14); g.fillStyle = 'rgba(30,15,40,.3)'; g.fillRect(x + 10, 420, 4, 14); }
  const win = (x, y, w, h, blind = true) => {
    g.fillStyle = 'rgba(20,10,30,.3)'; g.fillRect(x - 8, y - 6, w + 28, h + 30);
    g.fillStyle = TRIM; g.fillRect(x - 14, y - 14, w + 28, h + 28); g.fillRect(x - 22, y + h + 6, w + 44, 14);
    g.fillStyle = th.win; g.fillRect(x, y, w, h);
    const gw = g.createLinearGradient(0, y, 0, y + h); gw.addColorStop(0, 'rgba(10,5,30,0)'); gw.addColorStop(1, 'rgba(10,5,30,.45)'); g.fillStyle = gw; g.fillRect(x, y, w, h);
    if (blind) { g.fillStyle = 'rgba(240,225,190,.6)'; g.fillRect(x, y, w, h * 0.3); g.fillStyle = 'rgba(90,60,40,.3)'; for (let k = 1; k < 5; k++) g.fillRect(x, y + k * h * 0.06, w, 2); }
    g.save(); g.beginPath(); g.rect(x, y, w, h); g.clip(); g.fillStyle = 'rgba(255,255,255,.12)'; g.beginPath(); g.moveTo(x + w * 0.2, y + h); g.lineTo(x + w * 0.55, y); g.lineTo(x + w * 0.75, y); g.lineTo(x + w * 0.4, y + h); g.fill(); g.restore();
    g.fillStyle = TRIM; g.fillRect(x + w / 2 - 3, y, 6, h); g.fillRect(x, y + h / 2 - 3, w, 6);
  };
  win(120, 452, 90, 78, false); win(490, 452, 90, 78, false);
  win(76, 640, 170, 210); win(454, 640, 170, 210);
  g.fillStyle = TRIM; g.fillRect(272, 608, 156, 392); g.fillStyle = DARKWOOD; g.fillRect(286, 622, 128, 378);
  g.fillStyle = '#6a4028'; g.fillRect(296, 634, 50, 150); g.fillRect(354, 634, 50, 150); g.fillRect(296, 800, 50, 180); g.fillRect(354, 800, 50, 180);
  g.fillStyle = '#d9b25a'; g.beginPath(); g.arc(398, 812, 7, 0, 7); g.fill();
  // sombra del tejadillo y oclusión a pie de calle
  gr = g.createLinearGradient(0, 555, 0, 760); gr.addColorStop(0, 'rgba(30,20,70,.55)'); gr.addColorStop(1, 'rgba(30,20,70,0)'); g.fillStyle = gr; g.fillRect(0, 555, W, 205);
  gr = g.createLinearGradient(0, 880, 0, HH); gr.addColorStop(0, 'rgba(30,20,60,0)'); gr.addColorStop(1, 'rgba(30,20,60,.5)'); g.fillStyle = gr; g.fillRect(0, 880, W, 120);
  for (let i = 0; i < 260; i++) { g.fillStyle = i % 2 ? 'rgba(40,25,30,.12)' : 'rgba(255,245,220,.1)'; g.fillRect(rnd() * W, 120 + rnd() * (HH - 120), 2 + rnd() * 4, 1 + rnd() * 3); }
  const t = canvasTex(T, cv); t.anisotropy = 4; return t;
};
const sandTex = (T, th) => {
  const cv = document.createElement('canvas'); cv.width = cv.height = 512; const g = cv.getContext('2d'); let s = 17; const rnd = () => ((s = (s * 16807) % 2147483647) / 2147483647);
  g.fillStyle = th.sand; g.fillRect(0, 0, 512, 512);
  for (let i = 0; i < 50; i++) { const x = rnd() * 512, y = rnd() * 512, r = 30 + rnd() * 90, gr = g.createRadialGradient(x, y, 0, x, y, r), light = i % 2; gr.addColorStop(0, light ? 'rgba(255,230,190,.2)' : 'rgba(90,60,130,.15)'); gr.addColorStop(1, 'rgba(0,0,0,0)'); g.fillStyle = gr; g.fillRect(x - r, y - r, r * 2, r * 2); }
  for (let i = 0; i < 700; i++) { g.fillStyle = i % 3 ? 'rgba(80,45,50,.3)' : 'rgba(255,240,210,.45)'; g.beginPath(); g.arc(rnd() * 512, rnd() * 512, 0.6 + rnd() * 2.2, 0, 7); g.fill(); }
  const t = canvasTex(T, cv); t.wrapS = t.wrapT = T.RepeatWrapping; t.repeat.set(5, 40); t.anisotropy = 4; return t;
};
const groundTex = (T, th) => { // capa de luz/sombra sobre la calle: charcos de sol, sombras cruzadas de los edificios, roderas y sombra de primer plano
  const W = 512, HH = 1536, cv = document.createElement('canvas'); cv.width = W; cv.height = HH; const g = cv.getContext('2d'); let s = 29; const rnd = () => ((s = (s * 16807) % 2147483647) / 2147483647);
  for (let i = 0; i < 16; i++) { const x = 120 + rnd() * 270, y = rnd() * HH, r = 80 + rnd() * 160, gr = g.createRadialGradient(x, y, 0, x, y, r); gr.addColorStop(0, 'rgba(255,236,200,.3)'); gr.addColorStop(1, 'rgba(255,236,200,0)'); g.fillStyle = gr; g.fillRect(x - r, y - r, r * 2, r * 2); }
  g.filter = 'blur(16px)';
  for (let k = 0; k < 6; k++) { const y0 = 120 + k * 220 + rnd() * 60; g.fillStyle = rgba(th.shade, 0.32); g.beginPath(); g.moveTo(60, y0); g.lineTo(230 + rnd() * 110, y0 + 50); g.lineTo(200 + rnd() * 90, y0 + 140); g.lineTo(60, y0 + 110); g.closePath(); g.fill(); }
  for (const x of [70, W - 70]) { g.fillStyle = rgba(th.shade, 0.45); g.fillRect(x - 22, 0, 44, HH); }
  g.filter = 'blur(3px)';
  for (const x of [221, 291]) { g.strokeStyle = rgba(th.shade, 0.22); g.lineWidth = 10; g.beginPath(); g.moveTo(x, 0); for (let y = 0; y <= HH; y += 64) g.lineTo(x + Math.sin(y * 0.01) * 6, y); g.stroke(); g.strokeStyle = 'rgba(255,240,210,.18)'; g.lineWidth = 4; g.beginPath(); g.moveTo(x + 9, 0); for (let y = 0; y <= HH; y += 64) g.lineTo(x + 9 + Math.sin(y * 0.01) * 6, y); g.stroke(); }
  g.filter = 'blur(24px)';
  g.fillStyle = rgba(th.shade, 0.5); g.beginPath(); g.moveTo(-40, HH - 330); g.lineTo(300, HH - 180); g.lineTo(330, HH + 40); g.lineTo(-40, HH + 40); g.closePath(); g.fill();
  return canvasTex(T, cv);
};
const glowTex = (T, col) => { const cv = document.createElement('canvas'); cv.width = cv.height = 128; const g = cv.getContext('2d'), gr = g.createRadialGradient(64, 64, 0, 64, 64, 64); gr.addColorStop(0, rgba(col, 0.9)); gr.addColorStop(0.25, rgba(col, 0.35)); gr.addColorStop(1, rgba(col, 0)); g.fillStyle = gr; g.fillRect(0, 0, 128, 128); return canvasTex(T, cv); };
const tuftTex = (T, blur = 6) => { // hierba seca: desenfocada para enmarcar el primer plano o nítida para el plano medio
  const cv = document.createElement('canvas'); cv.width = cv.height = 256; const g = cv.getContext('2d'); if (blur) g.filter = `blur(${blur}px)`; g.lineCap = 'round';
  for (let i = 0; i < 26; i++) { g.strokeStyle = i % 2 ? '#8a6a34' : '#c89c4e'; g.lineWidth = blur ? 7 : 5; g.beginPath(); g.moveTo(128 + (i - 13) * 3, 246); g.quadraticCurveTo(128 + (i - 13) * 6, 160, 128 + (i - 13) * 9, 60 + (i % 5) * 22); g.stroke(); }
  return canvasTex(T, cv);
};
ENV('town', 'Pueblo western en perspectiva (calle de arena con luces y sombras, fachadas de madera detalladas con porche, mesetas, cables, farolas con halo, polvo). look: day|blue|sunset|night. blur: desenfoque de fachadas (px). fg: hierba/piedras en primer plano', { look: 'day', houses: 7, ground: '', blur: 3, fg: true }, (H, p, e) => {
  const T = H.T, th = TOWN[p.look === 'golden' ? 'sunset' : p.look] || TOWN.day, g = H.grp(), rnd = H.rng(21);
  const lit = p.look === 'night' || p.look === 'sunset' || p.look === 'golden';
  e.eng.setLook(th.look, !!e.eng.meta?.bg);
  if (!e.eng.meta?.bg) { if (e.eng.sky) e.eng.sky.visible = false; e.eng.scene.background = H.gradTex([[0, th.sky[0]], [1, th.sky[1]]]); e.eng.scene.fog = new T.Fog(th.sky[1], 16, 95); }
  // suelo: arena + capa de luz/sombra + piedrecitas
  g.add(H.circle(380, th.sand, { rx: -90, y: -0.04, z: -60, out: 0 }));
  g.add(H.pln(16, 140, '#ffffff', { rx: -90, y: 0, z: -50, mat: { map: sandTex(T, th) } }));
  g.add(H.pln(16, 48, '#ffffff', { rx: -90, y: 0.01, z: -18, basic: true, mat: { map: groundTex(T, th), transparent: true, depthWrite: false } }));
  for (let i = 0; i < 160; i++) g.add(H.sph(0.025 + rnd() * 0.06, H.mix(th.sand, th.shade, 0.3 + rnd() * 0.5), { x: (rnd() - 0.5) * 11, y: 0.02, z: 5 - rnd() * 26, sy: 0.6, out: 0 }));
  for (let i = 0; i < 14; i++) { const sx = rnd() > 0.5 ? 1 : -1; g.add(H.sph(0.08 + rnd() * 0.1, H.mix(th.sand, th.shade, 0.45), { x: sx * (3.4 + rnd() * 1.2), y: 0.04, z: 3 - rnd() * 24, sy: 0.55 })); }
  // casas
  const texCache = new Map();
  const fTex = (i, blur) => { const k = (i % FACADES.length) + '|' + blur; if (!texCache.has(k)) texCache.set(k, facadeTex(T, FACADES[i % FACADES.length], th, 7 + (i % FACADES.length) * 13, blur)); return texCache.get(k); };
  const wood = H.mix('#6b4029', th.shade, 0.3), cream = H.mix(TRIM, th.tint, 0.15), deck = H.mix('#7a4e30', th.shade, 0.35);
  const house = (x, z, ry, i, blur = p.blur) => {
    const w = 4.4 + (i % 2) * 0.6, h = 5 + (i % 3) * 0.8, d = 4, Hp = h + 1.4, pY = Hp * 0.45, fz = d / 2;
    const side = H.mix(H.mix(FACADES[i % FACADES.length][0], th.shade, 0.4), th.tint, 0.1);
    const parts = [
      H.box(w, h, d, side, { y: h / 2 }),
      H.pln(w, Hp, th.tint, { y: Hp / 2, z: fz + 0.03, mat: { map: fTex(i, blur), alphaTest: 0.5 } }),
      H.box(w + 0.3, 0.1, 1.3, wood, { y: pY + 0.12, z: fz + 0.65, rx: -5 }),
      H.box(w + 0.3, 0.26, 0.1, cream, { y: pY - 0.02, z: fz + 1.3 }),
      H.box(w + 0.2, 0.16, 1.3, deck, { y: 0.08, z: fz + 0.65 }),
    ];
    for (const px of [-(w / 2 - 0.15), 0, w / 2 - 0.15]) {
      parts.push(H.box(0.12, pY, 0.12, cream, { x: px, y: pY / 2, z: fz + 1.22 }));
      for (const sx of [-1, 1]) if (Math.abs(px + sx * 0.35) < w / 2) parts.push(H.box(0.42, 0.07, 0.07, cream, { x: px + sx * 0.2, y: pY - 0.3, z: fz + 1.22, rz: sx * 45 }));
    }
    if (i % 3 === 0) parts.push(H.cyl(0.26, 0.26, 0.62, H.mix('#8a5a38', th.shade, 0.25), { x: w / 2 - 0.5, y: 0.47, z: fz + 0.55 }), H.cyl(0.27, 0.27, 0.05, '#3d2a28', { x: w / 2 - 0.5, y: 0.62, z: fz + 0.55 }));
    if (i % 2 === 1) parts.push(H.box(2, 0.08, 0.08, wood, { x: -w / 4, y: 0.9, z: fz + 1.8 }), H.box(0.1, 0.9, 0.1, wood, { x: -w / 4 - 0.9, y: 0.45, z: fz + 1.8 }), H.box(0.1, 0.9, 0.1, wood, { x: -w / 4 + 0.9, y: 0.45, z: fz + 1.8 }));
    return H.grp(parts, { x, z, ry });
  };
  for (let i = 0; i < p.houses; i++) g.add(house((i - (p.houses - 1) / 2) * 5.2 + 2.6, -58, 0, i + 1, p.blur * 2));
  for (let i = 0; i < p.houses; i++) g.add(house((i - (p.houses - 1) / 2) * 5.2, -40, 0, i + 3));
  for (let i = 0; i < 6; i++) g.add(house(-7.6, -3 - i * 5.4, 90, i), house(7.6, -3 - i * 5.4, -90, i + 1));
  // mesas y cielo
  [[-32, 9, 14], [-12, 5, 9], [16, 7, 11], [36, 12, 15]].forEach(([x, h, w]) => g.add(H.cyl(w * 0.34, w * 0.5, h, H.mix(th.mesa, th.sky[1], 0.25), { x, y: h / 2, z: -78, out: 0 })));
  if (p.look !== 'night') for (let i = 0; i < 4; i++) { const x = -22 + i * 14 + rnd() * 4, y = 13 + rnd() * 6; for (const [dx, dy, r] of [[0, 0, 1.6], [1.8, 0.5, 2.1], [3.8, 0, 1.4]]) g.add(H.sph(r, th.cloud, { x: x + dx, y: y + dy, z: -70, sy: 0.75, out: 0, basic: true })); }
  else for (let i = 0; i < 50; i++) g.add(H.sph(0.09, '#cdd6ff', { x: (rnd() - 0.5) * 90, y: 8 + rnd() * 30, z: -75, out: 0, basic: true }));
  // farolas con halo
  const glow = glowTex(T, '#ffd27a');
  for (const s of [-1, 1]) for (let i = 0; i < 4; i++) {
    const x = s * 4.0, z = -3 - i * 8;
    g.add(H.cyl(0.07, 0.09, 4.2, '#3d2a28', { x, z, y: 2.1 }), H.sph(0.2, lit ? '#ffc46a' : '#f3e6c4', { x, z, y: 4.3, basic: true }), H.cone(0.24, 0.18, '#2a2030', { x, z, y: 4.55 }));
    const halo = H.pln(1.6, 1.6, '#ffffff', { x, z: z + 0.05, y: 4.3, basic: true, mat: { map: glow, transparent: true, depthWrite: false, blending: T.AdditiveBlending, opacity: lit ? 1 : 0.35 } });
    halo.userData.noink = true; g.add(halo);
  }
  for (let i = 0; i < 3; i++) g.add(H.rod([-7, 8.5 - i * 0.5, -6 - i * 7], [7, 6.6 - i * 0.4, -10 - i * 7], 0.012, '#2a2030', { out: 0 }));
  // hierba seca nítida en los bordes de la calle
  const tuftSharp = tuftTex(T, 0);
  for (let i = 0; i < 24; i++) { const sx = rnd() > 0.5 ? 1 : -1, s = 0.25 + rnd() * 0.3, m = H.pln(s, s, th.tint, { x: sx * (3.1 + rnd() * 1.1), z: 4 - rnd() * 30, y: s * 0.45, mat: { map: tuftSharp, alphaTest: 0.5 } }); m.userData.noink = true; g.add(m); }
  // motas de polvo en el aire
  for (let i = 0; i < 40; i++) g.add(H.sph(0.012 + rnd() * 0.02, lit ? '#ffe2b0' : '#fff6e0', { x: (rnd() - 0.5) * 8, y: 0.3 + rnd() * 3, z: 3 - rnd() * 20, out: 0, basic: true, mat: { transparent: true, opacity: 0.5, depthWrite: false } }));
  if (p.fg) { const tex = tuftTex(T); for (const [x, z, s] of [[-2.3, 2.6, 1.1], [2.4, 2.2, 0.9], [-3.1, 0.5, 1.2], [3.2, -0.5, 1]]) { const m = H.pln(s, s, th.tint, { x, z, y: s * 0.45, mat: { map: tex, transparent: true, depthWrite: false } }); m.userData.noink = true; g.add(m); } }
  return g;
}, { opts: { look: ['day', 'blue', 'sunset', 'night', 'golden'] } });

// ── interiores ──
const poster = (H, text, o) => H.grp([H.box(1.5, 1, 0.05, '#e8d6ae'), H.label(text, { w: 1.35, size: 70, color: '#3a2016', stroke: false, sw: 0, z: 0.05 })], o);
const planks = (H, g, color, n = 22) => { for (let i = 0; i < n; i++) g.add(H.box(0.8, 9, 0.2, H.mix(color, '#000000', (i % 3) * 0.07), { x: (i - (n - 1) / 2) * 0.82, y: 4.5, z: -6, out: 0 })); };
ENV('saloon', 'Interior de saloon: madera cálida, ventanas azules de noche y lámpara colgante', {}, (H, p, e) => {
  setBg(e, '#271526', [10, 30]);
  const g = H.grp([H.box(20, 0.2, 16, '#7b362a', { y: -0.1, out: 0 })]);
  planks(H, g, '#5c2a26');
  for (const x of [-2.8, 2.8]) g.add(H.box(2, 2.4, 0.1, '#994b33', { x, y: 3, z: -5.85 }), H.pln(1.7, 2.1, '#1c3389', { x, y: 3, z: -5.79 }), H.box(0.08, 2.1, 0.06, '#994b33', { x, y: 3, z: -5.76 }), H.box(1.7, 0.08, 0.06, '#994b33', { x, y: 3, z: -5.76 }));
  g.add(H.box(7, 1.2, 0.8, '#994b33', { y: 0.6, z: -4.6 }), H.box(7.3, 0.12, 1, '#d9ae91', { y: 1.26, z: -4.6 }));
  for (let i = 0; i < 9; i++) g.add(H.cyl(0.08, 0.1, 0.42, ['#476359', '#994b33', '#d9ae91'][i % 3], { x: -2.8 + i * 0.7, y: 1.53, z: -4.6 }));
  g.add(H.cyl(0.02, 0.02, 2, '#22151c', { y: 5.2, z: -2, out: 0 }), H.cone(0.6, 0.5, '#476359', { y: 4.1, z: -2 }), H.sph(0.18, '#ffd58a', { y: 3.82, z: -2, basic: true }));
  g.add(poster(H, 'NO SPITTING', { y: 3.6, z: -5.85 }));
  return g;
});
ENV('telegraph', 'Oficina del telégrafo: tablas verde azuladas, ojos de buey, techo lila, escritorio y carteles. night: haces azules', { night: false }, (H, p, e) => {
  setBg(e, p.night ? '#060c2d' : '#22202c', [12, 32]);
  const g = H.grp([H.box(20, 0.2, 16, '#5f2e27', { y: -0.1, out: 0 })]);
  planks(H, g, p.night ? '#24365a' : '#476359');
  g.add(H.cyl(9, 9, 0.2, '#8d7bb0', { y: 13.4, z: -5.8, rx: 90, out: 0 }));
  for (const x of [-2.4, 2.4]) {
    g.add(H.circle(0.95, p.night ? '#707eb5' : '#89c7fa', { x, y: 4, z: -5.8 }), H.tor(0.95, 0.14, '#5f2e27', { x, y: 4, z: -5.75 }), H.tor(1.28, 0.1, '#5f2e27', { x, y: 4.05, z: -5.75, arc: 180 }));
    if (p.night) { const beam = H.cone(1.2, 5.5, '#8fb4ff', { x: x * 0.65, y: 2.3, z: -3.6, rx: -42, out: 0, mat: { transparent: true, opacity: 0.14, depthWrite: false } }); beam.userData.noink = true; g.add(beam); }
  }
  g.add(poster(H, 'Think before you draw', { x: 0, y: 4.2, z: -5.8 }), poster(H, 'Reward Slow Eddie $500', { x: -2.6, y: 2.1, z: -5.8, rz: -4 }), poster(H, 'Nobody home', { x: 2.7, y: 2.1, z: -5.8, rz: 3 }));
  g.add(H.box(3, 0.12, 1, '#8a5a38', { y: 0.9, z: -2.2 }), H.box(2.8, 0.85, 0.8, '#5f2e27', { y: 0.43, z: -2.2 }));
  g.add(H.cyl(0.14, 0.18, 0.1, '#c9a24a', { x: -1.1, y: 1.01, z: -2.1 }), H.cyl(0.08, 0.11, 0.35, '#ffd58a', { x: -1.1, y: 1.23, z: -2.1, basic: true }));
  g.add(H.sph(0.2, '#3f78c4', { x: 1.05, y: 1.14, z: -2.1, sy: 0.85 }), H.rod([1.2, 1.12, -2.1], [1.45, 1.3, -2.1], 0.035, '#3f78c4'), H.box(0.5, 0.01, 0.35, '#f7d4ae', { x: 0.2, y: 0.97, z: -1.95, ry: 12 }));
  return g;
});
register('env', 'tienda', {
  desc: 'Tienda con mostrador, caja registradora y estanterías con productos. theme: day|sunset',
  params: { theme: 'day', shelves: 3, floor: '#d9c7a3', wall: '#f1e6d0', accent: '#d9534f' },
  opts: { theme: ['day', 'sunset'] },
  doc: { note: 'Para escenas de compras, comercio o diálogos tras un mostrador. shelves = estanterías en la pared del fondo (1-4).' },
  build(H, p, e) {
    const T = H.T, sunset = p.theme === 'sunset', g = H.grp(), rnd = H.rng(11);
    e.eng.setLook(sunset ? 'golden' : 'day', !!e.eng.meta?.bg);
    if (!e.eng.meta?.bg) { // cielo propio: hay que ocultar la cúpula del motor
      e.eng.sky.visible = false;
      e.eng.scene.background = H.gradTex(sunset ? [[0, '#3c375c'], [1, '#e7b57d']] : [[0, '#5fc3ff'], [1, '#dff4ff']]);
      e.eng.scene.fog = new T.Fog(sunset ? '#e7b57d' : '#dff4ff', 30, 140);
    }
    // Suelo exterior, suelo interior y paredes (frente abierto hacia la cámara)
    g.add(H.pln(120, 120, '#8a8f98', { rx: -90, y: -0.01, out: 0 }));
    g.add(H.pln(14, 10, p.floor, { rx: -90, y: 0.01, z: -1, out: 0 }));
    g.add(H.box(14.4, 3.2, 0.2, p.wall, { y: 1.6, z: -6.1 }));
    g.add(H.box(0.2, 3.2, 10, p.wall, { x: -7.1, y: 1.6, z: -1 }));
    g.add(H.box(0.2, 3.2, 10, p.wall, { x: 7.1, y: 1.6, z: -1 }));
    g.add(H.box(14.4, 0.25, 0.3, p.accent, { y: 3.1, z: -5.9 }));
    g.add(H.label('TIENDA', { x: 0, y: 2.75, z: -5.95, w: 3, color: '#ffffff', bg: p.accent }));

    const cols = ['#e63946', '#f4a261', '#2a9d8f', '#457b9d', '#e9c46a', '#9b5de5', '#f1faee'];
    const pick = () => cols[Math.floor(rnd() * cols.length)];
    // Estantería de 4 baldas con productos (cajas y botes)
    const shelf = (x, z, ry, w) => {
      const s = H.grp([], { x, z, ry });
      s.add(H.box(0.06, 2.2, 0.5, '#8a5a3c', { x: -w / 2, y: 1.1 }));
      s.add(H.box(0.06, 2.2, 0.5, '#8a5a3c', { x: w / 2, y: 1.1 }));
      s.add(H.box(w, 2.2, 0.04, '#6e4a30', { y: 1.1, z: -0.23 }));
      for (let k = 0; k < 5; k++) {
        const y = 0.15 + k * 0.5;
        s.add(H.box(w, 0.05, 0.5, '#a0714c', { y }));
        if (k === 4) continue;
        for (let i = 0; i < Math.floor(w / 0.3); i++) {
          const h = 0.2 + rnd() * 0.12, px = -w / 2 + 0.25 + i * 0.3, py = y + 0.025 + h / 2, c = pick();
          s.add(i % 3 === 0 ? H.cyl(0.09, 0.09, h, c, { x: px, y: py }) : H.box(0.2, h, 0.2, c, { x: px, y: py }));
        }
      }
      return s;
    };
    const n = Math.max(1, Math.min(4, p.shelves | 0));
    for (let i = 0; i < n; i++) g.add(shelf((i - (n - 1) / 2) * 2.6, -5.7, 0, 2.2));
    for (const z of [-3.5, -0.5]) { g.add(shelf(-6.7, z, 90, 2.2)); g.add(shelf(6.7, z, -90, 2.2)); }

    // Mostrador con caja registradora
    const c = H.grp([], { z: 1.5 });
    c.add(H.box(3.6, 1, 0.8, '#8a5a3c', { y: 0.5 }));
    c.add(H.box(3.8, 0.08, 1, '#e8d9b8', { y: 1.04 }));
    c.add(H.box(3.2, 0.6, 0.02, p.accent, { y: 0.5, z: 0.41, out: 0 }));
    c.add(H.box(0.5, 0.2, 0.4, '#3b3f46', { x: 0.9, y: 1.18 }));
    c.add(H.box(0.46, 0.06, 0.36, '#c9ccd1', { x: 0.9, y: 1.31, z: 0.02 }));
    c.add(H.box(0.36, 0.22, 0.04, '#2a2d33', { x: 0.9, y: 1.46, z: -0.1 }));
    c.add(H.pln(0.3, 0.14, '#7fe3a3', { x: 0.9, y: 1.47, z: -0.07, out: 0 }));
    c.add(H.box(0.5, 0.2, 0.35, '#c9a36b', { x: -1.2, y: 1.18 })); // cesta
    for (let i = 0; i < 3; i++) c.add(H.box(0.18, 0.2 + rnd() * 0.1, 0.18, pick(), { x: -0.6 + i * 0.25, y: 1.18, z: 0.05 }));
    g.add(c);
    return g;
  },
});
register('env', 'playa', {
  desc: 'Playa a mediodía con yate fondeado y hamacas bajo palmeras. theme: day|sunset',
  params: { theme: 'day', hammocks: 3, palms: 4, sea: '#2fa6d8', yacht: '#ffffff', accent: '#e4572e' },
  opts: { theme: ['day', 'sunset'] },
  doc: { note: 'Para escenas de vacaciones, lujo o descanso junto al mar. Por defecto es mediodía (theme: day); hammocks = número de hamacas (0-5).' },
  build(H, p, e) {
    const T = H.T, sunset = p.theme === 'sunset', g = H.grp(), rnd = H.rng(21);
    e.eng.setLook(sunset ? 'golden' : 'day', !!e.eng.meta?.bg);
    if (!e.eng.meta?.bg) { // cielo propio: hay que ocultar la cúpula del motor
      e.eng.sky.visible = false;
      e.eng.scene.background = H.gradTex(sunset ? [[0, '#3c375c'], [1, '#f0b27a']] : [[0, '#2f9cf0'], [1, '#cfeeff']]);
      e.eng.scene.fog = new T.Fog(sunset ? '#f0b27a' : '#cfeeff', 40, 160);
    }
    // Arena, mar, espuma y sol alto (mediodía)
    g.add(H.pln(140, 140, sunset ? '#c9996a' : '#f5deaa', { rx: -90, y: 0, z: -35, out: 0 }));
    g.add(H.pln(220, 80, p.sea, { rx: -90, y: 0.02, z: -90, out: 0 }));
    g.add(H.pln(220, 1.2, '#ffffff', { rx: -90, y: 0.03, z: -50.5, out: 0 }));
    g.add(H.circle(sunset ? 7 : 5, sunset ? '#ffd9a0' : '#fffbe0', { x: sunset ? 25 : 6, y: sunset ? 14 : 60, z: -110, out: 0, basic: true }));

    // Palmeras al fondo de la arena
    const n = Math.max(0, Math.min(8, p.palms | 0));
    for (let i = 0; i < n; i++) {
      const x = (i - (n - 1) / 2) * 5.2 + (rnd() - 0.5) * 1.5, z = -12 - rnd() * 4, h = 3.4 + rnd() * 0.8;
      g.add(H.cyl(0.15, 0.24, h, '#8a5a3c', { x, z, y: h / 2 }));
      for (let k = 0; k < 6; k++) {
        const a = (k / 6) * 6.283;
        g.add(H.sph(0.8, '#3fa34d', { x: x + Math.cos(a) * 1.1, y: h + 0.1, z: z + Math.sin(a) * 1.1, sx: 1.6, sy: 0.22, sz: 0.7, ry: -a * 57.3, out: 0.6 }));
      }
    }

    // Hamaca de tela entre dos postes (centrada en x, apoyada en y=0)
    const hammock = (x, z, col) => {
      const h = H.grp([], { x, z });
      for (const s of [-1, 1]) h.add(H.cyl(0.05, 0.07, 1.7, '#7a4f2f', { x: s * 1.2, y: 0.85, rz: s * -6 }));
      h.add(H.box(2.1, 0.08, 0.7, col, { y: 0.95 }));
      h.add(H.box(0.5, 0.12, 0.6, '#ffffff', { x: -0.7, y: 1.05 })); // almohada
      h.add(H.rod([-1.2, 1.55, 0], [-0.9, 1.0, 0], 0.012, '#d8cbb0', { out: 0 }));
      h.add(H.rod([1.2, 1.55, 0], [0.9, 1.0, 0], 0.012, '#d8cbb0', { out: 0 }));
      return h;
    };
    const m = Math.max(0, Math.min(5, p.hammocks | 0)), hc = [p.accent, '#2a9d8f', '#f4a261', '#457b9d', '#e9c46a'];
    for (let i = 0; i < m; i++) g.add(hammock(-9 + i * 3.4 - (m - 1) * 0.4, -7 - (i % 2) * 0.8, hc[i]));

    // Yate fondeado en el mar (proa hacia +x)
    const y = H.grp([], { x: 12, z: -32, ry: -15 });
    y.add(H.box(10, 1.2, 3.2, p.yacht, { y: 0.5 }));
    y.add(H.box(10.2, 0.25, 3.3, p.accent, { y: 1.15 }));
    y.add(H.cone(1.6, 2.6, p.yacht, { x: 5.8, y: 0.5, rz: -90, sz: 1.0 }));
    y.add(H.box(6, 0.9, 2.8, '#f4f4f4', { x: -0.8, y: 1.7 }));
    y.add(H.box(3.4, 0.8, 2.4, '#f4f4f4', { x: -1.2, y: 2.55 }));
    y.add(H.box(3.5, 0.3, 2.5, '#2b3a4a', { x: -1.15, y: 2.6, out: 0 }));
    y.add(H.box(0.9, 0.5, 2.6, '#2b3a4a', { x: 1.7, y: 1.8, out: 0 }));
    y.add(H.cyl(0.05, 0.05, 2.2, '#cfd3d8', { x: -1.8, y: 4.3 }));
    y.add(H.pln(1.1, 0.6, p.accent, { x: -1.3, y: 4.9, z: 0, out: 0 }));
    g.add(y);
    return g;
  },
});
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