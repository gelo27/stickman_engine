// @ розбіг
import { hyp } from '../../core/math.js';
import { STY, FIGHT } from '../../combat/config.js';
import { Walker } from '../Walker.js';

Object.assign(Walker.prototype, {
  // ---- розбіг: забіяка — плечем чи ногами, борець — в обхват
  charge(l, f, sim) {
    const h = this.h, T = STY[h.sty]; if (!T || !T.run || this.chN === this.foe && this.chT > h.t || l < (hyp(h.vel[0], h.vel[2]) > 2.5 ? 2.0 : 2.8) || l > 4.6 || f.state !== 'stand' || h.state !== 'stand' || h.calm < 0.7) return false; this.chN = this.foe; this.chT = h.t + 5; if (Math.random() > T.run.p || (f.player && !sim.rare('low', FIGHT.me, true)) || Math.abs(f.gy - h.gy) > 0.25) return false;
    const x = f.com[0] - h.com[0], z = f.com[2] - h.com[2], r = h.w.ray([h.com[0], h.gy + 0.55, h.com[2]], [x / l, 0, z / l], l, { skip: h, skip2: f }); if (r) return false; const k = T.run.tackle ? 'tackle' : Math.random() < T.run.ram ? 'ram' : 'fly'; if (!h.rush(k, f)) return false; if (f.player) sim.rare('low', FIGHT.me); return true;
  },
  // вдарив — і навтьоки
  bolt() { const f = this.foe; this.quit(); this.mad = 0; if (f) this.scare(f.com, 6); },
});
