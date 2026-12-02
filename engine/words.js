// words.js — transcripción palabra-a-palabra: parseo tolerante, frases, anclas de tiempo y guion compacto.

export const norm = (s) =>
  String(s).toLowerCase().normalize('NFD').replace(/\p{M}/gu, '').replace(/[^\p{L}\p{N}]/gu, '');

/** Repara JSON cortado (p.ej. array sin cerrar) y devuelve el valor parseado. */
export function repairJSON(text) {
  let s = String(text).replace(/^﻿/, '').trim();
  try { return JSON.parse(s); } catch (_) { /* sigue */ }
  if (s.startsWith('[')) {
    const cut = s.lastIndexOf('}');
    if (cut > 0) {
      try { return JSON.parse(s.slice(0, cut + 1).replace(/,\s*$/, '') + ']'); } catch (_) { /* sigue */ }
    }
  }
  throw new Error('transcript.json no es JSON válido ni reparable');
}

/** Acepta [{word,start,end}], {words:[...]}, {segments:[{words:[...]}]} → [{w,s,e,n,i,pause}] */
export function parseTranscript(input) {
  const raw = typeof input === 'string' ? repairJSON(input) : input;
  let arr = Array.isArray(raw) ? raw : raw?.words || (raw?.segments || []).flatMap((s) => s.words || []);
  const out = [];
  let prevEnd = 0;
  for (const x of arr) {
    const w = x.word ?? x.text ?? x.w;
    const s = Number(x.start ?? x.s);
    const e = Number(x.end ?? x.e);
    if (w == null || Number.isNaN(s) || Number.isNaN(e)) continue;
    const word = String(w).trim();
    if (!word) continue;
    out.push({ w: word, s, e, n: norm(word), i: out.length, pause: Math.max(0, x.pause_before ?? s - prevEnd) });
    prevEnd = e;
  }
  return out;
}

/** Frases: corte en . ? ! … o pausa larga. */
export function sentences(words, pauseCut = 0.45) {
  const res = [];
  let a = 0;
  for (let i = 0; i < words.length; i++) {
    const last = i === words.length - 1;
    const endP = /[.?!…]["')»]*$/.test(words[i].w);
    const gap = !last && words[i + 1].s - words[i].e >= pauseCut;
    if (last || endP || gap) {
      res.push({ i0: a, i1: i, s: words[a].s, e: words[i].e, text: words.slice(a, i + 1).map((x) => x.w).join(' ') });
      a = i + 1;
    }
  }
  return res;
}

/** Guion compacto para pegar a la IA (≈ 10× menos tokens que el JSON). */
export function compactScript(words) {
  if (!words.length) return '(sin guion)';
  const ss = sentences(words);
  const dur = words[words.length - 1].e;
  const f = (x) => x.toFixed(2);
  const lines = ss.map((s, k) => {
    const pause = s.i0 > 0 ? words[s.i0].s - words[s.i0 - 1].e : 0;
    return `s${k} w${s.i0}-${s.i1} ${f(s.s)}-${f(s.e)}${pause >= 0.3 ? ` (pausa ${pause.toFixed(1)}s antes)` : ''} | ${s.text}`;
  });
  return `GUION · ${f(dur)}s · ${words.length} palabras · ${ss.length} frases\n` + lines.join('\n');
}

const RX = /^(?:@(.+?)|w(\d+)|s(\d+))(#\d+)?(>)?([+-]\d*\.?\d+)?$/;

/**
 * Resuelve anclas a segundos.
 *  número | "3.2" | "@palabra" | "@palabra#2" (2ª aparición) | "@palabra>" (FIN de la palabra)
 *  "w12" (palabra nº12) | "s3" (frase 3) | sufijo +0.3 / -0.2 en segundos.
 * Devuelve {t} o {err}.
 */
export function makeResolver(words) {
  const ss = sentences(words);
  const index = new Map();
  words.forEach((w) => { if (!index.has(w.n)) index.set(w.n, []); index.get(w.n).push(w.i); });
  return function resolve(a) {
    if (typeof a === 'number') return Number.isFinite(a) ? { t: a } : { err: 'tiempo no numérico' };
    if (typeof a !== 'string') return { err: `tiempo inválido (${typeof a})` };
    if (/^-?\d+(\.\d+)?$/.test(a.trim())) return { t: parseFloat(a) };
    const m = a.trim().match(RX);
    if (!m) return { err: `ancla "${a}" no válida. Formatos: 3.2 | "@palabra" | "@palabra#2" | "@palabra>" | "w12" | "s3" (+/-seg)` };
    const [, word, wi, si, occ, endFlag, off] = m;
    let t;
    let warn;
    if (word !== undefined) {
      const list = index.get(norm(word));
      if (!list) return { err: `la palabra "${word}" no existe en el guion` };
      const k = occ ? parseInt(occ.slice(1), 10) - 1 : 0;
      if (k < 0 || k >= list.length) return { err: `"${word}" solo aparece ${list.length} vez/veces (pedido #${k + 1})` };
      if (!occ && list.length > 1) warn = `"@${word}" aparece ${list.length} veces; se usa la 1ª. Usa @${word}#1 para confirmar o #N para otra`;
      const w = words[list[k]];
      t = endFlag ? w.e : w.s;
    } else if (wi !== undefined) {
      const w = words[parseInt(wi, 10)];
      if (!w) return { err: `w${wi} fuera de rango (0-${words.length - 1})` };
      t = endFlag ? w.e : w.s;
    } else {
      const s = ss[parseInt(si, 10)];
      if (!s) return { err: `s${si} fuera de rango (0-${ss.length - 1})` };
      t = endFlag ? s.e : s.s;
    }
    if (off) t += parseFloat(off);
    return warn ? { t, warn } : { t };
  };
}
