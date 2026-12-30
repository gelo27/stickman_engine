// @ стріляє впритул
import { V, sub, dot, cross, len, norm, clamp, lerp, qrot } from '../../core/math.js';
import { PELVIS, CHEST } from '../../human/rig.js';
import { PTB, ROLL_ } from '../../combat/config.js';
import { Walker } from '../Walker.js';

Object.assign(Walker.prototype, {
  pressed(dt, f, D, l) { // удари збивають, та поки зброя в руках — не здається
    const h = this.h; if (D.mt !== h.mtBy) { D.mt = h.mtBy; if (h.mtBy) { D.cd = Math.max(D.cd, lerp(PTB.prep[0], PTB.prep[1], Math.random())); D.n = 0; } } if (D.fl > 0) { D.fl -= dt; D.cd = Math.max(D.cd, 0.05); return false; }
    return true;
  },
  grit(dt, l) { // поки зброя в руках — тримається: не ціпеніє від кожного удару, перевертається на спину й не поспішає вставати під ногу
    const h = this.h, D = this.dl; if (h.stun > 0 || h.state !== 'down' && h.state !== 'fall') return; if ((h.mtBy || l < PTB.stay[0]) && h.calm < PTB.calm) h.calm = Math.min(PTB.calm, Math.max(h.calm, 0.3) + 1.2 * dt);
    if (h.state !== 'down') return; const C = h.b[CHEST], P = h.b[PELVIS], a = sub(C.p, P.p).slice(), al = len(a); if (al > 0.1 && Math.abs(a[1]) < 0.6 * al) { for (let i = 0; i < 3; i++) a[i] /= al; const z = qrot(C.q, V(0, 0, 1)).slice(), q = qrot(P.q, V(0, 0, 1)), y = Math.min(z[1], q[1]); if (y < 0.35) { const f = this.foe.com, g = V(f[0] - C.p[0], 0, f[2] - C.p[2]).slice(), gl = len(g) || 1, t = norm(V(g[0] / gl * 0.4, 1, g[2] / gl * 0.4)).slice(), e = Math.atan2(dot(cross(z, t).slice(), a), dot(z, t)), w = dot(C.w, a), k = clamp(e * PTB.turn[0] - w * PTB.turn[1], -PTB.turn[2], PTB.turn[2]) * dt; for (const i of ROLL_) for (let c = 0; c < 3; c++) h.b[i].w[c] += a[c] * k; h.st = Math.min(h.st, 0.5); } }
    if (l < PTB.stay[0] && (D.lie = (D.lie || 0) + dt) < PTB.stay[2]) h.st = Math.min(h.st, PTB.stay[1]);
  },
});
