// Uso:  node tools/make_prompt.mjs transcript.json [notas.txt] > prompt.txt
import fs from 'node:fs';
import '../kits/kit_stick.js'; import '../kits/kit_props.js'; import '../kits/kit_env.js';
import { parseTranscript, compactScript } from '../engine/words.js';
import { buildCatalog } from '../engine/catalog.js';
import { buildPrompt } from '../engine/prompt.js';
const tr = process.argv[2] ? parseTranscript(fs.readFileSync(process.argv[2], 'utf8')) : [];
const notes = process.argv[3] ? fs.readFileSync(process.argv[3], 'utf8') : '';
process.stdout.write(buildPrompt({ catalog: buildCatalog(), script: tr.length ? compactScript(tr) : '(sin guion)', notes }));
