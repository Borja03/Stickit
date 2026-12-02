// particles.js — ráfagas de partículas deterministas (posición = f(t), sin estado).
export class Burst {
  constructor(T, H, o) {
    this.T = T;
    const kind = o.kind || 'confetti';
    const n = o.n ?? { confetti: 90, sparks: 40, smoke: 18, rain: 120, snow: 100, hearts: 14, stars: 20 }[kind];
    this.kind = kind; this.t0 = o.t0; this.at = o.at;
    this.life = o.d ?? { confetti: 2.6, sparks: 0.8, smoke: 1.6, rain: 3, snow: 4, hearts: 2.2, stars: 1.4 }[kind];
    const rnd = H.rng(o.seed ?? 7);
    const cols = (o.colors || ['#ff5a5f', '#ffd93b', '#3bd1ff', '#7bff6b', '#c07bff', '#ff9f43']).map((c) => new T.Color(c));
    this.p = [];
    for (let i = 0; i < n; i++) {
      const a = rnd() * Math.PI * 2, sp = 1 + rnd() * 3;
      let q = { pos: [0, 0, 0], vel: [0, 0, 0], g: 0, size: 0.1, col: cols[i % cols.length], delay: 0, drag: 0 };
      if (kind === 'confetti') q = { ...q, vel: [Math.cos(a) * sp * 1.2, 3 + rnd() * 4, Math.sin(a) * sp * 0.8], g: 6, size: 0.12, delay: 0 };
      else if (kind === 'sparks') q = { ...q, vel: [Math.cos(a) * sp * 2, Math.sin(a) * sp * 2 + 1, (rnd() - 0.5) * 2], g: 4, size: 0.07, col: new T.Color(['#ffe066', '#ffa94d', '#fff'][i % 3]) };
      else if (kind === 'smoke') q = { ...q, vel: [(rnd() - 0.5) * 0.8, 0.8 + rnd() * 0.8, (rnd() - 0.5) * 0.6], g: -0.2, size: 0.45, col: new T.Color('#e8e8ee'), delay: rnd() * 0.5, grow: 1.5 };
      else if (kind === 'rain') q = { ...q, pos: [(rnd() - 0.5) * 14, 7 + rnd() * 3, (rnd() - 0.5) * 8], vel: [0, -12, 0], size: 0.06, col: new T.Color('#8fb8ff'), delay: rnd() * 0.8, loop: true };
      else if (kind === 'snow') q = { ...q, pos: [(rnd() - 0.5) * 14, 6 + rnd() * 3, (rnd() - 0.5) * 8], vel: [(rnd() - 0.5) * 0.6, -1.2, 0], size: 0.09, col: new T.Color('#ffffff'), delay: rnd() * 2, loop: true };
      else if (kind === 'hearts') q = { ...q, pos: [(rnd() - 0.5) * 0.8, 0, 0], vel: [(rnd() - 0.5) * 0.8, 1.2 + rnd(), 0], g: 0, size: 0.35, col: new T.Color(['#ff5a8a', '#ff8fab', '#ff3366'][i % 3]), delay: rnd() * 0.6 };
      else if (kind === 'stars') q = { ...q, vel: [Math.cos(a) * sp, Math.sin(a) * sp, 0], g: 1, size: 0.3, col: new T.Color(['#ffe066', '#fff3b0'][i % 2]) };
      q.ph = rnd() * 6.28; q.spin = rnd() * 6;
      this.p.push(q);
    }
    const geo = new T.BufferGeometry();
    this.pos = new Float32Array(n * 3); this.colA = new Float32Array(n * 3);
    geo.setAttribute('position', new T.BufferAttribute(this.pos, 3));
    geo.setAttribute('color', new T.BufferAttribute(this.colA, 3));
    this.mat = new T.PointsMaterial({ size: 0.2, vertexColors: true, transparent: true, depthWrite: false, sizeAttenuation: true });
    this.points = new T.Points(geo, this.mat);
    this.points.frustumCulled = false;
    this.points.visible = false;
    this.geo = geo;
  }

  update(t) {
    const lt = t - this.t0;
    const on = lt >= 0 && lt <= this.life + 0.6;
    this.points.visible = on;
    if (!on) return;
    const k = this.kind;
    let sz = 0.2;
    this.p.forEach((q, i) => {
      let tt = lt - q.delay;
      if (q.loop && tt > 0) tt = tt % 3.5;
      const live = tt >= 0 && lt < this.life;
      const tc = Math.max(0, tt);
      const x = this.at[0] + q.pos[0] + q.vel[0] * tc + (k === 'snow' ? Math.sin(tc * 2 + q.ph) * 0.3 : 0) + (k === 'confetti' ? Math.sin(tc * 5 + q.ph) * 0.15 : 0);
      const y = this.at[1] + q.pos[1] + q.vel[1] * tc - 0.5 * q.g * tc * tc;
      const z = this.at[2] + q.pos[2] + q.vel[2] * tc;
      this.pos[i * 3] = live ? x : 9999; this.pos[i * 3 + 1] = live ? Math.max(k === 'rain' || k === 'snow' ? 0 : -50, y) : 9999; this.pos[i * 3 + 2] = z;
      const fade = k === 'confetti' || k === 'smoke' || k === 'hearts' || k === 'sparks' || k === 'stars' ? Math.max(0, 1 - Math.max(0, lt - this.life * 0.6) / (this.life * 0.4)) : 1;
      this.colA[i * 3] = q.col.r * fade; this.colA[i * 3 + 1] = q.col.g * fade; this.colA[i * 3 + 2] = q.col.b * fade;
      sz = q.size * (q.grow ? 1 + tc * q.grow : 1);
    });
    this.mat.size = k === 'smoke' ? 0.9 : Math.max(0.1, sz * 2);
    this.mat.opacity = k === 'smoke' ? 0.6 : 1;
    this.geo.attributes.position.needsUpdate = true;
    this.geo.attributes.color.needsUpdate = true;
  }
}
