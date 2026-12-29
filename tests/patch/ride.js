// ============================================================================
//  ЇЗДА: людина на транспорті лишається повним регдолом. Таз тримає на сидінні сила, у якої є межа: сильний удар чи
//  падіння вириває з сидіння — і далі летить уже звичайне тіло зі своєю швидкістю. Сідає й виходить тим самим якорем,
//  що їде дугою від місця, де стоїть, до сидіння; руки беруться за кермо, ноги — за педалі, деку чи землю.
// ============================================================================
// усе в метрах від землі, у системі машини: pq, cq — нахил таза й грудей; bar — кермо (авто: центр і радіус; інші: кисть); ft — стопи
// T — за скільки сідає; me — у скільки разів міцніше тримається гравець; kp — мотори таза й грудей [жорсткість, демпфер, межа]; jmp — крізь що проходить таз
const SEATS = {
  car: { pq: -0.26, cq: -0.10, T: 0.62, off: 0.55, me: 1.35, bar: [0.34, 0.93, 0.23, 0.17], ft: [[0.47, 0.43, 0.56], [0.23, 0.43, 0.60]], kp: [[900, 70, 320], [520, 46, 210]], hf: 170, mid: [0.84, 0.92, -0.10], bail: 4.2 },
  bike: { pq: 0.34, cq: 0.58, T: 0.50, off: 0.45, me: 1.6, bar: [0.27, 1.02, 0.36], bb: [0.10, 0.30, 0.02, 0.165], kp: [[900, 70, 300], [620, 52, 230]], hf: 300, mid: [0.34, 1.12, -0.22], bail: 3.4 },
  kick: { pq: 0.10, cq: 0.22, T: 0.42, off: 0.36, me: 1.6, bar: [0.21, 1.07, 0.34], ft: [[0.012, 0.135, 0.14], [-0.012, 0.135, -0.17]], kp: [[900, 70, 300], [560, 48, 220]], hf: 280, mid: [0.34, 1.05, -0.06], bail: 3.0 },
  jet: { pq: 0.16, cq: 0.36, T: 0.55, off: 0.5, me: 1.8, bar: [0.30, 1.07, 0.36], ft: [[0.32, 0.47, 0.04], [-0.32, 0.47, 0.04]], kp: [[900, 70, 320], [620, 52, 230]], hf: 420, mid: [0.62, 1.25, -0.45], bail: 0 },
  heli: { pq: -0.16, cq: -0.02, T: 0.70, off: 0.55, me: 1.6, bar: [0.34, 1.04, 0.70], ft: [[0.46, 0.66, 0.98], [0.23, 0.66, 1.00]], kp: [[900, 70, 320], [620, 52, 230]], hf: 260, mid: [1.05, 1.35, 0.30], bail: 3 },
};
Object.assign(Veh.prototype, {
  hold(i, out = Z3()) { // де зараз кисть: у системі машини
    const K = SEATS[this.kind], B = K.bar, s = i ? -1 : 1, y = this.T.y; if (this.kind === 'car') { const a = 0.35 - s * clamp(this.steer * 2.1, -1.15, 1.15), c = Math.cos(a) * B[3], u = Math.sin(a) * B[3]; out[0] = B[0] + s * c; out[1] = B[1] - y + u * 0.92; out[2] = B[2] + u * 0.38; return out; }
    if (this.kind === 'heli') { const p = this.door[0], u = this.door[1]; if (i) { out[0] = 0.31 + this.steer * 0.13; out[1] = B[1] - y - 0.01 * Math.abs(p); out[2] = B[2] + 0.07 * p; } else { out[0] = 0.635; out[1] = 0.80 + 0.07 * u - y; out[2] = 0.44; } return out; } // права — на ручці нахилу, ліва — на важелі підйому
    const st = this.steer, z0 = this.kind === 'bike' ? 0.43 : this.kind === 'jet' ? 0.50 : 0.44, cs = Math.cos(st), sn = Math.sin(st), z = B[2] - z0; out[0] = s * B[0] * cs + z * sn; out[1] = B[1] - y; out[2] = z0 + z * cs - s * B[0] * sn; return out;
  },
  pedal(i, out = Z3()) { // де зараз кінець ноги
    const K = SEATS[this.kind], y = this.T.y; if (this.kind === 'bike') { const a = this.crank + i * Math.PI, B = K.bb; out[0] = (i ? -1 : 1) * B[0]; out[1] = B[1] + Math.cos(a) * B[3] + TIP - y; out[2] = B[2] + Math.sin(a) * B[3]; return out; } set3(out, K.ft[i]); out[1] += TIP - y; return out;
  },
  taken() { return this.rider !== null || this.claim !== null; },
  flat() { const Z = this.Z, l = hyp(Z[0], Z[2]) || 1; this.H[0] = Z[2] / l; this.H[2] = -Z[0] / l; return this.H; }, // ліворуч від машини по землі, хоч би як вона лежала
  side(p) { const d = sub(p, this.b.p), H = this.flat(); return d[0] * H[0] + d[2] * H[2] >= 0 ? 1 : -1; },
  spot(s, out = Z3()) { // де стояти, щоб сісти: ноги на землі
    const T = this.T, H = this.flat(), z = T.seat[2]; out[0] = this.b.p[0] + H[0] * s * T.out - H[2] * z; out[2] = this.b.p[2] + H[2] * s * T.out + H[0] * z; out[1] = this.w.groundAt(out[0], out[2], this.b.p[1] + 0.35, GRC).y; return out;
  },
  roomAt(s, h) { // чи є куди вийти з цього боку
    const g = this.spot(s, Z3()), y = this.b.p[1] - this.T.y, c = this.b.p; if (Math.abs(g[1] - y) > 0.9) return 9; const o = [c[0], y + 0.85, c[2]], d = [g[0] - c[0], 0, g[2] - c[2]], l = hyp(d[0], d[2]) || 1, r = this.w.ray(o, [d[0] / l, 0, d[2] / l], l + 0.25, { skip: h, skip2: this.rider, skipB: this.b }); return r ? 1 + l + 0.25 - r.t : 0;
  },
  // ---- дверцята: де стати, щоб їх відчинити, і де зараз на них ручка (d — відстань від завіс)
  doorSpot(s, out = Z3()) { const H = this.flat(), x = s * 1.55, z = -0.78; out[0] = this.b.p[0] + H[0] * x - H[2] * z; out[2] = this.b.p[2] + H[2] * x + H[0] * z; out[1] = this.w.groundAt(out[0], out[2], this.b.p[1] + 0.35, GRC).y; return out; },
  doorAt(s, d) { const a = this.door[s > 0 ? 0 : 1] * 1.12, c = Math.cos(a), n = Math.sin(a); return this.at(V(s * (0.785 + n * d + c * 0.05), 0.26, 0.80 - c * d + n * 0.05)).slice(); },
  within(h) { // чи тіло ще всередині кузова
    const I = (p, m) => { const l = qirot(this.b.q, sub(p, this.b.p)); return this.T.fly ? Math.abs(l[0]) < 0.80 + m && Math.abs(l[2] - 0.25) < 1.2 + m && l[1] > -0.6 && l[1] < 0.95 : this.T.two ? hyp(l[0], l[2]) < 0.35 && Math.abs(l[1]) < 0.7 : Math.abs(l[0]) < 0.80 + m && Math.abs(l[2]) < 1.86 + m && l[1] > -0.35 - m && l[1] < 0.96 + m; }; return I(h.b[PELVIS].p, 0.12) || I(h.b[CHEST].p, 0.16) || I(h.b[HEAD].p, 0.10);
  },
});
Object.assign(Human.prototype, {
  freeHands() { const N = this.nm; return !(this.stun > 0 || this.ko > 0 || N.dead || N.zap || N.fire || this.lug || this.lugP || this.lugBy || this.held || this.carry || this.grBy || this.gr || this.mt_ || this.mtBy || this.kdn || this.tmb !== null || this.dv !== null || this.pu || this.off || this.bt && this.bt.busy); },
  // ---- підійти до дверцят чи керма
  boardSea(v) { // на гідроцикл: з причалу — кроком чи стрибком, з води — вилазить через борт
    if (this.rd !== null || this.brd !== null || v.claim !== null || v.rider !== null || this.state !== 'stand' && this.state !== 'swim' || this.stun > 0 || this.nm.dead || this.nm.zap || this.lug || this.carry || this.held) return false; if (this.state === 'stand' && !this.freeHands()) return false; const c = this.com, l = qirot(v.b.q, sub(c, v.b.p)).slice(), d = hyp(Math.max(0, Math.abs(l[0]) - 0.4), Math.max(0, Math.abs(l[2] + 0.2) - 0.8));
    if (d < (this.state === 'swim' ? 1.0 : 0.95)) { const sw = this.state === 'swim'; this.shut = null; this.mount(v, l[0] >= 0 ? 1 : -1); this.rd.T = clamp(0.5 + len(l) * 0.32 + (sw ? 0.35 : 0), 0.6, 1.5); this.rd.sw = 0; return true; }
    if (this.state === 'swim') return false; this.release(); this.shut = null; v.claim = this; this.brd = { v, s: 1, t: 0, k: 'go', o: 0, bt: 0, j: null, take: true, f: null }; return true;
  },
  board(v, take = true) { // у ньому хтось є — спершу витягне
    if (v.T.sea) return this.player ? this.boardSea(v) : false; const j = v.rider; if (v.T.fly) { if (Math.abs(v.b.p[1] - v.T.y - this.gy) > 0.7 || !this.player && !j) return false; if (!this.player) take = false; } if (this.state !== 'stand' || this.rd !== null || this.brd !== null || !this.freeHands() || v.claim !== null || this.calm < 0.3 || j !== null && (j === this || !j.rd || j.rd.ph !== 'on' || hyp(v.b.v[0], v.b.v[2]) > JACK.max)) return false; if (this.kin && this.w.sim) this.w.sim.free(this); if (j && j.kin && this.w.sim) this.w.sim.free(j); let s = !v.T.two && v.Y[1] > 0.6 ? 1 /* до водійських дверцят */ : v.side(this.com); { const a = v.roomAt(s, this); if (a > 0 && v.roomAt(-s, this) < a) { if (j && !v.T.two) return false; s = -s; } }
    this.release(); this.shut = null; v.claim = this; this.brd = { v, s, t: 0, k: 'go', o: 0, bt: 0, j, take, f: null }; return true;
  },
  unboard() { const B = this.brd; if (B === null) return; this.brd = null; if (B.v.claim === this) B.v.claim = null; if (!B.v.rider) for (let i = 0; i < 2; i++) if (B.v.door[i] < 0.35) B.v.dw[i] = 0; /* відчинені так і лишаються */ },
  boardTick(dt, X) { // повертає, куди обличчям; ходу ставить у want
    const B = this.brd, v = B.v, T = v.T, c = this.com; B.t += dt; if (T.sea) { const l = qirot(v.b.q, sub(c, v.b.p)).slice(), x = v.b.p[0] - c[0], z = v.b.p[2] - c[2], d = hyp(x, z) || 1; if (this.state !== 'stand' || B.t > 5 || v.rider) { this.unboard(); return null; } const near = hyp(Math.max(0, Math.abs(l[0]) - 0.4), Math.max(0, Math.abs(l[2] + 0.2) - 0.8)); if (near < 0.95 || B.t > 0.6 && near < 1.7 && hyp(this.vel[0], this.vel[2]) < 0.4) { this.brd = null; v.claim = null; if (!this.boardSea(v)) { const s = l[0] >= 0 ? 1 : -1; this.mount(v, s); this.rd.T = 1; } return null; } const g = this.w.groundAt(c[0] + x / d * 0.55, c[2] + z / d * 0.55, this.gy + 0.3, GRC).y, k = g < this.gy - 0.6 ? 0 : clamp(near * 2.5, 0.6, 3); this.want = [x / d * k, z / d * k]; return [Math.atan2(x, z), 8]; }
    if (B.k !== 'pull' && B.j && B.j !== v.rider) B.j = null; if (this.state !== 'stand' || this.stun > 0 || this.nm.dead || v.rider !== B.j && B.k !== 'pull' || v.claim !== this || B.t > (v.Y[1] < 0.6 || B.fl ? 12 : T.two ? 6 : 9) || !this.freeHands() || hyp(v.b.v[0], v.b.v[2]) > (B.j ? JACK.max : 3)) { this.unboard(); return null; }
    const door = !T.two && v.Y[1] > 0.6, gp = this.bp_ || (this.bp_ = Z3()), g = door && B.k !== 'pull' ? v.doorSpot(B.s, gp) : v.spot(B.s, gp), H = v.flat(), l0 = sub(c, v.b.p), lx = (l0[0] * H[0] + l0[2] * H[2]) * B.s, lz = l0[2] * H[0] - l0[0] * H[2], z0 = T.fly ? 1.7 : T.two ? 0.95 : 2.45; let tx = g[0], tz = g[2]; if (lx < T.out - 0.35 && Math.abs(lz - T.seat[2]) > z0 * 0.5 || lx < 0) { const q = B.zs || (B.zs = lz > 0 ? 1 : -1), z = q * z0, x = B.s * (lx < 0 && lz * q < z0 - 0.45 ? Math.min(lx, -T.out) : T.out); tx = v.b.p[0] + H[0] * x - H[2] * z; tz = v.b.p[2] + H[2] * x + H[0] * z; } // обійти ріг, а не крізь кузов
    const dx = tx - c[0], dz = tz - c[2], d = hyp(dx, dz) || 1e-3, e = hyp(g[0] - c[0], g[2] - c[2]), sp = clamp(d * 3.2, 0.5, e > 2.2 ? 3.4 : 2.2); this.want = d > 0.05 ? [dx / d * sp, dz / d * sp] : Z2(); if (B.j) { this.want[0] += v.b.v[0]; this.want[1] += v.b.v[2]; } this.hurry = 0.3; const k_ = T.two ? 1.2 : 0.35, hp = door && B.k !== 'pull' ? v.doorAt(B.s, 1.4) : null, face = hp ? Math.atan2(hp[0] - c[0], hp[2] - c[2]) : Math.atan2(-H[0] * B.s - H[2] * k_, -H[2] * B.s + H[0] * k_); if (T.two && !T.fly && v.Y[1] < 0.9) { this.passP = v.b; this.passPT = 0.3; } /* лежачий переступає, а не футболить */
    if (B.k === 'pull') { B.o += dt; return this.jackTick(dt, X, g, face); }
    if (B.k === 'go') { if (e < 0.30 || e < 0.75 && (B.bt += dt) > 0.8) { B.k = 'open'; B.o = 0; B.d0 = null; this.onReach && this.onReach(v); } return [e > 0.9 ? Math.atan2(dx, dz) : face, 9]; }
    B.o += dt; if (e > (B.j ? 1.2 : 0.9)) { B.k = 'go'; B.s = v.side(c); B.bt = 0; return [face, 9]; } const up = v.Y[1], i = B.s > 0 ? 0 : 1;
    if (door) { // взявся за ручку, потягнув на себе — і лише тоді всередину
      if (B.d0 === null) B.d0 = v.door[i]; const was = B.d0 > 0.8; v.dw[i] = was ? 1 : Math.max(B.d0, smooth(0.24, 0.66, B.o)); const a = smooth(0, 0.24, B.o) * (1 - smooth(0.45, 0.75, B.o)); X.pit += 0.20 * a; X.dip += 0.05 * a;
      if (v.door[i] > 0.92 && B.o > (was ? 0.12 : 0.72)) { if (B.j) this.jackGo(); else this.mount(v, B.s); } return [face, 6];
    }
    if (B.j && up > 0.6) { if (B.o < 0.05) return [face, 7]; this.jackGo(); return [face, 7]; }
    if (T.two) { if (T.fly && up >= 0.8) { this.mount(v, B.s); return [face, 6]; } X.pit += up < 0.9 ? 0.5 : 0.1; X.dip += up < 0.9 ? 0.25 : 0; if (up < 0.94) { v.lift = 0.3; v.b.wake(); if (B.o > (T.fly ? 6 : 2.5)) this.unboard(); return [face, 6]; } this.mount(v, B.s); return [face, 6]; }
    if (up < 0.5) { X.pit += 0.35; X.dip += 0.2; const b = v.b, Z = v.Z, w = b.w, f = smooth(0, 0.5, B.o) * T.I[2] * 10 * (up < -0.75 ? B.s : dot(cross(v.Y, UP), Z) >= 0 ? 1 : -1); b.wake(); B.fl = 1; if (Math.abs(dot(w, Z)) < 2.6) { b.t[0] += Z[0] * f; b.t[1] += Z[1] * f; b.t[2] += Z[2] * f; b.f[1] += b.m * 6; } if (B.o > 5) this.unboard(); return [face, 6]; } // удвох із плечем ставить на колеса
    v.dw[i] = 1; if (up > 0.6 && v.door[i] > 0.5) this.mount(v, B.s); return [face, 6]; // перекинуте й ледь на колесах
  },
  boardArm(used) { // рука на ручці дверцят або на кермі
    const B = this.brd, v = B.v; if (B.k === 'pull') { this.jackArms(used); return; } if (B.k !== 'open') return; if (v.T.two) { const g = v.at(v.hold(B.s > 0 ? 1 : 0)).slice(), k = v.at(v.hold(B.s > 0 ? 0 : 1)).slice(); this.armTo(0, B.s > 0 ? k : g, 0.9, 1.2); this.armTo(1, B.s > 0 ? g : k, 0.9, 1.2); used[0] = used[1] = 1; return; }
    if (v.Y[1] <= 0.6) return; const i = B.s > 0 ? 1 : 0, k = smooth(0, 0.24, B.o) * (1 - smooth(0.52, 0.78, B.o)); if (k > 0.02) { this.armTo(i, v.doorAt(B.s, 1.42), 0.97 * k, 1.3); used[i] = 1; }
  },
  // ---- вийшов із авто: озирнувся й захряснув дверцята
  shutTick() { const S = this.shut, v = S.v, c = this.com; if (hyp(this.want[0], this.want[1]) > 0.2) return null; const p = v.doorAt(S.s, 1.45); return [Math.atan2(p[0] - c[0], p[2] - c[2]), 6]; },
  shutArm(dt, used) {
    const S = this.shut, v = S.v, i = S.s > 0 ? 0 : 1, c = this.com; S.t += dt; const p = v.doorAt(S.s, 1.45);
    if (this.state !== 'stand' || v.rider || v.claim || S.t > 0.7 || S.t < 0.3 && (hyp(p[0] - c[0], p[2] - c[2]) > 1.35 || !this.freeHands())) { this.shut = null; return; }
    const k = smooth(0, 0.24, S.t) * (1 - smooth(0.44, 0.68, S.t)); if (S.t > 0.28) v.dw[i] = 0; if (k > 0.02) { this.armTo(i, p, 0.95 * k, 1.3); used[i] = 1; }
  },
  // ---- сісти: далі таз веде якір
  mount(v, s) {
    this.brd = null; if (this.kin && this.w.sim) this.w.sim.free(this); const w = this.w, b = v.b, P = this.b[PELVIS]; this.release(); this.unhang(); this.pu = this.act = null; this.grab = false; b.wake(); v.claim = null; v.rider = this; v.axes();
    const L = p => qirot(b.q, sub(p, b.p)).slice(), la = L(P.p), [j, c] = this.saddle(v, la); this.go('ride', 'сідає');
    this.rd = { v, s, ph: 'in', t: 0, u: 0, j, c, h: [null, null], from: la, to: null, p: la.slice(), q0: qmul(qconj(b.q), P.q).slice(), qc: qmul(qconj(b.q), this.b[CHEST].q).slice(), q1: null, f: [L(this.tip(this.b[SHIN], TIP)), L(this.tip(this.b[SHIN + 2], TIP))], fn: null, off: 0, bad: 0, limp: false, bst: 0, gf: 0, cr: 0, spd: 0, dc: v.T.two ? null : 0, wb: 0, wp: 0 };
    for (const f of this.feet) { f.swing = true; f.gb = w.ground; } this.onMount && this.onMount(v, 1); return true;
  },
  unride() { // відпустити все; швидкість лишається своя
    const R = this.rd; if (R === null) return; if (this.kin && this.kin.v) this.toBody(); this.rd = null; const w = this.w, v = R.v; if (v.gh) v.solid(); for (const j of [R.j, R.c, R.h[0], R.h[1]]) if (j) w.removeJoint(j); if (v.rider === this) v.rider = null; v.th = v.wish = v.hb = 0; this.passP = v.b; this.passPT = 0.45; this.hq = null; this.release(); this.auto[0] = this.auto[1] = 1.2; /* не хапатися за те, з чого щойно випав */
  },
  // ---- вийти: стоячи — кроком, на ходу — стрибком із перекатом
  alight() {
    const R = this.rd; if (R === null || R.ph !== 'on') return false; const v = R.v, T = v.T, K = SEATS[v.kind], sp = hyp(v.b.v[0], v.b.v[2]); let s = R.s; { const a = v.roomAt(s, this), b = v.roomAt(-s, this); if (b < a) s = -s; else if (a > 0 && a === b) s = v.kind === 'car' ? 1 : R.s; }
    if (T.sea) { // біля причалу чи на мілині — кроком на тверде, інакше просто зістрибує у воду
      for (const q of [R.s, -R.s]) { const g = v.spot(q, Z3()), W = waterAt(g[0], g[2]); if (sp < 2.2 && g[1] > W - 0.55 && Math.abs(g[1] - (v.b.p[1] - T.y)) < 1.1 && v.roomAt(q, this) === 0) { R.s = q; this.sub = 'виходить'; this.stepOut(R, g); return true; } } const k = R.s * (1.6 + 0.12 * sp), X = v.X; this.unride(); this.passPT = 0.8; for (const b of this.b) { b.v[0] += X[0] * k; b.v[1] += 1.6; b.v[2] += X[2] * k; } this.go('fall', 'у воду'); this.why = 'bail'; this.calm = Math.max(this.calm, 0.8); this.onMount && this.onMount(v, 2); return true; }
    R.s = s; if (sp > K.bail || v.air > 0.12) { this.bail(s); return true; } const g = v.spot(s, Z3()); if (v.Y[1] < 0.6) { this.unride(); this.go('fall', 'вивалюється'); return true; }
    this.sub = 'виходить'; if (!T.two) { R.ph = 'unlatch'; R.t = 0; R.dc = null; return true; } this.stepOut(R, g); return true; // з авто спершу відчинити дверцята
  },
  stepOut(R, g) { const v = R.v; R.ph = 'out'; R.t = R.u = 0; R.from = R.p.slice(); R.q0 = qmul(qconj(v.b.q), this.b[PELVIS].q).slice(); R.qc = qmul(qconj(v.b.q), this.b[CHEST].q).slice(); R.g = g.slice(); R.f = [0, 1].map(i => qirot(v.b.q, sub(this.tip(this.b[SHIN + i * 2], TIP), v.b.p)).slice()); for (let i = 0; i < 2; i++) this.letGo(i); this.onMount && this.onMount(v, 0); },
  bail(s) { const R = this.rd, v = R.v, X = v.X, two = v.T.two, k = s * (two ? 1.5 : 3.0), y = two ? 1.5 : 1.0, dw = s > 0 ? 0 : 1; if (!two) { v.dw[dw] = 1; v.door[dw] = 1; } this.unride(); this.passPT = 0.9; for (const b of this.b) { b.v[0] += X[0] * k; b.v[1] += y; b.v[2] += X[2] * k; } this.launched && this.launched(); this.go('fall', 'вистрибує'); this.why = 'bail'; this.calm = Math.max(this.calm, 0.7); this.bailT = this.w.time; this.onMount && this.onMount(v, 2); },
  bailRoll() { // після стрибка на ходу: щойно досяг землі — перекат через плече туди, куди несе; надто швидко — уже не перекотишся, а покотишся
    const v = this.vel, s = hyp(v[0], v[2]), c = this.com, g = this.w.groundAt(c[0], c[2], c[1], GRD).y, h = c[1] - g; if (this.w.time - this.bailT > 1.4) { this.bailT = -9; return; } if (s < 1.8) { if (h < 0.9) this.bailT = -9; return; } if (v[1] > 0.4) return; if (h > 0.66 + Math.max(0, -v[1]) * 0.05) { if (s < 5.2 || h > 1.15) return; let low = 9; for (const f of this.feet) low = Math.min(low, this.sole(f)[1] - g); if (low > 0.05) return; } /* зістрибнув на ноги: повільно — пробіжить, швидко — покотиться */ if (s > 10.5) { this.bailT = -9; this.harm((s - 9) * 0.035, 'груди', 1.2); this.calm = 0.15; return; }
    const P = this.passP, t = this.passPT; this.calm = Math.max(this.calm, 0.7); this.gy = g; if (!this.rollTo(v[0], v[2], 2)) return; this.bailT = -9; this.tumbleGo(); this.passP = P; this.passPT = t; if (s > 6.5) this.harm((s - 6.5) * 0.012, 'груди', 1);
  },
  thrown(why) { const v = this.rd.v; this.unride(); this.passPT = 0.6; this.calm = Math.min(this.calm, 0.12); this.go('fall', 'вилітає'); this.why = why; this.onMount && this.onMount(v, 3); },
  stillIn(dt) { // ще всередині кузова, з якого вистрибнув чи якого витягли: виштовхує надвір, а не заклинює
    const b = this.passP, v = b && b.veh; if (!v || !v.within(this)) return false; const s = v.side(this.com), k = 7 * dt; if (!v.T.two && (this.passPT < -0.15)) for (const q of this.b) { q.v[0] += v.X[0] * s * k; q.v[2] += v.X[2] * s * k; } return this.passPT > -4;
  },
  letGo(i) { const R = this.rd, j = R && R.h[i]; if (j) { this.w.removeJoint(j); R.h[i] = null; } },
  // ---- тік їзди
  riding(dt) {
    const R = this.rd; if (R === null) { this.go('fall', 'падіння'); this.fall(dt); return; } const v = R.v, T = v.T, K = SEATS[v.kind], b = v.b, P = this.b[PELVIS], C = this.b[CHEST], N = this.nm, car = !T.two, J = R.j; R.t += dt; v.axes(); const X = v.X, Y = v.Y, Z = v.Z;
    this.yaw = v.yaw; this.gy = b.p[1] - T.y; this.vt[0] = b.v[0]; this.vt[1] = b.v[2]; this.airT = this.noSup = 0; this.unstable = 0; for (const f of this.feet) f.swing = true;
    const lost = N.dead || this.ko > 0 || this.stun > 0.3 || !!N.zap; R.bad = lost ? R.bad + dt : 0; R.limp = lost && R.bad > 0.1; if (R.limp && R.ph !== 'pull' && (T.two || R.ph !== 'on')) { this.thrown('limp'); this.fall(dt); return; } if (this.wet && P.p[1] < waterAt(P.p[0], P.p[2]) - 0.1 && (R.ph !== 'in' && R.t > 0.8 || R.t > 2.5) && !(T.sea && v.Y[1] > 0.3 && v.b.p[1] > waterAt(b.p[0], b.p[2]) - 0.9)) { this.unride(); this.passPT = 1.5; this.go('fall', 'випливає'); this.fall(dt); return; }
    // --- де має бути таз
    let u = 1, w = 1, seat = this.sp_ || (this.sp_ = Z3()); set3(seat, T.seat); const y0 = T.y; if (R.ph === 'on' || R.ph === 'unlatch') this.rideOn(dt, R, v, K, seat);
    else if (R.ph === 'pull') { w = 1 - this.pulled(dt, R, v, K, seat); u = R.u; } else if (R.ph === 'in') { u = R.u = Math.min(1, R.t / (R.T || K.T * (car && R.s < 0 ? 1.35 : 1))); const e = u * u * (3 - 2 * u), a = (1 - e) * (1 - e), c = 2 * e * (1 - e), d = e * e, M = K.mid; seat[0] = R.from[0] * a + R.s * M[0] * c + T.seat[0] * d; seat[1] = R.from[1] * a + (M[1] - y0) * c + T.seat[1] * d; seat[2] = R.from[2] * a + M[2] * c + T.seat[2] * d; w = e; }
    else { u = R.u = Math.min(1, R.t / K.off); const g = qirot(b.q, sub(V(R.g[0], R.g[1] + 0.95, R.g[2]), b.p)).slice(), e = u * u * (3 - 2 * u), a = (1 - e) * (1 - e), c = 2 * e * (1 - e), d = e * e, M = K.mid; seat[0] = R.from[0] * a + R.s * M[0] * c + g[0] * d; seat[1] = R.from[1] * a + (M[1] - y0) * c + g[1] * d; seat[2] = R.from[2] * a + M[2] * c + g[2] * d; w = 1 - e; }
    set3(R.p, seat); set3(J.la, seat);
    // --- дверцята: зсередини зачинити за собою, перед виходом — штовхнути
    let lean = 0; if (car) { const i = R.s > 0 ? 0 : 1;
      if (R.ph === 'unlatch') { v.dw[i] = smooth(0.18, 0.46, R.t); lean = smooth(0, 0.2, R.t) * (1 - 0.5 * smooth(0.45, 0.6, R.t)); if (R.t > 0.5 && v.door[i] > 0.85) { this.stepOut(R, v.doorSpot(R.s)); u = 0; } }
      else if (R.ph === 'on' && R.dc !== null) { if (R.dc === 0 && v.door[i] < 0.05) R.dc = null; else { R.dc += dt; const t = R.dc; if (Math.abs(v.v) > 2.5 || R.limp || t > 0.8) { v.dw[0] = v.dw[1] = 0; R.dc = null; } else { v.dw[i] = 1 - smooth(0.32, 0.68, t); lean = smooth(0, 0.3, t) * (1 - smooth(0.5, 0.78, t)); } } }
    }
    // --- чи втримався: угору й убік — сила сидіння, донизу — саме сидіння
    const at = v.at(V(seat[0], seat[1], seat[2])).slice(), e = sub(P.p, at).slice(), ey = dot(e, Y), eh = hyp(dot(e, X), dot(e, Z)), rv = sub(P.v, b.velAt(at)), dn = -dot(rv, Y); R.off = hyp(eh, Math.max(0, ey)); R.dn = dn;
    J.fmax = T.F * (this.player ? K.me : 1) * (R.limp ? 0.55 : 1) * (1 + 3 * smooth(0, 0.5, Math.max(dn, -ey * 8)) * clamp(1.5 * Math.max(dn, 0.3) / (len(rv) + 0.3) - 0.4, 0, 1)) * (R.ph === 'on' ? 1 : 1.3); if (R.ph === 'on' && R.t > 0.12 && (R.off > T.let * (T.sea && v.air > 0.05 ? 1.5 : 1) || T.two && v.fallen && (R.fall = (R.fall || 0) + dt) > 0.04)) { this.thrown(v.fallen ? 'fallen' : 'crash'); this.fall(dt); return; } if (!v.fallen) R.fall = 0;
    // --- корпус
    const lx = R.lx = (R.lx || 0) + (clamp(-v.yr * v.v * 0.035, -0.22, 0.22) - (R.lx || 0)) * damp(6, dt), pq = this.rq_ || (this.rq_ = Z4()), cq = this.rc_ || (this.rc_ = Z4()), sw = R.sw || 0, cr = R.cr; set4(pq, qmul(qZ(sw), qX(K.pq + cr * 0.35))); set4(cq, qmul(qmul(qZ(car ? -lx * 0.5 : sw * 0.4), qY(v.steer * (car ? 0.15 : 0.45))), qX(K.cq + cr * 0.5 + (R.limp ? 0.55 : 0))));
    if (lean > 0) { set4(cq, qmul(qZ(-R.s * 0.34 * lean), qmul(qY(R.s * 0.3 * lean), cq))); set4(pq, qmul(qZ(-R.s * 0.10 * lean), pq)); } if (w < 1) { const o = R.q0, z = R.ph === 'in' ? w : 1 - w; if (R.ph === 'pull') { const s = R.s, a = smooth(0, 0.6, z), l = qmul(qZ(-s * 0.75 * a * (1 - 0.35 * z)), qmul(qY(s * 1.25 * z), qX(0.75 * z))); set4(cq, qnlerp(R.qc, l, smooth(0, 0.45, z))); set4(pq, qnlerp(o, qmul(qZ(-s * 0.35 * z), qmul(qY(s * 1.1 * z), qX(0.25 * z))), z)); } else if (R.ph === 'in') { const lean = car ? qmul(qnlerp(R.qc, cq, z), qX(0.55 * Math.sin(Math.PI * Math.min(1, z * 1.15)))) : qnlerp(R.qc, cq, z); set4(cq, lean); set4(pq, qnlerp(o, pq, z)); } else { const yf = qY(R.s * (car ? 0.9 : 0.15)), lean = car ? qX(0.5 * Math.sin(Math.PI * z)) : qX(0.12 * Math.sin(Math.PI * z)); set4(cq, qmul(qnlerp(R.qc, yf, z), lean)); set4(pq, qnlerp(o, yf, z)); } }
    set4(J.qt, pq); set4(R.c.qt, cq); const m = R.limp ? 0.12 : R.ph === 'pull' ? 0.55 : 1; J.kp = K.kp[0][0] * m; J.kd = K.kp[0][1] * (R.limp ? 0.4 : 1); J.tmax = K.kp[0][2] * (R.limp ? 0.5 : 1); R.c.kp = K.kp[1][0] * m; R.c.kd = K.kp[1][1] * (R.limp ? 0.3 : 1); R.c.tmax = K.kp[1][2] * (R.limp ? 0.35 : 1);
    { const q = qmul(qconj(pq), cq); const h = qnlerp(Q(0, 0, 0, 1), q, 0.5).slice(); this.set(J_SP1, h, 0.8, 1); this.set(J_SP2, h, 0.8, 1); }
    // --- голова дивиться в поворот
    if (R.limp) this.set(J_NECK, qX(0.5), 0.3); else { const wx = this.want, a = this.yaw + v.steer * (car ? 0.5 : 0.7); this.want = [Math.sin(a), Math.cos(a)]; this.head(dt, 1.1); this.want = wx; }
    this.rideLegs(dt, R, v, K, w); this.rideArms(dt, R, v, K, w); this.tone = 1; this.flush(dt, R.limp ? 0.25 : 1);
    if (R.limp && N.dead && car && N.deadT < 5) v.horn = 0.12;
    if (u >= 1 && R.ph === 'in') { R.ph = 'on'; R.t = 0; this.sub = v.T.fly ? 'за штурвалом' : v.kind === 'car' || v.T.sea ? 'за кермом' : 'їде'; } else if (u >= 1 && R.ph === 'out') this.stepOff(R); else if (R.ph === 'pull' && (u >= 1 || !R.by || R.by.brd === null || R.by.brd.v !== v)) this.pulledOut(R);
  },
  stepOff(R) { const v = R.v, P = this.b[PELVIS], f = qrot(P.q, V(0, 0, 1)); this.unride(); this.yaw = Math.atan2(f[0], f[2]); this.stood(); this.calm = Math.max(this.calm, 0.9); this.passPT = 0.35; if (!v.T.two) this.shut = { v, s: R.s, t: 0 }; },
  rideOn(dt, R, v, K, seat) { // крутить педалі, відштовхується, присідає перед стрибком
    const sp = v.v, th = v.th, go = th > 0.05 && !R.limp; R.bst += ((go && v.bst ? 1 : 0) - R.bst) * damp(6, dt); const hop = v.hop > 0.42 ? 1 : 0; R.cr += ((hop ? 0.7 : 0) - R.cr) * damp(hop ? 30 : 9, dt); v.pw = 1; R.sw = 0; const back = v.back && !R.limp; R.wb += ((back ? 1 : 0) - R.wb) * damp(10, dt); R.wp += Math.abs(sp) * dt / 0.64; const still = v.T.two && v.wh.length && Math.abs(sp) < 0.6 && !go && !back ? 1 : 0; R.gf += (still - R.gf) * damp(still ? 7 : 12, dt); v.foot = R.gf;
    if (v.kind === 'bike') { const w = go ? Math.max(sp * 1.55, 4.2) * (R.bst > 0.5 ? 1.12 : 1) : 0; R.w = (R.w || 0) + (Math.min(w, 13.5) - (R.w || 0)) * damp(go ? 7 : 5, dt); v.crank += R.w * dt; if (!go && R.w < 1.5 && !still) { const a = wrapPi(2 * (v.crank - Math.PI / 2)) / 2; v.crank -= clamp(a, -2.5 * dt, 2.5 * dt); } const a = v.crank; R.sw = R.bst * 0.13 * Math.sin(a) + (go ? 0.025 * Math.sin(a) : 0); seat[0] += -0.045 * R.bst * Math.sin(a); seat[1] += 0.085 * R.bst + 0.010 * R.bst * Math.cos(2 * a); seat[2] += 0.10 * R.bst; v.pw = 1 + 0.35 * Math.cos(2 * a) * (go ? 1 : 0); }
    else if (v.kind === 'kick') { const T = v.T, f = (R.trq || 0) + ((go ? th : 0) - (R.trq || 0)) * damp(go ? 5 : 14, dt), a = clamp((sp - (R.sp0 ?? sp)) / dt / 5, -1.2, 1.2); R.trq = f; R.sp0 = sp; R.ac = (R.ac || 0) + (a - (R.ac || 0)) * damp(9, dt); v.pw = go ? clamp(f / th, 0.25, 1) : 1; const c = Math.max(0, -R.ac), t = Math.abs(v.steer) * Math.min(1, Math.abs(sp) / 3); seat[1] -= -0.02 + 0.05 * c + 0.03 * Math.min(1, t * 6) + 0.03 * R.bst + 0.12 * R.cr; seat[2] += 0.055 * Math.max(0, R.ac) - 0.075 * c; void T; }
    if (v.T.sea) { const j = R.jy = (R.jy || 0) + (clamp(-v.b.v[1] * 0.035, -0.06, 0.10) - (R.jy || 0)) * damp(9, dt), u = smooth(4, 14, Math.abs(sp)) * 0.10 + (v.air > 0.12 ? 0.08 : 0); R.su = (R.su || 0) + (u - (R.su || 0)) * damp(5, dt); seat[1] += R.su + j; seat[2] += R.su * 0.5; R.sw = -v.steer * 0.35 * Math.min(1, Math.abs(sp) / 6); } // на швидкості підводиться на ногах і пружинить на хвилях
    if (v.T.fly) return; if (v.kind !== 'car') { const L = R.gf; seat[0] += 0.05 * L; if (v.kind === 'bike') { seat[1] -= 0.02 * L + 0.10 * R.cr; seat[2] += 0.06 * L; } }
  },
  rideLegs(dt, R, v, K, w) {
    const b = v.b, P = this.b[PELVIS], out = this.ik || (this.ik = {}), two = v.T.two, y0 = v.T.y, pr = this.pt_ || (this.pt_ = Z3()); if (R.ph === 'pull') { const u = smooth(0.05, 0.5, R.u), c = Math.sin(R.t * 13); for (let i = 0; i < 2; i++) { this.set(J_HIP + i * 2, qmul(qZ((i ? -1 : 1) * 0.12), qX(lerp(two ? -0.9 : -1.45, -0.55, u) + (i ? c : -c) * 0.25)), 0.5); this.set(J_KNE + i * 2, qX(lerp(1.25, 0.75, u) + c * 0.2), 0.5); } return; } if (R.limp) { for (let i = 0; i < 2; i++) { this.set(J_HIP + i * 2, qmul(qZ((i ? -1 : 1) * 0.2), qX(-1.3)), 0.3); this.set(J_KNE + i * 2, qX(1.2), 0.3); } return; }
    for (let i = 0; i < 2; i++) {
      const s = i ? -1 : 1, F = R.f[i], inn = (R.s > 0 ? 1 : 0) === i; let k = 1; v.pedal(i, pr); let x = pr[0], y = pr[1], z = pr[2];
      if (R.ph === 'in') { // перша йде дальша від борту нога: у велосипеда — махом через сідло
        const a = inn ? smooth(0.02, 0.72, R.u) : smooth(0.45, 1, R.u), h = Math.sin(Math.PI * a) * (two ? inn ? v.kind === 'bike' || v.T.sea ? 0.62 : 0.16 : 0.08 : 0.22), bk = two && inn && v.kind === 'bike' ? Math.sin(Math.PI * a) * -0.34 : 0; x = lerp(F[0], x, a); y = lerp(F[1], y, a) + h; z = lerp(F[2], z, a) + bk;
      } else if (R.ph === 'out') { const g = qirot(b.q, sub(V(R.g[0] + v.X[0] * s * 0.10, R.g[1] + TIP, R.g[2] + v.X[2] * s * 0.10), b.p)), a = inn ? smooth(0.25, 0.98, R.u) : smooth(0, 0.6, R.u), h = Math.sin(Math.PI * a) * (two ? inn ? v.kind === 'bike' ? 0.62 : 0.16 : 0.08 : 0.20), bk = two && inn && v.kind === 'bike' ? Math.sin(Math.PI * a) * -0.34 : 0; x = lerp(F[0], g[0], a); y = lerp(F[1], g[1], a) + h; z = lerp(F[2], g[2], a) + bk; }
      else if (two) {
        if (i === 0 && R.gf <= 0.01) R.fp = null; if (i === 0 && R.gf > 0.01) { let q = v.at(V(0.30, 0, -0.06)).slice(); if (R.gf > 0.6 && v.an !== null) { const o = R.fp || (R.fp = q); if (hyp(o[0] - q[0], o[2] - q[2]) > 0.14) R.fp = null; else q = o; } /* стала — і стоїть */ const g = this.w.groundAt(q[0], q[2], b.p[1] + 0.2, GRC).y, l = qirot(b.q, sub(V(q[0], g + TIP, q[2]), b.p)); x = lerp(x, l[0], R.gf); y = lerp(y, l[1], R.gf) + 0.05 * Math.sin(Math.PI * R.gf); z = lerp(z, l[2], R.gf); }
        if (R.wb > 0.02) { const p = (R.wp + i * 0.5) % 1, st = p < 0.5, fz = -0.04 + (st ? -0.16 + 0.64 * p : 0.16 - 0.64 * (p - 0.5)), q = v.at(V(s * 0.28, 0, fz)), g = this.w.groundAt(q[0], q[2], b.p[1] + 0.2, GRC).y, l = qirot(b.q, sub(V(q[0], g + TIP + (st ? 0 : 0.08 * Math.sin(Math.PI * (p - 0.5) * 2)), q[2]), b.p)); x = lerp(x, l[0], R.wb); y = lerp(y, l[1], R.wb); z = lerp(z, l[2], R.wb); }
      }
      const t = v.at(V(x, y, z)).slice(), pole = two ? norm(V(v.Z[0] + v.Y[0] * 0.25 + v.X[0] * s * 0.10, v.Z[1] + v.Y[1] * 0.25 + v.X[1] * s * 0.10, v.Z[2] + v.Y[2] * 0.25 + v.X[2] * s * 0.10)) : norm(V(v.Y[0] + v.Z[0] * 0.5 + v.X[0] * s * 0.18, v.Y[1] + v.Z[1] * 0.5 + v.X[1] * s * 0.18, v.Y[2] + v.Z[2] * 0.5 + v.X[2] * s * 0.18));
      this.limb(P, V(s * HIP_X, HIP_Y - 0.97, 0), t, L_TH, L_SH, pole, 1, out); this.set(J_HIP + i * 2, out.q, 1.15, 1); this.set(J_KNE + i * 2, qX(out.a), 1.15, 1); void k;
    }
  },
  rideArms(dt, R, v, K, w) {
    const h = this.h_ || (this.h_ = Z3()), b = v.b, on = R.ph === 'on'; if (R.ph === 'pull') { const a = R.by, s = R.s, i = s > 0 ? 0 : 1, t = smooth(0.35, 0, R.u), e = v.at(v.hold(1 - i, h)).slice(); if (a) this.armTo(i, a.tip ? a.hand(i ? 0 : 1).slice() : e, 0.8, 0.9); this.set(J_SHO + (1 - i) * 2, qmul(qZ((i ? 1 : -1) * 0.6), qX(-1.3)), 0.5); this.set(J_ELB + (1 - i) * 2, qX(-0.5), 0.5); if (t > 0.05) this.armTo(1 - i, e, t, 1); return; }
    const dk = R.v.T.two ? 0 : R.ph === 'unlatch' ? smooth(0, 0.18, R.t) : R.ph === 'on' && R.dc !== null ? smooth(0, 0.26, R.dc) * (1 - smooth(0.6, 0.8, R.dc)) : 0;
    for (let i = 0; i < 2; i++) {
      if (dk > 0.02 && !R.limp && i === (R.s > 0 ? 0 : 1)) { this.letGo(i); v.hold(i, h); this.armTo(i, v.at(h).slice(), 1, 1.25); this.armTo(i, v.doorAt(R.s, 0.85), dk, 1.3); continue; }
      const s = i ? -1 : 1; if (R.limp || this.armOff[i] > 0.25) { this.letGo(i); this.set(J_SHO + i * 2, qX(-0.3), 0.3); this.set(J_ELB + i * 2, qX(-0.5), 0.3); continue; }
      v.hold(i, h); const g = v.at(h).slice(); let k = on ? 1 : R.ph === 'in' ? v.T.two ? smooth(0, 0.35, R.u) : smooth(0.35, 0.95, R.u) : smooth(v.T.two ? 0.75 : 0.35, v.T.two ? 0.35 : 0, R.u); if (k < 0.02) { this.set(J_SHO + i * 2, qmul(qZ(s * 0.25), qX(-0.35)), 0.6); this.set(J_ELB + i * 2, qX(-0.6), 0.6); continue; }
      if (k < 1) { this.set(J_SHO + i * 2, qmul(qZ(s * 0.25), qX(-0.35)), 0.8); this.set(J_ELB + i * 2, qX(-0.6), 0.8); } this.armTo(i, g, k, 1.25);
      let j = R.h[i]; if (j) { set3(j.la, h); const d = len(sub(this.hand(i), g)); if (d > 0.22) this.letGo(i); } else if (on && len(sub(this.hand(i), g)) < 0.06) { const H = this.b[FARM + i * 2]; j = R.h[i] = this.w.addJoint(new Joint(b, H, { type: 'point', la: h.slice(), lb: [0, RIG.handY - PARTS[FARM][1][1], 0], fmax: K.hf })); }
    }
  },
});
