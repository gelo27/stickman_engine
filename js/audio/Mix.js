// @ клас Mix: змішувач двигунів
import { KIND, Motor } from './Motor.js';

export const SQ = 1.2; // гучність писку проти мотора
// Місце транспорту в загальному міксі: він тло, а постріли й удари — попереду.
// own — своя машина, other — чужі (їх ще тихішає відстань), ev — електричні, вони й так тихі; calm — частка гучності мотора, коли машина їде рівно, а не розганяється;
// duck — до якої частки мотор відступає під пострілом чи вибухом, back — за скільки секунд вертається; loud — які звуки його відсувають
export const CAR = { own: 0.4, other: 0.5, ev: 0.55, calm: 0.55, duck: 0.45, back: 0.45, loud: new Set(['pistol', 'rifle', 'shotgun', 'mg', 'boom', 'launch', 'tshot', 'gvshot', 'crash', 'webbm']) };

// змішувач: голос на кожну машину поблизу; рахує на половинній частоті й розтягує гладкою кривою, тож сповільнений час сам робить звук нижчим
export const NF = 16; // поля голосу: номер, вид, гучність, доплер, оберти, газ, км/год, гальмо, ковзання, м'який ґрунт, сигнал, стан, перемикання, вихід, км/год ведучих коліс, ухил угору; старший біт стану — поряд
export class Mix {
  constructor(sr) { this.sr = sr; this.isr = sr >= 32000 ? sr / 2 : sr; this.V = new Map(); this.rate = 1; this.age = 0; for (const k of KIND) new Motor(this.isr, k, 0); }
  set(d) { // d[0] — швидкість часу, далі голоси
    this.age = 0; this.rate = Math.max(0.3, d[0]); for (const v of this.V.values()) v.gt = 0;
    for (let i = 1; i + NF <= d.length; i += NF) { let v = this.V.get(d[i]); if (!v) this.V.set(d[i], v = { m: new Motor(this.isr, KIND[d[i + 1]], d[i]), g: 0, gt: 0, dp: 1, dt: 1, o: 0, b: new Float32Array(32), n: 32, ph: 1, x: [0, 0, 0, 0] }); const I = v.m.I, s = d[i + 11]; v.gt = d[i + 2]; v.dt = d[i + 3] || 1; v.o = d[i + 13]; I.rpm = d[i + 4]; I.thr = d[i + 5]; I.v = d[i + 6]; I.brk = d[i + 7]; I.skid = d[i + 8]; I.ls = d[i + 9]; I.horn = d[i + 10]; I.on = s & 3; I.near = s & 4; I.sh = d[i + 12]; I.w = d[i + 14]; I.up = d[i + 15]; }
  }
  render(O, n) { // O — моно-канали; куди поставити машину в просторі, вирішує той, хто слухає
    for (const o of O) o.fill(0); this.age += n / this.sr; const mute = this.age > 0.6, sr = this.isr / this.sr * this.rate, kg = 1 - Math.exp(-1 / (0.03 * this.sr)), kd = 1 - Math.exp(-n / (0.04 * this.sr));
    for (const v of this.V.values()) {
      v.dp += (v.dt - v.dp) * kd; const L = O[v.o] || O[0], st = sr * v.dp, gt = mute ? 0 : v.gt, m = v.m; if (gt < 1e-3 && v.g < 1e-3) { v.g = 0; if (!m.I.on) m.mode = 'off'; continue; } if (m.quiet) { v.g = gt; continue; }
      const x = v.x; let ph = v.ph;
      for (let i = 0; i < n; i++) {
        ph += st; while (ph >= 1) { ph -= 1; if (v.n >= 32) { m.block(v.b, 32); v.n = 0; } x[0] = x[1]; x[1] = x[2]; x[2] = x[3]; x[3] = v.b[v.n++]; }
        const c1 = 0.5 * (x[2] - x[0]), c2 = x[0] - 2.5 * x[1] + 2 * x[2] - 0.5 * x[3], c3 = 0.5 * (x[3] - x[0]) + 1.5 * (x[1] - x[2]); v.g += (gt - v.g) * kg; L[i] += (((c3 * ph + c2) * ph + c1) * ph + x[1]) * v.g;
      }
      v.ph = ph;
    }
  }
}
