// @ клас Modes: резонанси металу
// ============================================================================
//  6в. ДВИГУНИ: звук мотора рахується наживо в аудіопотоці, без записів. Кожен циліндр спалахує у свій кут колінвала, імпульс іде
//  колектором і трубою з відбиттями в глушник; окремо впуск, клапани, стартер, варіатор, електромотор, вереск шин, дорога й вітер.
//  Оберти, газ, передачі й ковзання дає фізика машини. Рахує на половинній частоті й лише те, що чути.
// ============================================================================
const smooth01 = x => x <= 0 ? 0 : x >= 1 ? 1 : x * x * (3 - 2 * x), MC = {};
export { smooth01 };

// залізо, що відгукується на удар: коробка, пластик, кузов. Налаштування рахується один раз на вид
export class Modes {
  constructor(sr, n, f0, f1, t0, t1, seed, b = 24) {
    this.n = n; this.y1 = new Float64Array(n); this.y2 = new Float64Array(n); this.live = 0; this.tail = Math.ceil(t1 * 9 * sr); const key = [sr, n, f0, seed].join(), M = MC[key]; if (M) { Object.assign(this, M); return; }
    let s = seed; const r = () => (s = s * 16807 % 2147483647) / 2147483647, a1 = this.a1 = new Float64Array(n), a2 = this.a2 = new Float64Array(n), g = this.g = new Float64Array(n);
    for (let k = 0; k < n; k++) { const f = Math.min(sr * 0.44, f0 * Math.pow(f1 / f0, (k + r()) / n)), tau = (t0 + (t1 - t0) * r()) * (1 - 0.45 * k / n), R = Math.exp(-1 / (tau * sr)), w = 2 * Math.PI * f / sr; a1[k] = 2 * R * Math.cos(w); a2[k] = R * R; g[k] = (0.4 + r()) * Math.sin(w) * (r() < 0.5 ? -1 : 1); }
    let pk = 0; for (let i = 0; i < sr * 0.05; i++) pk = Math.max(pk, Math.abs(this.run(i < b * 5 ? Math.exp(-i / b) : 0))); for (let k = 0; k < n; k++) { g[k] /= pk; this.y1[k] = this.y2[k] = 0; } this.live = 0; MC[key] = { a1, a2, g };
  }
  run(x) { if (x) this.live = this.tail; else if (this.live <= 0) return 0; this.live--; const { g, a1, a2, y1, y2, n } = this; let sum = 0; for (let k = 0; k < n; k++) { const y = g[k] * x + a1[k] * y1[k] - a2[k] * y2[k] + 1e-24; y2[k] = y1[k]; y1[k] = y; sum += y; } return sum; }
}
