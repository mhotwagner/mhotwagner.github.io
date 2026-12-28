// Small maths helpers and a seeded noise, so the valley is the same every time.
export const TAU = Math.PI * 2;
export const clamp = (v, a = 0, b = 1) => v < a ? a : v > b ? b : v;
export const lerp = (a, b, t) => a + (b - a) * t;
export const smooth = (a, b, v) => { const t = clamp((v - a) / (b - a)); return t * t * (3 - 2 * t); };
export const rnd = (a = 1, b) => b === undefined ? Math.random() * a : a + Math.random() * (b - a);
export const pick = a => a[Math.floor(Math.random() * a.length)];
export const ease = (rate, dt) => 1 - Math.exp(-rate * dt);              // how far to move toward a target this frame
export const wrap = a => Math.atan2(Math.sin(a), Math.cos(a));
export const turnTo = (a, b, k) => a + wrap(b - a) * k;
export const dist = (a, b) => Math.hypot(a.x - b.x, a.z - b.z);
export const elastic = t => t <= 0 ? 0 : t >= 1 ? 1 : 2 ** (-9 * t) * Math.sin((t * 9 - .75) * TAU / 3) + 1;

export function seeded(seed) { let s = seed >>> 0; return () => { s = s + 0x6D2B79F5 | 0; let t = Math.imul(s ^ s >>> 15, 1 | s); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; }; }
const hash = (x, y) => { let h = Math.imul(x, 374761393) + Math.imul(y, 668265263) | 0; h = Math.imul(h ^ h >>> 13, 1274126177); return ((h ^ h >>> 16) >>> 0) / 4294967295; };
export function noise(x, y) {
  const X = Math.floor(x), Y = Math.floor(y), a = x - X, b = y - Y, u = a * a * (3 - 2 * a), v = b * b * (3 - 2 * b);
  return lerp(lerp(hash(X, Y), hash(X + 1, Y), u), lerp(hash(X, Y + 1), hash(X + 1, Y + 1), u), v) * 2 - 1;
}
export const hills = (x, y, oct = 3) => { let s = 0, a = 1, n = 0; for (let i = 0; i < oct; i++) { s += noise(x + i * 31.7, y - i * 17.3) * a; n += a; a *= .5; x *= 2; y *= 2; } return s / n; };
// distance from a point to a bent line, and how far along it (0 to 1)
export function alongLine(pts, x, z) {
  let best = 1e9, at = 0, h = 0;
  for (let i = 0; i < pts.length - 1; i++) {
    const [ax, az, ah] = pts[i], [bx, bz, bh] = pts[i + 1], dx = bx - ax, dz = bz - az, t = clamp(((x - ax) * dx + (z - az) * dz) / (dx * dx + dz * dz)), d = Math.hypot(x - ax - dx * t, z - az - dz * t);
    if (d < best) { best = d; at = (i + t) / (pts.length - 1); h = lerp(ah ?? 0, bh ?? 0, t); }
  }
  return [best, at, h];
}
