// The parts, places and goals. Start here to add something.
// kind: top (one, on the roof), body (stacked), side (a pair on a body part). Weights are for the whole pair.
// thrust + ve: an engine. fuel: a tank. Side parts with both are boosters: they burn their own corn and fall off when it is gone.
// tap: waits for its own button. fan: pushes without corn, in air only. sun: grows corn while the engines rest.
// build: a room. In space it joins the space station, on the ground it joins the base. garden: gives visitors corn.
// split: the rocket comes apart here. auto: all by itself when the corn is gone. kick: how hard it throws the top part.
export const COOP = { id: 'coop', name: 'Coop', h: 3, r: 1.5, dry: 1 };
export const PARTS = {
  chute: { kind: 'top', name: 'Quilt', say: 'Floats you down', h: 1.3, r: .9, dry: .1 },
  hat: { kind: 'top', name: 'Party hat', say: 'Fancy!', h: 2.1, r: .8, dry: .05 },
  can: { kind: 'body', name: 'Corn can', say: 'Corn to burn', h: 2.6, r: 1.45, dry: .15, fuel: 1.45 },
  silo: { kind: 'body', name: 'Silo', say: 'Lots of corn', h: 5.6, r: 1.6, dry: .4, fuel: 4.4 },
  pop: { kind: 'body', name: 'Popper', say: 'Small engine', h: 1.9, r: 1.3, dry: .4, thrust: 48, ve: 240 },
  mega: { kind: 'body', name: 'Mega Popper', say: 'The biggest engine of all', h: 3.8, r: 2.5, dry: 2.2, thrust: 620, ve: 215 },
  chili: { kind: 'body', name: 'Chili Pot', say: 'A tiny push that lasts and lasts. Best in space', h: 1.7, r: 1.25, dry: .25, thrust: 24, ve: 620 },
  fan: { kind: 'body', name: 'Barn Fan', say: 'Needs no corn! Only works in air', h: 1.6, r: 1.8, dry: .5, fan: 78 },
  bigpop: { kind: 'body', name: 'Big Popper', say: 'Huge engine', h: 2.7, r: 1.9, dry: 1, thrust: 190, ve: 225 },
  ring: { kind: 'body', name: 'Spring', say: 'Pops off empty parts', h: .8, r: 1.5, dry: .1, split: true, kick: 2.5 },
  boing: { kind: 'body', name: 'Big Boing', say: 'Throws the top part way up', h: 1.7, r: 1.55, dry: .2, split: true, kick: 26 },
  rooster: { kind: 'body', name: 'Rooster Ring', say: 'Pops off empty parts all by itself', h: 1, r: 1.55, dry: .15, split: true, auto: true, kick: 4 },
  tower: { kind: 'body', name: 'Corn Tower', say: 'So much corn', h: 8.8, r: 2.15, dry: .9, fuel: 11.5 },
  cow: { kind: 'body', name: 'Cow', say: 'Does nothing. Moo.', h: 2.7, r: 1.5, dry: 1.2 },
  room: { kind: 'body', name: 'Coop Room', say: 'Leave it in space or on a moon, and somebody moves in', h: 3.4, r: 1.6, dry: .8, build: true },
  garden: { kind: 'body', name: 'Greenhouse', say: 'Grows corn for every rocket that visits', h: 3.4, r: 1.8, dry: .7, build: true, garden: true },
  lookout: { kind: 'body', name: 'Lookout', say: 'A tower with a light on top', h: 5.4, r: 1.4, dry: .6, build: true },
  dance: { kind: 'body', name: 'Dance Hall', say: 'Party time!', h: 3.2, r: 1.8, dry: .7, build: true },
  fins: { kind: 'side', name: 'Feathers', say: 'Turn faster', dry: .1 },
  cobs: { kind: 'side', name: 'Cobs', say: 'Big push at the start', dry: .3, fuel: 3, thrust: 95, ve: 150 },
  bigcobs: { kind: 'side', name: 'Giant Cobs', say: 'A giant push, then they fall off', dry: .8, fuel: 8, thrust: 270, ve: 165 },
  fizz: { kind: 'side', name: 'Soda Shakers', say: 'Tap the soda button for a big whoosh', dry: .15, fuel: 1.8, thrust: 190, ve: 125, tap: true },
  sidepops: { kind: 'side', name: 'Side Poppers', say: 'Two more engines', dry: .5, thrust: 80, ve: 240 },
  sacks: { kind: 'side', name: 'Corn Sacks', say: 'Extra corn. They fall off when empty', dry: .15, fuel: 2.8 },
  sunflower: { kind: 'side', name: 'Sunflowers', say: 'Grow new corn while you rest', dry: .1, sun: .06 },
  legs: { kind: 'side', name: 'Chicken legs', say: 'Softer landings', dry: .15 },
  balloons: { kind: 'side', name: 'Balloons', say: 'Lift you in the air', dry: .02, lift: 9 },
};
export const START = ['chute', 'can', 'pop', 'fins'], MAX_STACK = 20;
export const engine = id => PARTS[id].kind === 'body' && !!(PARTS[id].thrust || PARTS[id].fan), split = id => !!PARTS[id].split, booster = id => PARTS[id].kind === 'side' && !!(PARTS[id].thrust && PARTS[id].fuel);
// The shelves in the barn. icon: the part shown on the tab.
export const TABS = [
  { id: 'push', name: 'Push', icon: 'pop', parts: ['pop', 'bigpop', 'mega', 'sidepops', 'chili', 'fan'] },
  { id: 'corn', name: 'Corn', icon: 'can', parts: ['can', 'silo', 'tower', 'sunflower'] },
  { id: 'drop', name: 'Pop off', icon: 'cobs', parts: ['cobs', 'bigcobs', 'fizz', 'sacks', 'ring', 'boing', 'rooster'] },
  { id: 'home', name: 'Homes', icon: 'room', parts: ['room', 'garden', 'lookout', 'dance'] },
  { id: 'more', name: 'More', icon: 'chute', parts: ['chute', 'fins', 'legs', 'balloons', 'cow', 'hat'] },
];

// Everything flies in one flat plane, so left and right are enough to steer. Moons go round the same way as the rocket (clockwise).
export const HOME = { id: 'home', name: 'Home', r: 2400, gm: 9 * 2400 ** 2, air: 360, park: 470, soi: Infinity };
const moon = (id, name, r, g, d, phase, park) => { const gm = g * r * r; return { id, name, r, gm, d, phase, park, air: 0, w: -Math.sqrt(HOME.gm / d ** 3), soi: d * (gm / HOME.gm) ** .4 }; };
export const MOON = moon('moon', 'Moon', 600, 2.5, 13000, 1.1, 130), PUMPKIN = moon('pumpkin', 'Pumpkin', 800, 3, 27000, 2.6, 180);
export const BODIES = [HOME, MOON, PUMPKIN];

// Each goal paints one egg in the carton. go: where the worm leads. gifts: the parts it unlocks. kit: a rocket that can do it.
const K = (top, ...items) => ({ top, items: items.map(i => { const [id, side] = i.split('+'); return { id, side: side || null }; }) });
export const GOALS = [
  { id: 'hop', name: 'Fly!', say: 'Hold GO and fly!', go: 'up', gifts: ['cobs', 'fizz'], kit: K('chute', 'can+fins', 'pop') },
  { id: 'space', name: 'Touch space', say: 'Fly up to the stars!', go: 'up', gifts: ['cow', 'sidepops'], kit: K('chute', 'can', 'can+cobs', 'pop') },
  { id: 'safe', name: 'Land softly', say: 'Go up high, then float home on your quilt.', go: 'safe', gifts: ['silo', 'fan'], kit: K('chute', 'can', 'can+fins', 'pop') },
  { id: 'cow', name: 'Cow in space', say: 'Take a cow to space!', go: 'up', gifts: ['ring', 'boing'], kit: K('chute', 'cow', 'can', 'can+cobs', 'pop') },
  { id: 'orbit', name: 'Around the world', say: 'Go all the way around the world!', go: 'orbit', gifts: ['bigpop', 'sacks', 'room'], kit: K('chute', 'can', 'pop+fins', 'ring', 'silo+cobs', 'pop') },
  { id: 'boom', name: 'Big boom', say: 'Crash as hard as you can!', go: 'boom', gifts: ['balloons', 'rooster'], kit: K(null, 'can', 'can+cobs', 'pop') },
  { id: 'overmoon', name: 'Cow over the moon', say: 'Fly a cow past the moon!', go: 'moon', gifts: ['legs', 'chili'], kit: K('chute', 'cow', 'can', 'pop', 'ring', 'silo', 'silo+cobs', 'bigpop') },
  { id: 'moon', name: 'Land on the moon', say: 'Land on the moon!', go: 'moon', gifts: ['hat', 'tower', 'garden'], kit: K('chute', 'can', 'can+legs', 'pop', 'ring', 'silo', 'silo+cobs', 'bigpop') },
  { id: 'walk', name: 'Moon corn', say: 'Hop out on the moon and eat 5 moon corns!', go: 'moon', gifts: ['mega'], kit: K('chute', 'can', 'can+legs', 'pop', 'ring', 'silo', 'silo+cobs', 'bigpop') },
  { id: 'return', name: 'Home from the moon', say: 'Fly home from the moon!', go: 'home', gifts: ['bigcobs', 'lookout'], kit: K('chute', 'can', 'can+legs', 'pop', 'ring', 'silo', 'silo+cobs', 'bigpop') },
  { id: 'pumpkin', name: 'Giant pumpkin', say: 'Land on the giant pumpkin!', go: 'pumpkin', gifts: ['sunflower'], kit: K('chute', 'can', 'can+legs', 'pop', 'ring', 'silo', 'silo+cobs', 'bigpop') },
  { id: 'hatch', name: 'Knock knock', say: 'Something is knocking inside the moon. Land there and sit on it!', go: 'moon', last: true, gifts: ['dance'], kit: K('chute', 'can', 'can+legs', 'pop', 'ring', 'silo', 'silo+cobs', 'bigpop') },
];

// Free play: every part is open and there are no eggs to win. go: 'none' means the worm stays home.
export const PLACES = [
  { go: 'none', name: 'Just fly', say: 'Fly anywhere you like!' }, { go: 'orbit', name: 'Around the world', say: 'Let’s go around the world!' },
  { go: 'moon', name: 'The Moon', say: 'To the moon!' }, { go: 'pumpkin', name: 'Giant pumpkin', say: 'To the giant pumpkin!' }, { go: 'home', name: 'Home', say: 'Let’s go home!' },
];
// Rockets the light bulb builds in free play. Each shows off some parts.
export const IDEAS = [
  { name: 'Fan Jumper', say: 'Fans need no corn. Save it for up high!', kit: K('chute', 'can+fins', 'pop', 'rooster', 'fan') },
  { name: 'Soda Rocket', say: 'Tap the soda button for a whoosh!', kit: K('chute', 'can+fins', 'can+fizz', 'can+cobs', 'pop') },
  { name: 'The Cannonball', say: 'Tap Pop on the ground. Boing!', kit: K('chute', 'can+fins', 'pop', 'boing', 'cow') },
  { name: 'Rooster Express', say: 'Hold GO. The rooster does the rest!', kit: K('chute', 'can', 'pop+fins', 'rooster', 'silo+cobs', 'pop') },
  { name: 'Chili Moonship', say: 'The chili pot sips corn all the way to the moon.', kit: K('chute', 'can+legs', 'chili', 'rooster', 'silo+sacks', 'silo+cobs', 'bigpop') },
  { name: 'Station Builder', go: 'orbit', say: 'Go around the world, then tap Build!', kit: K('chute', 'room', 'garden', 'can', 'pop', 'rooster', 'silo+sacks', 'silo+cobs', 'bigpop') },
  { name: 'Moon Base Builder', go: 'moon', say: 'Land on the moon, then tap Build!', kit: K('chute', 'room', 'garden', 'can', 'can+legs', 'pop', 'rooster', 'silo', 'bigpop', 'rooster', 'tower+bigcobs', 'mega') },
  { name: 'Popcorn Giant', say: 'The biggest engine and giant cobs!', kit: K('chute', 'can+legs', 'can', 'pop', 'rooster', 'silo+sunflower', 'bigpop', 'rooster', 'tower+bigcobs', 'tower+bigcobs', 'mega') },
];

// Space stations and bases. One of each per planet, up to MAX_ROOMS rooms. gap: how far away the rocket parks.
export const MAX_ROOMS = 16, ROOM = 7;
