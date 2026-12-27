import * as THREE from 'three';
import { G } from './globals.js';
// One PBR uber-material: array textured, optional GPU skinning, sub-surface scattering, height fog, cloud shadow.
export const FOG_PARS = /* glsl */`
uniform vec3 uSunDir,uFogCol,uFogSun;uniform vec4 uFog;
vec3 applyFog(vec3 c,vec3 wp){vec3 d=wp-cameraPosition;float l=length(d);d/=max(l,1e-4);
 float hf=exp(-max(0.,mix(cameraPosition.y,wp.y,.6)-uFog.z)*uFog.y);
 float f=(1.-exp(-pow(l*uFog.x,1.25)*(.3+1.1*hf)))*uFog.w;
 float s=pow(max(dot(d,uSunDir),0.),7.);return mix(c,mix(uFogCol,uFogSun,s*.85),f);}
`;
const SKIN_PARS = /* glsl */`
uniform highp sampler2D uBones;attribute vec4 aBone;attribute float iRow;attribute vec3 iA,iB;attribute vec4 iFx;
mat4 boneM(float b){int x=int(b+.5)*3,y=int(iRow+.5);vec4 a=texelFetch(uBones,ivec2(x,y),0),c=texelFetch(uBones,ivec2(x+1,y),0),d=texelFetch(uBones,ivec2(x+2,y),0);
 return mat4(a.x,c.x,d.x,0.,a.y,c.y,d.y,0.,a.z,c.z,d.z,0.,a.w,c.w,d.w,1.);}
mat4 skM(){return boneM(aBone.x)*(1.-aBone.z)+boneM(aBone.y)*aBone.z;}
`;
const FLAP = /* glsl */`
#ifdef CROWD
 mat4 sk=skM();
 if(aBone.w>0.){float t=uTime*3.2+iRow*1.7;vec3 wv=vec3(uWind.x,0.,uWind.y);float k=aBone.w*aBone.w;
  vec3 wd=(sk*vec4(transformed,1.)).xyz;wd+=wv*k*(.16+.12*sin(t+transformed.x*5.+k*4.))+vec3(sin(t*1.3+k*7.),cos(t*1.9+k*6.)*.35,cos(t*1.1+k*5.))*.075*k;transformed=wd;}
 else transformed=(sk*vec4(transformed,1.)).xyz;
#endif
#ifdef SWAY
 {vec3 wo=vec3(0.);
 #ifdef USE_INSTANCING
 wo=instanceMatrix[3].xyz;
 #endif
 float t=uTime*1.4+wo.x*.3+wo.z*.23;float k=aData.w;float hh=position.y*.12;
 transformed.xz+=uWind*(sin(t)*.5+.5+.35*sin(t*2.7+position.y))*hh*hh*.22;
 transformed+=vec3(sin(t*4.1+position.x*3.+position.y*2.),sin(t*3.7+position.z*3.),cos(t*4.6+position.y*3.))*.028*k*(.5+length(uWind));}
#endif
#ifdef FLAG
 {float k=clamp(uv.x,0.,1.);float t=uTime*5.;transformed.z+=sin(position.x*3.2-t)*.22*k;transformed.y+=sin(position.x*2.1-t*.8)*.07*k-k*k*.12;}
#endif
`;
const ATTR = `attribute vec4 aData;attribute vec3 aTint;uniform float uTime;uniform vec2 uWind;`;
export function uber(o = {}) {
  const m = new THREE.MeshStandardMaterial({ side: o.double ? THREE.DoubleSide : THREE.FrontSide, roughness: 1, metalness: 1, envMapIntensity: o.env ?? 1 });
  if (o.leaf) { m.alphaTest = .5; }
  const defs = {}; if (o.crowd) defs.CROWD = 1; if (o.sway) defs.SWAY = 1; if (o.flag) defs.FLAG = 1; if (o.leaf) defs.LEAF = 1; if (o.terrain) defs.TERRAIN = 1;
  m.defines = { ...m.defines, ...defs };
  const extra = o.uniforms || {};
  m.onBeforeCompile = (s) => {
    Object.assign(s.uniforms, G, extra);
    s.vertexShader = s.vertexShader
      .replace('#include <common>', `#include <common>\n${o.terrain ? 'uniform float uTime;uniform vec2 uWind;' : ATTR}\n${o.crowd ? SKIN_PARS : ''}
       varying vec2 vU;varying vec4 vD;varying vec3 vT;varying vec3 vWP;varying vec4 vFx;`)
      .replace('#include <beginnormal_vertex>', o.crowd ? `vec3 objectNormal=mat3(skM())*normal;` : '#include <beginnormal_vertex>')
      .replace('#include <begin_vertex>', `#include <begin_vertex>\n${FLAP}
       vU=uv;vFx=vec4(0.);
       #ifdef TERRAIN
        vD=vec4(11.,0.,0.,0.);vT=vec3(1.);
       #else
        vD=aData;vT=aTint*aTint;
        #ifdef CROWD
         vFx=iFx;if(aData.y>1.5)vT*=iB;else if(aData.y>.5)vT*=iA;
        #endif
        #ifdef USE_INSTANCING
         #ifdef USE_INSTANCING_COLOR
          vT*=mix(vec3(1.),instanceColor,step(.5,aData.y));
         #endif
        #endif
       #endif
       {vec4 q=vec4(transformed,1.);
       #ifdef USE_INSTANCING
        q=instanceMatrix*q;
       #endif
       vWP=(modelMatrix*q).xyz;}`);
    if (o.crowd) s.vertexShader = s.vertexShader.replace('#include <color_vertex>', '');
    if (!o.crowd) s.vertexShader = s.vertexShader.replace('#include <color_vertex>', '');
    let lights = THREE.ShaderChunk.lights_fragment_begin.replace('getDirectionalLightInfo( directionalLight, directLight );',
      `getDirectionalLightInfo( directionalLight, directLight );\n directLight.color*=cloudSh;`);
    s.fragmentShader = s.fragmentShader
      .replace('#include <common>', `#include <common>
       precision highp sampler2DArray;uniform sampler2DArray uAlb,uNrm;uniform sampler2D uNoise;uniform float uTime,uCloud,uWet,uSnow;
       varying vec2 vU;varying vec4 vD;varying vec3 vT;varying vec3 vWP;varying vec4 vFx;
       ${FOG_PARS}
       mat3 tFrame(vec3 p,vec3 N,vec2 uv){vec3 a=dFdx(p),b=dFdy(p);vec2 c=dFdx(uv),d=dFdy(uv);vec3 q=cross(b,N),r=cross(N,a);vec3 T=q*c.x+r*d.x,B=q*c.y+r*d.y;float k=max(dot(T,T),dot(B,B));float s=k==0.?0.:inversesqrt(k);return mat3(T*s,B*s,N);}
       vec4 mA,mN;float matAO;
       ${o.fragPars || ''}`)
      .replace('#include <map_fragment>', `
       float cl=texture2D(uNoise,vWP.xz*.0021+uTime*.0035).r;float cloudSh=mix(1.,smoothstep(.36,.6,cl)*.88+.12,uCloud);
       ${o.map || `float ly=floor(vD.x+.5);mA=texture(uAlb,vec3(vU,ly));mN=texture(uNrm,vec3(vU,ly));mA.rgb*=mA.rgb;mA.rgb*=vT;
       #ifdef LEAF
        diffuseColor.a=leafA(vU);
        mA.rgb=vT*(.75+.5*leafT);mA.a=0.;mN=vec4(.5,.5,.55,1.);
       #endif
       #ifdef CROWD
        float gr=texture2D(uNoise,vU*.37+vFx.x*3.).g;float dm=smoothstep(.72-vFx.x*.5,.9-vFx.x*.5,gr);
        mA.rgb=mix(mA.rgb,vec3(.09,.055,.035),dm*.7);mN.b=mix(mN.b,.9,dm);mA.a*=1.-dm*.7;
        float bl=smoothstep(.86-vFx.w*.32,.9-vFx.w*.32,texture2D(uNoise,vU*.6+.3).g)*step(.02,vFx.w);mA.rgb=mix(mA.rgb,vec3(.075,.006,.005),bl*.85);mN.b=mix(mN.b,.3,bl);
       #endif`}
       {float up=smoothstep(.45,.8,normalize(cross(dFdx(vWP),dFdy(vWP))).y);${o.noSnow || o.crowd ? '' : `float sn=uSnow*smoothstep(.25,.6,up*(.55+.6*texture2D(uNoise,vWP.xz*.11).r));mA.rgb=mix(mA.rgb,vec3(.78,.84,.92),sn);mN.b=mix(mN.b,.7,sn);mA.a*=1.-sn;`}
       
#ifndef LEAF
mN.b=mix(mN.b,mN.b*.35,uWet);
#endif
mA.rgb*=1.-uWet*.35;}
       diffuseColor.rgb=mA.rgb;matAO=mN.a;`)
      .replace('#include <roughnessmap_fragment>', 'float roughnessFactor=mN.b;')
      .replace('#include <metalnessmap_fragment>', 'float metalnessFactor=mA.a;')
      .replace('#include <normal_fragment_maps>', `
       #ifndef LEAF
       {vec3 tn=vec3((mN.xy*2.-1.),0.);tn.z=sqrt(max(0.,1.-dot(tn.xy,tn.xy)));mat3 tf=tFrame(-vViewPosition,normal,vU);
       #ifdef DOUBLE_SIDED
       #endif
       normal=normalize(tf*tn);}
       #endif
       ${o.normal || ''}`)
      .replace('#include <emissivemap_fragment>', `totalEmissiveRadiance+=vT*vD.z*8.;
       #ifdef CROWD
        if(vFx.y<0.){float fz=smoothstep(.25,.75,texture2D(uNoise,vU*1.7).g+.35);totalEmissiveRadiance+=vec3(.10,.24,.38)*-vFx.y*(.35+fz);}else totalEmissiveRadiance+=vec3(1.,.55,.3)*vFx.y*.16;
        if(vD.w>1.5){float fl=texture2D(uNoise,vU*vec2(1.,.6)-vec2(0.,uTime*1.1)).r;totalEmissiveRadiance+=vec3(3.2,1.05,.22)*vFx.z*(1.+6.*fl*fl);}
       #endif`)
      .replace('#include <lights_fragment_begin>', lights)
      .replace('#include <aomap_fragment>', `
       reflectedLight.indirectDiffuse*=matAO;reflectedLight.indirectSpecular*=mix(1.,matAO,.8);reflectedLight.directDiffuse*=mix(1.,matAO,.35);
       #if NUM_DIR_LIGHTS > 0
       {float sss=min(vD.w,1.);
       #ifdef LEAF
       sss=1.;
       #endif
       if(sss>0.){vec3 Ld=directionalLights[0].direction;vec3 lc=directionalLights[0].color*cloudSh;float nl=dot(normal,Ld);
        float wrap=max(0.,(nl+.55)/2.4)-max(0.,nl)*.42;float back=pow(max(0.,dot(geometryViewDir,-normalize(Ld+normal*.35))),3.);
        vec3 sh=mix(directLight.color,lc,.18)*sss;
        #ifdef LEAF
         reflectedLight.directDiffuse+=sh*(max(0.,wrap)*.5+back*.9)*vec3(1.15,1.05,.45)*mA.rgb*.9;
        #else
         reflectedLight.directDiffuse+=sh*(max(0.,wrap)*vec3(1.,.36,.22)+back*vec3(.8,.22,.1)*.4)*mA.rgb*.6;
        #endif
       }}
       #endif`)
      .replace('#include <opaque_fragment>', `outgoingLight=applyFog(outgoingLight,vWP);\n#include <opaque_fragment>`);
    if (o.leaf) s.fragmentShader = s.fragmentShader.replace('void main() {', LEAFFN + 'void main() {');
  };
  m.customProgramCacheKey = () => JSON.stringify(defs) + (o.key || '') + (o.noSnow ? 'n' : '');
  // matching shadow material
  const d = new THREE.MeshDepthMaterial({ side: o.double ? THREE.DoubleSide : THREE.FrontSide });
  d.defines = { ...defs }; if (o.leaf) d.alphaTest = .5;
  d.onBeforeCompile = (s) => {
    Object.assign(s.uniforms, G);
    s.vertexShader = s.vertexShader.replace('#include <common>', `#include <common>\n${ATTR}\n${o.crowd ? SKIN_PARS : ''}\nvarying vec2 vU;`).replace('#include <begin_vertex>', `#include <begin_vertex>\nvU=uv;${FLAP}`);
    if (o.leaf) s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\nvarying vec2 vU;' + LEAFFN).replace('#include <map_fragment>', 'diffuseColor.a=leafA(vU);');
  };
  d.customProgramCacheKey = () => 'D' + JSON.stringify(defs);
  m.userData.depth = d;
  return m;
}
// leaf cluster card drawn analytically. uv.x integer part selects kind: 0 broadleaf, 2 pine
const LEAFFN = /* glsl */`
float leafT=0.;
float lh(vec2 p){return fract(sin(dot(p,vec2(12.9898,78.233)))*43758.5453);}
float leafA(vec2 uv){float a=0.;
 if(uv.x>1.5){vec2 p=vec2(uv.x-2.,uv.y);float x=(p.x-.5)*2.;float w=(1.-p.y)*.95+.05;float s=abs(x);
  float nd=abs(fract((p.y*13.+s*3.4))-.5);float edge=w*(.7+.3*lh(vec2(floor(p.y*13.+s*3.4),x>0.?1.:0.)));
  a=max(step(s,edge)*step(.17,nd),step(s,.035));leafT=p.y*.6+(.5-nd);return a*step(.01,p.y);}
 vec2 p=uv*6.;vec2 c=floor(p);
 for(int y=-1;y<=1;y++)for(int x=-1;x<=1;x++){vec2 g=c+vec2(x,y);float r=lh(g),r2=lh(g+7.);vec2 o=g+vec2(r,r2);
  if(length(o/6.-.5)>.43)continue;vec2 q=p-o;float an=r*6.28;q=mat2(cos(an),-sin(an),sin(an),cos(an))*q;q.y*=1.9;
  float d=length(q)+abs(q.x)*.12;if(d<.66){a=1.;leafT=r2+(.5-abs(q.y))*.5;}}
 return a;}
`;
