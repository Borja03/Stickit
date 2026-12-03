// Uso:  npm i canvas   (solo para esta herramienta)  →  node tools/preview_cards.mjs [salida.png]
// Dibuja una hoja con poses/emociones/giros de char.bean para ver el estilo sin abrir el navegador.
import { createRequire } from 'node:module';
const require = createRequire(import.meta.url);
const { createCanvas } = require('canvas');
globalThis.document = { createElement: () => createCanvas(1, 1) };
const CP = Object.getPrototypeOf(createCanvas(1, 1).getContext('2d'));
if (!CP.roundRect) CP.roundRect = function (x, y, w, h, r) { r = Math.min(r || 0, w / 2, h / 2); this.moveTo(x + r, y); this.arcTo(x + w, y, x + w, y + h, r); this.arcTo(x + w, y + h, x, y + h, r); this.arcTo(x, y + h, x, y, r); this.arcTo(x, y, x + w, y, r); this.closePath(); };
const { THREE } = await import('../tests/stub_three.mjs');
const { Engine } = await import('../engine/core.js');
await import('../kits/kit_bean.js'); await import('../kits/kit_props.js'); await import('../kits/kit_env.js');
import fs from 'node:fs';
const eng = new Engine({ canvas: null, THREE });
const cases = [
  { pose: 'stand', emote: 'happy', ry: 0, outfit: 'tshirt', shirt: '#4da3ff', hair: 'short' },
  { pose: 'cheer', emote: 'excited', ry: 0, outfit: 'suit', hat: 'tophat', hatColor: '#23242e', glasses: 'shades' },
  { pose: 'think', emote: 'think', ry: 35, outfit: 'dress', shirt: '#c07bff', hair: 'long', hairColor: '#7a3b1e' },
  { pose: 'scared', emote: 'scared', ry: 0, outfit: 'hoodie', shirt: '#3fa34d', hat: 'beanie', hatColor: '#e63946' },
  { pose: 'run', emote: 'laugh', ry: 90, outfit: 'vest', hair: 'spiky', glasses: 'nerd' },
  { pose: 'sad', emote: 'cry', ry: -60, outfit: 'tshirt', shirt: '#ff5a5f', hat: 'cap', hatColor: '#3b6fd6' },
  { pose: 'point', emote: 'smug', ry: 150, outfit: 'tshirt', hair: 'bun', hairColor: '#222' },
  { pose: 'victory', emote: 'surprised', ry: 0, outfit: 'tshirt', hat: 'crown', nose: true },
];
const ents = {}, tl = [];
cases.forEach((c, i) => { ents['c' + i] = { kit: 'char.bean', ry: c.ry, pos: [0, 0, 0], ...Object.fromEntries(Object.entries(c).filter(([k]) => !['pose', 'emote', 'ry'].includes(k))) }; tl.push([0, `c${i}.pose`, { name: c.pose, d: 0.01 }], [0, `c${i}.emote`, { name: c.emote, d: 0.01 }]); });
eng.load({ meta: { bg: '#cfe8ff' }, ents, timeline: tl }, null);
eng.update(1.0);
const TW = 300, TH = 500, out = createCanvas(TW * 4, TH * 2); const g = out.getContext('2d'); g.fillStyle = '#b8d0ec'; g.fillRect(0, 0, out.width, out.height);
cases.forEach((c, i) => { const cv = eng.ents['c' + i].inst.rig.canvas; g.drawImage(cv, (i % 4) * TW, Math.floor(i / 4) * TH, TW, TH); });
fs.writeFileSync(process.argv[2] || 'cards.png', out.toBuffer('image/png')); console.log('ok →', process.argv[2] || 'cards.png');
