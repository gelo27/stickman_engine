// людина непритомніє в кузові пікапа, що рушає: чи вибереться і встане
import { load } from './load.mjs'; const M = await load('index.html'); let ok = 0, br = 0; const N = 16, ts = [];
for (let n = 0; n < N; n++) { M.reseed(n * 7919 + 5); const w = new M.World(); M.buildLevel(w); const tr = new M.Vehicle(w, 'pickup'), h = new M.Human(w, 0, 0, 0, {}); w.humans.push(h); const z = [-1.4, -0.9, 0, 1.6][n % 4], y = [0.96, 0.96, 1.7, 1.05][n % 4];
  tr.put(20, -8, 0); h.teleport(20, y, -8 + z, 0); h.nm.send('bodyRelax', { time: 1 }); let t = null, off = null;
  for (let i = 0; i < 40 * 120; i++) { M.updateLevel(w, 1 / 120); if (tr.b.p[2] < 25 && off == null) { tr.b.wake(); tr.b.v[2] = Math.min(4, tr.b.v[2] + 0.02); tr.in.th = 0; } tr.update(1 / 120); h.update(1 / 120); w.step(1 / 120); if (w.broken) { br++; break; } if (off == null && h.com[1] < 0.75) off = i / 120; if (off != null && h.state === 'stand' && h.st > 1) { t = i / 120; break; } }
  if (t != null) ok++; ts.push([off && +off.toFixed(1), t && +t.toFixed(1), h.state]); }
console.log(`встали ${ok}/${N}, вибухів ${br}`, JSON.stringify(ts));
