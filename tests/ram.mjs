// node tests/ram.mjs — «Пікап на мене» з місця паркування має влучити в людину будь-де на майданчику
import { load } from './load.mjs'; const M = await load('index.html', 1), DT = 1 / 120; let hit = 0, all = 0;
for (const [x, z] of [[0, -1.5], [5, 0], [-5, -6], [10, -8], [6.6, -3.4], [0, -10], [20, -8], [-14, -8], [2, 4]]) { const ts = [];
  for (let s = 1; s <= 4; s++) { M.reseed(s * 77); const w = new M.World(); M.buildLevel(w); const h = new M.Human(w, x, z, 0, {}); w.humans.push(h); const vs = Object.keys(M.VEH).map(k => new M.Vehicle(w, k)), v = vs[Object.keys(M.VEH).indexOf('pickup')]; v.ram(h); all++;
    for (let t = 0; t < 32; t += DT) { h.update(DT); for (const q of vs) q.update(DT); w.step(DT); if (h.state !== 'stand') { hit++; ts.push(t.toFixed(1)); break; } if (!v.ai) break; } }
  console.log(`${x}, ${z}`.padEnd(12), `${ts.length}/4`, ts.join(' с, ')); }
console.log(`влучань ${hit}/${all}`); process.exit(hit < all * 0.85 ? 1 : 0);
