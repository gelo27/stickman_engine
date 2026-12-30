// @ лук у руках
import { Z3, V, set3, add, sub, mul, mad, dot, cross, hyp, len, norm, mix3, clamp, lerp, smooth, damp, qrot } from '../../core/math.js';
import { HEAD, FARM, SHO_Y, SHO_X, L_UA, L_FA, UP } from '../../human/rig.js';
import { Human } from '../../human/Human.js';
import { ARW, AD_, bowAim } from '../bowConfig.js';
import { ARMS } from '../weapons.js';

Object.assign(Human.prototype, {
  bowV(d) { return lerp(ARW.v0, ARW.v1, clamp(d, 0, 1)); },
  bowOff() { const B = this.bow; if (B) { B.w = B.d = B.rel = B.held = 0; B.n = 0.35; B.tap = B.cx = B.was = false; } this.wa.fill(0); },
  // ---- лук: ліва рука виставляє його в ціль, права бере стрілу з-за плеча, кладе на тятиву й тягне до щоки; відпустив кнопку — постріл
  bowArms(dt, used, C) {
    const G = ARMS[this.wpn], B = this.bow || (this.bow = { w: 0, d: 0, n: 0.35, rel: 0, held: 0, wait: 0, tap: false, cx: false, was: false, u: Z3(), g: Z3(), at: Z3(), v: Z3(), tv: Z3(), th: null }), A = this.aim, rl = this.rl > 0, on = !!(A && A.at) && (this.calm > 0.2), wa = this.wa, lf = this.left; if (this.hold[0]) this.drop(0); if (this.hold[1]) this.drop(1);
    B.w = lerp(B.w, on ? 1 : 0, damp(on ? 12 : 5, dt)); this.gunU = B.w; this.kb = (this.kb || 0) * Math.exp(-dt * 9); used[0] = 1; const w = smooth(0.02, 0.9, B.w); if (!on) { B.tap = false; B.n = Math.min(B.n, 0.35 + 0.65 * B.w); }
    B.rel = Math.max(0, B.rel - dt); if (rl) B.n = 0; else if (on && B.rel <= 0.06 && this.mag[this.wpn] > 0) B.n = Math.min(1, B.n + dt / ARW.nock); if (on && A.shots > 0) { if (!(B.d > 0)) B.tap = true; A.shots = 0; } if (B.cx && !(on && A.trig)) B.cx = false; if (B.cx) B.tap = false; if (on && B.tap && A.hold != null) A.hold = Math.max(A.hold, 0.6);
    const pull = on && !B.cx && B.n >= 1 && B.w > 0.7 && (A.trig || B.tap); if (pull) { if (!(B.d > 0) && this.onDraw) this.onDraw(); B.d = Math.min(1, Math.max(0.001, B.d + dt / ARW.T * lerp(1.35, 0.6, B.d) * lerp(0.6, 1, this.calm) * (this.inj[0] > 0 || this.inj[1] > 0 ? 0.6 : 1))); B.was = true; B.held = B.d >= 1 ? B.held + dt : 0; } else if (B.d > 0 && !(on && B.was && !B.cx && !A.trig)) { B.d = Math.max(0, B.d - dt / 0.22); B.was = false; B.held = 0; }
    wa[0] = w; wa[1] = B.d; wa[2] = w > 0.12 ? B.n : 0; if (w < 0.003) { this.aimD = null; if (rl) this.quiver(1 - this.rl / G.rl, used, C, null); return; }
    const sh = add(C.p, qrot(C.q, V(SHO_X, SHO_Y - 1.33, 0))).slice(), sr = add(C.p, qrot(C.q, V(-SHO_X, SHO_Y - 1.33, 0))).slice(), hd = this.b[HEAD].p, tired = smooth(ARW.tire, ARW.tire + 3, B.held), at = on ? A.at : null; if (at) { const T = B.at; set3(T, at); if (A.h) { const h = A.h, v = B.tv, f = B.th === h ? damp(6, dt) : 1; B.th = h; for (let i = 0; i < 3; i++) v[i] += (h.vel[i] - v[i]) * f; const V1 = this.bowV(Math.max(B.d, ARW.tap)); bowAim(sh, T, V1, B.v); const t = Math.max(0, AD_[1] - 0.6 / V1); T[0] += v[0] * t; T[1] += clamp(v[1], -3, 3) * t * 0.5; T[2] += v[2] * t; } else B.th = null; bowAim(V(sh[0], sh[1] + 0.12, sh[2]).slice(), T, this.bowV(Math.max(B.d, ARW.tap)), B.v); } // рухома ціль — з випередженням
    const u = this.aimD || (this.aimD = B.v.slice()), k = damp(lerp(3, 20, smooth(0.2, 0.9, this.calm)), dt); for (let i = 0; i < 3; i++) u[i] += (B.v[i] - u[i]) * k; { const l = len(u) || 1; for (let i = 0; i < 3; i++) u[i] /= l; }
    const wob = 0.003 + 0.13 * (1 - this.calm) + 0.07 * Math.min(1, this.unstable) + 0.018 * tired, t = this.t, n = norm(add(u, add(mul(lf, wob * (Math.sin(t * 6.1) + 0.5 * Math.sin(t * 11.3))), V(0, wob * (Math.sin(t * 5.2 + 1) + 0.4 * Math.sin(t * 13)) + 0.03 * this.kb, 0)))).slice();
    const rt = norm(cross(n, UP)).slice(), an = this.anchor(sr, hd, n, rt).slice(), ext = lerp(0.43, (L_UA + L_FA) * 0.992, smooth(0, 0.55, B.d + (B.rel > 0 ? 1 : 0))), e = sub(an, sh), b = dot(e, n), q = b * b - dot(e, e) + ext * ext, L = q > 0 ? Math.sqrt(q) - b : 0.5, H = mad(an, n, L).slice(), full = L, s = lerp(ARW.brace, full, B.d); // стріла лежить на прямій щока → кисть лука, далі — у ціль
    H[1] -= ARW.rest; this.armTo(0, H, w, 2.2, norm(add(V(0, -0.55, 0), mul(lf, 0.8))).slice()); const st = mad(mad(H, UP, ARW.rest), n, -s).slice(); // тятива під пальцями
    let hr = st; if (B.rel > 0) { const r = B.rel / 0.3; hr = add(mad(an, n, -0.10 * smooth(0, 0.5, 1 - r)), mul(rt, 0.06)).slice(); } // відпустив: рука за інерцією йде назад повз вухо
    if (rl) this.quiver(1 - this.rl / G.rl, used, C, st, w); else if (B.n < 1 && B.rel <= 0) this.quiver(B.n, used, C, st, w); else { this.armTo(1, hr, w, 2.2, this.drawElbow(sr, hr, n, rt, smooth(0.35, 0.9, B.d))); used[1] = 1; }
    const d = this.gd || (this.gd = n.slice()), kk = damp(28, dt); for (let i = 0; i < 3; i++) d[i] += (n[i] - d[i]) * kk; const l = len(d) || 1; for (let i = 0; i < 3; i++) d[i] /= l; this.gL = w > 0.35 ? 1 : 0; this.gunCd = Math.max(0, (this.gunCd || 0) - dt);
    if (B.d > 0 && B.was && !B.cx && on && !A.trig && (!B.tap || B.d >= ARW.tap)) { const o = mad(this.hand(0).slice(), UP, ARW.rest).slice(), g = norm(sub(o, this.hand(1))), c = dot(g, n); B.wait += dt; if (c > 0.985 || B.wait > 0.3) this.loose(o, n, at, B, C); }
  },
  // куди дивиться лікоть руки, що тягне: на висоту кисті й назад, щоб передпліччя продовжувало стрілу, а не стирчало вгору
  // куди доходить кисть при повному натягу: біля щелепи й саме там, де лікоть стає точно на продовження стріли
  anchor(o, hd, n, rt) {
    const a = add(add(hd, mul(rt, 0.112)), V(0, -ARW.chin, 0)).slice(), p = sub(mad(mad(a, n, -L_FA), UP, ARW.elb), o).slice(), b = dot(p, n), c = dot(p, p) - L_UA * L_UA, q = b * b - c; return mad(a, n, clamp(-b - Math.sqrt(Math.max(0, q)), ARW.jaw[0], ARW.jaw[1]));
  },
  drawElbow(o, h, n, rt, w) {
    if (w >= 1) return sub(mad(mad(h, n, -L_FA), UP, ARW.elb), o).slice(); const d = sub(h, o).slice(), l = len(d) || 1, u = mul(d, 1 / l).slice(), c = clamp((L_UA * L_UA + l * l - L_FA * L_FA) / (2 * L_UA * l), -1, 1), r = L_UA * Math.sqrt(1 - c * c), e = norm(sub(UP, mul(u, u[1]))).slice(), g = cross(u, e).slice(), y = clamp((d[1] - n[1] * L_FA * 0.6 + ARW.elb - u[1] * c * L_UA) / Math.max(0.02, r * e[1]), -0.95, 0.95), k = Math.sqrt(1 - y * y) * (dot(g, rt) - dot(g, n) > 0 ? 1 : -1); const f = add(mul(e, y), mul(g, k)).slice(); if (!(w > 0)) return f; const z = sub(mad(mad(h, n, -L_FA), UP, ARW.elb), o).slice(), t = norm(sub(z, mul(u, dot(z, u)))).slice(); return mix3(f, t, w);
  },
  // права рука: від тятиви до сагайдака за плечем і назад зі стрілою (u 0…1); без st — лише до сагайдака
  quiver(u, used, C, st, w = 1) {
    const R = add(C.p, qrot(C.q, V(-SHO_X, SHO_Y - 1.33, 0))).slice(), lf = this.left, q = add(C.p, qrot(C.q, V(-0.13, 0.30, -0.16))).slice(), m = add(R, add(mul(this.fwd, 0.14), add(mul(lf, -0.24), V(0, 0.16, 0)))).slice(), z = add(R, add(mul(this.fwd, 0.30), V(0, -0.05, 0))).slice(), e = st || z; let p; if (u < 0.36) { const a = smooth(0, 0.36, u); p = mix3(mix3(e, m, a), mix3(m, q, a), a); } else if (u < 0.5) p = q; else { const a = smooth(0.5, 1, u); p = mix3(mix3(q, m, a), mix3(m, e, a), a); }
    this.armTo(1, p.slice(), w * (st ? 1 : smooth(0, 0.12, u) * smooth(1, 0.9, u)), 2, norm(add(mul(lf, -0.9), add(V(0, 0.25, 0), mul(this.fwd, -0.2)))).slice()); used[1] = 1;
  },
  loose(o, n, at, B, C) { // тятива зривається: стріла набирає швидкість за силою натягу
    const u = B.d, v = this.bowV(u), sp = (0.0012 + 0.05 * (1 - this.calm) + 0.03 * Math.min(1, this.unstable) + 0.0025 * Math.min(1, hyp(this.vel[0], this.vel[2]) / 3) + 0.01 * smooth(ARW.tire, ARW.tire + 3, B.held)), T = at || mad(o, n, 30), d = Z3(); bowAim(o, B.at[0] || B.at[2] ? B.at : T, v, d); const a = Math.random() * 6.283, r = sp * Math.sqrt(Math.random()), x = norm(cross(d, UP)).slice(), y = cross(x, d).slice(), g = norm(add(d, add(mul(x, Math.cos(a) * r), mul(y, Math.sin(a) * r)))).slice();
    B.d = 0; B.n = 0; B.rel = 0.3; B.wait = 0; B.held = 0; B.tap = B.was = false; this.kb = 1; this.fired = (this.fired || 0) + 1; this.b[FARM].impulse(mul(n, 0.8 * u)); C.impulse(mul(n, -2.5 * u)); if (--this.mag[this.wpn] <= 0) this.reload(); this.onLoose && this.onLoose(o, g, v, u);
  },
});
