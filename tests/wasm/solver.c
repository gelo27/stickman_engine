// Ядро фізики: підкроки, суглоби, контакти, рух тіл. Дослівний переклад World.step / Joint з JavaScript: той самий порядок дій, тому результат збігається біт у біт.
// Збірка: node tests/wasm/build.mjs. Розкладка пам'яті має збігатися з tests/patch/wasm.mjs.
#define N __attribute__((noinline))
#define I static inline __attribute__((always_inline))
typedef double d;
__attribute__((import_module("m"), import_name("a"))) extern d atan2_(d, d);
#define PI 3.141592653589793
enum { NB = 1024, NJ = 1024, NC = 4096 };
typedef struct { d p[3], q[4], v[3], w[3], f[3], t[3], J[9], ii[3], im, damp, ld, act, mov; } Body; // 36
typedef struct { d on, side, acc, ax, ay, az, C, m, eq; } Row; // 9
typedef struct { d a, b, type, la[3], lb[3], min, max, cone, coneC[3], axis[3], twist, qt[4], wt[3], kp, kd, tmax, fmax, pi[3], mi[3]; Row r[3]; d hasM, ra[3], rb[3], Ki[9], C[3], Mi[9], e[3], gam, bet; } Joint; // 38 + 27 + 33 = 98
typedef struct { d a, b, n[3], u[3], t[3], ra[3], rb[3], la[3], lb[3], adj, mn, mu, mt, fr, cap, in, iu, it, max; } Con; // 33
static Body B[NB]; static Joint Jt[NJ]; static Con Ct[NC];
__attribute__((export_name("b"))) void *pb(void) { return B; } __attribute__((export_name("j"))) void *pj(void) { return Jt; } __attribute__((export_name("c"))) void *pc(void) { return Ct; }
I d sq(d x) { return __builtin_sqrt(x); }
I void rot(const d *q, d a, d b, d c, d *o) { const d x = q[0], y = q[1], z = q[2], w = q[3], tx = 2 * (y * c - z * b), ty = 2 * (z * a - x * c), tz = 2 * (x * b - y * a); o[0] = a + w * tx + y * tz - z * ty; o[1] = b + w * ty + z * tx - x * tz; o[2] = c + w * tz + x * ty - y * tx; }
I void qmul(const d *a, const d *b, d *o) {
  const d x = a[3] * b[0] + a[0] * b[3] + a[1] * b[2] - a[2] * b[1], y = a[3] * b[1] - a[0] * b[2] + a[1] * b[3] + a[2] * b[0], z = a[3] * b[2] + a[0] * b[1] - a[1] * b[0] + a[2] * b[3], w = a[3] * b[3] - a[0] * b[0] - a[1] * b[1] - a[2] * b[2]; o[0] = x; o[1] = y; o[2] = z; o[3] = w; }
I void conj(const d *a, d *o) { o[0] = -a[0]; o[1] = -a[1]; o[2] = -a[2]; o[3] = a[3]; }
I d dot(const d *a, const d *b) { return a[0] * b[0] + a[1] * b[1] + a[2] * b[2]; }
I void cross(const d *a, const d *b, d *o) { o[0] = a[1] * b[2] - a[2] * b[1]; o[1] = a[2] * b[0] - a[0] * b[2]; o[2] = a[0] * b[1] - a[1] * b[0]; }
I d wrap(d a) { a = a + PI; if (a >= 2 * PI) a -= 2 * PI; else if (a <= -2 * PI) a += 2 * PI; return (a < 0 ? a + 2 * PI : a) - PI; } // |a| <= 2π
I void inv3(const d *m, d *o) { const d a = m[0], b = m[1], c = m[2], e_ = m[4], e = m[5], f = m[8], A = e_ * f - e * e, B_ = c * e - b * f, C = b * e - c * e_, D = 1 / (a * A + b * B_ + c * C); o[0] = A * D; o[1] = o[3] = B_ * D; o[2] = o[6] = C * D; o[4] = (a * f - c * c) * D; o[5] = o[7] = (b * c - a * e) * D; o[8] = (a * e_ - b * b) * D; }
I void ang(Body *b, d x, d y, d z, d s) { const d *J = b->J; d *w = b->w; x *= s; y *= s; z *= s; w[0] += J[0] * x + J[1] * y + J[2] * z; w[1] += J[3] * x + J[4] * y + J[5] * z; w[2] += J[6] * x + J[7] * y + J[8] * z; }
I void updJ(Body *B) {
  const d x = B->q[0], y = B->q[1], z = B->q[2], w = B->q[3], a = B->ii[0], b = B->ii[1], c = B->ii[2]; d *J = B->J;
  const d r0 = 1 - 2 * (y * y + z * z), r1 = 2 * (x * y - w * z), r2 = 2 * (x * z + w * y), r3 = 2 * (x * y + w * z), r4 = 1 - 2 * (x * x + z * z), r5 = 2 * (y * z - w * x), r6 = 2 * (x * z - w * y), r7 = 2 * (y * z + w * x), r8 = 1 - 2 * (x * x + y * y);
  J[0] = r0 * r0 * a + r1 * r1 * b + r2 * r2 * c; J[4] = r3 * r3 * a + r4 * r4 * b + r5 * r5 * c; J[8] = r6 * r6 * a + r7 * r7 * b + r8 * r8 * c;
  J[1] = J[3] = r0 * r3 * a + r1 * r4 * b + r2 * r5 * c; J[2] = J[6] = r0 * r6 * a + r1 * r7 * b + r2 * r8 * c; J[5] = J[7] = r3 * r6 * a + r4 * r7 * b + r5 * r8 * c;
}
N static void row(Joint *j, Row *r, const d *ax, d C, d eq, d side) {
  if (r->side != side || !r->on) r->acc = 0; r->ax = ax[0]; r->ay = ax[1]; r->az = ax[2]; r->C = C; r->eq = eq; r->side = side; r->on = 1;
  const d *a = B[(int)j->a].J, *b = B[(int)j->b].J, x = r->ax, y = r->ay, z = r->az;
  const d k = x * ((a[0] + b[0]) * x + (a[1] + b[1]) * y + (a[2] + b[2]) * z) + y * ((a[3] + b[3]) * x + (a[4] + b[4]) * y + (a[5] + b[5]) * z) + z * ((a[6] + b[6]) * x + (a[7] + b[7]) * y + (a[8] + b[8]) * z); r->m = k > 0 ? 1 / k : 0; }
#define T_BALL 0
#define T_HINGE 1
#define T_MOTOR 2
#define T_POINT 3
static void prep(Joint *j, d h) {
  Body *A = &B[(int)j->a], *Q = &B[(int)j->b]; const d *Ja = A->J, *Jb = Q->J; const int T = (int)j->type;
  if (T != T_POINT) {
    j->hasM = j->tmax > 0 && (j->kp > 0 || j->kd > 0);
    if (j->hasM) {
      const d g = 1 / (h * (j->kd + h * j->kp)); j->gam = g; j->bet = h * j->kp * g; d q[4], M[9]; qmul(A->q, j->qt, q); conj(q, q); qmul(Q->q, q, q);
      { const d s = q[3] < 0 ? -1 : 1, l = sq(q[0] * q[0] + q[1] * q[1] + q[2] * q[2]); if (l < 1e-9) j->e[0] = j->e[1] = j->e[2] = 0; else { const d k = 2 * atan2_(l, q[3] * s) * s / l; j->e[0] = q[0] * k; j->e[1] = q[1] * k; j->e[2] = q[2] * k; } }
      for (int i = 0; i < 9; i++) M[i] = Ja[i] + Jb[i]; M[0] += g; M[4] += g; M[8] += g; inv3(M, j->Mi);
    } else j->mi[0] = j->mi[1] = j->mi[2] = 0;
    Row *R = j->r;
    if (T == T_HINGE) {
      d xa[3], xb[3], e[3], t1[3], t2[3], c[4], q[4]; rot(A->q, 1, 0, 0, xa); rot(Q->q, 1, 0, 0, xb); cross(xb, xa, e); rot(A->q, 0, 1, 0, t1); rot(A->q, 0, 0, 1, t2);
      row(j, &R[0], t1, -dot(e, t1), 1, 1); row(j, &R[1], t2, -dot(e, t2), 1, 1); conj(A->q, c); qmul(c, Q->q, q); const d th = wrap(2 * atan2_(q[0], q[3]));
      if (th - j->min < j->max - th) row(j, &R[2], xa, th - j->min, 0, 1); else { for (int i = 0; i < 3; i++) xa[i] = xa[i] * -1; row(j, &R[2], xa, j->max - th, 0, 2); }
    } else if (T == T_BALL) {
      d db[3], ca[3], n[3]; rot(Q->q, j->axis[0], j->axis[1], j->axis[2], db); rot(A->q, j->coneC[0], j->coneC[1], j->coneC[2], ca); cross(ca, db, n); const d l = sq(n[0] * n[0] + n[1] * n[1] + n[2] * n[2]), an = atan2_(l, dot(ca, db));
      if (l > 1e-4) { const d k = -1 / l; for (int i = 0; i < 3; i++) n[i] = n[i] * k; row(j, &R[0], n, j->cone - an, 0, 1); } else R[0].on = 0;
      if (j->twist) { d c[4], q[4]; conj(A->q, c); qmul(c, Q->q, q); const d tw = wrap(2 * atan2_(dot(q, j->axis), q[3])); if (tw < 0) row(j, &R[1], db, tw + j->twist, 0, 1); else { for (int i = 0; i < 3; i++) db[i] = db[i] * -1; row(j, &R[1], db, j->twist - tw, 0, 2); } }
    }
  }
  if (T != T_MOTOR) {
    d *ra = j->ra, *rb = j->rb, K[9]; rot(A->q, j->la[0], j->la[1], j->la[2], ra); rot(Q->q, j->lb[0], j->lb[1], j->lb[2], rb);
    for (int i = 0; i < 3; i++) j->C[i] = Q->p[i] + rb[i] - A->p[i] - ra[i];
    const d im = A->im + Q->im; K[0] = im; K[1] = 0; K[2] = 0; K[4] = im; K[5] = 0; K[8] = im;
    for (int s = 0; s < 2; s++) { const d *J = s ? Jb : Ja, *r = s ? rb : ra, x = r[0], y = r[1], z = r[2];
      const d a0 = -z * J[3] + y * J[6], a1 = -z * J[4] + y * J[7], a2 = -z * J[5] + y * J[8], b0 = z * J[0] - x * J[6], b1 = z * J[1] - x * J[7], b2 = z * J[2] - x * J[8], c0 = -y * J[0] + x * J[3], c1 = -y * J[1] + x * J[4]; (void)b1;
      K[0] += -z * a1 + y * a2; K[1] += z * a0 - x * a2; K[2] += -y * a0 + x * a1; K[4] += z * b0 - x * b2; K[5] += -y * b0 + x * b1; K[8] += -y * c0 + x * c1; }
    K[3] = K[1]; K[6] = K[2]; K[7] = K[5]; inv3(K, j->Ki);
  }
}
I void applyP(Joint *j, Body *A, Body *Q, d x, d y, d z) {
  const d *ra = j->ra, *rb = j->rb; A->v[0] -= x * A->im; A->v[1] -= y * A->im; A->v[2] -= z * A->im; Q->v[0] += x * Q->im; Q->v[1] += y * Q->im; Q->v[2] += z * Q->im;
  ang(A, ra[1] * z - ra[2] * y, ra[2] * x - ra[0] * z, ra[0] * y - ra[1] * x, -1); ang(Q, rb[1] * z - rb[2] * y, rb[2] * x - rb[0] * z, rb[0] * y - rb[1] * x, 1); }
static void warm(Joint *j) {
  Body *A = &B[(int)j->a], *Q = &B[(int)j->b]; const int T = (int)j->type;
  if (T != T_POINT) { const d *m = j->mi; ang(A, m[0], m[1], m[2], -1); ang(Q, m[0], m[1], m[2], 1); for (int i = 0; i < 3; i++) { Row *r = &j->r[i]; if (r->on && r->acc) { ang(A, r->ax, r->ay, r->az, -r->acc); ang(Q, r->ax, r->ay, r->az, r->acc); } } }
  if (T != T_MOTOR) applyP(j, A, Q, j->pi[0], j->pi[1], j->pi[2]);
}
static void solve(Joint *j, d h, int bias, d sb, d sm, d si) {
  Body *A = &B[(int)j->a], *Q = &B[(int)j->b]; const int T = (int)j->type;
  if (T != T_POINT) {
    if (j->hasM) {
      const d g = j->gam, be = j->bet; d *m = j->mi; const d *e = j->e, *w = j->wt, *M = j->Mi;
      const d cx = Q->w[0] - A->w[0] - w[0] + be * e[0] + g * m[0], cy = Q->w[1] - A->w[1] - w[1] + be * e[1] + g * m[1], cz = Q->w[2] - A->w[2] - w[2] + be * e[2] + g * m[2];
      d x = m[0] - (M[0] * cx + M[1] * cy + M[2] * cz), y = m[1] - (M[3] * cx + M[4] * cy + M[5] * cz), z = m[2] - (M[6] * cx + M[7] * cy + M[8] * cz);
      const d l = sq(x * x + y * y + z * z), mx = j->tmax * h; if (l > mx) { const d s = mx / l; x *= s; y *= s; z *= s; }
      const d dx = x - m[0], dy = y - m[1], dz = z - m[2]; m[0] = x; m[1] = y; m[2] = z; ang(A, dx, dy, dz, -1); ang(Q, dx, dy, dz, 1);
    }
    for (int i = 0; i < 3; i++) { Row *r = &j->r[i]; if (!r->on) continue; const d cd = (Q->w[0] - A->w[0]) * r->ax + (Q->w[1] - A->w[1]) * r->ay + (Q->w[2] - A->w[2]) * r->az; d b = 0, ms = 1, is = 0;
      if (!r->eq && r->C > 0) b = r->C / h; else if (bias) { b = sb * r->C; b = b < -8 ? -8 : b > 8 ? 8 : b; ms = sm; is = si; }
      d D = -r->m * ms * (cd + b) - is * r->acc; const d s = r->acc + D, n = r->eq ? s : s > 0 ? s : 0; D = n - r->acc; r->acc = n; if (D) { ang(A, r->ax, r->ay, r->az, -D); ang(Q, r->ax, r->ay, r->az, D); } }
  }
  if (T != T_MOTOR) {
    const d *ra = j->ra, *rb = j->rb, *a = A->w, *b = Q->w, *K = j->Ki, *C = j->C; d *p = j->pi;
    d cx = Q->v[0] + b[1] * rb[2] - b[2] * rb[1] - A->v[0] - a[1] * ra[2] + a[2] * ra[1], cy = Q->v[1] + b[2] * rb[0] - b[0] * rb[2] - A->v[1] - a[2] * ra[0] + a[0] * ra[2], cz = Q->v[2] + b[0] * rb[1] - b[1] * rb[0] - A->v[2] - a[0] * ra[1] + a[1] * ra[0];
    d ms = 1, is = 0; if (bias) { cx += sb * C[0]; cy += sb * C[1]; cz += sb * C[2]; ms = sm; is = si; }
    d x = -ms * (K[0] * cx + K[1] * cy + K[2] * cz) - is * p[0], y = -ms * (K[3] * cx + K[4] * cy + K[5] * cz) - is * p[1], z = -ms * (K[6] * cx + K[7] * cy + K[8] * cz) - is * p[2];
    if (j->fmax) { d nx = p[0] + x, ny = p[1] + y, nz = p[2] + z; const d l = sq(nx * nx + ny * ny + nz * nz), mx = j->fmax * h; if (l > mx) { const d s = mx / l; nx *= s; ny *= s; nz *= s; } x = nx - p[0]; y = ny - p[1]; z = nz - p[2]; }
    p[0] += x; p[1] += y; p[2] += z; applyP(j, A, Q, x, y, z);
  }
}
I void applyC(Con *c, Body *A, Body *Q, d x, d y, d z) { const d *ra = c->ra, *rb = c->rb;
  if (A->im) { A->v[0] -= x * A->im; A->v[1] -= y * A->im; A->v[2] -= z * A->im; ang(A, ra[1] * z - ra[2] * y, ra[2] * x - ra[0] * z, ra[0] * y - ra[1] * x, -1); }
  if (Q->im) { Q->v[0] += x * Q->im; Q->v[1] += y * Q->im; Q->v[2] += z * Q->im; ang(Q, rb[1] * z - rb[2] * y, rb[2] * x - rb[0] * z, rb[0] * y - rb[1] * x, 1); } }
I d relv(Con *c, Body *A, Body *Q, const d *D) { const d *a = A->w, *b = Q->w, *ra = c->ra, *rb = c->rb;
  return (Q->v[0] + b[1] * rb[2] - b[2] * rb[1] - A->v[0] - a[1] * ra[2] + a[2] * ra[1]) * D[0] + (Q->v[1] + b[2] * rb[0] - b[0] * rb[2] - A->v[1] - a[2] * ra[0] + a[0] * ra[2]) * D[1] + (Q->v[2] + b[0] * rb[1] - b[1] * rb[0] - A->v[2] - a[0] * ra[1] + a[1] * ra[0]) * D[2]; }
static void contacts(int nc, d h, int bias, d sb, d sm, d si) {
  for (int i = 0; i < nc; i++) { Con *c = &Ct[i]; Body *A = &B[(int)c->a], *Q = &B[(int)c->b]; const d *n = c->n, *u = c->u, *t = c->t; d ra[3], rb[3]; rot(A->q, c->la[0], c->la[1], c->la[2], ra); rot(Q->q, c->lb[0], c->lb[1], c->lb[2], rb);
    const d s = (Q->p[0] - A->p[0] + rb[0] - ra[0]) * n[0] + (Q->p[1] - A->p[1] + rb[1] - ra[1]) * n[1] + (Q->p[2] - A->p[2] + rb[2] - ra[2]) * n[2] + c->adj; d b = 0, ms = 1, is = 0;
    if (s > 0) b = s / h; else if (bias) { b = sb * (s + 0.002 < 0 ? s + 0.002 : 0); if (b < -2.5) b = -2.5; ms = sm; is = si; }
    d D = -c->mn * ms * (relv(c, A, Q, n) + b) - is * c->in; const d q = c->in + D, m = q > 0 ? q : 0, cp = c->cap * h, ni = cp < m ? cp : m; D = ni - c->in; c->in = ni; if (ni > c->max) c->max = ni;
    const d nu = c->iu - c->mu * relv(c, A, Q, u), nt = c->it - c->mt * relv(c, A, Q, t), l = sq(nu * nu + nt * nt), mx = c->fr * c->in, k = l > mx ? mx / l : 1, du = nu * k - c->iu, dt = nt * k - c->it; c->iu += du; c->it += dt;
    applyC(c, A, Q, n[0] * D + u[0] * du + t[0] * dt, n[1] * D + u[1] * du + t[1] * dt, n[2] * D + u[2] * du + t[2] * dt); }
}
__attribute__((export_name("s"))) void step(int nb, int nj, int nc, int sub, d h, d g, d jb, d jm, d ji, d cb, d cm, d ci) {
  for (int k = 0; k < sub; k++) {
    for (int i = 0; i < nb; i++) { Body *b = &B[i]; if (!b->act) continue; d *v = b->v, *w = b->w; const d *f = b->f, a = b->damp, ld = b->ld;
      v[0] = (v[0] + f[0] * b->im * h) * ld; v[1] = (v[1] + (f[1] * b->im - g) * h) * ld; v[2] = (v[2] + f[2] * b->im * h) * ld; ang(b, b->t[0], b->t[1], b->t[2], h); w[0] *= a; w[1] *= a; w[2] *= a; }
    for (int i = 0; i < nj; i++) { prep(&Jt[i], h); warm(&Jt[i]); }
    for (int i = 0; i < nc; i++) { Con *c = &Ct[i]; const d *n = c->n, *u = c->u, *t = c->t; applyC(c, &B[(int)c->a], &B[(int)c->b], n[0] * c->in + u[0] * c->iu + t[0] * c->it, n[1] * c->in + u[1] * c->iu + t[1] * c->it, n[2] * c->in + u[2] * c->iu + t[2] * c->it); }
    for (int it = 0; it < 2; it++) { for (int i = 0; i < nj; i++) solve(&Jt[i], h, 1, jb, jm, ji); contacts(nc, h, 1, cb, cm, ci); }
    for (int i = 0; i < nb; i++) { Body *b = &B[i]; if (!b->mov) continue; d *v = b->v, *w = b->w, *p = b->p, *q = b->q; const d wl = sq(w[0] * w[0] + w[1] * w[1] + w[2] * w[2]); if (wl > 40) { const d s = 40 / wl; w[0] *= s; w[1] *= s; w[2] *= s; }
      p[0] += v[0] * h; p[1] += v[1] * h; p[2] += v[2] * h; const d x = q[0], y = q[1], z = q[2], W = q[3], k2 = h * 0.5;
      q[0] += k2 * (w[0] * W + w[1] * z - w[2] * y); q[1] += k2 * (w[1] * W + w[2] * x - w[0] * z); q[2] += k2 * (w[2] * W + w[0] * y - w[1] * x); q[3] -= k2 * (w[0] * x + w[1] * y + w[2] * z);
      const d l = 1 / sq(q[0] * q[0] + q[1] * q[1] + q[2] * q[2] + q[3] * q[3]); q[0] *= l; q[1] *= l; q[2] *= l; q[3] *= l; if (b->im) updJ(b); }
    for (int i = 0; i < nj; i++) solve(&Jt[i], h, 0, jb, jm, ji); contacts(nc, h, 0, cb, cm, ci);
  }
}
