// node tests/bench.mjs [file] [N] — статистика поведінки й стабільності по сценаріях
import { load } from './load.mjs';
const file = process.argv[2] || 'index.html', N = +(process.argv[3] || 24), only = process.argv[4];
const M = await load(file), DT = 1 / 120, hyp = Math.hypot;
const g = { nan: 0, sep: 0, vmax: 0, wmax: 0 };
const rot = (q, v) => { const [x, y, z, w] = q, tx = 2 * (y * v[2] - z * v[1]), ty = 2 * (z * v[0] - x * v[2]), tz = 2 * (x * v[1] - y * v[0]); return [v[0] + w * tx + y * tz - z * ty, v[1] + w * ty + z * tx - x * tz, v[2] + w * tz + x * ty - y * tx]; };
export function run(sc, seed) {
  M.reseed(seed * 7919 + 13); const w = new M.World(); M.buildLevel(w);
  const pos = sc.at || [0, 0, 0], h = new M.Human(w, pos[0], pos[2], seed * 1.7 % 6.28, { y: pos[1], lazy: 0.7 }); w.humans.push(h);
  const r = { fell: 0, up: 0, states: {}, subs: new Set(), steps: 0, sep: 0, v: 0, jit: 0, x0: 0, t: 0 }; const T = sc.T || 10, W = 1; let fallT = -1, jn = 0; const pw = h.b.map(() => [0, 0, 0]);
  for (let i = 0; i < (W + T) * 120; i++) {
    const t = i * DT - W; if (Math.abs(t) < DT / 2) { r.steps = h.steps; r.x0 = [h.com[0], h.com[2]]; }
    if (t > -DT / 2) sc.f(h, t, w, r, M, i - W * 120);
    if (M.updateLevel) M.updateLevel(w, DT); h.update(DT); M.waterForces(h, DT); w.step(DT);
    for (const j of h.j) { const a = rot(j.A.q, j.la), b = rot(j.B.q, j.lb), s = hyp(j.A.p[0] + a[0] - j.B.p[0] - b[0], j.A.p[1] + a[1] - j.B.p[1] - b[1], j.A.p[2] + a[2] - j.B.p[2] - b[2]); if (s > r.sep) r.sep = s; }
    let bad = false; for (const b of h.b) { const v = hyp(...b.v); if (!(v < 1e6)) bad = true; if (v > r.v) r.v = v; } if (bad) { g.nan++; r.nan = 1; break; }
    if (t > T - 1.5) { for (let k = 0; k < h.b.length; k++) { const b = h.b[k]; r.jit += hyp(b.w[0] - pw[k][0], b.w[1] - pw[k][1], b.w[2] - pw[k][2]); jn++; } } h.b.forEach((b, k) => { pw[k][0] = b.w[0]; pw[k][1] = b.w[1]; pw[k][2] = b.w[2]; });
    r.states[h.state] = (r.states[h.state] || 0) + DT; if (t > 0) r.subs.add(h.sub);
    if (t > 0 && h.state === 'fall' && !r.fell) { r.fell = 1; fallT = t; r.why = h.why; } if (r.fell && !r.up && h.state === 'stand') { r.up = 1; r.t = t - fallT; }
  }
  r.steps = h.steps - r.steps; r.end = h.state; r.jit /= jn || 1; r.px = h.com.map(x => +x.toFixed(1)); r.dist = r.x0 ? hyp(h.com[0] - r.x0[0], h.com[2] - r.x0[1]) : 0; return r;
}
const push = J => (h, t, w, r, M, i) => { if (i === 0) { const a = Math.random() * 6.28; for (const [b, k] of [[0, .35], [1, .15], [2, .5]]) h.b[b].impulse([Math.sin(a) * J * k, 0, Math.cos(a) * J * k]); } };
const shot = (part, J = 95, n = 1, gap = 14) => (h, t, w, r, M, i) => { if (i % gap === 0 && i / gap < n) { const a = r.a ??= Math.random() * 6.28, d = [Math.sin(a) * J, 0, Math.cos(a) * J], b = h.b[part]; h.hit(part, [b.p[0] - d[0] / J * .08 + (Math.random() - .5) * .1, b.p[1] + (Math.random() - .5) * .1, b.p[2] - d[2] / J * .08 + (Math.random() - .5) * .1], d); } };
export const SC = {
  idle: { f() { } }, walk: { f(h, t) { h.want = [Math.sin(t * .5) * 1.9, Math.cos(t * .5) * 1.9]; } }, run: { T: 6, at: [-14, 0, -11], f(h, t) { h.want = t < 4.5 ? [5.2, 0] : [0, 0]; } },
  push60: { f: push(60) }, push120: { f: push(120) }, push180: { f: push(180) }, push260: { f: push(260) }, push400: { f: push(400) },
  head: { f: shot(3) }, chest: { f: shot(2) }, gut: { f: shot(1) }, arm: { f: shot(4) }, thigh: { f: shot(8) }, shin: { f: shot(9) }, burst: { f: shot(2, 30, 10) }, burstBig: { f: shot(2, 60, 14) },
  stairs: { at: [4.6, 2.59, 2.6], T: 12, f(h, t, w, r, M, i) { if (i === 0) h.teleport(5.5, 2.6, 2.6, -1.57); if (i === 60) for (const b of [0, 1, 2]) h.b[b].impulse([-110, 0, 0]); } },
  drop: { T: 12, f(h, t, w, r, M, i) { if (i === 0) h.teleport(0, 7, 2, 0); } },
  truck: { T: 14, f(h, t, w, r, M, i) { if (i === 0) { r.tr = new M.Vehicle(w, 'pickup'); r.tr.put(-14, -12, 0.95, 5); r.tr.ram(h); } r.tr.update(DT); } },
  ball: { f(h, t, w, r, M, i) { if (i === 0) M.makeBall(w, [h.com[0] + 5, 1.5, h.com[2]], [-13, 1, 0], .2, 6.5); } },
};
const extra = await import('./scenes.mjs').catch(() => null); if (extra) Object.assign(SC, extra.default({ push, shot, DT }));
for (const T of M.TESTS || []) SC['T:' + T.id] = { lvl: 1, T: T.T, f(h, t, w, r, _, i) { if (i === 0) { h.teleport(...T.at); if (T.ride) { const b = M.LEVEL[T.ride]; h.teleport(b.p[0], T.at[1], b.p[2], 0); } r.c = { w }; r.c.veh = {}; for (const k in M.VEH) r.c.veh[k] = new M.Vehicle(w, k); r.t0 = [h.com[0], h.com[1], h.com[2]]; } for (const k in r.c.veh) r.c.veh[k].update(DT); T.f(h, t, i, r.c); } };
if (process.argv[1]?.endsWith('bench.mjs')) {
  console.log('сценарій     впав%  встав%  час   кроків  зсув  розрив(мм) vmax  тремт   кінець');
  for (const [k, sc] of Object.entries(SC)) { if (only && !new RegExp(only).test(k)) continue; if (sc.need && !M[sc.need]) continue;
    const R = []; for (let s = 1; s <= N; s++) R.push(run(sc, s)); const av = f => R.reduce((a, r) => a + f(r), 0) / N, F = R.filter(r => r.fell), U = F.filter(r => r.up), e = {}; R.forEach(r => e[r.end] = (e[r.end] || 0) + 1); const wy = {}; F.forEach(r => wy[r.why] = (wy[r.why] || 0) + 1); const st = {}; R.forEach(r => { for (const q in r.states) st[q] = (st[q] || 0) + r.states[q] / N; });
    console.log(k.padEnd(12), (100 * F.length / N).toFixed(0).padStart(4), F.length ? (100 * U.length / F.length).toFixed(0).padStart(7) : '      -', (U.length ? U.reduce((a, r) => a + r.t, 0) / U.length : 0).toFixed(1).padStart(6), av(r => r.steps).toFixed(1).padStart(7), av(r => r.dist).toFixed(2).padStart(6), (1000 * Math.max(...R.map(r => r.sep))).toFixed(0).padStart(8), Math.max(...R.map(r => r.v)).toFixed(0).padStart(6), av(r => r.jit).toFixed(3).padStart(7), ' ', JSON.stringify(e), JSON.stringify(wy), Object.entries(st).map(([a, b]) => a + ':' + b.toFixed(1)).join(' ')); if (sc.report) console.log('    ', sc.report(R)); if (process.env.POS) console.log('    ', R.map(r => r.px.join()).join(' | ')); if (process.env.SUBS) console.log('    ', [...new Set(R.flatMap(r => [...r.subs]))].join(', ')); }
  console.log('NaN/вибухів:', g.nan);
}
