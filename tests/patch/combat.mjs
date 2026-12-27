// Прийоми бійки: ухил із контрударом, перехоплення, підсічка, захвати, дії з лежачим, розбіг, стилі
import fs from 'node:fs';
let s = fs.readFileSync('index.html', 'utf8'); const rep = (a, b) => { const n = s.split(a).length - 1; if (n !== 1) throw new Error('combat: ' + n + ' збігів: ' + a.slice(0, 90)); s = s.replace(a, () => b); };
rep("// ---- поведінка статистів: боєць, стрілець", ['combat', 'grapple', 'ground'].map(n => fs.readFileSync(new URL('./' + n + '.js', import.meta.url), 'utf8')).join('') + "// ---- поведінка статистів: боєць, стрілець");
rep("this.gh = 1; this.inj = new Float64Array(4);", "this.gh = 1; this.inj = new Float64Array(4); this.ev = this.ctF = this.pry = this.gr = this.grBy = this.rsh = this.kdn = this.mtBy = null; this.mt_ = null; this.evCd = this.ct = this.opn = this.blCd = this.grCd = this.tug = this.kdCd = 0; this.anc = this.kArm = null; this.blT = 9; this.sty = '';");
rep("this.xp = this.xd = this.xw = this.xr = 0; this.saving = this.pu = this.carry = null;", "this.ev = this.pry = this.rsh = this.kdn = null; this.ct = this.opn = 0; this.xp = this.xd = this.xw = this.xr = 0; this.saving = this.pu = this.carry = null;");
// ---- нові удари
rep("  stomp: { T: 0.76,", `  sweep: { T: 0.80, a: 0.30, h: 3, b: 0.60, c: 0.80, d: 0.76, F: 480, v: 8, J: 90, leg: 1, low: 1, dir: [-0.95, 0.04, 0.3], ft: 0.30, dz: 0, st: 0, sp: 0, hs: 0.05, K: [
    [0], [0.18, 0.50, 0.62, 0.24, 0.04, 0.24, -0.02, -0.06, 0.24, 0.02, 0.10, 0.16, 0.04, 0.28, -0.5, 0.16, -0.66, 0.00], [0.33, 0.05, 0.38, 0.22, -0.06, 0.36, 0.00, -0.09, 0.40, -0.02, 0.10, 0.20, 0.02, 0.24, -0.3, 0.46, -0.50, 0.34],
    [0.46, -0.75, -0.15, 0.20, -0.14, 0.38, 0.02, -0.10, 0.46, -0.10, 0.00, 0.20, 0.02, 0.20, 0, 0.05, -0.50, 0.72], [0.60, -1.15, -0.60, 0.22, -0.12, 0.34, 0.03, -0.07, 0.40, -0.06, -0.04, 0.18, 0.06, 0.20, 0, -0.40, -0.52, 0.50], [0.80, -0.40, -0.30, 0.18, -0.02, 0.20, 0.04, -0.02, 0.20, 0.08, 0.16, 0.12, 0.14, 0.24, -0.6, -0.04, -0.68, 0.24], [1]] },
  stomp: { T: 0.76,`);
rep("K = q.kind; let k = low ?", "K = q.kind; if (q.dg && q.kp) return q.kp; if (MV[K].low && !low) { const a = t.b[SHIN].p, b = t.b[SHIN + 2].p, j = hyp(a[0] - P[0], a[2] - P[2]) < hyp(b[0] - P[0], b[2] - P[2]) ? 0 : 1, g = t.b[SHIN + j * 2]; q.k = g.part; q.low = false; const e = t.tip(g, TIP); return V(e[0] * 0.65 + g.p[0] * 0.35, Math.max(this.gy + 0.10, e[1] + 0.07), e[2] * 0.65 + g.p[2] * 0.35); } let k = low ?");
rep("leg && q.kind !== 'stomp' ? Math.sqrt(", "leg && q.kind !== 'stomp' && !M.low ? Math.sqrt(");
rep("else if (foe && (kind === 'round' || kind === 'spin') && foe.state !== 'stand') kind = 'kick';", "else if (foe && (kind === 'round' || kind === 'spin' || kind === 'sweep') && foe.state !== 'stand') kind = 'kick';");
rep("const bk = t.blocks(this), L = bk ? BK_L : q.low ?", "const bk = !M.low && t.blocks(this), L = M.low && !q.low ? [SHIN, SHIN + 2, THIGH, THIGH + 2] : bk ? BK_L : q.low ?");
rep("if (!M.butt && f.blocks(this)) return this.blocked(f, k, p, n, J, q);", "if (M.low && f.state === 'stand') return this.swept(f, p, n, J, q); if (!M.butt && f.blocks(this)) return !M.bat && f.blT < CMB.par && (f.player || f.pok) && !f.pry && f.able() ? void f.parry(this, q, p, n, J) : this.blocked(f, k, p, n, J, q);");
rep("rk = STR.rk + (!q.low &&", "rk = (M.low ? 0.13 : STR.rk) + (!q.low &&");
rep("let k = this.touches(t, tp, bk ? 0.12 : 0.10, L), hp = tp; if (k < 0 && (q.kind === 'round' || M.spin))", "const gk = this.gr && kn && u > M.hu - 0.03; let k = this.touches(t, tp, gk ? 0.15 : bk ? 0.12 : M.low ? 0.13 : 0.10, gk ? GRK : L), hp = tp; if (gk && k >= THIGH) k = PELVIS; if (k < 0 && (q.kind === 'round' || M.spin || M.low))");
// ---- ухил: у того, хто ухилився, влучити не можна; ціль застигає
rep("if (q.tp && (q.hit || u > M.hu)) return q.tp;", "if (q.tp && (q.hit || q.dg || u > M.hu)) return q.tp;");
rep("if (!q.at || !(q.hit || u > M.hu)) q.at =", "if (!q.at || !(q.hit || q.dg || u > M.hu)) q.at =");
rep("if (!f || q.hit || u < M.a || u > M.U[M.h + 1] + 0.05) return;", "if (!f || q.hit || q.dg || u < M.a || u > M.U[M.h + 1] + 0.05) return; if (f.ev && f.ev.t < CMB.ev.safe) return this.dodged(this, q), void 0;");
rep("if (q.hit || u <= M.a || u > last) return; const d = M.dir,", "if (q.hit || q.dg || u <= M.a || u > last) return; if (t && t.ev && t.ev.t < CMB.ev.safe) return void this.dodged(this, q); const d = M.dir,");
rep("if (q.wait > 1.4) { this.pu = null; this.punchCd = 0.1; return false; }", "if (q.dg && !q.wf && !q.hit && u > M.U[M.h]) this.whiff(q); if (q.wait > 1.4) { this.pu = null; this.punchCd = 0.1; return false; }");
rep("    q.t += dt * (q.hs > 0 ? 0.28 : 1); q.hs -= dt;", "    if (q.dg && !q.wf && !q.hit && u > M.U[M.h]) this.whiff(q); q.t += dt * (q.hs > 0 ? 0.28 : 1); q.hs -= dt;");
rep("q.near = e; q.cv = (x * (this.vel[0] - f.vel[0]) + z * (this.vel[2] - f.vel[2])) / l; }", "q.near = e; q.cv = (x * (this.vel[0] - f.vel[0]) + z * (this.vel[2] - f.vel[2])) / l; if (q.dg) { this.want = Z2(); q.near = 0; } }");
// ---- контрудар: швидший, сильніший і саме по тому, хто відкрився
rep("    if (this.foe) return this.foe; const w = this.want, l0", "    if (this.foe) return this.foe; if (this.ct > 0 && this.ctF && !this.ctF.off && hyp(this.ctF.com[0] - this.com[0], this.ctF.com[2] - this.com[2]) < 2.6) return this.ctF; const w = this.want, l0");
rep("    if (foe) { const x = foe.com[0] - this.com[0], z = foe.com[2] - this.com[2], l = hyp(x, z) || 1; q.back =", "    if (this.ct > 0 && foe && foe === this.ctF) { q.cnt = 1; q.T *= CMB.cnt[0]; this.ct = 0; } if (foe) { const x = foe.com[0] - this.com[0], z = foe.com[2] - this.com[2], l = hyp(x, z) || 1; q.back =");
rep("(1 + 0.10 * clamp(q.cv, 0, 5)); }, // з розбігу", "(1 + 0.10 * clamp(q.cv, 0, 5)) * (q.cnt ? CMB.cnt[1] : 1); }, // з розбігу");
rep("(q.back && !leg ? 2.4 : 1));", "(q.back && !leg ? 2.4 : 1) * (q.cnt ? CMB.cnt[2] : 1));");
rep("if (st && Math.random() < M.st * blk) f.nm.stagger(", "if (st && Math.random() < (q.cnt ? 1 : M.st * blk)) f.nm.stagger(");
rep("strike(kind, i, high = true) {\n    if (this.injA", "strike(kind, i, high = true) {\n    if (this.opn > 0 && !this.player) return false; if (this.injA");
// ---- щотіку
rep("if (this.blu > 0) cap = Math.min(cap, lerp(6, BLK.cap, this.blu)); }", "if (this.blu > 0) cap = Math.min(cap, lerp(6, BLK.cap, this.blu)); } if (this.ev || this.evCd > 0 || this.ct > 0 || this.opn > 0 || this.pry) { this.evTick(dt, X); if (this.ev) cap = 9; }");
rep("&& !this.gun; this.blu = clamp((this.blu || 0) +", "&& !this.gun; this.blT += dt; if (this.blCd > 0) this.blCd -= dt; if (bl && !this.blk0) { this.blT = this.blCd > 0 ? 9 : 0; this.blCd = CMB.pcd; } this.blk0 = bl; this.blu = clamp((this.blu || 0) +");
rep("    if (this.act !== null) this.lifeArms(dt, used, C);\n    this.fightArms(dt, used, C);", "    if (this.pry) this.pryArms(used);\n    if (this.act !== null) this.lifeArms(dt, used, C);\n    this.fightArms(dt, used, C);");
rep("whip: \"б'є пістолетом\",", "sweep: 'підсікає', whip: \"б'є пістолетом\",");
rep("this.blu > 0.5 ? 'блокує' : this.guard", "this.ev ? 'ухиляється' : this.blu > 0.5 ? 'блокує' : this.opn > 0.1 ? 'розкрився' : this.guard");
rep("const fq_ = this.pu ? 1 : 0,", "const fq_ = this.pu || this.ev ? 1 : 0,");
// ---- гравець: стрибок із напрямком у бійці — ухил
rep("  on_jump() { this.me.jump = true; }", "  dodgeKey() { const me = this.me, I = this.in, l = hyp(I.x, I.z); if (l < 0.3 || me.state !== 'stand') return false; let on = false, hit = false; for (const h of this.humans) { if (h === me || h.off || h.kin) continue; const d = hyp(h.com[0] - me.com[0], h.com[2] - me.com[2]); if (d > CMB.ev.near) continue; if (h.pu && h.pu.foe === me && !h.pu.hit) on = hit = true; else if (h.foe === me && h.state === 'stand' || me.fgT > 0 && d < 2.2 && h.state === 'stand') on = true; } return on && (hit || l < 5) && me.evade(I.x, I.z); }\n  on_jump() { if (this.dodgeKey()) return; this.me.jump = true; }");
rep("const COMBO = [['jab', 'cross', 'hook', 'round'],", "const COMBO = [['jab', 'cross', 'sweep'], ['hook', 'kick', 'sweep'], ['jab', 'cross', 'hook', 'round'],");
rep("    else if (!f) { for (const b of this.w.props)", "    else if (f && this.ct > 0 && f === this.ctF) k = f.b[HEAD].p[1] - this.gy < 1.3 ? (Math.random() < 0.5 ? 'knee' : 'upper') : ['cross', 'hook', 'upper', 'round'][Math.random() * 4 | 0];\n    else if (f && f.state === 'stand' && this.eye && (this.want[0] * (f.com[0] - this.com[0]) + this.want[1] * (f.com[2] - this.com[2])) < -0.55 * hyp(this.want[0], this.want[1]) * hyp(f.com[0] - this.com[0], f.com[2] - this.com[2]) && hyp(this.want[0], this.want[1]) > 0.5) k = 'sweep';\n    else if (!f) { for (const b of this.w.props)");
// ---- звук
rep("  Object.assign(BLOW, { blk: [", "  Object.assign(BLOW, { sweep: ['swoosh', 0.8, 0.04, 0.8, [['kick', 0.7, 1.25], ['flesh', 0.6, 0.8]]], parry: ['swish', 1, 0, 0.45, [['slap', 0.8, 1.1], ['flesh', 0.7, 1.1]]], slip: ['swish', 1, 0, 0.12, [['swish', 0.8, 0.9]]] });\n  Object.assign(BLOW, { blk: [");
// ---- захват
rep("  stomp: { T: 0.76,", `  headb: { T: 0.60, a: 0.30, h: 3, b: 0.54, c: 0.80, d: 0.47, F: 1, v: 1, J: 52, head: 1, dir: [0, -0.05, 1], ft: 0.02, dz: 0.62, st: 0, sp: 0.6, hs: 0.07, K: [
    [0], [0.24, 0.04, 0.02, -0.34, 0, 0.10, -0.05, 0, 0.14, 0.12, 0.30, 0.10, 0.12, 0.30, -0.8], [0.36, 0, 0, -0.10, 0, 0.09, 0.02, 0, 0.14, 0.12, 0.30, 0.10, 0.12, 0.30, -0.8], [0.46, 0, 0, 0.62, 0, 0.08, 0.13, 0, 0.14, 0.12, 0.26, 0.10, 0.12, 0.26, -0.8], [0.58, 0, 0, 0.66, 0, 0.09, 0.12, 0, 0.14, 0.12, 0.26, 0.10, 0.12, 0.26, -0.8], [0.80, 0, 0, 0.16, 0, 0.08, 0.04, 0, 0.14, 0.12, 0.30, 0.10, 0.12, 0.30, -0.8], [1]] },
  stomp: { T: 0.76,`);
rep("hit = q && !q.leg && q.i === i; if (used[i]", "hit = q && !q.leg && !MV[q.kind].head && q.i === i; if (used[i]");
rep("    if (!this.strikeTick(dt)) return yaw; u = q.t / q.T;", "    if (!this.strikeTick(dt)) return yaw; u = q.t / q.T; if (M.head && q.go) this.headHit(q);");
rep("if (lg) { yawTo = lg[0]; cap = lg[1]; }", "if (lg) { yawTo = lg[0]; cap = lg[1]; } if (this.grCd > 0) this.grCd -= dt; const gz = this.gr ? this.grTick(dt, X, st, ok) : null, hz = this.grBy ? this.grHeld(dt, X) : null; if (gz) { if (gz[0] != null) yawTo = gz[0]; cap = gz[1]; } if (hz != null) { yawTo = hz; cap = 2.2; }");
rep("rdy = st && ok && (this.guard || this.fgT > 0) &&", "rdy = st && ok && !this.gr && !this.grBy && (this.guard || this.fgT > 0) &&");
rep("    if (this.pry) this.pryArms(used);", "    if (this.gr) this.seizeArms(used); if (this.grBy && this.grBy.gr) this.heldArms(used); if (this.pry) this.pryArms(used);");
rep("if (st && Math.random() < (q.cnt ? 1 : M.st * blk)) f.nm.stagger(", "if (st && !f.grBy && Math.random() < (q.cnt ? 1 : M.st * blk)) f.nm.stagger(");
rep("    const q = this.pu; if (this.state !== 'stand' || this.shoveT > 0 || (q ? q.t", "    if (this.gr) return this.grapple(big); if (this.grBy) { this.struggle(0.17); return true; } const q = this.pu; if (this.state !== 'stand' || this.shoveT > 0 || (q ? q.t");
rep("const busy = h.agent ||", "const busy = h.gr || h.grBy || h.mtBy || h.agent ||");
rep("const q = this.saving ? 'підхоплює іншого' :", "const q = this.gr ? this.gr.mv ? { hip: 'кидає через стегно', wall: 'б’є об стіну', top: 'б’є об край', over: 'перекидає', man: 'кидає в іншого' }[this.gr.mv.k] : this.pu ? this.pu.kind === 'headb' ? 'б’є головою' : 'б’є коліном' : this.gr.up < 1 ? 'піднімає за комір' : this.gr.k === 'back' ? 'тримає ззаду' : 'тримає за груди' : this.grBy ? 'виривається' : this.saving ? 'підхоплює іншого' :");
rep("h.look = null; h.want = Z2(); h.saving = null; h.noGrab = 0; h.release(); }", "h.look = null; h.want = Z2(); h.saving = null; h.noGrab = 0; h.release(); h.unseize(); }");
rep("const q = qY(yaw).slice(), org = [x, y + 0.01, z]; this.release();", "const q = qY(yaw).slice(), org = [x, y + 0.01, z]; this.release(); this.unseize(); if (this.grBy) { this.grBy.unseize(); this.grBy = null; }");
// ---- у захваті руки не штовхають: зв'язок між двома вже тримає пружина захвату, інакше на руках можна «вилізти» на суперника
rep("let n2 = this.nc; for (let u = 0; u < NB; u++) { const a = h.b[u], X = (i * NB + u) * 6; for (let x = 0; x < NB; x++) { const Y", "const gg = h.grBy === g || g.grBy === h; let n2 = this.nc; for (let u = 0; u < NB; u++) { if (gg && u >= UARM && u < THIGH) continue; const a = h.b[u], X = (i * NB + u) * 6; for (let x = 0; x < NB; x++) { if (gg && (x >= UARM && x < THIGH || u >= THIGH && x >= THIGH && (u & 1) !== 0 && (x & 1) !== 0)) continue; const Y");
// ---- той, кого тримають, своєї справи не робить
rep("    this.t -= dt; this.fear = Math.max(0, this.fear - dt); this.rage", "    if (h.grBy) { h.want[0] = h.want[1] = 0; h.look = h.grBy.b[HEAD].p; this.hurtT = 0; return; } this.t -= dt; this.fear = Math.max(0, this.fear - dt); this.rage");
rep("h.want = Z2(); if (!f || h.state !== 'stand') { h.grab = false; return; }", "h.want = Z2(); if (!f || h.state !== 'stand' || h.grBy) { h.grab = false; return; }");
// ---- гравець: «Взяти» впритул — захват; ще раз — відпустити
rep("me.rawF = I.r || 0; {", "me.rawF = I.r || 0; if (I.tap && !this.wasTap && !this.latch && this.clutchKey()) { this.untap = true; this.wasTap = true; } {");
rep("  dodgeKey() {", "  clutchKey() { const me = this.me, P = this.play(); if (me.grBy) { me.struggle(0.2); return true; } if (me.gr) { if (!me.gr.mv) me.unseize(1); return true; } if (P.gv || me.lug || me.carry || me.lugP || me.pick || me.state !== 'stand') return false; this.reach(true); const h = me.seizeNear(); return !!h && me.seize(h); }\n  dodgeKey() {");
rep("const G = ARMS[P.w], md = load ?", "const G = ARMS[me.gr || me.grBy ? 0 : P.w], md = load ?");
rep("me.wpn = P.w; if (!I.tap) P.gvT = 0;", "me.wpn = P.w; if (me.gr || me.grBy) me.grab = false; if (!I.tap) P.gvT = 0;");
rep("  Object.assign(BLOW, { sweep: [", "  Object.assign(BLOW, { grip: ['swish', 1, 0, 0.3, [['flesh', 0.7, 0.95], ['slap', 0.3, 0.8]]], shake: ['swish', 1, 0, 0.4, [['body', 0.6, 1.1], ['flesh', 0.6, 1]]], headb: ['swish', 0.8, 0, 1.1, [['crack', 0.9, 0.9], ['punch', 0.8, 0.75]], [['crack', 1, 0.85], ['punch', 0.8, 0.7]]], slam: ['swoosh', 1, 0, 1.2, [['body', 1.1, 0.75], ['kick', 0.8, 0.7]]], crash: ['swoosh', 1, 0, 1.4, [['crack', 0.9, 0.8], ['wood', 0.7, 0.7], ['body', 1, 0.8]], [['crack', 1.1, 0.75], ['wood', 0.7, 0.65], ['body', 1, 0.75]]] });\n  Object.assign(BLOW, { sweep: [");
// ---- лежачий
rep("const BAT = { grip: 0.095,", "MV.pound = { ...MV.cross, J: 44, dz: 0.30, st: 0, hs: 0 }; MV.kickup = { ...MV.kick, J: 85, dz: 0, st: 1, sp: 1.0 }; MV.roll = { ...MV.kick, T: 0.66, J: 50, dz: 0, hs: 0.03 };\nconst BAT = { grip: 0.095,");
rep("    if (this.nm.K.wall) return this.slump(dt);\n    const K = this.nm.K, P", "    if (this.nm.K.wall) return this.slump(dt); if (this.mt_) { this.mountTick(dt, this.nm.K); if (this.state !== 'kneel') return; } const mt = this.mt_;\n    const K = this.nm.K, P");
rep("ty = lerp(K.h0, 0.475, smooth(0, 0.44, t))", "ty = lerp(K.h0, mt ? GND.y : 0.475, smooth(0, 0.44, t))");
rep("kx - fw[0] * 0.13 : mx + fw[0] * 0.19,", "kx - fw[0] * (mt ? 0.22 : 0.13) : mx + fw[0] * 0.19,");
rep("kz - fw[2] * 0.13 : mz + fw[2] * 0.19, hu = 0.22 +", "kz - fw[2] * (mt ? 0.22 : 0.13) : mz + fw[2] * 0.19, hu = mt ? 0.18 + 1.05 * Math.max(0, mt.lean) : 0.22 +");
rep("q = qmul(qconj(P.q), qmul(qY(this.yaw), qX(-0.36)));", "q = qmul(qconj(P.q), qmul(qY(this.yaw), qX(mt ? -GND.th : -0.36))).slice();");
rep("this.set(J_HIP + i * 2, qnlerp(H.tq, q, e), 0.6, 1.2); this.set(J_KNE + i * 2, qnlerp(N.tq, qX(1.86), e), 0.6, 1.2);", "this.set(J_HIP + i * 2, qnlerp(H.tq, mt ? qmul(q, qZ((i ? -1 : 1) * 0.36)) : q, e), 0.6, 1.2); this.set(J_KNE + i * 2, qnlerp(N.tq, qX(mt ? 1.5 + GND.th : 1.86), e), 0.6, 1.2);");
rep("    if (K.on > 0) { const e = smooth(0, 0.1, K.on), q =", "    if (K.on > 0 || mt) { const e = mt ? smooth(0.35, 0.9, mt.t / GND.T) : smooth(0, 0.1, K.on), q =");
rep("this.sub = K.on ? (dead ? 'осідає'", "this.sub = mt ? mt.p ? 'б’є зверху' : mt.on ? 'сидить зверху' : 'сідає зверху' : K.on ? (dead ? 'осідає'");
rep("|| (t > (one >= 0 ? 1.4 : 1) && !K.on)) { this.why = 'knees';", "|| (t > (one >= 0 ? 1.4 : 1) && !K.on)) { if (mt) this.unmount(-1); this.why = 'knees';");
rep("    if (this.dv !== null && this.diveDown(dt)) return;", "    if (this.dv !== null && this.diveDown(dt)) return; if (this.mtBy && this.pinned(dt)) return; if (this.kdn && this.kdnTick(dt)) return; this.kdnMind(dt); if (this.kdn) return void this.kdnTick(dt);");
rep("  startUp(rolled) {\n", "  startUp(rolled) {\n    if (this.mtBy) return;\n");
rep("else this.sc = null; } if (this.lug || this.lugP)", "else this.sc = null; } if (this.mt_) { if (this.state === 'kneel') this.mountArms(dt, used, C); else this.unmount(-1); } if (this.mtBy && this.mtBy.mt_) this.pinArms(used); if (this.kdn) { if (this.state === 'down') this.kdnArms(used); else { if (this.kdn.f.anc && this.kdn.f.anc.by === this) this.kdn.f.anc = null; this.kdn = null; } } if (this.lug || this.lugP)");
rep("if (hz != null) { yawTo = hz; cap = 2.2; }", "if (hz != null) { yawTo = hz; cap = 2.2; } if (this.anc) { const a = this.anc.by; if (!a.kdn || a.kdn.f !== this || a.off || a.state !== 'down') this.anc = null; else cap = Math.min(cap, 0.45); }");
rep("    if (this.gr) return this.grapple(big);", "    if (this.mt_) return this.pound(); if (this.state === 'down' || this.state === 'fall' && this.grounded > 0.2) return this.kickUp(); if (this.gr) return this.grapple(big);");
rep("      if (hy < 0.9) k = l < 0.8 ? 'stomp' : 'kick'; // лежачого — ногою", "      if (hy < 1.2 && this.eye && big && (this.mountOn(f) || f.state === 'fall' && this.nextHit > 0.12)) return !!this.mt_; if (hy < 0.9) k = this.eye && f.lying() && v < 2.6 && hyp(this.want[0], this.want[1]) > 0.5 ? 'roll' : l < 0.8 ? 'stomp' : 'kick'; // лежачого — ногою: на ходу відкочує, стоячи б'є, з утриманням сідає зверху");
rep("if (M.low && f.state === 'stand') return this.swept(f, p, n, J, q);", "if (M.low && f.state === 'stand') return this.swept(f, p, n, J, q); if (kind === 'roll' && f.state !== 'stand') return f.rolled(this, p, n, J, q);");
rep("const busy = h.gr || h.grBy || h.mtBy ||", "const busy = h.gr || h.grBy || h.mtBy || h.mt_ || h.kdn || h.anc ||");
rep("const G = ARMS[me.gr || me.grBy ? 0 : P.w]", "const G = ARMS[me.gr || me.grBy || me.mt_ || me.kdn || st === 'down' && ARMS[P.w].mode === 'bat' ? 0 : P.w]");
rep("if (me.gr) { if (!me.gr.mv) me.unseize(1); return true; }", "if (me.mt_) { me.unmount(); return true; } if (me.gr) { if (!me.gr.mv) me.unseize(1); return true; } if (me.state === 'down') return me.kickUp(null, 'grab');");
rep("h.noGrab = 0; h.release(); h.unseize(); }", "h.noGrab = 0; h.release(); h.unseize(); h.unmount(); h.kdn = null; }");
rep("this.release(); this.unseize(); if (this.grBy) { this.grBy.unseize(); this.grBy = null; }", "this.release(); this.unseize(); if (this.grBy) { this.grBy.unseize(); this.grBy = null; } if (this.mt_) { const m = this.mt_; this.mt_ = null; if (m.f.mtBy === this) m.f.mtBy = null; } if (this.mtBy) { this.mtBy.unmount(); this.mtBy = null; } this.kdn = this.anc = null;");
rep("  Object.assign(BLOW, { sweep: [", "  Object.assign(BLOW, { pound: ['swish', 0.95, 0, 0.8, [['punch', 0.9, 0.9], ['flesh', 0.8, 0.8]], [['punch', 1, 0.95], ['crack', 0.5, 1]]], kickup: ['swoosh', 1.1, 0, 0.8, [['kick', 0.8, 1.1], ['flesh', 0.6, 0.9]]], roll: ['swoosh', 0.8, 0, 0.6, [['kick', 0.6, 0.8], ['body', 0.7, 0.8]]] });\n  Object.assign(BLOW, { sweep: [");
fs.writeFileSync('index.html', s);
console.log('ok combat');
