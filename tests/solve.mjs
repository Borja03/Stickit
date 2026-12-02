import { THREE, worldPos } from './stub_three.mjs';
import { Engine } from '../engine/core.js';
import '../kits/kit_stick.js';
const eng = new Engine({ canvas: null, THREE });
eng.load({ ents: { h: { kit: 'char.stick' } }, timeline: [] }, null);
const e = eng.ents.h;
const hand = (shR, fwR, elR, lean = 0) => { e.ch.shR.set(0, shR); e.ch.fwR.set(0, fwR); e.ch.elR.set(0, elR); e.ch.lean.set(0, lean); eng.update(1); e.root.updateWorldMatrix(true, false); return worldPos(e.joints.handR); };
const targets = { think: [-0.08, 1.36, 0.36], facepalm: [-0.07, 1.62, 0.34], salute: [-0.17, 1.78, 0.22] };
for (const [name, t] of Object.entries(targets)) {
  let best = null;
  for (let sh = 0; sh <= 60; sh += 5) for (let fw = 20; fw <= 160; fw += 5) for (let el = 40; el <= 170; el += 5) {
    const h = hand(sh, fw, el); const d = Math.hypot(h.x - t[0], h.y - t[1], h.z - t[2]);
    if (!best || d < best.d) best = { d, sh, fw, el, h: [h.x, h.y, h.z].map((v) => +v.toFixed(2)) };
  }
  console.log(name, JSON.stringify(best));
}
