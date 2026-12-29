// ============================================================================
//  ВИТЯГНУТИ З-ЗА КЕРМА: підійшов, відчинив дверцята, схопив за плечі, смикнув на себе й кинув на землю.
//  Той самий якір, що садовить, веде таз водія назовні дугою, а далі летить звичайний регдол.
// ============================================================================
// T — за скільки витягає; lean, dip — як нахиляється всередину; near — наскільки ближче підступає; out — звідки падає [убік, назад, висота]; v — з якою швидкістю кидає; max — на якому ходу ще можна
const JACK = { T: { heli: 0.6, car: 0.66, bike: 0.46, kick: 0.42 }, lean: { heli: 0.35, car: 0.62, bike: 0.16, kick: 0.12 }, dip: { heli: 0.05, car: 0.26, bike: 0.03, kick: 0.02 }, near: { heli: 0.1, car: 0.24, bike: 0, kick: 0 }, out: [0.10, -0.62, 0.66], v: [1.5, -1.5, 0.5], max: 4.2, hold: 0.16, npc: 0.30 };
Object.assign(Human.prototype, {
  jackArms(used) { // тримає за плече й комір
    const f = this.brd.f; if (!f) return; const C = f.b[CHEST], s = this.brd.s, a = add(C.p, qrot(C.q, V(s * 0.13, 0.10, 0.09))).slice(), b = add(C.p, qrot(C.q, V(s * 0.17, -0.06, -0.02))).slice(), i = s > 0 ? 0 : 1; this.armTo(i, a, 1, 1.7); this.armTo(1 - i, b, 1, 1.7); used[0] = used[1] = 1;
  },
  jackGo() { // дверцята відчинено: береться
    const B = this.brd, v = B.v, f = B.j, R = f.rd; B.k = 'pull'; B.o = 0; B.f = f; this.passBy = f; this.passT = 1.4; f.passBy = this; f.passT = 1.4; if (f.kin && this.w.sim) this.w.sim.free(f); R.ph = 'pull'; R.t = R.u = 0; R.s = B.s; R.by = this; R.from = R.p.slice(); R.q0 = qmul(qconj(v.b.q), f.b[PELVIS].q).slice(); R.qc = qmul(qconj(v.b.q), f.b[CHEST].q).slice(); f.letGo(0); f.letGo(1); f.sub = 'витягають'; f.calm = Math.min(f.calm, 0.5); this.onSwing && this.onSwing('grip'); f.onGrabbed && f.onGrabbed(this); v.th = v.wish = 0;
  },
  jackTick(dt, X, g, face) { // веде: спершу всередину, далі на себе й убік, щоб не впав на нього
    const B = this.brd, v = B.v, f = B.f, R = f.rd, H = v.H, k = v.kind, T = JACK.T[k], u = clamp(B.o / T, 0, 1); if (v.T.two) v.lift = 0.3; const c = this.com, a = smooth(0, 0.22, u) * smooth(0.62, 0.22, u); X.pit += JACK.lean[k] * a - 0.16 * smooth(0.4, 0.8, u); X.dip += JACK.dip[k] * a;
    if (R === null || R.ph !== 'pull') { B.f = B.j = null; B.k = 'go'; B.o = B.bt = 0; if (!B.take) this.unboard(); return [face, 7]; }
    const q = JACK.near[k], s = B.s, z = v.T.two ? 0.05 : 0.14, C = f.b[CHEST].p, fc = Math.atan2(C[0] - c[0], C[2] - c[2]), tx = g[0] - H[0] * s * q * (1 - 2.2 * smooth(0.3, 0.9, u)) - H[2] * z, tz = g[2] - H[2] * s * q * (1 - 2.2 * smooth(0.3, 0.9, u)) + H[0] * z, dx = tx - c[0], dz = tz - c[2]; this.want = [clamp(dx * 5, -1.6, 1.6) + v.b.v[0], clamp(dz * 5, -1.6, 1.6) + v.b.v[2]]; return [fc, 9];
  },
  pulled(dt, R, v, K, seat) { // де таз того, кого тягнуть
    const b = v.b, T = v.T, H = v.flat(), s = R.s, J = JACK.out, g = v.spot(s, Z3()), wx = g[0] + H[0] * s * J[0] - H[2] * J[1], wz = g[2] + H[2] * s * J[0] + H[0] * J[1], l = qirot(b.q, sub(V(wx, g[1] + J[2], wz), b.p)).slice(), t = Math.max(0, R.t - JACK.hold) / JACK.T[v.kind], u = R.u = Math.min(1, t), e = u * u * (1.6 - 0.6 * u), a = (1 - e) * (1 - e), c = 2 * e * (1 - e), d = e * e, M = K.mid, y0 = T.y;
    seat[0] = R.from[0] * a + s * M[0] * c + l[0] * d; seat[1] = R.from[1] * a + (M[1] - y0 - (T.two ? 0.05 : 0.10)) * c + l[1] * d; seat[2] = R.from[2] * a + (M[2] + 0.05) * c + l[2] * d; return e;
  },
  pulledOut(R) { // відпустив: летить далі сам
    const v = R.v, by = R.by, H = v.flat(), s = R.s, J = JACK.v; this.unride(); this.passPT = 0.6; for (const b of this.b) { b.v[0] += H[0] * s * J[0] - H[2] * J[1]; b.v[1] += J[2]; b.v[2] += H[2] * s * J[0] + H[0] * J[1]; } this.launched && this.launched(); this.calm = 0.12; this.go('fall', 'витягли'); this.why = 'jack'; this.nm.flu = 1.2; this.onMount && this.onMount(v, 4); if (by) { this.onShoved && this.onShoved(by, 0.85); by.onSwing && by.onSwing('throw'); }
  },
});
