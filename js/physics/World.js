// @ світ: зіткнення, контакти, крок, промені
import { Z3, Z4, V, set3, set4, add, sub, mul, mad, dot, cross, hyp, len, norm, mix3, clamp, qrot, qirot } from '../core/math.js';
import { CAP, BOX, Shape } from './Shape.js';
import { Body, applyAng, PLACED } from './Body.js';
import { soft } from './Joint.js';
import { WK, wasmStep } from './wasm.js';
import { UARM, THIGH, NB } from '../human/rig.js';
import { BT } from '../combat/weapons.js';
import { VCAP } from '../vehicles/config.js';
import { boneLoad } from '../human/bones.js';

const newContact = () => ({ A: null, B: null, sa: null, sb: null, n: Z3(), u: Z3(), t: Z3(), ra: Z3(), rb: Z3(), la: Z3(), lb: Z3(), adj: 0, mn: 0, mu: 0, mt: 0, fr: 0, rest: 0, vn0: 0, in: 0, iu: 0, it: 0, max: 0, key: 0 });

const NOPT = {}, HOLDS = [2, 1, 4, 6, 5, 7]; // груди, живіт, руки
export { HOLDS };
export const FOC = { on: true, n: 3, tight: 2, idle: 4, walk: 3, jolt: 0.12 }; // скільком найважливішим дістається часте мислення (звичайно й коли пристрій не встигає); раз на скільки тіків думає спокійна решта — стоячи й у русі; зміна швидкості, м/с, яку вже не можна проґавити
export const NAP = { t: 0.6, ko: 0.35 };

export class World {
  tools = []; thk = 0; thq = 99; ths = 0.5; // думок цього тіку, скільки їх має бути, сума часток
  woke = [];
  constructor() {
    this.g = 9.81; this.bodies = []; this.statics = []; this.joints = []; this.props = []; this.humans = [];
    this.ground = new Body(0); this.ground.place(Z3());
    this.pool = []; this.nc = 0; this.cache = new Map(); this.cache2 = new Map(); this.hits = []; this.h = 1 / 480; this.time = 0;
  }
  addStatic(c, h, q, o = {}) { const s = new Shape(BOX, this.ground, { a: c, h, q: q || Z4(), mu: 0.95, ...o }); this.statics.push(s); return s; }
  addBody(b) { this.bodies.push(b); return b; }
  addProp(b) { this.bodies.push(b); this.props.push(b); return b; }
  addJoint(j) { this.joints.push(j); return j; }
  removeJoint(j) { const i = this.joints.indexOf(j); if (i >= 0) this.joints.splice(i, 1); }

  // ---- вузька фаза -------------------------------------------------------
  contact(sa, sb, px, py, pz, nx, ny, nz, sep, feat) { // n: від A до B, p: середина зазору
    const A = sa.body, B = sb.body; if (!A.im && !B.im) return;
    if (sb.soft && !this.gl && (sb.body.bear !== null ? sep < 0 : sep < -0.035 && ny < 0.6)) { sb.softHit = true; return; } // нога, що була «привидом», виходить із тіла спокійно, а не вистрілює
    let c = this.pool[this.nc]; if (!c) c = this.pool[this.nc] = newContact(); this.nc++;
    c.A = A; c.B = B; c.sa = sa; c.sb = sb; const n = c.n; n[0] = nx; n[1] = ny; n[2] = nz; c.cap = B.bear !== null && (A.im || A.moving || A.post) ? B.bear.bt.k > 0.5 ? BT.capS : BT.cap : A.post ? 2500 : this.gl || ((A.moving && B.human) || (B.moving && A.human) ? 14000 : (A.veh !== null && B.human) || (B.veh !== null && A.human) ? VCAP : 1e9); // рухома «нескінченна» маса не може розчавити тіло
    const u = Math.abs(nx) < 0.7 ? norm(cross(n, V(1, 0, 0))) : norm(cross(n, V(0, 1, 0))); set3(c.u, u); set3(c.t, cross(n, u));
    const ra = c.ra, rb = c.rb; ra[0] = px - A.p[0]; ra[1] = py - A.p[1]; ra[2] = pz - A.p[2]; rb[0] = px - B.p[0]; rb[1] = py - B.p[1]; rb[2] = pz - B.p[2];
    set3(c.la, qirot(A.q, ra)); set3(c.lb, qirot(B.q, rb));
    c.adj = sep - ((B.p[0] - A.p[0] + rb[0] - ra[0]) * nx + (B.p[1] - A.p[1] + rb[1] - ra[1]) * ny + (B.p[2] - A.p[2] + rb[2] - ra[2]) * nz);
    c.mn = this.effm(A, B, ra, rb, n); c.mu = this.effm(A, B, ra, rb, c.u); c.mt = this.effm(A, B, ra, rb, c.t);
    c.fr = this.gl ? 0 : Math.sqrt(sa.mu * sb.mu); c.rest = Math.max(sa.rest, sb.rest); c.max = 0;
    c.vn0 = this.relv(c, n);
    c.key = (sa.id * 4096 + sb.id) * 32 + feat;
    const old = this.cache.get(c.key); if (old) { c.in = old.in; c.iu = old.iu; c.it = old.it; } else c.in = c.iu = c.it = 0;
  }
  effm(A, B, ra, rb, n) {
    let k = (A.asleep && A.human !== null ? 0 : A.im) + (B.asleep && B.human !== null ? 0 : B.im); const a = A.J, b = B.J;
    let x = ra[1] * n[2] - ra[2] * n[1], y = ra[2] * n[0] - ra[0] * n[2], z = ra[0] * n[1] - ra[1] * n[0];
    k += x * (a[0] * x + a[1] * y + a[2] * z) + y * (a[3] * x + a[4] * y + a[5] * z) + z * (a[6] * x + a[7] * y + a[8] * z);
    x = rb[1] * n[2] - rb[2] * n[1]; y = rb[2] * n[0] - rb[0] * n[2]; z = rb[0] * n[1] - rb[1] * n[0];
    k += x * (b[0] * x + b[1] * y + b[2] * z) + y * (b[3] * x + b[4] * y + b[5] * z) + z * (b[6] * x + b[7] * y + b[8] * z);
    return k > 0 ? 1 / k : 0;
  }
  relv(c, d) {
    const A = c.A, B = c.B, a = A.w, b = B.w, ra = c.ra, rb = c.rb;
    return (B.v[0] + b[1] * rb[2] - b[2] * rb[1] - A.v[0] - a[1] * ra[2] + a[2] * ra[1]) * d[0]
      + (B.v[1] + b[2] * rb[0] - b[0] * rb[2] - A.v[1] - a[2] * ra[0] + a[0] * ra[2]) * d[1]
      + (B.v[2] + b[0] * rb[1] - b[1] * rb[0] - A.v[2] - a[0] * ra[1] + a[1] * ra[0]) * d[2];
  }
  sphereBox(box, s, c, r, feat, margin) { // A = box, B = сфера
    const l = qirot(box.q, sub(c, box.a)), h = box.h;
    const qx = clamp(l[0], -h[0], h[0]), qy = clamp(l[1], -h[1], h[1]), qz = clamp(l[2], -h[2], h[2]);
    const dx = l[0] - qx, dy = l[1] - qy, dz = l[2] - qz, d2 = dx * dx + dy * dy + dz * dz;
    if (d2 > (r + margin) * (r + margin)) return;
    let n, sep, q;
    if (d2 > 1e-10) { const d = Math.sqrt(d2); n = V(dx / d, dy / d, dz / d); sep = d - r; q = V(qx, qy, qz); } else {
      const ex = h[0] - Math.abs(l[0]), ey = h[1] - Math.abs(l[1]), ez = h[2] - Math.abs(l[2]); // центр усередині: найближча грань
      if (ey <= ex && ey <= ez) { n = V(0, l[1] < 0 ? -1 : 1, 0); sep = -ey - r; q = V(l[0], n[1] * h[1], l[2]); } else if (ex <= ez) { n = V(l[0] < 0 ? -1 : 1, 0, 0); sep = -ex - r; q = V(n[0] * h[0], l[1], l[2]); } else { n = V(0, 0, l[2] < 0 ? -1 : 1); sep = -ez - r; q = V(l[0], l[1], n[2] * h[2]); }
    }
    n = qrot(box.q, n); q = add(box.a, qrot(box.q, q));
    this.contact(box, s, q[0] + n[0] * sep * 0.5, q[1] + n[1] * sep * 0.5, q[2] + n[2] * sep * 0.5, n[0], n[1], n[2], sep, feat);
  }
  capsuleBox(box, s, margin) {
    this.sphereBox(box, s, s.a, s.r, 0, margin); this.sphereBox(box, s, s.b, s.r, 1, margin);
    const a = qirot(box.q, sub(s.a, box.a)), b = qirot(box.q, sub(s.b, box.a)), d = sub(b, a), dd = dot(d, d), h = box.h; let t = 0.5;
    for (let i = 0; i < 6; i++) { // почергове проєктування: відрізок <-> бокс
      const x = a[0] + d[0] * t, y = a[1] + d[1] * t, z = a[2] + d[2] * t;
      t = clamp(((clamp(x, -h[0], h[0]) - a[0]) * d[0] + (clamp(y, -h[1], h[1]) - a[1]) * d[1] + (clamp(z, -h[2], h[2]) - a[2]) * d[2]) / dd, 0, 1);
    }
    if (t > 0.12 && t < 0.88) this.sphereBox(box, s, mix3(s.a, s.b, t), s.r, 2, margin);
  }
  roundRound(sa, sb, margin) { // сфера/капсула проти сфери/капсули
    const p1 = sa.a, p2 = sb.a, d1 = sa.type === CAP ? sub(sa.b, sa.a) : V(0, 0, 0), d2 = sb.type === CAP ? sub(sb.b, sb.a) : V(0, 0, 0), r = sub(p1, p2);
    const a = dot(d1, d1), e = dot(d2, d2), f = dot(d2, r); let s = 0, t = 0;
    if (a > 1e-9 || e > 1e-9) {
      if (a <= 1e-9) t = clamp(f / e, 0, 1); else {
        const c = dot(d1, r);
        if (e <= 1e-9) s = clamp(-c / a, 0, 1); else {
          const b = dot(d1, d2), den = a * e - b * b; s = den > 1e-9 ? clamp((b * f - c * e) / den, 0, 1) : 0.5; t = (b * s + f) / e;
          if (t < 0) { t = 0; s = clamp(-c / a, 0, 1); } else if (t > 1) { t = 1; s = clamp((b - c) / a, 0, 1); }
        }
      }
    }
    const c1 = mad(p1, d1, s), c2 = mad(p2, d2, t), d = sub(c2, c1), l = len(d), sep = l - sa.r - sb.r;
    if (sep > margin || l < 1e-6) return;
    const n = mul(d, 1 / l), k = sa.r + sep * 0.5;
    this.contact(sa, sb, c1[0] + n[0] * k, c1[1] + n[1] * k, c1[2] + n[2] * k, n[0], n[1], n[2], sep, 0);
  }
  boxBox(A, B, margin) {
    for (let s = 0; s < 2; s++) {
      const P = s ? B : A, O = s ? A : B; if (s === 0 && !P.body.im) continue; if (s === 1 && !P.body.im) continue;
      for (let i = 0; i < 8; i++) {
        const h = P.h, r = 0.02, c = add(P.a, qrot(P.q, V((i & 1 ? 1 : -1) * (h[0] - r), (i & 2 ? 1 : -1) * (h[1] - r), (i & 4 ? 1 : -1) * (h[2] - r))));
        this.sphereBox(O, P, c, r, 8 + i + s * 8, margin);
      }
    }
  }
  pair(a, b, margin) {
    const la = a.lo, ha = a.hi, lb = b.lo, hb = b.hi;
    if (la[0] - margin > hb[0] || lb[0] - margin > ha[0] || la[1] - margin > hb[1] || lb[1] - margin > ha[1] || la[2] - margin > hb[2] || lb[2] - margin > ha[2]) return;
    if (a.type === BOX) { if (b.type === BOX) this.boxBox(a, b, margin); else if (b.type === CAP) this.capsuleBox(a, b, margin); else this.sphereBox(a, b, b.a, b.r, 0, margin); } else if (b.type === BOX) this.pair(b, a, margin); else this.roundRound(a, b, margin);
  }
  nearOf(b, m) { // стіни, до яких предмет може дістати, доки не вийде за межі зони Z
    const S = b.shapes, Z = b.cz || (b.cz = new Float64Array(6).fill(9)); let a = 1e9, c = 1e9, e = 1e9, A = -1e9, C = -1e9, E = -1e9; for (let k = 0; k < S.length; k++) { const l = S[k].lo, h = S[k].hi; if (l[0] < a) a = l[0]; if (l[1] < c) c = l[1]; if (l[2] < e) e = l[2]; if (h[0] > A) A = h[0]; if (h[1] > C) C = h[1]; if (h[2] > E) E = h[2]; }
    const L = b.cand || (b.cand = []), T = this.statics; if (b.cs === T.length && a - m >= Z[0] && c - m >= Z[1] && e - m >= Z[2] && A + m <= Z[3] && C + m <= Z[4] && E + m <= Z[5]) return L;
    b.cs = T.length; L.length = 0; const g = 0.5 + m; Z[0] = a - g; Z[1] = c - g; Z[2] = e - g; Z[3] = A + g; Z[4] = C + g; Z[5] = E + g; const F = this.flat(); for (let k = 0, o = 0; k < T.length; k++, o += 6) if (F[o] <= Z[3] && F[o + 3] >= Z[0] && F[o + 1] <= Z[4] && F[o + 4] >= Z[1] && F[o + 2] <= Z[5] && F[o + 5] >= Z[2]) L.push(T[k]); return L;
  }
  flat() { // межі всіх стін одним масивом: стіни не рухаються
    const T = this.statics; if (this.flN === T.length) return this.flA; this.flN = T.length; const F = this.flA = new Float64Array(T.length * 6); for (let k = 0, o = 0; k < T.length; k++, o += 6) for (let i = 0; i < 3; i++) { F[o + i] = T[k].lo[i]; F[o + i + 3] = T[k].hi[i]; } return F;
  }
  flN = -1; flA = null; pa = new Float64Array(0); ha = new Float64Array(0); wf = new Float64Array(0); hs = new Int32Array(0); hk = -1; rn = [0.1, 0.1, 0.1];
  boxes(S, F, o, r, all) { // межі тіла з полем r
    let a = 1e9, c = 1e9, e = 1e9, A = -1e9, C = -1e9, E = -1e9; for (let k = 0; k < S.length; k++) { if (!all && S[k].foot) continue; const l = S[k].lo, h = S[k].hi; if (l[0] < a) a = l[0]; if (l[1] < c) c = l[1]; if (l[2] < e) e = l[2]; if (h[0] > A) A = h[0]; if (h[1] > C) C = h[1]; if (h[2] > E) E = h[2]; }
    F[o] = a - r; F[o + 1] = c - r; F[o + 2] = e - r; F[o + 3] = A + r; F[o + 4] = C + r; F[o + 5] = E + r;
  }
  onStatic(b, dt) { const S = b.shapes;
      if (b.noStatic && !b.glide) { for (let k = 0; k < S.length; k++) S[k].soft = true; return; }
      const m = 0.02 + (len(b.v) + (b.bear !== null ? len(b.w) * 0.5 : 0)) * dt * 1.2, h = b.human, L = h ? h.near : this.nearOf(b, m), n = h ? h.nn : L.length;
      for (let k = 0; k < S.length; k++) { const s = S[k]; if (s.ghost || b.noStatic) { s.soft = true; if (b.glide) { this.gl = b.glide; for (let i = 0; i < n; i++) if (L[i].hi[1] > b.gTop) this.pair(L[i], s, m); this.gl = 0; } continue; } s.softHit = false; for (let i = 0; i < n; i++) this.pair(L[i], s, m); if (s.soft && !s.softHit) s.soft = false; }
  }
  stir(b) { return len(b.v) + len(b.w) * 0.3 > 0.12; } // чи досить рухоме, щоб розбудити
  toolPairs(dt) { // бита проти речей і людей
    for (let i = 0; i < this.tools.length; i++) { const t = this.tools[i], s = t.shapes[0], lo = s.lo, hi = s.hi, P = this.props, H = this.humans, m0 = 0.02 + (len(t.v) + len(t.w) * 0.5) * dt * 1.1; if (t.asleep) continue; let deep = s.softHit; s.soft = t.sf; s.softHit = false; const near = (S, m) => S.lo[0] - m < hi[0] && S.hi[0] + m > lo[0] && S.lo[1] - m < hi[1] && S.hi[1] + m > lo[1] && S.lo[2] - m < hi[2] && S.hi[2] + m > lo[2];
      for (let q = 0; q < P.length; q++) { const p = P[q], S = p.shapes, n0 = this.nc; if (p.kind === 9 || p === t.bear.passP) continue; const m = m0 + len(p.v) * dt; for (let k = 0; k < S.length; k++) if (near(S[k], m)) this.pair(S[k], s, m); if (this.nc > n0 && p.asleep && this.stir(t)) p.wake(); }
      for (let q = 0; q < H.length; q++) { const h = H[q]; if (h === t.bear || h.lugBy === t.bear || h.lo[0] - m0 > hi[0] || lo[0] > h.hi[0] + m0 || h.lo[1] - m0 > hi[1] || lo[1] > h.hi[1] + m0 || h.lo[2] - m0 > hi[2] || lo[2] > h.hi[2] + m0) continue; const n0 = this.nc; for (let u = 0; u < NB; u++) { const b = h.b[u], S = b.shapes, m = m0 + len(b.v) * dt; for (let k = 0; k < S.length; k++) if (!S[k].foot && near(S[k], m)) this.pair(S[k], s, m); } if (h.nap && this.nc > n0 && this.stir(t)) h.rouse(); }
      for (let q = 0; q < this.posts.length; q++) { const S = this.posts[q].shapes[0]; if (near(S, 0.02)) this.pair(S, s, 0.02); }
      if (!(deep || s.softHit)) t.sf = false; s.soft = t.sf; }
  }
  collide(dt) {
    this.nc = 0; this.woke.length = 0;
    const BD = this.bodies, ST = this.statics; for (let i = 0; i < BD.length; i++) { const b = BD[i]; if (b.asleep) continue; b.updJ(); const S = b.shapes; for (let k = 0; k < S.length; k++) S[k].update(); }
    const P = this.props, H = this.humans; this.gl = 0;
    for (let q = 0; q < H.length; q++) { const h = H[q]; // широка фаза: статика лише поруч із персонажем
      h.bounds(); const lo = h.lo, hi = h.hi, N = h.near; let n = 0; const C = h.cand || (h.cand = []), Z = h.cz || (h.cz = [9, 9, 9, -9, -9, -9]);
      if (h.cs !== ST.length || lo[0] < Z[0] || lo[1] < Z[1] || lo[2] < Z[2] || hi[0] > Z[3] || hi[1] > Z[4] || hi[2] > Z[5]) { h.cs = ST.length; C.length = 0; for (let i = 0; i < 3; i++) { Z[i] = lo[i] - 1.2; Z[i + 3] = hi[i] + 1.2; } for (let k = 0; k < ST.length; k++) { const w = ST[k]; if (w.lo[0] < Z[3] + 0.31 && w.hi[0] > Z[0] - 0.31 && w.lo[1] < Z[4] + 0.31 && w.hi[1] > Z[1] - 0.31 && w.lo[2] < Z[5] + 0.31 && w.hi[2] > Z[2] - 0.31) C.push(w); } }
      for (let k = 0; k < C.length; k++) { const w = C[k]; if (w.lo[0] < hi[0] + 0.3 && w.hi[0] > lo[0] - 0.3 && w.lo[1] < hi[1] + 0.3 && w.hi[1] > lo[1] - 0.3 && w.lo[2] < hi[2] + 0.3 && w.hi[2] > lo[2] - 0.3) N[n++] = w; } h.nn = n;
    }
    for (let q = 0; q < BD.length; q++) { const b = BD[q]; if (b.im && !b.asleep) this.onStatic(b, dt); }
    const LV = this.live || (this.live = []); let ln = 0, l0 = 0; for (let i = 0; i < P.length; i++) { const a = P[i]; if (!a.asleep && (a.im || a.moving)) LV[ln++] = i; } // ті, що рухаються
    if (this.pa.length < P.length * 6) this.pa = new Float64Array(P.length * 6 + 60); const PA = this.pa; for (let i = 0; i < P.length; i++) this.boxes(P[i].shapes, PA, i * 6, 0.0101 + len(P[i].v) * dt * 1.2, true);
    for (let i = 0; i < P.length; i++) { while (l0 < ln && LV[l0] <= i) l0++; const a = P[i], full = !a.asleep && (a.im || a.moving); for (let u = full ? i + 1 : l0; u < (full ? P.length : ln); u++) {
      const j = full ? u : LV[u], x = i * 6, y = j * 6; if (PA[x] > PA[y + 3] || PA[y] > PA[x + 3] || PA[x + 2] > PA[y + 5] || PA[y + 2] > PA[x + 5] || PA[x + 1] > PA[y + 4] || PA[y + 1] > PA[x + 4]) continue; const b = P[j]; if ((!a.im && !b.im) || (a.grp && a.grp === b.grp)) continue; const qa = a.asleep || (!a.im && !a.moving), qb = b.asleep || (!b.im && !b.moving); if (qa && qb) continue; const m = 0.02 + len(sub(a.v, b.v)) * dt * 1.2, n0 = this.nc;
      const Sa = a.shapes, Sb = b.shapes; for (let k = 0; k < Sa.length; k++) for (let l = 0; l < Sb.length; l++) this.pair(Sa[k], Sb[l], m);
      if (this.nc > n0 && (a.asleep || b.asleep)) { const k = a.asleep ? b : a; if (!k.im || len(k.v) + len(k.w) * 0.3 > 0.12) { a.wake(); b.wake(); } }
    } }
    for (let i = 0; i < H.length; i++) {
      const h = H[i], lo = h.lo, hi = h.hi;
      for (let q = 0; q < P.length; q++) { const y = q * 6; if (PA[y] - 0.35 > hi[0] || lo[0] - 0.35 > PA[y + 3] || PA[y + 2] - 0.35 > hi[2] || lo[2] - 0.35 > PA[y + 5] || PA[y + 1] - 0.35 > hi[1] || lo[1] - 0.35 > PA[y + 4]) continue; const p = P[q], PS = p.shapes; if (p.kind === 5 || p.kind === 6 || p.kind === 8 || h.passP === p || (h.rd !== null && h.rd.v.b === p)) continue; if (h.nap && (p.asleep || (!p.im && !p.moving))) continue; if (p.tag === 'rope' && (h.hg || h.gripCd > 0)) continue; for (let r = 0; r < PS.length; r++) { const s = PS[r];
        const m0 = 0.35; if (s.lo[0] - m0 > hi[0] || lo[0] - m0 > s.hi[0] || s.lo[1] - m0 > hi[1] || lo[1] - m0 > s.hi[1] || s.lo[2] - m0 > hi[2] || lo[2] - m0 > s.hi[2]) continue;
        for (let u = 0; u < NB; u++) { const b = h.b[u], S = b.shapes; if ((h.skipProp === p && h.isHand(b.part)) || h.passP === p || (b.noTruck && p.bed)) continue; const m = 0.02 + len(sub(b.v, p.v)) * dt * 1.2; const n0 = this.nc; for (let k = 0; k < S.length; k++) this.pair(s, S[k], m); if (this.nc > n0) { if (p.asleep) p.wake(); if (h.nap && this.stir(p)) h.rouse(); } }
      } }
      for (let q = 0, n1 = this.nc; q < this.posts.length; q++, n1 = this.nc) { const p = this.posts[q], s = p.shapes[0]; if (s.lo[0] > hi[0] || lo[0] > s.hi[0] || s.lo[2] > hi[2] || lo[2] > s.hi[2] || s.lo[1] > hi[1] || lo[1] > s.hi[1]) continue; for (let u = 0; u < NB; u++) { const S = h.b[u].shapes; for (let k = 0; k < S.length; k++) if (!S[k].foot) this.pair(s, S[k], 0.02); if (h.nap && this.nc > n1 && this.stir(p)) h.rouse(); } }
      for (let j = i + 1; j < H.length; j++) {
        const g = H[j]; if (h.nap && g.nap) continue; if (g.lo[0] > hi[0] || lo[0] > g.hi[0] || g.lo[1] > hi[1] || lo[1] > g.hi[1] || g.lo[2] > hi[2] || lo[2] > g.hi[2] || g.lugBy === h || h.lugBy === g || h.passBy === g || g.passBy === h) continue;
        if (this.ha.length < H.length * 72) { this.ha = new Float64Array(H.length * 72 + 288); this.hs = new Int32Array(H.length + 4); } const HA = this.ha, HS = this.hs; if (this.hk !== (this.hk = this.time)) HS.fill(0); for (const t of [i, j]) if (!HS[t]) { HS[t] = 1; const B = H[t].b; for (let u = 0; u < NB; u++) this.boxes(B[u].shapes, HA, (t * NB + u) * 6, 0.0101 + len(B[u].v) * dt, false); }
        const gg = h.grBy === g || g.grBy === h || h.arB === g || g.arB === h, l1 = h.lgB === g, l2 = g.lgB === h; let n2 = this.nc; for (let u = 0; u < NB; u++) { if (gg && u >= UARM && u < THIGH || l1 && u >= THIGH) continue; const a = h.b[u], X = (i * NB + u) * 6; for (let x = 0; x < NB; x++) { if (gg && (x >= UARM && x < THIGH || u >= THIGH && x >= THIGH && (u & 1) !== 0 && (x & 1) !== 0) || l2 && x >= THIGH) continue; const Y = (j * NB + x) * 6; if (HA[X] > HA[Y + 3] || HA[Y] > HA[X + 3] || HA[X + 2] > HA[Y + 5] || HA[Y + 2] > HA[X + 5] || HA[X + 1] > HA[Y + 4] || HA[Y + 1] > HA[X + 4]) continue; const b = g.b[x], m = 0.02 + len(sub(a.v, b.v)) * dt, Sa = a.shapes, Sb = b.shapes; for (let k = 0; k < Sa.length; k++) if (!Sa[k].foot) for (let l = 0; l < Sb.length; l++) if (!Sb[l].foot) this.pair(Sa[k], Sb[l], m); if (h.nap !== g.nap && this.nc > n2) { if (h.nap ? this.stir(b) : this.stir(a)) (h.nap ? h : g).rouse(); n2 = this.nc; } } }
      }
      if (h.nap) continue; const SP = h.selfPairs, tw = h.bt !== null && h.bt.two; for (let q = 0; q < SP.length; q++) { const a = SP[q][0], Sa = a.shapes; if (tw && a.part >= UARM && a.part < THIGH && SP[q][1].part >= UARM && SP[q][1].part < THIGH) continue; const Sb = SP[q][1].shapes; for (let k = 0; k < Sa.length; k++) if (!Sa[k].foot) for (let l = 0; l < Sb.length; l++) { const t = Sb[l]; if (!t.foot && !(t.clav && (a.part === UARM || a.part === UARM + 2))) this.pair(Sa[k], t, 0.01); } }
    }
    if (this.tools.length) this.toolPairs(dt);
    if (this.woke.length) { // щойно розбуджені: опора під ними й справжня вага в уже знайдених дотиках
      for (const h of this.woke) for (const b of h.b) if (!b.asleep) this.onStatic(b, dt);
      for (let i = 0; i < this.nc; i++) { const c = this.pool[i]; if (!this.woke.includes(c.A.human) && !this.woke.includes(c.B.human)) continue; c.mn = this.effm(c.A, c.B, c.ra, c.rb, c.n); c.mu = this.effm(c.A, c.B, c.ra, c.rb, c.u); c.mt = this.effm(c.A, c.B, c.ra, c.rb, c.t); }
    }
  }
  applyC(c, x, y, z) {
    const A = c.A, B = c.B, ra = c.ra, rb = c.rb;
    if (A.im && !(A.asleep && A.human !== null)) { A.v[0] -= x * A.im; A.v[1] -= y * A.im; A.v[2] -= z * A.im; applyAng(A, ra[1] * z - ra[2] * y, ra[2] * x - ra[0] * z, ra[0] * y - ra[1] * x, -1); }
    if (B.im && !(B.asleep && B.human !== null)) { B.v[0] += x * B.im; B.v[1] += y * B.im; B.v[2] += z * B.im; applyAng(B, rb[1] * z - rb[2] * y, rb[2] * x - rb[0] * z, rb[0] * y - rb[1] * x, 1); }
  }
  solveContacts(h, bias, sc) {
    for (let i = 0; i < this.nc; i++) {
      const c = this.pool[i], A = c.A, B = c.B, n = c.n, ra = qrot(A.q, c.la), rb = qrot(B.q, c.lb);
      const s = (B.p[0] - A.p[0] + rb[0] - ra[0]) * n[0] + (B.p[1] - A.p[1] + rb[1] - ra[1]) * n[1] + (B.p[2] - A.p[2] + rb[2] - ra[2]) * n[2] + c.adj;
      let b = 0, ms = 1, is = 0;
      if (s > 0) b = s / h; else if (bias) { b = Math.max(sc.bias * (s + 0.002 < 0 ? s + 0.002 : 0), -2.5); ms = sc.mass; is = sc.imp; }
      let d = -c.mn * ms * (this.relv(c, n) + b) - is * c.in; const ni = Math.min(c.cap * h, Math.max(0, c.in + d)); d = ni - c.in; c.in = ni; if (ni > c.max) c.max = ni;
      const u = c.u, t = c.t, nu = c.iu - c.mu * this.relv(c, u), nt = c.it - c.mt * this.relv(c, t), l = hyp(nu, nt), mx = c.fr * c.in, k = l > mx ? mx / l : 1;
      const du = nu * k - c.iu, dt = nt * k - c.it; c.iu += du; c.it += dt;
      this.applyC(c, n[0] * d + u[0] * du + t[0] * dt, n[1] * d + u[1] * du + t[1] * dt, n[2] * d + u[2] * du + t[2] * dt);
    }
  }
  stepOn = []; stepT = -1; stepN = -1; posts = []; tight = false; // posts — тверді тіла спрощених людей у купі, tight — пристрій не встигає
  autoSub() {
    let calm = true; for (const h of this.humans) if (!h.nap && ((h.bt !== null && h.pu) || (h.state !== 'stand' && h.state !== 'ride') || h.calm < 0.75 || h.nm.stag || h.nm.zap || h.nm.fire || h.holding || h.carry || h.towing || h.saving || h.unstable > 0.6 || h.airT > 0.05)) { calm = false; break; }
    if (calm) for (const b of this.props) if (b.im && !b.asleep && b.im < 1 && b.tag !== 'veh' && len(b.v) > 2.5 && this.humans.some(h => hyp(b.p[0] - h.com[0], b.p[2] - h.com[2]) < 6)) { calm = false; break; }
    this.quietT = calm ? (this.quietT || 0) + 1 : 0; return this.quietT > 30 ? 2 : this.tight ? 3 : 4; // розв'язувач у WASM дешевий: 3 коштує майже як 2, а суглоби й рівновага кращі
  }
  step(dt, sub = 4) {
    const h = dt / sub, B = this.bodies, J = this.joints, hr = h / this.h; this.time += dt;
    if (Math.abs(hr - 1) > 1e-6) { // інший крок: накопичені імпульси «теплого старту» масштабуються, щоб перемикання не смикало
      const k = Math.min(hr, 4); for (const j of J) { for (let i = 0; i < 3; i++) { j.pi[i] *= k; j.mi[i] *= k; j.rows[i].acc *= k; } } for (const c of this.cache.values()) { c.in *= k; c.iu *= k; c.it *= k; }
    } this.h = h;
    const sj = soft(Math.min(90, 0.22 / h), 2, h), sc = soft(Math.min(50, 0.12 / h), 6, h);
    for (const b of B) { set3(b.p0, b.p); set4(b.q0, b.q); }
    this.collide(dt);
    for (const j of J) if (j.on && j.A.asleep !== j.B.asleep && j.A.im && j.B.im) { const b = j.A.asleep ? j.A : j.B; if (b.human !== null && b.human.nap) b.wake(); } // за нього взялися руками
    for (const j of J) j.zz = (j.A.asleep || !j.A.im) && (j.B.asleep || !j.B.im) && (j.A.asleep || j.B.asleep);
    if (!(WK && WK.on && wasmStep(this, sub, h, sj, sc))) for (let k = 0; k < sub; k++) {
      for (const b of B) if (b.im && !b.asleep) {
        const v = b.v, w = b.w, f = b.f, t = b.t, a = Math.exp(-b.angDamp * h), ld = 1 - b.gdrag * h;
        v[0] = (v[0] + f[0] * b.im * h) * ld; v[1] = (v[1] + (f[1] * b.im - this.g) * h) * ld; v[2] = (v[2] + f[2] * b.im * h) * ld;
        applyAng(b, t[0], t[1], t[2], h); w[0] *= a; w[1] *= a; w[2] *= a;
      }
      for (const j of J) if (j.on && !j.zz) { j.prep(h); j.warm(); }
      for (let i = 0; i < this.nc; i++) { const c = this.pool[i], n = c.n, u = c.u, t = c.t; this.applyC(c, n[0] * c.in + u[0] * c.iu + t[0] * c.it, n[1] * c.in + u[1] * c.iu + t[1] * c.it, n[2] * c.in + u[2] * c.iu + t[2] * c.it); }
      for (let it = 0; it < 2; it++) { for (const j of J) if (j.on && !j.zz) j.solve(h, true, sj); this.solveContacts(h, true, sc); }
      for (const b of B) {
        const v = b.v, w = b.w, p = b.p, q = b.q; if (b.asleep || (!b.im && !b.moving)) continue;
        const wl = hyp(w[0], w[1], w[2]); if (wl > 40) { const s = 40 / wl; w[0] *= s; w[1] *= s; w[2] *= s; }
        p[0] += v[0] * h; p[1] += v[1] * h; p[2] += v[2] * h;
        const x = q[0], y = q[1], z = q[2], W = q[3], k2 = h * 0.5;
        q[0] += k2 * (w[0] * W + w[1] * z - w[2] * y); q[1] += k2 * (w[1] * W + w[2] * x - w[0] * z); q[2] += k2 * (w[2] * W + w[0] * y - w[1] * x); q[3] -= k2 * (w[0] * x + w[1] * y + w[2] * z);
        const l = 1 / hyp(q[0], q[1], q[2], q[3]); q[0] *= l; q[1] *= l; q[2] *= l; q[3] *= l;
        if (b.im) b.updJ();
      }
      for (const j of J) if (j.on && !j.zz) j.solve(h, false, sj);
      this.solveContacts(h, false, sc);
    }
    // запобіжник для суглобів: якщо тіло затисло й суглоб розтягло понад 2 см, стягуємо його геометрично
    for (const j of J) if (j.on && j.d && !(j.zz && j.A.human !== null)) for (let k = 0; k < 2; k++) { const A = j.A, B = j.B, a = qrot(A.q, j.la), b = qrot(B.q, j.lb), e = V(B.p[0] + b[0] - A.p[0] - a[0], B.p[1] + b[1] - A.p[1] - a[1], B.p[2] + b[2] - A.p[2] - a[2]), l = len(e); if (l < 0.02) break; const q = 0.6 * (1 - 0.02 / l) / (A.im + B.im); for (let i = 0; i < 3; i++) { A.p[i] += e[i] * q * A.im; B.p[i] -= e[i] * q * B.im; } }
    // пружний відскок
    for (let i = 0; i < this.nc; i++) { const c = this.pool[i]; if (c.rest && c.vn0 < -1 && c.max > 0) { let d = -c.mn * (this.relv(c, c.n) + c.rest * c.vn0); const ni = Math.max(0, c.in + d); d = ni - c.in; c.in = ni; this.applyC(c, c.n[0] * d, c.n[1] * d, c.n[2] * d); } }
    for (const b of B) { b.f[0] = b.f[1] = b.f[2] = b.t[0] = b.t[1] = b.t[2] = 0; b.load = 0; if (b.asleep && b.human !== null) { if (b.human.nap && len(b.v) + len(b.w) * 0.35 > 0.12) b.wake(); continue; } b.touch += dt; b.tipT += dt; if (b.im && !b.human) { const e = len(b.v) + len(b.w) * 0.35; if (b.asleep) { if (e > 0.12) b.wake(); else { b.v.fill(0); b.w.fill(0); } } else { const P = b.sp || (b.sp = [9, 9, 9]), D = b.sq || (b.sq = [0, 0, 0, 0]), mv = hyp(b.p[0] - P[0], b.p[1] - P[1], b.p[2] - P[2]) + 0.4 * (1 - Math.abs(D[0] * b.q[0] + D[1] * b.q[1] + D[2] * b.q[2] + D[3] * b.q[3])); if (mv > 0.006 || e > 0.4) { set3(P, b.p); set4(D, b.q); b.still = 0; } else b.still = (b.still || 0) + dt; if (b.still > 0.7) { b.asleep = true; b.v.fill(0); b.w.fill(0); } } } }
    // кеш імпульсів і звіт про контакти
    const c2 = this.cache2; c2.clear(); this.hits.length = 0;
    for (let i = 0; i < this.nc; i++) {
      const c = this.pool[i]; c2.set(c.key, c);
      if (c.max > 0) {
        if (c.A.post) { const F = c.A.f, q = c.in * sub; F[0] -= c.n[0] * q; F[2] -= c.n[2] * q; }
        if (!(c.A.human && c.A.human === c.B.human)) { if (c.A.human !== null || c.B.human !== null) boneLoad(c, c.max + c.in * (sub - 1)); c.A.load += c.in; c.B.load += c.in; c.A.touch = 0; c.B.touch = 0; if (c.sa.foot) c.A.tipT = 0; if (c.sb.foot) c.B.tipT = 0; }
        if (c.vn0 < -0.8 && (c.A.human !== c.B.human || !c.A.human)) this.hits.push(c);
      }
    }
    // контакти живуть у пулі, тому міняємо пули місцями, щоб кеш лишався чинним
    this.cache2 = this.cache; this.cache = c2; const p = this.pool; this.pool = this.pool2 || []; this.pool2 = p;
    for (const b of B) if (b.im && !(Math.abs(b.p[0]) < 1e4 && Math.abs(b.p[1]) < 1e4 && Math.abs(b.p[2]) < 1e4)) this.broken = b;
  }

  // ---- запити --------------------------------------------------------------
  rayBox(s, o, d, max) {
    const l = qirot(s.q, sub(o, s.a)), e = qirot(s.q, d), h = s.h; let t0 = 0, t1 = max, ax = -1, sg = 1;
    for (let i = 0; i < 3; i++) {
      if (Math.abs(e[i]) < 1e-9) { if (Math.abs(l[i]) > h[i]) return null; continue; }
      let a = (-h[i] - l[i]) / e[i], b = (h[i] - l[i]) / e[i], g = -1; if (a > b) { const x = a; a = b; b = x; g = 1; }
      if (a > t0) { t0 = a; ax = i; sg = g; } if (b < t1) t1 = b; if (t0 > t1) return null;
    }
    if (ax < 0) return null; const n = V(0, 0, 0); n[ax] = sg; return { t: t0, n: qrot(s.q, n).slice() };
  }
  miss(ax, ay, az, bx, by, bz, o, d, m) { // промінь точно минає ці межі
    let t0 = 0, t1 = m, q = d[0], a, b, x; if (q < 1e-9 && q > -1e-9) { if (o[0] < ax || o[0] > bx) return true; } else { a = (ax - o[0]) / q; b = (bx - o[0]) / q; if (a > b) { x = a; a = b; b = x; } if (a > t0) t0 = a; if (b < t1) t1 = b; if (t0 > t1) return true; }
    q = d[1]; if (q < 1e-9 && q > -1e-9) { if (o[1] < ay || o[1] > by) return true; } else { a = (ay - o[1]) / q; b = (by - o[1]) / q; if (a > b) { x = a; a = b; b = x; } if (a > t0) t0 = a; if (b < t1) t1 = b; if (t0 > t1) return true; }
    q = d[2]; if (q < 1e-9 && q > -1e-9) { if (o[2] < az || o[2] > bz) return true; } else { a = (az - o[2]) / q; b = (bz - o[2]) / q; if (a > b) { x = a; a = b; b = x; } if (a > t0) t0 = a; if (b < t1) t1 = b; if (t0 > t1) return true; } return false;
  }
  rayB(s, o, d, max) { // як rayBox, але без сміття: повертає відстань або -1, а нормаль — у this.rn
    const l = qirot(s.q, sub(o, s.a)), e = qirot(s.q, d), h = s.h; let t0 = 0, t1 = max, ax = -1, sg = 1;
    for (let i = 0; i < 3; i++) {
      if (Math.abs(e[i]) < 1e-9) { if (Math.abs(l[i]) > h[i]) return -1; continue; }
      let a = (-h[i] - l[i]) / e[i], b = (h[i] - l[i]) / e[i], g = -1; if (a > b) { const x = a; a = b; b = x; g = 1; }
      if (a > t0) { t0 = a; ax = i; sg = g; } if (b < t1) t1 = b; if (t0 > t1) return -1;
    }
    if (ax < 0) return -1; const n = V(0, 0, 0); n[ax] = sg; set3(this.rn, qrot(s.q, n)); return t0;
  }
  rayS(s, o, d, T) { // одна форма: нова найближча відстань або -1
    const L = s.lo, H = s.hi; if (this.miss(L[0], L[1], L[2], H[0], H[1], H[2], o, d, T)) return -1; if (s.type === BOX) return this.rayB(s, o, d, T);
    // капсула/сфера: найближча точка між променем і віссю
    const a = s.a, b = s.type === CAP ? s.b : s.a, u = sub(b, a), w = sub(o, a), B = dot(d, u), C = dot(u, u), D = dot(d, w), E = dot(u, w), den = C - B * B;
    const tc = C < 1e-9 ? 0 : den > 1e-9 ? clamp((E - B * D) / den, 0, 1) : 0, c = mad(a, u, tc), m = sub(o, c), bb = dot(m, d), disc = bb * bb - dot(m, m) + s.r * s.r;
    if (disc < 0) return -1; const t = -bb - Math.sqrt(disc); if (t > 0 && t < T) { set3(this.rn, norm(sub(mad(o, d, t), c))); return t; } return -1;
  }
  ray(o_, d_, max, opt = NOPT) { // d одиничний; повертає найближче влучання
    const o = this.ro, d = this.rd; set3(o, o_); set3(d, d_); let T = max, bs = null, t = -1; const N = this.bn;
    if (!opt.noStatic) { const F = this.flat(), S = this.statics, ex = o[0] + d[0] * max, ey = o[1] + d[1] * max, ez = o[2] + d[2] * max, x0 = Math.min(o[0], ex) - 1e-6, x1 = Math.max(o[0], ex) + 1e-6, y0 = Math.min(o[1], ey) - 1e-6, y1 = Math.max(o[1], ey) + 1e-6, z0 = Math.min(o[2], ez) - 1e-6, z1 = Math.max(o[2], ez) + 1e-6;
      for (let k = 0, i = 0; k < S.length; k++, i += 6) { if (F[i] > x1 || F[i + 3] < x0 || F[i + 2] > z1 || F[i + 5] < z0 || F[i + 1] > y1 || F[i + 4] < y0) continue; t = this.rayS(S[k], o, d, T); if (t >= 0) { T = t; bs = S[k]; set3(N, this.rn); } } }
    if (!opt.staticOnly) { const P = this.props; for (let i = 0; i < P.length; i++) { if (P[i] === opt.skipB || P[i].kind === 6 || opt.skipL !== undefined && opt.skipL.includes(P[i])) continue; const S = P[i].shapes; for (let k = 0; k < S.length; k++) { t = this.rayS(S[k], o, d, T); if (t >= 0) { T = t; bs = S[k]; set3(N, this.rn); } } }
      if (!opt.noHuman) for (let q = 0; q < 2; q++) { const H = q ? this.far : this.humans; if (H) for (let i = 0; i < H.length; i++) { const h = H[i]; if (h === opt.skip || h === opt.skip2) continue; if (q) { const c = h.com, x = c[0] - o[0], y = c[1] - 0.1 - o[1], z = c[2] - o[2], t = x * d[0] + y * d[1] + z * d[2]; if (t < -1.1 || t > T + 1.1 || x * x + y * y + z * z - t * t > 1.3) continue; h.shapesNow(); } else { if (h.bd) h.bounds(); const L = h.lo, U = h.hi; if (this.miss(L[0], L[1], L[2], U[0], U[1], U[2], o, d, T)) continue; }
        for (let u = 0; u < h.b.length; u++) { const S = h.b[u].shapes; for (let k = 0; k < S.length; k++) { t = this.rayS(S[k], o, d, T); if (t >= 0) { T = t; bs = S[k]; set3(N, this.rn); } } } } } }
    return bs ? { t: T, n: N.slice(), s: bs, body: bs.body, p: mad(o, d, T).slice() } : null;
  }
  ro = [0.1, 0.1, 0.1]; rd = [0.1, 0.1, 0.1]; bn = [0.1, 0.1, 0.1]; go = [0.1, 0.1, 0.1]; gd = [0.1, 0.1, 0.1]; wn = 0;
  static pack(L) { const F = new Float64Array(L.length * 6); for (let k = 0, o = 0; k < L.length; k++, o += 6) { const l = L[k].lo, h = L[k].hi; F[o] = l[0]; F[o + 1] = h[0]; F[o + 2] = l[2]; F[o + 3] = h[2]; F[o + 4] = l[1]; F[o + 5] = h[1]; } L.F = F; return L; }
  under(L, F, n, x, z, y, out) { // найвища поверхня під точкою серед n боксів
    for (let k = 0, i = 0; k < n; k++, i += 6) { if (F[i] > x || F[i + 1] < x || F[i + 2] > z || F[i + 3] < z || F[i + 4] > y || F[i + 5] < out.y - 0.01) continue; const s = L[k]; if (!s.walk || s.type !== BOX) continue; if (s.lev) { const t = y - s.a[1] - s.h[1]; if (t >= 0 && t <= 60 && y - t > out.y) { const n = out.n; out.y = y - t; out.body = s.body; out.mu = s.mu; out.sf = s.sf; n[0] = n[2] = 0; n[1] = 1; } continue; } const t = this.rayB(s, this.go, this.gd, 60); if (t >= 0 && this.rn[1] > 0.6 && y - t > out.y) { out.y = y - t; out.body = s.body; out.mu = s.mu; out.sf = s.sf; set3(out.n, this.rn); } }
  }
  // висота опори під точкою; повертає й тіло, на якому стоїмо
  groundAt(x, z, y, out) {
    out.y = -50; out.sf = 0; out.body = this.ground; out.n[0] = 0; out.n[1] = 1; out.n[2] = 0; const o = this.go, d = this.gd; o[0] = x; o[1] = y; o[2] = z; d[0] = 0; d[1] = -1; d[2] = 0;
    if (this.gridN !== this.statics.length) { // клітинки 4×4 м: під ногами шукаємо лише серед найближчих боксів
      this.gridN = this.statics.length; const G = this.grid = new Map(); this.gridBig = []; for (const s of this.statics) { const a = Math.floor(s.lo[0] / 4), b = Math.floor(s.hi[0] / 4), c = Math.floor(s.lo[2] / 4), e = Math.floor(s.hi[2] / 4); if ((b - a + 1) * (e - c + 1) > 60) { this.gridBig.push(s); continue; } for (let i = a; i <= b; i++) for (let k = c; k <= e; k++) { const q = i * 4096 + k, L = G.get(q); L ? L.push(s) : G.set(q, [s]); } } World.pack(this.gridBig); this.fine.clear(); for (const w of this.statics) { const q = w.q; w.lev = w.type === BOX && q[0] === 0 && q[1] === 0 && q[2] === 0; } /* рівний і не повернутий: верх відомий без променя */
    }
    this.under(this.gridBig, this.gridBig.F, this.gridBig.length, x, z, y, out); if (this.stepT !== this.time || this.stepN !== this.props.length || this.stepP !== PLACED) this.steps();
    const cx = Math.floor(x), cz = Math.floor(z), key = cx * 4096 + cz; let c = this.fine.get(key); if (!c) this.fine.set(key, c = this.cellAt(cx, cz)); if (c.L.length) this.under(c.L, c.L.F, c.L.length, x, z, y, out);
    if (c.v !== this.stillV) { c.v = this.stillV; const P = c.P, Q = this.stepOn, F = this.wf, Z = this.wz; P.length = 0; for (let k = 0, o = 0; k < Q.length; k++, o += 6) if (Z[k] && F[o] <= cx + 1 && F[o + 1] >= cx && F[o + 2] <= cz + 1 && F[o + 3] >= cz) P.push(Q[k]); World.pack(P); }
    if (c.P.length) this.under(c.P, c.P.F, c.P.length, x, z, y, out); if (this.liveOn.length) this.under(this.liveOn, this.lf, this.liveOn.length, x, z, y, out);
    return out;
  }
  static list() { const a = [null]; a.length = 0; return a; } // одразу масив об'єктів
  fine = new Map(); liveOn = World.list(); lf = new Float64Array(0); li = new Int32Array(0); wz = new Uint8Array(0); stillV = 0; stepP = -1;
  cellAt(x, z) { const L = World.list(), q = this.grid.get(Math.floor(x / 4) * 4096 + Math.floor(z / 4)); if (q) for (const w of q) if (w.lo[0] <= x + 1 && w.hi[0] >= x && w.lo[2] <= z + 1 && w.hi[2] >= z) L.push(w); World.pack(L); return { L, P: World.list(), v: -1 }; }
  steps() { // бокси речей, на які можна стати: ті, що сплять, лежать у клітинках, а щотіку оновлюються лише рухомі
    const W = this.stepOn, all = this.stepN !== this.props.length || this.stepP !== PLACED; this.stepT = this.time; this.stepN = this.props.length; this.stepP = PLACED;
    if (all) { W.length = 0; for (const b of this.props) for (const q of b.shapes) if (q.type === BOX) W.push(q); if (this.wf.length < W.length * 6) { this.wf = new Float64Array(W.length * 6 + 60); this.lf = new Float64Array(W.length * 6 + 60); this.wz = new Uint8Array(W.length + 10); } this.stillV++; }
    const F = this.wf, G = this.lf, Z = this.wz, V = this.liveOn; let n = 0; for (let k = 0, o = 0; k < W.length; k++, o += 6) { const q = W[k], z = q.body.asleep ? 1 : 0, was = Z[k]; if (z && was && !all) continue; const l = q.lo, h = q.hi; F[o] = l[0]; F[o + 1] = h[0]; F[o + 2] = l[2]; F[o + 3] = h[2]; F[o + 4] = l[1]; F[o + 5] = h[1]; if (z !== was) { Z[k] = z; this.stillV++; } if (!z) { const e = n * 6; for (let i = 0; i < 6; i++) G[e + i] = F[o + i]; V[n++] = q; } } V.length = n;
  }
}
