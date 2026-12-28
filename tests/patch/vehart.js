// ============================================================================
//  ТРАНСПОРТ НА ЕКРАНІ: прості гладкі моделі з кольорами вершин. Однакові деталі всіх машин малюються разом
//  (InstancedMesh), тож шість машин коштують стільки ж викликів малювання, скільки дві.
// ============================================================================
// деталі: ex — витягнутий профіль [точки z,y | ширина | x], b — брусок, t — трубка між точками, o — кільце, c — циліндр уздовж осі X, s — куля
const VPAL = { p: 0xffffff, k: 0x15181a, d: 0x2b3135, g: 0x596369, m: 0xc9d0d3, r: 0x101214, l: 0x7b5b3d, w: 0xf1efe6, y: 0xe8b13a, a: 0x3a4348 }, VCOL = { car: [0x2c78b4, 0xe0a030], bike: [0x2aa07a, 0xd6502f], kick: [0xdfe6e8, 0x7464cf] };
function vGeo(L) {
  const P = [], N = [], C = [], col = new THREE.Color(), up = new THREE.Vector3(0, 1, 0), v = new THREE.Vector3(), q = new THREE.Quaternion(), m = new THREE.Matrix4(), one = new THREE.Vector3(1, 1, 1), S = (r, n) => Math.max(8, Math.round(n * Math.min(1, 0.55 + r * 2)));
  const put = (g0, c) => { const g = g0.index ? g0.toNonIndexed() : g0; const p = g.attributes.position.array, n = g.attributes.normal.array; for (let i = 0; i < p.length; i++) { P.push(p[i]); N.push(n[i]); } col.set(typeof c === 'number' ? c : VPAL[c]); for (let i = p.length / 3; i--;) C.push(col.r, col.g, col.b); g0.dispose(); if (g !== g0) g.dispose(); };
  for (const [t, c, ...a] of L) {
    if (t === 'ex') { const [pts, w, x = 0, bv = 0.03] = a, s = new THREE.Shape(pts.map(p => new THREE.Vector2(p[0], p[1]))), g = new THREE.ExtrudeGeometry(s, { depth: Math.max(0.002, w - 2 * bv), bevelEnabled: bv > 0, bevelThickness: bv, bevelSize: bv, bevelOffset: -bv, bevelSegments: 2, curveSegments: 10 }); g.translate(0, 0, -(w - 2 * bv) / 2); g.rotateY(-Math.PI / 2); g.translate(x, 0, 0); put(g, c); }
    else if (t === 'b') { const [x, y, z, w, h, d, rx = 0, ry = 0, rz = 0] = a, g = new THREE.BoxGeometry(w, h, d); g.applyMatrix4(m.compose(v.set(x, y, z), q.setFromEuler(new THREE.Euler(rx, ry, rz, 'YXZ')), one)); put(g, c); }
    else if (t === 't') { const [p, e, r, r2 = r] = a, A = new THREE.Vector3(...p), B = new THREE.Vector3(...e), D = B.clone().sub(A), l = D.length(), g = new THREE.CylinderGeometry(r2, r, l, S(r, 12)); g.applyMatrix4(m.compose(A.add(B).multiplyScalar(0.5), q.setFromUnitVectors(up, D.multiplyScalar(1 / l)), one)); put(g, c); }
    else if (t === 'o') { const [x, y, z, R, r, rx = 0, seg = 30, arc] = a, g = new THREE.TorusGeometry(R, r, 8, seg, arc || Math.PI * 2); if (rx !== 'f') g.rotateY(Math.PI / 2); g.applyMatrix4(m.compose(v.set(x, y, z), q.setFromEuler(new THREE.Euler(rx === 'f' ? -0.42 : rx, 0, 0)), one)); put(g, c); }
    else if (t === 'c') { const [x, y, z, r, w, r2 = r, seg = 24] = a, g = new THREE.CylinderGeometry(r2, r, w, seg); g.rotateZ(Math.PI / 2); g.translate(x, y, z); put(g, c); }
    else if (t === 's') { const [x, y, z, r, sx = 1, sy = 1, sz = 1] = a, g = new THREE.SphereGeometry(r, 14, 10); g.scale(sx, sy, sz); g.translate(x, y, z); put(g, c); }
  }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(N, 3)); g.setAttribute('color', new THREE.Float32BufferAttribute(C, 3)); return g;
}
const varc = (z, y, r, a0, a1, n = 9) => { const A = []; for (let i = 0; i <= n; i++) { const t = a0 + (a1 - a0) * i / n; A.push([z + Math.cos(t) * r, y + Math.sin(t) * r]); } return A; };
// усі моделі — в метрах від землі, 0 — під центром мас
const VART = {
  car: {
    body: [
      ['ex', 'p', [[0.80, 0.26], [0.835, 0.26], ...varc(1.22, 0.31, 0.365, Math.PI * 1.04, -0.04), [1.80, 0.28], [1.88, 0.40], [1.885, 0.62], [1.80, 0.75], [1.40, 0.845], [0.94, 0.895], [0.80, 0.875]], 1.62, 0, 0.045],
      ['ex', 'p', [[-0.82, 0.26], [-0.82, 0.905], [-1.10, 0.985], [-1.66, 0.985], [-1.84, 0.93], [-1.90, 0.74], [-1.88, 0.36], [-1.80, 0.28], ...varc(-1.24, 0.31, 0.365, Math.PI * 1.04, -0.04), [-0.86, 0.26]], 1.62, 0, 0.045],
      ['b', 'p', 0, 0.29, 0.03, 1.58, 0.13, 1.92], ['b', 'd', 0, 0.365, 0.03, 1.46, 0.03, 1.84], ['b', 'k', 0, 0.22, 0, 1.30, 0.08, 3.2],
      ['ex', 'p', [[0.30, 1.40], [0.16, 1.455], [-0.72, 1.465], [-0.98, 1.42], [-0.96, 1.385], [0.30, 1.375]], 1.36, 0, 0.022], // дах
      ...[1, -1].flatMap(s => [['t', 'p', [s * 0.72, 0.86, 0.95], [s * 0.645, 1.41, 0.27], 0.030, 0.026], ['t', 'p', [s * 0.72, 0.92, -1.12], [s * 0.645, 1.41, -0.90], 0.050, 0.036], ['t', 'k', [s * 0.735, 0.86, -0.32], [s * 0.655, 1.40, -0.36], 0.020, 0.020]]),
      ['b', 'k', 0, 0.845, 0.80, 1.44, 0.11, 0.24, 0.14], ['b', 'd', 0.34, 0.905, 0.715, 0.38, 0.05, 0.11, 0.3], ['b', 'a', 0, 0.62, 0.86, 1.44, 0.40, 0.05], ['b', 'a', 0, 0.44, 0.28, 0.16, 0.14, 0.72], ['t', 'g', [0, 0.50, 0.32], [0, 0.64, 0.27], 0.010], ['s', 'k', 0, 0.655, 0.265, 0.026],
      ...[0.34, -0.34].flatMap(x => [['ex', 'l', [[0.14, 0.38], [0.16, 0.44], [-0.30, 0.435], [-0.40, 0.38]], 0.46, x, 0.02], ['ex', 'l', [[-0.27, 0.40], [-0.38, 0.40], [-0.52, 1.00], [-0.47, 1.02], [-0.40, 1.00]], 0.44, x, 0.022], ['b', 'l', x, 1.10, -0.515, 0.22, 0.13, 0.07, -0.2]]),
      ['ex', 'l', [[-0.66, 0.36], [-0.66, 0.50], [-1.02, 0.50], [-1.16, 0.95], [-1.24, 0.95], [-1.24, 0.36]], 1.36, 0, 0.022],
      ['b', 'k', 0, 0.36, 1.895, 1.50, 0.12, 0.06], ['b', 'k', 0, 0.36, -1.91, 1.50, 0.12, 0.06], ['b', 'k', 0, 0.565, 1.886, 0.72, 0.09, 0.02], ['b', 'm', 0, 0.565, 1.897, 0.70, 0.012, 0.012], ['b', 'w', 0, 0.42, 1.93, 0.42, 0.09, 0.012], ['b', 'w', 0, 0.60, -1.905, 0.42, 0.09, 0.012],
      ...[1, -1].flatMap(s => [['b', 'k', s * 0.83, 0.905, 0.83, 0.10, 0.07, 0.05], ['b', 'p', s * 0.885, 0.935, 0.82, 0.13, 0.10, 0.045], ['b', 'm', s * 0.885, 0.935, 0.795, 0.10, 0.075, 0.006], ['c', 'k', s * 0.60, 0.31, 1.22, 0.36, 0.30], ['c', 'k', s * 0.60, 0.31, -1.24, 0.36, 0.30]]),
      ['b', 'k', 0.34, 0.455, 0.70, 0.06, 0.10, 0.02, 0.5], ['b', 'k', 0.22, 0.455, 0.70, 0.08, 0.08, 0.02, 0.5], ['t', 'k', [0.34, 0.91, 0.70], [0.34, 0.93, 0.26], 0.022],
    ],
    lamp: [['b', 0xfff2d2, 0.60, 0.665, 1.852, 0.26, 0.12, 0.05, 0.20], ['b', 0xfff2d2, -0.60, 0.665, 1.852, 0.26, 0.12, 0.05, 0.20]],
    tail: [['b', 0xc22618, 0.64, 0.80, -1.885, 0.24, 0.10, 0.03, -0.1], ['b', 0xc22618, -0.64, 0.80, -1.885, 0.24, 0.10, 0.03, -0.1], ['b', 0xc22618, 0, 1.36, -0.985, 0.30, 0.02, 0.02]],
    glass: [['ex', 0x9fc4cf, [[0.93, 0.885], [0.955, 0.885], [0.295, 1.405], [0.27, 1.405]], 1.34, 0, 0], ['ex', 0x9fc4cf, [[-1.135, 0.96], [-1.11, 0.96], [-0.93, 1.40], [-0.955, 1.40]], 1.28, 0, 0]],
    wheel: [['c', 'r', 0, 0, 0, 0.31, 0.165], ['c', 'k', 0, 0, 0, 0.285, 0.185], ['c', 'm', 0, 0, 0, 0.205, 0.190, 0.205, 20], ['c', 'k', 0, 0, 0, 0.170, 0.194, 0.170, 20], ...[0, 1, 2, 3, 4].map(i => ['b', 'm', 0, Math.sin(i * 1.2566) * 0.10, Math.cos(i * 1.2566) * 0.10, 0.198, 0.045, 0.20, -i * 1.2566]), ['c', 'm', 0, 0, 0, 0.045, 0.204, 0.045, 10]],
    helm: [['o', 'k', 0, 0, 0, 0.170, 0.0155, 'f', 28], ['b', 'k', 0, 0, 0, 0.32, 0.026, 0.02, -0.42], ['b', 'k', 0, -0.075, -0.034, 0.026, 0.14, 0.02, -0.42], ['s', 'd', 0, 0, -0.008, 0.050, 1, 0.9, 0.5]],
    door: [['ex', 'p', [[-0.01, 0.27], [-0.01, 0.862], [-1.62, 0.895], [-1.62, 0.27]], 0.075, 0, 0.018], ['b', 'a', -0.045, 0.58, -0.82, 0.02, 0.42, 1.48], ['b', 'k', 0.042, 0.76, -1.44, 0.03, 0.03, 0.16], ['b', 'k', -0.075, 0.66, -0.84, 0.05, 0.05, 0.46]],
  },
  bike: {
    body: [
      ['t', 'p', [0, 0.30, 0.02], [0, 0.80, -0.20], 0.0165], ['t', 'p', [0, 0.32, 0.035], [0, 0.72, 0.375], 0.021], ['t', 'p', [0, 0.74, -0.175], [0, 0.82, 0.365], 0.0165], ['t', 'p', [0, 0.66, 0.392], [0, 0.88, 0.352], 0.024], ['t', 'm', [0, 0.80, -0.20], [0, 0.875, -0.232], 0.0125],
      ...[1, -1].flatMap(s => [['t', 'p', [s * 0.030, 0.30, 0.0], [s * 0.055, 0.34, -0.51], 0.0105], ['t', 'p', [s * 0.025, 0.76, -0.185], [s * 0.055, 0.34, -0.51], 0.009]]),
      ['ex', 'k', [[-0.36, 0.895], [-0.34, 0.915], [-0.22, 0.905], [-0.06, 0.905], [-0.05, 0.890], [-0.20, 0.880], [-0.33, 0.875]], 0.13, 0, 0.014], ['b', 'k', 0, 0.888, -0.10, 0.05, 0.028, 0.14], ['c', 'g', 0, 0.30, 0.02, 0.030, 0.10, 0.030, 12], ['t', 'k', [-0.03, 0.345, 0.03], [-0.05, 0.375, -0.50], 0.005], ['t', 'k', [-0.03, 0.225, 0.03], [-0.05, 0.300, -0.50], 0.005], ['c', 'g', -0.05, 0.34, -0.51, 0.042, 0.02, 0.042, 14],
    ],
    stand: [['t', 'k', [0, 0, 0], [0.085, -0.265, -0.02], 0.008]],
    fork: [ // вісь керма — (0, y, 0.43)
      ['t', 'p', [0, 0.66, -0.035], [0, 0.60, -0.015], 0.024], ['b', 'p', 0, 0.61, -0.015, 0.13, 0.03, 0.045], ...[1, -1].map(s => ['t', 'p', [s * 0.055, 0.61, -0.012], [s * 0.050, 0.34, 0.12], 0.0125]), ['t', 'm', [0, 0.86, -0.075], [0, 0.965, -0.095], 0.014], ['t', 'k', [0, 0.955, -0.092], [0, 0.985, -0.045], 0.016],
      ['t', 'k', [-0.12, 0.985, -0.045], [0.12, 0.985, -0.045], 0.0135], ...[1, -1].flatMap(s => [['t', 'k', [s * 0.12, 0.985, -0.045], [s * 0.22, 1.015, -0.065], 0.0135], ['t', 'd', [s * 0.21, 1.013, -0.063], [s * 0.325, 1.022, -0.080], 0.018], ['t', 'm', [s * 0.20, 0.998, -0.02], [s * 0.28, 1.000, -0.015], 0.006]]), ['s', 0xfff2d2, 0, 0.90, -0.02, 0.032, 1, 1, 0.8],
    ],
    wheel: [['o', 'r', 0, 0, 0, 0.318, 0.022, 0, 34], ['o', 'm', 0, 0, 0, 0.292, 0.011, 0, 34], ['c', 'g', 0, 0, 0, 0.022, 0.09, 0.022, 10], ...[...Array(10)].map((_, i) => { const a = i * Math.PI / 5, s = i % 2 ? 0.028 : -0.028; return ['t', 'm', [s, Math.cos(a + 0.2) * 0.02, Math.sin(a + 0.2) * 0.02], [0, Math.cos(a) * 0.288, Math.sin(a) * 0.288], 0.0028]; })],
    crank: [['c', 'd', -0.045, 0, 0, 0.088, 0.008, 0.088, 22], ['c', 'p', -0.045, 0, 0, 0.045, 0.012, 0.045, 14], ['b', 'g', 0.060, 0.0825, 0, 0.014, 0.185, 0.026], ['b', 'g', -0.060, -0.0825, 0, 0.014, 0.185, 0.026]],
    pedal: [['b', 'k', 0, 0, 0, 0.085, 0.020, 0.085]],
  },
  kick: {
    body: [['ex', 'd', [[0.33, 0.066], [0.36, 0.090], [0.35, 0.112], [-0.36, 0.112], [-0.36, 0.084], [-0.32, 0.066]], 0.150, 0, 0.010], ['ex', 'p', [[0.35, 0.108], [0.36, 0.125], [0.30, 0.135], [-0.32, 0.135], [-0.38, 0.120], [-0.37, 0.108]], 0.158, 0, 0.008], ['b', 'k', 0, 0.1365, -0.01, 0.128, 0.004, 0.56], ['t', 'p', [0, 0.115, 0.32], [0, 0.245, 0.435], 0.022], ['c', 'g', 0, 0.245, 0.440, 0.001, 0.001], ['t', 'p', [0, 0.19, 0.452], [0, 0.31, 0.432], 0.026], ...[1, -1].map(s => ['b', 'p', s * 0.034, 0.112, -0.42, 0.012, 0.030, 0.15]), ['ex', 'k', [[-0.34, 0.165], [-0.44, 0.245], [-0.55, 0.220], [-0.60, 0.165], [-0.59, 0.163], [-0.545, 0.210], [-0.44, 0.232], [-0.35, 0.155]], 0.06, 0, 0]],
    lamp: [['s', 0xfff2d2, 0, 0.865, -0.042, 0.022, 1, 1, 0.45]],
    tail: [['b', 0xd22a1a, 0, 0.188, -0.588, 0.044, 0.026, 0.014, -0.5]],
    stand: [['t', 'k', [0, 0, 0], [0.060, -0.105, -0.01], 0.006]],
    fork: [ // вісь керма — (0, y, 0.44)
      ['t', 'm', [0, 0.26, 0.0], [0, 1.03, -0.095], 0.0165], ['t', 'p', [0, 0.60, -0.042], [0, 0.66, -0.050], 0.023], ['b', 'p', 0, 0.245, 0.012, 0.078, 0.028, 0.045], ...[1, -1].map(s => ['b', 'p', s * 0.034, 0.175, 0.036, 0.010, 0.155, 0.026, -0.38]), ['t', 'm', [-0.13, 1.045, -0.097], [0.13, 1.045, -0.097], 0.0135], ...[1, -1].map(s => ['t', 'k', [s * 0.125, 1.045, -0.097], [s * 0.255, 1.045, -0.097], 0.0185]), ['b', 'k', 0, 1.055, -0.097, 0.062, 0.040, 0.075, 0.35], ['b', 'a', 0, 1.078, -0.103, 0.050, 0.004, 0.058, 0.35], ['b', 'k', 0, 0.865, -0.062, 0.050, 0.056, 0.040, -0.1], ['b', 'm', -0.105, 1.030, -0.070, 0.050, 0.010, 0.030, 0.4], ['b', 'm', 0.112, 1.050, -0.058, 0.090, 0.010, 0.012], ['t', 'k', [0.05, 1.03, -0.078], [0.012, 0.62, -0.018], 0.0045], ['t', 'k', [0.012, 0.62, -0.018], [0.016, 0.27, 0.024], 0.0045],
    ],
    wheel: [['c', 'r', 0, 0, 0, 0.11, 0.046, 0.11, 24], ['c', 'g', 0, 0, 0, 0.074, 0.050, 0.074, 20], ['c', 'a', 0, 0, 0, 0.050, 0.056, 0.050, 16], ['c', 'm', 0, 0, 0, 0.016, 0.064, 0.016, 8]],
  },
};
function vehArt(scene, vehs, phone) { // по одній сітці на вид деталі, екземпляри — по машинах
  const mk = (rough, metal, o = {}) => phone ? new THREE.MeshLambertMaterial({ vertexColors: true, ...o }) : new THREE.MeshStandardMaterial({ vertexColors: true, roughness: rough, metalness: metal, ...o }), mat = mk(0.42, 0.22), gl = mk(0.08, 0.3, { transparent: true, opacity: 0.26, depthWrite: false }), lamp = new THREE.MeshBasicMaterial({ vertexColors: true, toneMapped: false }), M = [], m4 = new THREE.Matrix4(), l4 = new THREE.Matrix4(), p = new THREE.Vector3(), q = new THREE.Quaternion(), P = new THREE.Vector3(), R = new THREE.Quaternion(), one = new THREE.Vector3(1, 1, 1), e = new THREE.Euler(), c = new THREE.Color(), flat = new THREE.Vector3(1, 1, 1);
  const inst = (kind, part, per, m = mat) => { const L = vehs.filter(v => v.kind === kind); if (!L.length) return null; const I = new THREE.InstancedMesh(vGeo(VART[kind][part]), m, L.length * per); I.instanceMatrix.setUsage(THREE.DynamicDrawUsage); I.frustumCulled = false; I.castShadow = m === mat && part !== 'pedal'; I.receiveShadow = m === mat; I.per = per; L.forEach((v, i) => { for (let k = 0; k < per; k++) I.setColorAt(i * per + k, c.set(m === mat && part !== 'wheel' && part !== 'crank' && part !== 'pedal' && part !== 'helm' && part !== 'stand' ? VCOL[kind][v.col % 2] : 0xffffff)); }); scene.add(I); M.push(I); return I; };
  const K = {}; for (const k of VKIND) { const A = K[k] = { list: vehs.filter(v => v.kind === k), wheel: inst(k, 'wheel', k === 'car' ? 4 : 2), body: inst(k, 'body', 1) }; if (k === 'car') { A.door = inst(k, 'door', 2); A.helm = inst(k, 'helm', 1); A.lamp = inst(k, 'lamp', 1, lamp); A.tail = inst(k, 'tail', 1, lamp); A.glass = inst(k, 'glass', 1, gl); if (A.glass) { A.glass.renderOrder = 3; A.lamp.castShadow = false; } } else { if (k === 'kick') { A.lamp = inst(k, 'lamp', 1, lamp); A.tail = inst(k, 'tail', 1, lamp); } A.fork = inst(k, 'fork', 1); A.stand = inst(k, 'stand', 1); if (k === 'bike') { A.crank = inst(k, 'crank', 1); A.pedal = inst(k, 'pedal', 2); } } }
  const set_ = (I, i, x, y, z, rx = 0, ry = 0, rz = 0, sx = 1) => { l4.compose(p.set(x, y, z), q.setFromEuler(e.set(rx, ry, rz, 'YXZ')), sx === 1 ? one : flat.set(sx, 1, 1)); l4.premultiply(m4); I.setMatrixAt(i, l4); };
  return { M, K, draw(a) {
    for (const k of VKIND) { const A = K[k]; A.list.forEach((v, i) => {
      const T = v.T, y0 = -T.y; lerpBody(v.b, a, P, R); m4.compose(P, R, one); set_(A.body, i, 0, y0, 0);
      const W = v.wh, n = W.length; for (let j = 0; j < n; j++) { const w = W[j]; let s = w.a - (w.a0 === undefined ? w.a : w.a0); const an = w.a0 === undefined || Math.abs(s) > 2 ? w.a : w.a0 + s * a, c0 = w.c0 === undefined ? w.c : w.c0, cc = clamp(lerp(c0, w.c, a), -T.sag * 1.4, T.up + 0.03); set_(A.wheel, i * n + j, w.x, w.y + cc, w.z, an, w.st ? v.steer : 0, 0); }
      if (k === 'car') { for (let j = 0; j < 2; j++) { const s = j ? -1 : 1; set_(A.door, i * 2 + j, s * 0.785, y0, 0.80, 0, -s * v.door[j] * 1.12, 0, s); } const B = SEATS.car.bar; set_(A.helm, i, B[0], B[1] - T.y, B[2], 0, 0, clamp(v.steer * 2.1, -1.15, 1.15) * 1.6); set_(A.lamp, i, 0, y0, 0); set_(A.tail, i, 0, y0, 0); set_(A.glass, i, 0, y0, 0); const b = v.brk ? 1 : 0.34; if (v.tl !== b) { v.tl = b; A.tail.setColorAt(i, c.setRGB(b, b * 0.8, b * 0.8)); A.tail.instanceColor.needsUpdate = true; } }
      else { const z = k === 'bike' ? 0.43 : 0.44; set_(A.fork, i, 0, y0, z, 0, v.steer, 0); if (A.lamp) { set_(A.lamp, i, 0, y0, z, 0, v.steer, 0); set_(A.tail, i, 0, y0, 0); const b = v.brk ? 1 : v.rider ? 0.5 : 0.25; if (v.tl !== b) { v.tl = b; A.tail.setColorAt(i, c.setRGB(b, b * 0.8, b * 0.8)); A.tail.instanceColor.needsUpdate = true; } } const u = v.rider || v.fallen ? 1 : 0; v.sd = (v.sd || 0) + (u - (v.sd || 0)) * 0.2; if (k === 'bike') set_(A.stand, i, 0.045, 0.30 + y0, -0.06, -1.5 * v.sd); else set_(A.stand, i, 0.05, 0.11 + y0, -0.05, -1.5 * v.sd); if (k === 'bike') { const B = SEATS.bike.bb, r = v.crank; set_(A.crank, i, 0, B[1] + y0, B[2], r); for (let j = 0; j < 2; j++) { const g = r + j * Math.PI; set_(A.pedal, i * 2 + j, (j ? -1 : 1) * (B[0] + 0.012), B[1] + Math.cos(g) * B[3] + y0 - 0.012, B[2] + Math.sin(g) * B[3]); } } }
    }); }
    for (const I of M) I.instanceMatrix.needsUpdate = true;
  } };
}
