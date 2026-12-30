// @ спрощений водій здалеку
import { V, Q, set3, set4, add, sub, cross, hyp, norm, clamp, lerp, qmul, qconj, qrot, qirot, qbasis } from '../../core/math.js';
import { Joint } from '../../physics/Joint.js';
import { PELVIS, CHEST, THIGH, SHIN, NB, HIP_Y, HIP_X, L_TH, L_SH, LEG } from '../rig.js';
import { Human } from '../Human.js';
import { _pa } from '../gaitClip.js';
import { TRAF } from '../../level/traffic.js';

Object.assign(Human.prototype, {
  rideKin() { // регдол → запис: поза відносно машини завмирає, педалі крутить формула
    const R = this.rd, v = R.v, b = v.b, w = this.w, L = new Float64Array(84), D = this.npc.drv; this.release(); for (let i = 0; i < NB; i++) { const q = this.b[i], p = qirot(b.q, sub(q.p, b.p)), o = i * 7; L[o] = p[0]; L[o + 1] = p[1]; L[o + 2] = p[2]; const r = qmul(qconj(b.q), q.q); L[o + 3] = r[0]; L[o + 4] = r[1]; L[o + 5] = r[2]; L[o + 6] = r[3]; } for (const j of [R.j, R.c, R.h[0], R.h[1]]) if (j) w.removeJoint(j); R.j = R.c = R.h[0] = R.h[1] = null; R.gf = 0; v.foot = 0;
    this.kin = { v, L, gy: b.p[1] - v.T.y, w: 0, ph: 0, vx: b.v[0], vz: b.v[2], e: 0, from: null, n: Math.random() * 12 | 0, shown: true, avoid: 0, pr: 0.17 }; v.ghostOn(D, TRAF[v.kind].side);
  },
  ridePose(O) {
    const k = this.kin, v = k.v, B = v.b, L = k.L; for (let i = 0; i < NB; i++) { const o = i * 7, p = v.at(V(L[o], L[o + 1], L[o + 2])), x = p[0], y = p[1], z = p[2], q = qmul(B.q, Q(L[o + 3], L[o + 4], L[o + 5], L[o + 6])); O[o] = x; O[o + 1] = y; O[o + 2] = z; O[o + 3] = q[0]; O[o + 4] = q[1]; O[o + 5] = q[2]; O[o + 6] = q[3]; }
    if (v.kind === 'bike') for (let i = 0; i < 2; i++) { const s = i ? -1 : 1, h = add(V(L[0], L[1], L[2]), qrot(Q(L[3], L[4], L[5], L[6]), V(s * HIP_X, HIP_Y - 0.97, 0))).slice(), t = v.pedal(i).slice(), d = Math.min(LEG - 0.004, hyp(t[1] - h[1], t[2] - h[2])), a = Math.atan2(t[2] - h[2], h[1] - t[1]) + Math.acos(clamp((L_TH * L_TH + d * d - L_SH * L_SH) / (2 * L_TH * d), -1, 1)), n = [lerp(h[0], t[0], 0.5), h[1] - Math.cos(a) * L_TH, h[2] + Math.sin(a) * L_TH]; for (const [j, A, E] of [[THIGH, h, n], [SHIN, n, t]]) { const o = (j + i * 2) * 7, y = norm(V(A[0] - E[0], A[1] - E[1], A[2] - E[2])).slice(), x = norm(V(1 - y[0] * y[0], -y[0] * y[1], -y[0] * y[2])).slice(), q = qmul(B.q, qbasis(x, y, cross(x, y).slice())).slice(), p = v.at(V((A[0] + E[0]) / 2, (A[1] + E[1]) / 2, (A[2] + E[2]) / 2)); O[o] = p[0]; O[o + 1] = p[1]; O[o + 2] = p[2]; O[o + 3] = q[0]; O[o + 4] = q[1]; O[o + 5] = q[2]; O[o + 6] = q[3]; } }
  },
  rideStep(dt, w) { const k = this.kin, v = k.v, b = v.b, R = this.rd, p = v.at(V(R.p[0], R.p[1] + 0.22, R.p[2])); set3(this.com, p); set3(this.vel, b.v); k.vx = b.v[0]; k.vz = b.v[2]; k.gy = this.gy = b.p[1] - v.T.y; this.yaw = v.yaw; this.t += dt; R.t += dt; if (w.lazy || !this.shown) k.shown = false; else this.posed(); },
  rideBody() { // запис → регдол на тому самому сидінні
    const k = this.kin, R = this.rd, v = k.v, b = v.b, w = this.w; this.ridePose(_pa); this.kin = null; v.solid(); for (let i = 0; i < NB; i++) { const q = this.b[i], o = i * 7; q.place(V(_pa[o], _pa[o + 1], _pa[o + 2]), Q(_pa[o + 3], _pa[o + 4], _pa[o + 5], _pa[o + 6])); set3(q.v, b.velAt(q.p)); set3(q.w, b.w); q.f.fill(0); q.t.fill(0); q.asleep = false; q.still = 0; q.touch = q.tipT = 9; }
    for (const j of this.j) { j.mi.fill(0); j.pi.fill(0); for (const r of j.rows) r.acc = 0; set4(j.prev, qmul(qconj(j.A.q), j.B.q)); set4(j.tq, j.prev); } const [jb, jc] = this.saddle(v, R.p); R.j = jb; R.c = jc; this.measure(); set3(this.pvel, this.vel); this.b.forEach((q, i) => set3(this.pv[i], q.v)); this.vt[0] = b.v[0]; this.vt[1] = b.v[2]; this.calm = 1; this.stun = this.react = 0; this.jolt = 0; this.modeT = 0; const i = w.far.indexOf(this); if (i >= 0) w.far.splice(i, 1); if (!w.humans.includes(this)) w.humans.push(this); if (w.sim) w.sim.dirty = true;
  },
  saddle(v, la) { const w = this.w; return [w.addJoint(new Joint(v.b, this.b[PELVIS], { type: 'ball', cone: 9, coneC: [0, 1, 0], la: la.slice(), lb: [0, 0, 0], fmax: 2600 })), w.addJoint(new Joint(v.b, this.b[CHEST], { type: 'motor' }))]; },
});
