// ============================================================================
//  ПРИЙОМИ БІЙКИ: ухил, перехоплення, підсічка. Далі — захвати, лежачий, розбіг. Усе це для будь-кого: і гравця, і перехожих
// ============================================================================
// ev — ухил: скільки триває, скільки з нього не зачепити, швидкість і прискорення поштовху, пауза між ухилами, звідки зважає на ворога; win — вікно для контрудару; opn, popn — на скільки розкрився той, хто промахнувся чи кого перехопили
// par — блок, піднятий щойно (с), перехоплює; pcd — не частіше; cnt — контрудар: тривалість, сила, запаморочення
const CMB = { ev: { T: 0.42, safe: 0.30, v: 3.0, a: 24, cd: 0.42, near: 3 }, win: 0.85, opn: 0.6, popn: 0.9, par: 0.27, pcd: 0.5, cnt: [0.80, 1.35, 1.7] };
const NOP_ = new Float64Array(3);
Object.assign(Human.prototype, {
  able() { const N = this.nm; return this.state === 'stand' && this.stun <= 0 && !(this.ko > 0) && !N.dead && !N.zap && !N.fire; },
  // ---- ухил: короткий поштовх убік, назад чи під руку; удар летить туди, де голова була
  evade(dx, dz) {
    const l = hyp(dx, dz), q = this.pu; if (l < 1e-3 || this.ev || this.evCd > 0 || !this.able() || this.kin || this.calm < 0.4 || this.gr || this.grBy || this.rsh || this.lug || this.lugP || this.carry || this.airT > 0.05 || this.noSup > 0.2 || this.jumpT > 0 || Math.max(this.limp[0], this.limp[1]) > 0.6) return false;
    if (q && q.go && q.t > q.T * MV[q.kind].a * 0.7 && !q.hit && q.t < q.T * MV[q.kind].c) return false; this.pu = null; this.nm.stag = null; dx /= l; dz /= l; const F = this.fwd, L = this.left;
    this.ev = { t: 0, x: dx, z: dz, f: dx * F[0] + dz * F[2], s: dx * L[0] + dz * L[2], h: this.b[HEAD].p.slice(), dip: 0 }; this.evCd = CMB.ev.cd + CMB.ev.T;
    for (const h of this.w.humans) { const p = h.pu; if (h === this || !p || p.foe !== this || p.hit || p.dg) continue; const M = MV[p.kind]; if (p.t > p.T * (M.hu + 0.03)) continue; this.dodged(h, p); } this.onStep && this.onStep(this.feet[0], 2.2); return true;
  },
  dodged(h, p) { // удар цілить у порожнє: точка застигає там, де ціль щойно була
    if (MV[p.kind].leg) p.kp = p.kp || h.kickAt(p).slice(); else p.tp = p.tp || h.fistAt(p); p.dg = true;
  },
  evTick(dt, X) {
    const e = this.ev; if (this.evCd > 0) this.evCd -= dt; if (this.ct > 0) this.ct -= dt; if (this.opn > 0) { this.opn -= dt; const w = smooth(0, 0.25, this.opn) * (this.player ? 0.6 : 1); X.pit += 0.26 * w; X.dip += 0.05 * w; } if (this.pry) this.pryTick(dt); if (!e) return;
    const E = CMB.ev; e.t += dt; if (e.t > E.T || this.state !== 'stand') { this.ev = null; return; } const w = smooth(0, 0.07, e.t) * smooth(E.T, E.T - 0.22, e.t), v = this.vel, va = v[0] * e.x + v[2] * e.z, go = e.t < 0.19, a = go ? clamp((E.v - va) * 16, 0, E.a) : clamp((0.7 - va) * 9, -13, 0);
    X.roll -= 0.46 * e.s * w; X.pit += (e.f > 0 ? 0.42 : 0.24) * e.f * w + 0.10 * Math.abs(e.s) * w; X.dip += (0.15 + 0.11 * Math.max(0, e.f)) * w; X.tw += 0.30 * e.s * w; const m = go ? 2.6 : 0.25; this.want = [e.x * m, e.z * m]; this.hurry = 0.4;
    for (const b of this.b) b.force(V(e.x * a * b.m, 0, e.z * a * b.m)); this.calm = Math.max(this.calm, 0.62);
  },
  whiff(q) { // промах: замах провалив його вперед, а той, хто ухилився, має мить на відповідь
    const f = q.foe; q.wf = true; this.openUp(CMB.opn); if (!f || f.state !== 'stand' || hyp(f.com[0] - this.com[0], f.com[2] - this.com[2]) > 2.6) return; f.ct = CMB.win; f.ctF = this; this.onHit && this.onHit(f.b[HEAD].p.slice(), 20, 'slip', f, CHEST, null, 0);
  },
  openUp(T) { this.opn = Math.max(this.opn || 0, this.player ? T * 0.45 : T); if (!this.player && this.state === 'stand') this.nm.stagger({ ...this.nm.cfg.staggerFall, dir: [this.fwd[0], 0, this.fwd[2]], speed: 0.55 }); },
  // ---- блок в останню мить: ловить руку чи ногу, відводить її й одразу б'є у відповідь
  parry(a, q, p, n, J) {
    const leg = !!MV[q.kind].leg, s = dot(sub(p, this.b[CHEST].p), this.left) > 0 ? 1 : -1, L = a.b[leg ? SHIN + q.i * 2 : FARM + q.i * 2], k = leg ? 26 : 15; q.blk = true; q.hs = 0.03; L.impulse(V(this.left[0] * s * k, leg ? 6 : -6, this.left[2] * s * k), p); a.b[CHEST].impulse(V(n[0] * 26 + this.left[0] * s * 16, 0, n[2] * 26 + this.left[2] * s * 16));
    a.openUp(CMB.popn); this.pry = { f: a, i: q.i, leg, t: 0, go: false, c: this.armOff[0] > 0.2 ? 1 : 0, s }; this.ct = CMB.win; this.ctF = a; this.blB = 0; this.pain = Math.max(0, this.pain - 0.05); a.onHit && a.onHit(p, J, 'parry', this, FARM, n, 0); return true;
  },
  pryTick(dt) {
    const y = this.pry, a = y.f; y.t += dt; if (y.t > 0.5 || !this.able() || a.off || a.kin) { this.pry = null; return; } if (y.go || y.t < 0.11 || this.pu) return; const f = this.foe; this.foe = a; const l = hyp(a.com[0] - this.com[0], a.com[2] - this.com[2]), k = y.c ? 'jab' : l > 1.15 ? 'kick' : a.b[HEAD].p[1] - this.gy < 1.35 ? 'upper' : Math.random() < 0.5 ? 'cross' : 'hook'; if (this.strike(k, y.c ? 0 : 1, true)) { y.go = true; if (this.player) this.w.sim && (this.w.sim.play().hv = 0); } this.foe = f;
  },
  pryArms(used) { // рука тримає перехоплене
    const y = this.pry, a = y.f, c = y.c, B = a.b[y.leg ? SHIN + y.i * 2 : FARM + y.i * 2], p = y.leg ? a.tip(B, TIP + 0.08).slice() : a.hand(y.i).slice(); if (used[c] || this.armOff[c] > 0.4 || y.t > 0.42) return; const C = this.b[CHEST].p, g = mad(p, sub(C, p), 0.12).slice(); this.armTo(c, g, 1, 2.4); used[c] = 1; const h = this.hand(c).slice(); if (len(sub(p, h)) > 0.22 || y.t > 0.34) return;
    const t = V(C[0] + this.left[0] * y.s * 0.34 + this.fwd[0] * 0.30, C[1] - 0.12, C[2] + this.left[2] * y.s * 0.34 + this.fwd[2] * 0.30), e = sub(t, p), v = sub(B.velAt(p), this.vel); let F = V(e[0] * 420 - v[0] * 22, e[1] * 420 - v[1] * 22, e[2] * 420 - v[2] * 22).slice(); const l = len(F); if (l > 190) F = mul(F, 190 / l).slice(); this.inner(B, p, this.b[CHEST], F);
  },
  // ---- підсічка: низька нога підбиває обидві
  swept(f, p, n, J, q) {
    const air = f.airT > 0.08 || f.jumpT > 0; if (air) { q.hit = false; q.dg = true; return; } f.harm(J * HP.body * 0.4, 'нога'); f.nm.stag = null; this.onHit && this.onHit(p, J, 'sweep', f, SHIN, n, 0); f.trip(n, f.player ? 0.85 : 1.05); f.stun = Math.max(f.stun, f.player ? 0 : 0.35); f.onShoved && f.onShoved(this, 0.6);
  },
});
