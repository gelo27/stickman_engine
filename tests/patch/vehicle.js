// ============================================================================
//  ТРАНСПОРТ: автомобіль, велосипед, електросамокат — справжні тверді тіла.
//  Колесо — не форма, а пружина з демпфером до найвищої точки під його ободом: воно м'яко заїжджає на бордюр і
//  схил, а шина тримає дорогу в межах кола тертя (газ, гальмо й поворот ділять одне зчеплення).
//  Двоколісні тримає слабкий мотор крену: він нахиляє в поворот рівно настільки, скільки треба за швидкістю,
//  а сильніший поштовх чи удар перемагає його — і велосипед падає разом із тим, хто на ньому.
// ============================================================================
// y — висота центра мас; w — колеса [x, y, z, радіус, чи повертає, чи тягне]; sag/up — просідання й хід угору; hi — наскільки вище за дорогу прикладено бічну силу
// seat — таз, bar — кисті, foot — кінці ніг; F — на скільки ньютонів вистачає сидіння; let — на скільки сантиметрів може зсунути, перш ніж викине
const VEH = {
  car: { m: 1050, I: [1450, 1600, 430], y: 0.50, rad: 2.2, L: 2.46, w: [[0.71, -0.19, 1.22, 0.31, 1, 1], [-0.71, -0.19, 1.22, 0.31, 1, 1], [0.71, -0.19, -1.24, 0.31, 0, 1], [-0.71, -0.19, -1.24, 0.31, 0, 1]],
    sag: 0.085, up: 0.13, z: 0.42, mu: 1.6, top: 19, rev: 6, acc: 7.2, brk: 11, lat: 13.5, rmin: 5, st: 0.62, sr: 2.6, hi: 0.62, roll: 0.35, air: 900, two: false,
    seat: [0.34, 0.02, -0.16], F: 9500, let: 0.42, out: 1.42, door: [0.80, 0.62] },
  bike: { m: 17, I: [2.6, 2.9, 0.9], y: 0.52, rad: 0.95, L: 1.06, w: [[0, -0.18, 0.55, 0.34, 1, 0], [0, -0.18, -0.51, 0.34, 0, 1]],
    sag: 0.02, up: 0.05, z: 0.75, mu: 1.4, top: 10.5, rev: 1.1, acc: 3.4, brk: 6.2, lat: 8, rmin: 3.2, st: 0.75, sr: 5, hi: 0.72, roll: 0.08, two: true, bal: [5200, 1250, 950], stand: 0.10,
    seat: [0, 0.42, -0.20], F: 3400, let: 0.17, out: 0.62 },
  kick: { m: 17, I: [1.9, 2.1, 0.55], y: 0.30, rad: 0.75, L: 0.96, w: [[0, -0.19, 0.50, 0.11, 1, 0], [0, -0.19, -0.46, 0.11, 0, 1]],
    sag: 0.012, up: 0.04, z: 0.8, mu: 1.35, top: 8.6, rev: 0.9, acc: 3.0, brk: 5.4, lat: 7, rmin: 2.8, st: 0.6, sr: 5, hi: 0.75, roll: 0.10, two: true, bal: [5200, 1250, 900], stand: 0.14,
    seat: [0, 0.70, -0.10], F: 2400, let: 0.16, out: 0.6 },
};
const VKIND = ['car', 'bike', 'kick'], VG_ = { y: 0, body: null, n: [0, 1, 0], mu: 1 }, VS_ = [-0.86, -0.5, 0, 0.5, 0.86], VCAP = 11000;
class Veh {
  constructor(w, kind, x, z, yaw, col = 0) {
    const T = this.T = VEH[kind], b = this.b = new Body(T.m, T.I); this.w = w; this.kind = kind; this.ki = VKIND.indexOf(kind); this.col = col; b.tag = 'veh'; b.kind = 7; b.veh = this; b.rad = T.rad; b.size = T.rad; b.angDamp = T.two ? 0.6 : 0.25;
    if (!T.two) { // нижче — в метрах від землі, як на кресленні
      const B = (x, y, z, hx, hy, hz, o) => b.add(BOX, { a: [x, y - T.y, z], h: [hx, hy, hz], mu: 0.35, ...o });
      B(0, 0.30, 0, 0.74, 0.10, 1.82); B(0, 0.62, 1.42, 0.76, 0.22, 0.46); B(0, 0.70, -1.50, 0.76, 0.30, 0.38); for (const s of [1, -1]) { B(s * 0.80, 0.60, 0.04, 0.035, 0.24, 0.92, { walk: false }); B(s * 0.70, 1.13, -0.86, 0.04, 0.30, 0.10, { walk: false }); }
      B(0, 1.425, -0.28, 0.62, 0.035, 0.66); B(0, 1.12, 0.66, 0.66, 0.34, 0.02, { walk: false, q: qX(-0.62).slice() }); B(0, 0.86, 0.98, 0.74, 0.04, 0.20);
    } else if (kind === 'bike') {
      const B = (y, z, hx, hy, hz) => b.add(BOX, { a: [0, y - T.y, z], h: [hx, hy, hz], mu: 0.45, walk: false }); B(0.36, 0.55, 0.025, 0.23, 0.23); B(0.36, -0.51, 0.025, 0.23, 0.23); B(0.55, 0.0, 0.03, 0.18, 0.26); B(0.88, -0.24, 0.06, 0.03, 0.11);
      b.add(CAP, { a: [-0.27, 0.99 - T.y, 0.38], b: [0.27, 0.99 - T.y, 0.38], r: 0.022, mu: 0.6 });
    } else {
      const B = (y, z, hx, hy, hz, o) => b.add(BOX, { a: [0, y - T.y, z], h: [hx, hy, hz], mu: 0.45, walk: false, ...o }); B(0.115, 0, 0.065, 0.02, 0.34); B(0.13, 0.50, 0.025, 0.07, 0.07); B(0.13, -0.46, 0.025, 0.07, 0.07);
      b.add(CAP, { a: [0, 0.16 - T.y, 0.46], b: [0, 0.94 - T.y, 0.36], r: 0.022, mu: 0.5 }); b.add(CAP, { a: [-0.23, 0.98 - T.y, 0.355], b: [0.23, 0.98 - T.y, 0.355], r: 0.02, mu: 0.6 });
    }
    this.wh = T.w.map(q => ({ x: q[0], y: q[1], z: q[2], R: q[3], st: q[4], dr: q[5], c: 0, on: false, N: 0, a: 0, sl: 0, il: 0, is: 0, p: Z3(), n: [0, 1, 0], v: 0 }));
    this.rider = null; this.sj = null; this.claim = null; this.th = this.wish = this.hb = this.steer = this.v = this.air = this.t = this.quiet = this.skid = this.rpm = this.crank = this.lost = this.hop = this.jolt = this.wetT = this.horn = 0; this.brk = this.bst = false; this.pw = 1; this.foot = 0; this.hz = null; this.fallen = false; this.lift = 0; this.door = [0, 0]; this.dw = [0, 0]; this.push = 0; this.X = [1, 0, 0]; this.Y = [0, 1, 0]; this.Z = [0, 0, 1]; this.H = [1, 0, 0]; this.pv = Z3(); this.yr = 0; this.an = null; this.back = false; this.bkOk = false;
    this.mot = T.two ? w.addJoint(new Joint(w.ground, b, { type: 'motor' })) : null; b.home = [[x, T.y + 0.005, z], T.two ? this.stood(yaw, T.stand) : qY(yaw).slice()]; b.place(b.home[0], b.home[1]); w.addProp(b); this.axes();
  }
  stood(yaw, a) { return qmul(qY(yaw), qZ(-a)).slice(); } // на підніжці, трохи набік
  axes() { const q = this.b.q; set3(this.X, qrot(q, V(1, 0, 0))); set3(this.Y, qrot(q, V(0, 1, 0))); set3(this.Z, qrot(q, V(0, 0, 1))); }
  at(l) { return add(this.b.p, qrot(this.b.q, l)); } // точка машини у світі
  get yaw() { return Math.atan2(this.Z[0], this.Z[2]); }
  reset() { const b = this.b; if (this.rider) this.rider.unride(); b.wake(); b.v.fill(0); b.w.fill(0); b.place(b.home[0], b.home[1]); this.steer = this.th = this.wish = this.hb = this.wetT = this.lift = this.lost = 0; this.door[0] = this.door[1] = this.dw[0] = this.dw[1] = 0; this.fallen = false; for (const q of this.wh) q.il = q.is = 0; this.axes(); }
  // керування: газ (−1…1), кермо (ліворуч +), ручник, присідання перед стрибком — від гравця або від перехожого
  drive(th, st, hb, bst) { this.th = clamp(th, -1, 1); this.wish = clamp(st, -1, 1); this.hb = hb ? 1 : 0; this.bst = !!bst; if (this.b.asleep && (th || this.rider)) this.b.wake(); }
  // стан для екрана: положення тіла йде разом з іншими речами, тут — решта
  write(F, o) { const W = this.wh, r = this.rider; F[o++] = this.steer; F[o++] = this.v; F[o++] = this.rpm; F[o++] = this.skid; F[o++] = this.crank; F[o++] = this.door[0]; F[o++] = this.door[1]; F[o++] = this.lift > 0 ? 1 : 0; F[o++] = (this.brk ? 1 : 0) | (this.horn > 0 ? 2 : 0) | (this.fallen ? 4 : 0) | (this.air > 0.05 ? 8 : 0) | (r && r.rd && r.rd.ph === 'on' ? 16 : 0) | (this.th > 0.05 ? 32 : 0) | (this.hb ? 64 : 0) | (this.bst ? 128 : 0); F[o++] = r ? this.w.sim.humans.indexOf(r) : -1; F[o++] = this.jolt; F[o++] = this.hold_ || 0; for (let i = 0; i < 4; i++) { const w = W[i]; F[o++] = w ? w.c : 0; F[o++] = w ? w.a % 6283.185307179586 : 0; F[o++] = w ? (w.on ? 1 + w.sl : 0) : 0; } return o; }
  read(F, o, H) { const W = this.wh; this.steer = F[o++]; this.v = F[o++]; this.rpm = F[o++]; this.skid = F[o++]; this.crank = F[o++]; this.door[0] = F[o++]; this.door[1] = F[o++]; this.lift = F[o++]; const f = F[o++]; this.brk = !!(f & 1); this.horn = f & 2 ? 1 : 0; this.fallen = !!(f & 4); this.air = f & 8 ? 1 : 0; this.live = !!(f & 16); this.th = f & 32 ? 1 : 0; this.hb = f & 64 ? 1 : 0; this.bst = !!(f & 128); const r = F[o++]; this.rider = r < 0 ? null : H[r] || null; this.jolt = F[o++]; this.hold_ = F[o++]; for (let i = 0; i < 4; i++) { const w = W[i], c = F[o++], a = F[o++], n = F[o++]; if (w) { w.c0 = w.c; w.c = c; w.a0 = w.a; w.a = a; w.on = n > 0; w.sl = Math.max(0, n - 1); } } return o; }
  jumpUp() { if (!this.T.two || this.air > 0.08 || this.hop > 0 || this.fallen) return false; this.hop = 0.55; const m = this.b.m, v = this.kind === 'bike' ? 2.9 : 2.7; this.b.impulse([0, m * v, 0]); const h = this.rider; if (h) for (const b of h.b) b.v[1] += v; return true; }
  tick(dt) {
    const b = this.b, T = this.T, w = this.w, W = this.wh, h = this.rider, on = h !== null, dr = on && (!h.rd || h.rd.ph === 'on' && !h.rd.limp); this.t += dt; if (this.hop > 0) this.hop -= dt; if (this.horn > 0) this.horn -= dt;
    for (let i = 0; i < 2; i++) { const d = this.dw[i] - this.door[i]; if (d) this.door[i] += clamp(d, -4.2 * dt, 5.2 * dt); } // дверцята
    if ((this.door[0] > 0 || this.door[1] > 0) && this.claim === null && (Math.abs(this.v) > 2.5 || h !== null && h.kin)) this.dw[0] = this.dw[1] = 0; // на ходу захряснуться самі
    if (b.asleep && !on && this.lift <= 0) { this.v = this.skid = 0; this.quiet = 1; return; } if (on || this.lift > 0) { b.asleep = false; b.still = 0; }
    this.axes(); const X = this.X, Y = this.Y, Z = this.Z, v = b.v, vf = v[0] * Z[0] + v[1] * Z[1] + v[2] * Z[2], sp = Math.abs(vf), M = T.m + (on ? h.mass : 0), n = W.length, up = Y[1]; this.v = vf; this.jolt = hyp(v[0] - this.pv[0], v[1] - this.pv[1], v[2] - this.pv[2]); set3(this.pv, v);
    { const lim = Math.min(T.st, Math.atan(T.L * T.lat / Math.max(1, sp * sp)) * (T.two ? 0.9 : 1.2)), d = this.wish * lim - this.steer; this.steer += clamp(d, -T.sr * dt, T.sr * dt); }
    const tip = T.two ? 0.35 : 0.25, th = dr ? this.th : 0, mine = dr && h.player; const hold = mine && T.two && th < -0.05 && !this.bkOk; if (th > -0.05) this.bkOk = Math.abs(vf) < 0.5; this.back = T.two && dr && th < -0.05 && !hold && vf < 0.3; let go = 0, br = 0; if (!dr) br = 0.6; else if (hold) br = -th; else if (th > 0) { if (vf < -0.6) br = th; else go = th * this.pw * Math.max(0, 1 - (vf / (T.two && !this.bst ? T.top * 0.74 : T.top)) ** 2); } else if (th < 0) { if (vf > 0.6) br = -th; else go = th * Math.max(0, 1 + vf / T.rev) * (T.two ? 0.6 : 0.8); } /* крутий поворот на швидкості: гра сама скидає хід, щоб вписатися */ if (mine && go > 0 && !this.hb) { const a = Math.abs(this.wish); if (a > 0.3) { const vt = Math.sqrt(T.lat * T.rmin / (a * a)); if (vf > vt) { go = 0; br = clamp((vf - vt) / 5, 0, 0.75); } } } this.brk = on && (br > 0 || this.hb > 0); if (mine && T.two && !go && !br && !this.back) br = 0.05 + 0.4 * smooth(2.6, 0.8, Math.abs(vf)); /* відпустив газ: докочується й стає, а не повзе */
    const N0 = M * 9.81 / n, k = N0 / T.sag, c0 = 2 * T.z * Math.sqrt(k * M / n), Ms = M / n; let hit = 0, sk = 0; const S = b.shapes; for (const s of S) { s.w_ = s.walk; s.walk = false; }
    for (let i = 0; i < n; i++) {
      const q = W[i], c = this.at(V(q.x, q.y, q.z)).slice(), was = q.on; q.on = false; q.N = 0; q.sl = 0;
      if (up > tip) {
        const cs = q.st ? Math.cos(this.steer) : 1, sn = q.st ? Math.sin(this.steer) : 0, fx0 = Z[0] * cs + X[0] * sn, fz0 = Z[2] * cs + X[2] * sn, fl = hyp(fx0, fz0) || 1, fx = fx0 / fl, fz = fz0 / fl, R = q.R * (T.two ? up : 1), lo = c[1] - R; let best = -9, bg = 0, mu = 1; const N = q.n;
        for (let j = 0; j < 5; j++) { const s = VS_[j] * q.R, g = w.groundAt(c[0] + fx * s, c[2] + fz * s, c[1] + 0.25 * q.R, VG_); if (g.y - lo > 0.62 * q.R + T.up) continue; const y = g.y + Math.sqrt(q.R * q.R - s * s) * (R / q.R) - c[1]; if (y > best + 1e-5 || (j === 2 && y > best - 1e-4)) { best = y; bg = g.y; mu = g.mu; set3(N, g.n); q.gb = g.body; } }
        const x = best; if (x > -T.sag) {
          q.on = true; hit++; const p = q.p; set3(p, T.two ? V(c[0] - Y[0] * q.R, c[1] - Y[1] * q.R, c[2] - Y[2] * q.R) : V(c[0], Math.max(bg, c[1] - R), c[2])); const u = b.velAt(p).slice(), G = q.gb; if (G && (G.im || G.moving)) { const g = G.velAt(p); u[0] -= g[0]; u[1] -= g[1]; u[2] -= g[2]; }
          const vc = -(u[0] * N[0] + u[1] * N[1] + u[2] * N[2]) + (was && G && G.im === 0 && !G.moving ? clamp((x - q.c) / dt + (u[0] * N[0] + u[1] * N[1] + u[2] * N[2]), -1.5, 1.5) * 0.35 : 0), over = Math.max(0, x - T.up), kk = k + (over > 0 ? 5 * k : 0); let F = N0 + (k * x + 5 * k * over + (c0 + kk * dt) * vc) / (1 + dt * (c0 + kk * dt) / Ms); F *= clamp((x + T.sag) / (0.15 * T.sag), 0, 1); F = clamp(F, 0, N0 * (T.two ? 9 : 5)); q.c = x; q.N = F;
          // дотик шини: напрям колеса в площині дороги
          let hx = fx, hy = 0, hz = fz; { const d = fx * N[0] + fz * N[2]; hx -= N[0] * d; hy -= N[1] * d; hz -= N[2] * d; const l = hyp(hx, hy, hz) || 1; hx /= l; hy /= l; hz /= l; } const sx = N[1] * hz - N[2] * hy, sy = N[2] * hx - N[0] * hz, sz = N[0] * hy - N[1] * hx, vl = u[0] * hx + u[1] * hy + u[2] * hz, vs = u[0] * sx + u[1] * sy + u[2] * sz;
          const mN = Math.min(1.25, Math.max(0.05, mu / 0.95)) * T.mu * Math.min(F, 2.2 * N0), sat = a => a / Math.sqrt(1 + a * a); let Fl = 0, Fs = 0; const lock = this.hb && on && !q.st;
          if (lock) { const l = hyp(vl, vs), a = -mN * 0.72 * sat(l / 0.35) / (l || 1); Fl = a * vl; Fs = a * vs * 0.8; q.sl = l; q.v = 0; }
          else {
            const nd = T.w.reduce((a, e) => a + e[5], 0); if (q.dr && go) Fl += go * T.acc * M / nd; if (br) Fl -= clamp(vl / 0.25, -1, 1) * br * T.brk * M / n; else if (!go) Fl -= clamp(vl / 0.4, -1, 1) * (T.two ? 0.22 : 0.8) * M / n; Fs = -mN * sat(vs / (0.28 + 0.085 * Math.abs(vl)));
            if (T.two) { const g = T.m / n / dt * (0.5 + 0.35 * Math.abs(vl)), a = g * Math.abs(vs), c = g * Math.abs(vl); Fs = clamp(Fs, -a, a); if (br) Fl = clamp(Fl, -c, c); } // легка рама під важким їздцем: за крок шина гасить швидкість, а не перекидає її в інший бік
            if (!dr || (!go && Math.abs(vl) < 0.4 && Math.abs(vs) < 0.4)) { const kq = Ms * 120; q.il = clamp(q.il - vl * kq * dt, -mN, mN); q.is = clamp(q.is - vs * kq * dt, -mN, mN); if (!dr || br || this.hb) Fl += q.il; Fs += q.is; } else { q.il *= 0.8; q.is *= 0.8; } // стоїть на схилі й не сповзає
            const l = hyp(Fl, Fs); if (l > mN) { const e = mN / l; Fl *= e; Fs *= e; } q.v += (vl - q.v) * 0.5; q.sl = Math.max(0, Math.abs(vs) - 0.9 - 0.05 * Math.abs(vl)) + (go && Math.abs(go * T.acc * M / nd) > mN * 1.05 ? 1.2 : 0);
          }
          sk = Math.max(sk, clamp(q.sl / 3, 0, 1)); q.a += (lock ? 0 : vl) * dt / q.R;
          b.force(V(N[0] * F, N[1] * F, N[2] * F), p); const a = T.hi * clamp(b.p[1] - p[1], 0, T.y), P = V(p[0] + N[0] * a, p[1] + N[1] * a, p[2] + N[2] * a), D = V(hx * Fl + sx * Fs, hy * Fl + sy * Fs, hz * Fl + sz * Fs); b.force(D, P); if (G && G.im) G.force(V(-D[0] - N[0] * F, -D[1] - N[1] * F, -D[2] - N[2] * F), p);
        }
      }
      if (!q.on) { q.c += (-T.sag * 1.4 - q.c) * Math.min(1, dt * 14); q.il = q.is = 0; if (go && q.dr) q.v += (go * T.top - q.v) * dt * 3; q.a += q.v * dt / q.R; }
    }
    for (const s of S) s.walk = s.w_; this.air = hit ? 0 : this.air + dt; this.skid += (sk - this.skid) * Math.min(1, dt * 12); this.yr = b.w[1]; this.rpm += ((on ? 0.18 + 0.82 * clamp(sp / T.top, 0, 1) + (go ? 0.16 * Math.abs(go) : 0) : 0) - this.rpm) * Math.min(1, dt * 5);
    // не розкручує: тулуб повертає з тим темпом, який задає кермо (ручник лишає занос)
    if (dr && hit && !this.hb && up > 0.6 && Math.abs(vf) > 0.5) { const want = vf * Math.tan(this.steer) / T.L, e = clamp(want - b.w[1], -3, 3); b.t[1] += e * (T.two ? T.I[1] * 14 + M * 1.2 : T.I[1] * 5); }
    // двоколісний зупинився, нога на землі: стоїть там, де став, і нога його не відпихає; сильний поштовх усе одно зсуне
    if (T.two) { const hs = hyp(v[0], v[2]), G = W[0].on ? W[0].gb : W[1].gb; if (dr && hit && !go && !this.back && this.lift <= 0 && up > 0.6 && hs < (this.an !== null ? 1.2 : 0.45) && !(G && (G.im || G.moving))) {
      const y = this.yaw, A = this.an || (this.an = [b.p[0], b.p[2], y]); let dx = b.p[0] - A[0], dz = b.p[2] - A[1]; const l = hyp(dx, dz); if (l > 0.15) { const e = 0.15 / l; dx *= e; dz *= e; A[0] = b.p[0] - dx; A[1] = b.p[2] - dz; }
      const k = Math.min(M * 60, 0.1 * T.m / (dt * dt)), c = Math.min(M * 14, 0.4 * T.m / dt); let fx = -k * dx - c * v[0], fz = -k * dz - c * v[2]; const f = hyp(fx, fz), m = M * 6; if (f > m) { fx *= m / f; fz *= m / f; } b.f[0] += fx; b.f[2] += fz;
      let a = wrapPi(y - A[2]); if (Math.abs(a) > 0.2) { A[2] = y - Math.sign(a) * 0.2; a = Math.sign(a) * 0.2; } b.t[1] += clamp(-T.I[1] * (150 * a + 22 * b.w[1]), -160, 160);
    } else this.an = null; }
    { const g = 0.34, e = b.v, s = hyp(e[0], e[1], e[2]) * g * (T.two ? 0.35 : 1.1); b.f[0] -= e[0] * s; b.f[1] -= e[1] * s * 0.3; b.f[2] -= e[2] * s; } // опір повітря
    if (T.two) this.balance(dt, on, hit, up, dr); else this.upright(dt, on, hit, up);
  }
  balance(dt, on, hit, up, dr) { // мотор крену: лише навколо поздовжньої осі, решту вирішують шини
    const J = this.mot, T = this.T, b = this.b, Z = this.Z; J.kp = J.kd = J.tmax = 0; if (this.lift > 0) this.lift -= dt; const lf = this.lift > 0; if (up < (lf ? -0.4 : on ? 0.45 : 0.72) || Math.abs(Z[1]) > 0.9) { this.fallen = !lf; return; } this.fallen = false;
    let L = cross(UP, Z); L = mul(L, 1 / (len(L) || 1)).slice(); const U = cross(Z, L).slice(), a = dr ? (hit || this.air < 0.06 ? 1 : 0.15) * clamp(Math.atan(this.v * this.v * Math.tan(this.steer) / T.L / 9.81) * 0.92, -0.74, 0.74) + 0.075 * this.foot : on ? 0.05 : lf ? 0 : T.stand, c = Math.cos(a), s = Math.sin(a), y = V(U[0] * c + L[0] * s, U[1] * c + L[1] * s, U[2] * c + L[2] * s).slice(), x = cross(y, Z); this.lean = a;
    set4(J.qt, qbasis(x, y, Z)); const w = b.w, d = dot(w, Z); if (on && !dr) { J.wt.fill(0); const e = this.hz || (this.hz = [Z[0], Z[2]]), l = hyp(e[0], e[1]) || 1, f = V(e[0] / l, 0, e[1] / l), k = cross(UP, f).slice(), u2 = V(UP[0] * c + k[0] * s, UP[1] * c, UP[2] * c + k[2] * s).slice(); set4(J.qt, qbasis(norm(cross(u2, f)), u2, f)); const g = Math.min(1, dt * 14); b.v[0] *= 1 - g; b.v[2] *= 1 - g; } else { this.hz = null; J.wt[0] = w[0] - Z[0] * d; J.wt[1] = w[1] - Z[1] * d; J.wt[2] = w[2] - Z[2] * d; } /* поки сідає чи злазить — тримає машину руками й ногами */ const k = on ? 1 : lf ? 0.25 : 0.06; J.kp = T.bal[0] * k; J.kd = T.bal[1] * k; J.tmax = on ? T.bal[2] : lf ? 260 : 46;
    if (on && !hit) { const p = Math.asin(clamp(Z[1], -1, 1)), t = clamp(Math.atan2(b.v[1], Math.max(3, Math.abs(this.v))) * 0.5, -0.4, 0.4), q = clamp((t - p) * 260 - dot(w, L) * -60, -220, 220); b.t[0] -= L[0] * q; b.t[1] -= L[1] * q; b.t[2] -= L[2] * q; } // у повітрі рівняє ніс за польотом
  }
  upright(dt, on, hit, up) { // перекинуте авто: кермом можна розгойдати й поставити на колеса, як у GTA
    const b = this.b, Z = this.Z, X = this.X, w = b.w; if (up < 0.45 && hyp(b.v[0], b.v[2]) < 2.5) this.lost += dt; else if (up > 0.7) this.lost = 0; if (!on) return;
    if (this.lost > 0.35 && this.wish) { const s = this.wish * this.T.I[2] * 7.5; if (Math.abs(dot(w, Z)) < 3.2) { b.t[0] -= Z[0] * s; b.t[1] -= Z[1] * s; b.t[2] -= Z[2] * s; b.f[1] += b.m * 5.5; } }
    else if (!hit && this.air > 0.1) { const s = -this.wish * this.T.air, p = this.th * this.T.air * 1.3; for (let i = 0; i < 3; i++) b.t[i] += Z[i] * s + X[i] * p - w[i] * 420; }
  }
}
