// Спільна висота землі: клітинка 1×1 м пам'ятає, які бокси взагалі можуть бути під ногами, і всі, хто там стоїть, користуються тим самим списком. Відповідь та сама до останнього біта (tests/ground.mjs), лише без зайвих перевірок.
// І промінь, що шукає людей, спершу дивиться на габарит людини, а вже потім на її 14 форм
import fs from 'node:fs';
let s = fs.readFileSync('index.html', 'utf8'); const rep = (a, b) => { const n = s.split(a).length - 1; if (n !== 1) throw new Error('ground: ' + n + ' збігів: ' + a.slice(0, 90)); s = s.replace(a, () => b); };
rep("const t = this.rayB(s, this.go, this.gd, 60); if (t >= 0 && this.rn[1] > 0.6 && y - t > out.y)", "if (s.lev) { const t = y - s.a[1] - s.h[1]; if (t >= 0 && t <= 60 && y - t > out.y) { const n = out.n; out.y = y - t; out.body = s.body; out.mu = s.mu; n[0] = n[2] = 0; n[1] = 1; } continue; } const t = this.rayB(s, this.go, this.gd, 60); if (t >= 0 && this.rn[1] > 0.6 && y - t > out.y)");
rep("World.pack(this.gridBig); for (const L of G.values()) World.pack(L);\n    }", "World.pack(this.gridBig); this.fine.clear(); for (const w of this.statics) { const q = w.q; w.lev = w.type === BOX && q[0] === 0 && q[1] === 0 && q[2] === 0; } /* рівний і не повернутий: верх відомий без променя */\n    }");
{ const a = "const cell = this.grid.get(Math.floor(x / 4) * 4096 + Math.floor(z / 4)); if (cell)", i = s.indexOf(a), e = "this.under(W, this.wf, W.length, x, z, y, out);\n    return out;\n  }\n", j = s.indexOf(e, i); if (i < 0 || j < 0) throw new Error('ground: клітинка');
  s = s.slice(0, i) + `if (this.stepT !== this.time || this.stepN !== this.props.length || this.stepP !== PLACED) this.steps();
    const cx = Math.floor(x), cz = Math.floor(z), key = cx * 4096 + cz; let c = this.fine.get(key); if (!c) this.fine.set(key, c = this.cellAt(cx, cz)); if (c.L.length) this.under(c.L, c.L.F, c.L.length, x, z, y, out);
    if (c.v !== this.stillV) { c.v = this.stillV; const P = c.P, Q = this.stepOn, F = this.wf, Z = this.wz; P.length = 0; for (let k = 0, o = 0; k < Q.length; k++, o += 6) if (Z[k] && F[o] <= cx + 1 && F[o + 1] >= cx && F[o + 2] <= cz + 1 && F[o + 3] >= cz) P.push(Q[k]); World.pack(P); }
    if (c.P.length) this.under(c.P, c.P.F, c.P.length, x, z, y, out); if (this.liveOn.length) this.under(this.liveOn, this.lf, this.liveOn.length, x, z, y, out);
    return out;
  }
  static list() { const a = [null]; a.length = 0; return a; } // одразу масив об'єктів
  fine = new Map(); liveOn = World.list(); lf = new Float64Array(0); li = new Int32Array(0); wz = new Uint8Array(0); stillV = 0; stepP = -1;
  cellAt(x, z) { const L = World.list(), q = this.grid.get(Math.floor(x / 4) * 4096 + Math.floor(z / 4)); if (q) for (const w of q) if (w.lo[0] <= x + 1 && w.hi[0] >= x && w.lo[2] <= z + 1 && w.hi[2] >= z) L.push(w); World.pack(L); return { L, P: World.list(), v: -1 }; }
  steps() { // бокси речей, на які можна стати: ті, що сплять, лежать у клітинках, а щотіку оновлюються лише рухомі
    const W = this.stepOn, all = this.stepN !== this.props.length || this.stepP !== PLACED; this.stepT = this.time; this.stepN = this.props.length; this.stepP = PLACED;
    if (all) { W.length = 0; for (const b of this.props) for (const q of b.shapes) if (q.type === BOX) W.push(q); if (this.wf.length < W.length * 6) { this.wf = new Float64Array(W.length * 6 + 60); this.lf = new Float64Array(W.length * 6 + 60); this.wz = new Uint8Array(W.length + 10); } this.stillV++; }
    const F = this.wf, G = this.lf, Z = this.wz, V = this.liveOn; let n = 0; for (let k = 0, o = 0; k < W.length; k++, o += 6) { const q = W[k], z = q.body.asleep ? 1 : 0, was = Z[k]; if (z && was && !all) continue; const l = q.lo, h = q.hi; F[o] = l[0]; F[o + 1] = h[0]; F[o + 2] = l[2]; F[o + 3] = h[2]; F[o + 4] = l[1]; F[o + 5] = h[1]; if (z !== was) { Z[k] = z; this.stillV++; } if (!z) { const e = n * 6; for (let i = 0; i < 6; i++) G[e + i] = F[o + i]; V[n++] = q; } } V.length = n;
  }
` + s.slice(j + e.length); }
rep("class World {\n", "let PLACED = 0; // скільки разів щось переставили\nclass World {\n");
rep("  place(p, q) { ", "  place(p, q) { if (this.human === null) PLACED++; else this.human.bd = true; ");
rep("  bounds() {\n", "  bounds() {\n    this.bd = false;\n"); rep("this.nap = 0; this.napQ = this.napA = 0.1;", "this.bd = true; this.nap = 0; this.napQ = this.napA = 0.1;");
rep("h.shapesNow(); }\n        for (let u = 0; u < h.b.length; u++)", "h.shapesNow(); } else { if (h.bd) h.bounds(); const L = h.lo, U = h.hi; if (this.miss(L[0], L[1], L[2], U[0], U[1], U[2], o, d, T)) continue; }\n        for (let u = 0; u < h.b.length; u++)");
fs.writeFileSync('index.html', s);
