// @ турнік і мотузка
import { Z2, Z3, V, add, sub, mul, mad, dot, cross, hyp, len, norm, clamp, lerp, smooth, wrapPi, damp, qmul, qconj, qrot, qirot, qX, qY, qZ, qnlerp, qlog } from '../../core/math.js';
import { Joint } from '../../physics/Joint.js';
import { TUNE, PELVIS, CHEST, UARM, FARM, THIGH, SHIN, RIG, HIP_Y, HIP_X, TIP, L_TH, L_SH, UP, ASSIST, PARTS, J_SP1, J_SP2, J_HIP, J_KNE } from '../rig.js';
import { Human } from '../Human.js';
import { GRC, HANG, lpt } from '../config.js';

Object.assign(Human.prototype, {
  // Точка опори з параметром s (уздовж) і l (ліворуч від того, хто лізе)
  gripPt(G, s, l = 0) {
    if (G.kind === 'bar') { const B = G.body, d = sub(G.b, G.a), u = norm(d), p = mad(G.a, u, clamp(s, 0.05, len(d) - 0.05)); lpt.p = (B ? add(B.p, qrot(B.q, p)) : p).slice(); lpt.body = B || this.w.ground; }
    else if (G.kind === 'ladder') { const f = [Math.sin(G.yaw), Math.cos(G.yaw)], top = s > G.y1 - 0.02, k = top ? 0.17 : 0; lpt.p = [G.p[0] + f[1] * l + f[0] * k, top ? G.y1 + 0.035 : s, G.p[1] - f[0] * l + f[1] * k]; lpt.body = this.w.ground; }
    else { const n = G.seg.length, t = clamp(s / G.L, 0, 0.9999) * n, i = Math.floor(t), b = G.seg[i]; lpt.p = add(b.p, qrot(b.q, V(0, (0.5 - (t - i)) * G.L / n, 0))).slice(); lpt.body = b; }
    return lpt;
  },
  // Найближча опора, до якої дотягнеться рука
  findGrip(mode) {
    const C = this.b[CHEST].p, P = this.b[PELVIS].p; let best = null, bd = 9; const sh = V(C[0], C[1] + 0.09, C[2]).slice(); if (mode === 'air') for (let i = 0; i < 3; i++) sh[i] += this.vel[i] * 0.11;
    for (const G of this.w.grips || []) {
      let d, s, dir;
      if (G.kind === 'bar') { const a = G.body ? add(G.body.p, qrot(G.body.q, G.a)).slice() : G.a, b = G.body ? add(G.body.p, qrot(G.body.q, G.b)).slice() : G.b, u = sub(b, a), l = len(u); s = clamp(dot(sub(sh, a), u) / l, 0.25, l - 0.25); const p = mad(a, u, s / l), q = sub(p, sh), h = hyp(q[0], q[2]); if (mode === 'walk' || mode === 'swim') continue; if (mode === 'jump' ? h > 0.55 || q[1] < 0.2 || p[1] - this.gy > HANG.reachUp : len(q) > 0.6) continue; d = len(q); const n = norm(cross(u, UP)); dir = dot(n, this.fwd) < 0 ? mul(n, -1).slice() : n.slice(); }
      else if (G.kind === 'ladder') { continue; const f = V(Math.sin(G.yaw), 0, Math.cos(G.yaw)), q = V(G.p[0] - P[0], 0, G.p[1] - P[2]), a = dot(q, f), l = Math.abs(q[0] * f[2] - q[2] * f[0]); if (l > 0.35 || a < -0.05 || a > (mode === 'walk' ? 0.42 : mode === 'swim' ? 0.95 : 0.6) || C[1] < G.y0 + 0.5 || C[1] > G.y1 + 0.2 || dot(f, this.fwd) < 0.5) continue; if (mode === 'walk' && (this.want[0] * f[0] + this.want[1] * f[2]) < 0.6 * hyp(this.want[0], this.want[1])) continue; d = a; s = 0; dir = f.slice(); }
      else { if (mode === 'walk' || mode === 'swim') continue; let m = 9; for (let i = 0; i < G.seg.length * 2; i++) { const t = (i + 0.5) / (G.seg.length * 2) * G.L, p = this.gripPt(G, t).p, e = len(sub(p, sh)); if (e < m && p[1] > sh[1] - 0.15) { m = e; s = t; } } if (m > (mode === 'air' ? 0.6 : 0.75)) continue; const p = this.gripPt(G, s).p, q = V(p[0] - P[0], 0, p[2] - P[2]); if (len(q) > 0.12 && dot(q, this.fwd) < -0.1) continue; d = m; dir = this.fwd.slice(); }
      if (d < bd) { bd = d; best = { G, s, dir }; }
    }
    return this.findLadder(mode) || best;
  },
  tryGrip(dt) {
    const N = this.nm; this.gripCd = Math.max(0, (this.gripCd || 0) - dt); if (!this.w.grips || !this.w.grips.length || this.gripCd > 0 || this.stun > 0 || N.dead || N.zap || N.kp || N.fire || this.armOff[0] > 0.3 || this.armOff[1] > 0.3) return false;
    const st = this.state === 'stand', air = st ? this.jumpT > 0 && this.noSup > 0.02 : !this.grounded && this.calm > 0.2 && this.vel[1] > -8.5; let mode = null;
    if (air) mode = 'air'; else if (!st || this.calm < 0.6) return false; else if (this.jump) mode = 'jump'; else if (this.grab) mode = 'grab'; else if (hyp(this.want[0], this.want[1]) > 0.4) mode = 'walk'; else return false;
    if (st && !air && mode !== 'jump' && (this.gck = ((this.gck || 0) + 1) & 3)) return false;
    if (st && this.injA && this.crippled()) return false; const g = this.findGrip(mode); if (!g) return false; if (mode === 'grab' && g.G.kind === 'bar' && !g.G.body && g.G.a[1] > this.gy + 1.95) return false;
    this.startHang(g, mode); return true;
  },
  startHang(g, mode) {
    if (g.G.kind === 'ladder') return this.startLadder(g, mode); this.release(); const G = g.G, P = this.b[PELVIS].p, c = this.hg = { G, dir: g.dir, mode, j: [null, null, null, null], s: [0, 0, 0, 0], l: [0, 0, 0, 0], over: [0, 0, 0, 0], cd: [0, 0, 0, 0], sta: 1 - 0.4 * Math.min(1, this.pain), pull: 0, off: 0, got: false, mv: -1, n: 0, t: 0, q0: this.b[PELVIS].q.slice(), qc: this.b[CHEST].q.slice(), pump: 0 };
    if (G.kind === 'bar') { const u = norm(G.body ? qrot(G.body.q, sub(G.b, G.a)) : sub(G.b, G.a)), L = len(sub(G.b, G.a)), k = dot(u, V(c.dir[2], 0, -c.dir[0])) > 0 ? 1 : -1; c.sgn = k; const m = clamp(g.s, 0.3, L - 0.3); c.s[0] = m + k * 0.21; c.s[1] = m - k * 0.21; }
    else if (G.kind === 'ladder') { const st = G.step, r = Math.max(2, Math.round((P[1] + 0.5 - G.y0) / st)); c.st = st; c.s = [r + 1, r, 1, 1].map(x => G.y0 + x * st); const f = Math.max(1, Math.round((P[1] - 0.62 - G.y0) / st)); c.s[2] = G.y0 + f * st; c.s[3] = G.y0 + (f + 1) * st; c.l = [0.19, -0.19, 0.09, -0.09]; c.y = P[1]; }
    else { c.st = HANG.step; const s = clamp(g.s, 0.5, G.L - 0.2); c.s = [s - 0.12, s + 0.10, s + 1.12, s + 1.22]; c.l = [0, 0, 0, 0]; c.y = s; }
    c.gp = this.feet.map(f => this.tip(f.b, TIP).slice()); this.go('hang', ''); this.vt[0] = this.vt[1] = 0; if (mode === 'jump' && G.kind !== 'ladder') this.leap(); this.jump = false; this.airT = 0; this.onGrab && this.onGrab();
  },
  offGrip(k) { const c = this.hg; if (c && c.j[k]) { this.w.removeJoint(c.j[k]); c.j[k] = null; } },
  hangEnd(why, up) {
    const c = this.hg; if (!c) return; for (let k = 0; k < 4; k++) this.offGrip(k); this.hg = null; this.skipProp = null; this.gripCd = why ? 0.9 : 0.6; this.climbCd = Math.max(this.climbCd || 0, 0.3);
    if (up) { const v = this.vel.slice(); this.stood(); this.sub = ''; this.vt[0] = v[0] * 0.8; this.vt[1] = v[2] * 0.8; if (up === 2) { this.rise = null; this.rt = 0.3; for (const f of this.feet) { f.swing = true; f.t = 0.99; f.b.tipT = 1; } this.noSup = 0.5; this.airT = 0.01; } } else { this.why = why; this.go('fall', 'зривається'); }
  },
  hanging(dt) {
    if (this.hg.lad) return this.laddering(dt); const c = this.hg, w = this.w, G = c.G, P = this.b[PELVIS], C = this.b[CHEST], m = this.mass, bar = G.kind === 'bar', rope = G.kind === 'rope', lad = G.kind === 'ladder', d = c.dir, lf = V(d[2], 0, -d[0]).slice(); c.t += dt;
    const held2 = c.j[0] && c.j[1], str = smooth(0.06, 0.4, this.calm) * Math.min(1.25, TUNE.muscle) * (1 - 0.35 * Math.min(1, this.pain)), wf = this.want[0] * d[0] + this.want[1] * d[2], wl = this.want[0] * lf[0] + this.want[1] * lf[2];
    this.feet.forEach(f => { f.swing = true; f.gb = w.ground; }); for (const b of this.b) if (b.part >= UARM) b.noStatic = b.part < THIGH || (lad && (held2 || b.part === THIGH || b.part === THIGH + 2)); const Pt = (k, s = c.s[k]) => { const g = this.gripPt(G, s, c.l[k]); return g; };
    // --- хвати: тягнуться, чіпляються, зриваються
    let hands = 0, feetOn = 0; const held = [0, 0, 0, 0], tired = smooth(0, 0.22, c.sta), limb = k => k < 2 ? this.b[FARM + k * 2] : this.b[SHIN + (k - 2) * 2], tip = k => k < 2 ? this.hand(k) : this.tip(limb(k), TIP), lb = k => k < 2 ? [0, RIG.handY - PARTS[FARM][1][1], 0] : [0, TIP - PARTS[SHIN][1][1], 0], tgt = [];
    for (let k = 0; k < 4; k++) {
      if (k > 1 && bar) continue; c.cd[k] = Math.max(0, c.cd[k] - dt); const H = limb(k), J = c.j[k], hurt = k < 2 ? this.armOff[k] > 0.1 : this.legWeak[k - 2] > 0.5, g = Pt(k), p = g.p; tgt[k] = p;
      if (J) { J.fmax = (k < 2 ? HANG.grip * (c.t < 0.7 ? 1.5 : 1) * (0.25 + 0.75 * tired) : 1300) * Math.min(1.2, TUNE.muscle) * (0.3 + 0.7 * smooth(0.02, 0.2, this.calm)); const pl = len(J.pi) / w.h; c.over[k] = pl > J.fmax * 0.97 ? c.over[k] + dt : 0; if (hurt || c.over[k] > (k < 2 ? 0.16 : 0.1)) { this.offGrip(k); c.cd[k] = c.over[k] > 0.1 ? 0.35 : 0.1; if (k < 2) c.jerk = 1; } else { held[k] = 1; k < 2 ? hands++ : feetOn++; } continue; }
      if (hurt || c.cd[k] > 0 || c.mv === k || (k > 1 && held[0] + held[1] < 2) || (k < 2 && tired < 0.05)) continue;
      const h = tip(k), e = sub(p, h), l = len(e), hv = H.velAt(h), gv = g.body.velAt(p), B = k < 2 ? C : P, q = k < 2 ? 420 : 700, mx = k < 2 ? (c.got ? 85 : 85 + 30 * Math.min(6, len(this.vel))) : 120; let f = V(e[0] * q - (hv[0] - gv[0]) * 12, e[1] * q - (hv[1] - gv[1]) * 12, e[2] * q - (hv[2] - gv[2]) * 12); const fl = len(f); if (fl > mx) f = mul(f, mx / fl); this.inner(H, h, B, f);
      if (l < (c.got && c.t - c.t0 > 0.15 ? 0.08 : 0.11 + 0.012 * Math.min(6, len(this.vel)))) { const j = new Joint(g.body, H, { type: 'point', la: qirot(g.body.q, sub(p, g.body.p)).slice(), lb: lb(k), fmax: HANG.grip }); w.addJoint(j); c.j[k] = j; held[k] = 1; if (k < 2) { hands++; if (!c.got) { c.got = true; c.t0 = c.t; } this.onGrab && this.onGrab(); } else feetOn++; }
    }
    if (c.got) for (let k = 0; k < 2; k++) { c.ms_ ||= Z2(); if (held[k] || c.mv === k || !held[1 - k]) { c.ms_[k] = 0; continue; } c.ms_[k] += dt; if (c.ms_[k] > 0.18 && !lad) { const o = c.s[1 - k], e = c.s[k] - o, mn = rope ? 0.09 : 0.24; if (Math.abs(e) > mn) c.s[k] -= Math.sign(e) * dt * 0.9; } else if (lad && c.ms_[k] > 0.7) { c.s[k] += c.s[k] > c.s[1 - k] ? -c.st : c.st; c.ms_[k] = 0; } } // не дотягнувся: береться ближче
    c.sta = clamp(c.sta - dt / HANG.stamina * (hands === 1 ? 2.2 : 1) * (feetOn ? 0.25 : 1) * (c.pull > 0.3 ? 2.5 : 1), 0, 1); c.off = hands ? 0 : c.off + dt;
    // --- відпускає: стрибком, від удару, від утоми
    const swing = this.vel[0] * d[0] + this.vel[2] * d[2]; const low = P.p[1] - w.groundAt(P.p[0], P.p[2], P.p[1], GRC).y; this.gy = P.p[1] - low;
    if (this.nm.dead || this.nm.zap || this.stun > 0 || this.calm < 0.06 || c.off > (c.got ? 0.28 : 0.75)) { const fine = !c.got && this.calm > 0.6 && !this.nm.dead; this.hangEnd(fine ? '' : c.sta < 0.06 ? 'tired' : 'grip', fine ? 2 : 0); return; }
    if (this.jump && c.got && c.t - c.t0 > 0.35) { this.jump = false; if (lad || rope) { P.impulse(mul(d, lad ? -90 : 40)); C.impulse(mul(d, lad ? -70 : 40)); } this.hangEnd('', 2); return; } this.jump = false;
    this.supBegin(); const cf = qrot(C.q, V(0, 0, 1)); let yw = Math.atan2(d[0], d[2]), pose = null;
    if (bar) {
      // --- турнік. Перехоплення вздовж, розгойдування, підтягування
      const hy = tgt[0] ? (tgt[0][1] + tgt[1][1]) / 2 : 0, mx = (tgt[0][0] + tgt[1][0]) / 2, mz = (tgt[0][2] + tgt[1][2]) / 2, hv = Pt(0).body.velAt(tgt[0]).slice(); const Lb = len(sub(G.b, G.a));
      if (Math.abs(wl) > 0.4 && hands === 2 && c.mv < 0 && !this.grab && this.st > 0.5) { const dr = Math.sign(wl) * c.sgn, a = wl > 0 ? 0 : 1, spread = Math.abs(c.s[0] - c.s[1]), k = spread < 0.4 ? a : 1 - a, ns = c.s[k] + dr * (spread < 0.4 ? 0.2 : Math.max(0.05, spread - 0.3)); if (ns > 0.12 && ns < Lb - 0.12) { c.pre = (c.pre || 0) + dt; if (c.pre > 0.3) { c.pre = 0; this.offGrip(k); c.mv = k; } c.mt = 0; c.ms = c.s[k]; c.ns = ns; } }
      if (c.mv >= 0) { const k = c.mv; c.mt += dt / 0.24; c.s[k] = lerp(c.ms, c.ns, Math.min(1, c.mt)); if (c.mt >= 1) { c.mv = -1; c.s[k] = c.ns; } }
      const up = this.grab && hands === 2 && c.sta > 0.1 && Math.abs(swing) < 1.4 ? 1 : c.got && c.sta > 0.06 && (c.mv >= 0 || hands === 1 || c.pre > 0) ? 0.5 : 0; c.pull = lerp(c.pull, up, damp(up ? (up < 1 ? 9 : 2.2) : 3.5, dt)); if (!up && c.pull < 0.02) c.pull = 0; c.hgt = lerp(c.hgt || 0, up === 1 ? 1 : 0.1, damp(up === 1 ? 2.6 : 6, dt)); if (!c.pump) for (const b of this.b) b.gdrag = 0.25;
      const amp = Math.abs(wf) > 0.4 && hands === 2 ? 1 : 0; c.pump = lerp(c.pump, amp, damp(4, dt)); const ph = clamp(swing * 1.1, -1, 1), dang = 0.12 * Math.sin(this.t * 1.7);
      pose = { hip: -0.10 + dang * 0.5 - 0.55 * Math.min(c.pull, c.hgt || 0) + c.pump * (ph > 0 ? -0.85 * ph : 0.35 * -ph), kn: 0.25 + 0.7 * Math.min(c.pull, c.hgt || 0) + c.pump * (ph > 0 ? 0.1 : 0.75 * -ph), sp: c.pump * (ph > 0 ? 0.22 * ph : -0.22 * -ph) + 0.06, k: 0.35 + 0.35 * c.pump, dang };
      if (c.pull > 0) { // лікті згинаються, підборіддя йде над поперечину
        const ty = hy - lerp(1.02, 0.56, Math.min(c.pull, c.hgt)), bk = 0.17 * c.hgt, tx = mx - d[0] * bk, tz = mz - d[2] * bk, k = 60 * Math.min(1, c.pull * 1.8), kd = 12 * Math.min(1, c.pull * 1.8); for (let i = 0; i < 2; i++) if (held[i]) this.supAdd(this.b[FARM + i * 2], this.hand(i), HANG.arm * (hands === 1 ? 1.75 : 1) * str * (0.4 + 0.6 * tired), 1.2, C, this.hand(i), 50 + i);
        const fx = clamp((tx - P.p[0]) * k - (this.vel[0] - hv[0]) * kd, -4, 4), fz = clamp((tz - P.p[2]) * k - (this.vel[2] - hv[2]) * kd, -3, 3), fy = clamp(9.81 * Math.min(1, c.pull * 3) + (ty - P.p[1]) * k - (this.vel[1] - hv[1]) * kd, 0, 13);
        const hz = lerp(0.12, 1, smooth(0.15, 0.5, c.hgt));
        if (this.sn) { const q = qY(yw), T = this.trunkMoment(qmul(q, qX(-0.1)), qmul(q, qX(-0.12)), 40, 9), l = len(T), hp = ASSIST * TUNE.assist * 1.2 * str * c.pull; this.supSolve(V(fx * m * hz, fy * m, fz * m * hz), mul(T, Math.min(1, 150 / Math.max(l, 1))), hp, 1.6); this.supApply(); this.rootSet(this.root, q, 260, 40, hp * 0.5); this.rootSet(this.rootC, q, 260, 40, hp * 0.5); }
      } else if (c.pump > 0.2 && Math.abs(P.p[1] - hy) > 0.5) { // розгойдування: руки й прес штовхають тіло в такт, до розмаху ~55°
        const hx = (this.com[0] - mx) * d[0] + (this.com[2] - mz) * d[2], a = Math.abs(hx) / Math.max(0.3, hy - this.com[1]), F = 95 * c.pump * str * Math.max(0, 1 - a / 1.25) * Math.sign(swing + 0.05 * wf); this.inner(P, P.p, C, mul(d, F * 1.0)); C.force(mul(d, F * 0.55)); P.force(mul(d, F * 0.3)); }
      const back = add(add(mul(d, -0.25), V(0, -0.9, 0)), Z3()); for (let i = 0; i < 2; i++) { const s = i ? -1 : 1; if (this.armOff[i] < 0.1) this.armTo(i, tgt[i], 0.95, held[i] ? (c.pull > 0.05 ? 0.8 : 0.22) : 1.5, norm(add(back.slice(), mul(lf, s * 0.6)))); }
      if (!c.got) { pose.hip = -0.35; pose.kn = 0.5; }
    } else {
      // --- драбина й мотузка: рука з протилежною ногою, тулуб іде за ними
      const sg = lad ? 1 : -1, top = lad ? G.y1 : 0.45, on = held[0] + held[1] + held[2] + held[3], v = Math.abs(wf) > 0.3 ? Math.sign(wf) : 0; if (on === 4 || (rope && hands === 2)) c.rdy = (c.rdy || 0) + dt; else c.rdy = 0;
      if (c.mv < 0 && v && c.rdy > 0.04 && (Math.abs(c.ey || 0) < 0.09 || c.rdy > 0.5) && hands === 2 && c.sta > 0.08) { // наступна пара
        const lowH = sg * (c.s[0] - c.s[1]) < 0 ? 0 : 1, k = v > 0 ? lowH : 1 - lowH, f = 3 - k, D = v * sg * 2 * c.st; let ns = c.s[k] + D, nf = c.s[f] + D; if (rope) { ns = c.s[1 - k] + v * sg * 0.24; nf = c.s[k ? 2 : 3] + v * sg * 0.24; }
        const okUp = lad ? (v > 0 ? c.s[k] < top - 0.02 : nf >= G.y0 + c.st * 0.9) : ns > top && ns < G.L - 0.15;
        if (lad && v > 0) ns = Math.min(ns, G.y1); if (okUp) { this.offGrip(k); this.offGrip(f); c.mv = k; c.mf = f; c.mt = 0; c.ms = c.s[k]; c.ns = ns; c.fs = c.s[f]; c.nf = rope ? Math.min(nf, G.L - 0.05) : Math.min(nf, G.y1 - c.st * 1.5); }
        else if (lad && v > 0 && c.s[0] >= top - 0.02 && c.s[1] >= top - 0.02) { const L = this.findLedge(d, 1.0, [G.p[0], G.y1, G.p[1]]); if (L) { const hp = [this.hand(0), this.hand(1)].map(x => x.slice()); this.hangEnd('', 1); this.startClimb(L, hp); this.climbing(dt); return; } }
        else if (v < 0 && low < (lad ? 1.25 : 1.3)) { this.hangEnd('', 1); return; }
      }
      if (c.mv >= 0) { const k = c.mv; c.mt += dt / (HANG.move * lerp(1.7, 1, tired) * lerp(1.5, 1, str)); const u = Math.min(1, c.mt), e = u * u * (3 - 2 * u); c.s[k] = lerp(c.ms, c.ns, e); c.s[c.mf] = lerp(c.fs, c.nf, e); if (u >= 1) { c.s[k] = c.ns; c.s[c.mf] = c.nf; c.mv = -1; } }
      const h0 = this.gripPt(G, c.s[0], 0).p, h1 = this.gripPt(G, c.s[1], 0).p, H = [(h0[0] + h1[0]) / 2, (Math.min(h0[1], h1[1]) * 0.5 + Math.max(h0[1], h1[1]) * 0.5), (h0[2] + h1[2]) / 2], hb = this.gripPt(G, (c.s[0] + c.s[1]) / 2, 0), hv = hb.body.velAt(hb.p).slice();
      const hy = c.mv >= 0 ? (H[1] * 0.4 + (this.gripPt(G, c.ns).p[1] + this.gripPt(G, c.s[1 - c.mv]).p[1]) * 0.3) : H[1], vy = c.hy == null || !c.got ? 0 : clamp((hy - c.hy) / dt - hv[1], -0.9, 0.9); c.hy = hy; c.vy = lerp(c.vy || 0, vy, damp(12, dt)); H[1] = hy;
      c.ey = H[1] - (lad ? 0.60 : 0.66) - P.p[1]; if (lad && c.mv < 0 && hands === 2) for (const k of [2, 3]) { c.mf_ ||= [0, 0, 0, 0]; if (held[k]) c.mf_[k] = 0; else if ((c.mf_[k] += dt) > 0.4) { c.mf_[k] = 0; let r = Math.max(1, Math.round((P.p[1] - 0.62 - G.y0) / c.st)); const o = c.s[5 - k]; if (Math.abs(G.y0 + r * c.st - o) < 0.05) r += r > 1 && c.s[k] < o ? -1 : 1; c.s[k] = G.y0 + r * c.st; } }
      if (lad) for (const k of [2, 3]) { c.ls_ ||= [0, 0, 0, 0]; c.ls_[k] = held[k] && c.mv < 0 && held[5 - k] + held[0] + held[1] > 0 && c.ey > 0.1 && P.p[1] - c.s[k] > 0.78 ? c.ls_[k] + dt : 0; if (c.ls_[k] > 0.12) { this.offGrip(k); c.ls_[k] = 0; c.s[k] += c.st * (Math.abs(c.s[k] + c.st - c.s[5 - k]) < 0.05 ? 2 : 1); } } // нога внизу тримає тіло натягнутим: переставити вище
      const gnd = lad && hands < 2 && c.t < 1;
      const off = lad ? 0.36 : 0.23, ty = H[1] - (lad ? 0.60 : 0.66), tx = H[0] - d[0] * off, tz = H[2] - d[2] * off, k = c.got || gnd ? 60 : 0, kd = 8;
      for (let i = 0; i < 2; i++) if (held[i]) { const h = this.hand(i); this.supAdd(this.b[FARM + i * 2], h, HANG.arm * (hands === 1 ? 1.6 : 1.15) * str * (0.35 + 0.65 * tired), 1.4, C, h, 50 + i); } for (let i = 0; i < 2; i++) if (held[2 + i]) { const h = tip(2 + i); this.supAdd(this.b[SHIN + i * 2], h, (lad ? 1100 : 420) * str * (1 - 0.6 * this.legWeak[i]), lad ? 1.2 : 0.8, P, h, 60 + i); }
      if (gnd) for (const f of this.feet) if (f.b.tipT < 0.05 && !held[2 + f.i]) this.supLeg(f, 1500 * str); // поки руки тягнуться до щабля, стоїть на землі
      const bu = this.buoy || 0, cl2 = (a, m) => clamp(a, -m, m), fx = cl2((tx - P.p[0]) * k - (this.vel[0] - hv[0]) * kd, 4), fz = cl2((tz - P.p[2]) * k - (this.vel[2] - hv[2]) * kd, 4), fy = clamp(9.81 * (1 - bu) + cl2((gnd ? 0.93 + this.gy - P.p[1] : ty - P.p[1]) * k, 5) - (this.vel[1] - hv[1] - c.vy) * kd, -4 * Math.min(1, bu), 17);
      const q = qY(yw), roll = c.mv >= 0 ? (c.mv ? 1 : -1) * 0.07 * Math.sin(Math.PI * Math.min(1, c.mt)) : 0, qa = qmul(q, qmul(qZ(roll), qX(lad ? 0.12 : 0.05))), qb = qmul(q, qmul(qZ(-roll), qX(lad ? 0.10 : 0.02))), ez = smooth(0, 0.4, c.t);
      if (this.sn) { const T = this.trunkMoment(qnlerp(c.q0, qa, ez), qnlerp(c.qc, qb, ez), 50, 10), l = len(T), hp = ASSIST * TUNE.assist * 1.8 * str; this.supSolve(V(fx * m, fy * m, fz * m), mul(T, Math.min(1, 200 / Math.max(l, 1))), hp, 1.6); this.supApply(); this.rootSet(this.root, qa, 420, 55, hp * 0.5); this.rootSet(this.rootC, qb, 380, 50, hp * 0.5); }
      const rel = qlog(qmul(qconj(qa), qb)), hs = qX(rel[0] / 2); this.set(J_SP1, hs, 0.7); this.set(J_SP2, hs, 0.7);
      for (let i = 0; i < 2; i++) {
        const s = i ? -1 : 1, out = this.ik || (this.ik = {}); if (this.armOff[i] < 0.1) { const t = tgt[i].slice(); if (c.mv === i) { const b = Math.sin(Math.PI * Math.min(1, c.mt)) * 0.09; t[0] -= d[0] * b; t[2] -= d[2] * b; this.reachArm(i, t, hv); } this.armTo(i, t, 0.95, held[i] ? 0.8 : 1.5, norm(add(add(mul(d, -0.35), V(0, -0.7, 0)), mul(lf, s * 0.7)))); }
        const t = (gnd && !held[2 + i] ? c.gp[i] : tgt[2 + i]).slice(); if (c.mf === 2 + i && c.mv >= 0) { const b = Math.sin(Math.PI * Math.min(1, c.mt)) * 0.12; t[0] -= d[0] * b; t[2] -= d[2] * b; const fb = limb(2 + i), h = tip(2 + i), e = sub(t, h), fv = fb.velAt(h); let f = V(e[0] * 700 - (fv[0] - hv[0]) * 13, e[1] * 700 - (fv[1] - hv[1]) * 13, e[2] * 700 - (fv[2] - hv[2]) * 13); const l = len(f); if (l > 130) f = mul(f, 130 / l); this.inner(fb, h, P, f); }
        this.limb(P, V(s * HIP_X, HIP_Y - 0.97, 0), t, L_TH, L_SH, norm(add(add(mul(d, 0.8), V(0, 0.35, 0)), mul(lf, s * (lad ? 0.55 : 0.9)))), 1, out); this.set(J_HIP + i * 2, out.q, 0.45, 0.8); this.set(J_KNE + i * 2, qX(out.a), 0.45, 0.8);
      }
    }
    if (pose) { this.set(J_SP1, qX(pose.sp), 0.45, 0.7); this.set(J_SP2, qX(pose.sp), 0.45, 0.7); for (let i = 0; i < 2; i++) { const s = i ? -1 : 1, e = Math.sin(this.t * 2.1 + i * 2.4) * 0.05; this.set(J_HIP + i * 2, qmul(qZ(s * 0.04), qX(pose.hip + e + (i ? 0.08 : -0.05))), pose.k, 0.8); this.set(J_KNE + i * 2, qX(Math.max(0.05, pose.kn + e * 1.5 + (i ? 0 : 0.15))), pose.k, 0.8); } }
    this.yaw = wrapPi(this.yaw + clamp(wrapPi(Math.atan2(cf[0], cf[2]) - this.yaw) * 8, -6, 6) * dt); this.head(dt, 1); this.tone = lerp(0.3, 1, str); this.flush(dt, this.tone);
    this.sub = !c.got ? 'хапається' : hands === 1 && c.mv < 0 ? 'висить на одній руці' : c.sta < 0.15 ? 'пальці сповзають' : bar ? (c.pull > 0.3 && c.hgt > 0.3 ? 'підтягується' : c.mv >= 0 ? 'перехоплюється' : c.pump > 0.4 ? 'розгойдується' : 'висить') : c.mv >= 0 || Math.abs(wf) > 0.3 ? (wf >= 0 ? 'лізе вгору' : 'злазить') : rope ? 'висить на мотузці' : 'стоїть на драбині';
  },
  reachArm(i, t, v0) { const H = this.b[FARM + i * 2], h = this.hand(i), e = sub(t, h), v = H.velAt(h); let f = V(e[0] * 420 - (v[0] - v0[0]) * 12, e[1] * 420 - (v[1] - v0[1]) * 12, e[2] * 420 - (v[2] - v0[2]) * 12); const l = len(f); if (l > 85) f = mul(f, 85 / l); this.inner(H, h, this.b[CHEST], f); },
});
