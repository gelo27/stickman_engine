// @ переломи
import { hyp, len } from '../../core/math.js';
import { TUNE, HEAD, UARM, THIGH, NB, J_NECK } from '../rig.js';
import { Human } from '../Human.js';
import { HP } from '../STICKMAN_MOTION.js';
import { WND } from '../config.js';
import { BONES, BONE, boneWhy } from '../bones.js';

Object.assign(Human.prototype, {
  boneTick(dt) {
    const S = this.w.sim, N = this.nm, B = this.b, P = this.pk, F = this.fr, J = this.ci, k = Math.exp(-dt / BONE.tau), hold = Math.exp(-dt / 0.5), kd = Math.exp(-dt / BONE.dv); this.nk = this.nk * k + len(this.j[J_NECK].pi) / (this.w.h || 1 / 480) * dt / BONE.tau;
    const live = TUNE.mortal && S && !N.dead && !this.off && !(this.safe > 0) && !(S.test && !S.test.T.life) && this.t > this.bnT; { const v = this.vel; this.bnV = Math.max(this.bnV * Math.exp(-dt / 0.12), Math.sqrt(v[0] * v[0] + v[1] * v[1] + v[2] * v[2])); } let nw = 0; if (this.rd !== null) this.rideT = this.w.time; else if (this.vel[1] < -5) this.dropT = this.w.time;
    for (let i = 0; i < 14; i++) {
      let p; if (i < NB) { const b = B[i]; p = b.press = b.press * k + b.imp / BONE.tau; b.imp = 0; } else p = i === BONE.neck ? this.rd !== null ? 0 : this.nk : hyp(J[0], J[1], J[2]);
      const L = BONES[i], x = p / L[1] * (N.cush > 0 ? Math.sqrt(N.soft) : 1), o = P[i]; if (x <= o) { P[i] = o * hold; continue; } P[i] = x; if (!live || x < BONE.safe || N.dead) continue; const at = q => L[2] * Math.pow(Math.max(0, q - BONE.safe), 1.35), d = at(x) - at(o), hd = i === HEAD || i === BONE.neck; if (d > 1e-4) { this.pain = Math.min(1.6, this.pain + d * 1.2); this.cause = boneWhy(this, i); this.causeT = this.w.time; if (this.harm(d, hd ? 'голова' : 'груди', 1 / HP.me)) continue; }
      if (x > 1 && i !== BONE.organs && !(F[i] > 0)) { F[i] = this.player ? BONE.mend : BONE.npcMend; this.frA = true; nw++; S.emit('bone', Array.from(B[i < NB ? i : HEAD].p), i, this.id); this.pain = Math.min(1.6, Math.max(this.pain, 0.7) + 0.2); if (hd) this.stun = Math.max(this.stun, 2.5); if (i >= UARM && i < NB) { this.maim(i, 1.05); if (i >= THIGH && this.state === 'stand') { this.release(); this.why = 'нога зламана'; this.knock(); } } }
    }
    for (let i = 0; i < 3; i++) J[i] *= kd; if (!this.frA) return; let any = false; // перелом тримається, поки не зросте: нога кульгає, рука не слухається, ребра й таз не дають розігнатись
    for (let i = 0; i < 13; i++) { if (!(F[i] > 0)) continue; if (!N.dead) F[i] -= dt * TUNE.recover; if (F[i] > 0) any = true; else { F[i] = 0; continue; } if (i >= UARM && i < NB) { const leg = i >= THIGH, r = (leg ? i >= THIGH + 2 : i >= UARM + 2) ? 1 : 0, q = (leg ? 2 : 0) + r; this.inj[q] = Math.max(this.inj[q], this.player ? WND.cap : F[i] > BONE.npcMend - 14 ? 0.7 : 0.5); this.injA = true; if (leg) this.limp[r] = Math.max(this.limp[r], this.player ? 0.62 : 0.8); } else if (i < HEAD) this.pain = Math.max(this.pain, 0.3); } this.frA = any;
  },
  unbreak(a = 0.15) { this.fr.fill(0); this.pk.fill(0); this.ci.fill(0); this.frA = false; this.nk = 0; this.cause = ''; this.bnT = this.t + a; for (const b of this.b) b.imp = b.press = 0; },
  bones() { let m = 0; if (this.frA) for (let i = 0; i < 13; i++) if (this.fr[i] > 0) m |= 1 << i; return m; }, // що зламано, бітами — для екрана
});
