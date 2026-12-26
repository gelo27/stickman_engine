// ДОСЛІД, гра цього ще не використовує. Той самий порядок дій, що в solver.c, але суглоби йдуть пачками по L людей (f32x4, з -DF64 — f64x2). Вхід і вихід — та сама пам'ять f64, тож це пряма заміна.
// Людина — 13 суглобів у сталому порядку: чотири людини рахуються разом, а порядок усередині кожної не змінюється. Усе нестандартне (хват, вимкнений суглоб) іде пачками без спільних тіл.
// Перевірка й заміри: node tests/wasm/simd.mjs. Число в усі смуги — лише через s1 зі списком: цикл компілятор робить через пам'ять, і ядро стає вдвічі повільнішим за звичайне.
#define N __attribute__((noinline))
#define I static inline __attribute__((always_inline))
typedef double d;
__attribute__((import_module("m"), import_name("a"))) extern d atan2_(d, d);
#ifdef F64
enum { L = 2 }; typedef double S; typedef long long MI; 
#else
enum { L = 4 }; typedef float S; typedef int MI;
#endif
typedef S V __attribute__((vector_size(16))); typedef MI M __attribute__((vector_size(16)));
#define PI 3.141592653589793
enum { NB = 1024, NJ = 1024, NC = 4096, NP = 100 };
typedef struct { d p[3], q[4], v[3], w[3], f[3], t[3], J[9], ii[3], im, damp, ld, act, mov; } Body;
typedef struct { d on, side, acc, ax, ay, az, C, m, eq; } Row;
typedef struct { d a, b, type, la[3], lb[3], min, max, cone, coneC[3], axis[3], twist, qt[4], wt[3], kp, kd, tmax, fmax, pi[3], mi[3]; Row r[3]; d hasM, ra[3], rb[3], Ki[9], C[3], Mi[9], e[3], gam, bet; } Joint;
typedef struct { d a, b, n[3], u[3], t[3], ra[3], rb[3], la[3], lb[3], adj, mn, mu, mt, fr, cap, in, iu, it, max; } Con;
static Body B[NB]; static Joint Jt[NJ]; static Con Ct[NC];
__attribute__((export_name("b"))) void *pb(void) { return B; } __attribute__((export_name("j"))) void *pj(void) { return Jt; } __attribute__((export_name("c"))) void *pc(void) { return Ct; }

typedef struct { V p[3], q[4], v[3], w[3], J[6], im, ii[3], f[3], t[3], damp, ld; M act, mov; } VB; // J: xx xy xz yy yz zz
typedef struct { V side, acc, ax, ay, az, C, m; M on; } VR;
typedef struct { V la[3], lb[3], min, max, cone, coneC[3], axis[3], twist, qt[4], wt[3], kp, kd, tmax, fmax, pi[3], mi[3]; VR r[3]; V ra[3], rb[3], Ki[6], C[3], Mi[6], e[3], gam, bet; M hm; VB *A, *Q; int type, n, any, lim, ga, gb, jx[L], xa[L], xb[L]; } VJ;
typedef struct { S n[3], u[3], t[3], ra[3], rb[3], la[3], lb[3], adj, mn, mu, mt, fr, cap, in, iu, it, max; S *A, *Q; } SC;
static VB P[NB]; static VJ G[NJ + 16]; static SC C4[NC]; static VB Ta, Tb, An[NP]; static int bm[NB], last[NB], np, ng, nblk;
int misc = 0; __attribute__((export_name("m"))) void setMisc(int m) { misc = m; } __attribute__((export_name("n"))) int groups(void) { return ng; }

#ifdef F64
I V s1(S a) { return (V){ a, a }; }
#else
I V s1(S a) { return (V){ a, a, a, a }; }
#endif
#define K(a) s1((S)(a))
I V sel(M m, V a, V b) { return (V)((m & (M)a) | (~m & (M)b)); }
I V vsq(V a) { return __builtin_elementwise_sqrt(a); }
I V vabs(V a) { return __builtin_elementwise_abs(a); }
#ifdef F64
#ifdef OWN
I V vatan2(V y, V x) { const V ax = vabs(x), ay = vabs(y); const M sw = ay > ax; const V mx = sel(sw, ay, ax), mn = sel(sw, ax, ay); V t = sel(mx > K(0), mn / sel(mx > K(0), mx, K(1)), K(0)); const M big = t > K(0.4142135623730951); t = sel(big, (t - K(1)) / (t + K(1)), t); const V z = t * t;
  const V p = (((K(-8.750608600031904122785E-1) * z + K(-1.615753718733365076637E1)) * z + K(-7.500855792314704667340E1)) * z + K(-1.228866684490136173410E2)) * z + K(-6.485021904942025371773E1), q = ((((z + K(2.485846490142306297962E1)) * z + K(1.650270098316988542046E2)) * z + K(4.328810604912902668951E2)) * z + K(4.853903996359136964868E2)) * z + K(1.945506571482613964425E2);
  V r = t * z * (p / q) + t; r = sel(big, r + K(PI / 4), r); r = sel(sw, K(PI / 2) - r, r); r = sel(x < K(0), K(PI) - r, r); return sel(y < K(0), -r, r); }
#else
I V vatan2(V y, V x) { return (V){ atan2_(y[0], x[0]), atan2_(y[1], x[1]) }; }
#endif
#else
I V vatan2(V y, V x) { const V ax = vabs(x), ay = vabs(y); const M sw = ay > ax; const V mx = sel(sw, ay, ax), mn = sel(sw, ax, ay); V t = sel(mx > K(0), mn / sel(mx > K(0), mx, K(1)), K(0)); const M big = t > K(0.41421356f); t = sel(big, (t - K(1)) / (t + K(1)), t); const V z = t * t;
  V r = (((K(8.05374449538e-2f) * z - K(1.38776856032e-1f)) * z + K(1.99777106478e-1f)) * z - K(3.33329491539e-1f)) * z * t + t; r = sel(big, r + K(PI / 4), r); r = sel(sw, K(PI / 2) - r, r); r = sel(x < K(0), K(PI) - r, r); return sel(y < K(0), -r, r); }
#endif
I void rot(const V *q, V a, V b, V c, V *o) { const V x = q[0], y = q[1], z = q[2], w = q[3], tx = K(2) * (y * c - z * b), ty = K(2) * (z * a - x * c), tz = K(2) * (x * b - y * a); o[0] = a + w * tx + y * tz - z * ty; o[1] = b + w * ty + z * tx - x * tz; o[2] = c + w * tz + x * ty - y * tx; }
I void qmul(const V *a, const V *b, V *o) {
  const V x = a[3] * b[0] + a[0] * b[3] + a[1] * b[2] - a[2] * b[1], y = a[3] * b[1] - a[0] * b[2] + a[1] * b[3] + a[2] * b[0], z = a[3] * b[2] + a[0] * b[1] - a[1] * b[0] + a[2] * b[3], w = a[3] * b[3] - a[0] * b[0] - a[1] * b[1] - a[2] * b[2]; o[0] = x; o[1] = y; o[2] = z; o[3] = w; }
I void conj(const V *a, V *o) { o[0] = -a[0]; o[1] = -a[1]; o[2] = -a[2]; o[3] = a[3]; }
I V dot(const V *a, const V *b) { return a[0] * b[0] + a[1] * b[1] + a[2] * b[2]; }
I void cross(const V *a, const V *b, V *o) { o[0] = a[1] * b[2] - a[2] * b[1]; o[1] = a[2] * b[0] - a[0] * b[2]; o[2] = a[0] * b[1] - a[1] * b[0]; }
I V wrap(V a) { const V p2 = K(2 * PI); a = a + K(PI); a = sel(a >= p2, a - p2, sel(a <= -p2, a + p2, a)); return sel(a < K(0), a + p2, a) - K(PI); }
I void inv3(const V *m, V *o) { const V a = m[0], b = m[1], c = m[2], e_ = m[3], e = m[4], f = m[5], A = e_ * f - e * e, B_ = c * e - b * f, C = b * e - c * e_, D = K(1) / (a * A + b * B_ + c * C); o[0] = A * D; o[1] = B_ * D; o[2] = C * D; o[3] = (a * f - c * c) * D; o[4] = (b * c - a * e) * D; o[5] = (a * e_ - b * b) * D; }
I void ang(VB *b, V x, V y, V z, V s) { const V *J = b->J; V *w = b->w; x *= s; y *= s; z *= s; w[0] += J[0] * x + J[1] * y + J[2] * z; w[1] += J[1] * x + J[3] * y + J[4] * z; w[2] += J[2] * x + J[4] * y + J[5] * z; }
I void updJ(VB *B, M m) {
  const V x = B->q[0], y = B->q[1], z = B->q[2], w = B->q[3], a = B->ii[0], b = B->ii[1], c = B->ii[2], o = K(1), t = K(2); V *J = B->J;
  const V r0 = o - t * (y * y + z * z), r1 = t * (x * y - w * z), r2 = t * (x * z + w * y), r3 = t * (x * y + w * z), r4 = o - t * (x * x + z * z), r5 = t * (y * z - w * x), r6 = t * (x * z - w * y), r7 = t * (y * z + w * x), r8 = o - t * (x * x + y * y);
  J[0] = sel(m, r0 * r0 * a + r1 * r1 * b + r2 * r2 * c, J[0]); J[3] = sel(m, r3 * r3 * a + r4 * r4 * b + r5 * r5 * c, J[3]); J[5] = sel(m, r6 * r6 * a + r7 * r7 * b + r8 * r8 * c, J[5]);
  J[1] = sel(m, r0 * r3 * a + r1 * r4 * b + r2 * r5 * c, J[1]); J[2] = sel(m, r0 * r6 * a + r1 * r7 * b + r2 * r8 * c, J[2]); J[4] = sel(m, r3 * r6 * a + r4 * r7 * b + r5 * r8 * c, J[4]);
}
I void row(VB *A, VB *Q, VR *r, const V *ax, V C, V side, M on) {
  r->acc = sel((r->side == side) & r->on, r->acc, K(0)); r->ax = ax[0]; r->ay = ax[1]; r->az = ax[2]; r->C = C; r->side = side; r->on = on; const V *a = A->J, *b = Q->J, x = ax[0], y = ax[1], z = ax[2];
  const V k = x * ((a[0] + b[0]) * x + (a[1] + b[1]) * y + (a[2] + b[2]) * z) + y * ((a[1] + b[1]) * x + (a[3] + b[3]) * y + (a[4] + b[4]) * z) + z * ((a[2] + b[2]) * x + (a[4] + b[4]) * y + (a[5] + b[5]) * z); r->m = sel(k > K(0), K(1) / k, K(0)); }
#define T_BALL 0
#define T_HINGE 1
#define T_MOTOR 2
#define T_POINT 3
I void prep(VJ *j, VB *A, VB *Q, S hh, const int T) {
  const V *Ja = A->J, *Jb = Q->J, h = K(hh), o = K(1), z0 = K(0);
  if (T != T_POINT) {
    if (j->any) {
      const M hm = j->hm; const V g = o / (h * (j->kd + h * j->kp)); V q[4], Mm[6], Mo[6]; qmul(A->q, j->qt, q); conj(q, q); qmul(Q->q, q, q);
      const V s = sel(q[3] < z0, -o, o), l = vsq(q[0] * q[0] + q[1] * q[1] + q[2] * q[2]), k = K(2) * vatan2(l, q[3] * s) * s / l; const M sm = l < K(1e-9); for (int i = 0; i < 3; i++) j->e[i] = sel(sm, z0, q[i] * k);
      for (int i = 0; i < 6; i++) Mm[i] = Ja[i] + Jb[i]; Mm[0] += g; Mm[3] += g; Mm[5] += g; inv3(Mm, Mo); for (int i = 0; i < 6; i++) j->Mi[i] = sel(hm, Mo[i], z0); j->gam = sel(hm, g, z0); j->bet = sel(hm, h * j->kp * g, z0);
    }
    VR *R = j->r;
    if (T == T_HINGE) {
      V xa[3], xb[3], e[3], t1[3], t2[3], c[4], q[4]; const M al = o == o; rot(A->q, o, z0, z0, xa); rot(Q->q, o, z0, z0, xb); cross(xb, xa, e); rot(A->q, z0, o, z0, t1); rot(A->q, z0, z0, o, t2);
      row(A, Q, &R[0], t1, -dot(e, t1), o, al); row(A, Q, &R[1], t2, -dot(e, t2), o, al); conj(A->q, c); qmul(c, Q->q, q); const V th = wrap(K(2) * vatan2(q[0], q[3]));
      const M lo = th - j->min < j->max - th; for (int i = 0; i < 3; i++) xa[i] = sel(lo, xa[i], -xa[i]); row(A, Q, &R[2], xa, sel(lo, th - j->min, j->max - th), sel(lo, o, K(2)), al);
    } else if (T == T_BALL) {
      V db[3], ca[3], n[3]; rot(Q->q, j->axis[0], j->axis[1], j->axis[2], db); rot(A->q, j->coneC[0], j->coneC[1], j->coneC[2], ca); cross(ca, db, n); const V l = vsq(n[0] * n[0] + n[1] * n[1] + n[2] * n[2]), an = vatan2(l, dot(ca, db)), k = -o / l; for (int i = 0; i < 3; i++) n[i] = n[i] * k;
      { const M on = l > K(1e-4); for (int i = 0; i < 3; i++) n[i] = sel(on, n[i], z0); row(A, Q, &R[0], n, j->cone - an, o, on); }
      { V c[4], q[4]; conj(A->q, c); qmul(c, Q->q, q); const V tw = wrap(K(2) * vatan2(dot(q, j->axis), q[3])); const M neg = tw < z0; for (int i = 0; i < 3; i++) db[i] = sel(neg, db[i], -db[i]); row(A, Q, &R[1], db, sel(neg, tw + j->twist, j->twist - tw), sel(neg, o, K(2)), j->twist != z0); }
    }
  }
  if (T != T_MOTOR) {
    V *ra = j->ra, *rb = j->rb, Km[6]; rot(A->q, j->la[0], j->la[1], j->la[2], ra); rot(Q->q, j->lb[0], j->lb[1], j->lb[2], rb);
    for (int i = 0; i < 3; i++) j->C[i] = Q->p[i] + rb[i] - A->p[i] - ra[i];
    const V im = A->im + Q->im; Km[0] = im; Km[1] = z0; Km[2] = z0; Km[3] = im; Km[4] = z0; Km[5] = im;
    for (int s = 0; s < 2; s++) { const V *J = s ? Jb : Ja, *r = s ? rb : ra, x = r[0], y = r[1], z = r[2];
      const V a0 = -z * J[1] + y * J[2], a1 = -z * J[3] + y * J[4], a2 = -z * J[4] + y * J[5], b0 = z * J[0] - x * J[2], b2 = z * J[2] - x * J[5], c0 = -y * J[0] + x * J[1], c1 = -y * J[1] + x * J[3];
      Km[0] += -z * a1 + y * a2; Km[1] += z * a0 - x * a2; Km[2] += -y * a0 + x * a1; Km[3] += z * b0 - x * b2; Km[4] += -y * b0 + x * (z * J[1] - x * J[4]); Km[5] += -y * c0 + x * c1; }
    inv3(Km, j->Ki);
  }
}
I void applyP(VJ *j, VB *A, VB *Q, V x, V y, V z) {
  const V *ra = j->ra, *rb = j->rb; A->v[0] -= x * A->im; A->v[1] -= y * A->im; A->v[2] -= z * A->im; Q->v[0] += x * Q->im; Q->v[1] += y * Q->im; Q->v[2] += z * Q->im;
  ang(A, ra[1] * z - ra[2] * y, ra[2] * x - ra[0] * z, ra[0] * y - ra[1] * x, K(-1)); ang(Q, rb[1] * z - rb[2] * y, rb[2] * x - rb[0] * z, rb[0] * y - rb[1] * x, K(1)); }
I int rowsOf(int T) { return T == T_HINGE ? 3 : T == T_BALL ? 2 : 0; }
I void warm(VJ *j, VB *A, VB *Q, const int T) {
  if (T != T_POINT) { const V *m = j->mi; ang(A, m[0], m[1], m[2], K(-1)); ang(Q, m[0], m[1], m[2], K(1)); for (int i = 0; i < rowsOf(T); i++) { VR *r = &j->r[i]; const V a = sel(r->on, r->acc, K(0)); ang(A, r->ax, r->ay, r->az, -a); ang(Q, r->ax, r->ay, r->az, a); } }
  if (T != T_MOTOR) applyP(j, A, Q, j->pi[0], j->pi[1], j->pi[2]);
}
I void solve(VJ *j, VB *A, VB *Q, S hh, S ih, const int bias, V sb, V sm, V si, const int T) {
  const V h = K(hh), z0 = K(0), o = K(1);
  if (T != T_POINT) {
    if (j->any) {
      const V g = j->gam, be = j->bet; V *m = j->mi; const V *e = j->e, *w = j->wt, *Mi = j->Mi;
      const V cx = Q->w[0] - A->w[0] - w[0] + be * e[0] + g * m[0], cy = Q->w[1] - A->w[1] - w[1] + be * e[1] + g * m[1], cz = Q->w[2] - A->w[2] - w[2] + be * e[2] + g * m[2];
      V x = m[0] - (Mi[0] * cx + Mi[1] * cy + Mi[2] * cz), y = m[1] - (Mi[1] * cx + Mi[3] * cy + Mi[4] * cz), z = m[2] - (Mi[2] * cx + Mi[4] * cy + Mi[5] * cz);
      const V l = vsq(x * x + y * y + z * z), mx = j->tmax * h; const M cl = l > mx; const V s = mx / l; x = sel(cl, x * s, x); y = sel(cl, y * s, y); z = sel(cl, z * s, z);
      const V dx = x - m[0], dy = y - m[1], dz = z - m[2]; m[0] = x; m[1] = y; m[2] = z; ang(A, dx, dy, dz, K(-1)); ang(Q, dx, dy, dz, o);
    }
    for (int i = 0; i < rowsOf(T); i++) { VR *r = &j->r[i]; const int eq = T == T_HINGE && i < 2; const V cd = (Q->w[0] - A->w[0]) * r->ax + (Q->w[1] - A->w[1]) * r->ay + (Q->w[2] - A->w[2]) * r->az; V b = z0, ms = o, is = z0;
      if (bias) { b = sb * r->C; b = sel(b < K(-8), K(-8), sel(b > K(8), K(8), b)); ms = sm; is = si; }
      if (!eq) { const M op = r->C > z0; b = sel(op, r->C / h, b); if (bias) { ms = sel(op, o, ms); is = sel(op, z0, is); } }
      V D = -r->m * ms * (cd + b) - is * r->acc; const V s = r->acc + D, n = eq ? s : sel(s > z0, s, z0); D = sel(r->on, n - r->acc, z0); r->acc = sel(r->on, n, r->acc); ang(A, r->ax, r->ay, r->az, -D); ang(Q, r->ax, r->ay, r->az, D); }
  }
  if (T != T_MOTOR) {
    const V *ra = j->ra, *rb = j->rb, *a = A->w, *b = Q->w, *Ki = j->Ki, *C = j->C; V *p = j->pi;
    V cx = Q->v[0] + b[1] * rb[2] - b[2] * rb[1] - A->v[0] - a[1] * ra[2] + a[2] * ra[1], cy = Q->v[1] + b[2] * rb[0] - b[0] * rb[2] - A->v[1] - a[2] * ra[0] + a[0] * ra[2], cz = Q->v[2] + b[0] * rb[1] - b[1] * rb[0] - A->v[2] - a[0] * ra[1] + a[1] * ra[0];
    V ms = o, is = z0; if (bias) { cx += sb * C[0]; cy += sb * C[1]; cz += sb * C[2]; ms = sm; is = si; }
    V x = -ms * (Ki[0] * cx + Ki[1] * cy + Ki[2] * cz) - is * p[0], y = -ms * (Ki[1] * cx + Ki[3] * cy + Ki[4] * cz) - is * p[1], z = -ms * (Ki[2] * cx + Ki[4] * cy + Ki[5] * cz) - is * p[2];
    if (j->lim) { V nx = p[0] + x, ny = p[1] + y, nz = p[2] + z; const V l = vsq(nx * nx + ny * ny + nz * nz), mx = j->fmax * h; const M cl = (l > mx) & (j->fmax != z0), f = j->fmax != z0; const V s = mx / l; nx = sel(cl, nx * s, nx); ny = sel(cl, ny * s, ny); nz = sel(cl, nz * s, nz); x = sel(f, nx - p[0], x); y = sel(f, ny - p[1], y); z = sel(f, nz - p[2], z); }
    p[0] += x; p[1] += y; p[2] += z; applyP(j, A, Q, x, y, z);
  }
}
// ---- розкладка по смугах
#define LN(v, i) (((S *)&(v))[i])
enum { FB = 20, OFF_P = 0, OFF_Q = 3, OFF_V = 7, OFF_W = 10, OFF_J = 13, OFF_IM = 19 }; // перші 20 полів VB
I S *lane(int m) { return (S *)&P[m / L] + m % L; }
static d pv[3];
static void putB(VB *o, int l, const Body *b) {
  for (int i = 0; i < 3; i++) { LN(o->p[i], l) = b->p[i] - pv[i]; LN(o->v[i], l) = b->v[i]; LN(o->w[i], l) = b->w[i]; LN(o->ii[i], l) = b->ii[i]; LN(o->f[i], l) = b->f[i]; LN(o->t[i], l) = b->t[i]; } for (int i = 0; i < 4; i++) LN(o->q[i], l) = b->q[i];
  LN(o->J[0], l) = b->J[0]; LN(o->J[1], l) = b->J[1]; LN(o->J[2], l) = b->J[2]; LN(o->J[3], l) = b->J[4]; LN(o->J[4], l) = b->J[5]; LN(o->J[5], l) = b->J[8]; LN(o->im, l) = b->im; LN(o->damp, l) = b->damp; LN(o->ld, l) = b->ld; ((MI *)&o->act)[l] = b->act ? -1 : 0; ((MI *)&o->mov)[l] = b->mov ? -1 : 0; }
static void getB(const VB *o, int l, Body *b) {
  for (int i = 0; i < 3; i++) { b->p[i] = LN(o->p[i], l) + pv[i]; b->v[i] = LN(o->v[i], l); b->w[i] = LN(o->w[i], l); } for (int i = 0; i < 4; i++) b->q[i] = LN(o->q[i], l); b->J[0] = LN(o->J[0], l); b->J[1] = b->J[3] = LN(o->J[1], l); b->J[2] = b->J[6] = LN(o->J[2], l); b->J[4] = LN(o->J[3], l); b->J[5] = b->J[7] = LN(o->J[4], l); b->J[8] = LN(o->J[5], l); }
static void putJ(VJ *o, int l, const Joint *j) {
  for (int i = 0; i < 3; i++) { LN(o->la[i], l) = j->la[i]; LN(o->lb[i], l) = j->lb[i]; LN(o->coneC[i], l) = j->coneC[i]; LN(o->axis[i], l) = j->axis[i]; LN(o->wt[i], l) = j->wt[i]; LN(o->pi[i], l) = j->pi[i]; LN(o->r[i].side, l) = j->r[i].side; LN(o->r[i].acc, l) = j->r[i].acc; ((MI *)&o->r[i].on)[l] = j->r[i].on ? -1 : 0; }
  for (int i = 0; i < 4; i++) LN(o->qt[i], l) = j->qt[i]; LN(o->min, l) = j->min; LN(o->max, l) = j->max; LN(o->cone, l) = j->cone; LN(o->twist, l) = j->twist; LN(o->kp, l) = j->kp; LN(o->kd, l) = j->kd; LN(o->tmax, l) = j->tmax; LN(o->fmax, l) = j->fmax;
  const int hm = j->tmax > 0 && (j->kp > 0 || j->kd > 0); ((MI *)&o->hm)[l] = hm ? -1 : 0; for (int i = 0; i < 3; i++) LN(o->mi[i], l) = hm || j->type == T_POINT ? j->mi[i] : 0; if (hm) o->any = 1; if (j->fmax) o->lim = 1; }
static const signed char TA[13] = { 0, 1, 2, 2, 4, 2, 6, 0, 8, 0, 10, -1, -1 }, TB[13] = { 1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 0, 2 }, TT[13] = { 0, 0, 0, 0, 1, 0, 1, 0, 1, 0, 1, 2, 2 };
I int fixed(int a) { const Body *b = &B[a]; return !b->im && !b->act && !b->mov && !b->J[0] && !b->J[4] && !b->J[8]; }
static int person(int i, int nb, int nj) { if (i + 13 > nj) return -1; const int s = (int)Jt[i].a; if (s + 12 > nb) return -1; for (int k = 0; k < 13; k++) { const Joint *j = &Jt[i + k]; if ((int)j->type != TT[k] || (int)j->b != s + TB[k]) return -1; if (TA[k] >= 0 ? (int)j->a != s + TA[k] : !fixed((int)j->a)) return -1; } for (int k = 0; k < 12; k++) if (bm[s + k] >= 0) return -1; return s; }
static int pj0[NP * 4], pb0[NP * 4], ms[NJ], nm;
static void pack(int nb, int nj, int nc) {
  for (int i = 0; i < nb; i++) { bm[i] = -1; last[i] = -1; } np = nm = 0; for (int i = 0; i < nj;) { const int s = misc ? -1 : person(i, nb, nj); if (s >= 0) { const int l = np % L, g = np / L; pj0[np] = i; pb0[np] = s; for (int k = 0; k < 12; k++) bm[s + k] = (g * 12 + k) * L + l; np++; i += 13; } else ms[nm++] = i++; }
#ifndef F64
  { const int r = np ? pb0[0] : 0; for (int i = 0; i < 3; i++) pv[i] = B[r].p[i]; } // f32: відлік від першої людини, щоб далеко від центра сцени не губилась точність
#endif
  const int g = (np + L - 1) / L; ng = 0; nblk = g * 12;
  for (int q = 0; q < g; q++) for (int l = 0; l < L; l++) { const int r = q * L + l, e = r < np ? r : q * L; for (int k = 0; k < 12; k++) putB(&P[q * 12 + k], l, &B[pb0[e] + k]); } // порожні смуги повторюють першу людину пачки
  for (int q = 0; q < g; q++) for (int k = 0; k < 13; k++) { VJ *o = &G[ng++]; o->type = TT[k]; o->n = np - q * L < L ? np - q * L : L; o->any = o->lim = o->ga = o->gb = 0; for (int l = 0; l < L; l++) { const int r = q * L + l, e = r < np ? r : q * L; o->jx[l] = pj0[e] + k; putJ(o, l, &Jt[pj0[e] + k]); if (TA[k] < 0) putB(&An[q * 2 + k - 11], l, &B[(int)Jt[pj0[e] + k].a]); } o->A = TA[k] < 0 ? &An[q * 2 + k - 11] : &P[q * 12 + TA[k]]; o->Q = &P[q * 12 + TB[k]]; }
  int fr = nblk * L; for (int i = 0; i < nb; i++) if (bm[i] < 0) { if (fr % L == 0) for (int l = 1; l < L; l++) { putB(&P[fr / L], l, &B[i]); ((MI *)&P[fr / L].act)[l] = 0; ((MI *)&P[fr / L].mov)[l] = 0; } putB(&P[fr / L], fr % L, &B[i]); bm[i] = fr++; } nblk = (fr + L - 1) / L;
  const int g0 = ng; for (int i = 0; i < nm; i++) { const Joint *j = &Jt[ms[i]]; const int a = (int)j->a, b = (int)j->b, T = (int)j->type; int k = g0; if (last[a] >= k) k = last[a] + 1; if (last[b] >= k) k = last[b] + 1; while (k < ng && (G[k].type != T || G[k].n >= L)) k++;
    if (k == ng) { ng++; VJ *o = &G[k]; o->type = T; o->n = 0; o->any = o->lim = 0; o->ga = o->gb = 1; } VJ *o = &G[k]; const int l = o->n++; o->jx[l] = ms[i]; o->xa[l] = bm[a]; o->xb[l] = bm[b]; putJ(o, l, j); if (!l) for (int e = 1; e < L; e++) { putJ(o, e, j); o->xa[e] = bm[a]; o->xb[e] = bm[b]; } if (!fixed(a)) last[a] = k; if (!fixed(b)) last[b] = k; }
  for (int i = 0; i < nc; i++) { const Con *c = &Ct[i]; SC *o = &C4[i]; o->A = lane(bm[(int)c->a]); o->Q = lane(bm[(int)c->b]); const d *f = c->n; S *t = o->n; for (int k = 0; k < 31; k++) t[k] = f[k]; }
}
static void unpack(int nb, int nc) { for (int i = 0; i < nb; i++) getB(&P[bm[i] / L], bm[i] % L, &B[i]);
  for (int i = 0; i < ng; i++) { const VJ *o = &G[i]; for (int l = 0; l < o->n; l++) { Joint *j = &Jt[o->jx[l]]; for (int k = 0; k < 3; k++) { j->pi[k] = LN(o->pi[k], l); j->mi[k] = LN(o->mi[k], l); j->r[k].on = ((MI *)&o->r[k].on)[l] ? 1 : 0; j->r[k].side = LN(o->r[k].side, l); j->r[k].acc = LN(o->r[k].acc, l); } } }
  for (int i = 0; i < nc; i++) { const SC *o = &C4[i]; Con *c = &Ct[i]; c->in = o->in; c->iu = o->iu; c->it = o->it; c->max = o->max; } }
I void gather(VB *o, const int *x) { for (int l = 0; l < L; l++) { const S *f = lane(x[l]); for (int k = 0; k < FB; k++) ((S *)o)[k * L + l] = f[k * L]; } }
I void scatter(const VB *o, const int *x, int n) { for (int l = 0; l < n; l++) { S *f = lane(x[l]); if (f[OFF_IM * L] || f[OFF_J * L]) for (int k = OFF_V; k < OFF_J; k++) f[k * L] = ((const S *)o)[k * L + l]; } }
#define EACH(T, body) switch (T) { case 0: { enum { TY = 0 }; body; } break; case 1: { enum { TY = 1 }; body; } break; case 2: { enum { TY = 2 }; body; } break; default: { enum { TY = 3 }; body; } }
N static void prepAll(S h) { for (int i = 0; i < ng; i++) { VJ *j = &G[i]; VB *A = j->A, *Q = j->Q; if (j->ga) { A = &Ta; Q = &Tb; gather(A, j->xa); gather(Q, j->xb); } EACH(j->type, prep(j, A, Q, h, TY); warm(j, A, Q, TY)) if (j->ga) { scatter(A, j->xa, j->n); scatter(Q, j->xb, j->n); } } }
I void solveAll(S h, const int bias, S b, S m, S i_) { const V sb = K(b), sm = K(m), si = K(i_); for (int i = 0; i < ng; i++) { VJ *j = &G[i]; VB *A = j->A, *Q = j->Q; if (j->ga) { A = &Ta; Q = &Tb; gather(A, j->xa); gather(Q, j->xb); } EACH(j->type, solve(j, A, Q, h, 0, bias, sb, sm, si, TY)) if (j->ga) { scatter(A, j->xa, j->n); scatter(Q, j->xb, j->n); } } }
N static void solveB(S h, S b, S m, S i) { solveAll(h, 1, b, m, i); } N static void solveR(S h) { solveAll(h, 0, 0, 1, 0); }
// ---- контакти: по одному, як у справжньому ядрі, лише читають тіло зі смуги
#define p_(b, i) b[(OFF_P + i) * L]
#define q_(b, i) b[(OFF_Q + i) * L]
#define v_(b, i) b[(OFF_V + i) * L]
#define w_(b, i) b[(OFF_W + i) * L]
#define J_(b, i) b[(OFF_J + i) * L]
I S ssq(S x) {
#ifdef F64
  return __builtin_sqrt(x);
#else
  return __builtin_sqrtf(x);
#endif
}
I void srot(const S *b, const S *v, S *o) { const S x = q_(b, 0), y = q_(b, 1), z = q_(b, 2), w = q_(b, 3), a_ = v[0], b_ = v[1], c = v[2], tx = 2 * (y * c - z * b_), ty = 2 * (z * a_ - x * c), tz = 2 * (x * b_ - y * a_); o[0] = a_ + w * tx + y * tz - z * ty; o[1] = b_ + w * ty + z * tx - x * tz; o[2] = c + w * tz + x * ty - y * tx; }
I void sang(S *b, S x, S y, S z, S s) { x *= s; y *= s; z *= s; w_(b, 0) += J_(b, 0) * x + J_(b, 1) * y + J_(b, 2) * z; w_(b, 1) += J_(b, 1) * x + J_(b, 3) * y + J_(b, 4) * z; w_(b, 2) += J_(b, 2) * x + J_(b, 4) * y + J_(b, 5) * z; }
I void applyC(SC *c, S *A, S *Q, S x, S y, S z) { const S *ra = c->ra, *rb = c->rb, ia = A[OFF_IM * L], ib = Q[OFF_IM * L];
  if (ia) { v_(A, 0) -= x * ia; v_(A, 1) -= y * ia; v_(A, 2) -= z * ia; sang(A, ra[1] * z - ra[2] * y, ra[2] * x - ra[0] * z, ra[0] * y - ra[1] * x, -1); }
  if (ib) { v_(Q, 0) += x * ib; v_(Q, 1) += y * ib; v_(Q, 2) += z * ib; sang(Q, rb[1] * z - rb[2] * y, rb[2] * x - rb[0] * z, rb[0] * y - rb[1] * x, 1); } }
I S relv(SC *c, S *A, S *Q, const S *D) { const S *ra = c->ra, *rb = c->rb;
  return (v_(Q, 0) + w_(Q, 1) * rb[2] - w_(Q, 2) * rb[1] - v_(A, 0) - w_(A, 1) * ra[2] + w_(A, 2) * ra[1]) * D[0] + (v_(Q, 1) + w_(Q, 2) * rb[0] - w_(Q, 0) * rb[2] - v_(A, 1) - w_(A, 2) * ra[0] + w_(A, 0) * ra[2]) * D[1] + (v_(Q, 2) + w_(Q, 0) * rb[1] - w_(Q, 1) * rb[0] - v_(A, 2) - w_(A, 0) * ra[1] + w_(A, 1) * ra[0]) * D[2]; }
N static void contacts(int nc, S h, int bias, S sb, S sm, S si) {
  for (int i = 0; i < nc; i++) { SC *c = &C4[i]; S *A = c->A, *Q = c->Q; const S *n = c->n, *u = c->u, *t = c->t; S ra[3], rb[3]; srot(A, c->la, ra); srot(Q, c->lb, rb);
    const S s = (p_(Q, 0) - p_(A, 0) + rb[0] - ra[0]) * n[0] + (p_(Q, 1) - p_(A, 1) + rb[1] - ra[1]) * n[1] + (p_(Q, 2) - p_(A, 2) + rb[2] - ra[2]) * n[2] + c->adj; S b = 0, ms = 1, is = 0; const S sl = (S)0.002;
    if (s > 0) b = s / h; else if (bias) { b = sb * (s + sl < 0 ? s + sl : 0); if (b < (S)-2.5) b = (S)-2.5; ms = sm; is = si; }
    S D = -c->mn * ms * (relv(c, A, Q, n) + b) - is * c->in; const S q = c->in + D, m = q > 0 ? q : 0, cp = c->cap * h, ni = cp < m ? cp : m; D = ni - c->in; c->in = ni; if (ni > c->max) c->max = ni;
    const S nu = c->iu - c->mu * relv(c, A, Q, u), nt = c->it - c->mt * relv(c, A, Q, t), l = ssq(nu * nu + nt * nt), mx = c->fr * c->in, k = l > mx ? mx / l : 1, du = nu * k - c->iu, dt = nt * k - c->it; c->iu += du; c->it += dt;
    applyC(c, A, Q, n[0] * D + u[0] * du + t[0] * dt, n[1] * D + u[1] * du + t[1] * dt, n[2] * D + u[2] * du + t[2] * dt); }
}
N static void forces(S hh, S gg) { const V h = K(hh), g = K(gg); for (int i = 0; i < nblk; i++) { VB *b = &P[i]; const M a = b->act; V *v = b->v, *w = b->w; const V *f = b->f; const V x = (v[0] + f[0] * b->im * h) * b->ld, y = (v[1] + (f[1] * b->im - g) * h) * b->ld, z = (v[2] + f[2] * b->im * h) * b->ld; v[0] = sel(a, x, v[0]); v[1] = sel(a, y, v[1]); v[2] = sel(a, z, v[2]); const V w0 = w[0], w1 = w[1], w2 = w[2]; ang(b, b->t[0], b->t[1], b->t[2], h); w[0] = sel(a, w[0] * b->damp, w0); w[1] = sel(a, w[1] * b->damp, w1); w[2] = sel(a, w[2] * b->damp, w2); } }
N static void move(S hh) { const V h = K(hh), k2 = K(hh * (S)0.5), o = K(1); for (int i = 0; i < nblk; i++) { VB *b = &P[i]; const M mv = b->mov; V *v = b->v, *w = b->w, *p = b->p, *q = b->q; const V wl = vsq(w[0] * w[0] + w[1] * w[1] + w[2] * w[2]); const M big = (wl > K(40)) & mv; const V s = K(40) / wl; for (int k = 0; k < 3; k++) { w[k] = sel(big, w[k] * s, w[k]); p[k] = sel(mv, p[k] + v[k] * h, p[k]); }
    const V x = q[0], y = q[1], z = q[2], W = q[3], a = x + k2 * (w[0] * W + w[1] * z - w[2] * y), c = y + k2 * (w[1] * W + w[2] * x - w[0] * z), e = z + k2 * (w[2] * W + w[0] * y - w[1] * x), f = W - k2 * (w[0] * x + w[1] * y + w[2] * z), l = o / vsq(a * a + c * c + e * e + f * f); q[0] = sel(mv, a * l, x); q[1] = sel(mv, c * l, y); q[2] = sel(mv, e * l, z); q[3] = sel(mv, f * l, W); updJ(b, mv & (b->im != K(0))); } }
__attribute__((export_name("s"))) void step(int nb, int nj, int nc, int sub, d h, d g, d jb, d jm, d ji, d cb, d cm, d ci) {
  pack(nb, nj, nc);
  for (int k = 0; k < sub; k++) {
    forces(h, g); prepAll(h); for (int i = 0; i < nc; i++) { SC *c = &C4[i]; const S *n = c->n, *u = c->u, *t = c->t; applyC(c, c->A, c->Q, n[0] * c->in + u[0] * c->iu + t[0] * c->it, n[1] * c->in + u[1] * c->iu + t[1] * c->it, n[2] * c->in + u[2] * c->iu + t[2] * c->it); }
    for (int it = 0; it < 2; it++) { solveB(h, jb, jm, ji); contacts(nc, h, 1, cb, cm, ci); }
    move(h); solveR(h); contacts(nc, h, 0, cb, cm, ci);
  }
  unpack(nb, nc);
}
