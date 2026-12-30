// @ бита
import { Z3, V, set3, set4, add, sub, mul, mad, dot, cross, hyp, len, norm, mix3, clamp, lerp, smooth, damp, qmul, qconj, qrot, qnorm, qbetween } from '../../core/math.js';
import { CAP } from '../../physics/Shape.js';
import { Body } from '../../physics/Body.js';
import { Joint } from '../../physics/Joint.js';
import { PELVIS, ABD, CHEST, HEAD, UARM, FARM, THIGH, RIG, PARTS } from '../../human/rig.js';
import { Human } from '../../human/Human.js';
import { MV, BAT, STR } from '../moves.js';
import { ARMS, BT } from '../weapons.js';

const BIH = 1 / (BT.I[0] + BT.m * BT.c * BT.c); // обернений момент інерції навколо правої долоні
Object.assign(Human.prototype, {
  batAxis() { return qrot(this.bt.b.q, V(0, -1, 0)); },
  batOn(d) { // узяти в руки: тіло, два суглоби в долонях і м'яз зап'ястя
    const b = new Body(BT.m, BT.I), hl = [0, RIG.handY - PARTS[FARM][1][1], 0], J = (A, o) => { const j = new Joint(A, b, o); this.w.addJoint(j); return j; }; b.tag = 'bat'; b.bear = this; b.angDamp = 0.4; b.add(CAP, { a: [0, BT.c + BT.knob, 0], b: [0, BT.c - BAT.len + BT.r, 0], r: BT.r, mu: 0.45, rest: 0.12 }); this.w.addBody(b); this.w.tools.push(b);
    this.bt = { b, r: J(this.b[FARM + 2], { type: 'point', la: hl, lb: [0, BT.c, 0], fmax: BT.fr }), l: J(this.b[FARM], { type: 'point', la: hl, lb: [0, BT.c + BAT.grip, 0], fmax: BT.fl }), m: J(this.b[CHEST], { type: 'motor' }), e: d.slice(), d: d.slice(), k: 0, led: false, two: false, way: 0, pt: 0, thru: false, wt: 0, wn: 0, c: d.slice(), on: 0, rb: 0, bad: 0, prev: d.slice() }; this.bt.l.on = false; this.batPut(d); this.gd = d.slice(); this.gd0 = d.slice(); return this.bt;
  },
  batPut(d) { // покласти в долоню; якщо там стіна — крізь неї спершу вийде, а вже тоді стане твердою
    const T = this.bt, b = T.b, h = this.hand(1).slice(), q = qnorm(qbetween(V(0, -1, 0), d)).slice(), H = this.b[FARM + 2]; b.place(add(h, mul(d, BT.c)).slice(), q); set3(b.v, H.v); b.w.fill(0); b.sf = b.shapes[0].soft = true; T.l.on = false; for (const j of [T.r, T.l, T.m]) { j.pi.fill(0); j.mi.fill(0); } set3(T.d, d); set3(T.e, d); set3(T.prev, d);
  },
  batOff() { const T = this.bt, w = this.w; if (!T) return; this.bt = null; for (const j of [T.r, T.l, T.m]) w.removeJoint(j); for (const L of [w.bodies, w.tools]) { const i = L.indexOf(T.b); if (i >= 0) L.splice(i, 1); } },
  // напрям, який зап'ястя справді може тримати: кут до передпліччя в межах a0…a1
  wrist(e, a0, a1) { const f = qrot(this.b[FARM + 2].q, V(0, -1, 0)), c = clamp(dot(f, e), -1, 1), a = Math.acos(c), g = clamp(a, a0, a1); if (Math.abs(g - a) < 1e-3) return e; let n = mad(e, f, -c); const l = len(n); if (l < 1e-3) return e; n = mul(n, 1 / l); return norm(add(mul(f, Math.cos(g)), mul(n, Math.sin(g)))).slice(); },
  batWay(H, d) { // поруч стіна, стовп чи стеля — кисть сама відводить біту туди, де їй вільно
    const T = this.bt, w = this.w, f = this.fwd, l = this.left, free = c => !w.ray(H, c, BAT.len + 0.07, BTO), at = i => i === 0 ? d : set3(T.c, norm(V(l[0] * BWAY[i][0] + f[0] * BWAY[i][2], BWAY[i][1], l[2] * BWAY[i][0] + f[2] * BWAY[i][2])));
    if (--T.wt <= 0) { T.wt = T.b.sf ? 3 : 9; const was = T.way; for (let i = 0; i < BWAY.length; i++) { if (!free(at(i))) continue; if (i < was && free(at(was)) && ++T.wn < 3) break; T.way = i; T.wn = 0; break; } } return at(T.way);
  },
  batLead(dt, d, k, r) { // зап'ястя веде біту до напряму d; k — скільки в ній замаху, r — бігу: тоді кисть стискає міцніше
    const T = this.bt, o = set3(T.prev, T.e), kk = damp(lerp(16, 90, k), dt), e = T.e; for (let i = 0; i < 3; i++) e[i] += (d[i] - e[i]) * kk; const n = len(e) || 1; for (let i = 0; i < 3; i++) e[i] /= n; T.led = true; T.k = k; const h = i => lerp(lerp(BT.hold[i], BT.run[i], r), BT.swing[i], k); this.batPull(dt, e, o, h(0), h(1), h(2) * (T.rb > 0 ? BT.give : 1) * lerp(0.3, 1, this.calm));
  },
  batPull(dt, e, o, hz, z, mx) { const T = this.bt, b = T.b, m = T.m, A = m.A, w = 6.283 * hz, a = this.batAxis().slice(), Q = qmul(qbetween(a, e), b.q), r = cross(o, e); m.kp = w * w / BIH; m.kd = 2 * z * w / BIH; m.tmax = mx; set4(m.qt, qnorm(qmul(qconj(A.q), Q))); for (let i = 0; i < 3; i++) m.wt[i] = r[i] / dt - A.w[i]; },
  // щотіка перед кроком фізики: чи є бита в руці, чи не відстала, чи не застрягла
  batTick(dt) {
    const on = this.vis > 0 && ARMS[this.vis].mode === 'bat' && !this.off; let T = this.bt; if (!on) { if (T) { this.batOff(); this.gd = null; } return; } if (!T) T = this.batOn(norm(qrot(this.b[CHEST].q, V(0.05, 0.75, -0.55))).slice());
    const b = T.b; if (len(sub(this.hand(1), add(b.p, qrot(b.q, V(0, BT.c, 0))))) > 0.3) this.batPut(T.e); if (!this.nap) { b.asleep = false; b.still = 0; } T.rb = Math.max(0, T.rb - dt); T.on = Math.max(0, T.on - dt);
    if (!T.led) { T.l.on = T.two = false; T.k = 0; const f = qrot(this.b[FARM + 2].q, V(0, -1, 0)).slice(), a = this.batAxis().slice(); set3(T.e, this.wrist(a, BT.a0, BT.a1)); this.batPull(dt, T.e, T.e, ...BT.loose); void f; } T.led = false;
    if (--T.pt <= 0) { T.pt = 6; T.thru = !b.sf && this.w.ray(this.hand(1), this.batAxis(), BAT.len - 0.10, BTO) !== null; } const off = T.thru || (dot(this.batAxis(), T.e) < 0.35 && !this.pu && b.touch < 0.1 && this.state === 'stand'); T.bad = off ? T.bad + dt * (T.thru ? 3 : 1) : 0; if (T.bad > 0.6) { b.sf = b.shapes[0].soft = true; T.bad = 0; } // застрягла за чимось — пройде крізь і знову стане твердою
  },
  batSeen() { const T = this.bt; if (T) { set3(this.gd0 || (this.gd0 = Z3()), qrot(T.b.q0, V(0, -1, 0))); set3(this.gd || (this.gd = Z3()), this.batAxis()); } }, // що малювати: справжнє положення тіла
  // на плечі, поки стоїть і йде; в одній руці, що працює разом із кроком, — у бігу; обома руками — у стійці й ударі
  batArms(dt, used, C) {
    const q = this.pu, P = this.fp, T = this.bt, w = P ? this.fgt * smooth(0.15, 0.45, this.calm) : 0, sp = hyp(this.vel[0], this.vel[2]), r = smooth(2.4, 4.4, sp), bl = this.blu > 0 && !q && (this.blockDir(), true), fw = bl ? this.blF : this.fwd, lf = bl ? this.blL : this.left, F = this.feet; if (!T || used[1] || this.hold[1] || this.armOff[1] > 0.5) { if (q && MV[q.kind].bat) this.pu = null; return; }
    { const a = F[0].pos, b = F[1].pos, d = clamp(((a[0] - b[0]) * fw[0] + (a[2] - b[2]) * fw[2]) / 0.6, -1, 1) * smooth(0.3, 1.2, sp); this.sw = lerp(this.sw || 0, d, damp(12, dt)); this.gw = lerp(this.gw || 0, 1, damp(9, dt)); } const s = this.sw, L = BHOLD, E = BRUN, hit = q && MV[q.kind].bat, k = hit ? 1 : 0;
    let H = add(C.p, qrot(C.q, V(lerp(L[0], E[0], r), lerp(L[1], E[1], r) + Math.abs(s) * r * 0.05, lerp(L[2] + s * 0.02, E[2] + s * E[6], r)))).slice(), d = norm(qrot(C.q, V(lerp(L[3], E[3], r), lerp(L[4], E[4], r), lerp(L[5], E[5], r) ))).slice(); d = this.wrist(d, lerp(BT.a0, E[7], r), lerp(BT.a1, E[8], r)); // у бігу кисть зімкнута: бита йде разом із передпліччям
    if (w > 0) { const h = V(C.p[0] + lf[0] * P[10] + fw[0] * P[12], C.p[1] + P[11], C.p[2] + lf[2] * P[10] + fw[2] * P[12]).slice(), e = norm(V(lf[0] * P[15] + fw[0] * P[17], P[16], lf[2] * P[15] + fw[2] * P[17])).slice(); H = mix3(H, h, w).slice(); d = norm(mix3(d, e, w)).slice(); }
    { const y = H[1] + d[1] * BAT.len; if (y < this.gy + 0.06) { d[1] = clamp((this.gy + 0.06 - H[1]) / BAT.len, -0.95, 0.95); d = norm(d).slice(); } } if (!hit) d = this.batWay(H, d); this.batLead(dt, d, k, r * (1 - w)); const e = T.e;
    const rn = r * (1 - w); this.armTo(1, H, this.gw, q ? 3 : 1.3 + 0.7 * rn, norm(add(add(V(0, -1, 0), mul(lf, lerp(-0.7, -0.12, rn))), mul(fw, -0.75 * rn))).slice()); used[1] = 1; const A = this.b[FARM], two = w > 0.15 && !used[0] && !this.hold[0] && this.armOff[0] < 0.3, l = T.l; T.two = two;
    if (two) { this.armTo(0, mad(H, e, -BAT.grip), smooth(0.1, 0.45, w), q ? 2.6 : 1.4, norm(add(V(0, -1, 0), mul(lf, 0.5))).slice()); used[0] = 1; const h = this.hand(0).slice(), g = add(T.b.p, qrot(T.b.q, V(0, BT.c + BAT.grip, 0))).slice(), x = sub(g, h).slice(), n = len(x); // ліва долоня тягнеться до руків'я й береться за нього
      if (!l.on && n < BT.grab) { l.on = true; l.pi.fill(0); l.fmax = 120; } else if (l.on && n > 0.16) l.on = false; if (l.on) l.fmax = Math.min(BT.fl, l.fmax + 5200 * dt); else { const v = sub(A.velAt(h), T.b.velAt(g)); let f = V(x[0] * 900 - v[0] * 22, x[1] * 900 - v[1] * 22, x[2] * 900 - v[2] * 22); const m = len(f), mx = 170 * smooth(0.1, 0.4, w); if (m > mx) f = mul(f, mx / m); this.inner(A, h, C, f.slice()); } } else l.on = false;
    if (hit && q.go) this.batHit(q, H, this.hand(1).slice(), C);
  },
  batHit(q, p, hp, C) { // кого торкнулась бита по всій довжині, той і дістав; стіна й річ зупиняють її самі
    const M = MV[q.kind], u = q.t / q.T, s = q.s, fw = this.fwd, lf = this.left, H = this.b[FARM + 2], T = this.bt, B = T.b, d1 = this.batAxis().slice(), d0 = set3(q.d0 || (q.d0 = Z3()), q.d1 || d1), v = H.velAt(hp).slice(), x = q.v, tv = B.velAt(mad(hp, d1, BAT.sweet)).slice(); set3(q.d1 || (q.d1 = Z3()), d1); q.pk = Math.max(q.pk, len(tv) * 0.6);
    if (u > M.a * 0.5 && u < M.U[M.h + 1] + 0.05 && !(T.rb > 0)) { const g = V((p[0] - hp[0]) * STR.kp + (lf[0] * x[0] + fw[0] * x[2] + C.v[0] - v[0]) * STR.kd, (p[1] - hp[1]) * STR.kp + (x[1] - v[1]) * STR.kd, (p[2] - hp[2]) * STR.kp + (lf[2] * x[0] + fw[2] * x[2] + C.v[2] - v[2]) * STR.kd), l = len(g), m = M.F * lerp(0.4, 1, this.calm); this.inner(H, hp, C, (l > m ? mul(g, m / l) : g).slice()); }
    if (u < M.a || u > M.U[M.h + 1] + 0.05) return; const L = q.hl || (q.hl = []), D = M.dir, n = norm(V(lf[0] * s * D[0] + fw[0] * D[2], D[1], lf[2] * s * D[0] + fw[2] * D[2])).slice(), at = [0.30, 0.48, 0.64, 0.78];
    for (const f of this.w.humans) { if (f === this || f.off || L.includes(f) || L.length > 3 || hyp(f.com[0] - this.com[0], f.com[2] - this.com[2]) > 1.9) continue; const O = f.state === 'stand' || f.state === 'kneel' ? q.high ? [HEAD, CHEST, UARM, UARM + 2, FARM, FARM + 2, ABD] : [CHEST, ABD, PELVIS, UARM, UARM + 2, FARM, FARM + 2, HEAD, THIGH, THIGH + 2] : [CHEST, ABD, PELVIS, HEAD, THIGH, THIGH + 2, UARM, UARM + 2, FARM, FARM + 2, SHIN_, SHIN_ + 2];
      let k = -1, c = null; for (const m of [0.5, 1]) { const e = mix3(d0, d1, m).slice(); for (const a of at) { c = mad(hp, e, a).slice(); k = this.touches(f, c, BAT.r, O); if (k >= 0) break; } if (k >= 0) break; } if (k < 0) continue; if (f === q.foe) q.hit = true; L.push(f); q.hs = M.hs; T.rb = 0.10; const J = M.J * clamp(q.pk / M.v, 0.65, 1.25) * this.oomph(q) * (L.length > 1 ? 0.75 : 1); this.blow(f, k, c, n, J, q); H.impulse(mul(n, -J * 0.06), hp); }
    for (const b of this.w.props) { if (!b.im || b.kind === 9 || L.includes(b) || hyp(b.p[0] - hp[0], b.p[1] - hp[1], b.p[2] - hp[2]) > 1.8) continue; let c = null; for (const a of at) { c = mad(hp, d1, a).slice(); if (len(sub(c, b.p)) < (b.tag === 'ball' || b.tag === 'nade' ? b.rad + 0.10 : (b.size || b.rad || 0.3) * 0.62 + 0.05)) break; c = null; } if (!c) continue; L.push(b); q.hs = 0.03; b.wake(); if (b.m > 12) T.rb = 0.08;
      if (b.tag === 'ball' || b.tag === 'nade') { const e = this.eye, g = e ? V(e[0], 0.34, e[1]) : V(n[0], 0.3, n[2]), z = 19 * Math.min(1, Math.sqrt(3 / b.m)); set3(b.v, mul(norm(g), z)); this.onThrow && b.tag === 'ball' && this.onThrow(b); } else b.impulse(add(mul(n, Math.min(150, b.m * 9)), V(0, Math.min(36, b.m * 2.4), 0)), c); this.onHit && this.onHit(c, 90, 'batP'); }
  },
  batClang(p, v, b) { // бита вдарилась об тверде: у замаху — дзвін, віддача в руки й кінець замаху
    const T = this.bt, q = this.pu; if (!T) return false; if (!(q && MV[q.kind].bat && q.go && !q.wall && v > 3)) return T.on > 0; if (b && b.im && (b.human || (q.hl && q.hl.includes(b)))) return true; const M = MV[q.kind]; q.wall = true; q.hs = 0.04; T.rb = 0.16; T.on = 0.25; this.onHit && this.onHit(p, 60, 'batW'); if (q.t < q.T * M.b) q.t = q.T * M.b; return true;
  },
});
const BTO = { noHuman: true }, BWAY = [null, [0, 1, 0], [0.1, 0.87, 0.5], [0.5, 0.82, 0.25], [-0.45, 0.85, 0.3], [0.1, 0.45, 0.9], [0.1, -0.75, 0.65], [0, -0.97, -0.2], [-0.6, -0.75, 0]].map(v => v && v.map(x => x / Math.hypot(...v))); // куди ще можна відвести біту: вгору, вперед-вгору, навскіс, уперед, униз (вліво, вгору, вперед)

// права долоня [вліво, вгору, вперед] від центру грудей, напрям бити; для бігу ще розмах руки й межі зап'ястя
const BHOLD = [-0.175, -0.03, 0.215, 0.10, 0.62, -0.78], BRUN = [-0.21, -0.20, 0.17, -0.12, 0.96, 0.05, 0.10, 1.50, 1.95];
const SHIN_ = THIGH + 1;
