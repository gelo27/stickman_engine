// Аркадність (TUNE.arcade, 0..1) діє лише на персонажа гравця: h.player = true. h.ez — її поточна сила.
export default rep => {
rep("  mortal: 0,", "  arcade: 0.7,  // 0 = чиста фізика, 1 = слухається миттєво; діє лише на персонажа гравця\n  mortal: 0,");
rep("  update(dt) {\n    this.t += dt; this.st += dt; this.measure();", "  update(dt) {\n    this.ez = this.player && !this.nm.drunk ? TUNE.arcade : 0;\n    this.t += dt; this.st += dt; this.measure();");
// --- 1. швидший відгук: розгін, розворот, менше самогальмування на дузі
rep("S = lerp(0.12, 1, smooth(0.05, 0.8, this.calm)), ctrl = smooth(0.25, 0.85, this.calm);", "E = this.ez, S = lerp(0.12, 1, smooth(0.05, 0.8 - 0.35 * E, this.calm)), ctrl = smooth(0.25 - 0.1 * E, 0.85 - 0.4 * E, this.calm);");
rep("Math.max(cen, 1.5) / Math.max(wl * cw, 0.1))", "Math.max(cen, 1.5) * (1 + 2 * E) / Math.max(wl * cw, 0.1))");
rep("const k = 1 - lerp(0.45, 0.8, fast) * sharp, rot = clamp(dA, -lerp(1.5, 0.75, fast), lerp(1.5, 0.75, fast))", "const k = 1 - lerp(0.45, 0.8, fast) * sharp * (1 - 0.45 * E), rq_ = lerp(1.5, 0.75, fast) + 1.6 * E, rot = clamp(dA, -rq_, rq_)");
rep("am = lerp(wl > 0.1 ? 5 : 6, 8.5, fast) * dt,", "am = lerp(wl > 0.1 ? 5 : 6, 8.5, fast) * (1 + 1.3 * E) * dt,");
rep("d = lerp(d, c + clamp(wrapPi(d - c), -0.5, 0.5), g); } const r = lerp(4.2, 4.8, clamp(vtl / 5, 0, 1)), wq = clamp(d * 7, -r, r) * ctrl; this.yawV = lerp(this.yawV || 0, wq, damp(14, dt));", "d = lerp(d, c + clamp(wrapPi(d - c), -0.5 - 0.9 * E, 0.5 + 0.9 * E), g); } const r = lerp(4.2, 4.8, clamp(vtl / 5, 0, 1)) * (1 + 1.2 * E), wq = clamp(d * (7 + 4 * E), -r, r) * ctrl; this.yawV = lerp(this.yawV || 0, wq, damp(14 + 14 * E, dt));");
rep("if (sup && wl > 0.1 && lead > GAIN.rL) { const k = GAIN.rL / lead;", "if (sup && wl > 0.1 && lead > GAIN.rL * (1 + E)) { const k = GAIN.rL * (1 + E) / lead;");
// --- 2. «невидима рука»: веде центр мас туди, куди показує стік, поки персонаж при тямі
rep("    // --- орієнтація корпусу ----", `    if (E > 0) { // сила розподілена за масою, тож не крутить тіло
      const g = E * smooth(0.2, 0.55, this.calm) * (this.stun > 0 || this.nm.zap ? 0 : 1) * (this.nm.stag ? 0.5 : 1) * (air && !(this.rest > 0.03) ? 0.3 : 1) * (1 - 0.7 * (this.slick || 0)), k = 9, rs = E > 0.3 && this.rest > 0.03, mx = (air && !rs ? 6 : 13) * g; let hx = (this.vt[0] - (this.vel[0] - this.vs[0])) * k * g + dvx / dt * 0.5 * g, hz = (this.vt[1] - (this.vel[2] - this.vs[2])) * k * g + dvz / dt * 0.5 * g; const l = hyp(hx, hz); if (l > mx) { hx *= mx / l; hz *= mx / l; } let hy = 0; if (this.jumpT <= 0) { const hr = P.p[1] - w.groundAt(P.p[0], P.p[2], P.p[1], GRD).y, dn = hd - 0.04 - hr; if (dn > 0 && hr > 0.25) hy = clamp(dn * 90 - this.vel[1] * 9, 0, 16) * g; } if (rs) hy = Math.max(hy, 13 * g); this.hand2 = hyp(hx, hz); if (!this.carry && !this.towing && !this.holding) for (const b of this.b) b.force([hx * b.m, hy * b.m, hz * b.m]);
    }
    // --- орієнтація корпусу ----`);
rep("* TUNE.assist * (1 - 0.85 * (this.slick || 0)) * (1 - 0.94 * (this.edge || 0));", "* TUNE.assist * (1 + 2.2 * E * smooth(0.2, 0.55, this.calm)) * (1 - 0.85 * (1 - 0.6 * E) * (this.slick || 0)) * (1 - 0.94 * (1 - 0.7 * E) * (this.edge || 0));");
// --- 3. поріг падіння: дрібні зіткнення лише похитують; сильний удар діє на повну
rep("let d = Math.max(0, dv) *", "const E = this.ez || 0, soft = 1 - 0.8 * E * smooth(5.5, 3.2, dv); let d = soft * Math.max(0, dv) *");
rep("if (dv > 1.15 && this.jumpT <= 0) this.nm.pushed(", "if (dv > 1.15 + 1.7 * E && this.jumpT <= 0) this.nm.pushed(");
rep("if (hj > 2.2) { d += (hj - 2.2) * 0.12; if (hj > 6.5) this.stun = Math.max(this.stun, Math.min(2.2, (hj - 5) * 0.35)); }", "if (hj > 2.2 + 2 * E) { d += (hj - 2.2 - 2 * E) * 0.12; if (hj > 6.5 + 4 * E) this.stun = Math.max(this.stun, Math.min(2.2, (hj - 5 - 4 * E) * 0.35) * (1 - 0.5 * E)); }");
rep("if (dv > 0.3 && this.state === 'stand') { this.stagT = 0; this.stagD = Math.max(this.stagD || 0, 0.6 + Math.random() * 1.2); }", "if (dv > 0.3 + 1.4 * E && this.state === 'stand') { this.stagT = 0; this.stagD = Math.max(this.stagD || 0, (0.6 + Math.random() * 1.2) * (1 - 0.6 * E)); }");
rep("(0.07 + 0.05 * Math.random()) / TUNE.reflex); // мозок", "(0.07 + 0.05 * Math.random()) * (1 - 0.7 * E) / TUNE.reflex); // мозок");
rep("this.calm = Math.max(0, this.calm - 0.24 * k - 0.05 * n);", "this.calm = Math.max(0, this.calm - (0.24 * k + 0.05 * n) * (1 - 0.55 * (this.ez || 0)));");
rep("if (this.pain > 1 && Math.random() < 0.5)", "if (this.pain > 1 + 0.4 * (this.ez || 0) && Math.random() < 0.5)");
rep("pk = c.kneesProb * k *", "pk = (1 - 0.8 * (h.ez || 0)) * c.kneesProb * k *");
rep("this.calm - (s - 4.6) * 0.45)", "this.calm - (s - 4.6 - 2.2 * (this.ez || 0)) * (s > 4.6 + 2.2 * (this.ez || 0) ? 0.45 : 0))");
rep("this.stun > 0 || (air && (v[1] < -6.2 ||", "this.stun > 0 || (air && (v[1] < -6.2 - 1.6 * E ||");
rep("if (P.p[1] - g > 2.0) {", "if (P.p[1] - g > 2.0 + 1.6 * E) {");
rep("if (this.edge > 0.6 && (", "if (this.edge > 0.6 && !(E > 0.3 && this.gap < 2.6) && (");
rep("if (top > 0.5 && top < 1.12) { this.tumble(d, top); return; }", "if (E > 0.3) { if (top > 0.15) { const q = this.vt[0] * r.n[0] + this.vt[1] * r.n[2]; if (q < 0) { this.vt[0] -= r.n[0] * q * 0.35; this.vt[1] -= r.n[2] * q * 0.35; } } } else if (top > 0.5 && top < 1.12) { this.tumble(d, top); return; }");
rep("low = h < (this.rise != null ? 0.33 : 0.42)", "low = h < (this.rise != null ? 0.33 : 0.42) - 0.1 * E * smooth(0.2, 0.5, this.calm)");
rep("this.bad > 0.07 + 0.08 * fight", "this.bad > 0.07 + 0.08 * fight + 0.16 * E * smooth(0.2, 0.5, this.calm)");
rep("const rz = this.rt < 0.8 ?", "const rz = 0.35 * E * smooth(0.2, 0.5, this.calm) + (this.rt < 0.8 ?");
rep("smooth(0.8, 0.3, this.rt) : 0; const back", "smooth(0.8, 0.3, this.rt) : 0); const back");
rep("if (this.rest > 0.14) {", "if (this.rest > 0.14 + 0.9 * E) {"); // сів верхи на бар'єр: зісковзує, а не валиться
// --- 4. коротке балансування, під час якого вже можна йти
rep("(this.state === 'stand' ? 0.42 : 0.4) * TUNE.recover)", "(this.state === 'stand' ? 0.42 : 0.4) * (1 + 2.6 * E) * TUNE.recover)");
rep("this.stun = Math.max(0, this.stun - dt);", "this.stun = Math.max(0, this.stun - dt * (1 + 1.2 * E));");
rep("this.limp[i] - dt * 0.09 * TUNE.recover)", "this.limp[i] - dt * 0.09 * (1 + 2.5 * E) * TUNE.recover)");
rep("this.pain - dt * 0.11 * TUNE.recover)", "this.pain - dt * 0.11 * (1 + 2.5 * E) * TUNE.recover)");
rep("|| s.t > 4) this.stag = null;", "|| s.t > 4 - 4.4 * (h.ez || 0)) this.stag = null;");
rep("this.assist(dt); if (this.nm.want && !this.towing) this.want = this.nm.want;", "this.assist(dt); if (this.nm.want && !this.towing) { const q = this.nm.want, e = this.nm.stag ? 0.6 * this.ez : 0; this.want = e && hyp(want0[0], want0[1]) > 0.1 ? [lerp(q[0], want0[0], e), lerp(q[1], want0[1], e)] : q; }");
// --- 5. швидкий підйом
rep("(wantUp ? 0.25 : this.opt.lazy ?? 0.7) + Math.min(1, this.pain || 0) * 1.6 + (this.tired || 0)", "((wantUp ? 0.25 : this.opt.lazy ?? 0.7) + Math.min(1, this.pain || 0) * 1.6 + (this.tired || 0)) * (1 - 0.85 * this.ez)");
rep("if ((this.slow > 0.28 ||", "if ((this.slow > 0.28 * (1 - 0.7 * this.ez) ||");
rep("this.u += dt * (this.opt.spry || 1.05) *", "this.u += dt * (this.opt.spry || 1.05) * (1 + 1.1 * this.ez) *");
rep("ease = smooth(0, 0.3, this.st), w = this.w, Gh", "ease = smooth(0, 0.3 - 0.15 * this.ez, this.st), w = this.w, Gh");
rep("help = ASSIST * TUNE.assist * str * ease *", "help = ASSIST * TUNE.assist * (1 + 1.4 * this.ez) * str * ease *");
rep("hm = stage ? 5.5 : 2.2", "hm = (stage ? 5.5 : 2.2) * (1 + this.ez)");
rep("clamp(ey * 6, -0.8, 0.95)", "clamp(ey * 6, -0.8, 0.95 + 0.9 * this.ez)");
rep("+ dt * 0.8 * smooth(0, 0.5, this.calm)", "+ dt * 0.8 * (1 + 1.6 * E) * smooth(0, 0.5, this.calm)");
rep("> 0.5 ? 0.45 : 1); const e = smooth(-0.08, 0.75, this.rt);", "> 0.5 ? 0.45 : 1) * (1 + 1.2 * E); const e = smooth(-0.08, 0.75, this.rt);");
rep("(this.opt.roll ?? Math.random()) > (this.opt.roll != null ? 0.5 : 0.65))", "(this.opt.roll ?? Math.random()) > (this.opt.roll != null ? 0.5 : 0.65 + 0.5 * this.ez))");
};
