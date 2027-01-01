// @ клас WebArt: як виглядає павутина — нитки, згустки, пута на тілах, плями на стінах, позначка точки
import * as THREE from 'three';
import { PELVIS, ABD, CHEST, FARM, THIGH, SHIN, RIG, PARTS, KNEE_Y, TIP } from '../human/rig.js';
import { hyp, clamp, lerp, smooth } from '../core/math.js';
import { canvasTex } from './scene.js';
import { lerpBody } from './looks.js';
import { Strip } from './Strip.js';

const WHITE = 0xf6f9fa, NL = 14, NF = 6, NW = 120, NS = 26, NG = 12;
const _a = new THREE.Vector3(), _b = new THREE.Vector3(), _x = new THREE.Vector3(), _y = new THREE.Vector3(), _z = new THREE.Vector3(), _q = new THREE.Quaternion(), _r = new THREE.Quaternion(), _s = new THREE.Vector3(), _m = new THREE.Matrix4();

// нитка завжди видна: здалеку вона товща, ніж насправді
const thick = d => clamp(d * 0.0021, 0.0075, 0.05);

// бинт із павутини: перехрещені нитки на прозорому тлі, без шва по колу
const wrapTex = () => canvasTex(256, 128, (c, w, h) => {
  c.clearRect(0, 0, w, h); const R = Math.random; for (let i = 0; i < 26; i++) { const y0 = h * (0.06 + 0.88 * R()), k = (R() - 0.5) * h * 0.55, g = 226 + R() * 29 | 0; c.strokeStyle = `rgb(${g},${g + 2},${g + 3})`; c.lineWidth = 2.5 + R() * 5.5; for (const o of [-w, 0, w]) { c.beginPath(); for (let x = 0; x <= w; x += 8) { const u = x / w * 6.2832, y = y0 + k * 0.5 * Math.sin(u + i) + h * 0.03 * Math.sin(u * 3 + i * 2); x ? c.lineTo(x + o, y) : c.moveTo(o, y); } c.stroke(); } }
});
// пляма: нитки променями з центра й кілька кілець
const splatTex = () => canvasTex(256, 256, (c, w) => {
  const m = w / 2, R = Math.random, N = 13, A = Array.from({ length: N }, (_, i) => [(i + (R() - 0.5) * 0.7) / N * 6.2832, m * (0.62 + 0.36 * R())]); c.clearRect(0, 0, w, w); c.translate(m, m); c.strokeStyle = c.fillStyle = '#f6f9fa'; c.lineCap = 'round';
  for (const [a, r] of A) { c.lineWidth = 3 + R() * 4; c.beginPath(); c.moveTo(0, 0); const b = a + (R() - 0.5) * 0.3; c.quadraticCurveTo(Math.cos(b) * r * 0.5, Math.sin(b) * r * 0.5, Math.cos(a) * r, Math.sin(a) * r); c.stroke(); c.beginPath(); c.arc(Math.cos(a) * r * 0.97, Math.sin(a) * r * 0.97, 2 + R() * 4, 0, 7); c.fill(); }
  for (const k of [0.28, 0.48, 0.70]) { c.lineWidth = 3.4 - k * 2; c.beginPath(); for (let i = 0; i <= N; i++) { const [a, r] = A[i % N], x = Math.cos(a) * r * k, y = Math.sin(a) * r * k; if (!i) c.moveTo(x, y); else { const [p, q] = A[i - 1]; c.quadraticCurveTo((x + Math.cos(p) * q * k) * 0.42, (y + Math.sin(p) * q * k) * 0.42, x, y); } } c.stroke(); }
  c.beginPath(); for (let i = 0; i < 16; i++) { const a = i / 16 * 6.2832, r = m * (0.12 + 0.07 * R()); c.lineTo(Math.cos(a) * r, Math.sin(a) * r); } c.closePath(); c.fill();
});
const ringTex = () => canvasTex(128, 128, (c, w) => { const m = w / 2; c.translate(m, m); for (const [col, lw] of [['rgba(18,28,32,.75)', 15], ['#fff', 7]]) { c.strokeStyle = c.fillStyle = col; c.lineWidth = lw; for (let i = 0; i < 4; i++) { c.beginPath(); c.arc(0, 0, m * 0.70, i * 1.5708 + 0.30, i * 1.5708 + 1.27); c.stroke(); } c.beginPath(); c.arc(0, 0, lw * 0.95, 0, 7); c.fill(); } });

export class WebArt {
  constructor(scene, lite) {
    this.edge = [0, 1].map(() => new Strip(scene, NL, 0x5d6b72, 0.34)); this.line = [0, 1].map(() => new Strip(scene, NL, WHITE, 1)); // темний край, щоб нитку було видно й на світлому небі
    this.loose = Array.from({ length: NF }, () => ({ s: new Strip(scene, NL, WHITE, 1), t: 9, T: 1, P: new Float32Array(NL * 3), O: new Float32Array(NL * 3), l: 0 })); this.li = 0;
    const im = (g, m, n) => { const q = new THREE.InstancedMesh(g, m, n); q.instanceMatrix.setUsage(THREE.DynamicDrawUsage); q.count = 0; q.visible = false; q.frustumCulled = false; scene.add(q); return q; };
    const glob = new THREE.ConeGeometry(1, 1, 7, 1, true); glob.rotateX(-Math.PI / 2); glob.translate(0, 0, -0.5); this.globs = im(glob, new THREE.MeshBasicMaterial({ color: WHITE, toneMapped: false }), NG); // вістря позаду, груба частина спереду
    const b = new THREE.CylinderGeometry(1, 1, 1, 20, 3, true); { const P = b.attributes.position; for (let i = 0; i < P.count; i++) { const y = P.getY(i), k = 1 - 0.55 * y * y; P.setX(i, P.getX(i) * k); P.setZ(i, P.getZ(i) * k); } b.computeVertexNormals(); }
    this.bands = im(b, new THREE.MeshStandardMaterial({ map: wrapTex(), alphaTest: 0.35, side: THREE.DoubleSide, roughness: 0.62, emissive: 0x9aa4a8, emissiveIntensity: 0.18 }), NW); this.bands.castShadow = !lite;
    this.spots = im(new THREE.PlaneGeometry(1, 1), new THREE.MeshBasicMaterial({ map: splatTex(), transparent: true, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -4, polygonOffsetUnits: -4, side: THREE.DoubleSide }), NS); this.spots.renderOrder = 2; this.S = []; this.si = 0; this.still = false;
    this.cuffs = im(new THREE.CylinderGeometry(0.050, 0.047, 0.075, 14), new THREE.MeshStandardMaterial({ color: 0xb5382b, roughness: 0.45, metalness: 0.2 }), 2); this.cuffs.castShadow = !lite;
    this.mark = new THREE.Sprite(new THREE.SpriteMaterial({ map: ringTex(), transparent: true, depthTest: false, depthWrite: false, sizeAttenuation: false, toneMapped: false })); this.mark.visible = false; this.mark.renderOrder = 9; scene.add(this.mark); this.mk = 0;
    this.W = new Map(); this.n = 0;
  }
  // ---- нитки
  hand(h, i, a, o) { const b = h.b[FARM + i * 2]; lerpBody(b, a, _a, _q); _b.set(0, RIG.handY - PARTS[FARM][1][1], 0).applyQuaternion(_q).add(_a); o[0] = _b.x; o[1] = _b.y; o[2] = _b.z; return o; }
  draw(k, p, e, u, sag, cam) { // k — рука, p → e, u — частка дороги, поки летить; sag — провис
    const x = e[0] - p[0], y = e[1] - p[1], z = e[2] - p[2], l = hyp(x, y, z) || 1, wv = (1 - u) * 0.35, nx = -z / (hyp(x, z) || 1), nz = x / (hyp(x, z) || 1); const at = (i, o) => { const f = i / (NL - 1), q = f * u, s = Math.sin(f * 9 + u * 14) * wv * f; o[0] = p[0] + x * q + nx * s; o[1] = p[1] + y * q + Math.cos(f * 8 + u * 11) * wv * f - sag * 4 * q * (1 - q); o[2] = p[2] + z * q + nz * s; };
    const d0 = hyp(p[0] - cam.position.x, p[1] - cam.position.y, p[2] - cam.position.z), w = f => thick(lerp(d0, d0 + l * 0.7, f)) * (1 + 1.2 * Math.max(0, f - 0.94) / 0.06); this.edge[k].draw(at, f => w(f) * 2.1, cam); this.line[k].draw(at, w, cam);
  }
  drop(p, e, v) { // нитку відпущено: лишається висіти на стіні, вільний кінець падає
    const L = this.loose[this.li = (this.li + 1) % NF], P = L.P, O = L.O; L.t = 0; L.T = 1.5; for (let i = 0; i < NL; i++) { const f = i / (NL - 1), o = i * 3; for (let c = 0; c < 3; c++) { P[o + c] = p[c] + (e[c] - p[c]) * f; O[o + c] = P[o + c] - (v[c] * 0.55 * (1 - f) + (c === 1 ? 1.2 * (1 - f) : 0) + (Math.random() - 0.5) * 1.1 * (1 - f)) / 60; } } L.l = hyp(e[0] - p[0], e[1] - p[1], e[2] - p[2]) / (NL - 1);
  }
  slack(dt, cam) { for (const L of this.loose) { if (L.t > L.T) continue; L.t += dt; if (L.t > L.T) { L.s.hide(); continue; } const P = L.P, O = L.O, n = Math.min(3, Math.ceil(dt * 60)), g = 9.81 / 3600; for (let s = 0; s < n; s++) { for (let i = 0; i < NL - 1; i++) for (let c = 0; c < 3; c++) { const o = i * 3 + c, v = (P[o] - O[o]) * 0.975; O[o] = P[o]; P[o] += v - (c === 1 ? g : 0); } for (let it = 0; it < 4; it++) for (let i = NL - 2; i >= 0; i--) { const o = i * 3, x = P[o + 3] - P[o], y = P[o + 4] - P[o + 1], z = P[o + 5] - P[o + 2], l = hyp(x, y, z) || 1; if (l <= L.l) continue; const k = (l - L.l) / l, a = i === NL - 2 ? 1 : 0.5; P[o] += x * k * a; P[o + 1] += y * k * a; P[o + 2] += z * k * a; if (a < 1) { P[o + 3] -= x * k * a; P[o + 4] -= y * k * a; P[o + 5] -= z * k * a; } } }
    const d = hyp(P[0] - cam.position.x, P[1] - cam.position.y, P[2] - cam.position.z); L.s.m.material.opacity = 1 - smooth(0.45, 1, L.t / L.T); L.s.draw((i, o) => { o[0] = P[i * 3]; o[1] = P[i * 3 + 1]; o[2] = P[i * 3 + 2]; }, thick(d), cam); } }
  // ---- згустки: q — [місце, швидкість, чи бомба]
  shots(q) { const G = this.globs; let n = 0; for (const s of q) { if (n >= NG) break; _z.set(s[3], s[4], s[5]); const v = _z.length() || 1; _z.divideScalar(v); _q.setFromUnitVectors(_s.set(0, 0, 1), _z); const r = s[6] ? 0.085 : 0.045; G.setMatrixAt(n++, _m.compose(_a.set(s[0], s[1], s[2]), _q, _s.set(r, r, s[6] ? 0.30 : 1.0))); } G.count = n; if (G.visible = n > 0) G.instanceMatrix.needsUpdate = true; }
  // ---- пута на тілах: bits — ліва рука, права рука, ноги
  wrap(id, n, bits) { if (n > 0) { const o = this.W.get(id); this.W.set(id, { n, bits, t: o ? Math.min(o.t, 0.5) : 0 }); } else this.W.delete(id); }
  band(b0, b1, a, f, h, rx, rz, tilt, side) { // смуга на тілі b0 на висоті f; b1 — друга нога, якщо зв'язано дві
    if (this.n >= NW) return; lerpBody(b0, a, _a, _q); _y.set(0, 1, 0).applyQuaternion(_q); _a.addScaledVector(_y, f); if (b1) { lerpBody(b1, a, _b, _r); _z.set(0, 1, 0).applyQuaternion(_r); _b.addScaledVector(_z, f); _x.subVectors(_a, _b); rx += _x.length() / 2; _y.add(_z).normalize(); _a.add(_b).multiplyScalar(0.5); _z.crossVectors(_x, _y).normalize(); _x.crossVectors(_y, _z).normalize(); _q.setFromRotationMatrix(_m.makeBasis(_x, _y, _z)); } else if (side) _a.addScaledVector(_x.set(1, 0, 0).applyQuaternion(_q), side); if (tilt) _q.multiply(_r.setFromAxisAngle(_z.set(0, 0, 1), tilt)); this.bands.setMatrixAt(this.n++, _m.compose(_a, _q, _s.set(rx, h, rz)));
  }
  wraps(H, a, dt) {
    this.n = 0; for (const [id, w] of this.W) {
      const h = H[id]; if (!h || h.off || h.fz) continue; w.t += dt; const g = smooth(0, 0.22, w.t), b = h.b, A = w.bits & 3, both = A === 3, c = w.n >= 3, F = (i, y) => y - PARTS[i][1][1]; // g — обмотується не миттю
      if (both) { const r = 0.215 * g + 0.02, z = 0.150 * g + 0.02; this.band(b[ABD], null, a, 0, 0.20, r, z, 0.10); this.band(b[CHEST], null, a, -0.02, 0.19, r * 1.02, z * 0.96, -0.12); if (c) { this.band(b[PELVIS], null, a, 0.0, 0.22, r * 0.98, z, -0.08); this.band(b[ABD], null, a, 0.03, 0.26, r * 1.03, z * 1.03, -0.34); this.band(b[CHEST], null, a, 0.10, 0.16, r * 0.92, z * 0.9, 0.16); } }
      else if (A) { const i = A === 1 ? 0 : 1; this.band(b[FARM + i * 2], null, a, F(FARM, RIG.handY + 0.06), 0.13, 0.066 * g + 0.01, 0.066 * g + 0.01, 0.1); this.band(b[PELVIS], null, a, 0.03, 0.15, 0.135 * g + 0.01, 0.135 * g + 0.01, i ? 0.14 : -0.14); }
      if (w.bits & 4) { const r = 0.072 * g + 0.01; this.band(b[SHIN], b[SHIN + 2], a, F(SHIN, TIP + 0.12), 0.19, r, r, 0.08); this.band(b[THIGH], b[THIGH + 2], a, F(THIGH, KNEE_Y + 0.06), 0.18, r * 1.08, r * 1.08, -0.1); if (c) { this.band(b[SHIN], b[SHIN + 2], a, F(SHIN, KNEE_Y - 0.15), 0.20, r * 1.05, r * 1.1, -0.14); this.band(b[THIGH], b[THIGH + 2], a, F(THIGH, KNEE_Y + 0.25), 0.22, r * 1.2, r * 1.2, 0.12); } }
    }
    const B = this.bands; B.count = this.n; if (B.visible = this.n > 0) B.instanceMatrix.needsUpdate = true;
  }
  // ---- плями: виростають миттю, довго висять, наприкінці стискаються
  splat(p, n, s, T) { const i = this.si; this.si = (i + 1) % NS; _q.setFromUnitVectors(_z.set(0, 0, 1), _a.set(n[0], n[1], n[2])); _q.multiply(_r.setFromAxisAngle(_z, Math.random() * 6.28)); this.S[i] = { p: [p[0] + n[0] * 0.012, p[1] + n[1] * 0.012, p[2] + n[2] * 0.012], q: _q.clone(), s, t: 0, T }; this.still = false; }
  splats(dt) { if (this.still) return; let live = 0; const M = this.spots; for (let i = 0; i < this.S.length; i++) { const s = this.S[i]; s.t += dt; if (s.t < s.T) live++; const k = s.s * smooth(-0.03, 0.10, s.t) * (1 - smooth(s.T - 1.2, s.T, s.t)); M.setMatrixAt(i, _m.compose(_a.set(...s.p), s.q, _s.set(k, k, 1))); } M.count = this.S.length; M.visible = live > 0; M.instanceMatrix.needsUpdate = true; if (!live) this.still = true; }
  cuff(h, a, on) { const C = this.cuffs; C.visible = on; if (!on) return; C.count = 2; for (let i = 0; i < 2; i++) { lerpBody(h.b[FARM + i * 2], a, _a, _q); _a.add(_b.set(0, RIG.handY + 0.075 - PARTS[FARM][1][1], 0).applyQuaternion(_q)); C.setMatrixAt(i, _m.compose(_a, _q, _s.set(1, 1, 1))); } C.instanceMatrix.needsUpdate = true; }
  point(p, dt) { const M = this.mark; this.mk = clamp(this.mk + (p ? dt : -dt) * 9, 0, 1); M.visible = this.mk > 0; if (p) M.position.set(p[0], p[1] + 0.12, p[2]); const s = 0.052 * (2 - this.mk); M.scale.set(s, s, 1); M.material.opacity = this.mk; }
}
