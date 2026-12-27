import * as THREE from 'three';
import { DENS } from './globals.js';
const _v = new THREE.Vector3(), _a = new THREE.Vector3(), _b = new THREE.Vector3(), _c = new THREE.Vector3(), _n3 = new THREE.Matrix3();
// Geometry assembler: everything is modelled in code from lofts, boxes and extrusions.
export class GB {
  constructor(lod = 1) { this.lod = lod; this.P = []; this.N = []; this.U = []; this.D = []; this.T = []; this.B = []; this.I = []; this.stack = []; this.m = new THREE.Matrix4(); this.s = { layer: 0, tint: [1, 1, 1], team: 0, em: 0, sss: 0, bone: null, flap: null, dens: null }; }
  set(o) { Object.assign(this.s, { team: 0, em: 0, sss: 0, flap: null, dens: null }, o); return this; }
  push(x = 0, y = 0, z = 0, ry = 0, rx = 0, rz = 0, s = 1) { this.stack.push(this.m.clone()); const e = new THREE.Matrix4().compose(new THREE.Vector3(x, y, z), new THREE.Quaternion().setFromEuler(new THREE.Euler(rx, ry, rz, 'YXZ')), typeof s === 'number' ? new THREE.Vector3(s, s, s) : new THREE.Vector3(...s)); this.m.multiply(e); return this; }
  pop() { this.m = this.stack.pop(); return this; }
  vert(p, n, u, v, dataW) {
    const s = this.s; _v.set(p[0], p[1], p[2]).applyMatrix4(this.m); this.P.push(_v.x, _v.y, _v.z); const wx = _v.x, wy = _v.y, wz = _v.z;
    _v.set(n[0], n[1], n[2]).applyMatrix3(_n3.getNormalMatrix(this.m)).normalize(); this.N.push(_v.x, _v.y, _v.z); this.U.push(u, v);
    this.D.push(s.layer, s.team, s.em, dataW ?? s.sss); const t = typeof s.tint === 'function' ? s.tint(wx, wy, wz) : s.tint; this.T.push(Math.sqrt(t[0]), Math.sqrt(t[1]), Math.sqrt(t[2]));
    let b = s.bone; if (typeof b === 'function') b = b(wx, wy, wz); if (b == null) b = 0; if (typeof b === 'number') b = [b, b, 0]; this.B.push(b[0], b[1], b[2], s.flap ? s.flap(wx, wy, wz) : 0);
    return this.P.length / 3 - 1;
  }
  // parametric surface with welded smooth normals
  grid(nu, nv, fn, { uv = [1, 1], out = null, uoff = 0, w, vs = null, fix = false } = {}) {
    if (this.lod < 1) { nu = Math.max(3, Math.round(nu * (fix ? 1 : this.lod))); if (!fix) nv = nv > 2 ? Math.max(2, Math.round(nv * this.lod)) : nv; }
    const pts = [], nn = [], key = new Map(), id = [];
    for (let j = 0; j <= nv; j++) for (let i = 0; i <= nu; i++) { const p = fn(i / nu, j / nv); pts.push(p); const k = p.map(x => Math.round(x * 2000)).join(); let q = key.get(k); if (q === undefined) { q = key.size; key.set(k, q); nn.push([0, 0, 0]); } id.push(q); }
    const at = (i, j) => j * (nu + 1) + i, tris = [];
    for (let j = 0; j < nv; j++) for (let i = 0; i < nu; i++) { const a = at(i, j), b = at(i + 1, j), c = at(i + 1, j + 1), d = at(i, j + 1); if (id[a] !== id[b]) tris.push([a, b, c]); if (id[c] !== id[d]) tris.push([a, c, d]); }
    let sg = 0, cx = 0, cy = 0, cz = 0; for (const p of pts) { cx += p[0]; cy += p[1]; cz += p[2]; } cx /= pts.length; cy /= pts.length; cz /= pts.length;
    for (const t of tris) { _a.set(...pts[t[0]]); _b.set(...pts[t[1]]).sub(_a); _c.set(...pts[t[2]]).sub(_a); _b.cross(_c); sg += _b.x * (_a.x - cx) + _b.y * (_a.y - cy) + _b.z * (_a.z - cz); for (const k of t) { const n = nn[id[k]]; n[0] += _b.x; n[1] += _b.y; n[2] += _b.z; } }
    const flip = out === false ? false : out === 'flip' ? true : sg < 0;
    const d = this.s.dens ?? DENS[this.s.layer], base = pts.map((p, k) => { const n = nn[id[k]]; const l = Math.hypot(...n) || 1; const f = flip ? -1 : 1; const i = k % (nu + 1), j = k / (nu + 1) | 0; return this.vert(p, [n[0] / l * f, n[1] / l * f, n[2] / l * f], uoff + i / nu * uv[0] * d, (vs ? vs[j] : j / nv) * uv[1] * d, w ? w(i / nu, j / nv) : undefined); });
    for (const t of tris) flip ? this.I.push(base[t[0]], base[t[2]], base[t[1]]) : this.I.push(base[t[0]], base[t[1]], base[t[2]]); return this;
  }
  // rings along an axis: [x,y,z,rx,rz,(squareness)]
  loft(rings, { seg = 12, axis = 'y', cap = true, arc = [0, 1], sub = 1 } = {}) {
    if (this.lod < 1) { seg = Math.max(5, Math.round(seg * this.lod)); sub = 1; }
    let R = rings.map(r => [...r, ...(r.length < 6 ? [2] : [])]);
    if (sub > 1) { const S = []; const cr = (a, b, c, d, t) => .5 * ((2 * b) + (-a + c) * t + (2 * a - 5 * b + 4 * c - d) * t * t + (-a + 3 * b - 3 * c + d) * t * t * t); for (let i = 0; i < R.length - 1; i++) for (let k = 0; k < sub; k++) { const g = j => R[Math.max(0, Math.min(R.length - 1, j))]; S.push(R[i].map((_, q) => cr(g(i - 1)[q], g(i)[q], g(i + 1)[q], g(i + 2)[q], k / sub))); } S.push(R[R.length - 1]); R = S; }
    if (cap) { const e = (r) => { const q = [...r]; q[3] = q[4] = 1e-5; return q; }; R = [e(R[0]), ...R, e(R[R.length - 1])]; }
    const n = R.length - 1; let len = 0, per = 0; const vs = [0]; for (let i = 0; i < n; i++) { len += Math.hypot(R[i + 1][0] - R[i][0], R[i + 1][1] - R[i][1], R[i + 1][2] - R[i][2]); vs.push(len); } for (let i = 0; i <= n; i++) vs[i] /= len || 1; for (const r of R) per = Math.max(per, Math.PI * (r[3] + r[4]));
    return this.grid(seg, n, (u, v) => { const r = R[Math.round(v * n)], a = (arc[0] + (arc[1] - arc[0]) * u) * Math.PI * 2, e = 2 / r[5], c = Math.cos(a), s = Math.sin(a); const x = Math.sign(c) * Math.pow(Math.abs(c), e) * r[3], z = Math.sign(s) * Math.pow(Math.abs(s), e) * r[4]; return axis === 'y' ? [r[0] + x, r[1], r[2] + z] : axis === 'z' ? [r[0] + x, r[1] + z, r[2]] : [r[0], r[1] + x, r[2] + z]; }, { uv: [per * (arc[1] - arc[0]), len + .01], vs, fix: true });
  }
  sphere(x, y, z, rx, ry, rz, seg = 10, fn) { return this.grid(seg, seg * .7 | 0, (u, v) => { const a = u * Math.PI * 2, b = v * Math.PI; let p = [Math.cos(a) * Math.sin(b), -Math.cos(b), Math.sin(a) * Math.sin(b)]; const k = fn ? fn(p) : 1; return [x + p[0] * rx * k, y + p[1] * ry * k, z + p[2] * rz * k]; }, { uv: [rx * 6.28, ry * 3.14] }); }
  quad(a, b, c, d, su, sv, u0 = 0, v0 = 0) { _a.set(...a); _b.set(...b).sub(_a); _c.set(...d).sub(_a); const n = _b.cross(_c).normalize().toArray(); const k = this.s.dens ?? DENS[this.s.layer]; const i = [this.vert(a, n, u0 * k, v0 * k), this.vert(b, n, (u0 + su) * k, v0 * k), this.vert(c, n, (u0 + su) * k, (v0 + sv) * k), this.vert(d, n, u0 * k, (v0 + sv) * k)]; this.I.push(i[0], i[1], i[2], i[0], i[2], i[3]); return this; }
  box(x, y, z, w, h, d) { // centred on x,z; base at y
    const X = x - w / 2, X2 = x + w / 2, Y2 = y + h, Z = z - d / 2, Z2 = z + d / 2, r = (x * 3.7 + z * 1.3 + y);
    this.quad([X, y, Z2], [X2, y, Z2], [X2, Y2, Z2], [X, Y2, Z2], w, h, r, y); this.quad([X2, y, Z], [X, y, Z], [X, Y2, Z], [X2, Y2, Z], w, h, r, y);
    this.quad([X2, y, Z2], [X2, y, Z], [X2, Y2, Z], [X2, Y2, Z2], d, h, r, y); this.quad([X, y, Z], [X, y, Z2], [X, Y2, Z2], [X, Y2, Z], d, h, r, y);
    this.quad([X, Y2, Z2], [X2, Y2, Z2], [X2, Y2, Z], [X, Y2, Z], w, d, r); return this.quad([X, y, Z], [X2, y, Z], [X2, y, Z2], [X, y, Z2], w, d, r);
  }
  beam(a, b, t) { _a.set(...a); _b.set(...b); const l = _a.distanceTo(_b); _c.subVectors(_b, _a).normalize(); const q = new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 1, 0), _c); this.stack.push(this.m.clone()); this.m.multiply(new THREE.Matrix4().compose(_a, q, new THREE.Vector3(1, 1, 1))); this.box(0, 0, 0, t, l, t); return this.pop(); }
  prism(pts, z0, z1) { // convex polygon in xy extruded on z, ccw
    const n = pts.length, k = this.s.dens ?? DENS[this.s.layer];
    for (let i = 0; i < n; i++) { const a = pts[i], b = pts[(i + 1) % n]; this.quad([a[0], a[1], z1], [a[0], a[1], z0], [b[0], b[1], z0], [b[0], b[1], z1], Math.abs(z1 - z0), Math.hypot(b[0] - a[0], b[1] - a[1])); }
    for (const [z, f] of [[z1, 1], [z0, -1]]) { const id = pts.map(p => this.vert([p[0], p[1], z], [0, 0, f], p[0] * k, p[1] * k)); for (let i = 1; i < n - 1; i++) f > 0 ? this.I.push(id[0], id[i], id[i + 1]) : this.I.push(id[0], id[i + 1], id[i]); } return this;
  }
  build(skinned) {
    const g = new THREE.BufferGeometry(), f = (n, a, k) => g.setAttribute(n, new THREE.BufferAttribute(new Float32Array(a), k));
    f('position', this.P, 3); f('normal', this.N, 3); f('uv', this.U, 2); f('aData', this.D, 4);
    g.setAttribute('aTint', new THREE.BufferAttribute(new Uint8Array(this.T.map(x => Math.min(255, x * 255))), 3, true)); if (skinned) f('aBone', this.B, 4);
    g.setIndex(this.P.length / 3 > 65535 ? new THREE.BufferAttribute(new Uint32Array(this.I), 1) : new THREE.BufferAttribute(new Uint16Array(this.I), 1)); g.computeBoundingSphere(); return g;
  }
}
