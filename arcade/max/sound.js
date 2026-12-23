// Everything is synthesised, so there is nothing to download.
const Sound = (() => {
  let ac, out, on = true;
  const AC = window.AudioContext || window.webkitAudioContext;
  const wake = () => {
    if (!AC) return;
    if (!ac) { ac = new AC(); out = ac.createGain(); out.gain.value = .5; const k = ac.createDynamicsCompressor(); out.connect(k); k.connect(ac.destination); }
    if (ac.state !== 'running') ac.resume().catch(() => {});
  };
  const tone = (f, to, len, type = 'sine', vol = .3, at = 0) => {
    if (!ac || !on) return;
    const t = ac.currentTime + at, o = ac.createOscillator(), g = ac.createGain();
    o.type = type; o.frequency.setValueAtTime(f, t); o.frequency.exponentialRampToValueAtTime(Math.max(20, to), t + len);
    g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(vol, t + .012); g.gain.exponentialRampToValueAtTime(.0008, t + len);
    o.connect(g); g.connect(out); o.start(t); o.stop(t + len + .03);
  };
  const air = (len, from, to, vol = .3, at = 0) => {
    if (!ac || !on) return;
    const t = ac.currentTime + at, n = ac.createBufferSource(), b = ac.createBuffer(1, Math.ceil(ac.sampleRate * len), ac.sampleRate), d = b.getChannelData(0), f = ac.createBiquadFilter(), g = ac.createGain();
    for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
    n.buffer = b; f.type = 'bandpass'; f.Q.value = .8; f.frequency.setValueAtTime(from, t); f.frequency.exponentialRampToValueAtTime(to, t + len);
    g.gain.setValueAtTime(vol, t); g.gain.exponentialRampToValueAtTime(.001, t + len);
    n.connect(f); f.connect(g); g.connect(out); n.start(t);
  };
  const scale = [262, 294, 330, 392, 440, 523, 587, 659, 784, 880];
  return {
    wake,
    toggle() { on = !on; if (!on && window.speechSynthesis) speechSynthesis.cancel(); return on; },
    munch(i) { const f = scale[Math.min(i, 9)]; air(.07, 1800, 700, .35); tone(f, f * 1.02, .22, 'triangle', .34, .03); tone(f * 2, f * 2, .12, 'sine', .12, .05); },
    full() { [523, 659, 784, 1047].forEach((f, i) => tone(f, f, .25, 'triangle', .28, i * .08)); },
    boing() { tone(160, 520, .16, 'square', .1); tone(520, 180, .3, 'sine', .3, .12); },
    bump() { tone(190, 90, .14, 'sine', .3); },
    step(size, foot) { if (size < 2) tone(700 - size * 150 + foot * 60, 420, .04, 'sine', .07); else { const f = 150 - size * 20; tone(f, 28, .16 + size * .045, 'sine', .16 + size * .075); if (size > 2) air(.12, 300, 90, .05 * size); } },
    grow(size) { tone(90, 900, 1.15, 'sawtooth', .1); tone(130, 1300, 1.15, 'triangle', .22); air(1.2, 300, 5000, .22); tone(130, 26, 1.1, 'sine', .75, 1.1); air(.7, 900, 60, .55, 1.1); [262, 330, 392, 523, 659].forEach((f, i) => tone(f * (1 + size * .06), f * (1 + size * .06), 1, 'triangle', .15, 1.2 + i * .05)); },
    toot() { [[330, 0], [330, .22]].forEach(([f, t]) => { tone(f, f, t ? .5 : .16, 'square', .09, t); tone(f * 1.26, f * 1.26, t ? .5 : .16, 'square', .07, t); }); },
    shrink() { tone(1100, 110, .8, 'triangle', .25); air(.7, 4000, 300, .2); },
    puff() { air(.5, 1400, 260, .7); tone(500, 170, .25, 'sine', .15, .08); },
    pop() { air(.35, 2600, 300, .3); tone(420, 60, .3, 'sine', .3); [0, 1, 2].forEach(i => tone(1200 + Math.random() * 1400, 700, .22, 'sine', .06, .1 + i * .06)); },
    grab() { tone(300, 760, .12, 'triangle', .3); },
    toss() { air(.25, 700, 2600, .3); tone(500, 240, .18, 'sine', .18); },
    land(big) { tone(big ? 120 : 260, 40, big ? .4 : .14, 'sine', big ? .7 : .3); air(.12, 700, 120, .25); },
    hit() { air(.16, 2600, 300, .6); tone(240, 60, .22, 'square', .2); tone(900, 1500, .1, 'triangle', .2, .03); },
    warn() { [0, .14].forEach(t => tone(720, 720, .09, 'square', .07, t)); },
    ouch() { tone(520, 130, .35, 'triangle', .35); },
    cant() { tone(150, 120, .3, 'sawtooth', .12); tone(140, 110, .3, 'sawtooth', .1, .22); },
    win() { [392, 523, 659, 784, 1047, 1319].forEach((f, i) => tone(f, f, .5, 'triangle', .3, i * .09)); },
    wish() { [659, 831, 988, 1319, 1661].forEach((f, i) => { tone(f, f, 1.1, 'sine', .22, i * .13); tone(f / 2, f / 2, 1.1, 'triangle', .14, i * .13); }); },
    power(i) { [() => tone(500, 1200, .5, 'sine', .3), () => air(.3, 800, 4000, .5), () => { tone(170, 60, .9, 'sawtooth', .4); air(.9, 500, 90, .7); }, () => { tone(900, 90, .5, 'square', .2); air(.4, 400, 1500, .4); }, () => { air(.9, 500, 3000, .7); tone(300, 90, .7, 'sine', .4); }, () => { for (let k = 0; k < 8; k++) tone(600 + k % 2 * 500, 800, .1, 'sine', .2, k * .08); }][i](); },
    song() { const q = .34, n = [[392, .75], [392, .25], [440, 1], [392, 1], [523, 1], [494, 2], [392, .75], [392, .25], [440, 1], [392, 1], [587, 1], [523, 2]]; let t = .3; n.forEach(([f, d]) => { tone(f, f, d * q + .35, 'triangle', .3, t); tone(f / 2, f / 2, d * q + .3, 'sine', .16, t); t += d * q * 1.25; }); },
    say(words) { if (!on || !window.speechSynthesis) return; try { speechSynthesis.cancel(); const u = new SpeechSynthesisUtterance(words); u.rate = .95; u.pitch = 1.35; speechSynthesis.speak(u); } catch (e) { /* no voice on this device */ } }
  };
})();
