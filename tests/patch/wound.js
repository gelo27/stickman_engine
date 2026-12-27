// ============================================================================
//  РАНИ КІНЦІВОК: один спільний стан для кожної руки й ноги, хоч що його спричинило — куля, біта, удар ногою, падіння, пікап чи вибух.
//  Хода, біг, удари, блок, стрільба й лазіння самі зважають на нього через limp, armOff та lame
// ============================================================================
// hold — скільки секунд рана не гоїться, heal — за секунду; me — те саме для гравця, cap — найбільша рана гравця; lame — з якої рани нога не тримає зовсім, up — з якої знову тримає; arm — з якої рука висить; kn — на коліні: хвора ступня позаду тіла, здорова попереду, тіло перед коліном; далі — найбільше прискорення, допомога, на скільки таз "провалюється", підйом хворої ступні й швидкість ступень
const WND = { hold: 6, heal: 0.024, me: [1.5, 0.10], cap: 0.42, lame: 0.95, up: 0.62, arm: 0.40, limp: 1.25, run: 2.0, gun: 0.55, bat: 0.0050, leg: 0.0013, fist: 0.0006, fall: 0.17, truck: 0.10, boom: 0.9, kn: [0.36, 0.30, 0.06, 7, 4, 0.3, 0.12, 4.2] };
Object.assign(Human.prototype, {
  // k — наскільки поранено частину part; повертає, скільки додалось
  maim(part, k) {
    const N = this.nm, me = this.player; if (!(k > 0.01) || part < UARM || N.dead || this.safe > 0) return 0; const leg = part >= THIGH, r = (leg ? part >= THIGH + 2 : part >= UARM + 2) ? 1 : 0, i = (leg ? 2 : 0) + r, w = this.inj, a = w[i]; w[i] = Math.min(me ? WND.cap : 1.15, a + k * (me ? 0.5 : 1)); this.injT[i] = me ? WND.me[0] : WND.hold; this.injA = true; if (me) return w[i] - a;
    if (leg) { const out = w[i] >= WND.lame; if (out) this.lame = r + 1; if (this.state === 'stand' && (k >= 0.25 || (a < 0.3 && w[i] >= 0.3) || (out && a < WND.lame))) this.buckle(r); }
    else if (w[i] > WND.arm) { if (this.hold[r]) this.drop(r); if (this.pu && !this.pu.leg && this.pu.i === r) this.pu = null; }
    return w[i] - a;
  },
  limbAt(p) { let k = CHEST, d = 9; for (const b of this.b) { const s = b.shapes[0], c = s.type === CAP ? mix3(s.a, s.b, clamp(dot(sub(p, s.a), sub(s.b, s.a)) / Math.max(1e-6, dot(sub(s.b, s.a), sub(s.b, s.a))), 0, 1)) : s.a, e = len(sub(p, c)) - s.r; if (e < d) { d = e; k = b.part; } } return k; }, // у яку частину прийшлось
  buckle(i) { // нога підламалась: хто стояв чи йшов — осідає на це коліно, хто біг — падає
    const N = this.nm; if (this.stun > 0 || N.dead || N.K && this.state === 'kneel') return; this.legWeak[i] = 1; if (hyp(this.vel[0], this.vel[2]) > WND.run) { this.release(); this.why = 'нога підламалась'; const v = this.vel, l = hyp(v[0], v[2]); this.b[CHEST].impulse(V(v[0] / l * 18, 0, v[2] / l * 18)); this.knock(); return; }
    N.send('shotFallToKnees', { one: i, hold: 0.9 + 0.9 * Math.random() + 0.6 * Math.min(1.2, this.pain) });
  },
  // куди поставити ноги, щоб осісти на хворе коліно: тіло несе туди, куди воно вже рухається, тому ступні ставляться відносно того місця, а не теперішнього
  kneePlan(K) {
    const f = this.fwd, l = this.left, i = K.one, s = i ? 1 : -1, v = this.vel, k = Math.min(0.28, 0.45 / Math.max(0.1, hyp(v[0], v[2]))), c = K.c = [this.com[0] + v[0] * k, 0, this.com[2] + v[2] * k], B = K.pl[i], G = K.pl[1 - i], at = p => (p[0] - c[0]) * f[0] + (p[2] - c[2]) * f[2], side = 0.09, W = WND.kn; K.fr = K.pl.map(p => p.slice()); K.sd = side * -s;
    const g = at(G), b = at(B), keep = g > 0.12 && g < 0.5, first = keep || g < b ? i : 1 - i, go = keep ? g : W[1], put = (p, a, o) => { p[0] = c[0] + f[0] * a + l[0] * o; p[2] = c[2] + f[2] * a + l[2] * o; }; put(G, go, side * s); put(B, go - W[1] - W[0], -side * s); K.tm = [0, 0]; K.tm[1 - first] = 0.14; K.dr = K.pl.map((p, q) => clamp(hyp(p[0] - K.fr[q][0], p[2] - K.fr[q][2]) / WND.kn[7], 0.06, 0.24));
  },
  kneeFoot(K, f, t, d) { const i = f.i, u = clamp((t - K.tm[i]) / K.dr[i], 0, 1), e = u * u * (3 - 2 * u), a = K.fr[i], b = K.pl[i]; for (let q = 0; q < 3; q++) f.pos[q] = lerp(a[q], b[q], e); f.pos[1] += (i === K.one ? WND.kn[6] : 0.07) * Math.sin(Math.PI * u) + (i === K.one ? d : 0.6 * d); }, // d — на скільки таз ще має опуститись: нога згинається під ним, а не тримає його
  trip(n, k = 1) { // підсікли: ноги летять туди, куди їх ударили, а тіло — навпаки
    const N = this.nm; if (this.kin && this.w.sim) this.w.sim.free(this); this.release(); N.stag = N.kp = null; this.pu = null; for (let i = 0; i < 2; i++) { this.b[SHIN + i * 2].impulse(mul(n, 24 * k)); this.b[THIGH + i * 2].impulse(mul(n, 13 * k)); this.legWeak[i] = 1; } this.b[CHEST].impulse(mul(n, -20 * k)); this.b[PELVIS].impulse(V(0, 12 * k, 0)); this.why = 'підсікли'; this.knock(); this.calm = Math.min(this.calm, 0.2);
  },
  landed(e) { // упав з висоти: на ноги — болять ноги, інакше — те, чим гепнувся
    if (this.upP[1] > 0.55) { for (let i = 0; i < 2; i++) this.maim(SHIN + i * 2, e * WND.fall * (0.35 + 0.9 * Math.random())); return; } let k = UARM, y = 1e9; for (let i = UARM; i < NB; i++) if (this.b[i].p[1] < y) { y = this.b[i].p[1]; k = i; } this.maim(k, e * WND.fall * 0.8);
  },
  injTick(dt) {
    const w = this.inj, t = this.injT, me = this.player; let any = false; for (let i = 0; i < 4; i++) { if (!(w[i] > 0)) continue; if (t[i] > 0) t[i] -= dt; else w[i] = Math.max(0, w[i] - dt * (me ? WND.me[1] : WND.heal) * TUNE.recover); if (w[i] > 0) any = true; }
    for (let i = 0; i < 2; i++) { const L = w[2 + i]; if (L > 0) this.limp[i] = Math.max(this.limp[i], me ? Math.min(0.3, L * 0.75) : Math.min(1, L * WND.limp)); if (!me && w[i] > WND.arm) this.armOff[i] = Math.max(this.armOff[i], 0.6); }
    if (this.lame > 0) { if (w[1 + this.lame] < WND.up) this.lame = 0; else if (this.state === 'down') { if (this.stun <= 0 && !(this.pain > 0.5)) this.pain = 0.5; } else if (this.state === 'stand' && this.nm.kp === null && this.st > 0.15) this.buckle(this.lame - 1); } this.injA = any;
  },
  crippled() { const w = this.inj; return !this.player && this.injA && (w[0] > WND.arm || w[1] > WND.arm || w[2] > 0.45 || w[3] > 0.45); }, // не лізе, не стрибає
  fitKind(kind) { // чим ще може бити: хвора нога не копає, хвора рука не б'є
    const w = this.inj, M = MV[kind], leg = Math.max(w[2], w[3]) > 0.35, arm = this.armOff[0] > 0.2 && this.armOff[1] > 0.2; if (M.leg) return !leg ? kind : arm ? null : kind === 'stomp' || M.bat ? null : 'hook'; if (M.bat || M.butt) return kind; return arm ? (leg ? null : 'kick') : kind;
  },
  clutch() { // лежить із підламаною ногою: підтягує її й тримається за неї
    const i = this.lame - 1, T = this.b[THIGH + i * 2], S = this.b[SHIN + i * 2], c = Math.sin(this.t * 1.7), lf = this.left; this.set(J_HIP + i * 2, qmul(qZ((i ? -1 : 1) * 0.10), qX(-1.25 - 0.12 * c)), 0.7); this.set(J_KNE + i * 2, qX(1.75 + 0.15 * c), 0.7); this.set(J_SP2, qX(0.35), 0.7); this.flush(this.w.h || 1 / 120, 0.55);
    for (let k = 0; k < 2; k++) { if (this.armOff[k] > 0.3 || this.hold[k]) continue; const p = k === i ? add(T.p, qrot(T.q, V((i ? -1 : 1) * 0.05, -0.05, 0.06))) : add(S.p, qrot(S.q, V((i ? 1 : -1) * 0.05, 0.10, 0.05))); this.armTo(k, p.slice(), 0.9, 0.9); const j = [J_SHO + k * 2, J_ELB + k * 2]; for (const q of j) { const J = this.j[q]; set4(J.qt, J.tq); J.kp = J.d.kp * J.k * 0.6; J.tmax = J.d.t * Math.max(1, J.k) * 0.6; } } void lf;
  },
  hurtArms(used) { // здорова рука притримує хвору біля ліктя
    if (!this.injA || this.player || this.state !== 'stand' || this.gun || this.pu || this.fgt > 0.3) return; const w = this.inj; for (let i = 0; i < 2; i++) { const o = 1 - i; if (w[i] < WND.arm || w[i] < w[o] || used[o] || this.hold[o] || this.armOff[o] > 0.2) continue; const b = this.b[FARM + i * 2], s = i ? -1 : 1, p = add(b.p, qrot(b.q, V(-s * 0.02, 0.09, 0.055))); this.armTo(o, p.slice(), 0.95 * smooth(WND.arm - 0.02, WND.arm + 0.1, w[i]), 1.0, norm(add(mul(this.left, -s * 0.5), V(0, -1, 0))).slice()); used[o] = 1; }
  },
});
