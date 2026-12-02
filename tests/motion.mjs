import { THREE, worldPos } from './stub_three.mjs';
import { Engine } from '../engine/core.js';
import '../kits/kit_stick.js'; import '../kits/kit_props.js'; import '../kits/kit_env.js';
const eng = new Engine({ canvas: null, THREE });
const iss = eng.load({ ents: { h: { kit: 'char.stick', pos: [-2, 0, 0] }, b: { kit: 'prop.book', hidden: true }, bx: { kit: 'prop.ballot_box', pos: [2, 0, 0] } },
  timeline: [[0, 'h.walk', { to: [2, 0, 0], run: true }], [1, 'b.attach', { to: 'h', joint: 'handR' }], [1, 'b.show'], [2, 'b.detach', { to: [2, 0.8, 0], arc: 0.5, d: 0.5 }], [3, 'h.jump'], [4, 'h.dance', { style: 'disco', d: 1 }], [5, 'h.talk', { d: 1 }]] }, '[{"word":"hola","start":5,"end":5.4},{"word":"mundo","start":5.4,"end":5.9}]');
console.log('issues', iss);
let minFoot = 9, maxFoot = -9;
for (let t = 0; t < 2; t += 1 / 30) { eng.update(t); const e = eng.ents.h; e.root.updateWorldMatrix(true, false); for (const k of ['footL', 'footR']) { const y = worldPos(e.joints[k]).y; minFoot = Math.min(minFoot, y); } }
console.log('walk: foot.y mín', minFoot.toFixed(3));
for (const t of [0.5, 1.5, 2.2, 2.6, 2.9]) { eng.update(t); const h = eng.ents.h; h.root.updateWorldMatrix(true); const b = eng.ents.b; b.root.updateWorldMatrix(true); const hp = worldPos(h.joints.handR), bp = worldPos(b.root); console.log(`t=${t} h.x=${h.root.position.x.toFixed(2)} book=(${bp.x.toFixed(2)},${bp.y.toFixed(2)},${bp.z.toFixed(2)}) handR=(${hp.x.toFixed(2)},${hp.y.toFixed(2)},${hp.z.toFixed(2)}) vis=${b.root.visible}`); }
console.log('h.ry tras caminar a +x:', eng.ents.h.root.rotation.y.toFixed(2), '(esperado ≈1.57)');
