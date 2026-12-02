// kit_stick.js — char.stick: stickman amigable con rig completo, poses, emociones, habla sincronizada y gestos.
import { register, EASE } from '../engine/core.js';

const D = Math.PI / 180;

// ── canales de pose (todos en grados salvo indicación) ──
// shX: abducción del brazo (0 colgando, 90 lateral, 180 arriba) · fwX: elevación frontal · elX: codo · hpX: cadera adelante · lgX: apertura pierna · knX: rodilla
const BASE = { shL: 8, shR: 8, fwL: 0, fwR: 0, elL: 10, elR: 10, hpL: 0, hpR: 0, lgL: 4, lgR: 4, knL: 0, knR: 0, lean: 0, twist: 0, sway: 0, hRx: 0, hRy: 0, hRz: 0,
  smile: 0.5, mouth: 0, mw: 1, brA: 0, brY: 0, brL: 0, eye: 1, eyeL: 1, eyeX: 0, eyeY: 0, blush: 0 };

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
  excited: { smile: 1, mouth: 0.55, mw: 1.1, brY: 0.06, eye: 1.25, blush: 0.4 },
};

export const HATS = ['none', 'cap', 'tophat', 'crown', 'beanie', 'party', 'santa', 'helmet', 'cowboy', 'chef', 'headband'];
export const HAIRS = ['none', 'short', 'spiky', 'long', 'bun', 'mohawk'];
export const GLASSES = ['none', 'round', 'shades', 'nerd'];
export const OUTFITS = ['none', 'tshirt', 'suit', 'dress', 'hoodie', 'vest'];

const POSE_KEYS = Object.keys(BASE);
const emoteKeys = ['smile', 'mouth', 'mw', 'brA', 'brY', 'brL', 'eye', 'eyeL', 'eyeX', 'eyeY', 'blush'];

function build(H, p) {
  const T = H.T, { mat, ink } = H;
  const limb = p.color, skin = p.skin, R = 0.3;
  const root = H.grp();
  const J = {};
  const hip = H.grp([], { y: 0.8 });
  root.add(hip);
  J.hip = hip;

  // ── piernas ──
  const leg = (sx) => {
    const g = H.grp([], { x: sx * 0.07 });
    g.add(H.rod([0, 0, 0], [0, -0.4, 0], 0.042, limb));
    const knee = H.grp([], { y: -0.4 });
    knee.add(H.rod([0, 0, 0], [0, -0.4, 0], 0.042, limb));
    const foot = H.grp([], { y: -0.4 });
    foot.add(H.sph(0.065, p.shoes, { sx: 0.9, sy: 0.7, sz: 1.7, z: 0.05, y: 0.02 }));
    knee.add(foot); g.add(knee); hip.add(g);
    if (p.outfit === 'suit' || p.pants) { g.add(H.rod([0, 0, 0], [0, -0.4, 0], 0.056, p.pants || '#2c3550', { out: 0.8 })); knee.add(H.rod([0, 0, 0], [0, -0.4, 0], 0.056, p.pants || '#2c3550', { out: 0.8 })); }
    return { g, knee, foot };
  };
  const legL = leg(1), legR = leg(-1);
  J.footL = legL.foot; J.footR = legR.foot;

  // ── torso ──
  const torso = H.grp([]);
  hip.add(torso);
  torso.add(H.rod([0, 0, 0], [0, 0.46, 0], 0.045, limb));
  J.chest = H.grp([], { y: 0.3, z: 0.1 }); torso.add(J.chest);
  J.back = H.grp([], { y: 0.3, z: -0.12 }); torso.add(J.back);
  const sc = p.shirt;
  if (p.outfit !== 'none') {
    const col = sc || '#e8505b';
    if (p.outfit === 'dress') torso.add(H.cone(0.3, 0.72, col, { y: 0.2, sz: 0.7 }));
    else {
      torso.add(H.cap(0.15, 0.2, col, { y: 0.26, sz: 0.78 }));
      if (p.outfit === 'suit') {
        torso.add(H.box(0.05, 0.3, 0.02, '#ffffff', { y: 0.33, z: 0.125, out: 0 }));
        torso.add(H.cone(0.035, 0.22, p.accent || '#d62839', { y: 0.27, z: 0.135, rx: 180, sx: 0.8, out: 0, sz: 0.5 }));
      }
      if (p.outfit === 'hoodie') torso.add(H.tor(0.12, 0.05, col, { y: 0.46, rx: 90, z: -0.02 }));
      if (p.outfit === 'vest') torso.add(H.box(0.36, 0.34, 0.2, p.accent || '#f4b400', { y: 0.26, sz: 0.85, out: 0.8 }));
    }
  }

  // ── brazos ──
  const arm = (sx) => {
    const sh = H.grp([], { x: sx * 0.035, y: 0.4 });
    sh.add(H.rod([0, 0, 0], [0, -0.36, 0], 0.04, limb));
    const el = H.grp([], { y: -0.36 });
    el.add(H.rod([0, 0, 0], [0, -0.34, 0], 0.04, limb));
    const hand = H.grp([], { y: -0.34 });
    hand.add(H.sph(0.068, p.gloves || skin));
    el.add(hand); sh.add(el); torso.add(sh);
    if (p.outfit && p.outfit !== 'none' && p.outfit !== 'dress' && p.outfit !== 'vest') {
      const slv = p.shirt || '#e8505b';
      sh.add(H.rod([0, 0, 0], [0, p.outfit === 'tshirt' ? -0.14 : -0.34, 0], 0.062, slv, { out: 0.8 }));
    }
    return { sh, el, hand };
  };
  const armL = arm(1), armR = arm(-1);
  J.handL = armL.hand; J.handR = armR.hand;
  armL.hand.position.z = 0; armR.hand.position.z = 0;

  // ── cabeza y cara ──
  const head = H.grp([], { y: 0.5 });
  torso.add(head);
  head.add(H.sph(R, skin, { y: 0.3 }));
  const faceG = H.grp([], { y: 0.3 });
  head.add(faceG);
  const eyeMk = (sx) => {
    const g = H.grp([], { x: sx * 0.105, y: 0.04, z: 0.292 });
    g.add(H.circle(0.043, ink));
    g.add(H.circle(0.014, '#ffffff', { x: 0.012, y: 0.014, z: 0.002 }));
    faceG.add(g); return g;
  };
  const eyeL = eyeMk(1), eyeR = eyeMk(-1);
  const brow = (sx) => { const b = H.box(0.095, 0.022, 0.01, ink, { x: sx * 0.105, y: 0.14, z: 0.262, out: 0 }); faceG.add(b); return b; };
  const brL = brow(1), brR = brow(-1);
  const blushL = H.circle(0.05, '#ff7a90', { x: 0.17, y: -0.04, z: 0.255, ry: 35 }), blushR = H.circle(0.05, '#ff7a90', { x: -0.17, y: -0.04, z: 0.255, ry: -35 });
  [blushL, blushR].forEach((b) => { b.material.transparent = true; b.material.opacity = 0; faceG.add(b); });
  const mouthG = H.grp([], { y: -0.1, z: 0.294 });
  const smileArc = H.tor(0.075, 0.011, ink, { arc: 180, rz: 180, out: 0, y: 0.03 });
  const openM = H.circle(0.06, '#5a1a2a', { y: 0 });
  const tongue = H.circle(0.03, '#ff7a90', { y: -0.025, z: 0.001 });
  openM.add(tongue);
  mouthG.add(smileArc, openM);
  faceG.add(mouthG);
  // nariz opcional
  if (p.nose) faceG.add(H.sph(0.03, skin, { y: -0.02, z: 0.3, out: 0.7 }));

  // ── pelo / sombrero / gafas ──
  const hc = p.hairColor;
  const top = H.grp([], { y: 0.3 }); head.add(top);
  const hair = {
    short: () => [H.sph(0.32, hc, { y: 0.1, z: -0.06 })],
    spiky: () => [0, 1, 2, 3, 4].map((i) => H.cone(0.07, 0.2, hc, { x: (i - 2) * 0.11, y: 0.3 - Math.abs(i - 2) * 0.03, rz: -(i - 2) * 18 })),
    long: () => [H.sph(0.32, hc, { y: 0.1, z: -0.06 }), H.box(0.54, 0.55, 0.14, hc, { y: -0.12, z: -0.2 })],
    bun: () => [H.sph(0.32, hc, { y: 0.1, z: -0.06 }), H.sph(0.11, hc, { y: 0.4, z: -0.08 })],
    mohawk: () => [0, 1, 2, 3].map((i) => H.cone(0.06, 0.22, hc, { y: 0.28, z: 0.12 - i * 0.1, rx: -i * 6 })),
  };
  if (hair[p.hair]) top.add(...hair[p.hair]());
  const hatC = p.hatColor;
  const hats = {
    cap: () => [H.sph(0.31, hatC, { y: 0.13, sy: 0.6 }), H.box(0.36, 0.03, 0.26, hatC, { y: 0.15, z: 0.3, rx: -8 })],
    tophat: () => [H.cyl(0.4, 0.4, 0.03, hatC, { y: 0.27 }), H.cyl(0.22, 0.22, 0.34, hatC, { y: 0.45 }), H.cyl(0.222, 0.222, 0.06, p.accent || '#d62839', { y: 0.34, out: 0 })],
    crown: () => [H.cyl(0.25, 0.2, 0.14, '#ffd23f', { y: 0.32 }), ...[0, 1, 2, 3, 4].map((i) => H.cone(0.06, 0.14, '#ffd23f', { x: Math.sin((i / 5) * 6.283) * 0.22, z: Math.cos((i / 5) * 6.283) * 0.22, y: 0.46 }))],
    beanie: () => [H.sph(0.325, hatC, { y: 0.17, sy: 0.65 }), H.tor(0.28, 0.05, hatC, { y: 0.17, rx: 90, out: 0.8 }), H.sph(0.07, '#ffffff', { y: 0.4 })],
    party: () => [H.cone(0.17, 0.42, hatC, { y: 0.45, rz: -10 }), H.sph(0.05, '#ffd23f', { y: 0.67, x: 0.07 })],
    santa: () => [H.cone(0.27, 0.5, '#d62839', { y: 0.45, rz: -12 }), H.tor(0.26, 0.05, '#ffffff', { y: 0.22, rx: 90 }), H.sph(0.07, '#ffffff', { y: 0.7, x: 0.1 })],
    helmet: () => [H.sph(0.34, hatC, { y: 0.2, sy: 0.7 }), H.box(0.12, 0.05, 0.05, '#222', { y: 0.17, z: 0.3, out: 0 })],
    cowboy: () => [H.cyl(0.46, 0.46, 0.025, hatC, { y: 0.24 }), H.cyl(0.2, 0.24, 0.22, hatC, { y: 0.36 })],
    chef: () => [H.cyl(0.22, 0.22, 0.3, '#ffffff', { y: 0.45 }), H.sph(0.26, '#ffffff', { y: 0.62, sy: 0.7 })],
    headband: () => [H.tor(0.29, 0.03, hatC, { y: 0.2, rx: 90, out: 0.6 })],
  };
  if (hats[p.hat]) top.add(...hats[p.hat]());
  if (p.glasses && p.glasses !== 'none') {
    const col = p.glasses === 'shades' ? '#111' : '#222';
    const r = p.glasses === 'nerd' ? 0.085 : 0.075;
    const mk = (sx) => { const g = H.tor(r, 0.012, col, { x: sx * 0.105, y: 0.04, z: 0.3, out: 0 }); if (p.glasses === 'shades') g.add(H.circle(r, '#101018', { z: 0.001 })); return g; };
    faceG.add(mk(1), mk(-1), H.box(0.06, 0.012, 0.012, col, { y: 0.045, z: 0.3, out: 0 }));
  }
  J.head = head; J.top = H.grp([], { y: 0.72 }); head.add(J.top);
  J.mouth = mouthG;
  const shadow = H.circle(0.4, '#000000', { rx: -90, y: 0.012 }); shadow.material.transparent = true; shadow.material.opacity = 0.16; shadow.material.depthWrite = false; root.add(shadow);
  root.userData.rig = { shadow, hip, torso, head, faceG, armL, armR, legL, legR, eyeL, eyeR, brL, brR, blushL, blushR, mouthG, smileArc, openM };
  return { obj: root, joints: { ...J, head: J.head }, rig: root.userData.rig };
}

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

function apply(inst, v, L, t, ent) {
  const R = inst.rig, B = { ...v };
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
        const cyc = a.cycles ?? 2, run = !!a.run, phase = 2 * Math.PI * cyc * (l.lt / Math.max(l.dur, 1e-3));
        const A = (run ? 50 : 28) * l.env, s = Math.sin(phase);
        add('hpL', A * s); add('hpR', -A * s);
        add('knL', (run ? 70 : 38) * l.env * Math.max(0, Math.sin(phase + 1.2))); add('knR', (run ? 70 : 38) * l.env * Math.max(0, Math.sin(phase + Math.PI + 1.2)));
        add('fwL', -A * 1.1 * s * (run ? 1.2 : 1)); add('fwR', A * 1.1 * s * (run ? 1.2 : 1));
        if (run) { add('elL', 70 * l.env); add('elR', 70 * l.env); add('lean', 12 * l.env); }
        add('sway', 4 * s * l.env);
        extra.bounce = (extra.bounce || 0) + Math.abs(Math.cos(phase)) * (run ? 0.1 : 0.04) * l.env;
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

  // piernas / cadera: mantiene los pies en el suelo
  const ext = (h, k) => 0.4 * Math.cos(h * D) + 0.4 * Math.cos((h - k) * D);
  const eL = ext(w('hpL'), w('knL')), eR = ext(w('hpR'), w('knR'));
  const hipY = Math.max(eL, eR, 0.2);
  R.hip.position.y = hipY + bounce;
  R.shadow.position.y = 0.012 - (v.ay || 0);
  R.shadow.scale.setScalar(Math.max(0.4, 1 - (v.ay || 0) * 0.25));
  const legs = [[R.legL, 'L', 1], [R.legR, 'R', -1]];
  for (const [lg, k, s] of legs) {
    lg.g.rotation.set(-w('hp' + k) * D, 0, s * w('lg' + k) * D);
    lg.knee.rotation.x = w('kn' + k) * D;
  }
  const idle = Math.sin(t * 2.2) * 0.006;
  R.torso.rotation.set(w('lean') * D, w('twist') * D, w('sway') * D);
  R.torso.scale.y = 1 + idle * 2;
  for (const [ar, k, s] of [[R.armL, 'L', 1], [R.armR, 'R', -1]]) {
    ar.sh.rotation.set(-w('fw' + k) * D, 0, s * w('sh' + k) * D);
    ar.el.rotation.x = -w('el' + k) * D;
  }
  R.head.rotation.set((w('hRx') + headNod) * D, (w('hRy') + headShake) * D, w('hRz') * D);

  // cara
  const open = mouthT !== null ? Math.max(mouthT, w('mouth')) : Math.max(w('mouth'), extra.mouthMin || 0);
  const smile = Math.max(-1, Math.min(1.3, w('smile')));
  R.openM.visible = open > 0.07;
  R.openM.scale.set(w('mw') * (smile > 0.5 ? 1.15 : 1), Math.max(0.05, open) * (smile > 0.7 ? 1.1 : 1.15), 1);
  R.openM.position.y = open > 0.07 ? -0.0 : 0;
  R.smileArc.visible = open <= 0.07;
  R.smileArc.scale.set(w('mw'), smile, 1);
  R.smileArc.position.y = smile < 0 ? -0.03 : 0.035;
  R.mouthG.position.y = -0.1 + (open > 0.07 ? 0.0 : 0);
  const blink = ((t + 0.9) % 3.6) < 0.12 ? 0.08 : 1;
  const e = Math.max(0.04, w('eye')) * blink;
  R.eyeL.scale.set(1, Math.max(0.05, e * w('eyeL')), 1); R.eyeR.scale.set(1, Math.max(0.05, e), 1);
  [R.eyeL, R.eyeR].forEach((m) => m.children.forEach((c, i) => { if (i === 0) { c.position.x = w('eyeX') * 0.018; c.position.y = w('eyeY') * 0.012; } }));
  R.brL.position.y = 0.14 + w('brY') + w('brL') + (e < 0.3 ? -0.03 : 0); R.brR.position.y = 0.14 + w('brY') + (e < 0.3 ? -0.03 : 0);
  R.brL.rotation.z = w('brA') * D; R.brR.rotation.z = -w('brA') * D;
  R.blushL.material.opacity = R.blushR.material.opacity = Math.max(0, Math.min(1, w('blush')));
}

const dirTo = (c, to) => c.eng.angleTo(c.e, to, c.t);

let ACT;
register('char', 'stick', {
  desc: 'Stickman amigable (cabeza redonda con cara, extremidades de línea). Rig completo + habla sincronizada con las palabras.',
  params: { color: '#23242e', skin: '#fff1d6', shoes: '#23242e', outfit: 'none', shirt: '#e8505b', pants: '', accent: '', hat: 'none', hatColor: '#3b6fd6', hair: 'none', hairColor: '#3a2a1e', glasses: 'none', gloves: '', nose: false },
  opts: { outfit: OUTFITS, hat: HATS, hair: HAIRS, glasses: GLASSES },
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
      for (const k of POSE_KEYS) { if (emoteKeys.includes(k) && P[k] === undefined) continue; c.tw(k, target[k]); }
    },
    emote(c, a) {
      const en = a.name || a.emote || 'neutral';
      const E = EMOTES[en];
      if (!E) return c.err(`emote "${en}" no existe. Emotes: ${Object.keys(EMOTES).join('|')}`);
      const target = { smile: 0.1, mouth: 0, mw: 1, brA: 0, brY: 0, brL: 0, eye: 1, eyeL: 1, eyeX: 0, eyeY: 0, blush: 0, ...E };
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
    jump(c, a) { c.layer('arc', { h: a.h ?? 0.9 }, c.has ? c.d : 0.6); c.layer('jump', {}, c.has ? c.d : 0.6); },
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
    note: 'Cara: emote{name}. Cuerpo: pose{name}. Habla: talk{until:"@palabra>"} (boca sincronizada). Mueve: walk/run{to}, jump, wave, point(pose point) / pointAt{at}, look{at}, nod, nope, clap, laugh, cry, dance{style:bounce|disco|robot|floss}, tremble, reset. Sostener cosas: [t,"objeto.attach",{to:"id",joint:"handR"}]. Joints: head handL handR footL footR chest back top hip',
  },
});
export const STICK_POSES = Object.keys(POSES);
export const STICK_EMOTES = Object.keys(EMOTES);
