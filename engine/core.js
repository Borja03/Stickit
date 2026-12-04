// core.js — motor determinista: escena JSON + transcripción → timeline de canales → render(t) puro.
// Todo estado es función del tiempo t (se puede saltar/rebobinar/exportar sin errores acumulados).
import { Post } from './post.js';
import { LOOKS, applyLook, updateSun, makeSky } from './lights.js';
import { parseTranscript, makeResolver } from './words.js';
import { Subs } from './subs.js';
import { makeH } from './helpers.js';
import { setTHREE } from './textures.js';
import { Burst } from './particles.js';

// ───────────────────────── registro de kits ─────────────────────────
export const REG = { char: {}, prop: {}, env: {}, hud: {} };
export const register = (cat, name, def) => { def.cat = cat; def.name = name; REG[cat][name] = def; return def; };
export function kitDef(ref) {
  if (ref === 'stick') ref = 'char.stick';
  const [cat, name] = String(ref).split('.');
  return (REG[cat] && REG[cat][name]) || null;
}
export const allRefs = () => Object.entries(REG).flatMap(([c, o]) => Object.keys(o).map((n) => `${c}.${n}`));

// ───────────────────────── utilidades ─────────────────────────
const rad = (d) => (d * Math.PI) / 180;
const wrap180 = (a) => ((((a + 180) % 360) + 360) % 360) - 180;
const unwrap = (from, to) => from + wrap180(to - from);
export const noise = (x) => Math.sin(x * 1.7) * 0.5 + Math.sin(x * 2.9 + 1) * 0.3 + Math.sin(x * 5.3 + 2) * 0.2;

// Props que flotan, se sostienen o son FX: no llevan sombra de contacto automática.
const NO_SHADOW = new Set(['label', 'bubble', 'emoji', 'question', 'exclaim', 'arrow', 'line', 'heart', 'star', 'cloud', 'balloon', 'halo', 'crown', 'bulb', 'rocket', 'megaphone', 'revolver', 'wanted', 'crowd', 'bars', 'pie', 'chart_line', 'coin', 'bill', 'key']);

function lev(a, b) {
  const m = Array.from({ length: a.length + 1 }, (_, i) => [i, ...Array(b.length).fill(0)]);
  for (let j = 1; j <= b.length; j++) m[0][j] = j;
  for (let i = 1; i <= a.length; i++) for (let j = 1; j <= b.length; j++) m[i][j] = Math.min(m[i - 1][j] + 1, m[i][j - 1] + 1, m[i - 1][j - 1] + (a[i - 1] === b[j - 1] ? 0 : 1));
  return m[a.length][b.length];
}
export const suggest = (w, list) => {
  const best = [...list].map((x) => [lev(String(w).toLowerCase(), x.toLowerCase()), x]).sort((a, b) => a[0] - b[0])[0];
  return best && best[0] <= Math.max(2, Math.floor(String(w).length / 3)) ? ` ¿quisiste decir "${best[1]}"?` : '';
};

const bounce = (u) => { const n = 7.5625, d = 2.75; if (u < 1 / d) return n * u * u; if (u < 2 / d) return n * (u -= 1.5 / d) * u + 0.75; if (u < 2.5 / d) return n * (u -= 2.25 / d) * u + 0.9375; return n * (u -= 2.625 / d) * u + 0.984375; };
export const EASE = {
  lin: (u) => u, in: (u) => u * u * u, out: (u) => 1 - (1 - u) ** 3,
  io: (u) => (u < 0.5 ? 4 * u * u * u : 1 - (-2 * u + 2) ** 3 / 2),
  back: (u) => { const c1 = 1.70158, c3 = c1 + 1; return 1 + c3 * (u - 1) ** 3 + c1 * (u - 1) ** 2; },
  elastic: (u) => (u === 0 ? 0 : u === 1 ? 1 : 2 ** (-10 * u) * Math.sin(((u * 10 - 0.75) * 2 * Math.PI) / 3) + 1),
  bounce, step: (u) => (u < 1 ? 0 : 1),
};

// ───────────────────────── canal con keyframes ─────────────────────────
class Chan {
  // segmentos {t0,t1,v0,v1,ease}; un segmento truncado conserva su curva exacta hasta `cut` (muestreo exacto al rebobinar)
  constructor(v) { this.segs = [{ t0: -1e9, t1: -1e9, v0: v, v1: v }]; }
  sample(t) {
    const s = this.segs;
    let i = s.length - 1;
    while (i > 0 && s[i].t0 > t) i--;
    const g = s[i];
    if (g.cut !== undefined && t >= g.cut) return g.vcut;
    if (t >= g.t1) return g.v1;
    const u = (t - g.t0) / (g.t1 - g.t0);
    return g.v0 + (g.v1 - g.v0) * (g.ease ? g.ease(u) : u);
  }
  _trunc(t0) {
    const v = this.sample(t0);
    while (this.segs.length > 1 && this.segs[this.segs.length - 1].t0 >= t0) this.segs.pop();
    const g = this.segs[this.segs.length - 1];
    if (g.t1 > t0 && (g.cut === undefined || g.cut > t0)) { g.cut = t0; g.vcut = v; }
    return v;
  }
  tween(t0, t1, to, ease) {
    if (t1 <= t0 + 1e-6) return this.set(t0, to);
    const v = this._trunc(t0);
    this.segs.push({ t0, t1, v0: v, v1: to, ease });
  }
  set(t, v) { this._trunc(t); this.segs.push({ t0: t, t1: t, v0: v, v1: v }); }
}

const CORE = { x: 0, y: 0, z: 0, rx: 0, ry: 0, rz: 0, s: 1, sx: 1, sy: 1, vis: 1, op: 1, ay: 0 };
const META = new Set(['kit', 'pos', 'ry', 'rx', 'rz', 's', 'hidden']);

// ───────────────────────── entidad ─────────────────────────
class Entity {
  constructor(eng, id, decl) {
    const T = eng.T;
    this.eng = eng; this.id = id; this.ref = decl.kit;
    this.def = kitDef(decl.kit);
    this.layers = []; this.atts = []; this.shown = !decl.hidden; this._op = 1;
    this.p = { ...(this.def.params || {}) };
    for (const k of Object.keys(decl)) {
      if (META.has(k)) continue;
      if (!(k in this.p) && !(this.def.opts && k in this.def.opts)) eng.issue('warn', `${id}: parámetro "${k}" no existe en ${decl.kit}.${suggest(k, Object.keys(this.p))} Parámetros: ${Object.keys(this.p).join(', ') || '(ninguno)'}`);
      this.p[k] = decl[k];
    }
    for (const [k, list] of Object.entries(this.def.opts || {})) {
      if (this.p[k] !== undefined && typeof this.p[k] === 'string' && !list.includes(this.p[k]) && !/^#|^rgb/.test(this.p[k]) && list.length) eng.issue('warn', `${id}: ${k}="${this.p[k]}" no válido.${suggest(this.p[k], list)} Opciones: ${list.join('|')}`);
    }
    this.root = new T.Group();
    this.root.name = id;
    if (this.def.cat === 'env' && eng.baseAtmo) eng.applyAtmo(eng.baseAtmo); // sin herencia entre entornos
    let built;
    try { built = this.def.build(eng.H, this.p, this); } catch (e) {
      eng.issue('error', `${id}: el kit ${decl.kit} falló al construirse: ${e.message}`);
      built = eng.H.box(0.5, 0.5, 0.5, '#ff3355');
    }
    this.inst = built && built.obj ? built : { obj: built };
    this.root.add(this.inst.obj);
    this.shadow = null;
    if (this.def.cat === 'prop' && !this.def.billboard && this.def.shadow !== false && !decl.hidden && (decl.pos?.[1] ?? 0) <= 0.05 && !NO_SHADOW.has(this.def.name)) {
      // Sombra de contacto: se mide la huella del prop y se pega al suelo.
      let w = 1, d = 1, cx = 0, cz = 0;
      try {
        if (T.Box3 && T.Vector3) {
          const box = new T.Box3().setFromObject(this.inst.obj);
          if (box && box.getSize && box.getCenter) {
            const sz = box.getSize(new T.Vector3()), ct = box.getCenter(new T.Vector3());
            if (Number.isFinite(sz.x) && Number.isFinite(sz.z)) {
              // 1.42× la huella: el borde de la sombra asoma alrededor del prop (si no, queda tapada por su propia base).
              w = Math.max(0.18, sz.x * 1.42); d = Math.max(0.18, sz.z * 1.42);
              cx = ct.x || 0; cz = ct.z || 0;
            }
          }
        }
      } catch (_) { /* sin Box3: sombra por defecto */ }
      this.shadow = eng.H.blob(w, d);
      this.shadow.position.set(cx, 0.012, cz);
      this.root.add(this.shadow);
    }
    this.joints = this.inst.joints || {};
    this.ch = {};
    const init = { ...CORE, ...(this.def.chans || {}) };
    if (decl.pos) { init.x = decl.pos[0] ?? 0; init.y = decl.pos[1] ?? 0; init.z = decl.pos[2] ?? 0; }
    for (const k of ['rx', 'ry', 'rz', 's']) if (decl[k] !== undefined) init[k] = decl[k];
    if (decl.hidden) init.vis = 0;
    for (const [k, v] of Object.entries(init)) this.ch[k] = new Chan(v);
    this.isHud = this.def.cat === 'hud';
    this.parentDefault = this.isHud ? eng.hudRoot : eng.world;
    this.parentDefault.add(this.root);
    if (this.def.cat === 'env') eng.envs.push({ id, e: this, atmo: eng.snapAtmo() });
  }

  vals(t) { const v = {}; for (const k in this.ch) v[k] = this.ch[k].sample(t); return v; }

  update(t, eng) {
    const v = this.vals(t);
    const L = [];
    for (const l of this.layers) {
      if (t >= l.t0 && t <= l.t1) {
        const lt = t - l.t0, dur = l.t1 - l.t0;
        const env = Math.max(0, Math.min(1, lt / (l.a.in ?? 0.12), (dur - lt) / (l.a.out ?? 0.15)));
        L.push({ n: l.n, lt, dur, a: l.a, env: dur > 1e8 ? Math.min(1, lt / (l.a.in ?? 0.12)) : env });
      }
    }
    for (const l of L) {
      const a = l.a;
      switch (l.n) {
        case 'spin': v.ry += 360 * (a.rps ?? 1) * l.lt; break;
        case 'bob': v.ay += (a.amp ?? 0.15) * Math.sin(2 * Math.PI * (a.hz ?? 1) * l.lt) * l.env; break;
        case 'pulse': v.s *= 1 + (a.amp ?? 0.12) * Math.sin(2 * Math.PI * (a.hz ?? 2) * l.lt) * l.env; break;
        case 'pop': v.s *= 1 + (a.amp ?? 0.25) * Math.sin(Math.PI * Math.min(1, l.lt / Math.max(l.dur, 1e-3))); break;
        case 'wobble': v.rz += (a.amp ?? 8) * Math.sin(2 * Math.PI * (a.hz ?? 2) * l.lt) * l.env; break;
        case 'shake': v.x += (a.amp ?? 0.05) * noise(l.lt * (a.hz ?? 30)) * l.env; v.y += (a.amp ?? 0.05) * noise(l.lt * (a.hz ?? 30) + 40) * l.env * 0.6; break;
        case 'arc': v.ay += (a.h ?? 1) * Math.sin(Math.PI * Math.min(1, l.lt / Math.max(l.dur, 1e-3))); break;
        default: break;
      }
    }
    if (this.def.update) this.def.update(v, L, t, this); else if (this.inst.update) this.inst.update(v, L, t, this);

    // jerarquía / adjuntos
    let cur = null;
    for (const a of this.atts) if (a.t <= t) cur = a;
    // Un prop en la mano no proyecta sombra en el suelo: la sombra es hija del prop.
    if (this.shadow) this.shadow.visible = !(cur && cur.to);
    let parent = this.parentDefault;
    if (cur && cur.to) {
      const host = eng.ents[cur.to];
      parent = (host && (host.joints[cur.joint] || host.root)) || parent;
    }
    if (this.root.parent !== parent) parent.add(this.root);

    const vis = Math.max(0, v.vis);
    this.root.visible = vis > 0.001 && (this.parentDefault !== eng.world || !this._hiddenByHost);
    const px = this.isHud ? v.x * 540 : v.x, py = this.isHud ? v.y * 960 : v.y + v.ay;
    this.root.position.set(px, this.isHud ? py + v.ay * 960 : py, v.z);
    // La sombra de contacto se queda en el suelo aunque el prop suba (jump/bob) o se coloque en y.
    if (this.shadow) this.shadow.position.y = 0.012 - (v.y + v.ay);
    this.root.rotation.set(rad(v.rx), rad(v.ry), rad(v.rz));
    const s = v.s * vis;
    this.root.scale.set(s * v.sx, s * v.sy, s * v.sx);
    if (this.def.billboard && !this.isHud) {
      parent.updateWorldMatrix?.(true, false);
      parent.getWorldQuaternion(eng._q).invert();
      this.root.quaternion.copy(eng._q).multiply(eng.camera.quaternion);
    }
    if (v.op !== this._op) { this._op = v.op; setOpacity(this.root, v.op); }
    return v;
  }

  chan(name) { return this.ch[name] || null; }
}

function setOpacity(root, op) {
  root.traverse((o) => {
    if (!o.material) return;
    for (const m of Array.isArray(o.material) ? o.material : [o.material]) {
      if (m.userData.bo === undefined) { m.userData.bo = m.opacity ?? 1; m.userData.bt = !!m.transparent; }
      m.transparent = op < 1 || m.userData.bt;
      m.opacity = m.userData.bo * op;
    }
  });
}

// ───────────────────────── acciones genéricas (valen para cualquier entidad) ─────────────────────────
const SHOW_DEFAULT = { env: 'none', hud: 'pop', char: 'pop', prop: 'pop' };
export const GEN = {
  show(c, a) {
    const how = a.how || SHOW_DEFAULT[c.e.def.cat] || 'pop', d = c.d;
    c.e.shown = true;
    if (how === 'none') c.set('vis', 1);
    else if (how === 'fade') { c.set('vis', 1); c.set('op', 0); c.tw('op', 1, d, EASE.lin); }
    else if (how === 'drop') { const y = c.get('y'); c.set('vis', 1); c.set('y', y + 4); c.tw('y', y, d, EASE.bounce); }
    else if (how === 'slide') { const x = c.get('x'); c.set('vis', 1); c.set('x', x - 3); c.tw('x', x, d, EASE.out); }
    else { c.set('vis', 0.001); c.tw('vis', 1, d, EASE.back); }
  },
  hide(c, a) {
    const how = a.how || 'pop', d = c.d;
    if (how === 'none') c.set('vis', 0);
    else if (how === 'fade') { c.tw('op', 0, d, EASE.lin); c.set('vis', 0, c.t + d); }
    else { c.tw('vis', 0, d, EASE.in); }
  },
  move(c, a) {
    const cur = [c.get('x'), c.get('y'), c.get('z')];
    let to = a.to;
    if (typeof to === 'string') { const p = c.eng.entPos(to, c.t); if (!p) return c.err(`move.to: entidad "${to}" no existe`); to = p.map((q, i) => q + (a.off ? a.off[i] || 0 : 0)); }
    if (!to && a.by) to = cur.map((q, i) => q + (a.by[i] || 0));
    if (!to) return c.err('move necesita to:[x,y,z] o by:[dx,dy,dz]');
    ['x', 'y', 'z'].forEach((k, i) => { if (to[i] !== null && to[i] !== undefined) c.tw(k, to[i]); });
    if (a.arc) c.layer('arc', { h: a.arc }, c.d);
  },
  at(c, a) {
    const p = a.pos || a.to;
    if (p) ['x', 'y', 'z'].forEach((k, i) => { if (p[i] !== null && p[i] !== undefined) c.set(k, p[i]); });
    for (const k of ['x', 'y', 'z', 'rx', 'ry', 'rz', 's']) if (a[k] !== undefined) c.set(k, a[k]);
  },
  face(c, a) { const ang = c.eng.angleTo(c.e, a.to ?? a.ry ?? 'cam', c.t); if (ang !== null) c.tw('ry', unwrap(c.get('ry'), ang)); else c.err(`face.to inválido: ${JSON.stringify(a.to)}`); },
  turn(c, a) { GEN.face(c, { to: a.ry ?? a.to }); },
  scale(c, a) { c.tw('s', a.s ?? a.to ?? 1); },
  squash(c, a) { c.tw('sx', a.sx ?? 1); c.tw('sy', a.sy ?? 1); },
  rot(c, a) { for (const k of ['rx', 'ry', 'rz']) if (a[k] !== undefined) c.tw(k, a[k]); },
  fade(c, a) { c.tw('op', a.to ?? 0, c.d, EASE.lin); },
  set(c, a) {
    for (const [k, val] of Object.entries(a)) {
      if (['d', 'ease', 'until'].includes(k)) continue;
      if (!c.e.ch[k]) { c.err(`set: canal "${k}" no existe en ${c.e.id}.${suggest(k, Object.keys(c.e.ch))} Canales: ${Object.keys(c.e.ch).join(', ')}`); continue; }
      c.tw(k, val);
    }
  },
  spin(c, a) { c.layer('spin', a, c.d); },
  bob(c, a) { c.layer('bob', a, c.d); },
  pulse(c, a) { c.layer('pulse', a, c.d); },
  wobble(c, a) { c.layer('wobble', a, c.d); },
  shake(c, a) { c.layer('shake', a, c.d); },
  pop(c, a) { c.layer('pop', a, c.d || 0.3); },
  attach(c, a) {
    if (!c.eng.ents[a.to]) return c.err(`attach.to: entidad "${a.to}" no existe`);
    const host = c.eng.ents[a.to];
    const joint = a.joint || 'handR';
    if (!host.joints[joint] && Object.keys(host.joints).length) c.warn(`attach: ${a.to} no tiene el punto "${joint}". Puntos: ${Object.keys(host.joints).join(', ')}`);
    c.e.atts.push({ t: c.t, to: a.to, joint });
    const off = a.off || [0, 0, 0], rot = a.rot || [0, 0, 0];
    c.set('x', off[0]); c.set('y', off[1]); c.set('z', off[2]);
    c.set('rx', rot[0]); c.set('ry', rot[1]); c.set('rz', rot[2]);
    c.e.shown = true;
  },
  detach(c, a) {
    c.eng.update(c.t);
    c.e.root.updateWorldMatrix(true, false);
    const w = new c.eng.T.Vector3();
    c.e.root.getWorldPosition(w);
    c.e.atts.push({ t: c.t, to: null });
    c.set('x', w.x); c.set('y', w.y); c.set('z', w.z); c.set('rx', 0); c.set('ry', 0); c.set('rz', 0);
    if (a.to) { const ease = EASE[a.ease] || EASE.in; ['x', 'y', 'z'].forEach((k, i) => { if (a.to[i] !== null && a.to[i] !== undefined) c.tw(k, a.to[i], c.d, ease); }); if (a.arc) c.layer('arc', { h: a.arc }, c.d); }
  },
};
export const GEN_DOC = 'show{how:pop|fade|drop|slide|none,d} hide{how,d} move{to:[x,y,z|null]|"id",by,d,ease,arc} at{pos:[x,y,z],ry} face{to:"cam"|"left"|"right"|"back"|"id"|deg,d} scale{s,d} rot{rx,ry,rz,d} fade{to,d} squash{sx,sy,d} set{<canal>:v,d} spin{rps,d} bob{amp,hz,d} pulse{amp,hz,d} wobble{amp,hz,d} shake{amp,hz,d} pop{amp,d} attach{to,joint,off:[x,y,z],rot:[x,y,z]} detach{to:[x,y,z],arc,d}';

// ───────────────────────── cámara ─────────────────────────
const SIZES = { ecu: [0.55, 1.95], face: [1.1, 1.95], close: [1.9, 1.75], medium: [2.8, 1.55], full: [3.9, 1.1], wide: [6.5, 1.5], vwide: [11, 2.2] };
export const SIZE_NAMES = Object.keys(SIZES);
const CAM0 = { lx: 0, ly: 1.2, lz: 0, dist: 9, az: 0, el: 3, fov: 40, roll: 0, crp: 1, dof: 0 };
// DOF por defecto según tamaño de plano (px de círculo de confusión a 1080): primeros planos desenfocan el fondo, planos generales quedan nítidos
const DOF_BY_SIZE = { ecu: 15, face: 14, close: 12, medium: 10, full: 6, wide: 0, vwide: 0 };

// ───────────────────────── motor ─────────────────────────
export class Engine {
  constructor({ canvas, THREE, width = 1080, height = 1920 }) {
    this.T = THREE; setTHREE(THREE);
    this.H = makeH(THREE);
    this.canvas = canvas;
    this.renderer = canvas ? new THREE.WebGLRenderer({ canvas, antialias: true, preserveDrawingBuffer: true }) : null;
    this.W = width; this.Ht = height;
    if (this.renderer) { this.renderer.setPixelRatio(1); this.renderer.setSize(width, height, false); this.renderer.autoClear = false; }
    this._q = new THREE.Quaternion();
    this.post = null;
    if (this.renderer) { try { this.post = new Post(THREE, this.renderer, width, height); } catch (e) { console.warn('post desactivado:', e.message); this.post = null; } }
    this.reset();
  }

  setSize(w, h) {
    this.W = w; this.Ht = h;
    if (this.renderer) this.renderer.setSize(w, h, false);
    if (this.post) this.post.setSize(w, h);
    this.camera.aspect = w / h; this.camera.updateProjectionMatrix();
    const hw = (1920 * (w / h)) / 2;
    Object.assign(this.ocam, { left: -hw, right: hw, top: 960, bottom: -960 }); this.ocam.updateProjectionMatrix();
  }

  reset() {
    const T = this.T;
    if (this.scene) this.disposeAll();
    this.scene = new T.Scene(); this.overlay = new T.Scene();
    this.world = new T.Group(); this.hudRoot = new T.Group();
    this.scene.add(this.world); this.overlay.add(this.hudRoot);
    this.hemi = new T.HemisphereLight(0xffffff, 0x9aa3c0, 1.15); this.scene.add(this.hemi);
    this.sun = new T.DirectionalLight(0xffffff, 1.9); this.sun.position.set(4, 8, 6); this.scene.add(this.sun);
    this.sky = makeSky(T); this.sky.visible = false; this.scene.add(this.sky);
    this.look = 'day'; this.lookDef = LOOKS.day; this.cardTintRGB = [1, 1, 1]; this.cardMats = new Set(); this.creep = 0.04; this.postOn = true;
    this.camera = new T.PerspectiveCamera(40, this.W / this.Ht, 0.1, 400);
    this.ocam = new T.OrthographicCamera(-540, 540, 960, -960, -100, 100); this.ocam.position.z = 10;
    this.ents = {}; this.sys = {}; this.bursts = []; this.events = []; this.sfx = []; this.issues = [];
    this.camCh = {}; for (const [k, v] of Object.entries(CAM0)) this.camCh[k] = new Chan(v);
    this.camLayers = []; this.subs = null; this.words = []; this.duration = 5; this.t = 0;
    this.bg = '#cfe8ff';
    this.envs = []; this.envCues = []; this.activeEnvId = null; this.baseAtmo = null;
    this.setSize(this.W, this.Ht);
  }

  /** Estilo de luz/cielo: 'day' | 'golden'. keepBg: si el guion fija meta.bg se respeta el fondo liso. */
  setLook(name, keepBg = false) {
    applyLook(this, name);
    if (keepBg) { this.sky.visible = false; this.scene.background = new this.T.Color(this.bg = this.meta?.bg || this.bg); }
    return this.look;
  }

  /** Guarda la atmósfera global (look, fondo, niebla y cúpula) para restaurarla al cambiar de entorno. */
  snapAtmo() {
    const u = this.sky?.material?.uniforms, fog = this.scene.fog;
    const rgb = (c) => (c ? [c.r, c.g, c.b] : null);
    return {
      look: this.look,
      bg: this.scene.background,
      sky: !!this.sky?.visible,
      skyTop: rgb(u?.top?.value), skyHor: rgb(u?.hor?.value),
      hasDisc: u?.hasDisc ? u.hasDisc.value : 0, disc: rgb(u?.disc?.value),
      fog: fog ? { c: rgb(fog.color), near: fog.near, far: fog.far, density: fog.density } : null,
    };
  }

  /** Restaura un estado de snapAtmo(). No recrea la escena: cambia luz, cielo, fondo y niebla. */
  applyAtmo(s) {
    if (!s) return;
    const T = this.T, L = LOOKS[s.look] || LOOKS.day;
    this.look = s.look; this.lookDef = L; this.cardTintRGB = L.card;
    this.hemi.color?.set?.(L.hemi.sky); this.hemi.groundColor?.set?.(L.hemi.ground); this.hemi.intensity = L.hemi.int;
    this.sun.color?.set?.(L.sun.color); this.sun.intensity = L.sun.int;
    this.scene.background = s.bg;
    if (!s.fog) this.scene.fog = null;
    else {
      let f = this.scene.fog;
      if (!f || !f.color) { f = new T.Fog(0, s.fog.near, s.fog.far); this.scene.fog = f; }
      if (f.color && s.fog.c) { f.color.r = s.fog.c[0]; f.color.g = s.fog.c[1]; f.color.b = s.fog.c[2]; }
      if (s.fog.near !== undefined) f.near = s.fog.near;
      if (s.fog.far !== undefined) f.far = s.fog.far;
      if (s.fog.density !== undefined) f.density = s.fog.density;
    }
    if (this.sky) {
      this.sky.visible = s.sky;
      const u = this.sky.material?.uniforms;
      if (u) {
        const put = (k, v) => { if (u[k] && v) { u[k].value.r = v[0]; u[k].value.g = v[1]; u[k].value.b = v[2]; } };
        put('top', s.skyTop); put('hor', s.skyHor); put('disc', s.disc);
        if (u.hasDisc) u.hasDisc.value = s.hasDisc;
      }
    }
  }

  /** Entorno activo en t: el último cam.env ≤ t o, si no hay, el más cercano a lo que mira la cámara. */
  pickEnv(t, look) {
    if (!this.envs.length) return null;
    let cue = null;
    for (const c of this.envCues) { if (c.t <= t + 1e-6) cue = c; else break; }
    if (cue && !cue.auto) return cue.id;
    let best = null, bd = Infinity;
    for (const s of this.envs) {
      if ((s.e.ch.vis?.sample?.(t) ?? 1) <= 0.01) continue; // un env oculto no manda
      const x = s.e.ch.x?.sample?.(t) ?? 0, z = s.e.ch.z?.sample?.(t) ?? 0;
      const dx = look[0] - x, dz = look[2] - z, d = dx * dx + dz * dz;
      if (d < bd) { bd = d; best = s.id; }
    }
    return best;
  }

  setActiveEnv(id) {
    if (!id || id === this.activeEnvId) return;
    const s = this.envs.find((x) => x.id === id);
    if (!s) return;
    this.applyAtmo(s.atmo);
    this.activeEnvId = id;
  }

  disposeAll() {
    const kill = (root) => root.traverse((o) => { o.geometry?.dispose?.(); for (const m of Array.isArray(o.material) ? o.material : o.material ? [o.material] : []) m.dispose?.(); });
    kill(this.scene); kill(this.overlay);
  }

  issue(lvl, msg, i) { this.issues.push({ lvl, msg, i }); }

  // ── carga y compilación ──
  load(scene, transcript) {
    this.reset();
    const T = this.T;
    scene = scene || {};
    try { this.words = transcript ? (Array.isArray(transcript) && transcript[0]?.n ? transcript : parseTranscript(transcript)) : []; } catch (e) { this.issue('error', e.message); this.words = []; }
    if (!this.words.length) this.issue('warn', 'No hay transcripción: no habrá subtítulos ni anclas @palabra.');
    this.resolve = makeResolver(this.words);
    const meta = (this.meta = scene.meta || {});
    if (meta.light) { if (meta.light.amb !== undefined) this.hemi.intensity = meta.light.amb; if (meta.light.sun !== undefined) this.sun.intensity = meta.light.sun; }
    this.bg = meta.bg || '#cfe8ff';
    this.scene.background = new T.Color(this.bg);
    this.postOn = !!this.post && meta.post !== false; this.H.hulls = !this.postOn; // con post, la tinta es un pase (ink); sin post, contornos de malla
    this.creep = meta.creep ?? 0.04; // empuje lento de cámara en los planos (fracción de distancia por segundo; 0 = sin)
    this.setLook(meta.look || 'day', !!meta.bg);
    if (meta.fog) this.scene.fog = new T.Fog(this.bg, meta.fog[0] ?? 20, meta.fog[1] ?? 60);
    this.baseAtmo = this.snapAtmo(); // cada env parte de aquí; así no hereda el cielo del env anterior
    this.subs = new Subs(T, this.overlay, this.words, meta.subs || {});
    this.overlay.remove(this.hudRoot); this.overlay.add(this.hudRoot); // HUD por debajo de subtítulos

    const RES = new Set(['cam', 'fx', 'sfx', 'subs', 'meta']);
    for (const [id, decl] of Object.entries(scene.ents || {})) {
      if (!/^[A-Za-z_][\w]*$/.test(id) || RES.has(id)) { this.issue('error', `id "${id}" no válido (letras/números/_ y no puede ser cam, fx, sfx, subs, meta)`); continue; }
      this.addEntity(id, decl);
    }

    const rows = [];
    (scene.timeline || []).forEach((e, i) => {
      if (!Array.isArray(e) || e.length < 2 || typeof e[1] !== 'string') return this.issue('error', `timeline[${i}]: formato [tiempo, "id.accion", {args}]`, i);
      const r = this.resolve(e[0]);
      if (r.err) return this.issue('error', `timeline[${i}] ${JSON.stringify(e).slice(0, 70)}: ${r.err}`, i);
      if (r.warn) this.issue('warn', `timeline[${i}]: ${r.warn}`, i);
      rows.push({ t: r.t, tgt: e[1], a: e[2] && typeof e[2] === 'object' ? e[2] : {}, i });
      if (e[2] !== undefined && (typeof e[2] !== 'object' || Array.isArray(e[2]))) this.issue('error', `timeline[${i}]: los args deben ser un objeto {…}`, i);
    });
    rows.sort((a, b) => a.t - b.t || a.i - b.i);
    let lastEnd = 0;
    for (const r of rows) {
      if (r.t < 0) this.issue('warn', `timeline[${r.i}]: tiempo negativo`, r.i);
      const end = this.exec(r);
      lastEnd = Math.max(lastEnd, end ?? r.t);
      this.events.push({ t: r.t, tgt: r.tgt, a: r.a, i: r.i });
    }
    const wEnd = this.words.length ? this.words[this.words.length - 1].e + 0.7 : 0;
    this.duration = meta.duration || Math.max(wEnd, lastEnd + 0.3, 1);
    for (const e of Object.values(this.ents)) if (!e.shown && e.def.cat !== 'env') this.issue('warn', `"${e.id}" está hidden:true pero nunca se muestra (falta [t,"${e.id}.show"])`);
    this.update(0);
    return this.issues;
  }

  addEntity(id, decl) {
    if (!decl || !decl.kit) { this.issue('error', `${id}: falta "kit"`); return null; }
    const def = kitDef(decl.kit);
    if (!def) { this.issue('error', `${id}: kit "${decl.kit}" no existe.${suggest(decl.kit, allRefs())}`); return null; }
    const e = new Entity(this, id, decl);
    this.ents[id] = e;
    return e;
  }

  sysEnt(kind, params = {}) {
    const key = kind + JSON.stringify(params);
    if (!this.sys[key]) this.sys[key] = this.addEntity('_' + Object.keys(this.sys).length + kind.replace('.', '_'), { kit: kind, ...params });
    return this.sys[key];
  }

  entPos(id, t) {
    const e = this.ents[id];
    return e ? [e.ch.x.sample(t), e.ch.y.sample(t), e.ch.z.sample(t)] : null;
  }

  angleTo(e, to, t) {
    if (typeof to === 'number') return to;
    if (to === 'right') return 90; if (to === 'left') return -90; if (to === 'back') return 180; if (to === 'front') return 0;
    const me = this.entPos(e.id, t);
    let tgt = null;
    if (to === 'cam') {
      const az = rad(this.camCh.az.sample(t)), d = this.camCh.dist.sample(t);
      tgt = [this.camCh.lx.sample(t) + d * Math.sin(az), 0, this.camCh.lz.sample(t) + d * Math.cos(az)];
    } else if (typeof to === 'string') tgt = this.entPos(to, t);
    else if (Array.isArray(to)) tgt = to;
    if (!tgt) return null;
    const dx = tgt[0] - me[0], dz = tgt[2] - me[2];
    return Math.abs(dx) + Math.abs(dz) < 1e-6 ? 0 : (Math.atan2(dx, dz) * 180) / Math.PI;
  }

  /** Ejecuta un comando de la timeline. Devuelve el tiempo en que termina. */
  exec(r) {
    const [id, ...rest] = r.tgt.split('.');
    const name = rest.join('.');
    const a = r.a, t = r.t;
    let d = a.d;
    if (typeof d === 'string') { const q = this.resolve(d); if (q.err) { this.issue('error', `timeline[${r.i}] d: ${q.err}`, r.i); d = undefined; } else d = q.t - t; }
    if (a.until !== undefined) { const q = this.resolve(a.until); if (q.err) this.issue('error', `timeline[${r.i}] until: ${q.err}`, r.i); else d = q.t - t; }
    if (d !== undefined && (typeof d !== 'number' || d < 0)) { this.issue('error', `timeline[${r.i}]: duración inválida (${a.d})`, r.i); d = undefined; }

    const base = {
      eng: this, t, a,
      err: (m) => this.issue('error', `timeline[${r.i}] ${r.tgt}: ${m}`, r.i),
      warn: (m) => this.issue('warn', `timeline[${r.i}] ${r.tgt}: ${m}`, r.i),
    };

    if (id === 'sfx') { this.sfx.push({ t, name: name || 'pop', vol: a.v ?? 0.8 }); return t + 0.4; }
    if (id === 'subs') {
      if (name === 'hide') this.subs.hidden.push({ t0: t, t1: d !== undefined ? t + d : Infinity });
      else if (name === 'show') { const h = this.subs.hidden[this.subs.hidden.length - 1]; if (h && h.t1 > t) h.t1 = t; }
      else base.err(`subs.${name} no existe. Usa subs.hide / subs.show (estilo en meta.subs)`);
      return t;
    }
    if (id === 'cam' || (id === 'fx' && ['shake', 'punch', 'kick'].includes(name))) return this.execCam(name, { ...base, d }, id);
    if (id === 'fx') return this.execFx(name, { ...base, d });

    const e = this.ents[id];
    if (!e) { base.err(`la entidad "${id}" no existe en ents.${suggest(id, [...Object.keys(this.ents), 'cam', 'fx', 'sfx', 'subs'])}`); return t; }
    const act = (e.def.actions && e.def.actions[name]) || GEN[name];
    if (!act) {
      const all = [...Object.keys(e.def.actions || {}), ...Object.keys(GEN)];
      base.err(`${e.ref} no tiene la acción "${name}".${suggest(name, all)} Acciones: ${all.join(', ')}`);
      return t;
    }
    const dd = d ?? e.def.dd?.[name] ?? 0.5;
    const ease = EASE[a.ease] || (a.ease ? (base.warn(`ease "${a.ease}" no existe (${Object.keys(EASE).join('|')})`), EASE.io) : EASE.io);
    const ctx = {
      ...base, e, d: dd, ease, has: d !== undefined,
      get: (ch, at = t) => (e.ch[ch] ? e.ch[ch].sample(at) : 0),
      tw: (ch, to, dur = dd, ez = ease, at = t) => { if (!e.ch[ch]) return base.err(`canal "${ch}" no existe`); if (typeof to !== 'number' || Number.isNaN(to)) return base.err(`valor no numérico para ${ch}: ${JSON.stringify(to)}`); e.ch[ch].tween(at, at + dur, to, ez); },
      set: (ch, v, at = t) => { if (!e.ch[ch]) return base.err(`canal "${ch}" no existe`); e.ch[ch].set(at, v); },
      layer: (n, la = {}, dur = dd, at = t) => e.layers.push({ n, t0: at, t1: at + dur, a: la }),
      words: (t0, t1) => this.words.filter((w) => w.e > t0 && w.s < t1),
    };
    let ret;
    try { ret = act(ctx, a); } catch (err) { base.err(`error ejecutando ${name}: ${err.message}`); }
    return t + (typeof ret === 'number' ? ret : dd);
  }

  execCam(name, c, ns) {
    const { t, a, eng } = c;
    const ch = this.camCh;
    const get = (k, at = t) => ch[k].sample(at);
    const d = c.d, ease = EASE[a.ease] || EASE.io;
    const tw = (k, to, dur = d ?? 0.6) => ch[k].tween(t, t + dur, to, ease);
    const bake = () => {
      for (const l of this.camLayers) if (l.n === 'follow' && l.t1 > t) {
        const o = this.followOffset(l, t);
        l.t1 = t;
        ['lx', 'ly', 'lz'].forEach((k, i) => ch[k].set(t, get(k) + o[i]));
      }
    };
    const pt = (v) => (typeof v === 'string' ? this.entPos(v, t) : Array.isArray(v) ? v : null);
    switch (name) {
      case 'shot': case 'cut': {
        bake();
        const dur = name === 'cut' ? 0 : d ?? 0.6;
        const sz = SIZES[a.size || 'medium'];
        if (!sz) { c.err(`size "${a.size}" no existe.${suggest(a.size || '', SIZE_NAMES)} Tamaños: ${SIZE_NAMES.join('|')}`); return t; }
        let look = [get('lx'), get('ly'), get('lz')], Hv = sz[0];
        const on = a.on;
        if (Array.isArray(on) && on.length && typeof on[0] === 'string') {
          const ps = on.map((x) => this.entPos(x, t));
          if (ps.some((p) => !p)) { c.err(`cam.${name}: alguna entidad de on no existe`); return t; }
          const mx = (Math.min(...ps.map((p) => p[0])) + Math.max(...ps.map((p) => p[0]))) / 2;
          const sep = Math.max(...ps.map((p) => p[0])) - Math.min(...ps.map((p) => p[0]));
          look = [mx, ps[0][1] + sz[1], ps[0][2]];
          Hv = Math.max(Hv, (sep + 1.9) / (this.W / this.Ht));
        } else if (typeof on === 'string') {
          const p = this.entPos(on, t);
          if (!p) { c.err(`cam.${name}: entidad "${on}" no existe`); return t; }
          look = [p[0], p[1] + sz[1], p[2]];
        } else if (Array.isArray(on)) look = [...on];
        look = [look[0] + (a.dx || 0), look[1] + (a.dy || 0), look[2] + (a.dz || 0)];
        const fov = a.fov ?? get('fov');
        const dist = a.dist ?? Hv / (2 * Math.tan(rad(fov / 2)));
        tw('lx', look[0], dur); tw('ly', look[1], dur); tw('lz', look[2], dur);
        tw('dist', dist, dur); tw('dof', a.dof ?? DOF_BY_SIZE[a.size || 'medium'] ?? 0, dur); this.creepFrom(t + dur, t, dur, ease); tw('az', a.az ?? 0, dur); tw('el', a.el ?? 3, dur); tw('fov', fov, dur); tw('roll', a.roll ?? 0, dur);
        return t + dur;
      }
      case 'pan': {
        bake();
        let to = pt(a.on) || a.to;
        if (!to && a.by) to = [get('lx') + (a.by[0] || 0), get('ly') + (a.by[1] || 0), get('lz') + (a.by[2] || 0)];
        if (!to) { c.err('cam.pan necesita to:[x,y,z] | by:[dx,dy,dz] | on:"id"'); return t; }
        ['lx', 'ly', 'lz'].forEach((k, i) => { if (to[i] !== null && to[i] !== undefined) tw(k, to[i]); });
        return t + (d ?? 0.6);
      }
      case 'zoom': {
        const fov = get('fov');
        const to = a.to ?? (a.by ? get('dist') * a.by : a.size && SIZES[a.size] ? SIZES[a.size][0] / (2 * Math.tan(rad(fov / 2))) : null);
        if (to === null || to === undefined) { c.err('cam.zoom necesita to:<dist> | by:<factor, <1 acerca> | size:"close"'); return t; }
        tw('dist', to); return t + (d ?? 0.6);
      }
      case 'orbit': tw('az', get('az') + (a.deg ?? 30)); return t + (d ?? 1);
      case 'dof': tw('dof', a.px ?? a.to ?? 12); return t + (d ?? 0.4);
      case 'tilt': tw('el', get('el') + (a.deg ?? 10)); return t + (d ?? 0.6);
      case 'roll': tw('roll', a.deg ?? 0); return t + (d ?? 0.4);
      case 'fov': tw('fov', a.to ?? 40); return t + (d ?? 0.4);
      case 'follow': {
        bake();
        const e = this.ents[a.on];
        if (!e) { c.err(`cam.follow: entidad "${a.on}" no existe`); return t; }
        this.camLayers.push({ n: 'follow', t0: t, t1: d !== undefined ? t + d : 1e9, a: { on: a.on, lag: a.lag ?? 0.12, axes: a.axes || 'xz', base: this.entPos(a.on, t) } });
        return t + (d ?? 0);
      }
      case 'unfollow': bake(); return t;
      case 'kick': this.camLayers.push({ n: 'kick', t0: t, t1: t + (d ?? 0.23), a: { amp: a.amp ?? 0.1, roll: a.roll ?? 2.5 } }); return t + (d ?? 0.23);
      case 'shake': this.camLayers.push({ n: 'shake', t0: t, t1: t + (d ?? 0.4), a: { amp: a.amp ?? 0.12, hz: a.hz ?? 28 } }); return t + (d ?? 0.4);
      case 'punch': this.camLayers.push({ n: 'punch', t0: t, t1: t + (d ?? 0.3), a: { amt: a.amt ?? 0.18 } }); return t + (d ?? 0.3);
      case 'env': {
        // Cambia el entorno activo (fondo, niebla, cielo y luz). on:"id" lo fija; on:"auto" vuelve al más cercano a cámara.
        const target = a.on ?? a.id;
        if (target === 'auto' || target === null) { this.envCues.push({ t, auto: true }); return t; }
        const en = this.ents[target];
        if (!en) { c.err(`cam.env: la entidad "${target}" no existe.${suggest(target, this.envs.map((x) => x.id))}`); return t; }
        if (en.def.cat !== 'env') { c.err(`cam.env: "${target}" es ${en.def.cat}, no un entorno`); return t; }
        this.envCues.push({ t, id: target }); return t;
      }
      default: c.err(`${ns}.${name} no existe.${suggest(name, ['shot', 'cut', 'pan', 'zoom', 'orbit', 'tilt', 'roll', 'fov', 'follow', 'unfollow', 'shake', 'punch', 'kick', 'dof', 'env'])} Acciones cam: shot cut pan zoom orbit tilt roll fov follow unfollow shake punch kick dof env`); return t;
    }
  }

  /** Cada plano "respira": tras el glide, la cámara avanza muy despacio (sin planos estáticos). */
  creepFrom(end, t0, dur, ease) {
    const ch = this.camCh.crp, r = this.creep; if (!ch) return;
    ch.tween(t0, t0 + dur, 1, ease);
    if (r > 0) { const push = 0.2; ch.tween(end, end + push / r, 1 - push, EASE.lin); }
  }

  followOffset(l, t) {
    const p = this.entPos(l.a.on, t - l.a.lag), b = l.a.base;
    const ax = l.a.axes;
    return [ax.includes('x') ? p[0] - b[0] : 0, ax.includes('y') ? p[1] - b[1] : 0, ax.includes('z') ? p[2] - b[2] : 0];
  }

  execFx(name, c) {
    const { t, a } = c;
    const d = c.d;
    const tmp = (kind, params) => this.sysEnt(kind, params);
    switch (name) {
      case 'flash': { const e = tmp('hud.flash', { color: a.color || '#ffffff' }); const dd = d ?? 0.35; e.ch.op.set(t, 0); e.ch.vis.set(t, 1); e.ch.op.tween(t, t + dd * 0.15, a.alpha ?? 1, EASE.out); e.ch.op.tween(t + dd * 0.15, t + dd, 0, EASE.lin); return t + dd; }
      case 'fade': { const e = tmp('hud.flash', { color: a.color || '#000000' }); const dd = d ?? 0.5; e.ch.vis.set(t, 1); e.ch.op.tween(t, t + dd, a.to ?? 1, EASE.lin); return t + dd; }
      case 'bars': { const e = tmp('hud.bars'); e.ch.vis.set(0, 1); e.ch.v.tween(t, t + (d ?? 0.5), a.on === false ? 0 : 1, EASE.io); return t + (d ?? 0.5); }
      case 'speed': { const e = tmp('hud.speed', { color: a.color || '#ffffff' }); const dd = d ?? 1; e.ch.vis.set(0, 1); e.ch.op.tween(t, t + 0.12, 0.85, EASE.out); e.ch.op.tween(t + dd - 0.15, t + dd, 0, EASE.lin); e.layers.push({ n: 'spin', t0: t, t1: t + dd, a: { rps: 0.15 } }); return t + dd; }
      case 'vignette': { const e = tmp('hud.vignette', { color: a.color || '#000000' }); e.ch.vis.set(0, 1); e.ch.op.tween(t, t + (d ?? 0.5), a.to ?? 0.7, EASE.io); return t + (d ?? 0.5); }
      case 'burst': {
        const kinds = ['confetti', 'sparks', 'smoke', 'rain', 'snow', 'hearts', 'stars'];
        if (!kinds.includes(a.kind || 'confetti')) { c.err(`burst.kind "${a.kind}" no existe. Opciones: ${kinds.join('|')}`); return t; }
        let at = a.at || [0, 1, 0];
        if (typeof at === 'string') { const p = this.entPos(at, t); if (!p) { c.err(`burst.at: entidad "${at}" no existe`); return t; } at = [p[0], p[1] + 1.2, p[2]]; }
        const b = new Burst(this.T, this.H, { ...a, at, t0: t, d });
        this.world.add(b.points);
        this.bursts.push(b);
        return t + b.life;
      }
      default: c.err(`fx.${name} no existe.${suggest(name, ['shake', 'punch', 'flash', 'fade', 'bars', 'speed', 'vignette', 'burst'])} Acciones fx: shake punch flash fade bars speed vignette burst`); return t;
    }
  }

  // ── muestreo (función pura de t) ──
  update(t) {
    this.t = t;
    // cámara
    const v = {};
    for (const k in this.camCh) v[k] = this.camCh[k].sample(t);
    let off = [0, 0, 0], sh = [0, 0, 0], fovMul = 1, kRoll = 0;
    for (const l of this.camLayers) {
      if (t < l.t0 || t > l.t1) continue;
      const lt = t - l.t0, dur = l.t1 - l.t0, u = Math.min(1, lt / Math.max(dur, 1e-3));
      if (l.n === 'follow') { const o = this.followOffset(l, t); off = off.map((x, i) => x + o[i]); }
      if (l.n === 'shake') { const e = Math.min(1, (dur - lt) / 0.15); sh = [noise(lt * l.a.hz) * l.a.amp * e, noise(lt * l.a.hz + 17) * l.a.amp * e, 0]; }
      if (l.n === 'kick') { const e = (1 - u) * (1 - u), sg = Math.floor(lt * 30) % 2 ? -1 : 1; sh = [sh[0] + sg * l.a.amp * e, sh[1] - sg * l.a.amp * 0.6 * e, sh[2]]; kRoll += sg * l.a.roll * e; }
      if (l.n === 'punch') fovMul *= 1 - l.a.amt * Math.sin(Math.PI * u);
    }
    const look = [v.lx + off[0] + sh[0] * 0.5, v.ly + off[1] + sh[1] * 0.5, v.lz + off[2]];
    const az = rad(v.az), el = rad(v.el), dist = v.dist * v.crp; this.focus = dist; this.dofPx = Math.max(0, v.dof); this.camAz = v.az;
    this.camera.position.set(look[0] + dist * Math.cos(el) * Math.sin(az) + sh[0], look[1] + dist * Math.sin(el) + sh[1], look[2] + dist * Math.cos(el) * Math.cos(az));
    this.camera.up.set(Math.sin(rad(v.roll + kRoll)), Math.cos(rad(v.roll + kRoll)), 0);
    this.camera.lookAt(look[0], look[1], look[2]);
    if (Math.abs(this.camera.fov - v.fov * fovMul) > 1e-6) { this.camera.fov = v.fov * fovMul; this.camera.updateProjectionMatrix(); }
    this.camera.updateMatrixWorld?.(true);
    // entorno activo: el más cercano a lo que mira la cámara (o el fijado con cam.env)
    if (this.envs.length) {
      const envId = this.pickEnv(t, look);
      if (envId) this.setActiveEnv(envId);
    }
    // luz / cielo (sol relativo a la cámara, sigue al plano)
    updateSun(this, v.az, look);
    this.sky.position.set(this.camera.position.x, this.camera.position.y, this.camera.position.z);
    const tint = this.cardTintRGB; for (const m of this.cardMats) m.color.setRGB?.(tint[0], tint[1], tint[2]);
    // entidades
    for (const e of Object.values(this.ents)) e.update(t, this);
    for (const b of this.bursts) b.update(t);
    if (this.subs) this.subs.update(t);
  }

  render(t) {
    this.update(t);
    const r = this.renderer;
    if (!r) return;
    if (this.postOn && this.post) this.post.render(this.scene, this.camera, { dof: this.dofPx, focus: this.focus, sat: this.lookDef.sat, fogFar: this.scene.fog?.far ?? 300 });
    else { r.setRenderTarget(null); r.clear(); r.render(this.scene, this.camera); }
    r.clearDepth();
    r.render(this.overlay, this.ocam);
  }
}
