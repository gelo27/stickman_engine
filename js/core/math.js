// @ вектори [x,y,z] і кватерніони [x,y,z,w] у кільцевому буфері без алокацій
// ============================================================================
//  1. МАТЕМАТИКА
//  Тимчасові вектори й кватерніони беруться з кільцевого буфера: нуль алокацій
//  на кадр. Результат живе ~2000 викликів, для зберігання копіюй через set3/set4.
// ============================================================================
export const Z2 = () => { const a = [0.1, 0.1]; a[0] = a[1] = 0; return a; }, Z3 = () => { const a = [0.1, 0.1, 0.1]; a[0] = a[1] = a[2] = 0; return a; }, Z4 = () => { const a = [0.1, 0.1, 0.1, 1]; a[0] = a[1] = a[2] = 0; return a; }, Z9 = () => { const a = [0.1, 0, 0, 0, 0, 0, 0, 0, 0]; a[0] = 0; return a; }, dbl = a => { const r = a.length === 4 ? Z4() : Z3(); for (let i = 0; i < a.length; i++) r[i] = a[i]; return r; }; // масиви одразу дробові
const RING = 2048, ring3 = [], ring4 = [];
for (let i = 0; i < RING; i++) { ring3.push([0.1, 0.1, 0.1]); ring4.push([0.1, 0.1, 0.1, 0.1]); }
let ri3 = 0, ri4 = 0;
export const V = (x, y, z) => { const o = ring3[ri3 = (ri3 + 1) & (RING - 1)]; o[0] = x; o[1] = y; o[2] = z; return o; };
export const Q = (x, y, z, w) => { const o = ring4[ri4 = (ri4 + 1) & (RING - 1)]; o[0] = x; o[1] = y; o[2] = z; o[3] = w; return o; };
export const set3 = (o, a) => { o[0] = a[0]; o[1] = a[1]; o[2] = a[2]; return o; };
export const set4 = (o, a) => { o[0] = a[0]; o[1] = a[1]; o[2] = a[2]; o[3] = a[3]; return o; };
export const add = (a, b) => V(a[0] + b[0], a[1] + b[1], a[2] + b[2]);
export const sub = (a, b) => V(a[0] - b[0], a[1] - b[1], a[2] - b[2]);
export const mul = (a, s) => V(a[0] * s, a[1] * s, a[2] * s);
export const mad = (a, b, s) => V(a[0] + b[0] * s, a[1] + b[1] * s, a[2] + b[2] * s);
export const dot = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
export const cross = (a, b) => V(a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]);
export const hyp = (a, b, c = 0, d = 0) => Math.sqrt(a * a + b * b + c * c + d * d); // Math.hypot у V8 помітно повільніший
export const len = a => hyp(a[0], a[1], a[2]);
export const norm = a => { const l = len(a); return l > 1e-9 ? mul(a, 1 / l) : V(0, 0, 0); };
export const mix3 = (a, b, t) => V(a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t, a[2] + (b[2] - a[2]) * t);
export const clamp = (x, a, b) => x < a ? a : x > b ? b : x;
export const lerp = (a, b, t) => a + (b - a) * t;
export const smooth = (a, b, x) => { const t = clamp((x - a) / (b - a), 0, 1); return t * t * (3 - 2 * t); };
export const wrapPi = a => { a = (a + Math.PI) % (2 * Math.PI); return (a < 0 ? a + 2 * Math.PI : a) - Math.PI; };
export const damp = (rate, dt) => 1 - Math.exp(-rate * dt);
export const qmul = (a, b) => Q(
  a[3] * b[0] + a[0] * b[3] + a[1] * b[2] - a[2] * b[1],
  a[3] * b[1] - a[0] * b[2] + a[1] * b[3] + a[2] * b[0],
  a[3] * b[2] + a[0] * b[1] - a[1] * b[0] + a[2] * b[3],
  a[3] * b[3] - a[0] * b[0] - a[1] * b[1] - a[2] * b[2]);
export const qconj = a => Q(-a[0], -a[1], -a[2], a[3]);
export const qrot = (q, v) => {
  const x = q[0], y = q[1], z = q[2], w = q[3];
  const tx = 2 * (y * v[2] - z * v[1]), ty = 2 * (z * v[0] - x * v[2]), tz = 2 * (x * v[1] - y * v[0]);
  return V(v[0] + w * tx + y * tz - z * ty, v[1] + w * ty + z * tx - x * tz, v[2] + w * tz + x * ty - y * tx);
};
export const qirot = (q, v) => qrot(qconj(q), v);
export const qX = a => Q(Math.sin(a / 2), 0, 0, Math.cos(a / 2));
export const qY = a => Q(0, Math.sin(a / 2), 0, Math.cos(a / 2));
export const qZ = a => Q(0, 0, Math.sin(a / 2), Math.cos(a / 2));
export const qnorm = q => { const l = 1 / hyp(q[0], q[1], q[2], q[3]); return Q(q[0] * l, q[1] * l, q[2] * l, q[3] * l); };
export const qbetween = (a, b) => { const c = dot(a, b); if (c < -0.9999) { const n = Math.abs(a[0]) < 0.7 ? norm(cross(a, V(1, 0, 0))) : norm(cross(a, V(0, 1, 0))); return Q(n[0], n[1], n[2], 0); } const n = cross(a, b); return qnorm(Q(n[0], n[1], n[2], 1 + c)); }; // найкоротший поворот від a до b
export const qnlerp = (a, b, t) => {
  const s = a[0] * b[0] + a[1] * b[1] + a[2] * b[2] + a[3] * b[3] < 0 ? -1 : 1;
  return qnorm(Q(a[0] + (b[0] * s - a[0]) * t, a[1] + (b[1] * s - a[1]) * t, a[2] + (b[2] * s - a[2]) * t, a[3] + (b[3] * s - a[3]) * t));
};
export const qlog = q => { // вектор повороту
  const s = q[3] < 0 ? -1 : 1, l = hyp(q[0], q[1], q[2]);
  if (l < 1e-9) return V(0, 0, 0);
  const k = 2 * Math.atan2(l, q[3] * s) * s / l;
  return V(q[0] * k, q[1] * k, q[2] * k);
};
export const qbasis = (x, y, z) => { // стовпці матриці повороту -> кватерніон
  const m00 = x[0], m10 = x[1], m20 = x[2], m01 = y[0], m11 = y[1], m21 = y[2], m02 = z[0], m12 = z[1], m22 = z[2];
  const t = m00 + m11 + m22;
  if (t > 0) { const s = 0.5 / Math.sqrt(t + 1); return Q((m21 - m12) * s, (m02 - m20) * s, (m10 - m01) * s, 0.25 / s); }
  if (m00 > m11 && m00 > m22) { const s = 2 * Math.sqrt(1 + m00 - m11 - m22); return Q(0.25 * s, (m01 + m10) / s, (m02 + m20) / s, (m21 - m12) / s); }
  if (m11 > m22) { const s = 2 * Math.sqrt(1 + m11 - m00 - m22); return Q((m01 + m10) / s, 0.25 * s, (m12 + m21) / s, (m02 - m20) / s); }
  const s = 2 * Math.sqrt(1 + m22 - m00 - m11); return Q((m02 + m20) / s, (m12 + m21) / s, 0.25 * s, (m10 - m01) / s);
};
export const inv3 = (m, o) => { // симетрична 3x3
  const a = m[0], b = m[1], c = m[2], d = m[4], e = m[5], f = m[8];
  const A = d * f - e * e, B = c * e - b * f, C = b * e - c * d, D = 1 / (a * A + b * B + c * C);
  o[0] = A * D; o[1] = o[3] = B * D; o[2] = o[6] = C * D;
  o[4] = (a * f - c * c) * D; o[5] = o[7] = (b * c - a * e) * D; o[8] = (a * d - b * b) * D;
};
