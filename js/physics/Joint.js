// @ суглоб і мотори в ньому
import { Z3, Z4, Z9, V, set3, mul, dot, cross, hyp, len, clamp, wrapPi, qmul, qconj, qrot, qlog, inv3 } from '../core/math.js';
import { applyAng } from './Body.js';

// М'яке обмеження: частота hz і демпфування z замість «жорсткості»
export const soft = (hz, z, h) => { const w = 2 * Math.PI * hz, a1 = 2 * z + h * w, a2 = h * w * a1, a3 = 1 / (1 + a2); return { bias: w / a1, mass: a2 * a3, imp: a3 }; };
const newRow = () => ({ ax: 0, ay: 0, az: 0, C: 0, m: 0, acc: 0, eq: false, on: false, side: 0 });
export class Joint {
  // type: 'ball' | 'hinge' | 'motor' (тільки обертальний мотор) | 'point' (тільки точка)
  constructor(A, B, o) {
    this.A = A; this.B = B; this.type = o.type; this.la = o.la || Z3(); this.lb = o.lb || Z3();
    this.min = o.min; this.max = o.max;                       // шарнір: межі кута навколо X
    this.cone = o.cone; this.coneC = o.coneC; this.axis = o.axis || [0, 1, 0]; this.twist = o.twist; // кульовий суглоб
    this.qt = Z4(); this.wt = Z3();               // ціль мотора: відносний поворот і кутова швидкість (світ)
    this.kp = 0; this.kd = 0; this.tmax = 0;
    this.pi = Z3(); this.mi = Z3(); this.fmax = o.fmax || 0; this.on = true;
    this.rows = this.K = this.Ki = this.C = this.ra = this.rb = this.M = this.Mi = this.e = this.gam = this.bet = this.d = this.tq = this.prev = this.weak = this.zz = this.k = this.dk = this.tk = this.own = this.auto = this.life = this.age = this.over = undefined; this.rows = [newRow(), newRow(), newRow()];
    this.K = Z9(); this.Ki = Z9(); this.C = Z3(); this.ra = Z3(); this.rb = Z3();
    this.M = Z9(); this.Mi = Z9(); this.e = Z3(); this.gam = 0; this.bet = 0;
  }
  setRow(r, ax, C, eq, side) {
    if (r.side !== side || !r.on) r.acc = 0;
    r.ax = ax[0]; r.ay = ax[1]; r.az = ax[2]; r.C = C; r.eq = eq; r.side = side; r.on = true;
    const a = this.A.J, b = this.B.J, x = r.ax, y = r.ay, z = r.az;
    const k = x * ((a[0] + b[0]) * x + (a[1] + b[1]) * y + (a[2] + b[2]) * z) + y * ((a[3] + b[3]) * x + (a[4] + b[4]) * y + (a[5] + b[5]) * z) + z * ((a[6] + b[6]) * x + (a[7] + b[7]) * y + (a[8] + b[8]) * z);
    r.m = k > 0 ? 1 / k : 0;
  }
  prep(h) {
    const A = this.A, B = this.B, Ja = A.J, Jb = B.J;
    if (this.type !== 'point') {
      // --- мотор: неявна пружина-демпфер, стабільна за будь-якої жорсткості
      this.hasM = this.tmax > 0 && (this.kp > 0 || this.kd > 0);
      if (this.hasM) {
        const g = 1 / (h * (this.kd + h * this.kp)); this.gam = g; this.bet = h * this.kp * g;
        set3(this.e, qlog(qmul(B.q, qconj(qmul(A.q, this.qt)))));
        const M = this.M; for (let i = 0; i < 9; i++) M[i] = Ja[i] + Jb[i];
        M[0] += g; M[4] += g; M[8] += g; inv3(M, this.Mi);
      } else this.mi[0] = this.mi[1] = this.mi[2] = 0;
      // --- межі суглоба
      const R = this.rows;
      if (this.type === 'hinge') {
        const xa = qrot(A.q, V(1, 0, 0)), xb = qrot(B.q, V(1, 0, 0)), e = cross(xb, xa);
        const t1 = qrot(A.q, V(0, 1, 0)), t2 = qrot(A.q, V(0, 0, 1));
        this.setRow(R[0], t1, -dot(e, t1), true, 1); this.setRow(R[1], t2, -dot(e, t2), true, 1);
        const q = qmul(qconj(A.q), B.q), th = wrapPi(2 * Math.atan2(q[0], q[3]));
        if (th - this.min < this.max - th) this.setRow(R[2], xa, th - this.min, false, 1); else this.setRow(R[2], mul(xa, -1), this.max - th, false, 2);
      } else if (this.type === 'ball') {
        const db = qrot(B.q, this.axis), ca = qrot(A.q, this.coneC), n = cross(ca, db), l = len(n), ang = Math.atan2(l, dot(ca, db));
        if (l > 1e-4) this.setRow(R[0], mul(n, -1 / l), this.cone - ang, false, 1); else R[0].on = false;
        if (this.twist) {
          const q = qmul(qconj(A.q), B.q), ax = this.axis, tw = wrapPi(2 * Math.atan2(dot(q, ax), q[3]));
          if (tw < 0) this.setRow(R[1], db, tw + this.twist, false, 1); else this.setRow(R[1], mul(db, -1), this.twist - tw, false, 2);
        }
      }
    }
    if (this.type !== 'motor') {
      const ra = set3(this.ra, qrot(A.q, this.la)), rb = set3(this.rb, qrot(B.q, this.lb));
      this.C[0] = B.p[0] + rb[0] - A.p[0] - ra[0]; this.C[1] = B.p[1] + rb[1] - A.p[1] - ra[1]; this.C[2] = B.p[2] + rb[2] - A.p[2] - ra[2];
      const K = this.K, im = A.im + B.im; K[0] = im; K[1] = 0; K[2] = 0; K[4] = im; K[5] = 0; K[8] = im;
      for (let s = 0; s < 2; s++) {
        const J = s ? Jb : Ja, r = s ? rb : ra, x = r[0], y = r[1], z = r[2];
        // K += [r]x J [r]x^T
        const a0 = -z * J[3] + y * J[6], a1 = -z * J[4] + y * J[7], a2 = -z * J[5] + y * J[8];
        const b0 = z * J[0] - x * J[6], b1 = z * J[1] - x * J[7], b2 = z * J[2] - x * J[8];
        const c0 = -y * J[0] + x * J[3], c1 = -y * J[1] + x * J[4], c2 = -y * J[2] + x * J[5];
        K[0] += -z * a1 + y * a2; K[1] += z * a0 - x * a2; K[2] += -y * a0 + x * a1;
        K[4] += z * b0 - x * b2; K[5] += -y * b0 + x * b1; K[8] += -y * c0 + x * c1;
      }
      K[3] = K[1]; K[6] = K[2]; K[7] = K[5]; inv3(K, this.Ki);
    }
  }
  warm() {
    const A = this.A, B = this.B;
    if (this.type !== 'point') {
      const m = this.mi; applyAng(A, m[0], m[1], m[2], -1); applyAng(B, m[0], m[1], m[2], 1);
      for (const r of this.rows) if (r.on && r.acc) { applyAng(A, r.ax, r.ay, r.az, -r.acc); applyAng(B, r.ax, r.ay, r.az, r.acc); }
    }
    if (this.type !== 'motor') this.applyP(this.pi[0], this.pi[1], this.pi[2]);
  }
  applyP(x, y, z) {
    const A = this.A, B = this.B, ra = this.ra, rb = this.rb;
    A.v[0] -= x * A.im; A.v[1] -= y * A.im; A.v[2] -= z * A.im; B.v[0] += x * B.im; B.v[1] += y * B.im; B.v[2] += z * B.im;
    applyAng(A, ra[1] * z - ra[2] * y, ra[2] * x - ra[0] * z, ra[0] * y - ra[1] * x, -1);
    applyAng(B, rb[1] * z - rb[2] * y, rb[2] * x - rb[0] * z, rb[0] * y - rb[1] * x, 1);
  }
  solve(h, bias, sj) {
    const A = this.A, B = this.B;
    if (this.type !== 'point') {
      if (this.hasM) {
        const g = this.gam, be = this.bet, m = this.mi, e = this.e, w = this.wt, I = this.Mi;
        const cx = B.w[0] - A.w[0] - w[0] + be * e[0] + g * m[0], cy = B.w[1] - A.w[1] - w[1] + be * e[1] + g * m[1], cz = B.w[2] - A.w[2] - w[2] + be * e[2] + g * m[2];
        let x = m[0] - (I[0] * cx + I[1] * cy + I[2] * cz), y = m[1] - (I[3] * cx + I[4] * cy + I[5] * cz), z = m[2] - (I[6] * cx + I[7] * cy + I[8] * cz);
        const l = hyp(x, y, z), mx = this.tmax * h; if (l > mx) { const s = mx / l; x *= s; y *= s; z *= s; }
        const dx = x - m[0], dy = y - m[1], dz = z - m[2]; m[0] = x; m[1] = y; m[2] = z;
        applyAng(A, dx, dy, dz, -1); applyAng(B, dx, dy, dz, 1);
      }
      for (const r of this.rows) {
        if (!r.on) continue;
        const cd = (B.w[0] - A.w[0]) * r.ax + (B.w[1] - A.w[1]) * r.ay + (B.w[2] - A.w[2]) * r.az;
        let b = 0, ms = 1, is = 0;
        if (!r.eq && r.C > 0) b = r.C / h; else if (bias) { b = clamp(sj.bias * r.C, -8, 8); ms = sj.mass; is = sj.imp; }
        let d = -r.m * ms * (cd + b) - is * r.acc; const n = r.eq ? r.acc + d : Math.max(0, r.acc + d); d = n - r.acc; r.acc = n;
        if (d) { applyAng(A, r.ax, r.ay, r.az, -d); applyAng(B, r.ax, r.ay, r.az, d); }
      }
    }
    if (this.type !== 'motor') {
      const ra = this.ra, rb = this.rb, a = A.w, b = B.w, p = this.pi, K = this.Ki, C = this.C;
      let cx = B.v[0] + b[1] * rb[2] - b[2] * rb[1] - A.v[0] - a[1] * ra[2] + a[2] * ra[1];
      let cy = B.v[1] + b[2] * rb[0] - b[0] * rb[2] - A.v[1] - a[2] * ra[0] + a[0] * ra[2];
      let cz = B.v[2] + b[0] * rb[1] - b[1] * rb[0] - A.v[2] - a[0] * ra[1] + a[1] * ra[0];
      let ms = 1, is = 0; if (bias) { cx += sj.bias * C[0]; cy += sj.bias * C[1]; cz += sj.bias * C[2]; ms = sj.mass; is = sj.imp; }
      let x = -ms * (K[0] * cx + K[1] * cy + K[2] * cz) - is * p[0], y = -ms * (K[3] * cx + K[4] * cy + K[5] * cz) - is * p[1], z = -ms * (K[6] * cx + K[7] * cy + K[8] * cz) - is * p[2];
      if (this.fmax) {
        let nx = p[0] + x, ny = p[1] + y, nz = p[2] + z; const l = hyp(nx, ny, nz), mx = this.fmax * h;
        if (l > mx) { const s = mx / l; nx *= s; ny *= s; nz *= s; } x = nx - p[0]; y = ny - p[1]; z = nz - p[2];
      }
      p[0] += x; p[1] += y; p[2] += z; this.applyP(x, y, z);
    }
  }
}
