// Everything that moves. `key` is its letter in a map.
//   brain  how it fights: hop, charge, dash, buzz, thief, mole, mimic, puff, shield, boss      hp  bonks it can take from a stick
//   moves  what a boss does, in order: charge, quake, leap, pull, spit:how many, call:helper, rest
//   rusty  a dinosaur covered in rust: bonk it and it becomes a friend     sees  how far away it notices you
export const CREATURES = {
  scrapbot: { key: '1', model: 'scrapbot', brain: 'hop',    hp: 2,  speed: 2.4, sees: 6,  bolts: 3, xp: 2 },
  buzzbot:  { key: '2', model: 'buzzbot',  brain: 'buzz',   hp: 2,  speed: 2.2, sees: 7,  bolts: 4, xp: 3 },
  trike:    { key: '3', model: 'trike',    brain: 'charge', hp: 6,  speed: 1.8, sees: 7,  bolts: 7, xp: 6, rusty: true },
  raptor:   { key: '4', model: 'raptor',   brain: 'dash',   hp: 5,  speed: 3.4, sees: 8,  bolts: 7, xp: 6, rusty: true },
  stego:    { key: '5', model: 'stego',    brain: 'charge', hp: 10, speed: 1.5, sees: 6,  bolts: 10, xp: 9, rusty: true },
  rex:      { key: '9', model: 'rex',      brain: 'boss',   hp: 75, speed: 2.2, sees: 13, bolts: 60, xp: 40, rusty: true, boss: true, gives: { part: 'engine' },
    moves: ['charge', 'quake', 'call:scrapbot', 'charge', 'rest'] },
  rustling:  { key: 'y', model: 'rustling',  brain: 'thief',  hp: 2,  speed: 3.1, sees: 8, bolts: 3,  xp: 2 },
  magmole:   { key: 'm', model: 'magmole',   brain: 'mole',   hp: 4,  speed: 2.4, sees: 7, bolts: 5,  xp: 4 },
  mimic:     { key: 'M', model: 'mimic',     brain: 'mimic',  hp: 5,  speed: 2.8, sees: 2.2, bolts: 14, xp: 7 },
  rollo:     { key: 'O', model: 'rollo',     brain: 'charge', hp: 4,  speed: 2,   sees: 8, bolts: 5,  xp: 4, roll: true },
  puffer:    { key: 'p', model: 'puffer',    brain: 'puff',   hp: 3,  speed: 1.7, sees: 7, bolts: 4,  xp: 3 },
  tinknight: { key: 'K', model: 'tinknight', brain: 'shield', hp: 5,  speed: 1.9, sees: 8, bolts: 8,  xp: 6 },
  crab:      { key: 'X', model: 'crab',      brain: 'boss',   hp: 60, speed: 2.4, sees: 11, bolts: 45, xp: 30, rusty: true, boss: true, person: true, gives: { item: 'bulb' }, moves: ['spit:3', 'charge', 'rest', 'quake', 'call:puffer', 'spit:5', 'rest'] },
  thorn:     { key: 'Y', model: 'thorn',     brain: 'boss',   hp: 55, speed: 2.1, sees: 11, bolts: 45, xp: 30, rusty: true, boss: true, person: true, moves: ['charge', 'leap', 'rest', 'spit:3', 'charge', 'leap', 'rest'] },
  machine:   { key: 'Z', model: 'machine',   brain: 'boss',   hp: 100, speed: 1.8, sees: 12, bolts: 80, xp: 50, boss: true, moves: ['pull', 'spit:5', 'rest', 'charge', 'call:tinknight', 'pull', 'quake', 'rest'] },
  // hatches from the egg, and grows up a little every day
  baby:      { key: 'Q', model: 'baby',      brain: 'hop',    hp: 4,  speed: 3,   sees: 5,  bolts: 0, xp: 0, buddy: { told: 'hatched' }, grows: true },
};
export const RESPAWN = 45; // seconds before a beaten creature comes back, once nobody is near
