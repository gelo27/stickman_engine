// Плавні переходи: коліно без вивертів, дуга маху за рельєфом, хода/біг із запасом перемикання, руки від спільної фази кроку
export default rep => {
// ---- коліно згинається навколо поперечної осі таза: немає положення, де воно «не знає», куди дивитись (раніше нога на схилі вивертала вбік)
rep("pf = qrot(P.q, V(0, 0, 1));\n    for (const f of this.feet)", "pl = qrot(P.q, V(1, 0, 0));\n    for (const f of this.feet)");
rep("fy = V(Math.sin(f.yaw + f.s * 0.08), 0, Math.cos(f.yaw + f.s * 0.08)), pole = norm(add(add(pf, fy), V(0, 0.15, 0)));", "ya = f.yaw + f.s * 0.08, hp = add(P.p, qrot(P.q, V(f.s * HIP_X, HIP_Y - 0.97, 0)));");
rep("if (f.swing) { const hp = add(P.p, qrot(P.q, V(f.s * HIP_X, HIP_Y - 0.97, 0))), d = sub(tgt, hp), l", "if (f.swing) { const d = sub(tgt, hp), l");
rep("      this.limb(P, V(f.s * HIP_X, HIP_Y - 0.97, 0), tgt, L_TH, L_SH, pole, 1, out);", "      const pole = cross(sub(tgt, hp), V(pl[0] + Math.cos(ya), pl[1], pl[2] - Math.sin(ya)));\n      this.limb(P, V(f.s * HIP_X, HIP_Y - 0.97, 0), tgt, L_TH, L_SH, pole, 1, out);");
// ---- хода чи біг — вирішує один раз із запасом (2,45 / 1,95 м/с) і плавно переходить за чверть секунди: на проміжній швидкості не лишається «ні те ні се»
rep("const run = smooth(2.1, 3.5, Math.max(vtl, Math.min(sp, 4.5) * (vtl > 0.2 ? 1 : 0.8)));", `const gq = Math.max(vtl, Math.min(sp, 4.5) * (vtl > 0.2 ? 1 : 0.8)); if (gq > FLOW.on) this.gait = 1; else if (gq < FLOW.off) this.gait = 0;
    this.runS = clamp((this.runS || 0) + clamp((this.gait || 0) - (this.runS || 0), -dt * FLOW.dn, dt * FLOW.up), 0, 1); const run = this.runS * this.runS * (3 - 2 * this.runS);`);
rep("const PATCH = 0.05;", "const FLOW = { vmin: 2.5, hclr: 0.85, htm: 0.26, hsp: 0.24, htk: 0.38, hbk: 0.6, hld: 0, hmn: 0.10, wv: 3.4, on: 2.45, off: 1.95, up: 5, dn: 4, margin: 0.05, heel: 0.24, bump: 0.12 }; // переходи: пороги бігу, швидкість зміни ходи, запас над рельєфом\nconst PATCH = 0.05;");
rep("const period = lerp(T + DS, GAIN.rP, run)", "const period = lerp(T + DS, rTc + rTf, run)");
// ---- дуга маху: один плавний горб, рівно такий, щоб пройти над рельєфом між старою і новою опорою
rep("+ Math.max(0, f.to[1] - f.from[1]) * 0.12 + Math.max(0, f.from[1] - f.to[1]) * 0.12;", ";");
rep("const ey = f.to[1] > f.from[1] + 0.05 ? smooth(0, 0.5, s) : f.to[1] < f.from[1] - 0.05 ? (wl > 2.6 ? smooth(0.15, 0.9, s) : smooth(0.45, 1, s)) : e; f.pos[1] = lerp(f.from[1], f.to[1], ey) + bump * hgt + heel * smooth(0, 0.12, s)", `if (!(f.tick & 1) || f.t < 0.05) { let q = 0; for (let i = 0; i < 5; i++) { const k = ARCK[i]; if (k < e - 0.06) continue; const g = w.groundAt(lerp(f.from[0], f.to[0], k), lerp(f.from[2], f.to[2], k), Math.max(f.from[1], f.to[1]) + 0.35, GRD).y + FLOW.margin * (i === 4 ? 0.4 : 1) - lerp(f.from[1], f.to[1], k); if (g > q * ARCB[i]) q = g / ARCB[i]; } f.hgtT = Math.min(q, 0.42); }
        f.hgt = f.t < 0.03 ? f.hgtT : lerp(f.hgt || 0, f.hgtT || 0, damp(f.hgtT > f.hgt ? 30 : 10, dt)); const arch = Math.sin(Math.PI * Math.pow(clamp(e, 0, 1), 0.75));
        f.pos[1] = lerp(f.from[1], f.to[1], e) + Math.max(bump * hgt, arch * f.hgt) + heel * smooth(0, 0.12, s)`);
{ const K = [0.12, 0.3, 0.5, 0.7, 0.88]; rep("const STEPK = [0, 0.22, 0.42], ", `const ARCK = [${K}], ARCB = [${K.map(k => Math.sin(Math.PI * k ** 0.75).toFixed(3))}], STEPK = [0, 0.22], `); }
// ---- біг: виніс, поштовх і політ узгоджені між собою. Нога сходить із землі, коли тіло пройшло її на rBh; сила опори щомиті рахується так, щоб відірватись із потрібною висотою й швидкістю
rep("const rTc = clamp(RUN.half * 2 / Math.max(sp, 2), 0.13, 0.26), rTf = lerp(0.05, RUN.tf, clamp((sp - 2.2) / 3.2, 0, 1));", "const rSp = Math.max(sp, 1.8), rAh = Math.min(RUN.ah, RUN.ah / 2.6 * rSp), rBh = Math.min(RUN.bh, RUN.bh / 2.6 * rSp) * (1 - 0.35 * clamp(this.hill || 0, 0, 0.6)), rTc = (rAh + rBh) / rSp, rTf = lerp(RUN.tf0, RUN.tf, clamp((sp - 2) / 4, 0, 1));");
rep("const RUN = { half: 0.42, tf: 0.16, y: 0.90,", "const RUN = { ah: 0.30, bh: 0.40, tf0: 0.04, tf: 0.16, hy: 0.15, y: 0.88,");
rep("{ const a = trem + Tst * (0.5 + GAIN.aDown * down), kv", "{ const a = trem + lerp(Tst * (0.5 + GAIN.aDown * down), rAh / rSp, run), kv");
rep("const air = this.noSup > (run > 0.3 ? 0.27 : 0.10);", "const air = this.noSup > lerp(0.10, 0.40, run);");
rep("const far = run > 0.5 && o.swing && o.t > 0.3 && ((this.com[0] - f.plant[0]) * v[0] + (this.com[2] - f.plant[2]) * v[2]) / Math.max(sp, 1) > RUN.half + 0.03, go = run > 0.4 && o.swing && (o.t > ovl || far);", "const xf = ((this.com[0] - f.plant[0]) * v[0] + (this.com[2] - f.plant[2]) * v[2]) / Math.max(sp, 1), go = run > 0.5 ? o.swing && o.t > 0.3 && (xf > rBh || (xf > lerp(0.05, 0.22, smooth(3, 8, -this.lean[0])) && (f.over > 0.035 || !f.on))) : run > 0.4 && o.swing && o.t > ovl;");
rep("f.t += dt / f.T * f.rate; const trem = Math.max(0, 1 - f.t) * f.T;", `let tl = 0; if (run > 0.3) { // коли ця нога справді торкнеться землі: з ходу опорної ноги або з балістики польоту
          const o = F[1 - f.i], nx_ = !o.swing || f.t >= o.t; if (o.swing || !o.on) { const hh = P.p[1] - this.gy - RUN.y + RUN.hy * Math.min(0.6, Math.abs(this.hill || 0)), vy = this.vel[1] - (this.gyv || 0); tl = Math.max(0.01, (vy + Math.sqrt(Math.max(0, vy * vy + 19.62 * hh))) / 9.81); if (!nx_) tl += rTc + rTf; } else tl = Math.max(0, (rBh - ((this.com[0] - o.plant[0]) * v[0] + (this.com[2] - o.plant[2]) * v[2]) / Math.max(sp, 1)) / Math.max(sp, 1.5)) + rTf;
          if (run > 0.5) f.rate = lerp(f.rate, clamp(Math.max(0, 1 - f.t) * f.T / tl, 0.1, 2.2), 0.5); }
        f.t += dt / f.T * f.rate; const trem = lerp(Math.max(0, 1 - f.t) * f.T, tl, run > 0.5 ? run : 0);`);
rep("f.t > 0.25 && (run < 0.7 || (f.t < 0.6 && v[1] < -0.55))) f.rate = Math.max(f.rate, run < 0.7 ? 1.4 : 1.5);", "f.t > 0.25 && run < 0.5) f.rate = Math.max(f.rate, 1.4);");
rep("} else f.rate = lerp(f.rate, 1, 0.1);", "} else if (run <= 0.5) f.rate = lerp(f.rate, 1, 0.1);");
// сила опори в бігу
rep(/const st = F\[0\]\.on && F\[1\]\.on.*?RUN\.kd;/s.exec(rep.src())[0], "const st = F[0].on && F[1].on ? null : F[0].on ? F[0] : F[1], xs = st ? ((this.com[0] - st.plant[0]) * v[0] + (this.com[2] - st.plant[2]) * v[2]) / Math.max(sp, 1) : 0, ry = RUN.y - RUN.hy * Math.min(0.6, Math.abs(this.hill || 0)), tau = Math.max(0.045, (rBh * FLOW.tpt - xs) / rSp), so = st ? F[1 - st.i] : null, fl_ = so && so.swing ? clamp((1 - so.t) * so.T / 1.6 - tau, 0.6 * rTf, 0.24) : rTf, vy1 = 4.905 * fl_ + clamp((ry - h) * 2.5, -0.4, 0.5), pulse = 9.81 + clamp((vy1 - v[1] + this.gyv) / lerp(tau, 0.07, Math.max(brk, smooth(1, 2.2, this.gyv - v[1]))), -lerp(9, FLOW.bmin, brk), 28) * Math.max(brk, smooth(0.8, 1.8, this.gyv - v[1]), smooth(-0.15, 0.2, (xs + rAh) / (rAh + rBh)));");
rep("const rv = run * (1 - smooth(1.0, 1.3, st ? st.since / Math.max(0.12, Tst) : 0)) * (1 - smooth(0.10, 0.2, hd - h));", "const rv = st ? run * (1 - smooth(0.02, 0.12, xs - rBh)) * (1 - smooth(0.24, 0.34, hd - h)) : 0;");
rep("if (f.t < 0.82) {\n          const id", "if (f.t < 0.82 || (run > 0.5 && tl > 0.06)) {\n          const id");
// махова нога в бігу має силу наздогнати свою дугу: інакше гомілка заламувалась під саме стегно, а стопа запізнювалась на 20–30 см
rep("const st = f.swing || air ? 0.7 : 0.45, lw = 1 - 0.8 * this.legWeak[f.i], tl = f.swing && !air ? 0.5 : 1;", "const rs_ = (this.runS || 0) * (f.swing ? smooth(-0.05, 0.2, f.t) * (1 - 0.6 * smooth(0.8, 1, f.t)) : 1), st = f.swing || air ? lerp(0.7, FLOW.sk, rs_) : 0.45, lw = 1 - 0.8 * this.legWeak[f.i], tl = f.swing && !air ? lerp(0.5, FLOW.st, rs_) : air ? 1 : lerp(1, lerp(0.5, 0.25, smooth(3, 8, -this.lean[0])), rs_);");
rep("mx = 110 * lerp(0.3, 1, this.calm);", "mx = lerp(110, FLOW.sd, rs_) * lerp(0.3, 1, this.calm);");
rep("heel: 0.24, bump: 0.12", "sk: 1.1, st: 1.1, sd: 220");
// ---- рівень землі в бігу: той, що під тілом, разом зі швидкістю підйому схилу (без неї тіло на схилі щокроку відставало й підстрибувало)
rep("lerp(0.9, 2.2, run)) * dt; this.gy += dy;", "lerp(0.9, 2.2, run)) * dt * (1 - run), gy0 = this.gy; this.gy += dy;");
rep("else if (run > 0.3) { const H =", "else if (run > 0.02) { const gA = this.gy, H =");
rep("y = (H(0) + H(0.07) + H(-0.05)) / 3; if (Math.abs(y - this.gy) < 0.6) this.gy += clamp((y - this.gy) * 14, -2.6, 2.4) * run * dt; }", "yf = H(0.07), yb = H(-0.05), y = Math.min((H(0) + yf + yb) / 3, P.p[1] - 0.58), gv = Math.abs(yf - yb) < 0.5 ? clamp((yf - yb) / 0.12, -2.6, 2.6) : 0; this.gvS = lerp(this.gvS || 0, gv, damp(16, dt)); if (Math.abs(y - this.gy) < 0.6) this.gy += clamp(this.gvS + (y - this.gy) * 11, -3, 3) * run * dt; else if (y < this.gy) this.gy = lerp(this.gy, Math.max(y, Math.min(this.gy, P.p[1] - RUN.y)), run); this.gyv = lerp(this.gyv, y < this.gy - 0.6 ? 0 : this.gvS + (y - this.gy) * 4, run); }");
// ---- крутість під ногами вздовж руху, зі знаком: для нахилу корпусу й довжини поштовху
rep("this.dn = lerp(this.dn || 0,", "{ const v_ = hyp(this.vel[0], this.vel[2]), g_ = this.slopeT > 0.06 && v_ > 0.3 ? this.gradS || 0 : 0; this.hill = lerp(this.hill || 0, g_, damp(7, dt)); }\n    this.dn = lerp(this.dn || 0,");
rep("this.slopeT = sl; if (sl > 0.08)", "{ const v_ = hyp(this.vel[0], this.vel[2]); if (v_ > 0.3) { const ux = this.vel[0] / v_, uz = this.vel[2] / v_, H = d => w.groundAt(this.com[0] + ux * d, this.com[2] + uz * d, this.gy + 0.7, GRD).y, a = H(-0.3), b = H(0.45); this.gradS = Math.abs(b - a) < 0.7 ? (b - a) / 0.75 : 0; } }\n      this.slopeT = sl; if (sl > 0.08)");
// ---- нахил корпусу: у розгін сильніше вперед, гальмує — відкидається назад, на підйомі лягає в схил, на спуску випростується
rep("clamp(this.lean[0] * 0.032, -0.22, 0.22)", "clamp(this.lean[0] * (this.lean[0] > 0 ? 0.032 : 0.022), -0.22, 0.32) + clamp((this.hill || 0) * (this.hill > 0 ? 0.36 : 0.22), -0.10, 0.22)");
// ---- розгін: перші кроки коротші й частіші, стопа стає майже під тіло, а не далеко перед ним
rep("const d = ((this.com[0] - o.plant[0]) * v[0] + (this.com[2] - o.plant[2]) * v[2]) / sp; T = Math.min(T, Math.max(lerp(0.29, 0.19, urg), (0.40 - d) / sp + 0.17 * run)); }", "const d = ((this.com[0] - o.plant[0]) * v[0] + (this.com[2] - o.plant[2]) * v[2]) / sp, a = clamp(this.lean[0], 0, 10), r = Math.max(0.02, 0.40 - d), q = a > 0.5 ? (Math.sqrt(sp * sp + 2 * a * r) - sp) / a : r / sp; T = Math.min(T, Math.max(lerp(lerp(0.29, 0.22, clamp(a / 8, 0, 1)), 0.19, urg), q + 0.17 * run)); }");
rep("if (o.on && sp > 1 && run < 0.95)", "if (o.on && (sp > 1 || (sp > 0.3 && this.lean[0] > 3)) && run < 0.95)");
rep("      const rb_ = Math.max(run,", "      { const a = clamp(this.lean[0], -9, 9), k = (a > 0 ? -0.025 : -0.012) * a * smooth(0.4, 1.6, sp) * (1 - 0.5 * run); X += fw[0] * k; Z += fw[2] * k; rx += fw[0] * k; rz += fw[2] * k; }\n      const rb_ = Math.max(run,");
// ---- виніс стопи: на рівному схилі так само, як на рівнині; лише над сходинкою стопа спершу проходить уперед, а тоді опускається згори
rep("sc_ = clamp(s / (f.to[1] > f.from[1] + 0.05 ? 0.74 : 0.97), 0, 1)", "sc_ = clamp(s / lerp(0.97, f.to[1] > f.from[1] + 0.05 ? 0.80 : 0.90, smooth(0.07, 0.16, f.hgt || 0)), 0, 1)");
rep("hgt = (lerp(0.045 - 0.008 * clamp(sp, 0, 2), 0.12, run))", "hgt = (lerp(0.045 - 0.008 * clamp(sp, 0, 2), 0.12 * clamp(sp / 5, 0.45, 1), run))");
// ---- сходи вгору: недоступити гірше, ніж переступити — інакше тіло обганяє ноги й валиться вперед
rep("let c = (a > 0 ? a * GAIN.over : -a)", "let c = (a > 0 ? a * lerp(GAIN.over, 0.8, hu) : -a * (1 + 1.2 * hu))");
rep("const w = this.w, top = Math.max(y0, this.gy) + 0.62,", "const w = this.w, hu = smooth(0.15, 0.4, this.hill || 0), top = Math.max(y0, this.gy) + 0.62,");
rep("up = lerp(0.33, 0.47, run), px", "up = Math.max(lerp(0.33, 0.47, run), 0.47 * hu), px"); // тіло вже попереду ніг — можна й через сходинку
rep("w.ray(V(px, y0 + 0.5, pz)", "w.ray(V(px, lerp(y0, Math.max(y0, this.gy), hu) + 0.5, pz)");
// ---- у бігу стопа не вилітає далеко перед тазом: на підйомі вона інакше врізалась у схил зарано й тіло осідало на зігнуту ногу
rep("e = sc_ * sc_ * (3 - 2 * sc_), hgt", "e = run > 0.05 ? leadCap(f, this.com, sc_ * sc_ * (3 - 2 * sc_), lerp(1.2, lerp(FLOW.lead, FLOW.leadUp, clamp((this.hill || 0) / 0.36, 0, 1)), run)) : sc_ * sc_ * (3 - 2 * sc_), hgt");
rep("sd: 220", "sd: 220, bmin: 3, tpr: 0.7, tpt: 1, up2: 1.5, hv: 0.5, hk: 7, lead: 0.55, leadUp: 0.34");
rep("const PATCH = 0.05;", "function leadCap(f, com, e, lead) { const dx = f.to[0] - f.from[0], dz = f.to[2] - f.from[2], l = Math.hypot(dx, dz); return l < 0.2 ? e : Math.min(e, Math.max(0, (lead + ((com[0] - f.from[0]) * dx + (com[2] - f.from[2]) * dz) / l) / l)); }\nconst PATCH = 0.05;");
// ---- гальмування: нога впирається попереду, тіло осідає, а не підстрибує від кожного кроку
rep("vy1 = 4.905 * fl_ + clamp((ry - h) * 2.5, -0.4, 0.5)", "brk = smooth(3, 8, -this.lean[0]), vy1 = 4.905 * fl_ * (1 - 0.9 * brk) + clamp((ry - 0.03 * brk - h) * FLOW.hk, -0.4, 0.9)");
// ---- «невидима рука» гравця підтримує висоту м'яко: не швидше 0,5 м/с угору. Раніше після гальмування вона підвішувала тіло, і обидві ноги на чверть секунди втрачали землю
rep("dn = hd - 0.04 - hr; if (dn > 0 && hr > 0.25) hy = clamp(dn * 90 - this.vel[1] * 9, 0, 16) * g;", "dn = lerp(hd, RUN.y - RUN.hy * Math.min(0.6, Math.abs(this.hill || 0)) - 0.05 * smooth(3, 8, -this.lean[0]), run) - 0.04 - hr; if (dn > 0 && hr > 0.25) hy = clamp((Math.min(dn * 5, FLOW.hv) + this.gyv - this.vel[1]) * 16, 0, 16) * g;");
rep("lerp(0.75, 1.5, run)) + this.gyv", "lerp(0.75, FLOW.up2, Math.max(run * (1 - brk), smooth(0.06, 0.16, hd - h)))) + this.gyv");
// ---- на схилі стопа вже стоїть, коли торкнулась: раніше вона далі «летіла» до цілі нижче за схилом і волочилась
rep("(sole[1] < f.to[1] + 0.05 || (steep > 0.5 && f.t > 0.95))", "(sole[1] < f.to[1] + 0.05 || (steep > 0.5 && f.t > 0.95) || (run > 0.5 && sole[1] < w.groundAt(sole[0], sole[2], sole[1] + 0.2, GRD).y + 0.03))");
rep("lerp(wl > 0.1 ? 5 : 6, 8.5, fast) * (1 + 1.3 * E)", "lerp(wl > 0.1 ? 5 : 6, wl > 0.1 ? 8.5 : 6.5, fast) * (1 + 1.3 * E)"); // зупинка з розбігу — за один зайвий крок, а не як об стіну
// ================ РУКИ: власна плавна фаза кроку. Раніше рука повторювала відстань між стопами — будь-який нерівний крок одразу смикав обидві руки
rep("    for (let i = 0; i < 2; i++) {\n      const s = i ? -1 : 1, us = this.armU", `    { // маятник рук: іде зі швидкістю кроків, а на початку кожного маху ноги м'яко підганяється під неї (ліва нога — 0, права — пів оберту)
      let r = this.gpr || 1; const t = this.gpt = (this.gpt ?? 9) + dt; if (!air) for (const f of F) if (f.swing && this.gpl !== f.i && f.t < 0.5) { if (t < 0.9 && t > 0.08) r = lerp(r, 0.5 / t, 0.6); else if (t >= 0.9) this.gp = f.i * 0.5; this.gpl = f.i; this.gpt = 0; const e = f.i * 0.5 - (this.gp || 0); this.gpe = e - Math.round(e); }
      this.gpr = r = clamp(r, 0.6, 2.4); const k = (this.gpe || 0) * damp(lerp(9, 14, run), dt); this.gpe = (this.gpe || 0) - k; this.gp = (this.gp || 0) + k + r * dt * (1 - smooth(0.42, 0.62, this.gpt * r)); this.gp -= Math.floor(this.gp);
      this.gpa = lerp(this.gpa || 0, (air && this.airT > 0.12 ? 0.35 : 1) * smooth(0.15, 1.1, sp) * lerp(1, lerp(0.75, 1.05, clamp((sp - 2) / 4, 0, 1)), run), damp(6, dt)); }
    const am_ = clamp(-this.lean[0] * 0.022, -0.10, 0.22), ab_ = clamp(Math.abs(this.lean[1]) * 0.02, 0, 0.16), lg_ = lerp(FLOW.lagW, FLOW.lagR, run) - 0.3 * clamp(-(this.hill || 0), 0, 0.5);
    for (let i = 0; i < 2; i++) {
      const s = i ? -1 : 1, us = this.armU`);
rep("us[i] += (clamp(-df * s / (0.26 + 0.085 * sp), -1.1, 1.1) * smooth(0.15, 1.1, sp) - us[i]) * damp(lerp(11, 20, run), dt); const u = us[i]; // рука йде в протифазі до своєї ноги, з легким запізненням", "u = us[i] = this.gpa * Math.cos(6.2832 * (this.gp - lg_)) * s; // рука йде в протифазі до своєї ноги");
rep("us = this.armU || (this.armU = Z2());", "us = this.armU || (this.armU = Z2()),");
rep("0.44, clamp(sp / 1.8, 0, 1)) - 0.02, u * 0.62 - 0.42, run)", "0.44, clamp(sp / 1.8, 0, 1)) - 0.02, u * 0.62 - 0.42, run) + am_");
rep("lerp(0.13, 0.22, run)), qmul(qX(-sw)", "lerp(0.13, 0.22, run) + s * ab_), qmul(qX(-sw)");
rep("lead: 0.55,", "lagW: -0.10, lagR: -0.02, lead: 0.55,");
// ---- зупинка: куди доїде тіло, туди й стопа. Що ближче кінець гальмування, то ближче до тіла, — інакше обидві ноги опинялись далеко попереду й людина «сідала на стілець»
rep("k = (a > 0 ? -0.025 : -0.012) * a * smooth(0.4, 1.6, sp) * (1 - 0.5 * run);", "br = smooth(2, 6, -a), vl = Math.max(0, sp + a * trem), k = (a > 0 ? -0.025 : -0.012 * (1 - br)) * a * smooth(0.4, 1.6, sp) * (1 - 0.5 * run) + br * run * (a * 0.5 * Math.min(trem, sp / 9) * trem + Math.min(rAh + 0.12, vl * vl / 20 + 0.06) - rAh);");
rep("clamp((this.hill || 0) / 0.36, 0, 1)), run))", "clamp((this.hill || 0) / 0.36, 0, 1)), run) - 0.45 * run * smooth(3, 8, -this.lean[0]) * (1 - smooth(0.8, 3.2, sp)))");
// ---- поштовх у бігу згасає до відриву, а не обривається: нога переходить у мах без ривка
rep("gyf = clamp(gyf, 0, lerp(30, 38, run))", "if (st && FLOW.tpr) { const k = 1 - FLOW.tpr * run * (1 - brk) * smooth(0.65, 1, xs / rBh); gyf *= k; gx *= k; gz *= k; }\n      gyf = clamp(gyf, 0, lerp(30, 38, run))");
// ---- одинокий бордюр чи дошка — не сходи: перебігає з ходу, а не гальмує до кроку
rep("Math.abs(y2 - y) > 0.1 && Math.abs(y2 - y) < 0.5", "(y2 - y) * (y > p ? 1 : -1) > 0.1 && Math.abs(y2 - y) < 0.5");
// ---- низьке на бігу: сходинку забігає ходою бігу, бар'єр перестрибує, відштовхнувшись опорною ногою, а не хапається за нього рукою
rep("    if (L.T <= CLIMB.step && !(run && L.over) && this.pressT < 1.2) {", `    if (run && sp > FLOW.vmin && L.T <= CLIMB.step) { this.pressT = 0; if (L.over) this.hurdle(L, sp); return false; } if (run && !jump && L.t > 0.34 + sp * 0.13) return false;
    if (L.T <= CLIMB.step && !(run && L.over) && this.pressT < 1.2) {`);
rep("run ? 0.34 + sp * 0.13 : 0.46)", "run ? 0.34 + sp * (sp > FLOW.wv ? 0.36 : 0.2) : 0.46)");
rep("  leap() { // відштовхування", `  hurdle(L, sp) { // таз має пройти над бар'єром так, щоб підібрані ноги його не зачепили
    const f = this.feet.find(q => !q.swing && q.on && q.b.tipT < 0.05), P = this.b[PELVIS].p; if (!f || this.airT > 0.02) return;
    const x = L.t + L.dep * 0.5, tm = x / sp, top = L.E[1] + FLOW.hclr, vy = clamp((top - P[1]) / tm + 4.905 * tm, 1.2, 3.35); if (tm > FLOW.htm || tm < FLOW.hmn) return;
    for (const b of this.b) b.v[1] += vy - this.vel[1]; set3(this.pv[HEAD], this.b[HEAD].v); this.pvel[1] = vy; for (const q of this.feet) q.b.tipT = 1; this.noSup = 0.5; this.airT = 0.01; this.hop = f.i + 1; this.climbCd = 0.35; this.onJump && this.onJump();
  }
  leap() { // відштовхування`);
rep("tuck = v[1] > 0.3 ? 0.62 : reach;", "dn_ = this.hop && v[1] < -0.6, bk_ = this.hop === f.i + 1, tuck = this.hop && !dn_ ? FLOW.htk : dn_ && bk_ ? Math.min(reach, FLOW.hbk) : v[1] > 0.3 ? 0.62 : reach;");
rep("const k = f.s * (v[1] > 0 ? 0.14 : 0.07) * clamp(sp / 3, 0, 1);", "const k = (this.hop ? (bk_ ? -FLOW.hsp : dn_ ? FLOW.hld : FLOW.hsp) : f.s * (v[1] > 0 ? 0.14 : 0.07)) * clamp(sp / 3, 0, 1);"); // стрибок через бар'єр: махова нога попереду, поштовхова позаду
rep("  land(f, v) { const s = -v[1];", "  land(f, v) { this.hop = 0; const s = -v[1];");
// ---- тіло налягло на стінку й висить над нею: нога все одно лишається перед стінкою, а не проходить крізь
rep("{ lim = r.t - 0.13; f.wall = true; } }", "{ lim = r.t - 0.13; f.wall = true; } } if (w.groundAt(px, pz, P.p[1] + 0.1, GRD).y - y0 > up + 0.05) f.wall = true;");
// ---- стінку, на яку треба вилазити, бачить заздалегідь і пригальмовує, а не врізається з повного бігу
rep("if (dot(d, this.fwd) < 0.75) { this.pressT = 0; return false; }", "this.wcap = 99; if (dot(d, this.fwd) < 0.75) { this.pressT = 0; return false; }");
rep("this.climbCd = Math.max(0, (this.climbCd || 0) - dt);", "this.climbCd = Math.max(0, (this.climbCd || 0) - dt); if (wl < 0.3 || this.climbCd > 0) this.wcap = 99;");
rep("Math.min(cap, this.brk ?? 99,", "Math.min(cap, this.wcap ?? 99, this.brk ?? 99,");
rep("if (!L || this.holding || (this.grab &&", "if (L && run && !jump && L.T > CLIMB.step && !(L.over && L.T < CLIMB.vault)) this.wcap = Math.sqrt(FLOW.wv * FLOW.wv + 18 * Math.max(0, L.t - 0.9));\n    if (!L || this.holding || (this.grab &&");
// ---- нахил у повороті, якого сам і хоче, — не втрата рівноваги: руки не махають млином
rep("(tilt - 0.3) / 0.5", "(tilt - 0.3 - run * Math.min(0.36, Math.abs(this.lean[1]) * 0.058)) / 0.5");
rep("clamp(this.lean[1] * lerp(0.05, 0.068, run), -0.42, 0.42)", "clamp(this.lean[1] * lerp(0.05, 0.058, run), -0.36, 0.36)"); // корпус у віражі нахиляється не більше за потрібне
// ---- передумав лізти або не втримався, але тулуб рівний і земля поруч — стає чи зістрибує на ноги, а не падає мішком
rep("if (why) { this.why = why; this.go('fall', 'зривається'); }", `if (why) { this.why = why; const P = this.b[PELVIS], hh = P.p[1] - this.w.groundAt(P.p[0], P.p[2], P.p[1], GRC).y, N = this.nm;
      if (why !== 'calm' && this.calm > 0.35 && this.stun <= 0 && !N.dead && !N.zap && this.upC[1] > 0.62 && this.upP[1] > 0.55 && hh > 0.45 && hh < 1.1 + 1.6 * (this.ez || 0) && !(this.buoy > 0.3)) { this.stood(); this.sub = ''; this.climbCd = 0.8; this.rt = 0.3; if (hh > 1.05) { for (const f of this.feet) { f.swing = true; f.t = 0.99; f.b.tipT = 1; } this.rise = null; this.noSup = 0.5; this.airT = 0.01; } return; }
      this.go('fall', 'зривається'); }`);
// ---- у повороті стопа йде туди, куди завертає тіло, а не прямо: інакше опорна нога лишалась збоку, не діставала землі, і людина бігла по колу навприсядки
rep("const rb_ = Math.max(run,", "{ const al = clamp((this.yawS || 0) * sp, -8, 8) * (1 - this.ez), k = run * al * (0.6 * trem * trem + 0.07); rx += lf[0] * k; rz += lf[2] * k; }\n      const rb_ = Math.max(run,");
};
