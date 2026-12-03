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
function reinstallKits() { customKits.forEach((k) => { const err = installKit(k.code); if (err) k.err = err; }); renderCustom(); renderKits(); }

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
$('tabs').onclick = (e) => { const b = e.target.closest('button'); if (!b) return; document.querySelectorAll('#tabs button,.panel').forEach((x) => x.classList.remove('on')); b.classList.add('on'); $(b.dataset.p).classList.add('on'); if (b.dataset.p === 'pKits') renderKits(); };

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
  $('kcode').value = ''; renderCustom(); renderKits(); compile();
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
window.sk = { eng, compile, REG };
