// @ сцена, світло, небо, море
import * as THREE from 'three';
import { sub, len } from '../core/math.js';
import { BOX } from '../physics/Shape.js';
import { WAVE } from '../level/water.js';
import { RACE, LANDX, QUAY, WATER, LEVEL } from '../level/config.js';
import { hillY } from '../level/track.js';

// ============================================================================
//  6. СЦЕНА: чекерний полігон
// ============================================================================
const SUN = new THREE.Vector3(-0.62, 0.72, -0.50).normalize(), HAZE = 0xdde4e6;
export { SUN };
export const canvasTex = (w, h, draw, rep) => { const c = document.createElement('canvas'); c.width = w; c.height = h; draw(c.getContext('2d'), w, h); const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8; if (rep) { t.wrapS = t.wrapT = THREE.RepeatWrapping; t.repeat.set(...rep); } return t; };
const FONT = '"Sofia Sans Condensed","Arial Narrow",Arial,sans-serif';

// Шахівниця рахується в шейдері за реальними розмірами боксу й згладжується аналітично, тож не мерехтить удалині.
const CHK = 'float chk(vec2 p){vec2 w=fwidth(p)+1e-4;vec2 i=2.*(abs(fract((p-.5*w)*.5)-.5)-abs(fract((p+.5*w)*.5)-.5))/w;return .5-.5*i.x*i.y;}';
function checkerMat(o = {}) { // ground: клітинка 1 м у світових координатах + сітка 5 м
  const m = new THREE.MeshStandardMaterial({ color: o.color ?? 0xffffff, roughness: o.rough ?? 0.82, metalness: 0 }), U = m.userData.u = { uS: { value: 0 } };
  m.onBeforeCompile = s => {
    Object.assign(s.uniforms, U); s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nvarying vec3 vK,vKN;varying float vC;').replace('#include <begin_vertex>', `#include <begin_vertex>
mat4 kM=modelMatrix;
#ifdef USE_INSTANCING
kM=modelMatrix*instanceMatrix;
#endif
${o.ground ? 'vK=(kM*vec4(position,1.)).xyz;vC=1.;' : 'vec3 kS=vec3(length(kM[0].xyz),length(kM[1].xyz),length(kM[2].xyz));vK=(position+.5)*kS;vC=max(kS.x,max(kS.y,kS.z))<1.3?.25:.5;'}vKN=abs(normal);`);
    s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\nvarying vec3 vK,vKN;varying float vC;uniform float uS;' + CHK).replace('#include <color_fragment>', `#include <color_fragment>
{vec2 p=vKN.y>.5?vec2(vK.x,vK.z+uS):vKN.x>.5?vK.zy:vK.xy;diffuseColor.rgb*=mix(1.,${(o.dark ?? 0.66).toFixed(2)},chk(p/vC));${o.ground ? 'vec2 g=abs(fract(vK.xz/5.+.5)-.5)*5.,w=fwidth(vK.xz);float l=max(1.-smoothstep(.02,.02+w.x*1.5,g.x),1.-smoothstep(.02,.02+w.y*1.5,g.y));diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.12,.40,.44),l*.55*(1.-smoothstep(.05,.4,max(w.x,w.y))));' : ''}}`);
  };
  m.customProgramCacheKey = () => 'chk' + (o.ground ? 1 : 0) + (o.dark ?? 0); return m;
}

// море: сітка їде за камерою, густа поруч і рідка вдалині; висоту й нахил хвилі рахує відеокарта за тією ж формулою, що й фізика
function seaMesh(S, base) {
  const lite = matchMedia('(pointer:coarse)').matches, N = lite ? 34 : 52, A = 52, B = 150, g = new THREE.PlaneGeometry(2, 2, N, N), P = g.attributes.position; for (let i = 0; i < P.count; i++) { const f = u => Math.sign(u) * (A * Math.abs(u) + B * Math.abs(u) ** 4), x = f(P.getX(i)), z = -f(P.getY(i)); P.setXYZ(i, x, 0, z); }
  { const n = g.attributes.normal; for (let i = 0; i < n.count; i++) n.setXYZ(i, 0, 1, 0); } const m = base.clone(), t = { value: 0 }, F = x => Number(x).toFixed(5), sm = (a, b) => `sm_(${F(a)},${F(b)},wz_)`; m.roughness = 0.16;
  m.onBeforeCompile = q => { q.uniforms.uSea = t;
    q.vertexShader = q.vertexShader.replace('#include <common>', `#include <common>
uniform float uSea; varying vec3 vSea; varying float vCr; float sm_(float a,float b,float x){float u=clamp((x-a)/(b-a),0.,1.);return u*u*(3.-2.*u);}`).replace('#include <beginnormal_vertex>', `vec3 wp_=(modelMatrix*vec4(position,1.)).xyz; float wz_=min(wp_.z,${F(QUAY + 0.2)}), wk_=${sm(...WAVE.near)}+${F(WAVE.more)}*${sm(...WAVE.far)}; vec2 wd_=vec2(0.); float wy_=0.; ${WAVE.W.map(w => `{float f=wp_.x*${F(w[0])}+wz_*${F(w[1])}+uSea*${F(w[3])}; wy_+=${F(w[2])}*sin(f); wd_+=${F(w[2])}*cos(f)*vec2(${F(w[0])},${F(w[1])});}`).join(' ')} wy_*=wk_; wd_*=wk_; vec3 objectNormal=normalize(vec3(-wd_.x,1.,-wd_.y)); vSea=vec3(wp_.x,wy_,wz_); vCr=wy_;`).replace('#include <begin_vertex>', 'vec3 transformed=vec3(position.x,wy_,position.z+wz_-wp_.z);');
    q.fragmentShader = q.fragmentShader.replace('#include <common>', '#include <common>\nuniform float uSea; varying vec3 vSea; varying float vCr;').replace('#include <color_fragment>', '#include <color_fragment>\n{ vec2 u=vSea.xz; float n=.4*(sin(dot(u,vec2(.83,.31))+uSea*.7+1.7*sin(dot(u,vec2(-.23,.41))))+sin(dot(u,vec2(-.57,1.13))-uSea*.9+1.3*sin(dot(u,vec2(.37,.19))))+.7*sin(dot(u,vec2(1.71,-1.37))+uSea*1.3+sin(dot(u,vec2(.9,1.3))))); diffuseColor.rgb*=.94+.30*clamp(vCr+.12,-.2,.7); diffuseColor.rgb+=vec3(.30,.34,.34)*smoothstep(.34,.66,vCr+n*.13); }').replace('#include <normal_fragment_maps>', `#include <normal_fragment_maps>
{ float d=length(vViewPosition), a=.075*(1.-smoothstep(20.,75.,d)); vec2 r=a*${lite ? 'vec2(1.4*sin(vSea.x*2.9+vSea.z*1.3+uSea*2.1),1.4*sin(vSea.z*3.3-vSea.x*.9+uSea*2.4))' : 'vec2(sin(vSea.x*2.9+vSea.z*1.3+uSea*2.1)+sin(vSea.x*-1.7+vSea.z*4.1-uSea*2.7),sin(vSea.z*3.3-vSea.x*.9+uSea*2.4)+sin(vSea.z*1.9+vSea.x*3.7-uSea*1.9))'}; normal=normalize(normal+(viewMatrix*vec4(r.x,0.,r.y,0.)).xyz); }`); };
  const w = new THREE.Mesh(g, m); w.position.set(0, WATER, 0); w.frustumCulled = false; S.sea = { m: w, t, c: 2 * A / N, box: new THREE.Box3(new THREE.Vector3(-230, -4, -250), new THREE.Vector3(230, 0.8, QUAY)), f: new THREE.Frustum(), pm: new THREE.Matrix4() }; return w;
}
export function buildScene(scene, renderer) {
  const S = { t: { value: 0 } };
  const sky = new THREE.Mesh(new THREE.SphereGeometry(180, 32, 20), new THREE.ShaderMaterial({ side: THREE.BackSide, depthWrite: false, fog: false, uniforms: { s: { value: SUN } }, vertexShader: 'varying vec3 d;void main(){d=position;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}', fragmentShader: `varying vec3 d;uniform vec3 s;
void main(){vec3 n=normalize(d);float h=max(n.y,0.);vec3 c=mix(vec3(.72,.77,.79),vec3(.34,.50,.60),smoothstep(0.,.7,h));float a=max(dot(n,s),0.);c+=vec3(1.,.9,.7)*(pow(a,8.)*.10+pow(a,80.)*.35)+vec3(5.,4.6,4.)*smoothstep(.9992,.9997,a);gl_FragColor=vec4(c,1.);
#include <colorspace_fragment>
}` })); sky.renderOrder = 5; sky.frustumCulled = false; S.sky = sky; scene.add(sky); scene.fog = new THREE.Fog(HAZE, 45, 150);
  const pm = new THREE.PMREMGenerator(renderer), es = new THREE.Scene(); es.add(sky.clone()); const gr = new THREE.Mesh(new THREE.CircleGeometry(150, 24), new THREE.MeshBasicMaterial({ color: 0x8b9396 })); gr.rotation.x = -Math.PI / 2; gr.position.y = -3; es.add(gr); scene.environment = pm.fromScene(es, 0.03).texture; scene.environmentIntensity = 0.75;
  const sun = new THREE.DirectionalLight(0xfff0dc, 3.1); sun.castShadow = true; sun.shadow.mapSize.set(2048, 2048); const sc = sun.shadow.camera; sc.left = sc.bottom = -13; sc.right = sc.top = 13; sc.near = 5; sc.far = 75; sun.shadow.bias = -0.0004; sun.shadow.normalBias = 0.025; scene.add(sun, sun.target); scene.add(new THREE.HemisphereLight(0xdbe8ee, 0x9aa0a0, 0.5)); S.sun = sun;
  // --- земля, край, вода
  const G = new THREE.PlaneGeometry(2 * LANDX, 80); G.rotateX(-Math.PI / 2); const gm = new THREE.Mesh(G, checkerMat({ ground: true, color: 0xcfd5d6, dark: 0.74, rough: 0.9 })); gm.position.set(0, 0, 40 + QUAY); gm.receiveShadow = true; scene.add(gm);
  const unit = new THREE.BoxGeometry(1, 1, 1), edge = new THREE.Mesh(unit, checkerMat({ color: 0xd0563f })); edge.scale.set(440, 3, 0.5); { const g = new THREE.ShapeGeometry((() => { const q = new THREE.Shape([[-220, -QUAY], [-LANDX, -QUAY], [-LANDX, -QUAY - 80], [LANDX, -QUAY - 80], [LANDX, -QUAY], [220, -QUAY], [220, -QUAY - 380], [-220, -QUAY - 380]].map(a => new THREE.Vector2(...a))); /* П-подібна: стартову ділянку не накриває */ return q; })()); g.rotateX(-Math.PI / 2); const m = new THREE.Mesh(g, checkerMat({ ground: true, color: 0xb9c4ad, dark: 0.8, rough: 0.95 })); scene.add(m); } edge.position.set(0, -1.505, QUAY + 0.25); scene.add(edge);
  const pool = new THREE.MeshStandardMaterial({ color: 0x3d8d98, roughness: 0.12, transparent: true, opacity: 0.86 }), water = seaMesh(S, pool); scene.add(water); const wg = new THREE.PlaneGeometry(440, 220); wg.rotateX(-Math.PI / 2); const bot = new THREE.Mesh(wg, checkerMat({ ground: true, color: 0x9fc4c9, dark: 0.6 })); bot.position.set(0, -4, QUAY - 110); scene.add(bot);
  // --- статика: один інстансований бокс
  for (const p of LEVEL.pools || []) { const g = new THREE.PlaneGeometry(p.x1 - p.x0, p.z1 - p.z0); g.rotateX(-Math.PI / 2); const m = new THREE.Mesh(g, pool); m.position.set((p.x0 + p.x1) / 2, p.y, (p.z0 + p.z1) / 2); scene.add(m); }
  const L = LEVEL.solids.filter(s => !s.ground), im = new THREE.InstancedMesh(unit, checkerMat(), L.length), M = new THREE.Matrix4(), c = new THREE.Color(); L.forEach((s, i) => { im.setMatrixAt(i, M.compose(new THREE.Vector3(...s.p), new THREE.Quaternion(...s.q), new THREE.Vector3(...s.h).multiplyScalar(2))); im.setColorAt(i, c.set(s.col).multiplyScalar(s.tone ? 0.8 : 1)); }); im.castShadow = im.receiveShadow = true; im.frustumCulled = false; scene.add(im);
  // --- рухомі тіла: група з тих самих форм, що й у фізиці
  const mats = new Map(), mat = (col, own) => { if (own) return checkerMat({ color: col }); let m = mats.get(col); if (!m) mats.set(col, m = checkerMat({ color: col })); return m; };
  const nd = LEVEL.viz.reduce((n, b) => n + (b.scroll ? 0 : b.shapes.filter(q => q.type === BOX).length), 0), dyn = S.dyn = new THREE.InstancedMesh(unit, checkerMat(), nd); dyn.instanceMatrix.setUsage(THREE.DynamicDrawUsage); dyn.castShadow = dyn.receiveShadow = true; dyn.frustumCulled = false; scene.add(dyn); let di = 0;
  S.viz = LEVEL.viz.map(b => { let nk = 0; const g = new THREE.Group(), box = [], m = mat(b.col, b.scroll); for (const s of b.shapes) { let x; if (s.type === BOX) { if (b.scroll) x = new THREE.Mesh(unit, m); else { x = new THREE.Object3D(); x.di = di++; dyn.setColorAt(x.di, c.set(b.col)); box.push(x); } const e = (nk++ & 7) * 0.0015; x.scale.set(...s.h.map(v => v * 2 + e)); x.position.set(...s.la); x.quaternion.set(...s.lq); } else { const l = len(sub(s.lb, s.la)); x = new THREE.Mesh(new THREE.CapsuleGeometry(s.r, l, 8, 24), new THREE.MeshStandardMaterial({ color: b.col, roughness: 0.55 })); } x.castShadow = x.receiveShadow = true; g.add(x); } if (b.rope) { const r = new THREE.Mesh(new THREE.CylinderGeometry(0.015, 0.015, b.rope - 0.5, 6), new THREE.MeshStandardMaterial({ color: 0x333c40 })); r.position.y = b.rope / 2 + 0.25; g.add(r); } scene.add(g); return { b, m: g, box, u: b.scroll ? m.userData.u.uS : null }; });
  { // --- полотно траси: одна сітка зі смуг, що не перекриваються — гравій, бордюр, лінія, асфальт і навпаки
    const W = RACE.w, A = RACE.A, N = RACE.N, P = [], C = [], c = new THREE.Color(), col = h => { c.set(h); return [c.r, c.g, c.b]; }, asph = col(0x3c464b), asph2 = col(0x353f44), line = col(0xf1efe6), red = col(0xc8412d), sand = col(0xd9bd84);
    const quad = (i, j, a, b, y, q) => { const e = A[i], f = A[j], p = (n, d) => { const x = n[0] + n[2] * d, z = n[1] + n[3] * d; return [x, hillY(x, z) + y, z]; }, u = p(e, a), v = p(e, b), s = p(f, a), t = p(f, b); P.push(...u, ...s, ...v, ...v, ...s, ...t); for (let k = 0; k < 6; k++) C.push(...q); };
    for (let i = 0; i < N; i++) { const j = (i + 1) % N, G = RACE.G[i]; quad(i, j, -W + 0.4, -1.6, 0.010, asph); quad(i, j, -1.6, 1.6, 0.010, asph2); quad(i, j, 1.6, W - 0.4, 0.010, asph); for (const s of [-1, 1]) { const o = (a, b, y, q) => s < 0 ? quad(i, j, -b, -a, y, q) : quad(i, j, a, b, y, q); o(W - 0.4, W - 0.22, 0.010, line); o(W - 0.22, W, 0.010, asph); if (RACE.K[i]) o(W, W + 0.9, 0.016, i >> 1 & 1 ? red : line); if (G === s) o(W + (RACE.K[i] ? 0.9 : 0), W + 9, 0.006, sand); } }
    for (let k = 0; k < 2; k++) for (let i = 0; i < 20; i++) { const x = RACE.sx + k * 0.5 - 0.5, a = 138 - 5 + i * 0.5, q = i + k & 1 ? line : asph2; P.push(x, 0.018, a, x, 0.018, a + 0.5, x + 0.5, 0.018, a, x + 0.5, 0.018, a, x, 0.018, a + 0.5, x + 0.5, 0.018, a + 0.5); for (let m = 0; m < 6; m++) C.push(...q); }
    const g = new THREE.BufferGeometry(), n = new Float32Array(P.length); for (let i = 1; i < n.length; i += 3) n[i] = 1; g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setAttribute('normal', new THREE.BufferAttribute(n, 3)); g.setAttribute('color', new THREE.Float32BufferAttribute(C, 3)); const m = new THREE.Mesh(g, new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.92, side: THREE.DoubleSide, polygonOffset: true, polygonOffsetFactor: -1, polygonOffsetUnits: -1 })); m.receiveShadow = true; scene.add(m);
  }
  // --- підписи станцій на підлозі
  const place = () => { for (const q of LEVEL.labels) { const t = canvasTex(1024, 192, (c, w, h) => { c.font = `800 150px ${FONT}`; c.textAlign = 'center'; c.textBaseline = 'middle'; c.fillStyle = '#1b2a30'; c.fillText(q.t, w / 2, h / 2 + 8); }), g = new THREE.PlaneGeometry(q.s * 1024 / 192, q.s); g.rotateX(-Math.PI / 2); g.rotateY(Math.PI); const m = new THREE.Mesh(g, new THREE.MeshBasicMaterial({ map: t, transparent: true, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2 })); m.position.set(q.x, 0.004, q.z); m.receiveShadow = false; scene.add(m); } }; (document.fonts?.load ? document.fonts.load(`800 150px "Sofia Sans Condensed"`, 'Лід').catch(() => 0) : Promise.resolve()).then(place);
  return S;
}
