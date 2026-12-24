// Дешевші зіткнення, промені й пошук опори — без зміни результату (tests/same.mjs: положення всіх тіл збігаються біт у біт).
// Раніше 95% перевірок були «кожен рухомий предмет проти кожної стіни полігона»; тепер перебираються лише сусіди.
export default (rep, all) => {
// предмети проти статики: готовий список сусідніх стін, доки предмет не від'їде
rep("const m = 0.02 + len(b.v) * dt * 1.2, h = b.human, L = h ? h.near : this.statics, n = h ? h.nn : L.length;", "const m = 0.02 + len(b.v) * dt * 1.2, h = b.human, L = h ? h.near : this.nearOf(b, m), n = h ? h.nn : L.length;");
rep("  collide(dt) {\n", `  nearOf(b, m) { // стіни, до яких предмет може дістати, доки не вийде за межі зони Z
    const S = b.shapes, Z = b.cz || (b.cz = new Float64Array(6).fill(9)); let a = 1e9, c = 1e9, e = 1e9, A = -1e9, C = -1e9, E = -1e9; for (let k = 0; k < S.length; k++) { const l = S[k].lo, h = S[k].hi; if (l[0] < a) a = l[0]; if (l[1] < c) c = l[1]; if (l[2] < e) e = l[2]; if (h[0] > A) A = h[0]; if (h[1] > C) C = h[1]; if (h[2] > E) E = h[2]; }
    const L = b.cand || (b.cand = []), T = this.statics; if (b.cs === T.length && a - m >= Z[0] && c - m >= Z[1] && e - m >= Z[2] && A + m <= Z[3] && C + m <= Z[4] && E + m <= Z[5]) return L;
    b.cs = T.length; L.length = 0; const g = 0.5 + m; Z[0] = a - g; Z[1] = c - g; Z[2] = e - g; Z[3] = A + g; Z[4] = C + g; Z[5] = E + g; const F = this.flat(); for (let k = 0, o = 0; k < T.length; k++, o += 6) if (F[o] <= Z[3] && F[o + 3] >= Z[0] && F[o + 1] <= Z[4] && F[o + 4] >= Z[1] && F[o + 2] <= Z[5] && F[o + 5] >= Z[2]) L.push(T[k]); return L;
  }
  flat() { // межі всіх стін одним масивом: стіни не рухаються
    const T = this.statics; if (this.flN === T.length) return this.flA; this.flN = T.length; const F = this.flA = new Float64Array(T.length * 6); for (let k = 0, o = 0; k < T.length; k++, o += 6) for (let i = 0; i < 3; i++) { F[o + i] = T[k].lo[i]; F[o + i + 3] = T[k].hi[i]; } return F;
  }
  flN = -1; flA = null; pa = new Float64Array(0); ha = new Float64Array(0); wf = new Float64Array(0); hs = new Int32Array(0); hk = -1; rn = [0.1, 0.1, 0.1];
  boxes(S, F, o, r, all) { // межі тіла з полем r
    let a = 1e9, c = 1e9, e = 1e9, A = -1e9, C = -1e9, E = -1e9; for (let k = 0; k < S.length; k++) { if (!all && S[k].foot) continue; const l = S[k].lo, h = S[k].hi; if (l[0] < a) a = l[0]; if (l[1] < c) c = l[1]; if (l[2] < e) e = l[2]; if (h[0] > A) A = h[0]; if (h[1] > C) C = h[1]; if (h[2] > E) E = h[2]; }
    F[o] = a - r; F[o + 1] = c - r; F[o + 2] = e - r; F[o + 3] = A + r; F[o + 4] = C + r; F[o + 5] = E + r;
  }
  collide(dt) {
`);
// предмет проти предмета
rep("    for (let i = 0; i < P.length; i++) { while (l0 < ln", "    if (this.pa.length < P.length * 6) this.pa = new Float64Array(P.length * 6 + 60); const PA = this.pa; for (let i = 0; i < P.length; i++) this.boxes(P[i].shapes, PA, i * 6, 0.0101 + len(P[i].v) * dt * 1.2, true);\n    for (let i = 0; i < P.length; i++) { while (l0 < ln");
rep("      const b = P[full ? u : LV[u]];", "      const j = full ? u : LV[u], x = i * 6, y = j * 6; if (PA[x] > PA[y + 3] || PA[y] > PA[x + 3] || PA[x + 2] > PA[y + 5] || PA[y + 2] > PA[x + 5] || PA[x + 1] > PA[y + 4] || PA[y + 1] > PA[x + 4]) continue; const b = P[j];");
// предмет проти людини: спершу межі цілого предмета
rep("      for (let q = 0; q < P.length; q++) { const p = P[q], PS = p.shapes; if (p.tag === 'rope'", "      for (let q = 0; q < P.length; q++) { const y = q * 6; if (PA[y] - 0.35 > hi[0] || lo[0] - 0.35 > PA[y + 3] || PA[y + 2] - 0.35 > hi[2] || lo[2] - 0.35 > PA[y + 5] || PA[y + 1] - 0.35 > hi[1] || lo[1] - 0.35 > PA[y + 4]) continue; const p = P[q], PS = p.shapes; if (p.tag === 'rope'");
// людина проти людини: частини тіла, що далеко одна від одної, відсіюються одним порівнянням
rep("        for (let u = 0; u < NB; u++) { const a = h.b[u]; for (let x = 0; x < NB; x++) { const b = g.b[x], m =", "        if (this.ha.length < H.length * 72) { this.ha = new Float64Array(H.length * 72 + 288); this.hs = new Int32Array(H.length + 4); } const HA = this.ha, HS = this.hs; if (this.hk !== (this.hk = this.time)) HS.fill(0); for (const t of [i, j]) if (!HS[t]) { HS[t] = 1; const B = H[t].b; for (let u = 0; u < NB; u++) this.boxes(B[u].shapes, HA, (t * NB + u) * 6, 0.0101 + len(B[u].v) * dt, false); }\n        for (let u = 0; u < NB; u++) { const a = h.b[u], X = (i * NB + u) * 6; for (let x = 0; x < NB; x++) { const Y = (j * NB + x) * 6; if (HA[X] > HA[Y + 3] || HA[Y] > HA[X + 3] || HA[X + 2] > HA[Y + 5] || HA[Y + 2] > HA[X + 5] || HA[X + 1] > HA[Y + 4] || HA[Y + 1] > HA[X + 4]) continue; const b = g.b[x], m =");
// промінь і опора під ногами: без вкладених функцій (сміття) і з плоскими межами стін
all(src => {
  const i = src.indexOf("  ray(o, d, max, opt = {}) {"), j = src.indexOf("  // висота опори під точкою", i), g = src.indexOf("  groundAt(x, z, y, out) {", j), e = src.indexOf("    return out;\n  }\n", g); if (i < 0 || j < 0 || g < 0 || e < 0) throw new Error('cheap: ray');
  return src.slice(0, i) + `  miss(ax, ay, az, bx, by, bz, o, d, m) { // промінь точно минає ці межі
    let t0 = 0, t1 = m, q = d[0], a, b, x; if (q < 1e-9 && q > -1e-9) { if (o[0] < ax || o[0] > bx) return true; } else { a = (ax - o[0]) / q; b = (bx - o[0]) / q; if (a > b) { x = a; a = b; b = x; } if (a > t0) t0 = a; if (b < t1) t1 = b; if (t0 > t1) return true; }
    q = d[1]; if (q < 1e-9 && q > -1e-9) { if (o[1] < ay || o[1] > by) return true; } else { a = (ay - o[1]) / q; b = (by - o[1]) / q; if (a > b) { x = a; a = b; b = x; } if (a > t0) t0 = a; if (b < t1) t1 = b; if (t0 > t1) return true; }
    q = d[2]; if (q < 1e-9 && q > -1e-9) { if (o[2] < az || o[2] > bz) return true; } else { a = (az - o[2]) / q; b = (bz - o[2]) / q; if (a > b) { x = a; a = b; b = x; } if (a > t0) t0 = a; if (b < t1) t1 = b; if (t0 > t1) return true; } return false;
  }
  rayB(s, o, d, max) { // як rayBox, але без сміття: повертає відстань або -1, а нормаль — у this.rn
    const l = qirot(s.q, sub(o, s.a)), e = qirot(s.q, d), h = s.h; let t0 = 0, t1 = max, ax = -1, sg = 1;
    for (let i = 0; i < 3; i++) {
      if (Math.abs(e[i]) < 1e-9) { if (Math.abs(l[i]) > h[i]) return -1; continue; }
      let a = (-h[i] - l[i]) / e[i], b = (h[i] - l[i]) / e[i], g = -1; if (a > b) { const x = a; a = b; b = x; g = 1; }
      if (a > t0) { t0 = a; ax = i; sg = g; } if (b < t1) t1 = b; if (t0 > t1) return -1;
    }
    if (ax < 0) return -1; const n = V(0, 0, 0); n[ax] = sg; set3(this.rn, qrot(s.q, n)); return t0;
  }
  rayS(s, o, d, T) { // одна форма: нова найближча відстань або -1
    const L = s.lo, H = s.hi; if (this.miss(L[0], L[1], L[2], H[0], H[1], H[2], o, d, T)) return -1; if (s.type === BOX) return this.rayB(s, o, d, T);
    // капсула/сфера: найближча точка між променем і віссю
    const a = s.a, b = s.type === CAP ? s.b : s.a, u = sub(b, a), w = sub(o, a), B = dot(d, u), C = dot(u, u), D = dot(d, w), E = dot(u, w), den = C - B * B;
    const tc = C < 1e-9 ? 0 : den > 1e-9 ? clamp((E - B * D) / den, 0, 1) : 0, c = mad(a, u, tc), m = sub(o, c), bb = dot(m, d), disc = bb * bb - dot(m, m) + s.r * s.r;
    if (disc < 0) return -1; const t = -bb - Math.sqrt(disc); if (t > 0 && t < T) { set3(this.rn, norm(sub(mad(o, d, t), c))); return t; } return -1;
  }
  ray(o_, d_, max, opt = NOPT) { // d одиничний; повертає найближче влучання
    const o = this.ro, d = this.rd; set3(o, o_); set3(d, d_); let T = max, bs = null, t = -1; const N = this.bn;
    if (!opt.noStatic) { const F = this.flat(), S = this.statics, ex = o[0] + d[0] * max, ey = o[1] + d[1] * max, ez = o[2] + d[2] * max, x0 = Math.min(o[0], ex) - 1e-6, x1 = Math.max(o[0], ex) + 1e-6, y0 = Math.min(o[1], ey) - 1e-6, y1 = Math.max(o[1], ey) + 1e-6, z0 = Math.min(o[2], ez) - 1e-6, z1 = Math.max(o[2], ez) + 1e-6;
      for (let k = 0, i = 0; k < S.length; k++, i += 6) { if (F[i] > x1 || F[i + 3] < x0 || F[i + 2] > z1 || F[i + 5] < z0 || F[i + 1] > y1 || F[i + 4] < y0) continue; t = this.rayS(S[k], o, d, T); if (t >= 0) { T = t; bs = S[k]; set3(N, this.rn); } } }
    if (!opt.staticOnly) { const P = this.props; for (let i = 0; i < P.length; i++) { const S = P[i].shapes; for (let k = 0; k < S.length; k++) { t = this.rayS(S[k], o, d, T); if (t >= 0) { T = t; bs = S[k]; set3(N, this.rn); } } }
      if (!opt.noHuman) for (let q = 0; q < 2; q++) { const H = q ? this.far : this.humans; if (H) for (let i = 0; i < H.length; i++) { const h = H[i]; if (h === opt.skip) continue; if (q) { const c = h.com, x = c[0] - o[0], y = c[1] - 0.1 - o[1], z = c[2] - o[2], t = x * d[0] + y * d[1] + z * d[2]; if (t < -1.1 || t > T + 1.1 || x * x + y * y + z * z - t * t > 1.3) continue; h.shapesNow(); }
        for (let u = 0; u < h.b.length; u++) { const S = h.b[u].shapes; for (let k = 0; k < S.length; k++) { t = this.rayS(S[k], o, d, T); if (t >= 0) { T = t; bs = S[k]; set3(N, this.rn); } } } } } }
    return bs ? { t: T, n: N.slice(), s: bs, body: bs.body, p: mad(o, d, T).slice() } : null;
  }
  ro = [0.1, 0.1, 0.1]; rd = [0.1, 0.1, 0.1]; bn = [0.1, 0.1, 0.1]; go = [0.1, 0.1, 0.1]; gd = [0.1, 0.1, 0.1]; wn = 0;
  static pack(L) { const F = new Float64Array(L.length * 6); for (let k = 0, o = 0; k < L.length; k++, o += 6) { const l = L[k].lo, h = L[k].hi; F[o] = l[0]; F[o + 1] = h[0]; F[o + 2] = l[2]; F[o + 3] = h[2]; F[o + 4] = l[1]; F[o + 5] = h[1]; } L.F = F; return L; }
  under(L, F, n, x, z, y, out) { // найвища поверхня під точкою серед n боксів
    for (let k = 0, i = 0; k < n; k++, i += 6) { if (F[i] > x || F[i + 1] < x || F[i + 2] > z || F[i + 3] < z || F[i + 4] > y || F[i + 5] < out.y - 0.01) continue; const s = L[k]; if (!s.walk || s.type !== BOX) continue; const t = this.rayB(s, this.go, this.gd, 60); if (t >= 0 && this.rn[1] > 0.6 && y - t > out.y) { out.y = y - t; out.body = s.body; out.mu = s.mu; set3(out.n, this.rn); } }
  }
` + src.slice(j, g) + `  groundAt(x, z, y, out) {
    out.y = -50; out.body = this.ground; out.n[0] = 0; out.n[1] = 1; out.n[2] = 0; const o = this.go, d = this.gd; o[0] = x; o[1] = y; o[2] = z; d[0] = 0; d[1] = -1; d[2] = 0;
    if (this.gridN !== this.statics.length) { // клітинки 4×4 м: під ногами шукаємо лише серед найближчих боксів
      this.gridN = this.statics.length; const G = this.grid = new Map(); this.gridBig = []; for (const s of this.statics) { const a = Math.floor(s.lo[0] / 4), b = Math.floor(s.hi[0] / 4), c = Math.floor(s.lo[2] / 4), e = Math.floor(s.hi[2] / 4); if ((b - a + 1) * (e - c + 1) > 60) { this.gridBig.push(s); continue; } for (let i = a; i <= b; i++) for (let k = c; k <= e; k++) { const q = i * 4096 + k, L = G.get(q); L ? L.push(s) : G.set(q, [s]); } } World.pack(this.gridBig); for (const L of G.values()) World.pack(L);
    }
    this.under(this.gridBig, this.gridBig.F, this.gridBig.length, x, z, y, out); const cell = this.grid.get(Math.floor(x / 4) * 4096 + Math.floor(z / 4)); if (cell) this.under(cell, cell.F, cell.length, x, z, y, out);
    const W = this.stepOn; if (this.stepT !== this.time || this.stepN !== this.props.length) { this.stepT = this.time; this.stepN = this.props.length; W.length = 0; for (const b of this.props) for (const s of b.shapes) if (s.type === BOX) W.push(s); if (this.wf.length < W.length * 6) this.wf = new Float64Array(W.length * 6 + 60); const F = this.wf; for (let k = 0, o = 0; k < W.length; k++, o += 6) { const l = W[k].lo, h = W[k].hi; F[o] = l[0]; F[o + 1] = h[0]; F[o + 2] = l[2]; F[o + 3] = h[2]; F[o + 4] = l[1]; F[o + 5] = h[1]; } } this.under(W, this.wf, W.length, x, z, y, out);
` + src.slice(e);
});
rep("class World {\n", "const NOPT = {};\nclass World {\n");
// рука шукає опору: лише те, до чого справді дотягнутися (0,72 м від плеча), а не всі стіни полігона
rep("    const box = (s, st) => { if (len(sub(s.a, sh)) > 1.2 + hyp(...s.h)) return;", "    const X = sh[0], Y = sh[1], Z = sh[2], far = s => { const l = s.lo, h = s.hi; return l[0] > X + 0.73 || h[0] < X - 0.73 || l[2] > Z + 0.73 || h[2] < Z - 0.73 || l[1] > Y + 0.73 || h[1] < Y - 0.73; }, box = (s, st) => { if (len(sub(s.a, sh)) > 1.2 + hyp(s.h[0], s.h[1], s.h[2])) return;");
rep("    for (const s of w.statics) box(s, true);\n    for (const b of w.props) for (const s of b.shapes) if (s.type === BOX)", "    { const F = w.flat(), S = w.statics; for (let k = 0, i = 0; k < S.length; k++, i += 6) if (F[i] <= X + 0.73 && F[i + 3] >= X - 0.73 && F[i + 2] <= Z + 0.73 && F[i + 5] >= Z - 0.73 && F[i + 1] <= Y + 0.73 && F[i + 4] >= Y - 0.73) box(S[k], true); }\n    for (const b of w.props) for (const s of b.shapes) if (far(s)) continue; else if (s.type === BOX)");
rep("    for (const h of w.humans) if (h !== this) for (const i of [CHEST, ABD, 4, 6, 5, 7]) {", "    for (const h of w.humans) if (h !== this && Math.abs(h.com[0] - X) < 2.8 && Math.abs(h.com[2] - Z) < 2.8) for (const i of HOLDS) {");
rep("const NOPT = {};\n", "const NOPT = {}, HOLDS = [2, 1, 4, 6, 5, 7]; // груди, живіт, руки\n");
};
