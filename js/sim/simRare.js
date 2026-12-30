// @ рідкісні події
import { hyp } from '../core/math.js';
import { FIGHT } from '../combat/config.js';
import { Sim } from './Sim.js';

Object.assign(Sim.prototype, {
  rare(k, T, ask) { const R = this.rare_ || (this.rare_ = {}), t = this.w.time; if (t - (R[k] ?? -99) < T && t >= (R[k] ?? -99)) return false; if (!ask) R[k] = t; return true; }, // рідкісний прийом проти гравця: щоб не набридав
  gangs() { // двоє чи більше проти одного: хтось заходить за спину
    for (const f of this.humans) { if (f.off || f.state !== 'stand' || f.grBy || f.gr || f.gaT > this.w.time) continue; let b = null, k = 0, bs = 9, busy = false; for (const n of this.npcs) { if (!n.br || n.foe !== f || n.h.state !== 'stand') continue; k++; if (n.br.fl > 0) busy = true; if (n.h.sty === 'box' || n.h.sty === 'coward' || n.h.pu || n.h.injA) continue; const x = n.h.com[0] - f.com[0], z = n.h.com[2] - f.com[2], l = hyp(x, z) || 1, s = (x * f.fwd[0] + z * f.fwd[2]) / l + 0.2 * l; if (s < bs) { bs = s; b = n; } } if (k > 1 && b && !busy) { b.br.fl = FIGHT.flank; b.br.fs = 0; } }
  },
});
