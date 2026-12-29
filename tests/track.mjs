// node tests/track.mjs [файл] [вид,вид] — гоночна траса: кнопка садить у спорткар, автопілот проїжджає повний круг кожною машиною, гребінь не перекидає, покриття під колесами правильне
import { load } from './load.mjs'; const f = process.argv[2] || 'index.html', kinds = (process.argv[3] || 'sport,car,suv,pickup,scooter,drift,volt').split(','), M = await load(f, 1), H = Math.hypot; let bad = 0; const ok = (c, n, x = '') => { if (!c) bad++; console.log(c ? 'ок ' : 'НІ ', n, x); };
const T = M.RACE, near = (x, z) => { const t = M.trackAt(x, z); return t && [...t]; };
for (const k of kinds) {
  const S = new M.Sim({}), me = S.me, I = S.in = { x: 0, z: 0, r: 0, grab: false, tap: false, R: { o: [0, 2, -4], d: [0, 0, 1] }, aim: false, fire: false, n: 0, as: 0.4, f: 0, s: 0, hb: 0, b: 0 }; for (const n of S.npcs) n.h.off = true; S.sync(); S.traf = 0;
  if (k === kinds[0]) { ok(T.L > 1200, 'довжина, м', Math.round(T.L)); ok(M.surfAt(60, 138) === 0 && M.surfAt(4, 130) === 0 && M.surfAt(0, 160) === 1 && M.surfAt(T.gx, 90) === 0, 'асфальт на трасі, у з’їзді й на під’їзді'); }
  if (k !== 'sport') { const v = S.vehs.find(v => v.kind === k); v.b.wake(); v.b.place([50, v.T.y + 0.01, 30], v.T.two ? v.stood(0, v.T.stand) : [0, 0, 0, 1]); v.axes(); me.teleport(50 + v.T.out, 0, 30, 0); me.mount(v, 1); for (let i = 0; i < 60; i++) S.tick(); }
  S.on_track(); for (let i = 0; i < 120; i++) S.tick(); const v = me.rd && me.rd.v; ok(v && v.kind === k && v.b.p[2] > 120 && v.b.p[2] < 129, k + ': кнопка ставить у бокси', v && [v.kind, ...v.b.p.map(x => +x.toFixed(1))]); if (!v) continue;
  let t = 0, run = 0, s = null, lap = 0, top = 0, off = 0, air = 0, up = 1, lost = 0, y0 = 0, t0 = 0; const lat = v.T.lat * 0.62, brk = v.T.brk * 0.45;
  for (; t < 220 && run < T.L + 60; t += 1 / 120) {
    const p = v.b.p, q = near(p[0], p[2]); if (!q || !me.rd) { lost++; if (lost > 120) break; S.tick(); continue; } if (s !== null) { let d = q[0] - s; if (d < -T.L / 2) d += T.L; if (d > T.L / 2) d -= T.L; run += d; if (d > 0 && q[0] < s && !t0) { t0 = t; run = 0; } } s = q[0];
    const pit = p[2] < 131.5 && p[0] < 10 && p[2] > 119 && !t0, sp = Math.max(1, v.v), at = m => T.A[(q[2] + Math.round(m) + T.N) % T.N], a = pit ? (p[0] < -8 ? [6, 124.6] : [34, 137]) : at(4 + sp * 0.45); let vt = v.T.top; for (let m = 0; m < 90; m += 3) { const c = Math.abs(at(m)[4]); if (c) vt = Math.min(vt, Math.sqrt(lat / c + 2 * brk * Math.max(0, m - 2))); } if (pit) vt = Math.min(vt, 11);
    const w = Math.atan2(a[0] - p[0], a[1] - p[2]), dv = vt - v.v, e = Math.max(-1, Math.min(1, Math.atan2(Math.sin(w - v.yaw), Math.cos(w - v.yaw)) * 2.6)); v.drive(dv > 0 ? Math.min(1, dv * 0.6 + 0.2) : dv < -1 ? Math.max(-1, dv * 0.3) : 0, e, 0); const hd = S.helm; S.helm = () => { }; S.tick(); S.helm = hd;
    top = Math.max(top, v.v); if (t0 && Math.abs(q[1]) > T.w + 1) off++; if (Math.abs(p[0] - T.hill[0]) < 45 && p[2] > 325) { if (v.air > 0.02) air++; y0 = Math.max(y0, p[1] - v.T.y); } up = Math.min(up, v.Y[1]);
  }
  ok(run > T.L && me.rd && up > (v.T.two ? 0.5 : 0.8), k + ': повний круг', `${(t - t0).toFixed(1)} с, до ${(top * 3.6).toFixed(0)} км/год, поза трасою ${(off / 120).toFixed(1)} с, над гребенем у повітрі ${(air / 120).toFixed(2)} с, висота ${y0.toFixed(2)}, нахил ${up.toFixed(2)}${run > T.L ? '' : ', проїхав ' + run.toFixed(0) + ' ' + me.state + ' ' + v.b.p.map(x => x.toFixed(0))}`);
}
console.log(bad ? 'ПРОВАЛИ ' + bad : 'усе гаразд'); process.exit(bad ? 1 : 0);
