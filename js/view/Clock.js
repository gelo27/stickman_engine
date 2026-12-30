// @ клас Clock: рівний годинник показу
import { clamp } from '../core/math.js';

export class Clock { // годинник показу: екран рівномірно йде між готовими знімками й тримається позаду останнього з запасом на довгі кроки
  constructor() { this.rt = 0; this.want = 0; this.r = 1; this.w = []; this.idle = 0; this.was = 0; this.E = 1e9; this.v = 1; this.h = 0; this.g = 0; }
  frame(st, TL) { // st — скільки тіків мало минути за кадр, TL — час останнього готового знімка
    // затримався сам екран (st велике) — потік тут ні до чого, запасу через це не додаємо
    const W = this.w; this.idle = TL === this.was ? this.idle + st : 0; this.was = TL; if (this.idle > 8) { W.length = 0; this.E = 1e9; this.v = this.r; return this.rt = Math.min(TL, this.rt + st * this.r); } // разова зупинка — ще не «світ повільніший»: міру швидкості не псуємо
    if (TL - this.rt > 18 || TL < this.rt) { W.length = 0; this.E = 1e9; this.rt = Math.max(TL - 4, TL < this.rt ? TL : 0); } this.want += st; if (st > 4.5) this.g = 4; if (this.g > 0) { this.g--; return this.rt = Math.min(TL, this.rt + st * this.v); } W.push([this.want, TL]); if (W.length > 45) W.shift(); const n = this.want - W[0][0]; if (n > 12) this.r += (clamp((TL - W[0][1]) / n, 0.2, 1) - this.r) * 0.2; const R = this.r > 0.96 ? 1 : this.r;
    // E — найпізніше, на скільки знімок запізнювався останнім часом: запізнення запам'ятовується одразу, а забувається аж за 6 с спокою, тож наступний довгий крок уже не видно
    let m = 1e9; for (const q of W) m = Math.min(m, q[1] - q[0] - (1 - R) * (this.want - q[0])); this.E -= (1 - R) * st; this.h += st; if (m < this.E + 0.4) this.h = 0; if (m < this.E) this.E = m; else if (this.h > 720) this.E += (m - this.E) * st / 240; this.E = Math.max(this.E, m - 5); const e = this.E - (this.rt + st * R - this.want + 0.2);
    const v = R + clamp(e * 0.08, -0.25 * R, 0.35); this.v += clamp(v - this.v, -0.06 * st, 0.06 * st); return this.rt = Math.min(TL, this.rt + st * clamp(this.v, 0, 1.25)); // швидкість показу міняється плавно: наздоганяти стрибком не можна
  }
}
