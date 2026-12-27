// Body movement. Nothing here is a recorded clip: feet are planted on the real ground and solved back to the hip,
// weapons follow an authored path of grip + blade + edge and the arm is solved to hold them, everything else is sprung.
import { clamp, lerp, smooth, angDiff } from '../gfx/globals.js';
import { J, PAR, HJ, EJ, HPAR } from './models.js';
export const W = 48; // 16 bones * 3 texels
export const ATK_T = { wind: .26, strike: .17, rec: .34 };
const { sin, cos, sqrt, abs, max, min, PI, atan2, exp } = Math, TAU = PI * 2;
const m3 = (o, x, y, z) => { const a = cos(x), b = sin(x), c = cos(y), d = sin(y), e = cos(z), f = sin(z); o[0] = c * e + d * b * f; o[1] = d * b * e - c * f; o[2] = d * a; o[3] = a * f; o[4] = a * e; o[5] = -b; o[6] = c * b * f - d * e; o[7] = d * f + c * b * e; o[8] = c * a; return o; }; // Ry*Rx*Rz
const mul = (o, a, b) => { for (let i = 0; i < 3; i++) for (let j = 0; j < 3; j++) o[i * 3 + j] = a[i * 3] * b[j] + a[i * 3 + 1] * b[3 + j] + a[i * 3 + 2] * b[6 + j]; return o; };
const L9 = new Float32Array(9), V = [0, 0, 0];
// bone matrix from a z axis (kept) and a rough y axis
function basisZY(o, zx, zy, zz, yx, yy, yz) {
  let l = 1 / (sqrt(zx * zx + zy * zy + zz * zz) || 1); zx *= l; zy *= l; zz *= l; let d = yx * zx + yy * zy + yz * zz; yx -= zx * d; yy -= zy * d; yz -= zz * d; l = sqrt(yx * yx + yy * yy + yz * yz);
  if (l < 1e-3) { yx = zy; yy = -zx; yz = 0; if (abs(yx) + abs(yy) < 1e-3) yx = 1; l = sqrt(yx * yx + yy * yy); } yx /= l; yy /= l; yz /= l;
  o[0] = yy * zz - yz * zy; o[3] = yz * zx - yx * zz; o[6] = yx * zy - yy * zx; o[1] = yx; o[4] = yy; o[7] = yz; o[2] = zx; o[5] = zy; o[8] = zz; return o;
}
// from a y axis (kept) and a rough x axis
function basisYX(o, yx, yy, yz, xx, xy, xz) {
  let l = 1 / (sqrt(yx * yx + yy * yy + yz * yz) || 1); yx *= l; yy *= l; yz *= l; const d = xx * yx + xy * yy + xz * yz; xx -= yx * d; xy -= yy * d; xz -= yz * d; l = sqrt(xx * xx + xy * xy + xz * xz);
  if (l < 1e-3) { xx = yz; xy = 0; xz = -yx; if (abs(xx) + abs(xz) < 1e-3) xx = 1; l = sqrt(xx * xx + xz * xz); } xx /= l; xy /= l; xz /= l;
  o[0] = xx; o[3] = xy; o[6] = xz; o[1] = yx; o[4] = yy; o[7] = yz; o[2] = xy * yz - xz * yy; o[5] = xz * yx - xx * yz; o[8] = xx * yy - xy * yx; return o;
}
// ---- controls: everything above the legs is 30 numbers, sprung towards a target
// 0-2 pelvis rx ry rz | 3-5 chest | 6-8 head | 9-11 pelvis offset | 12-14 grip | 15-17 blade | 18-20 edge | 21-23 left hand | 24-26 shield face | 27-29 shield up
const NC = 30;
export class Rig {
  constructor(horse) {
    this.horse = horse; this.J = horse === 2 ? EJ : horse ? HJ : J; this.P = horse ? HPAR : PAR; this.n = 16; this.a = new Float32Array(NC); this.v = new Float32Array(NC); this.t = new Float32Array(NC); this.a[16] = this.a[20] = this.a[26] = this.a[28] = 1; this.fresh = 1;
    this.R = Array.from({ length: 16 }, () => new Float32Array(9)); this.pos = Array.from({ length: 16 }, () => [0, 0, 0]);
    this.ft = Array.from({ length: horse ? 4 : 2 }, () => ({ x: 0, y: 0, z: 0, yaw: 0, p: 0, st: 1, ox: 0, oy: 0, oz: 0, fx: 0, fz: 0, fy: 0, k: 0 })); this.loco = 0; this.vx = this.vz = this.lx = this.lz = 0; this.ax = this.az = 0; this.spin = 0;
  }
  // damped spring that cannot blow up, whatever the frame time
  spring(i0, i1, w, z, dt) { const { a, v, t } = this, q = w * w * dt, d = 1 / (1 + 2 * z * w * dt + q * dt); for (let i = i0; i < i1; i++) { v[i] = (v[i] + q * (t[i] - a[i])) * d; a[i] += v[i] * dt; } }
  child(i, rx, ry, rz) { const p = this.P[i], r = this.R[p], pp = this.pos[p], j = this.J[i], pj = this.J[p], s = this.s, q = this.pos[i]; m3(L9, rx, ry, rz); mul(this.R[i], r, L9); const dx = (j[0] - pj[0]) * s, dy = (j[1] - pj[1]) * s, dz = (j[2] - pj[2]) * s; q[0] = pp[0] + r[0] * dx + r[1] * dy + r[2] * dz; q[1] = pp[1] + r[3] * dx + r[4] * dy + r[5] * dz; q[2] = pp[2] + r[6] * dx + r[7] * dy + r[8] * dz; }
  attach(i) { const p = this.P[i], r = this.R[p], pp = this.pos[p], j = this.J[i], pj = this.J[p], s = this.s, q = this.pos[i], dx = (j[0] - pj[0]) * s, dy = (j[1] - pj[1]) * s, dz = (j[2] - pj[2]) * s; q[0] = pp[0] + r[0] * dx + r[1] * dy + r[2] * dz; q[1] = pp[1] + r[3] * dx + r[4] * dy + r[5] * dz; q[2] = pp[2] + r[6] * dx + r[7] * dy + r[8] * dz; }
  // two bones to a world target; the joint bends towards the pole. sg: -1 knees, +1 elbows and hocks
  ik(a, tx, ty, tz, px, py, pz, sg) {
    const b = a + 1, S = this.pos[a], j = this.J, s = this.s, la = (this['l' + a] ||= Math.hypot(j[b][0] - j[a][0], j[b][1] - j[a][1], j[b][2] - j[a][2])) * s, lb = (this['l' + b] ||= Math.hypot(j[b + 1][0] - j[b][0], j[b + 1][1] - j[b][1], j[b + 1][2] - j[b][2])) * s;
    let hx = tx - S[0], hy = ty - S[1], hz = tz - S[2], D = sqrt(hx * hx + hy * hy + hz * hz) || 1e-3; hx /= D; hy /= D; hz /= D; D = clamp(D, abs(la - lb) + .12 * la, (la + lb) * .9985);
    const d = px * hx + py * hy + pz * hz; px -= hx * d; py -= hy * d; pz -= hz * d; let l = sqrt(px * px + py * py + pz * pz); if (l < 1e-3) { px = 0; py = -hz; pz = hy; l = sqrt(py * py + pz * pz) || 1; } px /= l; py /= l; pz /= l;
    const c = clamp((la * la + D * D - lb * lb) / (2 * la * D), -1, 1), q = sqrt(1 - c * c), ux = hx * c + px * q, uy = hy * c + py * q, uz = hz * c + pz * q; const X = sg * (hy * pz - hz * py), Y = sg * (hz * px - hx * pz), Z = sg * (hx * py - hy * px);
    const E = this.pos[b], F = this.pos[b + 1]; E[0] = S[0] + ux * la; E[1] = S[1] + uy * la; E[2] = S[2] + uz * la; F[0] = S[0] + hx * D; F[1] = S[1] + hy * D; F[2] = S[2] + hz * D;
    basisYX(this.R[a], -ux, -uy, -uz, X, Y, Z); basisYX(this.R[b], E[0] - F[0], E[1] - F[1], E[2] - F[2], X, Y, Z);
  }
  root(x, y, z, yaw, s, rx = 0, rz = 0) { this.s = s; const a = this.a, c = cos(yaw), d = sin(yaw), q = this.pos[0], ox = a[9], oz = a[11]; m3(this.R[0], a[0] + rx, a[1] + yaw, a[2] + rz); q[0] = x + (c * ox + d * oz) * s; q[1] = y + (this.J[0][1] + a[10]) * s; q[2] = z + (-d * ox + c * oz) * s; }
  world(b, x, y, z) { const r = this.R[b]; V[0] = r[0] * x + r[1] * y + r[2] * z; V[1] = r[3] * x + r[4] * y + r[5] * z; V[2] = r[6] * x + r[7] * y + r[8] * z; return V; }
  at(b, x, y, z) { const q = this.pos[b], j = this.J[b], s = this.s; this.world(b, x - j[0], y - j[1], z - j[2]); V[0] = q[0] + V[0] * s; V[1] = q[1] + V[1] * s; V[2] = q[2] + V[2] * s; return V; }
  // arms: the right hand holds the weapon exactly where the pose says, the left holds a shield, a haft, a bow or nothing
  arms(look, grab, draw) {
    const a = this.a, R = this.R, s = this.s; this.attach(3); this.attach(6);
    let v = this.world(1, a[15], a[16], a[17]); const bx = v[0], by = v[1], bz = v[2]; v = this.world(1, a[18], a[19], a[20]); basisZY(R[8], bx, by, bz, -v[0], -v[1], -v[2]); v = this.at(1, a[12], a[13], a[14]); const gx = v[0], gy = v[1], gz = v[2]; v = this.world(8, 0, -.045, .012); const wx = gx - v[0] * s, wy = gy - v[1] * s, wz = gz - v[2] * s; v = this.world(1, -.75, -.62, -.42); this.ik(6, wx, wy, wz, v[0], v[1], v[2], 1); // elbow out, down, back
    const e = this.pos[8]; let lx, ly, lz; if (grab) { v = this.world(8, 0, -.045, .012 + grab); lx = e[0] + v[0] * s; ly = e[1] + v[1] * s; lz = e[2] + v[2] * s; } else { v = this.at(1, a[21], a[22], a[23]); lx = v[0]; ly = v[1]; lz = v[2]; }
    v = this.world(1, .75, -.62, -.42); this.ik(3, lx, ly, lz, v[0], v[1], v[2], 1); const h = this.pos[5], F = R[15], n = this.pos[15];
    if (grab) { const r = R[8]; R[5].set(r); }
    else if (look.bow) { v = this.world(1, a[27], a[28], a[29]); const ux = v[0], uy = v[1], uz = v[2]; v = this.world(1, a[24], a[25], a[26]); basisYX(R[5], -v[0], -v[1], -v[2], uy * v[2] - uz * v[1], uz * v[0] - ux * v[2], ux * v[1] - uy * v[0]); const q = draw * .5; const f = v; f[0] = v[0]; const m = this.world(5, .001, -.045 + .12 + q, .012); n[0] = h[0] + m[0] * s; n[1] = h[1] + m[1] * s; n[2] = h[2] + m[2] * s; F.set(R[5]); if (this.nock < 1) for (let i = 0; i < 9; i++) F[i] *= max(.001, this.nock); if (draw > .02) { this.ik(6, n[0], n[1], n[2], ...this.world(1, -.9, .1, -.5), 1); R[8].set(R[7]); } }
    else R[5].set(R[4]);
    if (look.shield) { v = this.world(1, a[24], a[25], a[26]); const nx = v[0], ny = v[1], nz = v[2]; v = this.world(1, a[27], a[28], a[29]); basisYX(F, v[0], v[1], v[2], nx, ny, nz); n[0] = h[0] + F[0] * .04 * s; n[1] = h[1] + F[3] * .04 * s; n[2] = h[2] + F[6] * .04 * s; }
  }
  // skinning matrices. Bone 15 is the shield (pivot at its centre) or the nock of the bow
  write(out, row, look, snap, w) {
    const s = this.s; for (let i = 0; i < 16; i++) { if (i === 15 && !this.horse && !look?.shield && !look?.bow) break; const j = i === 15 && !this.horse ? look.shield ? SHP : NKP : this.J[i], r = this.R[i], q = this.pos[i], o = (row * W + i * 3) * 4; for (let k = 0; k < 3; k++) { const A = r[k * 3], B = r[k * 3 + 1], C = r[k * 3 + 2]; out[o + k * 4] = A * s; out[o + k * 4 + 1] = B * s; out[o + k * 4 + 2] = C * s; out[o + k * 4 + 3] = q[k] - (A * j[0] + B * j[1] + C * j[2]) * s; } }
    if (snap) { const o = row * W * 4; for (let i = 0; i < W * 4; i++) out[o + i] = lerp(snap[i], out[o + i], w); }
  }
  point(b, lx, ly, lz, s = 1) { const r = this.R[b], q = this.pos[b], j = this.J[b]; lx -= j[0]; ly -= j[1]; lz -= j[2]; return [q[0] + (r[0] * lx + r[1] * ly + r[2] * lz) * s, q[1] + (r[3] * lx + r[4] * ly + r[5] * lz) * s, q[2] + (r[6] * lx + r[7] * ly + r[8] * lz) * s]; }
}
const SHP = [.285, 1.0, .02], NKP = [.226, .955, .012];
// ---- poses: [grip, blade, edge, left hand, shield face, shield up]
const P = (g, b, e, l = [.24, 1.17, .3], n = [.35, .05, 1], u = [.08, 1, .05]) => [...g, ...b, ...e, ...l, ...n, ...u];
const POSE = {
  ready: P([-.33, 1.13, .27], [.1, .84, .52], [0, -.52, .84], [.17, 1.2, .35]), relax: P([-.27, .87, .07], [-.12, -.42, .9], [0, -.9, -.42], [.27, .9, .06], [.95, 0, .3]),
  run: P([-.33, 1.02, .12], [-.12, .5, .84], [0, -.85, .5], [.27, 1.1, .2], [.75, .05, .65]), trail: P([-.42, .94, -.06], [-.42, -.3, -.8], [-.5, -.75, .4], [.26, 1.12, .24], [.6, .05, .8]),
  spear: P([-.3, 1.14, .1], [.1, .1, 1], [0, -1, .1], [.17, 1.2, .35]), spearUp: P([-.31, 1.06, .16], [.02, 1, .1], [0, -.1, 1], [.27, .95, .08], [.95, 0, .3]), spearRun: P([-.32, 1.02, .04], [.1, .3, .95], [0, -.95, .3], [.26, 1.12, .24], [.6, .05, .8]),
  axe: P([-.2, 1.04, .3], [.38, .78, .42], [0, -.5, .85], [.1, 1.0, .3]), bowIdle: P([-.24, .98, .16], [0, .3, .95], [0, -.95, .3], [.25, 1.0, .22], [.25, -.45, .85], [.3, .85, .35]),
  block: P([-.33, 1.2, .16], [.1, .92, .3], [0, -.3, .95], [.05, 1.33, .42], [-.04, .12, 1], [.05, 1, -.1]), parry: P([-.2, 1.28, .43], [.82, .52, .08], [-.1, 0, 1], [.12, 1.25, .38]), cheer: P([-.32, 1.93, .1], [-.12, 1, .12], [0, -.1, 1], [.32, 1.05, .2], [.8, 0, .5]), kneel: P([-.12, 1.36, .42], [.04, -1, .06], [0, .06, 1], [.12, 1.18, .42], [.5, 0, .8]),
  ride: P([-.32, 1.08, .2], [-.1, .62, .75], [0, -.75, .62], [.12, 1.13, .34], [.75, .1, .6]), rideSpear: P([-.3, 1.06, .1], [.08, .16, 1], [0, -1, .16], [.12, 1.13, .34], [.75, .1, .6]), tuck: P([-.22, 1.15, .28], [-.5, .2, .8], [0, -.9, .3], [.18, 1.12, .3], [.5, 0, .85]),
};
// ---- blows. time, pelvis[rx ry], chest[rx ry rz], step, sink, grip, blade, edge, left hand. The first key is wherever the body already is.
const K = (t, h, c, dz, dy, g, b, e, l) => { const o = new Float32Array(NC); o.set([h[0], h[1], 0, ...c, 0, 0, 0, 0, dy, dz, ...P(g, b, e, l)]); return { t, o }; };
const SL = [.26, 1.14, .27], SB = [.3, 1.1, .16];
const MOVES = [
  { lead: 1, k: [ // 0 forehand, right to left
    K(.2, [0, -.34], [-.05, -.62, .1], -.07, -.08, [-.47, 1.4, -.04], [-.3, .8, -.5], [-.75, -.1, .55], SL), K(.29, [.03, -.02], [.06, -.06, .05], .1, -.1, [-.31, 1.29, .43], [-.72, .2, .68], [.68, -.12, .72], SL), K(.355, [.06, .2], [.1, .32, -.04], .16, -.12, [-.02, 1.2, .52], [.3, -.02, .95], [.94, -.12, -.3], SB), K(.43, [.07, .34], [.12, .62, -.1], .17, -.13, [.2, 1.1, .36], [.95, -.16, .2], [.15, -.1, -.97], SB), K(.56, [.05, .32], [.1, .62, -.1], .14, -.11, [.22, 1.08, .25], [.8, -.1, -.5], [-.5, -.1, -.8], SB)] },
  { lead: 0, k: [ // 1 backhand, left to right
    K(.2, [.02, .3], [.04, .66, -.1], -.05, -.09, [.18, 1.34, .2], [.6, .62, -.5], [.6, -.1, .75], SB), K(.29, [.04, .06], [.06, .1, 0], .1, -.1, [.0, 1.27, .46], [.68, .1, .72], [-.7, -.1, .7], SB), K(.355, [.04, -.16], [.05, -.3, .05], .15, -.11, [-.26, 1.25, .5], [-.3, .04, .95], [-.95, -.1, -.3], SL), K(.43, [.03, -.32], [.03, -.62, .1], .16, -.12, [-.5, 1.23, .24], [-.96, .06, .15], [-.15, -.1, -1], SL), K(.56, [0, -.3], [0, -.6, .1], .12, -.1, [-.53, 1.2, .08], [-.82, .1, -.5], [.5, -.1, -.85], SL)] },
  { lead: 1, k: [ // 2 overhead
    K(.2, [-.08, -.14], [-.26, -.2, .05], -.1, -.03, [-.15, 1.86, .0], [.08, .5, -.86], [0, .86, .5], SL), K(.29, [.02, -.04], [-.02, -.08, .02], .1, -.05, [-.14, 1.78, .33], [.02, .88, .46], [0, -.46, .88], SL), K(.355, [.14, .08], [.26, .1, 0], .2, -.13, [-.08, 1.33, .52], [0, .0, 1], [0, -1, 0], SB), K(.43, [.2, .12], [.42, .16, 0], .22, -.18, [-.03, 1.02, .42], [.04, -.52, .85], [0, -.85, -.52], SB), K(.57, [.18, .12], [.4, .16, 0], .2, -.17, [-.02, 1.0, .4], [.06, -.5, .86], [0, -.86, -.5], SB)] },
  { lead: 1, k: [ // 3 thrust
    K(.2, [0, -.42], [-.04, -.4, 0], -.12, -.1, [-.36, 1.24, -.12], [.14, .06, 1], [0, -1, .06], SL), K(.31, [.06, -.02], [.08, .06, 0], .16, -.13, [-.2, 1.32, .4], [.03, .02, 1], [0, -1, 0], SL), K(.37, [.1, .26], [.12, .36, 0], .28, -.17, [-.06, 1.36, .56], [-.1, .0, 1], [0, -1, 0], SB), K(.47, [.1, .26], [.12, .36, 0], .27, -.17, [-.06, 1.35, .55], [-.1, .0, 1], [0, -1, 0], SB), K(.6, [.03, -.05], [.03, -.08, 0], .1, -.1, [-.26, 1.2, .22], [.1, .2, .97], [0, -1, .2], SL)] },
  { lead: 0, k: [ // 4 rising cut
    K(.2, [.08, -.34], [.22, -.5, .16], -.06, -.18, [-.42, .92, -.02], [-.3, -.6, -.72], [-.3, -.6, .7], SL), K(.29, [.04, -.05], [.1, -.05, .06], .1, -.12, [-.26, 1.04, .44], [-.3, -.3, .9], [.3, .85, .4], SL), K(.355, [-.02, .18], [-.06, .3, -.04], .16, -.05, [-.0, 1.38, .5], [.2, .62, .75], [.35, .7, -.6], SB), K(.43, [-.05, .28], [-.16, .52, -.1], .16, .0, [.1, 1.68, .27], [.42, .88, -.1], [.2, -.1, -.97], SB), K(.56, [-.04, .26], [-.14, .5, -.1], .12, -.02, [.12, 1.66, .2], [.45, .75, -.45], [.1, -.5, -.86], SB)] },
  { lead: 1, spin: 1, k: [ // 5 full turn
    K(.2, [.04, -.5], [.06, -.7, .08], -.04, -.16, [-.46, 1.2, .0], [-.6, .12, -.75], [-.8, 0, .6], SL), K(.29, [.06, 0], [.08, -.1, 0], .06, -.16, [-.42, 1.22, .36], [-.8, .04, .6], [.6, -.05, .8], SL), K(.43, [.07, .12], [.1, .12, 0], .1, -.17, [-.36, 1.2, .42], [-.62, -.02, .78], [.78, -.05, .62], SB), K(.54, [.06, .3], [.1, .55, -.08], .1, -.13, [.18, 1.12, .36], [.9, -.1, .35], [.35, -.1, -.93], SB)] },
  { lead: 0, k: [ // 6 shield bash
    K(.2, [.03, .26], [.08, .42, 0], -.08, -.14, [-.32, 1.12, .1], [.1, .85, .4], [0, -.4, .9], [.22, 1.2, .16]), K(.31, [.06, -.24], [.12, -.42, 0], .2, -.15, [-.4, 1.1, .02], [-.1, .8, .3], [0, -.4, .9], [.1, 1.36, .54]), K(.43, [.06, -.26], [.12, -.45, 0], .24, -.15, [-.4, 1.1, .02], [-.1, .8, .3], [0, -.4, .9], [.1, 1.36, .54]), K(.58, [.03, -.1], [.05, -.1, 0], .1, -.1, [-.32, 1.1, .16], [.1, .75, .5], [0, -.5, .8], [.18, 1.22, .36])] },
];
for (const m of MOVES) { const f = m === MOVES[6] ? [0, .1, 1] : null; for (const k of m.k) { if (f) { const y = -(k.o[1] + k.o[4]); k.o[24] = sin(y); k.o[25] = .06; k.o[26] = cos(y); } } }
const G0 = K(.77, [0, -.12], [.04, -.1, 0], 0, -.07, [-.33, 1.13, .27], [.1, .84, .52], [0, -.52, .84], [.17, 1.2, .35]);
// smooth path through the keys; key 0 is the snapshot taken as the blow began
function sample(out, from, k, end, t) {
  const n = k.length + 2, T = (i) => i === 0 ? 0 : i > k.length ? .77 : k[i - 1].t, O = (i) => i <= 0 ? from : i > k.length ? end : k[i - 1].o; let i = 0; while (i < n - 2 && t >= T(i + 1)) i++; const t0 = T(i), t1 = T(i + 1), h = t1 - t0, u = clamp((t - t0) / h), A = O(i), B = O(i + 1), Z = O(i - 1), C = O(min(n - 1, i + 2)), hz = i ? t0 - T(i - 1) : h, hc = i + 2 < n ? T(i + 2) - t1 : h;
  const u2 = u * u, u3 = u2 * u, a = 2 * u3 - 3 * u2 + 1, b = u3 - 2 * u2 + u, c = -2 * u3 + 3 * u2, d = u3 - u2; for (let j = 0; j < NC; j++) { const m0 = i ? (B[j] - Z[j]) / (h + hz) * h : 0, m1 = i + 2 < n ? (C[j] - A[j]) / (h + hc) * h : 0; out[j] = a * A[j] + b * m0 * .85 + c * B[j] + d * m1 * .85; }
}
const set = (t, p) => { for (let i = 0; i < 18; i++) t[12 + i] = p[i]; }, mix = (t, p, k) => { if (k > 0) for (let i = 0; i < 18; i++) t[12 + i] += (p[i] - t[12 + i]) * k; };
// ---- legs
const HOME = [[.13, .17], [-.15, -.17]];
function legs(u, R, dt, T, g) {
  const { s, yaw } = u, c = cos(yaw + R.spin), d = sin(yaw + R.spin), sp = u.sp, fast = u.act === 'atk'; const run = smooth(2.4, 5, sp), lo = sp > (R.loco ? .55 : .95) && !(fast && sp < 4) && !u.kneel; if (lo !== R.loco) { R.loco = lo; for (const f of R.ft) if (lo) f.k = 1; else { f.st = 1; f.ox = f.oy = f.oz = 0; } R.sw = lo ? 1 : 0; }
  const vl = Math.hypot(R.vx, R.vz) || 1, dx = R.vx / vl, dz = R.vz / vl; let lz = -d * 0 + (dx * d + dz * c), lx = dx * c - dz * d; if (vl < .3) { lz = 1; lx = 0; } const du = lerp(.6, .34, run), kf = lerp(5, 2.25, run), L = min(du * TAU / kf, 1.02);
  for (let i = 0; i < 2; i++) {
    const f = R.ft[i], sd = i ? -1 : 1; let X, Y, Z, yw, pt;
    if (lo) {
      let q = u.ph / TAU + (i ? .5 : 0); q -= Math.floor(q); let al, up, w; if (q < du) { w = q / du; al = L * (.5 - w); const h = max(0, (w - .58) / .42); up = h * h * .11; pt = h * h * .75 - (1 - smooth(0, .18, w)) * .22; } else { w = (q - du) / (1 - du); const e = w * w * (3 - 2 * w); al = L * (e - .5); up = sin(PI * Math.pow(w, .8)) * lerp(.1, .3, run) + .11 * (1 - w) ** 3; pt = lerp(.75, -.22, smooth(.1, .85, w)) + run * .5 * sin(PI * w); }
      const w0 = lerp(.1, .065, run) * (1 + .5 * abs(lx)), hx = sd * w0 + lx * al, hz = lz * al + .02; X = u.x + (c * hx + d * hz) * s; Z = u.z + (-d * hx + c * hz) * s; Y = (g ? g(X, Z) - u.y : 0) + (.09 + up) * s; yw = yaw + R.spin + clamp(lx * lz > 0 ? .35 * lx : lx * .15, -.4, .4) + sd * .08; pt *= lz < -.3 ? -.4 : 1;
      if (f.k === 1) { f.ox = f.x - X; f.oz = f.z - Z; f.oy = f.y - Y; f.k = 0; if (abs(f.ox) + abs(f.oz) > 1.6 * s) f.ox = f.oz = f.oy = 0; } const e = exp(-dt * 13); f.ox *= e; f.oy *= e; f.oz *= e; f.x = X += f.ox; f.y = Y += f.oy; f.z = Z += f.oz; f.yaw = yw; f.p = pt;
    } else {
      let hx = HOME[i][0], hz = HOME[i][1], hy = sd * .16 - (i ? .35 : 0), dur = .2, tol = .15; if (!u.guard) { hx = sd * .105; hz = sd * .035; hy = sd * .14; }
      if (fast) { const M = MOVES[u.dir] || MOVES[0], on = u.at > .15, ld = M.lead ? 1 : 0; hz = on ? (i === ld ? .36 : -.3) : (i === ld ? -.24 : .2); hx = sd * .13; hy = i === ld ? 0 : sd * .3; dur = .13; tol = .1; } else if (u.blk > 0) { hx = sd * .16; hz = sd * .2; }
      if (u.kneel) { hx = sd * .13; hz = i ? -.34 : .27; hy = 0; }
      const lead = f.st < 1 ? .1 : .06; X = u.x + (c * hx + d * hz) * s + R.vx * lead; Z = u.z + (-d * hx + c * hz) * s + R.vz * lead; yw = yaw + R.spin + hy; const ex = X - f.x, ez = Z - f.z, er = sqrt(ex * ex + ez * ez) / s, ot = R.ft[1 - i]; if (er > 1.5) { f.x = X; f.z = Z; f.yaw = yw; f.st = 1; }
      if (f.st >= 1 && (er > tol || abs(angDiff(f.yaw, yw)) > .45) && (ot.st >= 1 || ot.st > .55 || er > .5) && !(R.sw = 0)) { f.st = 0; f.fx = f.x; f.fz = f.z; f.fy = f.yaw; f.h = min(.12, .04 + er * .16); f.d = dur; }
      if (f.st < 1) { f.st = min(1, f.st + dt / (f.d * (1 + er * .15))); const e = f.st * f.st * (3 - 2 * f.st); f.x = lerp(f.fx, X, e); f.z = lerp(f.fz, Z, e); f.yaw = f.fy + angDiff(f.fy, yw) * e; f.p = sin(f.st * PI) * .25; Y = sin(f.st * PI) * f.h; if (f.st >= 1 && fast) u.stamp = 1; } else { Y = 0; f.p = u.kneel && i ? .95 : 0; } if (u.kneel && i) Y += .1; if (g || !f.y) f.g = g ? g(f.x, f.z) - u.y : 0; else f.g = f.g || 0; f.y = f.g + (.09 + Y) * s;
    }
  }
}
function solveLegs(u, R, body) { // body: feet are held by the body itself (rolling, riding) instead of the ground
  for (let i = 0; i < 2; i++) { const b = 9 + i * 3, f = R.ft[i]; R.attach(b); let x = f.x, y = u.y + f.y, z = f.z, yw = f.yaw, p = f.p; if (body) { const v = R.at(0, (i ? -1 : 1) * body[0], body[1], body[2]); if (body[3] >= 1) { x = v[0]; y = v[1]; z = v[2]; f.x = x; f.z = z; f.y = y - u.y; f.yaw = u.yaw; } else { x = lerp(x, v[0], body[3]); y = lerp(y, v[1], body[3]); z = lerp(z, v[2], body[3]); } }
    const k = R.world(0, (i ? -1 : 1) * .16, 0, 1), kx = k[0] + sin(yw) * .7, ky = k[1], kz = k[2] + cos(yw) * .7; R.ik(b, x, y, z, kx, ky, kz, -1); if (body && body[3] > .6) R.R[b + 2].set(R.R[b + 1]); else m3(R.R[b + 2], p, yw, 0); }
}
// ---- the living
export function animate(u, dt, data, T, g, g2) {
  const R = u.rig, t = R.t, sp = u.sp, L = u.look, bow = L.bow, sh = L.shield, spear = L.spear, axe = !sh && !bow && !spear && L.parts.includes('axe'); R.s = u.s;
  if (u.death >= 0 || u.rag) return fallen(u, dt, data, g2, T); if (dt <= 0 && !R.fresh) return;
  if (R.fresh) { R.lx = u.x; R.lz = u.z; } if (dt > 1e-4) { const k = 1 - exp(-dt * 12); let vx = (u.x - R.lx) / dt, vz = (u.z - R.lz) / dt; const m = Math.hypot(vx, vz); if (m > 16) { vx = vz = 0; } const ox = R.vx, oz = R.vz; R.vx += (vx - R.vx) * k; R.vz += (vz - R.vz) * k; const j = 1 - exp(-dt * 9); R.ax += (clamp((R.vx - ox) / dt, -30, 30) - R.ax) * j; R.az += (clamp((R.vz - oz) / dt, -30, 30) - R.az) * j; } R.lx = u.x; R.lz = u.z;
  if (u.horse) return ride(u, dt, data, T, g); const run = smooth(2.4, 5, sp), mv = smooth(.3, 1.2, sp); u.ph += dt * sp * lerp(5, 2.25, run); legs(u, R, dt, T, g);
  const p = u.ph, C = cos(p), S = sin(p), c = cos(u.yaw), d = sin(u.yaw), al = (R.ax * d + R.az * c), ar = (R.ax * c - R.az * d), vl = Math.hypot(R.vx, R.vz) || 1, lz = (R.vx * d + R.vz * c) / vl, lx = (R.vx * c - R.vz * d) / vl; const br = sin(T * 1.8 + u.row * 1.7), du = lerp(.6, .34, run); t.fill(0);
  t[10] = -.035 - .02 * mv + cos(2 * (p - du * PI)) * lerp(.016, -.045, run) * mv; t[9] = -C * .018 * mv * (1 - run); t[11] = clamp(-al * .006, -.08, .08) * 0; t[0] = run * .16 * lz + clamp(al * .012, -.2, .2); t[2] = clamp(-ar * .011, -.16, .16) + sin(p + .5) * .035 * mv - lx * run * .07; t[1] = -C * .13 * mv * max(0, lz) + clamp(lx * (lz < -.2 ? -1 : 1), -1, 1) * .42 * mv;
  t[3] = run * .1 + br * .012; t[4] = C * .26 * mv * max(.2, lz) - t[1] * .75 * abs(lx); t[5] = -t[2] * .7; t[6] = -run * .2 * lz + br * .01 - t[0] * .3; t[7] = (u.look2 || 0) - (t[1] + t[4]) * .75; t[8] = -t[2] * .4;
  // where the hands go
  const gd = u.guard ? 1 : 0; if (bow) set(t, POSE.bowIdle); else if (spear) { set(t, gd ? POSE.spear : POSE.spearUp); mix(t, POSE.spearRun, run); } else if (axe) { set(t, gd ? POSE.axe : POSE.relax); mix(t, POSE.run, run); } else { set(t, gd ? POSE.ready : POSE.relax); mix(t, POSE.run, mv * (gd ? .45 : .6) * (1 - run)); mix(t, u.hero ? POSE.trail : POSE.run, run); }
  { const w = mv * lerp(.09, .15, run); t[14] += C * w; t[13] += abs(C) * w * .3; t[23] -= C * w * (sh ? .45 : 1); if (!sh && !axe && !bow && run > .1) { t[21] = .25; t[22] = lerp(t[22], 1.08, run); t[23] += run * .12; } t[13] += br * .007; t[22] += br * .006; if (gd && mv < .5) { t[10] -= .035; t[1] -= .16; t[4] -= .08; t[3] += .06; t[7] += .22; const sw = sin(T * 1.3 + u.row); t[9] += sw * .018; t[2] += sw * .014; t[12] += sin(T * 1.1 + u.row * 2) * .015; t[15] += sin(T * .9 + u.row) * .07; } }
  let rate = 15, z = .72, grab = axe && (gd || u.act === 'atk') && run < .5 ? -.15 : 0, draw = 0; // axe men keep both hands on the haft
  if (u.gz) { const a = clamp(angDiff(u.yaw, atan2(u.gz.x - u.x, u.gz.z - u.z)), -1.25, 1.25); t[7] += a * .6; t[4] += a * .2; }
  if (u.cheer > 0) { const q = sin(T * 8 + u.row * 1.3), k = u.row % 3; mix(t, POSE.cheer, k === 2 && sh ? .15 : .95); t[13] += q * .09; t[14] += q * .05; if (k) { t[21] = .3; t[22] = 1.75 + q * .08; t[23] = .15; } t[6] -= .25; t[3] -= .1; t[10] += max(0, q) * .05 - .02; t[1] += sin(T * 2.3 + u.row) * .12; }
  if (u.wave) t[23] += .05; if (u.kneel) { rate = 6; z = 1; set(t, POSE.kneel); t[10] = -.47 + br * .012; t[0] = .12; t[3] = .3 + br * .03; t[6] = .35; }
  const hold = u.blk > 0; if (hold) { rate = 26; z = .8; if (sh) set(t, POSE.block); else set(t, spear ? [...POSE.parry.slice(0, 3), .7, .7, .15, ...POSE.parry.slice(6)] : POSE.parry); t[10] -= .06; t[3] += .12; t[1] -= .1; t[6] += .1; if (sh) grab = 0; }
  if (u.kick) { const k = u.kick, kl = k.x * c - k.z * d, kf = k.x * d + k.z * c, v = R.v, q = k.p * 2; v[0] += kf * 1.7 * q; v[2] -= kl * 1.5 * q; v[3] += kf * 4.2 * q; v[5] -= kl * 4 * q; v[4] += k.t * 5 * q; v[6] += kf * -3.5 * q; v[7] += k.t * 5 * q; v[9] += kl * 1.1 * q; v[11] += kf * 1.1 * q; v[10] -= .7 * q; if (hold) { v[23] -= 2.6 * q; v[22] += .5 * q; } else { v[12] += kl * 2 * q; v[13] -= 1.6 * q; v[23] += kf * 1.5 * q; } u.kick = null; }
  if (u.hit > 0) { u.hit = max(0, u.hit - dt * 3); const h = u.hit; t[3] += -h * .2 * u.hitS; t[10] -= h * .05; t[13] -= h * .1; }
  if (u.stun > 0) { t[3] += .16; t[6] += .25; t[13] -= .16; t[15] -= .3; t[10] -= .06; t[2] += sin(T * 5 + u.row) * .07; t[5] += sin(T * 4.2 + u.row) * .08; t[7] += sin(T * 3.4) * .2; }
  const ds = u.dash || 0, roll = u.roll; let body = null, rx = 0; R.spin = 0;
  if (roll > 0 && roll < 1) { rate = 30; const e = smooth(0, .92, roll), k = min(1, sin(roll * PI) * 1.9); set(t, POSE.tuck); R.spin = u.rollA * min(1, sin(min(1, roll * 1.15) * PI) * 1.8); rx = e * TAU * u.rollS; t[0] = .25 * u.rollS; t[3] = .75; t[6] = .55; t[10] = -.6 * k; t[4] = 0; body = [.12, .52, .2, k]; }
  else if (ds > .02) { t[10] -= .22 * ds; t[0] += .3 * ds * (u.dsz || 0); t[2] -= .35 * ds * (u.dsx || 0); }
  const aim = u.aim || 0; if (u.act === 'bow') { rate = 18; z = .9; draw = smooth(.12, .85, u.at) * (u.at < 1.25 ? 1 : 0); t[1] = -.55; t[4] = -.75; t[7] = 1.2; t[0] = 0; t[3] = -aim * .3; const a = [.95, aim * .9 + .02, .33]; t[21] = .2 + a[0] * .5; t[22] = 1.42 + a[1] * .5; t[23] = a[2] * .5; t[24] = a[0]; t[25] = a[1]; t[26] = a[2]; t[27] = .15; t[28] = 1; t[29] = 0; const q = smooth(0, .15, u.at); t[12] = lerp(-.2, .25, q); t[13] = 1.4; t[14] = lerp(.1, .2, q); R.nock = u.at > .12 ? 1 : 0; } else if (bow) R.nock = min(1, (R.nock || 0) + dt * 1.5);
  if (u.act === 'atk') {
    const M = MOVES[u.dir] || MOVES[0]; if (!u.on || u.at < u.on.at - .02) { (u.on ||= { a: new Float32Array(NC) }).a.set(R.a); u.on.at = u.at; if (!u.end) u.end = new Float32Array(NC); u.end.set(G0.o); if (spear || axe) { const q = spear ? POSE.spear : POSE.axe; for (let i = 0; i < 18; i++) u.end[12 + i] = q[i]; } } u.on.at = u.at;
    const A = R.a, B = R.v, h7 = t[7], y0 = t[10]; sample(t, u.on.a, M.k, u.end, u.at); if (sh === false || !sh) if (!axe && u.dir !== 6) { t[21] = .3; t[22] = 1.12; } if (spear && u.dir === 3) { t[14] -= .06; t[13] -= .08; } t[6] = -(t[0] + t[3]) * .55; t[7] = -(t[1] + t[4]) * .82; t[8] = -t[5] * .5; t[10] += min(0, y0) * .3 + (u.chg ? -.05 : 0); if (u.chg) { t[12] += sin(T * 47) * .006; t[13] += sin(T * 53) * .006; t[3] -= .08 * u.chg; }
    if (M.spin) R.spin = smooth(.2, .52, u.at) * TAU; const w = smooth(0, .05, u.at); for (let i = 0; i < 24; i++) { const n = A[i] + (t[i] - A[i]) * w; if (dt > 1e-4) B[i] = lerp(B[i], clamp((n - A[i]) / dt, -9, 9), .4); A[i] = n; } R.spring(24, 30, 18, .8, dt);
  } else { u.on = null; if (R.fresh) R.a.set(t); R.spring(0, 6, rate * .85, z, dt); R.spring(6, 9, 13, .7, dt); R.spring(9, 12, rate * 1.1, .85, dt); R.spring(12, 30, rate, z, dt); }
  R.fresh = 0; R.root(u.x, u.y, u.z, u.yaw + R.spin, u.s, rx, 0); R.child(1, R.a[3], R.a[4], R.a[5]); R.child(2, clamp(R.a[6], -.8, .8), clamp(R.a[7], -1.35, 1.35), R.a[8]); R.arms(L, grab, draw); solveLegs(u, R, body); put(u, R, data, dt);
}
function put(u, R, data, dt) { if (u.mixT > 0) { u.mixT -= dt; R.write(data, u.row, u.look, u.snap, smooth(0, 1, 1 - max(0, u.mixT) / u.mixD)); } else R.write(data, u.row, u.look); }
// ---- horses: four planted hooves, gait changes with speed
const HV = [[.17, .56, 0, 0], [-.17, .56, PI, .75], [.18, -.66, PI * .5, 2.9], [-.18, -.66, PI * 1.5, 3.6]], EV = [[.42, .76, 0, 0], [-.42, .76, PI, PI], [.42, -.89, PI * .5, PI * .5], [-.42, -.89, PI * 1.5, PI * 1.5]];
// horse, and elephant: ankle height, saddle, stirrup
const HM = { hv: HV, ay: .18, sd: [1.52, -.06], st: [.345, .9, .1], lm: 1.12 }, EM = { hv: EV, ay: .3, sd: [2.86, -.12], st: [.6, 2.2, .3], lm: 1.2 };
function ride(u, dt, data, T, g) {
  const el = u.horse.el, M0 = el ? EM : HM, H = u.hrig, h = H.t, sp = u.sp, gal = el ? 0 : smooth(4.2, 8.5, sp), mv = smooth(.2, 1.4, sp), rr = u.rear || 0; H.s = u.s; const kf = el ? lerp(2.3, 1.55, smooth(2, 7, sp)) : lerp(3.3, 1.28, gal), du = lerp(.58, .24, gal), L = min(du * TAU / kf, M0.lm); u.ph += dt * sp * kf; const p = u.ph, c = cos(u.yaw), d = sin(u.yaw); h.fill(0);
  h[0] = sin(p + .4) * .1 * gal * mv - rr * .75 + sin(p * 2) * .012 * mv; h[10] = -.02 + (sin(p + 1.9) * .1 * gal + sin(p * 2) * .02 * (1 - gal)) * mv + rr * .35; h[2] = sin(p) * .02 * (1 - gal) * mv; const nod = sin(T * .6 + u.row), nk = -.1 - sin(p + .9) * .15 * gal * mv - sin(p * 2 + .4) * .045 * (1 - gal) * mv + gal * .3 + (1 - mv) * (.08 + .12 * nod) + rr * .5; h[3] = nk; h[4] = clamp(u.lean * .5, -.35, .35) + (1 - mv) * .12 * sin(T * .43 + u.row * 2); h[6] = .06 - gal * .26 + sin(p + 2) * .08 * mv + (1 - mv) * .06 * sin(T * 1.7 + u.row); h[7] = h[4] * .4; if (u.kick) { H.v[2] += u.kick.x * c * .7; H.v[3] -= 2; }
  if (el) { const at = u.act === 'atk' ? sin(clamp(u.at / .77) * PI) : 0; h[0] = sin(p * 2) * .015 * mv - rr * .3; h[2] = sin(p) * .035 * mv; h[10] = sin(p * 2) * .025 * mv; h[3] = .03 + sin(p * 2 + 1) * .035 * mv - rr * .35 - at * .12 + (1 - mv) * .03 * nod; h[4] = clamp(u.lean * .4, -.3, .3) + sin(T * .7 + 1) * .05; h[6] = -.05 + sin(T * 1.1) * .09 - mv * .12 - rr * 1.5 - at * 1.1; h[7] = sin(T * .8) * .2 + sin(p) * .16 * mv; }
  H.spring(0, 12, el ? 8 : 17, .75, dt); H.roll = lerp(H.roll || 0, -u.lean * .24, 1 - exp(-dt * 8)); H.pitch = lerp(H.pitch || 0, u.pitch || 0, 1 - exp(-dt * 8)); H.root(u.x, u.y, u.z, u.yaw, u.s, H.pitch, H.roll); H.child(1, H.a[3], H.a[4], 0); H.child(2, H.a[6], H.a[7], 0); H.child(15, .3 + gal * .6 * mv + sin(T * 2) * .07 + sin(p) * .1 * mv, 0, sin(T * 1.6 + u.row) * .2);
  const lo = sp > .35 || rr > .02; for (let i = 0; i < 4; i++) {
    const b = 3 + i * 3, v = M0.hv[i], f = H.ft[i], fr = i < 2; H.attach(b); let X, Y, Z, pt = 0;
    if (lo) { let q = (p + lerp(v[2], v[3], gal)) / TAU; q -= Math.floor(q); let al, up; if (q < du) { al = L * (.5 - q / du); up = 0; const e = max(0, q / du - .7) / .3; up = e * e * .07; pt = e * .7; } else { const w = (q - du) / (1 - du), e = w * w * (3 - 2 * w); al = L * (e - .5); up = sin(PI * Math.pow(w, .75)) * lerp(.13, .4, gal) + .07 * (1 - w) ** 3; pt = sin(PI * Math.pow(w, .6)) * lerp(.8, 1.35, gal); } const hx = v[0] * .85, hz = v[1] * .97 + al * mv; X = u.x + (c * hx + d * hz) * u.s; Z = u.z + (-d * hx + c * hz) * u.s; Y = (g ? g(X, Z) - u.y : 0) + (M0.ay + up * mv) * u.s; if (rr > .02 && fr && !el) { const q2 = H.at(0, v[0], .75, .95); const w = min(1, rr * 1.6); X = lerp(X, q2[0], w); Y = lerp(Y, q2[1] - u.y, w); Z = lerp(Z, q2[2], w); pt = w; } if (f.k) { f.ox = f.x - X; f.oz = f.z - Z; f.k = 0; if (abs(f.ox) + abs(f.oz) > 2) f.ox = f.oz = 0; } const e = exp(-dt * 9); f.ox *= e; f.oz *= e; f.x = X += f.ox; f.z = Z += f.oz; f.y = Y; }
    else { const hx = v[0], hz = v[1], ex = u.x + (c * hx + d * hz) * u.s, ez = u.z + (-d * hx + c * hz) * u.s, er = Math.hypot(ex - f.x, ez - f.z); f.k = 1; if (er > 1.6) { f.x = ex; f.z = ez; f.st = 1; } if (f.st >= 1 && er > .16 && H.ft[i ^ 1].st >= 1) { f.st = 0; f.fx = f.x; f.fz = f.z; } let up = 0; if (f.st < 1) { f.st = min(1, f.st + dt / .28); const e = smooth(0, 1, f.st); f.x = lerp(f.fx, ex, e); f.z = lerp(f.fz, ez, e); up = sin(f.st * PI) * .1; pt = sin(f.st * PI) * .7; } X = f.x; Z = f.z; Y = (g ? g(X, Z) - u.y : 0) + (M0.ay + up) * u.s; f.y = Y; }
    H.ik(b, X, u.y + Y, Z, d * (fr || el ? 1 : -1), 0, c * (fr || el ? 1 : -1), fr || el ? -1 : 1); m3(H.R[b + 2], el ? pt * .35 : pt, u.yaw, 0);
  }
  H.write(data, u.hrow);
  // the rider: hips follow the saddle, back absorbs it, feet stay in the stirrups
  const R = u.rig, t = R.t, L0 = u.look, sh = L0.shield, spear = L0.spear; let q = H.at(0, 0, M0.sd[0], M0.sd[1]); const sx = q[0], sy = q[1], sz = q[2]; t.fill(0); t[0] = .05 + gal * .3 + h[0] * .3; t[3] = gal * .1 - sin(p + 1) * .08 * gal * mv - sin(p * 2) * .02 * mv; t[2] = -h[2]; t[5] = clamp(u.lean, -1, 1) * -.12; t[6] = -gal * .32 - h[0] * .3; t[7] = (u.look2 || 0) + u.lean * .25; t[10] = gal * .07 + sin(p + 2.6) * .035 * gal; set(t, u.wave || !u.guard ? POSE.ride : spear ? POSE.rideSpear : POSE.ride); if (!u.guard && !u.wave) t[13] -= .04; t[13] += sin(p + .5) * .03 * mv; t[23] -= gal * .02; t[14] += sin(p + 1.5) * .03 * gal;
  if (u.gz) { const a = clamp(angDiff(u.yaw, atan2(u.gz.x - u.x, u.gz.z - u.z)), -1.3, 1.3); t[7] += a * .6; t[4] += a * .25; } if (u.cheer > 0) { const k = sin(T * 7 + u.row); mix(t, POSE.cheer, .95); t[13] += k * .08; } if (u.blk > 0) { mix(t, sh ? POSE.block : POSE.parry, 1); t[3] += .1; }
  if (u.kick) { const k = u.kick, kl = k.x * c - k.z * d, kz = k.x * d + k.z * c; R.v[3] += kz * 4 * k.p; R.v[5] -= kl * 4 * k.p; R.v[6] -= kz * 3 * k.p; u.kick = null; } if (u.hit > 0) { u.hit = max(0, u.hit - dt * 3); t[3] -= u.hit * .15 * u.hitS; }
  if (u.act === 'atk') { const M = MOVES[u.dir === 5 ? 0 : u.dir] || MOVES[0]; if (!u.on || u.at < u.on.at - .02) { (u.on ||= { a: new Float32Array(NC) }).a.set(R.a); (u.end ||= new Float32Array(NC)).set(t); } u.on.at = u.at; const t0 = t[0], t10 = t[10]; sample(t, u.on.a, M.k, u.end, u.at); t[0] = t0; t[1] *= .4; t[4] *= 1.15; t[9] = t[11] = 0; t[10] = t10 + .03; const w = sin(clamp(u.at / .77) * PI); t[3] += .22 * w; t[5] += (u.dir === 1 ? .3 : u.dir === 0 ? .2 : .1) * w; t[6] = -(t[0] + t[3]) * .5; t[7] = -t[4] * .7; for (let i = 12; i < 21; i++) R.a[i] += (t[i] - R.a[i]) * smooth(0, .05, u.at); for (let i = 12; i < 21; i++) R.v[i] = 0; R.spring(0, 12, 26, .9, dt); R.spring(21, 30, 16, .8, dt); } else { u.on = null; if (R.fresh) R.a.set(t); R.spring(0, 12, 15, .7, dt); R.spring(12, 30, 14, .72, dt); }
  R.fresh = 0; R.spin = 0; R.root(sx, sy - J[0][1] * u.s, sz, u.yaw, u.s, H.pitch * .4, H.roll * .6); R.child(1, R.a[3], R.a[4], R.a[5]); R.child(2, clamp(R.a[6], -.8, .8), clamp(R.a[7], -1.35, 1.35), R.a[8]); R.arms(L0, 0, 0);
  for (let i = 0; i < 2; i++) { const b = 9 + i * 3, sd = i ? -1 : 1; R.attach(b); q = H.at(0, sd * M0.st[0], M0.st[1], M0.st[2] - gal * .06); const x = q[0], y = q[1], z = q[2]; const k = H.world(0, sd * (el ? 1.6 : .55), .25, 1); R.ik(b, x, y, z, k[0], k[1], k[2], -1); m3(R.R[b + 2], -.18, u.yaw + sd * .3, 0); const f = R.ft[i]; f.x = x; f.z = z; f.y = y - u.y; } put(u, R, data, dt);
}
// ---- the fallen: a small verlet body, thrown by the blow that ended it
const RAD = [.11, .11, .11, .11, .1, .05, .045, .05, .045, .06, .055, .06, .055], JP = [9, 12, 3, 6, -1, 4, 5, 7, 8, 10, 11, 13, 14];
const PB = [J[9], J[12], J[3], J[6], [0, 1.66, 0], J[4], J[5], J[7], J[8], J[10], J[11], J[13], J[14]];
const ST = [[0, 1], [2, 3], [0, 2], [1, 3], [0, 3], [1, 2], [2, 4], [3, 4], [0, 4], [1, 4], [2, 5], [5, 6], [3, 7], [7, 8], [0, 9], [9, 10], [1, 11], [11, 12]].map(([a, b]) => [a, b, Math.hypot(PB[a][0] - PB[b][0], PB[a][1] - PB[b][1], PB[a][2] - PB[b][2])]);
const MN = [[6, 2, .3], [8, 3, .3], [10, 0, .42], [12, 1, .42], [10, 12, .14], [9, 11, .13], [6, 4, .2], [8, 4, .2], [10, 2, .55], [12, 3, .55]];
export function throwBody(u, vx, vy, vz, twist = 0) { // velocities in metres a second, handed over by the battle
  const R = u.rig, p = new Float32Array(39), o = new Float32Array(39), h = 1 / 90, s = u.s; for (let i = 0; i < 13; i++) { const q = JP[i] < 0 ? R.at(2, 0, 1.66, 0) : R.pos[JP[i]]; p[i * 3] = q[0]; p[i * 3 + 1] = q[1]; p[i * 3 + 2] = q[2]; } const cx = (p[0] + p[3]) / 2, cz = (p[2] + p[5]) / 2, cy = p[1]; for (let i = 0; i < 13; i++) { const k = clamp(.55 + (p[i * 3 + 1] - cy) / s * .85, .05, 1.35), dx = p[i * 3] - cx, dz = p[i * 3 + 2] - cz; o[i * 3] = p[i * 3] - (vx * k + dz * twist + (Math.random() - .5) * .5) * h; o[i * 3 + 1] = p[i * 3 + 1] - vy * h; o[i * 3 + 2] = p[i * 3 + 2] - (vz * k - dx * twist + (Math.random() - .5) * .5) * h; }
  u.rag = { p, o, acc: 0, t: 0, rest: 0, fl: null }; u.on = null; if (u.hrig) u.hrig.fall = u.dv === 1 ? -1 : 1;
}
function stepBody(r, s, gy, yf) {
  const { p, o } = r, h = 1 / 90, g = 12.5 * h * h; let mv = 0; for (let i = 0; i < 39; i += 3) { for (let k = 0; k < 3; k++) { const v = (p[i + k] - o[i + k]) * .994; o[i + k] = p[i + k]; p[i + k] += v - (k === 1 ? g : 0); mv = max(mv, abs(v)); } }
  for (let n = 0; n < 7; n++) {
    for (const [a, b, l] of ST) { const A = a * 3, B = b * 3, dx = p[B] - p[A], dy = p[B + 1] - p[A + 1], dz = p[B + 2] - p[A + 2], d = sqrt(dx * dx + dy * dy + dz * dz) || 1e-4, q = (d - l * s) / d * .5, wa = a < 5 && b > 4 ? .45 : 1; p[A] += dx * q * wa; p[A + 1] += dy * q * wa; p[A + 2] += dz * q * wa; p[B] -= dx * q * (2 - wa); p[B + 1] -= dy * q * (2 - wa); p[B + 2] -= dz * q * (2 - wa); }
    for (const [a, b, l] of MN) { const A = a * 3, B = b * 3, dx = p[B] - p[A], dy = p[B + 1] - p[A + 1], dz = p[B + 2] - p[A + 2], d = sqrt(dx * dx + dy * dy + dz * dz) || 1e-4; if (d < l * s) { const q = (d - l * s) / d * .5; p[A] += dx * q; p[A + 1] += dy * q; p[A + 2] += dz * q; p[B] -= dx * q; p[B + 1] -= dy * q; p[B + 2] -= dz * q; } }
    if (n % 2 === 0) { // knees fold forward, elbows back
      const xx = p[0] - p[3], xy = p[1] - p[4], xz = p[2] - p[5], ux = p[6] + p[9] - p[0] - p[3], uy = p[7] + p[10] - p[1] - p[4], uz = p[8] + p[11] - p[2] - p[5]; let fx = xy * uz - xz * uy, fy = xz * ux - xx * uz, fz = xx * uy - xy * ux; const l = sqrt(fx * fx + fy * fy + fz * fz) || 1; fx /= l; fy /= l; fz /= l; for (const [a, m, b, sg] of BND) { const A = a * 3, M = m * 3, B = b * 3, q = ((p[M] - (p[A] + p[B]) / 2) * fx + (p[M + 1] - (p[A + 1] + p[B + 1]) / 2) * fy + (p[M + 2] - (p[A + 2] + p[B + 2]) / 2) * fz) * sg; if (q < .015) { const e = (.015 - q) * .6 * sg; p[M] += fx * e; p[M + 1] += fy * e; p[M + 2] += fz * e; } } }
    for (let i = 0; i < 13; i++) { const k = i * 3, f = (yf ?? (gy ? gy(p[k], p[k + 2]) : r.y0)) + RAD[i] * s; if (p[k + 1] < f) { p[k + 1] = f; if (n === 0) { const fr = .35; o[k] += (p[k] - o[k]) * fr; o[k + 2] += (p[k + 2] - o[k + 2]) * fr; o[k + 1] = max(o[k + 1], f - (o[k + 1] - f) * 0); } } }
  } return mv;
}
const BND = [[0, 9, 10, 1], [1, 11, 12, 1], [2, 5, 6, -1], [3, 7, 8, -1]];
function fallen(u, dt, data, gy, T) {
  if (u.still) return; const R = u.rig, L = u.look, s = u.s; if (u.death >= 0) u.death += dt; if (!u.rag) throwBody(u, 0, 0, 0); const r = u.rag; r.y0 = u.gy ?? u.y; r.t += dt; r.acc = min(r.acc + dt, .1); let mv = 1; while (r.acc >= 1 / 90) { r.acc -= 1 / 90; mv = stepBody(r, s, gy, u.floor); } if (mv < .0013) r.rest += dt; else r.rest = max(0, r.rest - dt); const p = r.p, q = R.pos;
  for (let i = 0; i < 13; i++) if (JP[i] >= 0) { q[JP[i]][0] = p[i * 3]; q[JP[i]][1] = p[i * 3 + 1]; q[JP[i]][2] = p[i * 3 + 2]; } const hx = (p[0] + p[3]) / 2, hy = (p[1] + p[4]) / 2, hz = (p[2] + p[5]) / 2, nx = (p[6] + p[9]) / 2, ny = (p[7] + p[10]) / 2, nz = (p[8] + p[11]) / 2, ux = nx - hx, uy = ny - hy, uz = nz - hz; u.px = hx; u.pz = hz; u.py = hy;
  basisYX(R.R[0], ux, uy, uz, p[0] - p[3], p[1] - p[4], p[2] - p[5]); basisYX(R.R[1], ux, uy, uz, p[6] - p[9], p[7] - p[10], p[8] - p[11]); let v = R.world(0, 0, .04 * s, 0); q[0][0] = hx + v[0]; q[0][1] = hy + v[1]; q[0][2] = hz + v[2]; R.attach(1); R.attach(2); basisYX(R.R[2], p[12] - q[2][0], p[13] - q[2][1], p[14] - q[2][2], p[6] - p[9], p[7] - p[10], p[8] - p[11]);
  const X = R.R[1], Y = R.R[0]; for (const [a, B] of [[3, X], [6, X], [9, Y], [12, Y]]) { const A = q[a], M = q[a + 1], E = q[a + 2]; basisYX(R.R[a], A[0] - M[0], A[1] - M[1], A[2] - M[2], B[0], B[3], B[6]); basisYX(R.R[a + 1], M[0] - E[0], M[1] - E[1], M[2] - E[2], B[0], B[3], B[6]); R.R[a + 2].set(R.R[a + 1]); }
  // weapon and shield settle flat instead of standing in the air
  const k = smooth(.15, .8, r.t), Z = R.R[8], fl = u.floor ?? (gy ? gy(q[8][0], q[8][2]) : r.y0); let by = Z[5] * (1 - k); if (!r.bz) r.bz = [Z[2], Z[8]]; const bl = Math.hypot(Z[2], Z[8]); const bx = bl > .3 ? Z[2] : r.bz[0] + .01, bz = bl > .3 ? Z[8] : r.bz[1]; basisZY(Z, bx, by, bz, Z[1] * (1 - k * .8), Z[4] * (1 - k * .5) + .1, Z[7] * (1 - k * .8) + .02); q[8][1] = max(q[8][1], fl + .05 * s);
  if (L.shield) { const F = R.R[15], m = R.R[4]; basisYX(F, m[1], m[4] * (1 - k), m[7], m[0] * (1 - k), m[3] * (1 - k) + k, m[6] * (1 - k)); const h = q[5]; q[15][0] = h[0] + F[0] * .05; q[15][1] = max(h[1] + F[3] * .05, fl + .04); q[15][2] = h[2] + F[6] * .05; } else if (L.bow) { R.R[15].fill(0); q[15][0] = q[5][0]; q[15][1] = q[5][1]; q[15][2] = q[5][2]; }
  put(u, R, data, dt);
  if (u.horse) { const el = u.horse.el, hv = el ? EV : HV, H = u.hrig, e = smooth(0, el ? 1.3 : .75, r.t), sg = H.fall || 1; H.s = s; H.t.fill(0); H.t[3] = .35 * e; H.t[4] = .2 * e; H.t[10] = (el ? -1.2 : -.84) * e * e; H.t[0] = .12 * sin(e * PI); H.spring(0, 12, 12, .8, dt); H.root(u.x + sin(u.yaw) * .5 * e, u.y, u.z + cos(u.yaw) * .5 * e, u.yaw, s, 0, 1.48 * e * sg); H.child(1, H.a[3], H.a[4], 0); H.child(2, 0, .1, 0); H.child(15, .3, 0, 0); const tw = exp(-r.t * 1.6) * sin(r.t * 13); for (let i = 0; i < 4; i++) { const b = 3 + i * 3, f = i < 2; H.attach(b); const w = H.at(0, hv[i][0] + (i % 2 ? .1 : -.06) * e, lerp(.18, el ? .7 : .5 + (i % 2) * .12, e), hv[i][1] + (f ? .3 : -.1) * e + tw * .14 * (i % 2 ? 1 : -1)); const wx = w[0], wy = max(w[1], (gy ? gy(w[0], w[2]) : u.y) + .07), wz = w[2], z = H.world(0, 0, 0, f ? 1 : -1); H.ik(b, wx, wy, wz, z[0], z[1], z[2], f ? -1 : 1); H.R[b + 2].set(H.R[b + 1]); } H.write(data, u.hrow); }
  if (u.death >= 0 && (r.rest > .35 || r.t > 5) && r.t > 1.6 && !(u.mixT > 0)) u.still = 1;
}
// back on their feet after being knocked down: blend out of the fallen shape
export function getUp(u) { u.snap = u.lastRow; u.rag = null; u.mixT = u.mixD = .62; const R = u.rig; R.v.fill(0); R.lx = u.x; R.lz = u.z; R.vx = R.vz = 0; for (const f of R.ft) { f.x = 99; f.st = 1; } R.a.set(R.t); R.a[10] = -.5; R.a[3] = .6; R.a[0] = .3; }
