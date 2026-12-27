// The bazaar: clothes, relic weapons and mounts, and the Queen. Everything a full purse is for.
import { S } from './state.js';
import { GEAR } from './data.js';
// head: replaces the helm. add: extra pieces. boon: one small help, so clothes are a choice and not only paint
export const OUTFITS = {
  road: { n: 'The road cloak', c: 0, d: 'Red wool from home. Follows whatever armour you forge.' },
  kasavu: { n: 'Onam kasavu', c: 350, a: [.80, .74, .60], b: [.78, .50, .10], body: 'silk', head: ['head'], add: ['mundu', 'garland'], boon: 'fame', d: 'Cream cloth, gold border, fresh flowers. You earn 15% more renown.' },
  monsoon: { n: 'Monsoon green', c: 600, a: [.03, .17, .07], b: [.42, .46, .10], body: 'mail', head: ['hood'], add: [], boon: 'breath', d: 'A hooded cloak the colour of wet leaves. Stamina returns 15% faster.' },
  night: { n: 'Moonless night', c: 900, a: [.018, .02, .06], b: [.16, .18, .36], body: 'mail', head: ['hood', 'mask'], add: [], boon: 'roll', d: 'Black and indigo, face covered. Your roll keeps you safe for longer.' },
  theyyam: { n: 'Theyyam of fire', c: 1800, a: [.62, .03, .01], b: [.85, .42, .03], body: 'silk', head: ['head', 'mudi'], add: ['mundu', 'garland'], boon: 'flame', d: 'For one night the dancer becomes the god. Hearthfire fills 25% faster.' },
  asura: { n: 'Asura plate', c: 2400, a: [.10, .006, .012], b: [.05, .045, .05], body: 'plate', head: ['great', 'horns'], add: ['mantle'], boon: 'heavy', d: 'Horned, black and not here to talk. Heavy strikes hit 15% harder.' },
  raja: { n: 'The royal court', c: 3200, a: [.36, .03, .10], b: [.86, .52, .10], body: 'silk', head: ['head', 'crown'], add: ['mundu', 'mantle'], boon: 'rule', d: 'A crown and a white mantle. Your soldiers strike 8% harder for you.' },
};
export const RELICS = {
  urumi: { n: 'Urumi', c: 900, d0: 36, part: 'r_urumi', col: '#e8d9b0', rgb: [2.2, 1.9, 1.2], cd: 5, d: 'The whip sword of Kerala. Longer reach, and it bends around shields.', p: 'Whirl. Cuts everyone within four paces.' },
  himam: { n: 'Himam', c: 1400, d0: 41, part: 'r_himam', col: '#8fd8ff', rgb: [.7, 2, 3.4], cd: 8, d: 'Cold enough to smoke. Every cut slows them down.', p: 'Deep frost. Freezes everyone close to you.' },
  yakshi: { n: "Yakshi's kiss", c: 1800, d0: 43, part: 'r_yakshi', col: '#ff6fae', rgb: [3.2, .5, 1.6], cd: 8, d: 'It drinks. Every cut gives a little life back to you.', p: 'Drain. Pulls the life out of everyone near and gives it to you.' },
  agni: { n: 'Agni', c: 2200, d0: 46, part: 'r_agni', col: '#ff8a3c', rgb: [5, 1.6, .3], cd: 8, d: 'The steel never cooled. Enemies keep burning after the cut.', p: 'Wall of fire. A line of flame runs out ahead of you.' },
  minnal: { n: 'Minnal', c: 3000, d0: 50, part: 'r_minnal', col: '#b8a8ff', rgb: [1.8, 1.7, 5], cd: 9, d: 'Lightning in a sheath. Every fourth cut jumps to two more enemies.', p: 'Thunderstrike. The sky comes down on five of them.' },
  gada: { n: 'Gada', c: 3800, d0: 58, part: 'r_gada', col: '#ffcf5a', rgb: [4, 2.4, .6], cd: 9, d: 'A golden mace older than the mountain. Shields do not stop it.', p: 'Earthquake. Throws everyone around you off their feet.' },
};
export const MOUNTS = {
  chandran: { n: 'Chandran', c: 1600, spd: 13.6, coat: [.92, .92, .96], barding: 0, d: 'White as the moon, and the fastest thing on four legs.' },
  kaali: { n: 'Karinkaali', c: 2800, spd: 13, coat: [.028, .022, .024], barding: 1, ember: 1, tr: 1.7, d: 'Black, with fire under the hooves. Tramples much harder.' },
  gajam: { n: 'Gajarajan', c: 5000, spd: 7.6, coat: [.21, .195, .19], el: 1, tr: 2.2, guard: .3, d: 'A temple elephant in full gold. Slow, enormous, and nothing stays standing in front of it. You take 30% less damage up there.' },
};
export const nick = (id, n) => S?.ward?.nm?.[id] || n;
export const own = (k, id) => (S.ward[k] || []).includes(id);
export const outfit = () => OUTFITS[S?.ward?.fit] || OUTFITS.road;
export const relic = () => RELICS[S?.ward?.wp] ? { id: S.ward.wp, ...RELICS[S.ward.wp] } : null;
export const boon = (k) => outfit().boon === k ? 1 : 0;
const STD = [null, [.42, .26, .13], [.09, .06, .045], [.1, .09, .1]];
export const mount = (id = S?.ward?.mt) => MOUNTS[id] ? { id, tr: 1, ...MOUNTS[id] } : S?.gear?.horse ? { ...GEAR.horse[S.gear.horse], coat: STD[S.gear.horse], barding: S.gear.horse > 2 ? 1 : 0, tr: 1 } : null;
export const heroDmg = () => { const r = relic(); const f = GEAR.weapon[S.gear.weapon].d; return r ? Math.round(r.d0 + (f - 26) * .7) : f; };
// ---------- the Queen
export const REQ = [
  { t: 'Bring down an enemy captain', d: '"I do not need a speech. Bring one of their captains down, in the open, where people can see it."', f: () => S.stats.caps > S.queen.caps, y: '"So it can be done," she says quietly. Then, louder: "Saddle my horse."', g: 'She and her guard will ride with you when you call.' },
  { t: 'Give 500 gold to the people on the road', pay: 500, d: '"There are four hundred people sleeping under trees between here and Salisbury. I sold my earrings. It was not enough."', f: () => S.gold >= 500, y: 'She counts it twice, not because she doubts you. "Nobody has done this without asking for a title," she says, and puts a crown in your hands. "So here is a title."', g: 'The royal court outfit is yours, and 40 renown.' },
  { t: 'Hold five places under one flag', d: '"Five hearths that trust each other. That is not a war any more. That is a country."', f: () => S.owned.length >= 5, y: 'She reads the five names aloud, slowly, like a prayer she had forgotten.', g: '' },
];
