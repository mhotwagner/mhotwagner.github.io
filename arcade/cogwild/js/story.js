// The adventure: what everyone says, and every quest. Characters only talk when you ask them to.
// A quest is a list of steps. Each step has a goal line, places to point at, a count if there is one, and a test for "done".
import { G, hear, tell } from './state.js'; import { D, flag, setFlag, touch } from './save.js'; import { AT, height } from './land.js'; import { inked, T } from './ink.js'; import { SHAPE, giantEye, giantHead, giantLid } from './props.js';
import { MILLS, single, smashable, use } from './world.js'; import { TOWERS, awaken, lit, openFan, wiggle } from './hand.js'; import { boss, enter, homes, plugged, startHeart, HUB } from './heart.js'; import { addFoe, clearFoe } from './foes.js'; import { FOLK, who } from './folk.js';
import { MODS, LEGS, count, rebuild, wakeHouse } from './hutch.js'; import { PARTS } from './parts.js'; import { burst, gainScrap, puff, spark, word } from './fx.js'; import { mood, play, ready } from './sound.js'; import { needs } from '../voices/cast.js'; import { dress, ring } from './hero.js'; import { clamp, dist, ease, lerp, rnd, turnTo } from './util.js';

const at = (x, z, up = 2) => ({ x, z, y: Math.max(height(x, z), 0) + up }), npc = id => ({ x: who[id].x, y: who[id].y + 2.6, z: who[id].z }), f = k => !!flag(k);
const gearsN = () => Object.keys(D().gears).length, items = ['foot', 'battery', 'key'];
export const RACE = [[34, 52], [52, 46], [72, 34], [92, 14], [97, -10], [98, -36], [97, -70], [94, -92], [97, -60], [97, -20], [90, 14], [66, 40], [44, 52], [30, 56]];

export const QUESTS = {
  wake: { name: 'Rise and Shine', steps: [
    { t: 'Smash out of the crate!', done: () => f('born') },
    { t: 'Wake up 3 Snoozers. Bonk them!', at: () => near3(), n: () => [Math.min(3, D().woken), 3], done: () => D().woken >= 3 },
    { t: 'Find Granny Socket in Rattletown', at: () => npc('granny'), done: () => f('granny') }], win: () => { start('hutch'); start('mills', true); } },
  hutch: { name: 'The House That Snores', steps: [
    { t: 'Find Hutch’s foot, battery and key', at: () => [!f('foot') && { ...at(-34, 98, 17) }, !f('battery') && npc('breezy'), !f('key') && G.dog && { x: G.dog.x, y: G.dog.y + 2, z: G.dog.z }].filter(Boolean), n: () => [items.filter(f).length, 3], done: () => items.every(f) },
    { t: 'Put the parts into Hutch', at: () => at(27, 92, 5), done: () => f('fitted') },
    { t: 'Wind Hutch up!', at: () => at(27, 92, 5), n: () => [flag('wound') || 0, 5], done: () => (flag('wound') || 0) >= 5 },
    { t: 'Build 3 things onto Hutch', at: () => ({ x: G.house.x, y: G.house.y + 6, z: G.house.z }), n: () => [Math.min(3, count()), 3], done: () => count() >= 3 },
    { t: 'Climb up and drive your house!', at: () => ({ x: G.house.x, y: G.house.y + 6, z: G.house.z }), done: () => f('rode') }], win: () => { gainScrap(40); start('towers'); start('lights', true); say([['granny', 'Ha! Look at you two go! Whistle, and Hutch will always come.'], ['tick', 'Trouble in two places! Red Canyon is out west, and the Crystal Quarry is out east. You pick!']]); } },
  mills: { name: 'Wind for the Windmills', steps: [
    { t: 'See what’s wrong at the windmills', at: () => npc('breezy'), done: () => f('breezy') },
    { t: 'Get all 3 windmills turning', at: () => MILLS.filter((m, i) => !f('mill' + i)).map(m => ({ x: m.x, y: m.y + 11, z: m.z })), n: () => [[0, 1, 2].filter(i => f('mill' + i)).length, 3], done: () => [0, 1, 2].every(i => f('mill' + i)) },
    { t: 'Tell Breezy the good news', at: () => npc('breezy'), done: () => f('battery') }], win: () => { givePart('glider'); G.ui.toast('Ride the wind behind each windmill!'); } },
  towers: { name: 'The Five Towers', steps: [
    { t: 'Find Professor Dish at Red Canyon', at: () => npc('prof'), done: () => f('prof') },
    { t: 'Get past the rocks. Something BIG could stomp them.', at: () => at(-103, -2, 4), done: () => G.hero && (G.hero.x < -118 && Math.abs(G.hero.z + 30) < 70 || lit() > 0) },
    { t: 'Light the beacon on all 5 towers', at: () => TOWERS.filter(t => !f('lit' + t.i)).map(t => ({ x: t.X, y: t.top + 4, z: t.Z })), n: () => [lit(), 5], done: () => f('hand') },
    { t: 'Ask Professor Dish what just happened', at: () => npc('prof'), done: () => f('prof2') }], win: () => { givePart('jetpack'); giveMod('hand'); both(); } },
  lights: { name: 'Lights Out', steps: [
    { t: 'Find Pip at the Crystal Quarry', at: () => npc('pip'), done: () => f('pip') },
    { t: 'Smash the lullaby speakers to wake 4 miners', at: () => MINERS.filter((m, i) => !f('miner' + i)).map(m => ({ x: m.x, y: m.y + 3, z: m.z })), n: () => [[0, 1, 2, 3].filter(i => f('miner' + i)).length, 4], done: () => [0, 1, 2, 3].every(i => f('miner' + i)) },
    { t: 'Talk to Moley', at: () => npc('moley'), done: () => f('drill') },
    { t: 'Drill the pink crystals and go inside', at: () => at(171, -51, 5), done: () => f('inside') || plugged() > 0 },
    { t: 'Plug 3 power balls into the sockets', at: () => G.hero?.carry?.power ? G.heart.sockets.filter(s => !f('sock' + s.i)).map(s => ({ x: s.x, y: 3, z: s.z })) : G.heart.balls.filter(b => !b.used).map(b => ({ x: b.x, y: b.y + 2.5, z: b.z })), n: () => [plugged(), 3], done: () => plugged() === 3 },
    { t: 'Wake up the Big Yawn!', at: () => G.heart.boss?.on && !G.heart.boss.awake ? { x: G.heart.boss.x, y: G.heart.boss.y + 8, z: G.heart.boss.z } : null, done: () => f('yawn') },
    { t: 'Start the heart!', at: () => ({ x: AT.heart.x, y: 4, z: -36 }), done: () => f('heart') }], win: () => { givePart('spider'); giveMod('heart'); both(); } },
  snore: { name: 'Who Is Snoring?', steps: [
    { t: 'Ask Granny Socket about the snoring', at: () => npc('granny'), done: () => f('snoreTalk') },
    { t: 'Climb the mountain in the north', at: () => at(0, -148, 5), done: () => G.hero && Math.hypot(G.hero.x, G.hero.z + 148) < 13 },
    { t: 'Ring Tick, as loud as he can go!', at: () => at(0, -151, 3), done: () => f('rang') }], win: () => { D().own.gold = 1; touch(); } },
  ducks: { name: 'Five Lost Ducklings', side: true, steps: [
    { t: 'Find the ducklings and lead them home. Listen for quacks!', n: () => [[0, 1, 2, 3, 4].filter(i => f('duck' + i)).length, 5], at: () => G.ducks?.some(d => d.st === 'follow') ? npc('quack') : null, done: () => [0, 1, 2, 3, 4].every(i => f('duck' + i)) },
    { t: 'Talk to Mrs. Quackenbolt', at: () => npc('quack'), done: () => f('quackPaid') }], win: () => { giveMod('tank'); gainScrap(40); } },
  race: { name: 'Beat Zippy', side: true, steps: [{ t: 'Race Zippy through all the hoops', n: () => [G.race?.i || 0, RACE.length], at: () => G.race ? { x: G.race.hoop.position.x, y: G.race.hoop.position.y + 3, z: G.race.hoop.position.z } : npc('zippy'), done: () => f('raced') }], win: () => { giveLegs('treads'); gainScrap(30); } },
};
const near3 = () => G.foes.filter(q => q.on && !q.awake && Math.hypot(q.x, q.z - 112) < 40).map(q => ({ x: q.x, y: q.y + 2.2, z: q.z }));
export const step = id => { const s = D().quests[id]; return typeof s === 'number' ? QUESTS[id].steps[s] : null; };
export const doing = id => typeof D().quests[id] === 'number', did = id => D().quests[id] === 'done';
export function start(id, quiet) { if (D().quests[id] !== undefined) return; D().quests[id] = 0; if (!quiet || !D().track || !doing(D().track)) D().track = id; touch(); G.ui.questNew(QUESTS[id].name, quiet); }
export const track = id => { D().track = id; touch(); G.ui.quest(); };
let checkT = 0;
export function stepQuests(dt) {
  checkT -= dt; if (checkT > 0 || G.cut || !D()) return; checkT = .25; for (const id in QUESTS) { const s = step(id); if (!s || !s.done()) continue; const n = D().quests[id] + 1, q = QUESTS[id]; if (n >= q.steps.length) { D().quests[id] = 'done'; touch(); G.ui.questWon(q.name); play('quest'); if (D().track === id) D().track = Object.keys(QUESTS).find(doing) || null; q.win?.(); } else { D().quests[id] = n; touch(); play('good'); G.ui.quest(true); } }
  G.ui.quest(); prizes();
}
const both = () => { if (f('hand') && f('heart')) setTimeout(() => { play('snore'); G.shake = .5; G.ui.say([['tick', 'Did you hear that? The whole ground just SNORED.'], ['tick', 'Let’s ask Granny Socket.']]); start('snore'); }, 1500); };
export function givePart(id) { if (D().own[id]) return; D().own[id] = 1; touch(); G.ui.prize({ part: id, name: PARTS[id].name, line: PARTS[id].line }); play('part'); }
export function giveMod(id) { if (D().mods[id]) return; D().mods[id] = 1; touch(); G.ui.prize({ mod: id, name: MODS[id].name, line: 'A new room for Hutch.' }); play('part'); }
export function giveLegs(id) { if (D().mods['leg-' + id]) return; D().mods['leg-' + id] = 1; touch(); G.ui.prize({ leg: id, name: LEGS[id].name, line: 'New legs for Hutch.' }); play('part'); }
function prizes() { const n = gearsN(); for (const p of Object.values(PARTS)) if (p.gears && n >= p.gears && !D().own[p.id]) return givePart(p.id); for (const m of Object.values(MODS)) if (m.gears && n >= m.gears && !D().mods[m.id]) return giveMod(m.id); }
const say = (l, p) => G.ui.say(l, p);

// ------------------------------------------------------------------ what people say. Each returns lines; a function in the list happens at that moment.
const JOKES = [['Why did the robot go on vacation?', 'To recharge its batteries! Ha!'], ['What is a robot’s favorite music?', 'Heavy metal! Toast?'], ['What do you call a pirate robot?', 'Arrrr two!'], ['Why was the robot so tired?', 'It had a HARD DRIVE home!'], ['How do robots eat chips?', 'One BYTE at a time!']];
const TALK = {
  granny: () => !f('granny') ? ['Goodness! A robot who is wide awake!', 'Everyone in the Cogwild is nodding off. Lights, windmills, even my old house, Hutch.', 'Yes, Hutch is a robot. Hear him snore? He needs a foot, a battery and his wind-up key.', 'His foot is on top of the Scrap Stack. Breezy has batteries. And that rascal dog Ratchet ran off with the key!', () => setFlag('granny')]
    : doing('hutch') && D().quests.hutch === 0 ? [needs(items.filter(i => !f(i)))] : doing('hutch') ? ['Go on, dear. Hutch is right there. Give him a good winding!']
    : doing('snore') && !f('snoreTalk') ? ['Snoring? From the ground?', 'Hmm. A giant hand in the canyon. A giant heart in the quarry. Pipes that look an awful lot like veins…', 'Oh my bolts. The mountain isn’t a mountain. It’s a HEAD.', 'We’ve been living on a giant robot! And he is fast asleep!', 'Climb up there and wake him. Take your alarm clock!', () => setFlag('snoreTalk')]
    : did('snore') ? ['Five more minutes? For a giant, that could be a hundred years!', 'But he’s listening now. I can feel it. And somebody up there was singing to him…'] : ['Stomp safely, dear! And do wipe Hutch’s feet.'],
  gus: () => ['Welcome to Gus’s! That’s me. Shiny new parts, fresh from my tummy!', () => G.ui.shop()],
  crumb: () => { const j = JOKES[(D().met.crumb || 0) % JOKES.length]; return [...j, () => { G.hero.hp = G.hero.max; G.ui.hearts(); play('heart'); word('TOAST!', G.hero.x, G.hero.y + 2.6, G.hero.z, { col: '#e8a857' }); }]; },
  zippy: () => G.race ? ['Less talk! More ZOOM!'] : [f('raced') ? 'You again? Best of a hundred!' : 'I’m Zippy! I’m fast! Want to race?', 'Go through the hoops. First one back here wins!', ['ask', 'Race?', [['Let’s go!', () => { start('race'); startRace(); }], ['Not now', () => {}]]]],
  breezy: () => !f('breezy') ? ['Oh no, oh no! My windmills have stopped!', 'One has a lullaby speaker next to it. One needs a really good crank. And something big is asleep against the last one.', 'Get them turning, and I’ll give you a battery and my spare glider!', () => { start('mills'); setFlag('breezy'); }] : ![0, 1, 2].every(i => f('mill' + i)) ? ['Three windmills. A speaker, a crank, and a sleepyhead. You can do it!'] : !f('battery') ? ['They’re turning! Feel that WIND!', 'Here is a big battery, and a glider. Jump, then hold jump in the air.', () => { setFlag('battery'); play('good'); }] : ['Jump into the wind behind a windmill and hold on tight!'],
  prof: () => !f('prof') ? ['Aha! Another explorer! Look at those five towers!', 'I measured them. Then I measured them again. They MOVED. About this much!', 'Each has a beacon on top. Light all five, and we’ll see what they’re for!', 'But rocks block the way. If only we had something heavy to stomp them. Something the size of a house…', () => setFlag('prof')] : f('hand') && !f('prof2') ? ['That… that wasn’t a tower.', 'That was a FINGER.', 'Five towers. One hand. I need to sit down.', 'You had better take my jetpack. I am never leaving the ground again!', () => setFlag('prof2')] : f('hand') ? ['If that is a hand… then where is the rest of him?'] : ['Tower tip! If a step is too high, park Hutch next to it and hop on his roof. A taller house makes a taller ladder!', 'One tower needs a spark carried up. One has a fan. One is all bounces.'],
  pip: () => !f('pip') ? ['Hi! I’m Pip! I’m a miner! I’m little!', 'Loudspeakers popped up and played sleepy songs, and all the big miners fell asleep.', 'Smash the speakers! Wake up Moley! He has a DRILL!', () => setFlag('pip')] : f('heart') ? ['BOOM boom! BOOM boom! The lights came back!'] : ['Four speakers! Follow the sleepy music!'],
  moley: () => !f('drill') ? ['Hnngh. Wha? Who turned off the music?', 'Behind those pink crystals there’s a door. A big one. And something behind it went quiet.', 'It used to go BOOM boom. All night long. It powered every light in the valley.', 'Take my drill, and a lamp. It’s dark in there.', () => { D().own.lamp = 1; setFlag('drill'); givePart('drill'); }] : f('heart') ? ['Listen to that. BOOM boom. Best sound in the world.'] : ['Hold the button to drill. Mind the goo. It’s bouncy, but it’s rude.'],
  quack: () => D().quests.ducks === undefined ? ['QUACK! I mean, hello! Have you seen my ducklings?', 'Five of them! They wandered off to see the world. Town, the woods, the lake, the quarry and the canyon!', 'Tap one, and it will follow you home.', () => start('ducks')] : f('quackPaid') ? ['All five! Quack, quack, quack, quack, QUACK!'] : [0, 1, 2, 3, 4].every(i => f('duck' + i)) ? ['My babies! All five!', 'Take this pond for Hutch. Every house needs a pond.', () => setFlag('quackPaid')] : ['Listen for the quacks! Town, woods, lake, quarry, canyon.'],
};
export function talkTo(p) { D().met[p.id] = (D().met[p.id] || 0) + (p.id === 'crumb' ? 0 : 1); const lines = p.other !== undefined ? [`Hi! I’m ${p.name}! ${p.nick ? p.nick + ' built me.' : ''} Nice ${['head', 'legs', 'arms'][Math.floor(rnd(3))]}!`] : TALK[p.id](); if (p.id === 'crumb') D().met.crumb = (D().met.crumb || 0) + 1; touch(); say(lines, p); }
const NEWS = { granny: () => !f('granny') && D().woken > 2 || doing('snore') && !f('snoreTalk'), breezy: () => !f('breezy') || !f('battery') && [0, 1, 2].every(i => f('mill' + i)), prof: () => !f('prof') && did('hutch') || f('hand') && !f('prof2'), pip: () => !f('pip') && did('hutch'), moley: () => f('miner0') && !f('drill') && !who.moley.asleep, quack: () => D().quests.ducks === undefined || [0, 1, 2, 3, 4].every(i => f('duck' + i)) && !f('quackPaid'), zippy: () => !f('raced') };

// ------------------------------------------------------------------ things to do in the valley
export const MINERS = [{ x: 158, z: -38 }, { x: 156, z: 14 }, { x: 122, z: -58 }, { x: 186, z: -10 }];
let head;
export function buildStory() {
  G.keyShape = SHAPE.key(); head.want = f('rang') ? .16 : 0; buildMiners();
  for (const id in who) { const p = who[id]; p.news = NEWS[id]; }
  // Hutch’s foot, on top of the Scrap Stack
  const s = G.stack; if (!f('foot')) { G.foot = single('foot', s.x, s.y + 12.5, s.z); G.tick.push(() => { if (f('foot')) { G.foot.removeFromParent(); return true; } G.foot.rotation.y += .02; const h = G.hero; if (h && Math.hypot(h.x - s.x, h.z - s.z) < 2.6 && h.y > s.y + 10.5) { setFlag('foot'); play('part'); word('A FOOT!', h.x, h.y + 3, h.z, { col: '#ff9a2e', size: 2.4 }); G.ui.toast('You got Hutch’s foot!'); } }); }
  if (!f('bone') && !f('dog')) { const b = single('bone', 20, height(20, -8) + .7, -8, 0, 1.3); if (height(20, -8) < 0) b.position.y = .4; G.tick.push(dt => { b.rotation.y += dt; const h = G.hero; if (f('dog') || h && Math.hypot(h.x - 20, h.z + 8) < 2) { b.removeFromParent(); if (!f('dog')) { setFlag('bone'); play('good'); word('A BONE!', h.x, h.y + 2.6, h.z, { col: '#ffffff', plain: true }); G.ui.toast('A dog bone! Somebody will love this.'); } return true; } }); }
  use({ get x() { return G.dog.x; }, get y() { return G.dog.y; }, get z() { return G.dog.z; }, r: 5.5, icon: 'dog', label: () => f('dog') ? null : f('bone') ? 'Give him the bone' : null, fn: () => gotDog('Good trade!') });
  use({ get x() { return G.dog.x; }, get y() { return G.dog.y; }, get z() { return G.dog.z; }, r: 2.2, icon: 'dog', low: true, label: () => f('dog') ? 'Pat Ratchet' : null, fn: () => { play('bark'); G.dog.vy = 6; G.dog.ground = false; word('♥', G.dog.x, G.dog.y + 1.8, G.dog.z, { col: '#ff7ac0', plain: true }); } });
  // Hutch himself
  const H = () => G.house; use({ get x() { return H().x; }, get y() { return H().y; }, get z() { return H().z; }, r: 6, icon: 'house', label: () => H().d.awake ? null : !items.every(f) ? 'Knock knock' : !f('fitted') ? 'Fix Hutch' : 'Wind him up!', fn: fixHutch });
  G.ducks.forEach((d, i) => use({ get x() { return d.x; }, get y() { return d.y; }, get z() { return d.z; }, r: 3, icon: 'duck', label: () => d.st === 'lost' ? 'Follow me, ducky!' : null, fn: () => { d.st = 'follow'; play('quack', 1.5); word('QUACK!', d.x, d.y + 1.6, d.z, { col: '#ffd93b' }); start('ducks', true); } }));
  // windmills
  MILLS.forEach((m, i) => { m.on = f('mill' + i); m.draft.on = m.on; }); const [a, b, c] = MILLS; const go = i => { if (f('mill' + i)) return; setFlag('mill' + i); MILLS[i].on = MILLS[i].draft.on = true; play('part'); word('WHOOSH!', MILLS[i].x, MILLS[i].y + 12, MILLS[i].z, { col: '#38a7ff', size: 4 }); };
  if (!a.on) { smashable('speaker', a.x + 4, a.z + 3, { id: 'sp-mill' }); if (D().broke['sp-mill']) go(0); } hear('broke', s => { if (s.id === 'sp-mill') go(0); });
  let turns = 0; use({ x: b.x - 2.6, y: b.y, z: b.z + 2.4, r: 4, icon: 'crank', label: () => f('mill1') ? null : `Crank it! ${turns}/6`, fn: () => { turns++; play('wind_up', turns); b.s.rotation.z += .3; G.hero.bot.sq = .15; puff(b.x - 2, b.y + 1, b.z + 2, 3); if (turns >= 6) go(1); } });
  if (!c.on) { const e = addFoe('snorer', c.x - 3, c.z - 3.5, { once: true, tag: 'mill' }); e.see = 9; } hear('woke', e => { if (e.tag === 'mill') go(2); if (e.tag === 'fan') { openFan(); word('WHOOSH!', e.x, e.y + 5, e.z, { col: '#38a7ff', size: 3 }); } if (e.boss) wonYawn(e); });
  // the heart
  use({ x: AT.door.x - 1, y: 4, z: AT.door.z + 1, r: 5.5, icon: 'door', label: () => G.smash.some(s => s.on && s.door) ? null : 'Go inside', fn: () => G.ui.travel(enter) }); const y = height(AT.door.x, AT.door.z); single('bigdoor', AT.door.x + 1.5, y - .3, AT.door.z - 1.5, -.785); for (const [dx, dz] of [[-3.4, 0], [0, 3.4], [-1.7, 1.7], [-5, 3], [-3, 5]]) smashable('bigcrystal', AT.door.x + dx, AT.door.z + dz, { door: true, id: `door${dx}` });
  hear('tough', s => G.ui.toast(s.kind === 'boulder' ? 'Too hard for my arm. Something as heavy as a house could do it!' : 'Too hard! This needs a drill.')); hear('ride', () => setFlag('rode')); hear('pump', heartScene); hear('lit', n => { G.ui.quest(); if (n === 5) setTimeout(handScene, 700); });
  use({ x: 0, y: height(0, -150), z: -150, r: 9, icon: 'tick', label: () => f('snoreTalk') && !f('rang') ? 'RING TICK!' : null, fn: wakeScene }); if (lit() === 5 && !f('hand')) setTimeout(handScene, 1500); if (f('heart')) glow();
}
function gotDog(line) { if (f('dog')) return; const g = G.dog; setFlag('dog'); setFlag('key'); play('part'); play('bark'); word('GOT THE KEY!', g.x, g.y + 2.6, g.z, { col: '#ffc21a', size: 2.4 }); G.ui.toast(`${line} Ratchet wants to come with you!`); }
function fixHutch() { const h = G.house; if (!items.every(f)) { play('snore'); word('ZZZZZ', h.x, h.y + 4, h.z, { col: '#b45cf0', size: 2, plain: true }); h.sq = .1; return; } if (!f('fitted')) { setFlag('fitted'); play('clank'); play('good'); h.sq = .3; burst(h.x, h.y + 2, h.z, 14, ['#ffc21a', '#38a7ff', '#ff9a2e']); word('CLICK! CLACK! CLUNK!', h.x, h.y + 5, h.z, { col: '#38a7ff', size: 3 }); return; } const n = (flag('wound') || 0) + 1; setFlag('wound', n); play('wind_up', n); h.sq = .12 + n * .04; h.body.rotation.z = (n % 2 ? 1 : -1) * .06; word(['CRRRK', 'CRRRRK', 'CRRRRRK', 'CRRRRRRK', 'SPROING!'][Math.min(4, n - 1)], h.x, h.y + 4.5, h.z, { col: '#ffc21a', size: 1.4 + n * .4 }); if (n >= 5) hutchScene(); }
function buildMiners() {
  const looks = [null, ['bucket', '#ff4b3e'], ['telly', '#22b8a7'], ['dome', '#ffd93b']]; MINERS.forEach((m, i) => { m.y = height(m.x, m.z); let p; if (i === 0) p = who.moley; else { p = G.addFolk('miner' + i, { name: ['', 'Rusty', 'Nugget', 'Dusty'][i], x: m.x, z: m.z, look: { head: looks[i][0], body: 'can', legs: 'stompers', arm: 'drill', back: 'none', a: looks[i][1], b: '#5661f2', eyes: 'dots' }, voice: [.8 + i * .15, 1] }); } p.asleep = !f('miner' + i); const id = 'sp' + i; if (p.asleep) { const s = smashable('speaker', m.x + 3, m.z + 1.5, { id }); if (!s) setFlag('miner' + i), p.asleep = false; }
    hear('broke', s => { if (s.id === id && p.asleep) { p.asleep = false; setFlag('miner' + i); play('awake'); word('HUH? WHAT?', p.x, p.y + 3, p.z, { col: '#7ed957', size: 2 }); } }); });
  for (const n of [1, 2, 3]) TALK['miner' + n] = () => [['', 'Phew! I dreamed I was a toaster.', 'Thanks! That music was SO boring.', 'Was I snoring? I was snoring, wasn’t I.'][n]];
}
// ------------------------------------------------------------------ the race
export function startRace() { const g = new T.Group(); G.race?.hoop.removeFromParent(); const hoop = single('hoop', 0, 0, 0); G.race = { i: 0, hoop, z: { ...who.zippy.home, i: 0 }, go: 2.4 }; placeHoop(); play('horn'); word('READY…', G.hero.x, G.hero.y + 3, G.hero.z, { col: '#ffd93b', size: 2.4 }); track('race'); }
function placeHoop() { const r = G.race, [x, z] = RACE[r.i], [nx, nz] = RACE[r.i + 1] || [who.zippy.home.x, who.zippy.home.z]; r.hoop.position.set(x, height(x, z) + 2.4, z); r.hoop.rotation.y = Math.atan2(nx - x, nz - z); }
export function stepRace(dt) {
  const r = G.race; if (!r) return; const h = G.hero, p = who.zippy; if (r.go > 0) { r.go -= dt; if (r.go <= 0) { word('GO!', h.x, h.y + 3, h.z, { col: '#7ed957', size: 3 }); play('horn'); } return; } const o = r.hoop.position; r.hoop.rotation.z += dt; if (Math.hypot(h.x - o.x, h.z - o.z) < 3.6 && Math.abs(h.y - o.y) < 6) { r.i++; play('gear'); word(`${r.i}!`, o.x, o.y + 3, o.z, { col: '#ffd93b' }); if (r.i >= RACE.length) return endRace(r.z.i < RACE.length); placeHoop(); }
  const q = r.z; if (q.i < RACE.length) { const [x, z] = RACE[q.i], dx = x - p.x, dz = z - p.z, d = Math.hypot(dx, dz), lead = q.i - r.i, v = lead > 1 ? 5.5 : lead > 0 ? 7 : lead < -1 ? 13 : lead < 0 ? 10 : 8.4; p.face = turnTo(p.face, Math.atan2(dx, dz), ease(8, dt)); p.x += dx / d * v * dt; p.z += dz / d * v * dt; if (d < 2) q.i++; p.bot.moving = v; if (Math.random() < dt * 9) puff(p.x, p.y + .1, p.z, 1); }
  if (Math.hypot(h.x - o.x, h.z - o.z) > 130) { G.ui.toast('Race over! Zippy will wait for you.'); stopRace(); }
}
function stopRace() { G.race.hoop.removeFromParent(); G.race = null; const p = who.zippy; puff(p.x, p.y + 1, p.z, 6); p.x = p.home.x; p.z = p.home.z; }
function endRace(won) { stopRace(); if (won) { play('quest'); G.ui.toast('YOU WIN!'); word('WINNER!', G.hero.x, G.hero.y + 3, G.hero.z, { col: '#ffc21a', size: 3 }); if (f('raced')) gainScrap(15); setFlag('raced'); } else { G.ui.toast('So close! Zippy won by a wheel. Try again?'); play('no'); gainScrap(5); } }

// ------------------------------------------------------------------ the Old Giant
export function buildGiantFace() { const F = AT.face, y = 30; head = G.giant = { g: new T.Group(), eyes: [], open: 0, look: 0, want: f('rang') ? .16 : 0 }; head.g.position.set(F.x, y, F.z); const m = inked(giantHead()); head.g.add(m); for (const s of [-1, 1]) { const e = new T.Group(); e.position.set(s * 19, 34, 36.5); const b = inked(giantEye(), { line: null }), l = inked(giantLid()); l.position.z = .6; e.add(b, l); e.b = b; e.l = l; b.visible = false; head.g.add(e); head.eyes.push(e); } G.scene.add(head.g); }
export function stepGiant(dt) { const H = head, h = G.hero; H.open = lerp(H.open, H.want, ease(2.4, dt)); H.eyes.forEach((e, i) => { const o = i === 0 && f('rang') && !G.cut ? Math.max(H.open, .2) : H.open; e.b.visible = o > .03; e.b.position.z = -2.6 * (1 - Math.min(1, o * 1.6)); e.l.scale.y = 1 - o * .82; e.l.position.y = o * 10.5; const a = clamp((h.x - e.position.x) / 60, -1, 1), u = clamp((h.y - 64) / 60, -1, .4); e.b.rotation.set(-u * .4, a * .5, 0); }); if (f('hand') || f('heart')) { const p = G.t % 26; if (p < dt && !G.cut && G.mode === 'play' && !(h.x > 300)) { play('snore'); if (Math.hypot(h.x, h.z + 160) < 90) G.shake = Math.max(G.shake, .3); } H.g.scale.y = 1 + Math.sin(Math.min(p, 5) / 5 * Math.PI) * .012; } }
export const glow = () => { G.lit = true; };
const cam = (px, py, pz, lx, ly, lz) => ({ p: new T.Vector3(px, py, pz), l: new T.Vector3(lx, ly, lz) });
// a scene: shots of [seconds, from, to, what happens, line, who says it]. A shot stays until its line has been said.
function scene(shots, end) { G.ui.say(null); for (const s of shots) if (s[4]) ready(s[5] || 'narrator', [s[4]]); G.cut = { shots, i: -1, t: 0, end }; G.ui.film(true); }
export function skipCut() { if (G.cut && G.cut.t > .6) G.cut.t = 99; }
export function stepCut(dt) { const c = G.cut; if (c.i < 0 || c.t >= c.shots[c.i][0] && (!c.voice || c.voice.over || c.t > c.shots[c.i][0] + 8)) { c.i++; c.t = 0; if (c.i >= c.shots.length) { const e = c.end; G.cut = null; G.ui.film(false); G.ui.caption(null); e?.(); return; } const s = c.shots[c.i]; s[3]?.(); c.voice = G.ui.caption(s[4] || null, s[5]); } const [len, a, b] = c.shots[c.i]; c.t += dt; const u = clamp(c.t / len), k = u * u * (3 - 2 * u); G.cam.position.lerpVectors(a.p, b.p, k); G.cam.lookAt(a.l.x + (b.l.x - a.l.x) * k, a.l.y + (b.l.y - a.l.y) * k, a.l.z + (b.l.z - a.l.z) * k); }

function hutchScene() { const h = G.house, y = h.y, c = Math.cos(h.yaw), s = Math.sin(h.yaw), P = (f, r, u) => [h.x + s * f + c * r, y + u, h.z + c * f - s * r]; const p = (a, b) => cam(...a, ...b); scene([
  [2, p(P(9, 3, 2), P(0, 0, 1.6)), p(P(6.5, 1.5, 2), P(0, 0, 1.8)), () => { h.sleepy = true; wakeHouse(); play('rumble'); }], [2.6, p(P(9, -4, 1), P(0, 0, 3)), p(P(12, -5, 3), P(0, 0, 4)), () => { h.sleepy = false; h.mode = 'come'; h.stuck = -9; h.vy = 11; h.ground = false; play('awake'); play('boing'); word('GOOD MORNING!', h.x, y + 8, h.z, { col: '#7ed957', size: 4, life: 2 }); burst(h.x, y + 3, h.z, 24, ['#ffc21a', '#ff7ac0', '#38a7ff'], { up: 11 }); }, 'Hutch is awake!']], () => { h.mode = 'sit'; h.vx = h.vz = 0; rebuild(); G.ui.toast('Tap BUILD next to Hutch to add rooms!'); play('quest'); }); }
function handScene() { if (f('hand') || G.cut) return; const C = AT.hand, X = C.x, Z = C.z; scene([
  [2.6, cam(X + 8, 26, Z + 58, X, 24, Z - 10), cam(X, 24, Z + 50, X, 26, Z - 10), () => { play('rumble'); G.shake = 1; mood('boss'); }, 'What’s that rumbling?'],
  [3.4, cam(X - 26, 14, Z + 40, X, 30, Z - 14), cam(X + 4, 16, Z + 48, X, 32, Z - 14), () => { play('rumble'); G.shake = 1.4; awaken(); word('CRRRACK!', X, 40, Z, { col: '#ff4b3e', size: 12, life: 1.6 }); }],
  [4, cam(X + 30, 60, Z + 62, X, 26, Z - 8), cam(X, 78, Z + 66, X, 22, Z - 8), () => { setFlag('hand'); wiggle(6.5); play('quest'); }, 'It’s… it’s a HAND!'],
  [2.8, cam(X, 40, Z + 70, X, 28, Z), cam(X, 36, Z + 62, X, 28, Z), () => { word('HELLO!', X, 47, Z + 8, { col: '#38a7ff', size: 12, life: 2 }); }, 'And it’s waving at you!']], () => { mood('red'); G.ui.toast('The five towers are a GIANT HAND!'); }); }
function wonYawn(e) { setFlag('yawn'); G.ui.boss(null); mood('heart'); word('BEST NAP EVER!', e.x, e.y + 8, e.z, { col: '#7ed957', size: 4, life: 2.4 }); play('quest'); e.stays = false; e.awake = .9; say([['yawn', 'Oh! Good morning! Sorry about the pillows.'], ['yawn', 'A lady with a music box told me to sit here and keep it quiet. Go on, start it up!']]); }
function heartScene() { if (f('heart') || G.cut) return; const X = AT.heart.x; scene([
  [2, cam(X + 4, 5, -10, X, 8, -34), cam(X + 2, 5, -14, X, 11, -34), () => { play('wind_up', 4); G.shake = .3; }, 'Come on… come on…'], [3.4, cam(X, 7, -6, X, 12, -34), cam(X, 10, 8, X, 12, -34), () => { setFlag('heart'); startHeart(); play('thump'); G.shake = .8; word('BOOM boom', X, 23, -30, { col: '#ff4b7a', size: 9, life: 2.4 }); burst(X, 12, -28, 40, ['#ff7ab8', '#ffd93b', '#ffffff'], { sp: 14, up: 14 }); }, 'A giant HEART!'],
  [4.4, cam(60, 60, 128, 0, 10, 60), cam(20, 34, 118, 0, 14, 40), () => { glow(); play('quest'); for (const v of G.veins) burst(v.x, v.y + 8, v.z, 6, ['#ff7ab8', '#ffd93b']); }, 'All over the valley, the lights came back on.']], () => { mood('heart'); G.ui.toast('The heart is beating! BOOM boom!'); }); }
function wakeScene() { if (f('rang') || G.cut) return; const h = G.hero, t = G.tickPal; scene([
  [1.8, cam(6, 38, -132, 0, 36, -150), cam(4, 37, -136, 0, 37, -150), () => { t.act = () => { t.x = 0; t.z = -152; t.y = height(0, -152); t.g.position.set(0, t.y + Math.abs(Math.sin(G.t * 9)) * .5, -152); t.g.rotation.y = Math.PI; return !G.cut; }; }, 'Tick takes a deep breath…'],
  [2.4, cam(2, 36, -140, 0, 36.5, -152), cam(1.5, 36, -145, 0, 36.6, -152), () => { play('alarm'); setTimeout(() => play('alarm'), 900); setTimeout(() => play('alarm'), 1700); G.shake = .5; word('BRRRRRING!', 0, 37.4, -152, { col: '#ff4b3e', size: 5, life: 2.2 }); }],
  [3.4, cam(0, 46, -88, 0, 62, -180), cam(0, 52, -78, 0, 62, -180), () => { play('rumble'); G.shake = 1.3; head.want = .75; for (let i = 0; i < 9; i++) burst(rnd(-40, 40), 88, -168, 6, ['#5fc451', '#8bdc4f', '#a7a3c9'], { s: 1, sp: 8, spread: 5 }); }, 'The mountain opened its EYES!'],
  [3, cam(-34, 44, -96, 0, 60, -180), cam(-22, 42, -102, 0, 58, -170), () => { play('yawn'); G.shake = .8; word('MMMMM…', 0, 58, -150, { col: '#5b8fae', size: 14, life: 2.4 }); }, 'Mmmm… hello… little ones…', 'giant'],
  [4, cam(0, 48, -92, 0, 60, -180), cam(0, 46, -98, 0, 58, -180), () => { head.want = .16; play('yawn'); }, 'Five… more… minutes…', 'giant'],
  [3, cam(26, 50, -92, 0, 58, -180), cam(34, 54, -86, 0, 62, -180), () => { head.want = 0; play('snore'); G.shake = .6; word('ZZZZZZZ', 10, 92, -170, { col: '#b45cf0', size: 16, life: 2.6 }); }], [3.4, cam(-60, 80, -120, 20, 96, -205), cam(-52, 84, -124, 20, 98, -205), () => play('lullaby'), 'And far above, somebody started to sing…']], () => { setFlag('rang'); head.want = .16; G.ui.ending(); play('quest'); }); }
export { gotDog };
