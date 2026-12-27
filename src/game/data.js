import { fullName } from './saga.js';
export const FACTIONS = {
  hallow: { name: 'Greenwith', a: [.42, .035, .02], b: [.72, .55, .28], css: '#c8442c', flag: 0 },
  alder: { name: 'Aldermark', a: [.03, .09, .30], b: [.70, .68, .60], css: '#5b86d6', flag: 3, line: 'River lords. Proud, slow to anger, slower to forgive.' },
  skarn: { name: 'The Skarn Clans', a: [.05, .16, .13], b: [.62, .58, .50], css: '#58a88e', flag: 2, line: 'Northmen who sing before they fight, and louder after.' },
  khaz: { name: 'Khazren Riders', a: [.62, .36, .04], b: [.12, .05, .16], css: '#e0a83a', flag: 0, line: 'They say a Khazren learns to ride before learning to cry.' },
  ash: { name: 'The Ashen Crown', a: [.022, .022, .025], b: [.40, .385, .36], css: '#9a9490', flag: 2, line: 'They burned Greenwith. They keep a fire that never goes out.' },
  rani: { name: 'The Queen', a: [.5, .04, .06], b: [.86, .55, .12], css: '#e8b84a', flag: 3 },
  bandit: { name: 'Reavers', a: [.13, .10, .06], b: [.22, .17, .10], css: '#a08a68', flag: 2 },
};
// cost to hire, wage per day, xp to next
export const TROOPS = {
  levy: { name: 'Levy', hp: 55, dmg: 13, arm: .02, spd: 4.4, reach: 1.9, skill: .15, cost: 12, wage: .5, xp: 1, next: ['spear', 'archer'], up: 25 },
  spear: { name: 'Spearman', hp: 75, dmg: 17, arm: .15, spd: 4.3, reach: 2.5, skill: .32, cost: 35, wage: 1, xp: 3, next: ['arms'], up: 60 },
  archer: { name: 'Archer', hp: 58, dmg: 19, arm: .05, spd: 4.6, reach: 1.7, skill: .2, cost: 40, wage: 1, xp: 3, next: ['ranger'], up: 60, bow: 1 },
  arms: { name: 'Man-at-arms', hp: 105, dmg: 23, arm: .3, spd: 4.1, reach: 1.9, skill: .5, cost: 95, wage: 2, xp: 6, next: ['knight'], up: 160 },
  ranger: { name: 'Longbow', hp: 78, dmg: 28, arm: .15, spd: 4.7, reach: 1.8, skill: .35, cost: 110, wage: 2, xp: 99, next: [], bow: 1 },
  knight: { name: 'Knight', hp: 150, dmg: 32, arm: .45, spd: 9.4, reach: 2.4, skill: .6, cost: 260, wage: 4, xp: 99, next: [], horse: 1 },
  captain: { name: 'Captain', hp: 430, dmg: 30, arm: .28, spd: 4.7, reach: 2.3, skill: .7, cost: 900, wage: 9, xp: 99, next: [], boss: 1 },
  queen: { name: 'Queen', hp: 460, dmg: 30, arm: .3, spd: 10.5, reach: 2.5, skill: .8, cost: 9000, wage: 0, xp: 99, next: [], horse: 1 },
  king: { name: 'King', hp: 1150, dmg: 38, arm: .34, spd: 4.5, reach: 2.6, skill: .8, cost: 9999, wage: 9, xp: 99, next: [], boss: 2 },
};
export const POWER = { levy: 1, spear: 1.7, archer: 1.8, arms: 3, ranger: 3, knight: 5.5, captain: 9, queen: 12, king: 24 };
export const GEAR = {
  weapon: [{ n: "Father's billhook sword", d: 26, c: 0 }, { n: 'Smithed longsword', d: 34, c: 180 }, { n: 'Aldermark steel', d: 44, c: 520 }, { n: 'Emberbrand', d: 58, c: 1300 }],
  armour: [{ n: 'Wool and leather', hp: 120, r: .05, c: 0 }, { n: 'Mail hauberk', hp: 155, r: .2, c: 220 }, { n: 'Full plate', hp: 200, r: .36, c: 700 }, { n: 'Oathplate of Greenwith', hp: 260, r: .46, c: 1600 }],
  horse: [{ n: 'On foot', c: 0 }, { n: 'Kuttan, an old plough horse', spd: 9.5, c: 150 }, { n: 'Karumban, a courser', spd: 11.5, c: 480 }, { n: 'Veeran, a barded destrier', spd: 12.6, c: 1200 }],
};
export const HEARTH = {
  hall: { n: 'Longhouse', d: ['Room for 6 more soldiers in your company.', 'Room for 12 more.', 'Room for 20 more.'], c: [120, 380, 900] },
  smithy: { n: 'Smithy', d: ['Your soldiers strike 8% harder.', '16% harder.', '25% harder.'], c: [150, 420, 950] },
  chapel: { n: 'Chapel of Names', d: ['The fallen are remembered. Hearthfire fills 20% faster.', '40% faster.', '65% faster.'], c: [100, 350, 800] },
  fields: { n: 'Fields', d: ['Greenwith earns 15 gold a day.', '35 gold a day.', '65 gold a day.'], c: [140, 400, 900] },
};
// map coords in world units; north is -z
export const PLACES = [
  { id: 'hallow', n: 'Greenwith', k: 'home', x: -6, z: 34, f: 'hallow' },
  { id: 'wick', n: 'Munno Para', k: 'village', x: 14, z: 50, f: 'alder', g: 1.0 },
  { id: 'ferry', n: 'Salisbury', k: 'village', x: -30, z: 46, f: 'alder', g: 1.1 },
  { id: 'brae', n: 'Golden Grove', k: 'castle', x: -44, z: 20, f: 'alder', g: 2.4 },
  { id: 'aldergate', n: 'Mawson Lakes', k: 'town', x: -62, z: 50, f: 'alder', g: 3.6 },
  { id: 'saltmere', n: 'Semaphore', k: 'village', x: 44, z: 34, f: 'khaz', g: 1.3 },
  { id: 'khazar', n: 'Elizabeth', k: 'town', x: 66, z: 14, f: 'khaz', g: 3.9 },
  { id: 'red', n: 'Redwood Park', k: 'castle', x: 38, z: 4, f: 'khaz', g: 2.8 },
  { id: 'hollow', n: 'Stirling', k: 'village', x: -34, z: -22, f: 'skarn', g: 1.5 },
  { id: 'skarn', n: 'Mount Lofty', k: 'castle', x: -58, z: -38, f: 'skarn', g: 3.3 },
  { id: 'wolf', n: 'Tea Tree Gully', k: 'village', x: -14, z: -52, f: 'skarn', g: 1.7 },
  { id: 'greyford', n: 'Gepps Cross', k: 'castle', x: 8, z: -8, f: 'ash', g: 3.4 },
  { id: 'cinder', n: 'Smithfield', k: 'castle', x: 40, z: -46, f: 'ash', g: 6.5, final: 1 },
];
const LINES = ['Carries a wooden horse for a son not yet born.', 'Hums while sharpening. Never the same tune.', 'Lied about being old enough.', 'Wants to see the sea once.', 'Sends every coin home.', 'Used to bake bread. Still wakes at four.', 'Is afraid of the dark, and tells no one.', 'Has buried two brothers. Asked for the front rank.', 'Writes letters for those who cannot.', 'Laughs at the worst possible moments.', 'Keeps a pressed poppy in the left boot.', 'Promised to be back before harvest.', 'Knows the name of every horse.', 'Snores like a landslide. Forgiven daily.', 'Joined for the pay. Stayed for the others.', 'Never lost at chess. Never lets anyone forget it.', 'Was a shepherd. Still counts everyone at dusk.', 'Sang at three weddings last spring.', 'Taught the camp dog to salute.', 'Has a sister the same age as yours.', 'Keeps saying the war is nearly over.', 'Gives away the good boots.', 'Prays quickly, in case.', 'Planted an apple tree the day of leaving.', 'Cannot read, but keeps the letter anyway.', 'Is saving for a boat with a blue sail.', 'Can climb any coconut tree, and will tell you so.', 'Makes chaya strong enough to wake the dead.', 'Rowed in the snake boat race. Lost by a nose.', 'Carries a jar of mango pickle from home. Shares it with nobody.', 'Promised Amma to eat on time.', 'Plays the chenda on anything that stands still.', 'Has eleven cousins in the enemy army.', 'Says one more battle, then a tea shop.', 'Folds the mundu twice before every fight.', 'Knows every shortcut. Most of them are wrong.'];
export const newSoldier = (t = 'levy') => ({ n: fullName(), t, xp: 0, l: LINES[Math.random() * LINES.length | 0], b: 0, k: 0 });
export const DEATHS = ['fell beside you', 'held the line to the last', 'did not see the blow', 'fell with your banner in sight', 'asked if we were winning', 'went down swinging', 'called a name you did not know'];
// ----- the tale. Each beat: when it plays, sky mood, lines.
export const STORY = [
  { id: 'prologue', mood: 'embers', t: 'The Night of Ash', p: ['They came to Greenwith after the harvest supper, while the bread was still warm.', 'By midnight the chapel was gone. By morning, so was everyone you had ever known.', 'You found the hearth of your own house still breathing under the ash. One ember. You put it in the lantern your sister painted.', '{sis} was fourteen. You did not find her among the dead.', 'While the ember burns, Greenwith is not over. You told yourself that until it sounded like an oath.'], end: 'Carry the ember' },
  { id: 'first', mood: 'dawn', t: 'What They Followed', p: ['After the fighting, nobody spoke for a while. Then someone set a kettle on the fire, and it became an evening.', '"{hero}," said {pal}, who had known you since you were both small enough to fit under the same umbrella. "Tell them why you carry a lantern in daylight."', 'You told them. All of it. When you finished, eight strangers moved a little closer to the light.', '"Then it is our lantern," they said. {pal} tied a red thread to the handle, so nobody could ever mistake it for somebody else\'s.'], end: 'Keep walking' },
  { id: 'fief1', mood: 'dawn', t: 'A Door With a Lock', p: ['The first night under a roof of your own, you slept on the floor out of habit.', 'A child left something on your step: a wooden bird, one wing painted red.', '{sis} painted birds like that. Always one wing. She said a bird with two perfect wings had no story.', 'You asked everyone. A pedlar had brought it, from the north road. From Ashen country.'], end: 'North, then' },
  { id: 'fief3', mood: 'night', t: 'The First Letter', p: ['It came folded inside a loaf of bread, in handwriting you taught her.', '"To whoever carries the lantern. They talk about you here. They say you are nine feet tall. I said that sounded wrong."', '"I am alive. I tend a fire. Please do not hurry. The ones who hurry die at Gepps Cross."', '"Do you still burn the porridge?"', 'You read it until the light was gone, and then you read it by the ember.'], end: 'Fold it carefully' },
  { id: 'greyford', mood: 'snow', t: 'Gepps Cross', p: ['In the cellars of Gepps Cross you found forty people chained to a wall, and every one of them was from Greenwith.', 'The miller. The chapel girl with the crooked tooth. Old Kuttappan, who had taught you to swim.', '"She did it," he said. "Your {sis}. The night they came she opened the east gate for them, so they would stop killing. She bargained. A flame-keeper for the Crown, and the rest of us left breathing."', '"She made us swear not to tell you. She said you would come for her instead of living."'], end: 'Unchain them' },
  { id: 'letter2', mood: 'dusk', t: 'The Second Letter', p: ['"So you know. I am sorry. I have practised saying it to the fire, but the fire only nods."', '"The King believes that while his flame burns he cannot lose. I have kept it alive for him every night. I think about letting it go out. I think about who would pay for it."', '"If you come, come at dawn. I will know the lantern. I will put mine in the window, so you do not have to look for me in the dark."', '"I am taller now. You will be annoyed."'], end: 'Gather everyone' },
  { id: 'queen1', mood: 'dusk', t: 'The Queen Who Walked In', p: ['She came to your fire on foot, with nine guards and a crown that had a crack in it.', '"Before the Ashen King, all of this was mine," she said. "Not the land. The looking after it."', '{pal} offered her the good log. She sat on the ground instead, next to the cook.', '"I am {queen}. I have run for eleven years. Then I heard that somebody with a lantern had stopped running, and I wanted to see what that looks like."', 'She looked at you for a long time. "Smaller than I expected," she said. "Good. So was I."'], end: 'Make room at the fire' },
  { id: 'queen2', mood: 'gold', t: 'One Crown, Two Hands', p: ['{queen} asked you to walk with her, which she had never done before. You walked to where you could see all five fires at once.', '"I used to think ruling was sitting above everyone," she said. "Then I watched you carry a boy with a broken leg for nine miles and complain about his singing."', 'She took off the crown. The crack had been filled with gold.', '"It is too heavy for one person. It always was. That is what the crack is."', 'She held it out between you, and did not let go of her side.'], end: 'Answer her' },
  { id: 'end', mood: 'gold', t: 'The Window', p: ['The Ashen King fell at sunrise. {pal} sat down on the steps and said, "Go on. This part is yours." You climbed two hundred and twelve stairs with a lantern in your hand.', 'There was a light in the window. There was a girl beside it, holding a bucket of water over a fire that had burned for three hundred years.', '"I waited," {sis} said. "I wanted you to see it go out."', 'It hissed. The room went dark except for one small ember, painted with birds.', '"You are taller," you said. "I am annoyed."', 'You walked home together. It took nine days, and {pal} complained for eight of them. In Greenwith, someone had lit all the windows.'], end: 'Remember them' },
];
export const GOALS = [
  { t: 'Drive off the reavers near Greenwith', f: s => s.stats.won >= 1, r: 60 }, { t: 'Lead 12 soldiers', f: s => s.army.length >= 12, r: 80 }, { t: 'Raise the first building in Greenwith', f: s => Object.values(s.hearth).some(x => x > 0), r: 80 },
  { t: 'Take a village or keep', f: s => s.owned.length >= 1, r: 160 }, { t: 'Ride a horse into battle', f: s => s.gear.horse > 0, r: 120 }, { t: 'Hold 3 places at once', f: s => s.owned.length >= 3, r: 260 }, { t: 'Forge a veteran: have a man-at-arms', f: s => s.army.some(a => a.t === 'arms' || a.t === 'knight'), r: 150 },
  { t: 'Reach level 4', f: s => s.lv >= 4, r: 200 }, { t: 'Win a duel against a captain', f: s => s.stats.duels >= 1, r: 300 }, { t: 'Break Gepps Cross', f: s => s.owned.includes('greyford'), r: 400 }, { t: 'Lead 30 soldiers', f: s => s.army.length >= 30, r: 400 }, { t: 'Bring {sis} home from Smithfield', f: s => s.owned.includes('cinder'), r: 1000 }, { t: 'Unite every hearth on the map', f: s => s.owned.length >= 12, r: 3000 },
  { t: 'Carry a relic weapon from the bazaar', f: s => s.ward?.wps.length > 0, r: 400 }, { t: 'Earn the full trust of the Queen', f: s => !!s.queen?.end, r: 800 }, { t: 'Ride the war elephant', f: s => s.ward?.mt === 'gajam', r: 1000 },
];
