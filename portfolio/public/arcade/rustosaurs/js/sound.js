// All sound is made here from scratch: no audio files.
let ac, out, musicGain, on = true, music = true, timer, step = 0, tune = 0;
try { const s = JSON.parse(localStorage.getItem('rusto-sound') || '{}'); on = s.on ?? true; } catch {}
export const soundOn = () => on;
export function toggle() { on = !on; try { localStorage.setItem('rusto-sound', JSON.stringify({ on })); } catch {} if (out) out.gain.value = on ? .55 : 0; if (!on) try { speechSynthesis.cancel(); } catch {} return on; }
export function wake() {
  if (!ac) { try { ac = new (self.AudioContext || self.webkitAudioContext)(); } catch { return; } out = ac.createGain(); out.gain.value = on ? .55 : 0; const c = ac.createDynamicsCompressor(); out.connect(c).connect(ac.destination); musicGain = ac.createGain(); musicGain.gain.value = .3; musicGain.connect(out); timer = setInterval(beat, 60); }
  if (ac.state !== 'running') ac.resume?.();
}
function tone(f, t, d, type = 'sine', v = .3, to = f, dest = out) { const o = ac.createOscillator(), g = ac.createGain(); o.type = type; o.frequency.setValueAtTime(f, t); if (to !== f) o.frequency.exponentialRampToValueAtTime(Math.max(20, to), t + d); g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(v, t + .006); g.gain.exponentialRampToValueAtTime(.0008, t + d); o.connect(g).connect(dest); o.start(t); o.stop(t + d + .02); }
let nb; function noise(t, d, v = .3, f = 1200, q = 1, type = 'bandpass') { if (!nb) { nb = ac.createBuffer(1, ac.sampleRate, ac.sampleRate); const a = nb.getChannelData(0); for (let i = 0; i < a.length; i++) a[i] = Math.random() * 2 - 1; } const s = ac.createBufferSource(), g = ac.createGain(), b = ac.createBiquadFilter(); s.buffer = nb; s.loop = true; b.type = type; b.frequency.value = f; b.Q.value = q; g.gain.setValueAtTime(v, t); g.gain.exponentialRampToValueAtTime(.0008, t + d); s.connect(b).connect(g).connect(out); s.start(t, Math.random()); s.stop(t + d); }
const FX = {
  swing: t => noise(t, .13, .16, 1900, .7), bonk: t => { tone(330 + Math.random() * 80, t, .16, 'square', .16, 110); tone(900, t, .05, 'triangle', .3, 300); noise(t, .07, .3, 700); },
  clonk: t => { tone(1400, t, .14, 'square', .07, 1300); tone(2100, t, .1, 'sine', .12); }, smash: t => { noise(t, .28, .42, 900, .5); tone(170, t, .2, 'triangle', .4, 50); },
  bolt: t => { const n = 880 * 2 ** ([0, 2, 4, 7, 9][Math.floor(Math.random() * 5)] / 12); tone(n, t, .13, 'triangle', .16); tone(n * 2, t + .03, .12, 'sine', .08); }, pay: (t, p = 0) => tone(420 * 2 ** (p / 12), t, .1, 'triangle', .2),
  jump: t => tone(260, t, .2, 'triangle', .24, 620), boing: t => { tone(180, t, .4, 'triangle', .35, 900); tone(360, t + .02, .3, 'sine', .15, 1500); }, land: t => noise(t, .08, .14, 300, .7), splash: t => { noise(t, .5, .4, 1500, .4); tone(500, t, .25, 'sine', .2, 120); },
  hurt: t => { tone(300, t, .25, 'sawtooth', .16, 120); }, heart: t => [0, 4, 7].forEach((n, i) => tone(660 * 2 ** (n / 12), t + i * .06, .2, 'sine', .2)),
  level: t => [0, 4, 7, 12, 16, 19].forEach((n, i) => { tone(392 * 2 ** (n / 12), t + i * .08, .4, 'triangle', .22); tone(196 * 2 ** (n / 12), t + i * .08, .3, 'square', .05); }),
  build: t => { for (let i = 0; i < 6; i++) { noise(t + i * .12, .06, .35, 500 + i * 160, 1); tone(150 + i * 45, t + i * .12, .1, 'square', .1); } }, tada: t => [0, 0, 0, 7, 4, 7, 12].forEach((n, i) => tone(392 * 2 ** (n / 12), t + [0, .1, .2, .3, .5, .6, .75][i], i > 5 ? .8 : .18, 'square', .09)),
  roar: t => { tone(140, t, .9, 'sawtooth', .34, 48); tone(95, t, .95, 'square', .2, 40); noise(t, .8, .38, 340, .6); }, stomp: t => { tone(95, t, .45, 'sine', .8, 28); noise(t, .3, .4, 180, .6); }, zap: t => tone(1300, t, .22, 'sawtooth', .1, 220), slash: t => tone(700, t, .25, 'sawtooth', .09, 1900),
  squeak: t => { tone(700, t, .09, 'square', .14, 1500); tone(1500, t + .09, .14, 'square', .12, 600); }, growl: t => { tone(120, t, .3, 'sawtooth', .16, 80); noise(t, .25, .12, 300); }, happy: t => [0, 5, 9, 12].forEach((n, i) => tone(523 * 2 ** (n / 12), t + i * .07, .16, 'triangle', .22)),
  honk: t => [0, .28, .56].forEach(d => { tone(233, t + d, .22, 'sawtooth', .22, 220); tone(294, t + d, .22, 'square', .12, 280); }), toot: t => [0, .3].forEach((d, i) => { tone(520, t + d, i ? .5 : .2, 'square', .09); tone(660, t + d, i ? .5 : .2, 'square', .08); }), chug: t => noise(t, .1, .2, 500, .6),
  flush: t => { noise(t, 1.3, .4, 900, .5); tone(420, t, 1.1, 'sine', .15, 70); }, poot: t => { tone(150, t, .5, 'sawtooth', .22, 60); noise(t, .4, .12, 160); }, note: (t, n = 0) => { tone(262 * 2 ** (n / 12), t, .7, 'triangle', .32); tone(524 * 2 ** (n / 12), t, .4, 'sine', .12); }, bark: t => [0, .16].forEach(d => { tone(420, t + d, .09, 'square', .14, 220); noise(t + d, .05, .15, 900); }), chat: (t, p = 1) => tone(260 * p * (.85 + Math.random() * .4), t, .05, 'triangle', .1),
  place: t => { tone(520, t, .07, 'square', .1, 640); }, erase: t => tone(400, t, .1, 'square', .09, 180), tap: t => tone(740, t, .06, 'triangle', .16), rocket: t => { noise(t, 3.6, .6, 240, .4, 'lowpass'); tone(60, t, 3.4, 'sawtooth', .22, 190); }, beep: t => [0, 1, 2].forEach(i => tone(700 + Math.random() * 700, t + i * .07, .06, 'square', .05)),
};
export function play(n, a) { if (!ac || !on || ac.state !== 'running') return; try { FX[n]?.(ac.currentTime + .005, a); } catch {} }
// a gentle looping tune, different for each mood
// one for each kind of place: 0 island, 1 boss, 2 mossy hollow, 3 harbor, 4 at home
const TUNES = [{ b: 118, r: 196, bass: [0, 0, 5, 5, 9, 9, 7, 7], mel: '0.4.7.9.7.4.2...0.4.7.c.9.7.4...5.9.c.e.c.9.7...7.b.e.b.7.4.2...' }, { b: 138, r: 165, bass: [0, 0, 0, 3, 5, 5, 3, -2], mel: '0..3..0.7..5..3.0..3..0.a..7..5.0..3..7.c..a..7.5..3..0.3..0....' },
  { b: 98, r: 175, bass: [0, 0, 9, 9, 5, 5, 7, 7], mel: '0...4.7.c...b.7.9...7.4.2.......5...9.c.e...c.9.7.b.a.7.4.......' }, { b: 108, r: 147, bass: [0, 7, 5, 7, 3, 3, 5, 7], mel: '7.7.c...b.7.5.7.3...0...3.5.7...7.7.c...e.f.e.c.a...7...5.7.0...' }, { b: 88, r: 196, bass: [0, 5, 0, 7, 9, 5, 7, 0], mel: 'c...7...9.7.4...5...9...7.......c...e...c.9.7...5.4.2...0.......' }];
export const mood = i => { tune = i; };
let next = 0;
function beat() {
  if (!ac || ac.state !== 'running' || !on || !music) return; const m = TUNES[tune] || TUNES[0], q = 60 / m.b / 2; if (next < ac.currentTime) next = ac.currentTime + .05;
  while (next < ac.currentTime + .2) { const i = step % 64, c = m.mel[i]; if (c && c !== '.') tone(m.r * 2 * 2 ** (parseInt(c, 36) / 12), next, .34, 'triangle', .3, undefined, musicGain); if (i % 4 === 0) tone(m.r / 2 * 2 ** (m.bass[(i >> 3) % 8] / 12), next, .3, 'sine', .6, undefined, musicGain); if (i % 4 === 2) tone(m.r * 2 ** ((m.bass[(i >> 3) % 8] + 7) / 12), next, .12, 'triangle', .12, undefined, musicGain); step++; next += q; }
}
// Beep reads everything out loud, because the players may not want to read.
export function speak(text, { pitch = 1.5, rate = 1, quiet } = {}) { if (!quiet) play('beep'); if (!on) return; try { speechSynthesis.cancel(); const u = new SpeechSynthesisUtterance(text); u.pitch = Math.max(.1, Math.min(2, pitch)); u.rate = rate; u.volume = 1; u.lang = 'en-US'; speechSynthesis.speak(u); } catch {} }
