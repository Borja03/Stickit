// props.mjs — sombras de contacto, cajas redondeadas, veta de madera e idle de props.
import fs from 'node:fs';
import { THREE } from './stub_three.mjs';
import { Engine } from '../engine/core.js';
import '../kits/kit_props.js'; import '../kits/kit_bean.js'; import '../kits/kit_env.js';

const eng = new Engine({ canvas: null, THREE });
const scene = JSON.parse(fs.readFileSync('examples/scene_props.json', 'utf8'));
const fails = [];
const check = (ok, msg) => { if (!ok) fails.push(msg); };

const issues = eng.load(scene, null);
check(!issues.some((i) => i.lvl === 'error'), 'issues: ' + issues.filter((i) => i.lvl === 'error').map((i) => i.msg).join(' | '));

// sombra de contacto: props apoyados la tienen; reloj en la pared y globo flotante no
for (const id of ['mesa', 'silla', 'regalo', 'arbol', 'bandera']) {
  const sh = eng.ents[id].shadow;
  check(!!sh, `${id}: falta sombra de contacto`);
  if (sh) {
    check(!!sh.material?.transparent, `${id}: la sombra debería ser transparente`);
    check(sh.userData.noink === true && sh.userData.nodepth === true, `${id}: la sombra no debería recibir tinta ni entrar en profundidad`);
  }
}
check(!eng.ents.reloj.shadow, 'reloj en la pared no debería proyectar sombra en el suelo');
check(!eng.ents.globo.shadow, 'globo flotante no debería proyectar sombra de contacto');

// la sombra se queda en el suelo aunque el prop suba con bob
eng.update(3.0);
const gw = eng.ents.regalo.shadow.getWorldPosition(new THREE.Vector3());
check(Math.abs(gw.y - 0.012) < 0.03, `regalo: la sombra subió con el prop (y=${gw.y.toFixed(3)})`);

// ...pero se oculta cuando el prop va a la mano
eng.update(5.4);
check(eng.ents.regalo.shadow.visible === false, 'regalo en la mano: la sombra debería ocultarse');

// caja redondeada: el regalo usa ExtrudeGeometry, no BoxGeometry
const rg = eng.ents.regalo.inst.obj.children[0].geometry;
const gtype = rg.type || rg.name || '';
check(/Extrude/.test(gtype), `regalo: se esperaba geometría redondeada, llegó ${gtype}`);

// veta de madera en el escritorio
const deskTop = eng.ents.mesa.inst.obj.children[0];
check(!!deskTop.material?.map, 'mesa: falta textura de madera');

// idle: la bandera ondea y el globo flota (cambian con el tiempo)
eng.update(1.0); const fy1 = eng.ents.bandera.inst.obj.userData.cloth.rotation.y;
eng.update(1.6); const fy2 = eng.ents.bandera.inst.obj.userData.cloth.rotation.y;
check(Math.abs(fy2 - fy1) > 0.005, `bandera: no ondea (${fy1.toFixed(3)} → ${fy2.toFixed(3)})`);
eng.update(1.0); const by1 = eng.ents.globo.inst.obj.userData.body.position.y;
eng.update(2.2); const by2 = eng.ents.globo.inst.obj.userData.body.position.y;
check(Math.abs(by2 - by1) > 0.01, `globo: no flota (${by1.toFixed(3)} → ${by2.toFixed(3)})`);

// barrido sin NaN
let bad = 0;
for (let t = 0; t <= eng.duration; t += 1 / 30) {
  eng.update(t);
  eng.scene.traverse((o) => { const p = o.position; if (p && (Number.isNaN(p.x) || Number.isNaN(p.y) || Number.isNaN(p.z))) bad++; });
}
check(bad === 0, `${bad} NaN en el barrido`);

if (fails.length) { console.log('FALLOS:'); fails.forEach((f) => console.log(' -', f)); process.exit(1); }
console.log('OK · sombras de contacto · cajas redondeadas · veta de madera · idle · 0 NaN');
