// subs.js — subtítulos karaoke automáticos desde la transcripción (sprites en la capa HUD, se graban con el vídeo).
import { textTex } from './textures.js';

// Por defecto NO se muestran subtítulos; la mecánica sigue disponible con meta.subs.on:true
// (o con la casilla "subs" del Studio).
const defaults = { on: false, style: 'karaoke', y: -0.28, size: 96, color: '#ffffff', hi: '#ffd93b', stroke: '#000000', maxWords: 3, maxChars: 22, maxW: 940, caps: false };

export class Subs {
  constructor(T, overlay, words, cfg = {}) {
    this.T = T;
    this.cfg = { ...defaults, ...cfg };
    this.words = words;
    this.group = new T.Group();
    overlay.add(this.group);
    this.chunks = this.makeChunks();
    this.built = new Map();
    this.cur = -1;
    this.hidden = []; // [{t0,t1}] intervalos ocultos
  }

  makeChunks() {
    const { maxWords, maxChars } = this.cfg;
    const out = [];
    let cur = [];
    const flush = () => { if (cur.length) { out.push({ ws: cur }); cur = []; } };
    this.words.forEach((w, i) => {
      const nxt = this.words[i + 1];
      cur.push(w);
      const chars = cur.map((x) => x.w).join(' ').length;
      const endP = /[.?!…]$/.test(w.w), comma = /[,;:]$/.test(w.w);
      const gap = nxt && nxt.s - w.e > 0.35;
      if (endP || gap || cur.length >= maxWords || chars >= maxChars || (comma && cur.length >= 2)) flush();
    });
    flush();
    out.forEach((c, k) => {
      c.s = c.ws[0].s;
      const nextS = out[k + 1]?.ws[0].s;
      const e = c.ws[c.ws.length - 1].e;
      c.e = nextS !== undefined ? Math.min(nextS, e + 0.4) : e + 0.4;
      if (nextS !== undefined && nextS - e < 0.12) c.e = nextS; // sin parpadeo entre bloques pegados
    });
    return out;
  }

  build(k) {
    const T = this.T, c = this.chunks[k], cfg = this.cfg;
    const g = new T.Group();
    const items = c.ws.map((w) => {
      const txt = cfg.caps ? w.w.toUpperCase() : w.w;
      const t = textTex(txt, { size: cfg.size, color: '#fff', stroke: cfg.stroke });
      const m = new T.Mesh(new T.PlaneGeometry(t.w, t.h), new T.MeshBasicMaterial({ map: t.tex, transparent: true, depthTest: false }));
      m.renderOrder = 999;
      return { m, w: t.w, h: t.h, word: w };
    });
    // layout en líneas
    const gap = cfg.size * 0.22, lines = [[]];
    let lw = 0;
    items.forEach((it) => {
      if (lw + it.w > cfg.maxW && lines[lines.length - 1].length) { lines.push([]); lw = 0; }
      lines[lines.length - 1].push(it); lw += it.w + gap;
    });
    const lineH = cfg.size * 1.25;
    lines.forEach((ln, li) => {
      const total = ln.reduce((a, it) => a + it.w, 0) + gap * (ln.length - 1);
      let x = -total / 2;
      ln.forEach((it) => {
        it.m.position.set(x + it.w / 2, -li * lineH + ((lines.length - 1) * lineH) / 2, 0);
        it.base = it.m.position.clone();
        x += it.w + gap;
        g.add(it.m);
      });
    });
    g.visible = false;
    this.group.add(g);
    const rec = { g, items };
    this.built.set(k, rec);
    return rec;
  }

  update(t) {
    const { cfg } = this;
    let k = -1;
    if (cfg.on && !this.hidden.some((h) => t >= h.t0 && t < h.t1)) {
      for (let i = 0; i < this.chunks.length; i++) if (t >= this.chunks[i].s && t < this.chunks[i].e) { k = i; break; }
    }
    if (k !== this.cur) {
      if (this.cur >= 0 && this.built.get(this.cur)) this.built.get(this.cur).g.visible = false;
      this.cur = k;
    }
    this.group.position.y = cfg.y * 960;
    if (k < 0) return;
    const rec = this.built.get(k) || this.build(k);
    rec.g.visible = true;
    const popIn = Math.min(1, (t - this.chunks[k].s) / 0.12);
    rec.g.scale.setScalar(cfg.style === 'plain' ? 1 : 0.85 + 0.15 * (1 - (1 - popIn) ** 3));
    rec.items.forEach((it) => {
      const active = t >= it.word.s && t < it.word.e + 0.02;
      const past = t >= it.word.e;
      if (cfg.style === 'plain') it.m.material.color.set('#ffffff');
      else if (cfg.style === 'pop') { it.m.material.color.set(active ? cfg.hi : '#ffffff'); it.m.visible = t >= it.word.s; }
      else it.m.material.color.set(active ? cfg.hi : past ? '#ffffff' : '#ffffff');
      const sc = active && cfg.style !== 'plain' ? 1.14 : 1;
      it.m.scale.set(sc, sc, 1);
    });
  }

  config(o) { Object.assign(this.cfg, o); }
}
