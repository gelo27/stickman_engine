// @ клас Script: складає слова репліки чи цілої розмови однією мовою: що доречно, чого гравець давно не чув, і з правдивими іменами
import { TOPICS } from '../../npc/topics.js';
import { Heard } from './Heard.js';
import { Grammar, sexed } from './Grammar.js';
import { Tales } from './Tales.js';

export { sexed };
// fit — наскільки охочіше беремо слова саме під цей випадок (вдача, винуватець, стосунки), ніж загальні; call — як часто розмова починається зі звертання на ім'я; long — найдовша репліка, знаків; top — після скількох реплік ще доречно відповісти власною пригодою
// ring — через скільки хвилин мовчання телефонна розмова вже інша
export const PICK = { fit: 1.7, call: 0.35, long: 78, top: 3, ring: 0.5 };
// Вдача міняє почуття: боязкого той самий удар лякає, спокійного — дивує
const FEEL = { timid: { angry: 'scared', excited: 'surprised' }, calm: { angry: 'confused', excited: 'joyful', scared: 'surprised' }, bold: { scared: 'surprised' } };
// Кому кажуть гучно й різко, той кричить навіть зі спокійною вдачею
const LOUD = new Set(['fire', 'zap', 'fly']);
// У цих темах говорять про іншого, а не до нього: його звуть на ім'я, а не «ти»
const ABOUT = /^see|^(mourn|won|film|flee)$/;
// Коли болить не вперше, про це згадують
const PAIN = new Set(['hit', 'shoved', 'arrow', 'bone', 'runover', 'fell', 'shot', 'crash', 'gotup']);
const CRY = /^(ouch|oof|scream|faint|effort)$/;

/** Те, що пише бульбашка: без наголосів і знаків для голосу. */
export const plain = t => t.normalize('NFC').replace(/\u0301/g, '').replace(/\*\*|~/g, '').replace(/!{2,}/g, '!').replace(/\*([^*]+)\*/g, '').replace(/\s+/g, ' ').trim();
const sets = B => !B ? {} : Array.isArray(B) ? { _: B } : B;

export class Script {
  /** sexOf — стать людини за номером. */
  constructor(lang, bank, rnd = Math.random, heard = new Heard(), sexOf = id => [2, 6].includes(id % 9) ? 'f' : 'm') {
    this.lang = lang; this.B = bank; this.rnd = rnd; this.heard = heard; this.sexOf = sexOf; this.G = new Grammar(lang, bank, heard, rnd, sexOf); this.T = new Tales(bank.TALES); this.calls = new Map();
  }
  cut(t, mood, tone) { const m = /^<(\w+)(?:\/(\w+))?>/.exec(t); return m ? { text: t.slice(m[0].length), mood: m[1], tone: m[2] } : { text: t, mood, tone }; }
  size(t) { return plain(sexed(t.replace(/^<[^>]+>/, ''), 'f', 'f')).length; }
  /** Із наборів S беремо доречне (fits — ключі наборів), чого гравець давно не чув, і підставляємо імена. */
  word(S, fits, c, extra = []) {
    const L = []; for (const k of ['_', ...fits]) if (S[k]) for (const t of S[k]) if (this.G.can(t, c)) L.push([t, k === '_' ? 1 : PICK.fit]); for (const t of extra) if (this.G.can(t, c)) L.push([t, 1]);
    let s = ''; for (let n = 0; n < 4 && L.length; n++) { const t = this.heard.pick(L, this.rnd); s = this.G.fill(t, c); if (this.size(s) <= PICK.long) return s; L.splice(L.findIndex(q => q[0] === t), 1); } return s;
  }
  /** c: { sex, temper, other — стать другого, me і oid — номери, by — 'me' | 'npc' | '', n — який раз поспіль, x — що знає рушій (sim/simMind.js) } → { text, mood, tone } */
  line(topic, c) {
    const T = TOPICS[topic]; if (topic === 'call') return this.phone(c); const x = c.x || {}, S = sets(this.B.LINES[topic]), oid = c.oid ?? -1, g = { me: c.me ?? -1, you: ABOUT.test(topic) ? -1 : oid, by: oid, to: oid, src: -1, nth: x.c, past: x.past ? x.past[0] : '', gun: x.gun, car: x.car };
    const often = c.n > 2 && S.n, extra = often || !PAIN.has(topic) ? [] : [...x.c > 2 ? this.B.AGAIN : [], ...x.past && x.past[1] < 90 ? this.B.AFTER : []], t = this.word(often ? { _: S.n } : S, often ? [] : [c.by, c.temper, x.rel].filter(Boolean), g, extra); if (!t) return null;
    const q = this.cut(t, LOUD.has(topic) || CRY.test(topic) ? T.m : FEEL[c.temper]?.[T.m] ?? T.m, T.t); q.text = sexed(q.text, c.sex, c.other || 'm'); return q;
  }
  /** Телефоном чути лише одного, тож його репліки йдуть підряд з однієї історії; скінчилася — мовчить. */
  phone(c) {
    const now = this.heard.now(); let C = this.calls.get(c.me); if (!C || now - C.t > PICK.ring) this.calls.set(c.me, C = { L: this.T.of('call'), t: now }); C.t = now; if (!C.L.length) return null;
    const n = this.heard.pick(C.L.map(q => [q, 1]), this.rnd, q => q.t); C.L = n.k; const q = this.cut(n.t, 'auto'); q.text = sexed(q.text, c.sex, 'm'); return q;
  }
  /** Дерева, з яких можна почати. P — привід від npc/converse.js. */
  roots(P) {
    const T = this.T, k = P.e ? P.e.k : '', saw = T.of('saw.' + k), hero = P.e && P.e.by === 0 ? T.of('hero') : [], I = { saw: [...saw, ...hero], recall: [...T.of('recall'), ...saw, ...hero], rumor: T.of('rumor'), mine: T.of('mine.' + k), you: T.of('you'), did: T.of('did'), caught: T.of('caught'), sorry: T.of('sorry.' + (P.ok ? 'yes' : 'no')), reproach: T.of('reproach.' + (P.ok ? 'yes' : 'no')) };
    return I[P.i] || [];
  }
  /** Проходить деревом: що казати, обирає той, чия черга, — зважаючи на вдачу, стосунки й на те, чого гравець ще не чув. s — хто починає. */
  walk(L, P, e, who, temper, rel, s, lead = '') {
    const out = [], sex = who.map(this.sexOf); for (let r = s; L.length; r = 1 - r) {
      const g = { me: who[r], you: who[1 - r], by: e ? e.by : -1, to: e ? e.to : -1, src: P.src, k: e ? e.k : '', nth: 0, hero: this.hero }, ok = L.filter(q => q.w.every(w => w === temper[r] || w === rel || w === 'hero' && (g.by === 0 || g.to === 0)) && this.G.can(q.t, g)); if (!ok.length) break;
      const n = this.heard.pick(ok.map(q => [q, q.w.length ? PICK.fit : 1]), this.rnd, q => q.t); let t = this.G.fill(n.t, g); this.hero = g.hero; if (!out.length) t = this.hail(t, lead, g); const q = this.cut(t, 'auto'); q.role = r; q.text = sexed(q.text, sex[r], sex[1 - r]); out.push(q); L = n.k;
    }
    return out;
  }
  /** Початок розмови: інколи кличе на ім'я; lead — слова перед власною пригодою. */
  hail(t, lead, g) {
    const head = /^<[^>]+>/.exec(t)?.[0] || '', s = t.slice(head.length); if (lead) return head + lead + ' ' + s; const name = this.G.person(g.you, 'v', { me: g.me, you: -1 }); if (s.includes(name) || this.rnd() > PICK.call) return t;
    const w = this.B.KEEP.test(s) || this.proper(s) ? s : s[0].toLowerCase() + s.slice(1); return this.size(name + ', ' + w) > PICK.long ? t : head + name + ', ' + w;
  }
  proper(s) { const w = s.split(/[\s,.!?]/)[0]; for (const q of this.G.N.values()) if (q.includes(w)) return true; return false; }
  /** Розмова двох: P — привід (npc/converse.js), who — [номер, номер], temper — [вдача, вдача], rel — стосунки. Повертає [{ role, text, mood, tone }]. */
  chat(P, who, temper, rel = '') {
    this.hero = undefined; let out = this.walk(this.roots(P), P, P.e, who, temper, rel, 0); if (!out.length) return this.walk(this.T.of('talk'), P, null, who, temper, rel, 0);
    if (P.e2 && out.length % 2 && out.length <= PICK.top) out = [...out, ...this.walk(this.T.of('mine.' + P.e2.k), P, P.e2, who, temper, rel, 1, this.heard.pick(this.T.of('bridge').map(q => [q.t, 1]), this.rnd))]; return out;
  }
}
