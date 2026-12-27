import * as THREE from 'three';
import { G, Q } from './globals.js';
import { FOG_PARS } from './material.js';
// Planar reflection water: the world is rendered again from a mirrored camera with an oblique near plane.
export class Water {
  constructor(size, y, terrain, { reflect = true, deep = [.012, .045, .05], shallow = [.08, .16, .13], scale = 1, seg = 1 } = {}) {
    this.y = y; this.reflect = reflect; this.rt = new THREE.WebGLRenderTarget(16, 16, { type: THREE.HalfFloatType }); this.cam = new THREE.PerspectiveCamera(); this.tm = new THREE.Matrix4();
    const mat = new THREE.ShaderMaterial({
      glslVersion: THREE.GLSL3, transparent: true, uniforms: { ...G, tRef: { value: this.rt.texture }, uTM: { value: this.tm }, uDeep: { value: new THREE.Vector3(...deep) }, uShal: { value: new THREE.Vector3(...shallow) }, uH: { value: terrain.hTex }, uSize: { value: terrain.size }, uY: { value: y }, uSunC: { value: new THREE.Vector3() }, uSky: { value: null }, uRef: { value: 1 }, uSc: { value: scale } },
      vertexShader: `out vec3 vW;out vec4 vR;uniform mat4 uTM;void main(){vec4 w=modelMatrix*vec4(position,1.);vW=w.xyz;vR=uTM*w;gl_Position=projectionMatrix*viewMatrix*w;}`,
      fragmentShader: `precision highp float;in vec3 vW;in vec4 vR;out vec4 o;uniform sampler2D tRef,uNoise,uH,uSky;uniform vec3 uDeep,uShal,uSunC;uniform float uTime,uSize,uY,uRef,uSc;uniform vec2 uWind;${FOG_PARS}
       vec2 d2u(vec3 d){float el=asin(clamp(d.y,-1.,1.));return vec2(atan(d.z,d.x)/6.2831853,pow(clamp((el+.12)/1.690796,0.,1.),1./1.45));}
       void main(){vec2 p=vW.xz*uSc;vec2 a=texture(uNoise,p*.045+uTime*vec2(.012,.007)).ba-.5,b=texture(uNoise,p*.13-uTime*vec2(.015,-.02)).ba-.5,c=texture(uNoise,p*.017+uTime*.004).ba-.5;
        vec2 n2=a*.55+b*.35+c*.5;float dist=length(cameraPosition-vW);n2*=mix(1.,.35,smoothstep(20.,200.,dist*uSc));vec3 n=normalize(vec3(n2.x*.55,1.,n2.y*.55));
        vec3 v=normalize(cameraPosition-vW);float fr=.02+.98*pow(1.-max(dot(n,v),0.),5.);fr=clamp(fr,0.,.92);
        float h=texture(uH,vW.xz/uSize+.5).r;float dep=uY-h;
        vec3 r=reflect(-v,n);r.y=abs(r.y);vec3 ref;
        if(uRef>.5){vec2 q=vR.xy/vR.w+n2*vec2(.09,.16);ref=textureLod(tRef,q,0.).rgb;}else ref=textureLod(uSky,d2u(r),0.).rgb;
        float sp=pow(max(dot(normalize(uSunDir+v),n),0.),420.);
        vec3 col=mix(mix(uShal,uDeep,smoothstep(0.,2.8/uSc,dep)),ref,fr);col+=uSunC*sp*9.;
        float sss=pow(max(dot(-v,uSunDir)*.5+.5,0.),4.);col+=uShal*sss*uSunC*.05;
        float fo=texture(uNoise,p*.21+n2*.3+uTime*.01).r;float wav=sin(dep*uSc*7.-uTime*1.3+fo*5.)*.5+.5;float f=smoothstep(.75/uSc,.0,dep)*smoothstep(.38,.72,fo+wav*.25);col=mix(col,(uFogCol*.8+uSunC*.12),f*.6);
        float al=max(smoothstep(-.02,.9/uSc,dep)*.93,f*.7)*step(-.03,dep);al=max(al,fr*step(0.,dep));o=vec4(applyFog(col,vW),al);}` });
    this.mesh = new THREE.Mesh(new THREE.PlaneGeometry(size, size, seg, seg).rotateX(-Math.PI / 2), mat); this.mesh.position.y = y; this.mesh.renderOrder = 2; this.u = mat.uniforms;
  }
  update(r, scene, cam, sky, hide, w, h) {
    this.u.uSunC.value.copy(sky.u.uSunC.value); this.u.uSky.value = sky.rt.texture; const on = this.reflect && Q.reflect; this.u.uRef.value = on ? 1 : 0; if (!on) return;
    const W = w / 2 | 0, H = h / 2 | 0; if (this.rt.width !== W || this.rt.height !== H) this.rt.setSize(W, H);
    const c = this.cam; c.copy(cam, false); const m = new THREE.Matrix4().makeScale(1, -1, 1); m.setPosition(0, 2 * this.y, 0);
    // mirror position & orientation
    const p = cam.position, d = new THREE.Vector3(0, 0, -1).applyQuaternion(cam.quaternion), u = new THREE.Vector3(0, 1, 0).applyQuaternion(cam.quaternion);
    c.position.set(p.x, 2 * this.y - p.y, p.z); c.up.set(u.x, -u.y, u.z); c.lookAt(c.position.x + d.x, c.position.y - d.y, c.position.z + d.z); c.updateMatrixWorld(); c.projectionMatrix.copy(cam.projectionMatrix);
    // lookAt gives a proper rotation; flip x so image matches
    this.tm.set(.5, 0, 0, .5, 0, .5, 0, .5, 0, 0, .5, .5, 0, 0, 0, 1).multiply(c.projectionMatrix).multiply(c.matrixWorldInverse);
    const pl = new THREE.Plane(new THREE.Vector3(0, 1, 0), -this.y + .02).applyMatrix4(c.matrixWorldInverse), cp = new THREE.Vector4(pl.normal.x, pl.normal.y, pl.normal.z, pl.constant), e = c.projectionMatrix.elements;
    const q = new THREE.Vector4((Math.sign(cp.x) + e[8]) / e[0], (Math.sign(cp.y) + e[9]) / e[5], -1, (1 + e[10]) / e[14]); cp.multiplyScalar(2 / cp.dot(q)); e[2] = cp.x; e[6] = cp.y; e[10] = cp.z + 1; e[14] = cp.w;
    const vis = hide.map(o => o.visible); hide.forEach(o => o.visible = false); this.mesh.visible = false; const sa = r.shadowMap.autoUpdate; r.shadowMap.autoUpdate = false;
    r.setRenderTarget(this.rt); r.clear(); r.render(scene, c); r.setRenderTarget(null); r.shadowMap.autoUpdate = sa; hide.forEach((o, i) => o.visible = vis[i]); this.mesh.visible = true;
  }
  dispose() { this.rt.dispose(); this.mesh.geometry.dispose(); }
}
