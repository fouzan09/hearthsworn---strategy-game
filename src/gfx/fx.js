import * as THREE from 'three';
import { G } from './globals.js';
import { FOG_PARS } from './material.js';
// CPU-simulated billboards in one draw call. blend: 0 additive (embers, sparks) .. 1 alpha (dust, smoke, blood)
export class Particles {
  constructor(scene, max = 900) {
    this.max = max; this.n = 0; this.p = []; const g = new THREE.InstancedBufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(new Float32Array([-1, -1, 0, 1, -1, 0, 1, 1, 0, -1, 1, 0]), 3)); g.setIndex([0, 1, 2, 0, 2, 3]);
    const at = (n, s) => { const b = new THREE.InstancedBufferAttribute(new Float32Array(max * s), s); b.setUsage(THREE.DynamicDrawUsage); g.setAttribute(n, b); return b; }; this.a = at('iP', 4); this.c = at('iC', 4); this.v = at('iV', 4);
    const m = new THREE.ShaderMaterial({ glslVersion: THREE.GLSL3, transparent: true, depthWrite: false, side: THREE.DoubleSide, blending: THREE.CustomBlending, blendSrc: THREE.OneFactor, blendDst: THREE.OneMinusSrcAlphaFactor, uniforms: { ...G, uLit: { value: new THREE.Vector3(1, 1, 1) } }, vertexShader: `in vec4 iP,iC,iV;out vec2 u;out vec4 c;out float b;out vec3 w;out float sd;void main(){u=position.xy;c=iC;b=iV.w;w=iP.xyz;sd=iP.x*7.+iP.z;vec4 v=viewMatrix*vec4(iP.xyz,1.);vec3 vv=mat3(viewMatrix)*iV.xyz;float l=length(vv.xy);vec2 d=l>.01?vv.xy/l:vec2(0.,1.);float st=1.+l;v.xy+=mat2(d.y,-d.x,d.x,d.y)*(position.xy*vec2(1.,st))*iP.w;gl_Position=projectionMatrix*v;}`,
      fragmentShader: `precision highp float;in vec2 u;in vec4 c;in float b,sd;in vec3 w;out vec4 o;uniform vec3 uLit;uniform sampler2D uNoise;uniform float uTime;${FOG_PARS}void main(){float r=length(u);if(r>1.)discard;float a=1.-r;a*=a;if(b>.5){float n=texture(uNoise,u*.22+sd*.13).r;a=smoothstep(.12,.75,a*1.25*(.45+n));}vec3 q=c.rgb;if(b>.5)q=applyFog(q*uLit,w);o=vec4(q*a*c.a,a*c.a*b);}` });
    this.mesh = new THREE.Mesh(g, m); this.mesh.frustumCulled = false; this.mesh.renderOrder = 5; scene.add(this.mesh); this.m = m;
  }
  emit(o) { if (this.p.length >= this.max) this.p.shift(); this.p.push({ x: 0, y: 0, z: 0, vx: 0, vy: 0, vz: 0, g: 0, dr: 0, s0: .1, s1: .1, life: 1, age: 0, c: [1, 1, 1], a: 1, st: 0, b: 0, fl: 1e9, tw: 0, ...o }); }
  burst(k, x, y, z, n, dir = [0, 0, 0]) { const R = Math.random; for (let i = 0; i < n; i++) { const a = R() * 6.283, e = R(), q = (s) => (R() - .5) * s;
    if (k === 'spark') this.emit({ x, y, z, vx: q(7) + dir[0] * 3, vy: R() * 5 + .5, vz: q(7) + dir[2] * 3, g: 12, s0: .018, s1: .004, life: .25 + e * .4, c: [14, 7.5, 2.6], st: .055, fl: 0 });
    else if (k === 'blood') this.emit({ x, y, z, vx: q(2.4) + dir[0] * 2.6, vy: q(2.4) + 1.4, vz: q(2.4) + dir[2] * 2.6, g: 8, s0: .03 + e * .05, s1: .1 + e * .12, life: .3 + e * .3, c: [.16, .008, .006], a: .85, b: 1 });
    else if (k === 'dust') this.emit({ x: x + q(.6), y: y + .08, z: z + q(.6), vx: q(1.1) + dir[0], vy: .35 + e * .5, vz: q(1.1) + dir[2], dr: 1.4, s0: .16, s1: .75 + e * .6, life: .8 + e * .9, c: [.36, .30, .23], a: .26, b: 1 });
    else if (k === 'turf') this.emit({ x, y: y + .1, z, vx: q(2.4) + dir[0], vy: 1.4 + e * 2, vz: q(2.4) + dir[2], g: 9, s0: .035, s1: .025, life: .55, c: [.09, .06, .035], b: 1, a: 1 });
    else if (k === 'ember') this.emit({ x: x + q(.5), y, z: z + q(.5), vx: q(.8), vy: 1 + e * 2.2, vz: q(.8), g: -.5, dr: .5, s0: .016 + e * .012, s1: .003, life: 1 + e * 2, c: [11, 3.8, .8], tw: 2.4 });
    else if (k === 'flame') this.emit({ x: x + q(.28), y, z: z + q(.28), vx: q(.2), vy: 1.1 + e * .8, vz: q(.2), s0: .22, s1: .03, life: .35 + e * .35, c: [2.6, .85, .14], a: .8 });
    else if (k === 'smoke') this.emit({ x: x + q(.6), y, z: z + q(.6), vx: q(.3) + .5, vy: 1.1 + e * .8, vz: q(.3) + .15, s0: .35, s1: 2.6 + e * 2, life: 5 + e * 4, c: [.09, .085, .085], a: .30, b: 1 });
    else if (k === 'frost') this.emit({ x: x + q(.9), y: y + e * .4, z: z + q(.9), vx: q(1.2) + dir[0], vy: .4 + e * .7, vz: q(1.2) + dir[2], dr: 1.6, s0: .16, s1: .8, life: .9 + e * .7, c: [.55, .78, 1], a: .3, b: 1 });
    else if (k === 'ice') this.emit({ x: x + q(.5), y: y + e * 1.4, z: z + q(.5), vx: q(3) + dir[0], vy: 1 + e * 2.4, vz: q(3) + dir[2], g: 7, s0: .03, s1: .006, life: .5 + e * .5, c: [2.2, 4.4, 7], st: .04 });
    else if (k === 'gold') this.emit({ x: x + q(.8), y: y + e * .6, z: z + q(.8), vx: q(.5), vy: .5 + e * 1.1, vz: q(.5), g: -.3, dr: .4, s0: .02 + e * .014, s1: .003, life: .9 + e * 1.2, c: [7, 4.6, 1.3], tw: 1.6 });
    else if (k === 'arc') this.emit({ x: x + q(.5), y: y + q(.8), z: z + q(.5), vx: q(6), vy: q(6), vz: q(6), dr: 3, s0: .018, s1: .004, life: .2 + e * .25, c: [6, 6, 16], st: .05 });
    else if (k === 'snowpuff') this.emit({ x: x + q(.4), y: y + .05, z: z + q(.4), vx: q(1.6), vy: .8 + e, vz: q(1.6), g: 2, dr: 1, s0: .07, s1: .34, life: .7, c: [.8, .86, .95], a: .4, b: 1 }); } }
  update(dt) { const P = this.p; let j = 0; for (let i = 0; i < P.length; i++) { const p = P[i]; p.age += dt; if (p.age >= p.life) continue; p.vy -= p.g * dt; const d = Math.exp(-p.dr * dt); p.vx *= d; p.vy *= d; p.vz *= d; if (p.tw) { p.vx += Math.sin(p.age * 5 + i) * p.tw * dt; p.vz += Math.cos(p.age * 4 + i) * p.tw * dt; } p.x += (p.vx + G.uWind.value.x * p.b * .5) * dt; p.y += p.vy * dt; p.z += p.vz * dt; P[j++] = p; } P.length = j;
    for (let i = 0; i < j; i++) { const p = P[i], t = p.age / p.life, s = p.s0 + (p.s1 - p.s0) * t, k = i * 4, f = p.b ? Math.min(1, t * 8) * (1 - t) : 1 - t * t; this.a.array[k] = p.x; this.a.array[k + 1] = p.y; this.a.array[k + 2] = p.z; this.a.array[k + 3] = s; this.c.array.set(p.c, k); this.c.array[k + 3] = p.a * f; const q = p.st / Math.max(s, .004); this.v.array[k] = p.vx * q; this.v.array[k + 1] = p.vy * q; this.v.array[k + 2] = p.vz * q; this.v.array[k + 3] = p.b; }
    this.mesh.geometry.instanceCount = j; for (const b of [this.a, this.c, this.v]) { b.clearUpdateRanges(); b.addUpdateRange(0, j * 4); b.needsUpdate = true; } }
}
// Weather volume that wraps around the camera entirely on the GPU: rain, snow, embers, pollen, falling leaves
export function weather(scene, kind) {
  const K = { rain: [2600, [.5, .56, .64], 1], snow: [2400, [1.0, 1.05, 1.15], .9], ember: [500, [9, 3, .7], 1], pollen: [420, [1.5, 1.25, .7], .55], leaf: [170, [.42, .16, .03], 1], ash: [700, [.24, .23, .23], .8], firefly: [130, [3.2, 4.6, .8], 1] }[kind]; const n = K[0], g = new THREE.InstancedBufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(new Float32Array([-1, -1, 0, 1, -1, 0, 1, 1, 0, -1, 1, 0]), 3)); g.setIndex([0, 1, 2, 0, 2, 3]); const a = new Float32Array(n * 4); for (let i = 0; i < a.length; i++) a[i] = Math.random(); g.setAttribute('iO', new THREE.InstancedBufferAttribute(a, 4)); g.instanceCount = n;
  const id = ['rain', 'snow', 'ember', 'pollen', 'leaf', 'ash', 'firefly'].indexOf(kind); const alpha = kind === 'leaf' || kind === 'ash' || kind === 'snow' || kind === 'rain' ? 1 : 0;
  const m = new THREE.ShaderMaterial({ glslVersion: THREE.GLSL3, transparent: true, depthWrite: false, side: THREE.DoubleSide, defines: { K: id }, blending: THREE.CustomBlending, blendSrc: THREE.OneFactor, blendDst: THREE.OneMinusSrcAlphaFactor, uniforms: { ...G, uCol: { value: new THREE.Vector3(...K[1]) }, uA: { value: K[2] }, uAl: { value: alpha } },
    vertexShader: `in vec4 iO;out vec2 u;out float a;uniform float uTime;uniform vec2 uWind;void main(){u=position.xy;vec3 B=vec3(34.,18.,34.);vec3 v;float s;
     #if K==0
     B=vec3(26.,16.,26.);v=vec3(uWind.x*3.,-19.,uWind.y*3.);s=.0065;
     #elif K==1
     v=vec3(uWind.x*1.4,-1.5-iO.w,uWind.y*1.4);s=.012+.02*iO.w;
     #elif K==4
     v=vec3(uWind.x*1.6,-.9,uWind.y*1.6);s=.05+.03*iO.w;
     #elif K==2
     v=vec3(uWind.x*1.2,.9+iO.w,uWind.y);s=.012+.014*iO.w;
     #elif K==5
     v=vec3(uWind.x*1.2,-.6-iO.w*.5,uWind.y);s=.014+.016*iO.w;
     #else
     v=vec3(.12,.02,.1);s=K==6?.022:.010+.012*iO.w;B.y=K==6?4.:9.;
     #endif
     vec3 p=iO.xyz*B+v*uTime;p+=vec3(sin(uTime*1.3+iO.w*40.),sin(uTime*.9+iO.x*30.)*.6,cos(uTime*1.1+iO.y*50.))*(K==0?0.:.55);
     p=cameraPosition+mod(p-cameraPosition,B)-B*.5;
     vec4 q=viewMatrix*vec4(p,1.);vec2 e=position.xy*s;
     #if K==0
     vec3 d=normalize(mat3(viewMatrix)*v);e=d.xy*position.y*.34+vec2(d.y,-d.x)*position.x*s;
     #elif K==4
     float t=uTime*2.5+iO.w*50.;e=vec2(position.x*cos(t),position.y*(.55+.4*sin(t*.7)))*s;e=mat2(cos(iO.x*9.),sin(iO.x*9.),-sin(iO.x*9.),cos(iO.x*9.))*e;
     #endif
     q.xy+=e;float dd=length(p-cameraPosition);a=smoothstep(16.,9.,dd)*smoothstep(.4,1.6,dd);
     #if K==6||K==2
     a*=.35+.65*pow(.5+.5*sin(uTime*(2.+iO.w*3.)+iO.x*60.),2.);
     #endif
     gl_Position=projectionMatrix*q;}`,
    fragmentShader: `precision highp float;in vec2 u;in float a;out vec4 o;uniform vec3 uCol,uFogCol;uniform float uA,uAl;void main(){float r=length(u);
     #if K==0
     float f=(1.-abs(u.x))*(1.-abs(u.y))*.32;
     #elif K==4
     float f=step(abs(u.x),(1.-u.y*u.y)*.6);
     #else
     float f=max(0.,1.-r);f*=f;
     #endif
     vec3 c=uCol;
     #if K==1||K==0
     c*=uFogCol*1.5+.05;
     #endif
     o=vec4(c*f*a*uA,f*a*uA*uAl);}` });
  const mesh = new THREE.Mesh(g, m); mesh.frustumCulled = false; mesh.renderOrder = 6; scene.add(mesh); return mesh;
}
// Lightning, light beams and shock lines: jagged ribbons that turn to the camera and die quickly
export class Bolts {
  constructor(scene, n = 14, k = 12) { this.n = n; this.k = k; this.l = []; const g = new THREE.BufferGeometry(); this.P = new Float32Array(n * k * 6); this.C = new Float32Array(n * k * 8); g.setAttribute('position', new THREE.BufferAttribute(this.P, 3)); g.setAttribute('col', new THREE.BufferAttribute(this.C, 4)); const I = []; for (let b = 0; b < n; b++) for (let i = 0; i < k - 1; i++) { const a = (b * k + i) * 2; I.push(a, a + 1, a + 2, a + 1, a + 3, a + 2); } g.setIndex(I);
    const m = new THREE.ShaderMaterial({ glslVersion: THREE.GLSL3, transparent: true, depthWrite: false, side: THREE.DoubleSide, blending: THREE.CustomBlending, blendSrc: THREE.OneFactor, blendDst: THREE.OneFactor, vertexShader: `in vec4 col;out vec4 c;void main(){c=col;gl_Position=projectionMatrix*viewMatrix*vec4(position,1.);}`, fragmentShader: `precision highp float;in vec4 c;out vec4 o;void main(){float e=1.-abs(c.a);o=vec4(c.rgb*(pow(e,2.)*.5+pow(e,9.)*3.),0.);}` }); this.mesh = new THREE.Mesh(g, m); this.mesh.frustumCulled = false; this.mesh.renderOrder = 6; this.mesh.visible = false; scene.add(this.mesh); }
  add(a, b, c, { life = .3, w = .16, jag = .12 } = {}) { if (this.l.length >= this.n) this.l.shift(); this.l.push({ a, b, c, life, w, jag, t: 0 }); }
  update(dt, cam) { const L = this.l; for (const b of L) b.t += dt; this.l = L.filter(b => b.t < b.life); this.mesh.visible = this.l.length > 0; if (!this.l.length) return; const R = Math.random, K = this.k; this.C.fill(0);
    this.l.forEach((b, n) => { const f = 1 - b.t / b.life, d = [b.b[0] - b.a[0], b.b[1] - b.a[1], b.b[2] - b.a[2]], len = Math.hypot(...d) || 1, v = [cam.x - (b.a[0] + b.b[0]) / 2, cam.y - (b.a[1] + b.b[1]) / 2, cam.z - (b.a[2] + b.b[2]) / 2]; let s = [d[1] * v[2] - d[2] * v[1], d[2] * v[0] - d[0] * v[2], d[0] * v[1] - d[1] * v[0]]; const sl = Math.hypot(...s) || 1; s = s.map(x => x / sl); for (let i = 0; i < K; i++) { const t = i / (K - 1), e = Math.sin(t * Math.PI), j = b.jag * len * e; const x = b.a[0] + d[0] * t + (R() - .5) * j, y = b.a[1] + d[1] * t + (R() - .5) * j, z = b.a[2] + d[2] * t + (R() - .5) * j, o = (n * K + i) * 6, q = (n * K + i) * 8; for (let h = 0; h < 2; h++) { const g = (h ? 1 : -1) * b.w; this.P[o + h * 3] = x + s[0] * g; this.P[o + h * 3 + 1] = y + s[1] * g; this.P[o + h * 3 + 2] = z + s[2] * g; this.C[q + h * 4] = b.c[0] * f; this.C[q + h * 4 + 1] = b.c[1] * f; this.C[q + h * 4 + 2] = b.c[2] * f; this.C[q + h * 4 + 3] = h ? 1 : -1; } } });
    this.mesh.geometry.attributes.position.needsUpdate = this.mesh.geometry.attributes.col.needsUpdate = true; }
}
// Sword trail ribbon
export class Trail { constructor(scene, n = 72) { this.n = n; this.pts = []; const g = new THREE.BufferGeometry(); this.P = new Float32Array(n * 6); this.A = new Float32Array(n * 2); g.setAttribute('position', new THREE.BufferAttribute(this.P, 3)); g.setAttribute('al', new THREE.BufferAttribute(this.A, 1)); const I = []; for (let i = 0; i < n - 1; i++) { const a = i * 2; I.push(a, a + 1, a + 2, a + 1, a + 3, a + 2); } g.setIndex(I); this.m = new THREE.ShaderMaterial({ glslVersion: THREE.GLSL3, transparent: true, depthWrite: false, side: THREE.DoubleSide, blending: THREE.CustomBlending, blendSrc: THREE.OneFactor, blendDst: THREE.OneFactor, uniforms: { uC: { value: new THREE.Vector3(.5, .55, .65) } }, vertexShader: `in float al;out float a;void main(){a=al;gl_Position=projectionMatrix*viewMatrix*vec4(position,1.);}`, fragmentShader: `precision highp float;in float a;out vec4 o;uniform vec3 uC;void main(){o=vec4(uC*a*a,0.);}` }); this.mesh = new THREE.Mesh(g, this.m); this.mesh.frustumCulled = false; this.mesh.renderOrder = 4; scene.add(this.mesh); }
  // samples between frames are swept around the fighter, so a fast cut stays a clean arc
  update(a, b, on, c, dt) { if (on) { const q = this.last; if (q && c) { const w = (p, o) => [Math.atan2(p[0] - o[0], p[2] - o[1]), Math.hypot(p[0] - o[0], p[2] - o[1]), p[1]], C = [c[0], c[2]], A0 = w(q[0], q[2]), A1 = w(a, C), B0 = w(q[1], q[2]), B1 = w(b, C), da = (x, y) => { let d = (y - x) % 6.2832; return d > 3.1416 ? d - 6.2832 : d < -3.1416 ? d + 6.2832 : d; }, dA = da(A0[0], A1[0]), dB = da(B0[0], B1[0]), n = Math.min(12, Math.ceil(Math.abs(dB) / .13)); const at = (P, Q, d, k, o) => { const g = P[0] + d * k, r = P[1] + (Q[1] - P[1]) * k; return [o[0] + Math.sin(g) * r, P[2] + (Q[2] - P[2]) * k, o[1] + Math.cos(g) * r]; }; for (let i = 1; i < n; i++) { const k = i / n, o = [q[2][0] + (C[0] - q[2][0]) * k, q[2][1] + (C[1] - q[2][1]) * k]; this.pts.unshift([at(A0, A1, dA, k, o), at(B0, B1, dB, k, o), 1 - dt * 7 * (1 - k)]); } } this.pts.unshift([a, b, 1]); this.last = [a, b, [c[0], c[2]]]; } else this.last = null; for (const p of this.pts) p[2] -= dt * 7; while (this.pts.length && (this.pts.length > this.n || this.pts[this.pts.length - 1][2] <= 0)) this.pts.pop(); for (let i = 0; i < this.n; i++) { const p = this.pts[Math.min(i, this.pts.length - 1)]; if (!p) { this.A[i * 2] = this.A[i * 2 + 1] = 0; continue; } this.P.set(p[0], i * 6); this.P.set(p[1], i * 6 + 3); const v = i < this.pts.length ? p[2] : 0; this.A[i * 2] = v * .05; this.A[i * 2 + 1] = v; } this.mesh.geometry.attributes.position.needsUpdate = this.mesh.geometry.attributes.al.needsUpdate = true; this.mesh.visible = this.pts.length > 1; } }
