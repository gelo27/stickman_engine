// Менше роботи на тік без зміни результату: пари сплячих предметів не перебираються, статика біля людини шукається у готовому списку навколо неї
export default rep => {
rep("      h.bounds(); const lo = h.lo, hi = h.hi, N = h.near; let n = 0;\n      for (let k = 0; k < ST.length; k++) { const w = ST[k];", `      h.bounds(); const lo = h.lo, hi = h.hi, N = h.near; let n = 0; const C = h.cand || (h.cand = []), Z = h.cz || (h.cz = [9, 9, 9, -9, -9, -9]);
      if (h.cs !== ST.length || lo[0] < Z[0] || lo[1] < Z[1] || lo[2] < Z[2] || hi[0] > Z[3] || hi[1] > Z[4] || hi[2] > Z[5]) { h.cs = ST.length; C.length = 0; for (let i = 0; i < 3; i++) { Z[i] = lo[i] - 1.2; Z[i + 3] = hi[i] + 1.2; } for (let k = 0; k < ST.length; k++) { const w = ST[k]; if (w.lo[0] < Z[3] + 0.31 && w.hi[0] > Z[0] - 0.31 && w.lo[1] < Z[4] + 0.31 && w.hi[1] > Z[1] - 0.31 && w.lo[2] < Z[5] + 0.31 && w.hi[2] > Z[2] - 0.31) C.push(w); } }
      for (let k = 0; k < C.length; k++) { const w = C[k];`);
rep("    for (let i = 0; i < P.length; i++) for (let j = i + 1; j < P.length; j++) {\n      const a = P[i], b = P[j];", `    const LV = this.live || (this.live = []); let ln = 0, l0 = 0; for (let i = 0; i < P.length; i++) { const a = P[i]; if (!a.asleep && (a.im || a.moving)) LV[ln++] = i; } // ті, що рухаються
    for (let i = 0; i < P.length; i++) { while (l0 < ln && LV[l0] <= i) l0++; const a = P[i], full = !a.asleep && (a.im || a.moving); for (let u = full ? i + 1 : l0; u < (full ? P.length : ln); u++) {
      const b = P[full ? u : LV[u]];`);
rep("{ a.wake(); b.wake(); } }\n    }\n    for (let i = 0; i < H.length; i++) {", "{ a.wake(); b.wake(); } }\n    } }\n    for (let i = 0; i < H.length; i++) {");
};
