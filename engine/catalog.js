// catalog.js — genera el catálogo COMPACTO de kits para el prompt (sin código: solo nombres, parámetros y acciones).
import { REG, GEN_DOC, SIZE_NAMES, EASE } from './core.js';
import { SFX_NAMES } from './sfx.js';

const short = (v) => {
  if (Array.isArray(v)) return v.length > 4 ? `[${v.length} items]` : JSON.stringify(v).replace(/"/g, "'");
  if (v === null || v === '') return "''";
  if (typeof v === 'string') return v.startsWith('#') ? v : `'${v}'`;
  return String(v);
};

export function kitLine(def) {
  const ps = Object.entries(def.params || {}).map(([k, v]) => {
    const o = def.opts?.[k];
    return o && o.length > 1 ? `${k}:${o.join('|')}` : `${k}=${short(v)}`;
  }).join(' ');
  const acts = Object.keys(def.actions || {}).join(' ');
  const ch = Object.keys(def.chans || {}).filter((k) => !['vis', 'op'].includes(k) && !(def.cat === 'char' && true)).join(' ');
  let s = `${def.cat}.${def.name} — ${def.desc}`;
  if (ps) s += `\n   params: ${ps}`;
  if (acts) s += `\n   acciones: ${acts}`;
  if (ch && def.cat !== 'char') s += `\n   canales(set): ${ch}`;
  if (def.doc?.lists) s += '\n' + Object.entries(def.doc.lists).map(([k, v]) => `   ${k} ∈ ${v.join('|')}`).join('\n');
  if (def.doc?.note) s += `\n   nota: ${def.doc.note}`;
  return s;
}

export function buildCatalog({ cats = ['char', 'env', 'prop', 'hud'] } = {}) {
  const blocks = [];
  const names = { char: 'PERSONAJES', prop: 'PROPS 3D (base en y=0)', env: 'ENTORNOS (varios por escena; se activa el más cercano a cámara; show por defecto = none)', hud: 'PANTALLA (HUD; x,y ∈ [-1,1], y arriba)' };
  for (const cat of ['char', 'env', 'prop', 'hud'].filter((c) => cats.includes(c))) {
    const defs = Object.values(REG[cat]).filter((d) => !d.hidden);
    if (!defs.length) continue;
    blocks.push(`## ${names[cat]}\n` + defs.map(kitLine).join('\n'));
  }
  blocks.push(`## ACCIONES GENÉRICAS (cualquier entidad, d = duración en s)\n${GEN_DOC}`);
  blocks.push(`## CÁMARA  cam.<acción>\nshot|cut {size:${SIZE_NAMES.join('|')}, on:"id"|["id","id"]|[x,y,z], az:grados, el:grados, dx,dy,dz, dist, fov, roll:4-5 típico, dof:px (auto por plano: primeros planos desenfocan el fondo), d}  (cut = sin transición; tras cada plano la cámara avanza muy despacio sola)\npan {to|by|on}  zoom {by:<1 acerca | to | size}  orbit {deg}  tilt {deg}  roll {deg}  fov {to}  follow {on,lag,axes:"xz",d} / unfollow  shake {amp,d}  punch {amt,d}  kick {amp,roll,d} (sacudida seca en un impacto: cambia de signo cada frame y decae en ~7 f)  dof {px,d}  env {on:"id"|"auto"} (fija el entorno activo; auto = el más cercano a cámara)`);
  blocks.push(`## FX  fx.<acción>\nshake{amp,d} punch{amt,d} kick{amp,roll,d} flash{color,d} fade{color,to,d} bars{on:true|false,d} speed{d} vignette{to,d} burst{kind:confetti|sparks|smoke|rain|snow|hearts|stars, at:"id"|[x,y,z], n, d, colors}`);
  blocks.push(`## SONIDO  sfx.<nombre>  {v:0..1}\n${SFX_NAMES.join(' ')}`);
  blocks.push(`## SUBTÍTULOS  desactivados por defecto (on:false). La mecánica karaoke sigue: actívalos con meta.subs{on:true,style:karaoke|pop|plain,y,hi,color,size,maxWords,caps}; [t,"subs.hide",{d}] / [t,"subs.show"]`);
  blocks.push(`## EASE  ease: ${Object.keys(EASE).join('|')} (por defecto io)`);
  return blocks.join('\n\n');
}
