// Scenery and objects. `key` is the letter that stands for it in a place's map.
//   solid  how tall it is to bump into (leave out to walk through)   breaks  can be bonked to bits
//   tough  how strong a bonker must be to break it                   drops   what falls out: bolts [min, max], heart chance
//   stays  once broken it never comes back                           bounce  launches whoever steps on it
//   build  shown in the island builder
export const THINGS = {
  palm:    { key: 'P', model: 'palm', solid: 9, spin: true, build: true },
  tree:    { key: 'T', model: 'tree', solid: 9, spin: true, build: true },
  pine:    { key: 'I', model: 'pine', solid: 9, spin: true, build: true },
  bush:    { key: 'b', model: 'bush', breaks: true, drops: { bolts: [0, 1], heart: .15 }, spin: true, build: true },
  weeds:   { key: 'w', model: 'weeds', breaks: true, drops: { bolts: [0, 1], heart: .08 }, spin: true, build: true },
  flowers: { key: 'f', model: 'flowers', spin: true, build: true },
  crate:   { key: 'c', model: 'crate', solid: .8, breaks: true, drops: { bolts: [2, 4], heart: .2 }, build: true },
  boulder: { key: 'o', model: 'boulder', solid: 3, breaks: true, tough: 2, stays: true, drops: { bolts: [2, 3] }, build: true },
  rock:    { key: 'r', model: 'rock', solid: .7, spin: true, build: true },
  shroom:  { key: 'u', model: 'shroom', bounce: 15, build: true },
  bones:   { key: 'B', model: 'bones', solid: .7, build: true },
  lamp:    { key: 'l', model: 'lamp', solid: 2, build: true },
  fence:   { key: '-', model: 'fence', solid: 2, build: true },
  scrap:   { key: 'S', model: 'scrap', solid: 1.2, spin: true, build: true },
  cactus:  { key: 'C', model: 'cactus', solid: 2, spin: true, build: true },
  candy:   { key: 'L', model: 'candy', solid: 2, build: true },
  bigshroom: { key: 'G', model: 'bigshroom', solid: 9, spin: true, build: true },
  fernleaf: { key: 'E', model: 'fernleaf', breaks: true, drops: { bolts: [0, 1], heart: .08 }, spin: true, build: true },
  barrel:  { key: 'N', model: 'barrel', solid: .9, breaks: true, drops: { bolts: [2, 4], heart: .2 }, build: true },
  starfish: { key: 'i', model: 'starfish', spin: true, build: true },
  tent:    { key: 'A', model: 'tent', solid: 3, build: true },
};

// Ground. A small letter is low ground. The same letter as a capital is the same ground, one ledge higher.
export const LAND = {
  g: { name: 'grass',  top: ['#7ecb4a', '#74c046', '#89d455'], side: '#a8683c', grass: true },
  j: { name: 'jungle', top: ['#3f9f57', '#389450', '#49ab5e'], side: '#8a5636', grass: true },
  s: { name: 'sand',   top: ['#f6d999', '#f0d08c', '#fae2a8'], side: '#dcb36c' },
  d: { name: 'path',   top: ['#dba76a', '#d39c5e', '#e2b278'], side: '#a8683c' },
  r: { name: 'rust',   top: ['#b56240', '#a85838', '#c06e4a'], side: '#7a3f2c' },
  n: { name: 'snow',   top: ['#f2f8ff', '#e6f0fb', '#ffffff'], side: '#a9c4dc' },
  p: { name: 'candy',  top: ['#ffa9cf', '#ff9bc6', '#ffb9d9'], side: '#d8649c' },
  h: { name: 'moss',   top: ['#6fbf6a', '#63b264', '#82cb74'], side: '#7a5a44', grass: true },
  c: { name: 'cobble', top: ['#b9b2c6', '#aca5bb', '#c6c0d1'], side: '#7f788e' },
  q: { name: 'paving', top: ['#e3c9a4', '#d8bd96', '#ecd5b4'], side: '#a88a6a' },
  b: { name: 'boards', top: ['#c98a4b', '#bd7f42', '#d39858'], side: '#8a5a34' },
  k: { name: 'metal',  top: ['#8d90a8', '#81849d', '#9b9eb4'], side: '#5a5a76' },
  m: { name: 'moon',   top: ['#8d84b8', '#8178ac', '#9a92c4'], side: '#554b80' },
};
// Special ground: '.' sea   '#' cliff   '/' ramp up to a ledge   '=' bridge (appears when the place's bridge is built)
// Floors and walls for houses: the boys choose these in the house editor.
export const FLOORS = {
  w: { name: 'wood',    top: ['#d39858', '#c98a4b'] }, x: { name: 'checks', top: ['#fff4e4', '#e2574c'] }, y: { name: 'tiles', top: ['#dff4f4', '#8fd0d8'] }, u: { name: 'carpet', top: ['#7a6fe0', '#8a80ea'] },
  v: { name: 'grass',   top: ['#7ecb4a', '#74c046'] }, z: { name: 'lava',   top: ['#ff7a2a', '#ffb52a'] }, t: { name: 'space', top: ['#3a3268', '#463c7c'] }, o: { name: 'candy', top: ['#ffa9cf', '#ffd0e4'] },
};
export const WALLS = ['#f3dfc0', '#8fd0d8', '#ffb9a8', '#b7d98a', '#c9b0f0', '#ffd76a', '#5a6ab8', '#4a4058'];
for (const [k, f] of Object.entries(FLOORS)) LAND[k] = { ...f, top: [...f.top, f.top[0]], side: '#8a5a34', inside: true };
