// @ павутина на екрані: нитки з рук, пута, плями, вітер у польоті, відхід камери; звуки подій
import { hyp, len, clamp, damp, smooth } from '../core/math.js';
import { WebArt } from '../view/WebArt.js';
import { PAL } from '../view/Effects.js';
import { phone, scene, cam, sim, humans, me } from './stage.js';
import { play, loop } from './sound.js';
import { fx, jolt, buzz, calmM } from './feel.js';
import { pl } from './controls.js';
import { gs } from './state.js';

const A = new WebArt(scene, phone), WH = { r: 0.92, g: 0.95, b: 0.96 }, was = [null, null], P = [[0, 0, 0], [0, 0, 0]], NO = [];
export { A as webR };
export const webC = { k: 0, f: 0, d: 0, w: 0, on: false, m: '' }; // камера: k — наскільки він у польоті, f — ширший кут, d — далі від спини, w — відхід, поки крутить зашморг

// клапті ниток навсібіч
const threads = (p, n, v, T = 0.5) => { const R = Math.random; for (let i = fx.num(n); i--;) fx.emit(p[0], p[1], p[2], (R() - 0.5) * v, (R() - 0.2) * v * 0.8, (R() - 0.5) * v, T * (0.5 + R()), 0.03, 0.02, null, 0.95, 9.8, 2.2, -1e9, WH); };
const W = { // події павутини: k => (місце, число чи нормаль)
  on: p => { play('magin', 0.4, p, 0, 1.5); play('thwip', 0.35, p, 0, 1.25, 0.08); buzz([10, 40, 14]); }, off: p => play('magout', 0.4, p, 0, 1.4),
  thwip: () => { play('thwip', 0.7, me.com); buzz(8); }, zip: () => { play('thwip', 0.6, me.com, 0, 1.12); play('webzip', 0.5, me.com, 0, 1.1, 0.04); jolt(-0.14, 0, 0); buzz(14); }, let: () => play('swish', 0.28, me.com, 0, 1.25),
  land: (p, v) => { const f = clamp(v / 14, 0.15, 1); play('body', 0.55 * f, p, 0, 0.9); play('kick', 0.45 * f, p, 0, 0.75); fx.puff(p, 3 + 9 * f, 0.8 + 1.6 * f, 0.28); jolt(0.34 * f, 0, 0, 0.16 * f); buzz(Math.round(8 + 30 * f)); },
  wall: p => { play('slap', 0.35, p, 0, 0.8); play('body', 0.25, p, 0, 1.1); fx.puff(p, 3, 0.7, 0.2); buzz(12); }, pt: () => { play('thwip', 0.75, me.com, 0, 0.95); play('webzip', 0.8, me.com, 0, 0.85, 0.05); jolt(-0.2, 0, 0, 0.1); buzz([10, 30, 20]); },
  launch: () => { play('swoosh', 0.7, me.com, 0, 0.8); jolt(-0.22, 0, 0); buzz(20); }, hop: () => play('swoosh', 0.45, me.com, 0, 1.05), shot: p => play('thwip', 0.6, p, 0, 1.2), bomb: p => { play('thwip', 0.5, p, 0, 0.8); play('lever', 0.4, p); },
  splat: (p, n) => { A.splat(p, n, 0.42 + Math.random() * 0.12, 14); play('websp', 0.45, p, 0, 1.1); threads(p, 5, 2.4); }, hit: p => { play('websp', 0.75, p); play('punch', 0.3, p, 0, 1.2); threads(p, 9, 3.4); }, stuck: (p, n) => { A.splat(p, n, 1.7, 17); play('websp', 1, p, 0, 0.72); threads(p, 14, 4); },
  boom: (p, r) => { play('webbm', 1, p, 12); fx.emit(p[0], p[1], p[2], 0, 0, 0, 0.12, 0.5, r * 0.55, null, 0.55, 0, 0, -1e9, WH); threads(p, 70, 17, 0.7); const R = Math.random; for (let i = fx.num(9); i--;) fx.emit(p[0], p[1], p[2], (R() - 0.5) * 7, R() * 2.5, (R() - 0.5) * 7, 0.5, 0.2, 0.6, PAL.dust, 0.3, 0, 4); jolt(0.12, 0, 0, 0.16); buzz([24, 20, 14]); },
  throw: (p, m) => { play('swoosh', 0.9, p, 0, clamp((70 / m) ** 0.2, 0.6, 1.4)); jolt(0.2, 0, 0.12, 0.1); buzz(22); },
};
export const webEv = (k, p, a) => { const f = W[k]; if (f) f(p, a); }, webWrap = (id, n, bits) => { A.wrap(id, n, bits); if (n > 0 && humans[id]) { const p = humans[id].com; play('wrapw', n > 2 ? 0.7 : 0.4, p, 0, n > 2 ? 0.9 : 1.15); } };

// раз на кадр
export const webFx = (dt, a) => {
  const i = gs.remote ? gs.info && gs.info.pl && gs.info.pl.wb : sim.webInfo(), on = !!i && !!i.on && !me.off, fly = me.state === 'web'; webC.on = on; webC.m = on ? i.m : ''; webC.mk = on && !!i.mk; webC.b = on ? i.b : 0; webC.wl = on && !!i.wl;
  const now = [null, null]; if (i) for (const L of i.ln) now[L[0]] = L; for (let k = 0; k < 2; k++) {
    const L = now[k], o = was[k], p = A.hand(me, k, a, P[k]); if (o && (!L || hyp(L[1] - o[1], L[2] - o[2], L[3] - o[3]) > (L[5] ? 3 : 0.4))) { if (o[4] > 0.6 && !o[5]) A.drop(p, [o[1], o[2], o[3]], me.vel); } was[k] = L;
    if (L) A.draw(k, p, [L[1], L[2], L[3]], clamp(L[4], 0, 1), L[5] ? 0 : 0.05, cam); else { A.line[k].hide(); A.edge[k].hide(); }
  }
  A.shots(i ? i.q : NO); A.slack(dt, cam); A.wraps(humans, a, dt); A.splats(dt); A.cuff(me, a, on); A.point(on && !i.wl && pl.A < 0.4 ? i.mk : null, dt); // у прицілі позначка лише заважала б
  const v = len(me.vel), t = fly && (i ? i.m !== 'wall' : true) ? 1 : 0, q = t * smooth(7, 24, v); webC.k += (t - webC.k) * damp(t ? 7 : 3, dt); webC.f += (q * 13 * calmM - webC.f) * damp(3, dt); webC.w += ((webC.wl ? 3.4 : 0) - webC.w) * damp(webC.wl ? 5 : 2.5, dt); webC.d += (t * (0.7 + 1.3 * q) - webC.d) * damp(2.2, dt); loop('windL', fly || on ? 0.75 * smooth(6, 26, v) * (fly ? 1 : 0.6) : 0, null, 0.75 + 0.5 * smooth(8, 30, v));
};
