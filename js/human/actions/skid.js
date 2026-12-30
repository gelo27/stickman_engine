// @ руки й ноги на гідроциклі
import { Z3, V, set3, add, sub, hyp, len, clamp, qrot } from '../../core/math.js';
import { Human } from '../Human.js';

Object.assign(Human.prototype, {
  skidAt(i, out) { const K = this.skd, v = K.v, u = add(v.b.p, qrot(v.b.q, V(K.s * 0.95, 0.05 - v.T.y, K.z + (i ? -1 : 1) * 0.17 * K.s))); return set3(out, u); },
  skidArms(dt, used) { // тягнеться до полоза, підстрибує, повисає; довго не втримається, а різкий маневр скине одразу
    const K = this.skd, v = K.v, p = this.bp_ || (this.bp_ = Z3()); K.t += dt; const got = this.hold[0] && this.hold[0].A === v.b || this.hold[1] && this.hold[1].A === v.b; if (got) { this.skd = null; return; } this.skidAt(0, p); const h = p[1] - this.gy; if (K.t > 1.6 || this.state !== 'stand' && this.state !== 'fall' || this.stun > 0 || h > 3.1 || hyp(p[0] - this.com[0], p[2] - this.com[2]) > 1.5) { this.skd = null; return; }
    if (!K.j && h > 1.55) { K.j = true; const x = p[0] - this.com[0], z = p[2] - this.com[2], u = Math.max(1.2, v.b.v[1] + 0.9); for (const b of this.b) { b.v[0] += clamp(x * 2, -1.5, 1.5); b.v[1] += u; b.v[2] += clamp(z * 2, -1.5, 1.5); } this.go('fall', 'стрибає за полоз'); }
    let n = 0; for (let i = 0; i < 2; i++) { this.skidAt(i, p); this.armTo(i, p, 1, 2.2); used[i] = 1; if (len(sub(p, this.hand(i))) < 0.2) n |= 1 << i; } if (K.j && n) { if (this.state === 'stand') this.go('fall', 'висить'); for (let i = 0; i < 2; i++) { this.skidAt(i, p); if (len(sub(p, this.hand(i))) > 0.34) continue; this.take(i, v.b, p, 1000); const j = this.hold[i]; j.auto = true; j.age = 0; j.life = 5 + 9 * Math.random(); } this.sub = 'висить'; this.passP = v.b; this.passPT = 0.8; v.b.wake(); }
  },
});
