// Удари з ключових поз усього тіла (moves.js): тут — лише місця, де вони під'єднані до мозку людини
import fs from 'node:fs'; const src = n => fs.readFileSync(new URL('./' + n, import.meta.url), 'utf8');
export default rep => {
  const between = (a, b, n) => { const s = rep.src(), i = s.indexOf(a), j = s.indexOf(b, i); if (i < 0 || j < 0) throw new Error('strike: немає ' + (i < 0 ? a : b).slice(0, 80)); rep(s.slice(i, j), n); };
  between("  punch(i = Math.random()", "  // ---- руки під завданням", "  // кого бити: найближчий — у moves.js\n"); between("  landHit(f, k, n, J, p) {", "  take(i, b, p, fmax)", "");
  rep("// ---- поведінка статистів", src('moves.js') + "// ---- поведінка статистів");
  between("    if (this.pu) { const u = this.pu.t / this.pu.T", "    // --- низька стеля", "    X.hp = 0; { const y = this.fight(dt, X, st, ok); if (y != null) yawTo = y; }\n");
  between("    if (this.pu) { const q = this.pu; q.t += dt;", "  },\n", "    this.fightArms(dt, used, C);\n");
  // поза удару вже крива в часі: тіло йде за нею без додаткового згладжування
  rep("const kk = damp(st ? 6 : 12, dt);", "const fq_ = this.pu ? 1 : 0, kk = damp(fq_ ? 48 : st ? lerp(6, 14, this.fgt || 0) : 12, dt); this.xh = lerp(this.xh || 0, st ? X.hp : 0, damp(fq_ ? 48 : 14, dt));");
  rep("this.xw = lerp(this.xw || 0, X.tw, damp(18, dt));", "this.xw = lerp(this.xw || 0, X.tw, damp(fq_ ? 48 : 18, dt));");
  rep("clamp(wrapPi(yawTo - this.yaw) * 7, -4.5, 4.5) * dt", "clamp(wrapPi(yawTo - this.yaw) * (this.pu ? 13 : 7), this.pu ? -10 : -4.5, this.pu ? 10 : 4.5) * dt");
  // таз веде удар окремо від грудей; вага переходить уперед і вбік
  rep("let qp = qmul(qY(this.yaw + tw), qmul(qZ(lr * qh * 0.7 + this.hr +", "let qp = qmul(qY(this.yaw + tw + (this.xh || 0)), qmul(qZ(lr * qh * 0.7 + this.hr + (this.pu && this.pu.leg ? 0.75 * (this.xr || 0) : 0) +");
  rep("this.rootSet(this.root, qp, 1200, 95, this.bud0 * 0.55); this.rootSet(this.rootC, qc, 900, 75, this.bud0 * 0.45);", "{ const k = this.pu ? 3 : 1; this.rootSet(this.root, qp, 1200 * k, 95 * k, this.bud0 * 0.55 * k); this.rootSet(this.rootC, qc, 900 * k, 75 * k, this.bud0 * 0.45 * k); for (const [R, q, i] of [[this.root, qp, 0], [this.rootC, qc, 1]]) { const L = this.wq_ || (this.wq_ = [null, null]), o = L[i]; if (this.pu) { if (o) { const d = qlog(qmul(q, qconj(o))), l = len(d) / dt; set3(R.wt, l > 25 ? V(0, 0, 0) : mul(d, 0.9 / dt)); } L[i] = q.slice(); } else if (o) { R.wt.fill(0); L[i] = null; } } }");
  rep("const mx = (F[0].plant[0] + F[1].plant[0]) / 2, mz = (F[0].plant[2] + F[1].plant[2]) / 2;", "const mx = (F[0].plant[0] + F[1].plant[0]) / 2 + this.fwd[0] * (this.wf || 0) + this.left[0] * (this.wl || 0), mz = (F[0].plant[2] + F[1].plant[2]) / 2 + this.fwd[2] * (this.wf || 0) + this.left[2] * (this.wl || 0);");
  // у стійці ліва нога трохи попереду
  rep("const a = F[0], b = F[1], dx = a.plant[0] - b.plant[0], dz = a.plant[2] - b.plant[2], la = dx * lf[0] + dz * lf[2], lo = dx * fw[0] + dz * fw[2],", "const a = F[0], b = F[1], dx = a.plant[0] - b.plant[0], dz = a.plant[2] - b.plant[2], fs_ = FT.bl * (this.fgt || 0), la = dx * lf[0] + dz * lf[2], lo = dx * fw[0] + dz * fw[2] - fs_,");
  rep("f.goal = W > 0.5 ? [o.plant[0] + dx / W * f.s * nw, 0, o.plant[2] + dz / W * f.s * nw] : [o.plant[0] + lf[0] * f.s * nw, 0, o.plant[2] + lf[2] * f.s * nw];", "f.goal = W > 0.5 && fs_ < 0.1 ? [o.plant[0] + dx / W * f.s * nw, 0, o.plant[2] + dz / W * f.s * nw] : [o.plant[0] + (lf[0] * nw + fw[0] * fs_) * f.s, 0, o.plant[2] + (lf[2] * nw + fw[2] * fs_) * f.s];");
  // голова: погляд у ціль, підборіддя вниз; від удару її ще й розвертає
  rep("t = this.threat ? this.threat.p : L ?", "t = this.pu && this.pu.foe ? this.pu.foe.b[HEAD].p : this.threat ? this.threat.p : L ?"); rep("qnlerp(this.hq, q, damp(9, dt))", "qnlerp(this.hq, q, damp(this.pu ? 24 : 9, dt))"); rep("qmul(qX(X.neck[0] * e), qZ(X.neck[1] * e))", "qmul(qY((X.neck[2] || 0) * e), qmul(qX(X.neck[0] * e), qZ(X.neck[1] * e)))");
  // нога, що б'є, не слухається планувальника кроків
  rep("      if (f.swing) {\n        if (!F[1 - f.i].on", "      if (this.pu && this.pu.leg && this.pu.i === f.i && this.pu.go) { f.kk = 1; f.goal = null; this.gath = null; this.strikeLeg(f, dt); continue; }\n      if (f.kk) { f.kk = 0; f.swing = true; f.t = 0.45; f.T = 0.36; f.rate = 1; f.tick = 3; f.nx = f.nz = 0; f.ny = this.gy; f.lx = null; f.ex = f.ez = 0; f.hgt = f.hgtT = f.lift = 0; set3(f.from, sole); set3(f.to, sole); f.y0 = f.yaw; }\n      if (f.swing) {\n        if (!F[1 - f.i].on");
  rep("const l = len(q), mx = lerp(110, FLOW.sd, rs_) * lerp(0.3, 1, this.calm);", "const l = len(q), mx = (f.kk ? 420 : lerp(110, FLOW.sd, rs_)) * lerp(0.3, 1, this.calm);");
  rep("lw = 1 - 0.8 * this.legWeak[f.i], tl =", "lw = (1 - 0.8 * this.legWeak[f.i]) * (f.kk ? 2.2 : 1), tl = f.kk ? 1.5 :");
  // вага переходить на опорну ногу
  rep("let gx = 0, gz = 0, gyf = 0;", "let gx = 0, gz = 0, gyf = 0; const kq = this.pu && this.pu.leg && (this.pu.go || (this.pu.near ?? 9) < 0.3) ? F[1 - this.pu.i] : null;");
  rep("      if (this.gath) { const f = this.gath.f, o = F[1 - f.i], q = this.gath.go", "      if (kq && !kq.swing) { const b = this.wf || 0; gx = clamp((kq.plant[0] + this.fwd[0] * b - this.com[0]) * 30 - v[0] * 8, -4.5, 4.5); gz = clamp((kq.plant[2] + this.fwd[2] * b - this.com[2]) * 30 - v[2] * 8, -4.5, 4.5); } else if (this.gath) { const f = this.gath.f, o = F[1 - f.i], q = this.gath.go");
  // хто б'ється — думає щокадру
  { const s = rep.src(), a = "Math.max(0, (this.hurry || 0) - dt, this.react > 0 ? 0.4 : 0)"; rep(a, a.replace("this.react > 0 ?", "this.pu || this.react > 0 ?")); void s; }
  // непритомність
  rep("    if (!this.stun) this.calm =", "    if (this.ko > 0) { this.ko -= dt; if (this.ko > 0) { this.stun = Math.max(this.stun, 0.4); if (this.state === 'stand') this.knock(); } } this.dz = Math.max(0, (this.dz || 0) - 0.06 * dt);\n    if (!this.stun) this.calm =");
  { const s = rep.src(); let n = 0; for (const t of ["this.sub = this.nm.dead ? 'мертвий' : this.nm.zap ? 'електрошок' : this.nm.fire ? 'горить' : this.stun > 0 ? 'приголомшений'", "this.sub = this.nm.dead ? 'мертвий' : this.nm.zap ? 'електрошок' : this.nm.fire ? 'збиває полум’я' : this.stun > 0 ? 'приголомшений'"]) { if (s.includes(t)) { rep(t, t.replace("this.stun > 0 ?", "this.ko > 0 ? 'непритомний' : this.stun > 0 ?")); n++; } } if (n < 2) throw new Error('strike: підписи ' + n); }
  // боєць: серії з кількох ударів, коли попередній ще не завершився
  rep("h.grab = false; if (dn || this.t > 0 || h.calm < 0.5) return;", "h.grab = false; if (h.pu) { if (this.more > 0 && !dn && h.smart()) this.more--; return; } if (dn || this.t > 0 || h.calm < 0.5) return;");
  rep("if (r < 0.74) h.punch(); else if (r < 0.88) h.shove();", "if (r < 0.76) { if (h.smart()) this.more = Math.random() * 3 | 0; } else if (r < 0.88) h.shove();");
  rep("this.guard ? \"б'ється\"", "this.pu ? { jab: 'прямий лівою', cross: 'прямий правою', hook: 'хук', upper: 'аперкот', slap: 'ляпас', hay: 'з розмаху', kick: this.pu.back ? 'копняк' : \"б'є ногою\", round: 'боковий ногою', knee: 'коліном', stomp: 'топче' }[this.pu.kind] || \"б'є\" : this.guard ? \"б'ється\"");
  rep("on_punch() { this.reach(); this.me.punch(); }", "on_punch() { this.reach(); this.me.punch(); } on_strike(k) { this.reach(); this.me.strike(k); } on_ko() { const me = this.me, h = (this.reach(), me.mark(2.5)); if (h) h.blackout(20); }");
};
