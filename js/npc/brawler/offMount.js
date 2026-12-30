// @ скинути вершника
import { smooth } from '../../core/math.js';
import { RID, STY } from '../../combat/config.js';
import { Brawler } from '../Brawler.js';

Object.assign(Brawler.prototype, {
  offKick(f, l) { // чим дістати вершника: впритул коліном, інакше ногою
    const h = this.h, r = Math.random(), k = l < 0.7 ? 'knee' : r < 0.6 ? 'kick' : r < 0.85 ? 'round' : 'punt'; this.seq = null; this.more = 0; const ok = h.strike(k, null, true) || k === 'knee' && h.strike('kick', null, true); if (ok && STY[h.sty] && STY[h.sty].one) this.ran = true; return ok;
  },
  offSide(f, nx, nz) { // уздовж лежачого не підійти — обходить збоку
    const F = f.fwd, c = nx * F[0] + nz * F[2], s = nz * F[0] - nx * F[2]; return smooth(RID.axis[0], RID.axis[1], Math.abs(c)) * 1.3 * (Math.abs(s) < 0.05 ? (this.h.id & 1 ? 1 : -1) : Math.sign(s * c));
  },
});
