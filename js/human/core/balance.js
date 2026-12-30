// @ опора, рівновага, моменти суглобів, ноги
import { Z3, Z9, V, set3, set4, add, sub, mul, dot, cross, hyp, len, norm, clamp, lerp, smooth, qmul, qconj, qrot, qX, qlog, qbasis, inv3 } from '../../core/math.js';
import { TUNE, PELVIS, CHEST, UARM, FARM, THIGH, SHIN, HIP_Y, SHO_Y, HIP_X, SHO_X, TIP, L_TH, L_SH, LEG, GAIN, FLOW, REF, PATCH, J_HIP, J_KNE, GRD } from '../rig.js';
import { Human } from '../Human.js';

Object.assign(Human.prototype, {
  // ---------------------------------------------------------------- опора
  // Точки, через які тіло зараз може штовхатись. Кожна знає, до якого тіла прикладена протисила (hub).
  supBegin() { this.sn = 0; },
  supAdd(b, p, cap, mu, hub, at, id) { const L = this.sup_ || (this.sup_ = []); let q = L[this.sn]; if (!q) q = L[this.sn] = { p: Z3(), r: Z3(), f: Z3(), at: Z3(), Hi: Z9(), id: -1 }; if (q.id !== id) { q.f.fill(0); q.id = id; } this.sn++; q.b = b; set3(q.p, p); q.cap = cap; q.mu = mu; q.hub = hub; set3(q.at, at || p); return q; },
  supLeg(f, cap) { const t = this.tip(f.b, TIP), c = Math.cos(f.yaw) * PATCH, n = Math.sin(f.yaw) * PATCH, y = t[1] - TIP, k = 10 + f.i * 4; for (let i = 0; i < 4; i++) { const a = i & 1 ? 1 : -1, b = i & 2 ? 1 : -1; this.supAdd(f.b, V(t[0] + (a * c + b * n) * 0.8, y, t[2] + (b * c - a * n) * 0.8), cap * 0.6, f.mu == null ? 1 : f.mu, this.b[PELVIS], V(t[0], y, t[2]), k + i); } },
  // min |ΣF − Fd|² + wa·|Σ r×F + Te − Td|², F у конусі тертя; Te — зовнішня допомога, не більша за tcap
  supSolve(Fd, Td, tcap, wa) {
    const n = this.sn, L = this.sup_, c = this.com, fyMax = Fd[1] + 160, wy = 4, eps = 0.012, M = Z9(); let fx = 0, fy = 0, fz = 0, tx = 0, ty = 0, tz = 0, ex = 0, ey = 0, ez = 0;
    for (let i = 0; i < n; i++) { const q = L[i], r = q.r, f = q.f; r[0] = q.p[0] - c[0]; r[1] = q.p[1] - c[1]; r[2] = q.p[2] - c[2]; const d = dot(r, r); M[0] = 1 + eps + wa * (d - r[0] * r[0]); M[4] = wy + eps + wa * (d - r[1] * r[1]); M[8] = 1 + eps + wa * (d - r[2] * r[2]); M[1] = M[3] = -wa * r[0] * r[1]; M[2] = M[6] = -wa * r[0] * r[2]; M[5] = M[7] = -wa * r[1] * r[2]; inv3(M, q.Hi); fx += f[0]; fy += f[1]; fz += f[2]; tx += r[1] * f[2] - r[2] * f[1]; ty += r[2] * f[0] - r[0] * f[2]; tz += r[0] * f[1] - r[1] * f[0]; }
    for (let it = 0; it < 16; it++) {
      ex = Td[0] - tx; ey = Td[1] - ty; ez = Td[2] - tz; const el = Math.sqrt(ex * ex + ey * ey + ez * ez), k = el > tcap ? tcap / el : 1; ex *= k; ey *= k; ez *= k;
      for (let i = 0; i < n; i++) {
        const q = L[i], r = q.r, f = q.f, H = q.Hi, ax = (tx + ex - Td[0]) * wa, ay = (ty + ey - Td[1]) * wa, az = (tz + ez - Td[2]) * wa;
        const gx = fx - Fd[0] + ay * r[2] - az * r[1] + eps * f[0], gy = (fy - Fd[1]) * wy + az * r[0] - ax * r[2] + eps * f[1], gz = fz - Fd[2] + ax * r[1] - ay * r[0] + eps * f[2];
        let x = f[0] - (H[0] * gx + H[1] * gy + H[2] * gz), y = f[1] - (H[3] * gx + H[4] * gy + H[5] * gz), z = f[2] - (H[6] * gx + H[7] * gy + H[8] * gz);
        y = clamp(y, 0, Math.min(q.cap, Math.max(0, f[1] + fyMax - fy))); const h = Math.sqrt(x * x + z * z), mx = q.mu * y; if (h > mx) { const s = h > 0 ? mx / h : 0; x *= s; z *= s; }
        const dx = x - f[0], dy = y - f[1], dz = z - f[2]; f[0] = x; f[1] = y; f[2] = z; fx += dx; fy += dy; fz += dz; tx += r[1] * dz - r[2] * dy; ty += r[2] * dx - r[0] * dz; tz += r[0] * dy - r[1] * dx;
      }
    }
    this.grf = [fx, fy, fz]; this.grt = [tx, ty, tz]; this.ext = hyp(Td[0] - tx, Td[1] - ty, Td[2] - tz);
  },
  // Втілення: −F у точку дотику (її врівноважить справжній контакт), +F у суглоб hub і момент −(hub−p)×F.
  // Пара разом із моментом не має зовнішньої складової: це рівно те, що робить момент у стегні чи плечі.
  supApply() {
    for (const f of this.feet) f.F ? f.F.fill(0) : f.F = Z3();
    for (let i = 0; i < this.sn; i++) {
      const q = this.sup_[i], f = q.f; if (f[1] <= 0) continue; const B = q.b, H = q.hub, leg = B.part >= THIGH, sd = B.part === UARM || B.part === FARM || B.part === THIGH || B.part === SHIN ? 1 : -1;
      const j = leg ? add(H.p, qrot(H.q, V(sd * HIP_X, HIP_Y - 0.97, 0))) : H.part === CHEST ? add(H.p, qrot(H.q, V(sd * SHO_X, SHO_Y - 1.33, 0))) : H.p;
      B.force(mul(f, -1), q.at); H.force(f, j); const t = cross(sub(q.p, j), f); H.t[0] += t[0]; H.t[1] += t[1]; H.t[2] += t[2];
      if (leg) { const F = this.feet[B.part >= THIGH + 2 ? 1 : 0].F; F[0] += f[0]; F[1] += f[1]; F[2] += f[2]; }
    }
  },
  // внутрішня сила між двома тілами без прихованого моменту
  inner(A, pa, B, f) { A.force(f, pa); B.force(mul(f, -1)); const t = cross(sub(pa, B.p), f); B.t[0] -= t[0]; B.t[1] -= t[1]; B.t[2] -= t[2]; },
  upper() { // верх тіла як одне тверде тіло: інерція та кутова швидкість
    const I = this.uI || (this.uI = Z9()), Ii = this.uIi || (this.uIi = Z9()); I.fill(0); let m = 0, cx = 0, cy = 0, cz = 0, vx = 0, vy = 0, vz = 0, hx = 0, hy = 0, hz = 0;
    for (let i = 0; i < 8; i++) { const b = this.b[i]; m += b.m; cx += b.p[0] * b.m; cy += b.p[1] * b.m; cz += b.p[2] * b.m; vx += b.v[0] * b.m; vy += b.v[1] * b.m; vz += b.v[2] * b.m; } cx /= m; cy /= m; cz /= m; vx /= m; vy /= m; vz /= m;
    for (let i = 0; i < 8; i++) { const b = this.b[i], x = b.p[0] - cx, y = b.p[1] - cy, z = b.p[2] - cz, a = b.v[0] - vx, c = b.v[1] - vy, d = b.v[2] - vz, M = b.m, k = 1 / b.ii[0], w = b.w; I[0] += M * (y * y + z * z) + k; I[4] += M * (x * x + z * z) + 1 / b.ii[1]; I[8] += M * (x * x + y * y) + k; I[1] -= M * x * y; I[2] -= M * x * z; I[5] -= M * y * z; hx += M * (y * d - z * c) + k * w[0]; hy += M * (z * a - x * d) + w[1] / b.ii[1]; hz += M * (x * c - y * a) + k * w[2]; }
    I[3] = I[1]; I[6] = I[2]; I[7] = I[5]; inv3(I, Ii); this.uw = [Ii[0] * hx + Ii[1] * hy + Ii[2] * hz, Ii[3] * hx + Ii[4] * hy + Ii[5] * hz, Ii[6] * hx + Ii[7] * hy + Ii[8] * hz];
  },
  trunkMoment(qp, qc, kp, kd) { // бажаний момент: повернути тулуб до цільової орієнтації
    this.upper(); const a = qlog(qmul(qp, qconj(this.b[PELVIS].q))), b = qlog(qmul(qc, qconj(this.b[CHEST].q))), w = this.uw, I = this.uI, x = (a[0] * 0.45 + b[0] * 0.55) * kp - w[0] * kd, y = (a[1] * 0.45 + b[1] * 0.55) * kp - w[1] * kd, z = (a[2] * 0.45 + b[2] * 0.55) * kp - w[2] * kd;
    return V(I[0] * x + I[1] * y + I[2] * z, I[3] * x + I[4] * y + I[5] * z, I[6] * x + I[7] * y + I[8] * z);
  },
  // ---------------------------------------------------------------- мотори
  set(i, q, k = 1, d = 1, t = 1) { const j = this.j[i]; set4(j.tq, q); j.k = k; j.dk = d; j.tk = t; },
  flush(dt, tone) {
    tone *= this.nm.pose(dt);
    for (let i = 0; i < this.j.length; i++) {
      const j = this.j[i], w = 1 - 0.85 * j.weak, m = tone * w * TUNE.muscle;
      j.kp = j.d.kp * j.k * m; j.kd = j.d.kd * j.dk * Math.max(0.12, Math.sqrt(m)); j.tmax = j.d.t * j.tk * Math.max(0.03, m);
      const dw = qlog(qmul(j.tq, qconj(j.prev))), l = len(dw) / dt; set4(j.prev, j.tq);
      const s = l > 60 ? 0 : (l > 16 ? 16 / l : 1) * 0.85 / dt; set3(j.wt, qrot(j.A.q, mul(dw, s))); set4(j.qt, j.tq);
    }
  },
  // двоколінна IK: повертає відносний поворот стегна/плеча і кут коліна/ліктя
  limb(par, la, target, l1, l2, pole, s, out) {
    const o = add(par.p, qrot(par.q, la)); let d = sub(target, o), L = len(d); const u = L > 1e-4 ? mul(d, 1 / L) : V(0, -1, 0);
    L = clamp(L, Math.abs(l1 - l2) + 0.06, (l1 + l2) * 0.9985);
    const flex = Math.PI - Math.acos(clamp((l1 * l1 + l2 * l2 - L * L) / (2 * l1 * l2), -1, 1)), al = Math.acos(clamp((l1 * l1 + L * L - l2 * l2) / (2 * l1 * L), -1, 1));
    let f = sub(pole, mul(u, dot(pole, u))); f = len(f) > 1e-3 ? norm(f) : norm(cross(qrot(par.q, V(1, 0, 0)), u));
    const dir = add(mul(u, Math.cos(al)), mul(f, Math.sin(al))), y = mul(dir, -1);
    const zf = mul(f, s), x = norm(cross(y, zf)), z = cross(x, y);
    out.q = qmul(qconj(par.q), qbasis(x, y, z)); out.a = flex * s; return out;
  },
  // Місце для стопи поруч з ідеальною точкою. Записує зсув f.nx/f.nz, висоту f.ny, тіло опори f.nb і прапорці f.wall, f.edge.
  foothold(f, id, y0, P, run, going) {
    const w = this.w, hu = smooth(0.15, 0.4, this.hill || 0), top = Math.max(y0, this.gy) + 0.62, up = Math.max(lerp(0.33, 0.47, run), 0.47 * hu), px = P.p[0], pz = P.p[2]; let dx = id[0] - px, dz = id[2] - pz, l = hyp(dx, dz); f.wall = f.edge = false;
    if (l < 0.04) { dx = this.fwd[0]; dz = this.fwd[2]; } else { dx /= l; dz /= l; } let lim = 9;
    if (l > 0.05) { const r = w.ray(V(px, lerp(y0, Math.max(y0, this.gy), hu) + 0.5, pz), V(dx, 0, dz), l + 0.14, { staticOnly: true }); if (r && r.n[1] < 0.5) { lim = r.t - 0.13; f.wall = true; } } if (w.groundAt(px, pz, P.p[1] + 0.1, GRD).y - y0 > up + 0.05) f.wall = true;
    const H = (x, z) => w.groundAt(x, z, top, GRD).y; let best = null, bs = 1e9;
    const test = (a, b) => { // a — уздовж кроку, b — убік
      const t = l + a; if (t > lim && a > -0.4) return; const x = px + dx * t - dz * b, z = pz + dz * t + dx * b, y = H(x, z), bd = GRD.body, dy = y - y0; let c = (a > 0 ? a * lerp(GAIN.over, 0.8, hu) : -a * (1 + 1.2 * hu)) + Math.abs(b) * 1.2; // переступити гірше, ніж недоступити: тіло відкине назад
      if (dy > up) return; if (dy < -0.62) c += 3; else if (dy < -0.27 && hyp(this.vel[0], this.vel[2]) < 2.3) c += 0.7 - 0.5 * smooth(0.95, 1.4, hyp(this.vel[0], this.vel[2])); /* униз — по одній сходинці */ if (dy > 0.27 && run < 0.5) c += 0.2;
      const far = hyp(x - this.hlx, z - this.hlz) - Math.sqrt(Math.max(0.02, (LEG * 0.99) ** 2 - clamp(this.hly - TIP - dy, 0, LEG) ** 2)); if (far > 0.10 && run < 0.6) c += (far - 0.10) * 4; // нога туди не дістане
      const e = Math.abs(H(x + dx * 0.075, z + dz * 0.075) - y), g = Math.abs(H(x - dx * 0.045, z - dz * 0.045) - y); if (e > 0.06) c += 0.5; if (g > 0.06) c += 0.35;
      if (f.lx != null && f.t > 0.12) c += Math.min(0.5, 0.7 * hyp(x - f.lx, z - f.lz)) * smooth(0.12, 0.5, f.t) * this.calm; // не смикаємо ціль посеред маху
      if (c < bs) { bs = c; best = best || [0, 0, 0, null]; best[0] = x; best[1] = y; best[2] = z; best[3] = bd; }
    };
    test(0, 0); if (bs > 0.02) for (let i = 1; i <= 9 && bs > i * 0.045; i++) { test(-i * 0.045, 0); if (i < 7) test(i * 0.045, 0); }
    if (bs > 2.5) for (const b of [0.1, -0.1, 0.2, -0.2, 0.32, -0.32]) { test(0, b); test(-0.15, b); test(-0.3, b); } // попереду порожнеча: шукаємо край збоку
    if (!best) { best = [px + dx * Math.max(0, Math.min(l, lim)), 0, pz + dz * Math.max(0, Math.min(l, lim)), null]; best[1] = Math.min(H(best[0], best[2]), y0 + 0.3); }
    if (bs > 2.5) { f.edge = true; if (!going) { let k = l; while (k > 0.02 && H(px + dx * k, pz + dz * k) < y0 - 0.62) k -= 0.05; best[0] = px + dx * (k - 0.03); best[2] = pz + dz * (k - 0.03); best[1] = H(best[0], best[2]); } if (best[1] < y0 - 0.7) best[1] = y0 - 0.35; } // край: не крокуємо в порожнечу без потреби
    f.nx = best[0] - id[0]; f.nz = best[2] - id[2]; f.ny = best[1]; f.nb = best[3]; f.lx = best[0]; f.lz = best[2];
  },
  ankle(p) { return V(p[0], p[1] + TIP, p[2]); },
  legs(dt, air) {
    const P = this.b[PELVIS], out = this.ik || (this.ik = {}), pl = qrot(P.q, V(1, 0, 0));
    for (const f of this.feet) {
      const i = f.i * 2, tgt = this.ankle(f.pos), ya = f.yaw + f.s * 0.08, hp = add(P.p, qrot(P.q, V(f.s * HIP_X, HIP_Y - 0.97, 0)));
      if (f.swing) { const d = sub(tgt, hp), l = len(d), a = 0.47, b = 0.60; if (l < b) { const k = l < 1e-3 ? 1 : (l < 2 * a - b ? a : a + (l - 2 * a + b) ** 2 / (4 * (b - a))) / l; for (let j = 0; j < 3; j++) tgt[j] = hp[j] + d[j] * k; } else { const m = LEG * (1 - REF.bend * REF.on * (this.runS || 0)); if (!air && !f.kk && l > m) for (let j = 0; j < 3; j++) tgt[j] = hp[j] + d[j] * m / l; } }
      const pole = cross(sub(tgt, hp), V(pl[0] + Math.cos(ya), pl[1], pl[2] - Math.sin(ya)));
      this.limb(P, V(f.s * HIP_X, HIP_Y - 0.97, 0), tgt, L_TH, L_SH, pole, 1, out);
      const sf_ = REF.on * (this.runS || 0) * (f.swing ? smooth(0.86, 0.97, f.t) : 1 - smooth(0.02, 0.08, f.since)) * (air ? 0 : 1), rs_ = (this.runS || 0) * (f.swing ? smooth(-0.05, 0.2, f.t) * (1 - 0.6 * smooth(0.8, 1, f.t)) : 1), st = f.swing || air ? lerp(0.7, FLOW.sk, rs_) : 0.45, lw = (1 - 0.8 * this.legWeak[f.i]) * (f.kk ? 2.2 : 1), tl = f.kk ? 1.5 : f.swing && !air ? lerp(0.5, FLOW.st, rs_) : air ? 1 : lerp(1, lerp(0.5, 0.25, smooth(3, 8, -this.lean[0])), rs_); this.set(J_HIP + i, out.q, st * lw, f.swing && !air ? 1.1 : st, tl); this.set(J_KNE + i, qX(out.a), st * lw * (1 - 0.5 * sf_), (f.swing && !air ? 1.1 : st) * (1 - REF.sd * sf_), tl * (1 - REF.st * sf_));
      if (f.swing && !air) { // віртуальний привід махової стопи (внутрішня сила: стопа <-> таз)
        const a = this.tip(f.b, TIP), av = f.b.velAt(a), e = sub(tgt, a); let q = V(e[0] * 900 - (av[0] - this.vel[0]) * 6, e[1] * 900 - (av[1] - this.vel[1]) * 6, e[2] * 900 - (av[2] - this.vel[2]) * 6); const l = len(q), mx = (f.kk ? 420 : lerp(110, FLOW.sd, rs_)) * lerp(0.3, 1, this.calm); if (l > mx) q = mul(q, mx / l); this.inner(f.b, a, P, q);
      }
    }
  },
});
