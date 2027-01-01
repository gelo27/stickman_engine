// @ телефони на землі
import { V, add, hyp, qrot } from '../core/math.js';
import { BOX } from '../physics/Shape.js';
import { FARM } from '../human/rig.js';
import { PHONE } from '../human/config.js';
import { LEVEL } from '../level/config.js';
import { makeBall } from '../level/makeBall.js';
import { Sim } from './Sim.js';

Object.assign(Sim.prototype, {
  phoneItem(h, i, up = 0.5) { // телефон вислизнув із руки: справжнє тіло, людям під ногами не заважає
    this.free(h); const F = h.b[FARM + 2 * i], p = h.hand(i).slice(), R = () => Math.random() - 0.5, b = makeBall(this.w, p, [F.v[0] * 0.6 + R() * 0.5 + h.fwd[0] * 0.3, F.v[1] * 0.4 + up, F.v[2] * 0.6 + R() * 0.5 + h.fwd[2] * 0.3], 0.05, 0.5), I = 1 / 0.0022;
    b.shapes.length = 0; b.add(BOX, { h: [0.040, 0.080, 0.014], mu: 0.6, rest: 0.2 }); b.ii[0] = b.ii[1] = b.ii[2] = I; b.updJ(); b.tag = 'phone'; b.kind = 8; b.rad = 0.08; b.size = 0.14; b.angDamp = 1.1; b.touch = 9; b.fuse = PHONE.life; for (let k = 0; k < 3; k++) b.w[k] = R() * 9; b.place(add(p, qrot(F.q, V(0, -0.05, 0.03))), F.q); for (const q of b.shapes) q.update(); return b;
  },
  phoneRoom(film) { // чи є ще місце для одного телефона в натовпі; дивину знімати може трохи більше людей
    let n = 0, all = 0; for (const q of this.npcs) { if (q.h.off) continue; all++; if (q.h.ph !== null && q.h.ph.mode) n++; } const R = PHONE.room; return n + 1 <= R[0] + R[1] * all + (film ? R[2] : 0);
  },
  mayCall() { return !(this.w.time < this.callT); },
  called() { const H = PHONE.hush; this.callT = this.w.time + H[0] + (H[1] - H[0]) * Math.random(); },
  phonesLie() { let n = 0; for (const b of LEVEL.balls) if (b.kind === 8) n++; return n; },
  phonesTick(dt) { for (const b of LEVEL.balls) if (b.kind === 8 && ((b.fuse -= dt) < 0 || b.p[1] < -3)) this.spend(b); },
  loudAt(p, by) { const L = this.loud || (this.loud = { p: [0, 0, 0], t: -99, by: null, n: 0 }); for (let i = 0; i < 3; i++) L.p[i] = p[i]; if (this.w.time - L.t > 6) L.n++; L.t = this.w.time; L.by = by; }, // останній гучний звук: хто далеко, обертається й знімає
  filming(o) { let n = 0; for (const q of this.npcs) { const P = q.h.ph; if (P !== null && P.aim !== null && P.aim === o && !q.h.off) n++; } return n; },
  seen(h, p, far) { const x = p[0] - h.com[0], y = p[1] - h.gy - 1.6, z = p[2] - h.com[2], l = hyp(x, y, z); return l < 0.5 || l < far && !this.w.ray([h.com[0], h.gy + 1.6, h.com[2]], [x / l, y / l, z / l], l - 0.3, { staticOnly: true }); },
});
