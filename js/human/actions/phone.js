// @ смартфон: куди тягнуться руки й голова, коли людина гортає, говорить, знімає, робить селфі
import { Z2, Z3, V, Q, set3, add, sub, hyp, norm, clamp, lerp, damp, qmul, qrot, qX, qY, qnlerp, qconj } from '../../core/math.js';
import { CHEST, HEAD, UARM, FARM, SHO_X, SHO_Y, ELB_Y, L_UA, L_FA, PARTS, RIG } from '../rig.js';
import { Human } from '../Human.js';

const PHG_ = [Z3(), Z3()], PHB_ = { p: Z3(), q: [0, 0, 0, 1] }, PHO_ = {}; // цілі рук, тіло із запису ходи, відповідь IK

// Усе рахується у власних осях людини [ліворуч, угору, вперед] від центру грудей — однаково для фізики й для запису ходи.
// p.l — згладжені цілі рук, p.w — наскільки рука зайнята, p.k — 0 телефон у кишені, 1 дістав; p.lk — куди дивиться, p.hw і p.ha — нахил голови в записі ходи, p.pc — лікоть «як при розмові»
Object.assign(Human.prototype, {
  phoneGoal(p, hx, hy, hz) { // куди хоче кожна рука; null — рука вільна. hx, hy, hz — голова відносно грудей
    const i = p.i, s = i ? -1 : 1, t = p.t, a = PHG_[i], b = PHG_[1 - i], R = p.goal; R[0] = R[1] = null; const put = (o, x, y, z) => { o[0] = x; o[1] = y; o[2] = z; };
    if (p.gs !== '' && p.k <= 0) return this.talkGoal(p, hx, hy, hz, R, PHG_[0], PHG_[1]); if (!p.mode || p.k < 0.4) { if (p.k > 0) { put(a, s * 0.19, -0.40, 0.03); R[i] = a; } return R; }
    if (p.mode === 'tap') { const q = 0.006 * Math.sin(t * 1.7), n = Math.max(0, Math.sin(t * p.rt) + 0.5 * Math.sin(t * p.rt * 0.37 + 1)) ** 3; put(a, s * (p.duo ? 0.05 : 0.07), 0.015 + q + (p.duo ? 0 : 0.008 * n), 0.29); R[i] = a; if (p.duo) { put(b, -s * 0.035 + 0.018 * Math.sin(t * 2.3), 0.045 + 0.02 * Math.sin(t * 1.1) - 0.016 * Math.min(1, n), 0.235 + 0.018 * Math.min(1, n)); R[1 - i] = b; } }
    else if (p.mode === 'call') { put(a, hx + s * 0.18, hy - 0.01, hz + 0.015); R[i] = a; if (p.talk && Math.sin(t * 0.55 + p.rt) > 0.05) { put(b, -s * (0.23 + 0.04 * Math.sin(t * 2.1)), -0.04 + 0.06 * Math.sin(t * 3.7) + 0.03 * Math.sin(t * 5.9), 0.27 + 0.04 * Math.sin(t * 2.9 + 1)); R[1 - i] = b; } }
    else if (p.mode === 'film') { const d = p.dir, w = 0.006 * Math.sin(t * 1.3), e = p.duo ? 0.40 : 0.38, x = hx + d[0] * e, y = hy - 0.07 + d[1] * e + w, z = hz + d[2] * e; if (p.duo) { put(a, x + s * 0.085 * d[2], y, z - s * 0.085 * d[0]); put(b, x - s * 0.085 * d[2], y, z + s * 0.085 * d[0]); R[1 - i] = b; } else put(a, x + s * 0.05, y, z); R[i] = a; }
    else if (p.mode === 'selfie') { put(a, s * (0.17 + p.v[0]), 0.30 + p.v[1], 0.45); R[i] = a; if (p.v[2] > 0) { put(b, -s * (0.19 + 0.01 * Math.sin(t * 6)), hy - 0.05, 0.19); R[1 - i] = b; } } // друга рука — «перемога» біля обличчя
    return R;
  },
  phoneTick(dt, C, H, q) { // згладити: рука пливе з кишені до пози й між позами, без стрибків
    const p = this.ph, sn = Math.sin(this.yaw), cs = Math.cos(this.yaw), dx = H[0] - C[0], dz = H[2] - C[2]; p.t += dt; p.pc += ((p.mode === 'call' ? 1 : 0) - p.pc) * damp(6, dt); const hx = dx * cs - dz * sn, hy = H[1] - C[1], hz = dx * sn + dz * cs;
    if (p.at !== null) { const x = p.at[0] - H[0], y = p.at[1] - H[1], z = p.at[2] - H[2], l = hyp(x, y, z) || 1; let a = clamp(Math.atan2(x * cs - z * sn, x * sn + z * cs), -0.6, 0.6), b = clamp(Math.asin(y / l), -0.45, 0.9); const f = damp(5, dt); p.ang[0] += (a - p.ang[0]) * f; p.ang[1] += (b - p.ang[1]) * f; a = p.ang[0]; b = p.ang[1]; p.dir[0] = Math.sin(a) * Math.cos(b); p.dir[1] = Math.sin(b); p.dir[2] = Math.cos(a) * Math.cos(b); }
    const G = this.phoneGoal(p, hx, hy, hz); for (let i = 0; i < 2; i++) { const g = G[i], l = p.l[i]; if (g) { if (p.w[i] < 0.02) set3(l, g); else { const f = damp(p.mode === 'tap' && i !== p.i ? 14 : 8, dt); for (let j = 0; j < 3; j++) l[j] += (g[j] - l[j]) * f; } } p.w[i] += ((g ? 1 : 0) - p.w[i]) * damp(g ? 7 : 5, dt); if (!g && p.w[i] < 0.01) p.w[i] = 0; }
    const l = p.l[p.i]; if (p.gs !== '' && p.k <= 0) this.talkLook(p, dt, H, sn, cs); else if (p.mode === 'film' && p.at !== null) set3(p.lk, p.at); else this.phoneAt(C, l, p.lk); void q;
  },
  phoneAt(C, l, o) { const s = Math.sin(this.yaw), c = Math.cos(this.yaw); o[0] = C[0] + l[0] * c + l[2] * s; o[1] = C[1] + l[1]; o[2] = C[2] + l[2] * c - l[0] * s; return o; },
  phonePole(i) { if (this.ph.gs === 'hips') return this.talkPole(i); const s = i ? -1 : 1, p = this.ph, c = i === p.i ? p.pc : 0, f = lerp(-0.15, 0.45, c), a = s * lerp(0.4, 0.75, c), L = this.yaw; return norm(V(Math.cos(L) * a + Math.sin(L) * f, lerp(-1, -0.7, c), Math.cos(L) * f - Math.sin(L) * a)).slice(); },
  phoneArms(dt, used, C) { // справжня фізика: цілі м'язам; зайняту чи поранену руку не чіпає
    const p = this.ph; p.kt = this.t; this.phoneTick(dt, C.p, this.b[HEAD].p, C.q); for (let i = 0; i < 2; i++) { if (p.w[i] <= 0 || used[i] || this.hold[i] || this.armOff[i] > 0.3) continue; this.armTo(i, this.phoneAt(C.p, p.l[i], Z3()), p.w[i], 1.15, this.phonePole(i)); if (p.w[i] > 0.15) used[i] = 1; }
  },
  phoneKin(O, dt) { // запис ходи: ті самі цілі, але руки й голова ставляться просто в позу O (12 тіл по 7 чисел)
    const p = this.ph, c = CHEST * 7, h = HEAD * 7, B = PHB_; for (let j = 0; j < 3; j++) B.p[j] = O[c + j]; for (let j = 0; j < 4; j++) B.q[j] = O[c + 3 + j]; if (dt > 0) this.phoneTick(dt, B.p, [O[h], O[h + 1], O[h + 2]], B.q);
    const put = (k, x, q) => { const o = k * 7; for (let j = 0; j < 3; j++) O[o + j] = x[j]; for (let j = 0; j < 4; j++) O[o + 3 + j] = q[j]; };
    for (let i = 0; i < 2; i++) { const w = p.w[i]; if (w <= 0) continue; const s = i ? -1 : 1, u = UARM + i * 2, f = FARM + i * 2, S = add(B.p, qrot(B.q, V(s * SHO_X, SHO_Y - PARTS[CHEST][1][1], 0))).slice(); this.limb(B, V(s * SHO_X, SHO_Y - PARTS[CHEST][1][1], 0), this.phoneAt(B.p, p.l[i], Z3()), L_UA, L_FA, this.phonePole(i), -1, PHO_);
      const u0 = Q(O[u * 7 + 3], O[u * 7 + 4], O[u * 7 + 5], O[u * 7 + 6]).slice(), f0 = Q(O[f * 7 + 3], O[f * 7 + 4], O[f * 7 + 5], O[f * 7 + 6]).slice(), e0 = qmul(qconj(u0), f0), a0 = 2 * Math.atan2(e0[0], e0[3]), q1 = qnlerp(u0, qmul(B.q, PHO_.q), w).slice(), q2 = qmul(q1, qX(lerp(Math.abs(a0) > Math.PI ? a0 - Math.sign(a0) * 2 * Math.PI : a0, PHO_.a, w))).slice();
      put(u, add(S, qrot(q1, V(0, PARTS[u][1][1] - SHO_Y, 0))), q1); const E = add(S, qrot(q1, V(0, ELB_Y - SHO_Y, 0))).slice(); put(f, add(E, qrot(q2, V(0, PARTS[f][1][1] - ELB_Y, 0))), q2); }
    const k0 = p.gs !== '' && p.k <= 0 ? 0.8 : p.mode && p.mode !== 'call' ? p.w[p.i] * p.k : 0; if (dt > 0) { p.hw += (k0 - p.hw) * damp(8, dt); if (p.hw < 0.01 && k0 === 0) p.hw = 0; } const k = p.hw; if (k > 0) { const N = add(B.p, qrot(B.q, V(0, RIG.neck - PARTS[CHEST][1][1], 0))).slice(), d = qrot(qconj(B.q), sub(p.lk, V(O[h], O[h + 1], O[h + 2]))), y = clamp(Math.atan2(d[0], d[2]), -1.1, 1.1), x = clamp(-Math.atan2(d[1], hyp(d[0], d[2])), -0.5, 0.75), A = p.ha, m = k0 > 0 ? damp(k < 0.05 ? 60 : 7, dt) : 0; A[0] += (y - A[0]) * m; A[1] += (x - A[1]) * m; const q = qnlerp(Q(O[h + 3], O[h + 4], O[h + 5], O[h + 6]), qmul(B.q, qmul(qY(A[0]), qX(A[1]))), k).slice(); put(HEAD, add(N, qrot(q, V(0, RIG.headY - RIG.neck, 0))), q); }
  },
});

export const newPhone = () => ({ mode: '', kt: 0, i: Math.random() < 0.8 ? 1 : 0, k: 0, t: 0, l: [Z3(), Z3()], w: Z2(), goal: [null, null], lk: Z3(), pc: 0, hw: 0, ha: Z2(), at: null, dir: [0, 0, 1], ang: Z2(), gs: '', gt: 0, gr: 7 + 3 * Math.random(), gi: Math.random() < 0.8 ? 1 : 0, gh: null, gy: 0, gd: [0, 0, 1], gq: Z3(), v: Z3(), duo: false, talk: false, rt: 5 + 4 * Math.random(), // тіло
  T: 0, then: '', next: 2 + 14 * Math.random(), love: 0.5 + Math.random(), last: '', walk: false, aim: null, ht: null, pt: null, pal: null, face: null, snap: 0, was2: -1, sT: 0, slipT: -1, all: 0, call: null, ring: null, b: null, see: 0, tries: 0, lost: 0, scan: Math.random(), old: null, oldT: -99, was: null }); // думки: npc/walker/phone.js
