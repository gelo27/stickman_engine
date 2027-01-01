// @ клас Tales: розмови деревами — кожна репліка відповідає саме на попередню

/** Вузол: t — шаблон репліки, w — за яких умов її кажуть, k — можливі відповіді. Як записано — зверху в ukTales.js. */
export class Tales {
  constructor(text) {
    this.S = {}; let L = null; const way = []; // way — шлях від початку розмови до останнього рядка
    for (const row of text.split('\n')) {
      if (!row.trim()) continue; if (row[0] === '=') { L = this.S[row.slice(1).trim()] = []; continue; }
      const d = /^ */.exec(row)[0].length, [, w, t] = /^((?:@\w+ )*)(.*)$/.exec(row.slice(d)), q = { t, w: w ? w.trim().split(' ').map(x => x.slice(1)) : [], k: [] }; (d ? way[d - 1].k : L).push(q); way.length = d; way[d] = q;
    }
  }
  of(key) { return this.S[key] || []; }
  /** Усі вузли з глибиною й розділом: для перевірок. */
  *all() { for (const key in this.S) { const go = function* (L, d) { for (const q of L) { yield { q, d, key }; yield* go(q.k, d + 1); } }; yield* go(this.S[key], 0); } }
}
