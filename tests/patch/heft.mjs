// Рівновага з вагою в руках: спільний центр мас тіла й того, що воно тримає, стоїть над стопами. Чим важче й далі від тіла, тим сильніше корпус відхиляється назад, а вантаж притиснутий до живота й нахилений разом з ним.
export default rep => {
  const HEFT = { back: 2.9, max: 0.42, side: 1.3, gap: 0.015, top: 1.10, low: 0.98, dip: 0.05, calm: 0.75, k: 12, turn: 1.2, acc: 1.0, bud: 3, toss: 170 };
  rep("const LIFT = 46,", `const HEFT = ${JSON.stringify(HEFT)};\nconst LIFT = 46,`);
  rep("  assist(dt) {\n", `  // вага m у точці p: на скільки тілу треба зсунути свій центр мас, щоб спільний лишився над стопами (w — яка частка ваги вже в руках)
  heft(m, p, w, dt) {
    const H = this.hs || (this.hs = Z2()), k = damp(HEFT.k, dt), q = w * m / (this.mass + m); H[0] += (clamp((p[0] - this.com[0]) * q, -0.3, 0.3) - H[0]) * k; H[1] += (clamp((p[2] - this.com[2]) * q, -0.3, 0.3) - H[1]) * k; this.Ls[0] = H[0]; this.Ls[1] = H[1]; this.hasLoad = true; this.hvy = lerp(this.hvy || 0, clamp(w * m / LIFT, 0, 1.3), k);
    return [clamp((H[0] * this.fwd[0] + H[1] * this.fwd[2]) * HEFT.back, -HEFT.max, HEFT.max), clamp((H[0] * this.left[0] + H[1] * this.left[2]) * HEFT.side, -0.3, 0.3)];
  },
  assist(dt) {
`);
  rep("k = damp(9, dt), W0 = this.mass * 9.81", "k = damp(this.carry ? 60 : 9, dt), W0 = this.mass * 9.81"); // вагу у власних руках тіло знає наперед, а вітер — ні
  rep("if (d < 0.75 && d < bd && b.p[1] - this.gy < 1.3", "if (d < (q[0] * this.fwd[0] + q[2] * this.fwd[2] > 0.75 * (d + b.size / 2) ? 1.15 : 0.6) && d < bd && b.p[1] - this.gy < 1.3");
  rep("const s = load.size, up = this.liftY = Math.min(1.04, Math.max(this.liftY || 0, load.p[1] - this.gy - 0.02) + dt * lerp(1.0, 0.5, load.m / LIFT)), t = V(C.p[0] + this.fwd[0] * (0.17 + s / 2), this.gy + up, C.p[2] + this.fwd[2] * (0.17 + s / 2)), e = sub(t, load.p), v = sub(load.v, this.vel), M = load.m,", `const s = load.size, M = load.m, hv = clamp(M / LIFT, 0, 1), up = this.liftY = Math.min(lerp(HEFT.top, HEFT.low, hv), Math.max(this.liftY || 0, load.p[1] - this.gy - 0.02) + dt * lerp(1.0, 0.5, hv)), at = smooth(0.62, 0.92, up), B = this.b[PELVIS].p, hk = clamp((this.gy + up - B[1]) / Math.max(0.2, C.p[1] - B[1]), 0, 1), th = this.hth = lerp(this.hth || 0, clamp(Math.atan2(this.upC[0] * this.fwd[0] + this.upC[2] * this.fwd[2], Math.max(0.3, this.upC[1])), -0.45, 0) * at, damp(7, dt)), r0 = lerp(0.17, RIG.rTorso + HEFT.gap, at) + s / 2 * (1 + 0.4 * Math.abs(th)),
        t = V(lerp(C.p[0], lerp(B[0], C.p[0], hk), at) + this.fwd[0] * r0, this.gy + up, lerp(C.p[2], lerp(B[2], C.p[2], hk), at) + this.fwd[2] * r0).slice(), e = sub(t, load.p), v = sub(load.v, this.vel),`);
  rep("const a = qlog(qmul(qY(this.yaw), qconj(load.q))), y = [0, 1, 2].map(i => i === 1 ? wrapPi(a[1] * 1) : a[i]); const q4 = Math.round(y[1] / 1.5708) * 1.5708; y[1] -= q4; for", "const y = Z3(); { let bd = -1; for (let n = 0; n < 4; n++) { const g = qmul(qmul(qY(this.yaw), qX(th)), qY(n * 1.5708)), d = Math.abs(g[0] * load.q[0] + g[1] * load.q[1] + g[2] * load.q[2] + g[3] * load.q[3]); if (d > bd) { bd = d; set3(y, qlog(qmul(g, qconj(load.q)))); } } } for"); // ящик лежить на корпусі й нахиляється разом з ним
  rep("load.t[i] += q; C.t[i] -= q; if (REC)", "load.t[i] += q; C.t[i] -= q; this.ltN[i] -= q; if (REC)");
  rep("const lo = clamp((1.0 - up) / 0.8, 0, 1); X.dip = 0.34 * lo; X.pit = 0.85 * lo - 0.16 * M / LIFT * (1 - lo); cap = lerp(3.2, 1.0, clamp(M / LIFT, 0, 1));", "const lo = clamp((0.92 - up) / 0.72, 0, 1), bl = this.heft(M, load.p, smooth(0.02, 0.2, load.p[1] - s / 2 - this.gy), dt); X.dip = 0.34 * lo + HEFT.dip * hv; X.pit = 0.85 * lo - bl[0] * (1 - lo); X.roll = bl[1]; cap = lerp(3.4, 1.15, hv);");
  rep("} else { this.carry = null; this.liftY = 0; }", "} else { this.carry = null; this.liftY = 0; this.hvy = (this.hvy || 0) * Math.exp(-6 * dt); if (this.hs) this.hs[0] = this.hs[1] = 0; }");
  // під вагою корпус тримається рівніше: розгін і поворот його майже не хитають
  rep("const X = this.rx, xe =", "const qh = 1 - HEFT.calm * Math.min(1, this.hvy || 0); const X = this.rx, xe =");
  rep("qX(lp * 0.55 + rPit * 0.4)))", "qX(lp * qh * 0.55 + rPit * 0.4)))"); rep("qmul(qZ(lr + rRoll), qX(lp * 1.1 + rPit", "qmul(qZ(lr * qh + rRoll), qX(lp * qh * 1.1 + rPit"); rep("qmul(qZ(lr * 0.7 + this.hr", "qmul(qZ(lr * qh * 0.7 + this.hr");
  // з вагою повертається повільніше й розганяється м'якше: ноги встигають за вантажем
  rep("* (1 + 1.2 * E), wq = clamp(d * (7 + 4 * E), -r, r) * ctrl;", "* (1 + 1.2 * E) / (1 + HEFT.turn * Math.min(1, this.hvy || 0) * (1 + 0.8 * E)), wq = clamp(d * (7 + 4 * E), -r, r) * ctrl;");
  rep("wl > 0.1 ? 8.5 : 6.5, fast) * (1 + 1.3 * E) * dt", "wl > 0.1 ? 8.5 : 6.5, fast) * (1 + 1.3 * E) / (1 + HEFT.acc * Math.min(1, this.hvy || 0)) * dt");
  rep("v = sub(load.v, this.vel),", "yw = this.yawV || 0, v = sub(load.v, [this.vel[0] + yw * (load.p[2] - this.com[2]), this.vel[1], this.vel[2] - yw * (load.p[0] - this.com[0])]),");
  rep("this.bud0 = ASSIST * bud;", "this.bud0 = ASSIST * bud * (1 + HEFT.bud * Math.min(1, this.hvy || 0));");
  // спершу повернутись, тоді йти: важке не носять боком
  rep("cap = lerp(3.4, 1.15, hv);", "cap = lerp(3.4, 1.15, hv); { const l = hyp(this.want[0], this.want[1]); if (l > 0.1) cap *= lerp(1, clamp(0.55 + 0.75 * (this.want[0] * this.fwd[0] + this.want[1] * this.fwd[2]) / l, 0.25, 1), Math.min(1, hv * 1.6)); } this.tossing(dt, X, load, HEFT.toss);");
  // кидок: присів і відвів вантаж до себе, тоді ноги й корпус штовхають уперед, руки відпускають на розгоні; віддача йде через ноги в землю
  rep("  shove() { if (this.carry && this.state === 'stand') {", "  shove() { if (this.carry && this.state === 'stand') { if (!this.toss) this.toss = { t: 0 }; return; } if (this.carry) {");
  rep("  assist(dt) {\n", `  tossing(dt, X, b, E) { const q = this.toss; if (!q) return; q.t += dt; const u = q.t; if (u < 0.24) { X.dip += 0.13; X.pit -= 0.06; } else { X.dip = 0; X.pit = 0.20; } this.want = [this.want[0] * 0.4, this.want[1] * 0.4]; void b; void E; },
  assist(dt) {
`);
  rep("e = sub(t, load.p), yw = this.yawV", "tq = this.toss, tu = tq ? tq.t : -1, tv = tq ? Math.min(6.2, Math.sqrt(2 * HEFT.toss / M)) : 0, e = sub(tu >= 0 && tu < 0.24 ? mad(V(t[0], t[1] - 0.10, t[2]), this.fwd, 0.02) : t, load.p), yw = this.yawV");
  rep("const l = len(F), mx = ACT.arms * 1.25 * str;", "if (tu >= 0.24) { const k = 28; F = V((this.fwd[0] * tv - v[0]) * k * M, (9.81 + (tv * 0.55 - v[1]) * k) * M, (this.fwd[2] * tv - v[2]) * k * M); } const l = len(F), mx = ACT.arms * (tu >= 0.24 ? 3 : 1.25) * str;");
  rep("if (this.calm < 0.35 || (len(e) > 0.75 && this.st > 0.5)) {", "if (tu >= 0.24 && (v[0] * this.fwd[0] + v[2] * this.fwd[2] > 0.86 * tv || tu > 0.5)) { const d = sub(V(this.vel[0] + this.fwd[0] * tv, this.vel[1] + tv * 0.5, this.vel[2] + this.fwd[2] * tv), load.v), J = mul(d, M * 0.7).slice(); this.toss = null; this.release(); this.noGrab = 0.7; load.impulse(J); this.b[CHEST].impulse(mul(J, -0.5)); this.onThrow && this.onThrow(load); } else if (this.calm < 0.35 || (len(e) > (tu >= 0 ? 1.2 : 0.75) && this.st > 0.5)) { this.toss = null;");
  rep("} else { this.carry = null; this.liftY = 0; this.hvy", "} else { this.carry = null; this.toss = null; this.liftY = 0; this.hvy");
  rep("if (this.rest > 0.14 + 0.9 * E)", "if (this.rest > 0.14 + 0.9 * E + (this.carry ? 0.7 : 0))"); // з ящиком у руках наступив на інший ящик: ноги шукають землю, а не падають
};
