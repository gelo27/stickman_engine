// ---- поранений вирішує інакше: кидає бійку, шкутильгає за укриття, здається; хто сміливий — бере пістолет у ліву руку
// far — як далеко пошкутильгає до укриття, T — скільки там сидить, give — з якої відстані здається озброєному, swap — як часто зухвалий перекладає зброю, а не кидає
const HURT = { far: 6.5, T: [6, 11], give: 7, swap: 0.75, err: 1.7 };
Object.assign(Walker.prototype, {
  weak() { const w = this.h.inj; if (!this.h.injA) return 0; return 0.30 * smooth(0.3, 0.9, Math.max(w[2], w[3])) + (w[1] > WND.arm ? 0.16 : 0) + (w[0] > WND.arm ? 0.12 : 0); }, // скільки духу забирають рани
  lamed() { const w = this.h.inj; return this.h.injA && Math.max(w[2], w[3]) > 0.35; },
  gunHand() { const h = this.h; return h.armOff[1] < 0.4 ? 1 : h.armOff[0] < 0.4 && this.T.nerve > 0.6 ? 0 : -1; }, // якою рукою ще може стріляти
  yieldTo(f) { this.set('hands', 9); this.foe = f; this.aimT = 0; this.gaveUp = true; },
  tryShelter(p, t) { // є за чим сховатись недалеко — туди, а не навмання
    const h = this.h, S = h.w.sim; if (!COVER.on || !S || S.stage || !this.lamed() || this.shT > h.w.time || h.state !== 'stand') return false; this.shT = h.w.time + 2.5; const f = this.foeAt(p), c = h.com, F = f || { com: p, gy: h.gy }; if (hyp(p[0] - c[0], p[2] - c[2]) < 2.6) return false; this.viaOk = true; const C = this.findCover(F, null); this.viaOk = false; if (!C || hyp(C.x - c[0], C.z - c[2]) > HURT.far) return false;
    this.set('shelter', HURT.T[0] + (HURT.T[1] - HURT.T[0]) * Math.random()); this.cvr = C; this.foe = f; this.from = p; this.fear = Math.max(this.fear, t); this.hidT = 0; this.sat = 0; return true;
  },
  roundTo(q, s, X, Z) { // навпростець не дійти — в обхід одного з кутів тієї самої коробки
    const c = this.h.com, lo = s.lo, hi = s.hi, m = 0.42; let B = null, bd = HURT.far + 1; for (let k = 0; k < 4; k++) { const x = k & 1 ? hi[0] + m : lo[0] - m, z = k & 2 ? hi[2] + m : lo[2] - m, a = hyp(x - c[0], z - c[2]), b = hyp(X - x, Z - z); if (a + b >= bd || !this.clearRun(x, z, a) || !this.clearRun(X, Z, b, x, z)) continue; bd = a + b; B = [x, z]; } q.via = B; return !!B;
  },
  shelter(dt) {
    const h = this.h, C = this.cvr, p = this.from, c = h.com; if (!C || !p || p[1] < -20) return this.set(''); if (C.via && hyp(C.via[0] - c[0], C.via[1] - c[2]) < 0.35) C.via = null; const x = (C.via ? C.via[0] : C.x) - c[0], z = (C.via ? C.via[1] : C.z) - c[2], e = hyp(x, z) + (C.via ? 1 : 0), fx = p[0] - c[0], fz = p[2] - c[2], fl = hyp(fx, fz), f = this.foe; this.hidT += dt; if (fl < 14 && f && !(f.ko > 0) && (f.aim || armed(f) > 0)) this.left = Math.max(this.left, 1.5);
    if ((this.left -= dt) < 0 || this.hidT > 22) { this.set(''); this.fear = 0; this.from = null; this.t = 2; this.goal = null; return; } if (fl < 2 || Math.abs(h.gy - C.gy) > 0.35 || (C.b && len(C.b.v) > 0.6)) { this.set(''); if (f && armed(f) === 1 && fl < 3) return this.yieldTo(f); this.shT = h.w.time + 4; if (fl < 2) { this.set('cower', 2); return; } return this.scare(p, 3); }
    const sit = e < (this.sat > 0 ? 0.4 : 0.22); this.sat = sit ? this.sat + dt : 0; if (sit) { if (f && (this.think -= dt) <= 0) { this.think = 0.5; if (!this.follow(C, f)) { this.set(''); this.shT = 0; if (!this.tryShelter(p, 4)) this.scare(p, 4); return; } } if (e > 0.12) { h.want[0] = x / e * 0.35; h.want[1] = z / e * 0.35; } else h.want[0] = h.want[1] = 0; h.face = Math.atan2(fx, fz); if (f && fl < 12) h.look = f.b[HEAD].p; }
    else { h.face = null; if (!this.steer(x, z, Math.min(3.4, 0.4 + e * 2), null)) this.lost += dt; if (this.lost > 1.5) { this.set(''); return this.scare(p, 4); } }
    const A = this.sa || (this.sa = { k: 'duck', at: null, low: true, H: 1, u: 0, arms: false }); A.at = p; A.low = C.low; A.H = C.H; A.u = clamp((sit ? A.u + dt / 0.5 : A.u - dt / 0.3), 0, 1); h.act = A.u > 0 ? A : null;
  },
  // бере пістолет в іншу руку: здорова тягнеться до нього, а тоді зброя вже в ній
  swapGun(D) { const h = this.h, o = 1 - h.gh; if (h.armOff[o] > 0.3 || this.T.nerve < 0.6 || (this.luckS ??= Math.random()) > HURT.swap) return false; D.ph = 'swap'; D.t = 0; D.cv = null; h.aim = null; return true; },
  swapping(D, dt) { const h = this.h, o = 1 - h.gh, A = this.sw_ || (this.sw_ = { k: 'swap', at: null, i: 0 }); A.at = h.hand(h.gh); A.i = o; h.act = A; h.want[0] *= 0.9; h.want[1] *= 0.9; if (D.t > 0.7 || (D.t > 0.25 && len(sub(h.hand(o), A.at)) < 0.13)) { h.gh = o; h.act = null; D.ph = 'go'; D.cd = 0.35; D.cvT = 0.3; h.aimD = null; } },
});
