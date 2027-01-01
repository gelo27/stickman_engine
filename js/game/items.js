// @ м'ячі, зброя, лук на екрані
import * as THREE from 'three';
import { V, hyp, lerp, smooth, qrot } from '../core/math.js';
import { CHEST, FARM, RIG, PARTS } from '../human/rig.js';
import { ARW } from '../combat/bowConfig.js';
import { ARMS, BALL } from '../combat/weapons.js';
import { LOOKS, _v1, _q3, _one, lerpBody } from '../view/looks.js';
import { Puppet } from '../view/Puppet.js';
import { canvasTex } from '../view/scene.js';
import { SHAPES, ARROWG, QUIVER, TAILS, BARRELS, LIMB, limbAt, limbBend, WARHEAD, ROCKET, CORE, HOLD, armGeo } from '../view/weaponArt.js';
import { Strip } from '../view/Strip.js';
import { Fade } from '../view/Fade.js';
import { phone, scene, cam, sim, humans, me, puppets } from './stage.js';
import { pl } from './controls.js';
import { gs } from './state.js';

export const cast_ = () => { while (puppets.length < humans.length) { const i = puppets.length; puppets.push(new Puppet(scene, humans[i], LOOKS[i % LOOKS.length])); guns.add(); } };

export const nadeG = (() => { const L = [[0, -0.062, 0], [0.025, -0.058, 0], [0.040, -0.044, 0], [0.046, -0.018, 0], [0.046, 0.018, 0], [0.0435, 0.031, 0], [0.0425, 0.033, 1], [0.0385, 0.041, 1], [0.0375, 0.043, 0], [0.024, 0.058, 0], [0.017, 0.062, 2], [0.017, 0.078, 2], [0.021, 0.080, 2], [0.021, 0.088, 2], [0, 0.089, 2]], g = new THREE.LatheGeometry(L.map(p => new THREE.Vector2(p[0] * 1.12, p[1] * 1.12)), 14), n = g.attributes.position.count, C = new Float32Array(n * 3), K = [0x4a6239, 0xd9b13c, 0xa4a9ab].map(c => new THREE.Color(c)); for (let i = 0; i < n; i++) K[L[i % L.length][2]].toArray(C, i * 3); g.setAttribute('color', new THREE.BufferAttribute(C, 3)); return g; })(), nadeM = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.5, metalness: 0.15 });
{ const m = new THREE.Mesh(nadeG, nadeM); m.visible = false; scene.add(m); } // щоб шейдер був готовий до першого кидка
export const balls = [], bg = new THREE.SphereGeometry(1, 28, 20), bm = new THREE.MeshPhysicalMaterial({ roughness: 0.6, map: canvasTex(256, 128, (c, w, h) => { c.fillStyle = '#c8412d'; c.fillRect(0, 0, w, h); c.fillStyle = '#f2f0ea'; for (let i = 0; i < 4; i++) c.fillRect(i * 64 + 22, 0, 20, h); c.fillStyle = '#1b2a30'; c.fillRect(0, 58, w, 12); }) });
const gunM = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.45, metalness: 0.28 }), glowM = new THREE.MeshBasicMaterial({ color: 0x4fe3dc, toneMapped: false }), GEO = SHAPES.map(p => p && armGeo(p)), headG = armGeo(WARHEAD), coreG = armGeo(CORE), rocketG = armGeo(ROCKET), chargeG = armGeo(SHAPES[9]).rotateX(-Math.PI / 2), holdG = armGeo(HOLD), lyingG = GEO[1].clone().translate(0, 0.09, -0.015), _bx = new THREE.Vector3(), _by = new THREE.Vector3(), _bz = new THREE.Vector3(), _bm = new THREE.Matrix4();
export { gunM, rocketG, chargeG, lyingG };

// ---- лук і стріли: плечі гнуться від того, де справді рука на тятиві; стріли — одна сітка на всі
const arrowG = armGeo(ARROWG).scale(1, ARW.L / 0.76, 1), quivG = armGeo(QUIVER), tailG = armGeo(TAILS), barrelG = armGeo(BARRELS), _qa = new THREE.Quaternion(), _qb = new THREE.Quaternion(), _qc = new THREE.Quaternion(), _va = new THREE.Vector3(), _vb = new THREE.Vector3(), _vc = new THREE.Vector3(), _vd = new THREE.Vector3(), _ma = new THREE.Matrix4(), quivQ = new THREE.Quaternion().setFromEuler(new THREE.Euler(0.10, 0, 0.42));
let spinA = 0;

// білий слід за стрілою: точки шляху, що тануть за TRL.T секунд гри; товщина справжня (w, м), тож удалині він тонший; far — щонайменше стільки на метр до ока, щоб не щез зовсім
const TRL = { T: 1, w: 0.030, far: 0.0008, step: 0.7, max: 90 }, trails = [], trail = {
  from: null, seen: new Map(),
  push(t, p) { const L = t.L, n = L.length; if (n > 1) { const a = L[n - 2]; if (hyp(p[0] - a[0], p[1] - a[1], p[2] - a[2]) < TRL.step) { const b = L[n - 1]; b[0] = p[0]; b[1] = p[1]; b[2] = p[2]; b[3] = 0; return; } } if (n >= TRL.max) L.shift(); L.push([p[0], p[1], p[2], 0]); },
  start(i) { let t = trails.find(t => !t.on); if (!t) { if (trails.length < 6) trails.push(t = { s: new Fade(scene, TRL.max, 0xffffff) }); else t = trails.reduce((a, b) => a.age > b.age ? a : b); } t.on = true; t.i = i; t.L = []; t.age = 0; t.end = false; if (this.from) this.push(t, this.from); this.from = null; return t; },
  at(i, q, p) { // стріла i зараз у точці p: летить — слід росте; спинилась — дотягується до неї востаннє
    const was = this.seen.get(i), nw = was !== q.no && (q.st === 1 || this.from !== null); this.seen.set(i, q.no); if (nw) { for (const t of trails) if (t.i === i) t.i = -1; this.start(i); } for (const t of trails) if (t.on && t.i === i && !t.end) { this.push(t, p); if (q.st !== 1) t.end = true; }
  },
  draw(dt) { for (const t of trails) { if (!t.on) continue; t.age += dt; const L = t.L; for (const p of L) p[3] += dt; while (L.length && L[0][3] > TRL.T) L.shift(); if (L.length < 2) { t.s.hide(); if (t.age > TRL.T) t.on = false; continue; } const k = i => 1 - L[i][3] / TRL.T; t.s.draw(L.length, i => L[i], (i, d) => Math.max(TRL.w, d * TRL.far) * k(i), i => Math.min(1, 1.5 * k(i)), cam); } },
};
export { trail };
export const bowR = {
  w: 0, dt: 0.016, t0: -9e9, bend: -1, q: new Float32Array((LIMB.N + 1) * 3), n: 0, top: [0, 0, 0], bot: [0, 0, 0], nk: [0, 0, 0],
  init() {
    const n = LIMB.N + 1, g = new THREE.BufferGeometry(), I = [], C = [], c = new THREE.Color(0xa2683a), e = new THREE.Color(0x23292c); for (let s = 0; s < 2; s++) for (let i = 0; i < n; i++) { const o = (s * n + i) * 4, k = i > n - 3 || i < 1 ? e : c; for (let j = 0; j < 4; j++) { C.push(k.r, k.g, k.b); if (i < n - 1) { const a = o + j, b = o + (j + 1) % 4; if (s) I.push(a, b, a + 4, b, b + 4, a + 4); else I.push(a, a + 4, b, b, a + 4, b + 4); } } }
    g.setIndex(I); g.setAttribute('position', new THREE.BufferAttribute(new Float32Array(n * 24), 3).setUsage(THREE.DynamicDrawUsage)); g.setAttribute('normal', new THREE.BufferAttribute(new Float32Array(n * 24), 3).setUsage(THREE.DynamicDrawUsage)); g.setAttribute('color', new THREE.Float32BufferAttribute(C, 3)); this.limbs = new THREE.Mesh(g, gunM); this.limbs.frustumCulled = false; this.limbs.castShadow = !phone; this.flex(0);
    this.str = new Strip(scene, 9, 0xe9e4d2, 0.95); this.quiv = new THREE.Group(); this.tails = new THREE.Mesh(tailG, gunM); this.quiv.add(new THREE.Mesh(quivG, gunM), this.tails); this.quiv.visible = false; for (const m of this.quiv.children) m.castShadow = !phone; scene.add(this.quiv);
    this.arr = new THREE.InstancedMesh(arrowG, gunM, ARW.max + 1); this.arr.instanceMatrix.setUsage(THREE.DynamicDrawUsage); this.arr.frustumCulled = false; this.arr.castShadow = !phone; this.arr.count = 0; this.arr.visible = false; scene.add(this.arr); this.str.draw((i, o) => { o[0] = 0; o[1] = -60 + i; o[2] = 0; }, 0.01, cam); this.str.hide();
  },
  flex(b) { // поперечний переріз — ромб, сплюснутий до кінця плеча
    if (Math.abs(b - this.bend) < 0.0015) return; this.bend = b; const q = this.q, n = LIMB.N + 1, g = this.limbs.geometry, P = g.attributes.position.array, N = g.attributes.normal.array; limbAt(b, q); for (let s = 0; s < 2; s++) for (let i = 0; i < n; i++) { const u = i / (n - 1), y = q[i * 3], z = q[i * 3 + 1], t = q[i * 3 + 2], w = lerp(0.0150, 0.0065, u), h = lerp(0.0075, 0.0038, u), ny = Math.cos(t), nz = -Math.sin(t), m = s ? -1 : 1; for (let j = 0; j < 4; j++) { const o = ((s * n + i) * 4 + j) * 3, a = j === 0 ? 1 : j === 2 ? -1 : 0, c = j === 1 ? 1 : j === 3 ? -1 : 0; P[o] = a * w; P[o + 1] = y + c * h * ny; P[o + 2] = m * (z + c * h * nz); N[o] = a; N[o + 1] = c * ny; N[o + 2] = m * c * nz; } }
    g.attributes.position.needsUpdate = g.attributes.normal.needsUpdate = true;
  },
  put(i, p, q) { this.arr.setMatrixAt(i, _ma.compose(p, q, _one)); this.n = Math.max(this.n, i + 1); },
  draw(dt, a) {
    this.dt = dt; if (!this.limbs) this.init(); this.n = 0; const G = guns.g[0], on = !!G && G.visible && G.k === 12, A = sim.arrows; if (!on) { this.w = 0; this.str.hide(); this.quiv.visible = false; }
    if (on) {
      const d = me.wa[1], nk = me.wa[2]; lerpBody(me.b[FARM + 2], a, _vb, _qc); _vb.add(_va.set(0, RIG.handY - PARTS[FARM][1][1], 0).applyQuaternion(_qc)); // пальці правої руки
      const u = smooth(0, 0.06, d); _vc.set(0, LIMB.brace, 0); _qb.copy(G.quaternion).invert(); _vd.copy(_vb).sub(G.position).applyQuaternion(_qb); if (u > 0) _vc.lerp(_vd, u); const L = Math.max(LIMB.brace, _vc.y); this.flex(limbBend(hyp(L, _vc.x)));
      const vib = Math.exp(-(gs.last - this.t0) / 70), wv = vib > 0.02 && d < 0.02 ? 0.024 * vib * Math.sin((gs.last - this.t0) * 0.42) : 0, W = (x, y, z, o) => { _va.set(x, y, z).applyQuaternion(G.quaternion).add(G.position); o[0] = _va.x; o[1] = _va.y; o[2] = _va.z; }; W(0, LIMB.ty, LIMB.tz, this.top); W(0, LIMB.ty, -LIMB.tz, this.bot); W(_vc.x, _vc.y + wv, _vc.z, this.nk); const T = this.top, B = this.bot, K = this.nk;
      this.str.draw((i, o) => { const x = i < 4 ? T : B, v = i < 4 ? i / 4 : (8 - i) / 4, e = wv ? Math.sin(v * 1.57) - v : 0; for (let c = 0; c < 3; c++) o[c] = x[c] + (K[c] - x[c]) * (v + e); }, 0.0026, cam);
      if (nk > 0.42) { const s = smooth(0.55, 1, nk), P = me.b[CHEST]; _va.set(0.012, -0.020, ARW.rest).applyQuaternion(G.quaternion).add(G.position); if (nk < 1 || d < 0.02) { _vd.set(K[0], K[1], K[2]); _vb.lerp(_vd, smooth(0.9, 1, nk)); } _va.sub(_vb).normalize(); if (s < 1) { const q = qrot(P.q, V(0.10, -0.95, -0.25)); _va.multiplyScalar(s).add(_vd.set(q[0], q[1], q[2]).multiplyScalar(1 - s)).normalize(); } _qc.setFromUnitVectors(_vd.set(0, -1, 0), _va); _vb.addScaledVector(_va, ARW.L / 2 - 0.01); this.put(ARW.max, _vb, _qc); }
      lerpBody(me.b[CHEST], a, _va, _qc); this.quiv.quaternion.copy(_qc).multiply(quivQ); (me.jet > 0 ? this.quiv.position.set(-0.165, -0.175, -0.095) : this.quiv.position.set(-0.055, 0.075, -0.185)).applyQuaternion(_qc).add(_va); this.quiv.visible = true; this.tails.visible = !pl.info || pl.info.m > 0;
    }
    if (A) for (let i = 0; i < A.length; i++) { const q = A[i]; if (!q.st) continue; if (q.st === 2) q.wt += dt; const o = q.o; if (q.st === 2 && o) { lerpBody(o, a, _va, _qa); _vb.set(q.lp[0], q.lp[1], q.lp[2]).applyQuaternion(_qa).add(_va); _qa.multiply(_qc.set(q.lq[0], q.lq[1], q.lq[2], q.lq[3])); } else { _vb.set(lerp(q.p0[0], q.p[0], a), lerp(q.p0[1], q.p[1], a), lerp(q.p0[2], q.p[2], a)); _qa.set(q.q0[0], q.q0[1], q.q0[2], q.q0[3]).slerp(_qc.set(q.q[0], q.q[1], q.q[2], q.q[3]), a); }
      if (q.st === 2 && q.wt < 0.6) { const e = 0.10 * Math.exp(-q.wt * 8) * Math.sin(q.wt * 95); _va.set(0, -ARW.L * 0.4, 0).applyQuaternion(_qa); _vb.add(_va); _qa.multiply(_qc.setFromAxisAngle(_vd.set(1, 0, 0), e)); _vb.sub(_va.set(0, -ARW.L * 0.4, 0).applyQuaternion(_qa)); } /* встромлена тремтить довкола вістря */ if (q.st !== 2 || q.wt < 0.1) trail.at(i, q, [_vb.x, _vb.y, _vb.z]); this.put(i, _vb, _qa); }
    trail.draw(dt); const m = this.arr; if (this.n) { if (A) for (let i = 0; i < Math.min(this.n, ARW.max); i++) if (!(A[i] && A[i].st)) m.setMatrixAt(i, _ma.makeScale(0, 0, 0)); if (this.n > ARW.max && !(on && me.wa[2] > 0.42)) m.setMatrixAt(ARW.max, _ma.makeScale(0, 0, 0)); m.instanceMatrix.needsUpdate = true; } m.count = this.n; m.visible = this.n > 0;
  },
};
export const guns = { g: [], mesh(g, m = gunM) { const q = new THREE.Mesh(g, m); q.castShadow = !phone; return q; },
  model(k) { const G = new THREE.Group(); if (k === 4) { const m = this.mesh(nadeG, nadeM), l = this.mesh(this.unit || (this.unit = new THREE.BoxGeometry(1, 1, 1)), this.lm || (this.lm = new THREE.MeshStandardMaterial({ color: 0x9aa3a8, roughness: 0.4, metalness: 0.5 }))); m.position.set(0, -0.055, 0); m.rotation.x = Math.PI / 2; l.scale.set(0.014, 0.004, 0.085); l.position.set(0, -0.107, 0.055); l.rotation.x = -0.15; G.add(m, l); return G; }
    if (k === 10) { const m = this.mesh(bg, bm); m.scale.setScalar(BALL.r); m.position.set(0, -BALL.r - 0.02, 0); G.add(m); return G; } if (k === 9) { G.add(this.mesh(holdG)); return G; } G.add(this.mesh(GEO[k])); if (k === 7) G.add(G.head = this.mesh(headG)); if (k === 11) G.add(G.head = this.mesh(coreG, glowM)); if (k === 14) { G.add(G.head = this.mesh(barrelG)); G.head.position.z = 0.030; } if (k === 12) { if (!bowR.limbs) bowR.init(); G.add(bowR.limbs); } return G; },
  add() { const G = new THREE.Group(); G.k = 0; G.visible = false; scene.add(G); this.g.push(G); },
  tip(G, k, out) { return out.set(0, k === 6 ? -0.18 : -ARMS[k].len || 0, k === 6 ? 0.046 : ARMS[k].mu || 0).applyQuaternion(G.quaternion).add(G.position); }, // дульний зріз моделі
  update(a) { this.g.forEach((G, i) => { const h = humans[i], k = h.off ? 0 : h === me ? gs.tool === 'play' ? h.vis | 0 : h.gun ? 1 : 0 : h.gun ? 1 : 0; if (!(G.visible = k > 0)) return; if (G.k !== k) { G.k = k; G.clear(); G.add(G.model = this.model(k)); G.sw = gs.last; }
    lerpBody(h.b[k !== 12 && (h === me || h.gh !== 0) ? FARM + 2 : FARM], a, G.position, G.quaternion); _v1.set(0, RIG.handY - PARTS[FARM][1][1], 0).applyQuaternion(G.quaternion); G.position.add(_v1); const d = h === me && (ARMS[k].two || k === 12 || ARMS[k].mode === 'bat') ? h.gd : null;
    if (k === 12) _qa.copy(G.quaternion); if (d) { const e = h.gd0 || d; _by.set(-lerp(e[0], d[0], a), -lerp(e[1], d[1], a), -lerp(e[2], d[2], a)).normalize(); if (Math.abs(_by.y) < 0.96) _bz.set(0, 1, 0); else _bz.set(0, 0, 1).applyQuaternion(G.quaternion); _bz.addScaledVector(_by, -_bz.dot(_by)).normalize(); _bx.crossVectors(_by, _bz); G.quaternion.setFromRotationMatrix(_bm.makeBasis(_bx, _by, _bz)); } if (k === 12) { bowR.w += (h.wa[0] - bowR.w) * (1 - Math.exp(-bowR.dt * 16)); G.quaternion.slerpQuaternions(_qa, _qb.copy(G.quaternion), smooth(0, 1, bowR.w)); } // вісь моделі лягає в обидві долоні
    if (G.rk) { const r = Math.exp((G.rt - gs.last) / 60); if (r < 0.03) G.rk = 0; else { G.position.add(_v1.set(0, G.rk * r, 0).applyQuaternion(G.quaternion)); G.quaternion.multiply(_q3.setFromAxisAngle(_v1.set(1, 0, 0), -3.2 * G.rk * r)); } } // віддача
    const H = G.model.head; if (H && pl.info) { if (k === 7) H.visible = pl.info.m > 0 || (pl.info.rl > 0 && pl.info.rl < 0.42); else if (k === 14) { spinA = (spinA + bowR.dt * 34 * (pl.info.sp || 0)) % 6.28318; H.rotation.y = spinA; } else if (k === 11) { const q = pl.info.gv ? 1.25 + 0.25 * Math.sin(gs.last * 0.03) : 0.9 + 0.08 * Math.sin(gs.last * 0.004); H.scale.set(q, 1, q); H.position.z = 0.045 * (1 - q); } } }); } };
