import * as THREE from 'three';
import { G } from './globals.js';
// Every surface in the game is synthesised on the GPU at boot: one shader, 16 layers.
// Array A: sqrt(albedo) rgb + metalness. Array B: normal.xy, roughness, cavity AO.
const NOISE = /* glsl */`
float h1(vec2 p){p=fract(p*vec2(123.34,456.21));p+=dot(p,p+45.32);return fract(p.x*p.y);}
vec2 h2(vec2 p){float n=h1(p);return vec2(n,h1(p+n*17.3+3.1));}
float vn(vec2 p,vec2 per){vec2 i=floor(p),f=fract(p);f=f*f*f*(f*(f*6.-15.)+10.);
 float a=h1(mod(i,per)),b=h1(mod(i+vec2(1,0),per)),c=h1(mod(i+vec2(0,1),per)),d=h1(mod(i+vec2(1,1),per));
 return mix(mix(a,b,f.x),mix(c,d,f.x),f.y);}
float fbm(vec2 uv,vec2 per,int o){float a=.5,v=0.,n=0.;for(int i=0;i<o;i++){v+=a*vn(uv*per+float(i)*7.,per);n+=a;per*=2.;a*=.5;}return v/n;}
float rdg(vec2 uv,vec2 per,int o){float a=.5,v=0.,n=0.;for(int i=0;i<o;i++){float r=1.-abs(vn(uv*per+float(i)*7.,per)*2.-1.);v+=a*r*r;n+=a;per*=2.;a*=.5;}return v/n;}
vec3 vor(vec2 p,vec2 per){vec2 i=floor(p),f=fract(p);float d1=9.,d2=9.,id=0.;for(int y=-1;y<=1;y++)for(int x=-1;x<=1;x++){vec2 g=vec2(x,y);vec2 c=mod(i+g,per);vec2 o=h2(c);float d=length(g+o-f);if(d<d1){d2=d1;d1=d;id=h1(c+9.);}else if(d<d2)d2=d;}return vec3(d1,d2,id);}
`;
const FRAG = /* glsl */`
precision highp float; precision highp int;
in vec2 vUv; layout(location=0) out vec4 oA; layout(location=1) out vec4 oB;
uniform int uId;
${NOISE}
struct M{float h;vec3 a;float r;float m;};
float ring(vec2 p,float R,float w){float d=abs(length(p)-R)/w;return sqrt(max(0.,1.-d*d));}
M mat(vec2 uv){M o;o.m=0.;o.r=.8;o.h=0.;o.a=vec3(.8);
 if(uId==0){vec2 p=uv*56.;vec2 c=floor(p),f=fract(p)-.5;float ck=mod(c.x+c.y,2.);
  float w=ck>.5?sqrt(max(0.,1.-3.2*f.x*f.x))*(1.-f.y*f.y*1.6):sqrt(max(0.,1.-3.2*f.y*f.y))*(1.-f.x*f.x*1.6);
  float b=fbm(uv,vec2(6),5);o.h=w*.3+b*.9;o.a=vec3(.62+.24*w+.3*(b-.5));o.r=.92-.1*w;}
 else if(uId==1){vec3 v=vor(uv*26.,vec2(26));float b=fbm(uv,vec2(5),5);float e=smoothstep(0.,.18,v.y-v.x);o.h=e*.35+b*.6;
  o.a=vec3(.55,.5,.46)*(.55+.4*e)*(.6+.8*b);o.r=.62-.2*b+.1*(1.-e);}
 else if(uId==2){vec2 g=vec2(12.,14.);float h=0.;for(int k=0;k<3;k++){vec2 p=uv*g+vec2(k==1?.5:0.,k==0?0.:(k==1?.5:1.));vec2 f=fract(p)-.5;f.x*=.95;float r=ring(f,.40,.13);h=max(h,r*(.72+.28*sin(f.x*5.+float(k)*3.)));}
  float b=fbm(uv,vec2(6),4);o.h=h*.9;o.m=smoothstep(.1,.35,h);o.a=mix(vec3(.05,.045,.04),vec3(.56,.55,.53)*(.65+.55*b),o.m);o.r=mix(.95,.34+.25*b,o.m);}
 else if(uId==3){float s=fbm(uv*vec2(1.,1.),vec2(4,90),3);float b=fbm(uv,vec2(5),6);float d=vor(uv*9.,vec2(9)).x;float ru=smoothstep(.62,.8,fbm(uv+.37,vec2(4),6));
  float sc=smoothstep(.93,.99,vn(uv*vec2(11.,260.)+vec2(uv.y*20.,0.),vec2(11,260)));
  o.h=b*.35+d*.25-sc*.1+s*.05;o.m=1.-ru*.75;o.a=mix(vec3(.62,.62,.63)*(.8+.3*s),vec3(.2,.105,.055),ru);o.r=mix(.2+.22*b+.1*s,.85,ru)+sc*.1;}
 else if(uId==4){float p=vor(uv*70.,vec2(70)).x;float b=fbm(uv,vec2(5),5);o.h=p*.15+b*.35;o.a=vec3(.78,.55,.44)*(.82+.36*b)*(.93+.1*p);o.a.gb*=1.-.18*fbm(uv+.5,vec2(3),3);o.r=.46+.14*b;}
 else if(uId==5){float n=4.;float px=uv.x*n;float id=floor(px);float fx=fract(px);float g=smoothstep(0.,.05,fx)*smoothstep(1.,.95,fx);float rn=h1(vec2(id,3.));
  float gr=fbm(vec2(uv.x,uv.y+rn),vec2(64,3),4);float rg=rdg(vec2(uv.x+rn*.1,uv.y+rn),vec2(20,2),4);o.h=g*.9+gr*.22+rg*.2;
  o.a=mix(vec3(.17,.11,.07),vec3(.46,.33,.22),gr*.6+rg*.35)*(.7+.5*rn)*(.35+.65*g);o.r=.78+.15*gr;}
 else if(uId==6){float a=fbm(uv+vec2(fbm(uv,vec2(4),3)*.06,0.),vec2(90,5),3);float b=fbm(uv,vec2(8,4),4);o.h=a*.8+b*.6;o.a=vec3(.45+.6*a*b+.15*a);o.r=.72+.15*a;}
 else if(uId==7){float rows=6.;float y=uv.y*rows;float r=floor(y);float off=h1(vec2(r,1.))*.7+mod(r,2.)*.5;float cols=3.;float x=uv.x*cols+off;vec2 c=vec2(mod(floor(x),cols),r);
  vec2 f=vec2(fract(x),fract(y));float w=fbm(uv,vec2(14),4)-.5;float ex=min(f.x,1.-f.x)*2./cols*rows*.5,ey=min(f.y,1.-f.y);float e=min(ex,ey)+w*.09;float k=smoothstep(.02,.13,e);
  float n=fbm(uv,vec2(9),6);float id=h1(c+5.);float pit=smoothstep(.62,.75,fbm(uv+.21,vec2(26),3));o.h=k*(1.1+id*.35)+n*.7-pit*.3;
  o.a=mix(vec3(.23,.21,.18),mix(vec3(.40,.385,.35),vec3(.50,.46,.40),id)*(.55+.8*n),k);float mo=smoothstep(.55,.75,fbm(uv+.6,vec2(4),5))*(1.-k*.45);o.a=mix(o.a,vec3(.13,.17,.06),mo*.7);o.r=.86-.1*n;}
 else if(uId==8){float b=fbm(uv,vec2(5),6);float c=smoothstep(.035,.0,abs(fbm(uv+.3,vec2(5),5)-.5))*.6*smoothstep(.45,.7,b);float s=fbm(uv,vec2(24,3),3);o.h=b*.6-c*.4;o.a=vec3(.70,.64,.53)*(.7+.42*b)*(1.-c*.55)*(.82+.28*s);o.r=.93;}
 else if(uId==9){float s=fbm(vec2(uv.x+fbm(uv,vec2(6),3)*.03,uv.y),vec2(80,4),4);float y=fract(uv.y*4.+fbm(uv,vec2(12,4),3)*.35);float b=fbm(uv,vec2(4),4);o.h=s*.9+y*.8;o.a=mix(vec3(.16,.12,.07),vec3(.52,.42,.25),s*.75+b*.3)*(.5+.55*y);o.r=.95;}
 else if(uId==10){float w=fbm(uv,vec2(4),4)*.08;float a=rdg(vec2(uv.x+w,uv.y),vec2(9,2),5);float b=fbm(uv,vec2(20,8),4);o.h=a*1.5+b*.4;o.a=mix(vec3(.10,.075,.055),vec3(.33,.27,.21),a*.8+b*.3);float mo=smoothstep(.56,.72,fbm(uv+.4,vec2(3),4));o.a=mix(o.a,vec3(.13,.17,.07),mo*.55);o.r=.92;}
 else if(uId==11){float b=fbm(uv,vec2(5),6);float s=fbm(uv,vec2(70),3);float bl=rdg(uv+b*.02,vec2(50,34),3);o.h=bl*.8+b*.7;o.a=mix(vec3(.085,.10,.035),vec3(.24,.27,.085),b*.7+bl*.35)*(.7+.6*s);o.a=mix(o.a,vec3(.33,.28,.14),smoothstep(.55,.78,fbm(uv+.7,vec2(7),5))*.5);o.r=.93;}
 else if(uId==12){vec3 v=vor(uv*16.,vec2(16));vec3 v2=vor(uv*38.+3.,vec2(38));float b=fbm(uv,vec2(5),6);float st=smoothstep(.36,.2,v.x)*step(.62,v.z);float s2=smoothstep(.34,.16,v2.x)*step(.6,v2.z);
  o.h=b*.9+st*.7+s2*.25;o.a=mix(vec3(.17,.115,.07),vec3(.34,.25,.16),b);o.a=mix(o.a,vec3(.36,.33,.29)*(.7+.5*v.z),max(st,s2*.8));o.r=.95-.15*st;}
 else if(uId==13){float w=fbm(uv,vec2(4),5);float r=rdg(uv+w*.12,vec2(4,6),6);float cr=smoothstep(.06,.0,abs(fbm(uv+.4,vec2(5),5)-.5));float b=fbm(uv,vec2(18),4);o.h=r*1.5+b*.35-cr*.5;o.a=mix(vec3(.16,.15,.14),vec3(.44,.42,.385),r*.65+b*.35)*(1.-cr*.35);float li=smoothstep(.6,.75,fbm(uv+.15,vec2(6),5));o.a=mix(o.a,vec3(.33,.34,.2),li*.35);o.r=.84;}
 else if(uId==14){float b=fbm(uv,vec2(4),6);float s=fbm(uv,vec2(90),2);o.h=b*1.1+s*.06;o.a=vec3(.80,.85,.92)*(.9+.12*b);o.r=.55+.35*s;}
 else{float rows=7.;float y=uv.y*rows;float r=floor(y);float cols=6.;float x=uv.x*cols+mod(r,2.)*.5+h1(vec2(r,2.))*.2;vec2 c=vec2(mod(floor(x),cols),r);vec2 f=vec2(fract(x),fract(y));float id=h1(c+1.);
  float g=smoothstep(0.,.06,min(f.x,1.-f.x));float n=fbm(uv,vec2(20,8),4);o.h=g*((1.-f.y)*1.5+id*.35)+n*.35;o.a=mix(vec3(.17,.125,.10),vec3(.34,.23,.17),id)*(.6+.6*n)*(.4+.6*g)*(.62+.45*smoothstep(0.,.35,1.-f.y));o.r=.85;}
 return o;}
void main(){vec2 e=vec2(1./512.,0.);M c=mat(vUv);
 float hx=mat(fract(vUv+e.xy)).h-mat(fract(vUv-e.xy+1.)).h,hy=mat(fract(vUv+e.yx)).h-mat(fract(vUv-e.yx+1.)).h;
 float st=uId==2?2.4:uId==0?1.6:uId==4?1.6:uId==3?2.2:uId==14?4.5:uId==7||uId==13||uId==10?5.5:4.;
 vec3 n=normalize(vec3(-hx*st,-hy*st,1.));
 vec2 q=vec2(4./512.,0.);float av=(mat(fract(vUv+q.xy)).h+mat(fract(vUv-q.xy+1.)).h+mat(fract(vUv+q.yx)).h+mat(fract(vUv-q.yx+1.)).h)*.25;
 float ao=clamp(1.-(av-c.h)*1.1,.25,1.);
 oA=vec4(sqrt(clamp(c.a,0.,1.)),c.m);oB=vec4(n.xy*.5+.5,clamp(c.r,.04,1.),ao);}
`;
export const fsVert = `out vec2 vUv;void main(){vUv=uv;gl_Position=vec4(position.xy,0.,1.);}`;
const fsCam = new THREE.OrthographicCamera(-1, 1, 1, -1, 0, 1), fsGeo = new THREE.PlaneGeometry(2, 2);
export class Pass {
  constructor(frag, uniforms, opts = {}) {
    this.mat = new THREE.ShaderMaterial({ glslVersion: THREE.GLSL3, vertexShader: fsVert, fragmentShader: frag, uniforms, depthTest: false, depthWrite: false, ...opts });
    this.mesh = new THREE.Mesh(fsGeo, this.mat); this.mesh.frustumCulled = false; this.scene = new THREE.Scene(); this.scene.add(this.mesh);
    this.scene.matrixWorldAutoUpdate = false; this.u = uniforms;
  }
  render(r, target, layer) { r.setRenderTarget(target, layer || 0); r.render(this.scene, fsCam); }
}
export function buildMatlib(renderer, aniso = 4) {
  const S = 512, N = 16;
  const rt = new THREE.WebGLRenderTarget(S, S, { count: 2, depthBuffer: false });
  const make = () => {
    const t = new THREE.DataArrayTexture(new Uint8Array(S * S * 4 * N), S, S, N);
    t.format = THREE.RGBAFormat; t.type = THREE.UnsignedByteType; t.wrapS = t.wrapT = THREE.RepeatWrapping;
    t.minFilter = THREE.LinearMipmapLinearFilter; t.magFilter = THREE.LinearFilter; t.generateMipmaps = true; t.anisotropy = aniso; return t;
  };
  const A = make(), B = make(), p = new Pass(FRAG, { uId: { value: 0 } });
  const buf = new Uint8Array(S * S * 4);
  for (let i = 0; i < N; i++) {
    p.u.uId.value = i; p.render(renderer, rt);
    renderer.readRenderTargetPixels(rt, 0, 0, S, S, buf, undefined, 0); A.image.data.set(buf, i * S * S * 4);
    renderer.readRenderTargetPixels(rt, 0, 0, S, S, buf, undefined, 1); B.image.data.set(buf, i * S * S * 4);
  }
  renderer.setRenderTarget(null); rt.dispose(); p.mat.dispose();
  A.needsUpdate = B.needsUpdate = true; A.onUpdate = B.onUpdate = (t) => { };
  G.uAlb.value = A; G.uNrm.value = B;
  // soft tiling noise used for cloud shadows, water, wind
  const n = new THREE.WebGLRenderTarget(256, 256, { depthBuffer: false, wrapS: THREE.RepeatWrapping, wrapT: THREE.RepeatWrapping, generateMipmaps: true, minFilter: THREE.LinearMipmapLinearFilter });
  new Pass(`precision highp float;in vec2 vUv;out vec4 o;${NOISE}
   void main(){float a=fbm(vUv,vec2(4),6),b=fbm(vUv+.31,vec2(8),5);vec2 e=vec2(1./256.,0.);
   #define W(u) (fbm(u,vec2(7),4)+.35*fbm(u+.5,vec2(22),2))
   float dx=W(fract(vUv+e.xy))-W(fract(vUv-e.xy+1.)),dy=W(fract(vUv+e.yx))-W(fract(vUv-e.yx+1.));
   o=vec4(a,b,clamp(.5+dx*7.,0.,1.),clamp(.5+dy*7.,0.,1.));}`, {}).render(renderer, n);
  renderer.setRenderTarget(null);
  G.uNoise.value = n.texture;
}
