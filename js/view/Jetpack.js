// @ клас Jetpack: модель ранця з ручками й соплами, полум'я
import * as THREE from 'three';
import { JPACK } from '../human/config.js';

// Усе в системі грудей: X — ліворуч, Y — угору, Z — уперед; спина людини на z = -0.088
const C = { dark: 0x23292c, steel: 0x4a545a, light: 0xb0b9be, tank: 0xdc5a32, band: 0xf0ece0, strap: 0x2d3a40, red: 0xb5382b }, NZ = [0.086, -0.168, -0.160], TILT = [0.13, 0.20], PIV = [0.112, -0.085, -0.135], GRIP = 0.075;

const merge = L => { // деталі [геометрія, колір, місце, оберт] → одна сітка з кольорами вершин
  const P = [], N = [], K = [], c = new THREE.Color(), m = new THREE.Matrix4(), one = new THREE.Vector3(1, 1, 1); for (let [g, col, p = [0, 0, 0], r = [0, 0, 0]] of L) { if (g.index) g = g.toNonIndexed(); g.applyMatrix4(m.compose(new THREE.Vector3(...p), new THREE.Quaternion().setFromEuler(new THREE.Euler(...r)), one)); P.push(...g.attributes.position.array); N.push(...g.attributes.normal.array); c.set(col); for (let i = g.attributes.position.count; i--;) K.push(c.r, c.g, c.b); g.dispose(); }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(N, 3)); g.setAttribute('color', new THREE.Float32BufferAttribute(K, 3)); return g;
};
const lathe = (L, n = 18) => new THREE.LatheGeometry(L.map(p => new THREE.Vector2(p[0], p[1])), n), cyl = (r, h, n = 12, r2 = r) => new THREE.CylinderGeometry(r, r2, h, n), pipe = (L, r, n = 14) => new THREE.TubeGeometry(new THREE.CatmullRomCurve3(L.map(p => new THREE.Vector3(...p))), n, r, 8);
const band = (L, w, h, n = 30, closed = false) => { // пласка лямка вздовж кривої; назовні — від осі тулуба
  const cv = new THREE.CatmullRomCurve3(L.map(p => new THREE.Vector3(...p)), closed), P = [], ring = i => { const u = i / n, p = cv.getPointAt(u), t = cv.getTangentAt(u), o = new THREE.Vector3(p.x * 0.6, Math.max(0, p.y - 0.05) * 1.6, p.z).normalize(), s = new THREE.Vector3().crossVectors(t, o).normalize(); o.crossVectors(s, t).normalize(); return [[1, 1], [-1, 1], [-1, 0], [1, 0]].map(([a, b]) => p.clone().addScaledVector(s, a * w / 2).addScaledVector(o, b * h)); };
  let a = ring(0); for (let i = 1; i <= n; i++) { const b = ring(i); for (let k = 0; k < 4; k++) { const q = (k + 1) % 4; for (const v of [a[k], b[k], a[q], a[q], b[k], b[q]]) P.push(v.x, v.y, v.z); } a = b; } const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.computeVertexNormals(); return g;
};
const packGeo = () => {
  const L = [[new THREE.BoxGeometry(0.15, 0.25, 0.022), C.dark, [0, 0.005, -0.102]], [cyl(0.021, 0.235, 12), C.light, [0, -0.005, -0.186]], [cyl(0.0225, 0.02, 12), C.dark, [0, 0.06, -0.186]], [cyl(0.0225, 0.02, 12), C.dark, [0, -0.07, -0.186]], [cyl(0.012, 0.022, 10), C.steel, [0, 0.12, -0.186]], [cyl(0.020, 0.010, 14), C.red, [0, 0.136, -0.186]], [new THREE.BoxGeometry(0.19, 0.035, 0.03), C.steel, [0, -0.118, -0.150]]];
  for (const s of [1, -1]) {
    L.push([lathe([[0.020, -0.150], [0.040, -0.140], [0.049, -0.118], [0.049, -0.100]]), C.light, [s * 0.062, 0.005, -0.158]], [lathe([[0.050, -0.102], [0.050, 0.092], [0.047, 0.112], [0.036, 0.130], [0.018, 0.139], [0, 0.141]]), C.tank, [s * 0.062, 0.005, -0.158]], [cyl(0.0508, 0.030, 18), C.band, [s * 0.062, 0.050, -0.158]], [cyl(0.0506, 0.006, 18), C.dark, [s * 0.062, -0.060, -0.158]]);
    L.push([pipe([[s * 0.062, 0.140, -0.158], [s * 0.055, 0.162, -0.168], [s * 0.022, 0.150, -0.184], [0, 0.124, -0.186]], 0.0062), C.light], [pipe([[s * 0.018, -0.090, -0.190], [s * 0.050, -0.128, -0.196], [NZ[0] * s, NZ[1] + 0.020, NZ[2]]], 0.0085), C.steel]);
    L.push([lathe([[0.012, 0.018], [0.019, 0.014], [0.020, 0.002], [0.017, -0.006], [0.026, -0.030], [0.036, -0.066], [0.0375, -0.070], [0.0350, -0.070], [0.024, -0.030], [0.012, -0.004]], 20), C.steel, [NZ[0] * s, NZ[1], NZ[2]], [TILT[0], 0, TILT[1] * s]]);
    L.push([band([[s * 0.060, 0.085, -0.094], [s * 0.066, 0.132, -0.050], [s * 0.070, 0.138, 0.005], [s * 0.066, 0.100, 0.054], [s * 0.058, 0.040, 0.071], [s * 0.054, -0.030, 0.073], [s * 0.048, -0.092, 0.074]], 0.030, 0.007), C.strap], [new THREE.BoxGeometry(0.036, 0.022, 0.008), C.light, [s * 0.056, 0.010, 0.0805]]);
  }
  const R = 0.083, B = []; for (let i = 0; i < 14; i++) { const a = i / 14 * 6.2832; B.push([Math.sin(a) * R, -0.095, Math.cos(a) * R]); } L.push([band(B, 0.030, 0.007, 40, true), C.strap], [new THREE.BoxGeometry(0.044, 0.034, 0.010), C.light, [0, -0.095, 0.092]]); return merge(L);
};
const armGeo_ = s => { const h = JPACK.hand, x = h[0] - PIV[0], y = h[1] - GRIP - 0.012 - PIV[1] + 0.03, z = h[2] - PIV[2]; return merge([[cyl(0.017, 0.03, 12), C.steel, [0, 0, 0], [0, 0, Math.PI / 2]], [pipe([[0, 0, 0], [s * x * 0.55, y * 0.45, 0.045], [s * x, y, 0.16], [s * x, y, z - 0.03], [s * x, y + 0.004, z]], 0.0085, 22), C.light], [cyl(0.0135, 0.105, 12), C.dark, [s * x, y + 0.050, z]], [cyl(0.0150, 0.010, 12), C.red, [s * x, y + 0.106, z]]]); };
const flameGeo = (L, len) => { // [частка довжини, радіус, колір, прозорість]
  const g = new THREE.LatheGeometry(L.map(p => new THREE.Vector2(p[1], -p[0] * len)), 14), K = new Float32Array(g.attributes.position.count * 4), c = new THREE.Color(); for (let i = 0; i < K.length / 4; i++) { const p = L[i % L.length]; c.set(p[2]); K[i * 4] = c.r; K[i * 4 + 1] = c.g; K[i * 4 + 2] = c.b; K[i * 4 + 3] = p[3]; } g.setAttribute('color', new THREE.BufferAttribute(K, 4)); return g;
};

const _q = new THREE.Quaternion();
export class Jetpack {
  constructor(scene, shadow) {
    const m = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.42, metalness: 0.30 }), G = this.root = new THREE.Group(), mk = g => { const q = new THREE.Mesh(g, m); q.castShadow = shadow; return q; }; G.add(mk(packGeo())); this.fold = 1; this.k = 0; this.t = 0; this.arms = [1, -1].map(s => { const q = mk(armGeo_(s)); q.position.set(PIV[0] * s, PIV[1], PIV[2]); G.add(q); return q; });
    const f = new THREE.MeshBasicMaterial({ vertexColors: true, transparent: true, depthWrite: false, side: THREE.DoubleSide, toneMapped: false }), out = flameGeo([[0, 0.030, 0xffc860, 0.85], [0.12, 0.040, 0xffa030, 0.75], [0.35, 0.036, 0xff7a1c, 0.55], [0.7, 0.020, 0xf0521a, 0.25], [1, 0.002, 0xd83c10, 0]], 0.46), core = flameGeo([[0, 0.022, 0xdff2ff, 1], [0.2, 0.026, 0xa8dcff, 0.95], [0.55, 0.017, 0xfff0c0, 0.8], [1, 0.001, 0xffd070, 0]], 0.24);
    this.jets = [1, -1].map(s => { const q = new THREE.Group(), a = new THREE.Mesh(out, f), b = new THREE.Mesh(core, f); b.renderOrder = 1; q.add(a, b); q.position.set(NZ[0] * s, NZ[1], NZ[2]); q.rotation.set(TILT[0], 0, TILT[1] * s); q.translateY(-0.066); q.visible = false; G.add(q); return q; }); G.visible = false; scene.add(G);
  }
  // thr — тяга 0…1, fold — ручки складені (1) чи в руках (0)
  update(dt, thr, fold) {
    this.t += dt; this.fold += (fold - this.fold) * (1 - Math.exp(-dt * 9)); this.k += (thr - this.k) * (1 - Math.exp(-dt * 22)); const e = this.fold; for (const q of this.arms) { q.rotation.x = 1.62 * e; q.scale.set(1 - 0.72 * e, 1, 1 - 0.52 * e); }
    this.jets.forEach((q, i) => { q.visible = this.k > 0.03; if (!q.visible) return; const n = 1 + 0.13 * Math.sin(this.t * 61 + i * 2) + 0.09 * Math.sin(this.t * 97 + i); q.scale.set(0.75 + 0.35 * this.k, (0.35 + 0.95 * this.k) * n, 0.75 + 0.35 * this.k); });
  }
  nozzle(i, p, d) { // де зріз сопла й куди б'є струмінь
    const q = this.jets[i]; p.copy(q.position).applyQuaternion(this.root.quaternion).add(this.root.position); d.set(0, -1, 0).applyQuaternion(_q.copy(this.root.quaternion).multiply(q.quaternion));
  }
}
