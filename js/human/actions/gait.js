// @ перехід між фізикою та записом ходи
import { V, Q, set3, set4, mul, hyp, clamp, wrapPi, damp, qmul, qconj, qrot, qlog } from '../../core/math.js';
import { THIGH, SHIN, NB } from '../rig.js';
import { Human } from '../Human.js';
import { DT } from '../../sim/Sim.js';
import { CLIP, gaitW, strideOf, _pa, _pb, kinPose, kinFrom } from '../gaitClip.js';

Object.assign(Human.prototype, {
  kinBody(k, x, z, yaw, ph, O, still) { // поза із запису; з телефоном — руки й голова поверх неї
    const P = this.ph; if (P === null || !(P.k > 0 || P.hw > 0 || P.gs !== '' || P.w[0] > 0 || P.w[1] > 0)) { kinPose(k, x, z, yaw, ph, O); return; } const F = k.from; k.from = null; kinPose(k, x, z, yaw, ph, O); const y = this.yaw, dt = still ? 0 : Math.min(0.1, this.t - P.kt); P.kt = this.t; this.yaw = yaw; this.phoneKin(O, dt > 0 ? dt : 0); this.yaw = y; if (F) { k.from = F; kinFrom(k, x, z, yaw, O); }
  },
  toKin() { // фізика → запис ходи: перші 0,35 с поза плавно перетікає
    const k = this.kin = { gy: this.gy, w: gaitW(hyp(this.vel[0], this.vel[2])), ph: 0, vx: this.vel[0], vz: this.vel[2], e: 0, from: new Float64Array(84), n: Math.random() * 12 | 0, shown: true, avoid: 0 }, x = this.com[0], z = this.com[2], s = Math.sin(this.yaw), c = Math.cos(this.yaw), qs = Math.sin(-this.yaw / 2), qc = Math.cos(this.yaw / 2);
    this.release(); this.b.forEach((b, i) => { const o = i * 7, a = b.p[0] - x, d = b.p[2] - z, q = b.q; k.from[o] = a * c - d * s; k.from[o + 1] = b.p[1] - k.gy; k.from[o + 2] = d * c + a * s; k.from[o + 3] = qc * q[0] + qs * q[2]; k.from[o + 4] = qc * q[1] + qs * q[3]; k.from[o + 5] = qc * q[2] - qs * q[0]; k.from[o + 6] = qc * q[3] - qs * q[1]; });
    let best = 1e9; const WK_ = k.w > 1.5 ? CLIP.run : CLIP.walk; if (k.w > 0.2) for (let i = 0; i < CLIP.NF; i++) { let d = 0; for (const p of [SHIN, SHIN + 2, THIGH, THIGH + 2]) for (let j = 0; j < 3; j++) d += (WK_[i * 84 + p * 7 + j] - k.from[p * 7 + j]) ** 2; if (d < best) { best = d; k.ph = i / CLIP.NF; } }
    for (const b of this.b) { b.f.fill(0); b.t.fill(0); b.v.fill(0); b.w.fill(0); } this.sleep(true); this.modeT = 0; this.sub = '';
  },
  toBody() { if (this.kin.v) { this.rideBody(); return; } // запис → фізика: поза й швидкості кожного тіла беруться із самого запису, тож ривка немає
    const k = this.kin; if (!k) return; this.kin = null; const dt = DT, x = this.com[0], z = this.com[2], v = hyp(k.vx, k.vz); this.kinBody(k, x, z, this.yaw, k.ph, _pa, true); this.kinBody(k, x - k.vx * dt, z - k.vz * dt, this.yaw - (k.yv || 0) * dt, k.ph - v * dt / strideOf(k.w), _pb, true);
    this.b.forEach((b, i) => { const o = i * 7; b.place(V(_pa[o], _pa[o + 1] + 0.004, _pa[o + 2]), Q(_pa[o + 3], _pa[o + 4], _pa[o + 5], _pa[o + 6])); for (let j = 0; j < 3; j++) b.v[j] = (_pa[o + j] - _pb[o + j]) / dt; set3(b.w, mul(qlog(qmul(b.q, qconj(Q(_pb[o + 3], _pb[o + 4], _pb[o + 5], _pb[o + 6])))), 1 / dt)); b.f.fill(0); b.t.fill(0); b.asleep = false; b.still = 0; b.touch = b.tipT = 9; });
    for (const j of this.j) { const A = j.A, B = j.B, a = qrot(A.q, j.la), b = qrot(B.q, j.lb); for (let i = 0; i < 3; i++) B.p[i] = A.p[i] + a[i] - b[i]; } // суглоби сходяться точно
    for (const j of this.j) { j.mi.fill(0); j.pi.fill(0); for (const r of j.rows) r.acc = 0; set4(j.prev, qmul(qconj(j.A.q), j.B.q)); set4(j.tq, j.prev); }
    this.measure(); set3(this.pvel, this.vel); this.b.forEach((b, i) => set3(this.pv[i], b.v)); this.vp && set3(this.vp, this.vel); this.vr && (this.vr[0] = k.vx, this.vr[1] = k.vz); this.vt[0] = k.vx; this.vt[1] = k.vz; this.state = 'stand'; this.sub = ''; this.st = 0; this.bst = ''; this.bdt = this.bk = 0; this.calm = 1; this.stun = this.react = 0; this.jolt = 0; this.gy = k.gy; this.noSup = this.airT = this.jumpT = 0; this.gath = null; this.yawV = 0; this.modeT = 0;
    const sw = k.w > 0.35 ? (k.w > 1.5 ? CLIP.rw : CLIP.sw)[Math.floor((k.ph - Math.floor(k.ph)) * CLIP.NF) % CLIP.NF] : 0; for (const f of this.feet) { const p = this.sole(f); f.swing = false; f.yaw = this.yaw; f.goal = null; f.since = 0.3; f.gb = this.w.ground; set3(f.plant, V(p[0], k.gy, p[2])); set3(f.pos, f.plant); if (!(sw >> f.i & 1)) { f.b.tipT = f.b.touch = 0; this.last = 1 - f.i; } } if (sw) this.last = sw === 1 ? 1 : 0;
    const w = this.w, i = w.far.indexOf(this); if (i >= 0) w.far.splice(i, 1); if (!w.humans.includes(this)) w.humans.push(this); if (w.sim) w.sim.dirty = true;
  },
  kinStep(dt, w) { // раз на тік: рух, а поза — лише якщо людину видно
    if (this.kin.v) { this.rideStep(dt, w); return; }
    const k = this.kin, l = hyp(this.want[0], this.want[1]), mx = CLIP.rv * 1.08, m = l > mx ? mx / l : 1, ax = this.want[0] * m - k.vx, az = this.want[1] * m - k.vz, a = hyp(ax, az), am = l > 2 ? 5 : 2.6, q = a > am * dt ? am * dt / a : 1; k.vx += ax * q; k.vz += az * q; const v = hyp(k.vx, k.vz), y0 = this.yaw;
    if (k.pu > 0) k.pu -= dt; const ty = v > 0.25 && !(k.pu > 0) ? Math.atan2(k.vx, k.vz) : this.face ?? null; this.yaw = ty === null ? this.yaw : wrapPi(this.yaw + clamp(wrapPi(ty - this.yaw) * 6, -3.2, 3.2) * dt); k.yv = wrapPi(this.yaw - y0) / dt; this.com[0] += k.vx * dt; this.com[2] += k.vz * dt; this.vel[0] = k.vx; this.vel[1] = 0; this.vel[2] = k.vz; this.t += dt;
    k.ph += (k.pu > 0 && k.vx * Math.sin(this.yaw) + k.vz * Math.cos(this.yaw) < 0 ? -v : v) * dt / strideOf(k.w); k.w += (gaitW(v) - k.w) * damp(7, dt); if (k.from && (k.e += dt / 0.35) >= 1) k.from = null; this.com[1] = k.gy + 0.97; this.steps = this.steps | 0;
    if (w.lazy || !this.shown) k.shown = false; else this.posed();
  },
  posed() { // тіла стають туди, де людина є саме зараз; хто щойно ввійшов у кадр, не тягнеться зі старого місця
    const k = this.kin, n = !k.shown; if (k.v) this.ridePose(_pa); else this.kinBody(k, this.com[0], this.com[2], this.yaw, k.ph, _pa); for (let i = 0; i < NB; i++) { const b = this.b[i], o = i * 7; if (!n) { set3(b.p0, b.p); set4(b.q0, b.q); } b.p[0] = _pa[o]; b.p[1] = _pa[o + 1]; b.p[2] = _pa[o + 2]; b.q[0] = _pa[o + 3]; b.q[1] = _pa[o + 4]; b.q[2] = _pa[o + 5]; b.q[3] = _pa[o + 6]; if (n) { set3(b.p0, b.p); set4(b.q0, b.q); } } k.shown = true; this.shp = -1;
  },
  shapesNow() { if (this.shp === this.w.time) return; this.shp = this.w.time; if (this.kin && !this.kin.shown) { if (this.kin.v) this.ridePose(_pa); else this.kinBody(this.kin, this.com[0], this.com[2], this.yaw, this.kin.ph, _pa); for (let i = 0; i < NB; i++) { const b = this.b[i], o = i * 7; for (let j = 0; j < 3; j++) b.p[j] = _pa[o + j]; for (let j = 0; j < 4; j++) b.q[j] = _pa[o + 3 + j]; } } for (const b of this.b) for (const s of b.shapes) s.update(); },
});
