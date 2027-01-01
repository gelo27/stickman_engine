// @ клас Heard: що гравець уже чув і коли — щоб не чув того самого знову, навіть після перезапуску гри

// old — через скільки хвилин сказане знову вважається свіжим; keep — скільки останніх фраз пам'ятати
export const HEARD_ = { old: 45, keep: 1400 };
const hash = s => { let h = 0x811C9DC5; for (let i = 0; i < s.length; i++) h = Math.imul(h ^ s.charCodeAt(i), 0x01000193); return (h >>> 0).toString(36); };

export class Heard {
  constructor(now = () => Date.now() / 60000) { this.now = now; this.M = new Map(); this.dirty = false; }
  /** Скільки хвилин тому це звучало; Infinity — ще ні разу. */
  age(s) { const t = this.M.get(hash(s)); return t === undefined ? Infinity : Math.max(0, this.now() - t); }
  mark(s) { const k = hash(s); this.M.delete(k); this.M.set(k, this.now()); if (this.M.size > HEARD_.keep) this.M.delete(this.M.keys().next().value); this.dirty = true; }
  /** Обирає з L ([що, вага]) те, чого давно не чули; якщо чули все — одне з найдавніших. key(x) — як це запам'ятати. */
  pick(L, rnd, key = x => x) {
    if (!L.length) return null; const A = L.map(q => [q, this.age(key(q[0]))]), F = A.filter(a => a[1] > HEARD_.old); let P = F; if (!F.length) P = A.sort((a, b) => b[1] - a[1]).slice(0, Math.max(1, Math.ceil(A.length * 0.3)));
    let s = 0; for (const [q] of P) s += q[1]; s *= rnd(); for (const [q] of P) if ((s -= q[1]) <= 0) { this.mark(key(q[0])); return q[0]; } const q = P[P.length - 1][0]; this.mark(key(q[0])); return q[0];
  }
  save() { this.dirty = false; return [...this.M].map(([k, t]) => k + ':' + Math.round(t)).join(' '); }
  load(s) { for (const q of String(s || '').split(' ')) { const [k, t] = q.split(':'); if (k && +t > 0 && +t <= this.now() + 1) this.M.set(k, +t); } }
}
