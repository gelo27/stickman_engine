// @ якість картинки й лічильник кадрів
import { clamp } from '../core/math.js';
import { WK } from '../physics/wasm.js';
import { $ } from './dom.js';
import { phone, renderer, prMax, scene, cam, world, S } from './stage.js';
import { wasmW, send } from './remote.js';
import { on } from './ui.js';
import { say } from './testLab.js';
import { gs } from './state.js';

let liteSet = false, shadows = true;
export const setShadows = v => { shadows = v; S.sun.castShadow = v; $('shd').setAttribute('aria-pressed', v); };
on('shd', () => setShadows(!shadows));
if (phone) setShadows(false);
export let resQ = false;
export const setRes = v => { gs.res = v; gs.PR = prMax() * gs.res; resQ = true; }, applyRes = () => { resQ = false; renderer.setPixelRatio(gs.PR); size(); };

// лічильник і автопідбір роздільності
const pf = { n: 0, t0: 0, phys: 0, draw: 0, ticks: 0, want: 0, last: 1e9, fails: 0, good: 0, lock: false }, perfAt = () => { const p = $('perf'), r = $('labt').getBoundingClientRect(); if (!p.hidden && phone && innerHeight > 520) { p.style.top = Math.round(r.bottom + 8) + 'px'; p.style.bottom = 'auto'; } else p.style.top = p.style.bottom = p.style.left = p.style.maxWidth = ''; if (!p.hidden && !phone) { const l = $('top').getBoundingClientRect().right + 12, g = $('more').getBoundingClientRect().left - 12 - l; if (g > 360) { p.style.maxWidth = g + 'px'; p.style.left = l + g / 2 + 'px'; } else p.style.top = Math.round(r.bottom + 8) + 'px'; } }, showPerf = v => { $('perf').hidden = !v; perfAt(); $('fpsb').setAttribute('aria-pressed', v); };
export { pf, showPerf };
on('fpsb', () => showPerf($('perf').hidden));
const gl = renderer.getContext(), TQ = gl.getExtension('EXT_disjoint_timer_query_webgl2');
let tq = null, tqOn = false, gpu = -1;
export const render = () => { if (TQ && tq && !tqOn && gl.getQueryParameter(tq, gl.QUERY_RESULT_AVAILABLE)) { if (!gl.getParameter(TQ.GPU_DISJOINT_EXT)) { const v = gl.getQueryParameter(tq, gl.QUERY_RESULT) / 1e6; gpu = gpu < 0 ? v : gpu + (v - gpu) * 0.2; } gl.deleteQuery(tq); tq = null; } if (TQ && !tq && !$('perf').hidden && gs.frames % 8 === 0) { tq = gl.createQuery(); gl.beginQuery(TQ.TIME_ELAPSED_EXT, tq); tqOn = true; } renderer.render(scene, cam); if (tqOn) { gl.endQuery(TQ.TIME_ELAPSED_EXT); tqOn = false; } };
const minR = () => clamp(0.8 / prMax(), 0.55, 0.8);
export const HL = [], hs = { js: 0, rd: 0, rz: false, T: 16.7, G: [], gp: 0, al: 0 }, note = (why, ms) => { HL.push([gs.last, why, ms]); if (HL.length > 200) HL.shift(); if (why !== 'фізика') hs.al++; if (why === 'відеочип') hs.gp++; };
const hitch = gap => { // чому попередній кадр затримався: свій код, зміна роздільності, інша робота браузера чи відеочип
  if (gap < 2) return; const G = hs.G; G.push(gap); if (G.length > 50) { G.sort((a, b) => a - b); hs.T = clamp(G[25], 4, 17.5); G.length = 0; } const T = hs.T; if (gap < T * 1.6 || gap > 600 || gs.frames < 90) return; note(hs.rz ? 'зміна роздільності' : hs.js > T * 0.65 ? hs.rd > hs.js / 2 ? 'малювання' : 'код кадру' : performance.now() - gs.last > T * 0.6 ? 'браузер' : 'відеочип', gap);
}, journal = () => { while (HL.length && HL[0][0] < gs.last - 30000) HL.shift(); if (!HL.length) return 'просадок за 30 с немає'; const g = {}; let m = 0; for (const [, w, ms] of HL) { g[w] = (g[w] || 0) + 1; m = Math.max(m, ms); } return 'просадок за 30 с: ' + HL.length + ' (' + Object.entries(g).sort((a, b) => b[1] - a[1]).map(([w, n]) => w + ' ' + n).join(', ') + '; найдовша ' + m.toFixed(0) + ' мс)'; };
export { hitch };
const JL = [], jolts = () => { JL.push([gs.froze / pf.n * 100, gs.peak]); gs.froze = gs.peak = 0; if (JL.length > 5) JL.shift(); return 'ривки ' + Math.max(...JL.map(q => q[0])).toFixed(0) + '% · найдовший крок ' + Math.max(...JL.map(q => q[1])).toFixed(0) + ' мс · '; }; // найгірше за останні ~4 с: щоб удар устиг потрапити на знімок
export const perf = now => {
  if (!pf.t0 || now - pf.t0 > 3000) { Object.assign(pf, { t0: now, n: 0, phys: 0, draw: 0, ticks: 0, want: 0 }); return; } if (++pf.n < 45) return; const f = (now - pf.t0) / pf.n, ph = pf.phys / pf.n, dr = pf.draw / pf.n, busy = gs.remote ? dr : ph + dr;
  if (!$('perf').hidden) $('perf').textContent = (1000 / f).toFixed(0) + ' к/с · ' + journal() + ' · світ ' + Math.min(100, Math.round(pf.ticks / Math.max(1, pf.want) * 100)) + '% · ' + (gs.remote ? jolts() : '') + 'фізика ' + ph.toFixed(1) + ' мс · малювання ' + dr.toFixed(1) + ' мс · відеочип ' + (gpu < 0 ? 'невідомо' : gpu.toFixed(1) + ' мс') + ' · роздільність ' + Math.round(gs.res * 100) + '% · трикутників ' + Math.round(renderer.info.render.triangles / 1000) + ' тис. · людей ' + (gs.info ? gs.info.full + '+' + gs.info.far + (gs.info.nap ? ' · сплять ' + gs.info.nap : '') : world.humans.length + '+' + world.far.length) + (gs.info && gs.info.over ? ' · ощадно' : '') + ' · підкроків ' + world.subN + ' · ' + ((gs.remote ? wasmW : WK && WK.name) || 'JS') + (gs.remote ? ' · окремий потік' : '');
  if (gs.frames > 120) {
    if (pf.down) { pf.down = false; if (f > pf.last * 0.96 ? ++pf.fails >= 2 : (pf.fails = 0, gs.res <= minR() + 0.01 && f > pf.f0 * 0.88)) { pf.lock = true; setRes(1); } } // роздільність не допомагає: справа не у відеочипі
    pf.bad = f > 17.6 ? (pf.bad || 0) + 1 : 0; const chip = hs.gp * 2 >= hs.al; hs.gp = hs.al = 0; if ((f > 18.8 || pf.bad > 1) && chip && busy < 13 && !pf.lock && gs.res > minR() + 0.01) { if (gs.res > 0.99) pf.f0 = f; pf.last = f; pf.down = true; if (pf.up) pf.cap = gs.res / 1.1; pf.up = false; pf.good = 0; setRes(Math.max(minR(), gs.res * 0.86)); }
    else if (f < 17.4 && gs.res < (pf.cap || 1)) { if (++pf.good > 6) { pf.good = 0; pf.up = true; setRes(Math.min(pf.cap || 1, gs.res * 1.1)); } } else { pf.good = 0; if (f < 17.4) pf.up = false; }
    if (!gs.lite && !liteSet && f > 22 && (busy > 13 || gs.res <= minR() + 0.01) && ++pf.slow > 3) { liteSet = true; setLite(true); say('Кадри йшли повільно, тому ввімкнувся легкий режим. Вимкнути можна кнопкою внизу.'); } else if (f <= 22) pf.slow = 0;
  } Object.assign(pf, { t0: now, n: 0, phys: 0, draw: 0, ticks: 0, want: 0 });
};
pf.slow = 0;
export const cast = () => { const n = gs.lite && !gs.picked ? 2 : gs.crowdN; pf.lock = false; pf.fails = 0; send('crowd', n); $('crowd').textContent = 'Людей: ' + n; };
on('crowd', () => { gs.crowdN = gs.lite && !gs.picked ? 7 : gs.crowdN < 15 ? 15 : gs.crowdN < 30 ? 30 : 7; gs.picked = true; cast(); });
export const setLite = v => { gs.lite = v; $('lite').setAttribute('aria-pressed', v); setRes(1); pf.lock = false; pf.cap = 1; pf.fails = 0; const k = v ? 1024 : 2048, sh = S.sun.shadow; if (sh.mapSize.x !== k) { sh.mapSize.set(k, k); sh.map?.dispose(); sh.map = null; } size(); cast(); };
on('lite', () => { liteSet = true; setLite(!gs.lite); });

const size = () => { const w = innerWidth, h = innerHeight; renderer.setSize(w, h, false); cam.aspect = w / h; cam.fov = w < h ? 66 : 55; cam.updateProjectionMatrix(); };
addEventListener('resize', () => { size(); perfAt(); renderer.render(scene, cam); });
size(); // без чорного кадру
