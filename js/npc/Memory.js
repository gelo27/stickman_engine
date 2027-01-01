// @ клас Memory: що людина бачила сама, що їй переказали і скільки разів із нею таке бувало
import { NEWS } from './topics.js';

// keep — скільки подій пам'ятає; fresh — за скільки секунд подія перестає бути новиною; own — наскільки охочіше кажуть про себе, ніж про інших; dull — у скільки разів рідше згадують те, про що вже говорили
export const MEMORY = { keep: 12, fresh: 200, own: 1.5, dull: 0.25 };

// Подія спільна для всіх: { id, k — що сталося, by — хто винен (−1 — невідомо), to — з ким (−1 — ні з ким), t — коли }. Спогад свій у кожного: { e, src — хто переказав (−1 — бачив сам), said — скільки разів про це казав }
export class Memory {
  constructor(id) { this.id = id; this.E = []; this.n = {}; } // n — лік власних пригод за видом
  knows(e) { return this.E.find(m => m.e === e) || null; }
  add(e, src = -1) {
    const m = this.knows(e); if (m !== null) { if (src < 0) m.src = -1; return m; } const q = { e, src, said: 0 }; this.E.push(q); if (this.E.length > MEMORY.keep) this.E.shift();
    if (src < 0 && e.to === this.id) this.n[e.k] = (this.n[e.k] || 0) + 1; return q;
  }
  /** Остання власна пригода іншого виду, ніж but: [вид, скільки секунд тому]. */
  last(t, but = '') { for (let i = this.E.length - 1; i >= 0; i--) { const m = this.E[i]; if (m.src < 0 && m.e.to === this.id && m.e.k !== but && t - m.e.t > 4) return [m.e.k, t - m.e.t]; } return null; }
  /** Про що найцікавіше розповісти зараз: свіжість, вага події, чи це про себе. ok(m) — чи годиться спогад. */
  best(t, rnd, ok = null) {
    let B = null, bs = 0; for (const m of this.E) { const age = t - m.e.t; if (age > MEMORY.fresh || ok !== null && !ok(m)) continue; const own = m.e.to === this.id || m.e.by === this.id, s = (NEWS[m.e.k] || 1) * (1 - age / MEMORY.fresh) * (own ? MEMORY.own : 1) * MEMORY.dull ** m.said * (0.4 + rnd()); if (s > bs) { bs = s; B = m; } }
    return B;
  }
}
