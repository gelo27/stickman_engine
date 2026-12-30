// @ пістолети на землі
import { V, add, hyp, qrot } from '../core/math.js';
import { BOX } from '../physics/Shape.js';
import { FARM } from '../human/rig.js';
import { ARMS } from '../combat/weapons.js';
import { LEVEL } from '../level/config.js';
import { makeBall } from '../level/makeBall.js';
import { DT, Sim } from './Sim.js';
import { PACK } from '../npc/config.js';

Object.assign(Sim.prototype, {
  gunItem(p, v, n) { // пістолет на підлозі: справжнє тіло, що падає, брязкає й лягає на бік; людям під ногами не заважає
    this.spare(); const b = makeBall(this.w, p, v, 0.05, 0.9), I = 1 / 0.004; b.shapes.length = 0; b.add(BOX, { h: [0.016, 0.105, 0.062], mu: 0.65, rest: 0.18 }); b.ii[0] = b.ii[1] = b.ii[2] = I; b.updJ(); b.tag = 'gun'; b.kind = 5; b.rad = 0.09; b.size = 0.17; b.angDamp = 1.2; b.touch = 9; b.fuse = PACK.life; b.ammo = n; b.w[0] = 4 * Math.random() - 2; b.w[1] = 6 * Math.random() - 3; b.w[2] = 6 * Math.random() - 3; for (const q of b.shapes) q.update(); return b;
  },
  dropGun(h) { // випав із руки
    const n = h.npc, k = n ? Math.max(3, n.ammo) : ARMS[1].mag, F = h.b[FARM + 2 * h.gh], p = h.hand(h.gh).slice(); h.gun = false; h.gh = 1; h.aim = null; if (n) { n.ammo = 0; n.dl = null; } const b = this.gunItem(p, [F.v[0] * 0.6 + Math.random() - 0.5, F.v[1] * 0.5 + 0.8, F.v[2] * 0.6 + Math.random() - 0.5], k); b.place(add(p, qrot(F.q, V(0, -0.09, 0.015))), F.q); b.thr = h; return b;
  },
  gunsTick() { // раз на 8 тіків: лежить свій час; гравець, що йде повз, забирає набої
    const me = this.me; for (const b of LEVEL.balls) { if (b.kind !== 5) continue; b.fuse -= 8 * DT; if (b.fuse < 0 || b.p[1] < -3 || (!(b.ammo > 0) && b.fuse < PACK.life - 9)) { this.spend(b); continue; } const c = me.com; if (b.ammo > 0 && b.fuse < PACK.life - 0.7 && me.state === 'stand' && Math.abs(b.p[1] - me.gy) < 0.6 && hyp(b.p[0] - c[0], b.p[2] - c[2]) < 0.8 && (!b.who || b.who === me || !b.who.npc || b.who.npc.it !== b)) { me.mag[1] = ARMS[1].mag; this.emit('pick', Array.from(b.p), 1); this.spend(b); } }
  },
});
