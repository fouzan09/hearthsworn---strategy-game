import * as THREE from 'three';
import { G, Q, clamp, lerp, mulberry } from '../gfx/globals.js';
import { uber } from '../gfx/material.js';
// Heightfield + splat (grass, dirt, rock, snow) shared by the mesh, water shoreline and GPU grass.
export class Terrain {
  constructor(size, seg, hFn, splatFn, { uvScale = 1, tint = [1, 1, 1], grassA = [.17, .2, .06], grassB = [.42, .36, .16], macro = 1 } = {}) {
    this.size = size; this.seg = seg; const n = seg + 1; this.n = n; this.H = new Float32Array(n * n); const H = this.H;
    for (let j = 0; j < n; j++) for (let i = 0; i < n; i++) H[j * n + i] = hFn((i / seg - .5) * size, (j / seg - .5) * size);
    const half = new Uint16Array(n * n), sp = new Uint8Array(n * n * 4), P = new Float32Array(n * n * 3), N = new Float32Array(n * n * 3), U = new Float32Array(n * n * 2), cs = size / seg;
    for (let j = 0; j < n; j++) for (let i = 0; i < n; i++) {
      const k = j * n + i, x = (i / seg - .5) * size, z = (j / seg - .5) * size; half[k] = THREE.DataUtils.toHalfFloat(H[k]);
      const dx = (H[j * n + Math.min(seg, i + 1)] - H[j * n + Math.max(0, i - 1)]) / (2 * cs), dz = (H[Math.min(seg, j + 1) * n + i] - H[Math.max(0, j - 1) * n + i]) / (2 * cs), l = 1 / Math.hypot(dx, 1, dz);
      P.set([x, H[k], z], k * 3); N.set([-dx * l, l, -dz * l], k * 3); U.set([x, z], k * 2); const s = splatFn(x, z, H[k], l); sp.set(s.map(v => clamp(v) * 255), k * 4);
    }
    const I = new Uint32Array(seg * seg * 6); let q = 0; for (let j = 0; j < seg; j++) for (let i = 0; i < seg; i++) { const a = j * n + i, b = a + 1, c = a + n, d = c + 1; I[q++] = a; I[q++] = c; I[q++] = b; I[q++] = b; I[q++] = c; I[q++] = d; }
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(P, 3)); g.setAttribute('normal', new THREE.BufferAttribute(N, 3)); g.setAttribute('uv', new THREE.BufferAttribute(U, 2)); g.setIndex(new THREE.BufferAttribute(I, 1));
    this.hTex = new THREE.DataTexture(half, n, n, THREE.RedFormat, THREE.HalfFloatType); this.hTex.minFilter = this.hTex.magFilter = THREE.LinearFilter; this.hTex.needsUpdate = true;
    this.sTex = new THREE.DataTexture(sp, n, n); this.sTex.minFilter = this.sTex.magFilter = THREE.LinearFilter; this.sTex.needsUpdate = true;
    const m = uber({
      terrain: true, noSnow: true, key: 'terrain' + (macro > 1 ? 'M' : ''), uniforms: { tSp: { value: this.sTex }, uTS: { value: new THREE.Vector4(size, uvScale, macro, 0) }, uTi: { value: new THREE.Vector3(...tint) }, uGA: { value: new THREE.Vector3(...grassA) }, uGB: { value: new THREE.Vector3(...grassB) } },
      fragPars: `uniform sampler2D tSp;uniform vec4 uTS;uniform vec3 uTi,uGA,uGB;
       vec4 tA(float l,vec2 u){vec4 a=texture(uAlb,vec3(u,l));a.rgb*=a.rgb;return a;}
       void lay(float l,vec2 u,float w,inout vec4 A,inout vec4 N,inout float t){if(w<.01)return;vec4 a=tA(l,u),n=texture(uNrm,vec3(u,l));vec4 a2=tA(l,u*.23+.37);a.rgb=mix(a.rgb,a2.rgb,.45);float k=w*(.35+n.a);k*=k;A+=a*k;N+=n*k;t+=k;}`,
      map: `vec4 sp=texture2D(tSp,vWP.xz/uTS.x+.5);vec2 tu=vU*.32*uTS.y;float mz=texture2D(uNoise,vWP.xz*.013*uTS.y).g;float mz2=texture2D(uNoise,vWP.xz*.0047*uTS.y+.3).r;
       sp=clamp(sp+(mz-.5)*vec4(.0,.5,.3,.45)*smoothstep(0.,.35,sp)*2.,0.,1.);mA=vec4(0.);mN=vec4(0.);float tw=0.;
       float gw=max(.02,1.-max(max(sp.g,sp.b),sp.a));
       lay(11.,tu,gw,mA,mN,tw);lay(12.,tu*.9,sp.g,mA,mN,tw);lay(13.,tu*.55,sp.b*1.3,mA,mN,tw);lay(14.,tu*.4,sp.a*1.4,mA,mN,tw);mA/=tw;mN/=tw;mA.a=0.;
       {float g=gw/(gw+sp.g+sp.b*1.3+sp.a*1.4);float dry=uTS.z>1.5?clamp(sp.r+(mz-.5)*.7+(mz2-.5)*.5,0.,1.):smoothstep(.3,.7,mz2*.7+mz*.3);vec3 gc=mix(uGA,uGB,dry);mA.rgb=mix(mA.rgb,mA.rgb*2.2*gc/ .17*.5+gc*.35,g*.85);}
       mA.rgb*=uTi*(.75+.5*mz);`,
    });
    this.mesh = new THREE.Mesh(g, m); this.mesh.receiveShadow = true; this.mesh.castShadow = macro > 1; this.grassA = grassA; this.grassB = grassB;
  }
  h(x, z) { const s = this.seg, n = this.n; const fx = clamp((x / this.size + .5) * s, 0, s - .001), fz = clamp((z / this.size + .5) * s, 0, s - .001), i = fx | 0, j = fz | 0, u = fx - i, v = fz - j, H = this.H, k = j * n + i; return u + v < 1 ? H[k] + (H[k + 1] - H[k]) * u + (H[k + n] - H[k]) * v : H[k + n + 1] + (H[k + n] - H[k + n + 1]) * (1 - u) + (H[k + 1] - H[k + n + 1]) * (1 - v); }
  splat(x, z, c) { const s = this.seg, i = clamp(Math.round((x / this.size + .5) * s), 0, s), j = clamp(Math.round((z / this.size + .5) * s), 0, s); return this.sTex.image.data[(j * this.n + i) * 4 + c] / 255; }
  dispose() { this.mesh.geometry.dispose(); this.hTex.dispose(); this.sTex.dispose(); }
}
// Camera-following grass field: every blade is placed, bent by wind, parted by the player and back-lit on the GPU.
export function makeGrass(terrain, { height = .55, flowers = .035, patch = 46, snow = 0 } = {}) {
  const g = new THREE.InstancedBufferGeometry(); const V = [], I = []; const rows = 4; for (let i = 0; i <= rows; i++) { const t = i / rows; if (i === rows) V.push(0, 1, 0); else V.push(-1, t, 0, 1, t, 0); } for (let i = 0; i < rows - 1; i++) { const a = i * 2; I.push(a, a + 1, a + 2, a + 1, a + 3, a + 2); } I.push(rows * 2 - 2, rows * 2 - 1, rows * 2);
  g.setAttribute('position', new THREE.BufferAttribute(new Float32Array(V), 3)); g.setAttribute('normal', new THREE.BufferAttribute(new Float32Array(V.length).fill(.577), 3)); g.setIndex(I); const n = Q.grass, O = new Float32Array(n * 4), r = mulberry(7); for (let i = 0; i < n; i++) O.set([r(), r(), r(), r()], i * 4); g.setAttribute('iO', new THREE.InstancedBufferAttribute(O, 4)); g.instanceCount = n;
  const m = new THREE.MeshStandardMaterial({ side: THREE.DoubleSide, roughness: .75, metalness: 0 });
  m.onBeforeCompile = (s) => {
    Object.assign(s.uniforms, G, { uH: { value: terrain.hTex }, uSp: { value: terrain.sTex }, uGr: { value: new THREE.Vector4(terrain.size, patch, height, flowers) }, uGA: { value: new THREE.Vector3(...terrain.grassA) }, uGB: { value: new THREE.Vector3(...terrain.grassB) } });
    s.vertexShader = s.vertexShader.replace('#include <common>', `#include <common>
      attribute vec4 iO;uniform sampler2D uH,uSp,uNoise;uniform vec4 uGr;uniform vec3 uPlayer,uGA,uGB;uniform float uTime,uSnow;uniform vec2 uWind;varying vec3 vC;varying vec3 vWP;varying float vK;`)
      .replace('#include <beginnormal_vertex>', `
      vec2 cam=cameraPosition.xz;vec3 fw=vec3(viewMatrix[0][2],viewMatrix[1][2],viewMatrix[2][2]);cam-=normalize(fw.xz+1e-4)*uGr.y*.36;
      vec2 gp=cam+mod(iO.xy*uGr.y-cam,uGr.y)-uGr.y*.5;vec2 guv=gp/uGr.x+.5;vec4 sp=textureLod(uSp,guv,0.);float gh=textureLod(uH,guv,0.).r;
      float dc=length(gp-cam)/(uGr.y*.5);float cl=textureLod(uNoise,gp*.09,0.).g;float grow=sp.r*smoothstep(1.,.7,dc)*smoothstep(.12,.5,cl+iO.z*.3);
      float k=position.y;float fl=step(1.-uGr.w,iO.w);float ht=uGr.z*(.45+.8*iO.z)*(.55+.9*cl)*grow*(1.+fl*.25);float wd=(.012+.012*iO.w)*(1.+fl*step(.9,k)*2.)*(1.-k*k*.9)*(1.+dc*1.4);if(fl>.5&&k>.7)wd=.026;
      float an=iO.z*40.;vec3 side=vec3(cos(an),0.,sin(an));vec2 le=vec2(sin(iO.w*90.),cos(iO.w*90.))*.35;
      float w1=textureLod(uNoise,gp*.022-uWind*uTime*.045,0.).r;vec2 bend=le+uWind*(smoothstep(.32,.7,w1)*1.25+.12*sin(uTime*5.+iO.z*30.));
      vec2 pd=gp-uPlayer.xz;float pl=length(pd);bend+=normalize(pd+1e-3)*smoothstep(1.1,.2,pl)*2.2;
      float bl=min(length(bend),1.6);vec3 gt=vec3(gp.x,gh-.03,gp.y)+side*position.x*wd+vec3(bend.x,0.,bend.y)*k*k*ht*.62;gt.y+=k*ht*(1.-bl*bl*.13*k);
      vec3 objectNormal=normalize(vec3(-bend.x*.3,1.,-bend.y*.3)+cross(side,vec3(0,1,0))*.35);
      float mz=textureLod(uNoise,gp*.013,0.).g,mz2=textureLod(uNoise,gp*.0047+.3,0.).r;vec3 gc=mix(uGA,uGB,smoothstep(.3,.7,mz2*.7+mz*.3+(iO.w-.5)*.3));
      vC=gc*mix(.72,1.95,k)*(.75+.5*iO.w);vC=mix(vC,vec3(.72,.78,.86),uSnow*smoothstep(.35,1.,k)*.75);
      if(fl>.5&&k>.72){float q=fract(iO.w*977.);vC=q<.4?vec3(.62,.05,.03):q<.7?vec3(.72,.66,.5):vec3(.3,.2,.6);}
      vK=k;`)
      .replace('#include <begin_vertex>', 'vec3 transformed=gt;vWP=gt;');
    s.fragmentShader = s.fragmentShader.replace('#include <common>', `#include <common>\nuniform sampler2D uNoise;uniform float uTime,uCloud,uWet;varying vec3 vC;varying vec3 vWP;varying float vK;${`uniform vec3 uSunDir,uFogCol,uFogSun;uniform vec4 uFog;
vec3 applyFog(vec3 c,vec3 wp){vec3 d=wp-cameraPosition;float l=length(d);d/=max(l,1e-4);float hf=exp(-max(0.,mix(cameraPosition.y,wp.y,.6)-uFog.z)*uFog.y);float f=(1.-exp(-pow(l*uFog.x,1.25)*(.3+1.1*hf)))*uFog.w;float s=pow(max(dot(d,uSunDir),0.),7.);return mix(c,mix(uFogCol,uFogSun,s*.85),f);}`}`)
      .replace('#include <map_fragment>', `float cl=texture2D(uNoise,vWP.xz*.0021+uTime*.0035).r;float cloudSh=mix(1.,smoothstep(.36,.6,cl)*.88+.12,uCloud);diffuseColor.rgb=vC*(1.-uWet*.3);`)
      .replace('#include <roughnessmap_fragment>', 'float roughnessFactor=mix(.8,.4,uWet);')
      .replace('#include <normal_fragment_begin>', 'float faceDirection=1.;vec3 normal=normalize(vNormal);vec3 nonPerturbedNormal=normal;')
      .replace('#include <lights_fragment_begin>', THREE.ShaderChunk.lights_fragment_begin.replace('getDirectionalLightInfo( directionalLight, directLight );', 'getDirectionalLightInfo( directionalLight, directLight );directLight.color*=cloudSh;'))
      .replace('#include <aomap_fragment>', `float gao=mix(.55,1.,vK);reflectedLight.indirectDiffuse*=gao;reflectedLight.indirectSpecular*=gao*.5;reflectedLight.directDiffuse*=gao;
       #if NUM_DIR_LIGHTS > 0
       {float bk=pow(max(0.,dot(geometryViewDir,-directionalLights[0].direction)),4.);reflectedLight.directDiffuse+=directLight.color*bk*vC*vec3(1.5,1.35,.5)*gao*.95;}
       #endif`)
      .replace('#include <opaque_fragment>', 'outgoingLight=applyFog(outgoingLight,vWP);\n#include <opaque_fragment>');
  };
  const mesh = new THREE.Mesh(g, m); mesh.frustumCulled = false; mesh.receiveShadow = true; return mesh;
}
