// Глухий захист: поки затиснуто праву кнопку без вогнепальної зброї, удари спереду приймають передпліччя (чи бита), а не голова й живіт.
// Захист стежить, куди саме летить удар: вище чи нижче, зліва чи справа. Ззаду й збоку не рятує
import fs from 'node:fs';
let s = fs.readFileSync('index.html', 'utf8'); const rep = (a, b) => { const n = s.split(a).length - 1; if (n !== 1) throw new Error('block: ' + n + ' збігів: ' + a.slice(0, 90)); s = s.replace(a, () => b); };
rep("const COMBO = [", "const FWD_ = [0, 0, 1], BLK = { up: 11, dn: 7, cos: 0.2, cap: 1.9, see: 3.2, cone: 0.3 }; // як швидко піднімає й опускає руки, край «спереду», хода в захисті, звідки й де помічає нападника\nconst BP_ = new Float64Array(NP), BK_L = [FARM, FARM + 2, UARM, UARM + 2, HEAD, CHEST, ABD, PELVIS];\nconst COMBO = [");
rep("  // бойова стійка й удар: одна поза", `  // ---- глухий захист
  blocks(by) { // чи прикритий від того, хто спереду
    if (!(this.blu > 0.5) || this.state !== 'stand' || this.stun > 0 || by === this) return false; const x = by.com[0] - this.com[0], z = by.com[2] - this.com[2], f = qrot(this.b[CHEST].q, FWD_), u = f[0], w = f[2]; return x * u + z * w > BLK.cos * hyp(x, z) * hyp(u, w);
  },
  blockDir() { // руки стоять проти нападника, навіть коли таз розвернутий для ходи боком
    const a = this.blA || 0, f = this.fwd, l = this.left, c = Math.cos(a), n = Math.sin(a), F = this.blF || (this.blF = Z3()), L = this.blL || (this.blL = Z3()); F[0] = f[0] * c + l[0] * n; F[2] = f[2] * c + l[2] * n; L[0] = l[0] * c - f[0] * n; L[2] = l[2] * c - f[2] * n;
  },
  blockYaw() { // до нападника, якщо він там, куди дивиться камера; інакше — куди дивиться камера
    const e = this.eye, fx = e ? e[0] : this.fwd[0], fz = e ? e[1] : this.fwd[2]; let b = null, bs = BLK.see; for (const f of this.w.humans) { if (f === this || f.state !== 'stand' || !(f.foe === this || (f.pu && f.pu.foe === this))) continue; const x = f.com[0] - this.com[0], z = f.com[2] - this.com[2], l = hyp(x, z) || 1, d = l - (f.pu ? 0.7 : 0); if (d < bs && (x * fx + z * fz) > BLK.cone * l) { bs = d; b = f; } }
    return b ? Math.atan2(b.com[0] - this.com[0], b.com[2] - this.com[2]) : e ? Math.atan2(fx, fz) : null;
  },
  blockPose(dt, GD, bat) { // руки йдуть туди, куди летить удар
    const B = this.blh || (this.blh = [0.24, 0]), C = this.b[CHEST].p, lf = this.left, u = this.blu; let y = 0.24, sd = 0, w = 2.4; for (const f of this.w.humans) { const q = f.pu; if (!q || q.foe !== this || q.hit || f === this) continue; const d = hyp(f.com[0] - this.com[0], f.com[2] - this.com[2]); if (d > w) continue; w = d; const M = MV[q.kind], p = M.leg ? f.tip(f.feet[q.i].b, TIP) : f.hand(q.i), t = M.leg ? q.at : q.tp; y = clamp((t ? t[1] : q.high ? C[1] + 0.3 : C[1] - 0.2) - C[1], -0.25, 0.32); sd = clamp((p[0] - C[0]) * lf[0] + (p[2] - C[2]) * lf[2], -0.35, 0.35); }
    const k = damp(18, dt); B[0] += (y - B[0]) * k; B[1] += (sd - B[1]) * k; this.blB = (this.blB || 0) * Math.exp(-dt / 0.13); const lo = smooth(0.12, -0.15, B[0]), L = smooth(0.12, 0.3, B[1]), R = smooth(-0.12, -0.3, B[1]), b = this.blB, P = BP_, n = 0.012 * Math.sin(this.t * 4.6);
    P[0] = -0.16; P[1] = -0.12 + B[1] * 0.5; P[2] = 0.17 + 0.12 * lo - 0.10 * b; P[3] = 0; P[4] = 0.12 + 0.07 * lo + 0.03 * b; P[5] = 0.02 - 0.05 * b; P[6] = 0;
    P[7] = 0.08 + 0.09 * L; P[8] = lerp(0.27, 0.03, lo) + n; P[9] = lerp(0.22, 0.25, lo) - 0.08 * L - 0.05 * b; P[10] = -0.075 - 0.09 * R; P[11] = lerp(0.26, 0.01, lo) + n; P[12] = lerp(0.21, 0.24, lo) - 0.08 * R - 0.05 * b; P[13] = P[14] = -1; P[15] = 0; P[16] = 1; P[17] = 0;
    if (bat) { P[10] = -0.21; P[11] = lerp(0.22, -0.04, lo) + n; P[12] = 0.30 - 0.06 * b; P[15] = 0.92 - 0.4 * R; P[16] = 0.22 + 0.6 * R; P[17] = 0.24; } for (let i = 0; i < NP; i++) P[i] = lerp(GD[i], P[i], u); return P;
  },
  blocked(f, k, p, n, J, q) { // удар прийшовся в захист: тіло здригається й відступає, але ні болю, ні запаморочення
    const M = MV[q.kind], leg = !!M.leg, g = clamp(J / (leg ? 130 : 46), 0.35, 1.4), a = dot(sub(p, f.b[CHEST].p), f.left) > 0 ? 0 : 1, j = Math.min(leg || M.bat ? 34 : 18, J * 0.24); f.b[FARM + a * 2].impulse(mul(n, j * 0.10), p); f.b[CHEST].impulse(mul(n, j * 0.55)); f.b[PELVIS].impulse(mul(n, j * 0.35)); f.blB = Math.min(1, Math.max(f.blB || 0, g)); f.fgT = FT.hold; f.calm = Math.max(Math.min(f.calm, 0.7), f.calm - 0.03 * g);
    q.blk = true; q.hs = 0.04; const at = mad(p, n, -0.12).slice(); if (leg) q.at = at; else q.tp = at; this.b[leg ? SHIN + q.i * 2 : FARM + q.i * 2].impulse(mul(n, -j * 0.12)); this.calm = Math.max(Math.min(this.calm, 0.6), this.calm - 0.05); this.onHit && this.onHit(p, J, f.vis > 0 ? 'blkW' : M.bat ? 'blkB' : leg ? 'blkL' : 'blk', f, FARM, n, 0);
  },
  // бойова стійка й удар: одна поза`);
// ---- поза й поворот
rep("this.fgT = Math.max(0, (this.fgT || 0) - dt); const sp = hyp(this.vel[0], this.vel[2]), rdy =", "this.fgT = Math.max(0, (this.fgT || 0) - dt); const bl = this.blk && st && ok && !q && !this.holding && !this.carry && !this.gun; this.blu = clamp((this.blu || 0) + (bl ? BLK.up : -BLK.dn) * dt, 0, 1); const sp = hyp(this.vel[0], this.vel[2]), rdy =");
rep("g = q ? 1 : rdy ? 1 - smooth(2, 3.2, sp) : 0;", "g = q || bl ? 1 : rdy ? 1 - smooth(2, 3.2, sp) : 0;");
rep("dt, (q ? 14 : FT.up) * dt);", "dt, (q ? 14 : bl ? 12 : FT.up) * dt);");
rep("const GD = this.vis > 0 && ARMS[this.vis].mode === 'bat' ? GB_ : GD_, P = this.fp || (this.fp = Float64Array.from(GD));", "const bat = this.vis > 0 && ARMS[this.vis].mode === 'bat', GD = this.blu > 0 ? this.blockPose(dt, bat ? GB_ : GD_, bat) : bat ? GB_ : GD_, P = this.fp || (this.fp = Float64Array.from(GD));");
rep("else { const a = damp(7, dt), t = this.t,", "else { const a = damp(lerp(7, 24, this.blu), dt), t = this.t,");
rep("if (this.eye && this.fgT > 0 && hyp(this.want[0], this.want[1]) < 0.1) {", "if (bl) { yaw = this.blockYaw(); this.blA = lerp(this.blA || 0, yaw == null ? 0 : clamp(wrapPi(yaw - this.yaw), -1.15, 1.15), damp(20, dt)); } else if (this.blu > 0) this.blA *= Math.exp(-8 * dt); if (!bl && this.eye && this.fgT > 0 && hyp(this.want[0], this.want[1]) < 0.1) {");
rep("{ const y = this.fight(dt, X, st, ok); if (y != null) yawTo = y; }", "{ const y = this.fight(dt, X, st, ok); if (y != null) yawTo = y; if (this.blu > 0) cap = Math.min(cap, lerp(6, BLK.cap, this.blu)); }");
rep("const s = i ? -1 : 1, a = i ? 10 : 7, e = P[13 + i],", "const s = i ? -1 : 1, bk = this.blu > 0.3 && !q, a = i ? 10 : 7, e = P[13 + i],");
rep("this.armTo(i, p, w, hit ? 3 : q ? 1.8 : 1.1,", "this.armTo(i, p, w, hit ? 3 : q ? 1.8 : bk ? 2.2 : 1.1,");
rep("clamp(wrapPi(yawTo - this.yaw) * (this.pu ? 13 : 7), this.pu ? -10 : -4.5, this.pu ? 10 : 4.5)", "clamp(wrapPi(yawTo - this.yaw) * (this.pu || this.blu > 0.2 ? 13 : 7), this.pu || this.blu > 0.2 ? -10 : -4.5, this.pu || this.blu > 0.2 ? 10 : 4.5)");
rep("lf = V(lf[0] * c - fw[0] * n, 0, lf[2] * c - fw[2] * n).slice(); fw = f; }", "lf = V(lf[0] * c - fw[0] * n, 0, lf[2] * c - fw[2] * n).slice(); fw = f; } else if (this.blu > 0) { this.blockDir(); fw = this.blF; lf = this.blL; }");
rep("fw = this.fwd, lf = this.left, F = this.feet; if (!T || used[1]", "bl = this.blu > 0 && !q && (this.blockDir(), true), fw = bl ? this.blF : this.fwd, lf = bl ? this.blL : this.left, F = this.feet; if (!T || used[1]");
rep("this.guard ? \"б'ється\"", "this.blu > 0.5 ? 'блокує' : this.guard ? \"б'ється\"");
// ---- влучання в захист
rep("sim = this.w.sim; if (f.kin && sim) sim.free(f); const hd = k === HEAD", "sim = this.w.sim; if (f.kin && sim) sim.free(f); if (f.blocks(this)) return this.blocked(f, k, p, n, J, q); const hd = k === HEAD");
rep("if (!f || q.hit || u < M.a || u > M.U[M.h + 1] + 0.05) return; const k = this.touches(f, hp, 0.075, q.high ?", "if (!f || q.hit || u < M.a || u > M.U[M.h + 1] + 0.05) return; const bk = f.blocks(this), k = this.touches(f, hp, bk ? 0.10 : 0.075, bk ? BK_L : q.high ?");
rep("if (u > M.a * 0.5 && u < M.U[M.h + 1] + 0.05) { const g", "if (u > M.a * 0.5 && u < M.U[M.h + 1] + 0.05 && !q.blk) { const g");
rep("if (u > M.a * 0.6 && u < last) { let g;", "if (u > M.a * 0.6 && u < last && !q.blk) { let g;");
rep("const L = q.low ? [ABD, PELVIS, CHEST, THIGH,", "const bk = t.blocks(this), L = bk ? BK_L : q.low ? [ABD, PELVIS, CHEST, THIGH,");
rep("let k = this.touches(t, tp, 0.10, L), hp = tp;", "let k = this.touches(t, tp, bk ? 0.12 : 0.10, L), hp = tp;");
rep("if (k < 0 || (M.spin && q.k === HEAD", "if (k < 0 || (M.spin && !bk && q.k === HEAD");
rep("hl: null, wall: false }", "hl: null, wall: false, blk: false }");
// поштовх руками захист теж приймає
rep("{ const j = mad(mul(this.fwd, 150), UP, 12);", "{ if (h.blocks(this)) { h.b[CHEST].impulse(mul(this.fwd, 24), p); h.b[PELVIS].impulse(mul(this.fwd, 10)); h.blB = 1; this.onHit && this.onHit(p, 60, 'blk', h, FARM, this.fwd.slice(), 0); continue; } const j = mad(mul(this.fwd, 150), UP, 12);");
// ---- гравець: права кнопка (на телефоні — «Блок»)
rep("this.spT = 0; this.bt = null;", "this.spT = 0; this.blk = false; this.blu = this.blB = 0; this.blh = this.blF = this.blL = null; this.blA = 0; this.bt = null;");
rep("me.lobCd = Math.max(0, (me.lobCd || 0) - DT); me.vis =", "me.lobCd = Math.max(0, (me.lobCd || 0) - DT); me.blk = mode === 0 && !!I.aim && up && !me.grab && !me.lugP; me.vis =");
rep("P.on = P.was = false; this.ungrav(1); me.vis = me.flame = 0;", "P.on = P.was = false; this.ungrav(1); me.vis = me.flame = 0; me.blk = false;");
// хто зараз б'ється з гравцем — підказка на екрані
rep("w: P.w, m: me.mag ?", "w: P.w, fo: this.npcs.some(n => n.br && n.foe === me) ? 1 : 0, m: me.mag ?");
rep("if (!far && phone && pl.aim) pl.aim = false;", "if (!far && pl.aim && i.fo) pl.blkd = true;");
rep("on('b-aim', () => { pl.aim = !pl.aim; });", "{ const b = $('b-aim'); let far = true; b.addEventListener('pointerdown', e => { e.preventDefault(); audio(); far = pl.far; if (!far) { try { b.setPointerCapture(e.pointerId); } catch (_) { } b.classList.add('on'); pl.aim = true; } }); for (const t of ['pointerup', 'pointercancel']) b.addEventListener(t, () => { b.classList.remove('on'); if (!far) pl.aim = false; }); b.addEventListener('click', () => { if (pl.far && far) pl.aim = !pl.aim; }); } /* приціл перемикається, блок — поки тримаєш */");
rep("$('b-aim').hidden = !far;", "if (pl.far !== far) { pl.far = far; pl.aim = false; } $('b-aim').hidden = false; set($('b-aim'), 'textContent', far ? 'Приціл' : 'Блок');");
rep(": pl.used ? '' : 'Тримай Tab — вибір зброї'", ": i.fo && !far && !pl.blkd ? 'Права кнопка — блок: спереду не вдарять' : pl.used ? '' : 'Тримай Tab — вибір зброї'");
rep("<dt>Права</dt><dd>приціл</dd>", "<dt>Права</dt><dd>зі зброєю — приціл; без неї чи з битою — блок: удари спереду не проходять</dd>");
rep("права — приціл\">Гра", "права — приціл або блок\">Гра");
rep("  Object.assign(BLOW, {", "  Object.assign(BLOW, { blk: ['swish', 1, 0, 0.40, [['flesh', 0.75, 0.92], ['punch', 0.5, 1.3]]], blkL: ['swoosh', 1, 0, 0.62, [['kick', 0.6, 1.2], ['flesh', 0.7, 0.8]]], blkB: ['swoosh', 1, 0, 0.7, [['bat', 0.6, 0.85], ['flesh', 0.6, 0.8]]], blkW: ['swoosh', 1, 0, 0.5, [['wood', 0.9, 1], ['bat', 0.35, 1.25]]] });\n  Object.assign(BLOW, {");
// ---- ліва кнопка: клацнув — звичайний удар, затримав — вертуха (з битою — найширший замах); одна на кожне натискання
rep("  smart() {\n", "  smart(big) {\n");
rep("    const ok = this.strike(k, null, MV[k].bat ? k === 'batO' || Math.random() < 0.5 : true);", "    if (big) k = MV[k].bat ? k === 'batO' && f && f.b[HEAD].p[1] - this.gy < 0.9 ? k : 'batR' : f && f.b[HEAD].p[1] - this.gy < 0.9 ? k : 'spin'; else if (k === 'spin' && this.eye) k = 'round'; // у гравця вертуха — лише коли сам її просить\n    const ok = this.strike(k, null, MV[k].bat ? k === 'batO' || Math.random() < 0.5 : true);");
rep("      if (n) { me.nextHit = 0.5; let b = null, bd = 2.6;", "      if (n) { P.hv = 1; let b = null, bd = 2.6;");
rep(" else if (fire && P.held > 0.5) me.nextHit = 0.1;\n      if (me.nextHit > 0) { me.nextHit -= DT; if (me.smart()) me.nextHit = 0; }", " if (P.hv) { if (!fire) { P.hv = 0; P.big = false; me.nextHit = 0.5; } else { me.fgT = FT.hold; if (P.held > LONG) { P.hv = 0; P.big = true; me.nextHit = 0.9; } } }\n      if (me.nextHit > 0) { me.nextHit -= DT; if (me.smart(P.big)) me.nextHit = 0; }");
rep("    if (mode !== 3) P.q = null; if (mode !== 1 && me.aim)", "    if (mode) { P.hv = 0; me.nextHit = 0; } if (mode !== 3) P.q = null; if (mode !== 1 && me.aim)");
rep("n: 0, held: 0, was: false,", "n: 0, held: 0, hv: 0, big: false, was: false,");
rep("const FWD_ = [0, 0, 1],", "const LONG = 0.2, FWD_ = [0, 0, 1],"); // довше за LONG — вже не клік, а утримання
rep("без зброї — удар за ситуацією; зі зброєю", "без зброї — удар за ситуацією, затримай — вертуха (з битою — широкий замах); зі зброєю");
fs.writeFileSync('index.html', s);
