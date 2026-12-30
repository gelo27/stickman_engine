// @ стріли
import { Z3, Z4, V, set3, set4, add, sub, mul, mad, dot, cross, hyp, len, norm, clamp, lerp, smooth, damp, qmul, qconj, qrot, qirot, qY } from '../core/math.js';
import { CAP } from '../physics/Shape.js';
import { Body } from '../physics/Body.js';
import { HEAD, UARM, GRD } from '../human/rig.js';
import { waterAt } from '../level/water.js';
import { ARW } from '../combat/bowConfig.js';
import { ARMS } from '../combat/weapons.js';
import { LEVEL } from '../level/config.js';
import { tyreShot } from '../vehicles/garage.js';
import { DT, Sim } from './Sim.js';

Object.assign(Sim.prototype, {
  // ================================================================ стріли: st 0 немає, 1 летить, 2 стримить (у світі чи в тілі), 3 лежить і котиться як звичайне тіло
  arrow() { const L = this.arrows || (this.arrows = []); let a = L.find(a => a.st === 0); if (!a && L.length < ARW.max) a = this.arrowNew(L); if (!a) { a = L[0]; for (const x of L) if (x.st !== 1 && (a.st === 1 || x.no < a.no)) a = x; } this.arrowOff(a); a.no = this.arrN = (this.arrN || 0) + 1; return a; },
  arrowNew(L) { const a = { st: 0, no: -1, p: Z3(), q: Z4(), p0: Z3(), q0: Z4(), v: Z3(), w: Z3(), d: Z3(), e: Z3(), r: 0, t: 0, o: null, lp: Z3(), lq: Z4(), b: null, u: 0, wt: 9 }; L.push(a); return a; },
  arrowOff(a) { if (a.b) { this.detach(a.b); a.b = null; } a.st = 0; a.o = null; },
  loosed(o, d, v, u) { // нова стріла; хвіст — біля тятиви, тож крізь стіну впритул не вистрілиш
    const a = this.arrow(), me = this.me; a.st = 1; a.t = a.way = 0; a.u = u; set3(a.d, d); set3(a.v, mul(d, v)); set3(a.p, mad(o, d, ARW.L / 2 - ARW.brace)); set3(a.e, me.b[HEAD].p); { const q = mad(o, d, -0.3); set3(a.e, q); } a.r = Math.random() * 6.28; for (let i = 0; i < 3; i++) a.w[i] = (Math.random() - 0.5) * 0.9 * (0.5 + u); set4(a.q, this.arrowQ(a)); set3(a.p0, a.p); set4(a.q0, a.q); this.emit('loose', Array.from(o), Array.from(d), u, me.id); this.noise(Array.from(o), 4.5, me); return a;
  },
  arrowQ(a) { return qmul(this.along(a.d), qY(a.r)); },
  arrowsTick() {
    const L = this.arrows; if (!L) return; for (let i = 0; i < L.length; i++) { const a = L[i]; if (a.st === 1) this.arrowFly(a); else if (a.st === 3) { const b = a.b; if (!b) { a.st = 2; continue; } set3(a.p0, a.p); set4(a.q0, a.q); set3(a.p, b.p); set4(a.q, b.q); a.t += DT; } else if (a.st === 2) a.t += DT; } if ((this.k & 7) === 3) this.arrowsMind();
  },
  arrowFly(a) {
    const w = this.w, v = a.v, d = a.d; a.t += DT; set3(a.p0, a.p); set4(a.q0, a.q); let s = len(v) || 1; const c0 = dot(d, v) / s, k = ARW.kd * (1 + (ARW.side - 1) * Math.max(0, 1 - c0 * c0)); for (let i = 0; i < 3; i++) v[i] -= v[i] * Math.min(0.5, k * s * DT); v[1] -= 9.81 * DT; if (a.way > ARW.far) { const f = Math.exp(-ARW.fade * DT); v[0] *= f; v[2] *= f; if (v[1] > 0) v[1] *= f; } s = len(v) || 1; a.way += s * DT;
    { const x = cross(d, mul(v, 1 / s)), W = a.w, dm = Math.exp(-ARW.c * s * DT); for (let i = 0; i < 3; i++) W[i] = (W[i] + x[i] * ARW.K * s * s * DT) * dm; const t = cross(W, d); for (let i = 0; i < 3; i++) d[i] += t[i] * DT; const l = len(d) || 1; for (let i = 0; i < 3; i++) d[i] /= l; } /* оперення вертає вістря за потоком: стріла похитується й сама хилиться вниз на спаді дуги */
    a.r += DT * s * 0.55; for (let i = 0; i < 3; i++) a.p[i] += v[i] * DT; const tip = mad(a.p, d, ARW.L / 2).slice(), m = sub(tip, a.e).slice(), l = len(m) || 1, wy = waterAt(tip[0], tip[2]); if (l > 1e-4) { const u = mul(m, 1 / l).slice(), r = tyreShot(w, a.e, u, w.ray(a.e, u, l, { skip: a.t < 0.35 ? this.me : null }), l); if (r) { if (r.ty !== undefined && s > 14) r.body.veh.pop(r.ty); this.arrowHit(a, r, s); if (a.st !== 1) return; } } set3(a.e, mad(a.p, d, ARW.L / 2)); set4(a.q, this.arrowQ(a));
    if (tip[1] < wy && a.p[1] < wy + 0.2) { this.emit('splash', [tip[0], wy, tip[2]], s); this.arrowLoose(a, mul(v, 0.22).slice(), 2); return; } if (hyp(a.p[0], a.p[2]) > 170 || a.p[1] < -20 || a.t > 14) this.arrowOff(a);
  },
  arrowHit(a, r, s) {
    const o = r.body, h = o.human, vh = mul(a.v, 1 / s).slice(), c = Math.max(0.02, -dot(vh, r.n)), me = this.me;
    if (h) {
      if (h.kin) this.free(h); const e = s / ARW.v1, J = ARW.J * e * e * lerp(0.75, 1, a.u), head = o.part === HEAD; if (s > 7) { h.hit(o.part, r.p, mul(vh, Math.max(12, J)).slice()); if (h !== me) { me.hits_ = (me.hits_ || 0) + 1; h.onShoved && h.onShoved(me); } } const thin = o.part >= UARM;
      this.emit('ahit', { t: r.t, p: Array.from(r.p), n: Array.from(r.n), k: 1, id: h.id }, s, head ? 1 : 0); if (s < 13) return this.arrowLoose(a, add(mul(a.v, -0.12), mul(r.n, 0.8)).slice(), 5); this.arrowStick(a, r, thin ? 0.12 + 0.30 * smooth(18, 50, s) : head ? 0.13 + 0.08 * smooth(18, 50, s) : 0.09 + 0.15 * smooth(18, 50, s)); return;
    }
    const f = this.face(r), hard = f.k === 3 && r.ty === undefined || o.tag === 'mill', vn = s * c, wood = o.im > 0; if (o.im) { o.wake && o.wake(); o.impulse(mul(vh, Math.min(9, ARW.m * s * 4)).slice(), r.p); } this.noise(Array.from(r.p), 2.6, me);
    if (!hard && vn > ARW.stick * (wood ? 0.75 : 1) && c > 0.22 && !(o.kind === 1)) { this.emit('ahit', { t: r.t, p: Array.from(r.p), n: Array.from(r.n), k: f.k, id: -1 }, s, 0); this.arrowStick(a, r, clamp(vn / 56, 0.15, 1) * (wood ? 0.15 : 0.09) + 0.015); return; } // у твердий метал чи під гострим кутом — рикошет
    const V1 = add(sub(a.v, mul(r.n, dot(a.v, r.n))), Z3()).slice(), bk = 0.32 * vn, V2 = add(mul(V1, hard ? 0.62 : 0.5), mul(r.n, bk)).slice(); set3(a.p, mad(r.p, a.d, -ARW.L / 2 + 0.01)); this.emit('ahit', { t: r.t, p: Array.from(r.p), n: Array.from(r.n), k: hard ? 3 : f.k, id: -1 }, s, 2); const g = cross(a.d, r.n); this.arrowLoose(a, V2, Math.min(26, s * 0.45), g);
  },
  arrowStick(a, r, deep) { const o = r.body, d = a.d; set3(a.p, mad(r.p, d, deep - ARW.L / 2)); set4(a.q, this.arrowQ(a)); a.st = 2; a.t = 0; a.o = o.im || o.moving || o.human ? o : null; a.v.fill(0); set3(a.p0, a.p); set4(a.q0, a.q); a.wt = 0; this.arrowPin(a); },
  arrowPin(a) { const o = a.o; if (o) { set3(a.lp, qirot(o.q, sub(a.p, o.p))); set4(a.lq, qmul(qconj(o.q), a.q)); } else { set3(a.lp, a.p); set4(a.lq, a.q); } },
  arrowAt(a) { const o = a.o; if (o) { set3(a.p, add(o.p, qrot(o.q, a.lp))); set4(a.q, qmul(o.q, a.lq)); } }, // де вона зараз разом із тілом, у якому стримить
  arrowLoose(a, v, spin = 4, ax = null) { // далі — звичайне довге тонке тіло: падає, котиться, лежить
    if (a.o) this.arrowAt(a); const m = ARW.body, I = m * ARW.L * ARW.L / 12, b = new Body(m, [I, I * 0.12, I]), h = ARW.L / 2 - ARW.r, R = () => Math.random() - 0.5; b.add(CAP, { a: [0, -h, 0], b: [0, h, 0], r: ARW.r, mu: 0.6, rest: 0.35 }); b.kind = 6; b.tag = 'arrow'; b.rad = ARW.L / 2; b.size = 0.05; b.angDamp = 1.1; b.touch = 9; b.fuse = 1; b.byT = 0; this.w.addProp(b); b.place(a.p, a.q); set3(b.v, v); const x = ax ? norm(ax) : norm(V(R(), R(), R())); for (let i = 0; i < 3; i++) b.w[i] = x[i] * spin + R() * 3; a.b = b; a.st = 3; a.o = null; a.t = 0;
  },
  arrowsMind() { // раз на 8 тіків: що стримить у тому, чого вже немає, — падає; гравець, проходячи, забирає стрілу; довга стріла в лежачому не проходить крізь підлогу
    const L = this.arrows, me = this.me, G = ARMS[12], c = me.com; for (let i = 0; i < L.length; i++) { const a = L[i]; if (a.st < 2) continue; const o = a.o, h = o && o.human; if (a.st === 2) { if (h) { if (h.off) { this.arrowOff(a); continue; } if (h.state !== 'stand' || (i + (this.k >> 3)) % 4 === 0) { this.arrowAt(a); const u = qrot(a.q, V(0, 1, 0)).slice(), y = a.p[1] + u[1] * ARW.L / 2, g = this.w.groundAt(a.p[0] + u[0] * ARW.L / 2, a.p[2] + u[2] * ARW.L / 2, a.p[1] + 0.3, GRD).y; if (y < g - 0.015 && u[1] < -0.12) { const e = Math.min(0.05, (g - y) / -u[1]); set3(a.p, mad(a.p, u, -e)); this.arrowPin(a); } } if (a.t > ARW.inMan && h.state === 'stand' && h !== me || h === me && a.t > 5) { this.arrowLoose(a, add(h.vel, mul(h.left, Math.random() < 0.5 ? 0.8 : -0.8)).slice(), 3); continue; } }
        else if (o && (o.dead || o.kind === 9 || !(o.kind > 0 || o.moving || this.w.props.includes(o)))) { this.arrowLoose(a, Z3(), 2); continue; } if (!h && a.t > ARW.life * 2) { this.arrowOff(a); continue; } if (o) this.arrowAt(a); } else if (a.b.p[1] < -4 || a.t > ARW.life) { this.arrowOff(a); continue; }
      if (a.t > 0.7 && me.state === 'stand' && me.mag[12] < G.mag && !(h && h.state === 'stand')) { const p = a.p, dy = p[1] - me.gy; if (dy > -0.4 && dy < 2 && hyp(p[0] - c[0], p[2] - c[2]) < 0.75) { me.mag[12]++; this.emit('pick', Array.from(p), 12); this.arrowOff(a); } } }
  },
  arrowRef(a) { const o = a.o; if (!o) return -1; if (o.human) return o.human.id * 16 + o.part; const i = this.level.indexOf(o); if (i >= 0) return 10000 + i; const j = LEVEL.balls.indexOf(o); return j >= 0 ? 20000 + j : -1; },
  arrowDeref(r) { return r < 0 ? null : r < 10000 ? this.humans[r >> 4] && this.humans[r >> 4].b[r & 15] || null : r < 20000 ? this.level[r - 10000] || null : LEVEL.balls[r - 20000] || null; },
  arrowsWrite(F, o) { const L = this.arrows, n = L ? L.length : 0; F[o++] = n; for (let i = 0; i < n; i++) { const a = L[i]; F[o] = a.st; F[o + 1] = a.no; let r = a.st === 2 ? this.arrowRef(a) : -1; if (a.st === 2 && a.o && r < 0) this.arrowAt(a); F[o + 2] = r; const p = r >= 0 ? a.lp : a.p, q = r >= 0 ? a.lq : a.q; F[o + 3] = p[0]; F[o + 4] = p[1]; F[o + 5] = p[2]; F[o + 6] = q[0]; F[o + 7] = q[1]; F[o + 8] = q[2]; F[o + 9] = q[3]; o += 10; } return o; },
  arrowsRead(F, o) { const n = F[o++], L = this.arrows || (this.arrows = []); while (L.length < n) this.arrowNew(L); for (let i = 0; i < n; i++) { const a = L[i], st = F[o], no = F[o + 1], r = F[o + 2], x = F[o + 3], y = F[o + 4], z = F[o + 5], cut = a.no !== no || a.st === 0 || r >= 0; if (st === 2 && a.st !== 2) a.wt = 0; a.st = st; a.no = no; a.o = r >= 0 ? this.arrowDeref(r) : null; if (!cut) { set3(a.p0, a.p); set4(a.q0, a.q); } a.p[0] = x; a.p[1] = y; a.p[2] = z; for (let j = 0; j < 4; j++) a.q[j] = F[o + 6 + j]; if (r >= 0) { set3(a.lp, a.p); set4(a.lq, a.q); } if (cut) { set3(a.p0, a.p); set4(a.q0, a.q); } if (st === 1) set3(a.d, qrot(a.q, V(0, -1, 0))); o += 10; } return o; },
  // ---- важке в руках: біжить повільніше, а коли стріляє — ледь іде
  burden() { const P = this.pl, me = this.me, G = P && P.on && me.gun ? ARMS[P.w] : null, A = me.aim; if (me.spn > 0 || (G && G.spin)) { const on = !!G && G.spin > 0 && !!A && (A.trig || A.zoom || A.shots > 0) && !(me.rl > 0) && me.mag[P.w] > 0 && me.state === 'stand'; me.spn = on ? Math.min(1, me.spn + DT / G.spin) : Math.max(0, me.spn - DT / 1.3); } if (!G || !G.vm) return; const f = me.aim && (me.aim.trig || me.aim.zoom) ? G.vf : G.vm, l = hyp(me.want[0], me.want[1]); this.bur = lerp(this.bur || f, f, damp(5, DT)); if (l > this.bur) { me.want[0] *= this.bur / l; me.want[1] *= this.bur / l; } },
});
