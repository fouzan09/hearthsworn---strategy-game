import * as THREE from 'three';
import { G, Q } from './globals.js';
import { Pass } from './matlib.js';
const HF = { type: THREE.HalfFloatType, depthBuffer: false };
const DEP = /* glsl */`uniform sampler2D tDepth;uniform vec2 uNF;uniform vec2 uTan;
float lin(float z){return uNF.x*uNF.y/(uNF.y-z*(uNF.y-uNF.x));}
vec3 vpos(vec2 uv){float z=lin(textureLod(tDepth,uv,0.).r);return vec3((uv*2.-1.)*uTan*z,-z);}
float ign(vec2 p){return fract(52.9829189*fract(dot(p,vec2(.06711056,.00583715))));}`;
const AO = `precision highp float;in vec2 vUv;out vec4 o;uniform vec2 uPx;${DEP}
void main(){vec3 p=vpos(vUv);if(-p.z>90.){o=vec4(1.);return;}
 vec3 dx1=vpos(vUv+vec2(uPx.x,0.))-p,dx2=p-vpos(vUv-vec2(uPx.x,0.)),dy1=vpos(vUv+vec2(0.,uPx.y))-p,dy2=p-vpos(vUv-vec2(0.,uPx.y));
 vec3 n=normalize(cross(abs(dx1.z)<abs(dx2.z)?dx1:dx2,abs(dy1.z)<abs(dy2.z)?dy1:dy2));
 float R=clamp(-p.z*.03,.35,1.8);float r=R/(-p.z)/uTan.y*.5;r=min(r,.12);float a=ign(gl_FragCoord.xy)*6.283,s=0.;
 for(int i=0;i<10;i++){float f=(float(i)+.5)/10.;float an=a+float(i)*2.4;vec2 q=vUv+vec2(cos(an)*uTan.y/uTan.x,sin(an))*r*sqrt(f);vec3 v=vpos(q)-p;float d=length(v);s+=max(0.,dot(n,v/d)-.12)*smoothstep(R*1.6,R*.4,d);}
 o=vec4(clamp(1.-s/10.*2.3,0.,1.));}`;
const BLUR = `precision highp float;in vec2 vUv;out vec4 o;uniform sampler2D tA;uniform vec2 uD;${DEP}
void main(){float z=lin(textureLod(tDepth,vUv,0.).r),w=0.;vec4 c=vec4(0.);for(int i=-2;i<=2;i++){vec2 q=vUv+uD*float(i);float k=exp(-float(i*i)*.25)*smoothstep(.06*z+.3,0.,abs(lin(textureLod(tDepth,q,0.).r)-z));c+=textureLod(tA,q,0.)*k;w+=k;}o=c/max(w,1e-3);}`;
// ray-marched light shafts through the real shadow map + sky occlusion
const VOL = `precision highp float;precision highp sampler2DShadow;in vec2 vUv;out vec4 o;${DEP}
uniform sampler2DShadow tShadow;uniform mat4 uSM,uCamW;uniform vec3 uSunDir,uFogSun;uniform float uAmt,uTime;uniform sampler2D uNoise;uniform vec4 uFog;
void main(){vec3 p=vpos(vUv);float L=min(length(p),58.);vec3 d=normalize(mat3(uCamW)*p),c=uCamW[3].xyz;float g=dot(d,uSunDir);float ph=.12+.88*pow(max(g*.5+.5,0.),7.);
 float st=L/14.,s=0.,j=ign(gl_FragCoord.xy);for(int i=0;i<14;i++){vec3 w=c+d*(st*(float(i)+j));vec4 q=uSM*vec4(w,1.);q.xyz/=q.w;float v=1.;if(q.x>0.&&q.x<1.&&q.y>0.&&q.y<1.&&q.z<1.)v=texture(tShadow,vec3(q.xy,q.z-.001));
  float n=textureLod(uNoise,w.xz*.013+vec2(uTime*.006,w.y*.02),1.).r;s+=v*(.35+1.3*n)*exp(-max(0.,w.y-uFog.z)*.09);}
 o=vec4(uFogSun*ph*s/14.*(1.-exp(-L*.028))*uAmt,1.);}`;
const DOWN = `precision highp float;in vec2 vUv;out vec4 o;uniform sampler2D tA;uniform vec2 uPx;uniform float uFirst;
vec3 g(vec2 q){vec3 c=textureLod(tA,q,0.).rgb;if(uFirst>.5)c=min(c,vec3(24.))/(1.+dot(c,vec3(.05)));return c;}
void main(){vec3 c=g(vUv)*4.;c+=g(vUv+uPx)+g(vUv-uPx)+g(vUv+vec2(uPx.x,-uPx.y))+g(vUv-vec2(uPx.x,-uPx.y));o=vec4(max(c/8.,0.),1.);}`;
const UP = `precision highp float;in vec2 vUv;out vec4 o;uniform sampler2D tA;uniform vec2 uPx;
void main(){vec3 c=vec3(0.);c+=textureLod(tA,vUv+vec2(-uPx.x*2.,0.),0.).rgb+textureLod(tA,vUv+vec2(uPx.x*2.,0.),0.).rgb+textureLod(tA,vUv+vec2(0.,uPx.y*2.),0.).rgb+textureLod(tA,vUv-vec2(0.,uPx.y*2.),0.).rgb;
c+=2.*(textureLod(tA,vUv+uPx,0.).rgb+textureLod(tA,vUv-uPx,0.).rgb+textureLod(tA,vUv+vec2(uPx.x,-uPx.y),0.).rgb+textureLod(tA,vUv-vec2(uPx.x,-uPx.y),0.).rgb);o=vec4(c/12.,1.);}`;
const RAYS = `precision highp float;in vec2 vUv;out vec4 o;uniform sampler2D tA,tDepth;uniform vec2 uSun;uniform float uAmt,uAsp;
float ign(vec2 p){return fract(52.9829189*fract(dot(p,vec2(.06711056,.00583715))));}
void main(){vec2 d=(uSun-vUv)*.9/22.;vec2 q=vUv+d*ign(gl_FragCoord.xy);float w=1.;vec3 c=vec3(0.);for(int i=0;i<22;i++){float z=textureLod(tDepth,q,0.).r;vec2 e=(q-uSun)*vec2(uAsp,1.);c+=step(.99999,z)*min(textureLod(tA,q,0.).rgb,vec3(9.))*w*exp(-dot(e,e)*5.);w*=.945;q+=d;}o=vec4(c/22.*uAmt,1.);}`;
const FINAL = `precision highp float;in vec2 vUv;out vec4 o;
uniform sampler2D tA,tB,tBlur,tAO,tRay,tVol,tDepth;uniform mat4 uPrev,uInv;uniform vec3 uLift,uGain;uniform float uSat,uExp,uTime,uMB,uTilt,uVig,uHurt,uFade,uGrey,uBloom,uAOk,uAspect,uFlash;uniform vec2 uNF;
vec3 agx(vec3 v){const mat3 a=mat3(.842479062253094,.0423282422610123,.0423756549057051,.0784335999999992,.878468636469772,.0784336,.0792237451477643,.0791661274605434,.879142973793104);
 v=a*max(v,1e-6);v=clamp(log2(v),-12.47393,4.026069);v=(v+12.47393)/16.5;vec3 x2=v*v,x4=x2*x2;v=15.5*x4*x2-40.14*x4*v+31.96*x4-6.868*x2*v+.4298*x2+.1191*v-.00232;
 float l=dot(v,vec3(.2126,.7152,.0722));v=pow(max(v,0.),vec3(1.22));v=l+1.24*(v-l);
 const mat3 b=mat3(1.19687900512017,-.0528968517574562,-.0529716355144438,-.0980208811401368,1.15190312990417,-.0980434501171241,-.0990297440797205,-.0989611768448433,1.15107367264116);return clamp(b*v,0.,1.);}
float h(vec2 p){return fract(sin(dot(p,vec2(12.9898,78.233))+uTime)*43758.5453);}
void main(){vec2 u=vUv;float z=textureLod(tDepth,u,0.).r;vec3 c=textureLod(tA,u,0.).rgb;
 // camera motion blur by depth reprojection
 if(uMB>0.){vec4 w=uInv*vec4(u*2.-1.,z*2.-1.,1.);w/=w.w;vec4 q=uPrev*w;vec2 v=(u-(q.xy/q.w*.5+.5))*uMB;float l=length(v);v*=min(1.,.035/max(l,1e-5));if(l>.0008){float j=h(gl_FragCoord.xy)-.5;for(int i=1;i<7;i++)c+=textureLod(tA,u-v*((float(i)+j)/6.-.5),0.).rgb;c/=7.;}}
 float lz=uNF.x*uNF.y/(uNF.y-z*(uNF.y-uNF.x));
 float ao=mix(1.,textureLod(tAO,u,0.).r,uAOk*smoothstep(90.,30.,lz));c*=mix(vec3(ao),vec3(1.),.12);
 if(uTilt>0.){float t=smoothstep(.16,.62,abs(u.y-.46))*uTilt;c=mix(c,textureLod(tBlur,u,0.).rgb,t);}
 c+=textureLod(tVol,u,0.).rgb;c=mix(c,textureLod(tB,u,0.).rgb,uBloom)+textureLod(tB,u,0.).rgb*uBloom*.6;c+=textureLod(tRay,u,0.).rgb;
 c*=uExp*(1.+uFlash);
 vec2 e=(u-.5)*vec2(1.,.85);float vg=smoothstep(.85,.25,length(e)*uVig);c*=mix(.42,1.,vg);
 c=agx(c*1.12);c=pow(c,vec3(1.12));
 // colour grade: lift / gain / split tone / saturation, in display space
 float l=dot(c,vec3(.2126,.7152,.0722));c=c*uGain+uLift*(1.-l);c=mix(c,c*c*(3.-2.*c),.5);l=dot(c,vec3(.2126,.7152,.0722));c=mix(vec3(l),c,uSat*(1.-uGrey));
 c=mix(c,vec3(.42,.02,.01)*(l+.2),uHurt*smoothstep(.25,.75,length(e)));
 c+=(h(gl_FragCoord.xy)-.5)*.028*(1.-l*.6);c*=uFade;o=vec4(c,1.);}`;
export class Post {
  constructor(r) {
    this.r = r; const T = () => ({ value: null }), F = (v = 0) => ({ value: v }), V2 = () => ({ value: new THREE.Vector2() });
    this.c = { tDepth: T(), uNF: V2(), uTan: V2() };
    this.ao = new Pass(AO, { ...this.c, uPx: V2() }); this.blur = new Pass(BLUR, { ...this.c, tA: T(), uD: V2() });
    this.vol = new Pass(VOL, { ...this.c, tShadow: T(), uSM: { value: new THREE.Matrix4() }, uCamW: { value: new THREE.Matrix4() }, uSunDir: G.uSunDir, uFogSun: G.uFogSun, uTime: G.uTime, uNoise: G.uNoise, uFog: G.uFog, uAmt: F(.6) });
    this.down = new Pass(DOWN, { tA: T(), uPx: V2(), uFirst: F() }); this.up = new Pass(UP, { tA: T(), uPx: V2() }, { blending: THREE.CustomBlending, blendSrc: THREE.OneFactor, blendDst: THREE.OneFactor, transparent: true }); this.upc = new Pass(UP, { tA: T(), uPx: V2() });
    this.rays = new Pass(RAYS, { tA: T(), tDepth: this.c.tDepth, uSun: V2(), uAmt: F(), uAsp: F(1) });
    this.fin = new Pass(FINAL, { tA: T(), tB: T(), tBlur: T(), tAO: T(), tRay: T(), tVol: T(), tDepth: this.c.tDepth, uNF: this.c.uNF, uPrev: { value: new THREE.Matrix4() }, uInv: { value: new THREE.Matrix4() }, uLift: { value: new THREE.Vector3() }, uGain: { value: new THREE.Vector3(1, 1, 1) }, uSat: F(1), uExp: F(1), uTime: G.uTime, uMB: F(.5), uTilt: F(), uVig: F(1), uHurt: F(), uFade: F(1), uGrey: F(), uBloom: F(.09), uAOk: F(1), uAspect: F(1), uFlash: F() });
    const mk = (v) => { const t = new THREE.DataTexture(new Uint8Array([v, v, v, 255]), 1, 1); t.needsUpdate = true; return t; }; this.black = mk(0); this.white = mk(255);
    this.vp = new THREE.Matrix4(); this.sunP = new THREE.Vector3(); this.volAmt = .6; this.first = true;
  }
  grade(s) { const u = this.fin.u; u.uLift.value.set(...s.grade.lift); u.uGain.value.set(...s.grade.gain); u.uSat.value = s.grade.sat; u.uExp.value = s.grade.exp; this.volAmt = s.moon ? .5 : s.rain ? .12 : .26; this.rayAmt = s.moon ? .1 : s.rain || s.snowfall ? .12 : .5; }
  size(w, h) {
    if (this.w === w && this.h === h) return; this.w = w; this.h = h; this.dispose();
    const dt = new THREE.DepthTexture(w, h, THREE.UnsignedIntType);
    this.main = new THREE.WebGLRenderTarget(w, h, { type: THREE.HalfFloatType, samples: Q.msaa, depthTexture: dt });
    const half = (d, o = HF) => new THREE.WebGLRenderTarget(Math.max(1, w / d | 0), Math.max(1, h / d | 0), o);
    this.a1 = half(2, { depthBuffer: false }); this.a2 = half(2, { depthBuffer: false }); this.v1 = half(4); this.v2 = half(4); this.ray = half(4);
    this.mips = [2, 4, 8, 16, 32, 64].map(d => half(d)); this.soft = half(2); this.c.tDepth.value = dt;
  }
  dispose() { for (const k of ['main', 'a1', 'a2', 'v1', 'v2', 'ray', 'soft']) this[k]?.dispose(); this.mips?.forEach(m => m.dispose()); this.main?.depthTexture?.dispose(); }
  render(scene, cam, light) {
    const r = this.r, f = this.fin.u, px = (p, t) => p.set(1 / t.width, 1 / t.height);
    r.setRenderTarget(this.main); r.clear(); r.render(scene, cam);
    this.c.uNF.value.set(cam.near, cam.far); const t = Math.tan(cam.fov * Math.PI / 360) / cam.zoom; this.c.uTan.value.set(t * cam.aspect, t);
    const pe = cam.projectionMatrixInverse;
    if (Q.ssao) { px(this.ao.u.uPx.value, this.main); this.ao.render(r, this.a1); this.blur.u.tA.value = this.a1.texture; this.blur.u.uD.value.set(1 / this.a1.width, 0); this.blur.render(r, this.a2); this.blur.u.tA.value = this.a2.texture; this.blur.u.uD.value.set(0, 1 / this.a1.height); this.blur.render(r, this.a1); f.tAO.value = this.a1.texture; } else f.tAO.value = this.white;
    const sm = light?.shadow?.map;
    if (Q.volumetric && sm && sm.depthTexture && this.volAmt > 0) { const u = this.vol.u; u.tShadow.value = sm.depthTexture; u.uSM.value.copy(light.shadow.matrix); u.uCamW.value.copy(cam.matrixWorld); u.uAmt.value = this.volAmt; this.vol.render(r, this.v1); this.blur.u.tA.value = this.v1.texture; this.blur.u.uD.value.set(1.2 / this.v1.width, 0); this.blur.render(r, this.v2); this.blur.u.tA.value = this.v2.texture; this.blur.u.uD.value.set(0, 1.2 / this.v1.height); this.blur.render(r, this.v1); f.tVol.value = this.v1.texture; } else f.tVol.value = this.black;
    let src = this.main; for (let i = 0; i < 6; i++) { this.down.u.tA.value = src.texture; px(this.down.u.uPx.value, src); this.down.u.uFirst.value = i ? 0 : 1; this.down.render(r, this.mips[i]); src = this.mips[i]; }
    if (f.uTilt.value > 0) { this.upc.u.tA.value = this.mips[1].texture; px(this.upc.u.uPx.value, this.mips[1]); this.upc.render(r, this.soft); f.tBlur.value = this.soft.texture; } else f.tBlur.value = this.black;
    r.autoClear = false; for (let i = 5; i > 0; i--) { this.up.u.tA.value = this.mips[i].texture; px(this.up.u.uPx.value, this.mips[i]); this.up.render(r, this.mips[i - 1]); }
    const s = this.sunP.copy(G.uSunDir.value).multiplyScalar(500).add(cam.position).project(cam); const vis = s.z < 1 ? Math.max(0, 1 - Math.max(Math.abs(s.x), Math.abs(s.y)) / 1.9) : 0;
    if (vis > 0) { const u = this.rays.u; u.tA.value = this.main.texture; u.uSun.value.set(s.x * .5 + .5, s.y * .5 + .5); u.uAmt.value = vis * (this.rayAmt ?? .5); u.uAsp.value = cam.aspect; this.rays.render(r, this.ray); f.tRay.value = this.ray.texture; } else f.tRay.value = this.black;
    this.vp.multiplyMatrices(cam.projectionMatrix, cam.matrixWorldInverse); f.uInv.value.copy(this.vp).invert(); if (this.first) { f.uPrev.value.copy(this.vp); this.first = false; }
    f.tA.value = this.main.texture; f.tB.value = this.mips[0].texture; f.uBloom.value = .055; if (!Q.motion) f.uMB.value = 0;
    this.fin.render(r, null); f.uPrev.value.copy(this.vp); r.autoClear = true;
  }
}
