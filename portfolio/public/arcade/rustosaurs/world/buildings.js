// Things the village can build. Stand on the pad and your bolts fly in. Each step costs bolts and gives something.
//   gives: { bonker } a new weapon   { opens: 'buddies' | 'maker' | 'bridge' } switches on part of the game   { hearts } an extra heart for everyone
export const BUILDINGS = {
  smithy:   { model: 'smithy',   wide: 3, deep: 2, steps: [{ cost: 15, gives: { bonker: 'hammer' } }, { cost: 60, gives: { bonker: 'lasersword' } }, { cost: 150, gives: { bonker: 'thunder' } }] },
  workshop: { model: 'workshop', wide: 3, deep: 2, steps: [{ cost: 10, gives: { opens: 'maker' } }] },
  barn:     { model: 'barn',     wide: 3, deep: 2, steps: [{ cost: 25, gives: { opens: 'buddies' } }] },
  camp:     { model: 'tent',     wide: 2, deep: 2, steps: [{ cost: 30, gives: { hearts: 1 } }, { cost: 80, gives: { hearts: 1 } }] },
  bridge:   { steps: [{ cost: 20, gives: { opens: 'bridge' } }] },
  // a hero's own house: tent, cottage, big house, castle. The inside gets bigger too.
  'home-one': { home: 'one', steps: [{ cost: 12 }, { cost: 60 }, { cost: 160 }] },
  'home-two': { home: 'two', steps: [{ cost: 12 }, { cost: 60 }, { cost: 160 }] },
};
