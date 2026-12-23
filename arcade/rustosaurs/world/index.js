// The list of everything in the world. To add a place, write a file in places/ and add it here.
import crash from './places/crash-island.js';
export const PLACES = [crash];
export { MODELS } from './models.js'; export { THINGS, LAND } from './things.js'; export { CREATURES, RESPAWN } from './creatures.js';
export { BONKERS, HATS } from './gear.js'; export { BUILDINGS } from './buildings.js';
// Who can play. Looks are only starting points: each hero can change skin, hair and suit in the bag.
const kids = globalThis.KIDS || ['Player 1', 'Player 2'];
export const HEROES = [
  { id: 'one', name: kids[0], suit: 4, hair: 0, skin: 1 },
  { id: 'two', name: kids[1], suit: 0, hair: 1, skin: 1 },
  { id: 'guest', name: 'Guest', suit: 6, hair: 2, skin: 2 },
];
export const SUITS = [['#e8412f', '#ffd23b'], ['#ff8a1f', '#2a2638'], ['#ffc62b', '#d8451f'], ['#4fb53a', '#fff1dc'], ['#1fa7b8', '#ffb727'], ['#2f62e0', '#ffd23b'], ['#8a4fe0', '#6fe8b0'], ['#ff79b8', '#ffffff'], ['#f4efe6', '#ff6a2b'], ['#2f2b3d', '#5ff0c8']];
export const HAIRS = ['#5a3520', '#8a5a2c', '#2a1d1a', '#e0b252', '#c8552b', '#8b8f9c', '#3f8cff', '#59c94a'];
export const SKINS = ['#ffdcc0', '#f0b98d', '#d2925f', '#a5673f', '#6e4329', '#7ed05a'];
// A fresh, empty island: this is what the rocket finds.
export function emptyIsland(id, t, size = 30) {
  const land = [], stuff = [], c = size / 2 - .5;
  for (let y = 0; y < size; y++) { let l = ''; for (let x = 0; x < size; x++) { const d = Math.hypot(x - c, (y - c) * 1.1) + Math.sin(x * .9 + y * .4) * .6; l += d < 5.6 ? 'g' : d < 8 ? 's' : '.'; } land.push(l); stuff.push(' '.repeat(size)); }
  const m = Math.floor(c); stuff[m] = stuff[m].slice(0, m) + '@' + stuff[m].slice(m + 1); stuff[m] = stuff[m].slice(0, m + 3) + 'R' + stuff[m].slice(m + 4);
  return { id, t, land, stuff, cast: {}, sky: '#bfe9f2', sea: ['#19b5bd', '#0b5f9a'], spots: { '@': { start: true }, R: { rocket: true } }, mine: true };
}
export { MADE } from './made.js';
