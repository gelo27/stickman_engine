// node tests/hang.mjs [файл] [N] [фільтр] — висіння: турнік, мотузка, драбина. TR=n — трасування прогону n
import { load } from './load.mjs'; const [f = 'index.html', N = 8, only = ''] = process.argv.slice(2), M = await load(f), DT = 1 / 120, hyp = Math.hypot;
for (const T of M.TESTS.filter(t => t.g === 'Висіння' && new RegExp(only).test(t.id))) {
  const R = [];
  for (let n = 1; n <= N; n++) {
    M.reseed(n * 7919 + 13); const w = new M.World(); M.buildLevel(w); const h = new M.Human(w, 0, 0, 0); w.humans.push(h); h.teleport(T.at[0] + (n % 5 - 2) * 0.05, T.at[1], T.at[2] - (n % 4) * 0.04, T.at[3] + (n % 7 - 3) * 0.05);
    const r = { hang: 0, max: 0, falls: 0, v: 0, one: 0, why: [], end: '', stretch: 0, x: 0, amp: 0, trav: 0 }; let was = '', x0 = null;
    for (let i = 0; i < T.T * 120; i++) {
      const t = i * DT; T.f(h, t, i, { w }); M.updateLevel(w, DT); h.update(DT); w.step(DT); const c = h.hg;
      if (c && c.got) { r.hang += DT; r.max = Math.max(r.max, h.com[1]); r.tl = Math.max(r.tl || 0, Math.acos(h.upC[1])); const a = c.j[0], b = c.j[1]; if (!a !== !b && c.mv < 0) r.one += DT; for (const j of c.j) if (j) { const d = hyp(...['0', '1', '2'].map(k => 0)); } x0 ??= h.com[0]; r.trav = Math.max(r.trav, Math.abs(h.com[0] - x0)); r.amp = Math.max(r.amp, Math.abs(h.com[2] - (c.G.a ? c.G.a[2] : T.at[2]))); }
      if (h.state !== was) { if (h.state === 'fall') { r.falls++; r.why.push(h.why + '@' + t.toFixed(1)); } was = h.state; }
      for (const b of h.b) { const v = hyp(...b.v); if (!(v < 60)) r.nan = 1; r.v = Math.max(r.v, v); }
      if (process.env.TR == n && i % (+process.env.EV || 12) === 0 && (c || process.env.ALL)) console.log(t.toFixed(2), h.sub, 'com', h.com.map(x => x.toFixed(2)).join(), 'v', h.vel.map(x => x.toFixed(1)).join(), c ? ['s ' + c.s.map(x => x.toFixed(2)).join(), 'mv', c.mv, 'сила', c.j.map(j => j ? (hyp(...j.pi) / w.h).toFixed(0) : '-').join('/'), 'віддаль', [0, 1, 2, 3].map(k => { const p = h.gripPt(c.G, c.s[k], c.l[k]).p, q = k < 2 ? h.hand(k) : h.tip(h.b[9 + (k - 2) * 2], 0.03); return hyp(p[0] - q[0], p[1] - q[1], p[2] - q[2]).toFixed(2); }).join('/'), 'сил', c.sta.toFixed(2), 'груди', Math.acos(h.upC[1]).toFixed(2), 'e', (h.ext || 0).toFixed(0)].join(' ') : '');
    } r.end = h.state; R.push(r); T.end?.(h);
  }
  const av = k => (R.reduce((a, r) => a + r[k], 0) / N).toFixed(2); console.log(T.id.padEnd(11), `нахил ${av('tl')} вис ${av('hang')} с, найвище ${av('max')}, на одній ${av('one')} с, падінь ${av('falls')}, зсув ${av('trav')}, розмах ${av('amp')}, vmax ${Math.max(...R.map(r => r.v)).toFixed(1)}${R.some(r => r.nan) ? ' NaN!' : ''}`, 'кінець', R.map(r => r.end[0]).join(''), R.map((r, i) => r.why.length ? '#' + (i + 1) + ':' + r.why.join(',') : '').filter(Boolean).slice(0, 5).join(' '));
}
