// All sound is made on the spot: no audio files.
import { clamp, pick } from './util.js';
let ac, out, music, nz, eng, wind;
export const audio = { on: true, voice: true, mood: 'calm' };
export function start() {
  if (ac) { ac.resume(); return; }
  try { ac = new (window.AudioContext || window.webkitAudioContext)(); } catch { return; }
  const c = ac.createDynamicsCompressor(); c.connect(ac.destination); out = ac.createGain(); out.gain.value = audio.on ? .8 : 0; out.connect(c); music = ac.createGain(); music.gain.value = .2; music.connect(out);
  nz = ac.createBuffer(1, ac.sampleRate, ac.sampleRate); const d = nz.getChannelData(0); for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
  const g = ac.createGain(), f = ac.createBiquadFilter(), a = ac.createOscillator(), b = ac.createOscillator(); g.gain.value = 0; f.type = 'lowpass'; f.frequency.value = 500; a.type = 'sawtooth'; b.type = 'square'; a.connect(f); b.connect(f); f.connect(g); g.connect(out); a.start(); b.start(); eng = { g, f, a, b };
  const w = ac.createBufferSource(), wf = ac.createBiquadFilter(), wg = ac.createGain(); w.buffer = nz; w.loop = true; wf.type = 'bandpass'; wf.frequency.value = 700; wf.Q.value = .6; wg.gain.value = 0; w.connect(wf); wf.connect(wg); wg.connect(out); w.start(); wind = { g: wg, f: wf };
}
export function setOn(v) { audio.on = v; if (out) out.gain.value = v ? .8 : 0; if (!v && window.speechSynthesis) speechSynthesis.cancel(); }
export function engine(speed, boost, kind, live) {
  if (!ac) return; const t = ac.currentTime, base = { prop: 46, jets: 70, rocket: 38 }[kind] || 46, f = base + speed * .55;
  eng.a.frequency.setTargetAtTime(f, t, .08); eng.b.frequency.setTargetAtTime(f * (kind === 'prop' ? .5 : 1.01), t, .08); eng.f.frequency.setTargetAtTime(260 + speed * 5 + (boost ? 900 : 0), t, .1);
  eng.g.gain.setTargetAtTime(live ? (boost ? .085 : .05) : 0, t, .15); wind.g.gain.setTargetAtTime(live ? clamp((speed - 40) / 160) * .12 + (boost ? .1 : 0) : 0, t, .15); wind.f.frequency.setTargetAtTime(400 + speed * 7, t, .1);
}
function tone(type, f0, f1, dur, vol = .2, at = 0, dest = out) {
  if (!ac) return; const t = ac.currentTime + at, o = ac.createOscillator(), g = ac.createGain(); o.type = type; o.frequency.setValueAtTime(f0, t); o.frequency.exponentialRampToValueAtTime(Math.max(20, f1), t + dur);
  g.gain.setValueAtTime(.0001, t); g.gain.exponentialRampToValueAtTime(vol, t + .008); g.gain.exponentialRampToValueAtTime(.0001, t + dur); o.connect(g); g.connect(dest); o.start(t); o.stop(t + dur + .02);
}
function hiss(f0, f1, dur, vol = .3, at = 0, type = 'lowpass', dest = out) {
  if (!ac) return; const t = ac.currentTime + at, s = ac.createBufferSource(), f = ac.createBiquadFilter(), g = ac.createGain(); s.buffer = nz; s.loop = true; f.type = type; f.frequency.setValueAtTime(f0, t); f.frequency.exponentialRampToValueAtTime(f1, t + dur);
  g.gain.setValueAtTime(vol, t); g.gain.exponentialRampToValueAtTime(.0001, t + dur); s.connect(f); f.connect(g); g.connect(dest); s.start(t, Math.random()); s.stop(t + dur + .02);
}
const N = m => 440 * 2 ** ((m - 69) / 12);
let nut = 0, nutT = 0;
export const sfx = {
  splat() { tone('sine', 520 + Math.random() * 120, 160, .1, .13); hiss(2400, 600, .06, .07); }, hotdog() { hiss(500, 3000, .3, .16, 0, 'bandpass'); tone('triangle', 200, 480, .22, .13); }, bubble() { tone('sine', 220, 720, .22, .2); },
  hit() { tone('square', 300, 120, .07, .08); tone('triangle', 900, 500, .05, .1); }, squelch() { hiss(900, 180, .16, .25); tone('sine', 260, 90, .14, .2); },
  boom(k = 1) { hiss(1600 * k, 60, .55 * k + .2, .55); tone('sine', 130, 34, .5 * k, .5); for (let i = 0; i < 4; i++) tone('triangle', pick([523, 659, 784, 988]), 200, .12, .07, .05 + i * .06); },
  pop() { tone('sine', 380, 1250, .07, .3); hiss(5000, 900, .07, .2); }, bolt() { const t = performance.now(); nut = t - nutT < 700 ? Math.min(nut + 1, 14) : 0; nutT = t; const f = N(72 + [0, 2, 4, 7, 9][nut % 5] + 12 * Math.floor(nut / 5)); tone('triangle', f, f, .14, .15); tone('sine', f * 2, f * 2, .1, .07, .03); },
  boing() { if (!ac) return; const t = ac.currentTime, o = ac.createOscillator(), l = ac.createOscillator(), lg = ac.createGain(), g = ac.createGain(); o.frequency.setValueAtTime(170, t); o.frequency.exponentialRampToValueAtTime(420, t + .4); l.frequency.value = 24; lg.gain.value = 70; l.connect(lg); lg.connect(o.frequency); g.gain.setValueAtTime(.3, t); g.gain.exponentialRampToValueAtTime(.001, t + .45); o.connect(g); g.connect(out); o.start(t); l.start(t); o.stop(t + .5); l.stop(t + .5); },
  splash() { hiss(3200, 400, .4, .35, 0, 'bandpass'); }, trick() { hiss(500, 3600, .4, .3, 0, 'bandpass'); }, ring(i = 0) { const f = N(67 + [0, 2, 4, 5, 7, 9, 11, 12, 14, 16, 17, 19][i % 12]); tone('triangle', f, f, .3, .22); tone('sine', f * 1.5, f * 1.5, .35, .12, .07); },
  win() { [60, 64, 67, 72, 76, 79, 84].forEach((n, i) => { tone('triangle', N(n), N(n), .45, .2, i * .09); tone('square', N(n - 12), N(n - 12), .3, .05, i * .09); }); hiss(6000, 3000, .8, .05, .5, 'highpass'); }, sticker() { [76, 81, 88].forEach((n, i) => tone('sine', N(n), N(n), .35, .18, i * .08)); },
  click() { tone('triangle', 600, 760, .06, .14); }, no() { tone('square', 200, 140, .16, .09); }, snap() { tone('square', 900, 300, .04, .16); tone('triangle', 240, 620, .12, .25, .04); hiss(3000, 1000, .05, .2); }, chirp() { for (let i = 0; i < 4; i++) { const f = 500 + Math.random() * 900; tone('square', f, f * (Math.random() < .5 ? 1.4 : .7), .07, .035, i * .08); } },
  roar() { if (!ac) return; tone('sawtooth', 190, 60, 1.1, .3); tone('sawtooth', 143, 48, 1.2, .25); hiss(900, 200, 1.1, .3); }, warn() { tone('sawtooth', 340, 620, .22, .1); tone('sawtooth', 340, 620, .22, .1, .26); }, kaboom() { this.boom(1.8); [0, .22, .42, .7].forEach(a => setTimeout(() => this.boom(1), a * 1000)); }, honk() { tone('sawtooth', 220, 215, .35, .2); tone('sawtooth', 277, 270, .35, .17); }, squeak() { tone('sine', 1400, 2300, .12, .12); tone('sine', 1700, 1200, .12, .1, .13); }, launch() { hiss(200, 1400, 1.4, .3); },
};
// little band
let next = 0, st = 0; const chords = { calm: [[60, 64, 67], [67, 71, 74], [69, 72, 76], [65, 69, 72]], fight: [[57, 60, 64], [53, 57, 60], [60, 64, 67], [55, 59, 62]], space: [[60, 67, 71], [57, 64, 67], [65, 72, 76], [62, 69, 72]], shop: [[60, 64, 69], [62, 65, 69], [59, 62, 67], [60, 64, 67]] };
export function tick() {
  if (!ac || !audio.on || ac.state !== 'running') return; const m = audio.mood, bpm = { calm: 104, fight: 138, space: 76, shop: 96 }[m], s = 60 / bpm / 4; if (next < ac.currentTime - .5) next = ac.currentTime + .05;
  while (next < ac.currentTime + .15) {
    const at = next - ac.currentTime, bar = Math.floor(st / 16) % 4, i = st % 16, c = chords[m][bar], p = [0, 1, 2, 1, 0, 2, 1, 2];
    if (i % (m === 'space' ? 4 : 2) === 0) { const n = c[p[(i / 2) % 8 | 0]] + (bar % 2 && i > 8 ? 12 : 0) + (m === 'space' ? 12 : 0); tone(m === 'space' ? 'sine' : 'triangle', N(n), N(n), m === 'space' ? 1.1 : .22, .3, at, music); }
    if ([0, 6, 8, 14].includes(i) && m !== 'space') tone('triangle', N(c[0] - 24), N(c[0] - 24), .24, .6, at, music); if (m === 'space' && i === 0) c.forEach(n => tone('sine', N(n - 12), N(n - 12), 3, .2, at, music));
    if (m === 'fight') { if (i % 8 === 0) tone('sine', 150, 45, .14, .9, at, music); if (i % 8 === 4) hiss(2600, 1200, .12, .5, at, 'bandpass', music); if (i % 2) hiss(8000, 7000, .03, .16, at, 'highpass', music); } else if (m !== 'space' && i % 4 === 2) hiss(8000, 7000, .04, .14, at, 'highpass', music);
    if (m === 'calm' && Math.floor(st / 64) % 2 && [0, 3, 6, 10, 12].includes(i)) { const n = c[[2, 1, 2, 0, 1][[0, 3, 6, 10, 12].indexOf(i)]] + 12; tone('square', N(n), N(n), .2, .09, at, music); }
    st++; next += s;
  }
}
export function say(text) {
  if (!audio.on || !audio.voice || !window.speechSynthesis) return;
  try { speechSynthesis.cancel(); const u = new SpeechSynthesisUtterance(text), v = speechSynthesis.getVoices().filter(v => /^en/i.test(v.lang)); u.voice = v.find(v => /Samantha|Daniel|Google US/i.test(v.name)) || v[0] || null; u.pitch = 1.35; u.rate = 1.04; u.volume = .9; speechSynthesis.speak(u); } catch { /* no voice on this device */ }
}
