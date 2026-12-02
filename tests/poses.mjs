import { THREE, worldPos } from './stub_three.mjs';
import { Engine } from '../engine/core.js';
import { POSES } from '../kits/kit_stick.js'; import '../kits/kit_props.js'; import '../kits/kit_env.js';
const eng = new Engine({ canvas: null, THREE });
const f = (n) => n.toFixed(2).padStart(6);
const out = [];
for (const pn of Object.keys(POSES)) {
  eng.load({ ents: { h: { kit: 'char.stick' } }, timeline: [[0, 'h.pose', { name: pn, d: 0.01 }]] }, null);
  eng.update(1);
  const e = eng.ents.h; e.root.updateWorldMatrix(true, false);
  const P = (k) => worldPos(e.joints[k]);
  const hl = P('handL'), hr = P('handR'), hd = P('head'), fl = P('footL'), fr = P('footR'), hp = P('hip');
  out.push(`${pn.padEnd(12)} hip.y${f(hp.y)} head.y${f(hd.y + 0.3)} | handL(${f(hl.x)},${f(hl.y)},${f(hl.z)}) handR(${f(hr.x)},${f(hr.y)},${f(hr.z)}) | footL.y${f(fl.y)} footR.y${f(fr.y)} footL.z${f(fl.z)}`);
}
console.log(out.join('\n'));
