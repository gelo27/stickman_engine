// @ кидок предмета, руки на зброї
import { Z3, V, set3, add, sub, mul, mad, dot, cross, hyp, len, norm, mix3, clamp, lerp, smooth, wrapPi, damp, qrot } from '../../core/math.js';
import { PELVIS, CHEST, FARM, SHO_Y, SHO_X, UP } from '../../human/rig.js';
import { Human } from '../../human/Human.js';
import { MV } from '../moves.js';
import { ARMS, GRIP, PORT, BALL, C4, HURL, throwV, hurlMax } from '../weapons.js';
import { tyreShot } from '../../vehicles/garage.js';

Object.assign(Human.prototype, {
  // куди летіти кинутому: рухома людина — з випередженням; повертає швидкість відносно того, хто кидає
  hurl(o, vm, q) { const v = this.hurlAbs(o, vm, q, this.hv_ || (this.hv_ = Z3())); return sub(v, this.vel).slice(); },
  hurlAbs(o, vm, q, out) {
    let t = q.at; if (q.h) { const c = q.h.b[CHEST].p, T = Math.min(1.2, hyp(c[0] - o[0], c[2] - o[2]) / vm) * HURL.lead; t = V(c[0] + q.h.vel[0] * T, c[1] + 0.02, c[2] + q.h.vel[2] * T); }
    return throwV(o, t, vm, q.h ? 0 : 1, out);
  },
  aside(p) { return Math.abs(wrapPi(Math.atan2(p[0] - this.com[0], p[2] - this.com[2]) - this.yaw)); },
  // замах чекає, доки тіло розвернеться до цілі
  facing(q, dt) { if (!q.at || (q.w = (q.w || 0) + dt) > 0.75) return true; return this.aside(q.h ? q.h.com : q.at) < 0.22; },
  throwAt(S) { // кинути те, що в руках, у людину чи в точку
    const at = S.p.slice(), h = S.h || null; if (this.lug) { if (this.lug.toss < 0 && this.lug.y > 0.8) { this.lug.toss = 0; this.lug.aim = { at, h, w: 0 }; return true; } return false; }
    if (this.carry && this.state === 'stand' && this.liftY > 0.6) { if (!this.toss) this.toss = { t: 0, at, h, w: 0 }; return true; } return false;
  },
  fling(b, q) { // мить викиду: рівно та швидкість, з якою річ долетить
    const W = this.hurl(b.p, hurlMax(b.m, this.ez), q), J = mul(sub(add(this.vel, W), b.v), b.m).slice(); this.toss = null; this.release(); this.grab = false; this.noGrab = 0.7; this.passP = b; this.passPT = 0.35; b.impulse(J); b.w.fill(0); b.f.fill(0); this.b[CHEST].impulse(mul(J, -0.4)); this.onThrow && this.onThrow(b);
  },
  launched() { // швидкість тілу щойно задала сама гра: удар рахується лише від справжнього зіткнення
    this.measure(); set3(this.pvel, this.vel); this.b.forEach((b, i) => set3(this.pv[i], b.v)); const n = this.nm; n.flu = 4; n.fv = Math.max(0, -this.vel[1]); if (n.cv) { n.cv[0] = this.vel[0]; n.cv[1] = this.vel[2]; }
  },
  flingMan(q) {
    const h = q.h, V1 = add(this.vel, this.hurl(h.com, HURL.man, q.aim)).slice(), J = Z3(); this.unlug(0.6); this.grab = false; for (const b of h.b) { for (let i = 0; i < 3; i++) { const d = V1[i] - b.v[i]; b.v[i] = V1[i]; J[i] += d * b.m; } b.w[0] *= 0.4; b.w[1] *= 0.4; b.w[2] *= 0.4; b.f.fill(0); } h.launched();
    this.b[CHEST].impulse(V(-J[0] * 0.15, 0, -J[2] * 0.15)); if (h.state !== 'fall') h.go('fall', 'летить'); this.onThrow && this.onThrow(h.b[CHEST]); this.noGrab = 0.9;
  },
  // ---- перезаряджання: ліва рука — до пояса й назад до зброї
  reload() { const G = ARMS[this.wpn]; if (!G || !G.mag || this.rl > 0 || this.mag[this.wpn] >= G.mag) return; this.rl = G.rl; this.onReload && this.onReload(this.wpn, G.rl); },
  armsTick(dt, used, C) {
    if (this.rl > 0 && !(this.stun > 0)) { this.rl -= dt; const G = ARMS[this.wpn] || ARMS[1]; if (this.rl <= 0) { if (G.mag && this.mag) this.mag[this.wpn] = G.mag; }
      else if (this.gun && !G.two && G.mode !== 'bow' && this.state === 'stand' && this.armOff[1] < 0.4 && !(this.pu && MV[this.pu.kind].butt)) { const u = 1 - this.rl / G.rl, w = Math.sin(Math.PI * clamp(u * 1.1 - 0.05, 0, 1)), g = add(C.p, add(mul(this.fwd, 0.30), add(mul(this.left, -0.05), V(0, 0.02, 0)))).slice(), b = add(C.p, add(mul(this.left, 0.19), add(mul(this.fwd, 0.05), V(0, -0.42, 0)))), k = smooth(0, 0.15, u) * smooth(1, 0.88, u); this.armTo(1, g, k, 1.5, norm(add(V(0, -1, 0), mul(this.left, -0.4)))); used[1] = 1; if (this.armOff[0] < 0.3 && !this.hold[0]) { this.armTo(0, mix3(add(g, mul(this.left, 0.05)), b, w * w), k, 1.5); used[0] = 1; } } }
    if (this.lob) this.lobArm(dt, used, C);
  },
  lobV(o, q) { const v = this.lv_ || (this.lv_ = Z3()); return q.k === 'ball' ? this.hurlAbs(o, BALL.v, q, v) : q.k === 'c4' ? q.h ? this.hurlAbs(o, C4.v, q, v) : throwV(o, q.at, C4.v, 1, v) : throwV(o, q.at, HURL.nade, 2, v); },
  // ---- граната, C4, м'яч: рука заведена за голову, доки кнопку тримають; відпустили — кидок
  lobArm(dt, used, C) {
    const q = this.lob, up = this.state === 'stand' || this.state === 'kneel'; if (!up || this.stun > 0 || this.armOff[1] > 0.5 || this.holding) { this.lob = null; if (q.pin && !q.out && q.k === 'nade') { const o = this.hand(1).slice(); this.onLob && this.onLob(o, this.b[FARM + 2].velAt(o).slice(), true); } return; } // збили з ніг, а чеку вже висмикнуто: граната випадає з руки
    q.t += dt; if (!q.pin && q.t > 0.1) { q.pin = true; q.k === 'nade' && this.onPin && this.onPin(this.hand(1)); } const fw = this.fwd, sh = add(C.p, qrot(C.q, V(-SHO_X, SHO_Y - 1.33, 0))).slice(), back = add(sh, add(mul(fw, -0.20), add(mul(this.left, -0.20), V(0, 0.24, 0)))).slice(), d = norm(V(q.at[0] - sh[0], 0, q.at[2] - sh[2])).slice(); let p = back;
    if (q.s < 0) { if (q.go && q.t > 0.22 && this.facing(q, dt)) q.s = 0; } else {
      q.s += dt; const u = q.s / 0.17, a = add(sh, add(mul(fw, 0.05), V(0, 0.55, 0))), f = add(sh, add(mul(d, 0.52), V(0, 0.22, 0))), e = Math.min(1, u), g = 1 - e; p = V(g * g * back[0] + 2 * g * e * a[0] + e * e * f[0], g * g * back[1] + 2 * g * e * a[1] + e * e * f[1], g * g * back[2] + 2 * g * e * a[2] + e * e * f[2]).slice(); if (u > 1) p = mix3(p, add(C.p, add(mul(fw, 0.30), add(mul(this.left, 0.05), V(0, -0.15, 0)))), smooth(1.2, 2.6, u)).slice();
      if (u > 0.72 && !q.out) { q.out = true; const o = this.hand(1).slice(); this.onLob && this.onLob(o, this.lobV(o, q).slice(), false, q.k); } if (u > 2.8) { this.lob = null; this.lobCd = ARMS[this.wpn].cd || 0.5; return; }
    }
    this.armTo(1, p, smooth(0, 0.18, q.t), q.s < 0 ? 1.8 : 3, norm(add(mul(this.left, -1), V(0, 0.3, 0)))); used[1] = 1; if (!used[0] && !this.hold[0] && q.s < 0.1) { this.armTo(0, add(C.p, add(mul(d, 0.50), add(mul(this.left, 0.10), V(0, 0.16, 0)))), 0.9 * smooth(0, 0.2, q.t), 1.2); used[0] = 1; }
  },
  // ---- постріл гравця: куля летить у те, що під прицілом; хитає — розкид більший
  shootArm(m, G, A) {
    const w = this.w, F = this.b[FARM + 2], C = this.b[CHEST], up = this.state === 'stand' || this.state === 'kneel'; let d = sub(A.at, m.p); d = len(d) < 0.9 ? A.d.slice() : norm(d).slice(); const spr = G.spr * (1 + (up ? 2.5 : 5) * (1 - this.calm) + 2 * Math.min(1, this.unstable) + 0.5 * Math.min(1, hyp(this.vel[0], this.vel[2]) / 3)) * (A.zoom ? 1 : 1.7);
    const u = norm(cross(d, UP)).slice(), v = cross(u, d).slice(); F.impulse(add(mul(d, -1.5), V(0, G.up, 0)), m.p); C.impulse(mul(d, -2 - G.up * 2 - (G.push || 0) * 0.5)); if (G.push) this.b[PELVIS].impulse(mul(d, -0.5 * G.push)); this.fired = (this.fired || 0) + 1; this.kb = Math.min(0.12, (this.kb || 0) + (G.kb || 0)); if (--this.mag[this.wpn] <= 0) this.reload(); let first = null, any = false;
    for (let i = 0; i < G.n_; i++) {
      const a = Math.random() * 6.283, r = spr * Math.sqrt(Math.random()) * (G.n_ > 1 && !i ? 0 : 1), e = norm(add(d, add(mul(u, Math.cos(a) * r), mul(v, Math.sin(a) * r)))).slice(), hit = tyreShot(w, m.p, e, w.ray(m.p, e, 70, { skip: this }), 70); if (hit && hit.ty !== undefined) hit.body.veh.pop(hit.ty); if (!i || (hit && !first)) first = hit; if (!hit) continue; const k = G.n_ > 1 ? clamp(1.25 - hit.t / 20, 0.3, 1) : 1, j = mul(e, G.J * k).slice(), h = hit.body.human;
      if (h) { if (h.kin && w.sim) w.sim.free(h); h.hit(hit.body.part, hit.p, j); any = true; h.onShoved && h.onShoved(this); } else if (hit.body.im) { hit.body.wake(); hit.body.impulse(mul(j, 0.6), hit.p); } if (i && this.onPellet) this.onPellet(hit);
    }
    if (any) this.hits_ = (this.hits_ || 0) + 1; this.onShot && this.onShot({ p: m.p, d }, first, this.wpn); return first;
  },
  // ---- спуск: ствол уже на цілі — постріл; магазин порожній — перезарядка
  trigger(dt, G, A) {
    if (!G || G.mode === 'grav' || G.mode === 'flame' || (A.shots <= 0 && !A.trig) || this.gunCd > 0 || this.gunU < 0.8) return; if (G.mag && this.mag[this.wpn] <= 0) { A.shots = 0; this.reload(); return; }
    const m = this.muzzle(), e = Math.acos(clamp(dot(m.d, norm(sub(A.at, m.p))), -1, 1)); A.w = (A.w || 0) + dt; if (G.spin && this.spn < 0.96) return; if (e < 0.22 || A.w > 0.35) { A.shots = Math.max(0, A.shots - 1); A.w = 0; this.gunCd = G.cd; if (G.mode === 'gun') this.shootArm(m, G, A); else { this.kb = Math.min(0.12, (this.kb || 0) + (G.kb || 0)); this.b[FARM + 2].impulse(V(0, G.up, 0), m.p); if (--this.mag[this.wpn] <= 0) this.rlT = G.mode === 'taser' ? 1 : 0.45; this.onFire && this.onFire(G, m, A); } }
  },
  // ---- дворучна зброя: у спокої ствол донизу впоперек тіла, на бігу — перед грудьми, у прицілі — від плеча; гойдається з кроком і важить
  gripArms(dt, used, C) {
    const G = ARMS[this.wpn], K = GRIP[G.two], A = this.aim, on = A && A.at && !(this.rl > 0), sp = hyp(this.vel[0], this.vel[2]), r = smooth(2.4, 4.4, sp), F = this.feet, lf = this.left; this.gunU = lerp(this.gunU || 0, on ? 1 : 0, damp(on ? 13 : 5, dt)); if (this.hold[1]) this.drop(1); const w = smooth(0.02, 0.95, this.gunU); this.gw = lerp(this.gw || 0, 1, damp(9, dt)); this.kb = (this.kb || 0) * Math.exp(-dt * 15); this.gunCd = Math.max(0, (this.gunCd || 0) - dt);
    { const a = F[0].pos, b = F[1].pos, d = clamp(((a[0] - b[0]) * this.fwd[0] + (a[2] - b[2]) * this.fwd[2]) / 0.6, -1, 1) * smooth(0.3, 1.2, sp); this.sw = lerp(this.sw || 0, d, damp(12, dt)); this.bb = lerp(this.bb || 0, clamp(-(this.vel[1] - this.vs[1]) * 0.045, -0.05, 0.05), damp(18, dt)); }
    const P = this.gpo || (this.gpo = Float64Array.from(K.ready)), rl = this.rl > 0 ? smooth(0, 0.22, 1 - this.rl / G.rl) * smooth(0, 0.16, this.rl / G.rl) : 0, sw = this.sw * (1 - 0.8 * rl), br = 0.006 * Math.sin(this.t * 1.7), ks = damp(10, dt); for (let k = 0; k < 6; k++) { let v = lerp(lerp(K.ready[k], K.run[k], r), PORT[k], rl); if (k === 0) v += sw * lerp(0.016, 0.050, r); else if (k === 1) v += br; else if (k === 2) v += -Math.abs(sw) * 0.02 * r; else if (k === 3) v += sw * lerp(0.05, 0.15, r); else if (k === 5) v -= sw * lerp(0.03, 0.10, r); P[k] += (v - P[k]) * ks; }
    let H = add(C.p, qrot(C.q, V(P[0], P[1] + this.bb, P[2]))).slice(), d = norm(qrot(C.q, V(P[3], P[4], P[5]))).slice();
    if (w > 0.001 && A && A.at) {
      const S = add(C.p, qrot(C.q, V(K.S[0], K.S[1], K.S[2]))).slice(), g = norm(sub(A.at, V(S[0], S[1] + G.mu, S[2]))).slice(), u = this.aimD || (this.aimD = g.slice()), k = damp(lerp(3, 22, smooth(0.2, 0.9, this.calm)), dt); for (let i = 0; i < 3; i++) u[i] += (g[i] - u[i]) * k; const l = len(u) || 1; for (let i = 0; i < 3; i++) u[i] /= l;
      const wob = 0.008 + 0.14 * (1 - this.calm) + 0.09 * Math.min(1, this.unstable), t = this.t, n = norm(add(u, add(mul(lf, wob * (Math.sin(t * 7.3) + 0.5 * Math.sin(t * 12.1))), V(0, wob * (Math.sin(t * 5.9 + 1) + 0.4 * Math.sin(t * 14)) + this.kb * 1.5, 0)))).slice(), h = mad(S, n, K.a - this.kb).slice(); H = mix3(H, h, w).slice(); d = norm(mix3(d, n, w)).slice();
    } else if (!on) this.aimD = null;
    if (used[1] || this.hold[1]) return; let loose = this.unstable > 0.8 || this.calm < 0.25;
    { const q = sub(this.hand(0), this.hand(1)); if (K.up) q[1] -= K.up; const l = len(q); if (!loose && !rl && !this.hold[0] && l > 0.05 && dot(q, d) < 0.35 * l) this.tgT = (this.tgT || 0) + dt; else if (this.tgT > 0) this.tgT = this.tgT > 0.18 ? this.tgT + dt : 0; if (this.tgT > 0.18) { // руки схрестились і зачепились: розвести в боки й узятися знову
      const u = this.tgT - 0.18; if (u > 0.55) this.tgT = 0; else { this.armTo(1, add(C.p, qrot(C.q, V(-0.30, -0.20, 0.10))).slice(), 1, 2, norm(add(V(0, -1, 0), mul(lf, -0.7))).slice()); used[1] = 1; if (!used[0]) { this.armTo(0, add(C.p, qrot(C.q, u < 0.22 ? V(0.34, -0.10, 0.12) : V(0.16, -0.02, 0.40))).slice(), 1, 2, norm(add(V(0, -1, 0), mul(lf, 0.6))).slice()); used[0] = 1; } this.gL = 0.5; const e = this.gd || (this.gd = d.slice()), k = damp(14, dt); for (let i = 0; i < 3; i++) e[i] += (d[i] - e[i]) * k; const n = len(e) || 1; for (let i = 0; i < 3; i++) e[i] /= n; return; } } }
    const L = mad(H, d, K.gap).slice(); if (K.up) L[1] += K.up; this.armTo(1, H, this.gw, lerp(1.35 + 0.65 * r, 2, w), norm(add(V(0, -1, 0), mul(lf, -lerp(0.75, 0.55, w)))).slice()); used[1] = 1;
    if (!used[0] && !this.hold[0] && this.armOff[0] < 0.2 && !loose) {
      let p = L; if (rl > 0) { const u = 1 - this.rl / G.rl, tube = G.two === 'tube', m = mad(H, d, tube ? 0.44 : 0.12).slice(), b = add(C.p, qrot(C.q, tube ? V(0.10, -0.05, 0.02) : V(0.17, -0.42, 0.08))).slice(); if (!tube) m[1] -= 0.10; const a = smooth(0.12, 0.26, u), c = smooth(0.34, 0.48, u), e = smooth(0.60, 0.72, u), z = smooth(0.82, 0.94, u); p = mix3(mix3(mix3(mix3(L, m, a), b, c), m, e), L, z).slice(); } // ліва кисть: зброя → магазин → пояс → магазин → зброя
      this.armTo(0, p, this.gw, lerp(1.4 + 0.7 * r, 2, w), norm(add(V(0, -1, 0), mul(lf, 0.45))).slice()); used[0] = 1; this.gL = rl > 0.02 ? 0.5 : 1; } else this.gL = 0.5;
    const e = this.gd || (this.gd = d.slice()), q = sub(this.hand(0), this.hand(1)); if (K.up) q[1] -= K.up; const l = len(q), k = damp(30, dt); let t = d; if (this.gL === 1 && l > 0.14) t = norm(add(mul(q, 0.65 / l), mul(d, 0.35))); for (let i = 0; i < 3; i++) e[i] += (t[i] - e[i]) * k; const n = len(e) || 1; for (let i = 0; i < 3; i++) e[i] /= n; // ствол лежить у долонях: напрям — від правої кисті до лівої
    if (on && A) this.trigger(dt, G, A);
  },
});
