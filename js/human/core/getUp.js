// @ коліна, повзання, вставання
import { Z2, Z3, V, set3, add, sub, mul, dot, hyp, len, norm, mix3, clamp, lerp, smooth, wrapPi, damp, qmul, qconj, qrot, qirot, qX, qY, qZ, qnlerp, qlog } from '../../core/math.js';
import { BOX } from '../../physics/Shape.js';
import { TUNE, PELVIS, ABD, CHEST, UARM, FARM, THIGH, NB, KNEE_Y, SHO_X, TIP, FELL, ASSIST, J_SP1, J_SP2, J_SHO, J_ELB, J_HIP, J_KNE, GRD } from '../rig.js';
import { Human } from '../Human.js';
import { WND } from '../config.js';
import { GND, RID } from '../../combat/config.js';

Object.assign(Human.prototype, {
  // ================================================================ НА КОЛІНАХ
  // Ноги підламуються, коліна йдуть уперед і стають опорою; далі тіло хитається, тримаючись за рану,
  // і або встає через коліно, або валиться.
  kneel(dt) {
    if (this.nm.K.wall) return this.slump(dt); if (this.mt_) { this.mountTick(dt, this.nm.K); if (this.state !== 'kneel') return; } const mt = this.mt_;
    const K = this.nm.K, P = this.b[PELVIS], C = this.b[CHEST], fw = this.fwd, lf = this.left, m = this.mass, w = this.w, dead = this.nm.dead; K.t += dt; const t = K.t; this.gy = lerp(this.gy, w.groundAt(P.p[0], P.p[2], P.p[1], GRD).y, damp(10, dt));
    this.supBegin(); let kx = 0, kz = 0, kn = 0; const one = K.one; for (const f of this.feet) { const q = this.tip(f.b, KNEE_Y); if (one < 0) { kx += q[0] / 2; kz += q[2] / 2; } else if (f.i === one) { kx = q[0]; kz = q[2]; } if (f.b.touch < 0.05 && (one < 0 || f.i === one) && q[1] - this.gy < 0.14) { kn++; this.supAdd(this.b[THIGH + f.i * 2], q, 900, 0.8, P, q, 40 + f.i); } if (f.b.tipT < 0.05) this.supLeg(f, 1300); }
    if (kn) K.on += dt; if (kn && K.on <= dt * 1.5) this.onHit && this.onHit(P.p);
    const fade = (1 - smooth(K.hold, K.hold + 0.5, t)) * (dead ? lerp(1, 0.35, smooth(0, K.hold, t)) : 1), str = fade * (this.stun > 0 ? 0.2 : 1), ty = lerp(K.h0, mt ? GND.y : 0.475, smooth(0, 0.44, t)), mx = (K.pl[0][0] + K.pl[1][0]) / 2, mz = (K.pl[0][2] + K.pl[1][2]) / 2;
    const C1 = one >= 0 ? K.c : null, gx = C1 ? (K.on > 0.05 ? kx + fw[0] * WND.kn[2] - lf[0] * K.sd : C1[0]) : K.on > 0.05 ? kx - fw[0] * (mt ? 0.22 : 0.13) : mx + fw[0] * 0.19, gz = C1 ? (K.on > 0.05 ? kz + fw[2] * WND.kn[2] - lf[2] * K.sd : C1[2]) : K.on > 0.05 ? kz - fw[2] * (mt ? 0.22 : 0.13) : mz + fw[2] * 0.19, hu = mt ? 0.18 + 1.05 * Math.max(0, mt.lean) : 0.22 + 0.3 * Math.min(1.2, this.pain) + 0.07 * Math.sin(this.t * 2.3), sw = 0.09 * Math.sin(this.t * 1.35 + this.noise);
    const qp = qmul(qY(this.yaw), qX(0.10 + hu * 0.3)), qc = qmul(qY(this.yaw + sw), qmul(qZ(sw), qX(hu))), am = one >= 0 && !(K.on > 0.05) ? WND.kn[3] : 7, ax = clamp((gx - this.com[0]) * 40 - this.vel[0] * 11, -am, am), az = clamp((gz - this.com[2]) * 40 - this.vel[2] * 11, -am, am), ay = clamp(9.81 + (ty - (P.p[1] - this.gy)) * 70 - this.vel[1] * 11, 0, 19), help = ASSIST * TUNE.assist * (one >= 0 ? WND.kn[4] : 1.5) * str;
    if (this.sn) { const T = this.trunkMoment(qp, qc, 55, 11), l = len(T); this.supSolve(V(ax * m * str, ay * m * lerp(0.3, 1, str), az * m * str), mul(T, str * Math.min(1, 200 / Math.max(l, 1))), help, 2.5); this.supApply(); } else this.grf = Z3();
    this.rootSet(this.root, qp, 800, 75, help * 0.55); this.rootSet(this.rootC, qc, 650, 60, help * 0.45);
    for (const f of this.feet) { if (one >= 0) this.kneeFoot(K, f, t, clamp(P.p[1] - this.gy - ty, 0, WND.kn[5])); else set3(f.pos, K.pl[f.i]); f.swing = true; set3(f.plant, f.pos); f.yaw = this.yaw; } this.legs(dt, true);
    if (K.on > 0 || mt) { const e = mt ? smooth(0.35, 0.9, mt.t / GND.T) : smooth(0, 0.1, K.on), q = qmul(qconj(P.q), qmul(qY(this.yaw), qX(mt ? -GND.th : -0.36))).slice(); for (let i = 0; i < 2; i++) { if (one >= 0 && i !== one) continue; const H = this.j[J_HIP + i * 2], N = this.j[J_KNE + i * 2]; this.set(J_HIP + i * 2, qnlerp(H.tq, mt ? qmul(q, qZ((i ? -1 : 1) * 0.36)) : q, e), 0.6, 1.2); this.set(J_KNE + i * 2, qnlerp(N.tq, qX(mt ? 1.5 + GND.th : 1.86), e), 0.6, 1.2); } } // стегна майже вертикально, гомілки лежать на землі
    this.set(J_SP1, qX(hu * 0.4), 0.8); this.set(J_SP2, qX(hu * 0.4), 0.8); this.head(dt, 0.8);
    for (let i = 0; i < 2; i++) { const s = i ? -1 : 1; this.set(J_SHO + i * 2, qmul(qZ(s * 0.18), qX(-0.1 - hu * 0.6)), 0.4); this.set(J_ELB + i * 2, qX(-0.35), 0.4); }
    this.tone = lerp(0.12, 0.85, str); this.flush(dt, this.tone); this.sub = mt ? mt.p ? 'б’є зверху' : mt.on ? 'сидить зверху' : 'сідає зверху' : K.on ? (dead ? 'осідає' : one >= 0 ? 'на коліні' : 'на колінах') : 'падає на коліна';
    if (this.stun > 0 || this.upC[1] < (this.mt_ !== null ? RID.tip : 0.2) || P.p[1] - this.gy < 0.2 || (t > (one >= 0 ? 1.4 : 1) && !K.on)) { if (mt) this.unmount(-1); this.why = 'knees'; this.go('fall', 'падіння'); return; }
    if (t > K.hold && !dead && !this.lame && this.calm > 0.45 && this.pain < 1.15 && fade > 0.3) { K.done = true; this.tries = 0; this.startUp(true); return; }
    if (t > K.hold + 0.45) { const d = K.fwd ? mul(fw, 34) : mul(lf, 34 * K.side); C.impulse(d); this.why = 'knees'; this.calm = Math.min(this.calm, 0.25); this.go('fall', 'валиться'); }
  },
  // Кілька спроб встати зірвались на тому самому місці: відповзти туди, де рівно й вільно
  crawl(dt) {
    const N = this.nm, c = this.com, P = this.b[PELVIS], C = this.b[CHEST], w = this.w;
    const G = w.groundAt(c[0], c[2], c[1], GRD), T = G.body && G.body.bed ? G.body : this.rides();
    if (T || (N.crawl && N.crawl.side)) { // у кузові чи на даху пікапа: перелазить через найближчий борт
      const K = N.crawl && N.crawl.side ? N.crawl : (N.crawl = { side: 0, t: 0 }), B = T || K.b, r = qrot(B.q, V(1, 0, 0)), o = (c[0] - B.p[0]) * r[0] + (c[2] - B.p[2]) * r[2]; K.b = B; if (!K.side) K.side = o < 0 ? -1 : 1; K.t += dt;
      const e = smooth(0, 0.4, K.t), s = K.side, dx = r[0] * s, dz = r[2] * s, rv = (this.vel[0] - B.v[0]) * dx + (this.vel[2] - B.v[2]) * dz, out = o * s > 1.05, f = out ? 0 : clamp((1.1 - rv) * 9, -4, 8) * e, up = out ? 0 : clamp(9.81 + (G.y + 0.42 - c[1]) * 45 - this.vel[1] * 9, 0, 14) * e;
      for (const b of this.b) b.force([dx * f * b.m, up * b.m, dz * f * b.m]);
      for (let i = 0; i < 2; i++) { const q = i ? -1 : 1, n = Math.sin(K.t * 6 + i * Math.PI); this.set(J_HIP + i * 2, qmul(qZ(q * 0.2), qX(-0.8 - 0.5 * n)), 0.6); this.set(J_KNE + i * 2, qX(1.0 + 0.5 * n), 0.6); this.set(J_SHO + i * 2, qmul(qZ(q * 0.5), qX(-1.4 + 0.6 * n)), 0.6); this.set(J_ELB + i * 2, qX(-0.8 - 0.4 * n), 0.6); }
      const n = N.climbN || 0; if (n && K.t > 0.3) for (let i = n > 1 ? 0 : UARM; i < NB; i++) this.b[i].noTruck = true; // заклинило в борту: кінцівки, а далі й тулуб проходять крізь нього
      this.tone = 0.55; this.flush(dt, this.tone); this.sub = 'перелазить через борт'; if (out || !T || K.t > 3) { N.climbN = out || !T ? 0 : n + 1; N.crawl = null; this.tries = 0; this.go('fall', 'падіння'); } return;
    }
    if (!N.crawl) { let bs = 1e9, bd = null; const g0 = w.groundAt(c[0], c[2], c[1] + 0.2, GRD).y; for (let i = 0; i < 12; i++) { const a = i * Math.PI / 6 + this.noise, x = Math.sin(a), z = Math.cos(a), d = V(x, 0, z); let q = 0; for (const y of [0.1, -0.35]) { const r = w.ray(V(c[0], Math.max(c[1] + y, g0 + 0.12), c[2]), d, 1.5, { staticOnly: true }); if (r) q += (1.5 - r.t) * 2; } const g = w.groundAt(c[0] + x * 1.1, c[2] + z * 1.1, c[1] + 0.3, GRD).y, h = w.groundAt(c[0] + x * 1.6, c[2] + z * 1.6, c[1] + 0.3, GRD).y; q += Math.abs(g - h) * 3 + Math.max(0, g - g0) * 2 + (g < g0 - 1 ? 4 : 0) + Math.random() * 0.25; if (q < bs) { bs = q; bd = [x, 0, z]; } } N.crawl = { d: bd, t: 0 }; this.stuckN = (this.stuckN || 0) + 1; }
    const K = N.crawl, lv = Math.min(4, this.stuckN); if (lv >= 2) for (let i = UARM; i < NB; i++) this.b[i].noStatic = K.t < 1.3; if (lv >= 3) for (const i of [ABD, CHEST]) this.b[i].noStatic = K.t < 1.0; // застряг між прутами: кінцівки проходять крізь них
    const d = K.d, v = this.vel, e = smooth(0, 0.25, K.t); K.t += dt; const f = clamp((0.95 - (v[0] * d[0] + v[2] * d[2])) * 9, 0, 7.5 + 1.5 * lv) * e; for (const b of [P, C, this.b[ABD]]) b.force([d[0] * f * this.mass / 3, (this.com[1] - w.groundAt(c[0], c[2], c[1], GRD).y > 0.45 ? 5 : 4) * e * this.mass / 3, d[2] * f * this.mass / 3]);
    for (let i = 0; i < 2; i++) { const s = i ? -1 : 1, n = Math.sin(K.t * 6 + i * Math.PI); this.set(J_HIP + i * 2, qmul(qZ(s * 0.2), qX(-0.6 - 0.6 * n)), 0.6); this.set(J_KNE + i * 2, qX(0.9 + 0.6 * n), 0.6); this.set(J_SHO + i * 2, qmul(qZ(s * 0.5), qX(-1.6 + 0.7 * n)), 0.6); this.set(J_ELB + i * 2, qX(-0.8 - 0.5 * n), 0.6); }
    this.tone = 0.55; this.flush(dt, this.tone); this.sub = 'відповзає'; if (K.t > 1.5) { N.crawl = null; this.tries = 1; this.st = 0; }
  },
  // ================================================================ ПІДЙОМ
  startUp(rolled) {
    if (this.mtBy) return; if (!rolled && (this.und = this.onMe()) !== null) return; // спершу скинути того, хто зверху
    const P = this.b[PELVIS], C = this.b[CHEST], cf = qrot(C.q, V(0, 0, 1)), ax = sub(C.p, P.p), l = hyp(ax[0], ax[2]), feet = this.feet.map(f => this.sole(f).slice()), low = Math.min(feet[0][1], feet[1][1]);
    const g = this.w.groundAt(P.p[0], P.p[2], P.p[1] + 0.1, GRD); let gy = g.y; const flat = Math.abs(this.w.groundAt(C.p[0], C.p[2], C.p[1] + 0.1, GRD).y - gy) < 0.2 && P.p[1] - gy < 0.35; if (!flat && (gy > low + 0.25 || gy < low - 0.5)) gy = this.w.groundAt((feet[0][0] + feet[1][0]) / 2, (feet[0][2] + feet[1][2]) / 2, P.p[1], GRD).y; this.gy = gy;
    const up = this.upC[1], ph = P.p[1] - gy; this.prone = cf[1] < 0.15; let dx = ax[0], dz = ax[2];
    // спосіб: сісти й підтягти ноги; відтиснутись і через коліно; з травмою живота чи навмання — спершу перекотитись на живіт
    this.rollOver = !rolled && !this.prone && cf[1] > 0.3 && up < 0.5 && (this.wound?.both && this.woundT > 0 || (this.opt.roll ?? Math.random()) > (this.opt.roll != null ? 0.5 : 0.65 + 0.5 * this.ez)); if (!this.prone && !rolled && l > 0.12 && up < 0.75) { const D = this.w.groundAt(P.p[0] - ax[0] / l * 0.5, P.p[2] - ax[2] / l * 0.5, P.p[1] + 0.1, GRD).y; if (D < gy - 0.3) this.rollOver = true; } if (this.rollOver) this.prone = true;
    if (l < 0.12 || up > 0.75) { dx = cf[0]; dz = cf[2]; this.prone = true; } else if (!this.prone) { dx = -dx; dz = -dz; }
    this.yaw = Math.atan2(dx, dz); this.measure(); this.up0 = [P.p[0], gy, P.p[2]]; this.upH = ph; this.uq0 = P.q.slice(); this.uqc = C.q.slice(); this.fail = 0; this.gateT = 0; this.al = 0; this.re = false; this.uf = feet; for (const f of this.feet) f.set = null;
    this.lead = this.limp[0] > this.limp[1] + 0.1 ? 1 : this.limp[1] > this.limp[0] + 0.1 ? 0 : Math.random() < 0.5 ? 0 : 1; // хворою ногою не впираємось
    this.u = up > 0.55 && ph > 0.3 ? 0.95 : 0; this.fromKnees = !!(this.nm.K && this.nm.K.done && up > 0.6); if (this.nm.K) this.nm.K.done = false; if (this.fromKnees) this.u = 0.5; this.uStart = this.fromKnees ? 0 : this.u; if (this.u) { this.uq1 = [this.uq0, this.uqc]; }
    // чи є поруч за що взятись: бар'єр, ящик, поручень, край контейнера
    this.aid = null; let bd = 0.95; const at = V(P.p[0], gy + 0.7, P.p[2]); for (const s of this.nearSolids()) { const q = qirot(s.q, sub(at, s.a)), h = s.h, c = V(clamp(q[0], -h[0], h[0]), h[1], clamp(q[2], -h[2], h[2])), t = add(s.a, qrot(s.q, c)), y = t[1] - gy, d = hyp(t[0] - P.p[0], t[2] - P.p[2]); if (y > 0.35 && y < 1.15 && d < bd && d > 0.12) { bd = d; this.aid = { p: t.slice(), body: s.body }; } }
    // не вийшло двічі: місце незручне (край, ребро, завал) — зсуваємо план туди, де рівно
    this.away = Z2(); if (this.tries >= 2) { let ax = 0, az = 0; for (let i = 0; i < 8; i++) { const a = i * Math.PI / 4, x = Math.sin(a), z = Math.cos(a), e = Math.abs(this.w.groundAt(P.p[0] + x * 0.55, P.p[2] + z * 0.55, gy + 0.9, GRD).y - gy), k = smooth(0.06, 0.35, e); ax -= x * k; az -= z * k; } const l = hyp(ax, az), k = Math.min(0.5, 0.17 * this.tries); if (l > 0.3) this.away = [ax / l * k, az / l * k]; else { const a = Math.random() * 6.28; this.away = [Math.sin(a) * k * 0.6, Math.cos(a) * k * 0.6]; } this.up0[0] += this.away[0]; this.up0[2] += this.away[1]; }
    this.vt[0] = this.vt[1] = 0; this.tries = (this.tries || 0) + 1; this.go('getup', 'встає');
  },
  nearSolids() { const L = this.solids || (this.solids = []); L.length = 0; for (let i = 0; i < this.nn; i++) L.push(this.near[i]); for (const p of this.w.props) if (p.im === 0 || p.m > 25) for (const s of p.shapes) if (s.type === BOX && hyp(s.a[0] - this.com[0], s.a[2] - this.com[2]) < 3) L.push(s); return L; },
  // Перекочування зі спини на живіт: мах рукою й коліном через себе, корпус іде слідом
  rolling(dt) {
    const P = this.b[PELVIS], C = this.b[CHEST], cf = qrot(C.q, V(0, 0, 1)), k = smooth(0, 0.25, this.st), q = qmul(qY(this.yaw), qX(1.5)), e = qlog(qmul(q, qconj(C.q))), ax = norm(sub(C.p, P.p)), dir = dot(e, ax) > 0 ? 1 : -1, help = ASSIST * TUNE.assist * k * 1.9;
    this.rootSet(this.root, q, 260, 40, help * 0.5); this.rootSet(this.rootC, q, 300, 45, help * 0.5); this.set(J_SP1, qY(dir * 0.35), 0.8); this.set(J_SP2, qY(dir * 0.35), 0.8);
    for (let i = 0; i < 2; i++) { const s = i ? -1 : 1, o = i * 2, top = s * dir < 0 ? 1 : 0; this.set(J_HIP + o, qmul(qZ(-s * 0.3 * top), qX(-0.15 - 0.95 * top)), 0.7); this.set(J_KNE + o, qX(0.2 + 1.0 * top), 0.7); this.set(J_SHO + o, top ? qmul(qZ(-s * 0.7), qX(-1.35)) : qmul(qZ(s * 0.15), qX(-0.1)), 0.8); this.set(J_ELB + o, qX(top ? -0.3 : -0.2), 0.8); }
    this.head(dt, 0.6); this.tone = lerp(0.35, 0.9, k); this.flush(dt, this.tone); this.sub = 'перекочується'; this.grf = Z3();
    if (cf[1] < -0.72 || this.st > 1.5) { this.rollOver = false; this.tries--; this.startUp(true); } else if (this.calm < 0.12 || this.stun > 0) this.go('fall', 'не втримався');
  },
  // Підйом. Фаза рухається, лише коли є потрібна опора; сили — тільки через те, що справді торкається.
  getup(dt) {
    if (this.rollOver) return this.rolling(dt);
    // ключі: [фаза, висота таза, зсув таза, нахил таза, нахил грудей, стопа A, стопа B, руки]
    const K = this.fromKnees ? [[0, this.upH, 0, 0.15, 0.3, null, null, 0], [0.50, 0.47, -0.02, 0.12, 0.30, -0.46, -0.45, 0], [0.95, 0.52, -0.02, 0.28, 0.55, 0.14, -0.43, 0], [1.40, 0.66, 0.06, 0.40, 0.55, 0.14, -0.20, 0], [1.95, 0.90, 0.10, 0.12, 0.10, 0.14, 0.05, 0]] : this.prone
      ? [[0, this.upH, 0, 1.45, 1.5, null, null, 0], [0.50, 0.46, -0.08, 1.05, 1.2, -0.52, -0.50, 1], [0.95, 0.55, -0.02, 0.72, 1.0, 0.12, -0.46, 1], [1.40, 0.66, 0.06, 0.55, 0.72, 0.12, -0.20, 0.35], [1.95, 0.90, 0.10, 0.12, 0.10, 0.14, 0.05, 0]]
      : [[0, this.upH, 0, -1.45, -1.4, null, null, 0], [0.50, 0.15, 0.02, -0.55, 0.15, 0.42, 0.36, 2], [0.95, 0.34, 0.24, 0.25, 0.75, 0.40, 0.28, 2], [1.40, 0.62, 0.34, 0.55, 0.70, 0.40, 0.28, 0.3], [1.95, 0.90, 0.35, 0.12, 0.10, 0.40, 0.30, 0]];
    const T = this.u; let i = 0; while (i < K.length - 2 && T > K[i + 1][0]) i++; const a = K[i], b = K[i + 1], s = smooth(a[0], b[0], T), L = k => lerp(a[k], b[k], s);
    const P = this.b[PELVIS], C = this.b[CHEST], fw = this.fwd, lf = this.left, m = this.mass, str = smooth(0.05, 0.4, this.calm) * (1 - 0.3 * Math.min(1, this.pain)) * Math.min(1.25, TUNE.muscle), ease = smooth(0, 0.3 - 0.15 * this.ez, this.st), w = this.w, Gh = (x, z) => clamp(w.groundAt(x, z, this.gy + 0.4, GRD).y, this.gy - 0.5, this.gy + 0.4);
    if (this.aid && T > 0.45 && T < 1.4) { const d = wrapPi(Math.atan2(this.aid.p[0] - P.p[0], this.aid.p[2] - P.p[2]) - this.yaw); if (Math.abs(d) < 2) { this.yaw = wrapPi(this.yaw + clamp(d, -1, 1) * 1.6 * dt); this.measure(); } } // розвертаємось до опори
    if (T >= 0.5 && !this.re) { // дійшли до опори на руки чи сіли: далі плануємо від того місця, де реально опинились
      this.re = true; const rel = (P.p[0] - this.up0[0]) * fw[0] + (P.p[2] - this.up0[2]) * fw[2], sh = clamp(rel - K[1][2], -0.4, 0.4), ql = this.away, sl = (P.p[0] + ql[0] * 0.5 - this.up0[0]) * lf[0] + (P.p[2] + ql[1] * 0.5 - this.up0[2]) * lf[2]; this.up0[0] += fw[0] * sh + lf[0] * sl; this.up0[2] += fw[2] * sh + lf[2] * sl; this.uf = this.feet.map(f => { const q = this.sole(f).slice(); q[1] = Gh(q[0], q[2]); return q; });
    }
    // --- плани стоп: дуга від попередньої точки до наступної
    for (const ft of this.feet) {
      const lead = ft.i === this.lead, kf = lead ? 5 : 6, za = a[kf], zb = b[kf], side = ft.s * (this.prone && zb < -0.3 ? 0.13 : 0.12), wp = z => { let x, q; for (let n = 0; n < 5; n++) { x = this.up0[0] + fw[0] * z + lf[0] * side; q = this.up0[2] + fw[2] * z + lf[2] * side; if (w.groundAt(x, q, this.gy + 0.4, GRD).y > this.gy - 0.3) break; z *= 0.72; } return V(x, Gh(x, q), q); };
      const p0 = za == null ? V(this.uf[ft.i][0], Math.max(this.gy - 0.4, this.uf[ft.i][1]), this.uf[ft.i][2]) : this.uStart && T < this.uStart + 0.2 ? mix3(this.uf[ft.i], wp(za), smooth(this.uStart, this.uStart + 0.2, T)) : i === 1 && this.re ? this.uf[ft.i].slice() : wp(za), stay = i === 1 && this.re && !(this.prone && lead), p1 = stay ? p0 : wp(zb), p = mix3(p0, p1, s), mv = len(sub(p1, p0));  p[1] += Math.sin(Math.PI * s) * (this.prone && T < 0.5 ? 0.2 : Math.min(this.prone ? 0.16 : 0.12, mv * 0.3)); p[1] = Math.max(p[1], Gh(p[0], p[2]));
      set3(ft.pos, p); ft.moving = mv > 0.1 && s < 0.9; if (this.prone && lead && i === 1 && this.re) { const S = this.sole(ft); if (ft.set || (s > 0.5 && ft.b.tipT < 0.02 && (S[0] - P.p[0]) * fw[0] + (S[2] - P.p[2]) * fw[2] > 0.06)) { ft.set = ft.set || S.slice(); set3(ft.pos, ft.set); ft.moving = false; } } ft.yaw = this.yaw + ft.s * 0.1; ft.swing = true; set3(ft.plant, ft.pos); ft.gb = w.ground;
    }
    // --- точки опори: що торкається, тим і штовхаємось
    this.supBegin(); let hands = 0, knees = 0, tips = 0, hx = 0, hz = 0, lx = 0, lz = 0, ln = 0; const q0 = 0.75 * str, handing = !this.fromKnees && (L(7) > 0.25 || (this.prone && this.al < 0.9));
    for (let k = 0; k < 2; k++) {
      const F = this.b[FARM + k * 2], H = this.hand(k); if (handing && F.touch < 0.05 && this.armOff[k] < 0.3) { hands++; hx += H[0]; hz += H[2]; this.supAdd(F, H, 420 * q0 + 60, 0.7, C, H, 30 + k); }
      const f = this.feet[k], sh = f.b, kn = this.tip(sh, KNEE_Y), lk = 1 - 0.6 * this.legWeak[k], low = kn[1] - Gh(kn[0], kn[2]) < 0.13; if (sh.touch < 0.05 && low && !f.moving) { knees++; ln++; lx += kn[0]; lz += kn[2]; this.supAdd(this.b[THIGH + k * 2], kn, 900 * str * lk, 0.7, P, kn, 32 + k); }
      if (sh.tipT < 0.05 && !f.moving) { tips++; if (!low) { const t = this.tip(sh, TIP); ln++; lx += t[0]; lz += t[2]; } this.supLeg(f, 1500 * str * lk); }
    }
    let seat = false; for (const b of this.b) if (b.touch < 0.05) seat = true; const stage = T < 0.5 ? 0 : T < 0.95 ? 1 : T < 1.4 ? 2 : 3;
    // куди вести центр мас: між руками й ногами, потім — повністю над ноги
    let gx = this.com[0], gz = this.com[2]; if (ln && (T > 0.45 || !this.prone)) { lx /= ln; lz /= ln; const Lf = this.feet[this.lead], lead = !Lf.moving && T > 0.8 && Lf.b.tipT < 0.05 ? 1 : 0, al = this.al = this.prone ? clamp((this.al || 0) + (lead ? 1.3 : -2.2) * dt, 0.45, 1) : smooth(0.5, 0.95, T), ox = hands ? hx / hands : this.com[0], oz = hands ? hz / hands : this.com[2]; if (this.prone) { const q = smooth(0.45, 0.9, al), S0 = lead ? this.sole(Lf) : null; if (S0) { lx = lerp(lx, S0[0] - fw[0] * 0.03, q); lz = lerp(lz, S0[2] - fw[2] * 0.03, q); } gx = lerp(ox, lx, al); gz = lerp(oz, lz, al); } else { gx = lerp(P.p[0], lx, al); gz = lerp(P.p[2], lz, al); } }
    this.dbg = [hands, knees, tips, hx / (hands || 1), hz / (hands || 1), lx, lz, gx, gz]; const gs = ln && T > 0.45 ? Gh(lx, lz) : Gh(P.p[0], P.p[2]); this.gys = this.st <= dt ? gs : lerp(this.gys, gs, damp(8, dt)); const ty = this.gys + L(1), ey = ty - P.p[1], cx = gx - this.com[0], cz = gz - this.com[2], off = hyp(cx, cz);
    // фаза чекає на опору; якщо не дочекалась — спроба не вдалась
    const push = smooth(0.15, 0.6, this.gateT); // застряг у фазі — тисне сильніше й погоджується на гіршу опору
    const ok = stage === 0 ? (hands || seat) : stage === 1 ? (this.prone ? knees + tips > 0 && (hands || this.fromKnees || T > 0.7 || this.gateT > 0.25) : tips > 0) : tips > 0 && ey < 0.2 + 0.15 * push && off < 0.16 + 0.18 * push;
    if (this.st <= dt) this.upW = 0; let over = false; if (FELL.on && T > 0.25 && T < 1 && (this.upW || 0) < 1.8) for (const o of w.humans) if (o !== this && o.state === 'stand' && !o.off && Math.abs(o.gy - this.gy) < 0.6 && hyp(o.com[0] - this.com[0], o.com[2] - this.com[2]) < FELL.near - 0.25) { over = true; this.upW = (this.upW || 0) + dt; break; } if (over) this.gateT = Math.max(0, this.gateT - dt); this.u += dt * (over ? 0.03 : 1) * (this.opt.spry || 1.05) * (1 + 1.1 * this.ez) * (ok ? 1 : 0.12) * lerp(0.75, 1.1, str) * (stage === 0 && this.rollOver ? 0.75 : 1); this.gateT = ok ? Math.max(0, this.gateT - dt) : this.gateT + dt;
    const q1 = qmul(qY(this.yaw), qX(L(3))), q2 = qmul(qY(this.yaw), qX(L(4))), t0 = this.uStart ? smooth(this.uStart, this.uStart + 0.25, T) : T < 0.5 ? s : 1, qa = t0 < 1 ? qnlerp(this.uq0, q1, t0) : q1, qb = t0 < 1 ? qnlerp(this.uqc, q2, t0) : q2;
    const ha = this.mass * 9.81 * smooth(0.12, 0.45, L(1)), vk = Math.min(4.5, 0.62 / Math.max(off, 1e-3)), f = V((cx * vk - this.vel[0]) * 11, 0, (cz * vk - this.vel[2]) * 11), fl = len(f), hm = (stage ? 5.5 : 2.2) * (1 + this.ez); const Fd = mul(f, m * str * ease * (fl > hm ? hm / fl : 1)); Fd[1] = clamp(ha + (clamp(ey * 6, -0.8, 0.95 + 0.9 * this.ez) - this.vel[1]) * 16 * m, ha * 0.2, 16 * m) * str * ease;
    const Tq = this.trunkMoment(qa, qb, 60, 11), tql = len(Tq), Td = mul(Tq, ease * Math.min(1, 220 / Math.max(tql, 1))), help = ASSIST * TUNE.assist * (1 + 1.4 * this.ez) * str * ease * (stage === 0 ? 2.1 : 1.6) * (1 + 0.35 * clamp(this.tries - 1, 0, 4) + 0.6 * push);
    if (this.sn) { this.supSolve(Fd, Td, help, 2.5); this.supApply(); } else this.grf = Z3();
    this.rootSet(this.root, qa, 900, 80, help * 0.55); this.rootSet(this.rootC, qb, 700, 65, help * 0.45);
    const rel = qlog(qmul(qconj(qa), qb)), hs = qmul(qY(rel[1] / 2), qmul(qZ(rel[2] / 2), qX(clamp(rel[0] / 2, -0.4, 0.45)))); this.set(J_SP1, hs, 0.8); this.set(J_SP2, hs, 0.8);
    this.head(dt, 1);
    this.legs(dt, true); for (const ft of this.feet) if (ft.moving) { const t = this.tip(ft.b, TIP), e = sub(this.ankle(ft.pos), t), av = ft.b.velAt(t); let q = V(e[0] * 700 - (av[0] - this.vel[0]) * 14, e[1] * 700 - (av[1] - this.vel[1]) * 14, e[2] * 700 - (av[2] - this.vel[2]) * 14); const l = len(q), mx = 120 * str; if (l > mx) q = mul(q, mx / l); this.inner(ft.b, t, P, q); }
    // руки: упор у землю, у коліно або в те, що поруч
    if (this.aid && T > 0.5 && !hands) { this.aidT = (this.aidT || 0) + dt; if (this.aidT > 0.5) { this.aid = null; this.aidT = 0; } } else this.aidT = 0; // не дотягнувся — встає без опори
    const hw = L(7), used = this.aid && T > 0.35 && T < 1.75;
    for (let k = 0; k < 2; k++) {
      const sd = k ? -1 : 1, off = k * 2; this.set(J_SHO + off, qmul(qZ(sd * 0.25), qX(-0.2)), 0.7); this.set(J_ELB + off, qX(-0.5), 0.7);
      const sh = add(C.p, qrot(C.q, V(sd * SHO_X, 0.09, 0))); let tg, wt = this.prone && !this.fromKnees && this.al < 0.9 ? Math.max(hw, 0.9) : clamp(hw, 0, 1);
      if (used && (k === this.lead || T > 0.8) && len(sub(this.aid.p, sh)) < 0.95) { tg = add(this.aid.p, V(lf[0] * sd * 0.12, 0.02, lf[2] * sd * 0.12)); wt = smooth(0.35, 0.5, T) * smooth(1.75, 1.45, T); } else if (this.prone) { tg = V(sh[0] + fw[0] * 0.08 + lf[0] * sd * 0.06, 0, sh[2] + fw[2] * 0.08 + lf[2] * sd * 0.06); if (this.al > 0.85 && k === this.lead) { const kn = this.b[THIGH + this.lead * 2]; tg = add(kn.p, qrot(kn.q, V(0, -0.18, 0.08))); wt = smooth(1.75, 1.3, T); } } else tg = V(sh[0] - fw[0] * (T < 0.9 ? 0.22 : -0.05) + lf[0] * sd * 0.16, 0, sh[2] - fw[2] * (T < 0.9 ? 0.22 : -0.05) + lf[2] * sd * 0.16);
      if (!tg[1]) tg[1] = Gh(tg[0], tg[2]) + 0.03;
      const ph_ = this.palm[k]; if (!used && handing && (this.prone ? this.al < 0.9 : T < K[2][0]) && this.b[FARM + k * 2].touch < 0.05) { if (!ph_.on) { set3(ph_.p, this.hand(k)); ph_.on = true; } if (len(sub(ph_.p, sh)) < 0.72) tg = ph_.p; else ph_.on = false; } else ph_.on = false;
      if (wt > 0.01) this.armTo(k, tg, wt, 1.3, this.prone ? undefined : norm(add(mul(qrot(C.q, V(0, 0, 1)), -1), mul(lf, sd * 0.3))));
    }
    this.tone = lerp(0.4, 1, ease * str); this.flush(dt, this.tone);
    this.sub = used && hands ? 'спирається й встає' : this.rollOver && T < 0.45 ? 'перекочується' : this.prone ? (T < 0.5 || (T < 0.6 && !this.fromKnees) ? 'впирається руками' : T < 1.3 ? 'стає на коліно' : 'випрямляється') : (T < 0.5 ? 'сідає' : T < 1.3 ? 'підтягує ноги' : 'випрямляється');
    const dev = len(qlog(qmul(qb, qconj(C.q)))); this.fail = off > 0.5 || ey > 0.42 ? this.fail + dt : Math.max(0, this.fail - dt);
    if (T > 0.6 && dev > (this.prone ? 1.1 : 1.9)) this.fail += dt * 4; if (this.calm < 0.12 || this.stun > 0 || this.fail > 0.5 || this.gateT > 1.1) { this.whyUp = [this.calm < 0.12 ? 'calm' : this.stun > 0 ? 'stun' : this.gateT > 1.1 ? 'gate' : off > 0.5 ? 'off' : ey > 0.42 ? 'ey' : 'dev', 'T' + T.toFixed(2), this.prone ? 'P' : 'S', 'off' + off.toFixed(2), 'ey' + ey.toFixed(2), 'dev' + dev.toFixed(1), 'h' + hands, 'k' + knees, 't' + tips, 'gy' + (this.gy - this.w.groundAt(P.p[0], P.p[2], P.p[1] + 0.1, GRD).y).toFixed(2)].join(' '); this.tired = Math.min(1.2, (this.tired || 0) + 0.35 * Math.random()); this.go('fall', 'не втримався'); return; } // спроба не вдалась: перепочинок і ще раз
    if (this.pain > 0.7 && !this.slip && T > 0.8 && Math.random() < dt * 0.5) { this.slip = true; this.calm = 0.3; this.go('fall', 'не втримався'); return; } // знесилений: підламуються руки
    // далі рівновагу тримає стійка: вона розгинає тіло й робить крок, якщо хитнуло
    const ph = P.p[1] - this.gys, ld = this.sole(this.feet[this.lead]), dl = hyp(this.com[0] - ld[0], this.com[2] - ld[2]);
    if (tips && (this.prone ? T > 0.8 && !this.feet[this.lead].moving && this.feet[this.lead].b.tipT < 0.05 && ph > 0.42 && dl < (T > 0.95 ? 0.46 : 0.3) && this.upC[1] > -0.35 : this.upC[1] > 0.4 && (ph > 0.56 && off < 0.3 && T > 1.05 || ph > 0.46 && T > 0.9 && off > 0.1 && off < 0.4))) this.stood(); else if (this.st > 6) this.go('fall', 'падіння');
  },
  stood() {
    const P = this.b[PELVIS]; this.go('stand', 'стоїть'); this.calm = Math.max(this.calm, 0.7); this.edge = this.ovh = 0; this.tired = 0; this.tries = 0; this.stuckN = 0; this.slip = false; this.stagD = 0; this.over = 0; this.rise = clamp(P.p[1] - this.gy, 0.4, 0.95); this.rt = 0; this.rq = [P.q.slice(), this.b[CHEST].q.slice()]; this.vp && set3(this.vp, this.vel); this.noSup = 0; this.airT = 0; this.bad = 0; this.crouch = 0; this.tone = 1; this.vt[0] = this.vt[1] = 0; this.lean[0] = this.lean[1] = 0;
    const g = this.w.groundAt(P.p[0], P.p[2], P.p[1], GRD); this.gy = g.y;
    for (const f of this.feet) { const s = this.sole(f); f.swing = false; f.since = 0; set3(f.plant, s); f.plant[1] = g.y; set3(f.pos, f.plant); f.yaw = this.yaw; }
  },
});
