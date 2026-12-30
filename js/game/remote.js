// @ зв'язок із потоком симуляції
import { set3 } from '../core/math.js';
import { TUNE } from '../human/rig.js';
import { $ } from './dom.js';
import { sim, world, humans, me } from './stage.js';
import { stopTest } from './testLab.js';
import { pf } from './quality.js';
import { gs } from './state.js';

// ---- симуляція: окремий потік, а якщо він недоступний — тут же, в основному
export let wasmW = '';
export const back = [], got = [], send = (...c) => { if (gs.remote) gs.cmds.push(c); else return sim.cmd(...c); }, tune = o => { if (gs.remote) Object.assign(TUNE, o); send('tune', o); };
export const opened = () => { $('load')?.remove(); document.body.classList.add('ready'); }, local = why => { if (!gs.remote) return; const r = gs.remote; gs.remote = null; r.terminate(); opened(); got.length = 0; gs.info = null; for (const h of humans) { h.hold = [null, null]; h.sn = 0; h.sup_ = []; h.far = false; } for (const b of world.bodies) b.f.fill(0); sim.shapes(); sim.adopt(); if (gs.test) stopTest(); for (const c of gs.cmds) sim.cmd(...c); gs.cmds = []; console.warn('Окремий потік недоступний, рахую в основному:', why); };
if (!/[#&](test|local)/.test(location.hash)) try {
  const W = new Worker(new URL('../worker.js', import.meta.url), { type: 'module' }); W.ready = false;
  W.onmessage = e => { const m = e.data; if (gs.remote !== W) return; gs.waitT = 0; if (m.ready) { W.ready = true; wasmW = m.wasm; if (m.err) console.error('прогрів:', m.err); opened(); return; } if (m.err) console.error('потік:', m.err); gs.wms += m.ms; gs.peak = Math.max(gs.peak, m.ms * 2 / m.n); pf.ticks += m.n; got.push(m); }; W.onerror = e => { e.preventDefault?.(); local(e.message || 'помилка запуску'); }; gs.remote = W;
} catch (e) { console.warn(e); }
export const applyInfo = f => { // те, чого немає у знімку: стопи, рівновага, підпис дії
  gs.info = f; me.sub = f.sub; me.want[0] = f.want[0]; me.want[1] = f.want[1]; me.fwd = f.fwd; me.left = f.left; world.subN = f.subN; const feet = (h, L) => L.forEach((q, i) => { const o = h.feet[i]; o.swing = q.swing; set3(o.to, q.to); set3(o.plant, q.plant); o.F = q.F; }); set3(me.icp, f.icp); feet(me, f.feet);
  if (f.dbg) { for (const h of humans) h.grf = null; for (const d of f.dbg) { const h = humans[d.id]; if (!h) continue; set3(h.icp, d.icp); h.grf = d.grf; feet(h, d.feet); h.hold = d.hold.map(p => p && { A: { p, q: [0, 0, 0, 1] }, la: [0, 0, 0] }); h.sup_ = d.sup.map(q => ({ b: { part: q.part }, f: q.f, at: q.at })); h.sn = d.sup.length; } }
};
if (gs.saved && gs.saved.tune) tune(gs.saved.tune);
if (gs.saved && gs.saved.p) send('place', ...gs.saved.p);
window.claude?.hot?.snapshot?.(() => ({ tune: { ...TUNE }, p: [me.com[0], me.gy, me.com[2], me.yaw] }));
