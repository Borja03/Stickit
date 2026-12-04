// anim.mjs — comprueba timing de poses, ciclo de caminar y squash del salto.
import fs from 'node:fs';
import { THREE } from './stub_three.mjs';
import { Engine } from '../engine/core.js';
import '../kits/kit_bean.js'; import '../kits/kit_env.js';

const eng = new Engine({ canvas: null, THREE });
const scene = JSON.parse(fs.readFileSync('examples/scene_anim.json', 'utf8'));
const tr = fs.readFileSync('examples/transcript.json', 'utf8');
const fails = [];
const check = (ok, msg) => { if (!ok) fails.push(msg); };

const issues = eng.load(scene, tr);
check(!issues.some((i) => i.lvl === 'error'), 'issues: ' + issues.filter((i) => i.lvl === 'error').map((i) => i.msg).join(' | '));

const e = eng.ents.pepe;
const S = (k, t) => e.ch[k].sample(t);

// pose: llega a la pose objetivo (con un pequeño overshoot permitido)
const sh = S('shL', 0.8);
check(Math.abs(sh - 14) < 3, `pose relaxed shL=${sh.toFixed(2)} (esperaba ≈14)`);

// walk: avanza y redibuja la tarjeta entre dos fases del ciclo
check(S('x', 1.4) > 0.3, `walk: x=${S('x', 1.4).toFixed(2)} (debería avanzar)`);
eng.update(1.2); const k1 = e.inst.rig.key;
eng.update(1.6); const k2 = e.inst.rig.key;
check(k1 && k2 && k1 !== k2, 'walk: la tarjeta no cambia entre fases (ciclo inmóvil)');

// jump: hay vuelo, estirón y aterrizaje con squash
eng.update(2.35);
const ay = e.root.position.y;
check(ay > 0.2, `jump: altura=${ay.toFixed(2)} (esperaba vuelo)`);
const syAir = S('sy', 2.2), syDown = S('sy', 2.78);
check(syAir > 1.03, `jump: falta estirón (sy=${syAir.toFixed(2)})`);
check(syDown < 0.95, `jump: falta squash (sy=${syDown.toFixed(2)})`);

// run: se mueve en sentido contrario y redibuja
check(S('x', 5.1) < 1.0, `run: x=${S('x', 5.1).toFixed(2)} (debería volver)`);
eng.update(4.9); const r1 = e.inst.rig.key;
eng.update(5.1); const r2 = e.inst.rig.key;
check(r1 && r2 && r1 !== r2, 'run: la tarjeta no cambia entre fases');

// barrido sin NaN
let bad = 0;
for (let t = 0; t <= eng.duration; t += 1 / 30) {
  eng.update(t);
  eng.scene.traverse((o) => { const p = o.position; if (p && (Number.isNaN(p.x) || Number.isNaN(p.y) || Number.isNaN(p.z))) bad++; });
}
check(bad === 0, `${bad} NaN en el barrido`);

if (fails.length) { console.log('FALLOS:'); fails.forEach((f) => console.log(' -', f)); process.exit(1); }
console.log('OK · poses escalonadas · walk animado · jump con squash · 0 NaN');
