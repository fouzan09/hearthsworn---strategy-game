import * as THREE from 'three';
// Uniform objects shared by every material in the game.
const v3 = (x = 0, y = 0, z = 0) => ({ value: new THREE.Vector3(x, y, z) });
export const G = {
  uTime: { value: 0 }, uSunDir: v3(0.4, 0.5, 0.3), uFogCol: v3(.6, .7, .8), uFogSun: v3(1, .8, .5),
  uFog: { value: new THREE.Vector4(.004, .06, 0, 1) }, // density, height falloff, base height, max
  uWind: { value: new THREE.Vector2(.8, .3) },
  uAlb: { value: null }, uNrm: { value: null }, uBones: { value: null }, uNoise: { value: null },
  uPlayer: v3(), uCloud: { value: 0.5 }, uWet: { value: 0 }, uSnow: { value: 0 },
};
export const L = { cloth: 0, leather: 1, mail: 2, steel: 3, skin: 4, wood: 5, fur: 6, stone: 7, plaster: 8, thatch: 9, bark: 10, grass: 11, dirt: 12, rock: 13, snow: 14, shingle: 15 };
export const DENS = [2.2, 1.8, 4.5, 1.2, 3, .5, 3, .3, .35, .5, .8, .3, .3, .25, .2, .4];
export const Q = { tier: 'high', shadow: 2048, msaa: 4, grass: 42000, ssao: true, volumetric: true, reflect: true, field: 34, trees: 1, maxDpr: 2, motion: true };
export function setQuality(t) {
  Q.tier = t;
  if (t === 'low') Object.assign(Q, { shadow: 1024, msaa: 0, grass: 9000, ssao: false, volumetric: false, reflect: false, field: 20, trees: .5, maxDpr: 1.25, motion: true });
  else if (t === 'medium') Object.assign(Q, { shadow: 1536, msaa: 2, grass: 22000, ssao: true, volumetric: false, reflect: true, field: 28, trees: .8, maxDpr: 1.6, motion: true });
  else Object.assign(Q, { shadow: 2048, msaa: 4, grass: 42000, ssao: true, volumetric: true, reflect: true, field: 34, trees: 1, maxDpr: 2, motion: true });
}
export const mulberry = (a) => () => { a |= 0; a = a + 0x6D2B79F5 | 0; let t = Math.imul(a ^ a >>> 15, 1 | a); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; };
export const clamp = (x, a = 0, b = 1) => x < a ? a : x > b ? b : x;
export const lerp = (a, b, t) => a + (b - a) * t;
export const smooth = (a, b, x) => { const t = clamp((x - a) / (b - a)); return t * t * (3 - 2 * t); };
export const angDiff = (a, b) => { let d = (b - a) % (Math.PI * 2); if (d > Math.PI) d -= Math.PI * 2; if (d < -Math.PI) d += Math.PI * 2; return d; };
// value noise for CPU terrain
const H = (x, y, s) => { let h = Math.imul(x, 374761393) + Math.imul(y, 668265263) + Math.imul(s, 982451653) | 0; h = Math.imul(h ^ h >>> 13, 1274126177); return ((h ^ h >>> 16) >>> 0) / 4294967296; };
export const vnoise = (x, y, s = 1) => { const xi = Math.floor(x), yi = Math.floor(y); let fx = x - xi, fy = y - yi; fx = fx * fx * fx * (fx * (fx * 6 - 15) + 10); fy = fy * fy * fy * (fy * (fy * 6 - 15) + 10); return lerp(lerp(H(xi, yi, s), H(xi + 1, yi, s), fx), lerp(H(xi, yi + 1, s), H(xi + 1, yi + 1, s), fx), fy); };
export const fbm = (x, y, o = 5, s = 1) => { let a = .5, v = 0, n = 0; for (let i = 0; i < o; i++) { v += a * vnoise(x, y, s + i); n += a; const t = x * 1.6 - y * 1.2; y = x * 1.2 + y * 1.6; x = t; a *= .5; } return v / n; };
export const ridged = (x, y, o = 5, s = 1) => { let a = .5, v = 0, n = 0, w = 1; for (let i = 0; i < o; i++) { let r = 1 - Math.abs(vnoise(x, y, s + i) * 2 - 1); r *= r; v += a * r * w; w = clamp(r * 1.6); n += a; const t = x * 1.6 - y * 1.2; y = x * 1.2 + y * 1.6; x = t; a *= .5; } return v / n; };
