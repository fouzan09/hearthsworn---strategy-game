import * as THREE from 'three';
import { G } from '../gfx/globals.js';
import { uber } from '../gfx/material.js';
import { makeParts } from './models.js';
import { Rig, W, animate, getUp, throwBody } from './anim.js';
export { ATK_T } from './anim.js';
let PARTS = null; export const getParts = () => { if (!PARTS) { PARTS = makeParts(); const lo = makeParts(.42); for (const k in lo) PARTS[k + '~'] = lo[k]; } return PARTS; };
export class Crowd {
  constructor(scene, max = 200) {
    this.max = max; this.T = 0; this.gy = null; this.lodD = 170; this.data = new Float32Array(W * max * 4); this.tex = new THREE.DataTexture(this.data, W, max, THREE.RGBAFormat, THREE.FloatType); this.tex.needsUpdate = true; G.uBones.value = this.tex;
    this.group = new THREE.Group(); scene.add(this.group); this.mat = uber({ crowd: true, double: true }); this.meshes = {}; this.units = []; this.free = Array.from({ length: max }, (_, i) => max - 1 - i); const parts = getParts();
    for (const k in parts) { const g = new THREE.InstancedBufferGeometry(); g.index = parts[k].index; for (const a in parts[k].attributes) g.setAttribute(a, parts[k].attributes[a]); const at = (n, s) => { const b = new THREE.InstancedBufferAttribute(new Float32Array(max * s), s); b.setUsage(THREE.DynamicDrawUsage); g.setAttribute(n, b); return b; }; const m = new THREE.Mesh(g, this.mat); m.at = [at('iRow', 1), at('iA', 3), at('iB', 3), at('iFx', 4)]; m.frustumCulled = false; m.castShadow = m.receiveShadow = true; m.customDepthMaterial = this.mat.userData.depth; g.instanceCount = 0; m.visible = false; this.meshes[k] = m; this.group.add(m); }
  }
  // look: {parts:[...], a:[r,g,b], b:[...], coat:[...], horseParts:[]}
  add(look, horse = null) { const u = { row: this.free.pop(), rig: new Rig(false), look, s: 1, x: 0, y: 0, z: 0, yaw: 0, fx: [0, 0, 0, 0], ph: Math.random() * 6.28, sp: 0, act: 'idle', at: 0, dir: 0, blk: 0, hit: 0, hitS: 1, death: -1, dv: Math.random() * 3 | 0, vis: true, lean: 0, look2: 0, cheer: 0, pitch: 0 }; if (horse) { u.hrow = this.free.pop(); u.hrig = new Rig(horse.el ? 2 : true); u.horse = horse; } this.units.push(u); return u; }
  remove(u) { const i = this.units.indexOf(u); if (i < 0) return; this.units.splice(i, 1); this.free.push(u.row); if (u.hrow !== undefined) this.free.push(u.hrow); }
  knock(u, vx, vy, vz, tw) { throwBody(u, vx, vy, vz, tw); }
  rise(u) { u.lastRow = this.data.slice(u.row * W * 4, (u.row + 1) * W * 4); getUp(u); }
  clear() { while (this.units.length) this.remove(this.units[0]); }
  update(dt, cam) {
    this.T += dt; const c = {}; for (const k in this.meshes) c[k] = 0;
    const put = (k, row, a, b, fx) => { const m = this.meshes[k], i = c[k]++; m.at[0].array[i] = row; m.at[1].array.set(a, i * 3); m.at[2].array.set(b, i * 3); m.at[3].array.set(fx, i * 4); };
    for (const u of this.units) { if (!u.vis && !u.rag) continue; const l = cam && (u.x - cam.x) ** 2 + (u.y - cam.y) ** 2 + (u.z - cam.z) ** 2 > this.lodD ? '~' : ''; animate(u, dt, this.data, this.T, l ? null : this.gy, this.gy); if (!u.vis) continue; u.fx[1] = u.frost > 0 ? -Math.min(1, u.frost * 2) : Math.max(0, u.fx[1] - dt * 5); for (const p of u.look.parts) put(p + l, u.row, u.look.a, u.look.b, u.fx); if (u.horse) { put((u.horse.el ? 'eleph' : 'horse') + l, u.hrow, u.horse.coat, u.look.b, u.fx); if (u.horse.barding) put('barding' + l, u.hrow, u.look.a, u.look.b, u.fx); } }
    for (const k in this.meshes) { const m = this.meshes[k], n = c[k]; m.geometry.instanceCount = n; m.visible = n > 0; if (n) for (const a of m.at) { a.clearUpdateRanges(); a.addUpdateRange(0, n * a.itemSize); a.needsUpdate = true; } } this.tex.needsUpdate = true;
  }
  dispose() { this.tex.dispose(); for (const k in this.meshes) this.meshes[k].geometry.dispose(); this.group.removeFromParent(); }
}
