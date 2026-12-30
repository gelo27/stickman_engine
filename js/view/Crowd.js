// @ клас Crowd: усі тіла однією сіткою
import * as THREE from 'three';
import { NB, RIG } from '../human/rig.js';
import { _v1, _q1, _one, lerpBody } from './looks.js';

const CN = 40; // найбільше людей у натовпі
export class Crowd {
  constructor(scene, kits, lite) {
    this.d = new Float32Array(CN * NB * 12); this.tex = new THREE.DataTexture(this.d, NB * 3, CN, THREE.RGBAFormat, THREE.FloatType); this.tex.needsUpdate = true; this.inv = kits[0].inv; this.m4 = new THREE.Matrix4(); this.c = new THREE.Color(); const T = { uBT: { value: this.tex } };
    const skin = s => { Object.assign(s.uniforms, T); s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nattribute vec3 aB;attribute vec4 skinIndex,skinWeight,aI;varying vec3 vB;varying vec3 vI;uniform highp sampler2D uBT;mat4 kB;\nmat4 bM(float i){int x=int(i+.5)*3,y=int(aI.x+.5);return transpose(mat4(texelFetch(uBT,ivec2(x,y),0),texelFetch(uBT,ivec2(x+1,y),0),texelFetch(uBT,ivec2(x+2,y),0),vec4(0.,0.,0.,1.)));}').replace('void main() {', 'void main() {\nkB=bM(skinIndex.x)*skinWeight.x+bM(skinIndex.y)*skinWeight.y+bM(skinIndex.z)*skinWeight.z+bM(skinIndex.w)*skinWeight.w;vB=aB;vI=aI.yzw;').replace('#include <beginnormal_vertex>', '#include <beginnormal_vertex>\nobjectNormal=mat3(kB)*objectNormal;').replace('#include <begin_vertex>', '#include <begin_vertex>\ntransformed=(kB*vec4(position,1.)).xyz;'); };
    const m = this.mat = lite ? new THREE.MeshStandardMaterial({ roughness: 0.5, metalness: 0 }) : new THREE.MeshPhysicalMaterial({ roughness: 0.52, metalness: 0, clearcoat: 0.25, clearcoatRoughness: 0.45 });
    m.onBeforeCompile = s => { skin(s); s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\nvarying vec3 vB,vI;').replace('#include <color_fragment>', '#include <color_fragment>\n' + EYES); }; m.customProgramCacheKey = () => 'crowd';
    const dm = new THREE.MeshDepthMaterial({ depthPacking: THREE.RGBADepthPacking }); dm.onBeforeCompile = skin; dm.customProgramCacheKey = () => 'crowdD';
    this.L = kits.map(k => { const g = k.geo.clone(); g.setAttribute('aI', new THREE.InstancedBufferAttribute(new Float32Array(CN * 4), 4).setUsage(THREE.DynamicDrawUsage)); const q = new THREE.InstancedMesh(g, m, CN); for (let i = 0; i < CN; i++) { q.setMatrixAt(i, this.m4.identity()); q.setColorAt(i, this.c); } q.customDepthMaterial = dm; q.castShadow = q.receiveShadow = true; q.frustumCulled = false; scene.add(q); return q; });
  }
  begin() { this.n = 0; for (const q of this.L) q.count = 0; }
  put(h, a, low, col, blink, x) {
    const D = this.d, r = this.n++, M = this.m4; let o = r * NB * 12; for (let i = 0; i < NB; i++, o += 12) { lerpBody(h.b[i], a, _v1, _q1); const e = M.compose(_v1, _q1, _one).multiply(this.inv[i]).elements; for (let k = 0; k < 3; k++) { D[o + k * 4] = e[k]; D[o + k * 4 + 1] = e[k + 4]; D[o + k * 4 + 2] = e[k + 8]; D[o + k * 4 + 3] = e[k + 12]; } }
    const q = this.L[low ? 1 : 0], j = q.count++, I = q.geometry.attributes.aI.array; I[j * 4] = r; I[j * 4 + 1] = blink; I[j * 4 + 2] = x; I[j * 4 + 3] = col.dark ? 1 : 0; col.toArray(q.instanceColor.array, j * 3);
  }
  end() { if (this.n) this.tex.needsUpdate = true; for (const q of this.L) { q.visible = q.count > 0; if (q.count) q.geometry.attributes.aI.needsUpdate = q.instanceColor.needsUpdate = true; } }
}
const EYES = `if(vB.z>.04&&vB.y>1.55){vec2 e=vec2(abs(vB.x)-.043,vB.y-${(RIG.headY + 0.012).toFixed(3)});float d=length(e/vec2(.0145,mix(.028,.0035,vI.x)));vec2 r=vec2(e.x+e.y,e.x-e.y)*.7071;float c=min(max(abs(r.x)-.021,abs(r.y)-.0042),max(abs(r.y)-.021,abs(r.x)-.0042));float a=fwidth(d),b=fwidth(c);float k=mix(1.-smoothstep(1.-a,1.+a,d),1.-smoothstep(-b,b,c),step(.5,vI.y));diffuseColor.rgb=mix(diffuseColor.rgb,mix(vec3(.0075,.0097,.0110),vec3(.888,.871,.823),vI.z),k);}`;
