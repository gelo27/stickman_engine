// ============================================================================
//  РОЗБІГ: удар плечем, стрибок двома ногами, збивання з ніг в обхват
// ============================================================================
// v — з якої швидкості гравець уже "з розбігу", near — де шукає ціль, run, acc — як біжить на ціль, T — скільки біжить, доки не влучить чи не промахнеться
// ram: v, up — як летить збитий, keep — скільки власної швидкості лишається; fly: up — відрив, v — межі швидкості, reach — звідки стрибає, kick — звідки випрямляє ноги, hit — швидкість збитого; hug: v, up — як летять обоє
const RSH = { v: 3.9, near: 3.8, run: 5.4, acc: 13, T: { ram: 0.95, fly: 1.0, tackle: 1.05 }, ram: { v: 3.5, up: 1.1, keep: 0.5 }, fly: { up: 2.35, v: [4.3, 6.2], reach: [0.24, 0.95], kick: 1.25, hit: 4.4 }, hug: { v: 3.3, up: 0.75 } };
const RSH_L = [CHEST, ABD, PELVIS, HEAD, UARM, UARM + 2, FARM, FARM + 2, THIGH, THIGH + 2];
Object.assign(Human.prototype, {
  rushMark(R = RSH.near) { // хто попереду на шляху
    const v = this.vel, w = this.want, l0 = hyp(v[0], v[2]), l1 = hyp(w[0], w[1]), dx = l1 > 0.5 ? w[0] / l1 : l0 > 0.5 ? v[0] / l0 : this.fwd[0], dz = l1 > 0.5 ? w[1] / l1 : l0 > 0.5 ? v[2] / l0 : this.fwd[2]; let b = null, bs = 9;
    for (const h of this.w.humans) { if (h === this || h.off || h.lugBy || h.nm.dead || h.ko > 0 || h.mtBy || h.state !== 'stand' && h.state !== 'kneel' && h.state !== 'getup' || Math.abs(h.gy - this.gy) > 0.5) continue; const x = h.com[0] - this.com[0], z = h.com[2] - this.com[2], l = hyp(x, z) || 1, c = (x * dx + z * dz) / l; if (l > R || c < 0.72) continue; const s = l + 3 * (1 - c); if (s < bs) { bs = s; b = h; } } return b;
  },
  rush(k, f) {
    if (this.rsh || !this.able() || this.calm < 0.45 || this.gr || this.grBy || this.mt_ || this.ev || this.lug || this.lugP || this.lugBy || this.carry || this.holding || (this.noSup > 0.3 && k !== 'fly') || Math.max(this.limp[0], this.limp[1]) > 0.45) return false; if (k === 'fly' && f && hyp(f.com[0] - this.com[0], f.com[2] - this.com[2]) < 0.95) k = 'ram'; const sim = this.w.sim; if (sim) { if (this.kin) sim.free(this); if (f && f.kin) sim.free(f); }
    const v = this.vel, l0 = hyp(v[0], v[2]); let x = f ? f.com[0] - this.com[0] : l0 > 1 ? v[0] : this.fwd[0], z = f ? f.com[2] - this.com[2] : l0 > 1 ? v[2] : this.fwd[2]; const l = hyp(x, z) || 1; this.pu = null; this.nm.stag = null; this.act = null; this.release();
    this.rsh = { k, f, t: 0, d: [x / l, 0, z / l], s: Math.random() < 0.5 ? 1 : -1, on: false, hit: false, miss: false, land: 0, r: 0, x: 0, ask: false, v0: Math.max(l0, RSH.run) }; this.punchCd = Math.max(this.punchCd, 0.3); if (k === 'fly' && (this.airT > 0.05 || this.jumpT > 0)) this.dropkick(); return true;
  },
  // ---- ще на ногах: біжить на ціль; повертає [куди дивитись, найбільша швидкість]
  rushTick(dt, X) {
    const q = this.rsh, f = q.f, k = q.k, C = this.com, d = q.d, v = this.vel; if (q.on) return null; if (!this.able() || this.calm < 0.2 || f && (f.off || f.kin)) { this.rsh = null; return null; } q.t += dt * (q.miss || q.hit ? 1 : lerp(0.45, 1, smooth(1.5, RSH.v, hyp(v[0], v[2])))); /* з місця спершу треба розігнатись */ let l = 9; const s = q.s, w = smooth(0, 0.14, q.t);
    if (f && !q.miss) { const x = f.com[0] - C[0], z = f.com[2] - C[2]; l = hyp(x, z) || 1; if (!q.hit && l > 0.4) { const e = damp(l > 1.6 ? 9 : 3, dt); d[0] += (x / l - d[0]) * e; d[2] += (z / l - d[2]) * e; const n = hyp(d[0], d[2]) || 1; d[0] /= n; d[2] /= n; } if (!q.hit && l < 1.25 && (f.ev && f.ev.t < CMB.ev.safe + 0.1 || f.jumpT > 0 || f.airT > 0.1 && f.state === 'stand')) { q.miss = true; q.t = Math.max(q.t, RSH.T[k] - 0.28); this.passBy = f; this.passT = 0.5; if (f.ev) { f.ct = CMB.win; f.ctF = this; this.onHit && this.onHit(f.b[HEAD].p.slice(), 20, 'slip', f, CHEST, null, 0); } } }
    const yaw = Math.atan2(d[0], d[2]), va = v[0] * d[0] + v[2] * d[2]; this.fgT = 0.3;
    if (q.hit) { q.r += dt; const e = 1 - smooth(0.08, 0.34, q.r); X.pit += 0.36 * e; X.tw += 0.6 * s * e; X.dip += 0.08 * e; this.want = [d[0] * 1.2, d[2] * 1.2]; if (q.r > 0.36) { this.rsh = null; this.punchCd = 0.12; } return [yaw, 4]; }
    if (q.t > RSH.T[k]) { const m = q.miss; this.rsh = null; if (m && k === 'tackle') { this.go('fall', 'промахнувся'); this.why = 'rush'; const u = Math.max(2.4, va); this.sway([d[0] * u, 0.5, d[2] * u], mul(cross(UP, d), 3.2).slice(), 0.8); } else if (!this.player) this.openUp(CMB.opn); return null; }
    { const a = clamp((q.v0 - va) * 10, 0, lerp(4.5, RSH.acc, smooth(2, RSH.v, va))); this.want = [d[0] * q.v0, d[2] * q.v0]; this.hurry = 0.3; for (const b of this.b) b.force(V(d[0] * a * b.m, 0, d[2] * a * b.m)); }
    if (k === 'fly') { X.dip += 0.10 * w; X.pit += 0.10 * w; if (!f || q.miss || l < Math.max(va, 4) * RSH.fly.reach[0] + RSH.fly.reach[1]) this.dropkick(); return [yaw, 5]; }
    const near = smooth(2.4, 0.9, l); if (k === 'ram') { X.pit += (0.18 + 0.26 * near) * w; X.tw += 0.75 * s * near * w; X.roll += 0.10 * s * near; X.dip += (0.05 + 0.10 * near) * w; if (f && !q.miss && l < 0.72) { const p = V(this.b[CHEST].p[0] + this.left[0] * -s * 0.17 + d[0] * 0.12, this.b[CHEST].p[1] + 0.06, this.b[CHEST].p[2] + this.left[2] * -s * 0.17 + d[2] * 0.12).slice(); if (l < 0.46 || this.touches(f, p, 0.13, RSH_L) >= 0) this.rammed(f, p, va); } }
    else { X.pit += (0.16 + 0.50 * near) * w; X.dip += (0.06 + 0.20 * near) * w; if (f && !q.miss && l < 0.60) this.hugged(f, va); } return [yaw, 6];
  },
  // ---- збити з ніг: тіло летить від удару й перекидається через свою вагу
  floorIt(f, d, v, up, spin, dmg, zone, kind, J, p) {
    if (f.mt_) f.unmount(-1); if (f.gr) f.unseize(); if (f.grBy) f.grBy.unseize(); f.release(); f.pu = f.act = f.rsh = f.saving = null; f.nm.stag = f.nm.kp = null; const n = [d[0], 0.1, d[2]]; f.harm(dmg * (this.player ? 1.2 : 1), zone); f.go('fall', 'збили з ніг'); f.why = 'rush'; f.sway([d[0] * v, up, d[2] * v], mul(cross(UP, d), spin).slice(), 0.9); f.stun = Math.max(f.stun, f.player ? 0.05 : 0.4); f.calm = Math.min(f.calm, f.player ? 0.5 : 0.3); f.pain = Math.min(1.2, f.pain + 0.2); this.onHit && this.onHit(p, J, kind, f, CHEST, n, 0); f.onShoved && f.onShoved(this, 0.9);
  },
  rammed(f, p, va) {
    const q = this.rsh, d = q.d, u = Math.max(2.5, va - (f.vel[0] * d[0] + f.vel[2] * d[2])), R = RSH.ram, bk = f.blocks(this), k = clamp(u / 5, 0.6, 1.3); q.hit = true; q.r = 0; for (const b of this.b) { b.v[0] -= d[0] * va * (1 - R.keep) * 0.8; b.v[2] -= d[2] * va * (1 - R.keep) * 0.8; } this.launched(); this.calm = Math.max(this.calm, 0.7);
    if (bk || f.player && Math.random() < 0.6) { const n = [d[0], 0, d[2]]; f.pu = null; f.nm.stag = null; for (const [b, w] of [[CHEST, 0.5], [ABD, 0.2], [PELVIS, 0.3]]) f.b[b].impulse(mul(n, (bk ? 70 : 105) * k * w)); f.launched(); f.nm.stagger({ ...f.nm.cfg.staggerFall, dir: n, speed: bk ? 1.5 : 2.1 }); if (!bk) f.harm(0.04 * k, 'груди'); this.onHit && this.onHit(p, 110, bk ? 'blkL' : 'ram', f, CHEST, n, 0); f.onShoved && f.onShoved(this, 0.6); return; }
    this.floorIt(f, d, R.v * k, R.up, 2.6 * k, 0.09 * k, 'груди', 'ram', 150, p);
  },
  // ---- стрибок двома ногами
  dropkick() {
    const q = this.rsh, d = q.d, v = this.vel, F = RSH.fly, va = clamp(v[0] * d[0] + v[2] * d[2], F.v[0], F.v[1]), air = this.airT > 0.05; q.on = true; q.t = 0; this.go('fall', 'летить ногами вперед'); this.why = 'fly'; this.jumpT = 0; this.auto[0] = this.auto[1] = 1.5; this.sway([d[0] * va, air ? Math.max(v[1], 1.2) : F.up, d[2] * va], mul(cross(UP, d), -5.2).slice(), 0.92); this.calm = Math.max(this.calm, 0.7); this.onStep && this.onStep(this.feet[0], 4); this.onSwing && this.onSwing('kick');
  },
  rushFall(dt) {
    const q = this.rsh, P = this.b[PELVIS], C = this.b[CHEST]; q.t += dt; const g = this.w.groundAt(C.p[0], C.p[2], Math.max(C.p[1], P.p[1]) + 0.1, GRD); this.gy = g.y; let core = 9; for (let i = 0; i < 3; i++) core = Math.min(core, this.b[i].touch); core = Math.min(core, this.b[HEAD].touch); if (core < 0.05 && (q.t > 0.14 && Math.min(C.p[1], P.p[1]) - g.y < 0.45)) { this.grounded += dt; q.land += dt; }
    if (this.stun > 0 || this.ko > 0 || this.nm.dead || q.t > 2.2 || q.f && q.f.off || this.wet > 0.3) { this.rsh = null; return; } if (q.k === 'tackle') this.hugFall(dt, q); else this.flyFall(dt, q);
  },
  flyFall(dt, q) {
    const d = q.d, f = q.f, P = this.b[PELVIS], out = q.land > 0 ? smooth(0.35, 0, q.land) : 1, y = norm(V(-d[0], q.land > 0 ? 0.12 : 0.40, -d[2])).slice(), z = norm(sub(UP, mul(y, y[1]))).slice(), Q = qBasis(cross(y, z).slice(), y, z), e = smooth(0, 0.09, q.t) * out; this.rootSet(this.root, Q, 420 * e, 34, 210 * e); this.rootSet(this.rootC, Q, 420 * e, 34, 190 * e);
    let l = 9; if (f) l = (f.com[0] - P.p[0]) * d[0] + (f.com[2] - P.p[2]) * d[2]; if (l < RSH.fly.kick || q.t > 0.30) q.x = Math.min(1, q.x + dt / 0.09); if (q.hit) q.x = Math.max(0.35, q.x - dt * 3.2); const x = q.land > 0 ? 0.4 : q.x;
    this.set(J_SP1, qX(0.16), 0.9); this.set(J_SP2, qX(0.16), 0.9); this.set(J_NECK, qX(0.42), 1.1); for (let i = 0; i < 2; i++) { const s = i ? -1 : 1; this.set(J_HIP + i * 2, qmul(qZ(s * 0.05), qX(lerp(-1.75, -0.42, x))), 1.5, 1.2); this.set(J_KNE + i * 2, qX(lerp(2.1, 0.06, x)), 1.5, 1.2); this.set(J_SHO + i * 2, qmul(qZ(s * 0.95), qX(0.35)), 0.8); this.set(J_ELB + i * 2, qX(-0.55), 0.8); }
    if (f && !q.hit && !(f.ev && f.ev.t < CMB.ev.safe) && x > 0.25 && q.t < 0.75) for (let i = 0; i < 2; i++) { const p = this.tip(this.b[SHIN + i * 2], TIP).slice(), k = this.touches(f, p, 0.12, RSH_L); if (k < 0) continue; q.hit = true; const bk = f.blocks(this), u = clamp((this.vel[0] - f.vel[0]) * d[0] + (this.vel[2] - f.vel[2]) * d[2], 3, 7) / 5, F = RSH.fly; this.floorIt(f, d, F.hit * u * (bk ? 0.6 : 1), 1.3, 3.0 * u, (bk ? 0.05 : 0.13) * u, k === HEAD ? 'голова' : 'груди', 'fly', 210, p); for (const b of this.b) { b.v[0] += (-d[0] * 0.5 - b.v[0]) * 0.85; b.v[2] += (-d[2] * 0.5 - b.v[2]) * 0.85; } this.launched(); break; }
    if (q.land > 0) for (const i of [0, 1, 2]) this.b[i].gdrag = 0.6; this.tone = 0.8; this.flush(dt, 0.8); this.sub = q.land > 0 ? 'падає на спину' : 'летить ногами вперед'; if (q.land > 0.16 && hyp(this.vel[0], this.vel[2]) < 1.1 || q.land > 0.6) this.rushEnd();
  },
  rushEnd() { const q = this.rsh; this.rsh = null; this.go('down', 'лежить'); this.calm = Math.max(this.calm, 0.7); this.st = Math.max(this.st, this.player ? 0.6 : 0.4); this.pain *= 0.8; this.tries = 0; void q; },
  // ---- в обхват: плечем у живіт, руки за спину — і падають обоє
  hugged(f, va) {
    const q = this.rsh, d = q.d, H = RSH.hug, u = clamp(va - (f.vel[0] * d[0] + f.vel[2] * d[2]), 2.6, 6) / 5, v = Math.max(H.v * u, va * 0.62); this.passBy = f; this.passT = 0.5; f.passBy = this; f.passT = 0.5; this.floorIt(f, d, v, H.up, 2.7, 0.06, 'живіт', 'tackle', 130, f.b[ABD].p.slice()); q.on = q.hit = true; q.t = 0; this.go('fall', 'збиває в обхват'); this.why = 'fly'; this.auto[0] = this.auto[1] = 1.5; this.sway([d[0] * v, H.up * 0.7, d[2] * v], mul(cross(UP, d), 2.2).slice(), 0.9); this.calm = Math.max(this.calm, 0.7);
  },
  hugFall(dt, q) {
    const d = q.d, f = q.f, C = this.b[CHEST], P = f.b[PELVIS], y = norm(V(d[0], q.land > 0 ? 0.10 : 0.30, d[2])).slice(), z = norm(sub(mul(UP, -1), mul(y, -y[1]))).slice(), Q = qBasis(cross(y, z).slice(), y, z), e = smooth(0, 0.1, q.t) * (1 - 0.6 * smooth(0, 0.3, q.land)); this.rootSet(this.root, Q, 240 * e, 24, 105 * e); this.rootSet(this.rootC, Q, 240 * e, 24, 95 * e);
    const hold = f.state === 'fall' || f.state === 'down', far = hyp(P.p[0] - C.p[0], P.p[2] - C.p[2]); if (hold && far < 0.9 && q.land < 0.5) { this.passBy = f; this.passT = 0.35; const n = qrot(P.q, V(0, 0, 1)), a = Math.max(0, n[1]), T = V(P.p[0] - d[0] * 0.20 * (1 - a) + d[0] * 0.10 * a, P.p[1] + 0.06 + 0.17 * a, P.p[2] - d[2] * 0.20 * (1 - a) + d[2] * 0.10 * a), k = 900, r = sub(C.v, P.v); let F = V((T[0] - C.p[0]) * k - r[0] * 45, (T[1] - C.p[1]) * k - r[1] * 45, (T[2] - C.p[2]) * k - r[2] * 45).slice(); const m = len(F); if (m > 520) F = mul(F, 520 / m).slice(); C.force(F); P.force(mul(F, -1)); }
    this.set(J_SP1, qX(0.10), 0.8); this.set(J_SP2, qX(0.10), 0.8); this.set(J_NECK, qX(-0.45), 1); for (let i = 0; i < 2; i++) { const s = i ? -1 : 1, b = i === (q.s > 0 ? 0 : 1); this.set(J_HIP + i * 2, qmul(qZ(s * 0.14), qX(b ? -0.75 : -0.15)), 0.7); this.set(J_KNE + i * 2, qX(b ? 1.2 : 0.5), 0.7); } if (q.land > 0) for (const i of [0, 1, 2]) this.b[i].gdrag = 0.5; this.tone = 0.75; this.flush(dt, 0.75); this.sub = 'збиває в обхват';
    if (q.land > 0.16 && (q.ask || !this.player && !f.player && q.s > 0) && f.lying() && this.mountOn(f)) { this.rsh = null; return; } if (q.land > 0.42 && len(this.relV()) < 1.3 || q.land > 1) this.rushEnd();
  },
  rushArms(used) {
    const q = this.rsh, f = q.f, C = this.b[CHEST], d = q.d, L = this.left, w = smooth(0, 0.12, q.t); if (q.k === 'fly' && q.on) return; for (let i = 0; i < 2; i++) { if (used[i] || this.armOff[i] > 0.4) continue; const s = i ? -1 : 1; let p, k = 1.6, h;
      if (q.k === 'tackle' && f) { const l = hyp(f.com[0] - this.com[0], f.com[2] - this.com[2]), B = f.b[ABD], n = [d[0], d[2]], lx = d[2], lz = -d[0], g = q.on ? 1 : smooth(1.3, 0.7, l), o = 0.16 + 0.26 * (1 - g); p = V(B.p[0] + n[0] * (0.10 * g - 0.28 * (1 - g)) + lx * s * o, B.p[1] - 0.05, B.p[2] + n[1] * (0.10 * g - 0.28 * (1 - g)) + lz * s * o); k = q.on ? 2.4 : 1.8; if (l > 1.6) p = V(C.p[0] + d[0] * 0.38 + L[0] * s * 0.30, C.p[1] - 0.18, C.p[2] + d[2] * 0.38 + L[2] * s * 0.30); h = norm(V(lx * s, -0.3, lz * s)).slice(); }
      else if (q.k === 'ram') { const lead = -q.s === s; p = lead ? V(C.p[0] + d[0] * 0.24 - L[0] * s * 0.10, C.p[1] - 0.06, C.p[2] + d[2] * 0.24 - L[2] * s * 0.10) : V(C.p[0] - d[0] * 0.12 + L[0] * s * 0.30, C.p[1] - 0.26, C.p[2] - d[2] * 0.12 + L[2] * s * 0.30); h = norm(V(L[0] * s + d[0] * (lead ? 1 : -1), lead ? 0.1 : 0, L[2] * s + d[2] * (lead ? 1 : -1))).slice(); }
      else p = V(C.p[0] + d[0] * 0.15 + L[0] * s * 0.36, C.p[1] - 0.12, C.p[2] + d[2] * 0.15 + L[2] * s * 0.36), h = norm(V(L[0] * s, -0.4, L[2] * s)).slice(); this.armTo(i, p.slice(), w, k, h); used[i] = 1; }
  },
});
