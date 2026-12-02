// textures.js — texto → textura de canvas (cacheada). Sirve para subtítulos, carteles, HUD.

let T = null;
export const setTHREE = (three) => { T = three; };
const cache = new Map();

export function textTex(text, o = {}) {
  const key = JSON.stringify([text, o]);
  if (cache.has(key)) return cache.get(key);
  const size = o.size || 80;
  const font = o.font || `900 ${size}px "Arial Black", Impact, "Segoe UI Emoji", system-ui, sans-serif`;
  const sw = o.sw ?? Math.round(size * 0.16);
  const pad = (o.pad ?? 0) + sw;
  const lineH = Math.round(size * (o.lineH || 1.18));
  const c = document.createElement('canvas');
  const g = c.getContext('2d');
  g.font = font;
  // ajuste de línea
  const maxW = o.maxW || 1e9;
  const lines = [];
  for (const para of String(text).split('\n')) {
    let cur = '';
    for (const wd of para.split(' ')) {
      const test = cur ? cur + ' ' + wd : wd;
      if (cur && g.measureText(test).width > maxW) { lines.push(cur); cur = wd; } else cur = test;
    }
    lines.push(cur);
  }
  const tw = Math.max(...lines.map((l) => g.measureText(l).width), 4);
  const w = Math.ceil(tw + pad * 2 + (o.bg ? size * 0.5 : 0));
  const h = Math.ceil(lines.length * lineH + pad * 2 + (o.bg ? size * 0.3 : 0));
  c.width = w; c.height = h;
  const g2 = c.getContext('2d');
  g2.font = font;
  g2.textBaseline = 'middle';
  g2.textAlign = o.align || 'center';
  if (o.bg) {
    g2.fillStyle = o.bg;
    const r = o.radius ?? size * 0.35;
    g2.beginPath();
    if (g2.roundRect) g2.roundRect(sw / 2, sw / 2, w - sw, h - sw, r); else g2.rect(sw / 2, sw / 2, w - sw, h - sw);
    g2.fill();
    if (o.border) { g2.lineWidth = o.borderW || Math.max(4, size * 0.06); g2.strokeStyle = o.border; g2.stroke(); }
  }
  const cx = g2.textAlign === 'left' ? pad : g2.textAlign === 'right' ? w - pad : w / 2;
  lines.forEach((l, i) => {
    const y = pad + lineH * (i + 0.5) + (o.bg ? size * 0.15 : 0);
    if (sw > 0 && o.stroke !== false) {
      g2.lineJoin = 'round'; g2.lineWidth = sw * 2; g2.strokeStyle = o.stroke || '#000';
      g2.strokeText(l, cx, y);
    }
    g2.fillStyle = o.color || '#fff';
    g2.fillText(l, cx, y);
  });
  const tex = new T.CanvasTexture(c);
  if (T.SRGBColorSpace) tex.colorSpace = T.SRGBColorSpace;
  tex.anisotropy = 4;
  const res = { tex, w, h, canvas: c };
  cache.set(key, res);
  return res;
}

/** Textura de degradado vertical (cielos). */
export function gradTex(stops) {
  const c = document.createElement('canvas');
  c.width = 4; c.height = 256;
  const g = c.getContext('2d');
  const gr = g.createLinearGradient(0, 0, 0, 256);
  stops.forEach(([p, col]) => gr.addColorStop(p, col));
  g.fillStyle = gr; g.fillRect(0, 0, 4, 256);
  const tex = new T.CanvasTexture(c);
  if (T.SRGBColorSpace) tex.colorSpace = T.SRGBColorSpace;
  return tex;
}
