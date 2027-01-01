// @ заплутаний павутиною: прив'язані руки, спутані ноги, кокон, приліплений до стіни
import { V, Q, Z4, set4, add, len, lerp, smooth, damp, qmul, qrot, qX, qY, qZ, qnlerp } from '../../core/math.js';
import { Joint } from '../../physics/Joint.js';
import { PELVIS, CHEST, UARM, FARM, THIGH, SHIN, RIG, KNEE_Y, TIP, PARTS, J_SP1, J_SP2, J_NECK, J_HIP, J_KNE, J_SHO, J_ELB } from '../rig.js';
import { Human } from '../Human.js';
import { GRC, WSH } from '../config.js';

// wbn: n — скільки шарів (3 — кокон), t — скільки ще триматиме, arms, legs — що зв'язано, J — самі пута (набирають силу не миттю, тож тіло не смикає), wall — де приліплений
Object.assign(Human.prototype, {
  wrapWeb(part, k = 1) { // ще шар павутини; part — куди влучила. Повертає, скільки тепер шарів
    const S = this.w.sim; if (this.kin && S) S.free(this); const B = this.wbn || (this.wbn = { n: 0, t: 0, arms: [false, false], legs: false, J: [], wall: null, low: 0 }); B.n = Math.min(3, B.n + k); B.t = Math.max(B.t, WSH.T[B.n - 1]);
    if (B.n >= 3) { this.webArm(0); this.webArm(1); this.webLegs(); } else if (part >= THIGH) this.webLegs(); else { const i = part >= UARM ? (part - UARM) >> 1 : B.arms[1] ? 0 : 1; this.webArm(B.arms[i] ? 1 - i : i); if (k > 1) this.webArm(B.arms[0] ? 1 : 0); }
    this.webMark(); return B.n;
  },
  webMark() { const B = this.wbn, S = this.w.sim; if (S) S.emit('wrap', this.id, B ? B.n : 0, B ? (B.arms[0] ? 1 : 0) | (B.arms[1] ? 2 : 0) | (B.legs ? 4 : 0) : 0); }, // екранові: що обмотати
  webTie(A, B, la, lb, f = WSH.F) { const j = new Joint(A, B, { type: 'point', la, lb, fmax: 60 }); j.auto = false; j.life = 1e9; this.w.addJoint(j); this.wbn.J.push({ j, f }); },
  webArm(i) { const B = this.wbn; if (B.arms[i]) return; B.arms[i] = true; const s = i ? -1 : 1; this.drop(i); this.webTie(this.b[PELVIS], this.b[FARM + i * 2], [s * 0.125, 0.05, 0.135], [0, RIG.handY + 0.05 - PARTS[FARM][1][1], 0]); },
  webLegs() { const B = this.wbn; if (B.legs) return; B.legs = true; const a = TIP + 0.09 - PARTS[SHIN][1][1], k = KNEE_Y + 0.05 - PARTS[THIGH][1][1]; this.webTie(this.b[SHIN], this.b[SHIN + 2], [-0.055, a, 0], [0.055, a, 0]); this.webTie(this.b[THIGH], this.b[THIGH + 2], [-0.07, k, 0], [0.07, k, 0]); },
  webWallAt(p, n) { // приліпити спиною до стіни; p — точка на ній
    const B = this.wbn, g = this.w.ground; if (!B || B.wall) return; B.wall = { p: p.slice(), n: n.slice() }; const lo = Math.max(p[1], this.w.groundAt(p[0] + n[0] * 0.3, p[2] + n[2] * 0.3, p[1], GRC).y + 1.42), at = (y, d) => [p[0] + n[0] * d, y, p[2] + n[2] * d]; this.webTie(g, this.b[CHEST], at(lo, 0.17), [0, 0, 0], WSH.F * 2); this.webTie(g, this.b[PELVIS], at(lo - 0.36, 0.17), [0, 0, 0], WSH.F * 1.4);
  },
  unwrap() { const B = this.wbn; if (B === null) return; for (const q of B.J) this.w.removeJoint(q.j); this.wbn = null; this.webMark(); },
  // щодумки. Повертає true, якщо спутані ноги: тоді тіло веде цей файл, а не стояння чи підйом
  webTied(dt) {
    const B = this.wbn; if ((B.t -= dt) <= 0 || this.wet && B.n < 3) { this.unwrap(); this.calm = Math.max(this.calm, 0.5); return false; } for (const q of B.J) q.j.fmax = Math.min(q.f, q.j.fmax + q.f * dt * 2.6); if (!B.legs) return false;
    if (this.state !== 'fall' && this.state !== 'down') { this.knock(); this.release(); this.pu = null; B.low = 0; } if (this.state === 'fall' && !B.wall && !B.arms[0] && !B.arms[1] && this.grounded < 0.12) { this.fall(dt); if (this.state !== 'fall') this.go('down', 'у павутині'); return true; } // ноги спутало на бігу: виставляє руки
    let tc = 9; for (const b of this.b) tc = Math.min(tc, b.touch); const sp = len(this.relV()), on = tc < 0.1; this.gy = this.w.groundAt(this.com[0], this.com[2], this.com[1], GRC).y; if (on) this.grounded += dt; B.low = on && sp < 0.7 ? B.low + dt : 0; if (this.state === 'fall' && B.low > 0.25 && !B.wall) this.go('down', 'у павутині'); else if (this.state === 'down' && sp > 1.8) this.go('fall', 'падіння');
    // борсається поштовхами: згинається й розпрямляється всім тілом, а між ними відпочиває
    const out = this.nm.dead || this.ko > 0 || this.stun > 0, T = this.t + this.noise, e = out ? 0 : smooth(0.05, 0.75, Math.sin(T * 1.15) + 0.35 * Math.sin(T * 0.47 + 2)) * smooth(0, 0.8, this.st), a = Math.sin(T * 7.4) * e, b = Math.sin(T * 4.6 + 1) * e, w = B.wall ? 0.6 : 1, tone = out ? 0.05 : lerp(0.22, 0.75, e); this.tone = tone;
    { const q = qmul(qX(0.10 + 0.34 * a * w), qmul(qZ(0.26 * b), qY(0.18 * a))); this.set(J_SP1, q, 0.9); this.set(J_SP2, q, 0.9); } this.hq = set4(this.hq || Z4(), qnlerp(this.hq || Q(0, 0, 0, 1), qmul(qY(0.5 * b), qX(0.15 - 0.35 * a)), damp(8, dt))); this.set(J_NECK, this.hq, 1);
    for (let i = 0; i < 2; i++) { const s = i ? -1 : 1; this.set(J_HIP + i * 2, qmul(qZ(s * 0.03), qX(-0.22 - 0.55 * Math.max(0, a) * w)), 0.7); this.set(J_KNE + i * 2, qX(0.28 + 0.85 * Math.max(0, a) * w), 0.7); if (B.arms[i]) { this.set(J_SHO + i * 2, qmul(qZ(s * (0.10 + 0.25 * e * Math.abs(b))), qX(-0.15 - 0.3 * b)), 0.7); this.set(J_ELB + i * 2, qX(-0.55 - 0.3 * a), 0.7); } else { const p = this.b[THIGH + i * 2], k = add(p.p, qrot(p.q, V(0, KNEE_Y - PARTS[THIGH][1][1], 0.08))).slice(); this.set(J_SHO + i * 2, qmul(qZ(s * 0.4), qX(-0.7)), 0.6); this.set(J_ELB + i * 2, qX(-0.7), 0.6); if (!out) this.armTo(i, k, 0.8, 0.8); } }
    if (on) for (const i of [0, 1, 2]) this.b[i].gdrag = 0.4; this.flush(dt, tone);
    this.sub = this.nm.dead ? 'мертвий' : this.ko > 0 ? 'непритомний' : B.wall ? 'приліплений до стіни' : B.n >= 3 ? 'у коконі' : 'ноги спутані'; return true;
  },
});
