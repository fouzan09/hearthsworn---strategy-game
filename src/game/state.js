import { Preferences } from '@capacitor/preferences';
import { newSoldier, HEARTH, TROOPS, POWER, GEAR, PLACES } from './data.js';
import { WHO, fullName, P } from './saga.js';
const KEY = 'hearthsworn-save-1'; export let S = null;
export const fresh = () => ({ v: 1, day: 1, t: .3, gold: 90, renown: 0, army: [0, 1, 2, 3, 4, 5, 6, 7].map(i => newSoldier(i < 6 ? 'levy' : i === 6 ? 'spear' : 'archer')), gear: { weapon: 0, armour: 0, horse: 0 }, hearth: { hall: 0, smithy: 0, chapel: 0, fields: 0 }, pos: [-2, 38], owned: [], told: [], goal: 0, fallen: [], lit: 0, garrison: {}, who: WHO(), lv: 1, hx: 0, pts: 0, perks: {}, diff: 1, pn: {}, lords: {}, stats: { won: 0, lost: 0, kills: 0, parry: 0, best: 0, duels: 0, caps: 0 }, named: 1, seen: {}, done: false, pend: [], ward: { fits: ['road'], fit: 'road', wps: [], wp: null, mts: [], mt: null, nm: {} }, queen: null, seed: Math.random() * 1e6 | 0 });
// older saves gain the new fields, and everyone gets a proper name
const mend = (s) => { const f = fresh(), old = !s.named; for (const k in f) if (s[k] === undefined) s[k] = f[k]; for (const k in f.ward) s.ward[k] ??= f.ward[k]; for (const k in f.stats) s.stats[k] ??= 0; if (old) { for (const x of [...s.army, ...s.fallen]) x.n = fullName(); for (const k in s.rec || {}) for (const x of s.rec[k].l) x.n = fullName(); s.askWho = 1; } return s; };
export const setS = (s) => { S = s; for (const p of PLACES) { p.n0 ||= p.n; p.n = s.pn?.[p.id] || p.n0; } };
let mem = null;
export async function load() { try { const r = await Preferences.get({ key: KEY }); if (r.value) return mend(JSON.parse(r.value)); } catch (e) { } return mem; }
export async function save() { if (!S || S.tmp || !S.told.length) return; mem = S; try { await Preferences.set({ key: KEY, value: JSON.stringify(S) }); } catch (e) { } }
export async function getPref(k, d) { try { const r = await Preferences.get({ key: 'hs-' + k }); return r.value ? JSON.parse(r.value) : d; } catch (e) { return d; } }
export async function setPref(k, v) { try { await Preferences.set({ key: 'hs-' + k, value: JSON.stringify(v) }); } catch (e) { } }
export const cap = () => 14 + Math.floor(S.renown / 25) + [0, 6, 12, 20][S.hearth.hall];
export const wages = () => Math.round(S.army.reduce((a, x) => a + TROOPS[x.t].wage, 0));
export const income = () => [0, 15, 35, 65][S.hearth.fields] + S.owned.length * 16 + (S.queen?.end === 'rule' ? 80 : 0);
export const power = (list) => list.reduce((a, x) => a + POWER[x.t || x], 0);
export const heroPower = () => 8 + S.lv * .9 + S.gear.weapon * 2.5 + S.gear.armour * 2.5 + (S.ward?.mt ? 5 : S.gear.horse) + (S.ward?.wp ? 4 : 0);
export const hp = () => GEAR.armour[S.gear.armour].hp + P('hide') * 25;
