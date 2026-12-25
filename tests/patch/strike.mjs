// Удари з прицілюванням: хук у голову з розмаху, ляпас, удар ногою, копняк у зад тому, хто відвернувся. Людина сама доходить на відстань удару, замахується всім корпусом і врівноважується на опорній нозі.
// Удари в голову накопичують запаморочення: назбиралося — нокаут (blackout). Хто не бачив хука ззаду — вимикається одразу.
export default rep => {
  const between = (a, b, n) => { const s = rep.src(), i = s.indexOf(a), j = s.indexOf(b, i); if (i < 0 || j < 0) throw new Error('strike: немає ' + (i < 0 ? a : b).slice(0, 80)); rep(s.slice(i, j), n); };
  // T — тривалість; a…b — частка, коли кінцівка летить у ціль; d — відстань між людьми; F — сила руки чи ноги; J — імпульс влучання
  const STR = { jab: { T: 0.42, a: 0.30, b: 0.58, d: 0.55, F: 230, J: 24 }, hook: { T: 0.66, a: 0.42, b: 0.64, d: 0.52, F: 340, J: 46 }, slap: { T: 0.56, a: 0.42, b: 0.66, d: 0.54, F: 200, J: 16 }, kick: { T: 0.82, a: 0.34, b: 0.54, d: 0.84, F: 560, J: 150 }, dec: 8, lead: 0.08, wy: 0.8, ay: 0.06, leg: 0.72, ll: 0.86, rk: 0.28, ko: 70, pl: 1.35 };
  rep("const HEFT = {", `const STR = ${JSON.stringify(STR)};\nconst HEFT = {`);
  between("  punch(i = Math.random()", "  // ---- руки під завданням", `  punch(i = Math.random() < 0.5 ? 0 : 1, high = Math.random() < 0.6) { return this.strike('jab', i, high); },
  // кого бити: найближчий у той бік, куди людина йде чи дивиться
  mark(R) {
    if (this.foe) return this.foe; const w = this.want, l0 = hyp(w[0], w[1]), fx = l0 > 0.3 ? w[0] / l0 : this.fwd[0], fz = l0 > 0.3 ? w[1] / l0 : this.fwd[2]; let best = null, bs = 9;
    for (const h of this.w.humans) { if (h === this || h.off || h.lugBy) continue; const x = h.com[0] - this.com[0], z = h.com[2] - this.com[2], l = hyp(x, z) || 1, c = (x * fx + z * fz) / l; if (l > R || Math.abs(h.gy - this.gy) > 1.1 || (c < 0.1 && l > 0.9)) continue; const s = l - 0.7 * c + (h.state === 'stand' ? 0 : 0.5) + (h.ko > 0 ? 0.5 : 0); if (s < bs) { bs = s; best = h; } }
    return best;
  },
  strike(kind, i, high = true) {
    if (this.state !== 'stand' || this.pu || this.punchCd > 0 || this.calm < 0.45 || this.holding || this.jumpT > 0 || this.airT > 0.05) return false; const foe = this.mark(kind === 'jab' ? 1.5 : 2.3), F = this.feet;
    if (foe && kind !== 'kick' && foe.b[HEAD].p[1] - this.gy < 0.75) { if (kind === 'jab' && this.foe) return false; kind = 'kick'; } // лежачого — ногою
    if (kind === 'kick') i = F[0].swing ? 0 : F[1].swing ? 1 : (F[0].plant[0] - F[1].plant[0]) * this.fwd[0] + (F[0].plant[2] - F[1].plant[2]) * this.fwd[2] < 0.03 ? 0 : 1; else { if (i == null) i = this.lastArm = 1 - (this.lastArm ?? 0); if (this.armOff[i] > 0.2) i = 1 - i; if (this.armOff[i] > 0.2) return false; }
    const q = this.pu = { i, t: 0, T: STR[kind].T, foe, high, hit: false, sw: false, pk: 0, kind, wait: 0, back: false, go: false, p0: null }; if (foe) { const x = foe.com[0] - this.com[0], z = foe.com[2] - this.com[2], l = hyp(x, z) || 1; q.back = (x * foe.fwd[0] + z * foe.fwd[2]) / l > 0.35 && foe.state === 'stand'; }
    return true;
  },
  // куди цілить нога: стоячому — в живіт чи під зад, лежачому — в найближчу частину тулуба
  kickAt(q) {
    const t = q.foe, low = t.state !== 'stand' && t.state !== 'kneel', P = this.b[PELVIS].p; let k = low ? (q.go && q.k > 0 ? q.k : -1) : q.back ? PELVIS : ABD; if (k < 0) { let bd = 9; for (const j of [CHEST, ABD, PELVIS, THIGH, THIGH + 2]) { const d = hyp(t.b[j].p[0] - P[0], t.b[j].p[2] - P[2]) + (j >= THIGH ? 0.1 : 0); if (d < bd) { bd = d; k = j; } } }
    q.k = k; q.low = low; return V(t.b[k].p[0], t.b[k].p[1] + (low ? 0.03 : k === PELVIS ? -0.04 : 0.02), t.b[k].p[2]);
  },
  // підхід і поза корпусу; повертає, куди розвернутись
  strikeBody(dt, X) {
    const q = this.pu, K = STR[q.kind], u = q.t / q.T, s = q.i ? -1 : 1, f = q.foe, kick = q.kind === 'kick', jab = q.kind === 'jab'; let yaw = null;
    if (f) { const p = kick ? this.kickAt(q) : f.b[HEAD].p, x = p[0] - this.com[0], z = p[2] - this.com[2], l = hyp(x, z) || 1, dh = p[1] - this.gy - 0.86, e = l - (kick ? Math.sqrt(Math.max(0.06, (q.low ? STR.ll : STR.leg) ** 2 - dh * dh)) : K.d); yaw = Math.atan2(x, z);
      if (!jab && u < K.b) { const v = e > 0 ? Math.min(3.6, Math.sqrt(STR.dec * e)) : Math.max(-1.4, e * 7), k = kick && u > 0.12 ? 0 : 1; this.want = Math.abs(e) > 0.05 && k ? [x / l * v + f.vel[0], z / l * v + f.vel[2]] : [f.vel[0] * 0.7 * k, f.vel[2] * 0.7 * k]; q.px = p[0] + f.vel[0] * 0.3; q.pz = p[2] + f.vel[2] * 0.3; q.D = l - e; q.near = e; q.cv = (x * (this.vel[0] - f.vel[0]) + z * (this.vel[2] - f.vel[2])) / l; }
      if (!kick) { const dy = this.b[CHEST].p[1] + 0.09 - p[1]; if (dy > 0.05) { X.pit += Math.min(0.8, (dy - 0.05) * 1.3); X.dip += clamp(dy - 0.3, 0, 0.32); } } // ціль нижча — нахилитись до неї
    } else if (q.prop) { // річ під ногою: підступити так, щоб нога її діставала, хоч де вона лежить
      const b = q.prop, x = b.p[0] - this.com[0], z = b.p[2] - this.com[2], l = hyp(x, z) || 1, dh = b.p[1] - this.gy - 0.86, vx = clamp(b.v[0], -3, 3), vz = clamp(b.v[2], -3, 3), e = l - Math.sqrt(Math.max(0.06, STR.ll ** 2 - dh * dh)) - (b.size || 0.3) * 0.4; q.low = b.p[1] - this.gy < 0.45; if (l > 0.25) yaw = Math.atan2(x, z);
      if (u < K.b) { const v = e > 0 ? Math.min(3, Math.sqrt(STR.dec * e)) : Math.max(-1, e * 5), k = u > 0.12 ? 0 : 1; this.want = Math.abs(e) > 0.05 && k ? [x / l * v + vx, z / l * v + vz] : [vx * 0.5 * k, vz * 0.5 * k]; q.px = b.p[0] + vx * 0.25; q.pz = b.p[2] + vz * 0.25; q.D = l - e; q.near = e; q.cv = (x * (this.vel[0] - vx) + z * (this.vel[2] - vz)) / l; }
    } else if (u < K.b) { q.near = 0; this.want = [this.want[0] * 0.4, this.want[1] * 0.4]; }
    if (kick) { const e = smooth(0.1, K.a, u) * (1 - smooth(K.b + 0.05, 0.95, u)), h = this.kickY || 0; X.pit -= (0.16 + 0.34 * clamp(h - 0.45, 0, 0.7)) * e; X.tw += s * -0.25 * e; X.dip += 0.03 * e; } // нога йде вперед — корпус відхиляється назад
    else { const w = jab ? 0.4 : q.kind === 'hook' ? 0.75 : 0.55, k = jab ? 0.55 : q.kind === 'hook' ? 0.8 : 0.6; X.tw += u < K.a ? s * w * smooth(0, 0.6 * K.a, u) : -s * k * (1 - smooth(0.7, 1, u)); X.pit += 0.1; if (!jab) { X.roll += (u < K.a ? s * 0.12 : -s * 0.10) * (1 - smooth(0.7, 1, u)); X.dip += u < K.a ? 0.06 : 0; } }
    return yaw;
  },
  // чи можна починати власне удар: ціль на відстані, для ноги — вага вже на опорній
  strikeTick(dt) {
    const q = this.pu, K = STR[q.kind], u = q.t / q.T, hold = q.kind === 'kick' ? 0.1 : K.a * 0.8; if (!q.foe && !q.prop && u < K.a * 0.7 && this.eye) q.foe = this.mark(q.kind === 'jab' ? 1.5 : 2.3); /* ціль, що з'явилась під час замаху */
    if (!q.go && u >= hold && q.kind !== 'jab') { q.wait += dt; const e = (q.near ?? 0) - Math.max(0, q.cv || 0) * STR.lead, F = this.feet, late = q.wait > 0.95, rk = STR.rk + (!q.low && (q.near ?? 0) - Math.max(0, q.cv || 0) * 0.15 < 0.06 ? q.wait * 1.5 : 0), reach = o => q.D ? hyp(q.px - o.plant[0], q.pz - o.plant[2]) - q.D : 0; // нозі важливо, де стоїть опорна; ціль уже на відстані ноги — ідеальної постави довго не чекає
      if (q.kind !== 'kick') q.go = e < 0.13 || late;
      else { for (const f of F) { const o = F[1 - f.i]; if (f.swing && f.t < 0.55 && o.on && !o.swing && (reach(o) < rk || late)) { q.i = f.i; q.go = true; } } // б'є та нога, що вже в кроці
        if (!q.go) { const o = F[1 - q.i]; q.go = o.on && !o.swing && !F[q.i].swing && (reach(o) < rk || late) && hyp(this.com[0] - o.plant[0], this.com[2] - o.plant[2]) < 0.16; } }
      if (q.wait > 1.4) { this.pu = null; this.punchCd = 0.1; return false; } if (!q.go) return true; }
    q.t += dt; if (!q.sw && q.t >= q.T * K.a) { q.sw = true; this.onSwing && this.onSwing(q.kind); } if (q.t >= q.T || this.state !== 'stand') { this.pu = null; this.punchCd = q.kind === 'jab' ? 0.18 : 0.12; return false; } return true;
  },
  // найближча частина тіла цілі, якої торкнулась рука чи нога
  touches(f, p, r, L) { for (const k of L) { const b = f.b[k], a = b.shapes[0], c = a.type === CAP ? mix3(a.a, a.b, clamp(dot(sub(p, a.a), sub(a.b, a.a)) / Math.max(1e-6, dot(sub(a.b, a.a), sub(a.b, a.a))), 0, 1)) : a.a; if (len(sub(p, c)) < a.r + r) return k; } return -1; },
  strikeArm(dt, used, C) {
    const q = this.pu, K = STR[q.kind], i = q.i; if (this.hold[i]) { this.pu = null; return; } if (!this.strikeTick(dt) || q.kind === 'kick') return;
    const u = q.t / q.T, s = i ? -1 : 1, f = q.foe, fw = this.fwd, lf = this.left, H = this.b[FARM + i * 2], hp = this.hand(i).slice(), sh = add(C.p, qrot(C.q, V(s * SHO_X, SHO_Y - 1.33, 0))).slice(), jab = q.kind === 'jab', left = Math.max(0, (K.b - u) * q.T);
    let hd = f ? (q.high ? f.b[HEAD].p : V(f.b[CHEST].p[0], f.b[CHEST].p[1] - 0.05, f.b[CHEST].p[2])) : add(C.p, add(mul(fw, 0.56), V(0, 0.22, 0))); if (f && !jab) hd = mad(hd, f.vel, Math.min(left, 0.12)); hd = hd.slice();
    const base = add(C.p, add(mul(fw, 0.16), add(mul(lf, s * 0.17), V(0, 0.10, 0)))).slice(); let t, pole, w = 1;
    if (jab) { const e = smooth(0.3, 0.52, u) * (1 - smooth(0.62, 0.95, u)), dv = sub(hd, sh), dl = len(dv); t = mix3(base, mad(sh, dv, Math.min(1.12, 0.60 / Math.max(dl, 0.1))), e).slice(); }
    else { // рука йде дугою збоку: назад і вбік, через зовнішню точку, крізь голову
      const y = clamp(hd[1] - C.p[1], -0.5, 0.6), W0 = add(C.p, add(mul(fw, q.kind === 'slap' ? -0.02 : -0.14), add(mul(lf, s * (q.kind === 'slap' ? 0.52 : 0.40)), V(0, lerp(0.10, y + 0.04, STR.wy), 0)))), A = add(hd, add(mul(lf, s * 0.42), V(fw[0] * -0.12, STR.ay, fw[2] * -0.12))), B = add(hd, add(mul(lf, -s * 0.20), mul(fw, -0.04)));
      if (u < K.a) t = mix3(base, W0, smooth(0, K.a * 0.75, u)); else if (u < K.b) { const e = (u - K.a) / (K.b - K.a), g = 1 - e; t = V(g * g * W0[0] + 2 * g * e * A[0] + e * e * B[0], g * g * W0[1] + 2 * g * e * A[1] + e * e * B[1], g * g * W0[2] + 2 * g * e * A[2] + e * e * B[2]); } else t = mix3(add(C.p, add(mul(fw, 0.30), mul(lf, -s * 0.22))), base, smooth(K.b + 0.05, 1, u));
      t = t.slice(); pole = norm(add(mul(lf, s), V(0, q.kind === 'slap' ? -0.2 : 0.35, 0))).slice();
    }
    this.armTo(i, t, w, jab ? 2.6 : 3, pole); used[i] = 1; if (!jab && !used[1 - i] && !this.hold[1 - i]) { this.armTo(1 - i, add(C.p, add(mul(fw, 0.22), add(mul(lf, -s * 0.10), V(0, 0.20, 0)))), 0.9, 1); used[1 - i] = 1; } // друга рука прикриває обличчя
    if (u <= K.a || u >= K.b + 0.04 || q.hit) return; const e = jab ? t : (() => { const g = Math.min(1, (u - K.a) / (K.b - K.a) + 0.35); const A = add(hd, add(mul(lf, s * 0.42), V(fw[0] * -0.12, STR.ay, fw[2] * -0.12))), B = add(hd, add(mul(lf, -s * 0.20), mul(fw, -0.04))); return mix3(A, B, g); })(), n = norm(sub(e, hp)).slice(), v = dot(H.velAt(hp), n); { const w = H.velAt(hp); q.pk = Math.max(q.pk, hyp(w[0] - this.vel[0], w[1], w[2] - this.vel[2])); } if (v < (jab ? 7.5 : 10)) this.inner(H, hp, C, mul(n, K.F));
    if (!f) return; const k = this.touches(f, hp, jab && !this.eye ? 0.065 : 0.09, jab ? [HEAD, CHEST, ABD, UARM, UARM + 2] : [HEAD, UARM, UARM + 2, CHEST]); if (k < 0) return;
    q.hit = true; const J = K.J * (jab ? 0.7 + 0.6 * Math.random() : clamp(q.pk / 9, 0.55, 1.25)) * Math.min(1.3, TUNE.muscle) * (this.eye ? STR.pl : 1) * (0.6 + 0.4 * this.calm), d = jab ? n : norm(add(mul(n, 1), add(mul(lf, -s * 0.8), mul(fw, 0.5)))).slice(); this.landHit(f, k, d, J * (k === HEAD ? 0.42 : 1), hp, q); H.impulse(mul(d, -J * 0.25), hp); C.impulse(mul(d, -J * (jab ? 0.5 : 0.25)));
  },
  // нога: коліно вгору, випрямити в ціль, забрати назад; решту кроку доробить звичайна хода
  strikeLeg(f, dt) {
    const q = this.pu, K = STR.kick, u = q.t / q.T, P = this.b[PELVIS], o = this.feet[1 - f.i], hip = add(P.p, qrot(P.q, V(f.s * HIP_X, HIP_Y - 0.97, 0))).slice(), t = q.foe; f.swing = true; f.t = 0.5; f.rate = 1; f.need = 9; f.yaw = this.yaw; set3(f.to, o.plant); f.b.noStatic = u > 0.2;
    let at, up = false; if (t) { at = mad(this.kickAt(q), t.vel, 0.05); up = q.back; } else { const b = q.prop; at = b ? mad(b.p, b.v, 0.04) : add(hip, add(mul(this.fwd, 0.85), V(0, 0.02, 0))); }
    this.kickY = clamp(at[1] - this.gy, 0.1, 1.3); const d = sub(at, hip), l = len(d) || 1, far = mad(hip, d, Math.min(l + 0.06, LEG * 0.99) / l).slice(), ch = add(hip, add(mul(this.fwd, up ? 0.12 : 0.30), V(0, up ? -0.55 : -0.34, 0))).slice(); if (!q.p0) q.p0 = f.pos.slice();
    const dn = add(mad(hip, this.fwd, 0.18), V(0, -0.62, 0)); let p; if (u < K.a) p = mix3(q.p0, ch, smooth(0.1, K.a - 0.02, u)); else if (u < K.b) { const e = (u - K.a) / (K.b - K.a); p = mix3(ch, far, Math.min(1, e * 1.35)); } else p = mix3(far, dn, smooth(K.b + 0.03, 0.96, u)); set3(f.pos, V(p[0], p[1] - TIP, p[2]));
    if (u <= K.a || u > K.b + 0.1 || q.hit) return; const tp = this.tip(f.b, TIP).slice(), n = norm(sub(at, hip)).slice(), v = dot(f.b.velAt(tp), n); if (u < K.b && v < 9) this.inner(f.b, tp, P, mul(n, K.F * lerp(0.4, 1, this.calm)));
    if (!t) { const b = q.prop; if (b && len(sub(b.p, tp)) < (b.rad || b.size || 0.3) + 0.12) { q.hit = true; b.impulse(add(mul(this.fwd, Math.min(70, b.m * 7)), V(0, Math.min(25, b.m * 2.2), 0)), tp); this.onHit && this.onHit(tp, 60, 'prop'); } return; }
    const k = this.touches(t, tp, 0.10, q.low ? [ABD, PELVIS, CHEST, THIGH, THIGH + 2, UARM, UARM + 2, FARM, FARM + 2, HEAD] : u < K.b - 0.03 ? [PELVIS, ABD, CHEST] : [PELVIS, ABD, CHEST, THIGH, THIGH + 2, UARM, UARM + 2, FARM, FARM + 2]); if (k < 0) return; q.hit = true; this.landKick(t, k, V(this.fwd[0], up ? 0.42 : clamp(n[1], -0.2, 0.3), this.fwd[2]).slice(), K.J * clamp(v / 6, 0.6, 1.2) * Math.min(1.3, TUNE.muscle) * (this.eye ? STR.pl : 1) * (0.6 + 0.4 * this.calm), tp, q);
  },
  landKick(f, k, d, J, p, q) {
    const n = norm(V(d[0], 0, d[2])).slice(), st = f.state === 'stand'; if (!st) J *= 0.7; for (const [b, w] of k === PELVIS ? [[PELVIS, 0.6], [ABD, 0.2], [CHEST, 0.2]] : [[k, 0.35], [PELVIS, 0.25], [ABD, 0.15], [CHEST, 0.25]]) f.b[b].impulse(mul(d, J * w), b === k ? p : undefined);
    f.pain = Math.min(1.2, f.pain + 0.12); f.react = Math.max(f.react || 0, 0.06); f.calm = Math.max(0, f.calm - (q.back ? 0.12 : 0.24) * (1 - 0.5 * (f.ez || 0)));
    if (st) { const r = f.rx = { zone: q.back ? 'таз' : 'живіт', t: 0, d: q.back ? 0.6 : 1.1, tw: 0, pit: q.back ? -0.30 : 0.55, roll: 0, dip: q.back ? 0 : 0.10, neck: Z2(), both: !q.back, n: 0 }; void r; f.wound = q.back ? { b: f.b[PELVIS], l: [0, -0.02, -0.12], part: PELVIS, both: true } : { b: f.b[ABD], l: [0, 0, 0.09], part: ABD, both: true }; f.woundT = q.back ? 1.8 : 1.3; f.nm.stagger({ ...f.nm.cfg.staggerFall, dir: n, speed: q.back ? 1.5 : 1.1 }); }
    this.onHit && this.onHit(p, J, 'kick', f, k, d); f.onShoved && f.onShoved(this);
  },
  // удари в голову накопичують запаморочення; пройшло межу — людина вимикається
  daze(a) { this.dz = (this.dz || 0) + a * (1 - 0.4 * (this.ez || 0)); if (this.dz >= 1) { this.blackout(this.player ? 3 : 14 + 6 * Math.random()); return true; } return false; },
  blackout(T) { this.dz = 0; this.ko = Math.max(this.ko || 0, T); this.stun = Math.max(this.stun, 0.5); this.pu = null; this.release(); this.rx = null; this.woundT = 0; this.knock(); this.calm = 0.1; this.onShoved && this.onShoved(null); },
`);
  between("  landHit(f, k, n, J, p) {", "  take(i, b, p, fmax)", `  landHit(f, k, n, J, p, q) {
    const kind = q ? q.kind : 'jab', hd = k === HEAD, big = kind === 'hook', ko = hd && f.daze(big ? (q.back ? 1.8 : 0.55) : kind === 'slap' ? 0.12 : 0.16); f.b[k].impulse(mul(n, J), p); if (hd) f.b[CHEST].impulse(mul(n, J * (kind === 'slap' ? 0.4 : 0.8))); this.onHit && this.onHit(p, J, kind, f, k, n, ko); f.onShoved && f.onShoved(this);
    if (ko) { const o = J / (STR[kind].J * 0.42); f.b[HEAD].impulse(mul(n, J * 0.5)); for (const [b, w] of [[CHEST, 0.6], [ABD, 0.2], [PELVIS, 0.2]]) f.b[b].impulse(V(n[0] * STR.ko * o * w, STR.ko * 0.25 * o * w, n[2] * STR.ko * o * w)); return; } // останній удар кладе: тіло летить туди, куди його вдарили
    f.calm = Math.max(0, f.calm - (hd ? 0.16 : 0.09) * (kind === 'slap' ? 0.4 : 1) - 0.06 * Math.random()); f.pain = Math.min(1.2, f.pain + 0.10); f.react = Math.max(f.react || 0, 0.06);
    if (hd && kind !== 'jab') { const s = dot(n, f.left); f.rx = { zone: 'голова', t: 0, d: 0.55, tw: s * (big ? 0.5 : 0.3), pit: 0, roll: s * -0.2, dip: big ? 0.05 : 0, neck: [0.15, s * -0.8], both: false, n: 0 }; f.wound = { b: f.b[HEAD], l: [s > 0 ? -0.10 : 0.10, -0.03, 0.05], part: k, both: false }; f.woundT = Math.max(f.woundT, kind === 'slap' ? 1.6 : 1.1); } // тримається за щоку
    else { f.wound = { b: f.b[k], l: [0, 0, 0.09], part: k, both: false }; f.woundT = Math.max(f.woundT, hd ? 0.7 : 0.4); }
    if (f.state === 'stand' && (kind === 'hook' || Math.random() < (kind === 'slap' ? 0.3 : 0.55))) f.nm.stagger({ ...f.nm.cfg.staggerFall, dir: n, speed: (big ? 1.0 : 0.7) + 0.5 * Math.random() });
  },
`);
  between("    if (this.pu) { const u = this.pu.t / this.pu.T", "    if (this.guard && st)", "    if (this.pu && st) { const y = this.strikeBody(dt, X); if (y != null) yawTo = y; }\n");
  between("    if (this.pu) { const q = this.pu; q.t += dt;", "    if (this.guard && st && !(this.stun > 0)) for", "    if (this.pu) { if (!st) this.pu = null; else this.strikeArm(dt, used, C); }\n");
  rep("const kk = damp(st ? 6 : 12, dt);", "const kk = damp(this.pu ? 13 : st ? 6 : 12, dt);");
  // нога, що б'є, не слухається планувальника кроків
  rep("      if (f.swing) {\n        if (!F[1 - f.i].on", "      if (this.pu && this.pu.kind === 'kick' && this.pu.i === f.i && this.pu.go) { f.kk = 1; f.goal = null; this.gath = null; this.strikeLeg(f, dt); continue; }\n      if (f.kk) { f.kk = 0; f.swing = true; f.t = 0.45; f.T = 0.36; f.rate = 1; f.tick = 3; f.nx = f.nz = 0; f.ny = this.gy; f.lx = null; f.ex = f.ez = 0; f.hgt = f.hgtT = f.lift = 0; set3(f.from, sole); set3(f.to, sole); f.y0 = f.yaw; }\n      if (f.swing) {\n        if (!F[1 - f.i].on");
  rep("const l = len(q), mx = lerp(110, FLOW.sd, rs_) * lerp(0.3, 1, this.calm);", "const l = len(q), mx = (f.kk ? 420 : lerp(110, FLOW.sd, rs_)) * lerp(0.3, 1, this.calm);");
  rep("lw = 1 - 0.8 * this.legWeak[f.i], tl =", "lw = (1 - 0.8 * this.legWeak[f.i]) * (f.kk ? 2.2 : 1), tl = f.kk ? 1.5 :");
  // вага переходить на опорну ногу
  rep("let gx = 0, gz = 0, gyf = 0;", "let gx = 0, gz = 0, gyf = 0; const kq = this.pu && this.pu.kind === 'kick' && (this.pu.go || (this.pu.near ?? 9) < 0.3) ? F[1 - this.pu.i] : null;");
  rep("      if (this.gath) { const f = this.gath.f, o = F[1 - f.i], q = this.gath.go", "      if (kq && !kq.swing) { const u = this.pu.t / this.pu.T, b = u > 0.7 ? 0.05 : 0; gx = clamp((kq.plant[0] + this.fwd[0] * b - this.com[0]) * 30 - v[0] * 8, -4.5, 4.5); gz = clamp((kq.plant[2] + this.fwd[2] * b - this.com[2]) * 30 - v[2] * 8, -4.5, 4.5); } else if (this.gath) { const f = this.gath.f, o = F[1 - f.i], q = this.gath.go");
  // непритомність
  rep("    if (!this.stun) this.calm =", "    if (this.ko > 0) { this.ko -= dt; if (this.ko > 0) { this.stun = Math.max(this.stun, 0.4); if (this.state === 'stand') this.knock(); } } this.dz = Math.max(0, (this.dz || 0) - 0.06 * dt);\n    if (!this.stun) this.calm =");
  { const s = rep.src(); let n = 0; for (const t of ["this.sub = this.nm.dead ? 'мертвий' : this.nm.zap ? 'електрошок' : this.nm.fire ? 'горить' : this.stun > 0 ? 'приголомшений'", "this.sub = this.nm.dead ? 'мертвий' : this.nm.zap ? 'електрошок' : this.nm.fire ? 'збиває полум’я' : this.stun > 0 ? 'приголомшений'"]) { if (s.includes(t)) { rep(t, t.replace("this.stun > 0 ?", "this.ko > 0 ? 'непритомний' : this.stun > 0 ?")); n++; } } if (n < 2) throw new Error('strike: підписи ' + n); }
  rep("if (r < 0.74) h.punch(); else if (r < 0.88) h.shove();", "if (r < 0.40) h.punch(); else if (r < 0.56) h.strike('hook'); else if (r < 0.62) h.strike('slap'); else if (r < 0.76) h.strike('kick'); else if (r < 0.88) h.shove();");
  rep("this.guard ? \"б'ється\"", "this.pu && this.pu.kind !== 'jab' ? { hook: 'хук', slap: 'ляпас', kick: this.pu.back ? 'копняк' : \"б'є ногою\" }[this.pu.kind] : this.guard ? \"б'ється\"");
  // бити ногою можна й ящик чи м'яч
  rep("q.back = (x * foe.fwd[0] + z * foe.fwd[2]) / l > 0.35 && foe.state === 'stand'; }", "q.back = (x * foe.fwd[0] + z * foe.fwd[2]) / l > 0.35 && foe.state === 'stand'; } else if (kind === 'kick') { let bd = 1.25; for (const b of this.w.props) if (b.im && b.m < 60 && b.kind !== 9) { const x = b.p[0] - this.com[0], z = b.p[2] - this.com[2], l = hyp(x, z); if (l < bd && b.p[1] - this.gy < 1.1 && (x * this.fwd[0] + z * this.fwd[2]) > 0.5 * l) { bd = l; q.prop = b; } } }");
  rep("on_punch() { this.reach(); this.me.punch(); }", "on_punch() { this.reach(); this.me.punch(); } on_strike(k) { this.reach(); this.me.strike(k); } on_ko() { const me = this.me, h = (this.reach(), me.mark(2.5)); if (h) h.blackout(20); }");
};
