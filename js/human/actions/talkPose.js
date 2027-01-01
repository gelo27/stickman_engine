// @ жести розмови: що роблять руки й голова, коли людина говорить або слухає
import { V, hyp, norm, clamp, smooth } from '../../core/math.js';
import { HEAD } from '../rig.js';
import { Human } from '../Human.js';

// Те саме місце, що й рух рук із телефоном: цілі у власних осях [ліворуч, угору, вперед] від грудей, тож однаково працює і у фізиці, і в записі ходи.
// p.gs — жест ('' — немає), p.gt — скільки триває, p.gr — ритм мови, рад/с, p.gh — на кого дивиться, p.gy — чи говорить сам (1) чи слухає (0)
const pulse = (t, w) => Math.max(0, Math.sin(t * w)) ** 2;
const GEST = { // put(рука, x, y, z): x — назовні від тіла; i — головна рука
  beat(put, i, t, w) { const q = pulse(t, w * 0.5), b = Math.sin(t * 0.7); put(i, 0.21 + 0.03 * b, -0.05 + 0.11 * q, 0.27 + 0.05 * q); }, // рубає повітря в такт словам
  both(put, i, t, w) { const q = pulse(t, w * 0.5), o = 0.05 * smooth(0, 0.5, t); put(i, 0.20 + o + 0.04 * q, -0.07 + 0.07 * q, 0.26); put(1 - i, 0.19 + o + 0.04 * q, -0.09 + 0.06 * pulse(t - 0.07, w * 0.5), 0.25); },
  shrug(put, i, t) { const u = smooth(0, 0.35, t) * (1 - 0.6 * smooth(1.1, 1.8, t)); for (const k of [0, 1]) put(k, 0.24 + 0.10 * u, -0.14 + 0.15 * u, 0.22); }, // розводить руками
  point(put, i, t, w, p) { const d = p.gd, e = 0.50 + 0.03 * pulse(t, w * 0.5); if (t > 2.6) return GEST.beat(put, i, t, w); put(i, (i ? -1 : 1) * d[0] * e + 0.05, 0.10 + d[1] * e, Math.max(0.12, d[2] * e)); }, // показує на того, про кого мова
  fist(put, i, t, w) { const q = pulse(t, w * 0.7); put(i, 0.22, 0.24 + 0.08 * q, 0.24 + 0.06 * q); }, // погрожує кулаком
  wave(put, i, t, w) { if (t > 1.7) return; put(i, 0.27 + 0.07 * Math.sin(t * 11), 0.40, 0.16); void w; },
  head(put, i, t, w, p) { if (t > 2.2) return GEST.both(put, i, t, w); const h = p.gq; for (const k of [0, 1]) put(k, 0.13, h[1] + 0.07, h[2] + 0.03); }, // хапається за голову
  chin(put, i, t, w, p) { const h = p.gq; put(i, 0.045, h[1] - 0.155 + 0.012 * Math.sin(t * 2), h[2] + 0.125); }, // чухає підборіддя
  heart(put, i, t) { put(i, -0.02, 0.06 + 0.012 * Math.sin(t * 5), 0.15); }, // рука до серця
  hips(put) { put(0, 0.235, -0.335, 0.005); put(1, 0.235, -0.335, 0.005); }, // слухає, руки в боки
  arms(put, i) { put(i, -0.13, -0.06, 0.20); put(1 - i, -0.10, -0.01, 0.235); }, // схрестив руки
};
Object.assign(Human.prototype, {
  talkGoal(p, hx, hy, hz, R, a, b) { // a, b — місце під цілі рук, R — відповідь: цілі або null
    const g = GEST[p.gs]; if (g === undefined) return R; p.gq[0] = hx; p.gq[1] = hy; p.gq[2] = hz;
    g((k, x, y, z) => { const o = k ? b : a; o[0] = k ? -x : x; o[1] = y; o[2] = z; R[k] = o; }, p.gi, p.gt, p.gr, p); return R;
  },
  talkLook(p, dt, H, sn, cs) { // дивиться на співрозмовника; той, хто говорить, похитує головою в такт, а хто слухає — киває
    p.gt += dt; const o = p.gh, l = p.lk; if (o === null) { l[0] = H[0] + sn * 4; l[1] = H[1] - 0.1; l[2] = H[2] + cs * 4; return; } const q = o.kin && !o.kin.shown ? null : o.b[HEAD].p; if (q) { l[0] = q[0]; l[1] = q[1]; l[2] = q[2]; } else { l[0] = o.com[0]; l[1] = o.gy + 1.6; l[2] = o.com[2]; }
    const x = l[0] - H[0], y = l[1] - H[1], z = l[2] - H[2], d = hyp(x, y, z) || 1, k = p.gd; k[0] = (x * cs - z * sn) / d; k[1] = clamp(y / d, -0.5, 0.8); k[2] = (x * sn + z * cs) / d;
    l[1] += d * (p.gy ? 0.035 * Math.sin(p.gt * p.gr * 0.5) : Math.sin(p.gt * 0.9) > 0.55 ? 0.11 * Math.sin(p.gt * 9) : 0);
  },
  talkPole(i) { const s = i ? -1 : 1, L = this.yaw; return norm(V(Math.cos(L) * s - Math.sin(L) * 0.35, -0.25, -Math.sin(L) * s - Math.cos(L) * 0.35)).slice(); }, // руки в боки: лікоть назовні
});
