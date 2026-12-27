// People, perks, captains and road events. Everything a writer or designer would want to change lives here and in data.js.
import { S } from './state.js';
const R = Math.random, pick = (a) => a[R() * a.length | 0];
// ---------- names: Malayali first names plus house names
export const BOYS = 'Abhijith,Nithin,Midhun,Athul,Gokul,Amal,Arjun,Adarsh,Ashwin,Rohith,Sanjay,Vivek,Varun,Nandu,Jishnu,Sarath,Aravind,Kiran,Jerin,Albin,Alan,Febin,Fahad,Shibin,Unni,Appu,Biju,Shaji,Jomon,Sibi,Aneesh,Sreejith,Vishnu,Akhil,Rahul,Vinod,Suresh,Rajan,Raghavan,Gopalan,Bhaskaran,Kuttan,Faisal,Shameer,Nazeer,Rasheed,Ajmal,Salim,Anwar,Basil,Eldho,Varkey,Mathai,Ouseph,Chackochan,Kunjappan,Joji,Tomy,Saji,Manoj,Prasad,Hari,Sudheer,Ratheesh,Kannan,Madhavan'.split(',');
export const GIRLS = 'Anjana,Keerthana,Sneha,Nandana,Gopika,Arya,Neha,Aleena,Merin,Haritha,Hiba,Amrutha,Meenu,Ammu,Lakshmi,Devika,Parvathy,Athira,Anjali,Aswathy,Sreekutty,Reshma,Sindhu,Bindu,Ammini,Malavika,Gouri,Shahana,Fathima,Ayisha,Nimisha,Rasiya,Rosamma,Mariamma,Annamma,Leelamma,Thresia,Kunjumol,Chinnu,Jincy'.split(',');
const HOUSE = 'Puthenveettil,Thekkedath,Kizhakkethil,Vadakkedath,Padinjarethil,Parambil,Kunnath,Valiyaveettil,Puthenpurackal,Pulickal,Kallingal,Mundakkal,Chirayil,Kaithakkal,Poovathingal,Karimpil,Plavilayil,Manjalil,Kadavil,Kulangara,Thottathil,Palathingal,Elanjikkal,Nellikkal'.split(',');
export const anyName = (g) => pick(g === 'm' ? BOYS : g === 'f' ? GIRLS : R() < .62 ? BOYS : GIRLS);
export const fullName = (g) => `${anyName(g)} ${pick(HOUSE)}`;
// a new game rolls new names; three different ones
export const WHO = () => { const hero = anyName('m'), sis = anyName('f'); let pal; do pal = anyName(); while (pal === hero || pal === sis); return { hero, pal, sis, role: 'arms' }; };
// typed names go into markup, so only plain text gets through
export const clean = (s, d = '') => String(s ?? '').replace(/[<>&"'`{}\\\u0000-\u001f\u200b-\u200c\u200e-\u200f\u202a-\u202e]/g, '').replace(/\s+/g, ' ').trim().slice(0, 24) || d;
export const say = (t) => t.replace(/\{(hero|pal|sis|queen)\}/g, (_, k) => k === 'queen' ? S.queen?.n || 'the Queen' : S.who[k]);
export const ROLES = { arms: { n: 'Shield', d: 'Stands in front of you and takes the blows.', t: 'arms' }, axe: { n: 'Axe', d: 'Hits hardest. Falls soonest.', t: 'arms' }, ranger: { n: 'Bow', d: 'Shoots from behind you.', t: 'ranger' } };
export const BARKS = {
  start: ['"Stay where I can see you, {hero}."', '"Eat first next time. I can hear your stomach."', '"Left side is mine. Always has been."', '"For {sis}. Then home."', '"If we live, you are making the chaya."'],
  save: ['"Not today, {hero}. Up."', '"Get up. {sis} is waiting."', '"I did not carry you this far to stop here."'],
  up: ['"Took you long enough."', '"I was only resting."', '"Tell nobody about this."'],
  boss: ['"That one gives the orders. Take the head."', '"Big one. When the ground glows, move."'],
  win: ['"All right?" "All right."', '"Count them. Count them twice."', '"You fight like your Amma cooks. Too much of everything."'],
};
export const bark = (k) => say(pick(BARKS[k]));
// ---------- difficulty
export const DIFF = [{ n: 'Story', hp: .8, dmg: .6, d: 'Gentle fights. For the tale.' }, { n: 'Warrior', hp: 1, dmg: 1, d: 'The way it was meant to be.' }, { n: 'Legend', hp: 1.25, dmg: 1.5, d: 'Every mistake costs a name.' }];
export const diff = () => DIFF[S?.diff ?? 1];
// ---------- hero levels: pick one of three
export const PERKS = {
  keen: { n: 'Keen Edge', d: 'Your strikes do 12% more damage.', m: 5 }, hide: { n: 'Thick Skin', d: '25 more health.', m: 5 }, wolf: { n: 'Blood Up', d: 'Each kill heals you for 8.', m: 3 },
  ripo: { n: 'Riposte', d: 'After a perfect block, your next strike hits twice as hard.', m: 2 }, ember: { n: 'Dry Tinder', d: 'Hearthfire fills 30% faster.', m: 3 }, long: { n: 'Slow Burn', d: 'Hearthfire lasts 4 seconds longer.', m: 3 },
  feet: { n: 'Light Feet', d: 'Dodging costs a third less stamina.', m: 2 }, ghost: { n: 'Smoke Step', d: 'You are untouchable for longer in a dodge.', m: 2 }, cleave: { n: 'Wide Swing', d: 'Side swings hit two more enemies.', m: 2 },
  rider: { n: 'Born Rider', d: '30% more damage from horseback.', m: 2 }, cap: { n: 'Good Captain', d: 'Your soldiers have 12% more health.', m: 4 }, drill: { n: 'Drill Yard', d: 'Your soldiers strike 10% harder.', m: 4 },
  banner: { n: 'Stand Near Me', d: 'Soldiers close to you slowly heal.', m: 2 }, fear: { n: 'Terror', d: 'Three kills in a row stagger everyone around you.', m: 1 }, giant: { n: 'Giant Killer', d: '30% more damage to captains and kings.', m: 2 },
  trade: { n: 'Silver Tongue', d: '20% more gold from every victory.', m: 2 }, mend: { n: 'Bone Setter', d: 'More of the fallen turn out to be only wounded.', m: 2 }, thorn: { n: 'Spiked Rim', d: 'Blocking hurts whoever hit you.', m: 2 },
  wind: { n: 'Second Wind', d: 'Once a battle, get up on your own.', m: 1 }, rage: { n: 'Cornered', d: 'The more hurt you are, the harder you hit.', m: 2 },
};
export const P = (k) => S?.perks?.[k] || 0;
export const need = (lv) => Math.round(9 * Math.pow(lv, 1.22));
export const offer = (campaign = true) => { const l = Object.keys(PERKS).filter(k => P(k) < PERKS[k].m && (campaign || !['trade', 'mend', 'rider'].includes(k))); const o = []; while (o.length < 3 && l.length) o.push(l.splice(R() * l.length | 0, 1)[0]); return o; };
// ---------- captains
const CAPS = {
  bandit: ['Kallan Kunjappu', 'Karadi Varkey', 'Iruttu Rajan', 'Vettukathi Vasu', 'Ottakkannan Shaji'], ash: ['Thee Mathai', 'Chaaram Bhargavan', 'Kanal Raghavan', 'Karimpuka Salim'], alder: ['Puzha Thampi', 'Valiya Kurup', 'Nadhi Ouseph'],
  skarn: ['Manju Madhavan', 'Kodumkaattu Eldho', 'Thanuppan Nazeer'], khaz: ['Kaattu Rasheed', 'Kuthira Basheer', 'Podikkaattu Sudheer'],
};
export const capName = (f, seed) => { const l = CAPS[f] || CAPS.bandit; return l[(seed ?? R() * 99 | 0) % l.length]; };
export const KING = 'Rudran Thampuran, the Ashen King';
// ---------- the hero of every place. Beat them, and they are yours to call.
// r: who rides with them, d: how the call card describes them, j: what they say when they swear
export const LORDS = {
  wick: { r: ['spear', 'spear', 'levy', 'levy', 'levy'], d: 'Brings five farmhands and spears', j: '"You fight like someone with nowhere to go back to. Fine. Come back here, then."' },
  ferry: { r: ['archer', 'archer', 'archer', 'spear'], d: 'Brings river archers', j: '"I ferried the Ashen soldiers across once, because I was afraid. Let me carry somebody better."' },
  brae: { r: ['arms', 'arms', 'spear', 'spear'], d: 'Brings heavy foot soldiers', j: '"Forty years I have held this gate. You are the first to knock."' },
  aldergate: { r: ['knight', 'arms', 'arms', 'ranger', 'ranger'], d: 'Brings knights and longbows', j: '"I will not kneel. But I will stand next to you, and that is worth more."' },
  saltmere: { r: ['archer', 'archer', 'knight'], d: 'Brings a rider and archers', j: '"My brother is in Smithfield too. You did not think you were the only one?"' },
  khazar: { r: ['knight', 'knight', 'knight', 'knight'], d: 'Brings four riders', j: '"You beat me on foot, in my own yard. My horse has not stopped laughing."' },
  red: { r: ['knight', 'knight', 'ranger'], d: 'Brings fast riders', j: '"The wind has changed. I always listen to the wind."' },
  hollow: { r: ['arms', 'spear', 'archer'], d: 'Brings northern axes', j: '"Sit. Eat. Tomorrow we can be enemies again. No? Good. I was tired of it."' },
  skarn: { r: ['arms', 'arms', 'arms', 'arms'], d: 'Brings four axemen', j: '"HA! Again! No, not now. Later. First we go and hit somebody else."' },
  wolf: { r: ['ranger', 'ranger', 'spear', 'spear'], d: 'Brings hunters', j: '"The wolves let you pass. I trust them more than I trust you, so that is enough."' },
  greyford: { r: ['arms', 'arms', 'knight', 'ranger'], d: 'Brings men who left the Crown', j: '"I kept the keys to that cellar. I have not slept in a year. Point me at the King."' },
};
// town heroes get a random name the first time a game meets them, then keep it
export const lord = (id) => { if (id === 'queen') return S.queen && { b: 0, rest: 0, ...S.lords?.queen, id, n: S.queen.n, r: ['knight', 'knight', 'ranger', 'ranger', ...(S.queen.end === 'guard' ? ['knight', 'knight'] : [])], d: 'Brings her guard, and heals everyone fighting near her' }; if (!LORDS[id]) return; if (!S.lords?.[id]?.n) { const used = Object.values(S.lords || {}).map(l => l.n?.split(' ')[0]); let n; do n = fullName(); while (used.includes(n.split(' ')[0])); setLord(id, { n }); } return full(id); };
const full = (id) => ({ b: 0, rest: 0, ...LORDS[id], ...S.lords?.[id], id });
export const setLord = (id, o) => { (S.lords ||= {})[id] = { ...S.lords[id], ...o }; };
export const allies = () => [...(S.queen?.q > 0 ? ['queen'] : []), ...S.owned.filter(id => LORDS[id])].map(lord);
export const ready = (l) => l.rest <= S.day;
// ---------- things that happen on the road. Each choice returns the line that is shown.
const gold = (n) => { S.gold = Math.max(0, S.gold + n); }, xp = (n) => S.army.forEach(x => x.xp += n), one = () => pick(S.army), first = (x) => x.n.split(' ')[0];
export const EVENTS = [
  { t: 'The chaya stall', p: 'An old man boils tea at a crossroads where no army has any business stopping. "Sit," he says. "The war will still be there."', o: [['Tea for everyone, 15 gold', () => { gold(-15); xp(1); return 'Nobody mentions the war for an hour. They march better afterwards. Everyone gains experience.'; }, s => s.gold >= 15], ['Keep walking', () => 'You can smell the cardamom for a mile.']] },
  { t: 'The snake boat race', p: 'Two villages are racing long boats down the river, a hundred oars each, everyone screaming. A man with no front teeth is conducting with a coconut.', o: [['Buy the red crew new oars for 40 gold', () => { gold(-40); S.renown += 8; return 'The red boat wins by the length of a hand. They paint your name on the side, spelled wrong.'; }, s => s.gold >= 40], ['Send your best rower', () => { const x = one(); if (!x) return 'You have nobody to send.'; x.xp += 3; return `${first(x)} pulls until both hands bleed and comes in second. The whole company carries ${first(x)} back on their shoulders.`; }, s => s.army.length > 0], ['Watch from the bank', () => { S.renown += 2; return 'A child asks if the lantern is real. You let them hold it.'; }]] },
  { t: 'An elephant in the road', p: 'It is not angry. It is just very much there. The mahout is asleep on its back.', o: [['Offer it your bananas', () => { S.renown += 4; return 'It takes all of them, considers you, and lifts one foot aside like a door. The story reaches the next village before you do.'; }], ['Go around', () => { S.t = Math.min(.99, S.t + .18); return 'Going around an elephant takes half a day.'; }]] },
  { t: 'A wounded enemy', p: 'An Ashen soldier sits against a milestone, holding his side. He is perhaps seventeen. He looks at the lantern and starts to cry.', o: [['Bind the wound and let him go', () => { S.renown += 8; return '"She keeps a light in the window," he says, before he limps away. "Your sister. Every night."'; }], ['Ask him to join you', (nw) => { if (R() < .6 && S.army.length < 60) { const x = nw('spear'); x.l = 'Once wore the grey. Does not talk about it.'; S.army.push(x); return `He thinks about it for a long time. His name is ${x.n}.`; } return 'He shakes his head. "They have my mother," he says.'; }], ['Take his purse', () => { gold(30); S.renown = Math.max(0, S.renown - 5); return 'Thirty gold. {pal} does not speak to you until evening.'; }]] },
  { t: 'The argument', p: 'Two of your people are shouting about football, or something that will one day become football. Knives have been mentioned.', o: [['Make them play it out', () => { xp(.5); return 'Eleven a side, helmets for goals. It ends 4 to 3 and nobody can remember what they were angry about.'; }, s => s.army.length > 5], ['Let {pal} handle it', () => '{pal} says one quiet sentence to each of them. You never find out what it was.']] },
  { t: 'A wedding on the road', p: 'Drums, jasmine, and four hundred people you have never met insisting that you eat.', o: [['Stay for the feast', () => { S.t = Math.min(.99, S.t + .3); xp(1.5); return 'Twenty-six dishes on a banana leaf. {pal} falls asleep sitting up. Everyone gains experience, mostly in eating.'; }], ['Leave a gift, 50 gold', () => { gold(-50); S.renown += 14; return 'The bride\'s grandmother puts her hand on your head. By nightfall the whole valley knows your name.'; }, s => s.gold >= 50], ['Bow and ride on', () => 'Someone runs after you with a parcel of sweets.']] },
  { t: 'The locked granary', p: 'The village is starving and the lord\'s granary is full. There is one guard, and he is looking the other way very hard.', o: [['Open it', () => { S.renown += 15; S.bands[0] && (S.bands[0].cool = 0); return 'Nobody cheers. They are too busy carrying. A woman presses a cooking pot into your hands because it is all she has.'; }], ['Sell the grain yourself', () => { gold(90); S.renown = Math.max(0, S.renown - 10); return 'Ninety gold. It is heavier than it should be.'; }], ['Not your fight', () => 'The guard watches you leave. So does everyone else.']] },
  { t: 'Rain', p: 'The monsoon arrives all at once, as if somebody dropped it. There is one dry barn and it will not hold everyone.', o: [['Soldiers inside, you outside', () => { S.renown += 6; xp(.5); return '{pal} comes out after an hour and sits beside you in the rain without saying anything. Then so does everybody else.'; }], ['Draw lots', () => 'It is fair. It is also very wet.']] },
  { t: 'The painted bird', p: 'A pedlar\'s tray, between needles and mirrors: a wooden bird with one red wing.', o: [['Buy it, 25 gold', () => { gold(-25); S.birds = (S.birds || 0) + 1; S.renown += 5; return S.birds > 1 ? `That makes ${S.birds}. You keep them together, in case they are lonely.` : '{sis} painted this. You would know that crooked beak anywhere.'; }, s => s.gold >= 25], ['Ask where he found it', () => '"North," he says. They always say north.']] },
  { t: 'A challenge', p: 'A wrestler sits in the road with a pot of silver. "Put me on my back," she says, "and it is yours."', o: [['Wrestle her yourself', () => { if (R() < .35 + S.lv * .05) { gold(70); return 'You have no idea how you did it. Neither does she. Seventy gold.'; } S.hx += 3; return 'You see the sky, then the ground, then the sky. You learn something, at least.'; }], ['Send {pal}', () => { if (R() < .5) { gold(70); return '{pal} wins, and will bring it up every day until you die.'; } return '{pal} loses, and asks you never to bring it up.'; }]] },
  { t: 'Deserters', p: 'Three farmhands with stolen spears step out of the trees, then see how many of you there are.', o: [['"Hungry?"', (nw) => { const n = Math.min(3, 60 - S.army.length); for (let i = 0; i < n; i++) S.army.push(nw('levy')); return 'They are. They stay. That is usually how it starts.'; }], ['Send them home with 20 gold', () => { gold(-20); S.renown += 7; return 'One of them runs back to return the spear.'; }, s => s.gold >= 20]] },
  { t: 'The letter writer', p: 'She writes letters for soldiers at one gold each. The queue is most of your army.', o: [['Pay for all of them', () => { gold(-S.army.length); xp(1); return 'It takes until dark. Nobody deserts that month.'; }, s => s.gold >= s.army.length], ['Ask her to write to {sis}', () => { S.renown += 3; return '"What shall I say?" You think about it for so long that she puts down the pen and just holds your hand.'; }]] },
];
