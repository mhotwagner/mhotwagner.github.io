// Everything you would change to add to the world lives in this file: parts, creatures, places, bots, bosses, goals.

const COLORS = [0xe5264f, 0xff8a1f, 0xffd12e, 0x4ccf5b, 0x2b9bf0, 0xffffff, 0x66758a, 0xb5562b, 0x34204a, 0xffb400, 0xff6fae, 0x8b5cf6];
const COLOR_NAMES = ['Red', 'Orange', 'Yellow', 'Green', 'Blue', 'White'];

// need: how many nuts you must have picked up in total before the part is yours
const PARTS = {
  Brick: {mass: .8, icon: [0, 1, 0]}, Leg: {mass: .3, icon: [0, -1, 0]}, Wheel: {mass: .4, icon: [1, 0, 0]}, Rocket: {mass: .3, icon: [0, -1, 0]},
  Spring: {mass: .3, icon: [0, 1, 0]}, Wing: {mass: .15, icon: [1, 0, 0]}, Eye: {mass: .1, icon: [0, 0, 1]}, Jaws: {mass: .3, icon: [0, 0, 1]},
  Hammer: {mass: .5, icon: [0, 1, 0], need: 15, says: 'Bonks things. Smashes walls.'},
  Prop: {mass: .3, icon: [0, 1, 0], need: 40, says: 'Pulls you where it points. Put it on top to fly.'},
  Cannon: {mass: .5, icon: [0, 0, 1], need: 75, says: 'Shoots. It kicks back, too!'},
  Honker: {mass: .3, icon: [0, 0, 1], need: 115, says: 'HOOONK! Knocks everybody over.'},
  Drill: {mass: .4, icon: [0, 0, 1], need: 160, says: 'Chews through anything it touches.'},
  Magnet: {mass: .4, icon: [0, 0, 1], need: 210, says: 'Nuts fly to you from far away.'},
  Laser: {mass: .3, icon: [0, 0, 1], need: 270, says: 'Zaps the closest baddie.'},
  Shield: {mass: .3, icon: [0, 1, 0], need: 340, says: 'A bubble that stops a hit.'}
};

/* A creature is a list of items: [part, x, y, z, nx, ny, nz, color]. x y z is the cell it fills. n points out from what it sits on. */
const box = (x0, x1, y0, y1, z0, z1, c) => { const o = []; for (let y = y0; y <= y1; y++) for (let x = x0; x <= x1; x++) for (let z = z0; z <= z1; z++) o.push(['Brick', x, y, z, 0, 1, 0, c]); return o; };
const both = (p, x, y, z, c = 0) => [[p, x, y, z, 1, 0, 0, c], [p, -x, y, z, -1, 0, 0, c]];
const tidy = list => { const m = new Map(); for (const i of list) m.set(i[1] + ',' + i[2] + ',' + i[3], i); return [...m.values()].sort((a, b) => (Math.abs(a[1]) + Math.abs(a[2]) + Math.abs(a[3])) - (Math.abs(b[1]) + Math.abs(b[2]) + Math.abs(b[3]))); };

const STARTERS = [
  tidy([...box(0, 0, 0, 0, -1, 0, 3), ['Brick', 0, 1, 0, 0, 1, 0, 3], ['Brick', 0, 1, 1, 0, 0, 1, 3], ['Brick', 0, 2, 1, 0, 1, 0, 3], ['Brick', 0, 0, -2, 0, 0, -1, 2], ['Jaws', 0, 1, 2, 0, 0, 1, 0], ...both('Eye', 1, 2, 1), ...both('Leg', 1, 0, 0, 1), ['Rocket', 0, 0, -3, 0, 0, -1, 0], ['Rocket', 0, -1, -1, 0, -1, 0, 0], ['Rocket', 0, -1, 0, 0, -1, 0, 0]]),
  tidy([...box(0, 0, 0, 0, -1, 1, 4), ['Brick', 0, 1, 0, 0, 1, 0, 5], ...both('Wheel', 1, 0, 1), ...both('Wheel', 1, 0, -1), ['Eye', 0, 1, 1, 0, 0, 1, 0], ['Rocket', 0, 0, -2, 0, 0, -1, 0]]),
  tidy([['Brick', 0, 0, 0, 0, 1, 0, 2], ['Brick', 0, 1, 0, 0, 1, 0, 1], ['Spring', 0, -1, 0, 0, -1, 0, 0], ['Eye', 0, 1, 1, 0, 0, 1, 0], ...both('Wing', 1, 1, 0, 4)])
];

const BLUEPRINTS = {
  rusty: tidy([['Brick', 0, 0, 0, 0, 1, 0, 7], ['Brick', 0, 1, 0, 0, 1, 0, 6], ['Eye', 0, 1, 1, 0, 0, 1, 0], ...both('Wheel', 1, 0, 0), ['Jaws', 0, 0, 1, 0, 0, 1, 1]]),
  spitter: tidy([['Brick', 0, 0, 0, 0, 1, 0, 8], ['Brick', 0, 1, 0, 0, 1, 0, 11], ['Cannon', 0, 1, 1, 0, 0, 1, 0], ...both('Eye', 1, 1, 0), ...both('Leg', 1, 0, 0, 1)]),
  snapper: tidy([['Brick', 0, 0, 0, 0, 1, 0, 3], ['Brick', 0, 0, -1, 0, 0, -1, 3], ['Brick', 0, 1, 0, 0, 1, 0, 3], ['Jaws', 0, 1, 1, 0, 0, 1, 10], ...both('Eye', 1, 1, 0), ...both('Leg', 1, 0, 0, 10), ...both('Leg', 1, 0, -1, 10)]),
  buzzer: tidy([['Brick', 0, 0, 0, 0, 1, 0, 2], ['Brick', 0, 0, -1, 0, 0, -1, 8], ['Prop', 0, 1, 0, 0, 1, 0, 0], ['Eye', 0, 0, 1, 0, 0, 1, 0], ...both('Wing', 1, 0, 0, 5)]),
  clank: tidy([...box(-1, 1, 0, 2, 0, 0, 6), ...box(-1, 1, 1, 2, -1, -1, 7), ['Brick', 0, 3, 0, 0, 1, 0, 9], ['Brick', 0, 4, 0, 0, 1, 0, 9], ['Eye', 0, 4, 1, 0, 0, 1, 0], ['Jaws', 0, 3, 1, 0, 0, 1, 0], ...both('Hammer', 2, 2, 0), ...both('Eye', 1, 4, 0), ['Leg', 1, -1, 0, 0, -1, 0, 1], ['Leg', -1, -1, 0, 0, -1, 0, 1], ['Rocket', 1, 1, -2, 0, 0, -1, 0], ['Rocket', -1, 1, -2, 0, 0, -1, 0], ['Drill', 0, 1, 1, 0, 0, 1, 0]]),
  chompa: tidy([...box(-1, 1, 0, 1, -1, 1, 11), ...box(0, 0, 1, 1, -4, -2, 11), ...box(0, 0, 2, 3, 1, 1, 11), ...box(-1, 1, 3, 4, 2, 2, 11), ['Jaws', 0, 3, 3, 0, 0, 1, 10], ['Jaws', 1, 3, 3, 0, 0, 1, 10], ['Jaws', -1, 3, 3, 0, 0, 1, 10], ...both('Eye', 2, 4, 2), ...both('Leg', 2, 0, 0, 10), ['Brick', 0, 2, 0, 0, 1, 0, 2], ['Brick', 0, 2, -1, 0, 1, 0, 2], ['Brick', 0, 5, 2, 0, 1, 0, 2]]),
  saucer: tidy([...box(-2, 2, 0, 0, -1, 1, 5), ...box(-1, 1, 0, 0, -2, 2, 4), ['Brick', 0, 1, 0, 0, 1, 0, 10], ['Eye', 0, 1, 1, 0, 0, 1, 0], ...both('Eye', 1, 1, 0), ...both('Cannon', 3, 0, 0), ['Cannon', 0, 0, 3, 0, 0, 1, 0], ['Prop', 0, 2, 0, 0, 1, 0, 0], ['Rocket', 0, -1, 0, 0, -1, 0, 0]]),
  titan: tidy([...box(-1, 1, 0, 3, -1, 0, 0), ...box(0, 0, 4, 5, 0, 0, 8), ['Laser', 0, 5, 1, 0, 0, 1, 0], ['Jaws', 0, 4, 1, 0, 0, 1, 9], ...both('Eye', 1, 5, 0), ...both('Brick', 2, 3, 0, 9), ...both('Hammer', 3, 3, 0), ['Cannon', 2, 3, 1, 0, 0, 1, 0], ['Cannon', -2, 3, 1, 0, 0, 1, 0], ['Leg', 1, -1, 0, 0, -1, 0, 9], ['Leg', -1, -1, 0, 0, -1, 0, 9], ['Rocket', 1, 2, -2, 0, 0, -1, 0], ['Rocket', -1, 2, -2, 0, 0, -1, 0], ['Shield', 0, 6, 0, 0, 1, 0, 0]])
};

/* Places. top and low are the sky, ground is the floor, tune is the music (semitones). */
const ZONES = {
  home: {name: 'Home', x: 0, z: 0, r: 40, top: 0x2c4fd0, low: 0xffb68e, ground: 0xf0784a, tune: [0, 7, 12, 7, 4, 7, 12, 16], root: 110},
  scrap: {name: 'The Scrapyard', x: 0, z: -98, r: 42, top: 0x3d2c63, low: 0xffa35c, ground: 0x9c7a6a, tune: [0, 0, 3, 0, 7, 0, 6, 3], root: 82},
  jungle: {name: 'Dino Jungle', x: -104, z: 0, r: 42, top: 0x137fb5, low: 0xd2f5b4, ground: 0x59b548, tune: [0, 5, 7, 12, 10, 7, 5, 3], root: 98},
  sky: {name: 'Sky Islands', x: 92, z: 0, r: 46, top: 0x3a55e8, low: 0xffd3f3, ground: 0x9fb6ff, tune: [0, 4, 11, 7, 12, 11, 7, 4], root: 131},
  titan: {name: 'Titan Flats', x: 0, z: 108, r: 46, top: 0x47102f, low: 0xffb347, ground: 0xc23f3f, tune: [0, 1, 0, 6, 0, 1, 7, 6], root: 73}
};
const HOOP = {x: 0, y: 9, z: -20};
const LAVA = [{x0: -60, x1: -48, z0: -11, z1: 11}];
const NEST = {x: -88, z: 14}, EGGS = [{x: -80, z: -24}, {x: -112, z: 27}, {x: -127, z: -20}];
const SKY = [[46, 3, 0, 11, 11], [58, 6.5, -9, 10, 10], [68, 10, 3, 10, 10], [79, 13.5, -9, 10, 10], [101, 17, 0, 32, 30]]; // x, height of the top, z, width, depth

const BOTS = {
  rusty: {hp: 3, speed: 4.6, nuts: 3, size: .9, hits: 'bump'},
  spitter: {hp: 4, speed: 1.6, nuts: 4, size: .95, hits: 'spit'},
  snapper: {hp: 5, speed: 6.4, nuts: 4, size: .85, hits: 'bump'},
  buzzer: {hp: 3, speed: 5.5, nuts: 4, size: .85, hits: 'spit', flies: 3}
};
const SPAWNS = [
  ['rusty', 20, -22], ['rusty', -19, -24], ['rusty', -27, 17], ['rusty', 25, 20], ['spitter', -4, -36],
  ['rusty', -16, -74], ['rusty', 16, -76], ['spitter', -26, -92], ['spitter', 26, -96], ['rusty', -20, -116], ['rusty', 21, -118], ['rusty', 4, -70],
  ['snapper', -78, 6], ['snapper', -84, -14], ['snapper', -98, 26], ['spitter', -106, -28], ['snapper', -120, 10], ['snapper', -92, -30],
  ['buzzer', 58, -9, 6.5], ['buzzer', 79, -9, 13.5], ['buzzer', 93, 10, 17], ['buzzer', 95, -10, 17], ['spitter', 109, 11, 17],
  ['rusty', -14, 78], ['rusty', 14, 78], ['spitter', -28, 100], ['spitter', 28, 100], ['rusty', -24, 126], ['rusty', 24, 126]
];
const BOSSES = {
  clank: {name: 'King Clank', x: 0, z: -106, hp: 75, size: 1.25, speed: 3.4, moves: ['stomp', 'charge', 'stomp'], gem: 0xff8a1f},
  chompa: {name: 'Queen Chompa', x: -116, z: -2, hp: 100, size: 1.25, speed: 5, near: 19, moves: ['charge', 'charge', 'stomp'], gem: 0x4ccf5b},
  saucer: {name: 'Buzz Saucer', x: 104, z: 0, y: 17, hp: 75, size: 1.2, speed: 5, flies: 5, moves: ['shoot', 'charge', 'rest'], gem: 0x2b9bf0},
  titan: {name: 'TITAN TIN', x: 0, z: 116, hp: 650, size: 3.4, speed: 5, moves: ['stomp', 'shoot', 'charge'], last: true}
};
// at says where the arrow points. tip shows when you get close.
const GOALS = [
  {id: 'bots', text: 'Smash 4 scrapbots', of: 4},
  {id: 'wall', text: 'Break the cracked wall', at: [0, -46], tip: 'Hit it FAST, or build a smasher!'},
  {id: 'clank', text: 'Beat King Clank', at: [0, -106], after: 'wall'},
  {id: 'lava', text: 'Get over the lava', at: [-52, 0], tip: 'Fly it, bounce it, or jump the ramp!'},
  {id: 'eggs', text: 'Bring 3 eggs to the nest', of: 3, after: 'lava'},
  {id: 'chompa', text: 'Beat Queen Chompa', at: [-116, -2], after: 'lava'},
  {id: 'sky', text: 'Climb the Sky Islands', at: [46, 0], tip: 'Springs, wings or rockets!'},
  {id: 'saucer', text: 'Beat Buzz Saucer', at: [104, 0], after: 'sky'},
  {id: 'titan', text: 'Go MEGA. Beat TITAN TIN!', at: [0, 116], gems: 3}
];
const FIND = {walk: 'It walks!', roll: 'It rolls!', hop: 'BOING!', fly: 'It FLIES!', hoop: 'Through the hoop!', smash: 'SMASH!', yum: 'Yum!', pals: 'Dino friends!', flip: 'Flip!', big: 'It’s HUGE!', bot: 'Bot bashed!', squish: 'SQUISH!', hot: 'HOT HOT HOT!', oops: 'All in bits!', team: 'Team up!', honk: 'HOOONK!', high: 'So high!', mega: 'MEGA!'};
const PLAYERS = [{name: KIDS[0], color: 0}, {name: KIDS[1], color: 4}, {name: 'Somebody else', color: 3}];
