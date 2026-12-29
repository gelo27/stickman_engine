// node tests/pose.mjs [файл] [фільтр] [сід] > пози.json — скелет людини 60 разів/с у русі: старт, біг, поворот, схил, сходи, зупинка
import { load } from './load.mjs'; const [f = 'index.html', only = '', seed = 1] = process.argv.slice(2), M = await load(f), DT = 1 / 120;
const rot = (q, v) => { const [x, y, z, s] = q, a = 2 * (y * v[2] - z * v[1]), b = 2 * (z * v[0] - x * v[2]), c = 2 * (x * v[1] - y * v[0]); return [v[0] + s * a + y * c - z * b, v[1] + s * b + z * a - x * c, v[2] + s * c + x * b - y * a]; };
export const MOVES = {
  flat: { at: [8, 0, -14, 0], T: 3.4, f: h => { h.want = [0, +(process.env.V || 6.4)]; } }, // рівний хід зі швидкістю V
  walkStart: { at: [8, 0, -14, 0], T: 3, f: (h, t) => { h.want = t < 0.5 ? [0, 0] : [0, 1.6]; } },
  runStart: { at: [8, 0, -14, 0], T: 2.5, f: (h, t) => { h.want = t < 0.5 ? [0, 0] : [0, 6.4]; } },
  walkRun: { at: [8, 0, -14, 0], T: 4, f: (h, t) => { h.want = [0, t < 1.5 ? 1.6 : t < 3 ? 6.4 : 1.6]; } },
  runStop: { at: [8, 0, -15, 0], T: 3.5, f: (h, t) => { h.want = t < 2 ? [0, 6.4] : [0, 0]; } },
  run90: { at: [-8, 0, -14, 0], T: 3.5, f: (h, t) => { h.want = t < 1.6 ? [0, 6.4] : [6.4, 0]; } },
  run180: { at: [-8, 0, -14, 0], T: 3.5, f: (h, t) => { h.want = t < 1.6 ? [0, 6.4] : [0, -6.4]; } },
  slopeRun: { at: [-21.6, 0, 10.5, 0], T: 3.5, f: h => { h.want = [0, 6.4]; } }, slopeWalk: { at: [-21.6, 0, 12.5, 0], T: 6, f: h => { h.want = [0, 1.6]; } },
  slopeRun30: { at: [-18.2, 0, 10.5, 0], T: 3.5, f: h => { h.want = [0, 6.4]; } }, slopeWalk30: { at: [-18.2, 0, 12.5, 0], T: 6, f: h => { h.want = [0, 1.6]; } },
  slopeDown: { at: [-21.6, 1.71, 19.6, Math.PI], T: 3, f: h => { h.want = [0, -6.4]; } }, slopeDownW: { at: [-21.6, 1.71, 19.3, Math.PI], T: 5, f: h => { h.want = [0, -1.6]; } },
  slopeSide: { at: [-22.6, 0.75, 16, 1.57], T: 3, f: h => { h.want = [h.com[0] < -20.9 ? 1.2 : 0, 0]; } },
  stairRun: { at: [-10.2, 0, 10.5, 0], T: 5, f: h => { h.want = [0, 6.4]; } }, stairWalk: { at: [-10.2, 0, 12.8, 0], T: 8, f: h => { h.want = [0, 1.6]; } },
  stairDown: { at: [-10.2, 3.6, 21.4, Math.PI], T: 5, f: h => { h.want = [0, -6.4]; } }, stairDownW: { at: [-10.2, 3.6, 20.4, Math.PI], T: 8, f: h => { h.want = [0, -1.6]; } },
  rough: { at: [-15.7, 0, 21, 0], T: 4, f: h => { h.want = [0, 6.4]; } }, curb: { at: [-1.5, 0, -8, 0], T: 2.5, f: h => { h.want = [0, 6.4]; } } };
export function sample(h) { const g = (i, p, a) => { const b = h.b[i], r = rot(b.q, [a[0] - p[0], a[1] - p[1], a[2] - p[2]]); return [b.p[0] + r[0], b.p[1] + r[1], b.p[2] + r[2]].map(x => +x.toFixed(4)); }, P = M.PARTS, o = [];
  o.push(g(0, P[0][1], [0, 0.92, 0]), g(2, P[2][1], [0, 1.42, 0]), g(3, P[3][1], [0, 1.665, 0])); for (const k of [0, 2]) { const s = k ? -1 : 1; o.push(g(4 + k, P[4 + k][1], [s * .15, 1.42, 0]), g(4 + k, P[4 + k][1], [s * .15, 1.14, 0]), g(5 + k, P[5 + k][1], [s * .15, .85, 0]), g(8 + k, P[8 + k][1], [s * .085, .92, 0]), g(8 + k, P[8 + k][1], [s * .085, .5, 0]), g(9 + k, P[9 + k][1], [s * .085, .05, 0])); } return o; }
const out = {}; if (process.env.ROAM) { const { routes } = await import('./roam.mjs'), Q = routes(M, 60, 10, +(process.env.RSEED || 1)); for (const k in MOVES) delete MOVES[k]; for (const k of process.env.ROAM.split(',')) MOVES[k] = { ...Q[k], at: [Q[k].at[0] - 0.12, ...Q[k].at.slice(1)] }; } // ROAM=м12,м31 — маршрути випадкового гравця з roam.mjs
for (const id in MOVES) { if (!new RegExp('^(' + only + ')').test(id)) continue; const S = MOVES[id]; M.reseed(process.env.ROAM ? 13 : seed * 7919 + 13); const w = new M.World(); M.buildLevel(w); const h = new M.Human(w, S.at[0], S.at[2], 0); w.humans.push(h); h.player = !process.env.NOPL; h.teleport(...S.at); const R = [];
  for (let i = 0; i < S.T * 120; i++) { S.f(h, i * DT, i); M.updateLevel(w, DT); h.update(DT); w.step(DT, 4); if (i % 2 === 0) { const G = { y: 0, n: [0, 1, 0] }; R.push({ t: i * DT, st: h.state, sub: h.sub, yaw: h.yaw, v: Math.hypot(h.vel[0], h.vel[2]), sw: h.feet.map(f => f.swing ? +f.t.toFixed(2) : 0), p: sample(h), g: [-0.8, -0.6, -0.4, -0.2, 0, 0.2, 0.4, 0.6, 0.8].map(d => +w.groundAt(h.com[0] + Math.sin(h.yaw) * d, h.com[2] + Math.cos(h.yaw) * d, h.b[0].p[1] + 0.3, G).y.toFixed(3)) }); } } out[id] = R; }
console.log(JSON.stringify(out));
