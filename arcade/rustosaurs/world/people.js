// Everyone you can talk to.
//   voice   [pitch, speed] for the voice that reads their lines out loud
//   talk    story moments, in order. A moment happens once, the first time all of `need` is true and it has not happened yet.
//             lines   what they say. {me} is who they are talking to, {other} is the other hero
//             gives   see give() in game.js: bolts, hat, item, map ...      pick  a question with pictures; the answer is kept forever
//   chat    what they say the rest of the time: [need, line]. Only lines whose need is true are used.
// `need` is written exactly like the goals in a place: { told: 'fern-1' }, { item: ['honk', 3] }, { freed: ['thorn', 1] } ... or a list of them.
export const PEOPLE = {
  fern: { model: 'fern', name: 'Granny Fern', voice: [.75, .88], talk: [
    { id: 'fern-1', lines: ['Oh {me}, thank goodness! The big egg is gone! It was going to hatch any day now!', 'Somebody left rusty footprints. Follow them, quick! Pip might have seen something.'] },
    { id: 'fern-2', need: { told: 'hatched' }, lines: ['Look at that little face! You did it, {me}. You brought our baby home.', 'That thief dropped this. It is half of a map! I wonder who has the other half?', 'And this was my hat when I was young and wild. It is yours now.'], gives: { map: 'a', hat: 'flower' } },
    { id: 'fern-3', need: [{ map: 'a' }, { map: 'b' }], lines: ['Both halves of the map! It shows a fort, floating far away. You will need a rocket to get there.', 'There is a broken one on Crash Island. Take the train!'] },
    { id: 'fern-4', need: { told: 'rustler-1' }, lines: ['You brought the thief home for supper? Good. Nobody steals eggs when they have somebody to eat with.'], gives: { bolts: 25 } },
  ], chat: [
    [{}, 'I am three hundred and nine years old. Do I look it?'], [{}, 'Did you eat something, {me}? You look thin. Have a leaf.'], [{ home: ['one', 2] }, 'What a fine house that is over there! In my day we slept in a puddle.'],
    [{ told: 'hatched' }, 'That baby followed me to the pond today and sneezed on a frog.'], [{ freed: ['thorn', 1] }, 'Thornback and I went to school together, you know. She always won at bonking.'], [{ freed: ['rex', 1] }, 'You freed the king of Crash Island? With a STICK?'],
    [{ told: 'rustler-1' }, 'The Rustler comes for tea on Tuesdays now. He brings his own magnet. All my spoons are missing.'], [{ visited: 'harbor' }, 'You smell of fish. Have you been to see the robots?'],
  ] },
  pip: { model: 'pip', name: 'Pip', voice: [1.9, 1.15], talk: [
    { id: 'pip-1', need: { told: 'fern-1' }, lines: ['I saw him I saw him I SAW him! A man with a magnet on his hat!', 'The egg went WHOOSH, right over the hedge! And he left his little rustlings here to stop us.', 'They are in the berry field. They steal your bolts! Go and bonk them!'] },
    { id: 'pip-2', need: { bonked: ['rustling', 4] }, lines: ['You bonked them ALL? You are the best bonker in the whole Hollow!', 'You should build a real house, {me}. You have got loads of bolts!'], gives: { bolts: 12 } },
    { id: 'pip-3', need: { home: ['one', 1] }, lines: ['WOW! Your house has a DOOR! Can I come in? Can I live there? Just kidding. Maybe.', 'I found out where he took the egg. Through the gate, into Thornwood! But Moss is asleep in the gateway. Nobody can wake Moss.', 'Only honkberries can. They are SO loud. Find three!'] },
  ], chat: [
    [{}, 'Watch this! I can hop on one leg! Okay, I can not.'], [{}, 'When I grow up I want to be a train.'], [{}, 'I bet you can not bounce to the top of that rock. I bet you can not!'], [{ told: 'hatched' }, 'I am teaching the baby to roar. So far it can burp.'],
    [{ home: ['one', 1] }, 'Can I sleep over at your house? I only snore a lot.'], [{ visited: 'harbor' }, 'Did you see {other}? Tell {other} I said ROAR.'], [{ freed: ['thorn', 1] }, 'Thornback let me sit on her nose!'], [{ told: 'rustler-1' }, 'The Rustler let me wear the magnet hat. I am stuck to the lamp post. Send help.'],
  ] },
  moss: { model: 'moss', name: 'Moss', voice: [.45, .75], sleeps: { not: { told: 'moss-1' } }, talk: [
    { id: 'moss-1', need: { item: ['honk', 3] }, lines: ['HONK! HONK! HOOOONK!', 'Huh? Wha? Is it breakfast?', 'The egg? Oh dear. Something big went by in the night. I thought it was a dream about soup.', 'Old Thornback lives in there. She is all covered in rust, and she is very, very cross.', 'You can not bonk her with a little stick. Here, {me}. I grew this one myself.'], gives: { bonker: 'carrot' } },
    { id: 'moss-2', need: { told: 'hatched' }, lines: ['A baby! I shall plant it a flower. Then I shall have a nap. Naps are good for flowers.', 'Here. I dug this up, and it is no use to a gardener.'], gives: { bolts: 20 } },
  ], chat: [
    [{ not: { told: 'moss-1' } }, 'Zzzzz... just five more minutes... zzzz...'], [{ told: 'moss-1' }, 'I am watching this flower grow. It is very exciting. Do not blink.'], [{ told: 'moss-1' }, 'Did you know mushrooms are bouncy? I found out by falling off my roof.'], [{ told: 'moss-1' }, 'I water the plants. The plants water me. It is a good life.'], [{ told: 'moss-2' }, 'The baby ate my hat. I grew another one.'],
  ] },
  thornmum: { model: 'thorn', name: 'Thornback', voice: [.55, .85], big: true, talk: [
    { id: 'thorn-1', lines: ['Ahhh. That is better. I can see again! Thank you, little one.', 'The man with the magnet covered me in rust when I chased him. I was only trying to get my egg back.', 'My egg! It rolled into the long grass when he ran away. Would you carry it home to the nest? My paws are too big.'] },
  ], chat: [[{}, 'You are always welcome in my wood, {me}. Mind the thorns.'], [{ told: 'hatched' }, 'My baby likes you best. I am only a little bit jealous.']] },
  snailby: { model: 'snailby', name: 'Snailby', voice: [1.15, .72], shop: true, talk: [
    { id: 'snail-1', lines: ['Hello! I am Snailby. I carry my house on my back, so I know all about houses.', 'Bring me bolts and I will teach you to make beds, pianos, even a toilet that flushes!'] },
  ], chat: [[{}, 'Take your time. I always do.'], [{}, 'I would have been here sooner, but I am a snail.'], [{ own: 'toilet' }, 'How is the toilet? Good flush?'], [{ told: 'rustler-1' }, 'I have some new things from the Rustler. They are a bit odd. So is he.']] },
  barnacle: { model: 'barnacle', name: 'Captain Barnacle', voice: [.6, .95], talk: [
    { id: 'barn-1', lines: ['Ahoy, {me}! Did ye see that? The big bulb is gone from the lighthouse, and a crab has got it!', 'With no light, the boats keep bumping into the pier. Bonk! Bonk! All night long!', 'We will need new parts for the lamp. Ask Tilly the toaster. She can fix anything that gets hot.'] },
    { id: 'barn-2', need: [{ item: ['lens', 3] }, { home: ['two', 1] }], lines: ['Ye found all the pieces! Now all we need is the bulb. And I know who has it.', 'Captain Clank! The biggest, rustiest crab in the sea. He sits on the sandbar and shines it in his own face.', 'I will drop the bridge for ye. And take me old anchor! Bonk him when he is dizzy!'], gives: { bonker: 'anchor' } },
    { id: 'barn-3', need: { told: 'lit' }, lines: ['Would ye look at that! I can see me own beard!', 'I fished this out of the water. Half a map! Somebody else must have the other half.', 'And every captain needs a hat. Ye have earned it, Captain {me}.'], gives: { map: 'b', hat: 'captain' } },
    { id: 'barn-4', need: [{ map: 'a' }, { map: 'b' }], lines: ['Both halves of the map! That is the Junk Fort, that is, floating up past the clouds. Ye need a rocket.', 'There be a broken one on Crash Island. All aboard the train!'] },
    { id: 'barn-5', need: { told: 'rustler-1' }, lines: ['So the magnet man lives here now, eh? Aye, well. Everybody deserves a harbor.'], gives: { bolts: 25 } },
  ], chat: [
    [{}, 'I once caught a fish THIS big. Then it caught me.'], [{}, 'I am made of brass, me. I went green in one spot, and I called it me beard.'], [{ told: 'lit' }, 'Not one boat has bumped the pier today. I almost miss it. Bonk!'], [{ freed: ['crab', 1] }, 'Clank is a good lad now. He holds the rope, and only cuts it sometimes.'],
    [{ home: ['two', 2] }, 'That be a proper house, {me}! All it needs is a plank.'], [{ visited: 'hollow' }, 'You have leaves in yer hair. Been to see the dinosaurs?'],
  ] },
  tilly: { model: 'tilly', name: 'Tilly', voice: [1.6, 1.2], talk: [
    { id: 'tilly-1', need: { told: 'barn-1' }, lines: ['I would love to help, but look! Boing! No boing! I can not pop! Somebody pulled out my springs!', 'It was those sneaky rustlings. There are three springs. Please find them, {me}! I have had toast stuck in me since Monday.'] },
    { id: 'tilly-2', need: { item: ['spring', 3] }, lines: ['Oh! Oh oh oh! BOING! That feels so GOOD!', 'Have some toast! Now, the lamp. It broke into three pieces, and Bucket buried them. He buries everything.', 'Follow Bucket, and bonk the ground where he barks!'], gives: { bolts: 15, hearts: 1 } },
    { id: 'tilly-3', need: { item: ['lens', 3] }, lines: ['All three pieces! Give me a minute. Bzzt. Ding! All fixed.', 'While it cools down, why not build yourself a real house? That tent has a crab in it.'], gives: { bolts: 15 } },
  ], chat: [
    [{}, 'White, brown, or on fire?'], [{ told: 'tilly-2' }, 'Boing! Sorry. Boing! I just love it so much. Boing!'], [{ told: 'tilly-2' }, 'I made you a sandwich, but it is just toast, with toast in it.'], [{ told: 'lit' }, 'It is so bright! I can see all my crumbs!'], [{ told: 'rustler-1' }, 'The Rustler said sorry about my springs. I made him a very big toast.'],
  ] },
  bucket: { model: 'bucket', name: 'Bucket', voice: [1.3, 1.3], dog: true, talk: [], chat: [[{}, 'Woof! Clank clank! Woof!'], [{}, 'Arf! Beep! Arf!'], [{ item: ['lens', 3] }, 'Woof! (He would like to bury your shoes.)']] },
  clank: { model: 'crab', name: 'Captain Clank', voice: [.7, 1.05], big: true, talk: [
    { id: 'clank-1', lines: ['Phew! It was SO itchy under all that rust!', 'I only wanted the light because I am scared of the dark. Snip snip. Sorry.', 'Take it back to the lighthouse. If it shines on me too, then I will not need my own.'] },
  ], chat: [[{}, 'High five! Oh. Sorry. Low five? Sorry. Wave from over there.'], [{ told: 'lit' }, 'The light goes round, and round, and it says goodnight to me every time.']] },
  rustler: { model: 'rustler', name: 'The Rustler', voice: [.95, 1.1], shop: 'odd', talk: [
    { id: 'rustler-1', lines: ['My machine! My beautiful machine! Now I have got nothing. Again.', 'I live all alone up here, {me}. Nobody ever comes to my house. I even have two chairs.', 'I took the egg because I wanted a friend. I took the bulb because it is dark. I did it all wrong, didn\'t I?'],
      pick: { id: 'rustler', ask: 'What do you do?', of: [['heart', 'Give him a hug'], ['f-table', 'Ask him to supper'], ['chicken', 'Give him a rubber chicken']] },
      after: ['Really? For ME? *sniff* I have got something in my eye. I think it is a bolt.', 'Can I come and live with you all? I can make furniture! It is mostly silly furniture.'], gives: { own: 'magnet', bolts: 60 } },
    { id: 'rustler-2', need: { told: 'rustler-1' }, lines: ['Look at me! I have NEIGHBORS! I said good morning to somebody, and they said it BACK!'] },
  ], chat: [[{ told: 'rustler-1' }, 'I only stole one thing today, and I gave it back before lunch.'], [{ told: 'rustler-1' }, 'My magnet hat is off. See? Ow. Okay, a spoon.'], [{ told: 'rustler-1' }, 'Do you want to come to my house? I have two chairs!'], [{ told: 'rustler-1' }, 'I am sorry I called you a pest. You are only a bit of a pest.']] },
  // the brother you are not playing lives in his own village and remembers what you both did
  hero: { voice: [1.45, 1.05], talk: [], chat: [[{}, 'Hi {me}! Come and see my house!'], [{}, 'Race you to the train!'], [{}, 'I am guarding my house. From crabs, mostly.'], [{ freed: ['thorn', 1] }, 'Did you really bonk Thornback? Were you scared? I would not be scared.'], [{ freed: ['crab', 1] }, 'I heard about the giant crab! Did he pinch you?'], [{ fixed: true }, 'You fixed the ROCKET? Can I drive?'], [{ told: 'rustler-1' }, 'Do you think the Rustler can make me a magnet hat?']] },
};
