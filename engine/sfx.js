// sfx.js — efectos de sonido sintetizados (cero archivos). play(ctx, dest, name, when, vol)

export const SFX_NAMES = ['pop', 'whoosh', 'ding', 'boom', 'buzz', 'cash', 'click', 'tada', 'sad', 'zap', 'knock', 'tick', 'alarm', 'swipe', 'laugh', 'bell'];

function noiseBuf(ctx, dur) {
  const b = ctx.createBuffer(1, Math.max(1, Math.floor(ctx.sampleRate * dur)), ctx.sampleRate);
  const d = b.getChannelData(0);
  for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
  return b;
}

export function playSfx(ctx, dest, name, when, vol = 0.8) {
  const t = when;
  const g = ctx.createGain();
  g.connect(dest);
  const env = (a, peak, dec, end) => {
    g.gain.setValueAtTime(0.0001, t);
    g.gain.exponentialRampToValueAtTime(Math.max(0.0002, peak * vol), t + a);
    g.gain.exponentialRampToValueAtTime(0.0001, t + a + dec);
    return end ?? a + dec + 0.05;
  };
  const osc = (type, f0, f1, dur, node = g) => {
    const o = ctx.createOscillator();
    o.type = type;
    o.frequency.setValueAtTime(f0, t);
    if (f1) o.frequency.exponentialRampToValueAtTime(f1, t + dur);
    o.connect(node); o.start(t); o.stop(t + dur + 0.1);
    return o;
  };
  const noise = (dur, type, f0, f1, q = 1) => {
    const s = ctx.createBufferSource(); s.buffer = noiseBuf(ctx, dur);
    const f = ctx.createBiquadFilter(); f.type = type; f.Q.value = q;
    f.frequency.setValueAtTime(f0, t);
    if (f1) f.frequency.exponentialRampToValueAtTime(f1, t + dur);
    s.connect(f); f.connect(g); s.start(t); s.stop(t + dur + 0.05);
  };
  switch (name) {
    case 'pop': env(0.005, 0.9, 0.12); osc('sine', 520, 140, 0.12); break;
    case 'whoosh': env(0.18, 0.7, 0.35); noise(0.55, 'bandpass', 400, 3200, 1.2); break;
    case 'swipe': env(0.05, 0.6, 0.2); noise(0.3, 'bandpass', 3000, 500, 1.5); break;
    case 'ding': env(0.003, 0.7, 0.9); osc('sine', 1318, 0, 1); osc('sine', 2637, 0, 0.6); break;
    case 'bell': env(0.003, 0.6, 1.4); osc('sine', 880, 0, 1.5); osc('sine', 1760, 0, 1); osc('sine', 2490, 0, 0.7); break;
    case 'boom': env(0.004, 1, 0.9); osc('sine', 140, 30, 0.9); noise(0.5, 'lowpass', 900, 80); break;
    case 'knock': env(0.002, 1, 0.12); osc('triangle', 220, 90, 0.1); noise(0.08, 'lowpass', 1500, 300); break;
    case 'buzz': env(0.01, 0.6, 0.45); osc('sawtooth', 110, 0, 0.5); osc('square', 113, 0, 0.5); break;
    case 'alarm': { env(0.01, 0.5, 0.9); const o = osc('square', 880, 0, 0.9); for (let i = 1; i < 6; i++) o.frequency.setValueAtTime(i % 2 ? 660 : 880, t + i * 0.15); } break;
    case 'cash': env(0.002, 0.7, 0.5); osc('sine', 1568, 0, 0.1); { const o = ctx.createOscillator(); o.type = 'sine'; o.frequency.value = 2093; o.connect(g); o.start(t + 0.09); o.stop(t + 0.6); } break;
    case 'click': env(0.001, 0.8, 0.03); osc('square', 1800, 900, 0.03); break;
    case 'tick': env(0.001, 0.5, 0.04); osc('triangle', 1200, 600, 0.04); break;
    case 'tada': env(0.01, 0.6, 1); [523, 659, 784, 1047].forEach((f, i) => { const o = ctx.createOscillator(); o.type = 'triangle'; o.frequency.value = f; o.connect(g); o.start(t + i * 0.07); o.stop(t + 1.2); }); break;
    case 'sad': env(0.02, 0.6, 1.1); { const o = osc('sawtooth', 392, 0, 1.1); o.frequency.setValueAtTime(392, t); o.frequency.linearRampToValueAtTime(370, t + 0.35); o.frequency.setValueAtTime(349, t + 0.4); o.frequency.linearRampToValueAtTime(311, t + 0.8); o.frequency.linearRampToValueAtTime(277, t + 1.1); } break;
    case 'zap': env(0.003, 0.7, 0.25); osc('sawtooth', 1800, 90, 0.25); break;
    case 'laugh': env(0.01, 0.5, 0.9); for (let i = 0; i < 5; i++) { const o = ctx.createOscillator(); o.type = 'sawtooth'; o.frequency.setValueAtTime(260 - i * 8, t + i * 0.15); o.frequency.exponentialRampToValueAtTime(190, t + i * 0.15 + 0.1); o.connect(g); o.start(t + i * 0.15); o.stop(t + i * 0.15 + 0.12); } break;
    default: env(0.003, 0.6, 0.15); osc('sine', 800, 400, 0.15);
  }
}
