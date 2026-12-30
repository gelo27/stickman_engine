// @ свист куль
import { hyp, lerp } from '../../core/math.js';
import { TMB } from '../../human/config.js';
import { Walker } from '../Walker.js';

Object.assign(Walker.prototype, {
  whizz(by, d) { // куля свиснула поруч
    const h = this.h, m = this.mode, N = TMB.npc; if (this.rl_ || this.rlT > 0 || this.T.nerve < N.nerve || h.state !== 'stand' || h.nm.dead || h.stun > 0 || !(m === '' || m === 'duel' || m === 'flee' || m === 'pick' || m === 'watch') || this.dl && this.dl.ph === 'hid' || h.grBy || h.gr || h.agent && h.agent !== this.br) return; this.rlT = 0.8; if (Math.random() > (m === 'duel' ? N.duel : N.flee)) return; this.rl_ = { t: lerp(N.see[0], N.see[1], Math.random()), d: [d[0], 0, d[2]] };
  },
  rollMind(dt) { // чи пора котитись; true — котиться, решта думок чекає
    const h = this.h, N = TMB.npc, q = this.rl_; if (this.rlT > 0) this.rlT -= dt; if (h.tmb !== null) { h.want[0] = h.want[1] = 0; h.act = null; return true; } if (h.state !== 'stand') { this.rl_ = null; return false; }
    if (q && (q.t -= dt) <= 0) { this.rl_ = null; const l = hyp(q.d[0], q.d[2]) || 1, D = this.dl, sx = q.d[2] / l, sz = -q.d[0] / l; let s = Math.random() < 0.5 ? 1 : -1, bx = 0, bz = 0; if (D && D.cv) { bx = D.cv.x - h.com[0]; bz = D.cv.z - h.com[2]; const e = hyp(bx, bz) || 1; s = Math.sign(bx * sx + bz * sz) || s; bx *= 0.6 / e; bz *= 0.6 / e; } else if (this.mode === 'flee') { bx = q.d[0] / l * 0.8; bz = q.d[2] / l * 0.8; s = Math.sign(h.vel[0] * sx + h.vel[2] * sz) || s; }
      for (const k of [s, -s]) if (h.rollTo(sx * k + bx, sz * k + bz)) { this.rlT = lerp(N.cd[0], N.cd[1], Math.random()); return true; } }
    const b = this.nd; if (b && this.from === b.p && b.kind === 1 && !b.own && b.fuse < N.fuse[1] && b.fuse > N.fuse[0] && this.rlN !== b && this.T.nerve >= N.nerve) { const x = h.com[0] - b.p[0], z = h.com[2] - b.p[2], l = hyp(x, z) || 1; if (l < N.nade && b.p[1] - h.gy < 0.4) { this.rlN = b; if (Math.random() < N.luck && h.rollTo(x / l + (this.dir ? this.dir[0] * 0.5 : 0), z / l + (this.dir ? this.dir[1] * 0.5 : 0))) return true; } } return false;
  },
});
