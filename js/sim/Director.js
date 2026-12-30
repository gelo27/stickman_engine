// @ клас Director: кінокамера видовищних митей
import { Z3, V, set3, add, sub, mul, mad, dot, hyp, len, clamp, lerp, smooth, wrapPi } from '../core/math.js';
import { TUNE, PELVIS } from '../human/rig.js';
import { waterAt } from '../level/water.js';
import { WATER } from '../level/config.js';
import { KG } from '../human/gaitClip.js';

// ============================================================================
//  РЕЖИСЕР: рідкісну видовищну мить сповільнює й показує з найкращого ракурсу. Показує лише те, що сталося з гравцем: загибель, виліт із машини,
//  важку аварію, довгий стрибок на авто, падіння з великої висоти, наїзд на швидкості. Бійки, постріли, вибухи поруч, дрібні зіткнення
//  й пригоди перехожих камеру не чіпають, а між показами минає не менше FILM.rest секунд.
//  Живе на екрані, світ лише читає, тож однаково працює і з окремим потоком, і без нього.
//  Кадр — найкращий із ~90 ракурсів: чи видно героїв зараз і за мить, чи не стоїть камера на шляху, звідки світло,
//  чи не перескочили через лінію дії та чи не повторюємось.
// ============================================================================
// pri — вага, slow — швидкість часу, dur — реальні секунди, fol — наскільки камера їде слідом (0 — штатив), ang — бажані кути до напрямку руху, el — бажана висота, rest — скільки секунд той самий кадр не повторюється
const SHOTS = {
  death: { pri: 5, slow: 0.22, dur: 1.7, fol: 0.4, ang: [0.6, 1.5], el: 0.2 }, eject: { pri: 4, slow: 0.16, dur: 1.9, fol: 0.65, ang: [1.0, 1.7], el: 0.12 }, hit: { pri: 3, slow: 0.16, dur: 1.5, fol: 0.55, ang: [1.2, 1.8], el: 0.14 },
  crash: { pri: 3, slow: 0.17, dur: 1.5, fol: 0.35, ang: [0.9, 1.6], el: 0.2 }, jump: { pri: 2, slow: 0.28, dur: 1.4, fol: 0.45, ang: [0.7, 1.4], el: 0.08 }, fall: { pri: 2, slow: 0.3, dur: 1.3, fol: 0.55, ang: [0.8, 1.6], el: 0.1 },
};

// з якої межі мить варта показу: rest — пауза між показами, с (загибель — deadRest); eject — з якою швидкістю вилетів, м/с (сам вистрибнув — не рахується); hit — швидкість авто; crash — скільки швидкості авто втратило за мить; wall — з якою швидкістю летить у стіну; jump — скільки ще летіти, с, і з якої швидкості; fall — скільки метрів до землі
const FILM = { rest: 45, deadRest: 12, eject: 8, hit: 10, crash: 9, wall: 15, jump: [0.8, 11], fall: 5 };
export class Director {
  constructor(w, sim, me) { this.w = w; this.sim = sim; this.me = me; this.on = true; this.cur = null; this.ts = 1; this.pos = [0, 0, 0]; this.at = [0, 0, 0]; this.fov = 40; this.shake = 0; this.sun = [0.5, 0.5]; this.last = null; this.n = 0; this.shots = 0; this.F = [0, 0, 0]; this.R = this.want = 1; this.anc = [0, 0, 0]; this.off = [0, 0, 1]; this.lk = [0, 0, 0]; this.sg = 1; this.T = 0; this.a = 1; this.lastT = -99; this.hands = false; this.was = null; this.air = 0; this.hp = 1; this.bail = -9; this.snap = false; this.G = { y: 0, body: null, n: [0, 1, 0], mu: 1 }; }
  cancel() { this.cur = null; }
  on_(h) { for (const v of this.sim.vehs) if (v.rider === h) return v; return null; } // на чому їде
  human(h) { return { b: h.b[PELVIS], r: 0.95, h, p: Z3() }; }
  car(v) { return { b: v.b, r: v.T.fly ? 3.4 : v.T.two ? 1.05 : v.T.hz + 0.2, v, p: Z3() }; }
  own(s) { const v = s.h && this.on_(s.h); return v ? v.b : s.b; }
  mine(S) { return S.some(s => s.h === this.me || s.v && s.v.rider === this.me); }
  busy(s) { const v = s.b.v, l = hyp(v[0], v[1], v[2]); return s.v ? s.v.air > 0 && l > 2 || l > 5 : s.h.state === 'fall' && (s.h.com[1] - s.h.gy > 1.1 || l > 2.5); }
  fire(k, subj, o = {}) {
    const K = SHOTS[k], C = this.cur; if (!this.on || !this.mine(subj)) return false;
    if (C) { // показ триває: важливіша подія підхоплює його, інша лише трохи подовжує
      if (C.k === k) return false; if (K.pri < C.pri) { C.end = Math.min(3.5, Math.max(C.end, C.t + 0.5)); return true; }
      const S = [...subj]; for (const q of C.subj) if (!S.some(s => s.b === q.b) && S.length < 4) S.push(q); const re = S[0].b !== C.subj[0].b && C.age > 0.8; C.subj = S; C.k = k; C.K = K; C.pri = K.pri; C.end = Math.min(4, C.t + K.dur); if (re) C.age = -1; if (o.shake) this.shake = Math.max(this.shake, o.shake); return true;
    }
    if (this.hands && k !== 'death' || this.T - this.lastT < (k === 'death' ? FILM.deadRest : FILM.rest)) return false; // цілиться, стріляє чи щойно вже було кіно
    this.cur = { k, K, pri: K.pri, subj, t: 0, end: K.dur, age: -1, cuts: 0, blind: 0 }; if (o.shake) this.shake = o.shake; this.shots++; this.lastT = this.T; return true;
  }
  crash(dv, id) { const v = this.on_(this.me); if (v && !v.T.two && dv > FILM.crash && this.sim.humans[id] === this.me) this.fire('crash', [this.car(v), this.human(this.me)], { shake: Math.min(0.12, dv * 0.009) }); } // звістка від світу
  scan(dt) { // раз на кадр: чи не ось-ось станеться з гравцем щось варте показу
    this.n++; const w = this.w, me = this.me, v = this.on_(me), was = this.was; this.was = v; const k = me.nm.health, k0 = this.hp; this.hp = k; this.air = v && v.air > 0 ? this.air + dt : 0; if (!this.on) return; const M = me.vel, sm = hyp(M[0], M[1], M[2]);
    if (TUNE.mortal && k <= 0 && k0 > 0) { this.fire('death', [this.human(me)]); return; } if (k <= 0) return;
    if (was && !v && me.state === 'fall' && !was.T.sea && this.T - this.bail > 0.6 && sm > FILM.eject) { this.fire('eject', [this.human(me), this.car(was)]); return; }
    if (!v) { if (me.state === 'fall' && M[1] < -3 && me.com[1] - Math.max(me.gy, waterAt(me.com[0], me.com[2])) > FILM.fall) { this.fire('fall', [this.human(me)]); return; }
      for (const q of this.sim.vehs) { const a = q.b.v, s = hyp(a[0], a[2]); if (!q.T.car || s < FILM.hit) continue; const x = me.com[0] - q.b.p[0], y = me.com[1] - q.b.p[1], z = me.com[2] - q.b.p[2], al = (x * a[0] + z * a[2]) / s - q.T.hz; if (al > -0.5 && al < s * 0.10 && Math.abs(y) < 1.3 && Math.abs(x * a[2] - z * a[0]) / s < q.T.hx) this.fire('hit', [this.human(me), this.car(q)], { shake: 0.05 }); } return; } // ще мить — і вдарить
    const a = v.b.v, s = hyp(a[0], a[1], a[2]); if (v.T.fly || v.T.sea || s < FILM.jump[1]) return;
    if (this.air > 0.1) { const g = Math.max(w.groundAt(v.b.p[0] + a[0] * 0.5, v.b.p[2] + a[2] * 0.5, v.b.p[1], this.G).y, waterAt(v.b.p[0], v.b.p[2])), y = Math.max(0, v.b.p[1] - v.T.y - g); if ((a[1] + Math.sqrt(a[1] * a[1] + 19.6 * y)) / 9.81 > FILM.jump[0]) this.fire('jump', [this.car(v), this.human(me)]); }
    else if (!v.T.two && s > FILM.wall && this.n % 2 === 0) { const d = [a[0] / s, a[1] / s, a[2] / s], r = w.ray([v.b.p[0], v.b.p[1] + 0.15, v.b.p[2]], d, v.T.hz + s * 0.10, { staticOnly: true }); if (r && Math.abs(r.n[1]) < 0.3 && dot(r.n, d) < -0.75) this.fire('crash', [this.car(v), this.human(me)]); }
  }
  time(dt) { // реальний час → швидкість часу світу
    const C = this.cur; this.T += dt; let goal = 1; if (C) { C.t += dt; const p = C.subj[0]; if (this.busy(p) && C.t > C.end - 0.3) C.end = Math.min(3.2, C.end + dt); goal = lerp(C.K.slow, 0.5, smooth(C.end * 0.7, C.end, C.t)); if (C.t > C.end) this.cur = null; }
    this.ts += (goal - this.ts) * (1 - Math.exp(-dt * (goal < this.ts ? 22 : 4))); if (goal === 1 && this.ts > 0.985) this.ts = 1; return this.ts;
  }
  measure() { // фокус і радіус дії: головний герой важить більше, далекі випадають із кадру
    const S = this.cur.subj, A = this.a; for (const s of S) { const p = s.b.p, q = s.b.p0 || p; for (let k = 0; k < 3; k++) s.p[k] = lerp(q[k], p[k], A); } const a = S[0], F = this.F; set3(F, a.p); let W = 1; const dist = (x, y) => hyp(x[0] - y[0], x[1] - y[1], x[2] - y[2]); for (let i = 1; i < S.length; i++) { const s = S[i], d = dist(s.p, a.p); s.w = (a.h && s.v && !s.v.T.two ? 0.25 : 0.55) * (1 - smooth(2.2, 5, d)); W += s.w; for (let k = 0; k < 3; k++) F[k] += (s.p[k] - a.p[k]) * s.w; }
    if (W > 1) for (let k = 0; k < 3; k++) F[k] = a.p[k] + (F[k] - a.p[k]) / W; let R = a.r + dist(a.p, F); for (let i = 1; i < S.length; i++) if (S[i].w > 0.08) R = Math.max(R, lerp(a.r, dist(S[i].p, F) + S[i].r, Math.min(1, S[i].w * 3))); this.want = clamp(R, 0.9, a.h && S.length > 1 ? 2.0 : 4.2); return a.b.v;
  }
  sees(from, to, skip) { const d = sub(to, from), l = len(d); if (l < 0.2) return 1; const r = this.w.ray(from, mul(d, 1 / l), l, { noHuman: true, skipL: skip }); return !r ? 1 : r.body === this.w.ground ? 0 : 0.25; }
  pick(asp, eye) {
    const C = this.cur, K = C.K, w = this.w, v = this.measure().slice(), F = this.F.slice(), sp = hyp(v[0], v[2]); this.R = this.want; const R = this.R, base = sp > 1 ? Math.atan2(v[0], v[2]) : Math.atan2(eye[0] - F[0], eye[2] - F[2]), skip = C.subj.map(s => s.b), pr = C.subj[0], own = [this.own(pr)], lead = 0.3 * (1 - K.fol);
    { const l = hyp(v[0], v[1], v[2]); if (l > 2) { const r = w.ray(pr.p, [v[0] / l, v[1] / l, v[2] / l], l * 0.4, { staticOnly: true }); if (r && Math.abs(r.n[1]) < 0.5) { const k = Math.max(0, r.t - 0.8) / (l * 0.4); for (let i = 0; i < 3; i++) v[i] *= k; } } } // далі за стіну не полетить — туди й не цілимося
    const A = add(F, V(v[0] * lead, clamp(v[1] * lead, -1, 0.6), v[2] * lead)).slice(), P1 = add(F, V(v[0] * 0.35, clamp(v[1] * 0.35 - 0.3, -1.5, 1), v[2] * 0.35)).slice(), D0 = R / Math.tan(0.33) / Math.min(1, asp), se = Math.sign((eye[0] - F[0]) * v[2] - (eye[2] - F[2]) * v[0]) || 1, near = w.props.filter(p => p.rad && !skip.includes(p) && p.veh); { const g = w.groundAt(P1[0], P1[2], F[1] + 1, KG).y; P1[1] = Math.max(P1[1], g + 0.4); }
    let best = null; for (let i = 0; i < 16; i++) for (const el of [0.06, 0.26, 0.62]) for (const dk of [0.85, 1.3]) {
      const az = base + i * Math.PI / 8 + (Math.random() - 0.5) * 0.2, rel = Math.abs(wrapPi(az - base)), D = clamp(D0 * dk, 2.2, 15), o = [Math.sin(az) * Math.cos(el) * D, Math.sin(el) * D, Math.cos(az) * Math.cos(el) * D], p = add(A, o).slice(), g = w.groundAt(p[0], p[2], p[1] + 1.2, KG).y; p[1] = Math.max(p[1], Math.max(g, WATER) + 0.22); o[1] = p[1] - A[1];
      const e = sub(p, F), el_ = len(e), wall = w.ray(F, mul(e, 1 / el_), el_ + 0.25, { staticOnly: true }); if (wall) continue; // між героєм і камерою (чи в самій камері) стіна
      let s = 1.1 * this.sees(p, pr.p, own) + 0.9 * this.sees(p, P1, own) + 0.5 * this.sees(p, add(pr.p, V(0, 0.45, 0)), own); for (let k = 1; k < C.subj.length; k++) s += 0.25 * this.sees(p, C.subj[k].p, skip);
      let an = 0; for (const a of K.ang) an = Math.max(an, Math.exp(-(((rel - a) / 0.55) ** 2))); s += 0.8 * an - 0.9 * Math.abs(el - K.el); if (sp > 4 && rel < 0.4) s -= 1; // не під колеса
      s += 0.22 * (Math.sin(az) * this.sun[0] + Math.cos(az) * this.sun[1]) + (sp > 1 && Math.sign(Math.sin(az - base) * -1) === se ? 0.18 : 0) - (dk > 1 ? 0.08 : 0) + Math.random() * 0.15; if (this.last && Math.abs(this.last[0] - rel) < 0.5 && this.last[1] === el) s -= 0.4;
      for (const h of w.humans) { if (h.far && !h.shown || this.on_(h) || C.subj.some(q => q.h === h)) continue; const g = sub(h.com, p), u = sub(pr.p, p), t = clamp(dot(g, u) / dot(u, u), 0, 1); if (t < 0.93 && len(sub(g, mul(u, t))) < 0.35 + 0.6 * (1 - t)) s -= 0.9; } // перехожий перед об'єктивом
      for (const q of near) { const t = 0.4, dd = hyp(q.p[0] + q.v[0] * t - p[0], q.p[1] - p[1], q.p[2] + q.v[2] * t - p[2]); if (dd < q.rad + 1.3) s -= 1.2; }
      if (!best || s > best.s) best = { s, p, o, rel, el, sg: Math.sin(az - base) < 0 ? -1 : 1 };
    }
    if (!best) return false; this.last = [best.rel, best.el]; set3(this.anc, A); set3(this.off, best.o); set3(this.pos, best.p); set3(this.lk, F); this.sg = best.sg; C.age = 0; C.cuts++; C.blind = 0; this.snap = true; return true;
  }
  hidden(p) { // головного героя затулила машина або перехожий
    const C = this.cur, a = C.subj[0], to = a.p, u = sub(to, p).slice(), uu = dot(u, u), own = [this.own(a)]; for (const h of this.w.humans) { if (h.far && !h.shown || this.on_(h) || C.subj.some(q => q.h === h)) continue; const g = sub(h.com, p), t = clamp(dot(g, u) / uu, 0, 1); if (t < 0.93 && len(sub(g, mul(u, t))) < 0.3 + 0.5 * (1 - t)) return true; }
    return this.sees(p, to, own) < 1 && this.sees(p, add(to, V(0, 0.45, 0)), own) < 1;
  }
  frame(dt, asp, eye, mix) { // реальний час; true — камеру веде режисер
    const C = this.cur; this.shake *= Math.exp(-dt * 3.2);
    if (!C) return false; this.a = mix; this.sim.shapes(); if (C.age < 0 && (C.cuts > 3 || !this.pick(asp, eye))) return C.cuts > 0;
    C.age += dt; const v = this.measure(), g = dt * this.ts, K = C.K, F = this.F; this.R += (this.want - this.R) * (1 - Math.exp(-dt * 3));
    // операторський візок: їде за дією з часткою fol, повільно обходить героя й трохи наближається
    for (let k = 0; k < 3; k++) this.anc[k] += v[k] * g * K.fol * (k === 1 ? 0.6 : 1); const e = sub(F, this.anc), el = len(e), mx = 2.2 + this.R; if (el > mx) for (let k = 0; k < 3; k++) this.anc[k] += e[k] * (1 - mx / el) * (1 - Math.exp(-dt * 6));
    const a = this.sg * 0.10 * dt, x = this.off[0], z = this.off[2]; this.off[0] = (x * Math.cos(a) + z * Math.sin(a)) * (1 - 0.03 * dt); this.off[2] = (z * Math.cos(a) - x * Math.sin(a)) * (1 - 0.03 * dt); const P = set3(this.pos, add(this.anc, this.off)); P[1] = Math.max(P[1], Math.max(this.w.groundAt(P[0], P[2], P[1] + 1, KG).y, WATER) + 0.2);
    const sv = hyp(v[0], v[1], v[2]), ld = Math.min(0.28 * this.R, sv * 0.06), T = sv > 0.5 ? mad(F, v, ld / sv) : F, kl = 1 - Math.exp(-dt * 11); for (let k = 0; k < 3; k++) this.lk[k] += (T[k] - this.lk[k]) * kl;
    const d = sub(P, this.lk), D = len(d), r = this.w.ray(this.lk, mul(d, 1 / D), D + 0.2, { staticOnly: true }); if (r) { const t = Math.max(0.6, r.t - 0.25); if (t < D) set3(P, mad(this.lk, d, t / D)); } if (r || this.hidden(P)) { C.blind += dt; if (C.blind > 0.22 && C.cuts < 4 && C.end - C.t > 0.5) C.age = -1; } else C.blind = 0;
    const Dn = Math.max(0.5, len(sub(P, this.lk))); let fv = 2 * Math.atan(this.R * 1.12 / Dn); if (asp < 1) fv = 2 * Math.atan(Math.tan(fv / 2) / asp); fv = clamp(fv * 57.3, 20, 72); this.fov = this.snap ? fv : this.fov + (fv - this.fov) * (1 - Math.exp(-dt * 4)); this.snap = false; for (let k = 0; k < 3; k++) this.at[k] = this.lk[k] + Math.sin(C.t * (47 + k * 13)) * this.shake; return true;
  }
}
