import fs from 'node:fs';
import { THREE, worldPos } from './stub_three.mjs';
import { Engine } from '../engine/core.js';
import '../kits/kit_stick.js'; import '../kits/kit_props.js'; import '../kits/kit_env.js';
const eng = new Engine({ canvas: null, THREE });
const scene = JSON.parse(fs.readFileSync(process.argv[2] || 'examples/scene_dios.json', 'utf8'));
const tr = fs.readFileSync(process.argv[3] || 'examples/transcript.json', 'utf8');
const issues = eng.load(scene, tr);
console.log('duración', eng.duration.toFixed(2), 's · issues:', issues.length);
issues.forEach((i) => console.log(' ', i.lvl.toUpperCase(), i.msg));
// barrido: sin NaN ni excepciones
let bad = 0;
for (let t = 0; t <= eng.duration; t += 1 / 30) {
  eng.update(t);
  eng.scene.traverse((o) => { const p = o.position; if (p && (Number.isNaN(p.x) || Number.isNaN(p.y) || Number.isNaN(p.z))) { bad++; if (bad < 5) console.log('NaN en', o.name, 't=', t.toFixed(2)); } });
  const c = eng.camera.position; if ([c.x, c.y, c.z].some(Number.isNaN)) { bad++; console.log('cam NaN', t); }
}
console.log('NaN encontrados:', bad);
// atajo de inspección
export { eng, worldPos };
