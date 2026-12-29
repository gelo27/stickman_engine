// node tests/climb.mjs [файл] [N] [фільтр] — перелізання: стінки, бар'єри, біг, вис на краю. TR=1 — трасування першого прогону
import { load } from './load.mjs'; const [f = 'index.html', N = 12, only = ''] = process.argv.slice(2), M = await load(f), DT = 1 / 120, hyp = Math.hypot;
const goal = { wall: (h, H) => h.com[1] > H + 0.75 && h.state === 'stand', bar: h => h.com[2] > 26.4 && h.state === 'stand', vaultRun: h => h.com[2] > 27 && h.state === 'stand' };
for (const T of M.TESTS.filter(t => t.g === 'Перелізання' && new RegExp(only).test(t.id))) {
  const R = [], kind = T.id.replace(/[\d.]+$/, ''), H = +(T.id.match(/[\d.]+$/) || [0])[0] / 100;
  for (let n = 1; n <= N; n++) {
    M.reseed(n * 7919 + 13); const w = new M.World(); M.buildLevel(w); const h = new M.Human(w, T.at[0] + (n % 5 - 2) * 0.1, T.at[2], (n % 7 - 3) * 0.1); w.humans.push(h); h.teleport(T.at[0] + (n % 5 - 2) * 0.1, T.at[1], T.at[2] - (n % 4) * 0.08, (n % 7 - 3) * 0.1); const r = { t: 0, tries: 0, fell: 0, sep: 0, pen: 0, err: 0, v: 0, why: '' }; let was = 0, t0 = 0;
    for (let i = 0; i < T.T * 120; i++) {
      const t = i * DT; T.f(h, t, i, { w }); M.updateLevel(w, DT); h.update(DT); w.step(DT); if (h.state === 'climb') { if (!was) { r.tries++; t0 ||= t; } const c = h.cl; if (process.env.TR == n && i % 10 === 0) console.log(t.toFixed(2), c.kind, 'u', c.u.toFixed(2) + '/' + c.K.at(-1).t.toFixed(2), 'таз', (h.b[0].p[2] - c.L.E[2]).toFixed(2), (h.b[0].p[1] - c.L.E[1]).toFixed(2), 'ціль', (c.q||[0,0]).slice(0,2).map(x=>x.toFixed(2)).join(), 'біч', (c.elat||0).toFixed(2), 'курс', (c.eyaw||0).toFixed(1), 'груди', Math.acos(h.upC[1]).toFixed(2), 'хват', c.grip.map(g => g ? (Math.hypot(...g.pi) / w.h).toFixed(0) : '-').join('/'), 'стопи', h.feet.map(f => { const s = h.sole(f); return (s[2] - c.L.E[2]).toFixed(2) + ',' + (s[1] - c.L.E[1]).toFixed(2); }).join(' '), 'e', (h.ext||0).toFixed(0), 'c', h.calm.toFixed(2), 'bad', c.bad.toFixed(2)); }
      if (was && h.state === 'fall') { r.why = h.why; } was = h.state === 'climb'; if (h.state === 'fall' && !r.f0) { r.fell++; r.f0 = 1; } if (h.state === 'stand') r.f0 = 0;
      for (const b of h.b) { const v = hyp(...b.v); if (!(v < 60)) r.nan = 1; r.v = Math.max(r.v, v); } if (!r.t && goal[kind](h, H)) r.t = t - t0;
    } R.push(r); T.end?.(h);
  }
  const ok = R.filter(r => r.t); console.log(T.id.padEnd(9), `дістався ${ok.length}/${N}, без падіння ${R.filter(r => r.t && !r.fell).length}, час ${(ok.reduce((a, r) => a + r.t, 0) / (ok.length || 1)).toFixed(2)} с, спроб ${(R.reduce((a, r) => a + r.tries, 0) / N).toFixed(1)}, vmax ${Math.max(...R.map(r => r.v)).toFixed(1)}${R.some(r => r.nan) ? ' NaN!' : ''}`, R.map((r, i) => r.why && r.why + "#" + (i + 1)).filter(Boolean).join(' '));
}
