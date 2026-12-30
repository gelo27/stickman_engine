// @ драбина
import { V, set3, add, sub, mul, mad, hyp, len, norm, clamp, lerp, smooth, wrapPi, damp, qmul, qconj, qrot, qX, qY, qZ, qnlerp, qlog } from '../../core/math.js';
import { Joint } from '../../physics/Joint.js';
import { TUNE, PELVIS, CHEST, UARM, FARM, SHIN, RIG, HIP_Y, HIP_X, TIP, L_TH, L_SH, ASSIST, PARTS, J_SP1, J_SP2, J_NECK, J_SHO, J_ELB, J_HIP, J_KNE } from '../rig.js';
import { Human } from '../Human.js';
import { GRC, HANG } from '../config.js';
import { waterAt } from '../../level/water.js';

// ============================================================================
//  3Г-2. ДРАБИНА. Положення рук і ніг — проста функція висоти c.s (у щаблях), тому застрягти в проміжній позі неможливо:
//  кінцівка, що не дотяглась, тягнеться далі, а тіло тим часом тримають інші. Рука йде разом із протилежною ногою.
//  Нагорі руки переходять на поручні, нога стає на виступ, тіло переступає через край; вниз — те саме навпаки, спиною вперед.
//  Координати: x — від площини драбини вглиб, l — ліворуч. Висота таза = y0 + s·step + G.yo
// ============================================================================
const LAD = { off: 0.32, hand: 0.19, foot: 0.10, slow: 2.6, fast: 4.4, ex: 1.05, exf: 0.75, turn: 0.85, grab: 0.5 };
const LK = [[0, -LAD.off, 0.29], [0.42, -0.15, 0.50], [0.74, 0.12, 0.79], [1, 0.26, 0.91]]; // вихід: фаза, x таза (від стіни), висота над виступом
Object.assign(Human.prototype, {
  ladAt(G, x, y, l) { const s = Math.sin(G.yaw), c = Math.cos(G.yaw); return [G.p[0] + s * x + c * l, y, G.p[1] + c * x - s * l]; },
  // щабель кінцівки k (0, 1 — руки, 2, 3 — ноги) при висоті s; ціле — стоїть, дробове — переноситься
  ladRung(k, s) { const i = Math.floor(s + 1e-6), u = s - i, p = k === 0 || k === 3 ? 0 : 1, mv = (i & 1) === p, G = this.hg.G, b = k < 2 ? i + G.hb - (mv ? 1 : 0) : i - G.fb + (mv ? 0 : 1); return mv ? b + 2 * (k < 2 ? smooth(0.03, 0.76, u) : smooth(0.08, 0.86, u)) : b; },
  // чи є поруч драбина: want — куди людина хоче йти
  findLadder(mode) {
    if (this.gr || this.grBy) return null; // руки зайняті людиною
    const P = this.b[PELVIS].p, C = this.b[CHEST].p, W = this.want, wl = hyp(W[0], W[1]); let best = null, bd = 9;
    for (const G of this.w.grips) {
      if (G.kind !== 'ladder') continue; const fx = Math.sin(G.yaw), fz = Math.cos(G.yaw), x = G.p[0] - P[0], z = G.p[1] - P[2]; if (x * x + z * z > 2.6) continue; const a = x * fx + z * fz, l = Math.abs(x * fz - z * fx), wf = (W[0] * fx + W[1] * fz) / (wl || 1), v = this.vel[0] * fx + this.vel[2] * fz;
      if (C[1] > G.y1 + 0.75) { if ((mode === 'walk' || mode === 'grab') && l < 0.5 && a < 0.05 && a > -(G.wx || 0.2) - 0.85 && wf < -0.7 && v > -2.8 && Math.abs(this.gy - G.y1) < 0.1 && this.calm > 0.75 && bd > 1) { bd = 1; best = { G, s: 0, dir: [fx, 0, fz], top: true }; } continue; } // згори: спиною вперед на драбину
      if (l > (mode === 'swim' ? 0.55 : LAD.grab) || a < -0.3 || C[1] < G.y0 + 0.5) continue; if (mode === 'swim') { const h = (G.p[0] - C[0]) * fx + (G.p[1] - C[2]) * fz; if (h > 0.62 || wf < 0.45) continue; } else { if (a > 0.5 + clamp(v, 0, 4) * 0.09 || fx * this.fwd[0] + fz * this.fwd[2] < (mode === 'walk' ? 0.35 : 0.2)) continue; if (mode === 'walk' && wf < 0.6) continue; }
      if (a < bd) { bd = a; best = { G, s: 0, dir: [fx, 0, fz] }; }
    }
    return best;
  },
  startLadder(g, mode) {
    this.release(); const G = g.G, P = this.b[PELVIS].p, d = g.dir; if (G.wx == null) { const r = this.w.ray(this.ladAt(G, -0.05, G.y1 - 0.12, 0), d, 1.2, { staticOnly: true }); G.wx = r ? clamp(r.t - 0.05, 0.02, 0.6) : 0.2; G.top = Math.round((G.y1 - G.y0) / G.step); G.hb = Math.max(2, Math.round(0.9 / G.step)); G.yo = G.hb * G.step - 0.91; G.fb = Math.max(2, Math.floor((0.92 - G.yo) / G.step)); G.ix = G.top - 2 + G.fb; } // кроки щаблів бувають різні: руки й ноги самі обирають, через скільки щаблів братися
    const c = this.hg = { G, dir: d, mode, lad: true, j: [null, null, null, null], over: [0, 0, 0, 0], cd: [0, 0, 0, 0], tr: [0, 0, 0, 0], sta: 1, off: 0, got: !!g.top, t: 0, q0: this.b[PELVIS].q.slice(), qc: this.b[CHEST].q.slice(), sv: 0, v: 0, wt: 0, tg: 0, wet: mode === 'swim', ex: 0, tu: 1, lag: 0, gp: null, s: 0, ph: 0 };
    c.s = clamp(Math.round((P[1] - G.yo - G.y0) / G.step), 1, G.ix); c.gp = this.feet.map(f => this.sole(f).slice());
    if (g.top) { c.s = G.ix; c.ex = 1; c.tu = 0; c.y0 = this.yaw; c.dy = wrapPi(G.yaw - this.yaw); c.p0 = P.slice(); if (Math.abs(c.dy) > 3) c.dy = (this.feet[0].swing ? -1 : 1) * Math.abs(c.dy); }
    this.go('hang', ''); this.vt[0] = this.vt[1] = 0; this.jump = false; this.airT = 0; this.onGrab && this.onGrab();
  },
  // куди кінцівці k: точка, чи стоїть на місці, чи це земля або виступ
  ladLimb(k, o) {
    const c = this.hg, G = c.G, sd = k & 1 ? -1 : 1, A = (G.ix & 1) === (k === 0 || k === 3 ? 0 : 1); o.flat = false; o.on = true;
    if (k < 2) {
      let y = G.y0 + this.ladRung(k, c.s) * G.step; const e = smooth(-0.3, -0.02, y - G.y1), r = this.ladRung(k, c.s); y = Math.min(y, G.y1 + 0.93 - (A ? 0.05 : 0)); o.on = Math.abs(r - Math.round(r)) < 1e-4 && c.ex < (A ? 0.66 : 0.74); o.free = c.ex >= (A ? 0.66 : 0.74) || c.tu < 1;
      o.p = this.ladAt(G, 0, y, sd * lerp(LAD.hand, 0.25, e)); o.rung = r; return o;
    }
    const f = this.feet[k - 2], w = G.wx, r = this.ladRung(k, c.s), X = w + (A ? 0.22 : 0.42), Y = G.y1 + TIP; let y = G.y0 + r * G.step + TIP * 0.7;
    if (c.tu < 1) { const e = smooth(A ? 0.55 : 0.03, A ? 0.97 : 0.47, c.tu), q = c.gp[k - 2], t = this.ladAt(G, X, Y, sd * 0.11); o.p = [lerp(q[0], t[0], e), Y + 0.09 * Math.sin(Math.PI * e), lerp(q[2], t[2], e)]; o.on = e === 0 || e === 1; o.flat = true; return o; }
    const u = A ? smooth(0.03, 0.42, c.ex) : smooth(0.50, 0.93, c.ex); // перенос ноги зі щабля на виступ
    if (u > 0) { const fw = smooth(0.35, 0.95, u), up = smooth(0, 0.55, u), x = lerp(-0.03, X, fw) - 0.16 * Math.sin(Math.PI * Math.min(1, u * 1.5)), h = lerp(y, Y + 0.11 * (1 - smooth(0.7, 1, u)), up); o.p = this.ladAt(G, x, h, sd * lerp(LAD.foot, 0.11, u)); o.on = u === 1; o.flat = u > 0.9; return o; }
    if (!c.got && !c.wet && c.t < 0.6 && c.gp[k - 2][1] < c.gy + 0.12) { o.p = c.gp[k - 2].slice(); o.p[1] = c.gy + TIP; o.flat = true; return o; } // поки жодна рука не взялась, стоїть на обох
    if (y - TIP < c.gy + 0.14 && c.gy > -50 && c.dep < 0.7) { const q = c.v > 0 || !c.gp || c.t < 0.5 ? c.gp && hyp(c.gp[k - 2][0] - this.b[PELVIS].p[0], c.gp[k - 2][2] - this.b[PELVIS].p[2]) < 0.4 && c.gp[k - 2] : null; o.p = q ? [q[0], c.gy + TIP, q[2]] : this.ladAt(G, -0.26, c.gy + TIP, sd * 0.11); o.on = Math.abs(r - Math.round(r)) < 1e-4; o.flat = true; return o; } // найнижчий «щабель» — земля
    o.on = Math.abs(r - Math.round(r)) < 1e-4; const m = r - Math.floor(r / 2) * 2, b = o.on ? 0 : Math.sin(Math.PI * clamp((r - this.ladRung(k, Math.floor(c.s + 1e-6))) / 2, 0, 1)); o.p = this.ladAt(G, -0.03 - 0.13 * b, y, sd * LAD.foot); return o;
  },
  laddering(dt) {
    const c = this.hg, w = this.w, G = c.G, P = this.b[PELVIS], C = this.b[CHEST], m = this.mass, d = c.dir, lf = [d[2], 0, -d[0]], W = this.want, wl = hyp(W[0], W[1]), O = this.lo_ || (this.lo_ = [0, 1, 2, 3].map(() => ({ p: null, on: true, flat: false, free: false, rung: 0 }))); c.t += dt;
    let v = W[0] * d[0] + W[1] * d[2]; if (Math.abs(v) < 0.4 * wl && this.rawF) v = this.rawF; v = Math.abs(v) > 0.3 ? Math.sign(v) : 0; if (v) for (const h of w.humans) if (h !== this && h.hg && h.hg.G === G && h.hg.got) { const q = h.hg.s + h.hg.ex * 4 - c.s - c.ex * 4; if (q * v > 0 && Math.abs(q) < 5.6) { v = 0; break; } } // на драбині хтось попереду: чекає
    c.v = v; // камера збоку: «вперед» — це вгору
    const str = smooth(0.06, 0.4, this.calm) * Math.min(1.25, TUNE.muscle) * (1 - 0.35 * Math.min(1, this.pain)), fast = smooth(2, 5, wl), g = w.groundAt(P.p[0], P.p[2], Math.min(P.p[1], G.y1 - 0.05), GRC).y; c.gy = c.ex > 0 ? -99 : g; c.dep = waterAt(P.p[0], P.p[2]) - g; const low = P.p[1] - g; this.gy = c.ex > 0.4 ? G.y1 : P.p[1] - Math.min(low, 1.1);
    for (const f of this.feet) { f.swing = true; f.gb = w.ground; } for (const b of this.b) if (b.part >= UARM) b.noStatic = true;
    const limb = k => k < 2 ? this.b[FARM + k * 2] : this.b[SHIN + (k - 2) * 2], tip = k => k < 2 ? this.hand(k) : this.tip(limb(k), TIP);
    // --- хвати
    let hands = 0, feet = 0, need = 0; const held = [0, 0, 0, 0], rv = len(this.vel);
    for (let k = 0; k < 4; k++) {
      const o = this.ladLimb(k, O[k]), H = limb(k), h = tip(k), p = o.p, e = sub(p, h).slice(), l = len(e), hurt = k < 2 ? this.armOff[k] > 0.1 : this.legWeak[k - 2] > 0.5; let J = c.j[k]; c.cd[k] = Math.max(0, c.cd[k] - dt); if (k < 2 && o.on && !o.free) need++;
      if (J && (!o.on || o.free || hurt || (k > 1 && o.flat))) { this.offGrip(k); J = null; }
      if (J) { J.fmax = (k < 2 ? HANG.grip * (c.t < 0.7 ? 1.5 : 1) : 1300) * Math.min(1.2, TUNE.muscle) * (0.3 + 0.7 * smooth(0.02, 0.2, this.calm)); const q = sub(p, J.la), n = len(q), z = Math.min(n, dt * 0.9); if (n > 1e-4) for (let i = 0; i < 3; i++) J.la[i] += q[i] * z / n; /* долоня доповзає до щабля, а не стрибає */ c.over[k] = len(J.pi) / w.h > J.fmax * 0.97 ? c.over[k] + dt : 0; if (c.over[k] > (k < 2 ? 0.16 : 0.1)) { this.offGrip(k); c.cd[k] = 0.3; c.over[k] = 0; } else { held[k] = 1; k < 2 ? hands++ : feet++; } continue; }
      if (hurt || o.free || (k > 1 && c.wet && (!c.got || c.t - c.tg < 0.35))) continue; if (k > 1 && o.flat && o.on) { const S = this.sole(this.feet[k - 2]); H.noStatic = false; if (H.tipT < 0.05 && S[1] < p[1] - TIP + 0.05) { held[k] = 2; feet++; continue; } }
      const B = k < 2 ? C : P, hv = H.velAt(h), q = k < 2 ? 480 : 750, mx = k < 2 ? (c.got ? 105 : c.wet ? 70 : 110 + 25 * Math.min(6, rv)) : 150, vy = c.vy || 0; let f = V(e[0] * q - (hv[0] - this.vel[0] * 0.5) * 13, e[1] * q - (hv[1] - vy) * 13, e[2] * q - (hv[2] - this.vel[2] * 0.5) * 13); const fl = len(f); if (fl > mx) f = mul(f, mx / fl); this.inner(H, h, B, f);
      if (!o.on || c.cd[k] > 0 || (k > 1 && o.flat)) { c.tr[k] = 0; continue; } c.tr[k] += dt; if (l < (c.got ? 0.07 + Math.min(0.17, c.tr[k] * 0.25) : 0.12 + 0.012 * Math.min(6, rv))) { const at = mad(h, e, l > 0.1 ? 0.3 : 0).slice(), j = new Joint(w.ground, H, { type: 'point', la: at, lb: k < 2 ? [0, RIG.handY - PARTS[FARM][1][1], 0] : [0, TIP - PARTS[SHIN][1][1], 0], fmax: k < 2 ? HANG.grip : 1300 }); w.addJoint(j); c.j[k] = j; c.tr[k] = 0; held[k] = 1; if (k < 2) { hands++; if (!c.got) { c.got = true; c.tg = c.t; } this.onGrab && this.onGrab(); } else feet++; }
    }
    const fa = (G.ix & 1) ? 2 : 3, firm = c.ex > 0.4 && held[fa] > 0; c.off = hands || firm || c.tu < 1 ? 0 : c.off + dt;
    // --- зрив, стрибок, схід на землю
    if (this.nm.dead || this.nm.zap || this.stun > 0 || this.calm < 0.06 || c.off > (c.got ? 0.32 : 0.8)) { const fine = !c.got && this.calm > 0.6 && !this.nm.dead; this.hangEnd(fine ? '' : 'grip', fine ? 2 : 0); return; }
    if (this.jump && c.got && c.t > 0.35 && c.ex < 0.3) { this.jump = false; P.impulse(mul(d, -90)); C.impulse(mul(d, -70)); this.hangEnd('', 2); return; } this.jump = false;
    if (c.ex <= 0 && c.t > 0.25 && low < 1.02 && c.dep < 0.9 && (v < 0 || (!v && wl > 0.4))) { this.hangEnd('', 1); return; }
    // --- висота: рівномірно, повільніше, коли тіло відстає або рука ще не взялась
    const rate = lerp(LAD.slow, LAD.fast, fast) * lerp(0.6, 1, str), slack = clamp(1.6 - Math.abs(c.lag) * 7, 0.12, 1) * (need > hands ? 0.4 : 1); let sv = 0;
    if (c.tu < 1) { c.tu = Math.min(1, c.tu + dt / LAD.turn); }
    else if (c.ex > 0 || (c.s >= G.ix - 1e-3 && v > 0)) { const T = lerp(LAD.ex, LAD.exf, fast), go = v > 0 ? 1 : v < 0 ? -1 : c.ex > 0.45 ? 1 : -1; c.ex = clamp(c.ex + go * dt / T * slack * (c.ex > 0.42 && c.ex < 0.5 && go > 0 && !firm && (c.fw = (c.fw || 0) + dt) < 0.5 ? 0.1 : 1), 0, 1); c.s = G.ix; c.sv = 0; }
    else if (c.got) { const near = Math.abs(c.s - Math.round(c.s)) < 0.04; if (near && v && hands < 2 && c.wt < 1) { c.wt += dt; v = 0; } else if (!near) c.wt = 0; sv = v ? v * rate * slack : clamp((Math.round(c.s) - c.s) * 7, -2.4, 2.4) * slack; c.sv = lerp(c.sv, sv, damp(14, dt)); c.s = clamp(c.s + c.sv * dt, 1, G.ix); if (!v && Math.abs(c.s - Math.round(c.s)) < 0.02) c.s = Math.round(c.s); }
    // --- де має бути таз
    let x = -LAD.off, y = G.y0 + c.s * G.step + G.yo, vy = c.sv * G.step, vx = 0, lean = 0.12, yaw = G.yaw, sw = 0, l = 0; const ph = c.s - Math.floor(c.s), sd = (Math.floor(c.s + 1e-6) & 1) ? -1 : 1;
    if (c.ex > 0) { let i = 0; while (i < 2 && c.ex > LK[i + 1][0]) i++; const K = LK.map((q, j) => j ? q : [0, q[1], (G.fb - 2) * G.step + G.yo]), a = K[i], b = K[i + 1], T = b[0] - a[0], s = (c.ex - a[0]) / T, s2 = s * s, s3 = s2 * s, tan = (n, q) => n === 0 || n === 3 ? (n ? [0.5, 0.25] : [0.2, 0.7])[q - 1] : ((K[n + 1][q] - K[n - 1][q]) / (K[n + 1][0] - K[n - 1][0])), H = q => (2 * s3 - 3 * s2 + 1) * a[q] + (s3 - 2 * s2 + s) * T * tan(i, q) + (3 * s2 - 2 * s3) * b[q] + (s3 - s2) * T * tan(i + 1, q), D = c.exP == null ? 0 : (c.ex - c.exP) / dt; x = H(1) + G.wx * smooth(0, 1, c.ex); y = G.y1 + H(2); vx = D * (0.58 + G.wx); vy = D * 0.67; lean = 0.12 + 0.24 * Math.sin(Math.PI * Math.min(1, c.ex * 1.15)) - 0.08 * c.ex; }
    else { sw = Math.sin(Math.PI * ph) * sd; l = -0.025 * sw; } c.exP = c.ex; let t = this.ladAt(G, x, y, l); if (c.tu < 1) { const e = smooth(0, 1, c.tu); yaw = c.y0 + c.dy * e; t = [lerp(c.p0[0], t[0], e), lerp(c.p0[1], t[1], e), lerp(c.p0[2], t[2], e)]; lean = 0.04; }
    c.lag = t[1] - P.p[1]; c.vy = vy; const mount = c.t < 0.6 && c.tu >= 1 && c.ex < 0.9, bu = Math.min(1, this.buoy || 0), lim = mount ? clamp(rv * 5, 8, 16) : 7, cl = (a, q) => clamp(a, -q, q), k = mount ? lerp(40, 75, c.t / 0.6) : 75, kd = 13, gnd = !hands && c.ex <= 0 && c.dep < 0.7 && low < 1.15, ty = gnd ? Math.max(t[1], Math.min(P.p[1], 0.9 + g)) : t[1];
    const fx = cl((t[0] - P.p[0]) * k - (this.vel[0] - d[0] * vx) * kd, lim), fz = cl((t[2] - P.p[2]) * k - (this.vel[2] - d[2] * vx) * kd, lim), fy = clamp(9.81 * (1 - bu) + cl((ty - P.p[1]) * k, 8) - (this.vel[1] - vy) * kd, -5 * bu, 20);
    if (mount && !c.wet) { const cx = (G.p[0] - C.p[0]) * d[0] + (G.p[1] - C.p[2]) * d[2] - 0.27, cv = C.v[0] * d[0] + C.v[2] * d[2], a = clamp(cx * 70 - cv * 13, -22, 4) * smooth(0.75, 0.45, cx + 0.27) * 24 * str; C.force(mul(d, a)); } // набіг на драбину: груди гальмують руками об стійки, а не падають на щаблі
    // --- опори: руки на щаблях чи поручнях, ноги на щаблях, землі або виступі
    this.supBegin(); const one = hands === 1 ? 1.5 : 1.15; for (let i = 0; i < 2; i++) if (held[i]) { const h = this.hand(i); this.supAdd(this.b[FARM + i * 2], h, HANG.arm * one * str, 1.6, C, h, 50 + i); }
    for (let i = 0; i < 2; i++) { const f = this.feet[i]; f.yaw = yaw; if (held[2 + i] === 1) { const h = tip(2 + i); this.supAdd(this.b[SHIN + i * 2], h, 1300 * str * (1 - 0.6 * this.legWeak[i]), 1.2, P, h, 60 + i); } else if (held[2 + i] === 2 || (gnd && f.b.tipT < 0.05)) this.supLeg(f, 1600 * str * (1 - 0.6 * this.legWeak[i])); }
    const ez = smooth(0, c.wet ? 0.7 : 0.4, c.t), q = qY(yaw), qa = qmul(q, qmul(qZ(0.05 * sw), qX(lean))).slice(), qb = qmul(q, qmul(qmul(qY(-0.07 * sw), qZ(-0.06 * sw)), qX(lean + (c.ex > 0 ? 0.1 : -0.02)))).slice(), Qa = c.tu < 1 ? qa : qnlerp(c.q0, qa, ez).slice(), Qb = c.tu < 1 ? qb : qnlerp(c.qc, qb, ez).slice(), hp = ASSIST * TUNE.assist * 2 * str;
    if (this.sn) { const T = this.trunkMoment(Qa, Qb, 80, 13), tl = len(T); this.supSolve(V(fx * m, fy * m, fz * m), mul(T, Math.min(1, 220 / Math.max(tl, 1))), hp, 1.6); this.supApply(); } else if (c.wet) { const f = V(fx * m, (fy - 9.81 * (1 - bu)) * m, fz * m), n = len(f), g = n > 230 ? mul(f, 230 / n).slice() : f.slice(); C.force(mul(g, 0.55)); P.force(mul(g, 0.45)); } /* у воді підгрібає, поки рука не дістала щабля */ { const r = c.wet && ez < 1 ? Math.max(hp * 0.6, 130 * str) : hp * 0.6; this.rootSet(this.root, Qa, 520, 60, r); this.rootSet(this.rootC, Qb, 460, 55, r); }
    const rel = qlog(qmul(qconj(Qa), Qb)), hs = qmul(qY(rel[1] / 2), qmul(qZ(rel[2] / 2), qX(rel[0] / 2))); this.set(J_SP1, hs, 0.8); this.set(J_SP2, hs, 0.8); const out = this.ik || (this.ik = {});
    for (let i = 0; i < 2; i++) {
      const s = i ? -1 : 1, a = O[i], r = a.p.slice(); if (this.armOff[i] < 0.1) { if (a.free) { const u = Math.sin(this.t * 2.3 + i * 2) * 0.05; this.set(J_SHO + i * 2, qmul(qZ(s * (0.22 + u)), qX(-0.25)), 0.6); this.set(J_ELB + i * 2, qX(-0.5), 0.6); } else { if (!a.on) { const e = 0.10 * Math.sin(Math.PI * clamp(ph / 0.76, 0, 1)); r[0] -= d[0] * e; r[2] -= d[2] * e; } this.armTo(i, r, 0.96, held[i] ? 0.8 : 1.5, norm(add(add(mul(d, -0.45), V(0, -0.65, 0)), mul(lf, s * (0.55 + 0.3 * c.ex))))); } }
      const o = O[2 + i], sp = c.ex > 0 ? 0.22 : 0.5; set3(this.feet[i].pos, o.p); this.feet[i].pos[1] -= TIP; set3(this.feet[i].plant, this.feet[i].pos); const fw = c.tu < 1 ? [Math.sin(yaw), 0, Math.cos(yaw)] : d; this.limb(P, V(s * HIP_X, HIP_Y - 0.97, 0), o.p, L_TH, L_SH, norm(add(add(mul(fw, 0.9), V(0, 0.3, 0)), mul(lf, s * sp))), 1, out); { const kk = c.wet && ez < 1 ? lerp(0.06, 0.6, ez * ez) : 0.6; this.set(J_HIP + i * 2, out.q, kk, 0.85); this.set(J_KNE + i * 2, qX(out.a), kk, 0.85); } /* у воді ноги опускаються плавно, інакше тулуб кидає вниз */
    }
    const cf = qrot(C.q, V(0, 0, 1)); this.yaw = wrapPi(this.yaw + clamp(wrapPi(Math.atan2(cf[0], cf[2]) - this.yaw) * 10, -7, 7) * dt); this.measure(); this.head(dt, 1); if (!this.look && c.ex <= 0 && v) this.set(J_NECK, qX(v > 0 ? -0.35 : 0.45), 0.8); this.tone = lerp(0.3, 1, str); this.flush(dt, this.tone);
    if (c.ex >= 1 && c.tu >= 1 && v >= 0) { for (const f of this.feet) f.b.noStatic = false; if (held[2] === 2 || held[3] === 2 || (c.end = (c.end || 0) + dt) > 0.4) { for (const b of this.b) b.noStatic = false; this.hangEnd('', 1); this.calm = Math.max(this.calm, 0.9); this.rise = null; this.rt = 0.3; return; } }
    this.sub = !c.got ? 'хапається' : c.tu < 1 ? 'стає на драбину' : c.ex > 0 ? (v < 0 ? 'стає на драбину' : 'вилазить нагору') : v > 0 ? 'лізе вгору' : v < 0 ? 'злазить' : 'стоїть на драбині';
  },
});
