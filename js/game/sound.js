// @ програвання звуку, двигуни
import * as THREE from 'three';
import { hyp, clamp, smooth } from '../core/math.js';
import { _v1 } from '../view/looks.js';
import { SR, SND } from '../audio/sounds.js';
import { Mix, CAR } from '../audio/Mix.js';
import { phone, cam, sim, world } from './stage.js';
import { gs } from './state.js';

// ---- звук: усе синтезовано, файлів немає
export let ac = null;
let out;
let nb;
export let ear = null;
export let vol = null;
export const loud = () => gs.mute ? 0 : gs.volN * gs.volN;
/* вухо чує не рівно: половина повзунка — це вдвічі тихіше на слух */
// гучність транспорту: своя чи чужа машина, повзунок і відступ під пострілами
let hitT = -9; const duck = () => { hitT = ac.currentTime; };
export const carVol = (own, ev) => { const u = ac ? clamp((ac.currentTime - hitT) / CAR.back, 0, 1) : 1; return (ev ? CAR.ev : own ? CAR.own : CAR.other) * gs.carN * gs.carN * (CAR.duck + (1 - CAR.duck) * u * u); };
const SB = {}, bake = [];
export { SB };
for (const n in SND) { SB[n] = []; for (let i = 0; i < SND[n][0]; i++) bake.push([n, i]); }
bake.sort((a, b) => a[1] - b[1]); // спершу по одному варіанту кожного звуку
const cook = () => { const t = performance.now(); do { const q = bake.shift(); if (!q) return; try { const d = SND[q[0]][1](), b = new AudioBuffer({ length: d.length, numberOfChannels: 1, sampleRate: SR }); b.copyToChannel(d, 0); SB[q[0]].push(b); } catch (e) { bake.length = 0; return; } } while (performance.now() - t < 6); setTimeout(cook, 12); };
setTimeout(cook, 0); // звуки рахуються маленькими порціями, поки гра завантажується

// ---- простір. Голос = гучність → глухість → напрям, плюс частка у відлуння. Голосів стала кількість, їх перевикористовують; усе, що звучить з одного місця (мотор, шини, вітер однієї машини), ділить один голос
// слухач стоїть у нулі й дивиться вперед, а рухаються голоси: так однаково в усіх браузерах і рахується лише те, що звучить
export const rt = new THREE.Vector3(), SP = {
  V: [], max: phone ? 12 : 24, E: new Map(), p: [0, 0, 0], q: new THREE.Quaternion(), hr: !phone, room: null, own: null, t: 0, d: 0, wet: 0.1, near: new Float32Array(9), k: 0, kt: 0, ko: 0,
  law: (d, far, max) => (far ? 1 / (1 + (d / far) ** 1.5) : 1.15 / (1 + d * d / 100)) * (max ? 1 - smooth(max * 0.62, max, d) : far ? 1 : 1 - smooth(35, 50, d)), // far — на скільки метрів чути вдвічі тихіше; 0 — тихий звук поруч
  dist(p) { const e = this.p; return hyp(p[0] - e[0], p[1] - e[1], p[2] - e[2]); },
  init() { // відлуння: одне на всіх, коротке; скільки його — видно з того, наскільки довкола стіни
    const T = phone ? 0.45 : 0.95, n = ac.sampleRate * T | 0, b = ac.createBuffer(2, n, ac.sampleRate), c = ac.createConvolver(); for (let k = 0; k < 2; k++) { const d = b.getChannelData(k); let y = 0; for (let i = 0; i < n; i++) { const u = i / n, a = 0.75 - 0.55 * u; y += ((Math.random() * 2 - 1) - y) * a; d[i] = y * Math.exp(-6.2 * u) * smooth(0, 0.012, u); } for (const [t, g] of [[0.013, 0.9], [0.021, 0.7], [0.034, 0.55], [0.052, 0.4]]) d[(t * (k ? 1.13 : 1)) * ac.sampleRate | 0] += g * (k ? -1 : 1); }
    c.buffer = b; this.room = ac.createGain(); this.room.gain.value = this.wet; this.room.connect(c).connect(out);
  },
  make() { const i = ac.createGain(), f = ac.createBiquadFilter(), q = ac.createPanner(), s = ac.createGain(); f.type = 'lowpass'; f.Q.value = 0; q.panningModel = this.hr ? 'HRTF' : 'equalpower'; q.rolloffFactor = 0; const c = ac.createChannelSplitter(2), m = ac.createChannelMerger(2), a = ac.createGain(), b = ac.createGain(); i.connect(f).connect(q).connect(c); c.connect(a, 0).connect(m, 0, 0); c.connect(b, 1).connect(m, 0, 1); m.connect(out); f.connect(s).connect(this.room); const v = { i, f, q, s, a, b, e: null, src: null, end: 0, lv: 0, p: [0, 0, 0], far: 0, max: 0, oc: 0, ot: 0, d: 0, dop: 1, vr: 0, n: 0, F: 0, X: 9, Y: 9, Z: 9, G: -1, W: -1 }; this.V.push(v); return v; },
  take(lv, T) { // вільний голос; немає — забираємо в найтихішого, якщо він тихіший за новий; постійних не чіпаємо
    const t = ac.currentTime; let w = null; for (const v of this.V) { if (v.e) continue; if (v.end < t) { w = v; break; } if (!w || v.lv < w.lv) w = v; }
    if (!w || w.end >= t) { if (this.V.length < this.max || (!w && lv === 9)) w = this.make(); else if (!w || w.lv >= lv) return null; } if (w.src) { try { w.src.stop(); } catch (_) { } w.src = null; } w.lv = lv; w.end = t + T; w.F = 0; return w;
  },
  occ(p, d) { // стіна між вухом і джерелом: 0 — чисто, 0.5 — звук огинає згори, 1 — глухо
    if (d < 2.5) return 0; const e = this.p, hit = y => { const x = p[0] - e[0], h = p[1] + y - e[1], z = p[2] - e[2], l = hyp(x, h, z) || 1; return world.ray(e, [x / l, h / l, z / l], l - 0.6, { staticOnly: true }) !== null; }; return hit(0.3) ? hit(2.6) ? 1 : 0.5 : 0;
  },
  put(v, now) { // напрям, відстань, стіни → параметри вузлів; дрібні зміни не шлемо
    const e = this.p, d = v.d = this.dist(v.p), t = ac.currentTime; _v1.set(v.p[0] - e[0], v.p[1] - e[1], v.p[2] - e[2]).applyQuaternion(this.q); _v1.z -= Math.max(0, 2.2 - d); /* впритул напрям розмивається, тож звук не стрибає з вуха у вухо */ _v1.multiplyScalar(1 / (_v1.length() || 1));
    const q = v.q, X = _v1.x, Y = _v1.y, Z = _v1.z, hr = this.hr; if (Math.abs(X - v.X) + Math.abs(Y - v.Y) + Math.abs(Z - v.Z) > 0.012) { v.X = X; v.Y = Y; v.Z = Z; /* на низах HRTF дає лише затримку, якої з колонок не чути: дальнє вухо ще й тихішає. Простій панорамі, навпаки, не даємо замовкнути зовсім */ v.a.gain.value = hr ? 1 + (X > 0 ? -0.6 : -0.15) * X : 1; v.b.gain.value = hr ? 1 + (X < 0 ? 0.6 : 0.15) * X : 1; const x = hr ? X : 0.85 * X, y = hr ? Y : 0, z = hr ? Z : -Math.sqrt(1 - x * x); if (q.positionX) { q.positionX.value = x; q.positionY.value = y; q.positionZ.value = z; } else q.setPosition(x, y, z); }
    const F = Math.max(320, 19000 / (1 + (d / 30) ** 1.6) * (1 - 0.45 * Math.max(0, Z)) * (1 - 0.88 * v.oc)), G = this.law(d, v.far, v.max) * (1 - 0.5 * v.oc) * (this.hr ? 1 : 1.38) * (v.e ? 1 : v.k), W = (0.25 + Math.min(1.2, d / 22)) * (1 + 0.6 * v.oc), set = (a, x) => now ? (a.cancelScheduledValues(0), a.setValueAtTime(x, t)) : a.setTargetAtTime(x, t, 0.04);
    if (now || Math.abs(F - v.F) > v.F * 0.04) set(v.f.frequency, v.F = F); if (now || Math.abs(G - v.G) > 0.01 + v.G * 0.03) set(v.i.gain, v.G = G); if (now || Math.abs(W - v.W) > 0.05) set(v.s.gain, v.W = W);
  },
  spot(p, lv, far, T, k = 1) { const d = this.dist(p), v = this.take(lv * this.law(d, far), T); if (!v) return null; v.p[0] = p[0]; v.p[1] = p[1]; v.p[2] = p[2]; v.far = far; v.max = 0; v.k = k; v.oc = this.occ(p, d); this.put(v, true); return v; }, // разовий звук
  route(L, p) { // L.g грає з місця p; своя машина — прямо в обидва вуха; p — null: звук без місця
    let e = null; if (p && p !== this.own) { e = this.E.get(L.k); const nw = !e; if (nw) { this.E.set(L.k, e = this.take(9, 0)); e.e = L.k; e.n = 0; e.dop = 1; e.vr = 0; } e.p[0] = p[0]; e.p[1] = p[1]; e.p[2] = p[2]; e.far = L.far; e.max = L.max; if (nw) { e.d = this.dist(p); e.oc = e.ot = this.occ(p, e.d); this.put(e, true); } } if (e === L.e) return;
    if (L.e !== undefined) L.g.disconnect(); if (e) e.n++; this.drop(L); L.e = e; L.g.connect(e ? e.i : out);
  },
  drop(L) { const e = L.e; L.e = undefined; if (e && --e.n <= 0) { this.E.delete(e.e); e.e = null; e.end = 0; } },
  tick(dt) { // раз на кадр, коли камера вже стоїть
    if (!ac) return; const c = cam.position; this.p[0] = c.x; this.p[1] = c.y; this.p[2] = c.z; this.q.copy(cam.quaternion).invert(); // слухач — сама камера
    const t = ac.currentTime; for (const n in LP) { const L = LP[n]; if (L.v < 0.01 && t - L.t > 0.6) { try { L.q.stop(); } catch (_) { } L.g.disconnect(); this.drop(L); delete LP[n]; } }
    this.d += dt; if (this.d < 0.022) return; const h = this.d; this.d = 0; const hr = !phone && !gs.lite; if (hr !== this.hr) { this.hr = hr; for (const v of this.V) { v.q.panningModel = hr ? 'HRTF' : 'equalpower'; v.G = -1; v.X = 9; } }
    let i = 0; const N = this.E.size; if (N) this.ko = (this.ko + 1) % N; for (const v of this.E.values()) { if (i++ === this.ko) v.ot = this.occ(v.p, v.d); v.oc += (v.ot - v.oc) * Math.min(1, h * 7); const d = v.d; this.put(v, false); const r = (v.d - d) / h; v.vr += ((Math.abs(r) < 70 ? r : 0) - v.vr) * Math.min(1, h * 7); v.dop = clamp(343 / (343 + 1.3 * v.vr), 0.76, 1.3); }
    for (const v of this.V) if (!v.e && v.end > t) this.put(v, false);
    this.kt += h; if (this.kt > 0.07) { this.kt = 0; const j = this.k = (this.k + 1) % 9, a = j * Math.PI / 4, u = j === 8, r = world.ray(this.p, u ? [0, 1, 0] : [Math.cos(a) * 0.99, 0.141, Math.sin(a) * 0.99], 26, { staticOnly: true }); this.near[j] = r ? 1 - r.t / 26 : 0; let q = 0; for (let y = 0; y < 8; y++) q += this.near[y] / 8; const w = gs.lite ? 0 : 0.10 + 0.40 * q + 0.35 * (this.near[8] > 0 ? 1 : 0) * q; if (Math.abs(w - this.wet) > 0.01) this.room.gain.setTargetAtTime(this.wet = w, t, 0.25); }
  },
};

// зіграти: гучність, місце, дальність, висота, затримка
export const play = (n, v, p, far = 0, r = 1, wait = 0) => {
  const L = SB[n]; if (!ac || gs.mute || !L || !L.length) return; let g = v; if (p) { const d = SP.dist(p); g *= SP.law(d, far); if (far) wait += d / 340; } if (g < 0.012 || !voice(g)) return; if (g > 0.3 && CAR.loud.has(n)) duck();
  const b = L[Math.random() * L.length | 0], k = r * (0.94 + Math.random() * 0.12) * (0.5 + 0.5 * gs.ts), lv = v * (0.9 + Math.random() * 0.2), V = p ? SP.spot(p, v, far, wait + b.duration / k + 0.05, lv) : null; if (p && !V) return; const s = ac.createBufferSource(); s.buffer = b; s.playbackRate.value = k; if (V) { V.src = s; s.connect(V.i); } else { const o = ac.createGain(); o.gain.value = lv; s.connect(o).connect(out); } s.onended = () => { s.disconnect(); if (V && V.src === s) V.src = null; }; s.start(ac.currentTime + wait);
};

// звук, що триває: щокадру кажемо бажану гучність, а вмикається, гасне й зупиняється він сам; «#номер» — звук машини, усі вони ділять один голос
export const LP = {}, loop = (n, v, p, r = 1) => { if (!ac) return; if (gs.mute) v = 0; if (n === 'miniL' && v > 0.1) duck(); if (n.includes('#')) v *= carVol(p === SP.own, n.startsWith('motL') || n.startsWith('tickL')); let L = LP[n]; const t = ac.currentTime; if (!L) { if (v < 0.01) return; const h = n.indexOf('#'), N = h < 0 ? n : n.slice(0, h); if (!SB[N] || !SB[N].length) return; const q = ac.createBufferSource(), g = ac.createGain(), T = h < 0 ? null : sim.vehs[+n.slice(h + 1)].T; q.buffer = SB[N][0]; q.loop = true; g.gain.value = 0; q.connect(g); q.start(0, Math.random() * 0.8); L = LP[n] = { q, g, k: h < 0 ? n : n.slice(h), far: !T ? 10 : T.fly ? 30 : 14, max: !T ? 50 : T.fly ? 80 : 45, e: undefined, v: 0, t, G: 0, R: 1 }; } if (v >= 0.01) { L.t = t; SP.route(L, p); } L.v = v;
  if (Math.abs(v - L.G) > 0.004 + L.G * 0.02 || (v < 0.01 && L.G)) L.g.gain.setTargetAtTime(L.G = v < 0.01 ? 0 : v, t, v > 0.01 ? 0.04 : 0.09); r *= (0.5 + 0.5 * gs.ts) * (L.e ? L.e.dop : 1); if (Math.abs(r - L.R) > 0.003) L.q.playbackRate.setTargetAtTime(L.R = r, t, 0.05); };

// двигуни: один вузол в аудіопотоці змішує всі голоси; де потік заборонено, рахує головний, але лише свою машину; не вийшло й це — грають прості петлі
const MOT = { S: [], max: 0, buf: [1], at: 0, own: null, send: null, set: new Set() }, motors = async () => {
  const slot = k => { const g = ac.createGain(); g.gain.value = 1.1; g.connect(out); return MOT.S[k] = { g, k: '', far: 14, max: 45, e: null, v: null }; };
  try { await ac.audioWorklet.addModule(new URL('../audio/motorsWorklet.js', import.meta.url)); const w = new AudioWorkletNode(ac, 'motors', { numberOfInputs: 0, numberOfOutputs: 3, outputChannelCount: [1, 1, 1] }); for (let k = 0; k < 3; k++) w.connect(slot(k).g, k); w.onprocessorerror = () => { MOT.max = 0; MOT.set.clear(); }; MOT.send = d => w.port.postMessage(d); MOT.max = phone ? 1 : 3; return; } catch (e) { }
  try { const m = new Mix(ac.sampleRate), q = ac.createScriptProcessor(2048, 0, 1); q.onaudioprocess = e => { const b = e.outputBuffer; m.render([b.getChannelData(0)], b.length); }; q.connect(slot(0).g); MOT.node = q; MOT.send = d => m.set(d); MOT.max = 1; } catch (e) { }
};
export { MOT };
export const audio = () => { if (ac) { if (ac.state === 'suspended') ac.resume(); return; } try { ac = new (window.AudioContext || window.webkitAudioContext)(); out = ac.createGain(); out.gain.value = 0.55; const cp = ac.createDynamicsCompressor(); cp.threshold.value = -16; cp.knee.value = 12; cp.ratio.value = 5; cp.attack.value = 0.002; cp.release.value = 0.14; ear = ac.createBiquadFilter(); ear.type = 'lowpass'; ear.frequency.value = 20000; ear.Q.value = 0.3; vol = ac.createGain(); vol.gain.value = loud(); out.connect(cp).connect(ear).connect(vol).connect(ac.destination); nb = ac.createBuffer(1, ac.sampleRate, ac.sampleRate); const d = nb.getChannelData(0); for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1; const s = ac.createBufferSource(), f = ac.createBiquadFilter(), g = ac.createGain(); s.buffer = nb; s.loop = true; f.type = 'lowpass'; f.frequency.value = 320; g.gain.value = 0.05; s.connect(f).connect(g).connect(out); s.start(); SP.init(); motors(); } catch (e) { ac = null; } };

let vT = 0, vN = 0, vL = 0;
export const voice = v => { const t = ac.currentTime * 1000; if (t - vT > 80 || t < vT) { vT = t; vN = vL = 0; } return v > 0.35 ? ++vL <= 10 : ++vN <= 6; }; /* гучні й тихі окремо: кроки натовпу не глушать пострілу */

export const noise = (f, q, t, v, to) => { if (!ac || gs.mute || v < 0.004 || (!to && !voice(v))) return; const s = ac.createBufferSource(), b = ac.createBiquadFilter(), g = ac.createGain(), n = ac.currentTime; s.buffer = nb; b.type = 'bandpass'; b.frequency.value = f; b.Q.value = q; g.gain.setValueAtTime(v, n); g.gain.exponentialRampToValueAtTime(0.0008, n + t); s.connect(b).connect(g).connect(to || out); s.onended = () => g.disconnect(); s.start(n, Math.random() * 0.8, t + 0.02); };
export const thud = (v, f = 85, to) => { if (!ac || gs.mute || v < 0.004 || (!to && !voice(v))) return; const o = ac.createOscillator(), g = ac.createGain(), n = ac.currentTime; o.frequency.setValueAtTime(f * 1.7, n); o.frequency.exponentialRampToValueAtTime(f * 0.5, n + 0.13); g.gain.setValueAtTime(v, n); g.gain.exponentialRampToValueAtTime(0.0008, n + 0.2); o.connect(g).connect(to || out); o.onended = () => g.disconnect(); o.start(n); o.stop(n + 0.22); };
