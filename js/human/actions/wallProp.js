// @ спирається рукою об стіну
import { Z3, V, set3, add, sub, mul, mad, dot, hyp, len, norm, clamp, lerp, smooth, wrapPi, damp, qmul, qrot, qirot, qX, qY, qZ } from '../../core/math.js';
import { BOX } from '../../physics/Shape.js';
import { PELVIS, ABD, CHEST, HIP_Y, SHO_Y, HIP_X, SHO_X, TIP, L_TH, L_SH, UP, J_SP1, J_SP2, J_NECK, J_SHO, J_ELB, J_HIP, J_KNE, GRD } from '../rig.js';
import { Human } from '../Human.js';
import { PROP, PN_ } from '../config.js';

Object.assign(Human.prototype, {
  // наскільки зараз потрібна опора: хитає, болить, п'яний, кульгає
  shaky() { const N = this.nm, w = hyp(this.want[0], this.want[1]); return Math.max(clamp(this.unstable * 1.3, 0, 1), this.stagD > 0 ? 0.5 : 0, N.stag ? 0.95 : 0, 0.9 * smooth(0.3, 0.7, this.pain), 0.6 * (N.drunk || 0), 0.6 * Math.max(this.limp[0], this.limp[1])) * (N.stag || w < 1.8 ? 1 : 1 - smooth(1.8, 3, w)); },
  leanOn(dt, used, C, lfC) {
    const L = this.pp || (this.pp = [null, null]), N = this.nm; if (!PROP.on || this.state !== 'stand' || this.pu || this.blu > 0.2 || this.lug || this.lugP || this.carry || this.shoveT > 0 || this.act || this.ko > 0 || N.zap || N.fire) { L[0] = L[1] = null; return; }
    const need = this.shaky(), v = this.vel, sp = hyp(v[0], v[2]); if (need < PROP.need && !L[0] && !L[1]) return; this.ppT = (this.ppT || 0) - dt; const look = need >= PROP.need && this.ppT <= 0; if (look) this.ppT = 0.07 + (this.id & 3) * 0.01;
    for (let i = 0; i < 2; i++) {
      if (used[i] || this.armOff[i] > 0.3 || (this.gun && i) || this.hold[i]) { L[i] = null; continue; } const s = i ? -1 : 1, sh = add(C.p, qrot(C.q, V(s * SHO_X, SHO_Y - 1.33, 0))).slice(); let q = L[i];
      if (!q && look) q = L[i] = this.findWall(sh, s, lfC, sp); if (!q) continue;
      if (q.b) { set3(q.p, add(q.b.p, qrot(q.b.q, q.l))); set3(q.n, qrot(q.b.q, q.nl)); } const d = sub(sh, q.p).slice(), dl = len(d), dn = dot(d, q.n); q.t += dt; q.off = need < 0.15 || dl > 0.80 || dn < 0.05 ? q.off + dt * (dl > 0.80 || dn < 0.05 ? 8 : 1) : 0;
      if (q.off > 0.5 || q.t > 9) { L[i] = null; continue; } q.w = Math.min(1, q.w + dt * 7) * (q.off > 0 ? 1 - q.off : 1); const at = q.top ? mad(q.p, UP, 0.03).slice() : mad(q.p, q.n, 0.035).slice(); this.armTo(i, at, q.w, 1.5); used[i] = 1; const hp = this.hand(i).slice(), hd = len(sub(hp, at)); q.on = hd < 0.11; if (!q.on) continue;
      // долоня впирається: стіна тисне на неї, а та через пряму руку — на плече
      const B = q.b, bv = B ? B.velAt(q.p) : V(0, 0, 0), vx = C.v[0] - bv[0], vy = C.v[1] - bv[1], vz = C.v[2] - bv[2], vn = vx * q.n[0] + vz * q.n[2], m = PROP.cap * (N.sl && dn < 0.7 && this.fwd[0] * q.n[0] + this.fwd[2] * q.n[2] > 0.2 ? 0.15 : 1) * smooth(0.1, 0.5, need) * q.w * (1 - this.armOff[i]), gap = N.sl ? 0.22 : PROP.gap - 0.07 * smooth(0.4, 0.9, this.pain), fn = clamp((gap - dn) * PROP.k - vn * PROP.c, 0, m); let tx = -(vx - vn * q.n[0]) * 150, tz = -(vz - vn * q.n[2]) * 150, ty = q.top ? clamp(need * 90 - vy * 220, 0, PROP.up * q.w) : clamp(-vy * 160, 0, PROP.mu * fn); const tl = hyp(tx, tz), tm = PROP.mu * Math.max(fn, q.top ? ty : 0); if (tl > tm) { tx *= tm / tl; tz *= tm / tl; }
      const F = V(q.n[0] * fn + tx, ty, q.n[2] * fn + tz).slice(); C.force(F, sh); if (B && B.im) B.force(mul(F, -1), q.p); this.extra(F, sh); if (fn > 8 || ty > 8) { this.sub = q.top ? 'спирається рукою' : 'спирається на стіну'; this.calm = Math.min(1, this.calm + dt * 0.12); }
    }
  },
  findWall(sh, s, lfC, sp) { // найближче місце, куди ця рука дістане: стіна на рівні плеча або край того, що нижче (перила, ящик, капот)
    const w = this.w, v = this.vel, R = PROP.reach, X = sh[0], Y = sh[1], Z = sh[2]; let best = null, bs = R; const box = (o, B) => {
      const lo = o.lo, hi = o.hi; if (lo[0] > X + R || hi[0] < X - R || lo[2] > Z + R || hi[2] < Z - R || lo[1] > Y - 0.05 || hi[1] < Math.max(Y - R, this.gy + 0.6)) return; const h = o.h, l = qirot(o.q, V(X - o.a[0], Y - 0.1 - o.a[1], Z - o.a[2])), a = clamp(l[0], -h[0], h[0]), b = clamp(l[1], -h[1], h[1]), c = clamp(l[2], -h[2], h[2]), top = l[1] > h[1], in_ = top ? 0.05 : 0; if (a === l[0] && b === l[1] && c === l[2]) return;
      const q = add(o.a, qrot(o.q, V(clamp(a, -Math.max(0, h[0] - in_), Math.max(0, h[0] - in_)), b, clamp(c, -Math.max(0, h[2] - in_), Math.max(0, h[2] - in_))))), dx = q[0] - X, dy = q[1] - Y, dz = q[2] - Z, dh = hyp(dx, dz), d = Math.sqrt(dh * dh + dy * dy); if (d > R || (!top && Math.abs(dy) > 0.3)) return; if (dh > 0.05 && (dx * lfC[0] + dz * lfC[2]) * s < -0.3 * dh) return; // за спину іншого боку рука не тягнеться
      const e = d - (sp > 0.3 && dh > 0.05 ? 0.12 * Math.min(1, sp) * (dx * v[0] + dz * v[2]) / (dh * sp) : 0); if (e > bs) return; let n; if (top) n = dh > 0.04 ? V(-dx / dh, 0, -dz / dh) : V(-lfC[0] * s, 0, -lfC[2] * s); else { const m = [Math.abs(l[0]) - h[0], 0, Math.abs(l[2]) - h[2]], n0 = qrot(o.q, m[0] > m[2] ? V(Math.sign(l[0]), 0, 0) : V(0, 0, Math.sign(l[2]))), k = hyp(n0[0], n0[2]); if (k < 0.9) return; n = V(n0[0] / k, 0, n0[2] / k); if (-dx * n[0] - dz * n[2] < 0.08) return; }
      bs = e; best = best || { p: Z3(), n: Z3(), t: 0, off: 0, w: 0, on: false, l: Z3(), nl: Z3() }; set3(best.p, q); set3(best.n, n); best.top = top; best.b = B && (B.im || B.moving) ? B : null; };
    const C = this.cand; if (C) for (let i = 0; i < C.length; i++) if (C[i].type === BOX && !C[i].ghost) box(C[i], null); for (const b of w.props) if (!b.im || b.m > 60) for (const o of b.shapes) if (o.type === BOX && !o.ghost) box(o, b); if (best && best.b) { set3(best.l, qirot(best.b.q, sub(best.p, best.b.p))); set3(best.nl, qirot(best.b.q, best.n)); } return best;
  },
  // ---- стіна, під якою можна сісти: рівна, від пояса до плечей, і перед нею є куди витягнути ноги
  wallBy(R) {
    const c = this.b[PELVIS].p, w = this.w, g = this.gy; let best = null, bd = R; for (let k = 0; k < 8; k++) { const a = this.yaw + k * 0.785, D = V(Math.sin(a), 0, Math.cos(a)).slice(), r = w.ray(V(c[0], g + 0.75, c[2]), D, bd, PN_); if (!r || Math.abs(r.n[1]) > 0.1 || (r.body && (r.body.im || r.body.moving))) continue; const n = norm(V(r.n[0], 0, r.n[2])).slice(), h = w.ray(V(c[0], g + 1.18, c[2]), mul(n, -1).slice(), bd + 0.1, PN_), o = w.ray(V(c[0], g + 0.25, c[2]), mul(n, -1).slice(), bd + 0.1, PN_), dn = dot(sub(c, r.p), n); if (!h || !o || Math.abs(h.t - dn) > 0.08 || Math.abs(o.t - dn) > 0.08) continue;
      const q = mad(V(c[0], g, c[2]), n, -dn).slice(); let ok = true; for (const e of [0.35, 0.8]) { const y = w.groundAt(q[0] + n[0] * e, q[2] + n[2] * e, g + 0.5, GRD).y; if (Math.abs(y - g) > 0.12) ok = false; } if (!ok) continue; bd = dn; best = { n, q, d: dn }; } return best;
  },
  slumpInto(W) { // уже стоїть біля стіни спиною (чи майже): далі тримає вона
    const N = this.nm; N.sl = null; N.stag = null; N.kneeCd = 7; this.pu = null; this.release(); N.K = { t: 0, h0: this.b[PELVIS].p[1] - this.gy, hold: 3.5 + 3.5 * Math.random(), pl: this.feet.map(f => this.sole(f).slice()), on: 0, side: 1, fwd: true, wall: true, n: W.n, q: W.q, sit: 0, up: 0, ck: 0, g: 1, jam: 0, one: Math.random() < 0.5 ? 0 : 1, d: [0.34, 0.34] }; this.go('kneel', 'сповзає по стіні'); return true;
  },
  // вирішує, чи час сісти під стіною; веде до неї й повертає спиною
  slumpMind(dt) {
    const N = this.nm, h = this; if (!PROP.on || h.player || h.gun || h.act || h.lug || h.lugP || h.carry || h.foe || N.stag || N.zap || N.fire || h.jumpT > 0) { N.sl = null; return; }
    let S = N.sl; if (!S) { if (N.kneeCd > 0 || h.pain < 0.62 || h.stun > 0 || h.calm < 0.3 || hyp(h.want[0], h.want[1]) > 2.6) return; N.slT = (N.slT || 0) - dt; if (N.slT > 0) return; N.slT = 0.35; const W = h.wallBy(PROP.seek); if (!W) return; S = N.sl = { t: 0, W }; }
    S.t += dt; const W = S.W, x = h.com[0] - W.q[0], z = h.com[2] - W.q[2], d = x * W.n[0] + z * W.n[2], t = x * W.n[2] - z * W.n[0], face = h.fwd[0] * W.n[0] + h.fwd[2] * W.n[2]; if (S.t > 5 || d > PROP.seek + 0.6) { N.sl = null; N.kneeCd = 4; return; }
    const near = d < PROP.near, v = near ? clamp((d - 0.17) * 2.6, 0, 0.6) * (face > 0.2 ? 1 : 0.3) : 0.95; N.want = [-W.n[0] * v - W.n[2] * clamp(t, -0.2, 0.2), -W.n[2] * v + W.n[0] * clamp(t, -0.2, 0.2)]; N.slY = near ? Math.atan2(W.n[0], W.n[2]) : null;
    if (d < 0.54 && face > 0.75 && hyp(h.vel[0], h.vel[2]) < 0.8) h.slumpInto(W);
  },
  slump(dt) {
    const N = this.nm, K = N.K, P = this.b[PELVIS], C = this.b[CHEST], w = this.w, dead = N.dead, m = this.mass, n = K.n, out = this.ik || (this.ik = {}); K.t += dt; const v = this.vel; this.gy = lerp(this.gy, w.groundAt(P.p[0], P.p[2], P.p[1], GRD).y, damp(10, dt)); this.yaw = wrapPi(this.yaw + clamp(wrapPi(Math.atan2(n[0], n[2]) - this.yaw) * 5, -3, 3) * dt); this.measure();
    const lf = this.left, h = P.p[1] - this.gy, dw = dot(sub(P.p, K.q), n), low = h < PROP.sit + 0.05 || (K.jam > 0.8 && h < 0.4); K.jam = K.g < 0.05 && Math.abs(v[1]) < 0.05 ? K.jam + dt : 0; if (low) K.sit += dt; const lost = K.sit > 0 && dead ? 1 - 0.85 * smooth(0.5, 1.6, K.sit) : 1, rise = K.up > 0, str = (this.stun > 0 ? 0.35 : 1) * lost; if (--K.ck <= 0) { K.ck = 14; K.ok = !!w.ray(V(P.p[0], this.gy + Math.min(0.75, Math.max(0.3, h + 0.2)), P.p[2]), mul(n, -1).slice(), 0.6, PN_); }
    this.supBegin(); this.grf = Z3();
    // спина притиснута до стіни, тертя об неї й ноги не дають упасти каменем
    const fh = clamp((PROP.back + 0.03 * smooth(0.3, 0.15, h) - dw) * 26 - (v[0] * n[0] + v[2] * n[2]) * 7, -3.5, 3.5) * str * (low || rise ? 1 : lerp(0.2, 1, K.g)), vt = v[0] * lf[0] + v[2] * lf[2], ft = clamp(-vt * 6, -3, 3) * str, vy = rise ? 0.55 * smooth(0, 0.3, K.up) * (1 - smooth(0.8, 0.9, h)) : -lerp(0.15, dead ? 1.0 : 0.62, smooth(0, 0.45, K.t)) * smooth(PROP.sit - 0.02, PROP.sit + 0.14, h), fy = low && !rise ? 0 : clamp((vy - v[1]) * 10 + 9.81 * K.g, 0, 13) * (this.stun > 0 ? 0.6 : 1); K.g = clamp(K.g + (vy - v[1]) * dt * 6, 0, 1.15); // скільки ваги несуть спина й ноги: застряг на ногах — опора слабшає, аж поки сяде
    const F = V((n[0] * fh + lf[0] * ft) * m, fy * m, (n[2] * fh + lf[2] * ft) * m).slice(); P.force(mul(F, 0.5)); this.b[ABD].force(mul(F, 0.15)); C.force(mul(F, 0.35));
    const a = Math.sin(this.t * 1.7 + this.noise), qp = qmul(qY(this.yaw), qX(-0.16 * smooth(0.9, 0.3, h))).slice(), qc = qmul(qY(this.yaw + 0.05 * a), qX(0.02 + (dead ? 0.1 : 0.12 * Math.min(1, this.pain)))).slice(); this.rootSet(this.root, qp, 620, 60, 95 * str); this.rootSet(this.rootC, qc, 520, 55, 75 * str);
    // ноги: стопи впереді, коліна вгору; сівши, одну витягує
    for (const f of this.feet) { f.b.shapes[1].mu = low || rise ? 1.25 : 0.2; const i = f.i, D = rise ? 0.30 : lerp(0.34, i === K.one ? 0.80 : 0.54, smooth(0.62, 0.2, h)), s = i ? -1 : 1; K.d[i] += clamp(D - K.d[i], -1.1 * dt, 1.1 * dt); const t = V(P.p[0] + n[0] * K.d[i] + lf[0] * s * (0.10 + 0.05 * smooth(0.6, 0.2, h)), this.gy + TIP + 0.005 + (rise ? 0 : 0.15 * smooth(PROP.sit + 0.02, PROP.sit + 0.12, h)), P.p[2] + n[2] * K.d[i] + lf[2] * s * (0.10 + 0.05 * smooth(0.6, 0.2, h))).slice(); set3(f.pos, t); set3(f.plant, V(t[0], this.gy, t[2])); f.swing = false; f.yaw = this.yaw; this.limb(P, V(s * HIP_X, HIP_Y - 0.97, 0), t, L_TH, L_SH, norm(V(n[0] * 0.5 + lf[0] * s * 0.25, 0.9, n[2] * 0.5 + lf[2] * s * 0.25)), 1, out); const lk = rise ? 1.1 : low ? 0.35 : lerp(0.05, 0.3, K.g * smooth(0.2, 0.6, h)); this.set(J_HIP + i * 2, out.q, lk, 0.8); this.set(J_KNE + i * 2, qX(out.a), lk, 0.8); }
    this.set(J_SP1, qX(0.10), 0.7); this.set(J_SP2, qX(0.08), 0.7); if (dead || this.stun > 0) this.set(J_NECK, qmul(qX(0.62), qZ(0.25 * (K.one ? 1 : -1))), 0.6); else if (this.look || N.look) this.head(dt, 0.8); else this.set(J_NECK, qX(0.22 + 0.12 * a), 0.7);
    for (let i = 0; i < 2; i++) { const s = i ? -1 : 1, e = smooth(0.7, 0.2, h); this.set(J_SHO + i * 2, qmul(qZ(s * lerp(0.35, 0.2, e)), qX(lerp(0.25, -0.35, e))), 0.45); this.set(J_ELB + i * 2, qX(lerp(-0.3, -0.75, e)), 0.45); }
    this.tone = lerp(0.1, 0.8, str); this.flush(dt, this.tone); this.sub = dead ? (K.sit > 0.4 ? 'мертвий' : 'осідає') : rise ? 'встає, спираючись на стіну' : low ? 'сидить під стіною' : 'сповзає по стіні';
    const fell = !K.ok || dw > 0.65 || this.upC[1] < 0.45 || hyp(v[0], v[2]) > 1.7; if (fell || K.t > 40) { this.why = 'wall'; this.calm = Math.min(this.calm, 0.5); this.go(low ? 'down' : 'fall', low ? 'лежить' : 'падіння'); return; } if (dead) { if (K.sit > 2) this.go('down', 'лежить'); return; }
    if (rise) { K.up += dt; if (h > 0.80 && this.feet[0].b.tipT < 0.06 && this.feet[1].b.tipT < 0.06) { K.done = false; this.tries = 0; this.stood(); this.calm = Math.max(this.calm, 0.7); N.kneeCd = 12; return; } if (K.up > 3.5) { this.go('down', 'лежить'); return; } } else if (K.sit > K.hold && this.stun <= 0 && !N.busy && !(this.ko > 0) && this.pain < 0.55 && this.calm > 0.4) { K.up = dt; K.g = 1; }
  },
});
