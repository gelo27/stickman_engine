// Природна хода: пряма опорна нога (таз іде дугою), підйом п'яти позаду, обхід опорної ноги, руки з інерцією.
export default rep => {
  // --- таз: дуга перевернутого маятника замість постійної висоти «навприсядки»
  rep("let hd = 0.948 - this.nm.dip - 0.03 * clamp(sp / 2, 0, 1) - 0.045 * run", `let arc = 0.950; for (const f of F) if (f.on) { const dx = P.p[0] - f.plant[0], dz = P.p[2] - f.plant[2]; arc = Math.min(arc, f.plant[1] - this.gy + TIP + 0.05 + Math.sqrt(Math.max(0.3, (LEG * 0.985) ** 2 - dx * dx - dz * dz))); }
    { const lo = 0.950 - 0.050 * clamp(sp / 1.4, 0, 1) - 0.12 * (1 - smooth(0.1, 0.5, sp + vtl)); arc = lerp(Math.max(arc, lo), 0.918, Math.max(run, 0.6 * steep)); const a0 = this.arc ?? arc; this.arc = lerp(a0, arc, damp(22, dt)); this.arcv = lerp(this.arcv || 0, clamp((this.arc - a0) / dt, -0.45, 0.45) * (1 - run) * ctrl, damp(25, dt)); }
    let hd = this.arc - this.nm.dip`);
  rep("+ this.gyv - v[1]) * 21", "+ this.gyv + this.arcv - v[1]) * 21");
  // --- темп: довша подвійна опора, спокійніший крок
  rep("const Tmx = lerp(0.62 / Math.max(sp, 1) - 0.04, 9, run);", "const Tmx = lerp(0.70 / Math.max(sp, 1) - 0.05, 9, run), DS = lerp(lerp(0.10, 0.05, clamp((sp - 1) / 1, 0, 1)), 0.045, steep);");
  rep("const period = lerp(T + 0.05, GAIN.rP, run)", "const period = lerp(T + DS, GAIN.rP, run)");
  rep("ePer = Math.exp(w0 * (T + 0.05))", "ePer = Math.exp(w0 * (T + DS))");
  rep("const b = (T + 0.05) / (ePer - 1)", "const b = (T + DS) / (ePer - 1)");
  rep("dw = moving ? lerp(0.05, 0, Math.max(run, urg)) : 0.08;", "dw = moving ? lerp(DS, 0, Math.max(run, urg)) : 0.08;");
  // --- куди ставити ногу: не далі середньої лінії й не ближче до опорної, ніж товщина ніг
  rep("mn = -0.02 - 0.33 * cr; if (cr && sd < 0) { dx += fw[0] * 0.09; dz += fw[2] * 0.09; }", "mn = lerp(0.045, 0.03, run) - 0.38 * cr; if (cr && sd < 0) { dx += fw[0] * 0.17; dz += fw[2] * 0.17; }");
  rep("this.hlx = hx; this.hlz = hz; this.hly", "if (!cr && !o.swing) { const g = ((hx + dx - o.plant[0]) * lf[0] + (hz + dz - o.plant[2]) * lf[2]) * f.s, k = clamp(0.10 - g, 0, 0.2); dx += lf[0] * f.s * k; dz += lf[2] * f.s * k; }\n      this.hlx = hx; this.hlz = hz; this.hly");
  // --- мах: п'ята піднімається позаду, далі стопа низько летить уперед; повз опорну ногу — в обхід
  rep("const bump = Math.sin(Math.PI * Math.pow(s, 0.8));", "const fl = clamp(sp / 1.3, 0, 1), heel = (lerp(0.06 * fl, 0.24 * clamp(sp / 5, 0.3, 1), run)) * Math.exp(-(((s - lerp(0.20, 0.36, run)) / lerp(0.15, 0.2, run)) ** 2)), bump = Math.sin(Math.PI * Math.pow(s, 0.8));");
  rep("+ bump * hgt - 0.08", "+ bump * hgt + heel * smooth(0, 0.12, s) - 0.08");
  rep("hgt = (lerp(0.05 + 0.035 * clamp(sp, 0, 2), 0.15, run))", "hgt = (lerp(0.045 - 0.008 * clamp(sp, 0, 2), 0.12, run))");
  rep("        f.yaw = f.y0 + wrapPi(f.y1 - f.y0) * e;\n", `        { const o = F[1 - f.i], op = o.swing ? this.sole(o) : o.plant, ax = f.pos[0] - op[0], az = f.pos[2] - op[2], lo = ax * fw[0] + az * fw[2], la = (ax * lf[0] + az * lf[2]) * f.s, tl = ((f.to[0] - op[0]) * lf[0] + (f.to[2] - op[2]) * lf[2]) * f.s, cross = 1 - smooth(0.02, 0.08, tl), g = smooth(0, 0.2, s) * (o.swing ? 0.5 : 1), k = clamp(0.125 - la, 0, 0.3) * (1 - smooth(0.10, 0.26, Math.abs(lo))) * g * (1 - cross), kf = clamp(0.17 - lo, 0, 0.34) * (1 - smooth(0.10, 0.2, Math.abs(la))) * g * cross * (lo < -0.17 ? 0 : 1); f.pos[0] += lf[0] * f.s * k + fw[0] * kf; f.pos[2] += lf[2] * f.s * k + fw[2] * kf; } // в обхід опорної ноги
        f.yaw = f.y0 + wrapPi(f.y1 - f.y0) * e;\n`);
  // --- біг: довший крок, нижчий темп
  // SLIP-модель: опора rTc і політ rTf залежать від швидкості; сила опори йде крізь центр мас
  rep("    const urg = clamp((ev - 0.5) / 1.6, 0, 1)", "    const rTc = clamp(RUN.half * 2 / Math.max(sp, 2), 0.13, 0.26), rTf = lerp(0.05, RUN.tf, clamp((sp - 2.2) / 3.2, 0, 1));\n    const urg = clamp((ev - 0.5) / 1.6, 0, 1)");
  rep("lerp(GAIN.rT0, GAIN.rT1, clamp((sp - 3) / 2, 0, 1)), run)", "rTc + 2 * rTf, run)");
  rep("const PATCH = 0.05;", "const RUN = { half: 0.42, tf: 0.16, y: 0.90, kp: 130, kd: 20, slip: 1, kv: 10, lean: 0.12, kf: 0.22, bud: 2 }; // біг: пів довжини опори, політ, висота таза, жорсткість\nconst PATCH = 0.05;");
  rep("0.72 + 0.5 * smooth(0.05, 0.14, this.sag || 0)", "lerp(0.72, clamp(period / T, 0.55, 0.8), run) + 0.5 * smooth(0.05, 0.14, this.sag || 0) * (1 - run)");
  rep("if (!o.on && !(run > 0.4 && o.swing && o.t > ovl)) continue; if (sw && !(run > 0.4 && o.t > ovl)) continue;", "const far = run > 0.5 && o.swing && o.t > 0.3 && ((this.com[0] - f.plant[0]) * v[0] + (this.com[2] - f.plant[2]) * v[2]) / Math.max(sp, 1) > RUN.half + 0.03, go = run > 0.4 && o.swing && (o.t > ovl || far); if (!o.on && !go) continue; if (sw && !go) continue;");
  rep("run > 0.3 ? 0.22 : 0.10", "run > 0.3 ? 0.27 : 0.10");
  rep("mx = lerp(lerp(0.60, 0.50, urg), 0.82, run)", "mx = lerp(lerp(0.60, 0.50, urg), 0.56, run)");
  rep("lg = clamp(lag * kv, -0.13, 0) / Math.max(wl, 0.1);", "lg = clamp(lag * lerp(kv, RUN.kf, run), -0.16, 0) / Math.max(wl, 0.1);");
  rep("const kv = lerp(6, GAIN.rK, run);", "const kv = lerp(6, RUN.kv, run);");
  rep("pulse = 9.81 * (period / Math.max(0.12, Tst)) * 1.5708 * Math.sin(Math.PI * clamp(ph, 0.04, 0.96));", "rA = 9.81 * rTf * rTc / 6.283, rw = Math.PI / rTc, rs = Math.sin(Math.PI * ph), rc = Math.cos(Math.PI * ph), pulse = 9.81 + rA * rw * rw * rs + (RUN.y - rA * rs - h) * RUN.kp + (-rA * rw * rc + this.gyv - v[1]) * RUN.kd;");
  rep("gyf = lerp(9.81, pulse, rv * 0.9) + lerp((clamp(", "gyf = lerp(9.81, pulse, rv) + (1 - rv) * ((clamp(");
  rep("* 21, (hd - h) * 75 - (v[1] - this.gyv * 0.8) * 9, rv);\n      gyf = clamp(gyf, 0, 30)", "* 21);\n      gyf = clamp(gyf, 0, lerp(30, 38, run))");
  rep("    this.sup = sup;\n", "    if (sup && run > 0) { let px = 0, pz = 0, n = 0; for (const f of F) if (f.on) { px += f.plant[0]; pz += f.plant[2]; n++; } const k = run * RUN.slip * gyf / Math.max(0.6, this.com[1] - this.gy); gx += (this.com[0] - px / n) * k; gz += (this.com[2] - pz / n) * k; } // сила крізь центр мас: не перекидає тулуб\n    this.sup = sup;\n");
  rep("cap = 2400 * lerp(0.35, 1, S) * load;", "cap = lerp(2400, 3300, run) * lerp(0.35, 1, S) * load;");
  rep("+ 0.012 * sp + 0.05 * run +", "+ 0.012 * sp + RUN.lean * run +");
  // --- руки: маятник від плеча з запізненням; у бігу лікоть ходить назад, а не до обличчя
  rep("const s = i ? -1 : 1, o = this.j[J_SHO + i * 2], df2 = -df * s; void o; // рука йде в протифазі до своєї ноги\n", "const s = i ? -1 : 1, us = this.armU || (this.armU = [0, 0]); us[i] += (clamp(-df * s / (0.26 + 0.085 * sp), -1.1, 1.1) * smooth(0.15, 1.1, sp) - us[i]) * damp(lerp(11, 20, run), dt); const u = us[i]; // рука йде в протифазі до своєї ноги, з легким запізненням\n");
  rep("const sw = df2 * lerp(0.75, 0.95, run), bend = lerp(0.22 + 0.25 * clamp(sp / 2, 0, 1), 1.55, run) + Math.max(0, sw) * 0.4;", "const sw = lerp(u * lerp(0.2, 0.44, clamp(sp / 1.8, 0, 1)) - 0.02, u * 0.62 - 0.42, run), bend = lerp(0.18 + 0.10 * clamp(sp / 2, 0, 1) + Math.max(0, u) * 0.22, 1.5 + u * 0.22, run);");
  rep("qmul(qZ(s * lerp(0.10, 0.16, run)), qmul(qX(-sw + 0.05 - run * 0.1), qY(s * -0.25)))", "qmul(qZ(s * lerp(0.13, 0.22, run)), qmul(qX(-sw), qY(s * -(0.10 + lerp(0.12, 0.30, run) * clamp(u * 0.5 + 0.5, 0, 1)))))");
  // --- зіткнення: плече не заходить у тулуб, ноги не проходять одна крізь одну
  rep("cap(2, V(-SHO_X + 0.05, SHO_Y - 0.01, 0), V(SHO_X - 0.05, SHO_Y - 0.01, 0), 0.06);", "cap(2, V(-SHO_X + 0.05, SHO_Y - 0.01, 0), V(SHO_X - 0.05, SHO_Y - 0.01, 0), 0.06); this.b[2].shapes[1].clav = true;");
  rep("this.pairsUp = [...S(FARM, [0, 1, 2, 3]), ...S(rF, [0, 1, 2, 3])]; // на ногах гомілки не чіпляють одна одну", "const arms = [...S(UARM, [0, 1, 2]), ...S(UARM + 2, [0, 1, 2]), ...S(FARM, [0, 1, 2, 3, THIGH, rT, rF]), ...S(rF, [0, 1, 2, 3, THIGH, rT])]; this.pairsUp = [...arms, ...S(THIGH, [rT]), ...S(SHIN, [rS, rT]), ...S(rS, [THIGH])]; this.pairsArm = arms;");
  rep("this.pairsAll = [...S(FARM, [0, 1, 2, 3, THIGH, rT, rF]), ...S(rF, [0, 1, 2, 3, THIGH, rT]), ...S(THIGH, [rT]), ...S(SHIN, [rS, rT]), ...S(rS, [THIGH])];", "this.pairsAll = this.pairsUp;");
  rep("for (const [a, b] of h.selfPairs) for (const s of a.shapes) if (!s.foot) for (const t of b.shapes) if (!t.foot) this.pair(s, t, 0.01);", "for (const [a, b] of h.selfPairs) for (const s of a.shapes) if (!s.foot) for (const t of b.shapes) if (!t.foot && !(t.clav && (a.part === UARM || a.part === UARM + 2))) this.pair(s, t, 0.01);");
  rep("hd = lerp(hd, Math.min(hd, f.need), smooth(0.05, 0.6, f.t) * (1 - 0.7 * run));", "hd = lerp(hd, Math.min(hd, f.need), smooth(lerp(0.5, 0.05, Math.max(run, steep, urg)), lerp(0.95, 0.6, Math.max(run, steep, urg)), f.t) * (1 - 0.7 * run));");
  // --- край: над порожнечею невидима допомога зникає, далі вирішує чесна фізика
  rep("    // --- планування кроків ---", `    { const c = this.com, g = w.groundAt(c[0], c[2], this.gy + 0.4, GRD).y, gap = this.gy - g; let e = 0; this.gap = gap;
      if (gap > 0.6 && !air) { let ov = 9; const A = F[0], B = F[1], a = A.on ? A.plant : B.on ? B.plant : null, b = B.on ? B.plant : a; if (a) { const dx = b[0] - a[0], dz = b[2] - a[2], l2 = dx * dx + dz * dz, t = l2 > 1e-5 ? clamp(((c[0] - a[0]) * dx + (c[2] - a[2]) * dz) / l2, 0, 1) : 0; ov = hyp(c[0] - a[0] - dx * t, c[2] - a[2] - dz * t); }
        const land = F.some(f => f.swing && !f.edge && f.t > 0.05 && f.to[1] > this.gy - 0.62 && f.to[1] < this.gy + 0.5); if (!land) e = smooth(0.05, 0.14, ov) * smooth(0.6, 0.8, gap); this.ovh = ov; }
      this.edge = lerp(this.edge || 0, e, damp(e > (this.edge || 0) ? 30 : 8, dt)); }
    // --- планування кроків ---`);
  rep("* TUNE.assist * (1 - 0.85 * (this.slick || 0)); this.bud0 = ASSIST * bud;", "* TUNE.assist * (1 - 0.85 * (this.slick || 0)) * (1 - 0.94 * (this.edge || 0)); this.bud0 = ASSIST * bud;");
  rep("|| F.some(f => f.swing && f.edge)) e = 1; }", "|| F.some(f => f.swing && f.edge)) e = 1; } if (this.edge > 0.2) e = 1;");
  rep("    // --- чи ще можна втриматись? ---", `    if (this.edge > 0.6 && (this.ovh > 0.32 || tilt > 0.75)) { this.why = 'edge'; this.go('fall', 'падіння'); return; } // перехилився через край
    if (air && this.airT > 0.16 && v[1] < -1.2 && this.jumpT <= 0) { const g = w.groundAt(P.p[0] + v[0] * 0.2, P.p[2] + v[2] * 0.2, P.p[1], GRD).y; if (P.p[1] - g > 2.0) { this.why = 'edge'; this.go('fall', 'падіння'); return; } } // летить з висоти: не «стоїть у повітрі»
    // --- чи ще можна втриматись? ---`);
  // --- незручна стійка (широка, перехрещена, випад): переносить вагу на одну ногу й підтягує другу
  rep("ev = hyp(bx, bz); // ev:", "ev = hyp(bx, bz) * (this.gath ? 0.35 : 1); // ev:");
  rep("    // --- рух стоп ---", `    {
      const a = F[0], b = F[1], dx = a.plant[0] - b.plant[0], dz = a.plant[2] - b.plant[2], la = dx * lf[0] + dz * lf[2], lo = dx * fw[0] + dz * fw[2], G = this.gath, W = hyp(dx, dz), quiet = !air && wl < 0.1 && vtl < 0.12 && this.calm > 0.55 && this.jumpT <= 0 && !(this.edge > 0.3) && !(this.rt < 0.75);
      this.quiet = quiet && ev < 0.45;
      if (G && (!quiet || ev > 0.6 || G.t > 2)) { if (G.f.goal) G.f.goal = null; this.gath = null; this.gathT = 0; }
      else if (G) { G.t += dt; const f = G.f, o = F[1 - f.i]; if (G.go) { if (!f.swing) { f.goal = null; this.gath = null; this.gathT = W > 0.29 ? 0.12 : 0; } }
        else if (!f.swing && !o.swing) { const nw = W > 0.5 ? W * 0.5 : 0.17, T1 = lerp(0.36, 0.27, smooth(0.3, 0.7, W)), xi = hyp(this.icp[0] - o.plant[0], this.icp[2] - o.plant[2]); // зрушує, коли capture point уже біля опорної ноги або далі перенести вагу не виходить
          if (xi < nw * Math.exp(-w0 * T1) + 0.05 || G.t > 0.32) { start(f, T1); f.ex = f.ez = 0; f.goal = W > 0.5 ? [o.plant[0] + dx / W * f.s * nw, 0, o.plant[2] + dz / W * f.s * nw] : [o.plant[0] + lf[0] * f.s * nw, 0, o.plant[2] + lf[2] * f.s * nw]; G.go = 1; } } }
      else if (quiet && !a.swing && !b.swing) {
        const ya = Math.abs(wrapPi(this.yaw - a.yaw)), yb = Math.abs(wrapPi(this.yaw - b.yaw)), hang = a.b.tipT > 0.2 ? a : b.b.tipT > 0.2 ? b : null;
        if (la > 0.29 || la < 0.10 || Math.abs(lo) > 0.2 || Math.max(ya, yb) > 0.5 || hang) { this.gathT = (this.gathT || 0) + dt; if (this.gathT > 0.22) { const da = hyp(this.com[0] - a.plant[0], this.com[2] - a.plant[2]), db = hyp(this.com[0] - b.plant[0], this.com[2] - b.plant[2]); this.gath = { f: hang || (Math.max(ya, yb) > 0.5 && W < 0.29 ? (ya > yb ? a : b) : Math.abs(da - db) < 0.04 ? F[1 - this.last] : da > db ? a : b), t: 0 }; } } else this.gathT = 0; }
    }
    // --- рух стоп ---`);
  rep("const id = ideal(f, trem), o = F[1 - f.i], y0", "const id = ideal(f, trem), gl_ = f.goal; if (gl_) { id[0] = gl_[0]; id[2] = gl_[2]; } const o = F[1 - f.i], y0");
  rep("if (run < 0.5 && !(this.terr > 0.3) && hyp(f.nx, f.nz) > 0.03", "if (!f.goal && run < 0.5 && !(this.terr > 0.3) && hyp(f.nx, f.nz) > 0.03");
  rep("if (vtl < 0.12 && !F[0].swing && !F[1].swing) {", "if (this.gath) { const f = this.gath.f, o = F[1 - f.i], q = this.gath.go && f.goal ? 0.35 : 0.12, ax = o.plant[0] + (f.pos[0] - o.plant[0]) * q, az = o.plant[2] + (f.pos[2] - o.plant[2]) * q; gx = clamp((ax - this.com[0]) * 24 - v[0] * 5, -3, 3); gz = clamp((az - this.com[2]) * 24 - v[2] * 5, -3, 3); } else if (vtl < 0.12 && !F[0].swing && !F[1].swing) {");
  rep("if (pick && bestS > thr &&", "if (pick && !((this.gath || this.quiet) && need < 0.05) && bestS > thr &&");
  rep("(S * S * (1 + 0.6 * run +", "(S * S * (1 + RUN.bud * run +");
  // --- поворот: голова -> корпус -> таз; перед крутим поворотом скидає хід, далі розганяється за новим курсом
  rep("* (1 - 0.35 * Math.min(1, this.pain)), ax = this.want[0] * cw - this.vt[0], az = this.want[1] * cw - this.vt[1], al = hyp(ax, az), am = (wl > 0.1 ? 6.5 : 8) * dt,", `* (1 - 0.35 * Math.min(1, this.pain)), v0_ = hyp(this.vt[0], this.vt[1]), dA = wl > 0.1 && v0_ > 0.4 ? wrapPi(Math.atan2(this.want[0], this.want[1]) - Math.atan2(this.vt[0], this.vt[1])) : 0, sharp = smooth(0.35, 2.4, Math.abs(dA)) * (this.nm.stag || this.nm.fire ? 0 : 1), fast = smooth(2, 4, v0_);
    const cen = 4.7 / Math.max(0.3, Math.abs(this.yawS = lerp(this.yawS || 0, wl > 0.1 ? this.yawV || 0 : 0, damp(5, dt)))), cc = this.nm.stag || this.nm.fire ? 1 : Math.min(1, Math.max(cen, 1.5) / Math.max(wl * cw, 0.1)); let tx_ = this.want[0] * cw * cc, tz_ = this.want[1] * cw * cc; if (sharp > 0) { const k = 1 - lerp(0.45, 0.8, fast) * sharp, rot = clamp(dA, -lerp(1.5, 0.75, fast), lerp(1.5, 0.75, fast)), h0 = Math.atan2(this.vt[0], this.vt[1]) + rot, q = hyp(tx_, tz_) * k; tx_ = Math.sin(h0) * q; tz_ = Math.cos(h0) * q; } // ціль іде дугою, а не стрибком
    this.turnA = lerp(this.turnA || 0, dA, damp(8, dt)); const ax = tx_ - this.vt[0], az = tz_ - this.vt[1], al = hyp(ax, az), am = lerp(wl > 0.1 ? 5 : 6, 8.5, fast) * dt,`);
  rep("const d = wrapPi(Math.atan2(this.want[0], this.want[1]) - this.yaw), r = lerp(8, 5, clamp(vtl / 5, 0, 1)); this.yaw = wrapPi(this.yaw + clamp(d * 9, -r, r) * dt * ctrl); }", `let d = wrapPi(Math.atan2(this.want[0], this.want[1]) - this.yaw); if (vtl > 0.5) { const c = wrapPi(Math.atan2(this.vt[0], this.vt[1]) - this.yaw), g = smooth(0.5, 1.4, vtl); d = lerp(d, c + clamp(wrapPi(d - c), -0.5, 0.5), g); } const r = lerp(4.2, 4.8, clamp(vtl / 5, 0, 1)), wq = clamp(d * 7, -r, r) * ctrl; this.yawV = lerp(this.yawV || 0, wq, damp(14, dt)); this.yaw = wrapPi(this.yaw + this.yawV * dt); }`);
  rep("this.face != null && !this.nm.noTurn) this.yaw =", "this.face != null && !this.nm.noTurn && !(this.yawV = 0)) this.yaw =");
  // власний маневр — не поштовх: збурення рахуємо від смуги між старою й новою бажаною швидкістю
  rep("ev = hyp(bx, bz) * (this.gath ? 0.35 : 1); // ev:", "vr = this.vr || (this.vr = [0, 0]), k_ = damp(3.2, dt); vr[0] += (this.vt[0] - vr[0]) * k_; vr[1] += (this.vt[1] - vr[1]) * k_; const sx = vr[0] - this.vt[0], sz = vr[1] - this.vt[1], s2 = sx * sx + sz * sz, st_ = s2 > 1e-6 ? clamp((evx * sx + evz * sz) / s2, 0, 1) : 0, mx_ = evx - sx * st_, mz_ = evz - sz * st_; if (hyp(mx_, mz_) < hyp(bx, bz)) { bx = mx_; bz = mz_; }\n    const ev = hyp(bx, bz) * (this.gath ? 0.35 : 1); // ev:");
  rep("bx = evx - (lag ? this.want[0] / wl * lag : 0), bz = evz - (lag ? this.want[1] / wl * lag : 0), vr = this.vr", "vr = this.vr");
  rep("lag = wl > 0.1 ? Math.min(0, (evx * this.want[0] + evz * this.want[1]) / wl) : 0,", "lag = wl > 0.1 ? Math.min(0, (evx * this.want[0] + evz * this.want[1]) / wl) : 0; let bx = evx - (lag ? this.want[0] / wl * lag : 0), bz = evz - (lag ? this.want[1] / wl * lag : 0); const");
  // нахил усередину дуги за справжнім доцентровим прискоренням
  rep("-clamp(this.lean[1] * 0.045, -0.35, 0.35)", "-clamp(this.lean[1] * lerp(0.05, 0.068, run), -0.42, 0.42)");
  // голова й груди дивляться туди, куди хоче, раніше за таз
  rep("clamp(wrapPi(Math.atan2(this.vt[0], this.vt[1]) - this.yaw), -0.7, 0.7) * (hyp(this.vt[0], this.vt[1]) > 0.3 ? 1 : 0)", "(hyp(this.want[0], this.want[1]) > 0.1 ? clamp(wrapPi(Math.atan2(this.want[0], this.want[1]) - this.yaw), -1.0, 1.0) : 0)");
  rep("qc = qmul(qY(this.yaw - tw * 0.75 + rTw),", "qc = qmul(qY(this.yaw - tw * 0.75 + rTw + clamp(wl > 0.1 ? wrapPi(Math.atan2(this.want[0], this.want[1]) - this.yaw) * 0.4 : 0, -0.32, 0.32)),");
  rep("(ev - 0.55) / 1.3, this.rt < 0.8", "(ev - 0.55 - 0.7 * run) / 1.3, this.rt < 0.8");
  rep("    // --- планування кроків ---", "    this.selfPairs = ev > 0.6 || this.calm < 0.6 ? this.pairsArm : this.pairsUp; // після удару ноги не чіпляються одна за одну: розводить їх траєкторія маху\n    // --- планування кроків ---");
  rep("(run ? 5.2 : 1.9)", "(run ? 6.4 : 1.6)");
  // --- сходи попереду на бігу: гальмує заздалегідь, рівно стільки, скільки треба до першої сходинки
  rep("      this.slopeT = sl; if (sl > 0.08) this.dnT = dn;", `      this.slopeT = sl; if (sl > 0.08) this.dnT = dn; this.brk = 99;
      { const sv = hyp(this.vel[0], this.vel[2]); if (wl > 0.8 && sv > 0.6) { const ux = this.vel[0] / sv, uz = this.vel[2] / sv, H = d => w.groundAt(this.com[0] + ux * d, this.com[2] + uz * d, this.gy + 1.6, GRD).y; let p = H(0.1); for (let d = 0.4; d < 0.8 + sv * 0.6; d += 0.3) { const y = H(d), y2 = H(d + 0.3), e = Math.abs(y - p); if (e > 0.12 && e < 0.45 && Math.abs(y2 - y) > 0.1 && Math.abs(y2 - y) < 0.5) { if (y > p && wl < 2.6) break; const c = y < p ? (wl > 2.6 ? 1.1 : 0.8) : GAIN.runCap; this.brk = Math.sqrt(c * c + (y < p ? 5 : 13) * Math.max(0, d - (y < p ? 0.9 : 0.45))); break; } p = y; } } }`);
  rep("Math.min(1, Math.min(cap, lerp(9, 1.7, smooth(0.1, 0.5, hurt)))", "Math.min(1, Math.min(cap, this.brk ?? 99, lerp(9, 1.7, smooth(0.1, 0.5, hurt)))");
  rep("else if (dy < -0.27 && hyp(this.vel[0], this.vel[2]) < 2.3) c += 0.25;", "else if (dy < -0.27 && hyp(this.vel[0], this.vel[2]) < 2.3) c += 0.7 - 0.5 * smooth(0.95, 1.4, hyp(this.vel[0], this.vel[2])); /* униз — по одній сходинці */");
  // нога ще не дістала до сходинки: тягнеться далі, а не починає новий крок
  rep("sole[1] < f.to[1] + 0.05) || f.t > 1.25)", "(sole[1] < f.to[1] + 0.05 || (steep > 0.5 && f.t > 0.95))) || f.t > (F[1 - f.i].on && f.to[1] < f.from[1] - 0.05 && sole[1] > f.to[1] + 0.03 ? 2 : 1.25))");
  rep("capDn: 0.4,", "capDn: 0.35,");
  rep("f.to[1] < f.from[1] - 0.05 ? smooth(0.45, 1, s)", "f.to[1] < f.from[1] - 0.05 ? (wl > 2.6 ? smooth(0.15, 0.9, s) : smooth(0.45, 1, s))"); // збігає сходами — стопа одразу йде вниз
  rep("cap = (1 - GAIN.capDn * down)", "cap = (1 - (wl > 2.6 ? 0.46 : GAIN.capDn) * down)");
  rep("runCap: 1.75,", "runCap: 1.4,");
  rep("0.36, steep * (1 - run)", "wl > 2.6 ? 0.3 : 0.36, steep * (1 - run)");
  // нога щойно завершила мах, але ще не торкнулась опори: дочекатися дотику, а не махати нею знову
  rep("if (!o.on && !go) continue; if (sw && !go) continue;", "if (!o.on && !go) continue; if (sw && !go) continue; if (!f.on && o.on && run < 0.5 && this.last === f.i && f.since < 0.3 && ev < 1.1 && this.sole(f)[1] - f.to[1] < 0.15) continue;");
  // якір стопи не повзе вгору за відірваною ногою: нога, що втратила дотик, сама тягнеться до землі
  rep("f.plant[1] += (Math.min(sole[1], f.plant[1] + 0.02) - f.plant[1]) * damp(8, dt);", "if (f.b.tipT > 0.02 && f.b.tipT < 0.6 && run < 0.5) f.plant[1] = Math.max(Math.min(f.plant[1], sole[1]) - 0.35 * dt, sole[1] - 0.05); else f.plant[1] += (Math.min(sole[1], f.plant[1] + 0.02) - f.plant[1]) * damp(8, dt);");
  // запас стійкості рахуємо лише від ніг, що справді стоять
  rep("if (!sw) { const a = F[0].plant, b = F[1].plant, dx", "if (!sw) { const a = (F[0].on || !F[1].on ? F[0] : F[1]).plant, b = (F[1].on || !F[0].on ? F[1] : F[0]).plant, dx");
  rep("this.quiet = quiet && ev < 0.45;", "this.quiet = quiet && ev < 0.45 && need < 0.05;");
  rep("else if (quiet && !a.swing && !b.swing) {", "else if (quiet && need < 0.02 && sp < 0.3 && !a.swing && !b.swing) {");
  rep("      let need = 0; if (!sw)", "      if (!sw)"); rep("    if (!air && this.jumpT <= 0) {\n      const a = F[0], b = F[1], sw", "    let need = 0; if (!air && this.jumpT <= 0) {\n      const a = F[0], b = F[1], sw");
};
