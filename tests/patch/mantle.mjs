// Лазіння: стопа обходить кути перешкоди найкоротшим вільним шляхом, коліно вибирає бік, де нога нікуди не впирається, поштовх рахується за висотою,
// а нагору людина стає одразу стопою, а не повзе на коліні. Правила однакові для будь-якої висоти, товщини й кута підходу.
export default rep => {
const part = (a, b, n) => { const s = rep.src(), i = s.indexOf(a), j = s.indexOf(b, i); if (i < 0 || j < 0) throw new Error('немає: ' + a); rep(s.slice(i, j), n(s.slice(i, j))); };
rep("const GRC = {", `const WAY = { look: 0.17, x: 0, y: 0, rem: 0, mx: 0.11, my: 0.10, myLow: 0.06, v: 5.5, vmin: 0.6 }; // запас стопи від грані й від верху, швидкість стопи
// Куди вести стопу далі: переріз перешкоди — смуга 0..D, верх y = 0. Повертає наступну точку шляху й довжину всього шляху
function climbWay(x, y, gx, gy, D, h) {
  const a = -WAY.mx, b = D + WAY.mx, W = WAY, up = h + 0.07; // ціль трохи вища за межу, щоб нога її справді перетнула
  if (gx > a + 0.03 && x < 0.03 && y < h - 0.03) { W.x = lerp(x, a, clamp(1 - (h - y) / 0.5, 0, 1)); if (x > a) W.x = a; W.y = up; W.rem = Math.hypot(W.x - x, h - y) + Math.hypot(gx - W.x, gy - h); return W; }
  if (gx > b - 0.03 && y < h - 0.03 && x < b - 0.03) { W.x = clamp(x, 0, D); W.y = up; W.rem = h - y + Math.hypot(gx - x, gy - h); return W; }
  if (gx > b - 0.03 && gy < h && x < b - 0.03) { W.x = b + 0.05; W.y = Math.max(h, Math.min(y, up)); W.rem = Math.hypot(b - x, h - y) + Math.hypot(gx - b, gy - h); return W; }
  if (gx > 0 && gx < D && gy < h - 0.03 && gx - x > 0.07) { W.x = gx; W.y = h; W.rem = Math.hypot(gx - x, W.y - y) + W.y - gy; return W; }
  W.x = gx; W.y = gy; W.rem = Math.hypot(gx - x, gy - y); return W;
}
const GRC = {`);
// ---- коліно: з усього кола можливих положень вибирає те, де ні стегно, ні гомілка не заходять у перешкоду, найближче до звичного й до попереднього
rep("  climbing(dt) {\n", `  kneeSide(f, o, tg, pole, E, I, D, stood) {
    const d = sub(tg, o), L = clamp(len(d), Math.abs(L_TH - L_SH) + 0.06, (L_TH + L_SH) * 0.9985), u = norm(d), ca = clamp((L_TH * L_TH + L * L - L_SH * L_SH) / (2 * L_TH * L), -1, 1), r = L_TH * Math.sqrt(1 - ca * ca); if (r < 0.02) return pole;
    let f1 = sub(pole, mul(u, dot(pole, u))); if (len(f1) < 1e-3) return pole; f1 = norm(f1); const f2 = cross(u, f1), c = mad(o, u, L_TH * ca), k = sub(this.tip(f.b, KNEE_Y), c), k0 = Math.atan2(dot(k, f2), dot(k, f1)), X = p => (p[0] - E[0]) * I[0] + (p[2] - E[2]) * I[2], A = f1[0] * I[0] + f1[2] * I[2], B = f2[0] * I[0] + f2[2] * I[2], ox = X(o), oy = o[1] - E[1], cx = X(c), cy = c[1] - E[1], ax = X(tg), ay = tg[1] - E[1], R = 0.075;
    let best = 1e9, bc = 1, bs = 0; for (let i = -9; i <= 9; i++) {
      const t = i * 0.2443, C = Math.cos(t), S = Math.sin(t), kx = cx + r * (C * A + S * B), ky = cy + r * (C * f1[1] + S * f2[1]); let w = 0;
      for (let j = 1; j <= 7; j++) { const q = j < 4 ? j / 3 : (j - 3) / 4.6, x = j < 4 ? lerp(ox, kx, q) : lerp(kx, ax, q), y = j < 4 ? lerp(oy, ky, q) : lerp(ky, ay, q), p = Math.min(x + R, D + R - x, R - y); if (p > 0 && !(stood && j > 5)) w += p * p; }
      const cost = w * 260 + 0.35 * (1 - C) + 0.22 * (1 - Math.cos(t - k0)); if (cost < best) { best = cost; bc = C; bs = S; }
    }
    return add(mul(f1, bc), mul(f2, bs));
  },
  // поштовх ногами від землі: рівно такий, щоб таз дійшов до потрібної висоти над краєм
  spring(vy) {
    const v = this.vel, d = vy - v[1]; if (d <= 0) return; for (const b of this.b) b.v[1] += d; set3(this.pv[HEAD], this.b[HEAD].v); this.pvel[1] = vy; this.onJump && this.onJump();
  },
  boostBy(x, y, z, k) { // зовнішня допомога тулубу, не більша за межу
    const g = 9.81 * this.mass * k, h = hyp(x, z), a = h > g * MAN.aih ? g * MAN.aih / h : 1, P = this.b[PELVIS], A = this.b[ABD], C = this.b[CHEST], f = V(x * a, clamp(y, -0.5 * g, g * MAN.aid), z * a), M = P.m + A.m + C.m; for (let i = 0; i < 3; i++) { const b = i ? i > 1 ? C : A : P; b.force(mul(f, b.m / M)); }
  },
  climbing(dt) {
`);
// ---- стопа: веде не пряма між ключами, а точка, що пливе навколо кутів
part("      if (!same) { if (fb.m === 't' && s >= push)", " f.gb = w.ground; set3(f.plant, p);", () => `      if (fb.m === 't' || fb.m === 'a') { const D = c.L.dep, h = c.up1 < 99 ? WAY.my : WAY.myLow, ll = (S[0] - E[0]) * F[0] + (S[2] - E[2]) * F[2], q = climbWay(lx, ly, fb.x, fb.y, D, h), dx = q.x - lx, dy = q.y - ly, l = hyp(dx, dy); f.rem = q.rem;
        if (s >= push) { const g = Math.min(1, WAY.look / Math.max(l, 1e-4)), hq = add(P.p, qrot(P.q, V(f.s * HIP_X, HIP_Y - 0.97, 0))), px = lx + dx * g, hx = (hq[0] - E[0]) * I[0] + (hq[2] - E[2]) * I[2] - px, pl = lerp(ll, fb.l, 0.5), hl = (hq[0] - E[0]) * F[0] + (hq[2] - E[2]) * F[2] - pl, py = Math.min(ly + dy * g, hq[1] - E[1] - TIP - Math.sqrt(Math.max(0, MAN.fold * MAN.fold - hx * hx - hl * hl))); set3(p, at(px, py, pl)); } // нога складена до межі: вище, ніж дозволяє таз, стопа не піде
        planted = push > 0 && s < push || (fb.m === 't' && q.rem < 0.12 && lx > 0 && lx < D && ly > -0.05 && ly < 0.06 && tip); lag = Math.max(lag, fb.m === 't' ? (planted ? 0 : q.rem * smooth(0.3, 0.8, s)) : lx < D ? q.rem * smooth(0.5, 1, s) : 0); if (planted && fb.m === 't') { if (!f.cn) { f.cn = true; f.cx = Math.max(lx, 0.05); f.cl = ll; } set3(p, at(f.cx, 0, f.cl)); } else f.cn = false; }
      else { f.cn = false; f.rem = 0; if (fb.m === 'w' && !same) { const back = 0.10 * Math.sin(Math.PI * s); p[0] -= I[0] * back; p[2] -= I[2] * back; } }
      set3(f.pos, p); f.swing = true;`);
rep("pole = fb.m === 'k' ? norm(", "pol0 = fb.m === 'k' ? norm(");
rep("tg = this.ankle(p); this.limb(P, V(sd * HIP_X, HIP_Y - 0.97, 0), tg, L_TH, L_SH, pole, 1, out);", "tg = this.ankle(p), pol = this.kneeSide(f, add(P.p, qrot(P.q, V(sd * HIP_X, HIP_Y - 0.97, 0))), tg, pol0, E, I, c.L.dep, planted), pole = f.pol || (f.pol = pol.slice()); if (this.st < 0.03) set3(pole, pol); for (let k = 0; k < 3; k++) pole[k] += (pol[k] - pole[k]) * damp(22, dt); this.limb(P, V(sd * HIP_X, HIP_Y - 0.97, 0), tg, L_TH, L_SH, pole, 1, out);");
// ---- ключі: висота таза й поштовх рахуються за висотою краю; нагору — одразу стопою поруч із руками, друга нога проноситься й стає попереду
part("    if (T <= CLIMB.step && !L.over && !held) { // висока сходинка", "    for (let i = 1; i < K.length; i++) { K[i].A ||= K[i - 1].A;", () => `    const px0 = p0[0], st = f0[1 - lead], go = O(MAN.foot, s * 0.11), fin = B => { // стопа нагорі: перенести вагу, відпустити руки, пронести другу ногу й випрямитись
      k(MAN.t2, [-0.02, 0.54, s * 0.03], { h: 0, rel: 0.6, wt: 1, pp: 0.40, pc: 0.95, A: go, B }); k(MAN.t3, [0.15, 0.74, s * 0.02], { h: 0, pp: 0.28, pc: 0.50, A: go, B: A(0.10, 0.13, -s * 0.11) }); k(MAN.t4, [0.27, 0.87, 0], { h: 0, pp: 0.06, pc: 0.10, A: go, B: O(MAN.foot + 0.20, -s * 0.10) }); };
    const cross = q => { // перемах: ноги підібрані під таз і проносяться над верхом збоку від руки, що тримає вагу; далі зіскок
      const f = L.far - L.E[1], H = MAN.over, one = lead ? 1 : 2, deep = f < -1.25; k(0.24 * q, [-0.20, H, s * 0.02], { pp: 0.35, pc: 1.0, roll: s * 0.1, A: A(-0.18, 0.08, s * 0.24), B: A(-0.20, -0.12, s * 0.02) }); k(0.22 * q, [D * 0.5 + 0.02, H + 0.04, s * 0.05], { h: one, pp: 0.3, pc: 0.9, roll: s * 0.22, A: A(D + 0.14, 0.12, s * 0.28), B: A(D * 0.5 - 0.10, 0.12, s * 0.10) });
      k(0.20 * q, [D + 0.26, H - 0.06, s * 0.05], { h: one, pp: 0.12, pc: 0.5, roll: s * 0.12, A: A(D + 0.42, -0.20, s * 0.20), B: A(D + 0.22, 0.05, s * 0.02) }); k((deep ? 0.32 : 0.22) * q, [D + 0.44, deep ? Math.max(f + 1.5, -0.5) : Math.max(f + 0.88, -0.35), 0], { h: 0, pp: 0.05, pc: 0.16, A: A(D + (deep ? 0.46 : 0.54), deep ? Math.max(f + 0.7, -1.3) : f, s * 0.1), B: A(D + 0.40, deep ? Math.max(f + 0.75, -1.25) : f + 0.05, -s * 0.1) }); };
    let vy = 0; if (T <= MAN.strd && sp < 2.5 && !L.over && !held) { // висока сходинка: ногу нагору, вага на неї, друга слідом
      kind = 'step'; k(0.26, [clamp(st.x + 0.06, -0.42, -0.1), 0.90 - T, st.l * 0.6], { h: 0, pp: 0.1, pc: 0.3, A: O(0.17), B: G }); k(0.28, [0.03, Math.max(0.92 - T, 0.52), 0], { h: 0, pp: 0.3, pc: 0.62, A: O(0.17), B: G }); k(0.26, [0.15, 0.80, 0], { h: 0, pp: 0.15, pc: 0.3, A: O(0.17), B: A(-0.02, 0.13, -s * 0.11) }); k(0.20, [0.23, 0.88, 0], { h: 0, pp: 0.05, pc: 0.05, A: O(0.17), B: O(0.36, -s * 0.10) });
    } else if (L.over && T <= MAN.strd && D > 0.28 && sp < 2 && !held) { // низький бар'єр: стати на нього однією ногою й зійти по той бік
      kind = 'stride'; const q = D * 0.5 + 0.03, l0 = st.l; k(0.28, [clamp(st.x + 0.06, -0.42, -0.1), 0.90 - T, l0 * 0.6], { h: 0, pp: 0.1, pc: 0.3, A: O(q, s * 0.07), B: G }); k(0.30, [q - 0.10, Math.max(0.92 - T, 0.52), 0], { h: 0, pp: 0.25, pc: 0.55, A: O(q, s * 0.07), B: G });
      k(0.26, [q - 0.02, 0.74, 0], { h: 0, pp: 0.15, pc: 0.35, A: O(q, s * 0.07), B: A(-0.12, 0.13, -s * 0.14) }); k(0.24, [q + 0.12, 0.74, 0], { h: 0, pp: 0.1, pc: 0.25, A: O(q, s * 0.07), B: A(D + 0.26, -0.02, -s * 0.13) }); k(0.22, [q + 0.30, 0.56, 0], { h: 0, pp: 0.05, pc: 0.15, A: O(q, s * 0.07), B: A(D + 0.42, -0.30, -s * 0.12) });
    } else if (L.over && T <= CLIMB.vault && !held) { // бар'єр: поштовх ногами, рука тримає вагу, обидві ноги проносяться збоку над верхом
      kind = 'over'; const q = 1 / lerp(1, 1.7, clamp((sp - 1) / 4, 0, 1)), y1 = lerp(0.76, 0.90, clamp((T - 0.4) / 0.7, 0, 1)) - T; vy = clamp((MAN.over - y1) / (0.24 * q) * 1.1, 1.2, 3.3);
      k(sp > 2 ? 0.12 : 0.20, [clamp(px0 + sp * 0.12, -0.46, -0.28), y1, 0], { pp: 0.25, pc: lerp(0.9, 0.45, clamp((T - 0.4) / 0.6, 0, 1)), A: G, B: G }); cross(q);
    } else { // стінка: хват, поштовх і підтягування ногами по стіні, упор на прямі руки
      kind = L.over ? 'astride' : 'up'; const low = T <= CLIMB.vault, y1 = held ? Math.max(-1.0, Math.min(-0.72, p0[1])) : low ? lerp(0.78, 0.88, clamp((T - CLIMB.step) / 0.5, 0, 1)) - T : clamp(0.92 - T, -0.90, 0), jmp = !held && T > CLIMB.reach, H = MAN.sup;
      k(held ? 0.35 : MAN.t0 * lerp(1, 0.6, clamp(sp / 3, 0, 1)), [clamp(px0 + sp * 0.12, -0.44, T > 1.5 ? -0.25 : -0.30), y1, 0], { pp: low ? 0.2 : 0.05, pc: low ? lerp(0.9, 0.35, clamp((T - CLIMB.step) / 0.5, 0, 1)) : 0.1, A: held ? W(-0.05, y1 - 0.60, s * 0.12) : jmp ? A(-0.30, y1 - 0.66, s * 0.12) : G, B: held ? W(-0.05, y1 - 0.78, -s * 0.12) : jmp ? A(-0.34, y1 - 0.80, -s * 0.12) : G });
      const n = low && kind === 'up' ? 0 : Math.max(1, Math.ceil((H - 0.12 - y1 - (held || jmp ? 0 : 0.35)) / 0.36)), up = (H - y1) / (n + 1); if (!held && !jmp) vy = clamp(up / (n ? MAN.pull : MAN.t1) * 1.35, 1.2, 3.1);
      for (let j = 1; j <= n; j++) { const e = j / (n + 1), y = lerp(y1, H, e), u = j & 1, hi = W(-0.05, Math.max(y - 0.50, 0.08 - T), 0), lo = W(-0.05, Math.max(y - 0.78, 0.04 - T), 0); k(MAN.pull, [lerp(-0.27, -0.22, e), y, s * (u ? 0.03 : -0.03)], { pp: 0.12 + 0.3 * e * e, pc: lerp(0.06, 0.8, e * e), roll: (u ? s : -s) * 0.06, A: { ...(u ? hi : lo), l: s * 0.13 }, B: { ...(u ? lo : hi), l: -s * 0.13 } }); }
      if (kind === 'up') { k(MAN.t1, [-0.24, H, -s * 0.02], { pp: 0.35, pc: 1.05, A: A(-0.20, 0.08, s * 0.13), B: A(-0.18, -0.40, -s * 0.12) }); fin(A(-0.16, -0.06, -s * 0.12)); }
      else cross(1.15);
    }
`);
rep("const GRC = {", "const MAN = { fold: 0.26, foot: 0.16, sup: 0.48, aid: 1.3, aih: 0.9, reach: 0.53, over: 0.46, strd: 0.5, free: 0.66, t0: 0.22, t1: 0.28, t2: 0.26, t3: 0.26, t4: 0.22, pull: 0.26 };\nconst GRC = {");
rep("this.cl = { L, K, kind, lead, s, u: 0,", "for (const f of this.feet) { f.cn = false; f.rem = 0; } this.cl = { L, K, kind, lead, s, vy, up1: kind === 'step' || kind === 'stride' ? 99 : K.length - 5, u: 0,");
// поштовх: щойно руки на краю, а нога ще на землі
rep("    // --- опора\n    this.supBegin();", "    if (c.vy && c.u >= K[1].t) { if (this.feet.some(f => f.b.tipT < 0.25)) this.spring(c.vy * lerp(0.7, 1, str)); c.vy = 0; }\n    // --- опора\n    this.supBegin();");
// хват: плечі не далі, ніж дістають прямі руки, — чим вище таз, тим нижче нахилені груди; рука відпускає, коли тіло вже понад стопою
rep("const wf = c.kind === 'up' && i === K.length - 3 && !c.topN &&", "const wf = z.wt && !c.topN && s > 0.92 &&");
rep("wf ? a.h : z.h & (a.h || 3), want", "wf || s < (z.rel || 0) ? a.h : z.h & (a.h || 3), want");
rep("    // --- опора\n    this.supBegin(); for (let k = 0;", `    let bow = 0; if (grips) { const hx = 0.05 - q[0], hy = 0.035 - q[1], pp = L('pp'), pc = L('pc'); for (; bow < 1.55 - pc; bow += 0.08) if (hyp(0.15 * Math.sin(Math.max(pp, pc + bow - 0.9)) + 0.30 * Math.sin(pc + bow) - hx, 0.15 * Math.cos(Math.max(pp, pc + bow - 0.9)) + 0.30 * Math.cos(pc + bow) - hy) < MAN.reach) break; } c.bow = lerp(c.bow || 0, bow, damp(18, dt));
    // --- опора
    this.supBegin(); for (let k = 0;`);
rep("qX(L('pp')))), qb0 =", "qX(Math.max(L('pp'), L('pc') + c.bow - 0.9)))), qb0 =");
rep("qX(L('pc')))), qa = i ?", "qX(L('pc') + c.bow))), qa = i ?");
// чого рукам і ногам трохи бракує — невелика зовнішня допомога, лише поки є опора
rep("this.supSolve(V(fx * m - wx, Math.max(0, fy * m - wy), fz * m - wz), Td, help, 1.6); this.supApply(); }", "const Fd = [fx * m - wx, Math.max(0, fy * m - wy), fz * m - wz]; this.supSolve(Fd, Td, help, 1.6); this.supApply(); this.boostBy(Fd[0] - this.grf[0], Fd[1] - this.grf[1], Fd[2] - this.grf[2], str); }");
// коли ноги вже виштовхнули тіло вгору, прямі руки не тримають його за край: пальці відпускають і хапають знову, якщо тіло пішло вниз
rep("    let grips = 0; const mask =", "    const fly = i >= c.up1 && !c.topN; if (fly && (c.grip[0] || c.grip[1])) c.jt = 0.8; let grips = 0; const mask =");
rep("const H = this.b[FARM + k * 2], on = want >> k & 1, g = c.grip[k];", "const H = this.b[FARM + k * 2], sh = fly ? sub(add(C.p, qrot(C.q, V((k ? -1 : 1) * SHO_X, SHO_Y - 1.33, 0))), add(b.p, qrot(b.q, c.g[k]))) : null, far = fly && len(sh) > 0.555 && sh[1] > 0.3 && P.p[1] - E[1] > 0.3, on = want >> k & 1 && !far, g = c.grip[k];");
rep("rdy = !c.need || c.u < K[1].t ||", "rdy = !c.need || fly || c.u < K[1].t ||");
rep("c.free > 0.45 ||", "c.free > (c.up1 < 99 ? 0.8 : 0.45) ||");
rep("c.free > 0.2 ? c.bad + dt", "c.free > (c.up1 < 99 ? 0.6 : 0.2) ? c.bad + dt");
rep("this.spring(c.vy * lerp(0.7, 1, str)); c.vy = 0; }", "{ this.spring(c.vy * lerp(0.7, 1, str)); c.jt = 0.8; } c.vy = 0; } if (c.jt > 0) c.jt -= dt;");
rep("str); } else this.grf = Z3();\n    this.rootSet(this.root, qa, 900", "str); } else { this.grf = Z3(); if (c.jt > 0) this.boostBy(fx * m, fy * m, fz * m, str); }\n    this.rootSet(this.root, qa, 900");
rep("(av[2] - this.vel[2]) * 13); const l = len(g), mx = (fb.m === 't' ? 210 : 130)", "(av[2] - this.vel[2]) * 13); if (fb.m === 't' || fb.m === 'a') g[1] += 60; const l = len(g), mx = (fb.m === 'w' ? 130 : 240)");
rep("ease = this.sn ? 1 : 0;", "ease = this.sn || c.jt > 0 ? 1 : 0;");
rep("hm = c.kind === 'over' ? 11 : 6.5;", "hm = c.kind === 'over' ? 11 : i ? 9 : 15;");
rep("c.wait = rdy && (grips >= nw || c.mvd) ? 0", "c.wait = fly || (rdy && (grips >= nw || c.mvd)) ? 0");
// по той бік перешкоди лазіння закінчене: далі звичайний зіскок із приземленням на ноги
rep("ok = free ? (s > 0.35 && tch && c.kind !== 'stride') ||", "ok = free ? (s > 0.35 && tch && c.kind !== 'stride') || (c.up1 < 99 && (P.p[0] - E[0]) * I[0] + (P.p[2] - E[2]) * I[2] > c.L.dep + 0.28 && (c.L.far - E[1] > -1.25 || P.p[1] - c.L.far < 1.95) && FT.every(f => { const S = this.sole(f); return (S[0] - E[0]) * I[0] + (S[2] - E[2]) * I[2] > c.L.dep + 0.08; })) ||");
// розбіг перед будь-якою стінкою гаситься до швидкості, з якою її справді можна перемахнути; на низьку платформу з бігу — стрибком
rep("if (L && run && !jump && L.T > CLIMB.step && !(L.over && L.T < CLIMB.vault)) this.wcap = Math.sqrt(FLOW.wv * FLOW.wv +", "if (L && run && !jump && L.T > CLIMB.step) this.wcap = Math.sqrt((L.over && L.T < CLIMB.vault ? 17 : L.T > CLIMB.reach ? 4 : FLOW.wv * FLOW.wv) +");
rep("this.pressT = 0; if (L.over) this.hurdle(L, sp); return false; }", "this.pressT = 0; this.hurdle(L, sp); if (this.hop || this.airT > 0 || L.T < 0.42 || L.t > 0.3 + sp * 0.08) return false; }");
rep("if (L.T <= CLIMB.step && !(run && L.over) && this.pressT < 1.2)", "if (L.T <= CLIMB.step && !run && this.pressT < 1.2)");
rep("need: kind !== 'step' && kind !== 'stride',", "need: kind !== 'step' && kind !== 'stride' && T > (kind === 'over' ? 0.52 : MAN.free),");
rep("if (!held && T > CLIMB.reach) this.leap();", "if (!held && T > CLIMB.reach) { const q = clamp((-p0[0] - 0.2) / 0.28, 0.5, 2.5) - sp - 0.4; if (q < 0) for (const x of this.b) { x.v[0] += L.i[0] * q; x.v[2] += L.i[2] * q; } this.leap(); this.cl.jt = 0.45; }"); // стрибок під край: розбіг іде вгору, а не в стінку
rep("const x = L.t + L.dep * 0.5, tm = x / sp,", "const x = L.t + Math.min(L.dep, 0.5) * 0.5, tm = x / sp,");
rep("c.free = !this.sn && c.u > K[1].t && c.kind !== 'over' ?", "c.free = !this.sn && c.u > K[1].t && c.kind !== 'over' && !(c.up1 < 99 && c.L.over && (P.p[0] - E[0]) * I[0] + (P.p[2] - E[2]) * I[2] > c.L.dep) ?");
};
