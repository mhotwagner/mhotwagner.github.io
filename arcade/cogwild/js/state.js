// The one shared bag of things that are happening right now.
import { T } from './ink.js';
export const G = {
  scene: new T.Scene(), cam: new T.PerspectiveCamera(58, 1, .2, 900), mode: 'title', t: 0, stop: 0, shake: 0, lite: false,
  hero: null, foes: [], folk: [], uses: [], shots: [], smash: [], drafts: [], pads: [], movers: [], carry: [], gears: [], tick: [], batches: [], ui: {}, on: {}, house: null, cut: null,
};
// little message board: quests listen for things that happen
const ears = {}; export const hear = (n, f) => (ears[n] ||= []).push(f); export const tell = (n, ...a) => { for (const f of ears[n] || []) f(...a); };
