// Рани кінцівок: спільний стан, від якого людина кульгає, осідає на коліно, не встає, не користується рукою
import fs from 'node:fs';
let s = fs.readFileSync('index.html', 'utf8'); const rep = (a, b) => { const n = s.split(a).length - 1; if (n !== 1) throw new Error('wound: ' + n + ' збігів: ' + a.slice(0, 90)); s = s.replace(a, () => b); };
rep("// ---- поведінка статистів: боєць, стрілець", fs.readFileSync(new URL('./wound.js', import.meta.url), 'utf8') + "// ---- поведінка статистів: боєць, стрілець");
rep("this.pp = null; this.ppT = 0;", "this.pp = null; this.ppT = 0; this.inj = new Float64Array(4); this.injT = new Float64Array(4); this.injA = false; this.lame = 0;");
rep("h.stun = 0; h.pain = 0; h.woundT = 0; h.limp.fill(0); break; }", "h.stun = 0; h.pain = 0; h.woundT = 0; h.limp.fill(0); h.inj.fill(0); h.injA = false; h.lame = 0; h.armOff[0] = h.armOff[1] = 0; break; }");
rep("this.armOff.fill(0); this.limp.fill(0); this.pain = 0; this.rx = null; this.stagD = 0;", "this.armOff.fill(0); this.limp.fill(0); this.inj.fill(0); this.injA = false; this.lame = 0; this.pain = 0; this.rx = null; this.stagD = 0;");
// ---- джерела: куля, удар, біта, падіння, стіна, пікап, вибух, кинуте
rep("    this.nm.shot({ part, zone, at, dir, k, n, ff });\n", "    this.nm.shot({ part, zone, at, dir, k, n, ff }); this.maim(part, J / 80 * WND.gun * (part === SHIN || part === SHIN + 2 || part === FARM || part === FARM + 2 ? 0.9 : 1));\n");
rep("    this.onHit && this.onHit(p, J, kind, f, k, n, ko); f.onShoved", "    if (k >= UARM && !end) { f.maim(k, J * (M.bat ? WND.bat : leg ? WND.leg : WND.fist) * (k < THIGH && M.bat ? 1.5 : 1)); if (M.bat && k >= THIGH && f.state === 'stand' && !f.player && Math.abs(dot(n, f.fwd)) < 0.75) f.trip(n); }\n    this.onHit && this.onHit(p, J, kind, f, k, n, ko); f.onShoved");
rep("if (this.fv > HP.fall) h.harm(", "if (this.fv > HP.fall - 0.7) h.landed((this.fv - HP.fall + 0.7) * (this.flu > 0 ? 0.6 : 1)); if (this.fv > HP.fall) h.harm(");
rep("m.harm((v - HP.truck) * HP.truckK, 'груди', 1.3); }", "const k = (c.A.tag === 'truck' ? c.B : c.A).part; m.harm((v - HP.truck) * HP.truckK, 'груди', 1.3); m.maim(k >= UARM ? k : THIGH + (Math.random() * 4 | 0), Math.min(0.6, (v - HP.truck) * WND.truck)); }");
rep("h.stun = Math.max(h.stun, f * 1.1); } h.harm(", "h.stun = Math.max(h.stun, f * 1.1); h.maim(UARM + (Math.random() * 8 | 0), Math.min(0.7, f * WND.boom)); h.maim(THIGH + (Math.random() * 4 | 0), Math.min(0.6, f * WND.boom * 0.6)); } h.harm(");
rep("    if (head && k > 0.6 && h.daze(", "    h.maim(h.limbAt(p), Math.min(0.45, 0.16 * k)); if (head && k > 0.6 && h.daze(");
// ---- час
rep("this.limp[i] = Math.max(0, this.limp[i] - dt * 0.09 * (1 + 2.5 * E) * TUNE.recover); }", "this.limp[i] = Math.max(0, this.limp[i] - dt * 0.09 * (1 + 2.5 * E) * TUNE.recover); } if (this.injA) this.injTick(dt);");
// ---- кульгання: на хвору ногу ступає коротко й осідає, корпус хилиться до неї; на здоровій затримується
rep("lerp(9, 1.7, smooth(0.1, 0.5, hurt))", "lerp(9, 1.25, smooth(0.1, 0.5, hurt))");
rep("T *= 1 - 0.28 * this.limp[1 - f.i] + 0.18 * this.limp[f.i];", "T *= 1 - 0.38 * this.limp[1 - f.i] + 0.24 * this.limp[f.i];");
rep("dw = moving ? lerp(DS, 0, Math.max(run, urg)) : 0.08;", "lx = moving && pick ? this.limp[pick.i] - this.limp[1 - pick.i] : 0, dw = moving ? lerp(DS, 0, Math.max(run, urg)) * (lx < 0 ? 1 + 0.8 * lx : 1) + Math.max(0, lx) * 0.13 * (1 - Math.max(run, urg)) : 0.08;");
rep("+ 0.035 * (F[0].on && !F[1].on ? this.limp[0] : F[1].on && !F[0].on ? this.limp[1] : 0);", "+ 0.09 * (F[0].on && !F[1].on ? this.limp[0] : F[1].on && !F[0].on ? this.limp[1] : 0);");
rep("lm = this.limp[0] - this.limp[1]; // різкий старт, повільний спад", "lm = this.limp[0] - this.limp[1], lb = Math.abs(lm) * (F[lm > 0 ? 0 : 1].on && !F[lm > 0 ? 1 : 0].on ? 1 : 0.25); this.lmp = lerp(this.lmp || 0, lb, damp(14, dt)); // різкий старт, повільний спад");
rep("rPit = (X ? X.pit * xe : 0) + this.nm.pit + (this.xp || 0),", "rPit = (X ? X.pit * xe : 0) + this.nm.pit + (this.xp || 0) + 0.26 * this.lmp + 0.07 * Math.abs(lm),");
rep("- 0.10 * lm * (F[lm > 0 ? 0 : 1].on ? 1 : 0.3);", "- 0.27 * Math.sign(lm) * this.lmp - 0.04 * lm;");
// ---- осідає на одне коліно: хвора ступня лишається позаду, коліно йде вперед і вниз, здорова нога виступає вперед
rep("hold: o.hold || (this.dead ?", "one: o.one ?? -1, hold: o.hold || (this.dead ?");
rep("for (const p of this.K.pl) p[1] = h.w.groundAt(", "if (this.K.one >= 0) h.kneePlan(this.K); for (const p of this.K.pl) p[1] = h.w.groundAt(");
rep("for (const f of this.feet) { const q = this.tip(f.b, KNEE_Y); kx += q[0] / 2; kz += q[2] / 2; if (f.b.touch < 0.05 && q[1]", "const one = K.one; for (const f of this.feet) { const q = this.tip(f.b, KNEE_Y); if (one < 0) { kx += q[0] / 2; kz += q[2] / 2; } else if (f.i === one) { kx = q[0]; kz = q[2]; } if (f.b.touch < 0.05 && (one < 0 || f.i === one) && q[1]");
rep("const gx = K.on > 0.05 ? kx - fw[0] * 0.13 : mx + fw[0] * 0.19, gz = K.on > 0.05 ? kz - fw[2] * 0.13 : mz + fw[2] * 0.19,", "const C1 = one >= 0 ? K.c : null, gx = C1 ? (K.on > 0.05 ? kx + fw[0] * WND.kn[2] - lf[0] * K.sd : C1[0]) : K.on > 0.05 ? kx - fw[0] * 0.13 : mx + fw[0] * 0.19, gz = C1 ? (K.on > 0.05 ? kz + fw[2] * WND.kn[2] - lf[2] * K.sd : C1[2]) : K.on > 0.05 ? kz - fw[2] * 0.13 : mz + fw[2] * 0.19,");
rep("ax = clamp((gx - this.com[0]) * 40 - this.vel[0] * 11, -7, 7), az = clamp((gz - this.com[2]) * 40 - this.vel[2] * 11, -7, 7),", "am = one >= 0 && !(K.on > 0.05) ? WND.kn[3] : 7, ax = clamp((gx - this.com[0]) * 40 - this.vel[0] * 11, -am, am), az = clamp((gz - this.com[2]) * 40 - this.vel[2] * 11, -am, am),");
rep("help = ASSIST * TUNE.assist * 1.5 * str;", "help = ASSIST * TUNE.assist * (one >= 0 ? WND.kn[4] : 1.5) * str;");
rep("|| (t > 1 && !K.on)) { this.why = 'knees';", "|| (t > (one >= 0 ? 1.4 : 1) && !K.on)) { this.why = 'knees';");
rep("for (const f of this.feet) { set3(f.pos, K.pl[f.i]);", "for (const f of this.feet) { if (one >= 0) this.kneeFoot(K, f, t, clamp(P.p[1] - this.gy - ty, 0, WND.kn[5])); else set3(f.pos, K.pl[f.i]);");
rep("for (let i = 0; i < 2; i++) { const H = this.j[J_HIP + i * 2], N = this.j[J_KNE + i * 2]; this.set(J_HIP + i * 2, qnlerp(H.tq, q, e), 0.6, 1.2);", "for (let i = 0; i < 2; i++) { if (one >= 0 && i !== one) continue; const H = this.j[J_HIP + i * 2], N = this.j[J_KNE + i * 2]; this.set(J_HIP + i * 2, qnlerp(H.tq, q, e), 0.6, 1.2);");
rep("if (t > K.hold && !dead && this.calm > 0.45", "if (t > K.hold && !dead && !this.lame && this.calm > 0.45");
rep("this.sub = K.on ? (dead ? 'осідає' : 'на колінах') : 'падає на коліна';", "this.sub = K.on ? (dead ? 'осідає' : one >= 0 ? 'на коліні' : 'на колінах') : 'падає на коліна';");
rep("if (this.kp) { const q = this.kp; q.t += dt;", "if (this.kp && this.kp.one >= 0) { const q = this.kp, i = q.one; q.t += dt; legs *= 0.75; dip += 0.10; pit += 0.12; if (!st || q.t > 1.2) this.kp = null; else if (q.t > 0.05 && h.stun <= 0 && (h.feet[i].on || q.t > 0.3)) { if (hyp(h.vel[0], h.vel[2]) > WND.run + 0.3 || !this.kneel(q)) { if (h.lame || q.t > 0.5) { h.why = 'нога підламалась'; h.knock(); this.kp = null; } } else this.kp = null; } }\n    if (this.kp && !(this.kp.one >= 0)) { const q = this.kp; q.t += dt;");
// ---- нога не тримає: лежачи не встає, а відповзає від того, хто його поранив
rep("else if (this.stun <= 0 && !this.nm.dead && !this.nm.busy && this.calm > 0.35 && this.st >", "else if (this.stun <= 0 && !this.lame && !this.nm.dead && !this.nm.busy && this.calm > 0.35 && this.st >");
rep("(this.st > 0.5 && this.onTruck())) && this.stun <= 0", "(this.st > 0.5 && this.onTruck())) && !this.lame && this.stun <= 0");
rep("d > SCOOT.far - 0.8 || p[1] < -20", "d > SCOOT.far - 0.8 + (this.lame ? 3.5 : 0) || p[1] < -20");
rep("if (S.t > S.T || d > SCOOT.far || p[1] < -20", "if (S.t > S.T * (this.lame ? 1.8 : 1) || d > SCOOT.far + (this.lame ? 4 : 0) || p[1] < -20");
rep("this.sc = null; this.scT = 3.5; this.st = Math.max(this.st, 0.6); return false; }", "this.sc = null; this.scT = this.lame ? 1.6 : 3.5; this.st = Math.max(this.st, 0.6); return false; }");
rep("const h = this.h, a = this.hurtT < 6 ? this.by : null; if (a", "const h = this.h, a = this.hurtT < (h.lame ? 30 : 6) ? this.by : null; if (h.lame && a && !a.off && !a.nm.dead && a.state === 'stand') return a.com; if (a");
// ---- руки й уміння
rep("    // 5) тримається за місце влучання;", "    this.hurtArms(used);\n    // 5) тримається за місце влучання;");
rep("    if (this.opt.climb === false || this.climbCd > 0", "    if (this.opt.climb === false || (this.injA && this.crippled()) || this.climbCd > 0");
rep("    const g = this.findGrip(mode); if (!g) return false; if (mode === 'grab'", "    if (st && this.injA && this.crippled()) return false; const g = this.findGrip(mode); if (!g) return false; if (mode === 'grab'");
rep("const q0 = this.pu, F = this.feet; if ((q0 &&", "if (this.injA && !this.player && !(kind = this.fitKind(kind))) return false; const q0 = this.pu, F = this.feet; if ((q0 &&");
rep("    const kind = q.kind, M = MV[kind], sim = this.w.sim; if (f.kin && sim) sim.free(f);", "    const kind = q.kind, M = MV[kind], sim = this.w.sim; if (this.injA && !M.bat) J *= 1 - 0.45 * this.inj[(M.leg ? 2 : 0) + q.i]; if (f.kin && sim) sim.free(f);");
rep("    if (!(this.blu > 0.5) || this.state !== 'stand' || this.stun > 0 || by === this) return false; const x", "    if (!(this.blu > 0.5) || this.state !== 'stand' || this.stun > 0 || by === this) return false; if (this.injA && !this.player && by.pu && this.inj[by.pu.i ? 0 : 1] > WND.arm) return false; /* з боку хворої руки не прикритий */ const x");
rep("this.noSup > 0 || l < 1e-3 || Math.max(this.limp[0], this.limp[1]) > 0.7) return false;", "this.noSup > 0 || l < 1e-3 || Math.max(this.limp[0], this.limp[1]) > 0.5) return false;");
rep("    this.flush(dt, tone); const wantUp = hyp(this.want[0], this.want[1]) > 0.1;", "    this.flush(dt, tone); if (this.lame > 0 && this.tz < 0 && this.stun <= 0) this.clutch(); const wantUp = hyp(this.want[0], this.want[1]) > 0.1;");
rep("this.nm.fire ? 'збиває полум’я' : this.ko > 0", "this.nm.fire ? 'збиває полум’я' : this.lame && !(this.ko > 0) ? 'тримається за ногу' : this.ko > 0");
// ---- пістолет у будь-якій руці
rep("this.inj = new Float64Array(4);", "this.gh = 1; this.inj = new Float64Array(4);");
rep("if (this.gun && !bt && !(this.stun > 0) && this.armOff[1] < 0.4 &&", "if (this.gun && !bt && !(this.stun > 0) && this.armOff[this.gh] < 0.4 &&");
rep("const F = this.b[FARM + 2], d = qrot(F.q, V(0, -1, 0)).slice(), h = this.hand(1).slice(); return { p: mad(h, d, 0.16).slice(), d }; },", "const F = this.b[FARM + 2 * this.gh], d = qrot(F.q, V(0, -1, 0)).slice(), h = this.hand(this.gh).slice(); return { p: mad(h, d, 0.16).slice(), d }; },");
rep("    const A = this.aim, up = this.state === 'stand' || this.state === 'kneel', on =", "    const gh = this.gh, oh = 1 - gh, SX = gh ? -SHO_X : SHO_X, A = this.aim, up = this.state === 'stand' || this.state === 'kneel', on =");
rep("damp(on ? A.pl ? 13 : 7 : 4, dt)); if (this.hold[1]) this.drop(1);", "damp(on ? A.pl ? 13 : 7 : 4, dt)); if (this.hold[gh]) this.drop(gh);");
rep("if (!on) { if (up) { used[1] = 1; } return; } const sh = add(C.p, qrot(C.q, V(-SHO_X, SHO_Y - 1.33, 0))).slice(), d =", "if (!on) { if (up) { used[gh] = 1; } return; } const sh = add(C.p, qrot(C.q, V(SX, SHO_Y - 1.33, 0))).slice(), d =");
rep("md = this.muzzle().d, R = add(C.p, qrot(C.q, V(-SHO_X, SHO_Y - 1.33, 0))).slice();", "md = this.muzzle().d, R = add(C.p, qrot(C.q, V(SX, SHO_Y - 1.33, 0))).slice();");
rep("this.armTo(1, p, w, 1.7, norm(add(V(0, -1, 0), mul(this.left, -0.3)))); used[1] = 1; if (up && !this.hold[0] && this.unstable < 0.55 && !used[0] && this.armOff[0] < 0.2) { this.armTo(0, mad(add(p, V(0, -0.045, 0)), n, -0.05), w, 1.3); used[0] = 1; }", "this.armTo(gh, p, w, 1.7, norm(add(V(0, -1, 0), mul(this.left, gh ? -0.3 : 0.3)))); used[gh] = 1; if (up && !this.hold[oh] && this.unstable < 0.55 && !used[oh] && this.armOff[oh] < 0.2) { this.armTo(oh, mad(add(p, V(0, -0.045, 0)), n, -0.05), w, 1.3); used[oh] = 1; }");
rep("    const hit = this.w.ray(m.p, m.d, 60, { skip: this }), F = this.b[FARM + 2], C", "    const hit = this.w.ray(m.p, m.d, 60, { skip: this }), F = this.b[FARM + 2 * this.gh], C");
rep("if (used[i] || (this.gun && i) || (!this.grab", "if (used[i] || (this.gun && i === this.gh) || (!this.grab");
rep("F = h.b[FARM + 2], p = h.hand(1).slice(); h.gun = false;", "F = h.b[FARM + 2 * h.gh], p = h.hand(h.gh).slice(); h.gun = false; h.gh = 1;");
rep("(h.flame ? 4096 : 0) : h.gun ? 256 : 0);", "(h.flame ? 4096 : 0) : h.gun ? 256 | (h.gh ? 0 : 8192) : 0);");
rep("h.flame = f & 4096 ? 1 : 0;", "h.flame = f & 4096 ? 1 : 0; h.gh = f & 8192 ? 0 : 1;");
rep("      lerpBody(h.b[FARM + 2], a, G.position, G.quaternion); _v1", "      lerpBody(h.b[h === me || h.gh !== 0 ? FARM + 2 : FARM], a, G.position, G.quaternion); _v1");
rep("else if (A.k === 'draw') { if (!i) continue;", "else if (A.k === 'swap') { if (i !== A.i) continue; p = A.at.slice(); pole = norm(add(mul(lf, 0.6), V(0, -0.8, 0))).slice(); k = 1.9; } else if (A.k === 'draw') { if (i !== this.gh) continue;");
rep("else if (A.k === 'pick') { if (!i) continue;", "else if (A.k === 'pick') { if (i !== this.gh) continue;");
rep("if (used[i] || this.hold[i] || this.armOff[i] > 0.4) continue; const s = i ? -1 : 1, lf = mul(this.left, s).slice(), sh", "if ((used[i] && A.k !== 'swap') || this.hold[i] || this.armOff[i] > 0.4) continue; const s = i ? -1 : 1, lf = mul(this.left, s).slice(), sh");
rep("(len(sub(h.hand(1), b.p)) > 0.24 && this.pt < 1.1)", "(len(sub(h.hand(h.gh), b.p)) > 0.24 && this.pt < 1.1)");
// ---- далекий чи невидимий поранений теж іде за записом, лише повільно й далі загоюючись
rep("&& Math.max(h.limp[0], h.limp[1]) < 0.1 && hyp(h.vel[0], h.vel[2])", "&& (Math.max(h.limp[0], h.limp[1]) < 0.1 || (!h.lame && (!h.shown || h.d > 10))) && hyp(h.vel[0], h.vel[2])");
rep("h.modeT += 8 * DT; const x = h.com[0]", "h.modeT += 8 * DT; if (h.kin && h.injA) { h.limp[0] = Math.max(0, h.limp[0] - 0.72 * DT); h.limp[1] = Math.max(0, h.limp[1] - 0.72 * DT); h.injTick(8 * DT); } const x = h.com[0]");
rep("const h = this.h, w = h.w, c = h.com, l = hyp(wx, wz); if (l < 0.05)", "const h = this.h, w = h.w, c = h.com, l = hyp(wx, wz); if (h.injA && h.kin && Math.max(h.limp[0], h.limp[1]) > 0.1) sp = Math.min(sp, 1.3); if (l < 0.05)");
// ---- рішення
rep("|| !this.clearRun(X, Z, d)) continue; bs = sc;", "|| (q.via = null, !this.clearRun(X, Z, d)) && !(this.viaOk && this.roundTo(q, s, X, Z))) continue; bs = sc;");
rep("  clearRun(X, Z, d) {", "  clearRun(X, Z, d, ox, oz) {");
rep("const h = this.h, w = h.w, c = h.com; if (d < 0.4) return true; const ux = (X - c[0]) / d,", "const h = this.h, w = h.w, c = ox === undefined ? h.com : [ox, 0, oz]; if (d < 0.4) return true; const ux = (X - c[0]) / d,");
rep("const COW_ = { k: 'cower', at: null }", fs.readFileSync(new URL('./limp.js', import.meta.url), 'utf8') + "const COW_ = { k: 'cower', at: null }");
rep("- 0.25 * Math.max(0, h.pain - 0.3) - (h.nm.health < 0.5 ? 0.25 : 0)", "- 0.25 * Math.max(0, h.pain - 0.3) - this.weak() - (h.nm.health < 0.5 ? 0.25 : 0)");
rep("if (this.nerve(f) < 0.28) { this.slot = false;", "if (this.nerve(f) < (h.injA && h.crippled() ? 0.5 : 0.28)) { this.slot = false;");
rep("h.held || h.armOff[1] > 0.4 || h.limp[0] > 0.8 || h.limp[1] > 0.8) return false;", "h.held || h.lame || this.gunHand() < 0) return false;");
rep("if (inHand) h.gun = true; },", "h.gh = Math.max(0, this.gunHand()); if (inHand) h.gun = true; },");
rep("takeUp(b, foe) { this.set('pick', foe ? 5 : 8);", "takeUp(b, foe) { this.set('pick', foe ? 5 : 8); this.h.gh = Math.max(0, this.gunHand());");
rep("D.cvT -= dt; if (h.armOff[1] > 0.55) { sim.dropGun(h); this.set(''); return this.scare(f.com, 6); }", "D.cvT -= dt; if (D.ph === 'swap') { h.look = f.b[HEAD].p; return this.swapping(D, dt); } if (h.armOff[h.gh] > 0.55) { if (h.gun && this.swapGun(D)) return; if (h.gun) sim.dropGun(h); this.set(''); return this.scare(f.com, 6); }");
rep("h.nm.dead || h.ko > 0 || h.armOff[1] > 0.4 || (this.dl", "h.nm.dead || h.ko > 0 || h.lame || (h.armOff[h.gh] > 0.4 && (h.armOff[1 - h.gh] > 0.4 || this.T.nerve < 0.6)) || (this.dl");
rep("const s = (PACK.err + PACK.errL * l + 0.05 * hyp(f.vel[0], f.vel[2])) *", "const s = (PACK.err + PACK.errL * l + 0.05 * hyp(f.vel[0], f.vel[2])) * (this.h.gh ? 1 : HURT.err) *");
rep("if (this.mode === 'behind') { this.left = Math.max(this.left, 1.5); return; } if (this.mode !== 'cower' && this.tryHide(by, 3)) return;", "if (this.mode === 'behind') { this.left = Math.max(this.left, 1.5); return; } if (this.lamed() && h.state === 'stand' && this.mode !== 'cower') { if (this.mode === 'shelter') { if (d > 3) { this.left = Math.max(this.left, 1.5); return; } } else if (d > 3.5 && this.tryShelter(by.com, 4)) return; if (d < HURT.give && this.nerve(by) < LIFE.go) return this.yieldTo(by); } if (this.mode !== 'cower' && this.tryHide(by, 3)) return;");
rep("if (d > LIFE.safe) { h.want[0] = h.want[1] = 0;", "if (this.lamed() && d < LIFE.safe && this.tryShelter(this.from, Math.max(3, this.fear))) return; if (d > LIFE.safe) { h.want[0] = h.want[1] = 0;");
rep("scare(p, t) { this.calmT = 0; if (this.mode === 'hold' || this.mode === 'kick') return;", "scare(p, t) { this.calmT = 0; if (this.mode === 'hold' || this.mode === 'kick') return; if (this.mode === 'shelter') { if (hyp(p[0] - this.h.com[0], p[2] - this.h.com[2]) > 2) { this.left = Math.max(this.left, t); return; } this.set(''); } if (this.lamed()) t = Math.max(t, 8);");
rep("m === 'warn' || m === 'cower' || m === 'behind') this.set(''); return; }", "m === 'warn' || m === 'cower' || m === 'behind' || (m === 'shelter' && h.lame)) this.set(''); return; }");
rep("if (m === 'behind' || m === 'flee' || m === 'cower' || m === 'hands') h.saving = null;", "if (m === 'behind' || m === 'flee' || m === 'cower' || m === 'hands' || m === 'shelter') h.saving = null;");
fs.writeFileSync('index.html', s);
console.log('ok wound');
