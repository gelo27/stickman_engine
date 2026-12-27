// ============================================================================
//  СТРИБОК УБІК: в останню мить кидається з-під коліс чи від гранати, падає на виставлені руки й закриває голову
// ============================================================================
// v, up — швидкість убік і вгору; spin — як швидко лягає в польоті; late — за скільки секунд до удару стрибає, а не біжить; wide — половина ширини пікапа з запасом; fuse, nade — коли й звідки стрибає від гранати
const DIVE = { on: 1, v: 4.4, up: 1.9, spin: 3.4, prep: 0.09, late: 0.75, wide: 1.45, nose: 2.45, fuse: 0.75, nade: 4.2, cover: 1.3 };
const qBasis = (x, y, z) => { // оберт, що ставить осі тіла на ці напрями
  const t = x[0] + y[1] + z[2]; let q; if (t > 0) { const s = Math.sqrt(t + 1) * 2; q = [(y[2] - z[1]) / s, (z[0] - x[2]) / s, (x[1] - y[0]) / s, s / 4]; } else if (x[0] > y[1] && x[0] > z[2]) { const s = Math.sqrt(1 + x[0] - y[1] - z[2]) * 2; q = [s / 4, (x[1] + y[0]) / s, (z[0] + x[2]) / s, (y[2] - z[1]) / s]; } else if (y[1] > z[2]) { const s = Math.sqrt(1 + y[1] - x[0] - z[2]) * 2; q = [(x[1] + y[0]) / s, s / 4, (y[2] + z[1]) / s, (z[0] - x[2]) / s]; } else { const s = Math.sqrt(1 + z[2] - x[0] - y[1]) * 2; q = [(z[0] + x[2]) / s, (y[2] + z[1]) / s, s / 4, (x[1] - y[0]) / s]; } return q;
};
Object.assign(Human.prototype, {
  dive(dx, dz, cover = 0) { // починає стрибок; false — зараз не може
    const N = this.nm, l = hyp(dx, dz); if (!DIVE.on || this.dv || this.kin || this.nap || this.state !== 'stand' || this.calm < 0.4 || this.stun > 0 || this.ko > 0 || N.dead || N.zap || N.fire || N.stag || this.lug || this.lugP || this.lugBy || this.held || this.noSup > 0 || l < 1e-3 || Math.max(this.limp[0], this.limp[1]) > 0.7) return false;
    if (this.agent && this.npc && this.npc.br) this.npc.unbrawl(); this.release(); this.carry = null; this.pu = null; this.act = null; this.dv = { t: 0, go: false, d: [dx / l, 0, dz / l], cover, land: 0, f: this.fwd.slice() }; return true;
  },
  diveStep(dt) { // ще на ногах: присів у бік стрибка, відштовхнувся
    const D = this.dv, d = D.d; D.t += dt; this.want = [d[0] * 2.4, d[2] * 2.4]; if (D.t < DIVE.prep) return; D.go = true; D.t = 0; const v = this.vel, a = v[0] * d[0] + v[2] * d[2], c = this.com.slice(), vx = d[0] * Math.max(DIVE.v, Math.min(5.6, a + 1.6)), vz = d[2] * Math.max(DIVE.v, Math.min(5.6, a + 1.6)), jx = vx - v[0], jy = DIVE.up - Math.min(0, v[1]), jz = vz - v[2], wx = d[2] * DIVE.spin, wz = -d[0] * DIVE.spin;
    this.go('fall', 'стрибає убік'); this.why = 'dive'; this.auto[0] = this.auto[1] = 1.5; for (const b of this.b) { const x = b.p[0] - c[0], y = b.p[1] - c[1], z = b.p[2] - c[2]; b.v[0] += jx - wz * y; b.v[1] += jy + wz * x - wx * z; b.v[2] += jz + wx * y; b.w[0] += wx * 0.8; b.w[2] += wz * 0.8; } set3(this.pv[HEAD], this.b[HEAD].v); this.pvel[0] += jx; this.pvel[1] += jy; this.pvel[2] += jz; /* власний поштовх, а не удар */ this.calm = Math.max(this.calm, 0.6); this.onStep && this.onStep(this.feet[0], 3.5);
  },
  diving(dt) { // політ і приземлення
    const D = this.dv, P = this.b[PELVIS], C = this.b[CHEST], d = D.d, v = this.vel, sp = hyp(v[0], v[2]); D.t += dt; const g = this.w.groundAt(C.p[0], C.p[2], Math.max(C.p[1], P.p[1]) + 0.1, GRD); this.gy = g.y; let core = 9; for (let i = 0; i < (this.com[1] - g.y < 0.42 ? NB : 3); i++) core = Math.min(core, this.b[i].touch); if (core < 0.05) { this.grounded += dt; D.land += dt; }
    const y = norm(V(d[0], D.land > 0 ? 0.04 : 0.12, d[2])).slice(), k = clamp(D.f[0] * d[0] + D.f[2] * d[2], -1, 1), sx = D.f[0] - d[0] * k, sz = D.f[2] - d[2] * k, n = V(sx * 0.55, -1, sz * 0.55), z = norm(sub(n, mul(y, dot(n, y)))).slice(), x = cross(y, z).slice(), q = qBasis(x, y, z), e = smooth(0, 0.12, D.t) * (D.land > 0 ? smooth(0.5, 0, D.land) * 0.6 : 1); // головою вперед, грудьми донизу, трохи боком
    this.rootSet(this.root, q, 240 * e, 24, 95 * e); this.rootSet(this.rootC, q, 240 * e, 24, 85 * e); const cov = D.cover > 0 ? smooth(0.05, 0.3, D.land) : 0;
    this.set(J_SP1, qX(lerp(-0.10, 0.22, cov)), 0.7); this.set(J_SP2, qX(lerp(-0.10, 0.22, cov)), 0.7); this.set(J_NECK, qX(lerp(-0.55, 0.45, cov)), 1.2);
    for (let i = 0; i < 2; i++) { const s = i ? -1 : 1, t = smooth(0, 0.18, D.t), a = i === (D.f[0] * d[2] - D.f[2] * d[0] > 0 ? 1 : 0) ? 1 : 0; this.set(J_HIP + i * 2, qmul(qZ(s * 0.12), qX(lerp(a ? -0.7 : 0.1, -0.15 - 0.5 * cov, t))), 0.6); this.set(J_KNE + i * 2, qX(lerp(a ? 1.0 : 0.15, 0.35 + 0.7 * cov, t)), 0.6); this.diveArm(i, s, C, cov); }
    if (core < 0.15) for (const i of [0, 1, 2]) this.b[i].gdrag = 0.15; this.tone = 0.75; this.flush(dt, this.tone); this.sub = D.land > 0 ? (cov > 0.4 ? 'закриває голову' : 'ковзає') : 'стрибає убік';
    if (this.stun > 0 || this.ko > 0 || this.nm.dead || D.t > 2.5) { this.dv = null; return; } if (D.land > 0.12 && sp < 0.7) { this.go('down', 'лежить'); this.calm = Math.max(this.calm, 0.6); D.left = D.cover > 0 ? D.cover : 0.1; }
  },
  diveDown(dt) { // лежить, закривши голову, доки не мине
    const D = this.dv, C = this.b[CHEST]; D.left -= dt; if (this.stun > 0 || this.ko > 0 || this.nm.dead || D.left <= 0 || len(this.relV()) > 1.6) { this.dv = null; this.st = Math.max(this.st, 0.6); this.pain *= 0.8; return false; }
    this.set(J_SP1, qX(0.22), 0.6); this.set(J_SP2, qX(0.22), 0.6); this.set(J_NECK, qX(0.45), 1); for (let i = 0; i < 2; i++) { const s = i ? -1 : 1; this.set(J_HIP + i * 2, qmul(qZ(s * 0.12), qX(-0.65)), 0.5); this.set(J_KNE + i * 2, qX(1.05), 0.5); this.diveArm(i, s, C, 1); } this.tone = 0.5; this.flush(dt, 0.5); this.sub = 'закриває голову'; return true;
  },
  diveArm(i, s, C, cov) { // руки вперед, щоб зустріти землю; потім — на потилицю
    const D = this.dv, d = D.d, H = this.b[HEAD], cl = qrot(C.q, V(s, 0, 0)).slice(), sh = add(C.p, qrot(C.q, V(s * SHO_X, SHO_Y - 1.33, 0))).slice(), a = V(sh[0] + d[0] * 0.40 + cl[0] * 0.08, Math.max(this.gy + 0.05, sh[1] - 0.30), sh[2] + d[2] * 0.40 + cl[2] * 0.08).slice(), b = add(H.p, add(mul(qrot(H.q, V(0, 0.6, -0.8)), 0.12), mul(cl, 0.05))).slice(); this.armTo(i, mix3(a, b, cov).slice(), 1, 1.5, norm(add(cl, V(d[0] * cov, 0.2, d[2] * cov))).slice());
  },
});
