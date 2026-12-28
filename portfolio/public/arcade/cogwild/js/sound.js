// All music and effects are made here from scratch. The only audio files are the recorded voices in voices/.
import { CAST, clipId } from '../voices/cast.js'; import { CLIPS } from '../voices/clips.js';
let ac, out, bus, timer, step = 0, next = 0, tune = 'valley', nb; const set = { on: true, voice: true, music: true };
try { Object.assign(set, JSON.parse(localStorage.getItem('cogwild-sound') || '{}')); } catch { /* use the usual settings */ }
const keep = () => { try { localStorage.setItem('cogwild-sound', JSON.stringify(set)); } catch { /* not saved */ } };
export const sound = k => set[k]; export function setSound(k, v) { set[k] = v; keep(); if (out) out.gain.value = set.on ? .5 : 0; if (bus) bus.gain.value = set.music ? .34 : 0; if (!set.on || !set.voice) hush(); }
export function wakeSound() {
  if (!ac) { try { ac = new (self.AudioContext || self.webkitAudioContext)(); } catch { return; } out = ac.createGain(); out.gain.value = set.on ? .5 : 0; const c = ac.createDynamicsCompressor(); out.connect(c).connect(ac.destination); bus = ac.createGain(); bus.gain.value = set.music ? .34 : 0; bus.connect(out); timer = setInterval(beat, 50); }
  if (ac.state !== 'running') ac.resume?.();
}
const st = n => 2 ** (n / 12);
function tone(f, t, d, type = 'sine', v = .3, to = f, dest = out) { const o = ac.createOscillator(), g = ac.createGain(); o.type = type; o.frequency.setValueAtTime(f, t); if (to !== f) o.frequency.exponentialRampToValueAtTime(Math.max(20, to), t + d); g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(v, t + .006); g.gain.exponentialRampToValueAtTime(.0008, t + d); o.connect(g).connect(dest); o.start(t); o.stop(t + d + .02); }
function noise(t, d, v = .3, f = 1200, q = 1, type = 'bandpass', dest = out) { if (!nb) { nb = ac.createBuffer(1, ac.sampleRate, ac.sampleRate); const a = nb.getChannelData(0); for (let i = 0; i < a.length; i++) a[i] = Math.random() * 2 - 1; } const s = ac.createBufferSource(), g = ac.createGain(), b = ac.createBiquadFilter(); s.buffer = nb; s.loop = true; b.type = type; b.frequency.value = f; b.Q.value = q; g.gain.setValueAtTime(v, t); g.gain.exponentialRampToValueAtTime(.0008, t + d); s.connect(b).connect(g).connect(dest); s.start(t, Math.random()); s.stop(t + d); }
const run = (t, ns, gap, d, type, v, base = 392) => ns.forEach((n, i) => tone(base * st(n), t + i * gap, d, type, v));
const FX = {
  tap: t => tone(660, t, .06, 'square', .08, 880), back: t => tone(660, t, .07, 'square', .07, 440), jump: t => tone(240, t, .18, 'triangle', .26, 560), boing: t => { tone(160, t, .42, 'triangle', .36, 980); tone(320, t + .02, .3, 'sine', .14, 1700); }, land: t => { noise(t, .09, .2, 300, .7); tone(120, t, .08, 'sine', .2, 60); },
  step: (t, p = 1) => { noise(t, .04, .07, 1800 * p, 2); tone(190 * p, t, .04, 'square', .035, 120); }, stomp: t => { tone(90, t, .4, 'sine', .8, 28); noise(t, .22, .4, 190, .6); }, swing: t => noise(t, .13, .16, 1900, .7), bonk: t => { tone(420 + Math.random() * 80, t, .18, 'square', .13, 130); tone(1500, t, .3, 'sine', .14, 1450); noise(t, .07, .35, 800); },
  clonk: t => { tone(1300, t, .2, 'square', .06, 1250); tone(1970, t, .22, 'sine', .12); }, crash: t => { noise(t, .32, .45, 900, .5); tone(170, t, .2, 'triangle', .4, 50); for (let i = 0; i < 4; i++) tone(900 + Math.random() * 1400, t + i * .04, .12, 'square', .04); }, scrap: (t, n = 0) => { const f = 740 * st([0, 2, 4, 7, 9][n % 5] + 12 * Math.floor(n / 5)); tone(f, t, .14, 'triangle', .15); tone(f * 2, t + .03, .12, 'sine', .07); },
  heart: t => run(t, [0, 4, 7], .06, .2, 'sine', .2, 660), hurt: t => { tone(300, t, .25, 'sawtooth', .16, 110); noise(t, .12, .2, 600); }, apart: t => { for (let i = 0; i < 7; i++) { tone(300 + Math.random() * 900, t + i * .07, .12, 'square', .07, 150); noise(t + i * .07, .05, .2, 1500); } }, fixed: t => run(t, [0, 5, 7, 12, 17], .06, .16, 'square', .08),
  fist: t => { noise(t, .3, .25, 700, .6); tone(200, t, .25, 'sawtooth', .12, 700); }, bubble: t => { tone(300, t, .14, 'sine', .28, 900); tone(500, t + .06, .12, 'sine', .14, 1300); }, pop: t => { tone(900, t, .07, 'sine', .3, 300); noise(t, .04, .2, 2600); }, drill: t => { tone(150, t, .12, 'sawtooth', .1, 190); noise(t, .1, .1, 2400, 3); }, magnet: t => { tone(110, t, .16, 'sawtooth', .07, 130); tone(220, t, .16, 'sine', .1, 260); },
  dash: t => { noise(t, .4, .4, 900, .4); tone(150, t, .35, 'sawtooth', .16, 900); }, jet: t => { noise(t, .14, .16, 420, .5); }, wind: t => noise(t, .5, .08, 700, 1.5), awake: t => { run(t, [0, 7, 12, 16], .055, .18, 'square', .07, 523); tone(1400, t, .1, 'sine', .1, 2200); }, yawn: t => { tone(330, t, .5, 'triangle', .18, 520); tone(520, t + .5, .8, 'triangle', .18, 180); }, throw: t => tone(500, t, .2, 'triangle', .13, 250), flop: t => { noise(t, .1, .22, 420, .8); tone(200, t, .1, 'sine', .2, 90); },
  good: t => run(t, [0, 4, 7, 12], .08, .2, 'triangle', .2, 523), part: t => { run(t, [0, 4, 7, 12, 16, 19, 24], .07, .4, 'triangle', .2); run(t, [-12, -8, -5, 0], .14, .4, 'square', .05); }, quest: t => [[0, 0], [0, .12], [0, .24], [5, .36], [9, .6], [7, .72], [12, .86]].forEach(([n, d]) => { tone(392 * st(n), t + d, d > .8 ? .9 : .2, 'square', .08); tone(196 * st(n), t + d, .3, 'triangle', .16); }), gear: t => { run(t, [0, 7, 12, 19, 24], .07, .5, 'sine', .16, 784); }, no: t => { tone(220, t, .12, 'square', .08, 180); tone(180, t + .13, .16, 'square', .08, 140); }, buy: t => { noise(t, .05, .3, 3000); run(t + .05, [12, 16, 19], .05, .2, 'square', .07); },
  place: t => { tone(180, t, .12, 'square', .14, 90); noise(t, .07, .3, 1200); tone(900, t + .04, .1, 'sine', .1); }, erase: t => tone(420, t, .14, 'square', .08, 160), whistle: t => { tone(900, t, .16, 'sine', .22, 1500); tone(1100, t + .2, .3, 'sine', .22, 1900); }, clank: t => { tone(210, t, .16, 'square', .13, 120); tone(1100, t, .12, 'sine', .08); noise(t, .06, .25, 500); }, cannon: t => { noise(t, .5, .6, 260, .5); tone(120, t, .4, 'sine', .7, 34); }, horn: t => { tone(233, t, .5, 'sawtooth', .16); tone(294, t, .5, 'sawtooth', .13); },
  bark: t => [0, .16].forEach(d => { tone(520, t + d, .09, 'square', .12, 260); noise(t + d, .05, .15, 900); }), quack: (t, p = 1) => { tone(520 * p, t, .11, 'sawtooth', .12, 330 * p); noise(t, .08, .08, 1300, 3); }, wind_up: (t, n = 0) => { for (let i = 0; i < 4; i++) noise(t + i * .05, .03, .3, 2000 + n * 200, 4); tone(240 * st(n * 2), t, .2, 'triangle', .16); }, alarm: t => { for (let i = 0; i < 16; i++) tone(i % 2 ? 1900 : 1500, t + i * .055, .06, 'square', .11); }, rumble: t => { tone(48, t, 2.2, 'sawtooth', .4, 32); noise(t, 2.2, .5, 110, .5, 'lowpass'); }, snore: t => { tone(62, t, 1.5, 'sawtooth', .26, 96); noise(t, 1.5, .24, 170, 2); tone(96, t + 1.7, 1.6, 'triangle', .22, 40); }, thump: t => { tone(64, t, .3, 'sine', 1, 34); tone(58, t + .26, .4, 'sine', .8, 30); }, splash: t => { noise(t, .4, .35, 1500, .4); tone(500, t, .22, 'sine', .16, 120); }, blorp: t => { tone(120, t, .3, 'sine', .5, 380); tone(200, t + .16, .2, 'sine', .3, 90); }, chat: (t, p = 1) => tone(300 * p * (.8 + Math.random() * .5), t, .05, 'square', .045), lullaby: t => run(t, [12, 9, 5, 9, 12, 9, 5], .22, .5, 'sine', .05, 523), beacon: t => { run(t, [0, 7, 12, 19], .1, .7, 'triangle', .2, 330); noise(t, .4, .2, 700); }, fan: t => noise(t, .4, .05, 500, 1),
};
const last = {}; export function play(n, a, gap = 0) { if (!ac || !set.on || ac.state !== 'running') return; const t = ac.currentTime; if (gap && t - (last[n] || 0) < gap) return; last[n] = t; try { FX[n]?.(t + .005, a); } catch { /* a missed sound is fine */ } }
// ------------------------------------------------------------------ music: drums, bass, chords and a tune for each part of the valley
const X = c => c === '.' ? null : parseInt(c, 36);
const TUNES = {
  valley: { b: 112, r: 196, ch: [[0, 4, 7], [9, 12, 16], [5, 9, 12], [7, 11, 14]], bass: '0..0.0.70..0.7.5', kick: 'x..x..x.x..x..x.', mel: '7.4.7.9.c...9.7.9.7.4.2.4.......5.5.9.c.b.9.7.5.7...b.9.7.4.2...' },
  town: { b: 104, r: 175, ch: [[0, 4, 7], [5, 9, 12], [2, 5, 9], [7, 11, 14]], bass: '0...7...0...7...', kick: 'x.......x.......', mel: 'c..b..9.7...4...9..7..5.4...5...5..4..2.9...5...b..9..7.b.d.b...' },
  red: { b: 120, r: 165, ch: [[0, 3, 7], [-2, 2, 5], [3, 7, 10], [5, 8, 12]], bass: '0.0...0.0.0..3.5', kick: 'x...x...x...x.x.', mel: '0.3.5...7.5.3...a.7.5...3.......7.a.c...a.7.5.3.5...8.7.5.3.0...' },
  violet: { b: 92, r: 156, ch: [[0, 3, 7], [8, 12, 15], [3, 7, 10], [-2, 2, 5]], bass: '0.....0...3.....', kick: 'x......x..x.....', mel: '7.......c...a...8...........7...3...7...a.......9...a...5.......' },
  heart: { b: 84, r: 131, ch: [[0, 3, 7], [0, 3, 8], [0, 5, 8], [-1, 2, 7]], bass: '0.......0.......', kick: 'x.x.....x.x.....', mel: '0.......7.......8.......7...3...5.......c.......b.......7.......' },
  boss: { b: 138, r: 147, ch: [[0, 3, 7], [0, 3, 7], [5, 8, 12], [7, 11, 14]], bass: '0.00.0.00.00.3.5', kick: 'x.x.x.x.x.x.x.xx', mel: '0.3.7...6.7.3...0.3.7...a.7.6...5.8.c...b.c.8...7.b.e...d.b.7...' },
};
export const mood = n => { if (TUNES[n]) tune = n; };
function beat() {
  if (!ac || ac.state !== 'running' || !set.on || !set.music) return; const m = TUNES[tune], q = 60 / m.b / 4 * 1.0; if (next < ac.currentTime) next = ac.currentTime + .05;
  while (next < ac.currentTime + .18) {
    const i = step % 16, bar = Math.floor(step / 16) % 4, ch = m.ch[bar], b = X(m.bass[i]), l = X(m.mel[(Math.floor(step / 16) % 4) * 16 + i]); const loop = Math.floor(step / 64) % 3;
    if (b !== null) tone(m.r / 2 * st(ch[0] + (b % 12)), next, .2, 'triangle', .5, undefined, bus); if (m.kick[i] === 'x') tone(120, next, .13, 'sine', .7, 42, bus); if (i % 8 === 4) noise(next, .1, .22, 1800, .8, 'bandpass', bus); if (i % 2 === 0) noise(next, .03, .06, 7000, 1, 'highpass', bus);
    if (i % 4 === 2) for (const n of ch) tone(m.r * st(n), next, .11, 'square', .045, undefined, bus); if (l !== null && loop < 2) { tone(m.r * 2 * st(l), next, .24, 'square', .075, undefined, bus); tone(m.r * 4 * st(l), next, .2, 'sine', .05, undefined, bus); } step++; next += q;
  }
}
// ------------------------------------------------------------------ reading out loud
// A line with a recording plays that. Any other line, or a recording that will not load, is read by the tablet.
// Only the last few stay in memory.
const clips = new Map(); let now = null;
export const recorded = Object.keys(CLIPS).length > 0;
// Recordings come back at different volumes, some with a pause in front. This finds where the talking starts and how much louder to play it.
function level(b) {
  const d = b.getChannelData(0), step = Math.round(b.sampleRate * .02); let peak = 0, sum = 0, n = 0, from = -1;
  for (let i = 0; i < d.length; i += step) { let e = 0, k = 0; for (; k < step && i + k < d.length; k++) { const x = d[i + k]; e += x * x; if (Math.abs(x) > peak) peak = Math.abs(x); } if (e / k > 1e-4) { sum += e; n += k; if (from < 0) from = i; } }
  return { b, from: Math.max(0, from / b.sampleRate - .06), gain: n ? Math.min(.17 / Math.sqrt(sum / n), 1.1 / peak, 6) : 1 };
}
const clip = id => { let c = clips.get(id); if (c) clips.delete(id); else c = fetch(new URL(`../voices/${id}.mp3`, import.meta.url)).then(r => { if (!r.ok) throw new Error(r.status); return r.arrayBuffer(); }).then(b => new Promise((ok, no) => ac.decodeAudioData(b, ok, no))).then(level).catch(e => { clips.delete(id); throw e; }); clips.set(id, c); if (clips.size > 16) clips.delete(clips.keys().next().value); return c; };
const duck = on => { if (bus && set.music) bus.gain.setTargetAtTime(on ? .1 : .34, ac.currentTime, .12); };
export const hush = () => { if (now) { now.over = true; try { now.src?.stop(); } catch { /* it had ended */ } now = null; duck(false); } try { speechSynthesis.cancel(); } catch { /* no voice here */ } };
function aloud(text, pitch, rate) { try { const u = new SpeechSynthesisUtterance(text.replace(/[*_]/g, '')); u.pitch = Math.max(.1, Math.min(2, pitch)); u.rate = rate; u.lang = 'en-US'; speechSynthesis.speak(u); } catch { /* no voice here */ } }
const blips = pitch => { for (let i = 0; i < 4; i++) setTimeout(() => play('chat', pitch), i * 70); };
// Gives back the recording that is playing, if there is one, so the talk box can wait for the end of it.
export function speak(text, { pitch = 1, rate = 1, who } = {}) {
  hush(); const id = who && clipId(who, text); if (!set.on || !set.voice || !ac || !CLIPS[id]) { blips(pitch); if (set.on && set.voice) aloud(text, pitch, rate); return null; }
  const me = now = { over: false, src: null }; duck(true);
  clip(id).then(({ b, from, gain }) => { if (me.over) return; const s = me.src = ac.createBufferSource(); s.buffer = b; s.playbackRate.value = CAST[who].pitch || 1; const g = ac.createGain(); g.gain.value = gain; s.connect(g).connect(out); s.onended = () => { if (me.over) return; me.over = true; if (now === me) { now = null; duck(false); } }; s.start(0, from); }, () => { if (me.over) return; me.over = true; now = null; duck(false); aloud(text, pitch, rate); });
  return me;
}
export function ready(who, lines) { if (ac && set.on && set.voice) for (const l of lines) { const id = clipId(who, l); if (CLIPS[id]) clip(id).catch(() => {}); } }
