// @ клас VoiceClient: замовляє фрази в потоку мовлення й пам'ятає готові
import { OUT_RATE } from './airway/dsp.js';
import { VoiceStream } from './VoiceStream.js';

// keep — скільки готових фраз тримати (одна ≈ 0,5 МБ), patience — скільки мс мовчання потоку терпимо, piece — шматок звуку в секундах, margin — запас на повільний пристрій,
// slow — повільніше за це (секунд роботи на секунду звуку) голоси вимикаються, лишаються написи
export const VOICE = { keep: 12, patience: 12000, piece: 0.35, margin: 1.4, slow: 1.35 };

export class VoiceClient {
  constructor(keep = VOICE.keep) { this.keep = keep; this.C = new Map(); this.J = new Map(); this.id = 0; this.pace = 0.5; this.n = 0; this.W = null; this.off = typeof Worker === 'undefined'; this.t = 0; }
  get tired() { return this.off || (this.n > 2 && this.pace > VOICE.slow); } // пристрій не встигає говорити
  warm(lang) { this.line({ text: lang === 'en' ? 'Hey, you!' : 'Ану, привіт!', lang, id: 0 }, 2); } // перша фраза рахується довше, тож хай це буде німа
  worker() {
    if (this.W || this.off) return this.W; try { this.W = new Worker(new URL('./voiceWorker.js', import.meta.url), { type: 'module' }); } catch (e) { this.off = true; console.warn(e); return null; }
    this.W.onmessage = e => this.got(e.data); this.W.onerror = e => { e.preventDefault?.(); this.drop(); }; return this.W;
  }
  drop() { this.W?.terminate(); this.W = null; if (++this.fails > 2) this.off = true; for (const [id, j] of this.J) { j.s.end(false); this.J.delete(id); } this.C.clear(); }
  fails = 0;
  /** Фраза як VoiceStream; готова чи замовлена раніше повертається одразу. rank: 0 — терміново, 1 — звичайна, 2 — наперед. */
  line(l, rank = 1) {
    const key = [l.lang, l.id, l.sex, l.mood, l.tone, l.text].join('|'), c = this.C.get(key); if (c && !c.failed) { this.C.delete(key); this.C.set(key, c); if (!c.done && rank < c.rank) { c.rank = rank; this.W?.postMessage({ id: c.id, rank }); } return c; }
    const s = new VoiceStream(OUT_RATE), W = this.worker(); s.rank = rank; s.key = key; if (!W) { s.end(false); return s; } s.id = ++this.id; this.J.set(s.id, { s }); this.C.set(key, s); W.postMessage({ id: s.id, rank, line: l }); this.wait();
    if (this.C.size > this.keep) for (const [k, v] of this.C) if (v.done) { this.C.delete(k); break; } return s;
  }
  forget(s) { if (s.done) return; this.J.delete(s.id); this.C.delete(s.key); this.W?.postMessage({ id: s.id, cancel: true }); s.end(false); }
  /** Чи можна вже починати, щоб не урвалось на півслові. */
  can(s) { if (s.done) return !s.failed; if (!s.ready) return false; const made = s.ready / s.rate, p = VOICE.margin * this.pace; return made >= Math.max(0.04, VOICE.piece * p) + Math.max(0, (s.sec - made) * (p - 1)); }
  wait() { clearTimeout(this.t); if (this.J.size) this.t = setTimeout(() => this.drop(), VOICE.patience); }
  got(m) {
    const j = this.J.get(m.id); this.wait(); if (!j) return; const s = j.s;
    if (m.length) s.open(m.length); else if (m.part) s.add(m.part); else { this.J.delete(m.id); if (m.done) { this.n++; if (this.n > 1) this.pace += (m.pace - this.pace) * 0.5; } else { console.warn('голос:', m.error); this.C.delete(s.key); } s.end(!!m.done); this.wait(); }
  }
}
