// @ гоночна траса
import { hyp, clamp } from '../core/math.js';
import { RACE, LANDX, QUAY, LEVEL, COL } from './config.js';

export const hillY = (x, z) => { const h = RACE.hill; return Math.abs(z - h[1]) < 9 ? h[4] * clamp((h[2] + h[3] - Math.abs(x - h[0])) / h[3], 0, 1) : 0; };
function trackLine() { // осьова через метр: точка, ліва нормаль, кривина (вліво додатна), шлях від старту, з якого боку гравій; і сітка 4×4 м із найближчою точкою
  if (RACE.N) return; const P = RACE.P, n = P.length, C = P.map((b, i) => { const a = P[(i + n - 1) % n], c = P[(i + 1) % n], l = hyp(b[0] - a[0], b[1] - a[1]), m = hyp(c[0] - b[0], c[1] - b[1]), u = [(b[0] - a[0]) / l, (b[1] - a[1]) / l], v = [(c[0] - b[0]) / m, (c[1] - b[1]) / m], g = Math.acos(clamp(u[0] * v[0] + u[1] * v[1], -1, 1)), k = Math.sign(v[0] * u[1] - v[1] * u[0]), t = b[2] * Math.tan(g / 2); return { b, u, v, g, k, t, r: b[2] }; }), A = [];
  C.forEach((c, i) => { const d = C[(i + 1) % n], x = c.b[0] - c.u[0] * c.t, z = c.b[1] - c.u[1] * c.t, lx = c.u[1] * c.k, lz = -c.u[0] * c.k, ox = x + lx * c.r, oz = z + lz * c.r, m = Math.ceil(c.r * c.g); // дуга, потім пряма до наступної
    for (let j = 0; j < m; j++) { const a = c.g * j / m, s = Math.sin(a), q = Math.cos(a), dx = c.u[0] * q + lx * s, dz = c.u[1] * q + lz * s; A.push([ox + (c.u[0] * s - lx * q) * c.r, oz + (c.u[1] * s - lz * q) * c.r, dz, -dx, c.k / c.r, i]); }
    const ax = c.b[0] + c.v[0] * c.t, az = c.b[1] + c.v[1] * c.t, l = hyp(d.b[0] - c.b[0], d.b[1] - c.b[1]) - c.t - d.t, h = Math.ceil(l); for (let j = 0; j < h; j++) A.push([ax + c.v[0] * l * j / h, az + c.v[1] * l * j / h, c.v[1], -c.v[0], 0, i]); });
  let o = 0; A.forEach((q, i) => { if (q[1] < 139 && Math.abs(q[0] - RACE.sx) < Math.abs(A[o][0] - RACE.sx) + (A[o][1] < 139 ? 0 : 999)) o = i; }); const B = A.slice(o).concat(A.slice(0, o)), N = RACE.N = B.length, S = RACE.S = new Float64Array(N + 1), G = RACE.G = new Int8Array(N), K = RACE.K = new Int8Array(N); RACE.A = B; for (let i = 0; i < N; i++) { const a = B[i], b = B[(i + 1) % N]; S[i + 1] = S[i] + hyp(b[0] - a[0], b[1] - a[1]); } RACE.L = S[N];
  for (let i = 0; i < N; i++) if (B[i][4]) { for (let j = -8; j <= 8; j++) K[(i + j + N) % N] = 1; for (let j = -2; j <= 16; j++) { const e = (i + j + N) % N; if (!B[e][4] || B[e][4] * B[i][4] > 0) G[e] = -Math.sign(B[i][4]); } } // бордюри на поворотах, гравій — зовні й трохи далі
  const W = RACE.gw = Math.ceil(2 * RACE.x / 4), H = RACE.gh = Math.ceil((RACE.z1 - RACE.z0) / 4), g = RACE.g = new Int16Array(W * H).fill(-1); for (let j = 0; j < H; j++) for (let i = 0; i < W; i++) { const x = i * 4 + 2 - RACE.x, z = j * 4 + 2 + RACE.z0; let d = 500; for (let k = 0; k < N; k += 3) { const a = B[k], e = (a[0] - x) ** 2 + (a[1] - z) ** 2; if (e < d) { d = e; g[j * W + i] = k; } } }
}
const TA_ = [0, 0, 0]; // шлях від старту, відхилення вліво, номер точки
export function trackAt(x, z) { const i = Math.floor((x + RACE.x) / 4), j = Math.floor((z - RACE.z0) / 4); if (!RACE.N || i < 0 || j < 0 || i >= RACE.gw || j >= RACE.gh) return null; const c = RACE.g[j * RACE.gw + i]; if (c < 0) return null; const A = RACE.A, N = RACE.N; let d = 1e9, b = 0; for (let k = -6; k <= 6; k++) { const e = (c + k + N) % N, a = A[e], q = (a[0] - x) ** 2 + (a[1] - z) ** 2; if (q < d) { d = q; b = e; } } const a = A[b], dx = x - a[0], dz = z - a[1]; TA_[0] = (RACE.S[b] - dx * a[3] + dz * a[2] + RACE.L) % RACE.L; TA_[1] = dx * a[2] + dz * a[3]; TA_[2] = b; return TA_; }
export function trackSurf(x, z) { const t = trackAt(x, z); if (t === null) return 1; const d = Math.abs(t[1]); return d < RACE.w + 0.9 ? 0 : d < RACE.w + 9 && RACE.G[t[2]] * t[1] > 0 ? 2 : 1; }
export function buildTrack(w, { box, top, label }) {
  trackLine(); const A = 0x3c464b, W = RACE.w, z0 = 80 + QUAY, deco = (x, y, z, hx, hy, hz, col) => { LEVEL.solids.push({ p: [x, y, z], h: [hx, hy, hz], q: [0, 0, 0, 1], col }); if (col === A) LEVEL.paved.push([x - hx, x + hx, z - hz, z + hz]); }, wall = 0xc9d0d0;
  box(0, -1.5, 263, 220, 1.5, 100, { ground: true });
  for (const s of [-1, 1]) { box(s * RACE.x, 0.6, (z0 + RACE.z1) / 2, 0.3, 0.6, (RACE.z1 - z0) / 2, { walk: false, col: wall }); box(s * (LANDX + RACE.x) / 2, 0.6, z0 - 0.3, (RACE.x - LANDX) / 2, 0.6, 0.3, { walk: false, col: wall }); } box(0, 0.6, RACE.z1, RACE.x, 0.6, 0.3, { walk: false, col: wall });
  // дорога від майданчика, піт-лейн і два з'їзди з нього
  deco(RACE.gx, 0.003, 86, 3.6, 0.003, 33, A); const X0 = RACE.px, X1 = RACE.sx; deco(X0, 0.003, 123, 60, 0.003, 4, A); for (const s of [-1, 1]) deco(X0 + s * 54, 0.003, 129.75, 6, 0.003, 2.75, A); box(X0, 0.45, 130.4, 46, 0.45, 0.2, { walk: false, col: wall }); for (let i = 0; i < 9; i++) deco(X0 - 20 + i * 5, 0.007, 120.6, 0.05, 0.003, 1.5, 0xe9e6d8); label('ГОНОЧНА ТРАСА', RACE.gx, 58, 1); label('БОКСИ', X0, 117.6, 1.2);
  // стартова арка, трибуна
  for (const s of [-1, 1]) box(X1, 2.7, 138 + s * (W + 1.2), 0.25, 2.7, 0.25, { col: COL.dark, walk: false }); for (let i = 0; i < 14; i++) for (let j = 0; j < 2; j++) deco(X1, 5.15 + j * 0.5, 138 + (i - 6.5) * 0.96, 0.18, 0.25, 0.48, (i + j) & 1 ? 0xf4f4f0 : 0x20282b);
  for (let i = 0; i < 4; i++) top(X1 + 6, 0.55 * (i + 1), 150 + i * 1.6, 16, 0.8, { col: i & 1 ? COL.teal : COL.blue });
  // гребінь: на швидкості машина на мить злітає
  { const [x, z, t, l, h] = RACE.hill, a = Math.atan2(h, l), T = 0.5, X = W + 1.4; top(x, h, z, t, X, { col: A }); for (const s of [-1, 1]) box(x + s * (t + l / 2 - Math.sin(a) * T), h / 2 - Math.cos(a) * T, z, X, T, hyp(l, h) / 2, { yaw: -s * Math.PI / 2, pitch: -a, col: A }); }
  // шини за гравієм
  { let k = 0, was = -99; for (let i = 0; i < RACE.N; i++) { const g = RACE.G[i], a = RACE.A[i]; if (!g || i - was < 6) continue; const d = g * (W + 10), x = a[0] + a[2] * d, z = a[1] + a[3] * d, q = trackAt(x, z); if (q && Math.abs(q[1]) < W + 8) continue; was = i; const c = a[4] ? 1 + Math.abs(a[4]) * (W + 10) : 1; box(x, 0.5, z, 0.45, 0.5, 3.1 * c, { yaw: Math.atan2(-a[3], a[2]), walk: false, col: k++ & 1 ? 0xf1efe6 : COL.rust }); } }
}
