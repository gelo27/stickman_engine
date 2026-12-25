// Гібрид: хода й біг мають еталонний цикл (як у живої людини), він задає бажаний рух, а м'язи його виконують.
// Куди стати й як не впасти, вирішує «мозок»; цикл дає те, що видно між опорами: висоту тіла, мах ноги, таз, груди, руки.
import * as HU from './human.mjs';
const W = HU.swing(HU.WALK), R = HU.swing(HU.RUN), F = HU.swing(HU.FAST), num = a => '[' + a.map(x => +x.toFixed(3)).join(',') + ']';
export default rep => {
rep("const PATCH = 0.05;", `const SW = { we: ${num(W.e)}, wh: ${num(W.h.map((h, k) => Math.max(0, h) * Math.min(1, k / 3)))}, re: ${num(R.e)}, ry: ${num(R.y)}, fe: ${num(F.e)}, fy: ${num(F.y)} }, tab = (a, s) => { const x = clamp(s, 0, 1) * 16, i = Math.min(15, x | 0); return a[i] + (a[i + 1] - a[i]) * (x - i); }; // людський мах: частка дороги й висота\nconst REF = { on: 1, tip: 0.04, nl: 0.35, air: 2.2, ext: 0.973, psi: 0, top: 0.982, hb: 0.261, ll: 0.998, kp: 273.33, kd: 24.146, fa: 0.658, fl: 5.779, cl: 0.914, c0: 0.289, rkp: 320, rkd: 19.684, sd: 0.766, st: 0.593, bend: 0.026, pw: 0.13, pr: 0.15, cw: 0.13, cr: 0.29, hw: 0.05, hrn: 0.075, ro: 0.6, lag: 0.006, la: 0.453, rg: 1.373, stl: 0.787, t0: 0.487, t1: 0.423, wh: 0.8, rh: 0.659, fh: 0.906 };\nconst PATCH = 0.05;`);
// ---- хода: висота тіла йде плавною хвилею — найнижче одразу по тому, як нога стала, найвище над опорною ногою. Прискорення відоме наперед, тож сила не запізнюється і тіло не осідає на нову ногу
rep("    this.sag = hd - h; let gx = 0", `    const wk = REF.on * (1 - run) * ctrl * (1 - urg) * (1 - steep) * smooth(0.35, 0.8, sp) * smooth(0.35, 0.8, vtl) * (this.rise == null && this.jumpT <= 0 && !air ? 1 : 0); let hT = 0, vT = 0, aT = 0;
    if (wk > 0) { const sf = F[0].swing ? F[0] : F[1].swing ? F[1] : null, Pd = Q_stand.period, om = 6.2832 / Pd, L = Math.min(0.9, sp * Pd) / 2, lo = TIP + 0.05 + Math.sqrt(Math.max(0.3, (LEG * REF.ll) ** 2 - L * L)), top = Math.max(lo + 0.005, REF.top), A = (top - lo) / 1.81, a = 6.2832 * ((sf ? Q_stand.DS + Math.min(1, sf.t) * Q_stand.T : Math.min(this.dwell, Q_stand.DS)) / Pd - REF.psi), off = hd - this.arc; hT = top - A + A * REF.hb - A * (Math.cos(a) + REF.hb * Math.cos(2 * a)) + Math.min(0, off); vT = A * om * (Math.sin(a) + 2 * REF.hb * Math.sin(2 * a)); aT = A * om * om * (Math.cos(a) + 4 * REF.hb * Math.cos(2 * a)); }
    this.sag = hd - h; let gx = 0`);
rep("+ this.gyv + this.arcv - v[1]) * 21);", "+ this.gyv + this.arcv - v[1]) * 21); if (wk > 0) gyf = lerp(gyf, 9.81 + clamp(aT + (hT - h) * REF.kp + (vT + this.gyv - v[1]) * REF.kd, -7, 10), wk);");
// ---- опора двома ногами: сила йде лише в ту стопу, що справді торкається землі. Раніше задня нога, уже відірвавшись, ще 50 мс отримувала половину ваги — вона йшла в нікуди, і тіло осідало після кожного кроку
rep("for (const f of F) if (f.on) this.supLeg(f, cap);", "for (const f of F) if (f.on) { const o = F[1 - f.i]; if (REF.on && o.on && o.b.tipT < 0.005 && (f.b.tipT > REF.tip || (f.ext > REF.ext && f.ext > o.ext))) continue; this.supLeg(f, cap); }"); // випрямлена до краю задня нога вже не штовхає
rep("f.over = Math.max(0, L - LEG * 0.995);", "f.over = Math.max(0, L - LEG * 0.995); f.ext = L / LEG;");
rep("this.dwell >= (sw ? 0 : dw)", "(this.dwell >= (sw ? 0 : dw) || (REF.on && moving && pick.b.tipT > REF.tip && F[1 - pick.i].on))");
rep("const Tmx = lerp(0.70 / Math.max(sp, 1) - 0.05, 9, run)", "const Tmx = lerp((REF.on ? REF.stl : 0.70) / Math.max(sp, 1) - 0.05, 9, run)");
rep("Tw = lerp(lerp(0.42, 0.35, clamp(sp / 1.8, 0, 1))", "Tw = lerp(REF.on ? lerp(REF.t0, REF.t1, clamp(sp / 1.8, 0, 1)) : lerp(0.42, 0.35, clamp(sp / 1.8, 0, 1))");
// ---- мах ноги: частка дороги й висота стопи — з людського циклу (хода, біг, швидкий біг), між ними плавно; рельєф і перешкоди додаються зверху, як і раніше
rep("e = run > 0.05 ? leadCap(f, this.com, sc_ * sc_ * (3 - 2 * sc_),", "fst = clamp((sp - 3.2) / 2.8, 0, 1), sl_ = Math.min(1, s + REF.lag * run / f.T * f.rate * smooth(REF.la, REF.la + 0.3, s)), sw_ = REF.on ? lerp(tab(SW.we, sc_), lerp(tab(SW.re, sl_), tab(SW.fe, sl_), fst), run) : sc_ * sc_ * (3 - 2 * sc_), e = run > 0.05 ? leadCap(f, this.com, sw_,");
rep("* (1 - smooth(0.8, 3.2, sp))) : sc_ * sc_ * (3 - 2 * sc_), hgt", "* (1 - smooth(0.8, 3.2, sp))) : sw_, hgt");
rep("+ Math.max(bump * hgt, arch * f.hgt) + heel * smooth(0, 0.12, s)", "+ (REF.on ? Math.max(arch * f.hgt, lerp(Math.max(tab(SW.wh, s) * REF.wh, bump * 0.03) * fl, lerp(tab(SW.ry, sl_) * REF.rh, tab(SW.fy, sl_) * REF.fh, fst) * clamp(sp / 3, 0.4, 1), run)) : Math.max(bump * hgt, arch * f.hgt) + heel * smooth(0, 0.12, s))");
rep("ah: 0.30, bh: 0.40, tf0: 0.04, tf: 0.16, hy: 0.15, y: 0.88", "ah: 0.249, bh: 0.507, tf0: 0.045, tf: 0.197, hy: 0.15, y: 0.924");
// ---- політ: у розгоні людина майже не летить — короткі часті кроки, довга опора; так само, коли тіло просіло: спершу виштовхнутися, тоді летіти
rep("rTf = lerp(RUN.tf0, RUN.tf, clamp((sp - 2) / 4, 0, 1));", "rTf = lerp(RUN.tf0, RUN.tf, clamp((sp - 2) / 4, 0, 1)) * (REF.on ? (1 - REF.fa * clamp(this.lean[0] / 8, 0, 1)) * (1 - clamp((RUN.y - 0.02 - (P.p[1] - this.gy)) * REF.fl, 0, 0.7)) : 1);");
// ---- біг: пружина. Опора — півхвиля сили (осів, відштовхнувся), політ — балістика; висота, швидкість і прискорення відомі наперед із часу опори й польоту
rep("const rv = st ? run *", `if (REF.on && st && run > 0) { const x = clamp((xs + rAh) / (rAh + rBh), 0, 1), Tc = Q_stand.rTc, Tf = lerp(rTf, fl_, x), g = 9.81, Ak = 1.5708 * g * (Tc + Tf) / Tc, q = Ak * Tc / Math.PI, hr = ry + Tc * (-g * Tf / 2 * x - g * Tc * x * x / 2 + q * (x - Math.sin(Math.PI * x) / Math.PI)), vr_ = -g * Tf / 2 - g * Tc * x + q * (1 - Math.cos(Math.PI * x)), f_ = REF.rg * Ak * Math.sin(Math.PI * x) + (hr - h) * REF.rkp + (vr_ + this.gyv - v[1]) * REF.rkd, nd = g + (vy1 + this.gyv - v[1]) / Math.max(tau, 0.04); pulse = lerp(clamp(Math.max(f_, lerp(f_, nd, REF.cl * smooth(REF.c0, REF.c0 + 0.3, x))), 1, 38), pulse, brk); }
      const rv = st ? run *`);
rep(", pulse = 9.81 + clamp((vy1", "; let pulse = 9.81 + clamp((vy1");
// ---- м'яке приземлення: коліно в мить дотику податливе, а не тримає ногу палицею (раніше — удар у сім власних ваг за одну сьому кроку)
rep("const rs_ = (this.runS || 0) * (f.swing ?", "const sf_ = REF.on * (this.runS || 0) * (f.swing ? smooth(0.86, 0.97, f.t) : 1 - smooth(0.02, 0.08, f.since)) * (air ? 0 : 1), rs_ = (this.runS || 0) * (f.swing ?");
rep("this.set(J_KNE + i, qX(out.a), st * lw, f.swing && !air ? 1.1 : st, tl);", "this.set(J_KNE + i, qX(out.a), st * lw * (1 - 0.5 * sf_), (f.swing && !air ? 1.1 : st) * (1 - REF.sd * sf_), tl * (1 - REF.st * sf_));");
// перед приземленням нога в бігу не випрямляється до кінця: пряма нога б'є в землю, як палиця, і гасить біг
rep("for (let j = 0; j < 3; j++) tgt[j] = hp[j] + d[j] * k; } }", "for (let j = 0; j < 3; j++) tgt[j] = hp[j] + d[j] * k; } else { const m = LEG * (1 - REF.bend * REF.on * (this.runS || 0)); if (!air && !f.kk && l > m) for (let j = 0; j < 3; j++) tgt[j] = hp[j] + d[j] * m / l; } }");
// ---- корпус: таз крутиться вдвічі менше, ніж раніше, груди — назустріч; таз опускається в бік ноги, що в повітрі, груди переносяться над опорну
rep("tw = -df * lerp(0.22, 0.32, run);", "tw = -df * (REF.on ? lerp(REF.pw, REF.pr, run) : lerp(0.22, 0.32, run)), tc = REF.on ? df * lerp(REF.cw, REF.cr, run) : -tw * 0.75;");
rep("qY(this.yaw - tw * 0.75 + rTw", "qY(this.yaw + tc + rTw");
rep("* -0.035; this.hr = lerp(this.hr || 0, hipRoll, damp(12, dt));", "* (REF.on ? -lerp(REF.hw, REF.hrn, run) * smooth(0.2, 1, sp) - 0.035 * (1 - smooth(0.2, 1, sp)) : -0.035); this.hr = lerp(this.hr || 0, hipRoll, damp(12, dt));");
rep("qmul(qZ(lr * qh + rRoll), qX(lp * qh * 1.1", "qmul(qZ(lr * qh + rRoll - REF.on * REF.ro * (this.hr || 0) * smooth(0.2, 1, sp)), qX(lp * qh * 1.1");
rep("lg_ = lerp(FLOW.lagW, FLOW.lagR, run)", "lg_ = lerp(FLOW.lagW, FLOW.lagR, run) + REF.on * lerp(-0.06, 0.075, clamp((sp - 1) / 5.4, 0, 1))");
// ---- руки: розмах і згин ліктя за швидкістю, як у людини: у ході рука ззаду майже пряма, спереду зігнута; у бігу лікоть близько прямого кута
rep("const sw = lerp(u * lerp(0.2, 0.44, clamp(sp / 1.8, 0, 1)) - 0.02, u * 0.62 - 0.42, run) + am_, bend = lerp(0.18 + 0.10 * clamp(sp / 2, 0, 1) + Math.max(0, u) * 0.22, 1.5 + u * 0.22, run);", "const wa = clamp(sp / 1.8, 0, 1), fa = clamp((sp - 3) / 3.2, 0, 1), sw = lerp(u * lerp(0.18, 0.37, wa) - 0.05, u * lerp(0.54, 0.70, fa) - 0.40, run) + am_, bend = lerp(0.20 + 0.10 * wa + (u * 0.5 + 0.5) * 0.26 * wa, 1.62 + u * 0.24, run);");
// ---- перед сходинкою, бар'єром чи краєм людина дріботить: політ коротшає, щоб поштовхова нога встигла стати на землю там, де треба
rep("if (L && run && !jump && L.T > CLIMB.step) this.wcap", "if (L && run && !jump && L.T <= CLIMB.vault) this.nearL = this.t + 0.12; if (L && run && !jump && L.T > CLIMB.step) this.wcap");
rep("REF.fl, 0, 0.7)) : 1);", "REF.fl, 0, 0.7)) * (this.nearL > this.t ? REF.nl : 1) : 1);");
// лізти на низьке без хвата рук можна лише з ноги, що стоїть; інакше тіло просто осідає перед краєм — руки мають узяти вагу
rep("need: kind !== 'step' && kind !== 'stride' && T > (kind === 'over' ? 0.52 : MAN.free)", "need: kind !== 'step' && kind !== 'stride' && T > (kind === 'over' ? 0.52 : REF.on && !this.feet.some(f => !f.swing && f.b.tipT < 0.05) ? 0.42 : MAN.free)");
// притиснувся до стінки на бігу й завис на ній грудьми: це не стрибок, тож узятися за край можна
rep("|| this.armOff[1] > 0.1 || this.noSup > 0.2)", "|| this.armOff[1] > 0.1 || this.noSup > (REF.on && sp_ < 1.2 && Math.abs(this.vel[1]) < 1 ? 1.2 : 0.2))");
rep("const N = this.nm, wl = hyp(this.want[0], this.want[1]); this.climbCd", "const N = this.nm, wl = hyp(this.want[0], this.want[1]), sp_ = hyp(this.vel[0], this.vel[2]); this.climbCd");
// поштовх нагору лише такий, якого бракує: тіло, що вже летить високо, другого разу не підкидає
rep("this.spring(c.vy * lerp(0.7, 1, str)); c.jt = 0.8; }", "{ const dy = REF.on ? Math.max(0, P.p[1] - E[1] - K[1].p[1]) : 0, u = Math.sqrt(Math.max(0, c.vy * c.vy - 19.62 * dy)) * lerp(0.7, 1, str); if (u > this.vel[1]) this.spring(u); } c.jt = 0.8; }");
// перестрибування з самого початку польоту: нога щойно відірвалась, тож це той самий поштовх, тільки трохи сильніший
rep("const f = this.feet.find(q => !q.swing && q.on && q.b.tipT < 0.05), P = this.b[PELVIS].p; if (!f || this.airT > 0.02) return;", "let f = this.feet.find(q => !q.swing && q.on && q.b.tipT < 0.05), late = false; const P = this.b[PELVIS].p; if (!f && REF.on && L.T <= CLIMB.step && this.noSup < 0.16) { f = this.feet[0].t < this.feet[1].t ? this.feet[0] : this.feet[1]; late = true; } if (!f || this.airT > (late ? 0.16 : 0.02)) return;");
rep("if (tm > FLOW.htm || tm < FLOW.hmn) return;", "if (tm > FLOW.htm || tm < (late ? 0.07 : FLOW.hmn) || (late && vy - this.vel[1] > REF.air)) return;");
};
