// Small synthesised sounds, so there are no audio files to load.
let ctx
export function wake() { try { ctx ??= new (window.AudioContext || window.webkitAudioContext)(); ctx.resume() } catch {} }
function tone(f0, f1, len, type = 'sine', vol = 0.12, at = 0) {
  const t = ctx.currentTime + at, o = ctx.createOscillator(), g = ctx.createGain()
  o.type = type; o.frequency.setValueAtTime(f0, t); o.frequency.exponentialRampToValueAtTime(f1, t + len)
  g.gain.setValueAtTime(vol, t); g.gain.exponentialRampToValueAtTime(0.001, t + len)
  o.connect(g).connect(ctx.destination); o.start(t); o.stop(t + len)
}
const sounds = {
  hop: () => tone(260, 420, 0.09, 'sine', 0.07),
  star: () => [660, 880, 1320].forEach((f, i) => tone(f, f, 0.18, 'triangle', 0.12, i * 0.07)),
  roar: () => tone(190, 70, 0.4, 'sawtooth', 0.09),
  grab: () => tone(420, 620, 0.08, 'triangle', 0.09),
  place: () => tone(210, 120, 0.09, 'square', 0.07),
  throw: () => tone(300, 900, 0.22, 'sine', 0.08),
  party: () => [523, 659, 784, 1047, 784, 1047].forEach((f, i) => tone(f, f, 0.24, 'triangle', 0.13, i * 0.13)),
}
export function sound(name) { if (ctx?.state === 'running') sounds[name]() }
