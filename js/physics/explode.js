// @ вибух
import { V, add, sub, mul, mad, len, norm } from '../core/math.js';
import { UARM, THIGH, UP } from '../human/rig.js';
import { WND } from '../human/config.js';

// Вибух: імпульс слабшає з відстанню, тіло підкидає; стіни екранують.
export function explode(w, p, R = 5.5, J = 620) {
  const kick = (b, m) => { const d = sub(b.p, p), l = Math.max(0.35, len(d)); if (l > R) return 0; const sh = w.ray(p, mul(d, 1 / l), l, { staticOnly: true }) ? 0.25 : 1, f = Math.pow(1 - l / R, 1.3) * sh, n = norm(add(mul(d, 1 / l), V(0, 0.55, 0))); b.impulse(mul(n, J * f * m), mad(b.p, UP, -0.05)); return f; };
  for (const h of w.humans) { let f = 0; for (const b of h.b) f = Math.max(f, kick(b, b.m / h.mass)); if (f > 0.04) { h.calm = Math.max(0, h.calm - f * 2.2); h.pain = Math.min(1.6, h.pain + f); h.nm.loose = Math.min(1, f * 1.5); h.nm.looseT = 0; if (f > 0.12) { h.knock(); h.stun = Math.max(h.stun, f * 1.1); h.maim(UARM + (Math.random() * 8 | 0), Math.min(0.7, f * WND.boom)); h.maim(THIGH + (Math.random() * 4 | 0), Math.min(0.6, f * WND.boom * 0.6)); } h.harm(f * (h.dv !== null && h.com[1] - h.gy < 0.6 ? 0.8 : 1.4), 'груди', 1.2); h.onShoved && h.onShoved({ com: p }); } }
  for (const b of w.props) if (b.im) kick(b, Math.min(1, b.m / 60));
}
