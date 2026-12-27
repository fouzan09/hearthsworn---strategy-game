import * as THREE from 'three';
import { G, Q } from '../gfx/globals.js';
import { Sky, SKIES } from '../gfx/sky.js';
import { Post } from '../gfx/post.js';
import { Crowd } from '../chars/crowd.js';
import { Particles, weather } from '../gfx/fx.js';
export const E = { r: null, post: null, w: 0, h: 0 }; // engine singletons
// Shared stage: scene, HDRI sky, sun with soft shadows, two point lights, crowd, particles.
export class World {
  constructor(skyName, { az = .8, seed = 3, ext = 30, max = 200, near = .15, far = 1400 } = {}) {
    this.scene = new THREE.Scene(); this.cam = new THREE.PerspectiveCamera(52, 1.8, near, far); this.sky = new Sky(E.r, this.scene); this.ext = ext; const s = this.s = this.sky.set(skyName, az, seed); E.post.grade(s); E.post.first = true;
    const L = this.sun = new THREE.DirectionalLight(new THREE.Color(...s.light), s.I); L.castShadow = true; L.shadow.mapSize.set(Q.shadow, Q.shadow); L.shadow.radius = 2.2; L.shadow.bias = -.0005; L.shadow.normalBias = .035; Object.assign(L.shadow.camera, { left: -ext, right: ext, top: ext, bottom: -ext, near: 1, far: 260 }); this.scene.add(L, L.target);
    this.pl = [0, 1].map(() => { const p = new THREE.PointLight(0xff8a3a, 0, 16, 2); p.position.set(0, -50, 0); this.scene.add(p); return p; });
    this.crowd = new Crowd(this.scene, max); this.fx = new Particles(this.scene); this.wx = []; this.water = null; this.grass = null; this.t = 0; this.flash = 0; this.shake = 0; this.fires = [];
    const I = new THREE.Color(...s.light), k = s.I * .11, f = s.fc; this.fx.m.uniforms.uLit.value.set(I.r * k + f[0] * .7, I.g * k + f[1] * .7, I.b * k + f[2] * .7);
  }
  weather(k) { this.wx.push(weather(this.scene, k)); }
  focus(x, y, z) { const L = this.sun, d = G.uSunDir.value, st = this.ext * 2 / Q.shadow * 4; x = Math.round(x / st) * st; z = Math.round(z / st) * st; L.target.position.set(x, y, z); L.position.set(x + d.x * 130, y + d.y * 130, z + d.z * 130); }
  update(dt) {
    this.t += dt; G.uTime.value = (G.uTime.value + dt) % 3600; this.crowd.update(dt, this.cam.position); this.fx.update(dt); const fl = .8 + .2 * Math.sin(this.t * 13) * Math.sin(this.t * 7.3);
    for (const f of this.fires) { f.a = (f.a || 0) + dt * f.rate; const d = this.cam.position.distanceTo(f.p); if (d > 70) { f.a = 0; continue; } while (f.a > 1) { f.a--; const s = f.s || 1; this.fx.burst('flame', f.p.x, f.p.y, f.p.z, 1); if (Math.random() < .22) this.fx.burst('ember', f.p.x, f.p.y + .3 * s, f.p.z, 1); if (Math.random() < .05) this.fx.burst('smoke', f.p.x, f.p.y + 1.2 * s, f.p.z, 1); } }
    if (this.fires.length) { let b = null, bd = 1e9; for (const f of this.fires) { const d = this.cam.position.distanceTo(f.p); if (d < bd) { bd = d; b = f; } } this.pl[1].position.set(b.p.x, b.p.y + .9, b.p.z); this.pl[1].intensity = (this.s.night ? 34 : 14) * fl * (b.k || 1); this.pl[1].distance = 20; }
    if (this.s.rain && Math.random() < dt * .09) { this.flash = 1; this.onThunder?.(); } this.flash = Math.max(0, this.flash - dt * 2.4); const fv = this.flash * (.5 + .5 * Math.sin(this.t * 60)); this.sky.u.uFlash.value = fv * .9; E.post.fin.u.uFlash.value = fv * .5;
  }
  render() { const c = this.cam; c.aspect = E.w / E.h; c.updateProjectionMatrix(); c.updateMatrixWorld(); if (this.water) this.water.update(E.r, this.scene, c, this.sky, [this.grass, this.fx.mesh, ...this.wx].filter(Boolean), E.w, E.h); E.post.render(this.scene, c, this.sun); }
  dispose() { /* materials are left to the GC on purpose: disposing them would drop compiled shaders and stall the next scene */ this.scene.traverse(o => { o.geometry?.dispose(); if (o.isInstancedMesh) o.dispose(); }); this.sky.pm.dispose(); this.crowd.dispose(); this.water?.dispose(); this.sky.rt.dispose(); this.sky.env?.dispose(); this.sun.shadow.map?.dispose(); this.terrain?.dispose(); }
}
export { SKIES };
