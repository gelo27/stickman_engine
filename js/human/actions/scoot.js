// @ відповзає від нападника
import { V, set3, add, mul, hyp, norm, mix3, clamp, lerp, smooth, wrapPi, damp, qmul, qrot, qX, qY } from '../../core/math.js';
import { PELVIS, ABD, CHEST, HEAD, HIP_Y, SHO_Y, HIP_X, SHO_X, TIP, L_TH, L_SH, J_SP1, J_SP2, J_NECK, J_HIP, J_KNE, GRD } from '../rig.js';
import { Human } from '../Human.js';
import { SCOOT } from '../config.js';
import { waterAt } from '../../level/water.js';

Object.assign(Human.prototype, {
  scootMind(dt) { // чи є від кого відповзати просто зараз
    const p = this.dread, N = this.nm; if (!p || !SCOOT.on || this.player || this.stun > 0 || this.ko > 0 || N.dead || N.busy || N.zap || N.fire || this.held || this.lugBy) { this.sc = null; return false; }
    let S = this.sc; const x = p[0] - this.com[0], z = p[2] - this.com[2], d = hyp(x, z); if (!S) { if (this.st < 0.2 || this.scT > 0 || d > SCOOT.far - 0.8 + (this.lame ? 3.5 : 0) || p[1] < -20 || this.onTruck()) return false; const cf = qrot(this.b[CHEST].q, V(0, 0, 1)), hurt = clamp(Math.max(this.pain, 1.15 * (1 - (N.health ?? 1)), 0.7 * Math.max(this.limp[0], this.limp[1])), 0, 1);
      S = this.sc = { t: 0, back: cf[1] > -0.25 || !!this.gun, T: lerp(SCOOT.T[0], SCOOT.T[1], hurt) * (0.8 + 0.4 * Math.random()), A: [0, 0, 0], rt: 0, open: 1, ph: Math.random(), arm: Math.random() < 0.5 ? 0 : 1, f: [null, null], h: [null, null], yaw: 0, y: 0 }; const P = this.b[PELVIS].p, C = this.b[CHEST].p; S.yaw = S.back ? Math.atan2(P[0] - C[0], P[2] - C[2]) : Math.atan2(C[0] - P[0], C[2] - P[2]); this.release(); }
    S.t += dt; if (S.t > S.T * (this.lame ? 1.8 : 1) || d > SCOOT.far + (this.lame ? 4 : 0) || p[1] < -20 || (S.open < 0.1 && S.t > 1.2)) { this.sc = null; this.scT = this.lame ? 1.6 : 3.5; this.st = Math.max(this.st, 0.6); return false; } return true;
  },
  scoot(dt) {
    const S = this.sc, p = this.dread, P = this.b[PELVIS], C = this.b[CHEST], w = this.w, m = this.mass, c = this.com, out = this.ik || (this.ik = {}); const x = p[0] - c[0], z = p[2] - c[2], d = hyp(x, z) || 1, g = w.groundAt(c[0], c[2], c[1], GRD), gy = g.y; this.gy = gy; this.tz = -1;
    // куди: геть від нього, а якщо там стіна чи край — убік
    if ((S.rt -= dt) <= 0) { S.rt = 0.2; let b = -9; const o = V(c[0], gy + 0.3, c[2]).slice(); for (const a of [0, 0.5, -0.5, 1.0, -1.0, 1.5, -1.5]) { const X = (-x * Math.cos(a) - z * Math.sin(a)) / d, Z = (-z * Math.cos(a) + x * Math.sin(a)) / d, r = w.ray(o, [X, 0, Z], 1.6, { skip: this }), q = w.groundAt(c[0] + X * 0.9, c[2] + Z * 0.9, gy + 0.5, GRD).y; let s = Math.min(1.6, r ? r.t : 1.6) - 0.5 * Math.abs(a) + 0.4 * (X * S.A[0] + Z * S.A[2]); if (Math.abs(q - gy) > 0.35 || waterAt(c[0] + X * 0.9, c[2] + Z * 0.9) > gy - 0.1) s -= 1.5; if (s > b) { b = s; S.B = [X, 0, Z]; S.open = r ? clamp((r.t - 0.55) / 0.5, 0, 1) : 1; if (Math.abs(q - gy) > 0.35) S.open = 0; } } }
    const k = damp(6, dt), e = smooth(0, 0.35, S.t); S.A[0] += (S.B[0] - S.A[0]) * k; S.A[2] += (S.B[2] - S.A[2]) * k; const A = S.A, back = S.back, v = this.vel; S.ph += dt * (back ? 1.35 : 1.5) * (S.open > 0.1 ? 1 : 0.2); const beat = 0.35 + 0.65 * Math.max(0, Math.sin(S.ph * 6.283 * 2)) * 1.4; // відштовхується поштовхами
    const face = back ? Math.atan2(x, z) : Math.atan2(A[0], A[2]), dy = wrapPi(face - S.yaw); S.yaw = wrapPi(S.yaw + clamp(dy * 5, -4.5, 4.5) * dt); const on = smooth(1.9, 0.7, Math.abs(dy)) * e, fw = V(Math.sin(S.yaw), 0, Math.cos(S.yaw)).slice(), lf = V(Math.cos(S.yaw), 0, -Math.sin(S.yaw)).slice(); this.yaw = S.yaw; this.measure();
    const sp = (back ? SCOOT.v : SCOOT.vb) * beat * S.open * on, va = v[0] * A[0] + v[2] * A[2], f = clamp((sp - va) * 15, -5, 11) * e, vl = -(v[0] * A[2] - v[2] * A[0]) * 5;
    for (const i of [PELVIS, ABD, CHEST]) { const b = this.b[i]; b.gdrag = 0; b.force([(A[0] * f + clamp(vl, -3, 3) * A[2]) * m / 3, 0, (A[2] * f - clamp(vl, -3, 3) * A[0]) * m / 3]); }
    // лікоть і долоня тримають груди над землею
    const ch = back ? SCOOT.lift + 0.02 * Math.sin(S.ph * 12.57) : 0.30, up = clamp((gy + ch - C.p[1]) * 90 - C.v[1] * 14 + 4.5, 0, back ? 7.5 : 9) * e; C.force([0, up * m * 0.55, 0]); P.force([0, clamp((gy + (back ? 0.12 + 0.05 * Math.min(1, beat) * S.open : 0.13) - P.p[1]) * 60 - P.v[1] * 8 + 4, back ? 0 : -4, 8) * m * 0.4 * e, 0]);
    const tilt = back ? -0.92 : 1.42, bend = back ? -0.62 : 1.08, sw = Math.sin(S.ph * 6.283) * 0.12; this.rootSet(this.root, qmul(qY(S.yaw + sw), qX(tilt)).slice(), 300 * e, 40, 85 * e); this.rootSet(this.rootC, qmul(qY(S.yaw - sw), qX(bend)).slice(), 300 * e, 40, 80 * e);
    this.set(J_SP1, qmul(qX(back ? 0.16 : -0.1), qY(-sw)), 0.6); this.set(J_SP2, qmul(qX(back ? 0.16 : -0.12), qY(-sw)), 0.6); this.look = back || S.t % 2.2 < 0.9 ? [p[0], p[1] + 0.45, p[2]] : null; if (back) this.head(dt, 1.1); else this.set(J_NECK, qmul(qY(clamp(wrapPi(Math.atan2(x, z) - S.yaw), -1, 1) * (this.look ? 0.8 : 0)), qX(-0.55)), 0.9);
    // ноги: п'ята впирається в землю й лишається на місці, тіло від неї від'їжджає; далі — новий упор
    for (let i = 0; i < 2; i++) {
      const s = i ? -1 : 1, hip = add(P.p, qrot(P.q, V(s * HIP_X, HIP_Y - 0.97, 0))).slice(); let F = S.f[i]; if (!F) { const q = this.sole(this.feet[i]); F = S.f[i] = { p: [q[0], gy, q[2]], a: [q[0], gy, q[2]], u: 1 }; }
      const fx = F.p[0] - hip[0], fz = F.p[2] - hip[2], fd = fx * fw[0] + fz * fw[2], fs = (fx * lf[0] + fz * lf[2]) * s, other = S.f[1 - i], lo = back ? 0.34 : -0.76, hi = back ? 0.76 : -0.44; if (F.u >= 1 && (!other || other.u >= 0.75) && (back ? fd > hi - 0.04 || fd < 0.15 : fd < lo + 0.03 || fd > -0.36) || Math.abs(fs - 0.1) > 0.3 && F.u >= 1) { F.u = 0; set3(F.a, F.p); }
      if (F.u < 1) { F.u = Math.min(1, F.u + dt / 0.24); const r = back ? lo : hi, X = hip[0] + fw[0] * r + lf[0] * s * 0.10 + v[0] * 0.05, Z = hip[2] + fw[2] * r + lf[2] * s * 0.10 + v[2] * 0.05, q = smooth(0, 1, F.u); F.p[0] = lerp(F.a[0], X, q); F.p[2] = lerp(F.a[2], Z, q); F.p[1] = gy + 0.12 * Math.sin(Math.PI * F.u); }
      else { const q = sp * 0.75 * dt; F.p[0] -= A[0] * q; F.p[2] -= A[2] * q; } // відштовхується: ціль стопи їде назад, нога розгинається
      const t = V(F.p[0], F.p[1] + TIP, F.p[2]).slice(); this.limb(P, V(s * HIP_X, HIP_Y - 0.97, 0), t, L_TH, L_SH, back ? norm(V(fw[0] * 0.3 + lf[0] * s * 0.35, 1, fw[2] * 0.3 + lf[2] * s * 0.35)) : norm(V(lf[0] * s + fw[0] * 0.5, 0.05, lf[2] * s + fw[2] * 0.5)), 1, out); this.set(J_HIP + i * 2, out.q, back ? 0.9 : 0.6, 1); this.set(J_KNE + i * 2, qX(out.a), back ? 0.9 : 0.6, 1);
    }
    this.tone = 0.7; this.flush(dt, this.tone * lerp(0.5, 1, e)); this.sub = back ? (this.gun && this.aim ? 'відповзає, відстрілюється' : d < SCOOT.shield ? 'відповзає, затуляючись' : 'відповзає') : 'повзе геть';
  },
  scootArms(dt, used, C) {
    const S = this.sc, p = this.dread; if (!S || !p) return; const gy = this.gy, H = this.b[HEAD], fw = V(Math.sin(S.yaw), 0, Math.cos(S.yaw)).slice(), lf = V(Math.cos(S.yaw), 0, -Math.sin(S.yaw)).slice(), x = p[0] - H.p[0], z = p[2] - H.p[2], d = hyp(x, z) || 1, w = smooth(SCOOT.shield, SCOOT.shield - 0.9, d) * smooth(0.1, 0.4, S.t);
    for (let i = 0; i < 2; i++) {
      if (this.armOff[i] > 0.4 || this.gun && i === this.gh && this.aim && this.aim.at) continue; const s = i ? -1 : 1, sh = add(C.p, qrot(C.q, V(s * SHO_X, SHO_Y - 1.33, 0))).slice(), shield = S.back && !this.gun && i === S.arm && this.armOff[1 - i] < 0.4 ? w : 0;
      // упор: долоня лежить на землі, поки тіло проїжджає повз неї
      let G = S.h[i]; const rx = S.back ? -0.20 : 0.34, X = sh[0] + fw[0] * rx + lf[0] * s * 0.2, Z = sh[2] + fw[2] * rx + lf[2] * s * 0.2; if (!G) G = S.h[i] = { p: [X, gy, Z], a: [X, gy, Z], u: 1 }; const gx = G.p[0] - sh[0], gz = G.p[2] - sh[2], gd = gx * fw[0] + gz * fw[2], oth = S.h[1 - i]; if (G.u >= 1 && ((S.back ? gd > 0.22 : gd < 0.05) || hyp(gx, gz) > 0.52) && (!oth || oth.u >= 0.7 || shield > 0.5)) { G.u = 0; set3(G.a, G.p); }
      if (G.u < 1) { G.u = Math.min(1, G.u + dt / 0.22); const q = smooth(0, 1, G.u); G.p[0] = lerp(G.a[0], X, q); G.p[2] = lerp(G.a[2], Z, q); G.p[1] = gy + 0.09 * Math.sin(Math.PI * G.u); }
      const t = V(G.p[0], G.p[1] + 0.045, G.p[2]).slice(); let k = 1.2; if (shield > 0) { const n = V(x / d, 0.12, z / d), u = Math.sin(this.t * 7 + this.noise) * 0.02; set3(t, mix3(t, add(H.p, add(mul(n, 0.27), add(mul(lf, s * 0.03 + u), V(0, 0.05 + u, 0)))), shield)); k = 1.5; }
      this.armTo(i, t, smooth(0, 0.25, S.t), k, S.back ? norm(add(mul(lf, s * 0.7), add(mul(fw, shield > 0.5 ? 0.3 : -0.7), V(0, shield > 0.5 ? -0.6 : 0.1, 0)))).slice() : norm(add(mul(lf, s), V(0, 0.3, 0))).slice()); used[i] = 1;
    }
  },
});
