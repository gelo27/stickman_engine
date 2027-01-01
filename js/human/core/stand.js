// @ стояння, хода, біг: етапи stand0…stand6
import { Z2, Z3, V, set3, add, sub, mul, dot, hyp, len, norm, clamp, lerp, smooth, wrapPi, damp, qmul, qconj, qrot, qirot, qX, qY, qZ, qnlerp, qlog } from '../../core/math.js';
import { TUNE, PELVIS, CHEST, THIGH, NB, HIP_Y, HIP_X, TIP, LEG, GAIN, RUN, FLOW, leadCap, SW, tab, REF, FELL, PATCH, ASSIST, J_SP1, J_SP2, J_SHO, J_ELB, J_HIP, GRD, Q_stand } from '../rig.js';
import { Human, mulIn } from '../Human.js';
import { ARCK, ARCB, STEPK, HEFT, HOP } from '../config.js';
import { FT } from '../../combat/moves.js';
import { ARW } from '../../combat/bowConfig.js';

Object.assign(Human.prototype, {
  reflexes(dt) {
    if (this.carry) { this.threat = null; this.threatW = 0; return; } let best = null, bt = 0.75 * TUNE.reflex; const c = this.b[CHEST].p;
    for (const p of this.w.props) {
      if (p.calm) continue; const v = sub(p.v, this.vel), s = len(v); if (s < 3.2) continue; const d = sub(c, p.p), ex = p.rad || 0.3, tt = (dot(d, v) / s - ex) / s; if (tt < 0 || tt > bt) continue;
      const miss = len(sub(d, mul(v, dot(d, v) / (s * s)))); if (miss < ex + 0.55 && this.sees(p.p)) { bt = tt; best = p; }
    }
    this.threat = best; this.threatW = clamp(this.threatW + (best ? 9 : -3) * dt, 0, 1); if (best) this.thr = norm(sub(best.p, c)).slice();
  },
  // ================================================================ БАЛАНС І ХОДА
  stand(dt) { if (this.stand0(dt)) return; if (this.stand1(dt)) return; if (this.stand2(dt)) return; if (this.stand3(dt)) return; if (this.stand4(dt)) return; if (this.stand5(dt)) return; this.stand6(dt); }, // частини нижче: межі ставить tests/patch/split.mjs
  stand0(dt) {
    const w = this.w, P = this.b[PELVIS], C = this.b[CHEST], m = this.mass, F = this.feet;
    // --- бажана швидкість з інерцією
    const wl = hyp(this.want[0], this.want[1]), E = this.ez, S = lerp(0.12, 1, smooth(0.05, 0.8 - 0.35 * E, this.calm)), ctrl = smooth(0.25 - 0.1 * E, 0.85 - 0.4 * E, this.calm);
    // сходи й схили попереду: заздалегідь скидаємо швидкість до «сходинка за крок»
    if (!(this.stk = ((this.stk || 0) + (this.bn || 1)) & 7)) {
      let sl = 0, dn = 0; if (wl > 0.1 || hyp(this.vel[0], this.vel[2]) > 0.4) { const L = wl > 0.1 ? wl : 1, ux = wl > 0.1 ? this.want[0] / L : this.fwd[0], uz = wl > 0.1 ? this.want[1] / L : this.fwd[2], H = d => w.groundAt(this.com[0] + ux * d, this.com[2] + uz * d, this.gy + 0.75, GRD).y, h0 = H(0); const sv = hyp(this.vel[0], this.vel[2]); for (const d of [0.3, 0.62, 0.62 + 0.32 * sv, -0.25]) { const q = H(d) - h0, e = Math.abs(q); if (e < (d > 0.7 ? 1.4 : 0.55) && !(d > 0.7 && sv < 2) && e / Math.abs(d) > sl) { sl = e / Math.abs(d); dn = q * d < 0 ? 1 : 0; } } }
      { const v_ = hyp(this.vel[0], this.vel[2]); if (v_ > 0.3) { const ux = this.vel[0] / v_, uz = this.vel[2] / v_, H = d => w.groundAt(this.com[0] + ux * d, this.com[2] + uz * d, this.gy + 0.7, GRD).y, a = H(-0.3), b = H(0.45); this.gradS = Math.abs(b - a) < 0.7 ? (b - a) / 0.75 : 0; } }
      this.slopeT = sl; if (sl > 0.08) this.dnT = dn; this.brk = 99;
      { const sv = hyp(this.vel[0], this.vel[2]); if (wl > 0.8 && sv > 0.6) { const ux = this.vel[0] / sv, uz = this.vel[2] / sv, H = d => w.groundAt(this.com[0] + ux * d, this.com[2] + uz * d, this.gy + 1.6, GRD).y; let p = H(0.1); for (let d = 0.4; d < 0.8 + sv * 0.6; d += 0.3) { const y = H(d), y2 = H(d + 0.3), e = Math.abs(y - p); if (e > 0.12 && e < 0.45 && (y2 - y) * (y > p ? 1 : -1) > 0.1 && Math.abs(y2 - y) < 0.5) { if (y > p && wl < 2.6) break; const c = y < p ? (wl > 2.6 ? 1.1 : 0.8) : GAIN.runCap; this.brk = Math.sqrt(c * c + (y < p ? 5 : 13) * Math.max(0, d - (y < p ? 0.9 : 0.45))); break; } p = y; } } }
    } this.slope = lerp(this.slope || 0, this.slopeT || 0, damp(this.slopeT > this.slope ? 14 : 3.5, dt));
    { const v_ = hyp(this.vel[0], this.vel[2]), g_ = this.slopeT > 0.06 && v_ > 0.3 ? this.gradS || 0 : 0; this.hill = lerp(this.hill || 0, g_, damp(7, dt)); }
    this.dn = lerp(this.dn || 0, this.dnT || 0, damp(8, dt)); const steep = smooth(0.12, 0.62, this.slope), down = this.dn * steep, cap = (1 - (wl > 2.6 ? 0.46 : GAIN.capDn) * down) * (wl > 2.6 ? lerp(lerp(9, 4.2, smooth(0.1, 0.24, this.slope)), GAIN.runCap, steep) : lerp(9, GAIN.capUp, steep) + 9 * (1 - smooth(0.1, 0.25, this.slope))), hurt = Math.max(this.limp[0], this.limp[1]), cw = this.nm.stag || this.nm.fire ? 1 : ctrl * Math.min(1, Math.min(cap, this.wcap ?? 99, this.brk ?? 99, lerp(9, 1.25, smooth(0.1, 0.5, hurt))) / Math.max(wl, 0.1)) * (1 - 0.25 * hurt) * (1 - 0.35 * Math.min(1, this.pain)), v0_ = hyp(this.vt[0], this.vt[1]), dA = wl > 0.1 && v0_ > 0.4 ? wrapPi(Math.atan2(this.want[0], this.want[1]) - Math.atan2(this.vt[0], this.vt[1])) : 0, sharp = smooth(0.35, 2.4, Math.abs(dA)) * (this.nm.stag || this.nm.fire ? 0 : 1), fast = smooth(2, 4, v0_);
    const cen = 4.7 / Math.max(0.3, Math.abs(this.yawS = lerp(this.yawS || 0, wl > 0.1 ? this.yawV || 0 : 0, damp(5, dt)))), cc = this.nm.stag || this.nm.fire ? 1 : Math.min(1, Math.max(cen, 1.5) * (1 + 2 * E) / Math.max(wl * cw, 0.1)); let tx_ = this.want[0] * cw * cc, tz_ = this.want[1] * cw * cc; if (sharp > 0) { const k = 1 - lerp(0.45, 0.8, fast) * sharp * (1 - 0.45 * E), rq_ = lerp(1.5, 0.75, fast) + 1.6 * E, rot = clamp(dA, -rq_, rq_), h0 = Math.atan2(this.vt[0], this.vt[1]) + rot, q = hyp(tx_, tz_) * k; tx_ = Math.sin(h0) * q; tz_ = Math.cos(h0) * q; } // ціль іде дугою, а не стрибком
    this.turnA = lerp(this.turnA || 0, dA, damp(8, dt)); const ax = tx_ - this.vt[0], az = tz_ - this.vt[1], al = hyp(ax, az), am = lerp(wl > 0.1 ? 5 : 6, wl > 0.1 ? 8.5 : 6.5, fast) * (1 + 1.3 * E) / (1 + HEFT.acc * Math.min(1, this.hvy || 0)) * dt, ak = al > am ? am / al : 1;
    const dvx = ax * ak, dvz = az * ak; this.vt[0] += dvx; this.vt[1] += dvz; let vtl = hyp(this.vt[0], this.vt[1]);
    this.man = lerp(this.man || 0, clamp((hyp(dvx, dvz) / dt - 1.5) / 5, 0, 1), damp(12, dt)); // власний маневр: розгін, гальмування, розворот
    // --- поворот корпусу
    const y0 = this.yaw; if (wl > 0.1 && ctrl > 0.2 && !this.nm.noTurn) { let d = wrapPi(Math.atan2(this.want[0], this.want[1]) - this.yaw); if (vtl > 0.5) { const c = wrapPi(Math.atan2(this.vt[0], this.vt[1]) - this.yaw), g = smooth(0.5, 1.4, vtl); d = lerp(d, c + clamp(wrapPi(d - c), -0.5 - 0.9 * E, 0.5 + 0.9 * E), g); } const r = lerp(4.2, 4.8, clamp(vtl / 5, 0, 1)) * (1 + 1.2 * E) / (1 + HEFT.turn * Math.min(1, this.hvy || 0) * (1 + 0.8 * E)), wq = clamp(d * (7 + 4 * E), -r, r) * ctrl; this.yawV = lerp(this.yawV || 0, wq, damp(14 + 14 * E, dt)); this.yaw = wrapPi(this.yaw + this.yawV * dt); } else if (this.face != null && !this.nm.noTurn && !(this.yawV = 0)) this.yaw = wrapPi(this.yaw + clamp(wrapPi(this.face - this.yaw) * 5, -4, 4) * dt);
    this.measure(); const fw = this.fwd, lf = this.left, yr = wrapPi(this.yaw - y0) / dt;
    // --- опора
    let sup = 0; this.vs.fill(0);
    for (const f of F) { f.on = !f.swing && (f.b.tipT < 0.05 || (f.b.tipT < 0.16 && this.sole(f)[1] - f.plant[1] < 0.03)); f.since += dt; if (f.on) { sup++; const v = f.gb.velAt(f.b.p); this.vs[0] += v[0]; this.vs[1] += v[1]; this.vs[2] += v[2]; } }
    if (sup) mulIn(this.vs, 1 / sup);
    const v = V(this.vp[0] - this.vs[0], this.vel[1] - this.vs[1], this.vp[2] - this.vs[2]), sp = hyp(v[0], v[2]), lead = hyp(this.vt[0] - v[0], this.vt[1] - v[2]);
    if (sup && wl > 0.1 && lead > GAIN.rL * (1 + E)) { const k = GAIN.rL * (1 + E) / lead; this.vt[0] = v[0] + (this.vt[0] - v[0]) * k; this.vt[1] = v[2] + (this.vt[1] - v[2]) * k; } // ціль не тікає від реального тіла
    const evx = v[0] - this.vt[0], evz = v[2] - this.vt[1], lag = wl > 0.1 ? Math.min(0, (evx * this.want[0] + evz * this.want[1]) / wl) : 0; let bx = evx - (lag ? this.want[0] / wl * lag : 0), bz = evz - (lag ? this.want[1] / wl * lag : 0); const vr = this.vr || (this.vr = Z2()), k_ = damp(3.2, dt); vr[0] += (this.vt[0] - vr[0]) * k_; vr[1] += (this.vt[1] - vr[1]) * k_; const sx = vr[0] - this.vt[0], sz = vr[1] - this.vt[1], s2 = sx * sx + sz * sz, st_ = s2 > 1e-6 ? clamp((evx * sx + evz * sz) / s2, 0, 1) : 0, mx_ = evx - sx * st_, mz_ = evz - sz * st_; if (hyp(mx_, mz_) < hyp(bx, bz)) { bx = mx_; bz = mz_; }
    const ev = hyp(bx, bz) * (this.gath ? 0.35 : 1);
    Q_stand.fw = fw; Q_stand.ev = ev; Q_stand.bx = bx; Q_stand.bz = bz; Q_stand.vtl = vtl; Q_stand.sp = sp; Q_stand.sup = sup; Q_stand.w = w; Q_stand.F = F; Q_stand.steep = steep; Q_stand.P = P; Q_stand.wl = wl; Q_stand.m = m; Q_stand.down = down; Q_stand.lag = lag; Q_stand.v = v; Q_stand.lf = lf; Q_stand.yr = yr; Q_stand.ctrl = ctrl; Q_stand.S = S; Q_stand.E = E; Q_stand.dvx = dvx; Q_stand.evx = evx; Q_stand.dvz = dvz; Q_stand.evz = evz; Q_stand.C = C; Q_stand.hurt = hurt;
  },
  stand1(dt) { const fw = Q_stand.fw, ev = Q_stand.ev, bx = Q_stand.bx, bz = Q_stand.bz, sp = Q_stand.sp, sup = Q_stand.sup, w = Q_stand.w, F = Q_stand.F, steep = Q_stand.steep, P = Q_stand.P, wl = Q_stand.wl, m = Q_stand.m, down = Q_stand.down, lag = Q_stand.lag, v = Q_stand.v, lf = Q_stand.lf; let vtl = Q_stand.vtl; // ev: збурення, а не власний розгін
    if (FELL.on) {
      const E = this.ez || 0, k = (1 + FELL.ez * E) * (this.luck || 1), mix = (x, z, f, s, b) => { const l = hyp(x, z); if (l < 1e-6) return f; const c = (x * fw[0] + z * fw[2]) / l, q = c * c; return (q * (c > 0 ? f : b) + (1 - q) * s) * k; };
      const X = this.shv || (this.shv = Z2()), xl = hyp(X[0], X[1]); if (ev < 0.4 && xl < 0.3 && !(this.lose > 0.05)) this.luck = 0; else if (!this.luck) this.luck = 1 + (Math.random() - 0.5) * FELL.w;
      const dv_ = this.dev || 0, ux = this.upC[0], uz = this.upC[2], up = this.rt < 0.75 || this.gath || this.jumpT > 0 ? 0 : 1; this.xT = mix(ux, uz, FELL.xf, FELL.xs, FELL.xb) * (1 + 0.2 * E) / (1 + FELL.ez * E) * (1 + (0.2 + 0.2 * E) * (1 - Math.max(smooth(0.4, 1.2, xl), this.lose || 0)));
      const kn = this.jumpT <= 0 ? this.kn || 0 : 0; const own = 1 + FELL.own * (0.5 + 0.5 * E) * (1 - Math.max(smooth(0.4, 1.2, xl), this.lose || 0)), D = up * Math.max(xl / mix(X[0], X[1], FELL.f, FELL.s, FELL.b), ev / mix(bx, bz, FELL.f, FELL.s, FELL.b), dv_ / (own * mix(ux, uz, FELL.tf, FELL.ts, FELL.tb))), x = Math.max(smooth(0.9, 1.25, D), up * kn);
      this.lose = x > (this.lose || 0) ? lerp(this.lose || 0, x, damp(FELL.up, dt)) : Math.max(x, (this.lose || 0) - dt * FELL.dn); if (this.lose > 0.1) this.calm = Math.min(this.calm, 1 - FELL.calm * this.lose);
    }
    vtl = hyp(this.vt[0], this.vt[1]); const gq = Math.max(vtl, Math.min(sp, 4.5) * (vtl > 0.2 ? 1 : 0.8)); if (gq > FLOW.on) this.gait = 1; else if (gq < FLOW.off) this.gait = 0;
    this.runS = clamp((this.runS || 0) + clamp((this.gait || 0) - (this.runS || 0), -dt * FLOW.dn, dt * FLOW.up), 0, 1); const run = this.runS * this.runS * (3 - 2 * this.runS);
    this.noSup = sup ? 0 : this.noSup + dt;
    const air = this.noSup > lerp(0.10, 0.40, run);
    if (!air) this.airT = 0; else this.airT += dt;

    { const c = this.com, g = w.groundAt(c[0], c[2], this.gy + 0.4, GRD).y, gap = this.gy - g; let e = 0; this.gap = gap;
      if (gap > 0.6 && !air) { let ov = 9; const A = F[0], B = F[1], a = A.on ? A.plant : B.on ? B.plant : null, b = B.on ? B.plant : a; if (a) { const dx = b[0] - a[0], dz = b[2] - a[2], l2 = dx * dx + dz * dz, t = l2 > 1e-5 ? clamp(((c[0] - a[0]) * dx + (c[2] - a[2]) * dz) / l2, 0, 1) : 0; ov = hyp(c[0] - a[0] - dx * t, c[2] - a[2] - dz * t); }
        const land = F.some(f => f.swing && !f.edge && f.t > 0.05 && f.to[1] > this.gy - 0.62 && f.to[1] < this.gy + 0.5); if (!land) e = smooth(0.05, 0.14, ov) * smooth(0.6, 0.8, gap); this.ovh = ov; }
      this.edge = lerp(this.edge || 0, e, damp(e > (this.edge || 0) ? 30 : 8, dt)); }
    this.selfPairs = ev > 0.6 || this.calm < 0.6 ? this.pairsArm : this.pairsUp; // після удару ноги не чіпляються одна за одну: розводить їх траєкторія маху
    // --- планування кроків -------------------------------------------------
    const Tmx = lerp((REF.on ? REF.stl : 0.70) / Math.max(sp, 1) - 0.05, 9, run), DS = lerp(lerp(0.10, 0.05, clamp((sp - 1) / 1, 0, 1)), 0.045, steep); // крок не довший, ніж дозволяє довжина опорної ноги
    const rSp = Math.max(sp, 1.8), rAh = Math.min(RUN.ah, RUN.ah / 2.6 * rSp), rBh = Math.min(RUN.bh, RUN.bh / 2.6 * rSp) * (1 - 0.35 * clamp(this.hill || 0, 0, 0.6)), rTc = (rAh + rBh) / rSp, rTf = lerp(RUN.tf0, RUN.tf, clamp((sp - 2) / 4, 0, 1)) * (REF.on ? (1 - REF.fa * clamp(this.lean[0] / 8, 0, 1)) * (1 - clamp((RUN.y - 0.02 - (P.p[1] - this.gy)) * REF.fl, 0, 0.7)) * (this.nearL > this.t ? REF.nl : 1) : 1);
    const urg = clamp((ev - 0.5) / 1.6, 0, 1) * (vtl > 0.3 && ev < 1.4 ? 0.3 : 1), Tw = lerp(REF.on ? lerp(REF.t0, REF.t1, clamp(sp / 1.8, 0, 1)) : lerp(0.42, 0.35, clamp(sp / 1.8, 0, 1)), rTc + 2 * rTf, run), T = lerp(lerp(Math.min(Tw, Tmx), wl > 2.6 ? 0.3 : 0.36, steep * (1 - run)), 0.2 / Math.max(0.5, TUNE.reflex), urg * (1 - run));
    const period = lerp(T + DS, rTc + rTf, run), Tst = 2 * period - T, half = lerp(lerp(0.105, 0.085, clamp(sp, 0, 1)), 0.045, run) + 0.05 * urg;
    // Куди ставити ногу. Хода й хитання: зсув capture point відносно опори в кінці кроку (модель перевернутого маятника).
    // Біг: нейтральна точка Райберта. ass — наскільки зовнішня допомога зсуває точку тиску.
    const w0 = this.w0, ass = this.bud0 / (m * 9.81), rho = PATCH * 0.8 + ass, ePer = Math.exp(w0 * (T + DS)), clum = Math.max(1 - smooth(0.35, 0.95, this.calm), 0.6 * this.nm.drunk);
    const ideal = (f, trem) => {
      const o = F[1 - f.i], cx = this.com[0] * 0.6 + P.p[0] * 0.4, cz = this.com[2] * 0.6 + P.p[2] * 0.4; let rx = 0, rz = 0, X = 0, Z = 0;
      { const a = trem + lerp(Tst * (0.5 + GAIN.aDown * down), rAh / rSp, run), kv = 0.13 + GAIN.kvDown * down, lg = clamp(lag * lerp(kv, RUN.kf, run), -0.16, 0) / Math.max(wl, 0.1); let dx = v[0] * a + bx * kv + this.want[0] * lg, dz = v[2] * a + bz * kv + this.want[1] * lg; rx = cx + dx + lf[0] * f.s * half; rz = cz + dz + lf[2] * f.s * half; }
      if (run < 1) {
        const I = this.icp, px = o.on ? o.plant[0] : cx, pz = o.on ? o.plant[2] : cz; let qx = this.com[0] - (this.adx || 0) / (w0 * w0) - px, qz = this.com[2] - (this.adz || 0) / (w0 * w0) - pz; const ql = hyp(qx, qz), qk = ql > rho ? rho / ql : 1; qx = px + qx * qk; qz = pz + qz * qk;
        const g = Math.exp(w0 * trem); X = qx + (I[0] - qx) * g; Z = qz + (I[2] - qz) * g; this.qx = qx; this.qz = qz; // capture point у мить приземлення
        const b = (T + DS) / (ePer - 1), lt = lerp(0.105, 0.17 / (1 + ePer) + 0.022, clamp(Math.max(vtl, ev * 0.6), 0, 1)); this.obx = -this.vt[0] * b + lf[0] * f.s * lt; this.obz = -this.vt[1] * b + lf[2] * f.s * lt; X += this.obx; Z += this.obz;
        X += f.ex || 0; Z += f.ez || 0;
      }
      { const a = clamp(this.lean[0], -9, 9), br = smooth(2, 6, -a), vl = Math.max(0, sp + a * trem), k = (a > 0 ? -0.025 : -0.012 * (1 - br)) * a * smooth(0.4, 1.6, sp) * (1 - 0.5 * run) + br * run * (a * 0.5 * Math.min(trem, sp / 9) * trem + Math.min(rAh + 0.12, vl * vl / 20 + 0.06) - rAh); X += fw[0] * k; Z += fw[2] * k; rx += fw[0] * k; rz += fw[2] * k; }
      { const al = clamp((this.yawS || 0) * sp, -8, 8) * (1 - this.ez), k = run * al * (0.6 * trem * trem + 0.07); rx += lf[0] * k; rz += lf[2] * k; }
      const rb_ = Math.max(run, (this.terr || 0) * smooth(0.6, 0.9, this.calm)); X = lerp(X, rx, rb_); Z = lerp(Z, rz, rb_); // на сходах у спокої — теж нейтральна точка, рівновагу тримає допомога
      // досяжність: нога не довша за себе; ноги не перехрещуються
      const hx = cx + v[0] * trem, hz = cz + v[2] * trem; let dx = X - hx, dz = Z - hz; const l = hyp(dx, dz), mx = lerp(lerp(0.60, 0.50, urg), 0.56, run); if (l > mx) { dx *= mx / l; dz *= mx / l; }
      const sd = (dx * lf[0] + dz * lf[2]) * f.s, cr = clamp((ev - 0.5) * 0.8, 0, 1) * (1 - run) * ((bx * lf[0] + bz * lf[2]) * f.s < -0.3 ? 1 : 0), mn = lerp(0.045, 0.03, run) - 0.38 * cr; if (cr && sd < 0) { dx += fw[0] * 0.17; dz += fw[2] * 0.17; } if (sd < mn) { dx += lf[0] * f.s * (mn - sd); dz += lf[2] * f.s * (mn - sd); }
      if (!cr && !o.swing) { const g = ((hx + dx - o.plant[0]) * lf[0] + (hz + dz - o.plant[2]) * lf[2]) * f.s, k = clamp(0.10 - g, 0, 0.2); dx += lf[0] * f.s * k; dz += lf[2] * f.s * k; }
      this.hlx = hx; this.hlz = hz; this.hly = lerp(0.75, 0.60, urg); return V(hx + dx, 0, hz + dz);
    };
    Q_stand.vtl = vtl; Q_stand.run = run; Q_stand.urg = urg; Q_stand.clum = clum; Q_stand.air = air; Q_stand.period = period; Q_stand.T = T; Q_stand.ideal = ideal; Q_stand.rBh = rBh; Q_stand.rho = rho; Q_stand.DS = DS; Q_stand.w0 = w0; Q_stand.rTc = rTc; Q_stand.rTf = rTf; Q_stand.rSp = rSp; Q_stand.rAh = rAh;
  },
  stand2(dt) { const F = Q_stand.F, sp = Q_stand.sp, run = Q_stand.run, v = Q_stand.v, urg = Q_stand.urg, clum = Q_stand.clum, ev = Q_stand.ev, bx = Q_stand.bx, bz = Q_stand.bz, air = Q_stand.air, period = Q_stand.period, T = Q_stand.T, ideal = Q_stand.ideal, lf = Q_stand.lf, rBh = Q_stand.rBh, rho = Q_stand.rho, vtl = Q_stand.vtl, DS = Q_stand.DS, fw = Q_stand.fw, wl = Q_stand.wl, w0 = Q_stand.w0;
    const start = (f, T) => { const o = F[1 - f.i]; if (o.on && (sp > 1 || (sp > 0.3 && this.lean[0] > 3)) && run < 0.95) { const d = ((this.com[0] - o.plant[0]) * v[0] + (this.com[2] - o.plant[2]) * v[2]) / sp, a = clamp(this.lean[0], 0, 10), r = Math.max(0.02, 0.40 - d), q = a > 0.5 ? (Math.sqrt(sp * sp + 2 * a * r) - sp) / a : r / sp; T = Math.min(T, Math.max(lerp(lerp(0.29, 0.22, clamp(a / 8, 0, 1)), 0.19, urg), q + 0.17 * run)); } // приземлитись раніше, ніж опорна нога вичерпає довжину
      T *= 1 - 0.38 * this.limp[1 - f.i] + 0.24 * this.limp[f.i]; // накульгування: на хворій нозі стоїмо коротше
      f.swing = true; f.t = 0; f.T = T; set3(f.from, f.pos); f.y0 = f.yaw; this.last = f.i; this.steps++; f.tick = 3; f.nx = f.nz = 0; f.ny = f.plant[1]; f.lx = null; f.rate = 1; const a = Math.random() * 6.28, scuff = Math.random() < clum * 0.4 ? 0.22 * clum : 0, e = clum * 0.11 * Math.random(), us = clum * (0.10 + 0.13 * clamp(ev - 0.8, 0, 1)) + scuff; f.scuff = scuff; f.ex = Math.cos(a) * e - (ev > 0.5 ? bx / ev * us : 0); f.ez = Math.sin(a) * e - (ev > 0.5 ? bz / ev * us : 0); }; // збитий крок промахується, недотягує, а часом чіпляє землю
    let need = 0; if (!air && this.jumpT <= 0) {
      const a = F[0], b = F[1], sw = a.swing || b.swing;
      if (!sw) this.dwell += dt; else this.dwell = 0;
      const ovl = lerp(0.72, clamp(period / T, 0.55, 0.8), run) + 0.5 * smooth(0.05, 0.14, this.sag || 0) * (1 - run); // просів — спершу стань на обидві, тоді біжи далі
      let pick = null, bestS = 0; const sw0 = Math.min(a.since, b.since);
      for (const f of F) {
        if (f.swing) continue; const o = F[1 - f.i], id = ideal(f, T), dx = id[0] - f.plant[0], dz = id[2] - f.plant[2]; f.err = hyp(dx, dz);
        let sc = f.err + (this.last !== f.i ? 0.12 : 0) + Math.abs(wrapPi(this.yaw - f.yaw)) * 0.22;
        if (f.b.tipT > 0.12) sc += 0.4; // стопа «висить» — переставити
        const lat = (bx * lf[0] + bz * lf[2]) * f.s; if (ev > 0.5) sc += Math.abs(lat) > 0.5 * ev ? (this.last === f.i && sw0 < 0.6 ? -1 : lat > 0 ? 1 : 0) : (this.last !== f.i ? 0.5 : 0); // бічний поштовх: першою крокує зовнішня нога, друга приставляється
        const xf = ((this.com[0] - f.plant[0]) * v[0] + (this.com[2] - f.plant[2]) * v[2]) / Math.max(sp, 1), go = run > 0.5 ? o.swing && o.t > 0.3 && (xf > rBh || (xf > lerp(0.05, 0.22, smooth(3, 8, -this.lean[0])) && (f.over > 0.035 || !f.on))) : run > 0.4 && o.swing && o.t > ovl; if (!o.on && !go) continue; if (sw && !go) continue; if (!f.on && o.on && run < 0.5 && this.last === f.i && f.since < 0.3 && ev < 1.1 && this.sole(f)[1] - f.to[1] < 0.15) continue;
        if (sc > bestS) { bestS = sc; pick = f; }
      }
      if (!sw) { const a = (F[0].on || !F[1].on ? F[0] : F[1]).plant, b = (F[1].on || !F[0].on ? F[1] : F[0]).plant, dx = b[0] - a[0], dz = b[2] - a[2], l2 = dx * dx + dz * dz, t = l2 > 1e-4 ? clamp(((this.icp[0] - a[0]) * dx + (this.icp[2] - a[2]) * dz) / l2, 0, 1) : 0.5; need = hyp(this.icp[0] - a[0] - dx * t, this.icp[2] - a[2] - dz * t) - rho; } // capture point вийшов за опору
      if (need > 0.015 && pick) bestS = 1;
      const moving = vtl > 0.12 || sp > 0.42 || need > 0.015, thr = moving ? 0.20 : 0.27, lx = moving && pick ? this.limp[pick.i] - this.limp[1 - pick.i] : 0, dw = moving ? lerp(DS, 0, Math.max(run, urg)) * (lx < 0 ? 1 + 0.8 * lx : 1) + Math.max(0, lx) * 0.13 * (1 - Math.max(run, urg)) : 0.08;
      if (pick && !((this.gath || this.quiet) && need < 0.05) && bestS > thr && (this.dwell >= (sw ? 0 : dw) || (REF.on && moving && pick.b.tipT > REF.tip && F[1 - pick.i].on)) && this.legWeak[pick.i ? 0 : 1] < 0.9) start(pick, T);
    }
    {
      const a = F[0], b = F[1], dx = a.plant[0] - b.plant[0], dz = a.plant[2] - b.plant[2], fs_ = FT.bl * (this.fgt || 0), la = dx * lf[0] + dz * lf[2], lo = dx * fw[0] + dz * fw[2] - fs_, G = this.gath, W = hyp(dx, dz), bw_ = this.bow !== null && this.bow.w > 0.5, quiet = !air && wl < 0.1 && vtl < 0.12 && this.calm > 0.55 && this.jumpT <= 0 && !(this.edge > 0.3) && !(this.rt < 0.75);
      this.quiet = quiet && ev < 0.45 && need < 0.05;
      if (G && (!quiet || ev > 0.6 || G.t > 2)) { if (G.f.goal) G.f.goal = null; this.gath = null; this.gathT = 0; }
      else if (G) { G.t += dt; const f = G.f, o = F[1 - f.i]; if (G.go) { if (!f.swing) { f.goal = null; this.gath = null; this.gathT = W > 0.29 && !bw_ ? 0.12 : 0; } }
        else if (!f.swing && !o.swing) { const nw = bw_ ? ARW.feet : W > 0.5 ? W * 0.5 : 0.17, T1 = lerp(0.36, 0.27, smooth(0.3, 0.7, W)), xi = hyp(this.icp[0] - o.plant[0], this.icp[2] - o.plant[2]); // зрушує, коли capture point уже біля опорної ноги або далі перенести вагу не виходить
          if (xi < nw * Math.exp(-w0 * T1) + 0.05 || G.t > 0.32) { start(f, T1); f.ex = f.ez = 0; f.goal = W > 0.5 && fs_ < 0.1 && !bw_ ? [o.plant[0] + dx / W * f.s * nw, 0, o.plant[2] + dz / W * f.s * nw] : [o.plant[0] + (lf[0] * nw + fw[0] * fs_) * f.s, 0, o.plant[2] + (lf[2] * nw + fw[2] * fs_) * f.s]; G.go = 1; } } }
      else if (quiet && need < 0.02 && sp < 0.3 && !a.swing && !b.swing) {
        const ya = Math.abs(wrapPi(this.yaw - a.yaw)), yb = Math.abs(wrapPi(this.yaw - b.yaw)), hang = a.b.tipT > 0.2 ? a : b.b.tipT > 0.2 ? b : null;
        if (la > (bw_ ? ARW.feet + 0.09 : 0.29) || la < (bw_ ? ARW.feet - 0.08 : 0.10) || Math.abs(lo) > 0.2 || Math.max(ya, yb) > 0.5 || hang) { this.gathT = (this.gathT || 0) + dt; if (this.gathT > 0.22) { const da = hyp(this.com[0] - a.plant[0], this.com[2] - a.plant[2]), db = hyp(this.com[0] - b.plant[0], this.com[2] - b.plant[2]); this.gath = { f: hang || (Math.max(ya, yb) > 0.5 && W < 0.29 ? (ya > yb ? a : b) : Math.abs(da - db) < 0.04 ? F[1 - this.last] : da > db ? a : b), t: 0 }; } } else this.gathT = 0; }
    }
  },
  stand3(dt) { const F = Q_stand.F, air = Q_stand.air, w = Q_stand.w, P = Q_stand.P, v = Q_stand.v, sp = Q_stand.sp, lf = Q_stand.lf, fw = Q_stand.fw, run = Q_stand.run, rTc = Q_stand.rTc, rTf = Q_stand.rTf, rBh = Q_stand.rBh, ideal = Q_stand.ideal, wl = Q_stand.wl, w0 = Q_stand.w0, yr = Q_stand.yr, sup = Q_stand.sup, steep = Q_stand.steep;
    // --- рух стоп ------------------------------------------------------------
        for (const f of F) {
      const sole = this.sole(f);
      if (air) {
        // у повітрі: ноги шукають землю
        const g = w.groundAt(P.p[0] + v[0] * 0.12, P.p[2] + v[2] * 0.12, P.p[1], GRD), reach = clamp(P.p[1] - g.y - 0.05, 0.32, 0.86), dn_ = this.hop && v[1] < -0.6, bk_ = this.hop === f.i + 1, tuck = this.hop && !dn_ ? FLOW.htk : dn_ && bk_ ? Math.min(reach, FLOW.hbk) : v[1] > 0.3 ? 0.62 : reach;
        const k = (this.hop ? (bk_ ? -FLOW.hsp : dn_ ? FLOW.hld : FLOW.hsp) : f.s * (v[1] > 0 ? 0.14 : 0.07)) * clamp(sp / 3, 0, 1);
        set3(f.pos, V(P.p[0] + v[0] * 0.07 + lf[0] * f.s * 0.12 + fw[0] * k, P.p[1] - 0.05 - tuck, P.p[2] + v[2] * 0.07 + lf[2] * f.s * 0.12 + fw[2] * k)); f.yaw = this.yaw;
        if (f.b.tipT < 0.02 && v[1] < 0.6 && this.airT > 0.06) { f.swing = false; f.since = 0; set3(f.plant, sole); this.land(f, v); } else f.swing = true, f.t = 0.99, f.rate = 1, set3(f.from, f.pos), set3(f.to, f.pos);
        continue;
      }
      if (this.pu && this.pu.leg && this.pu.i === f.i && this.pu.go) { f.kk = 1; f.goal = null; this.gath = null; this.strikeLeg(f, dt); continue; }
      if (f.kk) { f.kk = 0; f.swing = true; f.t = 0.45; f.T = 0.36; f.rate = 1; f.tick = 3; f.nx = f.nz = 0; f.ny = this.gy; f.lx = null; f.ex = f.ez = 0; f.hgt = f.hgtT = f.lift = 0; set3(f.from, sole); set3(f.to, sole); f.y0 = f.yaw; }
      if (f.swing) {
        if (!F[1 - f.i].on && !F[1 - f.i].swing && f.t > 0.25 && run < 0.5) f.rate = Math.max(f.rate, 1.4); // опори вже немає — ставимо ногу негайно
        let tl = 0; if (run > 0.3) { // коли ця нога справді торкнеться землі: з ходу опорної ноги або з балістики польоту
          const o = F[1 - f.i], nx_ = !o.swing || f.t >= o.t; if (o.swing || !o.on) { const hh = P.p[1] - this.gy - RUN.y + RUN.hy * Math.min(0.6, Math.abs(this.hill || 0)), vy = this.vel[1] - (this.gyv || 0); tl = Math.max(0.01, (vy + Math.sqrt(Math.max(0, vy * vy + 19.62 * hh))) / 9.81); if (!nx_) tl += rTc + rTf; } else tl = Math.max(0, (rBh - ((this.com[0] - o.plant[0]) * v[0] + (this.com[2] - o.plant[2]) * v[2]) / Math.max(sp, 1)) / Math.max(sp, 1.5)) + rTf;
          if (run > 0.5) f.rate = lerp(f.rate, clamp(Math.max(0, 1 - f.t) * f.T / tl, 0.1, 2.2), 0.5); }
        f.t += dt / f.T * f.rate; const trem = lerp(Math.max(0, 1 - f.t) * f.T, tl, run > 0.5 ? run : 0);
        if (f.t < 0.82 || (run > 0.5 && tl > 0.06)) {
          const id = ideal(f, trem), gl_ = f.goal; if (gl_) { id[0] = gl_[0]; id[2] = gl_[2]; } const o = F[1 - f.i], y0 = o.swing ? this.gy : o.plant[1];
          if (!(f.tick = (f.tick + 1) & 3)) this.foothold(f, id, y0, P, run, wl > 0.1); // шукаємо цілу опору: не край сходинки, не порожнеча, не за стіною
          id[0] += f.nx; id[2] += f.nz; const y = f.ny;
          if (!f.goal && run < 0.5 && !(this.terr > 0.3) && hyp(f.nx, f.nz) > 0.03 && trem > 0.03) { // опора ближче або далі за ідеал — підлаштовуємо мить приземлення
            const ax = this.icp[0] - this.qx, az = this.icp[2] - this.qz, l = hyp(ax, az); if (l > 0.03) { const B = ((id[0] - this.obx - this.qx) * ax + (id[2] - this.obz - this.qz) * az) / l, t = B > l ? Math.log(B / l) / w0 : 0; f.rate = lerp(f.rate, clamp(trem / Math.max(t, 0.02), 0.65, 1.7), 0.15); }
          } else if (run <= 0.5) f.rate = lerp(f.rate, 1, 0.1);
          // перевіряємо край сходинки: не ставимо п'яту на ребро
          const t = f.t < 0.08 ? 1 : damp(26, dt); f.to[0] += (id[0] - f.to[0]) * t; f.to[2] += (id[2] - f.to[2]) * t; f.to[1] = y; f.gb = f.nb || w.ground; f.y1 = this.yaw + clamp(yr * 0.12, -0.4, 0.4) + f.s * 0.09;
        }
        { const hx = this.com[0] + v[0] * trem, hz = this.com[2] + v[2] * trem; f.need = f.to[1] - this.gy + TIP + 0.05 + Math.sqrt(Math.max(0.2, (LEG * 0.985) ** 2 - (f.to[0] - hx) ** 2 - (f.to[2] - hz) ** 2)); } // висота таза, з якої нога дістане до землі
        const s = clamp(f.t, 0, 1), sc_ = clamp(s / lerp(0.97, f.to[1] > f.from[1] + 0.05 ? 0.80 : 0.90, smooth(0.07, 0.16, f.hgt || 0)), 0, 1), fst = clamp((sp - 3.2) / 2.8, 0, 1), sl_ = Math.min(1, s + REF.lag * run / f.T * f.rate * smooth(REF.la, REF.la + 0.3, s)), sw_ = REF.on ? lerp(tab(SW.we, sc_), lerp(tab(SW.re, sl_), tab(SW.fe, sl_), fst), run) : sc_ * sc_ * (3 - 2 * sc_), e = run > 0.05 ? leadCap(f, this.com, sw_, lerp(1.2, lerp(FLOW.lead, FLOW.leadUp, clamp((this.hill || 0) / 0.36, 0, 1)), run) - 0.45 * run * smooth(3, 8, -this.lean[0]) * (1 - smooth(0.8, 3.2, sp))) : sw_, hgt = (lerp(0.045 - 0.008 * clamp(sp, 0, 2), 0.12 * clamp(sp / 5, 0.45, 1), run)) ;
        const fl = clamp(sp / 1.3, 0, 1), heel = (lerp(0.06 * fl, 0.24 * clamp(sp / 5, 0.3, 1), run)) * Math.exp(-(((s - lerp(0.20, 0.36, run)) / lerp(0.15, 0.2, run)) ** 2)), bump = Math.sin(Math.PI * Math.pow(s, 0.8)); f.pos[0] = lerp(f.from[0], f.to[0], e); f.pos[2] = lerp(f.from[2], f.to[2], e);
        if (!(f.tick & 1) || f.t < 0.05) { let q = 0; for (let i = 0; i < 5; i++) { const k = ARCK[i]; if (k < e - 0.06) continue; const g = w.groundAt(lerp(f.from[0], f.to[0], k), lerp(f.from[2], f.to[2], k), Math.max(f.from[1], f.to[1]) + 0.35, GRD).y + FLOW.margin * (i === 4 ? 0.4 : 1) - lerp(f.from[1], f.to[1], k); if (g > q * ARCB[i]) q = g / ARCB[i]; } f.hgtT = Math.min(q, 0.42); }
        f.hgt = f.t < 0.03 ? f.hgtT : lerp(f.hgt || 0, f.hgtT || 0, damp(f.hgtT > f.hgt ? 30 : 10, dt)); const arch = Math.sin(Math.PI * Math.pow(clamp(e, 0, 1), 0.75));
        f.pos[1] = lerp(f.from[1], f.to[1], e) + (REF.on ? Math.max(arch * f.hgt, lerp(Math.max(tab(SW.wh, s) * REF.wh, bump * 0.03) * fl, lerp(tab(SW.ry, sl_) * REF.rh, tab(SW.fy, sl_) * REF.fh, fst) * clamp(sp / 3, 0.4, 1), run)) : Math.max(bump * hgt, arch * f.hgt) + heel * smooth(0, 0.12, s)) - 0.08 * smooth(sup ? 0.95 : 0.88, sup ? 1.2 : 1.08, f.t) * (sup || v[1] < -0.2 ? 1 : 0.3); // наприкінці маху нога сама тягнеться до землі
        { const o = F[1 - f.i], op = o.swing ? this.sole(o) : o.plant, ax = f.pos[0] - op[0], az = f.pos[2] - op[2], lo = ax * fw[0] + az * fw[2], la = (ax * lf[0] + az * lf[2]) * f.s, tl = ((f.to[0] - op[0]) * lf[0] + (f.to[2] - op[2]) * lf[2]) * f.s, cross = 1 - smooth(0.02, 0.08, tl), g = smooth(0, 0.2, s) * (o.swing ? 0.5 : 1), k = clamp(0.125 - la, 0, 0.3) * (1 - smooth(0.10, 0.26, Math.abs(lo))) * g * (1 - cross), kf = clamp(0.17 - lo, 0, 0.34) * (1 - smooth(0.10, 0.2, Math.abs(la))) * g * cross * (lo < -0.17 ? 0 : 1); f.pos[0] += lf[0] * f.s * k + fw[0] * kf; f.pos[2] += lf[2] * f.s * k + fw[2] * kf; } // в обхід опорної ноги
        { let y = -9; if (s > 0.04 && s < 0.85) for (const k of STEPK) { const q = w.groundAt(f.pos[0] + (f.to[0] - f.pos[0]) * k, f.pos[2] + (f.to[2] - f.pos[2]) * k, Math.max(f.from[1], f.to[1]) + 0.3, GRD).y; if (q > y) y = q; } // ребро, що просто перед носком
          const flat = y < Math.min(f.from[1], f.to[1]) + 0.05, up = flat ? 0 : clamp(y + 0.07 * (1 - smooth(0.55, 0.85, s)) - f.pos[1], 0, 0.45); f.lift = s < 0.03 ? 0 : (f.lift || 0) + (up - (f.lift || 0)) * damp(up > (f.lift || 0) ? 45 : 12, dt); f.pos[1] += f.lift; }
        f.yaw = f.y0 + wrapPi(f.y1 - f.y0) * e;
        if ((f.t > 0.72 && f.b.tipT < 0.02 && (sole[1] < f.to[1] + 0.05 || (steep > 0.5 && f.t > 0.95) || (run > 0.5 && sole[1] < w.groundAt(sole[0], sole[2], sole[1] + 0.2, GRD).y + 0.03))) || f.t > (F[1 - f.i].on && f.to[1] < f.from[1] - 0.05 && sole[1] > f.to[1] + 0.03 ? 2 : 1.25)) { f.swing = false; f.since = 0; set3(f.plant, sole); f.plant[1] = Math.min(sole[1], f.to[1] + 0.02); this.onStep && this.onStep(f, sp); if (f.b.tipT > 0.05) f.lost = 0; }
        if (f.t < 0.7 && this.calm > 0.55 && !f.wall) { f.b.noStatic = true; } // злагоджений мах не чіпляє сходинки; збитий — чіпляє
      } else {
        // опорна стопа: якір повільно слідує за реальною стопою
        const k = f.b.tipT < 0.05 ? damp(5, dt) : 0; f.plant[0] += (sole[0] - f.plant[0]) * k + f.gb.v[0] * dt; f.plant[2] += (sole[2] - f.plant[2]) * k + f.gb.v[2] * dt; if (f.b.tipT > 0.02 && f.b.tipT < 0.6 && run < 0.5) f.plant[1] = Math.max(Math.min(f.plant[1], sole[1]) - 0.35 * dt, sole[1] - 0.05); else f.plant[1] += (Math.min(sole[1], f.plant[1] + 0.02) - f.plant[1]) * damp(8, dt);
        const g = w.groundAt(f.plant[0], f.plant[2], f.plant[1] + 0.25, GRD); f.gb = g.body; f.mu = g.mu < 0.3 ? Math.sqrt(g.mu * 1.25) : 1; this.slick = lerp(this.slick || 0, g.mu < 0.3 ? 1 : 0, damp(5, dt));
        if (f.b.tipT < 0.05) f.plant[1] += (sole[1] - f.plant[1]) * damp(30, dt); // стоїть на ребрі: висота — фактична, а не та, що під центром стопи
        else if (f.plant[1] < g.y || f.plant[1] > g.y + 0.03) f.plant[1] = lerp(f.plant[1], Math.max(g.y, f.plant[1] - 0.05), 0.3);
        set3(f.pos, f.plant);
        // опорна нога не дістає — кінчик відривається від землі, а не тягне таз униз
        const hip = add(P.p, qrot(P.q, V(f.s * HIP_X, HIP_Y - 0.97, 0))), L = len(sub(this.ankle(f.plant), hip)); f.over = Math.max(0, L - LEG * 0.995); f.ext = L / LEG;
      }
    }
  },
  stand4(dt) { const air = Q_stand.air, F = Q_stand.F, steep = Q_stand.steep, run = Q_stand.run, P = Q_stand.P, w = Q_stand.w, sp = Q_stand.sp, vtl = Q_stand.vtl, ctrl = Q_stand.ctrl, urg = Q_stand.urg, S = Q_stand.S, sup = Q_stand.sup, E = Q_stand.E, v = Q_stand.v, dvx = Q_stand.dvx, evx = Q_stand.evx, dvz = Q_stand.dvz, evz = Q_stand.evz, rBh = Q_stand.rBh, rSp = Q_stand.rSp, rTf = Q_stand.rTf, rAh = Q_stand.rAh;
    if (!air) { // рівень таза: вниз опускаємось разом з маховою ногою, вгору — лише після того, як вона стала
      const sf = F[0].swing ? F[0] : F[1].swing ? F[1] : null; let ty;
      if (sf && !F[1 - sf.i].swing) { const a = F[1 - sf.i].plant[1], b = sf.to[1]; ty = b < a - 0.02 ? lerp(a, b, 0.25 + 0.75 * smooth(0.25, 0.8, sf.t)) : lerp(a, b, 0.2 * smooth(0.6, 1, sf.t)); } else { const a = F[0].swing ? F[0].to[1] : F[0].plant[1], b = F[1].swing ? F[1].to[1] : F[1].plant[1]; ty = Math.min(a, b) + 0.35 * Math.abs(a - b); }
      const dy = clamp((ty - this.gy) * 11, lerp(lerp(-1.7, -0.95, steep), -2.6, run), lerp(0.9, 2.2, run)) * dt * (1 - run), gy0 = this.gy; this.gy += dy; this.gyv = lerp(this.gyv || 0, dy / dt, 0.3); const up = Math.max(F[0].swing ? F[0].to[1] : F[0].plant[1], F[1].swing ? F[1].to[1] : F[1].plant[1]) - this.gy;
      const uneven = Math.abs((F[0].swing ? F[0].to[1] : F[0].plant[1]) - (F[1].swing ? F[1].to[1] : F[1].plant[1])) > 0.045 ? 1 : 0; this.terr = clamp((this.terr || 0) + (uneven ? 8 : -1.6) * dt, 0, 1); // нерівна опора: у спокійній ході допомоги більше, після удару вона зникає разом із самовладанням
      this.climb = lerp(this.climb || 0, clamp(up / 0.22, 0, 1), damp(6, dt)); this.terr = Math.max(this.terr, steep, run * smooth(0.08, 0.22, this.slope));
    } else this.gyv = 0;
    if (air) this.gy = Math.min(this.gy, P.p[1] - 0.6);
    else if (run > 0.02) { const gA = this.gy, H = d => w.groundAt(this.com[0] + this.vel[0] * d, this.com[2] + this.vel[2] * d, this.gy + 0.8, GRD).y, yf = H(0.07), yb = H(-0.05), y = Math.min((H(0) + yf + yb) / 3, P.p[1] - 0.58), gv = Math.abs(yf - yb) < 0.5 ? clamp((yf - yb) / 0.12, -2.6, 2.6) : 0; this.gvS = lerp(this.gvS || 0, gv, damp(16, dt)); if (Math.abs(y - this.gy) < 0.6) this.gy += clamp(this.gvS + (y - this.gy) * 11, -3, 3) * run * dt; else if (y < this.gy) this.gy = lerp(this.gy, Math.max(y, Math.min(this.gy, P.p[1] - RUN.y)), run); this.gyv = lerp(this.gyv, y < this.gy - 0.6 ? 0 : this.gvS + (y - this.gy) * 4, run); } // у бігу рівень землі — той, що просто під тілом

    // --- сила опори -------------------------------------------------------------
    const load = clamp(1 - 0.55 * Math.max(...this.legWeak.map((x, i) => F[i].on ? x : 0)), 0.2, 1) * this.nm.legs;
    let arc = 0.950; for (const f of F) if (f.on) { const dx = P.p[0] - f.plant[0], dz = P.p[2] - f.plant[2]; arc = Math.min(arc, f.plant[1] - this.gy + TIP + 0.05 + Math.sqrt(Math.max(0.3, (LEG * 0.985) ** 2 - dx * dx - dz * dz))); }
    { const lo = 0.950 - 0.050 * clamp(sp / 1.4, 0, 1) - 0.12 * (1 - smooth(0.1, 0.5, sp + vtl)); arc = lerp(Math.max(arc, lo), 0.918, Math.max(run, 0.6 * steep)); const a0 = this.arc ?? arc; this.arc = lerp(a0, arc, damp(22, dt)); this.arcv = lerp(this.arcv || 0, clamp((this.arc - a0) / dt, -0.45, 0.45) * (1 - run) * ctrl, damp(25, dt)); }
    let hd = this.arc - this.nm.dip - (this.xd || 0) - 0.05 * urg - 0.10 * (1 - S), h = P.p[1] - this.gy;
    hd -= (this.rx ? this.rx.dip * smooth(0, 0.12, this.rx.t) * smooth(1, 0.5, this.rx.t / this.rx.d) : 0) + 0.09 * (F[0].on && !F[1].on ? this.limp[0] : F[1].on && !F[0].on ? this.limp[1] : 0);
    for (const f of F) if (f.swing && !air && f.need) hd = lerp(hd, Math.min(hd, f.need), smooth(lerp(0.5, 0.05, Math.max(run, steep, urg)), lerp(0.95, 0.6, Math.max(run, steep, urg)), f.t) * (1 - 0.7 * run));
    // стрибок: на бігу нога стоїть якусь десяту секунди, тож натискання чекає найближчої опори, присід коротший, а щойно відірвався — ще встигає відштовхнутись
    const late = sp > 2 && !sup && this.noSup < HOP.late; if (this.jumpT > 0) { this.jumpT -= dt; hd -= lerp(0.17, 0.08, run); if (late || this.jumpT <= 0 && sup) { this.jumpT = 0; this.leap(); } }
    if (this.jump && this.jumpT <= 0) this.jumpQ = HOP.wait; this.jump = false;
    if (this.jumpQ > 0) { this.jumpQ -= dt; if (this.jumpT <= 0 && this.calm > 0.5) { if (sup) { this.jumpT = lerp(HOP.T[0], HOP.T[1], run); this.jumpQ = 0; } else if (late && this.vel[1] < 1.5) { this.jumpQ = 0; this.leap(); } } }
    hd -= this.crouch = (this.crouch || 0) * Math.exp(-3.5 * dt);
    if (this.rise != null) { this.rise = Math.max(this.rise, Math.min(h, hd)) + dt * 0.8 * (1 + 1.6 * E) * smooth(0, 0.5, this.calm) * smooth(-0.2, 0.55, this.upC[1]); if (this.rise >= hd) this.rise = null; else hd = Math.max(0.45, this.rise + 0.03); }
    const wk = REF.on * (1 - run) * ctrl * (1 - urg) * (1 - steep) * smooth(0.35, 0.8, sp) * smooth(0.35, 0.8, vtl) * (this.rise == null && this.jumpT <= 0 && !air ? 1 : 0); let hT = 0, vT = 0, aT = 0;
    if (wk > 0) { const sf = F[0].swing ? F[0] : F[1].swing ? F[1] : null, Pd = Q_stand.period, om = 6.2832 / Pd, L = Math.min(0.9, sp * Pd) / 2, lo = TIP + 0.05 + Math.sqrt(Math.max(0.3, (LEG * REF.ll) ** 2 - L * L)), top = Math.max(lo + 0.005, REF.top), A = (top - lo) / 1.81, a = 6.2832 * ((sf ? Q_stand.DS + Math.min(1, sf.t) * Q_stand.T : Math.min(this.dwell, Q_stand.DS)) / Pd - REF.psi), off = hd - this.arc; hT = top - A + A * REF.hb - A * (Math.cos(a) + REF.hb * Math.cos(2 * a)) + Math.min(0, off); vT = A * om * (Math.sin(a) + 2 * REF.hb * Math.sin(2 * a)); aT = A * om * om * (Math.cos(a) + 4 * REF.hb * Math.cos(2 * a)); }
    this.sag = hd - h; let gx = 0, gz = 0, gyf = 0; const kq = this.pu && this.pu.leg && (this.pu.go || (this.pu.near ?? 9) < 0.3) ? F[1 - this.pu.i] : null;
    if (sup) {
      const str = S * load * Math.min(1.2, TUNE.muscle);
      // горизонталь: чого хочемо; скільки з цього можливо, вирішить розподіл сил
      if (kq && !kq.swing) { const b = this.wf || 0; gx = clamp((kq.plant[0] + this.fwd[0] * b - this.com[0]) * 30 - v[0] * 8, -4.5, 4.5); gz = clamp((kq.plant[2] + this.fwd[2] * b - this.com[2]) * 30 - v[2] * 8, -4.5, 4.5); } else if (this.gath) { const f = this.gath.f, o = F[1 - f.i], q = this.gath.go && f.goal ? 0.35 : 0.12, ax = o.plant[0] + (f.pos[0] - o.plant[0]) * q, az = o.plant[2] + (f.pos[2] - o.plant[2]) * q; gx = clamp((ax - this.com[0]) * 24 - v[0] * 5, -3, 3); gz = clamp((az - this.com[2]) * 24 - v[2] * 5, -3, 3); } else if (vtl < 0.12 && !F[0].swing && !F[1].swing) { const mx = (F[0].plant[0] + F[1].plant[0]) / 2 + this.fwd[0] * (this.wf || 0) + this.left[0] * (this.wl || 0), mz = (F[0].plant[2] + F[1].plant[2]) / 2 + this.fwd[2] * (this.wf || 0) + this.left[2] * (this.wl || 0); gx = (mx - this.com[0] - (this.hasLoad ? this.Ls[0] : 0)) * 26 - v[0] * 9; gz = (mz - this.com[2] - (this.hasLoad ? this.Ls[1] : 0)) * 26 - v[2] * 9; } else { const kv = lerp(6, RUN.kv, run); gx = dvx / dt * 0.8 - evx * kv; gz = dvz / dt * 0.8 - evz * kv; }
      const lim = lerp(2.5, lerp(6, GAIN.rF, run), S * S) * load, gl = hyp(gx, gz); if (gl > lim) { gx *= lim / gl; gz *= lim / gl; } this.adx = gx; this.adz = gz;
      // вертикаль: у бігу — імпульсний профіль (з фазою польоту), у ходьбі — пружина висоти
      const st = F[0].on && F[1].on ? null : F[0].on ? F[0] : F[1], xs = st ? ((this.com[0] - st.plant[0]) * v[0] + (this.com[2] - st.plant[2]) * v[2]) / Math.max(sp, 1) : 0, ry = RUN.y - RUN.hy * Math.min(0.6, Math.abs(this.hill || 0)), tau = Math.max(0.045, (rBh * FLOW.tpt - xs) / rSp), so = st ? F[1 - st.i] : null, fl_ = so && so.swing ? clamp((1 - so.t) * so.T / 1.6 - tau, 0.6 * rTf, 0.24) : rTf, brk = smooth(3, 8, -this.lean[0]), vy1 = 4.905 * fl_ * (1 - 0.9 * brk) + clamp((ry - 0.03 * brk - h) * FLOW.hk, -0.4, 0.9); let pulse = 9.81 + clamp((vy1 - v[1] + this.gyv) / lerp(tau, 0.07, Math.max(brk, smooth(1, 2.2, this.gyv - v[1]))), -lerp(9, FLOW.bmin, brk), 28) * Math.max(brk, smooth(0.8, 1.8, this.gyv - v[1]), smooth(-0.15, 0.2, (xs + rAh) / (rAh + rBh)));
      if (REF.on && st && run > 0) { const x = clamp((xs + rAh) / (rAh + rBh), 0, 1), Tc = Q_stand.rTc, Tf = lerp(rTf, fl_, x), g = 9.81, Ak = 1.5708 * g * (Tc + Tf) / Tc, q = Ak * Tc / Math.PI, hr = ry + Tc * (-g * Tf / 2 * x - g * Tc * x * x / 2 + q * (x - Math.sin(Math.PI * x) / Math.PI)), vr_ = -g * Tf / 2 - g * Tc * x + q * (1 - Math.cos(Math.PI * x)), f_ = REF.rg * Ak * Math.sin(Math.PI * x) + (hr - h) * REF.rkp + (vr_ + this.gyv - v[1]) * REF.rkd, nd = g + (vy1 + this.gyv - v[1]) / Math.max(tau, 0.04); pulse = lerp(clamp(Math.max(f_, lerp(f_, nd, REF.cl * smooth(REF.c0, REF.c0 + 0.3, x))), 1, 38), pulse, brk); }
      const rv = st ? run * (1 - smooth(0.02, 0.12, xs - rBh)) * (1 - smooth(0.24, 0.34, hd - h)) : 0; gyf = lerp(9.81, pulse, rv) + (1 - rv) * ((clamp((hd - h) * 8.5, -2.2, lerp(0.75, FLOW.up2, Math.max(run * (1 - brk), smooth(0.06, 0.16, hd - h)))) + this.gyv + this.arcv - v[1]) * 21); if (wk > 0) gyf = lerp(gyf, 9.81 + clamp(aT + (hT - h) * REF.kp + (vT + this.gyv - v[1]) * REF.kd, -7, 10), wk);
      if (st && FLOW.tpr) { const k = 1 - FLOW.tpr * run * (1 - brk) * smooth(0.65, 1, xs / rBh); gyf *= k; gx *= k; gz *= k; }
      gyf = clamp(gyf, 0, lerp(30, 38, run)) * lerp(0.25, 1, Math.min(1, str * 1.15));
    }
    Q_stand.gyf = gyf; Q_stand.gx = gx; Q_stand.gz = gz; Q_stand.hd = hd; Q_stand.load = load; Q_stand.h = h;
  },
  stand5(dt) { const sup = Q_stand.sup, run = Q_stand.run, F = Q_stand.F, gyf = Q_stand.gyf, w = Q_stand.w, E = Q_stand.E, air = Q_stand.air, dvx = Q_stand.dvx, dvz = Q_stand.dvz, P = Q_stand.P, hd = Q_stand.hd, fw = Q_stand.fw, lf = Q_stand.lf, yr = Q_stand.yr, sp = Q_stand.sp, vtl = Q_stand.vtl, wl = Q_stand.wl, C = Q_stand.C, v = Q_stand.v, S = Q_stand.S, load = Q_stand.load, m = Q_stand.m; let gx = Q_stand.gx, gz = Q_stand.gz;
    if (sup && run > 0) { let px = 0, pz = 0, n = 0; for (const f of F) if (f.on) { px += f.plant[0]; pz += f.plant[2]; n++; } const k = run * RUN.slip * gyf / Math.max(0.6, this.com[1] - this.gy); gx += (this.com[0] - px / n) * k; gz += (this.com[2] - pz / n) * k; } // сила крізь центр мас: не перекидає тулуб
    this.sup = sup;

    const trunk = (a, b) => { const T = this.trunkMoment(a, b, GAIN.kp, GAIN.kd), sw = F[0].swing ? 0 : F[1].swing ? 1 : -1; if (sw >= 0) { const q = this.j[J_HIP + sw * 2].mi, k = 0.7 / w.h; T[0] += q[0] * k; T[1] += q[1] * k; T[2] += q[2] * k; } return T; };
    if (E > 0) { // сила розподілена за масою, тож не крутить тіло
      const g = E * smooth(0.2, 0.55, this.calm) * (this.stun > 0 || this.nm.zap ? 0 : 1) * (this.nm.stag ? 0.5 : 1) * (air && !(this.rest > 0.03) ? 0.3 : 1) * (1 - 0.7 * (this.slick || 0)), k = 9, rs = E > 0.3 && this.rest > 0.03, mx = (air && !rs ? 6 : 13) * g; let hx = (this.vt[0] - (this.vel[0] - this.vs[0])) * k * g + dvx / dt * 0.5 * g, hz = (this.vt[1] - (this.vel[2] - this.vs[2])) * k * g + dvz / dt * 0.5 * g; const l = hyp(hx, hz); if (l > mx) { hx *= mx / l; hz *= mx / l; } let hy = 0; if (this.jumpT <= 0) { const hr = P.p[1] - w.groundAt(P.p[0], P.p[2], P.p[1], GRD).y, dn = lerp(hd, RUN.y - RUN.hy * Math.min(0.6, Math.abs(this.hill || 0)) - 0.05 * smooth(3, 8, -this.lean[0]), run) - 0.04 - hr; if (dn > 0 && hr > 0.25) hy = clamp((Math.min(dn * 5, FLOW.hv) + this.gyv - this.vel[1]) * 16, 0, 16) * g; } if (rs) hy = Math.max(hy, 13 * g); this.hand2 = hyp(hx, hz); if (!this.carry && !this.towing && !this.holding) for (const b of this.b) b.force([hx * b.m, hy * b.m, hz * b.m]);
    }
    // --- орієнтація корпусу ------------------------------------------------------
    const afx = dvx / dt, afz = dvz / dt, k = damp(9, dt); this.lean[0] += ((afx * fw[0] + afz * fw[2]) - this.lean[0]) * k; this.lean[1] += ((afx * lf[0] + afz * lf[2]) * 0.6 + yr * sp * 0.55 - this.lean[1]) * k;
    const te = this.teeter || 0, lp = -te * clamp(((this.icp[0] - this.com[0]) * fw[0] + (this.icp[2] - this.com[2]) * fw[2]) * 1.4, -0.35, 0.35) + clamp(this.lean[0] * (this.lean[0] > 0 ? 0.032 : 0.022), -0.22, 0.32) + clamp((this.hill || 0) * (this.hill > 0 ? 0.36 : 0.22), -0.10, 0.22) + 0.012 * sp + RUN.lean * run + (this.jumpT > 0 ? 0.3 : 0) + this.crouch * 1.2, lr = -clamp(this.lean[1] * lerp(0.05, 0.058, run), -0.36, 0.36) + te * clamp((this.icp[0] - this.com[0]) * lf[0] + (this.icp[2] - this.com[2]) * lf[2], -0.3, 0.3);
    const qh = 1 - HEFT.calm * Math.min(1, this.hvy || 0); const X = this.rx, xe = X ? Math.sin(Math.PI * Math.min(1, Math.pow(X.t / X.d, 0.45))) : 0, lm = this.limp[0] - this.limp[1], lb = Math.abs(lm) * (F[lm > 0 ? 0 : 1].on && !F[lm > 0 ? 1 : 0].on ? 1 : 0.25); this.lmp = lerp(this.lmp || 0, lb, damp(14, dt)); // різкий старт, повільний спад
    const rPit = (X ? X.pit * xe : 0) + this.nm.pit + (this.xp || 0) + 0.26 * this.lmp + 0.07 * Math.abs(lm), rTw = (X ? X.tw * xe : 0) + (this.xw || 0), rRoll = (X ? X.roll * xe : 0) + this.nm.roll + (this.xr || 0) - 0.27 * Math.sign(lm) * this.lmp - 0.04 * lm;
    const df = clamp(((F[0].pos[0] - F[1].pos[0]) * fw[0] + (F[0].pos[2] - F[1].pos[2]) * fw[2]), -0.9, 0.9), tw = -df * (REF.on ? lerp(REF.pw, REF.pr, run) : lerp(0.22, 0.32, run)), tc = REF.on ? df * lerp(REF.cw, REF.cr, run) : -tw * 0.75;
    const hipRoll = (F[0].swing && !F[1].swing ? 1 : F[1].swing && !F[0].swing ? -1 : 0) * (REF.on ? -lerp(REF.hw, REF.hrn, run) * smooth(0.2, 1, sp) - 0.035 * (1 - smooth(0.2, 1, sp)) : -0.035); this.hr = lerp(this.hr || 0, hipRoll, damp(12, dt));
    const swayT = this.t * 0.5 + this.noise, idle = 1 - clamp(sp * 2 + vtl, 0, 1);
    let qp = qmul(qY(this.yaw + tw + (this.xh || 0)), qmul(qZ(lr * qh * 0.7 + this.hr + (this.pu && this.pu.leg ? 0.75 * (this.xr || 0) : 0) + Math.sin(swayT) * 0.015 * idle), qX(lp * qh * 0.55 + rPit * 0.4))), qc = qmul(qY(this.yaw + tc + rTw + clamp(wl > 0.1 && !this.twa ? wrapPi(Math.atan2(this.want[0], this.want[1]) - this.yaw) * 0.4 : 0, -0.32, 0.32)), qmul(qZ(lr * qh + rRoll - REF.on * REF.ro * (this.hr || 0) * smooth(0.2, 1, sp)), qX(lp * qh * 1.1 + rPit + Math.sin(this.t * 1.7) * 0.008)));
    if (this.rt < 0.75) { this.rt += dt * (len(qlog(qmul(this.rq[2] || qc, qconj(C.q)))) > 0.5 ? 0.45 : 1) * (1 + 1.2 * E); const e = smooth(-0.08, 0.75, this.rt); qp = qnlerp(this.rq[0], qp, e); qc = qnlerp(this.rq[1], qc, e); this.rq[2] = qc.slice(); } // щойно встав: розгинається поступово
    this.dev = Math.max(Math.acos(clamp(this.upC[1], -1, 1)), 0.85 * Math.acos(clamp(this.upP[1], -1, 1))) - Math.abs(lp) - Math.abs(lr) - Math.abs(rPit) - Math.abs(rRoll);
    // спіткнувся сам, без удару: ловимо рівновагу міцніше, щоб не падати на рівному місці
    const trip = this.stagD ? 0 : smooth(0.85, 1, this.calm) * smooth(0.24, 0.6, Math.max(Math.acos(clamp(this.upC[1], -1, 1)), 0.85 * Math.acos(clamp(this.upP[1], -1, 1))) - Math.abs(lp) - Math.abs(lr) - Math.abs(rPit) - Math.abs(rRoll)) * (this.rt < 0.75 ? 0 : 1);
    const bud = (air ? (v[1] > -5 ? 1.3 : 0.5) : 1) * (S * S * (1 + RUN.bud * run + Math.max(GAIN.terr * (this.terr || 0), GAIN.man * this.man) + GAIN.save * trip + (this.rt < 0.75 ? 1.6 : 0)) + GAIN.stag * (this.stagD ? 1 - smooth(0.45, 1, this.stagT / this.stagD) : 0)) * TUNE.assist * (1 + 2.2 * E * smooth(0.2, 0.55, this.calm)) * (1 - 0.85 * (1 - 0.6 * E) * (this.slick || 0)) * (1 - 0.94 * (1 - 0.7 * E) * (this.edge || 0)) * (1 - FELL.on * FELL.help * Math.min(1, (this.lose || 0) * 1.5)); this.bud0 = ASSIST * bud * (1 + HEFT.bud * Math.min(1, this.hvy || 0));
    if (sup) {
      const Td = trunk(qp, qc), cap = lerp(2400, 3300, run) * lerp(0.35, 1, S) * load * (1 - FELL.on * FELL.leg * (this.lose || 0)); this.supBegin(); for (const f of F) if (f.on) { const o = F[1 - f.i]; if (REF.on && o.on && o.b.tipT < 0.005 && (f.b.tipT > REF.tip || (f.ext > REF.ext && f.ext > o.ext))) continue; this.supLeg(f, cap); }
      if (this.hasLoad) { const L = this.Le, T = this.Lt; this.supSolve(V(gx * m - L[0], Math.max(0, gyf * m - L[1]), gz * m - L[2]), V(Td[0] - T[0], Td[1] - T[1], Td[2] - T[2]), this.bud0, GAIN.wa); } else this.supSolve(V(gx * m, gyf * m, gz * m), Td, this.bud0, GAIN.wa); this.supApply();
    } else this.grf = Z3();
    { const k = this.pu || this.spT > 0 ? 3 : 1; this.rootSet(this.root, qp, 1200 * k, 95 * k, this.bud0 * 0.55 * k); this.rootSet(this.rootC, qc, 900 * k, 75 * k, this.bud0 * 0.45 * k); for (const [R, q, i] of [[this.root, qp, 0], [this.rootC, qc, 1]]) { const L = this.wq_ || (this.wq_ = [null, null]), o = L[i]; if (this.pu) { if (o) { const d = qlog(qmul(q, qconj(o))), l = len(d) / dt; set3(R.wt, l > 25 ? V(0, 0, 0) : mul(d, 0.9 / dt)); } L[i] = q.slice(); } else if (o) { R.wt.fill(0); L[i] = null; } } }
    // --- хребет і голова
    const rel = qlog(qmul(qconj(qp), qc)), hs = qmul(qY(rel[1] / 2), qmul(qZ(rel[2] / 2), qX(rel[0] / 2))); this.set(J_SP1, hs); this.set(J_SP2, hs);
  },
  stand6(dt) { const air = Q_stand.air, F = Q_stand.F, wl = Q_stand.wl, w = Q_stand.w, ev = Q_stand.ev, run = Q_stand.run, vtl = Q_stand.vtl, evx = Q_stand.evx, fw = Q_stand.fw, evz = Q_stand.evz, lf = Q_stand.lf, sp = Q_stand.sp, hurt = Q_stand.hurt, S = Q_stand.S, v = Q_stand.v, E = Q_stand.E, sup = Q_stand.sup, P = Q_stand.P, h = Q_stand.h;
    this.head(dt, 1);
    // --- ноги -----------------------------------------------------------------------
    this.legs(dt, air);
    // --- руки ------------------------------------------------------------------------
    const tilt = Math.acos(clamp(this.upC[1], -1, 1)), mid = V((F[0].pos[0] + F[1].pos[0]) / 2, 0, (F[0].pos[2] + F[1].pos[2]) / 2), off = hyp(this.icp[0] - mid[0], this.icp[2] - mid[2]);
    { let e = 0; if (!air && wl < 0.1) { const I = this.icp, y = this.gy - 0.6; if (w.groundAt(I[0], I[2], this.gy + 0.4, GRD).y < y || F.some(f => f.swing && f.edge)) e = 1; } if (this.edge > 0.2) e = 1; this.teeter = lerp(this.teeter || 0, e, damp(e ? 16 : 3.5, dt)); }
    const ut = clamp(Math.max(this.teeter * 0.95,(ev - 0.55 - 0.7 * run) / 1.3, this.rt < 0.8 ? 0 : (tilt - 0.3 - run * Math.min(0.36, Math.abs(this.lean[1]) * 0.058)) / 0.5, vtl < 0.3 ? (off - 0.2) / 0.35 : 0, air && this.airT > 0.15 ? 0.6 : 0, (0.75 - this.calm) * 1.2), 0, 1); this.unstable += (ut - this.unstable) * damp(ut > this.unstable ? 14 : 3, dt);
    const U = this.unstable, ph = this.t * 9, evf = clamp((evx * fw[0] + evz * fw[2]) * 0.5, -1, 1), evl = clamp((evx * lf[0] + evz * lf[2]) * 0.5, -1, 1);
    { // маятник рук: іде зі швидкістю кроків, а на початку кожного маху ноги м'яко підганяється під неї (ліва нога — 0, права — пів оберту)
      let r = this.gpr || 1; const t = this.gpt = (this.gpt ?? 9) + dt; if (!air) for (const f of F) if (f.swing && this.gpl !== f.i && f.t < 0.5) { if (t < 0.9 && t > 0.08) r = lerp(r, 0.5 / t, 0.6); else if (t >= 0.9) this.gp = f.i * 0.5; this.gpl = f.i; this.gpt = 0; const e = f.i * 0.5 - (this.gp || 0); this.gpe = e - Math.round(e); }
      this.gpr = r = clamp(r, 0.6, 2.4); const k = (this.gpe || 0) * damp(lerp(9, 14, run), dt); this.gpe = (this.gpe || 0) - k; this.gp = (this.gp || 0) + k + r * dt * (1 - smooth(0.42, 0.62, this.gpt * r)); this.gp -= Math.floor(this.gp);
      this.gpa = lerp(this.gpa || 0, (air && this.airT > 0.12 ? 0.35 : 1) * smooth(0.15, 1.1, sp) * lerp(1, lerp(0.75, 1.05, clamp((sp - 2) / 4, 0, 1)), run), damp(6, dt)); }
    const am_ = clamp(-this.lean[0] * 0.022, -0.10, 0.22), ab_ = clamp(Math.abs(this.lean[1]) * 0.02, 0, 0.16), lg_ = lerp(FLOW.lagW, FLOW.lagR, run) + REF.on * lerp(-0.06, 0.075, clamp((sp - 1) / 5.4, 0, 1)) - 0.3 * clamp(-(this.hill || 0), 0, 0.5);
    for (let i = 0; i < 2; i++) {
      const s = i ? -1 : 1, us = this.armU || (this.armU = Z2()), u = us[i] = this.gpa * Math.cos(6.2832 * (this.gp - lg_)) * s; // рука йде в протифазі до своєї ноги
      const wa = clamp(sp / 1.8, 0, 1), fa = clamp((sp - 3) / 3.2, 0, 1), sw = lerp(u * lerp(0.18, 0.37, wa) - 0.05, u * lerp(0.54, 0.70, fa) - 0.40, run) + am_, bend = lerp(0.20 + 0.10 * wa + (u * 0.5 + 0.5) * 0.26 * wa, 1.62 + u * 0.24, run);
      const a = qmul(qZ(s * lerp(0.13, 0.22, run) + s * ab_), qmul(qX(-sw), qY(s * -(0.10 + lerp(0.12, 0.30, run) * clamp(u * 0.5 + 0.5, 0, 1))))), ae = -bend;
      // балансування: руки вбік, «млин» проти напрямку падіння
      const c = Math.cos(ph + i * 2.1), sn = Math.sin(ph + i * 2.1), b = qmul(qZ(s * (1.05 + 0.35 * sn + s * evl * -0.5)), qmul(qX(-0.35 + 0.55 * c + evf * 0.9), qY(0))), be = -0.45 - 0.35 * sn;
      this.set(J_SHO + i * 2, qnlerp(a, b, U), lerp(0.55, 1, Math.max(run, U)), 1); this.set(J_ELB + i * 2, qX(lerp(ae, be, U)), 0.8);
    }
    this.sub = air ? 'у повітрі' : this.nm.zap ? 'електрошок' : this.nm.fire ? 'горить' : this.teeter > 0.4 ? 'балансує на краю' : this.rx && this.rx.t < 0.8 ? 'влучання: ' + this.rx.zone : this.hold[0]?.auto || this.hold[1]?.auto ? 'хапається' : this.nm.stag ? 'хитається' : U > 0.45 ? (ev > 0.8 ? 'крок відновлення' : 'балансує') : hurt > 0.3 && sp > 0.3 ? 'накульгує' : run > 0.5 ? 'біг' : sp > 0.35 || vtl > 0.2 ? 'хода' : 'стоїть';
    this.flush(dt, lerp(0.45, 1, S));

    // став на коліно чи сів: ноги не під собою, але тіло вже лежить на опорі — це не політ, а привід вставати
    if (air) { let t = 9; for (let i = 0; i < NB; i++) if (this.b[i].touch < t && !(i >= THIGH && this.b[i].tipT < 0.05 && i % 2)) t = this.b[i].touch; this.rest = t < 0.05 && Math.abs(v[1]) < 0.8 ? (this.rest || 0) + dt : 0; if (this.rest > 0.14 + 0.9 * E + (this.carry || this.lugP ? 1.0 : 0)) { this.rest = 0; this.why = 'rest'; this.go('fall', 'падіння'); this.st = 0.1; return true; } } else this.rest = 0;
    // перешкода по пояс на бігу: зупинитись уже не встигає — відштовхується й перевалюється через неї корпусом
    if (sp > 2.4 && sup && !(this.stk & 1)) {
      const d = norm(V(v[0], 0, v[2])), o = V(P.p[0], this.gy + 0.45, P.p[2]), r = w.ray(o, d, 0.24 + sp * 0.09, { noHuman: true });
      if (r && r.n[1] < 0.5 && dot(r.n, d) < -0.55 && !(r.body && r.body.im > 0 && r.body.m < 60)) { const top = w.groundAt(r.p[0] + d[0] * 0.08, r.p[2] + d[2] * 0.08, this.gy + 1.6, GRD).y - this.gy; if (E > 0.3) { if (top > 0.15) { const q = this.vt[0] * r.n[0] + this.vt[1] * r.n[2]; if (q < 0) { this.vt[0] -= r.n[0] * q * 0.35; this.vt[1] -= r.n[2] * q * 0.35; } } } else if (top > 0.5 && top < 1.12) { this.tumble(d, top); return true; } }
    }
    if (this.edge > 0.6 && !(E > 0.3 && this.gap < 2.6) && (this.ovh > 0.32 || tilt > 0.75)) { this.why = 'edge'; this.go('fall', 'падіння'); return true; } // перехилився через край
    if (air && this.airT > 0.16 && v[1] < -1.2 && this.jumpT <= 0) { const g = w.groundAt(P.p[0] + v[0] * 0.2, P.p[2] + v[2] * 0.2, P.p[1], GRD).y; if (P.p[1] - g > 2.0 + 1.6 * E) { this.why = 'edge'; this.go('fall', 'падіння'); return true; } } // летить з висоти: не «стоїть у повітрі»
    // --- чи ще можна втриматись? ----------------------------------------------------------
    const tp = Math.acos(clamp(this.upP[1], -1, 1)), low = h < (this.rise != null ? 0.33 : this.lugP || this.lug ? 0.34 : 0.42) - 0.1 * E * smooth(0.2, 0.5, this.calm) && this.jumpT <= 0, fight = this.stagD ? 1 - smooth(0.6, 1, this.stagT / this.stagD) : 0;
    const rz = 0.35 * E * smooth(0.2, 0.5, this.calm) + (this.rt < 0.8 ? 0.9 * smooth(0.8, 0.3, this.rt) : 0) + (this.lugP || this.lug ? 0.4 : 0) + (this.spT > 0 ? 0.8 * Math.abs(this.xr || 0) : 0); const back = smooth(0.1, -0.5, (this.upC[0] * fw[0] + this.upC[2] * fw[2]) / Math.max(0.2, Math.sin(tilt))), tl = lerp(GAIN.tl, 1.15, back) + (this.act && this.act.k === 'pick' ? 0.3 : 0); this.bad = (tilt > tl + rz + 0.22 * fight || tp > tl - 0.07 + rz + 0.25 * fight + 0.45 * smooth(0.8, 0.95, this.calm) * smooth(0.8, 0.5, tilt) || low || (FELL.on && this.rt >= 0.75 && !this.lug && !this.lugP && this.dev > (this.xT || 9))) ? (this.bad || 0) + dt : 0;
    if (this.bad > 0.07 + 0.08 * fight + 0.16 * E * smooth(0.2, 0.5, this.calm) || this.calm < 0.05 || this.stun > 0 || (air && (v[1] < -6.2 - 1.6 * E || this.airT > (this.held ? 0.25 : 1.1)))) { if (this.calm < 0.05 && !(this.stun > 0) && !this.bad && !air && !this.nm.dead && !this.nm.zap && this.nm.kneeCd <= 0 && hyp(v[0], v[2]) < 1.3 && Math.random() < 0.6 && this.nm.kneel({ hold: 0 })) return true; this.why = this.stun > 0 ? 'stun' : this.calm < 0.05 ? 'calm' : air ? 'air' : low ? 'low' : tilt > 1 ? 'tilt' : 'tiltP'; this.go('fall', 'падіння'); }
  },
  rides() { // пікап, на якому тіло лежить чи висить, навіть якщо під центром ваги вже дорога
    const c = this.com, P = this.w.props; for (let i = 0; i < P.length; i++) { const b = P[i]; if (!b.bed) continue; const l = qirot(b.q, sub(c, b.p)), y = l[1] + b.veh.T.y; if (Math.abs(l[0]) > 1.35 || Math.abs(l[2]) > 2.85 || y < 0.55 || y > 2.4) continue; for (const q of this.b) if (q.touch < 0.12) return b; } return null;
  },
  relV() { const T = this.state === 'fall' || this.state === 'down' ? this.rides() : null; if (T) return sub(this.vel, T.velAt(this.com)); const c = this.com, g = this.w.groundAt(c[0], c[2], c[1], GRD), b = g.body; return b && (b.moving || b.bed) && !b.human && c[1] - g.y < 0.6 ? sub(this.vel, b.v) : this.vel; },
  onTruck() { if ((this.state === 'fall' || this.state === 'down') && this.rides()) return true; const b = this.w.groundAt(this.com[0], this.com[2], this.com[1], GRD).body; return !!b && !!b.bed; },
});
