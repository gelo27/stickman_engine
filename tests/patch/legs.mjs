// Ноги: природна висота маху, межа згину коліна, м'яке зіткнення з перешкодами під час лазіння й маху; менше сміття для збирача пам'яті
export default rep => {
// ---- мах: стопа йде над реальними сходинками, а не «про запас» високо
rep("Math.max(0, f.to[1] - f.from[1]) * 0.55 + Math.max(0, f.from[1] - f.to[1]) * 0.12;", "Math.max(0, f.to[1] - f.from[1]) * 0.12 + Math.max(0, f.from[1] - f.to[1]) * 0.12;");
rep("        f.yaw = f.y0 + wrapPi(f.y1 - f.y0) * e;\n", `        { let y = -9; if (s > 0.04 && s < 0.85) for (const k of STEPK) { const q = w.groundAt(f.pos[0] + (f.to[0] - f.pos[0]) * k, f.pos[2] + (f.to[2] - f.pos[2]) * k, Math.max(f.from[1], f.to[1]) + 0.3, GRD).y; if (q > y) y = q; } // ребро, що просто перед носком
          const flat = y < Math.min(f.from[1], f.to[1]) + 0.05, up = flat ? 0 : clamp(y + 0.07 * (1 - smooth(0.55, 0.85, s)) - f.pos[1], 0, 0.45); f.lift = s < 0.03 ? 0 : (f.lift || 0) + (up - (f.lift || 0)) * damp(up > (f.lift || 0) ? 45 : 12, dt); f.pos[1] += f.lift; }
        f.yaw = f.y0 + wrapPi(f.y1 - f.y0) * e;
`);
rep("const lpt = {", "const STEPK = [0, 0.22, 0.42], lpt = {");
// коліно в маху не складається більше, ніж у людини на бігу
rep("      this.limb(P, V(f.s * HIP_X, HIP_Y - 0.97, 0), tgt, L_TH, L_SH, pole, 1, out);", `      if (f.swing) { const hp = add(P.p, qrot(P.q, V(f.s * HIP_X, HIP_Y - 0.97, 0))), d = sub(tgt, hp), l = len(d), a = 0.47, b = 0.60; if (l < b) { const k = l < 1e-3 ? 1 : (l < 2 * a - b ? a : a + (l - 2 * a + b) ** 2 / (4 * (b - a))) / l; for (let j = 0; j < 3; j++) tgt[j] = hp[j] + d[j] * k; } }
      this.limb(P, V(f.s * HIP_X, HIP_Y - 0.97, 0), tgt, L_TH, L_SH, pole, 1, out);`);
// ---- м'яке зіткнення: нога ковзає вздовж перешкоди без тертя й з обмеженою силою, а не проходить крізь неї
rep("this.noStatic = false; this.tag = '';", "this.noStatic = false; this.glide = 0; this.gTop = 0; this.tag = '';");
rep("if (sb.soft && sep < -0.035 && ny < 0.6) { sb.softHit = true; return; }", "if (sb.soft && !this.gl && sep < -0.035 && ny < 0.6) { sb.softHit = true; return; }");
rep("c.cap = (A.moving && B.human) || (B.moving && A.human) ? 14000 : 1e9;", "c.cap = this.gl || ((A.moving && B.human) || (B.moving && A.human) ? 14000 : 1e9);");
rep("c.fr = Math.sqrt(sa.mu * sb.mu);", "c.fr = this.gl ? 0 : Math.sqrt(sa.mu * sb.mu);");
rep("for (const b of this.b) b.noStatic = b.noTruck = false;", "for (const b of this.b) b.noStatic = b.noTruck = false; { const s = this.state, c = s === 'climb' ? (this.cl && this.cl.kind === 'over' ? CLIMB.glideOver : this.cl && this.cl.kind === 'astride' ? CLIMB.glideAst : this.cl && this.cl.held ? CLIMB.glideHang : CLIMB.glide) : s === 'stand' ? 260 : 0, y = s === 'climb' ? -99 : this.gy + 0.5; for (let i = THIGH; i < NB; i++) { this.b[i].glide = c; this.b[i].gTop = y; } }");
rep("const CLIMB = {", "const CLIMB = { glide: 320, glideOver: 200, glideAst: 160, glideHang: 50, ");
// перекидання ноги через бар'єр: спершу вгору перед краєм, над верхом — із запасом, униз — лише за дальнім краєм
rep("const back = 0.10 * Math.sin(Math.PI * s); p[0] -= I[0] * back; p[2] -= I[2] * back; } }", `const back = 0.10 * Math.sin(Math.PI * s); p[0] -= I[0] * back; p[2] -= I[2] * back; }
        if (fb.m === 'a' && (c.kind === 'over' || c.kind === 'astride')) { const D = Math.min(c.L.dep, 0.6), ov = c.kind === 'over', LX = ov ? 0.16 : 0.12, LY = ov ? 0.20 : 0.13, px = (p[0] - E[0]) * I[0] + (p[2] - E[2]) * I[2], py = p[1] - E[1]; let X = px, Y = py;
          if (fb.x > -0.05 && lx < D * 0.5) { if (ly < LY - 0.08 && lx < 0.02) { X = Math.min(X, -LX); Y = Math.max(Y, LY + 0.06); } } if (X > -0.10 && X < D + 0.10) Y = Math.max(Y, LY); const far = ov ? 0.06 : 0.20; if (fb.x > D && lx < D + far && lx > -0.08) { Y = Math.max(Y, LY); if (sq > 0.5) X = Math.max(X, D + far + 0.12); }
          p[0] += I[0] * (X - px); p[2] += I[2] * (X - px); p[1] += Y - py; } }`);
rep("wall = fb.m === 'w' || (fa.m === 'w' && s < 0.4)", "wall = fb.m === 'w' || (fa.m === 'w' && s < 0.4) || (c.kind === 'astride' && i >= K.length - 4)"); // обличчям до стінки: коліна вбік, а не в неї
rep("A: A(D + 0.16, -0.80, c - s * 0.1), B: A(D + 0.20, -0.62, c + s * 0.1)", "A: A(D + 0.36, -0.74, c - s * 0.13), B: A(D + 0.42, -0.52, c + s * 0.13)");
rep("A: A(D + 0.26, -1.18, c - s * 0.1), B: A(D + 0.26, -1.16, c + s * 0.1)", "A: A(D + 0.38, -1.16, c - s * 0.12), B: A(D + 0.38, -1.12, c + s * 0.12)");
// ---- перебір пар без ітераторів: жодних тимчасових об'єктів щотіку
rep("    for (const b of this.bodies) { if (b.asleep) continue; b.updJ(); for (const s of b.shapes) s.update(); }\n    const P = this.props, H = this.humans;\n    for (const h of H) {", "    const BD = this.bodies, ST = this.statics; for (let i = 0; i < BD.length; i++) { const b = BD[i]; if (b.asleep) continue; b.updJ(); const S = b.shapes; for (let k = 0; k < S.length; k++) S[k].update(); }\n    const P = this.props, H = this.humans; this.gl = 0;\n    for (let q = 0; q < H.length; q++) { const h = H[q];");
rep("      for (const w of this.statics) if (w.lo[0] < hi[0] + 0.3", "      for (let k = 0; k < ST.length; k++) { const w = ST[k]; if (w.lo[0] < hi[0] + 0.3");
rep("w.hi[2] > lo[2] - 0.3) N[n++] = w; h.nn = n;", "w.hi[2] > lo[2] - 0.3) N[n++] = w; } h.nn = n;");
rep("    for (const b of this.bodies) {\n      if (!b.im || b.asleep) continue; if (b.noStatic) { for (const s of b.shapes) s.soft = true; continue; }", "    for (let q = 0; q < BD.length; q++) { const b = BD[q], S = b.shapes;\n      if (!b.im || b.asleep) continue; if (b.noStatic && !b.glide) { for (let k = 0; k < S.length; k++) S[k].soft = true; continue; }");
rep("      for (const s of b.shapes) { if (s.ghost) { s.soft = true; continue; } s.softHit = false;", "      for (let k = 0; k < S.length; k++) { const s = S[k]; if (s.ghost || b.noStatic) { s.soft = true; if (b.glide) { this.gl = b.glide; for (let i = 0; i < n; i++) if (L[i].hi[1] > b.gTop) this.pair(L[i], s, m); this.gl = 0; } continue; } s.softHit = false;");
rep("      for (const s of a.shapes) for (const t of b.shapes) this.pair(s, t, m);\n", "      const Sa = a.shapes, Sb = b.shapes; for (let k = 0; k < Sa.length; k++) for (let l = 0; l < Sb.length; l++) this.pair(Sa[k], Sb[l], m);\n");
rep("      for (const p of P) { if (p.tag === 'rope' && (h.hg || h.gripCd > 0)) continue; for (const s of p.shapes) {", "      for (let q = 0; q < P.length; q++) { const p = P[q], PS = p.shapes; if (p.tag === 'rope' && (h.hg || h.gripCd > 0)) continue; for (let r = 0; r < PS.length; r++) { const s = PS[r];");
rep("        for (const b of h.b) { if ((h.skipProp === p", "        for (let u = 0; u < NB; u++) { const b = h.b[u], S = b.shapes; if ((h.skipProp === p");
rep("const n0 = this.nc; for (const t of b.shapes) this.pair(s, t, m); if (p.asleep", "const n0 = this.nc; for (let k = 0; k < S.length; k++) this.pair(s, S[k], m); if (p.asleep");
rep("        for (const a of h.b) for (const b of g.b) { const m = 0.02 + len(sub(a.v, b.v)) * dt; for (const s of a.shapes) if (!s.foot) for (const t of b.shapes) if (!t.foot) this.pair(s, t, m); }", "        for (let u = 0; u < NB; u++) { const a = h.b[u]; for (let x = 0; x < NB; x++) { const b = g.b[x], m = 0.02 + len(sub(a.v, b.v)) * dt, Sa = a.shapes, Sb = b.shapes; for (let k = 0; k < Sa.length; k++) if (!Sa[k].foot) for (let l = 0; l < Sb.length; l++) if (!Sb[l].foot) this.pair(Sa[k], Sb[l], m); } }");
rep("      for (const [a, b] of h.selfPairs) for (const s of a.shapes) if (!s.foot) for (const t of b.shapes) if (!t.foot && !(t.clav && (a.part === UARM || a.part === UARM + 2))) this.pair(s, t, 0.01);", "      const SP = h.selfPairs; for (let q = 0; q < SP.length; q++) { const a = SP[q][0], Sa = a.shapes, Sb = SP[q][1].shapes; for (let k = 0; k < Sa.length; k++) if (!Sa[k].foot) for (let l = 0; l < Sb.length; l++) { const t = Sb[l]; if (!t.foot && !(t.clav && (a.part === UARM || a.part === UARM + 2))) this.pair(Sa[k], t, 0.01); } }");
// тензор інерції без деструктуризації: її ітератор виділяв пам'ять для кожного тіла на кожному підкроці
rep("const [x, y, z, w] = this.q, [a, b, c] = this.ii, J = this.J;", "const Q = this.q, x = Q[0], y = Q[1], z = Q[2], w = Q[3], I = this.ii, a = I[0], b = I[1], c = I[2], J = this.J;");
};
