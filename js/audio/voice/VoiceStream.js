// @ клас VoiceStream: фраза, що ще рахується; грає вже готове, решту підхоплює на ходу
const JOIN = 120, RELEASE = 0.03; // JOIN — на скількох семплах один шматок переходить у наступний, RELEASE — за скільки секунд стихає обірваний голос

export class VoiceStream {
  constructor(rate) { this.rate = rate; this.length = 0; this.ready = 0; this.done = false; this.failed = false; this.data = null; this.L = new Set(); } // L — хто чекає на нові семпли
  get sec() { return this.length / this.rate; }
  open(length) { this.length = length; this.data = new Float32Array(length); this.tell(); }
  add(part) { this.data.set(part, this.ready); this.ready += part.length; this.tell(); }
  end(ok) { if (this.done) return; this.done = true; this.failed = !ok; this.tell(); }
  tell() { for (const f of [...this.L]) f(); }
  /** Грає у вузол out з часу start; speed — швидкість (у сповільненому часі голос нижчий). Повертає { stop, end }: end — коли фраза скінчиться. */
  play(ac, out, start, speed, over) {
    const S = new Set(), g = ac.createGain(), P = { end: start + this.sec / speed, stop, dead: false }; g.connect(out); let from = 0, origin = start;
    const finish = () => { if (P.dead || !this.done || S.size) return; P.dead = true; this.L.delete(next); g.disconnect(); over?.(); };
    const next = () => {
      const last = this.done, end = last ? this.ready : this.ready - JOIN; if (P.dead) return; if (end - from <= (last ? 0 : 2 * JOIN)) { if (last) finish(); return; } // хвіст шматка чекає на наступний: вони перетікають один в одного
      const n = end - from + (last ? 0 : JOIN), b = ac.createBuffer(1, n, this.rate), d = b.getChannelData(0); d.set(this.data.subarray(from, from + n)); for (let i = 0; i < JOIN; i++) { if (from) d[i] *= i / JOIN; if (!last) d[n - JOIN + i] *= 1 - i / JOIN; }
      const at = from / this.rate / speed; origin = Math.max(origin, ac.currentTime + 0.005 - at); P.end = origin + this.sec / speed; // не встигли порахувати — решта фрази зсувається, нічого не губиться
      const s = ac.createBufferSource(); s.buffer = b; s.playbackRate.value = speed; s.connect(g); s.onended = () => { S.delete(s); s.disconnect(); finish(); }; S.add(s); s.start(origin + at); from = end;
    };
    const self = this; function stop() { if (P.dead) return; P.dead = true; self.L.delete(next); const t = ac.currentTime; P.end = t; g.gain.setValueAtTime(1, t); g.gain.linearRampToValueAtTime(0, t + RELEASE * 0.8); for (const s of S) { s.onended = null; try { s.stop(t + RELEASE); } catch (_) { } } setTimeout(() => g.disconnect(), 90); }
    this.L.add(next); next(); return P;
  }
}
