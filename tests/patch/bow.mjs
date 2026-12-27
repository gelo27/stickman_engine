// Лук зі справжньою стрілою, кулемет і мініган
import fs from 'node:fs';
let s = fs.readFileSync('index.html', 'utf8'); const rep = (a, b) => { const n = s.split(a).length - 1; if (n !== 1) throw new Error('bow: ' + n + ' збігів: ' + a.slice(0, 90)); s = s.replace(a, () => b); }, R = n => fs.readFileSync(new URL('./' + n, import.meta.url), 'utf8');
const [HUM, SIM] = R('bow.js').split('/*SIM*/\n'); rep("// ---- поведінка статистів: боєць, стрілець", HUM + "// ---- поведінка статистів: боєць, стрілець"); rep("// ---- гравець: приціл, зброя, кидки й одна кнопка атаки.", SIM + "// ---- гравець: приціл, зброя, кидки й одна кнопка атаки.");
rep("this.gh = 1; this.inj = new Float64Array(4);", "this.gh = 1; this.inj = new Float64Array(4); this.bow = this.onDraw = this.onLoose = null; this.wa = Z3(); this.spn = 0;");
// ---- руки
rep("if (this.gun && !bt && !(this.stun > 0)", "const bw = !!G && G.mode === 'bow'; if (this.bow !== null && (!bw || this.pu || this.stun > 0 || this.armOff[0] > 0.4 || this.armOff[1] > 0.6 || (this.state !== 'stand' && this.state !== 'kneel'))) this.bowOff(); else if (bw && !this.pu) this.bowArms(dt, used, C); if (this.gun && !bw && !bt && !(this.stun > 0)");
rep("&& !G.two && this.state === 'stand' && this.armOff[1] < 0.4", "&& !G.two && G.mode !== 'bow' && this.state === 'stand' && this.armOff[1] < 0.4");
rep("A.pl ? ARMS[this.wpn] && ARMS[this.wpn].two ? 0.38 : 0.18 : 0.25", "A.pl ? ARMS[this.wpn] && ARMS[this.wpn].two ? 0.38 : this.bow !== null && ARMS[this.wpn].mode === 'bow' ? 0.95 : 0.18 : 0.25");
rep("{ const L = this.lug && this.lug.aim ||", "if (st && this.bow !== null && this.bow.w > 0) X.tw -= 0.30 * this.bow.w; { const L = this.lug && this.lug.aim ||");
rep("strike(ARMS[this.wpn].two ? 'butt' : 'whip', 1, true)", "strike(ARMS[this.wpn].two ? 'butt' : ARMS[this.wpn].mode === 'bow' ? 'kick' : 'whip', 1, true)");
// ---- важка зброя в руках: ліва кисть мінігана на ручці зверху, тож вісь ствола рахується від місця під нею
rep("const q = sub(this.hand(0), this.hand(1)), l = len(q); if (!loose", "const q = sub(this.hand(0), this.hand(1)); if (K.up) q[1] -= K.up; const l = len(q); if (!loose");
rep("const e = this.gd || (this.gd = d.slice()), q = sub(this.hand(0), this.hand(1)), l = len(q), k = damp(30, dt);", "const e = this.gd || (this.gd = d.slice()), q = sub(this.hand(0), this.hand(1)); if (K.up) q[1] -= K.up; const l = len(q), k = damp(30, dt);");
rep("const L = mad(H, d, K.gap).slice();", "const L = mad(H, d, K.gap).slice(); if (K.up) L[1] += K.up;");
rep("if (e < 0.22 || A.w > 0.35) { A.shots = Math.max(0, A.shots - 1); A.w = 0; this.gunCd = G.cd;", "if (G.spin && this.spn < 0.96) return; if (e < 0.22 || A.w > 0.35) { A.shots = Math.max(0, A.shots - 1); A.w = 0; this.gunCd = G.cd;");
rep("C.impulse(mul(d, -2 - G.up * 2));", "C.impulse(mul(d, -2 - G.up * 2 - (G.push || 0) * 0.5)); if (G.push) this.b[PELVIS].impulse(mul(d, -0.5 * G.push));");
rep("A.shots = Math.min(2, A.shots + 1);", "A.shots = G.spin ? 9 : Math.min(2, A.shots + 1);");
// ---- гравець: поки тятива натягнута, приціл живий
rep("if (I.aim || fire || n || P.gv || (md === 'grav' && P.gvW > 0)) { const A =", "if (I.aim || fire || n || P.gv || (md === 'grav' && P.gvW > 0) || (md === 'bow' && me.bow !== null && (me.bow.tap || me.bow.d > 0))) { const A =");
rep("this.me.onPellet = r => this.emit('pellet', this.face(r));", "this.me.onPellet = r => this.emit('pellet', this.face(r)); this.me.onDraw = () => this.emit('bdraw', Array.from(this.me.com)); this.me.onLoose = (o, d, v, u) => this.loosed(o, d, v, u); this.arrows = []; this.arrN = this.bur = 0;");
rep("me.rawF = I.r || 0;", "me.rawF = I.r || 0; this.burden();");
rep("me.batSeen();", "me.batSeen(); if (this.arrows.length) this.arrowsTick();");
rep("on_reload() { if (ARMS[this.play().w].mode === 'c4') this.on_det();", "on_reload() { if (ARMS[this.play().w].mode === 'c4') this.on_det(); else if (this.me.bow !== null && this.me.bow.d > 0) this.me.bow.cx = true;");
rep("me.gpo = me.gd = null; me.flame = 0; P.was = false; }", "me.gpo = me.gd = null; me.flame = 0; P.was = false; me.spn = 0; if (me.bow !== null) me.bowOff(); }");
rep("resetLevel(); this.humans.forEach", "resetLevel(); for (const a of this.arrows) this.arrowOff(a); this.humans.forEach");
rep("this.emit('gone', old);", "this.emit('gone', old); for (const a of this.arrows) if (a.o && a.o.human === h) this.arrowOff(a);");
rep("!(G.two || G.mode === 'bat')) { me.gd = null; return; } const d = me.gd || (me.gd = qrot(me.b[FARM + 2].q, V(0, -1, 0)).slice());", "!(G.two || G.mode === 'bat' || G.mode === 'bow')) { me.gd = null; return; } const hb = me.b[G.mode === 'bow' ? FARM : FARM + 2], d = me.gd || (me.gd = qrot(hb.q, V(0, -1, 0)).slice());");
rep("const a = qrot(me.b[FARM + 2].q, V(0, -1, 0)), k = damp(12, DT);", "const a = qrot(hb.q, V(0, -1, 0)), k = damp(12, DT);");
rep("c4: this.c4n | 0,", "c4: this.c4n | 0, bw: me.bow !== null ? me.bow.d : 0, sp: me.spn,");
rep("const lob = LOBS[ARMS[P.w].mode]; if (q &&", "if (me.bow !== null && me.bow.d > 0.05 && me.bow.w > 0.5) { const v = me.bowV(Math.max(me.bow.d, ARW.tap)), d = Z3(), p = mad(me.hand(0).slice(), UP, ARW.rest).slice(); bowAim(p, me.bow.at, v, d); /* так само цілить сам постріл */ o.arc = { p, v: Array.from(mul(d, v)), r: 0.01, k: ARW.kd, h: 0.8 / v }; } const lob = LOBS[ARMS[P.w].mode]; if (q &&");
// ---- світ: стріли людям не заважають, промені їх не бачать
rep("if (p.kind === 5) continue;", "if (p.kind === 5 || p.kind === 6) continue;");
rep("if (P[i] === opt.skipB) continue;", "if (P[i] === opt.skipB || P[i].kind === 6) continue;");
// ---- знімок світу
rep("for (let i = 0; i < 3; i++) F[o++] = g ? g[i] : 0; }", "for (let i = 0; i < 3; i++) F[o++] = g ? g[i] : 0; for (let i = 0; i < 3; i++) F[o++] = this.me.wa[i]; o = this.arrowsWrite(F, o); }");
rep("if (!(p[0] || p[1] || p[2])) set3(p, g); }", "if (!(p[0] || p[1] || p[2])) set3(p, g); for (let i = 0; i < 3; i++) m.wa[i] = F[o++]; o = this.arrowsRead(F, o); }");
rep("static size(n) { return 48 +", "static size(n) { return 56 + 10 * ARW.max +");
// ================================================================ екран
rep("const WARHEAD = [", R('bowart.js') + "const WARHEAD = [");
{ const a = "['c', 0.014, 0.16, 0.010, 0.106, 5], ['b', 0.040, 0.07, 0.060, 0.155, 0.040, 0]],\n];"; rep(a, a.slice(0, -3) + "\n  ...HEAVY,\n];"); rep("const SHAPES = [", "const HEAVY = " + R('heavies.js').trim() + "\nconst SHAPES = ["); }
rep("...(k === 7 ? WARHEAD : k === 11 ? CORE : [])", "...(k === 7 ? WARHEAD : k === 11 ? CORE : k === 14 ? [['c', 0.052, 0.46, -0.580, 0.030, 3], ['c', 0.060, 0.02, -0.760, 0.030, 0]] : [])");
rep("  if (k === 10) return J('0 0 44 44',", "  if (k === 12) return J('0 0 60 44', '<path d=\"M17 3C39 7 39 37 17 41\" fill=\"none\" stroke=\"currentColor\" stroke-width=\"4.200\" stroke-linecap=\"round\"/><path d=\"M17 3L8 22l9 19\" fill=\"none\" stroke=\"currentColor\" stroke-width=\"1.500\"/><path d=\"M8 20.500h40v-4.500l10 6-10 6v-4.500H8z\"/>');\n  if (k === 10) return J('0 0 44 44',");
rep("const MUZ = [[0, 0], [-0.21, 0.045], [-0.58, 0.06], [-0.60, 0.062]];", "const MUZ = [[0, 0, 0], [-0.21, 0.045, 0.24], [-0.58, 0.06, 0.27], [-0.60, 0.062, 0.42]]; MUZ[13] = [-0.82, 0.055, 0.36]; MUZ[14] = [-0.84, 0.030, 0.34];");
rep("s = [0, 0.24, 0.27, 0.42][f.w] *", "s = M[2] *");
// гільз на екрані більше: мініган сипле ними безперервно
s = s.replace("roughness: 0.38, metalness: 0.55 }), 28);", "roughness: 0.38, metalness: 0.55 }), this.CN = lite ? 40 : 110);"); for (const [a, b] of [["for (let i = 0; i < 28; i++) { this.C.push(", "for (let i = 0; i < this.CN; i++) { this.C.push("], ["this.ci = (this.ci + 1) % 28", "this.ci = (this.ci + 1) % this.CN"], ["for (let i = 0; i < 28; i++) { const q = this.C[i];", "for (let i = 0; i < this.CN; i++) { const q = this.C[i];"]]) rep(a, b);
rep("if (k === 11) G.add(G.head = this.mesh(coreG, glowM)); return G; },", "if (k === 11) G.add(G.head = this.mesh(coreG, glowM)); if (k === 14) { G.add(G.head = this.mesh(barrelG)); G.head.position.z = 0.030; } if (k === 12) { if (!bowR.limbs) bowR.init(); G.add(bowR.limbs); } return G; },");
rep("lerpBody(h.b[h === me || h.gh !== 0 ? FARM + 2 : FARM], a, G.position, G.quaternion);", "lerpBody(h.b[k !== 12 && (h === me || h.gh !== 0) ? FARM + 2 : FARM], a, G.position, G.quaternion);");
rep("h === me && (ARMS[k].two || ARMS[k].mode === 'bat') ? h.gd : null;\n      if (d) {", "h === me && (ARMS[k].two || k === 12 || ARMS[k].mode === 'bat') ? h.gd : null;\n      if (k === 12) _qa.copy(G.quaternion); if (d) {");
rep("// вісь моделі лягає в обидві долоні", "if (k === 12) { bowR.w += (h.wa[0] - bowR.w) * (1 - Math.exp(-bowR.dt * 16)); G.quaternion.slerpQuaternions(_qa, _qb.copy(G.quaternion), smooth(0, 1, bowR.w)); } // вісь моделі лягає в обидві долоні");
rep("  const guns = { g: [],", R('bowdraw.js') + "  const guns = { g: [],");
rep("k === 11) { const q = pl.info.gv", "k === 14) { spinA = (spinA + bowR.dt * 34 * (pl.info.sp || 0)) % 6.28318; H.rotation.y = spinA; } else if (k === 11) { const q = pl.info.gv");
rep("  const heavyFx = (dt, a) => {", "  const heavyFx = (dt, a) => {\n    bowR.draw(dt, a); { const i = pl.info, G = guns.g[0], sp = G && G.visible && G.k === 14 && i ? i.sp || 0 : 0, f = last - miniT < 110 && sp > 0.5; loop('spinL', sp > 0.02 ? (f ? 0.16 : 0.30) * smooth(0, 0.25, sp) : 0, me.com, 0.35 + 0.85 * sp); loop('miniL', f ? 0.85 : 0, me.com, 1); if (f && !mini0) mini0 = true; else if (!f && mini0) { mini0 = false; if (sp > 0.05) play('mg', 0.5, me.com, 12, 0.8); } }");
rep("loop('flameL', fire, fireP, me.flame ? 1 : 0.72);", "loop('flameL', fire, fireP, me.flame ? 1 : 0.72);");
// ---- події
rep("    shot(m, hit, w, id) { const own = mine(id); play(['pistol', 'pistol', 'rifle', 'shotgun'][w], own ? 0.95 : 0.8, m.p, 15); if (hit) bullet(hit, w === 3 ? 0.7 : 1); fx.muzzle(id, w, m, hit); const G = guns.g[id]; if (G) { G.rt = last; G.rk = [0, 0.045, 0.014, 0.034][w]; }",
  "    shot(m, hit, w, id) { const own = mine(id), Q = SHOT[w] || SHOT[1]; if (w === 14) { miniT = last; miniN++; } else play(Q[0], own ? 0.95 : 0.8, m.p, 15); if (hit) bullet(hit, w === 3 ? 0.7 : w === 14 ? 0.45 : 1); if (w !== 14 || miniN % 2 === 0) fx.muzzle(id, w, m, w === 13 && ++mgN % 3 || w === 14 && miniN % 4 ? { t: 0 } : hit); const G = guns.g[id]; if (G) { G.rt = last; G.rk = Q[1]; }");
rep("fx.piece([m.p[0] - m.d[0] * 0.3, m.p[1] + 0.02, m.p[2] - m.d[2] * 0.3], [x * q, 1.6 + R(), z * q],", "const bk = w > 12 ? 0.62 : 0.3; if (w !== 14 || miniN % (phone ? 3 : 2) === 0) fx.piece([m.p[0] - m.d[0] * bk + x * 0.06, m.p[1] + 0.02 - m.d[1] * bk, m.p[2] - m.d[2] * bk + z * 0.06], [x * q, w === 14 ? 0.4 + R() : 1.6 + R(), z * q],");
rep("pl.kick = Math.min(0.09, pl.kick + [0, 0.017, 0.008, 0.042][w]); cy += (Math.random() - 0.5) * 0.004 * (w === 2 ? 1.5 : 1); jolt([0, 0.05, 0.05, 0.35][w], (Math.random() - 0.5) * [0, 0.10, 0.12, 0.2][w], (Math.random() - 0.5) * [0, 0.2, 0.16, 0.6][w], [0, 0, 0.1, 0.3][w]); buzz([0, 14, 9, 34][w]); }",
  "pl.kick = Math.min(w === 13 ? 0.045 : 0.09, pl.kick + Q[2]); cy += (Math.random() - 0.5) * 0.004 * Q[3]; jolt(Q[4], (Math.random() - 0.5) * Q[5], (Math.random() - 0.5) * Q[6], Q[7]); if (w !== 14 || miniN % 3 === 0) buzz(Q[8]); }");
rep("    pin(p) { play('pin', 0.6, p); buzz(6); },", `    bdraw(p) { play('bowdr', 0.5, p); },
    loose(p, d, u, id) { play('bowstr', 0.45 + 0.5 * u, p, 0, 0.88 + 0.2 * u); play('swish', 0.4 * u, p, 0, 1.6, 0.01); bowR.t0 = last; if (mine(id)) { pl.kick = Math.min(0.09, pl.kick + 0.010 * u); jolt(0.10 * u, 0, 0.10 * u, 0.08 * u); buzz(Math.round(8 + 10 * u)); } },
    ahit(h, s, k) { const f = clamp(s / 45, 0.25, 1), R = Math.random; if (h.k === 1) { play('flesh', 0.9 * f, h.p, 0, k ? 1.2 : 0.95); play('arrowt', 0.45 * f, h.p, 0, 1.25); fx.bullet(h, skinOf(h.id), 0.55); return; } if (k === 2) { play('ting', 0.7 * f, h.p, 0, h.k === 3 ? 1 : 0.8); if (h.k === 3) fx.bullet({ ...h, k: 3 }, null, 0.5); else fx.puff(h.p, 4, 0.7, 0.3); return; } play('arrowt', f, h.p, 0, h.k === 2 ? 0.92 : 1.12); if (h.k === 2) fx.bullet(h, null, 0.35); else fx.puff(h.p, 5, 0.6, 0.35); },
    splash(p, s) { const R = Math.random, f = clamp(s / 40, 0.2, 1); play('splash', 0.8 * f, p); for (let i = fx.num(14); i--;) { const q = R() * 6.28, v = 0.5 + R() * 1.4; fx.emit(p[0], p[1] + 0.02, p[2], Math.cos(q) * v, 1.2 + R() * 3 * f, Math.sin(q) * v, 0.4 + R() * 0.3, 0.05, 0.03, PAL.dust, 0.8, 9.8, 0.6); } fx.emit(p[0], p[1] + 0.03, p[2], 0, 0.1, 0, 0.5, 0.15, 0.7, PAL.dust, 0.35); },
    pin(p) { play('pin', 0.6, p); buzz(6); },`);
rep("    pick(p) { play('magin', 0.55, p, 0, 1.1);", "    pick(p, k) { if (k === 12) { play('arrowt', 0.25, p, 0, 1.5); play('swish', 0.2, p, 0, 1.4); return; } play('magin', 0.55, p, 0, 1.1);");
rep("reload(p, w, T, id) { const v = id === 0 ? 0.6 : 0.4;", "reload(p, w, T, id) { const v = id === 0 ? 0.6 : 0.4; if (w === 12) { for (const u of [0.35, 0.5, 0.62]) play('arrowt', v * 0.5, p, 0, 1.5 + u, T * u); play('swish', v * 0.5, p, 0, 1.2, T * 0.15); return; } if (w > 12) { play('dry', v * 0.7, p, 0, 0.8); play('magout', v, p, 0, 0.7, T * 0.14); play('metal', v * 0.35, p, 0, 0.8, T * 0.3); for (let i = 0; i < 5; i++) play('dry', v * 0.35, p, 0, 0.9 + i * 0.05, T * (0.48 + i * 0.035)); play('magin', v * 1.1, p, 0, 0.72, T * 0.68); play('slide', v * 1.1, p, 0, 0.75, T * 0.88); return; }");
rep("    swish: [3, () => end(nz(mk(0.2),", R('bowsnd.js') + "    swish: [3, () => end(nz(mk(0.2),");
// ---- приціл, підписи, клавіші, кільце
rep("md !== 'grav' && (phone || i.ld || LOBS[md])))", "md !== 'grav' && (phone || i.ld || LOBS[md] || md === 'bow')) || (md === 'bow' && i.bw > 0.02))");
// камера наближається до плеча — приціл лишається на тій самій точці; хто був під прицілом (до 6°), на тому й лишається. Ворухнув мишею — веде лише миша
rep("    if (phone && i.id >= 0 && (pl.fire || pl.A > 0.4) && pl.R && !i.gv", "    if (!zoom || !pl.R || i.gv) pl.zm = 0; else if (pl.A < 0.985 && !(phone && i.id >= 0)) { const o = pl.R.o, d = pl.R.d, to = p => { const x = p[0] - o[0], y = p[1] - o[1], z = p[2] - o[2]; return [wrapPi(Math.atan2(x, z) - Math.atan2(d[0], d[2])), Math.asin(clamp(d[1], -1, 1)) - Math.asin(y / (hyp(x, y, z) || 1)), hyp(x, y, z)]; }, moved = last - pl.look < 40; if (!pl.zm || (moved && pl.zm > 0)) { const e = to(i.t), D = clamp(e[2], 3, 60); pl.zm = !pl.zm && !moved && i.id >= 0 && hyp(e[0], e[1]) < 0.11 ? 2 : 1; pl.zi = i.id; pl.zp = [o[0] + d[0] * D, o[1] + d[1] * D, o[2] + d[2] * D]; } else { if (pl.zm === 2 && i.id === pl.zi) pl.zp = i.t; const e = to(pl.zp), k = Math.min(1, dt * 16); if (Math.abs(e[0]) < 0.3) { cy += e[0] * k; cp = clamp(cp + e[1] * k, -0.8, 1.25); idle = 0; } } }\n    if (phone && i.id >= 0 && (pl.fire || pl.A > 0.4) && pl.R && !i.gv");
rep("cc = (far && pl.aim ? 'aim ' : '')", "cc = (far && (pl.aim || i.bw > 0.02) ? 'aim ' : '')");
rep("const b = Math.round((1 + Math.min(0.9, pl.kick * 15)) * 25) / 25;", "const b = Math.round((1 + Math.min(0.9, pl.kick * 15) + (md === 'bow' ? 0.7 * (1 - i.bw) : 0)) * 25) / 25;");
rep("+ (i.gv ? 'g' : '') + i.c4; if (key_", "+ (i.gv ? 'g' : '') + (i.bw > 0.05 ? 'b' : '') + i.c4; if (key_");
rep("flame: 'Вогонь', grav: 'Тягнути' }[md]", "flame: 'Вогонь', grav: 'Тягнути', bow: i.bw > 0.05 ? 'Відпусти' : 'Натягни' }[md]");
rep("i.fo && !far && !pl.blkd ?", "md === 'bow' && !(pl.bn > 2) ? 'Тримай ліву кнопку — натяг, відпусти — постріл. R — передумати. Стріли можна збирати' : i.fo && !far && !pl.blkd ?");
rep("if (i.ld && pl.fire) pl.thr = true;", "if (i.ld && pl.fire) pl.thr = true; if (md === 'bow') { if (pl.b0 > 0.3 && !(i.bw > 0)) pl.bn = (pl.bn || 0) + 1; pl.b0 = i.bw; }");
rep("Equal: () => setArm(11),", "Equal: () => setArm(11), BracketLeft: () => setArm(12), BracketRight: () => setArm(13), Backslash: () => setArm(14),");
rep("--r:min(39vmin,208px);--s:min(17.200vmin,88px)", "--r:min(40vmin,216px);--s:min(15.400vmin,80px)");
rep("зі зброєю — вогонь; з ношею", "зі зброєю — вогонь; лук — тримай, щоб натягти, відпусти — постріл; з ношею");
rep("<dd>перезарядити</dd>", "<dd>перезарядити; лук — опустити, не стріляючи</dd>");
{ const m = s.match(/const drawArc = [^\n]*/)[0]; const n = m.replace("h = 0.045;", "h = q.h || 0.045;").replace("else { for (let k = 0; k < 3; k++) p[k] += w[k] * h; v[1] -= 9.81 * h; }", "else { for (let k = 0; k < 3; k++) p[k] += w[k] * h; v[1] -= 9.81 * h; if (q.k) { const z = 1 - q.k * l * h; v[0] *= z; v[1] *= z; v[2] *= z; } }"); if (n.length < m.length + 60) throw new Error('bow: drawArc'); rep(m, n); }
rep('heavy: { pyres,', 'heavy: { bowR, pyres,');
fs.writeFileSync('index.html', s);
console.log('ok bow');
