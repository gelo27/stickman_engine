// @ павутина: нитки, гойдання, політ без нитки, приземлення, поза в повітрі
import { Z3, Z4, V, set3, set4, add, sub, mul, dot, hyp, len, norm, clamp, lerp, smooth, wrapPi, damp, qmul, qconj, qrot, qirot, qX, qY, qZ, qnlerp, qlog } from '../../core/math.js';
import { TUNE, PELVIS, CHEST, HEAD, FARM, SHO_X, SHO_Y, J_SP1, J_SP2, J_HIP, J_KNE, GRD } from '../rig.js';
import { Human } from '../Human.js';
import { GRC, WEB, WALLS } from '../config.js';
import { LEVEL } from '../../level/config.js';

// Стан: m — що робить (air, swing, zip, pt, wall, hit); ln — нитка кожної руки: on, p — куди, u — частка шляху 0…1; d — курс; f — прискорення, яке цей тік дають м'язи й нитки (на все тіло порівну), a — те саме разом із тяжінням, щоб відчуття не сплутали його з ударом;
// E, L — точка підвісу й довжина маятника; P — поза зараз, T — куди вона йде: [хребет, крен, (стегно, коліно, розведення) ×2, (долоня вбік, вгору, вперед) ×2]
Object.assign(Human.prototype, {
  wearWeb(on) {
    const W = this.web; if (on === (W !== null && W.on)) return true; if (this.state === 'web' || this.nm.dead) return false;
    if (W === null) { const line = () => ({ on: false, p: Z3(), u: 0, T: 0.1 }); this.web = { on, m: 'air', t: 0, up: false, run: false, was: false, held: 0, tap: 0, arm: false, air0: false, cd: 0, nx: 0, d: Z3(), f: Z3(), a: Z3(), E: Z3(), V: Z3(), vi: false, L: 0, i: 1, side: 1, ln: [line(), line()], ar: [0, 1].map(() => ({ t: 0, p: Z3() })), P: new Float64Array(14), T: new Float64Array(14), Q: Z4(), fresh: true, pit: 0, rol: 0, fT: 0, fD: 1, fs: 1, fn: 0, z: 0, zcd: 0, vy: 0, dv: 0, hard: 0, fl: false, alt: 9, floor: 0, k: 0, noW: 0, n: Z3(), wv: Z3(), ph: 0, fk: 0, low: 0, ov: false, ovT: 0, pl: 0, wl: 0, wx: 0, wz: 0, ten: 0, nn: Z3(), G: Z3(), foe: null, lq: 0, ptT: 9, out: 0 }; } else { W.on = on; W.held = W.tap = 0; }
    this.webDrop(); return true;
  },
  // ---- щотіку, хоч де він: кнопка, нитки, чи не час перейти в політ. up — тримає пробіл, arm — натиснув його заради стрибка, а не ухилу чи перекату
  webTick(dt) {
    const W = this.web, K = WEB, s = this.state, v = this.vel, ok = W.on && this.stun <= 0 && !(this.ko > 0) && !this.nm.dead && !this.nm.zap, dn = W.up && ok, air = s === 'web' || (s === 'stand' ? this.airT > 0.05 : s === 'fall' && !(this.grounded > 0.1));
    W.cd = Math.max(0, W.cd - dt); W.zcd = Math.max(0, W.zcd - dt); W.noW = Math.max(0, W.noW - dt); W.tap = Math.max(0, W.tap - dt); W.ptT += dt; W.out += dt; for (const L of W.ln) if (L.on) L.u = Math.min(1, L.u + dt / L.T); for (const q of W.ar) q.t = Math.max(0, q.t - dt);
    if (dn) { if (!W.was) W.air0 = air; W.held += dt; } else { if (W.was && W.held < K.tap && W.air0) W.tap = 0.14; W.held = 0; } W.was = dn; if (s === 'web') return; W.a.fill(0); W.f.fill(0);
    if (s === 'stand' && ok && W.ptT < K.pt.late && W.arm && W.held > 0 && W.held < 0.1) { W.arm = false; this.webLaunch(); return; } // щойно став на край: пробіл ще кидає вгору
    if (!ok || W.cd > 0 || !this.jetFree()) { this.webDrop(); return; }
    if (s === 'stand' && !air && this.webRun()) return;
    if (s === 'swim' ? W.held > K.hold : s === 'stand' && !air && W.arm && W.held > K.kick && !(this.jumpT > 0)) { if (!this.webAnchor(this.webHead())) return; W.arm = false; this.webGo('air'); return; } // стрибок загубився або пливе: відштовхується сам
    if (!air || s === 'fall' && this.calm < K.back) return;
    if (W.tap > 0) { W.tap = 0; this.webGo('air'); this.webZip(); } else if (W.held > K.hold && (s === 'fall' || this.webNear() !== null || this.webAnchor(this.webHead()))) this.webGo('air');
    else if (v[1] < -1 && (s === 'stand' ? this.airT > 0.1 : this.why === 'web' ? this.calm > 0.6 : this.st < 0.25 && (this.why === 'edge' || this.why === 'air')) && this.com[1] - 0.95 - this.w.groundAt(this.com[0] + v[0] * 0.2, this.com[2] + v[2] * 0.2, this.com[1], GRD).y > K.high) this.webGo('air');
  },
  webHead() { // куди летіти: куди тисне, інакше куди несе, інакше куди дивиться
    const w = this.want, l = hyp(w[0], w[1]), v = this.vel, h = hyp(v[0], v[2]); return (l > 0.1 ? V(w[0] / l, 0, w[1] / l) : h > 2 ? V(v[0] / h, 0, v[2] / h) : V(this.fwd[0], 0, this.fwd[2])).slice();
  },
  webGo(m) { // перейти в політ чи змінити прийом
    const W = this.web, v = this.vel; if (this.state !== 'web') { this.release(); this.pu = null; this.go('web', 'летить'); this.stag = this.nm.stag = this.nm.kp = null; this.hop = this.jumpT = this.jumpQ = 0; this.swT = 0; this.jump = false; for (const j of this.j) set3(j.wt, V(0, 0, 0)); set3(W.d, this.webHead()); W.fresh = true; W.fl = false; W.hard = Math.max(0, -v[1]); W.z = W.nx = W.dv = W.fT = W.fk = W.low = 0; W.k = 0; W.floor = this.gy; if (W.held > 0 && v[1] > -3 && this.com[1] - this.gy < 2.6) this.webKick(0, Math.max(0, WEB.leap - v[1]), 0); }
    W.m = m; W.t = 0;
  },
  webHome() { const W = this.web; this.webDrop(); W.held = W.tap = W.cd = 0; W.arm = W.was = false; W.foe = null; W.a.fill(0); W.f.fill(0); for (const q of W.ar) q.t = 0; },
  webOff() { const W = this.web; this.webDrop(); this.webCalm(); W.cd = WEB.cd; W.held = W.tap = 0; W.arm = false; this.go('fall', 'падіння'); this.why = 'web'; this.nm.cush = 2; this.nm.soft = WEB.hurt; this.fall(1 / 120); }, // збили: далі падає як усі, лише м'якше, доки не отямиться
  webCalm() { set3(this.root.wt, V(0, 0, 0)); set3(this.rootC.wt, V(0, 0, 0)); this.web.a.fill(0); this.web.f.fill(0); },
  webKick(x, y, z) { for (const b of this.b) { b.v[0] += x; b.v[1] += y; b.v[2] += z; } const e = V(x, y, z); set3(this.pv[HEAD], this.b[HEAD].v); set3(this.pvel, add(this.pvel, e)); set3(this.vel, add(this.vel, e)); }, // поштовх усьому тілу разом
  webShoot(i, p, T) { const L = this.web.ln[i], K = WEB.line; set3(L.p, p); L.on = true; L.u = 0; L.T = T || clamp(len(sub(p, this.b[CHEST].p)) / K[0], K[1], K[2]); this.onWeb && this.onWeb('thwip', L.p, i); },
  webDrop() { for (const L of this.web.ln) L.on = false; },
  // ---- за що вчепитись: на кожній високій стіні найближча до найкращої точка, далі промінь перевіряє, чи туди вільно
  webAnchor(d) {
    const W = this.web, K = WEB, c = this.com, lx = d[2], lz = -d[0], sd = W.side > 0 ? -1 : 1, B = W.B || (W.B = []), o = this.b[CHEST].p; B.length = 0; this.webFloor(d);
    for (const s of LEVEL.tall) {
      const a = s.lo, b = s.hi; if (b[1] < c[1] + K.up || a[0] > c[0] + K.far || b[0] < c[0] - K.far || a[2] > c[2] + K.far || b[2] < c[2] - K.far) continue; const x = clamp(c[0] + d[0] * K.at[0] + lx * sd * 5, a[0], b[0]), y = clamp(c[1] + K.at[1], a[1] + 0.1, b[1] - 0.12), z = clamp(c[2] + d[2] * K.at[0] + lz * sd * 5, a[2], b[2]), rx = x - c[0], rz = z - c[2], f = rx * d[0] + rz * d[2], q = rx * lx + rz * lz;
      if (f < 0 || Math.abs(q) > K.side || y - c[1] < K.up) continue; B.push({ x, y, z, e: Math.abs(y - c[1] - K.at[1]) * 0.7 + Math.abs(f - K.at[0]) * 0.35 + Math.abs(q) * 0.5 + (q * W.side > 2 ? 2 : 0) });
    }
    B.sort((a, b) => a.e - b.e); for (let i = 0; i < Math.min(B.length, 7); i++) { const q = B[i], e = V(q.x - o[0], q.y - o[1], q.z - o[2]), D = len(e), r = this.w.ray(o, mul(e, 1 / D).slice(), D + 0.6, WALLS); if (!r || r.t < 3) continue; const p = r.p; if (p[1] - c[1] < K.up || p[1] - W.floor < K.min + K.clr || (p[0] - c[0]) * d[0] + (p[2] - c[2]) * d[2] < 0) continue; return p.slice(); } return null;
  },
  webFloor(d) { let y = -1.5; const c = this.com, w = this.w; for (const t of [0, 5, 11, 17]) y = Math.max(y, w.groundAt(c[0] + d[0] * t, c[2] + d[2] * t, c[1], GRC).y); this.web.floor = y; }, // найвище з того, над чим зараз пролітатиме
  // ================================================================ ПОЛІТ
  webbing(dt) {
    const W = this.web, K = WEB, w = this.w, P = this.b[PELVIS], v = this.vel, c = this.com; if (!W.on || this.stun > 0 || this.nm.dead || this.nm.zap || this.calm < K.lose) { this.webOff(); return; }
    if (this.nm.cush < 0.5) { this.nm.cush = 0.5; this.nm.soft = K.hurt; } // у польоті зіткнення слабші, як і посадка: виступ зіб'є, але не вб'є
    W.t += dt; W.k++; let sole = 1e9, low = 1e9; for (const f of this.feet) { f.swing = true; f.gb = w.ground; sole = Math.min(sole, this.sole(f)[1]); } for (const b of this.b) low = Math.min(low, b.p[1] - 0.1); const g0 = w.groundAt(c[0], c[2], P.p[1], GRC).y, g = Math.max(g0, w.groundAt(c[0] + v[0] * 0.08, c[2] + v[2] * 0.08, P.p[1], GRC).y); W.alt = Math.max(0, Math.min(sole, low) - g); this.gy = Math.max(g0, P.p[1] - 9); this.airT = this.noSup = 0; this.jump = false; W.hard = Math.max(W.hard, -v[1]);
    const wl = hyp(this.want[0], this.want[1]); W.run = wl > 4.5; W.wl = wl; W.wx = wl > 0.1 ? this.want[0] / wl : 0; W.wz = wl > 0.1 ? this.want[1] / wl : 0; W.f.fill(0); W.T.fill(0);
    if (W.m !== 'wall' && W.m !== 'pt' && v[1] < 0.8 && this.st > 0.1 && W.t > 0.05 && this.upC[1] > 0.3 && this.feet.some(f => { if (f.b.tipT > 0.03) return false; const s = this.sole(f), y = s[1]; return y - w.groundAt(s[0], s[2], y + 0.2, GRC).y < 0.14; })) { this.webLand(); return; }
    W.low = W.alt < 0.1 && W.m !== 'wall' && W.m !== 'pt' && v[1] < 1.5 ? W.low + dt : 0; if (W.low > 0.12) { if (this.upC[1] > 0.55) this.webLand(); else this.webOff(); return; } // торкнувся не стопою
    if ((W.m === 'air' || W.m === 'swing' || W.m === 'zip') && W.noW <= 0 && this.webProbe()) this.webGo('wall');
    switch (W.m) { case 'swing': this.webSwing(dt); break; case 'zip': this.webDash(dt); break; case 'pt': this.webPoint(dt); break; case 'wall': this.webWall(dt); break; case 'hit': this.webRush(dt); break; default: this.webAir(dt); }
    if (this.state !== 'web') return; const f = W.f, s = len(v), kd = K.air.drag[0] + K.air.drag[1] * s; if (W.m !== 'wall') for (let i = 0; i < 3; i++) f[i] -= v[i] * kd; for (const b of this.b) b.force(mul(f, b.m)); const t = W.m === 'swing' ? W.ten : 0; if (t > 0) { const n = W.nn, M = this.mass * t, h = this.hand(W.i).slice(); this.b[FARM + W.i * 2].force(mul(n, -M * K.palm), h); this.b[CHEST].force(mul(n, -M * (0.80 - K.palm))); P.force(mul(n, -M * 0.20)); } for (let i = 0; i < 3; i++) W.a[i] = f[i] - (t > 0 ? W.nn[i] * t : 0); W.a[1] -= 9.81;
  },
  // ---- маятник
  webSwing(dt) {
    const W = this.web, K = WEB, c = this.com, v = this.vel, d = W.d, E = W.E, f = W.f; let brake = 0;
    if (W.wl > 0.1) { const h0 = Math.atan2(d[0], d[2]), e = wrapPi(Math.atan2(W.wx, W.wz) - h0); if (Math.abs(e) > 2.3) brake = 1; else { const a = clamp(e * 4 * dt, -K.turn * dt, K.turn * dt), al = v[0] * d[0] + v[2] * d[2], h = h0 + a, cs = Math.cos(a), sn = Math.sin(a), x = E[0] - c[0], z = E[2] - c[2]; f[0] += d[2] * al * a / dt; f[2] -= d[0] * al * a / dt; E[0] = c[0] + x * cs + z * sn; E[2] = c[2] - x * sn + z * cs; d[0] = Math.sin(h); d[2] = Math.cos(h); } }
    const lx = d[2], lz = -d[0], q = (c[0] - E[0]) * lx + (c[2] - E[2]) * lz, vl = v[0] * lx + v[2] * lz, kq = q * (1 - Math.exp(-dt * 3)); E[0] += lx * kq; E[2] += lz * kq; f[0] -= lx * vl * 2.6; f[2] -= lz * vl * 2.6;
    if (W.k % 6 === 0) this.webFloor(d); const r = sub(c, E).slice(), D = len(r), n = mul(r, 1 / D).slice(), top = clamp(E[1] - W.floor - K.clr, K.min, 99); let rate = 0; if (W.L > top) { rate = Math.min(K.reel, (W.L - top) / dt); W.L -= rate * dt; }
    const vr = dot(v, n), e = D - W.L, vt2 = Math.max(0, dot(v, v) - vr * vr); W.nn = n; W.ten = e > -0.15 ? clamp((vt2 / D - 9.81 * n[1] + K.kp * e + K.kd * (vr + rate)) * smooth(0, 0.12, W.t), 0, K.T) : 0;
    const ph = (r[0] * d[0] + r[2] * d[2]) / D, dn = d[0] * n[0] + d[2] * n[2], t = norm(V(d[0] - n[0] * dn, -n[1] * dn, d[2] - n[2] * dn)).slice(), sp = dot(v, t), want = (W.run ? K.v[1] : K.v[0]) * (W.wl > 0.1 ? 1 : 0.75), a = brake ? -7 : ph < 0.5 ? clamp((want - sp) * 1.6, -2, K.push) : 0; for (let i = 0; i < 3; i++) f[i] += t[i] * a; W.ph = ph; this.webFlare();
    // поза: заходить згрупований і прогнутий, унизу витягнутий, угорі ноги йдуть уперед
    const ea = smooth(-0.08, -0.55, ph), la = smooth(0.0, 0.55, ph), T = W.T, fr = 1 - W.i; this.webTurn(dt, Math.atan2(d[0], d[2]) + (W.i ? 0.22 : -0.22), 5); T[0] = 0.05 - 0.14 * ea + 0.24 * la; T[1] = W.i ? -0.10 : 0.10;
    for (let i = 0; i < 2; i++) { const k = i === W.i ? 0.25 : 1; T[2 + i * 3] = -0.18 - 0.22 * k + (0.42 - 0.10 * k) * ea - (0.62 + 0.42 * k) * la; T[3 + i * 3] = 0.30 + 0.50 * k + (0.55 + 0.25 * k) * ea - (0.12 + 0.10 * k) * la; T[4 + i * 3] = 0.07 + 0.05 * k; } const o = 8 + fr * 3; T[o] = 0.42 - 0.16 * ea; T[o + 1] = -0.10 + 0.30 * ea + 0.10 * la; T[o + 2] = -0.16 + 0.42 * ea + 0.06 * la; if (ph > 0.42) { const u = smooth(0.42, 0.66, ph); T[o] = lerp(T[o], 0.18, u); T[o + 1] = lerp(T[o + 1], 0.42, u); T[o + 2] = lerp(T[o + 2], 0.26, u); } this.webReach(W.i, W.ln[W.i].p);
    this.webPose(dt, Math.atan2(-dn, -n[1]) * 0.86 + 0.05, clamp(q * 0.02, -0.2, 0.2), 0.55, 1.5, 11); this.sub = ph < -0.1 ? 'летить на павутині' : 'гойдається';
    if (W.t > 0.16 && (!W.up || ph > K.out || ph > 0.2 && sp < 2.5 || W.t > 1.2 && len(v) < 1.2 || W.t > 4.5)) this.webLet(ph, sp);
  },
  webHang(i) { // нитка долетіла: далі тримає вона
    const W = this.web, K = WEB, c = this.com, p = W.ln[i].p, d = W.d, v = this.vel, x = p[0] - c[0], z = p[2] - c[2], h = clamp(p[1] - c[1], K.h[0], K.h[1]), a = h * clamp(-v[1] / Math.max(4, v[0] * d[0] + v[2] * d[2]), K.a[0], K.a[1]); W.E[0] = c[0] + d[0] * a; W.E[1] = c[1] + h; W.E[2] = c[2] + d[2] * a; W.L = hyp(a, h); W.i = i; const q = x * d[2] - z * d[0]; W.side = Math.abs(q) > 1 ? Math.sign(q) : -W.side; W.ten = 0; W.z = 0; W.fT = 0; this.webGo('swing');
  },
  webLet(ph, sp) { // відпустив: чим вище винесло, тим сильніший поштовх
    const W = this.web, K = WEB, u = smooth(-0.1, 0.5, ph) * smooth(3, 9, sp); this.webDrop(); { const e = u * smooth(34, 14, this.com[1] - W.floor); this.webKick(W.d[0] * K.let[0] * u, K.let[1] * e, W.d[2] * K.let[0] * u); } W.hard = 0; this.webGo('air'); W.nx = K.gap; W.i = 1 - W.i; this.onWeb && this.onWeb('let', this.com, u); if (ph > 0.5 && sp > 11 && ++W.fn % 3 === 0) this.webFlip(1, 0.78);
  },
  webFlip(s, T) { const W = this.web; W.fT = W.fD = T; W.fs = s; }, // сальто: s = 1 — уперед
  // ---- без нитки
  webAir(dt) {
    const W = this.web, K = WEB, A = K.air, v = this.vel, f = W.f, vh = hyp(v[0], v[2]), dn = Math.max(0, -v[1]), T = W.T; W.ten = 0;
    if (W.wl > 0.1) { const sp = Math.max(vh, W.run ? A.v[1] : A.v[0]), x = (W.wx * sp - v[0]) * 2, z = (W.wz * sp - v[2]) * 2, k = Math.min(1, A.a / Math.max(1e-6, hyp(x, z))); f[0] += x * k; f[2] += z * k; }
    W.fk = Math.max(0, W.fk - dt); if (vh > 1.5 && W.fk <= 0) { W.d[0] = v[0] / vh; W.d[2] = v[2] / vh; } const dive = W.run && !(W.held > 0) && W.t > 0.45 && dn > 3 && W.alt > 3 + dn * 0.55 ? 1 : 0; W.dv += (dive - W.dv) * damp(5, dt); f[1] -= A.dive * W.dv + A.g * smooth(0, 0.3, W.t); const cap = lerp(A.vy[0], A.vy[1], W.dv); if (dn > cap) f[1] += (dn - cap) * 6; this.webFlare();
    if (W.k % 6 === 0) this.webFloor(W.d); // нова нитка: тримає пробіл — коли підйом вичерпався
    W.nx = Math.max(0, W.nx - dt); if (W.tap > 0) { W.tap = 0; this.webDrop(); if (this.webZip()) return this.webDash(dt); } const L = W.ln[W.i]; if (L.on) { if (!(W.held > 0)) L.on = false; else if (L.u >= 1) { this.webHang(W.i); return this.webSwing(dt); } } else if (W.held > 0 && W.nx <= 0 && (v[1] < lerp(K.next[0], K.next[1], smooth(K.next[2], K.next[3], this.com[1] - W.floor)) || W.t > 3) && W.alt > 0.25 + dn * 0.28) { const d = this.webHead(), p = this.webAnchor(d); if (p) { set3(W.d, d); const q = (p[0] - this.com[0]) * d[2] - (p[2] - this.com[2]) * d[0]; if (Math.abs(q) > 3) W.i = q > 0 ? 0 : 1; this.webShoot(W.i, p); } else W.nx = 0.08; }
    const up = smooth(-1, 5, v[1]), fa = smooth(3, 12, dn) * (1 - W.dv), ld = smooth(4 + dn * 0.30, 0.8, W.alt) * smooth(0, 2, dn), t = this.t; { const A = this.heave; if (A) this.webTurn(dt, Math.atan2(A[0] - this.com[0], A[2] - this.com[2]), 8); else this.webTurn(dt, W.wl > 0.1 && W.fk <= 0 ? Math.atan2(W.wx, W.wz) : Math.atan2(W.d[0], W.d[2]), 4.5); } T[0] = 0.16 - 0.24 * fa * (1 - ld) + 0.10 * ld; T[1] = 0;
    for (let i = 0; i < 2; i++) { const k = i ? 1 : 0.2, sw = Math.sin(t * 2.1 + i * 2.6); T[2 + i * 3] = lerp(lerp(-0.55 - 0.60 * k, -0.15 - 0.25 * k, up) + 0.45 * fa + 0.55 * W.dv + 0.05 * sw, -0.40 - 0.16 * k, ld); T[3 + i * 3] = lerp(lerp(0.95 + 0.55 * k, 0.40 + 0.55 * k, up) - 0.25 * fa - 0.75 * W.dv + 0.07 * sw, 0.58 + 0.20 * k, ld); T[4 + i * 3] = 0.10 + 0.16 * fa * (1 - W.dv) + 0.05 * ld; const o = 8 + i * 3; T[o] = lerp(lerp(0.56, 0.44, up) + 0.05 * fa, 0.24, W.dv); T[o + 1] = lerp(lerp(0.06 + 0.16 * k + 0.12 * fa, -0.24 + 0.12 * k, up) + 0.05 * sw, -0.40, W.dv); T[o + 2] = lerp(lerp(0.20 - 0.24 * k, -0.20 - 0.10 * k, up) * (1 - 0.5 * fa), -0.16, W.dv); } // руки: угору — позаду, на вершині — врізнобіч, униз — розкинуті
    if (W.ln[W.i].on) this.webReach(W.i, W.ln[W.i].p); const lean = 0.10 + 0.012 * vh + 0.55 * fa * smooth(3, 12, vh) * 0.6; this.webPose(dt, lerp(lerp(lean, 0.06 - 0.02 * vh, ld), 2.45, W.dv * (1 - ld)), 0, 0.5, 0.9, 7); this.sub = W.dv > 0.5 ? 'пірнає' : ld > 0.5 ? 'сідає' : 'летить';
  },
  webFlare() { // біля самої землі гасить падіння ногами: що швидше летів, то раніше
    const W = this.web, A = WEB.air, v = this.vel, f = W.f, dn = -v[1]; if (dn <= A.touch || W.alt > 14) return; const h = Math.max(0.04, W.alt - 0.05), a = (dn * dn - A.touch * A.touch) / (2 * h); if (a > A.brk * 0.8) f[1] += Math.min(a * 1.08, 320) + 9.81; if (W.alt < 0.4 + dn * 0.12) { const vh = hyp(v[0], v[2]); if (vh > A.run) { const k = Math.min(70, (vh - A.run) * 16) / vh; f[0] -= v[0] * k; f[2] -= v[2] * k; } }
  },
  webLand() { // торкнувся: з ходу — перекат або біг, сторч — присідає
    const W = this.web, A = WEB.air, v = this.vel.slice(), hard = W.hard, vh = hyp(v[0], v[2]), f = this.feet[0].b.tipT < this.feet[1].b.tipT ? this.feet[0] : this.feet[1]; this.webDrop(); this.webCalm(); W.held = 0; W.arm = false; W.fT = 0; W.z = 0; W.m = 'air'; this.nm.cush = 1.2; this.nm.soft = WEB.hurt; /* доки триває перекат */ this.stood(); this.vt[0] = v[0] * 0.9; this.vt[1] = v[2] * 0.9; this.land(f, v); this.crouch = clamp(0.03 + hard * 0.020, 0.05, 0.36); this.onWeb && this.onWeb('land', f.plant, hard); W.hard = 0; if (hard > 7 && vh > A.roll && hyp(this.want[0], this.want[1]) > 0.5) this.rollTo(v[0], v[2], 1); this.stand(1 / 120);
  },
  // ================================================================ ПОЗА
  webTurn(dt, y, r) { this.yaw = wrapPi(this.yaw + clamp(wrapPi(y - this.yaw) * 7, -r, r) * dt); this.fwd = [Math.sin(this.yaw), 0, Math.cos(this.yaw)]; this.left = [Math.cos(this.yaw), 0, -Math.sin(this.yaw)]; },
  webReach(i, p) { const C = this.b[CHEST], s = i ? -1 : 1, o = qirot(C.q, sub(p, C.p)).slice(), x = o[0] - s * SHO_X, y = o[1] - (SHO_Y - 1.33), z = o[2], l = 0.56 / (hyp(x, y, z) || 1), T = this.web.T, k = 8 + i * 3; T[k] = s * (s * SHO_X + x * l); T[k + 1] = SHO_Y - 1.33 + y * l; T[k + 2] = z * l; }, // рука витягнута до p
  webPose(dt, pit, rol, kl, ka, kq, q = null) { // pit — нахил уперед, rol — убік, kl, ka — сила ніг і рук, kq — як швидко повертається; q — готова орієнтація (на стіні)
    const W = this.web, K = WEB, P = W.P, T = W.T, C = this.b[CHEST]; let fl = 0;
    if (W.fT > 0) { W.fT = Math.max(0, W.fT - dt); const u = 1 - W.fT / W.fD, e = smooth(0, 0.22, u) * smooth(1, 0.72, u); fl = 6.28318 * W.fs * u * u * (3 - 2 * u); T[0] = lerp(T[0], 0.42, e); for (let i = 0; i < 2; i++) { T[2 + i * 3] = lerp(T[2 + i * 3], -1.95, e); T[3 + i * 3] = lerp(T[3 + i * 3], 2.1, e); if (!W.ln[i].on) { const o = 8 + i * 3; T[o] = lerp(T[o], 0.20, e); T[o + 1] = lerp(T[o + 1], -0.26, e); T[o + 2] = lerp(T[o + 2], 0.38, e); } } }
    const kp = W.fresh ? 0 : 1, kb = damp(kq, dt); W.pit += (pit - W.pit) * kb; W.rol += (rol - W.rol) * kb; const g = q || qmul(qY(this.yaw), qmul(qX(W.pit + fl), qZ(W.rol))), Q0 = W.Q, Q1 = (kp ? qnlerp(Q0, g, fl ? 1 : damp(kq * 2, dt)) : qnlerp(C.q, g, 0.1)).slice(), dq = qlog(qmul(Q1, qconj(Q0))), wl = len(dq) / dt, wt = (kp && wl > 1e-6 ? mul(dq, Math.min(1, 16 / wl) / dt) : V(0, 0, 0)).slice(); set4(Q0, Q1);
    const str = smooth(0.05, 0.35, this.calm) * Math.min(1.2, TUNE.muscle); set3(this.rootC.wt, wt); set3(this.root.wt, wt);     if (!kp) { W.fresh = false; for (let i = 0; i < 14; i++) P[i] = T[i]; } else { const a = damp(fl ? 16 : 10, dt), b = damp(17, dt); for (let i = 0; i < 14; i++) P[i] += (T[i] - P[i]) * (i < 8 ? a : b); }
    { const b = qmul(qX(P[0]), qZ(P[1])).slice(), R = K.tq; this.set(J_SP1, b, 0.9, 1); this.set(J_SP2, b, 0.9, 1); this.rootSet(this.rootC, Q1, R[2], R[3], R[0] * str); this.rootSet(this.root, qmul(Q1, qconj(qmul(b, b))).slice(), R[2] * 0.6, R[3] * 0.6, R[1] * str); } // таз відстає від грудей рівно на вигин хребта
    for (let i = 0; i < 2; i++) { const s = i ? -1 : 1, o = 2 + i * 3, h = 8 + i * 3, k = fl ? 1 : kl; this.set(J_HIP + i * 2, qmul(qZ(s * P[o + 2]), qX(P[o])), k, 0.95); this.set(J_KNE + i * 2, qX(Math.max(0.03, P[o + 1])), k, 0.95); if (this.armOff[i] < 0.4) this.armTo(i, add(C.p, qrot(C.q, V(s * P[h], P[h + 1], P[h + 2]))).slice(), 1, W.ln[i].on ? Math.max(ka, 1.2) : ka, norm(add(mul(qrot(C.q, V(s, 0, 0)), 0.6), qrot(C.q, V(0, -0.7, -0.5)))).slice()); }
    this.head(dt, 1); this.tone = lerp(0.35, 1, str); this.flush(dt, this.tone);
  },
  webAim(i, p, t = 0.3) { const q = this.web.ar[i]; q.t = t; set3(q.p, p); }, // рука вказує на p ще t секунд
  webArms(used) { const A = this.web.ar; for (let i = 0; i < 2; i++) { const q = A[i]; if (!(q.t > 0) || this.armOff[i] > 0.4 || used[i]) continue; const C = this.b[CHEST], s = i ? -1 : 1, sh = add(C.p, qrot(C.q, V(s * SHO_X, SHO_Y - 1.33, 0))).slice(), e = norm(sub(q.p, sh)); this.armTo(i, add(sh, mul(e, 0.55)).slice(), smooth(0, 0.12, q.t), 1.7); used[i] = 1; } },
});
