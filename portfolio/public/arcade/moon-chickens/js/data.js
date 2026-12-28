// The parts, places and goals. Start here to add something.
// kind: top (one, on the roof), body (stacked), side (a pair on a body part). Weights are for the whole pair.
export const COOP = { id: 'coop', name: 'Coop', h: 3, r: 1.5, dry: 1 };
export const PARTS = {
  chute: { kind: 'top', name: 'Quilt', say: 'Floats you down', h: 1.3, r: .9, dry: .1 },
  hat: { kind: 'top', name: 'Party hat', say: 'Fancy!', h: 2.1, r: .8, dry: .05 },
  can: { kind: 'body', name: 'Corn can', say: 'Corn to burn', h: 2.6, r: 1.45, dry: .15, fuel: 1.45 },
  silo: { kind: 'body', name: 'Silo', say: 'Lots of corn', h: 5.6, r: 1.6, dry: .4, fuel: 4.4 },
  pop: { kind: 'body', name: 'Popper', say: 'Small engine', h: 1.9, r: 1.3, dry: .4, thrust: 48, ve: 240 },
  bigpop: { kind: 'body', name: 'Big Popper', say: 'Huge engine', h: 2.7, r: 1.9, dry: 1, thrust: 190, ve: 225 },
  ring: { kind: 'body', name: 'Spring', say: 'Pops off empty parts', h: .8, r: 1.5, dry: .1 },
  cow: { kind: 'body', name: 'Cow', say: 'Does nothing. Moo.', h: 2.7, r: 1.5, dry: 1.2 },
  fins: { kind: 'side', name: 'Feathers', say: 'Turn faster', dry: .1 },
  cobs: { kind: 'side', name: 'Cobs', say: 'Big push at the start', dry: .3, fuel: 3, thrust: 95, ve: 150 },
  legs: { kind: 'side', name: 'Chicken legs', say: 'Softer landings', dry: .15 },
  balloons: { kind: 'side', name: 'Balloons', say: 'Lift you in the air', dry: .02, lift: 9 },
};
export const START = ['chute', 'can', 'pop', 'fins'], MAX_STACK = 14;

// Everything flies in one flat plane, so left and right are enough to steer. Moons go round the same way as the rocket (clockwise).
export const HOME = { id: 'home', name: 'Home', r: 2400, gm: 9 * 2400 ** 2, air: 360, park: 470, soi: Infinity };
const moon = (id, name, r, g, d, phase, park) => { const gm = g * r * r; return { id, name, r, gm, d, phase, park, air: 0, w: -Math.sqrt(HOME.gm / d ** 3), soi: d * (gm / HOME.gm) ** .4 }; };
export const MOON = moon('moon', 'Moon', 600, 2.5, 13000, 1.1, 130), PUMPKIN = moon('pumpkin', 'Pumpkin', 800, 3, 27000, 2.6, 180);
export const BODIES = [HOME, MOON, PUMPKIN];

// Each goal paints one egg in the carton. go: where the worm leads. gift: the part it unlocks. kit: a rocket that can do it.
const K = (top, ...items) => ({ top, items: items.map(i => { const [id, side] = i.split('+'); return { id, side: side || null }; }) });
export const GOALS = [
  { id: 'hop', name: 'Fly!', say: 'Hold GO and fly!', go: 'up', gift: 'cobs', kit: K('chute', 'can+fins', 'pop') },
  { id: 'space', name: 'Touch space', say: 'Fly up to the stars!', go: 'up', gift: 'cow', kit: K('chute', 'can', 'can+cobs', 'pop') },
  { id: 'safe', name: 'Land softly', say: 'Go up high, then float home on your quilt.', go: 'safe', gift: 'silo', kit: K('chute', 'can', 'can+fins', 'pop') },
  { id: 'cow', name: 'Cow in space', say: 'Take a cow to space!', go: 'up', gift: 'ring', kit: K('chute', 'cow', 'can', 'can+cobs', 'pop') },
  { id: 'orbit', name: 'Around the world', say: 'Go all the way around the world!', go: 'orbit', gift: 'bigpop', kit: K('chute', 'can', 'pop+fins', 'ring', 'silo+cobs', 'pop') },
  { id: 'boom', name: 'Big boom', say: 'Crash as hard as you can!', go: 'boom', gift: 'balloons', kit: K(null, 'can', 'can+cobs', 'pop') },
  { id: 'overmoon', name: 'Cow over the moon', say: 'Fly a cow past the moon!', go: 'moon', gift: 'legs', kit: K('chute', 'cow', 'can', 'pop', 'ring', 'silo', 'silo+cobs', 'bigpop') },
  { id: 'moon', name: 'Land on the moon', say: 'Land on the moon!', go: 'moon', gift: 'hat', kit: K('chute', 'can', 'can+legs', 'pop', 'ring', 'silo', 'silo+cobs', 'bigpop') },
  { id: 'walk', name: 'Moon corn', say: 'Hop out on the moon and eat 5 moon corns!', go: 'moon', kit: K('chute', 'can', 'can+legs', 'pop', 'ring', 'silo', 'silo+cobs', 'bigpop') },
  { id: 'return', name: 'Home from the moon', say: 'Fly home from the moon!', go: 'home', kit: K('chute', 'can', 'can+legs', 'pop', 'ring', 'silo', 'silo+cobs', 'bigpop') },
  { id: 'pumpkin', name: 'Giant pumpkin', say: 'Land on the giant pumpkin!', go: 'pumpkin', kit: K('chute', 'can', 'can+legs', 'pop', 'ring', 'silo', 'silo+cobs', 'bigpop') },
  { id: 'hatch', name: 'Knock knock', say: 'Something is knocking inside the moon. Land there and sit on it!', go: 'moon', last: true, kit: K('chute', 'can', 'can+legs', 'pop', 'ring', 'silo', 'silo+cobs', 'bigpop') },
];
