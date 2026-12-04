// kit_props.js — 3D props (suelo en y=0, unidades ≈ metros; un stickman mide ~1.9).
import { register } from '../engine/core.js';

const P = (name, desc, params, build, more = {}) => register('prop', name, { desc, params, build, ...more });
const TXT = (H, p, o = {}) => { // texto con swap opcional (tix)
  const list = p.texts && p.texts.length ? p.texts : [p.text ?? ''];
  const g = H.grp();
  const items = list.map((t) => { const m = H.label(t, { w: o.w ?? p.w ?? 1.4, color: p.color, bg: o.bg ?? p.bg, border: o.border, size: p.size || 90, maxW: p.maxW || 900, sw: o.sw }); g.add(m); return m; });
  g.userData.items = items;
  return g;
};
const swapUpdate = (v, L, t, ent) => { const it = ent.inst.obj.userData.sw?.items; if (!it) return; const k = Math.max(0, Math.min(it.length - 1, Math.round(v.tix ?? 0))); it.forEach((m, i) => { m.visible = i === k; }); };
const SWAP = { chans: { tix: 0 }, actions: { swap(c, a) { c.set('tix', a.i ?? a.to ?? 0); } } };
// Fase determinista por id: los idle no van sincronizados entre props.
const phase = (id = '') => { let h = 0; for (let i = 0; i < id.length; i++) h = (h * 31 + id.charCodeAt(i)) >>> 0; return (h % 628) / 100; };
const WOOD = (H, seed = 1) => ({ map: H.woodTex('#ffffff', seed, 2) });

// ── texto y símbolos ──
P('label', 'Texto flotante (mira a cámara). texts:[..] + swap{i} cambia el texto.', { text: 'Texto', texts: null, w: 1.6, color: '#ffffff', bg: '', size: 90 },
  (H, p) => { const g = TXT(H, p); const r = H.grp([g]); r.userData.sw = { items: g.userData.items }; return { obj: r }; },
  { billboard: true, update: swapUpdate, ...SWAP });
P('bubble', 'Bocadillo de cómic/pensamiento (billboard). Cuélgalo de la cabeza: attach{to,joint:"head",off:[0.5,0.8,0]}.', { text: '¡Hola!', texts: null, w: 1.5, kind: 'say', color: '#14141c', bg: '#ffffff', size: 80 },
  (H, p) => {
    const g = H.grp(); const t = TXT(H, { ...p, color: p.color }, { bg: p.bg, border: '#14141c' });
    g.add(t);
    if (p.kind === 'think') { g.add(H.circle(0.09, p.bg, { x: -0.35, y: -0.55 }), H.circle(0.05, p.bg, { x: -0.45, y: -0.75 })); } else g.add(H.poly([[0, 0], [0.22, 0.2], [-0.05, 0.22]], 0.001, p.bg, { x: -0.3, y: -0.5, rz: 200, out: 0 }));
    g.userData.sw = { items: t.userData.items };
    return { obj: g };
  }, { billboard: true, params_opts: {}, opts: { kind: ['say', 'think'] }, update: swapUpdate, ...SWAP });
P('emoji', 'Emoji grande (billboard). e:"💰". Con show/pop queda genial.', { e: '⭐', size: 1 }, (H, p) => ({ obj: H.label(p.e, { w: p.size, size: 200, sw: 0 }) }), { billboard: true });
P('question', 'Signo ? grande flotante', { color: '#ffd93b' }, (H, p) => ({ obj: H.label('?', { w: 0.8, size: 260, color: p.color, sw: 40 }) }), { billboard: true });
P('exclaim', 'Signo ! grande flotante', { color: '#ff5a5f' }, (H, p) => ({ obj: H.label('!', { w: 0.6, size: 260, color: p.color, sw: 40 }) }), { billboard: true });
P('shape', 'Forma básica coloreada', { shape: 'box', color: '#4da3ff', w: 1, h: 1, d: 1 }, (H, p) => {
  const m = { box: () => H.box(p.w, p.h, p.d, p.color, { y: p.h / 2 }), sphere: () => H.sph(p.w / 2, p.color, { y: p.w / 2 }), cyl: () => H.cyl(p.w / 2, p.w / 2, p.h, p.color, { y: p.h / 2 }), cone: () => H.cone(p.w / 2, p.h, p.color, { y: p.h / 2 }), star: () => H.star(5, p.w / 2, p.w / 4.2, 0.12, p.color, { y: p.w / 2 }), heart: () => H.heart(p.w / 2, 0.15, p.color, { y: p.w / 2 }) }[p.shape];
  return { obj: m ? m() : H.box(1, 1, 1, p.color) };
}, { opts: { shape: ['box', 'sphere', 'cyl', 'cone', 'star', 'heart'] } });
P('arrow', 'Flecha 3D apuntando a +Y (usa rz para girar)', { color: '#ff5a5f', len: 1.2, w: 0.5 }, (H, p) => ({ obj: H.arrow(p.len, p.w, 0.15, p.color) }));
P('heart', 'Corazón 3D', { color: '#ff3366', s: 0.5 }, (H, p) => ({ obj: H.heart(p.s, 0.2, p.color, { y: p.s * 0.8 }) }));
P('star', 'Estrella 3D', { color: '#ffd23f', s: 0.5 }, (H, p) => ({ obj: H.star(5, p.s, p.s * 0.45, 0.15, p.color, { y: p.s }) }));
P('line', 'Línea/cuerda entre dos puntos locales', { a: [0, 0, 0], b: [1, 1, 0], color: '#14141c', r: 0.025 }, (H, p) => ({ obj: H.rod(p.a, p.b, p.r, p.color, { out: 0 }) }));

// ── escenografía y mobiliario ──
P('sign', 'Cartel con poste y texto', { text: 'TEXTO', color: '#14141c', bg: '#ffffff', w: 1.4, texts: null }, (H, p) => {
  const t = TXT(H, p, { bg: p.bg, border: '#14141c', w: p.w }); t.position.set(0, 1.6, 0.05); t.userData.sw = null;
  const g = H.grp([H.cyl(0.04, 0.04, 1.4, '#8a5a3c', { y: 0.7 }), t]); g.userData.sw = { items: t.userData.items }; return { obj: g };
}, { update: swapUpdate, ...SWAP });
P('chair', 'Silla (asiento a 0.4 m: pose sit encaja)', { color: '#b5651d' }, (H, p) => {
  const m = { r: 0.02, mat: WOOD(H, 2) };
  return { obj: H.grp([H.rbox(0.5, 0.06, 0.5, p.color, { y: 0.4, ...m }), H.rbox(0.5, 0.55, 0.06, p.color, { y: 0.72, z: -0.22, ...m }), ...[[-.2, -.2], [.2, -.2], [-.2, .2], [.2, .2]].map(([x, z]) => H.cyl(0.03, 0.03, 0.4, p.color, { x, z, y: 0.2, mat: WOOD(H, 2) }))]) };
});
P('table', 'Mesa', { color: '#9c6b3f', w: 1.6, d: 0.9, h: 0.75 }, (H, p) => {
  const m = { r: 0.025, mat: WOOD(H, 4) };
  return { obj: H.grp([H.rbox(p.w, 0.07, p.d, p.color, { y: p.h, ...m }), ...[[-1, -1], [1, -1], [-1, 1], [1, 1]].map(([a, b]) => H.rbox(0.07, p.h, 0.07, p.color, { x: a * (p.w / 2 - 0.08), z: b * (p.d / 2 - 0.08), y: p.h / 2, ...m }))]) };
});
P('desk', 'Escritorio con portátil opcional', { color: '#8d6e4c', laptop: true }, (H, p) => {
  const m = { r: 0.02, mat: WOOD(H, 6) };
  return { obj: H.grp([H.rbox(1.5, 0.06, 0.75, p.color, { y: 0.75, ...m }), H.rbox(0.06, 0.75, 0.7, p.color, { x: -0.7, y: 0.37, ...m }), H.rbox(0.06, 0.75, 0.7, p.color, { x: 0.7, y: 0.37, ...m }), ...(p.laptop ? [H.rbox(0.5, 0.025, 0.34, '#c9ced6', { y: 0.8, z: 0.05, r: 0.01 }), H.rbox(0.5, 0.34, 0.02, '#2b2f3a', { y: 0.97, z: -0.12, rx: -12, r: 0.01 })] : [])]) };
});
P('laptop', 'Portátil', { color: '#c9ced6' }, (H, p) => ({ obj: H.grp([H.rbox(0.5, 0.025, 0.34, p.color, { y: 0.0125, r: 0.01 }), H.rbox(0.5, 0.34, 0.02, '#2b2f3a', { y: 0.19, z: -0.16, rx: -12, r: 0.01 }), H.circle(0.04, '#ffffff', { y: 0.19, z: -0.145, rx: -12 })]) }));
P('phone', 'Móvil', { color: '#2b2f3a', screen: '#6ec6ff' }, (H, p) => ({ obj: H.grp([H.rbox(0.2, 0.38, 0.03, p.color, { y: 0.19, r: 0.025 }), H.pln(0.17, 0.32, p.screen, { y: 0.19, z: 0.017 })]) }));
P('book', 'Libro', { color: '#c0392b' }, (H, p) => ({ obj: H.grp([H.rbox(0.3, 0.05, 0.4, p.color, { y: 0.025, r: 0.012 }), H.box(0.27, 0.035, 0.37, '#fff8e6', { y: 0.025, x: 0.01, out: 0 })]) }));
P('cup', 'Taza de café', { color: '#ffffff' }, (H, p) => ({ obj: H.grp([H.cyl(0.07, 0.055, 0.12, p.color, { y: 0.06 }), H.tor(0.04, 0.012, p.color, { x: 0.08, y: 0.06, arc: 180, rz: -90, out: 0.5 }), H.cyl(0.06, 0.06, 0.005, '#5a3a22', { y: 0.115, out: 0 })]) }));
P('coin', 'Moneda con €/$', { color: '#ffd23f', sym: '$', r: 0.3 }, (H, p) => ({ obj: H.grp([H.cyl(p.r, p.r, 0.06, p.color, { y: p.r, rx: 90 }), H.label(p.sym, { w: p.r * 1.1, size: 160, color: '#a66b00', stroke: '#fff2b0', sw: 6, y: p.r, z: 0.035 }), H.label(p.sym, { w: p.r * 1.1, size: 160, color: '#a66b00', stroke: '#fff2b0', sw: 6, y: p.r, z: -0.035, ry: 180 })]) }), { chans: {} });
P('bill', 'Billete', { color: '#6dbb6d', sym: '€' }, (H, p) => ({ obj: H.grp([H.box(0.5, 0.24, 0.01, p.color, { y: 0.12 }), H.label(p.sym, { w: 0.14, size: 120, color: '#1f5f1f', stroke: false, sw: 0, y: 0.12, z: 0.008 })]) }));
P('moneybag', 'Saco de dinero', { color: '#c9a56b', sym: '$' }, (H, p) => ({ obj: H.grp([H.sph(0.3, p.color, { y: 0.3, sy: 1.05 }), H.cyl(0.1, 0.16, 0.14, p.color, { y: 0.62 }), H.tor(0.12, 0.025, '#8a5a3c', { y: 0.56, rx: 90, out: 0.6 }), H.label(p.sym, { w: 0.28, size: 160, color: '#5a3a10', stroke: false, sw: 0, y: 0.28, z: 0.3 })]) }));
P('gift', 'Regalo', { color: '#e63946', ribbon: '#ffd23f' }, (H, p) => ({ obj: H.grp([H.rbox(0.5, 0.4, 0.5, p.color, { y: 0.2, r: 0.035 }), H.box(0.52, 0.42, 0.1, p.ribbon, { y: 0.2, out: 0 }), H.box(0.1, 0.42, 0.52, p.ribbon, { y: 0.2, out: 0 }), H.sph(0.09, p.ribbon, { y: 0.46, x: 0.07 }), H.sph(0.09, p.ribbon, { y: 0.46, x: -0.07 })]) }));
P('bomb', 'Bomba con mecha', { color: '#23242e' }, (H, p) => ({ obj: H.grp([H.sph(0.28, p.color, { y: 0.28 }), H.cyl(0.07, 0.07, 0.1, '#555', { y: 0.58 }), H.rod([0, 0.62, 0], [0.12, 0.78, 0], 0.012, '#c9a56b', { out: 0 }), H.star(5, 0.1, 0.045, 0.03, '#ffb703', { x: 0.14, y: 0.82, out: 0 })]) }));
P('key', 'Llave', { color: '#ffd23f' }, (H, p) => ({ obj: H.grp([H.tor(0.1, 0.03, p.color, { y: 0.1 }), H.box(0.05, 0.4, 0.05, p.color, { y: -0.14 }), H.box(0.12, 0.05, 0.05, p.color, { x: 0.06, y: -0.28 })], { y: 0.4 }) }));
P('lock', 'Candado', { color: '#ffd23f' }, (H, p) => ({ obj: H.grp([H.box(0.34, 0.28, 0.14, p.color, { y: 0.14 }), H.tor(0.1, 0.03, '#9aa3b2', { y: 0.3, arc: 180 })]) }));
P('bulb', 'Bombilla (idea) con brillo pulsante', { color: '#fff3a0' }, (H, p) => {
  const bulb = H.sph(0.17, p.color, { y: 0.28, mat: { emissive: new H.T.Color('#ffd54a'), emissiveIntensity: 0.6 } });
  const g = H.grp([bulb, H.cyl(0.07, 0.07, 0.12, '#9aa3b2', { y: 0.08 }), ...[-40, 0, 40].map((a) => H.rod([Math.sin(a * Math.PI / 180) * 0.26, 0.28 + Math.cos(a * Math.PI / 180) * 0.26, 0], [Math.sin(a * Math.PI / 180) * 0.36, 0.28 + Math.cos(a * Math.PI / 180) * 0.36, 0], 0.012, '#ffd23f', { out: 0 }))]);
  g.userData.bulb = bulb; return { obj: g };
}, { update: (v, L, t, e) => { const b = e.inst.obj.userData.bulb; b.material.emissiveIntensity = 0.55 + Math.sin(t * 3 + phase(e.id)) * 0.22; } });
P('clock', 'Reloj de pared/pie con manecillas (chan t = horas)', { color: '#ffffff' }, (H, p) => {
  const hand = H.box(0.025, 0.2, 0.02, '#14141c', { y: 0.1, out: 0 }), min = H.box(0.02, 0.3, 0.02, '#14141c', { y: 0.15, out: 0 });
  const hg = H.grp([hand]), mg = H.grp([min]);
  const g = H.grp([H.cyl(0.4, 0.4, 0.06, p.color, { rx: 90, y: 0.4 }), H.grp([hg, mg], { y: 0.4, z: 0.04 })]);
  g.userData.h = hg; g.userData.m = mg; return { obj: g };
}, { chans: { hrs: 3 }, update: (v, L, t, e) => { const g = e.inst.obj; g.userData.h.rotation.z = -(v.hrs / 12) * Math.PI * 2; g.userData.m.rotation.z = -v.hrs * Math.PI * 2; }, actions: { time(c, a) { c.tw('hrs', a.to ?? 12); } } });
P('trophy', 'Trofeo', { color: '#ffd23f' }, (H, p) => ({ obj: H.grp([H.cyl(0.2, 0.1, 0.3, p.color, { y: 0.55 }), H.cyl(0.04, 0.04, 0.2, p.color, { y: 0.3 }), H.box(0.3, 0.08, 0.2, '#6b4a2b', { y: 0.04 }), H.tor(0.1, 0.02, p.color, { x: 0.22, y: 0.58, arc: 180, rz: -90, out: 0.6 }), H.tor(0.1, 0.02, p.color, { x: -0.22, y: 0.58, arc: 180, rz: 90, out: 0.6 })]) }));
P('flag', 'Bandera (ondea suavemente)', { color: '#e63946' }, (H, p) => {
  const cloth = H.box(0.7, 0.45, 0.02, p.color, { x: 0.37, y: 1.35 });
  const g = H.grp([H.cyl(0.025, 0.025, 1.6, '#8a8f98', { y: 0.8 }), cloth]);
  g.userData.cloth = cloth; return { obj: g };
}, { update: (v, L, t, e) => { const c = e.inst.obj.userData.cloth, ph = phase(e.id); c.rotation.y = Math.sin(t * 2.4 + ph) * 0.14; c.rotation.z = Math.sin(t * 3.1 + ph * 2) * 0.035; } });
P('balloon', 'Globo (flota suavemente)', { color: '#ff5a8a' }, (H, p) => {
  const body = H.grp([H.sph(0.28, p.color, { y: 0, sy: 1.2 }), H.cone(0.04, 0.07, p.color, { y: -0.34, rx: 180 })]);
  const g = H.grp([H.rod([0, 0.74, 0], [0, 0, 0], 0.006, '#ddd', { out: 0 }), H.grp([body], { y: 1.1 })]);
  g.userData.body = body; return { obj: g };
}, { update: (v, L, t, e) => { const b = e.inst.obj.userData.body, ph = phase(e.id); b.position.y = Math.sin(t * 1.6 + ph) * 0.055; b.rotation.z = Math.sin(t * 1.2 + ph) * 0.03; } });
P('megaphone', 'Megáfono', { color: '#ff7b3a' }, (H, p) => ({ obj: H.grp([H.cone(0.2, 0.4, p.color, { rz: -90, x: 0.2 }), H.cyl(0.07, 0.07, 0.15, '#333', { rz: 90, x: -0.1 })], { y: 0.2 }) }));
P('door', 'Puerta (abre con set{open:90})', { color: '#8a5a3c' }, (H, p) => {
  const leaf = H.grp([H.rbox(0.9, 2, 0.06, p.color, { x: 0.45, y: 1, r: 0.02, mat: WOOD(H, 8) }), H.sph(0.04, '#ffd23f', { x: 0.8, y: 1, z: 0.06, out: 0.6 })]);
  const g = H.grp([H.box(1.05, 2.1, 0.04, '#222', { y: 1.05, z: -0.03, out: 0 }), H.grp([leaf], { x: -0.45 })]); g.userData.leaf = leaf; return { obj: g };
}, { chans: { open: 0 }, update: (v, L, t, e) => { e.inst.obj.userData.leaf.rotation.y = -v.open * Math.PI / 180; }, actions: { open(c, a) { c.tw('open', a.deg ?? 85); }, close(c) { c.tw('open', 0); } } });
P('tree', 'Árbol', { color: '#3fa34d', trunk: '#8a5a3c', h: 2.2 }, (H, p) => {
  const canopy = H.grp([H.sph(p.h * 0.28, p.color, { y: p.h * 0.62 }), H.sph(p.h * 0.2, p.color, { y: p.h * 0.82, x: 0.15 })]);
  const g = H.grp([H.cyl(0.09, 0.12, p.h * 0.5, p.trunk, { y: p.h * 0.25, mat: WOOD(H, 10) }), canopy]);
  g.userData.canopy = canopy; return { obj: g };
}, { update: (v, L, t, e) => { const c = e.inst.obj.userData.canopy; c.rotation.z = Math.sin(t * 0.8 + phase(e.id)) * 0.022; } });
P('house', 'Casita', { color: '#f2c14e', roof: '#c0392b' }, (H, p) => ({ obj: H.grp([H.rbox(2, 1.4, 1.6, p.color, { y: 0.7, r: 0.04 }), H.cone(1.5, 0.9, p.roof, { y: 1.85, ry: 45, sy: 1 }), H.box(0.4, 0.8, 0.05, '#8a5a3c', { y: 0.4, z: 0.82 }), H.box(0.4, 0.4, 0.05, '#bfe3ff', { x: 0.6, y: 0.85, z: 0.82 })]) }));
P('car', 'Coche', { color: '#e63946' }, (H, p) => ({ obj: H.grp([H.rbox(2, 0.5, 0.9, p.color, { y: 0.45, r: 0.12 }), H.rbox(1, 0.4, 0.8, p.color, { y: 0.88, x: -0.1, r: 0.1 }), H.rbox(0.9, 0.3, 0.82, '#bfe3ff', { y: 0.9, x: -0.1, out: 0, r: 0.08 }), ...[[-.65, .45], [.65, .45], [-.65, -.45], [.65, -.45]].map(([x, z]) => H.cyl(0.22, 0.22, 0.12, '#23242e', { x, z, y: 0.22, rx: 90 }))]) }));
P('rocket', 'Cohete', { color: '#f1f5f9' }, (H, p) => ({ obj: H.grp([H.cyl(0.25, 0.25, 1.1, p.color, { y: 0.9 }), H.cone(0.25, 0.4, '#e63946', { y: 1.65 }), H.box(0.05, 0.4, 0.5, '#e63946', { y: 0.5, x: 0 }), H.box(0.5, 0.4, 0.05, '#e63946', { y: 0.5 }), H.circle(0.1, '#6ec6ff', { y: 1.1, z: 0.26 }), H.cone(0.15, 0.4, '#ffb703', { y: 0.15, rx: 180, out: 0 })]) }));
P('cloud', 'Nube', { color: '#ffffff' }, (H, p) => ({ obj: H.grp([H.sph(0.4, p.color, { y: 0 }), H.sph(0.5, p.color, { x: 0.5, y: 0.1 }), H.sph(0.35, p.color, { x: 1, y: -0.05 }), H.sph(0.35, p.color, { x: -0.5, y: -0.05 })]) }));
P('halo', 'Aureola (ponla en head: attach joint:"top")', { color: '#ffe066' }, (H, p) => ({ obj: H.tor(0.2, 0.03, p.color, { rx: 90, y: 0.05, mat: { emissive: new H.T.Color('#ffd23f'), emissiveIntensity: 0.5 } }) }));
P('crown', 'Corona (attach joint:"top")', { color: '#ffd23f' }, (H, p) => ({ obj: H.grp([H.cyl(0.2, 0.17, 0.12, p.color, { y: 0.06 }), ...[0, 1, 2, 3, 4].map((i) => H.cone(0.05, 0.13, p.color, { x: Math.sin(i / 5 * 6.283) * 0.18, z: Math.cos(i / 5 * 6.283) * 0.18, y: 0.18 }))]) }));
P('throne', 'Trono (asiento a 0.45 m)', { color: '#c0392b', gold: '#ffd23f' }, (H, p) => ({ obj: H.grp([H.rbox(0.8, 0.12, 0.7, p.gold, { y: 0.45, r: 0.02 }), H.rbox(0.8, 0.45, 0.7, p.color, { y: 0.22, r: 0.03 }), H.rbox(0.8, 1.2, 0.12, p.color, { y: 1.1, z: -0.3, r: 0.03 }), H.cone(0.2, 0.3, p.gold, { y: 1.85, z: -0.3 }), H.rbox(0.1, 0.5, 0.7, p.gold, { x: 0.45, y: 0.65, r: 0.02 }), H.rbox(0.1, 0.5, 0.7, p.gold, { x: -0.45, y: 0.65, r: 0.02 })]) }));
P('podium', 'Atril/podio con micro', { color: '#8d6e4c' }, (H, p) => ({ obj: H.grp([H.rbox(0.8, 1, 0.5, p.color, { y: 0.5, r: 0.03, mat: WOOD(H, 12) }), H.rbox(0.9, 0.06, 0.6, '#6b4a2b', { y: 1.03, rx: -8, r: 0.02 }), H.rod([0, 1.1, 0], [0, 1.4, 0.1], 0.015, '#333', { out: 0 }), H.sph(0.04, '#333', { y: 1.42, z: 0.1, out: 0 })]) }));
P('ballot_box', 'Urna de votación', { color: '#4da3ff' }, (H, p) => ({ obj: H.grp([H.rbox(0.7, 0.8, 0.55, p.color, { y: 0.4, r: 0.035 }), H.box(0.34, 0.03, 0.04, '#14141c', { y: 0.82, out: 0 }), H.label('VOTO', { w: 0.4, size: 100, color: '#fff', y: 0.4, z: 0.28 })]) }));
P('ballot', 'Papeleta con tick', { color: '#ffffff' }, (H, p) => ({ obj: H.grp([H.box(0.3, 0.4, 0.015, p.color, { y: 0.2 }), H.label('✔', { w: 0.15, size: 120, color: '#2ca02c', stroke: false, sw: 0, y: 0.26, z: 0.01 }), H.box(0.2, 0.015, 0.01, '#aaa', { y: 0.12, out: 0 }), H.box(0.2, 0.015, 0.01, '#aaa', { y: 0.08, out: 0 })]) }));
P('cage', 'Jaula (barrotes)', { color: '#6b7280', w: 1.4, h: 2.2 }, (H, p) => ({ obj: H.grp([H.box(p.w + 0.1, 0.06, p.w + 0.1, p.color, { y: 0.03 }), H.box(p.w + 0.1, 0.06, p.w + 0.1, p.color, { y: p.h }), ...Array.from({ length: 9 }, (_, i) => { const a = i / 9 * 6.283; return H.cyl(0.03, 0.03, p.h, p.color, { x: Math.cos(a) * p.w / 2 * 1.0, z: Math.sin(a) * p.w / 2, y: p.h / 2, out: 0.7 }); })]) }));
P('scale', 'Balanza de la justicia (chan tilt en grados)', { color: '#ffd23f' }, (H, p) => {
  const beam = H.grp([H.box(1.4, 0.05, 0.05, p.color, { y: 0 }), H.grp([H.rod([0, 0, 0], [-0.2, -0.5, 0], 0.01, '#999', { out: 0 }), H.rod([0, 0, 0], [0.2, -0.5, 0], 0.01, '#999', { out: 0 }), H.cyl(0.25, 0.2, 0.05, p.color, { y: -0.52 })], { x: -0.7 }), H.grp([H.rod([0, 0, 0], [-0.2, -0.5, 0], 0.01, '#999', { out: 0 }), H.rod([0, 0, 0], [0.2, -0.5, 0], 0.01, '#999', { out: 0 }), H.cyl(0.25, 0.2, 0.05, p.color, { y: -0.52 })], { x: 0.7 })], { y: 1.6 });
  const g = H.grp([H.cyl(0.04, 0.08, 1.6, p.color, { y: 0.8 }), H.cyl(0.25, 0.3, 0.06, p.color, { y: 0.03 }), beam]); g.userData.beam = beam; return { obj: g };
}, { chans: { tilt: 0 }, update: (v, L, t, e) => { const b = e.inst.obj.userData.beam; b.rotation.z = v.tilt * Math.PI / 180; b.children.slice(1).forEach((c) => { c.rotation.z = -v.tilt * Math.PI / 180; }); }, actions: { tilt(c, a) { c.tw('tilt', a.deg ?? 15); } } });

// ── datos / gráficos ──
P('bars', 'Gráfico de barras animado (grow 0→1). values:[..] labels:[..]', { values: [3, 5, 2, 6], labels: [], colors: ['#ff5a5f', '#4da3ff', '#ffd23f', '#3fa34d', '#c07bff'], w: 3, h: 2, showValues: true },
  (H, p) => {
    const n = p.values.length, mx = Math.max(...p.values, 1e-6), bw = (p.w / n) * 0.7, g = H.grp(), bars = [];
    g.add(H.box(p.w + 0.2, 0.05, 0.3, '#14141c', { y: -0.025, out: 0 }));
    p.values.forEach((val, i) => {
      const x = -p.w / 2 + (i + 0.5) * (p.w / n), full = (val / mx) * p.h;
      const grp = H.grp([H.box(bw, 1, bw * 0.6, p.colors[i % p.colors.length], { y: 0.5 })], { x });
      const tag = p.showValues ? H.label(String(val), { w: Math.max(0.3, bw * 0.8), size: 80, color: '#fff' }) : null;
      if (tag) grp.add(tag);
      g.add(grp); bars.push({ grp, full, tag });
      if (p.labels[i]) g.add(H.label(p.labels[i], { w: Math.max(0.4, bw), size: 70, color: '#14141c', stroke: '#ffffff', x, y: -0.22 }));
    });
    g.userData.bars = bars; return { obj: g };
  }, { chans: { grow: 1 }, update: (v, L, t, e) => { for (const b of e.inst.obj.userData.bars) { const hh = Math.max(0.001, b.full * v.grow); b.grp.children[0].scale.y = hh; b.grp.children[0].position.y = hh / 2; if (b.tag) b.tag.position.y = hh + 0.18; } }, actions: { grow(c, a) { c.tw('grow', a.to ?? 1); }, reset(c) { c.set('grow', 0); } } });
P('pie', 'Gráfico de tarta (grow 0→1). values:[..]', { values: [50, 30, 20], colors: ['#ff5a5f', '#4da3ff', '#ffd23f', '#3fa34d', '#c07bff'], r: 1 },
  (H, p) => {
    const T = H.T, sum = p.values.reduce((a, b) => a + b, 0), g = H.grp(), segs = [];
    let a0 = 0;
    p.values.forEach((val, i) => {
      const a1 = a0 + (val / sum) * Math.PI * 2, pts = [[0, 0]];
      const steps = Math.max(2, Math.ceil((a1 - a0) / 0.12));
      for (let k = 0; k <= steps; k++) { const a = a0 + ((a1 - a0) * k) / steps; pts.push([Math.cos(a) * p.r, Math.sin(a) * p.r]); }
      const m = H.poly(pts, 0.25, p.colors[i % p.colors.length], {});
      g.add(m); segs.push({ m, a0, a1 }); a0 = a1;
    });
    g.rotation.x = 0; const wrap = H.grp([g], { y: p.r + 0.1 }); wrap.userData.segs = segs; return { obj: wrap };
  }, { chans: { grow: 1 }, update: (v, L, t, e) => { for (const s of e.inst.obj.userData.segs) { const u = Math.max(0.001, Math.min(1, v.grow * 1.3 - (s.a0 / (Math.PI * 2)) * 0.3)); s.m.scale.setScalar(u); } }, actions: { grow(c, a) { c.tw('grow', a.to ?? 1); } } });
P('chart_line', 'Línea de tendencia que se dibuja (grow 0→1). values:[..]', { values: [1, 2, 1.5, 3, 4], color: '#ff5a5f', w: 3, h: 2 },
  (H, p) => {
    const n = p.values.length, mn = Math.min(...p.values), mx = Math.max(...p.values), g = H.grp(), segs = [];
    const pt = (i) => [-p.w / 2 + (i / (n - 1)) * p.w, ((p.values[i] - mn) / Math.max(1e-6, mx - mn)) * p.h, 0];
    g.add(H.box(p.w + 0.2, 0.04, 0.1, '#14141c', { y: -0.1, out: 0 }), H.box(0.04, p.h + 0.3, 0.1, '#14141c', { x: -p.w / 2 - 0.1, y: p.h / 2, out: 0 }));
    for (let i = 0; i < n - 1; i++) { const r = H.rod(pt(i), pt(i + 1), 0.045, p.color, { out: 0.6 }); g.add(r); segs.push(r); }
    const dot = H.sph(0.11, p.color); g.add(dot);
    g.userData.segs = segs; g.userData.dot = dot; g.userData.pts = Array.from({ length: n }, (_, i) => pt(i)); return { obj: g };
  }, { chans: { grow: 1 }, update: (v, L, t, e) => { const g = e.inst.obj, pts = g.userData.pts, n = pts.length - 1, f = Math.max(0, Math.min(1, v.grow)) * n; g.userData.segs.forEach((s, i) => { s.visible = f > i; }); const i = Math.min(n - 1, Math.floor(f)), u = f - i, a = pts[i], b = pts[i + 1]; g.userData.dot.position.set(a[0] + (b[0] - a[0]) * u, a[1] + (b[1] - a[1]) * u, 0); }, actions: { grow(c, a) { c.tw('grow', a.to ?? 1); } } });

// ── western (el arma lleva volumen y reflejo azulado: más "real" que el personaje) ──
P('revolver', 'Revólver cartoon metálico (attach joint:"handR")', { color: '#6f7f9c' }, (H, p) => ({ obj: H.grp([H.cyl(0.035, 0.035, 0.34, p.color, { x: 0.24, y: 0.1, rz: 90 }), H.box(0.32, 0.015, 0.02, '#cfe0ff', { x: 0.24, y: 0.125, z: 0.035, out: 0 }), H.cyl(0.07, 0.07, 0.13, p.color, { x: 0.05, y: 0.08, rz: 90 }), H.box(0.08, 0.2, 0.07, '#6b3d25', { x: -0.05, y: -0.05, rz: -20 }), H.tor(0.04, 0.012, p.color, { x: 0.04, y: 0, arc: 180, rz: 180 })]) }));
P('wanted', 'Cartel de recompensa (texts + swap)', { text: 'WANTED $500', texts: null, color: '#3a2016', bg: '#e8d6ae', w: 1.2 }, (H, p) => { const t = TXT(H, p, { bg: p.bg, border: '#3a2016', w: p.w }); const g = H.grp([t]); g.userData.sw = { items: t.userData.items }; return { obj: g }; }, { update: swapUpdate, ...SWAP });

// ── multitud ──
P('crowd', 'Multitud de mini-stickmans que botan (n, color, spread)', { n: 24, colors: ['#4da3ff', '#ff5a5f', '#ffd23f', '#3fa34d', '#c07bff'], spread: [6, 3], mood: 'cheer' },
  (H, p) => {
    const rnd = H.rng(11), g = H.grp(), ppl = [];
    for (let i = 0; i < p.n; i++) {
      const c = p.colors[i % p.colors.length];
      const a = H.grp([H.cyl(0.06, 0.06, 0.55, '#23242e', { y: 0.28, out: 0.6 }), H.cap(0.13, 0.28, c, { y: 0.62 }), H.sph(0.14, '#fff1d6', { y: 0.98 })]);
      const arms = [-1, 1].map((s) => { const arm = H.grp([H.rod([0, 0, 0], [0, 0.32, 0], 0.03, '#23242e', { out: 0.6 })], { x: s * 0.14, y: 0.72 }); a.add(arm); return arm; });
      a.position.set((rnd() - 0.5) * p.spread[0], 0, -rnd() * p.spread[1]);
      a.userData.ph = rnd() * 6.28; a.userData.arms = arms; g.add(a); ppl.push(a);
    }
    g.userData.ppl = ppl; return { obj: g };
  }, { opts: { mood: ['cheer', 'idle', 'panic'] }, update: (v, L, t, e) => { const mood = e.p.mood; for (const a of e.inst.obj.userData.ppl) { const s = Math.sin(t * (mood === 'panic' ? 9 : 5) + a.userData.ph); const base = a.position.y; a.children[0].parent.position.y = mood === 'idle' ? 0 : Math.abs(s) * (mood === 'panic' ? 0.12 : 0.1); a.userData.arms.forEach((arm, i) => { arm.rotation.z = (i ? -1 : 1) * (mood === 'idle' ? 0.2 : 2.6 + s * 0.4); }); } } });
