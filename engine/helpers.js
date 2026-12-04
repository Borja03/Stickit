// helpers.js — primitivas "H" para construir props/personajes con muy poco código (también las usa la IA al crear kits nuevos).
import { textTex, gradTex, woodTex } from './textures.js';

export function makeH(T) {
  const H = { T, ink: 0x14141c, th: 0.035 };

  // --- materiales ---------------------------------------------------------
  let grad = null;
  try {
    const d = new Uint8Array([110, 255]); // dos tonos (luz / sombra), estilo cartoon
    grad = new T.DataTexture(d, 2, 1, T.RedFormat);
    grad.minFilter = grad.magFilter = T.NearestFilter;
    grad.needsUpdate = true;
  } catch (_) { grad = null; }
  H.mat = (c, o = {}) => new T.MeshToonMaterial({ color: c, ...(grad ? { gradientMap: grad } : {}), ...o });
  H.basic = (c, o = {}) => new T.MeshBasicMaterial({ color: c, ...o });

  const put = (m, o = {}) => {
    if (o.x !== undefined) m.position.x = o.x;
    if (o.y !== undefined) m.position.y = o.y;
    if (o.z !== undefined) m.position.z = o.z;
    const r = Math.PI / 180;
    if (o.rx !== undefined) m.rotation.x = o.rx * r;
    if (o.ry !== undefined) m.rotation.y = o.ry * r;
    if (o.rz !== undefined) m.rotation.z = o.rz * r;
    if (o.s !== undefined) m.scale.setScalar(o.s);
    if (o.sx !== undefined) m.scale.x = o.sx;
    if (o.sy !== undefined) m.scale.y = o.sy;
    if (o.sz !== undefined) m.scale.z = o.sz;
    return m;
  };
  H.put = put;

  // geoFn(extra) → geometría inflada `extra` unidades (para el contorno)
  const solid = (geoFn, color, o, minDim) => {
    const m = new T.Mesh(geoFn(0), o.basic ? H.basic(color) : H.mat(color, o.mat));
    if (H.hulls !== false && o.out !== 0 && o.out !== false) { // con postproceso la tinta la dibuja ink (H.hulls=false)
      const th = Math.min(H.th * (typeof o.out === 'number' ? o.out : 1), minDim * 0.22);
      const h = new T.Mesh(geoFn(th), new T.MeshBasicMaterial({ color: H.ink, side: T.BackSide }));
      h.userData.hull = true;
      m.add(h);
    }
    return put(m, o);
  };
  H.sph = (r, c, o = {}) => solid((e) => new T.SphereGeometry(r + e, 20, 14), c, o, r);
  H.box = (w, h, d, c, o = {}) => solid((e) => new T.BoxGeometry(w + 2 * e, h + 2 * e, d + 2 * e), c, o, Math.min(w, h, d) / 2);

  /**
   * Caja con esquinas redondeadas y bisel suave (silueta más "cartoon" que BoxGeometry).
   * `r` = radio de esquina (por defecto 12 % del lado menor). Acepta las mismas opciones que H.box.
   */
  H.rbox = (w, h, d, c, o = {}) => {
    const rMax = Math.min(w, h, d) / 2 - 1e-3;
    const r = Math.max(0, Math.min(o.r ?? Math.min(w, h, d) * 0.12, rMax));
    const mk = (e) => {
      const hw = w / 2 + e, hh = h / 2 + e, hd = d / 2 + e;
      const rr = Math.max(1e-3, Math.min(r + e, hw - 1e-3, hh - 1e-3));
      const pts = [];
      const seg = 3;
      const corner = (cx, cy, a0) => {
        for (let i = 0; i <= seg; i++) {
          const a = a0 + (i / seg) * (Math.PI / 2);
          pts.push([cx + Math.cos(a) * rr, cy + Math.sin(a) * rr]);
        }
      };
      corner(hw - rr, hh - rr, 0);
      corner(-hw + rr, hh - rr, Math.PI / 2);
      corner(-hw + rr, -hh + rr, Math.PI);
      corner(hw - rr, -hh + rr, Math.PI * 1.5);
      const sh = new T.Shape();
      pts.forEach(([x, y], i) => (i ? sh.lineTo(x, y) : sh.moveTo(x, y)));
      const bev = Math.min(Math.max(r * 0.4, 0.008), hd * 0.5, 0.04 + e);
      const geo = new T.ExtrudeGeometry(sh, {
        depth: Math.max(0.001, d + 2 * e - 2 * bev),
        bevelEnabled: true, bevelThickness: bev, bevelSize: bev, bevelSegments: 2, steps: 1,
      });
      geo.translate(0, 0, -(d + 2 * e) / 2);
      return geo;
    };
    return solid(mk, c, o, Math.min(w, h, d) / 2);
  };
  H.cyl = (rt, rb, h, c, o = {}) => solid((e) => new T.CylinderGeometry(rt + e, rb + e, h + 2 * e, 18), c, o, Math.min(Math.max(rt, rb), h / 2));
  H.cone = (r, h, c, o = {}) => solid((e) => new T.ConeGeometry(r + e, h + 2 * e, 18), c, o, Math.min(r, h / 2));
  H.cap = (r, len, c, o = {}) => solid((e) => new T.CapsuleGeometry(r + e, len, 4, 12), c, o, r);
  H.tor = (r, tube, c, o = {}) => solid((e) => new T.TorusGeometry(r, tube + e, 8, o.arc ? 18 : 28, o.arc ? o.arc * Math.PI / 180 : Math.PI * 2), c, o, tube);
  H.pln = (w, h, c, o = {}) => put(new T.Mesh(new T.PlaneGeometry(w, h), o.basic === false ? H.mat(c, { side: T.DoubleSide }) : H.basic(c, { side: T.DoubleSide })), o);
  H.circle = (r, c, o = {}) => put(new T.Mesh(new T.CircleGeometry(r, 28), H.basic(c, { side: T.DoubleSide })), o);

  /** Polígono 2D extruido (estrellas, corazones, flechas…). pts = [[x,y],…] */
  H.poly = (pts, depth, c, o = {}) => {
    const mk = (e) => {
      const sh = new T.Shape();
      pts.forEach(([x, y], i) => (i ? sh.lineTo(x, y) : sh.moveTo(x, y)));
      const g = new T.ExtrudeGeometry(sh, { depth: depth + 2 * e, bevelEnabled: false });
      g.translate(0, 0, -(depth + 2 * e) / 2);
      return g;
    };
    return solid(mk, c, o, depth);
  };
  H.star = (n, ro, ri, depth, c, o = {}) => {
    const pts = [];
    for (let i = 0; i < n * 2; i++) {
      const a = (Math.PI * i) / n + Math.PI / 2, r = i % 2 ? ri : ro;
      pts.push([Math.cos(a) * r, Math.sin(a) * r]);
    }
    return H.poly(pts, depth, c, o);
  };
  H.heart = (s, depth, c, o = {}) => {
    const pts = [];
    for (let i = 0; i < 40; i++) {
      const t = (i / 40) * Math.PI * 2;
      pts.push([(16 * Math.sin(t) ** 3) / 17 * s, ((13 * Math.cos(t) - 5 * Math.cos(2 * t) - 2 * Math.cos(3 * t) - Math.cos(4 * t)) / 17) * s]);
    }
    return H.poly(pts, depth, c, o);
  };
  H.arrow = (len, wid, depth, c, o = {}) => {
    // flecha apuntando a +Y, base en y=0
    const h = len * 0.4, w = wid / 2, b = wid * 0.22;
    return H.poly([[-b, 0], [b, 0], [b, len - h], [w, len - h], [0, len], [-w, len - h], [-b, len - h]], depth, c, o);
  };

  /** Varilla entre dos puntos. */
  H.rod = (a, b, r, c, o = {}) => {
    const A = new T.Vector3(...a), B = new T.Vector3(...b);
    const len = A.distanceTo(B);
    const m = H.cyl(r, r, len, c, o);
    m.position.copy(A.clone().add(B).multiplyScalar(0.5));
    m.quaternion.setFromUnitVectors(new T.Vector3(0, 1, 0), B.clone().sub(A).normalize());
    return m;
  };

  H.grp = (kids = [], o = {}) => {
    const g = new T.Group();
    kids.forEach((k) => k && g.add(k));
    return put(g, o);
  };

  /** Cartel/texto plano. size en px de canvas; w = ancho mundo (alto se deduce). */
  H.label = (text, o = {}) => {
    const t = textTex(text, { size: o.size || 90, color: o.color, stroke: o.stroke, sw: o.sw, bg: o.bg, border: o.border, maxW: o.maxW, font: o.font });
    const w = o.w || 1;
    const m = new T.Mesh(new T.PlaneGeometry(w, (w * t.h) / t.w), new T.MeshBasicMaterial({ map: t.tex, transparent: true, side: T.DoubleSide, depthWrite: false }));
    m.userData.label = true;
    // El pase de normales/profundidad debe conocer el plano del texto. Si no, el DOF
    // lo trata como fondo y lo desenfoca (emojis, bocadillos, carteles del mundo).
    m.userData.noink = true;
    return put(m, o);
  };

  /** Sombra de contacto suave (disco con degradado radial). No recibe tinta ni entra en el pase de profundidad. */
  let blobTex = null;
  H.blob = (w = 1, d = 1, o = {}) => {
    if (!blobTex) {
      const c = document.createElement('canvas');
      c.width = c.height = 128;
      const g = c.getContext('2d');
      const gr = g.createRadialGradient(64, 64, 4, 64, 64, 62);
      gr.addColorStop(0, 'rgba(255,255,255,0.95)');
      gr.addColorStop(0.5, 'rgba(255,255,255,0.55)');
      gr.addColorStop(1, 'rgba(255,255,255,0)');
      g.fillStyle = gr;
      g.fillRect(0, 0, 128, 128);
      blobTex = new T.CanvasTexture(c);
      if (T.SRGBColorSpace) blobTex.colorSpace = T.SRGBColorSpace;
    }
    const m = new T.Mesh(
      new T.PlaneGeometry(Math.max(0.05, w), Math.max(0.05, d)),
      new T.MeshBasicMaterial({
        map: blobTex, color: o.color ?? 0x000000, transparent: true,
        opacity: o.opacity ?? 0.36, depthWrite: false, side: T.DoubleSide,
      }),
    );
    m.rotation.x = -Math.PI / 2;
    m.position.y = o.y ?? 0.012;
    m.renderOrder = 2;
    m.userData.noink = true;
    m.userData.nodepth = true;
    return m;
  };

  H.woodTex = woodTex;

  H.gradTex = gradTex;
  H.col = (c) => new T.Color(c);
  H.mix = (a, b, u) => new T.Color(a).lerp(new T.Color(b), u);
  H.rng = (seed = 1) => { let a = seed >>> 0; return () => { a = (a + 0x6d2b79f5) >>> 0; let t = a; t = Math.imul(t ^ (t >>> 15), t | 1); t ^= t + Math.imul(t ^ (t >>> 7), t | 61); return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }; };
  H.rad = (d) => (d * Math.PI) / 180;
  return H;
}
