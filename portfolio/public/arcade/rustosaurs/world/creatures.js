// Everything that moves. `key` is its letter in a map.
//   brain  how it fights: hop, charge, dash, buzz, boss      hp  bonks it can take from a stick
//   rusty  a dinosaur covered in rust: bonk it and it becomes a friend     sees  how far away it notices you
export const CREATURES = {
  scrapbot: { key: '1', model: 'scrapbot', brain: 'hop',    hp: 2,  speed: 2.4, sees: 6,  bolts: 3, xp: 2 },
  buzzbot:  { key: '2', model: 'buzzbot',  brain: 'buzz',   hp: 2,  speed: 2.2, sees: 7,  bolts: 4, xp: 3 },
  trike:    { key: '3', model: 'trike',    brain: 'charge', hp: 6,  speed: 1.8, sees: 7,  bolts: 7, xp: 6, rusty: true },
  raptor:   { key: '4', model: 'raptor',   brain: 'dash',   hp: 5,  speed: 3.4, sees: 8,  bolts: 7, xp: 6, rusty: true },
  stego:    { key: '5', model: 'stego',    brain: 'charge', hp: 10, speed: 1.5, sees: 6,  bolts: 10, xp: 9, rusty: true },
  rex:      { key: '9', model: 'rex',      brain: 'boss',   hp: 90, speed: 2.2, sees: 13, bolts: 60, xp: 40, rusty: true, boss: true },
};
export const RESPAWN = 45; // seconds before a beaten creature comes back, once nobody is near
