// @ клас Grammar: будує речення навколо події — хто, кого і чим, у потрібному відмінку, роді й особі

// Шаблон: $хто.форма або $хто(він|вона). Форми: n — називний, g — родовий, a — знахідний, i — орудний, v — кличний; в англійській a — з артиклем, s — присвійний, he, him, his, was — за родом і особою
// $by — винуватець, $to — з ким сталося, $src — хто переказав, $you — співрозмовник: замість імені самі стають «я» або «ти». $past — попередня пригода, $gun — зброя, $car — машина, $nth, $num — котрий раз, $E — подія цілим реченням (EVENTS у …Words.js)
// {він|вона} — стать того, хто говорить; [він|вона] — стать того, до кого мова
const SLOT = /\$([a-zA-Z]+)(?:\.([a-z]+))?(?:\(([^()]*)\))?/g, CASE = { n: 1, g: 2, p: 2, a: 3, i: 4, v: 5 }, WHO = new Set(['by', 'to', 'src', 'you', 'me']);
const GENDER = { m: 0, f: 1, n: 2, p: 3 };

/** Рід: {m|f} — мовець, [m|f] — другий. Знаки наголосу й подачі лишаються для голосу. */
export const sexed = (t, self, other) => t.replace(/\{([^{}|]*)\|([^{}|]*)\}/g, (_, m, f) => self === 'f' ? f : m).replace(/\[([^[\]|]*)\|([^[\]|]*)\]/g, (_, m, f) => other === 'f' ? f : m);

export class Grammar {
  constructor(lang, bank, heard, rnd, sexOf) { this.lang = lang; this.B = bank; this.heard = heard; this.rnd = rnd; this.sexOf = sexOf; this.N = new Map(); }
  nameOf(id) { // імена роздано по черзі, окремо чоловічі й жіночі
    let q = this.N.get(id); if (!q) { const s = this.sexOf(id); let k = 0; for (let i = 1; i < id; i++) if (this.sexOf(i) === s) k++; const L = this.B.NAMES[s]; this.N.set(id, q = ('-/' + L[k % L.length]).split('/')); } return q;
  }
  person(id, form, c) {
    const B = this.B, self = id === c.me, you = id === c.you && !self; if (self) return B.SELF[form] ?? B.SELF.n; if (you && form !== 'v') return B.YOU[form] ?? B.YOU.n;
    const f = this.sexOf(id) === 'f' ? 1 : 0, P = B.THEY[form]; if (P) return P[f]; if (form === 's') return this.person(id, 'n', c) + "'s";
    if (id === 0) { c.hero ??= B.HERO[this.rnd() * B.HERO.length | 0].split('/'); return c.hero[CASE[form]] ?? c.hero[1]; } return this.nameOf(id)[CASE[form]] ?? this.nameOf(id)[1];
  }
  /** Чи відомо все, що згадує шаблон. */
  can(t, c) { if (c.src >= 0 && (c.src === c.by || c.src === c.to) && t.includes('$E') && t.includes('$src')) return false; for (const [, k] of t.matchAll(SLOT)) if (WHO.has(k) ? !(c[k] >= 0) || k === 'src' && c.src === c.you : k === 'past' ? !c.past : k === 'gun' ? !this.B.GUNS[c.gun] : k === 'car' ? !this.B.CARS[c.car] : k === 'nth' || k === 'num' ? !(c.nth > 1 && c.nth < this.B.NTH.length) : k === 'E' ? !this.clauses(c).length : false) return false; return true; }
  clauses(c) { const E = this.B.EVENTS[c.k]; if (!E) return []; const L = c.to >= 0 ? c.by >= 0 && E.by || E.to || E.no : E.no || []; return (L || []).filter(t => this.can(t, c)); }
  /** Підставляє слова. inner — це частина більшого речення: великої літери на початку не треба. */
  fill(t, c, inner = false) {
    const B = this.B, out = t.replace(SLOT, (all, k, form, forms, at) => {
      form ||= 'n'; let s = '', g = 0; const pick = () => forms.split('|');
      if (WHO.has(k)) { const id = c[k]; g = this.sexOf(id) === 'f' ? 1 : 0; if (forms !== undefined) { const F = pick(); s = F[g] ?? F[0]; } else s = this.person(id, form, c); }
      else if (k === 'E') s = this.fill(this.heard.pick(this.clauses(c).map(x => [x, 1]), this.rnd), c, true);
      else if (k === 'nth') s = B.NTH[c.nth].split('/')[GENDER[form] ?? 0] ?? B.NTH[c.nth]; else if (k === 'num') s = String(B.NUM[c.nth]);
      else { const q = k === 'past' ? B.PAST[c.past].split('/') : k === 'gun' ? B.GUNS[c.gun].split('/') : k === 'car' ? B.CARS[c.car].split('/') : null; if (!q) return all; if (forms !== undefined) { const F = pick(); s = F[GENDER[q[0]]] ?? F[0]; } else s = q[CASE[form] ?? 1] ?? q[1]; }
      const before = t.slice(0, at); return s && (at === 0 && !inner || /(?:^|[^.])[.!?]\s+$/.test(before)) ? s[0].toUpperCase() + s.slice(1) : s;
    });
    return B.tidy ? B.tidy(out) : out;
  }
}
