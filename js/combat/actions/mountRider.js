// @ влучання у того, хто сидить зверху
import { V, hyp, clamp } from '../../core/math.js';
import { PELVIS, CHEST } from '../../human/rig.js';
import { Human } from '../../human/Human.js';
import { MV } from '../moves.js';
import { RID } from '../config.js';

Object.assign(Human.prototype, {
  astride() { return this.mt_ !== null && this.mt_ !== undefined && this.state === 'kneel'; },
  rideHit(by, n, J, q) { // у вершника влучили
    const m = this.mt_, leg = !!MV[q.kind].leg; m.p = null; m.ask = 0; m.jl = RID.jolt; m.hurt = (m.hurt || 0) + clamp(J / (leg ? 105 : 60), 0.4, 1.4); if (m.hurt < RID.hold[this.player ? 0 : 1]) return; const f = m.f, l = hyp(n[0], n[2]) || 1, P = RID.push[this.player ? 0 : 1]; this.unmount(-1); if (this.state === 'kneel') { this.why = 'збили'; this.go('fall', 'збили з нього'); }
    for (const [b, w] of [[CHEST, 0.6], [PELVIS, 0.4]]) this.b[b].impulse(V(n[0] / l * P * w, 16 * w, n[2] / l * P * w)); this.calm = Math.min(this.calm, this.player ? 0.6 : 0.35); if (!this.player) this.stun = Math.max(this.stun, 0.25); f.st = Math.min(f.st, 0.3); void by;
  },
});
