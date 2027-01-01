// @ джетпак: ранець за плечима, зліт, політ, посадка, пальне
import { Z3, V, set3, add, mul, hyp, len, norm, clamp, lerp, smooth, wrapPi, damp, qmul, qrot, qbetween, qX, qY, qZ } from '../../core/math.js';
import { TUNE, PELVIS, CHEST, THIGH, UP, J_SP1, J_SP2, J_HIP, J_KNE } from '../rig.js';
import { Human } from '../Human.js';
import { GRC, JPACK } from '../config.js';
import { ARMS } from '../../combat/weapons.js';

Object.assign(Human.prototype, {
  // ---- одягти чи зняти: лише стоячи на своїх ногах. Повертає, чи вдалося
  wearJet(on) {
    const J = this.jp; if (on === (J !== null && J.on)) return true; if (this.state !== 'stand' || this.airT > 0.05 || this.stun > 0 || this.nm.dead || this.rd !== null || this.brd !== null) return false;
    if (J === null) this.jp = { on, fuel: 1, thr: 0, held: 0, cd: 0, wait: 0, up: false, down: false, arm: false, dry: false, u: V(0, 1, 0).slice(), a: Z3(), w: { d: 99, x: 0, z: 0 }, n: 0 }; else { J.on = on; J.thr = J.held = 0; } this.jet = on ? 1 : 0; return true;
  },
  jetFree() { return this.tmb === null && this.dv === null && this.brd === null && this.rd === null && !this.gr && !this.grBy && !this.lug && !this.lugP && !this.carry && !this.rsh && !this.mt_ && !this.mtBy; }, // нічим і ніким не зайнятий
  // ---- щотіку, хоч де він: заправка, запуск. up, down — чи тримає кнопки, arm — чи натиснув її заради стрибка, а не ухилу; jet — те саме для екрана: 0 — без ранця, далі 1 + тяга 0…15
  jetTick(dt) {
    const J = this.jp; this.jet = J.on ? 1 + Math.round(J.thr * 15) : 0; const K = JPACK, s = this.state, ok = J.on && this.stun <= 0 && !(this.ko > 0) && !this.nm.dead && !this.nm.zap; J.cd = Math.max(0, J.cd - dt); J.held = J.up && ok ? J.held + dt : 0; if (s === 'fly') return; J.thr = Math.max(0, J.thr - dt * 6);
    J.wait = (s === 'stand' || s === 'kneel' || s === 'ride') && !(this.airT > 0) ? J.wait + dt : 0; if (J.wait > K.wait) J.fuel = Math.min(1, J.fuel + dt / K.fill);
    if (!ok || J.held < K.hold || J.cd > 0 || J.fuel < K.min || !this.jetFree()) return; const kick = s === 'stand' && !(this.airT > 0.05); if (s === 'stand' && !J.arm) return; if (kick ? J.held < K.kick || this.jumpT > 0 || J.fuel < K.low : s === 'fall' ? this.grounded > 0.1 || this.calm < K.back : s !== 'stand' && s !== 'swim') return;
    if (kick) this.leap(); this.release(); this.pu = null; this.go('fly', 'злітає'); this.stag = this.nm.stag = this.nm.kp = null; this.hop = this.jumpT = this.jumpQ = 0; this.swT = 0; J.w.d = 99; set3(J.u, UP); for (const j of this.j) set3(j.wt, V(0, 0, 0));
  },
  jetOff(cd) { const J = this.jp; J.cd = cd; J.held = 0; J.arm = false; this.go('fall', 'падіння'); this.calm = Math.min(this.calm, 0.6); this.fall(1 / 120); },
  // ================================================================ ПОЛІТ
  flying(dt) {
    const J = this.jp, K = JPACK, w = this.w, C = this.b[CHEST], P = this.b[PELVIS], M = this.mass, v = this.vel, wl = hyp(this.want[0], this.want[1]), fast = smooth(1.8, 4.5, wl);
    if (!J.on || this.stun > 0 || this.nm.dead || this.nm.zap || this.calm < K.lose || J.fuel <= 0) { this.jetOff(K.cd); return; }
    // --- що під ногами
    let sole = 1e9; for (const f of this.feet) { f.swing = true; f.gb = w.ground; sole = Math.min(sole, this.sole(f)[1]); } const g = w.groundAt(this.com[0], this.com[2], P.p[1], GRC), alt = Math.max(0, sole - g.y); this.gy = Math.max(g.y, P.p[1] - 9); this.airT = this.noSup = 0; this.jump = false; J.dry = J.fuel < K.low; const up = J.up && !J.dry, drop = J.down && !up, vh = hyp(v[0], v[2]), land = up ? 0 : smooth(K.flare + 0.3 * vh + (drop ? 0.35 * Math.max(0, -v[1] - 2.3) : 0), 0.4, alt);
    let low = alt; if (drop && vh > 1.5) for (const t of [0.2, 0.45]) low = Math.min(low, Math.max(0, sole - w.groundAt(this.com[0] + v[0] * t, this.com[2] + v[2] * t, P.p[1], GRC).y)); // швидко вниз — дивиться й на те, над чим ось-ось буде
    if (!up && this.st > 0.25 && v[1] < 0.6 && this.upC[1] > 0.7 && this.calm > 0.25 && this.feet.some(f => { if (f.b.tipT > 0.03) return false; const s = this.sole(f), y = s[1]; return y - w.groundAt(s[0], s[2], y + 0.15, GRC).y < 0.12; })) { /* саме під стопою, а не стіна збоку */ this.touchDown(); return; }
    // --- якої швидкості хоче
    let vy = up ? K.up * smooth(-0.1, 0.45, this.st) : drop ? K.drop : J.dry ? K.dry : K.down, slow = 0; if (drop) { const q = -Math.sqrt(K.touch * K.touch + 2 * K.brk * Math.max(0, low - 0.2)); if (vy < q) { vy = q; slow = K.brk * smooth(0.8, 2.5, -v[1]); } } else if (!up) vy = Math.max(vy, K.soft - alt * 0.85); vy = Math.min(vy, (K.top - this.com[1]) * 0.8); const sp = wl > 0.1 ? Math.min(lerp(Math.min(1, wl / 1.5) * K.v[0], K.v[1], fast), lerp(K.v[1], Math.max(K.near, Math.min(wl, 4.5)), Math.min(1, land * 1.6))) : 0, dx = wl > 0.1 ? this.want[0] / wl : 0, dz = wl > 0.1 ? this.want[1] / wl : 0;
    // --- стіна попереду: гальмує завчасно й лише назустріч їй, тож уздовж стіни летить як летів
    let tx = dx * sp, tz = dz * sp, stop = 0; { const W = J.w; if ((J.n = (J.n + 1) & 3) === 0) { W.d = 99; if (vh > 1.5) { const e = V(v[0] / vh, 0, v[2] / vh).slice(), r = w.ray(C.p, e, vh * vh / (2 * K.wall) + 0.35 * vh + 1.5, { staticOnly: true }); if (r && Math.abs(r.n[1]) < 0.4) { const l = hyp(r.n[0], r.n[2]); W.x = r.n[0] / l; W.z = r.n[2] / l; W.d = -r.t * (e[0] * W.x + e[2] * W.z); } } }
      if (W.d < 90) { const o = -(tx * W.x + tz * W.z) - Math.sqrt(2 * K.wall * Math.max(0, W.d - 0.6)) - 0.3; if (o > 0) { tx += W.x * o; tz += W.z * o; } const c = -(v[0] * W.x + v[2] * W.z), a = c > 0.5 ? c * c / (2 * Math.max(0.25, W.d - 0.7)) : 0; if (a > K.wall * 0.7) stop = Math.min(a * 1.2, K.a * 1.4); } }
    // --- повітря гальмує кожну частину тіла, тож ноги самі відстають
    const s = len(v), kd = K.air[0] + K.air[1] * s; for (const b of this.b) b.force(mul(b.v, -kd * b.m * (b.part >= THIGH ? 1.05 : 1)));
    // --- тяга: гасить різницю швидкостей і тримає вагу; двигун набирає її не миттю
    let ax = clamp((tx - v[0]) * K.kh, -K.a, K.a) + kd * v[0], az = clamp((tz - v[2]) * K.kh, -K.a, K.a) + kd * v[2], ay = clamp(9.81 + slow + (vy - v[1]) * K.kv + kd * v[1], drop ? 0.5 : K.F[0], K.F[1]); if (stop > 0) { const W = J.w, o = stop - (ax * W.x + az * W.z); if (o > 0) { ax += W.x * o; az += W.z * o; } } { const p = this.com, E = K.edge, x = Math.max(0, p[0] - E.x) + Math.min(0, p[0] + E.x), z = Math.max(0, p[2] - E.z1) + Math.min(0, p[2] - E.z0); ax -= x * 1.2; az -= z * 1.2; const o = this.noise + this.t, a = K.sway * (1 - land) * smooth(0.3, 1.2, this.st); /* тяга трохи блукає, тож у висінні тіло гойдається */ ax += a * (Math.sin(o * 1.7) + 0.6 * Math.sin(o * 2.9 + 1)); az += a * (Math.sin(o * 1.5 + 2) + 0.6 * Math.sin(o * 3.3)); }
    const h = hyp(ax, az), mx = Math.tan(lerp(K.lean, 0.42, land)) * Math.max(ay, 6.5); if (h > mx) { ax *= mx / h; az *= mx / h; } const A = J.a, ka = damp(1 / K.tau, dt); A[0] += (ax - A[0]) * ka; A[1] += (ay - A[1]) * ka; A[2] += (az - A[2]) * ka; if (this.st < dt * 1.5) set3(A, V(0, 4, 0));
    const F = mul(A, M).slice(), l = len(F); J.thr = clamp(l / M / 15, 0.12, 1); C.force(mul(F, 0.74)); P.force(mul(F, 0.26)); J.fuel = Math.max(0, J.fuel - dt / K.tank * (up ? 1 : K.idle));
    // --- куди обличчям: за ходом, а в прицілі — до цілі
    const I = this.aim && this.aim.at, yw = I ? Math.atan2(I[0] - this.com[0], I[2] - this.com[2]) - (ARMS[this.wpn] && ARMS[this.wpn].two ? 0.38 : 0.18) : wl > 0.1 ? Math.atan2(dx, dz) : null, y0 = this.yaw; if (yw !== null) this.yaw = wrapPi(this.yaw + clamp(wrapPi(yw - this.yaw) * (I ? 7 : 3.6), I ? -5 : -2.7, I ? 5 : 2.7) * dt); this.measure();
    // --- постава: хребет уздовж тяги, таз трохи відстає
    const u = J.u, n = norm(V(A[0], Math.max(A[1], 7), A[2])), ku = damp(7, dt); for (let i = 0; i < 3; i++) u[i] += (n[i] - u[i]) * ku; const ul = len(u); for (let i = 0; i < 3; i++) u[i] /= ul; const str = smooth(0.1, 0.45, this.calm) * Math.min(1.2, TUNE.muscle), tilt = qbetween(UP, norm(V(u[0], u[1] * 1.06, u[2]))).slice(), q = qmul(tilt, qmul(qY(this.yaw), qX(0.05))).slice(); this.rootSet(this.rootC, q, 130, 26, K.tq[0] * str); this.rootSet(this.root, q, 60, 14, K.tq[1] * str);
    const fw = (u[0] * this.fwd[0] + u[2] * this.fwd[2]), sd = (u[0] * this.left[0] + u[2] * this.left[2]), run = smooth(0.12, 0.5, fw), brake = smooth(0.08, 0.42, -fw), rise = smooth(0.5, 4, v[1]), tuck = smooth(3, 8, -v[1]) * (1 - land), t = this.t, yv = wrapPi(this.yaw - y0) / dt;
    { const b = qmul(qX(lerp(0.03, -0.09, run) + 0.10 * brake), qZ(-sd * 0.18)); this.set(J_SP1, b, 0.8, 0.9); this.set(J_SP2, b, 0.8, 0.9); }
    // --- ноги звисають: у спокої трохи зігнуті, на ходу тягнуться позаду, гальмуючи й сідаючи — виходять уперед під тіло
    for (let i = 0; i < 2; i++) {
      const s = i ? -1 : 1, a = i ? 1 : 0.15, sw = Math.sin(t * 1.25 + i * 2.3), hip = lerp(-0.12 - 0.30 * a, 0.02 - 0.22 * a, Math.max(run, rise * 0.7)) - 0.55 * brake - 0.20 * land * (1 - brake) - (0.22 + 0.16 * a) * tuck + 0.05 * sw, kn = lerp(0.34 + 0.50 * a, 0.24 + 0.52 * a, run) - 0.14 * rise * (1 - run) + 0.30 * brake - 0.10 * land * (1 + 2.2 * a) + (0.40 + 0.22 * a) * tuck + 0.08 * Math.sin(t * 1.6 + i * 1.7);
      this.set(J_HIP + i * 2, qmul(qZ(s * (0.07 + 0.06 * land + 0.05 * tuck + 0.03 * sw) - clamp(yv * 0.04, -0.08, 0.08)), qX(hip)), lerp(0.34, 0.6, land), 0.9); this.set(J_KNE + i * 2, qX(kn), lerp(0.3, 0.55, land), 0.9);
      // руки на ручках: тисне вниз — газ, розводить і зводить — поворот
      const p = add(C.p, qrot(C.q, V(s * K.hand[0], K.hand[1] - (up ? 0.02 : 0) + 0.02 * brake, K.hand[2] + 0.02 * run - s * clamp(yv * 0.015, -0.03, 0.03)))).slice(); if (this.armOff[i] < 0.3) this.armTo(i, p, 1, 1.1, norm(add(mul(qrot(C.q, V(s, 0, 0)), 0.45), qrot(C.q, V(0, -0.8, -0.55)))).slice());
    }
    this.head(dt, 1); this.tone = lerp(0.4, 1, str); this.flush(dt, this.tone); this.sub = up ? 'набирає висоту' : land > 0.6 ? 'сідає' : drop ? 'знижується' : J.dry ? 'пальне закінчується' : 'летить';
  },
  touchDown() { // торкнувся землі: далі тримають ноги, а з ходу — одразу кроки
    const v = this.vel.slice(), J = this.jp; J.thr = 0; J.held = 0; J.arm = false; const f = this.feet[0].b.tipT < this.feet[1].b.tipT ? this.feet[0] : this.feet[1]; this.stood(); this.vt[0] = v[0] * 0.85; this.vt[1] = v[2] * 0.85; this.land(f, v); this.crouch = Math.max(this.crouch, 0.05); this.stand(1 / 120);
  },
});
