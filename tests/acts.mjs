// node tests/acts.mjs [файл] [N] [фільтр] — нові дії та площадки. TR=n — трасування прогону n, EV — крок, WHO — кого
import { load } from './load.mjs'; const [f = 'index.html', N = 8, only = ''] = process.argv.slice(2), M = await load(f), DT = 1 / 120, hyp = Math.hypot;
const rot = (q, v) => { const [x, y, z, s] = q, a = 2 * (y * v[2] - z * v[1]), b = 2 * (z * v[0] - x * v[2]), c = 2 * (x * v[1] - y * v[0]); return [v[0] + s * a + y * c - z * b, v[1] + s * b + z * a - x * c, v[2] + s * c + x * b - y * a]; };
for (const T of M.TESTS.filter(t => ['Люди й пікап', 'Руки зайняті', 'Пастки', 'Бійка'].includes(t.g) && new RegExp(only).test(t.id))) {
  const R = [];
  for (let n = 1; n <= N; n++) {
    M.reseed(n * 7919 + 13); const w = new M.World(); M.buildLevel(w); const truck = new M.Truck(w), H = [T.at, ...(T.with || [])].map(a => { const h = new M.Human(w, a[0], a[2], a[3]); w.humans.push(h); h.teleport(a[0] + (n % 5 - 2) * 0.03, a[1], a[2] - (n % 3) * 0.03, a[3] + (n % 7 - 3) * 0.04); return h; }), h = H[0], c = { w, truck, o: H.slice(1) };
    if (!T.with && T.id !== 'tow') { truck.cap = 0; }
    const r = { falls: 0, of: 0, v: 0, sep: 0, hold: 0, swim: 0, subs: [], x: 0, ms: 0, jit: 0, fired: 0, hits: 0, up: 0 }; const was = H.map(() => 'stand'); let sub = '', x0 = h.com.slice(), pw = null; const t0 = performance.now();
    for (let i = 0; i < T.T * 120; i++) {
      const t = i * DT; T.f(h, t, i, c); M.updateLevel(w, DT); truck.update(DT); for (const o of H) { o.update(DT); if (M.waterForces(o, DT) > 2.4) r.help = (r.help || 0) + DT; } M.waterProps(w, DT); w.step(DT);
      H.forEach((o, k) => { if (o.state !== was[k]) { if (o.state === 'fall') { k ? r.of++ : r.falls++; if (!k) r.subs.push('!' + o.why + '@' + t.toFixed(1)); } was[k] = o.state; } for (const b of o.b) { const v = hyp(...b.v); if (!(v < 60)) r.nan = 1; r.v = Math.max(r.v, v); } if (o.com[1] < -0.3 && o.com[2] > -16.5) r.under = 1; for (const j of o.j) { const a = rot(j.A.q, j.la), b = rot(j.B.q, j.lb), s = hyp(j.A.p[0] + a[0] - j.B.p[0] - b[0], j.A.p[1] + a[1] - j.B.p[1] - b[1], j.A.p[2] + a[2] - j.B.p[2] - b[2]); if (s > r.sep) r.sep = s; } });
      if (h.holding || h.carry) r.hold += DT; if (h.state === 'swim') r.swim += DT; if (H.some(o => o.saving)) r.sv = (r.sv || 0) + DT; const cw = h.b[2].w; if (pw) r.jit += hyp(cw[0] - pw[0], cw[1] - pw[1], cw[2] - pw[2]); pw = cw.slice();
      const s = h.state + ':' + h.sub; if (s !== sub) { sub = s; r.subs.push(t.toFixed(1) + ' ' + h.sub); }
      const q = H[+(process.env.WHO || 0)]; if (process.env.TR == n && i % (+process.env.EV || 24) === 0) console.log(t.toFixed(2), q.state, q.sub, 'com', q.com.map(x => x.toFixed(2)).join(), 'v', q.vel.map(x => x.toFixed(1)).join(), 'calm', q.calm.toFixed(2), 'нахил', Math.acos(q.upC[1]).toFixed(2), 'xp', (q.xp || 0).toFixed(2), 'xd', (q.xd || 0).toFixed(2), 'Ls', (q.Ls || [0, 0]).map(x => x.toFixed(2)).join(), 'hold', q.hold.map(j => j ? (j.A.tag || 'h') : '-').join(), 'want', q.want.map(x => x.toFixed(1)).join(), q.carry ? 'ящик ' + q.carry.p.map(x => x.toFixed(2)).join() : '');
    } r.ms = (performance.now() - t0) / (T.T * 120); r.fired = h.fired || 0; r.hits = h.hits_ || 0; r.end = H.map(o => o.state[0]).join(''); r.p = h.com.map(x => x.toFixed(1)).join(); r.dist = hyp(h.com[0] - x0[0], h.com[2] - x0[2]); R.push(r); T.end?.(h, c);
  }
  const av = k => (R.reduce((a, r) => a + (r[k] || 0), 0) / N).toFixed(2);
  console.log(T.id.padEnd(10), `падінь ${av('falls')}, інших ${av('of')}, тримав ${av('hold')} с, плив ${av('swim')}, ловив ${av('sv')}, зсув ${av('dist')}, пострілів ${av('fired')}/${av('hits')}, vmax ${Math.max(...R.map(r => r.v)).toFixed(1)}, розрив ${(Math.max(...R.map(r => r.sep)) * 1000).toFixed(0)} мм, ${av('ms')} мс${R.some(r => r.nan) ? ' NaN!' : ''}${R.some(r => r.under) ? ' ПІД ПІДЛОГОЮ!' : ''}`, 'кінець', R.map(r => r.end).join(' '));
  if (process.env.SUBS) console.log('   ', R[+process.env.SUBS - 1].p, R[+process.env.SUBS - 1].subs.join(' | ').slice(0, 900));
}
