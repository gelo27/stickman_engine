// @ струм по ланцюжку
import { V, sub, norm } from '../core/math.js';
import { CHEST } from '../human/rig.js';
import { ZCH } from '../combat/config.js';
import { Sim } from './Sim.js';

let ZID = 0;

Object.assign(Sim.prototype, {
  current() { // струм по ланцюжку
    let any = false; const H = this.humans; for (const h of H) if (!h.off && h.nm.zap) { any = true; break; } if (!any) return;
    for (const h of H) { const z = h.nm.zap; if (!z || h.off || z.t < 0.05 || z.t > z.time - 0.05) continue; z.id ||= ++ZID; h.zid = z.id; if (h.kin) h.shapesNow();
      for (const o of H) { if (o === h || o.off || o.zid === z.id || o.nm.zap || Math.abs(o.com[0] - h.com[0]) > ZCH.far || Math.abs(o.com[2] - h.com[2]) > ZCH.far) continue; if (o.kin) o.shapesNow(); const p = h.touching(o, ZCH.gap); if (!p) continue;
        this.free(o); if (o.nap) o.rouse(); o.zid = z.id; const T = o.player ? ZCH.me : Math.max(ZCH.min, z.time * ZCH.keep), d = norm(sub(o.com, h.com)); o.nm.send('electrocute', { time: T, id: z.id }); if (!o.nm.zap) continue; o.nm.zap.t = 0; const J = o.player ? 10 : 16; o.b[CHEST].impulse(V(d[0] * J, 8, d[2] * J)); if (o.npc && !o.nm.dead) o.npc.scare(h.com, 4); this.emit('zapjump', Array.from(p), o.id); } }
  },
});
