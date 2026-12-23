// The shape of the world: one pure function gives the ground height anywhere. No rendering here, so tests can use it.
import { clamp, lerp, smooth, fbm, noise } from './util.js';

export const ISLES = {
  home:    { x: 0, z: 0, r: 340, name: 'Home Island' },
  volcano: { x: 60, z: -1250, r: 430, name: 'Mount Burp' },
  canyon:  { x: -1050, z: -380, r: 430, name: 'Zigzag Canyon' },
  dino:    { x: 1130, z: -580, r: 420, name: 'Stomp Island' },
  junk:    { x: 1010, z: 930, r: 350, name: 'Scrap Island' },
  frost:   { x: -820, z: 850, r: 400, name: 'Brrr Peaks' },
  bar:     { x: 500, z: 145, r: 400, name: 'Long Beach' },
};
export const RUNWAY = { y: 9, half: 150, w: 15 };
export const LAKE = { x: -90, z: 70, r: 75 };       // on Stomp Island, local coordinates
export const canyonX = z => 62 * Math.sin(z * .0125) + 18 * Math.sin(z * .031);
export const CRATER = { x: 60, z: -1250, r: 74, y: 118 };

const shapes = {
  home(x, z) {
    const away = smooth(45, 150, Math.abs(x + 10)), h = 9 + fbm(x * .012 + 3, z * .012) * 85 * away * smooth(330, 170, Math.hypot(x, z));
    return Math.abs(x) < 60 && Math.abs(z) < 190 ? lerp(9, h, away) : h;
  },
  volcano(x, z) {
    const r = Math.hypot(x, z), a = Math.atan2(z, x), ridge = 1 + .1 * Math.sin(a * 7 + r * .02) * smooth(60, 200, r);
    if (r < CRATER.r) return lerp(CRATER.y - 6, 214, smooth(38, CRATER.r, r));
    return 6 + 212 * Math.pow(clamp(1 - (r - CRATER.r) / 300), 1.55) * ridge + fbm(x * .03, z * .03) * 9;
  },
  canyon(x, z) {
    const wall = smooth(19, 36, Math.abs(x - canyonX(z)) + noise(x * .05, z * .05) * 5), r = Math.hypot(x, z);
    let h = (58 + fbm(x * .008, z * .008) * 75) * wall * smooth(385, 330, r);
    h = lerp(h, Math.round(h / 17) * 17, .72);
    return 4 + h;
  },
  dino(x, z) {
    let h = 7 + fbm(x * .011 + 20, z * .011) * 26 + 85 * smooth(230, 20, Math.hypot(x - 190, z + 190));
    return lerp(-9, h, smooth(LAKE.r * .7, LAKE.r * 1.35, Math.hypot(x - LAKE.x, z - LAKE.z)));
  },
  junk(x, z) { const n = fbm(x * .016 + 50, z * .016); return 8 + Math.max(0, n - .5) * 150 * smooth(70, 170, Math.hypot(x, z)); },
  frost(x, z) {
    const pk = (a, b, H, s) => H * Math.exp(-((x - a) ** 2 + (z - b) ** 2) / (s * s)), crag = .78 + .44 * Math.abs(fbm(x * .02, z * .02) * 2 - 1);
    return 8 + (pk(-60, -110, 255, 105) + pk(130, 40, 190, 85) + pk(-150, 130, 150, 80)) * crag + fbm(x * .02, z * .02) * 10;
  },
};
// A long, thin beach island with a gap (the inlet) in it, and a shallow lagoon on its near side.
export const BAR = { z0: -330, z1: 620, inlet: 225, gap: 34, x: z => 500 + 16 * Math.sin(z * .011) };
function bar(x, z) {
  if (x < 300 || x > 640 || z < BAR.z0 - 120 || z > BAR.z1 + 120) return -30;
  const ends = Math.min(smooth(BAR.z0 - 60, BAR.z0 + 40, z), smooth(BAR.z1 + 60, BAR.z1 - 40, z)), gap = smooth(BAR.gap * .7, BAR.gap * 1.5, Math.abs(z - BAR.inlet));
  const w = Math.abs(x - BAR.x(z)) + (fbm(x * .02, z * .02) - .5) * 26, lagoon = lerp(-30, -7, x < BAR.x(z) ? smooth(305, 385, x) : smooth(135, 62, w));
  const land = lerp(lagoon, 4 + fbm(x * .04, z * .04) * 5, smooth(56, 32, w) * gap);
  return lerp(-30, land, ends);
}
export function isleAt(x, z) {
  for (const k in shapes) { const i = ISLES[k]; if ((x - i.x) ** 2 + (z - i.z) ** 2 < (i.r * 1.3) ** 2) return k; }
  return null;
}
export const height = (x, z) => Math.max(land(x, z), bar(x, z));
function land(x, z) {
  const k = isleAt(x, z); if (!k) return -30;
  const i = ISLES[k], lx = x - i.x, lz = z - i.z;
  const d = Math.hypot(lx, lz) / i.r + (fbm(lx * 3 / i.r + 7, lz * 3 / i.r + i.x) - .5) * .34;
  if (d > 1.25) return -30;
  const shelf = -30 + 32 * smooth(1.25, .93, d), inland = shapes[k](lx, lz);
  return lerp(shelf, inland, smooth(.98, .8, d));
}
export function normal(x, z, out) { const e = 3; return out.set(height(x - e, z) - height(x + e, z), 2 * e, height(x, z - e) - height(x, z + e)).normalize(); }
