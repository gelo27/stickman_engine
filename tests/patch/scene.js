// ============================================================================
//  6. СЦЕНА: чекерний полігон
// ============================================================================
const SUN = new THREE.Vector3(-0.62, 0.72, -0.50).normalize(), HAZE = 0xdde4e6;
const canvasTex = (w, h, draw, rep) => { const c = document.createElement('canvas'); c.width = w; c.height = h; draw(c.getContext('2d'), w, h); const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8; if (rep) { t.wrapS = t.wrapT = THREE.RepeatWrapping; t.repeat.set(...rep); } return t; };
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
function buildScene(scene, renderer) {
  const S = { t: { value: 0 } };
  const sky = new THREE.Mesh(new THREE.SphereGeometry(180, 32, 20), new THREE.ShaderMaterial({ side: THREE.BackSide, depthWrite: false, fog: false, uniforms: { s: { value: SUN } }, vertexShader: 'varying vec3 d;void main(){d=position;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}', fragmentShader: `varying vec3 d;uniform vec3 s;
void main(){vec3 n=normalize(d);float h=max(n.y,0.);vec3 c=mix(vec3(.72,.77,.79),vec3(.34,.50,.60),smoothstep(0.,.7,h));float a=max(dot(n,s),0.);c+=vec3(1.,.9,.7)*(pow(a,8.)*.10+pow(a,80.)*.35)+vec3(5.,4.6,4.)*smoothstep(.9992,.9997,a);gl_FragColor=vec4(c,1.);
#include <colorspace_fragment>
}` })); sky.renderOrder = -10; scene.add(sky); scene.fog = new THREE.Fog(HAZE, 45, 150);
  const pm = new THREE.PMREMGenerator(renderer), es = new THREE.Scene(); es.add(sky.clone()); const gr = new THREE.Mesh(new THREE.CircleGeometry(150, 24), new THREE.MeshBasicMaterial({ color: 0x8b9396 })); gr.rotation.x = -Math.PI / 2; gr.position.y = -3; es.add(gr); scene.environment = pm.fromScene(es, 0.03).texture; scene.environmentIntensity = 0.75;
  const sun = new THREE.DirectionalLight(0xfff0dc, 3.1); sun.castShadow = true; sun.shadow.mapSize.set(2048, 2048); const sc = sun.shadow.camera; sc.left = sc.bottom = -13; sc.right = sc.top = 13; sc.near = 5; sc.far = 75; sun.shadow.bias = -0.0004; sun.shadow.normalBias = 0.025; scene.add(sun, sun.target); scene.add(new THREE.HemisphereLight(0xdbe8ee, 0x9aa0a0, 0.5)); S.sun = sun;
  // --- земля, край, вода
  const G = new THREE.PlaneGeometry(2 * LANDX, 80); G.rotateX(-Math.PI / 2); const gm = new THREE.Mesh(G, checkerMat({ ground: true, color: 0xcfd5d6, dark: 0.74, rough: 0.9 })); gm.position.set(0, 0, 40 + QUAY); gm.receiveShadow = true; scene.add(gm);
  const unit = new THREE.BoxGeometry(1, 1, 1), edge = new THREE.Mesh(unit, checkerMat({ color: 0xd0563f })); edge.scale.set(2 * LANDX, 3, 0.5); edge.position.set(0, -1.505, QUAY + 0.25); scene.add(edge);
  const wg = new THREE.PlaneGeometry(300, 140); wg.rotateX(-Math.PI / 2); const water = new THREE.Mesh(wg, new THREE.MeshStandardMaterial({ color: 0x3d8d98, roughness: 0.12, transparent: true, opacity: 0.86 })); water.position.set(0, WATER, QUAY - 70); scene.add(water); const bot = new THREE.Mesh(wg, checkerMat({ ground: true, color: 0x9fc4c9, dark: 0.6 })); bot.position.set(0, -4, QUAY - 70); scene.add(bot);
  // --- статика: один інстансований бокс
  for (const p of LEVEL.pools || []) { const g = new THREE.PlaneGeometry(p.x1 - p.x0, p.z1 - p.z0); g.rotateX(-Math.PI / 2); const m = new THREE.Mesh(g, water.material); m.position.set((p.x0 + p.x1) / 2, p.y, (p.z0 + p.z1) / 2); scene.add(m); }
  const L = LEVEL.solids.filter(s => !s.ground), im = new THREE.InstancedMesh(unit, checkerMat(), L.length), M = new THREE.Matrix4(), c = new THREE.Color(); L.forEach((s, i) => { im.setMatrixAt(i, M.compose(new THREE.Vector3(...s.p), new THREE.Quaternion(...s.q), new THREE.Vector3(...s.h).multiplyScalar(2))); im.setColorAt(i, c.set(s.col).multiplyScalar(s.tone ? 0.8 : 1)); }); im.castShadow = im.receiveShadow = true; im.frustumCulled = false; scene.add(im);
  // --- рухомі тіла: група з тих самих форм, що й у фізиці
  const mats = new Map(), mat = (col, own) => { if (own) return checkerMat({ color: col }); let m = mats.get(col); if (!m) mats.set(col, m = checkerMat({ color: col })); return m; };
  S.viz = LEVEL.viz.map(b => { const g = new THREE.Group(), m = mat(b.col, b.scroll); for (const s of b.shapes) { let x; if (s.type === BOX) { x = new THREE.Mesh(unit, m); x.scale.set(...s.h.map(v => v * 2)); x.position.set(...s.la); x.quaternion.set(...s.lq); } else { const l = len(sub(s.lb, s.la)); x = new THREE.Mesh(new THREE.CapsuleGeometry(s.r, l, 8, 24), new THREE.MeshStandardMaterial({ color: b.col, roughness: 0.55 })); } x.castShadow = x.receiveShadow = true; g.add(x); } if (b.rope) { const r = new THREE.Mesh(new THREE.CylinderGeometry(0.015, 0.015, b.rope - 0.5, 6), new THREE.MeshStandardMaterial({ color: 0x333c40 })); r.position.y = b.rope / 2 + 0.25; g.add(r); } scene.add(g); return { b, m: g, u: b.scroll ? m.userData.u.uS : null }; });
  // --- підписи станцій на підлозі
  const place = () => { for (const q of LEVEL.labels) { const t = canvasTex(1024, 192, (c, w, h) => { c.font = `800 150px ${FONT}`; c.textAlign = 'center'; c.textBaseline = 'middle'; c.fillStyle = '#1b2a30'; c.fillText(q.t, w / 2, h / 2 + 8); }), g = new THREE.PlaneGeometry(q.s * 1024 / 192, q.s); g.rotateX(-Math.PI / 2); g.rotateY(Math.PI); const m = new THREE.Mesh(g, new THREE.MeshBasicMaterial({ map: t, transparent: true, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2 })); m.position.set(q.x, 0.004, q.z); m.receiveShadow = false; scene.add(m); } }; (document.fonts?.load ? document.fonts.load(`800 150px "Sofia Sans Condensed"`, 'Лід').catch(() => 0) : Promise.resolve()).then(place);
  return S;
}

// ---- ефекти: полум'я, розряд, вибух
class Effects {
  constructor(scene) {
    this.N = 420; this.i = 0; this.P = []; for (let i = 0; i < this.N; i++) this.P.push({ p: [0, -99, 0], v: [0, 0, 0], t: 9, T: 1, s: 0.1, k: 0 });
    this.pa = new Float32Array(this.N * 3); this.ca = new Float32Array(this.N * 4); this.sa = new Float32Array(this.N); const g = this.g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(this.pa, 3)); g.setAttribute('aC', new THREE.BufferAttribute(this.ca, 4)); g.setAttribute('aS', new THREE.BufferAttribute(this.sa, 1));
    this.pts = new THREE.Points(g, new THREE.ShaderMaterial({ transparent: true, depthWrite: false, uniforms: { h: { value: 800 } }, vertexShader: 'attribute vec4 aC;attribute float aS;varying vec4 c;uniform float h;void main(){c=aC;vec4 v=modelViewMatrix*vec4(position,1.);gl_Position=projectionMatrix*v;gl_PointSize=aS*h/max(.1,-v.z);}', fragmentShader: 'varying vec4 c;void main(){float d=length(gl_PointCoord-.5)*2.;gl_FragColor=vec4(c.rgb,c.a*smoothstep(1.,.15,d));\n#include <colorspace_fragment>\n}' })); this.pts.frustumCulled = false; this.pts.renderOrder = 6; scene.add(this.pts);
    this.light = new THREE.PointLight(0xff8a3a, 0, 9, 1.6); scene.add(this.light); this.flash = 0; this.arcs = []; this.scene = scene;
  }
  emit(p, v, T, s, k) { const q = this.P[this.i = (this.i + 1) % this.N]; set3(q.p, p); set3(q.v, v); q.t = 0; q.T = T; q.s = s; q.k = k; }
  boom(p) { for (let i = 0; i < 90; i++) { const a = Math.random() * 6.28, e = Math.random() * 1.4, s = 2 + Math.random() * 7; this.emit(p, [Math.cos(a) * Math.cos(e) * s, Math.sin(e) * s, Math.sin(a) * Math.cos(e) * s], 0.35 + Math.random() * 0.5, 0.35 + Math.random() * 0.5, i % 3 ? 0 : 1); } this.light.position.set(p[0], p[1] + 0.6, p[2]); this.flash = 90; }
  shot(m, hit) { const L = hit ? hit.t : 20; for (let i = 0; i < 7; i++) this.emit(m.p, [m.d[0] * 3 + Math.random() - 0.5, m.d[1] * 3 + Math.random() - 0.5, m.d[2] * 3 + Math.random() - 0.5], 0.08 + Math.random() * 0.1, 0.09, 0); for (let i = 1; i < 9; i++) this.emit(mad(m.p, m.d, L * i / 9).slice(), [0, 0, 0], 0.07, 0.03, 0); this.light.position.set(...m.p); this.flash = 22; }
  arc(h, from) { const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(new Float32Array(26 * 3), 3)); const l = new THREE.Line(g, new THREE.LineBasicMaterial({ color: 0x9fe8ff, transparent: true, toneMapped: false })); l.frustumCulled = false; this.scene.add(l); this.arcs.push({ h, l, from: from.slice() }); }
  update(dt, humans, vh) {
    let burn = null; for (const h of humans) if (h.nm.fire) { burn = h; for (let k = 0; k < 3; k++) { const b = h.b[Math.random() * NB | 0], s = b.shapes[0], t = Math.random(), a = s.type === CAP ? mix3(s.a, s.b, t) : s.a; this.emit([a[0] + (Math.random() - 0.5) * 0.12, a[1], a[2] + (Math.random() - 0.5) * 0.12], [b.v[0] * 0.3, 1.0 + Math.random(), b.v[2] * 0.3], 0.35 + Math.random() * 0.35, 0.16 + Math.random() * 0.14, Math.random() < 0.15 ? 1 : 0); } }
    this.flash *= Math.exp(-dt * 7); if (burn && this.flash < 8) { set3(this._ || (this._ = [0, 0, 0]), burn.com); this.light.position.set(...this._); this.light.intensity = 7 + Math.random() * 3; } else this.light.intensity = this.flash;
    for (let i = 0; i < this.N; i++) { const q = this.P[i]; q.t += dt; const u = q.t / q.T; if (u >= 1) { this.sa[i] = 0; this.ca[i * 4 + 3] = 0; continue; } for (let k = 0; k < 3; k++) { q.v[k] *= 1 - 2 * dt; q.p[k] += q.v[k] * dt; this.pa[i * 3 + k] = q.p[k]; } const o = i * 4, sm = q.k; this.ca[o] = sm ? 0.16 : 1; this.ca[o + 1] = sm ? 0.16 : lerp(0.72, 0.16, u); this.ca[o + 2] = sm ? 0.17 : lerp(0.28, 0.02, u); this.ca[o + 3] = (1 - u) * (sm ? 0.35 : 0.8); this.sa[i] = q.s * (sm ? 1 + u * 1.5 : 1 - 0.4 * u); }
    for (const k in this.g.attributes) this.g.attributes[k].needsUpdate = true; this.pts.material.uniforms.h.value = vh;
    for (let i = this.arcs.length - 1; i >= 0; i--) { const A = this.arcs[i]; if (!A.h.nm.zap) { this.scene.remove(A.l); this.arcs.splice(i, 1); continue; } const p = A.l.geometry.attributes.position, c = A.h.b[CHEST].p, n = p.count - 1; for (let k = 0; k <= n; k++) { const u = k / n, j = Math.sin(Math.PI * u) * 0.09; p.setXYZ(k, lerp(A.from[0], c[0], u) + (Math.random() - 0.5) * j, lerp(A.from[1], c[1], u) - Math.sin(Math.PI * u) * 0.15 + (Math.random() - 0.5) * j, lerp(A.from[2], c[2], u) + (Math.random() - 0.5) * j); } p.needsUpdate = true; }
  }
}

