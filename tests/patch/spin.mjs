// Удар ногою з вертухи: повний оберт корпусу навколо опорної ноги, випрямлена нога йде широким махом у голову чи груди.
// Напрям «до цілі» (this.yaw) не міняється: крутиться поза поверх нього, тож підхід, рівновага й приціл працюють як у решти ударів
import fs from 'node:fs';
let s = fs.readFileSync('index.html', 'utf8'); const rep = (a, b) => { const n = s.split(a).length - 1; if (n !== 1) throw new Error('spin: ' + n + ' збігів: ' + a.slice(0, 90)); s = s.replace(a, () => b); };
// колонки ті самі, що в решти ударів; таз і груди докручуються до повного оберту, стопа (3 останні числа) — відносно таза, що крутиться
rep("  punt: { T: 0.50,", `  spin: { T: 0.98, a: 0.34, h: 4, b: 0.66, c: 0.82, d: 0.84, F: 600, v: 10, J: 150, leg: 1, spin: 1, dir: [0.92, 0.06, 0.38], ft: 0, dz: 1.5, st: 1, sp: 1.6, hs: 0.09, ax: 0.85, K: [
    [0], [0.15, 0.62, 1.05, 0.10, 0.04, 0.13, 0.01, -0.05, 0.17, 0.04, 0.20, 0.13, 0.10, 0.22, -0.8, 0.05, -0.76, -0.06], [0.30, 2.30, 2.95, 0.06, -0.10, 0.09, 0.02, -0.08, 0.17, 0.02, 0.18, 0.12, 0.06, 0.20, -0.8, 0.12, -0.50, 0.14], [0.43, 4.05, 4.45, 0.02, -0.28, 0.05, 0.03, -0.09, 0.26, 0.02, 0.16, 0.14, 0.08, 0.20, -0.6, 0.50, -0.16, 0.42],
    [0.53, 5.20, 5.30, -0.04, -0.40, 0.03, 0.03, -0.09, 0.40, -0.04, 0.04, 0.16, 0.12, 0.20, -0.3, 0.68, 0.05, 0.36], [0.64, 6.10, 6.20, 0, -0.30, 0.05, 0.03, -0.08, 0.34, 0, 0.08, 0.14, 0.14, 0.22, -0.5, 0.62, -0.22, 0.24], [0.80, 6.45, 6.60, 0.10, -0.08, 0.10, 0.03, -0.03, 0.16, 0.10, 0.20, 0.11, 0.16, 0.26, -0.8, 0.16, -0.70, 0.06], [1]] },
  punt: { T: 0.50,`);
rep("const b = M.B && M.B[i]; if (b)", "if (M.spin && i === M.n - 1) { A[i * NCH] += TAU; A[i * NCH + 1] += TAU; } const b = M.B && M.B[i]; if (b)");
rep("const NCH = 20, NP = 18;", "const TAU = Math.PI * 2, NCH = 20, NP = 18;");
rep("return k === M.h ? T[e] : k === M.h + 1 && !M.bat ? T[e]", "if (M.spin && e === 1 && (k === M.h - 1 || k === M.h + 1)) return T[1] - (k < M.h ? 0.05 : 0.20); return k === M.h ? T[e] : k === M.h + 1 && !M.bat && !M.spin ? T[e]"); // мах іде майже рівно на висоті цілі
// ---- вибір удару: вертуха потребує місця навколо; у тісняві — звичайний боковий
rep("else if (foe && kind === 'round' && foe.state !== 'stand') kind = 'kick';", "else if (foe && (kind === 'round' || kind === 'spin') && foe.state !== 'stand') kind = 'kick'; if (kind === 'spin' && !this.roomy(0.95)) kind = 'round'; if (q0 && MV[q0.kind].spin) this.unspin();");
rep("  // куди цілить нога чи коліно:", `  roomy(R) { const c = this.b[PELVIS].p, o = V(c[0], this.gy + 0.95, c[2]).slice(); for (let k = 0; k < 8; k++) { const a = this.yaw + k * TAU / 8; if (this.w.ray(o, V(Math.sin(a), 0, Math.cos(a)), R, { staticOnly: true })) return false; } return true; },
  unspin() { // повний оберт — це нуль; якщо розворот перервали на півдорозі, людина стоїть так, як її застало
    const P = this.fp, k = Math.round(this.xh / TAU) * TAU; let d = this.xh - k; if (Math.abs(d) < 0.9) d = 0; const t = k + d; this.xh -= t; this.xw -= t; if (P) { P[0] -= t; P[1] -= t; } this.yaw = wrapPi(this.yaw + d);
  },
  // куди цілить нога чи коліно:`);
rep("K === 'round' ? hy < 1.42 ? HEAD : CHEST :", "K === 'spin' ? q.high || hy < 1.42 ? HEAD : CHEST : K === 'round' ? hy < 1.42 ? HEAD : CHEST :");
rep("k === CHEST ? -0.10 : 0.02)", "k === CHEST ? -0.10 : K === 'spin' ? 0.08 : 0.02)");
// ---- поза
rep("let q = this.pu, yaw = null; if (q && (!st || !ok)) q = this.pu = null;", "let q = this.pu, yaw = null; if (q && (!st || !ok)) q = this.pu = null; const spn = !!q && MV[q.kind].spin === 1; if (!spn && Math.abs(this.xh) > 0.9) this.unspin(); if (spn && q.go) this.spT = 0.4; if (this.spT > 0) this.spinHold(dt, spn ? q.t / q.T : 1);");
rep("this.bt = null; this.act =", "this.spT = 0; this.bt = null; this.act =");
rep("{ const k = this.pu ? 3 : 1; this.rootSet(", "{ const k = this.pu || this.spT > 0 ? 3 : 1; this.rootSet(");
rep("  unspin() {", `  spinHold(dt, u) { // опорна нога гасить розгін, який дав мах, і людина лишається на місці
    this.spT -= dt; if (u < 0.40 || this.airT > 0.05) return; const w = u < 1 ? null : this.want, x = (w ? w[0] : 0) - this.vel[0], z = (w ? w[1] : 0) - this.vel[2], l = hyp(x, z), a = Math.min(l * 9, 7.5) * smooth(0.2, 0.6, this.calm) / Math.max(l, 1e-3); for (const b of this.b) b.force(V(x * a * b.m, 0, z * a * b.m));
  },
  unspin() {`);
rep("X.hp = P[0] * w; X.tw += P[1] * w;", "X.hp = P[0] * (spn ? 1 : w); X.tw += P[1] * (spn ? 1 : w);");
rep("e = l - (leg && q.kind !== 'stomp' ? Math.sqrt(Math.max(0.06, (q.low ? STR.ll : STR.leg) ** 2 - dh * dh)) : M.d); if (l > 0.15) yaw =", "e = l - (M.spin ? Math.max(0.62, Math.sqrt(Math.max(0.06, STR.ll ** 2 - dh * dh))) : leg && q.kind !== 'stomp' ? Math.sqrt(Math.max(0.06, (q.low ? STR.ll : STR.leg) ** 2 - dh * dh)) : M.d); if (l > 0.15 && !(M.spin && (q.hit || u > M.hu))) yaw =");
rep("X.pit -= 0.30 * clamp((this.kickY || 0) - 0.75, 0, 0.7) * e; }", "if (M.spin) X.roll += s * 0.40 * clamp((this.kickY || 0) - 1.0, 0, 0.6) * e; else X.pit -= 0.30 * clamp((this.kickY || 0) - 0.75, 0, 0.7) * e; }");
rep("if (!P || w < 0.02) return; const fw = this.fwd, lf = this.left;", "if (!P || w < 0.02) return; let fw = this.fwd, lf = this.left; if (this.pu && MV[this.pu.kind].spin) { const a = P[1] - FT.cy, c = Math.cos(a), n = Math.sin(a), f = V(fw[0] * c + lf[0] * n, 0, fw[2] * c + lf[2] * n).slice(); lf = V(lf[0] * c - fw[0] * n, 0, lf[2] * c - fw[2] * n).slice(); fw = f; }");
// ---- боєць сам обирає цей нахил і сам б'є: це не поштовх збоку й не падіння
rep("+ (this.lugP || this.lug ? 0.4 : 0); const back =", "+ (this.lugP || this.lug ? 0.4 : 0) + (this.spT > 0 ? 0.8 * Math.abs(this.xr || 0) : 0); const back =");
rep("this.vel[2] - pv[2]) - 0.24; const E", "this.vel[2] - pv[2]) - (this.pu && this.pu.spin && this.pu.hit ? 0.9 : 0.24); const E");
rep("cv: 0, px: 0,", "cv: 0, spin: M.spin === 1, px: 0,");
// ---- нога
rep("f.rate = 1; f.need = 9; f.yaw = this.yaw; set3(f.to,", "f.rate = 1; f.need = 9; f.yaw = this.yaw; if (M.spin) f.yaw = this.feet[1 - f.i].yaw = wrapPi(this.yaw + this.xh); set3(f.to,");
rep("T[2] = (d[0] * fw[0] + d[2] * fw[2]) * k; }\n    if (!q.p0)", "T[2] = (d[0] * fw[0] + d[2] * fw[2]) * k; if (M.spin) { const a = M.K[M.h][1], c = Math.cos(a), n = Math.sin(a), x = T[0]; T[0] = x * c - T[2] * n; T[2] = T[2] * c + x * n; } }\n    if (!q.p0)");
rep("sampleMove(M, s, Math.min(1, uL + 0.01), S2_, 14, T); const o = S1_,", "sampleMove(M, s, Math.min(1, uL + 0.01), S2_, 14, T); if (M.spin) for (const S of [S1_, S2_]) { const c = Math.cos(S[0]), n = Math.sin(S[0]), x = S[14], z = S[16]; S[14] = x * c + z * n; S[16] = z * c - x * n; } const o = S1_,");
rep("p = (w < 1 ? mix3(q.p0, g, w) : g).slice();", "p = (w < 1 ? mix3(q.p0, g, w) : g).slice(); if (M.spin && u > 0.60) { const k = smooth(0.60, 0.78, u), I = this.icp, x = I[0] - this.com[0], z = I[2] - this.com[2], l = hyp(x, z), m = Math.min(1.3, 0.32 / Math.max(l, 1e-3)); p[0] = lerp(p[0], this.com[0] + x * m + lf[0] * s * 0.08, k); p[2] = lerp(p[2], this.com[2] + z * m + lf[2] * s * 0.08, k); }"); // нога повертається туди, куди несе тіло, і ловить його
rep("if (q.t >= q.T || this.state !== 'stand') {", "if (q.t >= q.T * (M.spin ? 0.84 : 1) || this.state !== 'stand') {");
rep("if (k < 0 && q.kind === 'round') {", "if (k < 0 && (q.kind === 'round' || M.spin)) {");
rep("if (k < 0) return; // дугою б'є й гомілка", "if (k < 0 || (M.spin && q.k === HEAD && k !== HEAD && u < M.hu - 0.04 && hyp(t.vel[0], t.vel[2]) < 0.6)) return; // дугою б'є й гомілка; ціль — голова, тож дотик до плеча на льоту ще не влучання, хіба що він сам іде геть");
// ---- коли б'ють: завершення серії, добити того, хто ледь стоїть, і з відстані
rep("['hook', 'cross', 'round']];", "['hook', 'cross', 'round'], ['jab', 'cross', 'spin'], ['hook', 'round', 'spin'], ['cross', 'slap', 'spin']];");
rep("k = l > 0.95 ? r < 0.6 ? 'round' : 'hay' :", "k = l > 0.95 ? r < 0.45 ? 'spin' : r < 0.75 ? 'round' : 'hay' :");
rep("k = r < 0.5 ? 'kick' : r < 0.8 ? 'round' : 'hay';", "k = r < 0.35 ? 'kick' : r < 0.6 ? 'spin' : r < 0.85 ? 'round' : 'hay';");
rep("round: 'боковий ногою',", "round: 'боковий ногою', spin: 'з вертухи',");
rep("    kick: ['swoosh', 0.85,", "    spin: ['swoosh', 0.68, 0.10, 1.35, [['kick', 1.1, 0.96], ['slap', 0.5, 0.75]], [['crack', 1, 0.76], ['kick', 0.95, 1.0]]],\n    kick: ['swoosh', 0.85,");
fs.writeFileSync('index.html', s);
