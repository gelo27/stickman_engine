  // ================================================================ НА КОЛІНАХ
  // Ноги підламуються, коліна йдуть уперед і стають опорою; далі тіло хитається, тримаючись за рану,
  // і або встає через коліно, або валиться.
  kneel(dt) {
    const K = this.nm.K, P = this.b[PELVIS], C = this.b[CHEST], fw = this.fwd, lf = this.left, m = this.mass, w = this.w, dead = this.nm.dead; K.t += dt; const t = K.t; this.gy = lerp(this.gy, w.groundAt(P.p[0], P.p[2], P.p[1], GRD).y, damp(10, dt));
    this.supBegin(); let kx = 0, kz = 0, kn = 0; for (const f of this.feet) { const q = this.tip(f.b, KNEE_Y); kx += q[0] / 2; kz += q[2] / 2; if (f.b.touch < 0.05 && q[1] - this.gy < 0.14) { kn++; this.supAdd(this.b[THIGH + f.i * 2], q, 900, 0.8, P, q, 40 + f.i); } if (f.b.tipT < 0.05) this.supLeg(f, 1300); }
    if (kn) K.on += dt; if (kn && K.on <= dt * 1.5) this.onHit && this.onHit(P.p);
    const fade = (1 - smooth(K.hold, K.hold + 0.5, t)) * (dead ? lerp(1, 0.35, smooth(0, K.hold, t)) : 1), str = fade * (this.stun > 0 ? 0.2 : 1), ty = lerp(K.h0, 0.475, smooth(0, 0.44, t)), mx = (K.pl[0][0] + K.pl[1][0]) / 2, mz = (K.pl[0][2] + K.pl[1][2]) / 2;
    const gx = K.on > 0.05 ? kx - fw[0] * 0.13 : mx + fw[0] * 0.19, gz = K.on > 0.05 ? kz - fw[2] * 0.13 : mz + fw[2] * 0.19, hu = 0.22 + 0.3 * Math.min(1.2, this.pain) + 0.07 * Math.sin(this.t * 2.3), sw = 0.09 * Math.sin(this.t * 1.35 + this.noise);
    const qp = qmul(qY(this.yaw), qX(0.10 + hu * 0.3)), qc = qmul(qY(this.yaw + sw), qmul(qZ(sw), qX(hu))), ax = clamp((gx - this.com[0]) * 40 - this.vel[0] * 11, -7, 7), az = clamp((gz - this.com[2]) * 40 - this.vel[2] * 11, -7, 7), ay = clamp(9.81 + (ty - (P.p[1] - this.gy)) * 70 - this.vel[1] * 11, 0, 19), help = ASSIST * TUNE.assist * 1.5 * str;
    if (this.sn) { const T = this.trunkMoment(qp, qc, 55, 11), l = len(T); this.supSolve(V(ax * m * str, ay * m * lerp(0.3, 1, str), az * m * str), mul(T, str * Math.min(1, 200 / Math.max(l, 1))), help, 2.5); this.supApply(); } else this.grf = [0, 0, 0];
    this.rootSet(this.root, qp, 800, 75, help * 0.55); this.rootSet(this.rootC, qc, 650, 60, help * 0.45);
    for (const f of this.feet) { set3(f.pos, K.pl[f.i]); f.swing = true; set3(f.plant, f.pos); f.yaw = this.yaw; } this.legs(dt, true);
    if (K.on > 0) { const e = smooth(0, 0.1, K.on), q = qmul(qconj(P.q), qmul(qY(this.yaw), qX(-0.36))); for (let i = 0; i < 2; i++) { const H = this.j[J_HIP + i * 2], N = this.j[J_KNE + i * 2]; this.set(J_HIP + i * 2, qnlerp(H.tq, q, e), 0.6, 1.2); this.set(J_KNE + i * 2, qnlerp(N.tq, qX(1.86), e), 0.6, 1.2); } } // стегна майже вертикально, гомілки лежать на землі
    this.set(J_SP1, qX(hu * 0.4), 0.8); this.set(J_SP2, qX(hu * 0.4), 0.8); this.head(dt, 0.8);
    for (let i = 0; i < 2; i++) { const s = i ? -1 : 1; this.set(J_SHO + i * 2, qmul(qZ(s * 0.18), qX(-0.1 - hu * 0.6)), 0.4); this.set(J_ELB + i * 2, qX(-0.35), 0.4); }
    this.tone = lerp(0.12, 0.85, str); this.flush(dt, this.tone); this.sub = K.on ? (dead ? 'осідає' : 'на колінах') : 'падає на коліна';
    if (this.stun > 0 || this.upC[1] < 0.2 || P.p[1] - this.gy < 0.2 || (t > 1 && !K.on)) { this.why = 'knees'; this.go('fall', 'падіння'); return; }
    if (t > K.hold && !dead && this.calm > 0.45 && this.pain < 1.15 && fade > 0.3) { K.done = true; this.tries = 0; this.startUp(true); return; }
    if (t > K.hold + 0.45) { const d = K.fwd ? mul(fw, 34) : mul(lf, 34 * K.side); C.impulse(d); this.why = 'knees'; this.calm = Math.min(this.calm, 0.25); this.go('fall', 'валиться'); }
  }

  // Кілька спроб встати зірвались на тому самому місці: відповзти туди, де рівно й вільно
  crawl(dt) {
    const N = this.nm, c = this.com, P = this.b[PELVIS], C = this.b[CHEST], w = this.w;
    const G = w.groundAt(c[0], c[2], c[1], GRD), T = G.body && G.body.tag === 'truck' ? G.body : null;
    if (T || (N.crawl && N.crawl.side)) { // у кузові чи на даху пікапа: перелазить через найближчий борт
      const K = N.crawl && N.crawl.side ? N.crawl : (N.crawl = { side: 0, t: 0 }), B = T || K.b, r = qrot(B.q, V(1, 0, 0)), o = (c[0] - B.p[0]) * r[0] + (c[2] - B.p[2]) * r[2]; K.b = B; if (!K.side) K.side = o < 0 ? -1 : 1; K.t += dt;
      const e = smooth(0, 0.4, K.t), s = K.side, dx = r[0] * s, dz = r[2] * s, rv = (this.vel[0] - B.v[0]) * dx + (this.vel[2] - B.v[2]) * dz, out = o * s > 1.05, f = out ? 0 : clamp((1.1 - rv) * 9, -4, 8) * e, up = out ? 0 : clamp(9.81 + (G.y + 0.42 - c[1]) * 45 - this.vel[1] * 9, 0, 14) * e;
      for (const b of this.b) b.force([dx * f * b.m, up * b.m, dz * f * b.m]);
      for (let i = 0; i < 2; i++) { const q = i ? -1 : 1, n = Math.sin(K.t * 6 + i * Math.PI); this.set(J_HIP + i * 2, qmul(qZ(q * 0.2), qX(-0.8 - 0.5 * n)), 0.6); this.set(J_KNE + i * 2, qX(1.0 + 0.5 * n), 0.6); this.set(J_SHO + i * 2, qmul(qZ(q * 0.5), qX(-1.4 + 0.6 * n)), 0.6); this.set(J_ELB + i * 2, qX(-0.8 - 0.4 * n), 0.6); }
      const n = N.climbN || 0; if (n && K.t > 0.3) for (let i = n > 1 ? 0 : UARM; i < NB; i++) this.b[i].noTruck = true; // заклинило в борту: кінцівки, а далі й тулуб проходять крізь нього
      this.tone = 0.55; this.flush(dt, this.tone); this.sub = 'перелазить через борт'; if (out || !T || K.t > 3) { N.climbN = out || !T ? 0 : n + 1; N.crawl = null; this.tries = 0; this.go('fall', 'падіння'); } return;
    }
    if (!N.crawl) { let bs = 1e9, bd = null; const g0 = w.groundAt(c[0], c[2], c[1] + 0.2, GRD).y; for (let i = 0; i < 12; i++) { const a = i * Math.PI / 6 + this.noise, x = Math.sin(a), z = Math.cos(a), d = V(x, 0, z); let q = 0; for (const y of [0.1, -0.35]) { const r = w.ray(V(c[0], Math.max(c[1] + y, g0 + 0.12), c[2]), d, 1.5, { staticOnly: true }); if (r) q += (1.5 - r.t) * 2; } const g = w.groundAt(c[0] + x * 1.1, c[2] + z * 1.1, c[1] + 0.3, GRD).y, h = w.groundAt(c[0] + x * 1.6, c[2] + z * 1.6, c[1] + 0.3, GRD).y; q += Math.abs(g - h) * 3 + Math.max(0, g - g0) * 2 + (g < g0 - 1 ? 4 : 0) + Math.random() * 0.25; if (q < bs) { bs = q; bd = [x, 0, z]; } } N.crawl = { d: bd, t: 0 }; this.stuckN = (this.stuckN || 0) + 1; }
    const K = N.crawl, lv = Math.min(4, this.stuckN); if (lv >= 2) for (let i = UARM; i < NB; i++) this.b[i].noStatic = K.t < 1.3; if (lv >= 3) for (const i of [ABD, CHEST]) this.b[i].noStatic = K.t < 1.0; // застряг між прутами: кінцівки проходять крізь них
    const d = K.d, v = this.vel, e = smooth(0, 0.25, K.t); K.t += dt; const f = clamp((0.95 - (v[0] * d[0] + v[2] * d[2])) * 9, 0, 5 + 1.5 * lv) * e; for (const b of [P, C, this.b[ABD]]) b.force([d[0] * f * this.mass / 3, (this.com[1] - w.groundAt(c[0], c[2], c[1], GRD).y > 0.45 ? 5 : 2) * e * this.mass / 3, d[2] * f * this.mass / 3]);
    for (let i = 0; i < 2; i++) { const s = i ? -1 : 1, n = Math.sin(K.t * 6 + i * Math.PI); this.set(J_HIP + i * 2, qmul(qZ(s * 0.2), qX(-0.6 - 0.6 * n)), 0.6); this.set(J_KNE + i * 2, qX(0.9 + 0.6 * n), 0.6); this.set(J_SHO + i * 2, qmul(qZ(s * 0.5), qX(-1.6 + 0.7 * n)), 0.6); this.set(J_ELB + i * 2, qX(-0.8 - 0.5 * n), 0.6); }
    this.tone = 0.55; this.flush(dt, this.tone); this.sub = 'відповзає'; if (K.t > 1.5) { N.crawl = null; this.tries = 2; this.st = 0; }
  }

