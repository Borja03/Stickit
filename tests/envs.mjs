// envs.mjs — comprueba que una escena puede tener varios env y que el motor cambia de atmósfera.
import fs from 'node:fs';
import { THREE } from './stub_three.mjs';
import { Engine } from '../engine/core.js';
import '../kits/kit_bean.js'; import '../kits/kit_props.js'; import '../kits/kit_env.js';

const eng = new Engine({ canvas: null, THREE });
const scene = JSON.parse(fs.readFileSync('examples/scene_envs.json', 'utf8'));
const tr = fs.readFileSync('examples/transcript.json', 'utf8');
const fails = [];
const check = (ok, msg) => { if (!ok) fails.push(msg); };

function state(t) {
  eng.update(t);
  return {
    env: eng.activeEnvId,
    sky: eng.sky.visible,
    bg: eng.scene.background,
    look: eng.look,
    fogFar: eng.scene.fog?.far,
  };
}

const issues = eng.load(scene, tr);
check(!issues.some((i) => i.lvl === 'error'), 'issues: ' + issues.filter((i) => i.lvl === 'error').map((i) => i.msg).join(' | '));
check(eng.envs.length === 2, `esperaba 2 envs, hay ${eng.envs.length}`);

const a = state(0.2), b = state(3.2), c = state(4.7);
check(a.env === 'oficina', `t=0.2 activo ${a.env}`);
check(a.sky === false && a.bg, 'oficina debe usar fondo liso sin cúpula');
check(b.env === 'campo', `t=3.2 activo ${b.env}`);
check(b.sky === true && b.look === 'golden', 'campo debe usar cúpula y look golden');
check(a.bg !== b.bg, 'el fondo debe cambiar entre entornos');
check(c.env === 'oficina' && c.sky === false && c.bg === a.bg, 'al volver debe restaurarse el fondo de oficina');

// cam.env fija un entorno y cam.env "auto" devuelve el control a la cámara
const scene2 = JSON.parse(JSON.stringify(scene));
scene2.timeline.push([1.2, 'cam.env', { on: 'campo' }], [2, 'cam.env', { on: 'auto' }]);
const issues2 = eng.load(scene2, tr);
check(!issues2.some((i) => i.lvl === 'error'), 'issues cue: ' + issues2.filter((i) => i.lvl === 'error').map((i) => i.msg).join(' | '));
check(state(0.5).env === 'oficina', 'antes del cue debe mandar la cámara');
check(state(1.5).env === 'campo', 'cam.env debe forzar campo');
check(state(2.5).env === 'oficina', 'cam.env auto debe devolver el control a la cámara');

// sin NaN tras el barrido
let bad = 0;
for (let t = 0; t <= eng.duration; t += 1 / 30) {
  eng.update(t);
  eng.scene.traverse((o) => { const p = o.position; if (p && (Number.isNaN(p.x) || Number.isNaN(p.y) || Number.isNaN(p.z))) bad++; });
}
check(bad === 0, `${bad} NaN en el barrido`);

if (fails.length) { console.log('FALLOS:'); fails.forEach((f) => console.log(' -', f)); process.exit(1); }
console.log('OK · 2 entornos · cambio automático y cam.env · 0 NaN');
