// Bonkers. power = damage and what it can break. reach = how far it swings. trick: 'slash' throws a wave, 'quake' shakes the ground, 'squeak' is very silly.
export const BONKERS = {
  stick:      { model: 'stick',      power: 1, reach: 1.5 },
  chicken:    { model: 'chicken',    power: 1, reach: 1.5, trick: 'squeak' },
  carrot:     { model: 'carrot',     power: 2, reach: 1.7, say: 'A giant carrot! It can smash boulders!' },
  anchor:     { model: 'anchor',     power: 2, reach: 1.8, trick: 'quake', say: 'An anchor! Every third bonk shakes the ground!' },
  hammer:     { model: 'hammer',     power: 2, reach: 1.6 },
  lasersword: { model: 'lasersword', power: 3, reach: 2,  trick: 'slash' },
  thunder:    { model: 'thunder',    power: 5, reach: 1.9, trick: 'quake' },
};
export const HATS = ['crown', 'viking', 'propeller', 'dinohood', 'partyhat', 'spacehelm', 'chefhat', 'wizard', 'flower', 'captain'];
