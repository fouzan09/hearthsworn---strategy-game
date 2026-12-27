import * as THREE from 'three';
import { G, clamp } from './globals.js';
import { Pass } from './matlib.js';
// Procedural HDRI: atmosphere, ray-marched clouds, stars, aurora and mountain ridges baked once to a float panorama,
// then prefiltered (PMREM) so every surface is lit by it.
const DIRMAP = /* glsl */`
const float PI=3.14159265;
vec3 uv2dir(vec2 u){float el=pow(u.y,1.45)*(PI*.5+.12)-.12;float az=u.x*2.*PI;return vec3(cos(el)*cos(az),sin(el),cos(el)*sin(az));}
vec2 dir2uv(vec3 d){float el=asin(clamp(d.y,-1.,1.));return vec2(atan(d.z,d.x)/(2.*PI),pow(clamp((el+.12)/(PI*.5+.12),0.,1.),1./1.45));}`;
const FRAG = /* glsl */`
precision highp float;in vec2 vUv;out vec4 o;
uniform vec3 uSun,uZen,uHor,uSunC,uCloudL,uCloudD,uRidge;uniform float uCover,uNight,uAurora,uSeed,uMist;
${DIRMAP}
float h3(vec3 p){p=fract(p*.3183099+.1);p*=17.;return fract(p.x*p.y*p.z*(p.x+p.y+p.z));}
float n3(vec3 x){vec3 i=floor(x),f=fract(x);f=f*f*(3.-2.*f);return mix(mix(mix(h3(i),h3(i+vec3(1,0,0)),f.x),mix(h3(i+vec3(0,1,0)),h3(i+vec3(1,1,0)),f.x),f.y),mix(mix(h3(i+vec3(0,0,1)),h3(i+vec3(1,0,1)),f.x),mix(h3(i+vec3(0,1,1)),h3(i+vec3(1,1,1)),f.x),f.y),f.z);}
float f3(vec3 p,int n){float a=.5,v=0.;for(int i=0;i<n;i++){v+=a*n3(p);p=p*2.03+vec3(1.7,9.2,3.1);a*=.5;}return v;}
float dens(vec3 p,int n){float h=(p.y-1.5)/1.3;float sh=smoothstep(0.,.18,h)*smoothstep(1.,.35,h);float b=f3(p*vec3(.62,1.,.62)+uSeed,n);return max(0.,(b-(1.-uCover))*sh*3.4);}
void main(){vec3 d=uv2dir(vUv);float y=max(d.y,0.);
 float sd=max(dot(d,uSun),0.);
 vec3 c=mix(uHor,uZen,pow(smoothstep(-.02,.75,d.y),.55));
 c+=uSunC*(pow(sd,5.)*.10+pow(sd,40.)*.35+pow(sd,350.)*1.6)*(1.-y*.3);
 c+=uSunC*exp(-y*9.)*pow(sd*.5+.5,3.)*.18;
 if(uNight>.0){vec3 q=d*170.;vec3 i=floor(q);float r=h3(i+3.);float s=smoothstep(.5,.0,length(fract(q)-.5)*1.4)*step(.988,r);float mw=pow(f3(d*3.+4.,5),3.)*exp(-pow(dot(d,normalize(vec3(.6,.35,-.7)))*3.,2.));
  c+=uNight*(s*vec3(.9,.95,1.2)*(r-.98)*90.+mw*vec3(.5,.55,.9)*1.3)*smoothstep(0.,.25,d.y);
  if(uAurora>0.){for(int k=0;k<18;k++){float h=.9+float(k)*.09;vec3 p=d/max(d.y,.05)*h;float w=f3(vec3(p.xz*.32,uSeed),4);float band=exp(-pow((w-.47)*26.,2.));float st=.55+.9*n3(vec3(p.xz*4.5,1.));c+=uAurora*band*st*mix(vec3(.08,1.,.5),vec3(.5,.18,.9),float(k)/18.)*.085*smoothstep(.04,.25,d.y);}}}
 // raymarched clouds
 if(d.y>.005&&uCover>.05){float t0=1.5/max(d.y,.03),t1=2.8/max(d.y,.03);t1=min(t1,t0+7.);float st=(t1-t0)/42.;float T=1.;vec3 acc=vec3(0.);float ph=.55+.9*pow(sd,6.)+1.6*pow(sd,60.);
  float j=h3(vec3(gl_FragCoord.xy,1.));
  for(int i=0;i<42;i++){vec3 p=d*(t0+st*(float(i)+j));float de=dens(p,6);if(de>.002){float s=0.;for(int k=1;k<5;k++)s+=dens(p+uSun*.17*float(k),3);float li=exp(-s*1.25)*(1.-exp(-de*6.)*.55);
    vec3 lc=mix(uCloudD,uCloudL*ph,li);float a=1.-exp(-de*st*5.5);acc+=T*a*lc;T*=1.-a;if(T<.02)break;}}
  float fade=smoothstep(.02,.16,d.y);vec3 cl=acc+c*T;c=mix(c,cl,fade);}
 // two ridgelines of distant mountains
 float az=atan(d.z,d.x);vec2 cir=vec2(cos(az),sin(az));
 for(int k=0;k<3;k++){float fk=float(k);float r=0.,a=.5;vec3 q=vec3(cir*(2.6+fk*1.9),fk*7.+uSeed);for(int i=0;i<6;i++){r+=a*(1.-abs(n3(q)*2.-1.));q=q*2.07+3.1;a*=.52;}
  float hh=(r-.42)*(.30-.075*fk)-.012*fk;float e=asin(d.y);float m=smoothstep(hh+.002,hh-.002,e);
  if(m>0.){float sl=f3(vec3(cir*(26.+fk*20.),e*60.),4);float snow=smoothstep(.035,.09,e+sl*.05-.02);vec3 rc=mix(uRidge*(.55+.5*sl),uRidge*1.9+uSunC*.05*sl,snow*.55);
   float fog=mix(.80,.42,fk/2.)*(.72+.28*exp(-max(e,0.)*22.));vec3 hz=mix(uHor,uHor+uSunC*.22,pow(sd,5.));c=mix(c,mix(rc,hz,clamp(fog+uMist,0.,1.)),m);}}
 c=mix(c,mix(uHor,uHor+uSunC*.2,pow(sd,6.))*.92,smoothstep(.02,-.05,d.y));
 o=vec4(min(c,vec3(60.)),1.);}
`;
const V = (a) => new THREE.Vector3(...a);
export const SKIES = {
  dawn: { el: 7, zen: [.16, .26, .52], hor: [1.0, .62, .46], sunC: [5.5, 2.5, 1.2], cl: [1.9, 1.05, .8], cd: [.33, .27, .38], ridge: [.16, .15, .22], cover: .50, light: [1, .62, .38], I: 4.0, env: 0.65, fog: [0.0032, .075], fc: [.72, .5, .45], fs: [1.44, 0.76, 0.36], grade: { lift: [.012, .004, .02], gain: [1.07, 1, .93], sat: 1.1, exp: 1.0 }, cloud: .4 },
  day: { el: 42, zen: [.10, .27, .68], hor: [.62, .78, .98], sunC: [3.4, 3.0, 2.4], cl: [2.1, 2.05, 1.95], cd: [.42, .5, .64], ridge: [.17, .2, .26], cover: .52, light: [1, .91, .74], I: 5.6, env: .50, fog: [0.0016, .05], fc: [.55, .68, .86], fs: [0.72, 0.66, 0.56], grade: { lift: [0, .004, .01], gain: [1.03, 1.01, .97], sat: 1.02, exp: .80 }, cloud: .75 },
  gold: { el: 13, zen: [.11, .24, .54], hor: [.95, .72, .50], sunC: [5.6, 3.1, 1.4], cl: [2.3, 1.5, 1.0], cd: [.32, .31, .42], ridge: [.13, .14, .19], cover: .47, light: [1, .74, .46], I: 5.2, env: .66, fog: [.0022, .06], fc: [.50, .47, .46], fs: [1.5, .95, .5], grade: { lift: [.002, .004, .018], gain: [1.05, 1.0, .95], sat: 1.12, exp: .86 }, cloud: .45 },
  dusk: { el: 5, zen: [.07, .11, .32], hor: [.78, .36, .30], sunC: [4.2, 1.6, .75], cl: [1.5, .66, .52], cd: [.17, .14, .27], ridge: [.07, .065, .12], cover: .55, light: [1, .58, .36], I: 3.0, env: .85, fog: [.0030, .07], fc: [.27, .20, .27], fs: [.95, .40, .24], night: .25, grade: { lift: [.008, .004, .03], gain: [1.03, .98, .99], sat: 1.04, exp: 1.12 }, cloud: .2 },
  night: { el: 34, zen: [.008, .014, .042], hor: [.045, .07, .13], sunC: [.5, .62, .95], cl: [.16, .2, .3], cd: [.02, .026, .045], ridge: [.02, .026, .042], cover: .42, light: [.55, .7, 1], I: 1.15, env: 1.08, fog: [0.0032, .06], fc: [.045, .066, .12], fs: [0.10, 0.13, 0.20], night: 1, grade: { lift: [.002, .006, .022], gain: [.96, 1, 1.12], sat: .92, exp: 1.55 }, cloud: .3, moon: 1 },
  storm: { el: 28, zen: [.13, .16, .20], hor: [.34, .38, .42], sunC: [.6, .65, .7], cl: [.62, .66, .72], cd: [.11, .13, .165], ridge: [.09, .1, .12], cover: .70, light: [.72, .82, 1], I: 1.5, env: 0.83, fog: [0.0048, .045], fc: [.27, .31, .35], fs: [0.27, 0.30, 0.33], grade: { lift: [.0, .005, .014], gain: [.96, 1, 1.05], sat: .82, exp: 1.2 }, cloud: .4, rain: 1, wet: 1 },
  snow: { el: 18, zen: [.30, .40, .56], hor: [.80, .85, .94], sunC: [2.0, 1.75, 1.5], cl: [1.3, 1.25, 1.22], cd: [.45, .5, .6], ridge: [.24, .27, .34], cover: .58, light: [1, .87, .74], I: 2.7, env: 0.61, fog: [0.0042, .04], fc: [.60, .67, .77], fs: [0.79, 0.71, 0.60], grade: { lift: [0, .006, .016], gain: [.98, 1, 1.05], sat: .92, exp: .82 }, cloud: .3, snowfall: 1, snow: 1 },
  aurora: { el: 40, zen: [.006, .014, .036], hor: [.04, .085, .12], sunC: [.4, .6, .75], cl: [.1, .15, .2], cd: [.014, .022, .035], ridge: [.03, .04, .055], cover: .30, light: [.55, .85, .95], I: .62, env: .8, fog: [0.0028, .05], fc: [.04, .08, .11], fs: [0.07, 0.14, 0.16], night: 1, aurora: 1, grade: { lift: [.0, .008, .018], gain: [.94, 1.03, 1.1], sat: 1.0, exp: 1.3 }, cloud: .1, snowfall: .35, snow: 1, moon: 1 },
};
export class Sky {
  constructor(renderer, scene) {
    this.r = renderer; this.scene = scene;
    this.rt = new THREE.WebGLRenderTarget(2560, 768, { type: THREE.HalfFloatType, depthBuffer: false, wrapS: THREE.RepeatWrapping, generateMipmaps: false });
    const z = () => ({ value: new THREE.Vector3() }), f = () => ({ value: 0 });
    this.bake = new Pass(FRAG, { uSun: z(), uZen: z(), uHor: z(), uSunC: z(), uCloudL: z(), uCloudD: z(), uRidge: z(), uCover: f(), uNight: f(), uAurora: f(), uSeed: f(), uMist: f() });
    this.u = { uSky: { value: this.rt.texture }, uSunDir: G.uSunDir, uSunC: z(), uMoon: f(), uFogCol: G.uFogCol, uTime: G.uTime, uFlash: f(), uDisc: { value: 1 } };
    this.dome = new THREE.Mesh(new THREE.SphereGeometry(1, 48, 32), new THREE.ShaderMaterial({
      glslVersion: THREE.GLSL3, side: THREE.BackSide, depthWrite: false, uniforms: this.u,
      vertexShader: `out vec3 vD;void main(){vD=position;vec4 p=projectionMatrix*mat4(mat3(modelViewMatrix))*vec4(position*100.,1.);gl_Position=p.xyww;gl_Position.z=p.w*.999999;}`,
      fragmentShader: `precision highp float;in vec3 vD;out vec4 o;uniform sampler2D uSky;uniform vec3 uSunDir,uSunC,uFogCol;uniform float uMoon,uFlash,uDisc;${DIRMAP}
      void main(){vec3 d=normalize(vD);vec2 u=dir2uv(d);vec3 c=textureLod(uSky,u,0.).rgb;float s=dot(d,uSunDir);
      float cl=smoothstep(4.,.4,abs(dot(c,vec3(.33))-dot(uSunC,vec3(.33))*.35));
      if(uMoon>.5){float m=smoothstep(.99955,.99963,s);c+=m*vec3(2.6,2.8,3.2)*(.72+.28*sin(d.x*190.)*sin(d.y*230.))*uDisc;c+=pow(max(s,0.),900.)*.35;}
      else c+=uSunC*(smoothstep(.99972,.99985,s)*9.+pow(max(s,0.),1600.)*2.)*uDisc;
      if(d.y<-.05)c=mix(c,uFogCol*.35,smoothstep(-.05,-.3,d.y));
      c+=uFlash*vec3(.7,.8,1.2)*smoothstep(-.1,.6,d.y);
      o=vec4(c,1.);}` }));
    this.dome.frustumCulled = false; this.dome.renderOrder = -10; scene.add(this.dome);
    this.envScene = new THREE.Scene(); this.envDome = new THREE.Mesh(this.dome.geometry, this.dome.material); this.envDome.frustumCulled = false; this.envScene.add(this.envDome);
    this.pm = new THREE.PMREMGenerator(renderer);
  }
  set(name, az = .8, seed = 3) {
    const s = SKIES[name], b = this.bake.u, el = s.el * Math.PI / 180; this.cur = s; this.name = name;
    G.uSunDir.value.set(Math.cos(el) * Math.cos(az), Math.sin(el), Math.cos(el) * Math.sin(az)).normalize();
    b.uSun.value.copy(G.uSunDir.value); b.uZen.value.set(...s.zen); b.uHor.value.set(...s.hor); b.uSunC.value.set(...s.sunC); b.uCloudL.value.set(...s.cl); b.uCloudD.value.set(...s.cd); b.uRidge.value.set(...s.ridge);
    b.uCover.value = s.cover; b.uNight.value = s.night || 0; b.uAurora.value = s.aurora || 0; b.uSeed.value = seed; b.uMist.value = s.rain ? .3 : 0;
    this.bake.render(this.r, this.rt);
    this.u.uSunC.value.set(...s.sunC); this.u.uMoon.value = s.moon || 0;
    G.uFogCol.value.set(...s.fc); G.uFogSun.value.set(...s.fs); G.uFog.value.set(s.fog[0], s.fog[1], 0, .97);
    G.uCloud.value = s.cloud; G.uWet.value = s.wet || 0; G.uSnow.value = s.snow || 0;
    this.u.uDisc.value = 0; const old = this.env; this.env = this.pm.fromScene(this.envScene, 0, .1, 1000); this.u.uDisc.value = 1; old?.dispose();
    this.scene.environment = this.env.texture; this.scene.environmentIntensity = s.env;
    this.r.setRenderTarget(null); return s;
  }
}
