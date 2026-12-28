// Who sounds like what. tools/voices.mjs reads this to make the recordings, and the game reads it to play them.
//   tries   the OpenAI models and voices to try, best guess first: alloy, ash, ballad, coral, echo, sage, shimmer, marin or cedar (verse with TTS only)
//   how     the direction the voice actor gets
//   pitch   the game plays the recording this much higher and faster (or lower and slower)
// AUDIO has no end date listed. OpenAI switches TTS off on January 6, 2027.
export const AUDIO = 'gpt-audio-1.5', TTS = 'gpt-4o-mini-tts';
export const CAST = {
  tick: { name: 'Tick', tries: [[TTS, 'shimmer'], [TTS, 'alloy'], [AUDIO, 'shimmer']], pitch: 1.16, how: 'You are Tick, a tiny alarm clock with legs, the hero’s best friend in a cartoon for young children. High, bright and wound up tight, as if about to ring at any moment. Quick and bouncy, thrilled about everything, with a little springy lift at the end of each sentence. Every word is easy to understand.' },
  granny: { name: 'Granny Socket', tries: [[TTS, 'sage'], [TTS, 'coral'], [AUDIO, 'sage']], how: 'You are Granny Socket, a very old robot grandmother in a cartoon for young children. A creaky, wobbly, warm old lady voice with a twinkle of mischief. Unhurried, like telling a story by the fire. She gasps at surprises, sighs fondly at naughty dogs, and savors the funny words. Every word is easy to understand.' },
  breezy: { name: 'Breezy', tries: [[TTS, 'ballad'], [TTS, 'verse'], [AUDIO, 'ballad']], pitch: 1.06, how: 'You are Breezy, a flustered robot who looks after windmills in a cartoon for young children. Breathless and fluttery, always in a flap, as if chasing a hat in the wind. Worry tumbles out in a rush, then the voice brightens with hope. Funny, never upsetting. Every word is easy to understand.' },
  gus: { name: 'Gus', tries: [[AUDIO, 'echo'], [AUDIO, 'cedar'], [TTS, 'echo']], how: 'You are Gus, a round robot shopkeeper who is also a gumball machine, in a cartoon for young children. A big, jolly market trader who loves every single thing he sells. Booming and cheerful, with a proud chuckle never far away. Every word is easy to understand.' },
  crumb: { name: 'Chef Crumb', tries: [[AUDIO, 'ash'], [AUDIO, 'cedar'], [TTS, 'verse']], how: 'You are Chef Crumb, a robot chef with a toaster for a head, in a cartoon for young children. A hammy stage comedian who thinks his own jokes are the best in the world. Set up each joke slowly and grandly, then burst out with the punch line and enjoy it far too much. Every word is easy to understand.' },
  zippy: { name: 'Zippy', tries: [[AUDIO, 'alloy'], [AUDIO, 'echo'], [TTS, 'verse']], pitch: 1.14, how: 'You are Zippy, a racing robot on one wheel in a cartoon for young children. Fast, cocky and friendly, like a kid who has had too much soda and cannot stand still. Words zoom by, but stay clear. Every word is easy to understand.' },
  prof: { name: 'Professor Dish', tries: [[AUDIO, 'ballad'], [AUDIO, 'sage'], [TTS, 'sage']], how: 'You are Professor Dish, an excitable robot scientist with a satellite dish for a head, in a cartoon for young children. Fussy, clever and easily amazed. Races through the exciting parts, then slows right down in wonder or alarm at a big discovery. Every word is easy to understand.' },
  pip: { name: 'Pip', tries: [[AUDIO, 'sage'], [AUDIO, 'coral'], [TTS, 'alloy']], pitch: 1.22, how: 'You are Pip, the smallest robot miner in a cartoon for young children. A tiny, eager, high voice, like a little kid bursting to tell you the news. Every sentence is the most exciting thing that ever happened. Every word is easy to understand.' },
  moley: { name: 'Moley', tries: [[AUDIO, 'cedar'], [AUDIO, 'ash'], [TTS, 'cedar']], pitch: 0.92, how: 'You are Moley, a big old robot miner who has just woken up, in a cartoon for young children. Deep, slow, gravelly and half asleep, but kind. He mumbles a little at first, then warms up when he talks about the mine. Every word is easy to understand.' },
  quack: { name: 'Mrs. Quackenbolt', tries: [[AUDIO, 'marin'], [AUDIO, 'coral'], [TTS, 'sage']], pitch: 1.08, how: 'You are Mrs. Quackenbolt, a robot mother duck in a cartoon for young children. A proper, fussy, loving lady who sometimes quacks by accident. Say every QUACK as a real, funny, nasal duck quack, then carry on as if nothing happened. Every word is easy to understand.' },
  miner1: { name: 'Rusty', tries: [[AUDIO, 'echo'], [AUDIO, 'ash'], [TTS, 'echo']], how: 'You are Rusty, a robot miner who has just been woken from a very strange dream, in a cartoon for young children. Dazed, relieved and a bit puzzled. Every word is easy to understand.' },
  miner2: { name: 'Nugget', tries: [[AUDIO, 'alloy'], [AUDIO, 'sage'], [TTS, 'alloy']], how: 'You are Nugget, a robot miner who has just been rescued from very dull music, in a cartoon for young children. Hugely grateful, and complaining about the music like a bored teenager. Every word is easy to understand.' },
  miner3: { name: 'Dusty', tries: [[AUDIO, 'ash'], [AUDIO, 'cedar'], [TTS, 'ballad']], how: 'You are Dusty, a robot miner who has just woken up, in a cartoon for young children. Embarrassed and sheepish. The question comes first, then the awful truth sinks in. Every word is easy to understand.' },
  yawn: { name: 'The Big Yawn', tries: [[AUDIO, 'ash'], [AUDIO, 'cedar'], [TTS, 'ash']], pitch: 0.86, how: 'You are the Big Yawn, a huge sleepy robot who has just had the best nap ever, in a cartoon for young children. A deep, slow, soft and gentle giant. Friendly and very polite, with a little yawn in the voice. Every word is easy to understand.' },
  giant: { name: 'The Old Giant', tries: [[AUDIO, 'cedar'], [AUDIO, 'ash'], [TTS, 'cedar']], pitch: 0.74, how: 'You are a robot giant as big as a mountain, waking up after a thousand years, in a cartoon for young children. Extremely deep, extremely slow, rumbling and very, very sleepy. Kind, never scary. Long pauses between the words. Every word is easy to understand.' },
  narrator: { name: 'The storyteller', tries: [[AUDIO, 'marin'], [AUDIO, 'sage'], [TTS, 'marin']], how: 'You are the storyteller in a cartoon for young children. Warm, bright and full of wonder, like a parent reading the best page of a bedtime story. Build the suspense, then share the surprise. Every word is easy to understand.' },
};
// What Granny says about the parts Hutch still needs. The game uses this too, and every mix of parts is recorded.
const PART = { foot: 'his foot, up the Scrap Stack', battery: 'a battery, from Breezy', key: 'his key. Ratchet has it. He is fast, but he loves bones' };
export const needs = parts => `Hutch still needs ${parts.map(i => PART[i]).join(', and ')}.`;
// Every line to record, exactly as it is written in the game. Never a real name: robots built by other players are read by the tablet.
const SAY = {
  tick: [
    'You’re awake! I’m Tick! I’m an alarm clock.',
    'Everybody else is sleepwalking. A good bonk wakes them right up!',
    'Trouble in two places! Red Canyon is out west, and the Crystal Quarry is out east. You pick!',
    'Uh oh. That is one big sleepyhead!',
    'When he yawns, throw his own pillows back! Bonk them, or bop him while he catches his breath.',
    'Did you hear that? The whole ground just SNORED.',
    'Let’s ask Granny Socket.',
  ],
  granny: [
    'Goodness! A robot who is wide awake!',
    'Everyone in the Cogwild is nodding off. Lights, windmills, even my old house, Hutch.',
    'Yes, Hutch is a robot. Hear him snore? He needs a foot, a battery and his wind-up key.',
    'His foot is on top of the Scrap Stack. Breezy has batteries. And that rascal dog Ratchet ran off with the key!',
    ...[['foot'], ['battery'], ['key'], ['foot', 'battery'], ['foot', 'key'], ['battery', 'key'], ['foot', 'battery', 'key']].map(needs),
    'Go on, dear. Hutch is right there. Give him a good winding!',
    'Ha! Look at you two go! Whistle, and Hutch will always come.',
    'Snoring? From the ground?',
    'Hmm. A giant hand in the canyon. A giant heart in the quarry. Pipes that look an awful lot like veins…',
    'Oh my bolts. The mountain isn’t a mountain. It’s a HEAD.',
    'We’ve been living on a giant robot! And he is fast asleep!',
    'Climb up there and wake him. Take your alarm clock!',
    'Five more minutes? For a giant, that could be a hundred years!',
    'But he’s listening now. I can feel it. And somebody up there was singing to him…',
    'Stomp safely, dear! And do wipe Hutch’s feet.',
  ],
  breezy: [
    'Oh no, oh no! My windmills have stopped!',
    'One has a lullaby speaker next to it. One needs a really good crank. And something big is asleep against the last one.',
    'Get them turning, and I’ll give you a battery and my spare glider!',
    'Three windmills. A speaker, a crank, and a sleepyhead. You can do it!',
    'They’re turning! Feel that WIND!',
    'Here is a big battery, and a glider. Jump, then hold jump in the air.',
    'Jump into the wind behind a windmill and hold on tight!',
  ],
  gus: [
    'Welcome to Gus’s! That’s me. Shiny new parts, fresh from my tummy!',
  ],
  crumb: [
    'Why did the robot go on vacation?',
    'To recharge its batteries! Ha!',
    'What is a robot’s favorite music?',
    'Heavy metal! Toast?',
    'What do you call a pirate robot?',
    'Arrrr two!',
    'Why was the robot so tired?',
    'It had a HARD DRIVE home!',
    'How do robots eat chips?',
    'One BYTE at a time!',
  ],
  zippy: [
    'I’m Zippy! I’m fast! Want to race?',
    'Go through the hoops. First one back here wins!',
    'Less talk! More ZOOM!',
    'You again? Best of a hundred!',
  ],
  prof: [
    'Aha! Another explorer! Look at those five towers!',
    'I measured them. Then I measured them again. They MOVED. About this much!',
    'Each has a beacon on top. Light all five, and we’ll see what they’re for!',
    'But rocks block the way. If only we had something heavy to stomp them. Something the size of a house…',
    'Tower tip! If a step is too high, park Hutch next to it and hop on his roof. A taller house makes a taller ladder!',
    'One tower needs a spark carried up. One has a fan. One is all bounces.',
    'That… that wasn’t a tower.',
    'That was a FINGER.',
    'Five towers. One hand. I need to sit down.',
    'You had better take my jetpack. I am never leaving the ground again!',
    'If that is a hand… then where is the rest of him?',
  ],
  pip: [
    'Hi! I’m Pip! I’m a miner! I’m little!',
    'Loudspeakers popped up and played sleepy songs, and all the big miners fell asleep.',
    'Smash the speakers! Wake up Moley! He has a DRILL!',
    'Four speakers! Follow the sleepy music!',
    'BOOM boom! BOOM boom! The lights came back!',
  ],
  moley: [
    'Hnngh. Wha? Who turned off the music?',
    'Behind those pink crystals there’s a door. A big one. And something behind it went quiet.',
    'It used to go BOOM boom. All night long. It powered every light in the valley.',
    'Take my drill, and a lamp. It’s dark in there.',
    'Hold the button to drill. Mind the goo. It’s bouncy, but it’s rude.',
    'Listen to that. BOOM boom. Best sound in the world.',
  ],
  quack: [
    'QUACK! I mean, hello! Have you seen my ducklings?',
    'Five of them! They wandered off to see the world. Town, the woods, the lake, the quarry and the canyon!',
    'Tap one, and it will follow you home.',
    'Listen for the quacks! Town, woods, lake, quarry, canyon.',
    'My babies! All five!',
    'Take this pond for Hutch. Every house needs a pond.',
    'All five! Quack, quack, quack, quack, QUACK!',
  ],
  miner1: [
    'Phew! I dreamed I was a toaster.',
  ],
  miner2: [
    'Thanks! That music was SO boring.',
  ],
  miner3: [
    'Was I snoring? I was snoring, wasn’t I.',
  ],
  yawn: [
    'Oh! Good morning! Sorry about the pillows.',
    'A lady with a music box told me to sit here and keep it quiet. Go on, start it up!',
  ],
  giant: [
    'Mmmm… hello… little ones…',
    'Five… more… minutes…',
  ],
  narrator: [
    'Hutch is awake!',
    'What’s that rumbling?',
    'It’s… it’s a HAND!',
    'And it’s waving at you!',
    'Come on… come on…',
    'A giant HEART!',
    'All over the valley, the lights came back on.',
    'Tick takes a deep breath…',
    'The mountain opened its EYES!',
    'And far above, somebody started to sing…',
  ],
};
export const LINES = Object.entries(SAY).flatMap(([who, lines]) => lines.map(line => [who, line]));
// The name of a recording. It follows from the words, so a line that is rewritten falls back to the tablet's voice until it is recorded again.
export function clipId(who, line) { let h = 0x811c9dc5; for (const c of who + '|' + line) h = Math.imul(h ^ c.codePointAt(0), 0x01000193) >>> 0; return who + '-' + h.toString(36); }
