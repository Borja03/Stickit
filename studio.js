// studio.js — interfaz: reproductor, línea de tiempo, editor de escena, catálogo, prompt maestro, kits nuevos y exportación.
import { Engine, register, EASE, REG } from './engine/core.js';
import './kits/kit_bean.js'; import './kits/kit_props.js'; import './kits/kit_env.js';
import { parseTranscript, compactScript, sentences } from './engine/words.js';
import { buildCatalog, kitLine } from './engine/catalog.js';
import { buildPrompt, estTokens } from './engine/prompt.js';
import { playSfx } from './engine/sfx.js';

const $ = (id) => document.getElementById(id);
const store = { get(k, d = '') { try { return localStorage.getItem(k) ?? d; } catch (_) { return d; } }, set(k, v) { try { localStorage.setItem(k, v); } catch (_) { /* sin storage */ } } };
const fmt = (s) => `${Math.floor(s / 60)}:${(s % 60).toFixed(1).padStart(4, '0')}`;
const THREE_URLS = ['./vendor/three.module.js', 'https://cdn.jsdelivr.net/npm/three@0.160.0/build/three.module.js', 'https://unpkg.com/three@0.160.0/build/three.module.js'];

let THREE = null;
for (const u of THREE_URLS) { try { THREE = await import(u); break; } catch (_) { /* siguiente */ } }
if (!THREE) { $('msg').textContent = 'No se pudo cargar three.js. Conéctate a internet o copia three.module.js en ./vendor/'; throw new Error('three'); }

const cv = $('cv');
const eng = new Engine({ canvas: cv, THREE, width: 540, height: 960 });
let words = [], rawTr = '', t = 0, playing = false, t0wall = 0, t0media = 0, rate = 1, audio = null, audioURL = '';
let actx = null, master = null, recDest = null, session = null, exporting = false;
let subsOverride = null; // null = manda la escena (meta.subs.on, por defecto false); true/false = elección manual del usuario

// ───────── kits personalizados ─────────
let customKits = JSON.parse(store.get('sk_kits', '[]'));
function installKit(code) { try { new Function('register', 'EASE', code)(register, EASE); return null; } catch (e) { return e.message; } }
function reinstallKits() { customKits.forEach((k) => { const err = installKit(k.code); if (err) k.err = err; }); renderCustom(); renderKits(); renderGallery(); }

// ───────── compilar escena ─────────
function compile(keepT = true) {
  const txt = $('ta').value.trim();
  store.set('sk_scene', $('ta').value);
  const list = $('issues'); list.innerHTML = '';
  let scene = {};
  if (txt) {
    try { scene = JSON.parse(txt); } catch (e) {
      const m = /position (\d+)/.exec(e.message); let where = '';
      if (m) { const pos = +m[1], line = txt.slice(0, pos).split('\n').length; where = ` (línea ${line})`; }
      addIssue('error', `JSON inválido${where}: ${e.message}`); $('nIss').textContent = '1'; return;
    }
  }
  const issues = eng.load(scene, words.length ? words : null);
  const errs = issues.filter((i) => i.lvl === 'error').length;
  issues.forEach((i) => addIssue(i.lvl, i.msg));
  if (!issues.length) addIssue('ok', `✔ Escena compilada · ${Object.keys(eng.ents).length} entidades · ${eng.events.length} eventos · ${eng.duration.toFixed(1)} s`);
  $('nIss').textContent = issues.length ? String(issues.length) : '';
  $('nIss').style.background = errs ? 'var(--er)' : 'var(--wr)';
  // Subtítulos: por defecto OFF. La escena puede activarlos con meta.subs.on:true;
  // la casilla "subs" solo manda cuando el usuario la toca (subsOverride).
  const sceneOn = scene.meta?.subs?.on === true;
  eng.subs.config({ on: subsOverride ?? sceneOn });
  $('cSubs').checked = eng.subs.cfg.on;
  if (!keepT) t = 0;
  t = Math.min(t, eng.duration);
  $('status').textContent = `${eng.duration.toFixed(1)} s · ${words.length} palabras`;
  stopSfx(); if (playing) startClock();
}
function addIssue(lvl, msg) { const d = document.createElement('div'); d.className = `iss ${lvl}`; d.textContent = (lvl === 'error' ? '✖ ' : lvl === 'warn' ? '⚠ ' : '') + msg; $('issues').appendChild(d); }

// ───────── audio ─────────
function ensureAudio() {
  if (actx) { if (actx.state === 'suspended') actx.resume(); return; }
  actx = new (window.AudioContext || window.webkitAudioContext)();
  master = actx.createGain(); master.connect(actx.destination);
  recDest = actx.createMediaStreamDestination(); master.connect(recDest);
  if (audio) wireAudio();
}
function wireAudio() { if (audio._wired) return; audio._wired = true; actx.createMediaElementSource(audio).connect(master); }
function stopSfx() { if (session) { try { session.disconnect(); } catch (_) { /* ya */ } session = null; } }
function startClock() {
  ensureAudio(); stopSfx();
  rate = parseFloat($('sRate').value) || 1; if (exporting) rate = 1;
  t0wall = performance.now(); t0media = t;
  session = actx.createGain(); session.connect(master);
  const now = actx.currentTime;
  eng.sfx.forEach((s) => { if (s.t >= t) playSfx(actx, session, s.name, now + (s.t - t) / rate, s.vol); });
  if (audio) { audio.playbackRate = rate; audio.currentTime = Math.min(t, audio.duration || 1e9); if (t < (audio.duration || 1e9)) audio.play().catch(() => {}); }
}
function play() { if (t >= eng.duration - 0.01) t = 0; playing = true; $('bPlay').textContent = '⏸'; startClock(); }
function pause() { playing = false; $('bPlay').textContent = '▶'; stopSfx(); if (audio) audio.pause(); }
function seek(x) { t = Math.max(0, Math.min(eng.duration, x)); if (playing) startClock(); }

// ───────── bucle de render ─────────
function frame(now) {
  requestAnimationFrame(frame);
  if (playing) {
    t = t0media + ((now - t0wall) / 1000) * rate;
    if (t >= eng.duration) {
      if (exporting) { t = eng.duration; finishExport(); } else if ($('cLoop').checked) { t = 0; startClock(); } else { t = eng.duration; pause(); }
    }
  }
  eng.render(t);
  drawGallery(now);
  $('tm').textContent = `${fmt(t)} / ${fmt(eng.duration)}`;
  drawTimeline();
}
requestAnimationFrame(frame);

// ───────── línea de tiempo ─────────
const tl = $('tl'), tctx = tl.getContext('2d');
const hue = (s) => { let h = 0; for (const c of s) h = (h * 31 + c.charCodeAt(0)) % 360; return h; };
function drawTimeline() {
  const dpr = devicePixelRatio || 1, W = tl.clientWidth, H = tl.clientHeight;
  if (tl.width !== W * dpr) { tl.width = W * dpr; tl.height = H * dpr; }
  const g = tctx; g.setTransform(dpr, 0, 0, dpr, 0, 0); g.clearRect(0, 0, W, H);
  const D = Math.max(eng.duration, 1), X = (s) => 8 + (s / D) * (W - 16);
  g.font = '10px system-ui'; g.textBaseline = 'middle';
  words.forEach((w, i) => { g.fillStyle = i % 2 ? '#2a3350' : '#323d63'; g.fillRect(X(w.s), 6, Math.max(1, X(w.e) - X(w.s) - 1), 18); if (X(w.e) - X(w.s) > 26) { g.fillStyle = '#b8c3e6'; g.fillText(w.w.slice(0, 9), X(w.s) + 2, 15); } });
  const ids = [...new Set(eng.events.map((e) => e.tgt.split('.')[0]))];
  eng.events.forEach((e) => { const id = e.tgt.split('.')[0], row = ids.indexOf(id) % 5; g.fillStyle = `hsl(${hue(id)} 80% 62%)`; g.fillRect(X(e.t) - 1, 32 + row * 12, 3, 9); });
  for (let s = 0; s <= D; s += D > 40 ? 10 : D > 15 ? 5 : 1) { g.fillStyle = '#556'; g.fillRect(X(s), H - 8, 1, 6); }
  g.fillStyle = '#ff5a5f'; g.fillRect(X(t) - 1, 0, 2, H);
}
let drag = false;
const tlSeek = (e) => { const r = tl.getBoundingClientRect(); seek(((e.clientX - r.left - 8) / (r.width - 16)) * eng.duration); };
tl.addEventListener('pointerdown', (e) => { drag = true; tl.setPointerCapture(e.pointerId); tlSeek(e); });
tl.addEventListener('pointermove', (e) => {
  if (drag) tlSeek(e);
  const r = tl.getBoundingClientRect(), s = ((e.clientX - r.left - 8) / (r.width - 16)) * eng.duration;
  const ev = eng.events.filter((x) => Math.abs(x.t - s) < eng.duration * 0.012).map((x) => `${x.tgt}${Object.keys(x.a).length ? JSON.stringify(x.a).slice(0, 50) : ''}`).slice(0, 3).join('  ·  ');
  const w = words.find((x) => s >= x.s && s <= x.e);
  $('hover').textContent = `${s.toFixed(2)}s${w ? ` «${w.w}» w${w.i}` : ''}${ev ? '  →  ' + ev : ''}`;
});
tl.addEventListener('pointerup', () => { drag = false; });

// ───────── controles ─────────
$('bPlay').onclick = () => (playing ? pause() : play());
$('bStop').onclick = () => { pause(); t = 0; };
$('cSubs').onchange = () => { subsOverride = $('cSubs').checked; eng.subs.config({ on: subsOverride }); };
$('cSafe').onchange = () => { $('safe').hidden = !$('cSafe').checked; };
$('sRate').onchange = () => { if (playing) startClock(); };
$('sRes').onchange = () => { const w = +$('sRes').value; eng.setSize(w, Math.round((w * 16) / 9)); };
$('bApply').onclick = () => compile();
$('bFmt').onclick = () => { try { $('ta').value = JSON.stringify(JSON.parse($('ta').value), null, 1); compile(); } catch (e) { addIssue('error', 'No se puede formatear: ' + e.message); } };
$('bDl').onclick = () => download('scene.json', $('ta').value, 'application/json');
addEventListener('keydown', (e) => {
  if (e.ctrlKey && e.key === 'Enter') { compile(); e.preventDefault(); return; }
  if (/TEXTAREA|INPUT|SELECT/.test(document.activeElement.tagName)) return;
  if (e.code === 'Space') { e.preventDefault(); playing ? pause() : play(); }
  if (e.code === 'ArrowLeft') seek(t - (e.shiftKey ? 1 : 0.1));
  if (e.code === 'ArrowRight') seek(t + (e.shiftKey ? 1 : 0.1));
});
$('tabs').onclick = (e) => { const b = e.target.closest('button'); if (!b) return; document.querySelectorAll('#tabs button,.panel').forEach((x) => x.classList.remove('on')); b.classList.add('on'); $(b.dataset.p).classList.add('on'); if (b.dataset.p === 'pKits') renderKits(); if (b.dataset.p === 'p3D') { galDirty = true; renderGallery(); } };

function download(name, data, type = 'text/plain') { const a = document.createElement('a'); a.href = URL.createObjectURL(new Blob([data], { type })); a.download = name; a.click(); setTimeout(() => URL.revokeObjectURL(a.href), 4000); }

// ───────── carga de archivos ─────────
function setTranscript(text) {
  try { words = parseTranscript(text); rawTr = text; store.set('sk_tr', text); } catch (e) { addIssue('error', e.message); return; }
  const dur = words.length ? words[words.length - 1].e : 0;
  $('msg').textContent = ''; compile();
  addIssue('ok', `✔ Guion: ${words.length} palabras, ${dur.toFixed(1)} s${text.trim().endsWith(']') ? '' : ' (JSON reparado: venía cortado)'}`);
}
function setAudio(file) { if (audioURL) URL.revokeObjectURL(audioURL); audioURL = URL.createObjectURL(file); audio = new Audio(audioURL); audio.preload = 'auto'; if (actx) wireAudio(); audio.onloadedmetadata = () => { $('status').textContent += ` · audio ${audio.duration.toFixed(1)} s`; }; }
async function handleFile(f) {
  if (/^(audio|video)\//.test(f.type) || /\.(mp3|wav|m4a|ogg|aac|mp4|webm)$/i.test(f.name)) return setAudio(f);
  const text = await f.text();
  if (/\.js$/i.test(f.name)) { $('kcode').value = text; document.querySelector('[data-p=pCustom]').click(); return; }
  let j; try { j = JSON.parse(text); } catch (_) { j = null; }
  const isScene = j && !Array.isArray(j) && (j.timeline || j.ents);
  if (isScene) { $('ta').value = text; compile(false); } else setTranscript(text);
}
['fScene', 'fTr', 'fAudio'].forEach((id) => { $(id).onchange = async (e) => { for (const f of e.target.files) await handleFile(f); e.target.value = ''; }; });
addEventListener('dragover', (e) => e.preventDefault());
addEventListener('drop', async (e) => { e.preventDefault(); for (const f of e.dataTransfer.files) await handleFile(f); });
$('bExample').onclick = async () => {
  try { const [s, tr] = await Promise.all([fetch('examples/scene_dios.json').then((r) => r.text()), fetch('examples/transcript.json').then((r) => r.text())]); $('ta').value = s; setTranscript(tr); } catch (e) { addIssue('error', 'No se pudo cargar el ejemplo (¿abres index.html sin servidor? usa start.py)'); }
};

// ───────── catálogo ─────────
function renderKits() {
  const q = $('kq').value.trim().toLowerCase(), box = $('klist'); box.innerHTML = '';
  for (const cat of ['char', 'env', 'prop', 'hud']) for (const def of Object.values(REG[cat])) {
    const line = kitLine(def); if (q && !line.toLowerCase().includes(q)) continue;
    const d = document.createElement('div'); d.className = 'kit';
    const [head, ...rest] = line.split('\n'); const [id, ...desc] = head.split(' — ');
    d.innerHTML = `<b></b> — <span></span>\n<span class="muted"></span>`;
    d.children[0].textContent = id; d.children[1].textContent = desc.join(' — '); d.children[2].textContent = rest.join('\n');
    d.title = 'Clic: copia un ejemplo de uso'; d.onclick = () => { navigator.clipboard?.writeText(`"id": {"kit":"${id}"}`); };
    box.appendChild(d);
  }
}
$('kq').oninput = renderKits;

// ───────── galería 3D: ver entornos y props modelados ─────────
let prevEng = null, previewRef = '', galCat = 'env', galRef = '', galSpin = false, galAngle = 0, galDirty = true, galWasVisible = false, galLast = 0;
const galVisible = () => $('p3D').classList.contains('on') && $('vGal').classList.contains('on');

function ensurePreview() {
  if (prevEng) return prevEng;
  try {
    prevEng = new Engine({ canvas: $('gprev'), THREE, width: 960, height: 640 });
    prevEng.setSize(960, 640);
  } catch (e) {
    $('ginfo').textContent = 'No se pudo crear la vista 3D: ' + e.message;
    prevEng = null;
  }
  return prevEng;
}

function showGalInfo(name) {
  const def = REG[galCat] && REG[galCat][name];
  if (!def) return;
  $('ginfo').textContent = kitLine(def);
  const usage = { [galCat === 'env' ? 'fondo' : 'objeto']: { kit: `${galCat}.${name}` } };
  $('gmeta').hidden = false;
  $('gmeta').textContent = JSON.stringify(usage, null, 2);
  document.querySelectorAll('#glist .gcard').forEach((c) => c.classList.toggle('on', c.dataset.ref === `${galCat}.${name}`));
}

function loadPreview(name) {
  const eng = ensurePreview();
  if (!eng) return;
  const ref = `${galCat}.${name}`;
  const scene = galCat === 'env'
    ? { meta: { look: 'day' }, ents: { vista: { kit: ref } } }
    : { meta: { look: 'day', bg: '#eef2f8' }, ents: { vista: { kit: ref, pos: [0, 0, 0] } } };
  let issues = [];
  try { issues = eng.load(scene, null); } catch (e) { $('ginfo').textContent = 'Error al cargar la vista: ' + e.message; return; }
  const err = issues.find((i) => i.lvl === 'error');
  if (err) { $('ginfo').textContent = 'No se pudo previsualizar:\n' + err.msg; return; }
  const C = eng.camCh;
  if (galCat === 'env') {
    // Plano general fijo, a escala humana: sirve para comparar todos los entornos.
    C.lx.set(0, 0); C.ly.set(0, 1.45); C.lz.set(0, 0);
    C.dist.set(0, 11); C.el.set(0, 6); C.az.set(0, 18); C.fov.set(0, 46);
    C.roll.set(0, 0); C.crp.set(0, 1); C.dof.set(0, 0);
  } else {
    // Encuadre automático según el tamaño real del prop.
    eng.update(0);
    const obj = eng.ents.vista && eng.ents.vista.inst && eng.ents.vista.inst.obj;
    if (obj) {
      obj.updateWorldMatrix(true, true);
      const box = new THREE.Box3().setFromObject(obj);
      if (!box.isEmpty()) {
        const sph = box.getBoundingSphere(new THREE.Sphere());
        const rad = Math.max(sph.radius, 0.35), fov = 38;
        const dist = (rad / Math.tan((fov / 2) * Math.PI / 180)) * 1.18;
        C.lx.set(0, sph.center.x); C.ly.set(0, sph.center.y); C.lz.set(0, sph.center.z);
        C.dist.set(0, dist); C.el.set(0, 12); C.az.set(0, 26); C.fov.set(0, fov);
        C.roll.set(0, 0); C.crp.set(0, 1); C.dof.set(0, 0);
      }
    }
  }
  previewRef = ref; galAngle = 0; galDirty = true;
  try { eng.render(0); } catch (e) { $('ginfo').textContent = 'Error de render: ' + e.message; }
}

function selectGallery(cat, name) {
  galCat = cat; galRef = `${cat}.${name}`;
  showGalInfo(name);
  if (galVisible()) loadPreview(name);
}

function renderGallery(force = false) {
  const q = $('gq').value.trim().toLowerCase(), box = $('glist');
  box.innerHTML = '';
  const defs = Object.entries(REG[galCat] || {}), shown = new Set();
  let first = '';
  for (const [name, def] of defs) {
    const ref = `${galCat}.${name}`;
    if (q && !`${ref} ${def.desc || ''}`.toLowerCase().includes(q)) continue;
    shown.add(name);
    if (!first) first = name;
    const card = document.createElement('button');
    card.type = 'button'; card.className = 'gcard'; card.dataset.ref = ref;
    const t = document.createElement('b'); t.textContent = name;
    const s = document.createElement('span'); s.textContent = def.desc || '';
    card.append(t, s);
    card.onclick = () => selectGallery(galCat, name);
    box.appendChild(card);
  }
  if (!first) {
    galRef = ''; previewRef = '';
    $('ginfo').textContent = `No hay ${galCat === 'env' ? 'entornos' : 'props'} que coincidan.`;
    $('gmeta').hidden = true;
    return;
  }
  const current = galRef.startsWith(galCat + '.') && shown.has(galRef.slice(galCat.length + 1));
  if (!current) galRef = `${galCat}.${first}`;
  const name = galRef.slice(galCat.length + 1);
  showGalInfo(name);
  if (galVisible() && (force || previewRef !== galRef)) loadPreview(name);
}

function drawGallery(now) {
  const vis = galVisible();
  if (vis && !galWasVisible) galDirty = true;
  galWasVisible = vis;
  if (!vis || !prevEng || !previewRef) return;
  const dt = galLast ? Math.min(0.05, (now - galLast) / 1000) : 0;
  galLast = now;
  if (galSpin) { galAngle = (galAngle + dt * 22) % 360; galDirty = true; }
  if (!galDirty) return;
  galDirty = false;
  if (galCat === 'env') prevEng.camCh.az.set(0, 18 + galAngle);
  else if (prevEng.ents.vista) prevEng.ents.vista.ch.ry.set(0, -18 + galAngle);
  try { prevEng.render(0); } catch (e) { $('ginfo').textContent = 'Error de render: ' + e.message; }
}

$('s3D').onclick = (e) => {
  const b = e.target.closest('button'); if (!b) return;
  $('s3D').querySelectorAll('button').forEach((x) => x.classList.toggle('on', x === b));
  const gal = b.dataset.v === 'gal';
  $('vGal').classList.toggle('on', gal); $('vGen').classList.toggle('on', !gal);
  if (gal) { galDirty = true; renderGallery(); }
};
$('sCat').onclick = (e) => {
  const b = e.target.closest('button'); if (!b) return;
  $('sCat').querySelectorAll('button').forEach((x) => x.classList.toggle('on', x === b));
  galCat = b.dataset.c; galRef = ''; previewRef = ''; renderGallery();
};
$('gq').oninput = () => renderGallery();
$('gspin').onclick = () => { galSpin = !galSpin; $('gspin').textContent = `Girar: ${galSpin ? 'sí' : 'no'}`; galDirty = true; };
$('guse').onclick = async () => {
  const txt = $('gmeta').textContent || '';
  try { await navigator.clipboard.writeText(txt); $('guse').textContent = '✔ Copiado'; setTimeout(() => { $('guse').textContent = 'Copiar uso'; }, 1200); }
  catch (_) { $('gmeta').hidden = false; }
};
$('gfile').onclick = () => { document.querySelector('[data-p=pKits]').click(); $('kq').value = galRef; renderKits(); };

// ───────── generador de prompts para crear kits ─────────
let genKind = 'env';
const slugId = (s, fallback) => (s || '').toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/[^a-z0-9_]+/g, '_').replace(/^_+|_+$/g, '').slice(0, 36) || fallback;

const H_DOC = [
  '- H.sph(r, color, o) · H.box(w,h,d,color,o) · H.rbox(w,h,d,color,{...o,r}) → caja de esquinas redondeadas · H.cyl(rArriba,rAbajo,h,color,o) · H.cone(r,h,color,o) · H.cap(r,len,color,o) · H.tor(r,tube,color,o)',
  '- H.pln(w,h,color,o) · H.circle(r,color,o) · H.poly(puntos,depth,color,o) · H.star(n,rExterior,rInterior,depth,color,o) · H.heart(tam,depth,color,o) · H.arrow(len,ancho,depth,color,o) · H.rod([x,y,z],[x,y,z],r,color,o)',
  '- H.grp([hijos], o) · H.label(texto, o) → cartel de texto plano (w,size,color,stroke,sw,bg,border,maxW) · H.blob(w,d) → sombra de contacto suave',
  '- H.mat(color,o) → material toon · H.basic(color,o) → material sin luz · H.T === THREE · H.woodTex(color,semilla) → textura de veta para mat:{map:...}',
  '- H.gradTex([[0,"#color"],[1,"#color"]]) → degradado vertical · H.mix(a,b,u) · H.col(c) · H.rad(grados) · H.rng(semilla) → aleatorio determinista',
  '- o (opciones de colocación): x,y,z, rx,ry,rz (grados), s,sx,sy,sz, out (0 = sin contorno; >1 = más grueso), basic:true (sin luz), mat:{...} (opciones extra de material)',
].join('\n');

const EX_ENV = [
  "register('env', 'playa', {",
  "  desc: 'Playa con mar, arena y palmeras. theme: day|sunset',",
  "  params: { theme: 'day', palms: 3, sea: '#2f8fd0' },",
  "  opts: { theme: ['day', 'sunset'] },",
  "  doc: { note: 'Para escenas de vacaciones, mar o atardecer.' },",
  "  build(H, p, e) {",
  "    const T = H.T, sunset = p.theme === 'sunset';",
  "    e.eng.setLook(sunset ? 'golden' : 'day', !!e.eng.meta?.bg);",
  "    if (!e.eng.meta?.bg) { // cielo propio: hay que ocultar la cúpula del motor",
  "      e.eng.sky.visible = false;",
  "      e.eng.scene.background = H.gradTex(sunset ? [[0, '#3c375c'], [1, '#e7b57d']] : [[0, '#5fc3ff'], [1, '#dff4ff']]);",
  "      e.eng.scene.fog = new T.Fog(sunset ? '#e7b57d' : '#dff4ff', 30, 140);",
  "    }",
  "    const g = H.grp(), sand = sunset ? '#c18c61' : '#f2d7a0', rnd = H.rng(7);",
  "    g.add(H.pln(140, 140, sand, { rx: -90, y: 0, z: -45, out: 0 }));",
  "    g.add(H.pln(220, 70, p.sea, { rx: -90, y: 0.02, z: -85, out: 0 }));",
  "    g.add(H.circle(7, '#fff3c4', { x: 14, y: 15, z: -90, out: 0 }));",
  "    for (let i = 0; i < p.palms; i++) {",
  "      const x = (i - (p.palms - 1) / 2) * 4.5 + (rnd() - 0.5), z = -8 - rnd() * 6;",
  "      g.add(H.cyl(0.16, 0.24, 3.4, '#8a5a3c', { x, z, y: 1.7 }));",
  "      for (let k = 0; k < 6; k++) { const a = (k / 6) * 6.283; g.add(H.sph(0.8, '#3fa34d', { x: x + Math.cos(a) * 1.1, y: 3.5, z: z + Math.sin(a) * 1.1, sx: 1.6, sy: 0.22, sz: 0.7, out: 0.6 })); }",
  "    }",
  "    return g;",
  "  },",
  "});",
].join('\n');

const EX_PROP = [
  "register('prop', 'caja', {",
  "  desc: 'Caja de cartón cerrada. color, w',",
  "  params: { color: '#c9a56b', w: 0.6 },",
  "  build(H, p) {",
  "    const g = H.grp();",
  "    g.add(H.box(p.w, p.w * 0.8, p.w, p.color, { y: p.w * 0.4 }));",
  "    g.add(H.box(p.w * 1.02, p.w * 0.08, p.w * 1.02, H.mix(p.color, '#000', 0.15), { y: p.w * 0.8, out: 0 }));",
  "    return g;",
  "  },",
  "});",
].join('\n');

function buildKitPrompt({ kind, name, desc, notes, dest }) {
  const isEnv = kind === 'env';
  const catName = isEnv ? 'ENTORNO' : 'PROP 3D';
  const file = isEnv ? 'kits/kit_env.js' : 'kits/kit_props.js';
  const existing = Object.keys(REG[kind] || {}).sort().join(', ') || '(ninguno)';
  const destTxt = dest === 'studio'
    ? 'Studio de StickKit → pestaña "Nuevos". Pega el bloque y pulsa "Añadir kit".'
    : `Archivo ${file}. Pega el bloque al final del archivo${isEnv ? ' (antes de la sección HUD)' : ''} y recarga el Studio.`;
  const L = [];
  L.push(`Eres un programador experto en Three.js y en el motor StickKit. Escribe UN kit nuevo de tipo ${catName} (${kind}) para StickKit.`);
  L.push('');
  L.push('## OBJETIVO');
  L.push(`Crear el kit \`${kind}.${name}\` exactamente con esta idea:`);
  L.push(`- Descripción: ${desc}`);
  if (notes) L.push(`- Detalles obligatorios: ${notes}`);
  L.push(`- Destino: ${destTxt}`);
  L.push('');
  L.push('## REGLAS DEL MOTOR (obligatorias)');
  L.push('1. Mundo 3D con base en y=0 y unidades en metros: un stickman mide ~1,9 m; una puerta ~2 m; una casa ~2-4 m; un edificio ~6-20 m. La cámara por defecto mira a y≈1,5 desde 9-14 m.');
  L.push('2. Determinismo total: prohibido Math.random(), Date.now(), fetch, async/await, setTimeout e imports/exports. Para aleatoriedad usa H.rng(semilla) con semilla fija.');
  L.push('3. Construye todo dentro de build(). No crees escenas, cámaras ni renderers; el motor ya añade el grupo a la escena.');
  L.push('4. No cargues imágenes, fuentes ni texturas externas. Solo geometría y, si hace falta, canvas 2D con new H.T.CanvasTexture(cv).');
  L.push('5. Puedes usar varios entornos en una misma escena: cada uno en una zona lejana (pos [0,0,0], [500,0,0]…) y el motor activa el más cercano a cámara; también existe cam.env {on:"id"|"auto"}. El prop debe apoyarse en y=0 y estar centrado en x/z.');
  L.push('6. Respeta meta.bg: si la escena define un fondo liso (meta.bg), no lo tapes con un cielo propio.');
  L.push('7. Nombres de parámetros en snake_case, con valores por defecto sensatos. Usa opts para enumerar valores válidos y doc.note para explicar cuándo usar el kit.');
  L.push('8. No dupliques kits existentes. Nombres ya usados en esta categoría: ' + existing + '.');
  L.push('9. Código claro y comentado solo si aporta; máximo ~120 líneas.');
  L.push('');
  L.push('## FIRMA');
  if (isEnv) {
    L.push("register('env', 'nombre', { desc, params, opts, build, doc })");
    L.push('- desc: una línea para el catálogo; incluye las opciones, por ejemplo "theme: day|sunset".');
    L.push('- params: valores por defecto que verá la escena.');
    L.push('- opts: { param: [\'a\', \'b\'] } para validar y documentar enumeraciones.');
    L.push('- build(H, p, e): recibe los helpers, los parámetros fusionados p y la entidad e. e.eng es el motor (setLook, scene, sky, meta). Debe devolver un Object3D, normalmente H.grp([...]).');
    L.push('- doc: { note: \'cuándo usarlo\' } opcional.');
  } else {
    L.push("register('prop', 'nombre', { desc, params, opts, build, chans, actions, update })");
    L.push('- desc: una línea para el catálogo; incluye las opciones, por ejemplo "color, w".');
    L.push('- params: valores por defecto que verá la escena.');
    L.push('- opts: { param: [\'a\', \'b\'] } para validar y documentar enumeraciones.');
    L.push('- build(H, p, e): recibe los helpers, los parámetros fusionados p y la entidad e. Debe devolver un Object3D o { obj, ... }. El prop se apoya en y=0 y se centra en x/z.');
    L.push('- Si necesita animación, añade chans (canales), actions (acciones) y update(v, L, t, e). Si es estático, omítelos.');
  }
  L.push('');
  L.push('## HELPERS H DISPONIBLES (Three.js está en H.T)');
  L.push(H_DOC);
  L.push('');
  L.push('## CIELO, SUELO Y LUZ (solo entornos)');
  L.push("- Cielo estándar: `e.eng.setLook('day' | 'golden', !!e.eng.meta?.bg)`.");
  L.push('- Cielo propio: si no hay meta.bg, oculta la cúpula y pon tu degradado:');
  L.push('  ```js');
  L.push("  e.eng.sky.visible = false;");
  L.push("  e.eng.scene.background = H.gradTex([[0, '#...'], [1, '#...']]);");
  L.push("  e.eng.scene.fog = new H.T.Fog('#...', 30, 140);");
  L.push('  ```');
  L.push('- Si usas setLook y después scene.background, oculta e.eng.sky o la cúpula tapará el fondo.');
  L.push("- El suelo debe ser horizontal en y≈0: H.pln(120,120,'#...',{rx:-90,y:0,out:0}) o H.circle(200,'#...',{rx:-90,y:0,out:0}).");
  L.push('- Usa `out: 0` en planos, suelos y elementos planos para evitar contornos raros; en volúmenes deja el contorno por defecto.');
  L.push('');
  L.push('## EJEMPLO DE REFERENCIA');
  L.push('```js');
  L.push(isEnv ? EX_ENV : EX_PROP);
  L.push('```');
  L.push('');
  L.push('## COMPROBACIONES ANTES DE RESPONDER');
  L.push('- ¿El código es determinista y no usa nada prohibido?');
  L.push('- ¿El suelo/base está en y=0 y la escala es humana?');
  L.push('- ¿El kit devuelve un Object3D válido y no llama a scene.add?');
  L.push(`- ¿El nombre es exactamente '${name}' y no repite otro kit?`);
  L.push('- ¿El bloque se puede pegar tal cual (sin imports) en el destino indicado?');
  L.push('');
  L.push('## FORMATO DE SALIDA');
  L.push('Devuelve SOLO un bloque de código, sin texto antes ni después:');
  L.push('```js');
  L.push(`register('${kind}', '${name}', { ... });`);
  L.push('```');
  return L.join('\n');
}

function genKindChanged(k) {
  genKind = k;
  $('sGen').querySelectorAll('button').forEach((x) => x.classList.toggle('on', x.dataset.m === k));
  $('gnm').placeholder = k === 'env' ? 'playa' : 'caja';
  $('gdesc').placeholder = k === 'env'
    ? 'Una playa al atardecer con mar, arena, palmeras y rocas…'
    : 'Una caja de cartón cerrada con cinta adhesiva, estilo cartoon…';
  $('gdst').options[0].textContent = k === 'env' ? 'Archivo (kits/kit_env.js)' : 'Archivo (kits/kit_props.js)';
}

$('sGen').onclick = (e) => {
  const b = e.target.closest('button'); if (!b) return;
  $('sGen').querySelectorAll('button').forEach((x) => x.classList.toggle('on', x === b));
  genKindChanged(b.dataset.m);
};

$('ggen').onclick = () => {
  const desc = $('gdesc').value.trim();
  if (!desc) { $('gmsg').textContent = 'Escribe primero una descripción del kit.'; return; }
  const name = slugId($('gnm').value, genKind === 'env' ? 'nuevo_entorno' : 'nuevo_prop');
  const prompt = buildKitPrompt({ kind: genKind, name, desc, notes: $('gnotes').value.trim(), dest: $('gdst').value });
  $('gout').value = prompt;
  $('gmsg').textContent = `Prompt para ${genKind}.${name} · ${prompt.length.toLocaleString('es-ES')} caracteres`;
  store.set('sk_kitgen', JSON.stringify({ kind: genKind, name: $('gnm').value, desc, notes: $('gnotes').value, dest: $('gdst').value }));
};

$('gcopy').onclick = async () => {
  if (!$('gout').value) $('ggen').click();
  if (!$('gout').value) return;
  try { await navigator.clipboard.writeText($('gout').value); $('gmsg').textContent = '✔ Prompt copiado al portapapeles.'; }
  catch (_) { $('gout').select(); document.execCommand('copy'); $('gmsg').textContent = '✔ Prompt copiado.'; }
};

$('gdl').onclick = () => {
  if (!$('gout').value) $('ggen').click();
  if (!$('gout').value) return;
  const name = slugId($('gnm').value, genKind === 'env' ? 'nuevo_entorno' : 'nuevo_prop');
  download(`prompt_${genKind}_${name}.md`, $('gout').value, 'text/markdown');
};

try {
  const saved = JSON.parse(store.get('sk_kitgen') || '{}');
  if (saved.kind === 'env' || saved.kind === 'prop') { genKindChanged(saved.kind); if (saved.name) $('gnm').value = saved.name; if (saved.desc) $('gdesc').value = saved.desc; if (saved.notes) $('gnotes').value = saved.notes; if (saved.dest) $('gdst').value = saved.dest; }
} catch (_) { /* sin preferencias guardadas */ }

// ───────── prompt maestro ─────────
$('notes').value = store.get('sk_notes');
$('bGen').onclick = () => {
  store.set('sk_notes', $('notes').value);
  const cats = [...document.querySelectorAll('.cat:checked')].map((c) => c.value);
  const script = words.length ? compactScript(words) : '(carga transcript.json para incluir el guion con tiempos)';
  const p = buildPrompt({ catalog: buildCatalog({ cats }), script, notes: $('notes').value });
  $('out').value = p; $('tok').textContent = `≈ ${estTokens(p).toLocaleString('es-ES')} tokens (catálogo ≈ ${estTokens(buildCatalog({ cats })).toLocaleString('es-ES')} · guion ≈ ${estTokens(script).toLocaleString('es-ES')})`;
};
$('bCopy').onclick = async () => { if (!$('out').value) $('bGen').click(); try { await navigator.clipboard.writeText($('out').value); $('tok').textContent += '  ✔ copiado'; } catch (_) { $('out').select(); document.execCommand('copy'); } };

// ───────── kits nuevos ─────────
function renderCustom() {
  const box = $('kinst'); box.innerHTML = '';
  customKits.forEach((k, i) => { const d = document.createElement('div'); d.className = 'iss' + (k.err ? ' error' : ' ok'); d.textContent = `${k.name}${k.err ? ' — error: ' + k.err : ''}  `; const b = document.createElement('button'); b.className = 'btn'; b.textContent = 'quitar'; b.onclick = () => { customKits.splice(i, 1); store.set('sk_kits', JSON.stringify(customKits)); $('kmsg').textContent = 'Quitado (recarga la página para que desaparezca del catálogo).'; renderCustom(); }; d.appendChild(b); box.appendChild(d); });
}
$('bKit').onclick = () => {
  const code = $('kcode').value; if (!code.trim()) return;
  const before = new Set(Object.values(REG).flatMap((c) => Object.keys(c)).map(String));
  const err = installKit(code); if (err) { $('kmsg').innerHTML = ''; $('kmsg').append(Object.assign(document.createElement('div'), { className: 'iss error', textContent: 'Error en el kit: ' + err })); return; }
  const names = [...code.matchAll(/register\(\s*['"](\w+)['"]\s*,\s*['"](\w+)['"]/g)].map((m) => `${m[1]}.${m[2]}`);
  names.forEach((n) => { const i = customKits.findIndex((k) => k.name === n); const rec = { name: n, code }; if (i >= 0) customKits[i] = rec; else customKits.push(rec); });
  store.set('sk_kits', JSON.stringify(customKits)); $('kmsg').innerHTML = ''; $('kmsg').append(Object.assign(document.createElement('div'), { className: 'iss ok', textContent: `✔ Instalado: ${names.join(', ') || '(sin register detectado)'}` }));
  $('kcode').value = ''; renderCustom(); renderKits(); renderGallery(); compile();
};
$('bKitDl').onclick = () => download('kits_custom.js', "// Kits creados con IA. Pega este contenido en el Studio (pestaña Kits nuevos) o conviértelo a módulo.\n" + [...new Set(customKits.map((k) => k.code))].join('\n\n'), 'text/javascript');

// ───────── exportar vídeo (tiempo real, 1080×1920, con audio) ─────────
let recorder = null, chunks = [], prevSize = null;
$('bExport').onclick = () => {
  if (exporting) return finishExport(true);
  if (!window.MediaRecorder) return alert('Este navegador no soporta MediaRecorder. Usa Chrome o Edge.');
  pause(); ensureAudio();
  prevSize = [eng.W, eng.Ht]; eng.setSize(1080, 1920);
  const mime = ['video/mp4;codecs=avc1.640028,mp4a.40.2', 'video/mp4', 'video/webm;codecs=vp9,opus', 'video/webm;codecs=vp8,opus', 'video/webm'].find((m) => MediaRecorder.isTypeSupported(m));
  const stream = cv.captureStream(30);
  recDest.stream.getAudioTracks().forEach((tr) => stream.addTrack(tr));
  recorder = new MediaRecorder(stream, { mimeType: mime, videoBitsPerSecond: 14e6, audioBitsPerSecond: 192e3 });
  chunks = []; recorder.ondataavailable = (e) => { if (e.data.size) chunks.push(e.data); };
  recorder.onstop = () => { const ext = recorder.mimeType.includes('mp4') ? 'mp4' : 'webm'; download(`animacion.${ext}`, new Blob(chunks, { type: recorder.mimeType }), recorder.mimeType); eng.setSize(...prevSize); exporting = false; $('bExport').textContent = '⏺ Exportar vídeo'; $('msg').textContent = ext === 'webm' ? 'Exportado en WebM. Para TikTok conviértelo a MP4 (HandBrake o ffmpeg -i animacion.webm -c:v libx264 -pix_fmt yuv420p out.mp4).' : 'Exportado MP4.'; };
  exporting = true; $('bExport').textContent = '⏹ Detener'; $('msg').textContent = 'Grabando en tiempo real… no cambies de pestaña.';
  t = 0; recorder.start(250); play();
};
function finishExport(abort) { if (!exporting) return; pause(); setTimeout(() => recorder.stop(), 350); }

// ───────── arranque ─────────
reinstallKits();
const savedTr = store.get('sk_tr'); if (savedTr) { try { words = parseTranscript(savedTr); rawTr = savedTr; } catch (_) { /* ignora */ } }
$('ta').value = store.get('sk_scene');
$('sRes').value = '540';
compile();
if (!$('ta').value) $('msg').textContent = 'Carga una escena .json y tu transcript.json (o pulsa «Cargar ejemplo»).';
window.sk = { eng, compile, REG, seek, get time() { return t; }, get playing() { return playing; }, get prevEng() { return prevEng; } };
