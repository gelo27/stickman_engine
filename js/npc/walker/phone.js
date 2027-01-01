// @ смартфон: коли дістає, кому дзвонить, що знімає, як губить і підбирає
import { Z3, set3, sub, hyp, len, clamp, lerp } from '../../core/math.js';
import { CHEST, TUNE } from '../../human/rig.js';
import { PHONE, PH } from '../../human/config.js';
import { newPhone } from '../../human/actions/phone.js';
import { LIFE } from '../config.js';
import { Walker } from '../Walker.js';

const rnd = a => lerp(a[0], a[1], Math.random());

Object.assign(Walker.prototype, {
  // ---- викликає Sim одразу після update: телефон лише доповнює те, що людина робить, і поступається всьому важливішому
  phoneMind(dt, sim) {
    const h = this.h, P = h.ph || (h.ph = newPhone()); if (!PHONE.on || !TUNE.life || sim.test) { if (P.mode || P.k > 0 || P.call || P.ring) this.phoneOff(); return; }
    const C = P.call; if (C && (C.a === this || C.a.h.off || C.a.h.fz)) this.callTick(C, dt); const ok = this.phoneFree(); if (P.ring) this.ringTick(P, dt, sim, ok);
    if (P.b && (P.b.dead || P.b.kind !== 8)) this.phoneGone(P); if (!P.b && P.lost > 0) P.lost -= dt;
    if (P.mode && !ok) this.phoneUpset(P, sim); if (h.state !== 'stand') { P.k = 0; P.w[0] = P.w[1] = 0; } else P.k = clamp(P.k + (P.mode ? dt / PHONE.draw : -dt / PHONE.stow), 0, 1);
    if (P.mode) P.last = P.mode === 'film' && !P.duo ? 'film1' : P.mode; h.phv = P.k > 0.38 && P.last ? PH[P.last] | (P.i ? 0 : 8) : 0; if (!ok) return;
    if (P.b) { this.phoneLook(P, dt, sim); return; } if (P.lost > 0) return; if (P.mode) { this.phoneDo(P, dt, sim); return; }
    if (this.mode === 'watch' ? this.foe !== P.was : this.fear > 0 && this.from !== P.was) { const w = this.mode === 'watch'; P.was = w ? this.foe : this.from; if (Math.random() < PHONE.film2[w ? 0 : 1] * Math.min(1.2, 0.5 + 0.5 * P.love)) { const q = w ? this.foe : this.foeAt(this.from); if (sim.filming(q || this.from) < PHONE.max && sim.phoneRoom(true)) return this.filmIt(q || null, q ? null : this.from); } }
    if (this.mode !== '') return; if (this.fear <= 0) P.was = null; if ((P.scan -= dt) <= 0) { P.scan = 0.6 + 0.5 * Math.random(); if (this.oddity(P, sim)) return; }
    if (!P.ring && (P.next -= dt * P.love) <= 0) { const r = Math.random(), D = PHONE.do; P.next = rnd(PHONE.every); if (!sim.phoneRoom(false)) return; const c = sim.mayCall(); if (r < D[0] || !c && r >= D[0] + D[1] + D[2]) this.phoneStart('tap', rnd(PHONE.tap), ''); else if (r < D[0] + D[1]) this.phoneStart('tap', 1.2 + Math.random(), c ? 'dial' : ''); else if (r < D[0] + D[1] + D[2]) this.selfie(null); else { sim.called(); P.ring = { C: this.newCall(null, this), t: rnd(PHONE.ring), n: 0 }; } }
  },
  phoneFree() { // чи вільні руки й голова; здалеку від небезпеки, переводячи подих, — теж можна
    const h = this.h, m = this.mode; if (!this.handsFree()) return false;
    if (m === 'flee') { const p = this.from; return !!p && hyp(p[0] - h.com[0], p[2] - h.com[2]) > LIFE.safe - 0.5 && hyp(h.vel[0], h.vel[2]) < 1.2; } return m === '' || m === 'watch';
  },
  handsFree() { // стоїть, нічого не тримає, і його ніхто не чіпає
    const h = this.h; return !(h.state !== 'stand' || h.rd !== null || h.brd !== null || h.gun || h.agent || h.held || h.lugBy || h.lug || h.grBy || h.gr || h.mtBy || h.holding || h.carry || h.saving || h.rsh || h.foe || h.tmb !== null || h.dv !== null || h.wbn !== null || h.stun > 0 || h.ko > 0 || h.calm < 0.5 || h.nm.dead || h.nm.fire || h.nm.zap || h.nm.stag || h.ph.mode && h.armOff[h.ph.i] > 0.3);
  },
  phoneStart(mode, T, then) { const P = this.h.ph; if (!P.mode && P.k <= 0) { P.slipT = Math.random() < PHONE.clum ? 1 + Math.random() * Math.min(T, 6) : -1; P.all = 0; } P.mode = mode; P.T = T; P.then = then; P.talk = false; if (mode !== 'film') { P.at = null; P.aim = null; } if (mode === 'tap') { P.duo = Math.random() < PHONE.duo; P.walk = !then && Math.random() < PHONE.walk; } },
  phoneStow() { const P = this.h.ph; P.mode = P.then = ''; P.at = P.aim = null; P.next = Math.max(P.next, 3); if (P.call) this.hangUp(P); },
  phoneOff() { // без сліду: нове випробування, людина з'явилась наново
    const h = this.h, P = h.ph; if (!P) return; this.phoneStow(); if (P.ring) { P.ring.C.st = 'end'; P.ring = null; } P.k = P.lost = 0; P.w[0] = P.w[1] = 0; h.phv = 0; P.b = null; P.was = null; P.last = '';
  },
  phoneUpset(P, sim) { // злякався, вдарили чи впав: телефон або вислизає, або летить у кишеню
    const h = this.h, S = PHONE.slip, p = h.state !== 'stand' || h.ko > 0 || h.stun > 0 ? S[0] : this.hurtT < 0.6 || h.calm < 0.5 || h.grBy || h.held ? S[1] : this.mode === 'flee' ? S[2] : this.mode && this.mode !== 'help' ? S[3] : 0; if (P.k > 0.5 && Math.random() < p) this.phoneDrop(P, sim, 0.9); else this.phoneStow();
  },
  phoneDrop(P, sim, up) { if (sim.phonesLie() >= PHONE.lie) { this.phoneStow(); return; } const h = this.h, i = P.i; this.phoneStow(); P.b = sim.phoneItem(h, i, up); P.k = 0; h.phv = 0; P.w[0] = P.w[1] = 0; P.see = 0.35 + 0.5 * Math.random(); P.tries = 0; },
  phoneGone(P) { P.b = null; P.lost = PHONE.lost * (0.7 + 0.6 * Math.random()); },
  // ---- загублений: глянув під ноги, підійшов, нахилився, підняв і перевірив, чи цілий
  phoneLook(P, dt, sim) {
    const h = this.h, b = P.b, d = hyp(b.p[0] - h.com[0], b.p[2] - h.com[2]); if (this.mode !== '' || this.fear > 0 || this.calmT < 1) return; if (d > PHONE.back || P.tries > 4) { this.phoneGone(P); return; } if (d < 4) { h.look = b.p; h.want[0] = h.want[1] = 0; if (d > 0.5) h.face = Math.atan2(b.p[0] - h.com[0], b.p[2] - h.com[2]); }
    if ((P.see -= dt) > 0 || len(b.v) > 0.4) return; P.tries++; P.see = 2.5; if (Math.abs(b.p[1] - h.gy) > 0.5) return; this.set('phpick', 6 + d * 1.2); this.pt = 0; this.lost = 0;
  },
  phpick(dt, me, sim) {
    const h = this.h, P = h.ph, b = P && P.b; if (!b || b.dead || b.kind !== 8 || (this.left -= dt) < 0) { this.set(''); return; } const x = b.p[0] - h.com[0], z = b.p[2] - h.com[2], d = hyp(x, z), i = h.armOff[P.i] > 0.3 ? 1 - P.i : P.i; h.look = b.p;
    if (d > 0.62 || (this.pt === 0 && hyp(h.vel[0], h.vel[2]) > 0.9)) { this.pt = 0; h.act = null; if (this.goto(b.p[0], b.p[2], Math.min(d > 5 ? 2.4 : 1.35, 0.35 + Math.max(0, d - 0.3) * 2.1), 0.3, null) || this.lost > 0.8) this.left = Math.min(this.left, 0.5); return; }
    sim.free(h); const v = Math.abs(d - 0.32) < 0.08 ? 0 : clamp((d - 0.32) * 2.6, -0.4, 0.6); h.want[0] = x / (d || 1) * v; h.want[1] = z / (d || 1) * v; h.face = Math.atan2(x, z); this.pt += dt; const A = this.pa || (this.pa = { k: 'pick', at: null, t: 0, i: 1 }); A.at = b.p; A.t = this.pt; A.i = i; h.act = A; const e = len(sub(h.hand(i), b.p)); if (this.pt < 0.35 || e > 0.20 + 0.14 * clamp((this.pt - 0.6) / 0.7, 0, 1)) return; // що довше тягнеться, то менш вибагливий: у нахилі довго не встояти
    sim.emit('phone', 'up', Array.from(b.p)); sim.spend(b); P.b = null; P.i = i; h.act = null; this.set(''); this.goal = null; this.t = Math.max(this.t, 3); this.phoneStart('tap', 1.6 + 1.6 * Math.random(), ''); P.slipT = -1; P.walk = false; P.k = 0.5; P.w[i] = 0.3; this.phoneHand(P);
  },
  phoneHand(P) { const h = this.h, C = h.b[CHEST].p, p = h.hand(P.i), x = p[0] - C[0], z = p[2] - C[2], s = Math.sin(h.yaw), c = Math.cos(h.yaw), l = P.l[P.i]; l[0] = x * c - z * s; l[1] = p[1] - C[1]; l[2] = x * s + z * c; }, // рух починається звідти, де рука є
  // ---- чим зайнятий просто зараз
  phoneDo(P, dt, sim) {
    const h = this.h, m = P.mode; P.all += dt; if (P.slipT > 0 && P.k >= 1 && (P.slipT -= dt) <= 0) { this.phoneDrop(P, sim, 0.25); return; }
    if (m === 'film') return this.filming(P, dt, sim); if (m === 'call') { const C = P.call; if (!C || C.st === 'end') { P.call = null; this.phoneStart('tap', 0.5 + 0.5 * Math.random(), 'done'); return; } P.talk = C.st === 'talk' && (C.sp === 0) === (C.a === this); if (this.mode === '') { h.want[0] *= 0.8; h.want[1] *= 0.8; } return; } // говорячи, походжає
    if (m === 'selfie') return this.posing(P, dt, sim); h.look = P.lk; if (!P.walk || P.k < 0.9) h.want[0] = h.want[1] = 0; else { h.want[0] *= PHONE.slow; h.want[1] *= PHONE.slow; } if ((P.T -= dt) > 0) return;
    if (P.then === 'dial') { if (!sim.mayCall()) { this.phoneStow(); return; } sim.called(); const o = this.callee(sim), C = this.newCall(this, o); P.call = C; if (o) o.h.ph.ring = { C, t: rnd(PHONE.ring), n: 0 }; this.phoneStart('call', 99, ''); return; }
    if (P.then === 'answer') { const C = P.call; if (C && C.st === 'ring') { if (Math.random() < PHONE.answer) { C.st = 'talk'; C.t = 0; this.phoneStart('call', 99, ''); return; } sim.emit('phone', 'end', Array.from(h.com)); this.hangUp(P); } } this.phoneStow();
  },
  // ---- дзвінок: одна розмова на двох; b (чи a) немає — співрозмовник десь поза рівнем
  newCall(a, b) { return { a: a || b, b: a ? b : null, in: !a, st: 'ring', t: 0, T: rnd(PHONE.call), sp: 1, spT: 1, pick: !a || b ? 99 : Math.random() < PHONE.more + 0.4 ? 2 + 3 * Math.random() : 99 }; },
  callee(sim) { let B = null, bs = 1e9; for (const q of sim.npcs) { const h = q.h, P = h.ph; if (q === this || h.off || h.fz || !P || P.call || P.ring || P.b || P.lost > 0 || P.mode && P.mode !== 'tap' || h.nm.dead || h.ko > 0 || h.rd !== null) continue; const d = hyp(h.com[0] - this.h.com[0], h.com[2] - this.h.com[2]); if (d < 3.5) continue; const s = Math.random() * 10 + (q.crew === this.crew ? -4 : 0) + d * 0.1; if (s < bs) { bs = s; B = q; } } return Math.random() < PHONE.more ? null : B; },
  callTick(C, dt) { if (C.st === 'end') return; C.t += dt; if (C.st === 'ring') { if (C.t > C.pick) { C.st = 'talk'; C.t = 0; } else if (C.t > PHONE.wait + 3) C.st = 'end'; return; } if (C.t > C.T) { C.st = 'end'; return; } if ((C.spT -= dt) < 0) { C.sp = 1 - C.sp; C.spT = 1.2 + 3 * Math.random(); } },
  hangUp(P) { if (P.call) { P.call.st = 'end'; P.call = null; } },
  ringTick(P, dt, sim, ok) { // дзвонить у кишені, навіть коли не до нього
    const R = P.ring, C = R.C, h = this.h; if (C.in) this.callTick(C, dt); if (C.st !== 'ring') { P.ring = null; return; } if ((R.n -= dt) <= 0) { R.n = 2.8; sim.emit('phone', 'ring', Array.from(h.com), h.id); } if ((R.t -= dt) > 0 || !ok || P.b || P.lost > 0 || P.mode && P.mode !== 'tap' || this.mode !== '') return;
    P.ring = null; P.call = C; this.phoneStart('tap', 1 + 0.6 * Math.random(), 'answer');
  },
  // ---- зйомка: стає на безпечній відстані, тримає кадр, відступає, коли небезпека наближається
  filmIt(q, p) { const P = this.h.ph; P.aim = q || p; P.ht = q; P.pt = p; P.at = Z3(); this.phoneStart('film', rnd(PHONE.film), ''); P.duo = Math.random() < 0.6 && this.h.armOff[1 - P.i] < 0.2; this.filmAt(P); P.old = P.aim; P.oldT = this.h.w.time; },
  filmAt(P) { const q = P.ht; if (q) { const b = q.kin && !q.kin.shown ? null : q.b[CHEST].p; if (b) set3(P.at, b); else { P.at[0] = q.com[0]; P.at[1] = q.com[1] + 0.3; P.at[2] = q.com[2]; } } else { set3(P.at, P.pt); P.at[1] = Math.max(P.at[1], this.h.gy + 0.6); } },
  filming(P, dt, sim) {
    const h = this.h, q = P.ht; this.filmAt(P); const x = P.at[0] - h.com[0], z = P.at[2] - h.com[2], d = hyp(x, z) || 1; P.oldT = h.w.time; if (q && q.off || d > PHONE.loud + 8 || P.at[1] < -20) { this.phoneStow(); return; } h.look = P.lk; h.face = Math.atan2(x, z);
    if (this.mode === '' ) { const calm = !q || !q.gun && !(q.player && sim.pl && sim.pl.w); if (d < PHONE.near) this.steer(-x, -z, 1.2, null); else if (calm && q && d > PHONE.far && P.k >= 1) this.steer(x, z, 1.2, q); else h.want[0] = h.want[1] = 0; } // задкує, не зводячи камери
    P.T -= dt; if (P.T < 1 && P.all < 24 && q && this.odd(q, sim) > 0) P.T = 1.5; if (P.T > 0) return; if (d > PHONE.near && d < 14 && this.fear <= 0 && Math.random() < 0.3 * P.love) this.selfie(P.at); else { this.phoneStart('tap', 2 + 2 * Math.random(), ''); P.walk = false; } // переглядає, що вийшло
  },
  odd(g, sim) { const n = g.nm, q = g.npc; if (g.off) return 0; return n.fire ? 3 : g.state === 'fly' || g.state === 'web' ? 2.6 : n.zap || g.wbn !== null ? 2.4 : g.held || g.lugBy ? 2.2 : g.rd === null && (q && (q.br || q.mode === 'duel') || g.pu && g.pu.foe) ? 2 : g.state !== 'stand' && (n.dead || g.ko > 2) ? 1 : 0; }, // наскільки це дивина
  oddity(P, sim) {
    const h = this.h, T = h.w.time, L = sim.loud; if (L && T - L.t < 4 && P.was2 !== L.n) { const d = hyp(L.p[0] - h.com[0], L.p[2] - h.com[2]); if (d > LIFE.shot * 0.8 && d < PHONE.loud && sim.seen(h, L.p, PHONE.loud)) { P.was2 = L.n; if (Math.random() < PHONE.film2[2] && sim.filming(L.by || L.p) < PHONE.max && sim.phoneRoom(true)) { this.filmIt(L.by && !L.by.off ? L.by : null, L.p.slice()); return true; } } }
    let B = null, bs = 0; for (const g of sim.humans) { if (g === h || g.off || g === P.old && T - P.oldT < PHONE.same) continue; const s = this.odd(g, sim); if (s <= bs) continue; const d = hyp(g.com[0] - h.com[0], g.com[2] - h.com[2]), far = PHONE.see * (g.state === 'fly' || g.state === 'web' ? 2.2 : 1); if (d > far || d > 4 && !h.sees(g.com) || !sim.seen(h, g.com, far * 1.5)) continue; bs = s; B = g; }
    if (!B) return false; if (Math.random() > PHONE.film2[2] * Math.min(1.2, 0.5 + 0.5 * P.love) || sim.filming(B) >= PHONE.max || !sim.phoneRoom(true)) { P.old = B; P.oldT = T; return false; } this.filmIt(B, null); return true;
  },
  // ---- селфі: спиною до цікавого, рука вперед, кілька знімків із різних боків; друг поруч теж дивиться в кадр
  selfie(bg) { const h = this.h, P = h.ph; let a = h.yaw + (Math.random() - 0.5) * 1.5, f = null, fd = 2.4; for (const q of h.w.sim.npcs) if (q !== this && q.crew === this.crew && !q.h.off && q.h.state === 'stand' && q.mode === '' && q.h.ph && !q.h.ph.mode) { const d = hyp(q.h.com[0] - h.com[0], q.h.com[2] - h.com[2]); if (d < fd) { fd = d; f = q; } } if (bg) a = Math.atan2(h.com[0] - bg[0], h.com[2] - bg[2]); else if (f) a = Math.atan2(h.com[0] - f.h.com[0], h.com[2] - f.h.com[2]) + (Math.random() < 0.5 ? 0.9 : -0.9); this.phoneStart('selfie', rnd(PHONE.self), ''); P.face = a; P.pal = f; P.sT = 2 + 0.6 * Math.random(); this.pose_(P); },
  pose_(P) { P.v[0] = (Math.random() - 0.35) * 0.16; P.v[1] = (Math.random() - 0.5) * 0.14; P.v[2] = Math.random() < 0.55 ? 1 : 0; },
  posing(P, dt, sim) {
    const h = this.h, f = P.pal; h.want[0] = h.want[1] = 0; h.face = P.face; h.look = P.lk; if (f && f.mode === '' && f.h.state === 'stand' && !(f.h.ph && f.h.ph.mode) && f.fear <= 0) { f.h.want[0] = f.h.want[1] = 0; f.goal = null; f.t = Math.max(f.t, 0.6); f.h.look = P.lk; f.h.face = Math.atan2(P.lk[0] - f.h.com[0], P.lk[2] - f.h.com[2]); }
    if ((P.sT -= dt) <= 0) { P.sT = 1.1 + 0.9 * Math.random(); sim.emit('phone', 'snap', Array.from(P.lk), h.id); P.snap = 0.45; P.T = Math.max(P.T, 0.7); } if (P.snap > 0 && (P.snap -= dt) <= 0) this.pose_(P); if ((P.T -= dt) > 0) return; this.phoneStart('tap', 1.8 + 2 * Math.random(), ''); P.walk = false;
  },
});
