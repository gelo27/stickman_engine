// @ голова, руки, опора руками, поштовх
import { Z2, Z3, V, Q, set3, set4, add, sub, mul, mad, dot, hyp, len, norm, clamp, lerp, smooth, wrapPi, damp, qmul, qconj, qrot, qirot, qX, qY, qZ, qnlerp, qlog } from '../../core/math.js';
import { BOX } from '../../physics/Shape.js';
import { Joint } from '../../physics/Joint.js';
import { HOLDS } from '../../physics/World.js';
import { TUNE, PELVIS, ABD, CHEST, HEAD, FARM, THIGH, RIG, SHO_Y, SHO_X, L_UA, L_FA, UP, PARTS, J_NECK, J_SHO, J_ELB, SEE, CLING } from '../rig.js';
import { Human } from '../Human.js';
import { lifts } from '../../combat/weapons.js';

Object.assign(Human.prototype, {
  head(dt, k) {
    const C = this.b[CHEST]; let q = Q(0, 0, 0, 1), L = this.nm.look, G = this.gaze(), t = G || (this.threat ? this.threat.p : L ? (this.nm.lookT < 0.9 && L.b !== this.b[HEAD] ? add(L.b.p, qrot(L.b.q, L.l)) : L.far) : this.look);
    if (t) { const d = qrot(qconj(C.q), sub(t, this.b[HEAD].p)), hm = this.bow !== null && this.bow.w > 0.3 ? 1.18 : 1.1, y = clamp(Math.atan2(d[0], d[2]), -hm, hm), p = clamp(-Math.atan2(d[1], hyp(d[0], d[2])), -0.5, G ? 0.84 : 0.75); if (Math.abs(Math.atan2(d[0], d[2])) < 2.2) q = qmul(qY(y), qX(p)); } else {
      // дивимось вперед за курсом, компенсуючи нахил тулуба
      const wq = qmul(qY(this.yaw + (hyp(this.want[0], this.want[1]) > 0.1 ? clamp(wrapPi(Math.atan2(this.want[0], this.want[1]) - this.yaw), -1.0, 1.0) : 0)), qX(0.03)); q = qmul(qconj(C.q), wq);
      const l = qlog(q), a = len(l); if (a > 0.9) q = qnlerp(Q(0, 0, 0, 1), q, 0.9 / a);
    }
    this.hq = this.hq ? set4(this.hq, qnlerp(this.hq, q, damp(this.pu ? 24 : 9, dt))) : q.slice(); const X = this.rx, e = X && X.zone === 'голова' ? Math.sin(Math.PI * Math.min(1, Math.pow(X.t / X.d, 0.35))) : 0; this.set(J_NECK, e ? qmul(this.hq, qmul(qY((X.neck[2] || 0) * e), qmul(qX(X.neck[0] * e), qZ(X.neck[1] * e)))) : this.hq, k * (1 + e), k);
  },
  // ================================================================ РУКИ: рана, захист, стіна, хапання, штовхання
  armTo(i, target, w, k = 1, pole) {
    const s = i ? -1 : 1, C = this.b[CHEST], out = this.ik2 || (this.ik2 = {}); pole = pole || norm(add(add(mul(qrot(C.q, V(0, 0, 1)), -0.5), V(0, -0.8, 0)), mul(qrot(C.q, V(1, 0, 0)), s * 0.5)));
    this.limb(C, V(s * SHO_X, SHO_Y - 1.33, 0), target, L_UA, L_FA, pole, -1, out); const S = this.j[J_SHO + i * 2], E = this.j[J_ELB + i * 2];
    const q = qnlerp(S.tq, out.q, w), ea = 2 * Math.atan2(E.tq[0], E.tq[3]), e = lerp(ea, out.a, w), kk = lerp(S.k, k, w); this.set(J_SHO + i * 2, q, kk, Math.sqrt(kk)); this.set(J_ELB + i * 2, qX(e), kk, Math.sqrt(kk));
  },
  hands(dt) {
    if (this.state === 'climb' || this.state === 'hang' || this.state === 'swim' || this.state === 'ride') return;
    const C = this.b[CHEST], fwC = qrot(C.q, V(0, 0, 1)), lfC = qrot(C.q, V(1, 0, 0)); let used = Z2(), any = false; if (this.state !== 'stand') this.pu = null;
    if (this.stun > 0 || this.nm.noHands) { this.release(); return; }
    if (this.sc !== null) { if (this.state === 'down') this.scootArms(dt, used, C); else this.sc = null; } if (this.mt_) { if (this.state === 'kneel') this.mountArms(dt, used, C); else this.unmount(-1); } if (this.mtBy && this.mtBy.mt_) this.pinArms(used); if (this.kdn) { if (this.state === 'down') this.kdnArms(used); else { if (this.kdn.f.anc && this.kdn.f.anc.by === this) this.kdn.f.anc = null; this.kdn = this.lgB = null; } } if (this.lug || this.lugP) this.lugArms(used); if (this.brd !== null) this.boardArm(used); else if (this.shut !== null) this.shutArm(dt, used); else if (this.skd !== null) this.skidArms(dt, used); this.armActs(dt, used, C, fwC, lfC);
    // 1) хапання: за командою або саме, коли втрачає рівновагу
    const lost = this.stagD || this.unstable > 0.6, wantAuto = (this.state === 'stand' && lost && this.unstable > 0.42 && this.react <= 0) || (this.state === 'fall' && this.st < 0.8 && !this.grounded && this.stun <= 0), vd = V(this.vel[0], 0, this.vel[2]), vl = len(vd); let dirG = vl > 0.6 && !this.grab ? mul(vd, 1 / vl) : this.state === 'stand' ? this.fwd : fwC;
    const mate = CLING.on && !this.grab && this.stun <= 0 && !(this.ko > 0) && !this.nm.dead && !this.nm.zap && !this.pu && (this.state === 'stand' ? lost && this.unstable > 0.55 && vl > 0.7 : this.state === 'fall' && this.st < 0.7 && this.grounded < 0.05) ? this.nearMate(vd, vl) : null;
    for (let i = 0; i < 2; i++) {
      this.auto[i] = Math.max(0, this.auto[i] - dt); if (this.armOff[i] > 0.1) { this.drop(i); continue; }
      const s = i ? -1 : 1, H = this.b[FARM + i * 2], hp = this.hand(i), sh = add(C.p, qrot(C.q, V(s * SHO_X, SHO_Y - 1.33, 0))), h = this.hold[i];
      if (h) {
        const p = add(h.A.p, qrot(h.A.q, h.la)); this.armTo(i, p, 0.8, h.auto ? 1.1 : 0.5); used[i] = 1; h.age = (h.age || 0) + dt; const pl = len(h.pi) / this.w.h; h.over = pl > h.fmax * 0.97 ? (h.over || 0) + dt : 0;
        const end = h.auto && !this.grab ? h.age > h.life || (this.state === 'stand' && this.unstable < 0.22 && h.age > 0.25) || this.state === 'down' : !this.grab; if (end || len(sub(p, hp)) > 0.3 || h.over > (h.auto ? 0.28 : 0.5)) { this.drop(i); this.auto[i] = 0.7; } continue;
      }
      if (used[i] || (this.gun && i === this.gh) || (!this.grab && !((wantAuto || mate) && this.auto[i] <= 0))) continue; if (this.gt && !(this.pick && lifts(this.pick))) dirG = norm(sub(this.gt, sh)).slice();
      let t = mate && this.auto[i] <= 0 ? this.mateHold(mate, sh, hp) : null; const cl = t !== null; if (!cl) t = this.findHold(sh, add(add(sh, mul(dirG, 0.42)), mul(lfC, s * 0.08)), hp, !this.grab); if (!t) { if (mate) { const m = mate.b[CHEST].p; this.armTo(i, mad(sh, norm(sub(m, sh)), 0.55), 0.9, 1.4); used[i] = 1; } continue; }
      this.armTo(i, t.p, 1, cl ? 2.4 : 1.5); used[i] = 1; if (len(sub(t.p, hp)) < (cl ? CLING.hand : 0.12)) { const j = new Joint(t.body, H, { type: 'point', la: qirot(t.body.q, sub(t.p, t.body.p)).slice(), lb: [0, RIG.handY - PARTS[FARM][1][1], 0], fmax: this.grab ? 900 : cl ? (mate.player ? CLING.fMe : CLING.f) : t.body.human ? 420 : 520 }); j.auto = !this.grab; j.life = cl ? CLING.life + Math.random() * CLING.more : 0.5 + Math.random() * 0.9; j.cl = cl; if (cl) { this.sub = 'хапається за людину'; mate.clung(this); } this.w.addJoint(j); this.hold[i] = j; this.skipProp = t.body.human ? null : t.body; this.onGrab && this.onGrab(); if (t.body.human && t.body.human.onGrabbed) t.body.human.onGrabbed(this); }
    }
    this.holding = !!(this.hold[0] || this.hold[1] || this.lug);
    // 2) поштовх руками
    if (this.shoveT > 0) {
      const u = 1 - this.shoveT / 0.42; this.shoveT -= dt; const r = u < 0.25 ? lerp(0.35, 0.2, u * 4) : u < 0.6 ? lerp(0.2, 0.68, smooth(0.25, 0.5, u)) : 0.5;
      for (let i = 0; i < 2; i++) { this.armTo(i, add(add(C.p, mul(this.fwd, r)), add(mul(this.left, (i ? -1 : 1) * 0.13), V(0, 0.06, 0))), 1, 2); used[i] = 1; }
      if (u > 0.36 && !this.shoved) { this.shoved = true; const c = mad(C.p, this.fwd, 0.5); for (const h of this.w.humans) { if (h === this) continue; const p = h.b[CHEST].p, d = sub(p, C.p), f = dot(d, this.fwd); if (f > 0 && f < 1.05 && Math.abs(dot(d, this.left)) < 0.45 && Math.abs(d[1]) < 0.7) { if (h.blocks(this)) { h.b[CHEST].impulse(mul(this.fwd, 24), p); h.b[PELVIS].impulse(mul(this.fwd, 10)); h.blB = 1; this.onHit && this.onHit(p, 60, 'blk', h, FARM, this.fwd.slice(), 0); continue; } const j = mad(mul(this.fwd, 150), UP, 12); h.b[CHEST].impulse(mul(j, 0.7), add(p, V(0, 0.05, 0))); h.b[ABD].impulse(mul(j, 0.3)); h.calm = Math.max(0, h.calm - 0.3); this.onHit && this.onHit(p, 90); h.onShoved && h.onShoved(this); } } for (const b of this.w.props) if (b.im) { const d = sub(b.p, c); if (hyp(d[0], d[2]) < 0.75 && Math.abs(d[1]) < 1.2) b.impulse(mul(this.fwd, 90), C.p); } }
    }
    // 3) щит перед тим, що летить
    if (this.threatW > 0.02 && !this.carry && this.state !== 'down' && this.state !== 'web' && this.thr) for (let i = 0; i < 2; i++) if (!used[i]) { const T = this.thr, a = T[0] * fwC[0] + T[1] * fwC[1] + T[2] * fwC[2], g = a < SEE.arm ? norm(add(T, mul(fwC, SEE.arm - a))) : T, p = add(add(C.p, mul(g, 0.42)), add(V(0, 0.16, 0), mul(lfC, (i ? -1 : 1) * 0.10))); /* загроза вже збоку чи позаду — руки лишаються перед собою */ this.armTo(i, p, this.threatW, 1.3); any = true; if (this.threatW > 0.4) used[i] = 1; }
    // 4) рука впирається в стіну чи поручень, коли хитає; на бігу — хоча б виставляє її
    if (this.pp !== null || (this.state === 'stand' && (this.unstable > 0.2 || this.stagD > 0 || this.nm.stag || this.pain > 0.3 || this.nm.drunk || this.limp[0] > 0.4 || this.limp[1] > 0.4))) this.leanOn(dt, used, C, lfC);
    if (this.state === 'stand' && this.unstable > 0.3) {
      const v = V(this.vel[0], 0, this.vel[2]), l = len(v); if (l > 0.5) for (let i = 0; i < 2; i++) { if (used[i]) continue; const s = i ? -1 : 1, sh = add(C.p, qrot(C.q, V(s * SHO_X, SHO_Y - 1.33, 0))), r = this.w.ray(sh, mul(v, 1 / l), 0.85, { noHuman: true }); if (r) { this.armTo(i, mad(r.p, r.n, 0.03), clamp(this.unstable * 1.5, 0, 1), 1.3); used[i] = 1; } }
    }
    this.hurtArms(used);
    // 5) тримається за місце влучання; на живіт — обома руками; кульгаючи — рукою на стегні
    if (this.woundT > 0 && this.wound && this.state !== 'getup') {
      const W = this.wound, p = add(W.b.p, qrot(W.b.q, W.l)), side = dot(sub(p, C.p), lfC), pref = W.part === 4 || W.part === 5 ? 1 : W.part === 6 || W.part === 7 ? 0 : side > 0 ? 0 : 1, wt = smooth(0, 0.5, this.woundT) * smooth(0.12, 0.45, this.w.time - (this.lastHit || 0));
      for (let i = 0; i < 2; i++) { if (used[i] || this.armOff[i] > 0.2 || (i !== pref && !W.both)) continue; const sh = add(C.p, qrot(C.q, V((i ? -1 : 1) * SHO_X, 0.09, 0))), out = mad(p, norm(sub(p, W.b.p)), 0.03); if (len(sub(out, sh)) < 0.78) { this.armTo(i, W.both ? mad(out, lfC, (i ? -1 : 1) * 0.05) : out, wt, 1.1); used[i] = 1; } }
    } else if (this.state === 'stand') for (let i = 0; i < 2; i++) if (this.limp[i] > 0.35 && !used[i]) { const T = this.b[THIGH + i * 2], p = add(T.p, qrot(T.q, V((i ? -1 : 1) * 0.05, 0.02, 0.07))); this.armTo(i, p, smooth(0.35, 0.6, this.limp[i]) * 0.9, 0.8); used[i] = 1; }
    // цілі рук змінені вже після flush, тож оновлюємо їхні мотори
    for (const k of [J_SHO, J_ELB, J_SHO + 2, J_ELB + 2]) { const j = this.j[k]; set4(j.qt, j.tq); const m = (this.tone ?? 1) * (1 - 0.85 * j.weak) * TUNE.muscle * (1 - 0.93 * smooth(0, 0.5, this.armOff[k > J_ELB ? 1 : 0])); j.kp = j.d.kp * j.k * m; j.tmax = j.d.t * Math.max(1, j.k) * Math.max(0.03, m); }
    void any;
  },
  // за кого вхопитись: той, хто стоїть поруч і не позаду відносно того, куди несе; того, хто саме б'є чи штовхає, не хапають
  nearMate(vd, vl) {
    let best = null, bs = 9; for (const h of this.w.humans) { if (h === this || h.off || h.kin || h.state !== 'stand' || h.pu || h.shoveT > 0 || h.lug || h.lugP || h.nm.dead || h === this.lugP) continue; const x = h.com[0] - this.com[0], z = h.com[2] - this.com[2], l = hyp(x, z); if (l > CLING.R || Math.abs(h.gy - this.gy) > 0.6) continue; const c = vl > 0.5 ? (x * vd[0] + z * vd[2]) / (vl * Math.max(l, 0.05)) : 0.3; if (c < -0.4) continue; const e = l - 0.35 * c; if (e < bs) { bs = e; best = h; } } return best;
  },
  mateHold(h, sh, hp) { // найближче до долоні місце на руках чи тулубі сусіда, куди рука справді дістає
    let b = null, bd = 9; for (const i of HOLDS) { const s = h.b[i].shapes[0], u = sub(s.b, s.a), t = clamp(dot(sub(hp, s.a), u) / dot(u, u), 0.05, 0.95), c = mad(s.a, u, t), d = sub(hp, c), l = len(d); if (l < 1e-3) continue; const p = mad(c, d, s.r / l), r = len(sub(p, sh)); if (r > CLING.arm) continue; const e = Math.max(0, l - s.r) + 0.8 * Math.max(0, 0.22 - r); if (e < bd) { bd = e; b = b || { p: Z3(), body: null }; set3(b.p, p); b.body = h.b[i]; } } return b;
  },
  findHold(sh, want, hand, auto) {
    let best = null, bd = auto ? 0.62 : 0.78; const w = this.w;
    const tryP = (p, body, bonus) => { const d = len(sub(p, sh)), e = len(sub(p, want)) + d * 0.4 - bonus; if (d < 0.72 && e < bd) { bd = e; best = { p: p.slice(), body }; } };
    const X = sh[0], Y = sh[1], Z = sh[2], far = s => { const l = s.lo, h = s.hi; return l[0] > X + 0.73 || h[0] < X - 0.73 || l[2] > Z + 0.73 || h[2] < Z - 0.73 || l[1] > Y + 0.73 || h[1] < Y - 0.73; }, box = (s, st) => { if (len(sub(s.a, sh)) > 1.2 + hyp(s.h[0], s.h[1], s.h[2])) return; const l = qirot(s.q, sub(want, s.a)), h = s.h, c = V(clamp(l[0], -h[0], h[0]), clamp(l[1], -h[1], h[1]), clamp(l[2], -h[2], h[2])); if (st) { if (h[1] < 0.02) return; c[1] = h[1]; const top = add(s.a, qrot(s.q, c)); if (top[1] < this.gy + 0.55 && this.state === 'stand') return; } tryP(add(s.a, qrot(s.q, c)), s.body, st ? 0 : 0.12); };
    { const F = w.flat(), S = w.statics; for (let k = 0, i = 0; k < S.length; k++, i += 6) if (F[i] <= X + 0.73 && F[i + 3] >= X - 0.73 && F[i + 2] <= Z + 0.73 && F[i + 5] >= Z - 0.73 && F[i + 1] <= Y + 0.73 && F[i + 4] >= Y - 0.73) box(S[k], true); }
    for (const b of w.props) for (const s of b.shapes) if (far(s)) continue; else if (s.type === BOX) box(s, false); else { const d = sub(want, s.a), l = len(d); if (l > 1e-3) tryP(mad(s.a, d, Math.min(1, s.r / l)), b, 0.1); }
    for (const h of w.humans) if (h !== this && Math.abs(h.com[0] - X) < 2.8 && Math.abs(h.com[2] - Z) < 2.8) for (const i of HOLDS) { const s = h.b[i].shapes[0], u = sub(s.b, s.a), t = clamp(dot(sub(want, s.a), u) / dot(u, u), 0, 1), c = mad(s.a, u, t), d = sub(want, c), l = len(d); if (l > 1e-3) tryP(mad(c, d, Math.min(1, s.r / l)), h.b[i], 0.1); }
    void hand; return best;
  },
  clung(by) { const v = sub(by.vel, this.vel), l = hyp(v[0], v[2]), k = CLING.tug * (this.player ? 0.4 : 1); this.calm = Math.max(0.2, this.calm - 0.35 * k); this.nm.look = { b: by.b[HEAD], l: Z3(), far: by.b[HEAD].p.slice() }; this.nm.lookT = 0; if (l > 0.6 && !this.player) this.nm.pushed(v[0] * k, v[2] * k, l * k); if (this.nap) this.rouse(); },
  drop(i) { if (this.hold[i]) { this.w.removeJoint(this.hold[i]); this.hold[i] = null; } if (!this.hold[0] && !this.hold[1]) this.skipProp = null; },
  release() { this.drop(0); this.drop(1); if (this.lug) this.unlug(); },
  shove() { if (this.lug) { if (this.lug.toss < 0 && this.lug.y > 0.8) this.lug.toss = 0; return; } if (this.carry && this.state === 'stand') { if (!this.toss) this.toss = { t: 0 }; return; } if (this.carry) { const b = this.carry; this.release(); this.noGrab = 0.7; const J = Math.min(b.m * 5, 95), d = add(mul(this.fwd, J), V(0, J * 0.45, 0)).slice(); b.impulse(d); this.b[CHEST].impulse(mul(d, -0.6)); return; } if (this.state === 'stand' && this.shoveT <= 0) { this.shoveT = 0.42; this.shoved = false; } },
});
