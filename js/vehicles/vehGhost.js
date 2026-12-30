// @ далека машина без фізики
import { Z3, set3, clamp, wrapPi, damp, qmul, qconj, qY, qlog } from '../core/math.js';
import { Veh } from './Veh.js';
import { TRAF, roadAt } from '../level/traffic.js';

Object.assign(Veh.prototype, {
  ghostOn(D, side) { // далі їде за дорогою, без сил і контактів зі світом
    const b = this.b; this.gh = true; if (!(Math.abs(this.lean) < 1)) this.lean = 0; this.ii0 = b.ii; b.im = 0; b.ii = Z3(); b.updJ(); b.moving = true; b.asleep = false; b.w.fill(0); if (this.mot) this.mot.on = false; const q = roadAt(D.s, side + D.oc); this.ge = [b.p[0] - q[0], b.p[2] - q[1], wrapPi(this.yaw - Math.atan2(q[2], q[3]))]; D.vt = Math.max(0, this.v); for (const w of this.wh) w.il = w.is = 0;
  },
  solid() { if (!this.gh) return; const b = this.b; this.gh = false; b.im = 1 / b.m; b.ii = this.ii0; b.updJ(); b.moving = false; b.asleep = false; b.still = 0; if (this.mot) this.mot.on = true; set3(this.pv, b.v); },
  real() { const h = this.rider; if (this.gh && h && h.kin) h.toBody(); else this.solid(); }, // щось до нього торкнулось: одразу справжня фізика
  ghost(dt) {
    const h = this.rider, N = h && h.npc, D = N && N.drv; if (!D || !h.kin) { this.real(); return; } const T = this.T, b = this.b, K = TRAF[this.kind], e = this.ge; let v = this.v; v += clamp(D.vt - v, -5 * dt, T.acc * 0.5 * dt); this.v = v; D.s += v * dt; D.oc += clamp(D.o - D.oc, -1.2 * dt, 1.2 * dt); const q = roadAt(D.s, K.side + D.oc), k = q[4] / 1.7, d = Math.exp(-1.5 * dt); for (let i = 0; i < 3; i++) e[i] *= d;
    this.lean += (clamp(Math.atan(v * v * k / 9.81) * 0.92, -0.5, 0.5) - this.lean) * damp(5, dt); const yaw = Math.atan2(q[2], q[3]) + e[2], tq = T.two ? this.stood(yaw, this.lean) : qY(yaw).slice(), g = qlog(qmul(tq, qconj(b.q))); b.v[0] = (q[0] + e[0] - b.p[0]) / dt; b.v[1] = clamp((T.y - b.p[1]) / dt, -3, 3); b.v[2] = (q[1] + e[1] - b.p[2]) / dt; b.w[0] = g[0] / dt; b.w[1] = g[1] / dt; b.w[2] = g[2] / dt; b.f.fill(0); b.t.fill(0);
    this.steer += (clamp(Math.atan(k * T.L), -T.st, T.st) - this.steer) * damp(6, dt); this.yr = b.w[1]; this.air = this.skid = 0; this.brk = D.vt < v - 0.4; this.th = D.vt > v ? 0.5 : 0; if (T.two) this.rpm = 0.2 + 0.7 * v / T.top; if (!T.two) this.box(dt, this.th, v, v); for (const w of this.wh) { w.v = v; w.a += v * dt / w.R; w.c = 0; w.on = true; w.sl = 0; } if (this.kind === 'bike' && v > 0.3) this.crank += Math.max(3, v * 1.55) * dt; this.axes();
  },
});
