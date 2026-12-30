// @ кермо, дверцята, хто сидить
import { Z3, V, set3, sub, hyp, clamp, qirot } from '../core/math.js';
import { PELVIS, CHEST, HEAD, TIP } from '../human/rig.js';
import { GRC } from '../human/config.js';
import { SEATS, FORK } from './config.js';
import { Veh } from './Veh.js';

Object.assign(Veh.prototype, {
  hold(i, out = Z3()) { // де зараз кисть: у системі машини
    const K = SEATS[this.kind], B = K.bar, s = i ? -1 : 1, y = this.T.y; if (this.T.car) { const a = 0.35 - s * clamp(this.steer * 2.1, -1.15, 1.15), c = Math.cos(a) * B[3], u = Math.sin(a) * B[3]; out[0] = B[0] + s * c; out[1] = B[1] - y + u * 0.92; out[2] = B[2] + u * 0.38; return out; }
    if (this.kind === 'heli') { const p = this.door[0], u = this.door[1]; if (i) { out[0] = 0.31 + this.steer * 0.13; out[1] = B[1] - y - 0.01 * Math.abs(p); out[2] = B[2] + 0.07 * p; } else { out[0] = 0.635; out[1] = 0.80 + 0.07 * u - y; out[2] = 0.44; } return out; } // права — на ручці нахилу, ліва — на важелі підйому
    const st = this.steer, z0 = FORK[this.kind], cs = Math.cos(st), sn = Math.sin(st), z = B[2] - z0; out[0] = s * B[0] * cs + z * sn; out[1] = B[1] - y; out[2] = z0 + z * cs - s * B[0] * sn; return out;
  },
  pedal(i, out = Z3()) { // де зараз кінець ноги
    const K = SEATS[this.kind], y = this.T.y; if (this.kind === 'bike') { const a = this.crank + i * Math.PI, B = K.bb; out[0] = (i ? -1 : 1) * B[0]; out[1] = B[1] + Math.cos(a) * B[3] + TIP - y; out[2] = B[2] + Math.sin(a) * B[3]; return out; } set3(out, K.ft[i]); out[1] += TIP - y; return out;
  },
  taken() { return this.rider !== null || this.claim !== null; },
  flat() { const Z = this.Z, l = hyp(Z[0], Z[2]) || 1; this.H[0] = Z[2] / l; this.H[2] = -Z[0] / l; return this.H; }, // ліворуч від машини по землі, хоч би як вона лежала
  side(p) { const d = sub(p, this.b.p), H = this.flat(); return d[0] * H[0] + d[2] * H[2] >= 0 ? 1 : -1; },
  spot(s, out = Z3()) { // де стояти, щоб сісти: ноги на землі
    const T = this.T, H = this.flat(), z = T.seat[2]; out[0] = this.b.p[0] + H[0] * s * T.out - H[2] * z; out[2] = this.b.p[2] + H[2] * s * T.out + H[0] * z; out[1] = this.w.groundAt(out[0], out[2], this.b.p[1] + 0.35, GRC).y; return out;
  },
  roomAt(s, h) { // чи є куди вийти з цього боку
    const g = this.spot(s, Z3()), y = this.b.p[1] - this.T.y, c = this.b.p; if (Math.abs(g[1] - y) > 0.9) return 9; const o = [c[0], y + 0.85, c[2]], d = [g[0] - c[0], 0, g[2] - c[2]], l = hyp(d[0], d[2]) || 1, r = this.w.ray(o, [d[0] / l, 0, d[2] / l], l + 0.25, { skip: h, skip2: this.rider, skipB: this.b }); return r ? 1 + l + 0.25 - r.t : 0;
  },
  // ---- дверцята: де стати, щоб їх відчинити, і де зараз на них ручка (d — відстань від завіс)
  doorSpot(s, out = Z3()) { const H = this.flat(), D = this.T.D, x = s * (D[0] + 0.765), z = D[1] - D[2] + 0.04; out[0] = this.b.p[0] + H[0] * x - H[2] * z; out[2] = this.b.p[2] + H[2] * x + H[0] * z; out[1] = this.w.groundAt(out[0], out[2], this.b.p[1] + 0.35, GRC).y; return out; },
  doorAt(s, d) { const D = this.T.D, a = this.door[s > 0 ? 0 : 1] * 1.12, c = Math.cos(a), n = Math.sin(a); d *= D[2] / 1.62; return this.at(V(s * (D[0] + n * d + c * 0.05), D[3], D[1] - c * d + n * 0.05)).slice(); },
  within(h) { // чи тіло ще всередині кузова
    const I = (p, m) => { const l = qirot(this.b.q, sub(p, this.b.p)); return this.T.fly ? Math.abs(l[0]) < 0.80 + m && Math.abs(l[2] - 0.25) < 1.2 + m && l[1] > -0.6 && l[1] < 0.95 : this.T.two ? hyp(l[0], l[2]) < 0.35 && Math.abs(l[1]) < 0.7 : Math.abs(l[0]) < this.T.hx + m && Math.abs(l[2]) < (this.T.bed ? 0.8 : this.T.hz) + m && l[1] > -0.35 - m && l[1] < this.T.hy + m; }; return I(h.b[PELVIS].p, 0.12) || I(h.b[CHEST].p, 0.16) || I(h.b[HEAD].p, 0.10);
  },
});
