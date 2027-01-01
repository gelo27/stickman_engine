// @ пам'ять натовпу: хто що побачив, хто з ким ладнає і що кожен знає про подію, про яку говорить
import { hyp } from '../core/math.js';
import { TALK, CHAT } from '../npc/topics.js';
import { Memory } from '../npc/Memory.js';
import { Sim } from './Sim.js';

// Яку пригоду рахує тема: «це вже третій раз!»
const KIND = { hit: 'hit', shot: 'shot', arrow: 'shot', fire: 'fire', zap: 'zap', webbed: 'web', freed: 'web', held: 'held', fly: 'fly', runover: 'runover', swim: 'swim', fell: 'fell', trip: 'fell', bonk: 'fell', gotup: 'fell', woke: 'ko', jacked: 'jacked', crash: 'crash', seeBoom: 'boom', seeFire: 'fire', seeKo: 'ko', seeCrash: 'crash', seeFall: 'fell', seeZap: 'zap', seeFight: 'fight' };
// merge — за скільки секунд однакові події зливаються в одну; loud — як далеко чути вибух; near — так близько помічають і спиною; who — скільки секунд пам'ятають, хто саме штовхнув
const SEEN = { merge: 8, loud: 30, near: 4, who: 6 };

Object.assign(Sim.prototype, {
  mindOf(h) { return h.mem || (h.mem = new Memory(h.id)); },
  /** Сталася подія k з h (null — ні з ким) через by: її запам'ятають учасники й ті, хто бачив. */
  news(h, k, by = null, at = null) {
    const N = this.tnews, t = this.w.time, o = by && by !== h ? by.id : -1; for (let i = N.length - 1; i >= 0 && t - N[i].t < SEEN.merge; i--) { const e = N[i]; if (e.k === k && e.h === h) { e.t = t; if (e.by < 0) e.by = o; return; } }
    const e = { id: ++this.newsN, k, h, by: o, to: h ? h.id : -1, t }, p = at || (h ? h.com : null); N.push(e); if (N.length > 12) N.shift(); this.tally[k] = (this.tally[k] || 0) + 1;
    for (const g of this.humans) { if (g.off || g.fz || g.player) continue; if (g !== h && g !== by) { if (p === null || g.ko > 0 || g.nm.dead) continue; const d = hyp(g.com[0] - p[0], g.com[2] - p[2]); if (d > (k === 'boom' ? SEEN.loud : TALK.see) || k !== 'boom' && d > SEEN.near && !g.sees(p)) continue; } this.mindOf(g).add(e); }
  },
  /** Хто щойно зачепив людину: на нього й думають. */
  blame(h, sec = SEEN.who) { const k = h.tk; return k !== null && k.hitBy >= 0 && this.w.time - k.hitT < sec ? this.humans[k.hitBy] : null; },
  /** Стосунки двох: n — скільки разів говорили, f — приязнь −1…1, q — коли посварилися. */
  bond(a, b) { const k = a.id < b.id ? a.id * 1000 + b.id : b.id * 1000 + a.id; let B = this.bonds.get(k); if (!B) this.bonds.set(k, B = { n: 0, f: 0, q: -999 }); return B; },
  /** Приязнь двох росте (f > 0) чи псується (f < 0); від сильної образи вони посварені. */
  befriend(a, b, f) { if (!a || !b || a.player || b.player) return; const B = this.bond(a, b); B.f = Math.max(-1, Math.min(1, B.f + f)); if (f <= -0.3) B.q = this.w.time; else if (f >= 0.2) B.q = -999; },
  foes(a, b) { return this.w.time - this.bond(a, b).q < CHAT.quarrel; },
  /** Що той, хто говорить, знає про подію: це екран вплітає в репліку. c — котрий раз із ним таке, all — котрий раз за гру, past — попередня пригода, gun і car — зброя гравця й транспорт, rel — стосунки */
  facts(h, topic, o) {
    const M = this.mindOf(h), k = KIND[topic], me = this.me, v = (h.rd || (o && o.rd) || me.rd), B = o && !o.player && o !== h ? this.bond(h, o) : null;
    return { c: k ? M.n[k] || 0 : 0, all: k ? this.tally[k] || 0 : 0, past: M.last(this.w.time, k), gun: me.vis | 0, car: v ? v.v.kind : '', rel: B === null ? '' : this.foes(h, o) ? 'foe' : B.f > 0.25 ? 'friend' : B.n > 0 ? 'met' : '' };
  },
});
