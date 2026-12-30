// @ клас Starter: стартер
import { smooth01 } from './Modes.js';

// стартер: п'ять резонансних смуг, гучність і частота кожної — функції часу
const ST = {
  crank: { gate: [0.001, 0.625, 0.103, 0.5], bands: [[51, 4.34, -8.7, 1.1, 9.3, -0.05], [180, 0.68, 4.9, -6.7, 0.5, 0.07], [798, 2.23, -8.3, -41.4, -1.4, 0.17], [6610, 1.92, -20.9, -23.7, -6.7, -0.02], [183, 0.6, 5.1, -6.1, 0.7, 0.14]] },
  catch: [[55, 2.62, 9.4, -10, 14.5, -9.17], [160, 0.83, 9.4, 15.9, -7.8, -18.24], [388, 0.6, -8.6, -10, -4.3, -30], [2860, 0.77, 4.2, 14, 2.6, -30], [2890, 0.6, 9.4, 30.2, -3.5, -17.25]],
  click: [[48, 0.6, -18.3, 9.3, 12, 0], [730, 0.64, 8.5, 40, -12, 0], [791, 0.74, 7.8, 16.7, -12, 0], [8000, 3.14, -6.4, 18.4, -12, 0], [272, 1.31, -9.7, -6, -12, 0]],
  release: [[145, 0.6, -8.1, 40, -12, -1], [7964, 0.95, -19.2, 40, 9.7, -0.48], [228, 6, -24.5, -6, 5.5, 0.5], [2891, 1.59, -13.5, -2.6, -12, -0.65], [544, 1.7, 5, 28.6, 10.7, 0.12]]
}, exVar = t => (1 - 0.65 * t) ** 2 / 3 + 0.343 * t * t;
export { ST };
export class Starter {
  constructor(sr) { this.sr = sr; const A = () => new Float64Array(5); this.b0 = A(); this.a1 = A(); this.a2 = A(); this.z1 = A(); this.z2 = A(); this.g = A(); this.tg = A(); this.live = 0; this.ph = 0; this.sp = 1; this.f0 = 280; this.tone = 0.42; this.norm = 1; }
  band(i, f, q, db) { const w = 2 * Math.PI * Math.min(this.sr * 0.42, Math.max(25, f)) / this.sr, al = Math.sin(w) / (2 * q), a0 = 1 + al; this.b0[i] = al / a0; this.a1[i] = -2 * Math.cos(w) / a0; this.a2[i] = (1 - al) / a0; this.tg[i] = (i & 1 ? -1 : 1) * Math.pow(10, db / 20); this.live = this.sr * 0.25; }
  chug(u, rate, level, depth, v) { const C = ST.crank, [a, r, s1, s2] = C.gate, g = smooth01((u - a) / s1 + 0.5) * smooth01((r - u) / s2 + 0.5), tri = u < 0.45 ? u / 0.45 : (1 - u) / 0.55; for (let i = 0; i < 5; i++) { const [f, q, on, off, sl, sw] = C.bands[i], top = on + sl * (u - 0.3); this.band(i, f * rate * Math.pow(2, sw * tri) * v[i], q, top - (1 - g) * (top - off) * depth + v[i + 5] + level); } }
  burst(t, rate, level) { for (let i = 0; i < 5; i++) { const [f, q, l, d, b, c] = ST.catch[i]; this.band(i, f * rate, q, l - d * t + c * t * t + b * Math.exp(-t / 0.12) + level); } }
  shot(C, x, rate, level) { for (let i = 0; i < 5; i++) { const [f, q, l, d, c, sw] = C[i]; this.band(i, f * rate * Math.pow(2, sw * x), q, l - d * x + c * x * x + level); } }
  motor(f0, tone, fit) { this.f0 = f0; this.tone = tone; this.norm = Math.sqrt(exVar(fit) / exVar(tone)); }
  excite(e) { this.ph += this.f0 * this.sp / this.sr; let hit = 0; if (this.ph >= 1) { this.ph -= 1; this.sp = 1 + (e.rnd() - 0.5) * 0.1; hit = (0.75 + e.rnd() * 0.5) * Math.sqrt(this.sr / this.f0) * 0.58; } return ((e.rnd() * 2 - 1) * (1 - this.tone * 0.65) + hit * this.tone) * this.norm; }
  mute() { this.tg.fill(0); }
  reset() { this.z1.fill(0); this.z2.fill(0); this.g.fill(0); this.tg.fill(0); }
  run(x) { if (this.live <= 0) return 0; this.live--; let s = 0; for (let k = 0; k < 5; k++) { const y = this.b0[k] * x + this.z1[k]; this.z1[k] = this.z2[k] - this.a1[k] * y; this.z2[k] = -this.b0[k] * x - this.a2[k] * y + 1e-24; this.g[k] += (this.tg[k] - this.g[k]) * 0.02; s += y * this.g[k]; } return s; }
}
