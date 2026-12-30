// @ малювання сил
import * as THREE from 'three';
import { V, add, sub, mul, mad, cross, norm, qrot } from '../core/math.js';
import { CAP } from '../physics/Shape.js';
import { THIGH } from '../human/rig.js';
import { $ } from './dom.js';
import { scene, sim, humans, me } from './stage.js';

// ---- відлагоджувальні лінії: капсули, центр мас, capture point, сили опори
const LN = 6000, lp = new Float32Array(LN * 6), lc = new Float32Array(LN * 6), lg = new THREE.BufferGeometry();
lg.setAttribute('position', new THREE.BufferAttribute(lp, 3).setUsage(THREE.DynamicDrawUsage));
lg.setAttribute('color', new THREE.BufferAttribute(lc, 3).setUsage(THREE.DynamicDrawUsage));
export const forceLines = new THREE.LineSegments(lg, new THREE.LineBasicMaterial({ vertexColors: true, depthTest: false, transparent: true, toneMapped: false }));
forceLines.frustumCulled = false;
forceLines.renderOrder = 8;
forceLines.visible = false;
scene.add(forceLines);
let ln = 0;
const line = (a, b, c) => { if (ln >= LN) return; const o = ln++ * 6; for (let i = 0; i < 3; i++) { lp[o + i] = a[i]; lp[o + 3 + i] = b[i]; lc[o + i] = lc[o + 3 + i] = c[i]; } }, circ = (p, u, v, r, c, n = 14) => { let q = mad(p, u, r); for (let i = 1; i <= n; i++) { const a = i / n * 6.2832, k = mad(mad(p, u, Math.cos(a) * r), v, Math.sin(a) * r); line(q, k, c); q = k; } };
const CW = [0.75, 0.8, 0.8], CR = [1, 0.25, 0.12], CT = [0.1, 0.85, 0.9], CY = [1, 0.75, 0.1], X_ = [1, 0, 0], Y_ = [0, 1, 0], Z_ = [0, 0, 1];
export function drawDebug() {
  ln = 0; sim.shapes(); for (const h of humans) {
    if (h.off || h.fz) continue; const kin = !!h.kin || !!h.far; if (h.kin) h.shapesNow();
    const w = h === me; for (const b of h.b) for (const s of b.shapes) { if (s.type === CAP) { const d = norm(sub(s.b, s.a)), u = Math.abs(d[1]) < 0.9 ? norm(cross(d, Y_)) : norm(cross(d, X_)), v = cross(d, u); circ(s.a, u, v, s.r, CW, 10); circ(s.b, u, v, s.r, CW, 10); for (let i = 0; i < 4; i++) { const a = i * 1.5708, o = add(mul(u, Math.cos(a) * s.r), mul(v, Math.sin(a) * s.r)); line(add(s.a, o), add(s.b, o), CW); } } else if (!s.foot) { circ(s.a, X_, Y_, s.r, CW, 18); circ(s.a, Z_, Y_, s.r, CW, 18); circ(s.a, X_, Z_, s.r, CW, 18); } }
    const c = h.com, g = [c[0], h.gy + 0.02, c[2]]; circ(c, X_, Y_, 0.05, CY); circ(c, Z_, Y_, 0.05, CY); line(c, g, CY); if (kin) continue; if ((h.state === 'stand' || h.state === 'getup') && h.grf && h.grf[1] > 1) { for (const f of h.feet) if (f.F && f.F[1] > 20) { const p = h.sole(f); line(p, mad(p, f.F, 1 / 1400), CY); } for (let i = 0; i < h.sn; i++) { const q = h.sup_[i]; if (q.b.part < THIGH && q.f[1] > 20) line(q.at, mad(q.at, q.f, 1 / 1400), CY); } } for (const j of h.hold) if (j) circ(add(j.A.p, qrot(j.A.q, j.la)), X_, Y_, 0.06, CR); if (h.state !== 'stand') continue; line(c, mad(c, h.vel, 0.3), CT); const I = [h.icp[0], h.gy + 0.02, h.icp[2]]; circ(I, X_, Z_, 0.07, CR); line(mad(I, X_, -0.12), mad(I, X_, 0.12), CR); line(mad(I, Z_, -0.12), mad(I, Z_, 0.12), CR); line(g, I, CR);
    for (const f of h.feet) { if (f.swing) circ([f.to[0], f.to[1] + 0.015, f.to[2]], X_, Z_, 0.09, CT); else { circ([f.plant[0], f.plant[1] + 0.015, f.plant[2]], X_, Z_, 0.07, CY); } } if (!w) continue;
    if (!h.feet[0].swing && !h.feet[1].swing) line(add(h.feet[0].plant, V(0, 0.015, 0)), add(h.feet[1].plant, V(0, 0.015, 0)), CY);
  } lg.setDrawRange(0, ln * 2); lg.attributes.position.needsUpdate = lg.attributes.color.needsUpdate = true;
}

// ---- вид зверху: де опора, де центр мас, де capture point
const pc = $('plot'), px = pc.getContext('2d');
export function plot() {
  const w = pc.width = pc.clientWidth * 2, h = pc.height = pc.clientHeight * 2, k = h / 1.9, c = me.com, f = me.fwd, l = me.left, P = p => { const x = p[0] - c[0], z = p[2] - c[2]; return [w / 2 - (x * l[0] + z * l[2]) * k, h * 0.54 - (x * f[0] + z * f[2]) * k]; }; px.lineWidth = 2; px.strokeStyle = 'rgba(27,42,48,.16)'; for (const r of [0.3, 0.6, 0.9]) { px.beginPath(); px.arc(w / 2, h * 0.54, r * k, 0, 7); px.stroke(); }
  const [a, b] = me.feet.map(q => P(q.swing ? q.to : q.plant)); px.strokeStyle = '#b57d0c'; px.lineWidth = 5; if (!me.feet[0].swing && !me.feet[1].swing) { px.beginPath(); px.moveTo(...a); px.lineTo(...b); px.stroke(); } [a, b].forEach((p, i) => { px.beginPath(); px.arc(p[0], p[1], 13, 0, 7); px.fillStyle = '#e0a126'; me.feet[i].swing ? (px.lineWidth = 4, px.stroke()) : px.fill(); }); const I = P(me.icp); px.strokeStyle = '#c8412d'; px.lineWidth = 5; px.beginPath(); px.moveTo(w / 2, h * 0.54); px.lineTo(...I); px.moveTo(I[0] - 14, I[1]); px.lineTo(I[0] + 14, I[1]); px.moveTo(I[0], I[1] - 14); px.lineTo(I[0], I[1] + 14); px.stroke(); px.fillStyle = '#1b2a30'; px.beginPath(); px.arc(w / 2, h * 0.54, 9, 0, 7); px.fill();
}
