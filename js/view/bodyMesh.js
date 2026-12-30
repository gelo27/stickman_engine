// @ сітка тіла
import * as THREE from 'three';
import { hyp, clamp, lerp, smooth } from '../core/math.js';
import { UARM, FARM, THIGH, SHIN, RIG, HIP_Y, KNEE_Y, SHO_Y, ELB_Y, HIP_X, SHO_X, TIP, PARTS, JD } from '../human/rig.js';

// ============================================================================
//  5. СКІН СТІКМАНА
//  SDF-форма -> сітка (surface nets) -> SkinnedMesh на 12 кістках = 12 фізичних тіл.
//  Свій скін підключається через attachSkin() нижче — фізика про меш нічого не знає.
// ============================================================================
const ARM_A = 0.9, LEG_A = 0.12; // поза ліплення: руки й ноги розведені, щоб не злиплись
const sideOf = p => p === 6 || p === 7 || p >= 10 ? -1 : 1;
function rotPt(part, p, dir) { if (part < 4) return [p[0], p[1], p[2]]; const s = sideOf(part), arm = part < THIGH, a = (arm ? ARM_A : LEG_A) * s * dir, ox = s * (arm ? SHO_X : HIP_X), oy = arm ? SHO_Y : HIP_Y, c = Math.cos(a), n = Math.sin(a), x = p[0] - ox, y = p[1] - oy; return [ox + x * c - y * n, oy + x * n + y * c, p[2]]; }
const posePt = (part, p) => rotPt(part, p, 1), unposePt = (part, p) => rotPt(part, p, -1);
const smin = (a, b, k) => { const h = Math.max(k - Math.abs(a - b), 0) / k; return Math.min(a, b) - h * h * k * 0.25; };
const cone = (part, a, b, ra, rb, sz = 1) => { const A = posePt(part, a), B = posePt(part, b), dx = B[0] - A[0], dy = B[1] - A[1], dz = (B[2] - A[2]) / sz, dd = dx * dx + dy * dy + dz * dz + 1e-9, m = Math.min(1, sz); return p => { const x = p[0] - A[0], y = p[1] - A[1], z = (p[2] - A[2]) / sz, t = clamp((x * dx + y * dy + z * dz) / dd, 0, 1), ex = x - dx * t, ey = y - dy * t, ez = z - dz * t; return (Math.sqrt(ex * ex + ey * ey + ez * ez) - ra - (rb - ra) * t) * m; }; };
const ell = (part, c, r) => { const C = posePt(part, c), s = part < 4 ? 0 : (part < 10 ? ARM_A : LEG_A) * sideOf(part), co = Math.cos(-s), sn = Math.sin(-s); return p => { let x = p[0] - C[0], y = p[1] - C[1]; const z = p[2] - C[2]; if (s) { const t = x * co - y * sn; y = x * sn + y * co; x = t; } const k0 = Math.sqrt((x / r[0]) ** 2 + (y / r[1]) ** 2 + (z / r[2]) ** 2), k1 = Math.sqrt((x / r[0] ** 2) ** 2 + (y / r[1] ** 2) ** 2 + (z / r[2] ** 2) ** 2); return k1 > 1e-6 ? k0 * (k0 - 1) / k1 : -Math.min(...r); }; };
const union = (k, ...f) => p => { let d = f[0](p); for (let i = 1; i < f.length; i++) d = smin(d, f[i](p), k); return d; };
function surfaceNets(sdf, lo, hi, h) {
  const n = [0, 1, 2].map(i => Math.ceil((hi[i] - lo[i]) / h) + 1), [nx, ny, nz] = n, val = new Float32Array(nx * ny * nz), p = [0, 0, 0]; let q = 0;
  for (let k = 0; k < nz; k++) for (let j = 0; j < ny; j++) for (let i = 0; i < nx; i++) { p[0] = lo[0] + i * h; p[1] = lo[1] + j * h; p[2] = lo[2] + k * h; val[q++] = sdf(p); }
  const id = new Int32Array(nx * ny * nz).fill(-1), pos = [], idx = [], at = (i, j, k) => i + nx * (j + ny * k), E = [[0, 1], [0, 2], [0, 4], [1, 3], [1, 5], [2, 3], [2, 6], [3, 7], [4, 5], [4, 6], [5, 7], [6, 7]];
  for (let k = 0; k < nz - 1; k++) for (let j = 0; j < ny - 1; j++) for (let i = 0; i < nx - 1; i++) {
    let m = 0; const g = []; for (let c = 0; c < 8; c++) { const v = val[at(i + (c & 1), j + (c >> 1 & 1), k + (c >> 2))]; g.push(v); if (v < 0) m |= 1 << c; } if (m === 0 || m === 255) continue;
    let x = 0, y = 0, z = 0, w = 0; for (const [a, b] of E) { if ((m >> a & 1) === (m >> b & 1)) continue; const t = g[a] / (g[a] - g[b]); x += lerp(a & 1, b & 1, t); y += lerp(a >> 1 & 1, b >> 1 & 1, t); z += lerp(a >> 2, b >> 2, t); w++; }
    id[at(i, j, k)] = pos.length / 3; pos.push(lo[0] + (i + x / w) * h, lo[1] + (j + y / w) * h, lo[2] + (k + z / w) * h);
  }
  const quad = (a, b, c, d, f) => { if (a < 0 || b < 0 || c < 0 || d < 0) return; if (f) idx.push(a, b, c, a, c, d); else idx.push(a, c, b, a, d, c); };
  for (let k = 1; k < nz - 1; k++) for (let j = 1; j < ny - 1; j++) for (let i = 1; i < nx - 1; i++) {
    const s = val[at(i, j, k)] < 0;
    if (s !== val[at(i + 1, j, k)] < 0) quad(id[at(i, j - 1, k - 1)], id[at(i, j, k - 1)], id[at(i, j, k)], id[at(i, j - 1, k)], s);
    if (s !== val[at(i, j + 1, k)] < 0) quad(id[at(i - 1, j, k - 1)], id[at(i - 1, j, k)], id[at(i, j, k)], id[at(i, j, k - 1)], s);
    if (s !== val[at(i, j, k + 1)] < 0) quad(id[at(i - 1, j - 1, k)], id[at(i, j - 1, k)], id[at(i, j, k)], id[at(i - 1, j, k)], s);
  }
  return { pos, idx };
}

// ваги: плавний перехід через площину суглоба
const BLEND = [0.07, 0.07, 0.035, 0.05, 0.05, 0.05, 0.05, 0.06, 0.06, 0.06, 0.06];
function skinWeights(v, SEG) {
  let best = 0, bd = 1e9;
  SEG.forEach(([a, b, r], i) => { const d = [b[0] - a[0], b[1] - a[1], b[2] - a[2]], t = clamp(((v[0] - a[0]) * d[0] + (v[1] - a[1]) * d[1] + (v[2] - a[2]) * d[2]) / (d[0] ** 2 + d[1] ** 2 + d[2] ** 2 + 1e-9), 0, 1), e = hyp(v[0] - a[0] - d[0] * t, v[1] - a[1] - d[1] * t, v[2] - a[2] - d[2] * t) - r; if (e < bd) { bd = e; best = i; } });
  const W = [[best, 1]]; let rest = 1;
  JD.forEach((j, n) => {
    const child = j.c === best, par = j.p === best; if (!child && !par) return; const P = posePt(j.c, j.at), C = posePt(j.c, PARTS[j.c][1]), s0 = j.c < 4 ? [0, 1, 0] : [C[0] - P[0], C[1] - P[1], 0], l = hyp(s0[0], s0[1], s0[2]), d = ((v[0] - P[0]) * s0[0] + (v[1] - P[1]) * s0[1] + (v[2] - P[2]) * s0[2]) / l, r = BLEND[n];
    if (hyp(v[0] - P[0], v[1] - P[1], v[2] - P[2]) > (j.c < 4 ? 0.3 : 0.15)) return; const c = smooth(-r, r, d), w = child ? 1 - c : c; if (w > 0.004) { W.push([child ? j.p : j.c, w]); rest -= w; }
  });
  W[0][1] = Math.max(0.05, rest); W.sort((a, b) => b[1] - a[1]); W.length = Math.min(4, W.length); const t = W.reduce((s, w) => s + w[1], 0); for (const w of W) w[1] /= t; return W;
}
export function buildBody(H = 0.0165) {
  const R = RIG, seg = (i, a, b, r) => [posePt(i, a), posePt(i, b), r], SEG = [seg(0, [0, 0.93, 0], [0, 1.0, 0], R.rTorso), seg(1, [0, 1.08, 0], [0, 1.16, 0], R.rTorso), seg(2, [0, 1.24, 0], [0, 1.44, 0], R.rTorso), seg(3, [0, R.headY - 0.06, 0], [0, R.headY, 0], R.headR)], F = [];
  // тулуб: рівна капсула з перекладинами плечей і таза
  const body = union(0.05, cone(0, [0, HIP_Y + 0.02, 0], [0, SHO_Y - 0.03, 0], 0.067, 0.067), cone(2, [-SHO_X, SHO_Y - 0.006, 0], [SHO_X, SHO_Y - 0.006, 0], R.rArm, R.rArm), cone(0, [-HIP_X, HIP_Y - 0.005, 0], [HIP_X, HIP_Y - 0.005, 0], R.rLeg, R.rLeg)), neck = cone(2, [0, SHO_Y, 0], [0, R.headY - 0.08, 0], 0.042, 0.040);
  for (const s of [1, -1]) {
    const k = s > 0 ? 0 : 2, sx = s * SHO_X, hx = s * HIP_X, ua = UARM + k, fa = FARM + k, th = THIGH + k, sh = SHIN + k;
    SEG[ua] = seg(ua, [sx, SHO_Y - 0.02, 0], [sx, ELB_Y + 0.02, 0], R.rArm); SEG[fa] = seg(fa, [sx, ELB_Y - 0.02, 0], [sx, R.handY, 0], R.rArm); SEG[th] = seg(th, [hx, HIP_Y - 0.04, 0], [hx, KNEE_Y + 0.02, 0], R.rLeg); SEG[sh] = seg(sh, [hx, KNEE_Y - 0.02, 0], [hx, TIP, 0], R.rLeg);
    F.push(union(0.02, cone(ua, [sx, SHO_Y, 0], [sx, ELB_Y, 0], R.rArm, R.rArm), cone(fa, [sx, ELB_Y, 0], [sx, R.handY, 0], R.rArm, R.rArm)), union(0.02, cone(th, [hx, HIP_Y - 0.01, 0], [hx, KNEE_Y, 0], R.rLeg, R.rLeg), cone(sh, [hx, KNEE_Y, 0], [hx, TIP, 0], R.rLeg, TIP)));
  }
  const head = ell(3, [0, R.headY, 0], [R.headR * 0.97, R.headR * 1.03, R.headR * 0.98]), sdf = p => { let d = body(p); for (const f of F) d = smin(d, f(p), 0.026); d = smin(d, neck(p), 0.04); return smin(d, head(p), 0.03); };
  const { pos: P, idx } = surfaceNets(sdf, [-0.70, -0.03, -0.16], [0.70, 1.83, 0.16], H), pos = [], nor = [], bnd = [], si = [], sw = [], e = 0.003, t = [0, 0, 0];
  for (let i = 0; i < P.length; i += 3) {
    let v = [P[i], P[i + 1], P[i + 2]], g; for (let n = 0; n < 2; n++) { g = [0, 1, 2].map(a => { t[0] = v[0]; t[1] = v[1]; t[2] = v[2]; t[a] += e; const u = sdf(t); t[a] -= 2 * e; return (u - sdf(t)) / (2 * e); }); const d = sdf(v), l2 = g[0] ** 2 + g[1] ** 2 + g[2] ** 2 + 1e-6; v = v.map((x, a) => x - g[a] * d / l2); } // притягуємо вершини точно на поверхню
    const l = hyp(g[0], g[1], g[2]) || 1, W = skinWeights(v, SEG), b = [0, 0, 0]; for (const [k, w] of W) { const u = unposePt(k, v); for (let a = 0; a < 3; a++) b[a] += u[a] * w; }
    pos.push(...v); nor.push(g[0] / l, g[1] / l, g[2] / l); bnd.push(...b); for (let k = 0; k < 4; k++) { si.push(W[k] ? W[k][0] : 0); sw.push(W[k] ? W[k][1] : 0); }
  }
  const g = new THREE.BufferGeometry(), A = (n, a, s) => g.setAttribute(n, new THREE.Float32BufferAttribute(a, s)); A('position', pos, 3); A('normal', nor, 3); A('aB', bnd, 3); A('skinWeight', sw, 4); g.setAttribute('skinIndex', new THREE.Uint16BufferAttribute(si, 4)); g.setIndex(idx);
  const inv = PARTS.map((P, i) => { const o = posePt(i, P[1]), s = i < 4 ? 0 : (i < THIGH ? ARM_A : LEG_A) * sideOf(i); return new THREE.Matrix4().compose(new THREE.Vector3(...o), new THREE.Quaternion(0, 0, Math.sin(s / 2), Math.cos(s / 2)), new THREE.Vector3(1, 1, 1)).invert(); });
  return { geo: g, inv };
}
