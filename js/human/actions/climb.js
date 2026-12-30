// @ перелізання й підтягування на край
import { Z2, Z3, V, set3, add, sub, mul, mad, dot, cross, hyp, len, norm, clamp, lerp, smooth, wrapPi, damp, qmul, qconj, qrot, qirot, qX, qY, qZ, qnlerp, qlog } from '../../core/math.js';
import { BOX } from '../../physics/Shape.js';
import { Joint } from '../../physics/Joint.js';
import { TUNE, PELVIS, ABD, CHEST, HEAD, FARM, THIGH, RIG, HIP_Y, KNEE_Y, SHO_Y, HIP_X, SHO_X, TIP, L_TH, L_SH, UP, FLOW, REF, ASSIST, PARTS, J_SP1, J_SP2, J_SHO, J_ELB, J_HIP, J_KNE } from '../rig.js';
import { Human } from '../Human.js';
import { CLIMB, WAY, climbWay, MAN, GRC } from '../config.js';
import { lifts } from '../../combat/weapons.js';

Object.assign(Human.prototype, {
  // Край перед тілом у напрямку d (одиничний, горизонтальний). hang: висимо, землі під ногами може не бути
  findLedge(d, reach, hang) {
    const w = this.w, P = this.b[PELVIS].p, g0 = this.gy, y0 = hang ? hang[1] : g0, G = (x, z, y) => w.groundAt(x, z, y, GRC).y; let r = null;
    for (const y of hang ? [-0.06, -0.3] : [0.3, 0.75, 1.3]) { const q = w.ray(V(P[0], y0 + y, P[2]), d, r ? r.t : reach, { noHuman: true }); if (q && q.s.type === BOX && q.s.walk) r = q; }
    if (!r || Math.abs(r.n[1]) > 0.25) return null; const b = r.body, nl = hyp(r.n[0], r.n[2]), i = [-r.n[0] / nl, 0, -r.n[2] / nl]; // i — углиб
    if (i[0] * d[0] + i[2] * d[2] < 0.6 || (b.im > 0 && b.m < 60) || (b.moving && len(b.v) > 0.4) || len(b.v) > 0.6) return null;
    const lf = [i[2], 0, -i[0]], X = r.p[0], Z = r.p[2], at = (x, l, y) => G(X + i[0] * x + lf[0] * l, Z + i[2] * x + lf[2] * l, y), top = at(0.05, 0, hang ? y0 + 0.2 : g0 + CLIMB.max + 0.05), T = top - g0, B = GRC.body; if (B !== b) return null;
    if (hang ? Math.abs(top - y0) > 0.12 : T < CLIMB.min || T > CLIMB.max || top - at(-0.12, 0, g0 + 0.6) < CLIMB.min || at(-0.12, 0, g0 + 0.6) > g0 + 0.3) return null;
    let sh = null; for (const l of [0, 0.12, -0.12, 0.25, -0.25, 0.4, -0.4]) if (Math.abs(at(0.05, l + 0.22, top + 0.2) - top) < 0.06 && Math.abs(at(0.05, l - 0.22, top + 0.2) - top) < 0.06) { sh = l; break; } if (sh == null) return null; // обом рукам є за що взятись
    let dep = 9, far = top; for (let x = 0.1; x < 1.3; x += 0.08) { const y = at(x, sh, top + 1.2); if (y < top - 0.3) { dep = x - 0.04; far = at(x + 0.35, sh, top + 0.2); break; } if (y > top + 0.12) { if (x < 0.5) return null; break; } }
    const over = dep < CLIMB.thin, hr = w.ray(V(X + i[0] * 0.2 + lf[0] * sh, top + 0.1, Z + i[2] * 0.2 + lf[2] * sh), UP, over ? 0.9 : 1.6, { noHuman: true }); if (hr) return null; // немає місця над краєм
    return { t: r.t, T, dep, far: Math.max(far, top - 4), over, b, i, lf, E: [X + lf[0] * sh, top, Z + lf[2] * sh] };
  },
  // Чи пора лізти: впирається в перешкоду, біжить на низьку або стрибає під край
  tryClimb(dt) {
    const N = this.nm, wl = hyp(this.want[0], this.want[1]), sp_ = hyp(this.vel[0], this.vel[2]); this.climbCd = Math.max(0, (this.climbCd || 0) - dt); if (wl < 0.3 || this.climbCd > 0) this.wcap = 99;
    if (this.opt.climb === false || (this.injA && this.crippled()) || this.climbCd > 0 || wl < 0.3 || this.calm < 0.6 || this.stun > 0 || N.stag || N.kp || N.fire || N.zap || N.dead || N.drunk > 0.5 || this.jumpT > 0 || this.rt < 0.5 || this.armOff[0] > 0.1 || this.armOff[1] > 0.1 || this.noSup > (REF.on && sp_ < 1.2 && Math.abs(this.vel[1]) < 1 ? 1.2 : 0.2)) { this.pressT = 0; return false; }
    const sp = hyp(this.vel[0], this.vel[2]), run = wl > 2.4 && sp > 2, jump = this.jump; if (!jump && (this.clk = ((this.clk || 0) + 1) & 3)) return false;
    const d = V(this.want[0] / wl, 0, this.want[1] / wl); this.wcap = 99; if (dot(d, this.fwd) < 0.75) { this.pressT = 0; return false; }
    const L = this.findLedge(d, jump ? 0.85 : run ? 0.34 + sp * (sp > FLOW.wv ? 0.36 : 0.2) : 0.46); if (L && run && !jump && L.T <= CLIMB.vault) this.nearL = this.t + 0.12; if (L && run && !jump && L.T > CLIMB.step) this.wcap = Math.sqrt((L.over && L.T < CLIMB.vault ? 17 : L.T > CLIMB.reach ? 4 : FLOW.wv * FLOW.wv) + 18 * Math.max(0, L.t - 0.9));
    if (!L || this.holding || (this.grab && (L.b.bed || lifts(L.b))) || (L.T > CLIMB.reach && !jump)) { this.pressT = 0; return false; }
    this.pressT = (this.pressT || 0) + dt * 4; if (!jump && !(run && L.T < CLIMB.vault) && this.pressT < CLIMB.press * (L.T > CLIMB.vault ? 1.8 : 1)) return false;
    if (run && sp > FLOW.vmin && L.T <= CLIMB.step) { this.pressT = 0; this.hurdle(L, sp); if (this.hop || this.airT > 0 || L.T < 0.42 || L.t > 0.3 + sp * 0.08) return false; } if (run && !jump && L.t > 0.34 + sp * 0.13) return false;
    if (L.T <= CLIMB.step && !run && this.pressT < 1.2) { // нога, що лишається внизу, має стояти під вагою
      let k = -1, m = 0.11; for (const f of this.feet) { const S = this.sole(f), x = (S[0] - this.com[0]) * L.i[0] + (S[2] - this.com[2]) * L.i[2], l = Math.abs((S[0] - this.com[0]) * L.lf[0] + (S[2] - this.com[2]) * L.lf[2]); if (!f.swing && f.b.tipT < 0.05 && x > -0.16 && x < 0.08 && l < 0.16 && Math.abs(x + 0.04) < m) { m = Math.abs(x + 0.04); k = f.i; } } if (k < 0) return false; L.lead = 1 - k;
    }
    this.jump = false; this.pressT = 0; this.startClimb(L); return true;
  },
  // Тримається за край у повітрі: оговтався — вилазить
  tryHang() {
    if (this.opt.climb === false || this.stun > 0 || this.calm < 0.32 || this.nm.dead || this.nm.zap || this.st < 0.25 || this.vel[1] < -2.2 || hyp(this.vel[0], this.vel[2]) > 2) return false; const h = this.hold[0] || this.hold[1]; if (!h || h.A.human || (h.age || 0) < 0.3) return false;
    const p = add(h.A.p, qrot(h.A.q, h.la)).slice(), P = this.b[PELVIS].p, d = V(p[0] - P[0], 0, p[2] - P[2]), l = len(d); if (P[1] > p[1] - 0.25 || p[1] - this.w.groundAt(P[0], P[2], P[1], GRC).y < 1.5) return false; if (!h.auto && this.want[0] * d[0] + this.want[1] * d[2] < -0.1 * l) return false;
    const L = this.findLedge(l > 0.05 ? mul(d, 1 / l) : this.fwd, 1.0, p); if (!L) return false; this.startClimb(L, [0, 1].map(i => this.hold[i] ? add(this.hold[i].A.p, qrot(this.hold[i].A.q, this.hold[i].la)).slice() : null)); return true;
  },
  startClimb(L, held) {
    const b = L.b, P = this.b[PELVIS], T = held ? 1.9 : L.T, D = Math.min(L.dep, CLIMB.thin), lead = this.limp[0] > this.limp[1] + 0.1 ? 1 : this.limp[1] > this.limp[0] + 0.1 ? 0 : held ? (Math.random() < 0.5 ? 0 : 1) : L.lead ?? (this.last ? 0 : 1), s = lead ? -1 : 1, loc = p => { const q = sub(p, L.E); return [dot(q, L.i), q[1], dot(q, L.lf)]; };
    const sp = Math.max(0, dot(this.vel, L.i)), K = [], p0 = loc(P.p), k = (dt, p, o) => K.push({ t: (K.length ? K[K.length - 1].t : 0) + dt, p, pp: 0, pc: 0, yaw: 0, roll: 0, h: 3, ...o }), G = null, W = (x, y, l) => ({ x, y, l, m: 'w' }), A = (x, y, l) => ({ x, y, l, m: 'a' }), O = (x, l = s * 0.10) => ({ x, y: 0, l, m: 't' });
    const f0 = this.feet.map(f => { const q = loc(this.sole(f)); return { x: q[0], y: q[1], l: q[2], m: held ? 'a' : 'g' }; }); k(0, p0, { h: 0, A: f0[lead], B: f0[1 - lead], cur: 1 }); let kind;
    const px0 = p0[0], st = f0[1 - lead], go = O(MAN.foot, s * 0.11), fin = B => { // стопа нагорі: перенести вагу, відпустити руки, пронести другу ногу й випрямитись
      k(MAN.t2, [-0.02, 0.54, s * 0.03], { h: 0, rel: 0.6, wt: 1, pp: 0.40, pc: 0.95, A: go, B }); k(MAN.t3, [0.15, 0.74, s * 0.02], { h: 0, pp: 0.28, pc: 0.50, A: go, B: A(0.10, 0.13, -s * 0.11) }); k(MAN.t4, [0.27, 0.87, 0], { h: 0, pp: 0.06, pc: 0.10, A: go, B: O(MAN.foot + 0.20, -s * 0.10) }); };
    const cross = q => { // перемах: ноги підібрані під таз і проносяться над верхом збоку від руки, що тримає вагу; далі зіскок
      const f = L.far - L.E[1], H = MAN.over, one = lead ? 1 : 2, deep = f < -1.25; k(0.24 * q, [-0.20, H, s * 0.02], { pp: 0.35, pc: 1.0, roll: s * 0.1, A: A(-0.18, 0.08, s * 0.24), B: A(-0.20, -0.12, s * 0.02) }); k(0.22 * q, [D * 0.5 + 0.02, H + 0.04, s * 0.05], { h: one, pp: 0.3, pc: 0.9, roll: s * 0.22, A: A(D + 0.14, 0.12, s * 0.28), B: A(D * 0.5 - 0.10, 0.12, s * 0.10) });
      k(0.20 * q, [D + 0.26, H - 0.06, s * 0.05], { h: one, pp: 0.12, pc: 0.5, roll: s * 0.12, A: A(D + 0.42, -0.20, s * 0.20), B: A(D + 0.22, 0.05, s * 0.02) }); k((deep ? 0.32 : 0.22) * q, [D + 0.44, deep ? Math.max(f + 1.5, -0.5) : Math.max(f + 0.88, -0.35), 0], { h: 0, pp: 0.05, pc: 0.16, A: A(D + (deep ? 0.46 : 0.54), deep ? Math.max(f + 0.7, -1.3) : f, s * 0.1), B: A(D + 0.40, deep ? Math.max(f + 0.75, -1.25) : f + 0.05, -s * 0.1) }); };
    let vy = 0; if (T <= MAN.strd && sp < 2.5 && !L.over && !held) { // висока сходинка: ногу нагору, вага на неї, друга слідом
      kind = 'step'; k(0.26, [clamp(st.x + 0.06, -0.42, -0.1), 0.90 - T, st.l * 0.6], { h: 0, pp: 0.1, pc: 0.3, A: O(0.17), B: G }); k(0.28, [0.03, Math.max(0.92 - T, 0.52), 0], { h: 0, pp: 0.3, pc: 0.62, A: O(0.17), B: G }); k(0.26, [0.15, 0.80, 0], { h: 0, pp: 0.15, pc: 0.3, A: O(0.17), B: A(-0.02, 0.13, -s * 0.11) }); k(0.20, [0.23, 0.88, 0], { h: 0, pp: 0.05, pc: 0.05, A: O(0.17), B: O(0.36, -s * 0.10) });
    } else if (L.over && T <= MAN.strd && D > 0.28 && sp < 2 && !held) { // низький бар'єр: стати на нього однією ногою й зійти по той бік
      kind = 'stride'; const q = D * 0.5 + 0.03, l0 = st.l; k(0.28, [clamp(st.x + 0.06, -0.42, -0.1), 0.90 - T, l0 * 0.6], { h: 0, pp: 0.1, pc: 0.3, A: O(q, s * 0.07), B: G }); k(0.30, [q - 0.10, Math.max(0.92 - T, 0.52), 0], { h: 0, pp: 0.25, pc: 0.55, A: O(q, s * 0.07), B: G });
      k(0.26, [q - 0.02, 0.74, 0], { h: 0, pp: 0.15, pc: 0.35, A: O(q, s * 0.07), B: A(-0.12, 0.13, -s * 0.14) }); k(0.24, [q + 0.12, 0.74, 0], { h: 0, pp: 0.1, pc: 0.25, A: O(q, s * 0.07), B: A(D + 0.26, -0.02, -s * 0.13) }); k(0.22, [q + 0.30, 0.56, 0], { h: 0, pp: 0.05, pc: 0.15, A: O(q, s * 0.07), B: A(D + 0.42, -0.30, -s * 0.12) });
    } else if (L.over && T <= CLIMB.vault && !held) { // бар'єр: поштовх ногами, рука тримає вагу, обидві ноги проносяться збоку над верхом
      kind = 'over'; const q = 1 / lerp(1, 1.7, clamp((sp - 1) / 4, 0, 1)), y1 = lerp(0.76, 0.90, clamp((T - 0.4) / 0.7, 0, 1)) - T; vy = clamp((MAN.over - y1) / (0.24 * q) * 1.1, 1.2, 3.3);
      k(sp > 2 ? 0.12 : 0.20, [clamp(px0 + sp * 0.12, -0.46, -0.28), y1, 0], { pp: 0.25, pc: lerp(0.9, 0.45, clamp((T - 0.4) / 0.6, 0, 1)), A: G, B: G }); cross(q);
    } else { // стінка: хват, поштовх і підтягування ногами по стіні, упор на прямі руки
      kind = L.over ? 'astride' : 'up'; const low = T <= CLIMB.vault, y1 = held ? Math.max(-1.0, Math.min(-0.72, p0[1])) : low ? lerp(0.78, 0.88, clamp((T - CLIMB.step) / 0.5, 0, 1)) - T : clamp(0.92 - T, -0.90, 0), jmp = !held && T > CLIMB.reach, H = MAN.sup;
      k(held ? 0.35 : MAN.t0 * lerp(1, 0.6, clamp(sp / 3, 0, 1)), [clamp(px0 + sp * 0.12, -0.44, T > 1.5 ? -0.25 : -0.30), y1, 0], { pp: low ? 0.2 : 0.05, pc: low ? lerp(0.9, 0.35, clamp((T - CLIMB.step) / 0.5, 0, 1)) : 0.1, A: held ? W(-0.05, y1 - 0.60, s * 0.12) : jmp ? A(-0.30, y1 - 0.66, s * 0.12) : G, B: held ? W(-0.05, y1 - 0.78, -s * 0.12) : jmp ? A(-0.34, y1 - 0.80, -s * 0.12) : G });
      const n = low && kind === 'up' ? 0 : Math.max(1, Math.ceil((H - 0.12 - y1 - (held || jmp ? 0 : 0.35)) / 0.36)), up = (H - y1) / (n + 1); if (!held && !jmp) vy = clamp(up / (n ? MAN.pull : MAN.t1) * 1.35, 1.2, 3.1);
      for (let j = 1; j <= n; j++) { const e = j / (n + 1), y = lerp(y1, H, e), u = j & 1, hi = W(-0.05, Math.max(y - 0.50, 0.08 - T), 0), lo = W(-0.05, Math.max(y - 0.78, 0.04 - T), 0); k(MAN.pull, [lerp(-0.27, -0.22, e), y, s * (u ? 0.03 : -0.03)], { pp: 0.12 + 0.3 * e * e, pc: lerp(0.06, 0.8, e * e), roll: (u ? s : -s) * 0.06, A: { ...(u ? hi : lo), l: s * 0.13 }, B: { ...(u ? lo : hi), l: -s * 0.13 } }); }
      if (kind === 'up') { k(MAN.t1, [-0.24, H, -s * 0.02], { pp: 0.35, pc: 1.05, A: A(-0.20, 0.08, s * 0.13), B: A(-0.18, -0.40, -s * 0.12) }); fin(A(-0.16, -0.06, -s * 0.12)); }
      else cross(1.15);
    }
    for (let i = 1; i < K.length; i++) { K[i].A ||= K[i - 1].A; K[i].B ||= K[i - 1].B; }
    for (let i = 0; i < K.length; i++) { const a = K[Math.max(0, i - 1)], c = K[Math.min(K.length - 1, i + 1)], q = Math.max(0.01, c.t - a.t); K[i].v = i === 0 ? [clamp(dot(this.vel, L.i), 0, 3), 0, 0] : i === K.length - 1 ? (kind === 'over' ? [sp * 0.6 + 0.8, -1, 0] : Z3()) : [0, 1, 2].map(j => (c.p[j] - a.p[j]) / q); }
    this.release(); const tg = [0, 1].map(i => held && held[i] || add(add(L.E, mul(L.i, 0.05)), add(V(0, 0.035, 0), mul(L.lf, (i ? -1 : 1) * (kind === 'over' ? 0.17 : 0.21)))));
    for (const f of this.feet) { f.cn = false; f.rem = 0; } this.cl = { L, K, kind, lead, s, vy, up1: kind === 'step' || kind === 'stride' ? 99 : K.length - 5, u: 0, bad: 0, wait: 0, e: qirot(b.q, sub(L.E, b.p)).slice(), il: qirot(b.q, L.i).slice(), g: tg.map(p => qirot(b.q, sub(p, b.p)).slice()), grip: [null, null], over: Z2(), q0: P.q.slice(), qc: this.b[CHEST].q.slice(), need: kind !== 'step' && kind !== 'stride' && T > (kind === 'over' ? 0.52 : REF.on && !this.feet.some(f => !f.swing && f.b.tipT < 0.05) ? 0.42 : MAN.free), sp, held: !!held };
    this.go('climb', ''); this.vt[0] = this.vt[1] = 0; this.jump = false; if (!held && T > CLIMB.reach) { const q = clamp((-p0[0] - 0.2) / 0.28, 0.5, 2.5) - sp - 0.4; if (q < 0) for (const x of this.b) { x.v[0] += L.i[0] * q; x.v[2] += L.i[2] * q; } this.leap(); this.cl.jt = 0.45; } this.onClimb && this.onClimb(kind);
  },
  ungrip(i) { const c = this.cl; if (c && c.grip[i]) { this.w.removeJoint(c.grip[i]); c.grip[i] = null; } if (c && !c.grip[0] && !c.grip[1]) this.skipProp = null; },
  climbEnd(why) { this.ungrip(0); this.ungrip(1); this.cl = null; this.climbCd = why ? 1.2 : 0.25; if (why) { this.why = why; const P = this.b[PELVIS], hh = P.p[1] - this.w.groundAt(P.p[0], P.p[2], P.p[1], GRC).y, N = this.nm;
      if (why !== 'calm' && this.calm > 0.35 && this.stun <= 0 && !N.dead && !N.zap && this.upC[1] > 0.62 && this.upP[1] > 0.55 && hh > 0.45 && hh < 1.1 + 1.6 * (this.ez || 0) && !(this.buoy > 0.3)) { this.stood(); this.sub = ''; this.climbCd = 0.8; this.rt = 0.3; if (hh > 1.05) { for (const f of this.feet) { f.swing = true; f.t = 0.99; f.b.tipT = 1; } this.rise = null; this.noSup = 0.5; this.airT = 0.01; } return; }
      this.go('fall', 'зривається'); } },
  kneeSide(f, o, tg, pole, E, I, D, stood) {
    const d = sub(tg, o), L = clamp(len(d), Math.abs(L_TH - L_SH) + 0.06, (L_TH + L_SH) * 0.9985), u = norm(d), ca = clamp((L_TH * L_TH + L * L - L_SH * L_SH) / (2 * L_TH * L), -1, 1), r = L_TH * Math.sqrt(1 - ca * ca); if (r < 0.02) return pole;
    let f1 = sub(pole, mul(u, dot(pole, u))); if (len(f1) < 1e-3) return pole; f1 = norm(f1); const f2 = cross(u, f1), c = mad(o, u, L_TH * ca), k = sub(this.tip(f.b, KNEE_Y), c), k0 = Math.atan2(dot(k, f2), dot(k, f1)), X = p => (p[0] - E[0]) * I[0] + (p[2] - E[2]) * I[2], A = f1[0] * I[0] + f1[2] * I[2], B = f2[0] * I[0] + f2[2] * I[2], ox = X(o), oy = o[1] - E[1], cx = X(c), cy = c[1] - E[1], ax = X(tg), ay = tg[1] - E[1], R = 0.075;
    let best = 1e9, bc = 1, bs = 0; for (let i = -9; i <= 9; i++) {
      const t = i * 0.2443, C = Math.cos(t), S = Math.sin(t), kx = cx + r * (C * A + S * B), ky = cy + r * (C * f1[1] + S * f2[1]); let w = 0;
      for (let j = 1; j <= 7; j++) { const q = j < 4 ? j / 3 : (j - 3) / 4.6, x = j < 4 ? lerp(ox, kx, q) : lerp(kx, ax, q), y = j < 4 ? lerp(oy, ky, q) : lerp(ky, ay, q), p = Math.min(x + R, D + R - x, R - y); if (p > 0 && !(stood && j > 5)) w += p * p; }
      const cost = w * 260 + 0.35 * (1 - C) + 0.22 * (1 - Math.cos(t - k0)); if (cost < best) { best = cost; bc = C; bs = S; }
    }
    return add(mul(f1, bc), mul(f2, bs));
  },
  // поштовх ногами від землі: рівно такий, щоб таз дійшов до потрібної висоти над краєм
  spring(vy) {
    const v = this.vel, d = vy - v[1]; if (d <= 0) return; for (const b of this.b) b.v[1] += d; set3(this.pv[HEAD], this.b[HEAD].v); this.pvel[1] = vy; this.onJump && this.onJump();
  },
  boostBy(x, y, z, k) { // зовнішня допомога тулубу, не більша за межу
    const g = 9.81 * this.mass * k, h = hyp(x, z), a = h > g * MAN.aih ? g * MAN.aih / h : 1, P = this.b[PELVIS], A = this.b[ABD], C = this.b[CHEST], f = V(x * a, clamp(y, -0.5 * g, g * MAN.aid), z * a), M = P.m + A.m + C.m; for (let i = 0; i < 3; i++) { const b = i ? i > 1 ? C : A : P; b.force(mul(f, b.m / M)); }
  },
  climbing(dt) {
    const c = this.cl, w = this.w, P = this.b[PELVIS], C = this.b[CHEST], m = this.mass, b = c.L.b, K = c.K; if (!c) return this.go('fall', 'падіння');
    const E = add(b.p, qrot(b.q, c.e)), I = qrot(b.q, c.il); I[1] = 0; const il = 1 / Math.max(0.1, len(I)); I[0] *= il; I[2] *= il; const F = V(I[2], 0, -I[0]), at = (x, y, l) => V(E[0] + I[0] * x + F[0] * l, E[1] + y, E[2] + I[2] * x + F[2] * l), yw = Math.atan2(I[0], I[2]);
    let i = 0; while (i < K.length - 2 && c.u > K[i + 1].t) i++; const a = K[i], z = K[i + 1], T = Math.max(0.01, z.t - a.t), s = clamp((c.u - a.t) / T, 0, 1), s2 = s * s, s3 = s2 * s, e = s2 * (3 - 2 * s), L = k => lerp(a[k], z[k], e);
    const hold = z.mv && c.mvd !== i && c.kind === 'up' && !c.stood && (c.kw = (c.kw || 0) + dt) < 0.3; // перш ніж переставити руку, коліно має лягти на край
    const wf = z.wt && !c.topN && s > 0.92 && (c.fw = (c.fw || 0) + dt) > 0; // рук не відпускати, поки стопа не стала на край
    if (wf && c.fw > 0.45) { c.fw = 0; c.retry = (c.retry || 0) + 1; if (c.retry > 3) return this.climbEnd('grip'); c.u = K[i - 1].t; } // стопа зачепилась за край: ще раз
    if (z.mv && c.mvd !== i && !hold) { c.mvd = i; const [h, x, l] = z.mv; this.ungrip(h); c.g[h] = qirot(b.q, sub(at(x, 0.035, l ?? (h ? -0.21 : 0.21)), b.p)).slice(); }
    // --- бажане місце таза: ермітів сплайн через ключі й швидкість уздовж нього
    const q = Z3(), qv = Z3(); for (let j = 0; j < 3; j++) { const v0 = a.v[j] * T, v1 = z.v[j] * T; q[j] = (2 * s3 - 3 * s2 + 1) * a.p[j] + (s3 - 2 * s2 + s) * v0 + (3 * s2 - 2 * s3) * z.p[j] + (s3 - s2) * v1; qv[j] = ((6 * s2 - 6 * s) * (a.p[j] - z.p[j]) + (3 * s2 - 4 * s + 1) * v0 + (3 * s2 - 2 * s) * v1) / T; }
    const tp = at(q[0], q[1], q[2]), er = sub(tp, P.p), el = len(er), str = smooth(0.08, 0.45, this.calm) * Math.min(1.25, TUNE.muscle) * (1 - 0.3 * Math.min(1, this.pain));
    // --- руки: тягнуться до краю, хапають, відпускають
    const fly = i >= c.up1 && !c.topN; if (fly && (c.grip[0] || c.grip[1])) c.jt = 0.8; let grips = 0; const mask = c.u < K[1].t ? 3 : wf || s < (z.rel || 0) ? a.h : z.h & (a.h || 3), want = c.need ? mask : 0;
    for (let k = 0; k < 2; k++) {
      const H = this.b[FARM + k * 2], sh = fly ? sub(add(C.p, qrot(C.q, V((k ? -1 : 1) * SHO_X, SHO_Y - 1.33, 0))), add(b.p, qrot(b.q, c.g[k]))) : null, far = fly && len(sh) > 0.555 && sh[1] > 0.3 && P.p[1] - E[1] > 0.3, on = want >> k & 1 && !far, g = c.grip[k]; if (on) H.noStatic = true;
      if (g) { const pl = len(g.pi) / w.h; c.over[k] = pl > g.fmax * 0.97 ? c.over[k] + dt : 0; if (!on || c.over[k] > 0.25 || this.armOff[k] > 0.1) { this.ungrip(k); if (c.over[k] > 0.25) c.slip = 1; } else grips++; }
      else if (on && this.armOff[k] < 0.1) { const p = add(b.p, qrot(b.q, c.g[k])), h = this.hand(k), d = sub(p, h), l = len(d), hv = H.velAt(h); let f = V(d[0] * 420 - (hv[0] - this.vel[0]) * 12, d[1] * 420 - (hv[1] - this.vel[1]) * 12, d[2] * 420 - (hv[2] - this.vel[2]) * 12); const fl = len(f); if (fl > 70) f = mul(f, 70 / fl); this.inner(H, h, C, f); if (l < 0.09) { const j = new Joint(b, H, { type: 'point', la: c.g[k], lb: [0, RIG.handY - PARTS[FARM][1][1], 0], fmax: CLIMB.grip * Math.min(1.2, TUNE.muscle) }); w.addJoint(j); c.grip[k] = j; this.skipProp = b.im || b !== w.ground ? b : null; grips++; this.onGrab && this.onGrab(); } }
    }
    if (grips && !c.got) { c.got = 1; if (!c.held && c.L.T > CLIMB.reach) { K[0].p = [dot(sub(P.p, E), I), P.p[1] - E[1], dot(sub(P.p, E), F)]; c.u = 0; } }
    const nw = (want & 1) + (want >> 1), rdy = !c.need || fly || c.u < K[1].t || !want || grips >= nw || (grips && (c.wait > 0.3 || c.mvd)) || (c.mvd && c.stood > 0); c.wait = fly || (rdy && (grips >= nw || c.mvd)) ? 0 : c.wait + dt;
    // --- фаза чекає на тіло
    const rate = (c.kind === 'over' ? 1 : lerp(0.85, 1.05, str)) * (hold || wf ? 0 : rdy ? clamp(1.35 - el * 3.2, c.kind === 'over' ? 0.4 : 0.12, 1) * clamp(1.5 - (c.lag || 0) * 3, 0.15, 1) : c.u + dt < K[1].t ? 1 : 0); c.u += dt * rate;
    if (c.vy && c.u >= K[1].t) { if (this.feet.some(f => f.b.tipT < 0.25)) { { const dy = REF.on ? Math.max(0, P.p[1] - E[1] - K[1].p[1]) : 0, u = Math.sqrt(Math.max(0, c.vy * c.vy - 19.62 * dy)) * lerp(0.7, 1, str); if (u > this.vel[1]) this.spring(u); } c.jt = 0.8; } c.vy = 0; } if (c.jt > 0) c.jt -= dt;
    let bow = 0; if (grips) { const hx = 0.05 - q[0], hy = 0.035 - q[1], pp = L('pp'), pc = L('pc'); for (; bow < 1.55 - pc; bow += 0.08) if (hyp(0.15 * Math.sin(Math.max(pp, pc + bow - 0.9)) + 0.30 * Math.sin(pc + bow) - hx, 0.15 * Math.cos(Math.max(pp, pc + bow - 0.9)) + 0.30 * Math.cos(pc + bow) - hy) < MAN.reach) break; } c.bow = lerp(c.bow || 0, bow, damp(18, dt));
    // --- опора
    this.supBegin(); for (let k = 0; k < 2; k++) if (c.grip[k]) { const h = this.hand(k); this.supAdd(this.b[FARM + k * 2], h, CLIMB.arm * (c.kind === 'up' ? 1.1 : 1.45) * str, 1.6, C, h, 50 + k); }
    let wx = 0, wy = 0, wz = 0, stand = 0, lag = 0; const FT = this.feet, tops = [];
    for (const f of FT) {
      const ld = f.i === c.lead, fa = ld ? a.A : a.B, fb = ld ? z.A : z.B, same = fa === fb || (fa.m === fb.m && hyp(fa.x - fb.x, fa.y - fb.y, fa.l - fb.l) < 0.02), push = !same && fa.m === 'g' && !ld ? 0.45 : 0, sq = clamp((s - push) / (1 - push), 0, 1), sf = same ? 1 : sq * sq * (3 - 2 * sq), tip = f.b.tipT < 0.05, p = at(lerp(fa.x, fb.x, sf), lerp(fa.y, fb.y, sf), lerp(fa.l, fb.l, sf));
      let planted = (same && fb.m !== 'a') || (push > 0 && s < push); const S = this.sole(f), lx = (S[0] - E[0]) * I[0] + (S[2] - E[2]) * I[2], ly = S[1] - E[1];
      if (fb.m === 't' || fb.m === 'a') { const D = c.L.dep, h = c.up1 < 99 ? WAY.my : WAY.myLow, ll = (S[0] - E[0]) * F[0] + (S[2] - E[2]) * F[2], q = climbWay(lx, ly, fb.x, fb.y, D, h), dx = q.x - lx, dy = q.y - ly, l = hyp(dx, dy); f.rem = q.rem;
        if (s >= push) { const g = Math.min(1, WAY.look / Math.max(l, 1e-4)), hq = add(P.p, qrot(P.q, V(f.s * HIP_X, HIP_Y - 0.97, 0))), px = lx + dx * g, hx = (hq[0] - E[0]) * I[0] + (hq[2] - E[2]) * I[2] - px, pl = lerp(ll, fb.l, 0.5), hl = (hq[0] - E[0]) * F[0] + (hq[2] - E[2]) * F[2] - pl, py = Math.min(ly + dy * g, hq[1] - E[1] - TIP - Math.sqrt(Math.max(0, MAN.fold * MAN.fold - hx * hx - hl * hl))); set3(p, at(px, py, pl)); } // нога складена до межі: вище, ніж дозволяє таз, стопа не піде
        planted = push > 0 && s < push || (fb.m === 't' && q.rem < 0.12 && lx > 0 && lx < D && ly > -0.05 && ly < 0.06 && tip); lag = Math.max(lag, fb.m === 't' ? (planted ? 0 : q.rem * smooth(0.3, 0.8, s)) : lx < D ? q.rem * smooth(0.5, 1, s) : 0); if (planted && fb.m === 't') { if (!f.cn) { f.cn = true; f.cx = Math.max(lx, 0.05); f.cl = ll; } set3(p, at(f.cx, 0, f.cl)); } else f.cn = false; }
      else { f.cn = false; f.rem = 0; if (fb.m === 'w' && !same) { const back = 0.10 * Math.sin(Math.PI * s); p[0] -= I[0] * back; p[2] -= I[2] * back; } }
      set3(f.pos, p); f.swing = true; f.gb = w.ground; set3(f.plant, p); f.yaw = yw + L('yaw'); const wall = fb.m === 'w' || (fa.m === 'w' && s < 0.4) || (c.kind === 'astride' && i >= K.length - 4), sd = f.s;
      const kn = this.tip(f.b, KNEE_Y), kx = (kn[0] - E[0]) * I[0] + (kn[2] - E[2]) * I[2], ky = kn[1] - E[1], kk = fb.m === 'k' && kx > 0.03 && ky > 0.0, TH = this.b[THIGH + f.i * 2]; TH.noStatic = !kk; f.b.noStatic = !kk && !planted && !(fb.m === 't' && lx > 0.02 && ly > -0.02) && !(i === K.length - 2 && c.kind !== 'up' && c.kind !== 'step' && s > 0.35);
      if (kk && ky < 0.13 && (TH.touch < 0.05 || f.b.touch < 0.05)) { stand++; this.supAdd(TH, kn, 1300 * str * (1 - 0.6 * this.legWeak[f.i]), 0.8, P, kn, 60 + f.i); }
      if (planted && tip && fb.m !== 'w' && fb.m !== 'k') { stand++; this.supLeg(f, 1600 * str * (1 - 0.6 * this.legWeak[f.i])); if (fb.m === 't') tops.push(f); }
      if (fb.m === 'w' && same || (fb.m === 'w' && s > 0.75)) { if (Math.abs(lx + 0.05) < 0.06 && grips) { const N = 210 * str * (1 - 0.6 * this.legWeak[f.i]), fw = V(-I[0] * N, N * 0.75, -I[2] * N), hj = add(P.p, qrot(P.q, V(sd * HIP_X, HIP_Y - 0.97, 0))), t = this.tip(f.b, TIP); f.b.force([I[0] * N, -N * 0.75, I[2] * N], t); P.force(fw, hj); const tq = cross(sub(t, hj), fw); for (let k = 0; k < 3; k++) P.t[k] += tq[k]; wx += fw[0]; wy += fw[1]; wz += fw[2]; } f.b.noStatic = false; }
      // нога: коліно вперед-угору, а на стіні — вбік, щоб не впиралось у неї
      const out = this.ik || (this.ik = {}), pf = qrot(P.q, V(0, 0, 1)), pl = qrot(P.q, V(1, 0, 0)), wk = f.wk = lerp(f.wk || 0, wall ? 1 : 0, damp(12, dt)), pol0 = fb.m === 'k' ? norm(add(V(I[0], ky > 0.02 ? -0.1 : 0.5, I[2]), mul(F, sd * 0.12))) : norm(add(add(mul(pf, 1 - 0.55 * wk), V(0, 0.35, 0)), mul(pl, sd * (0.12 + 0.75 * wk)))), tg = this.ankle(p), pol = this.kneeSide(f, add(P.p, qrot(P.q, V(sd * HIP_X, HIP_Y - 0.97, 0))), tg, pol0, E, I, c.L.dep, planted), pole = f.pol || (f.pol = pol.slice()); if (this.st < 0.03) set3(pole, pol); for (let k = 0; k < 3; k++) pole[k] += (pol[k] - pole[k]) * damp(22, dt); this.limb(P, V(sd * HIP_X, HIP_Y - 0.97, 0), tg, L_TH, L_SH, pole, 1, out);
      const st = planted ? 0.5 : 0.6; this.set(J_HIP + f.i * 2, out.q, st, 0.9); this.set(J_KNE + f.i * 2, qX(out.a), st, 0.9);
      if (!planted || fb.m === 'w') { const t = this.tip(f.b, TIP), d = sub(tg, t), av = f.b.velAt(t); let g = V(d[0] * 800 - (av[0] - this.vel[0]) * 13, d[1] * 800 - (av[1] - this.vel[1]) * 13, d[2] * 800 - (av[2] - this.vel[2]) * 13); if (fb.m === 't' || fb.m === 'a') g[1] += 60; const l = len(g), mx = (fb.m === 'w' ? 130 : 240) * Math.min(1, str + 0.2); if (l > mx) g = mul(g, mx / l); this.inner(f.b, t, P, g); }
    }
    c.topN = tops.length; c.lag = lag; c.q = q; c.elat = dot(er, F); c.eyaw = wrapPi(yw + L('yaw') - Math.atan2(qrot(P.q, V(0, 0, 1))[0], qrot(P.q, V(0, 0, 1))[2])); c.stood = stand; const belly = c.kind === 'astride' && q[1] < 0.24 && P.p[1] > E[1] && Math.min(P.touch, this.b[ABD].touch, this.b[THIGH].touch, this.b[THIGH + 2].touch) < 0.05; c.rest = lerp(c.rest || 0, belly ? 1 : 0, damp(12, dt)); // лежить животом на стінці: вагу тримає вона
    // --- сили: таз іде за ключами; усе, що не можуть дати руки й ноги, лишається недосягнутим
    const kp = c.kind === 'over' ? 95 : 62, kd = c.kind === 'over' ? 15 : 12, V0 = V(I[0] * qv[0] + F[0] * qv[2], qv[1], I[2] * qv[0] + F[2] * qv[2]), bv = b.velAt(E); let fx = er[0] * kp + (V0[0] * rate + bv[0] - this.vel[0]) * kd, fz = er[2] * kp + (V0[2] * rate + bv[2] - this.vel[2]) * kd; const fh = hyp(fx, fz), hm = c.kind === 'over' ? 11 : i ? 9 : 15; if (fh > hm) { fx *= hm / fh; fz *= hm / fh; }
    const fy = clamp(9.81 * (1 - 0.4 * c.rest) * (1 - Math.min(1, this.buoy || 0)) + er[1] * kp + (V0[1] * rate + bv[1] - this.vel[1]) * kd, 0, 19), qa0 = qmul(qY(yw + L('yaw')), qmul(qZ(L('roll')), qX(Math.max(L('pp'), L('pc') + c.bow - 0.9)))), qb0 = qmul(qY(yw + L('yaw')), qmul(qZ(L('roll') * 0.8), qX(L('pc') + c.bow))), qa = i ? qa0 : qnlerp(c.q0, qa0, e), qb = i ? qb0 : qnlerp(c.qc, qb0, e), ease = this.sn || c.jt > 0 ? 1 : 0;
    const Tq = this.trunkMoment(qa, qb, 60, 11), tl = len(Tq), Td = mul(Tq, Math.min(1, 240 / Math.max(tl, 1))), help = ASSIST * TUNE.assist * 3 * str * ease;
    if (this.sn) { const Fd = [fx * m - wx, Math.max(0, fy * m - wy), fz * m - wz]; this.supSolve(Fd, Td, help, 1.6); this.supApply(); this.boostBy(Fd[0] - this.grf[0], Fd[1] - this.grf[1], Fd[2] - this.grf[2], str); } else { this.grf = Z3(); if (c.jt > 0) this.boostBy(fx * m, fy * m, fz * m, str); }
    this.rootSet(this.root, qa, 900, 80, help * 0.55); this.rootSet(this.rootC, qb, 700, 65, help * 0.45);
    const rel = qlog(qmul(qconj(qa), qb)), hs = qmul(qY(rel[1] / 2), qmul(qZ(rel[2] / 2), qX(clamp(rel[0] / 2, -0.4, 0.45)))); this.set(J_SP1, hs, 0.8); this.set(J_SP2, hs, 0.8); this.yaw = wrapPi(this.yaw + clamp(wrapPi(yw + L('yaw') - this.yaw) * 10, -7, 7) * dt); this.gy = Math.min(P.p[1] - 0.3, c.held || c.u > K[1].t ? E[1] : this.gy); this.head(dt, 1);
    // --- руки: тримають край або допомагають рівновазі
    for (let k = 0; k < 2; k++) {
      const sd = k ? -1 : 1, o = k * 2, j = Math.sin(this.t * 3 + k * 2) * 0.05; this.set(J_SHO + o, qmul(qZ(sd * (c.kind === 'over' ? 0.75 : 0.4) + j), qX(-0.35)), 0.7); this.set(J_ELB + o, qX(-0.6), 0.7);
      if (want >> k & 1) { const p = add(b.p, qrot(b.q, c.g[k])), pole = norm(add(add(mul(I, -0.75), V(0, -0.45, 0)), mul(F, sd * 0.55))); this.armTo(k, p, c.grip[k] ? 0.9 : smooth(0, 0.12, this.st), c.grip[k] ? 0.9 : 1.6, pole); }
      else if (c.kind === 'step' && k === c.lead && i > 0 && i < 3) { const th = this.b[THIGH + c.lead * 2]; this.armTo(k, add(th.p, qrot(th.q, V(0, -0.16, 0.08))), 0.85, 0.9); } // рукою об коліно
    }
    this.tone = lerp(0.35, 1, str); this.flush(dt, this.tone); const lastK = i >= K.length - 2;
    this.sub = c.kind === 'stride' ? 'переступає' : c.kind === 'step' ? 'піднімається' : c.kind === 'over' ? 'перемахує' : !grips && c.u <= K[1].t ? 'береться за край' : q[1] < -0.02 && i < K.length - 3 ? 'підтягується' : c.kind === 'astride' ? (i < K.length - 3 ? 'закидає ногу' : 'перелазить') : lastK ? 'випрямляється' : 'вилазить';
    // --- кінець або зрив
    const back = this.want[0] * I[0] + this.want[1] * I[2] < -0.3 && c.kind !== 'over' && q[1] < 0.15 && c.kind !== 'step' && c.kind !== 'stride'; c.back = back ? (c.back || 0) + dt : 0;
    c.free = !this.sn && c.u > K[1].t && c.kind !== 'over' && !(c.up1 < 99 && c.L.over && (P.p[0] - E[0]) * I[0] + (P.p[2] - E[2]) * I[2] > c.L.dep) ? (c.free || 0) + dt : 0; c.bad = (el > 0.4 && this.sn) || c.free > (c.up1 < 99 ? 0.6 : 0.2) ? c.bad + dt : Math.max(0, c.bad - dt); if (this.nm.dead || this.nm.zap || this.stun > 0 || this.calm < 0.14 || c.bad > 0.7 || c.free > (c.up1 < 99 ? 0.8 : 0.45) || c.wait > (this.buoy > 0.3 ? 1.6 : 0.75) || c.back > 0.12 || this.st > 7) { this.climbEnd(c.back > 0.12 ? 'letgo' : this.calm < 0.14 ? 'calm' : c.bad > 0.7 ? 'slip' : 'grip'); return; }
    if (lastK) { const free = c.kind === 'over' || c.kind === 'astride' || c.kind === 'stride', tch = FT.some(f => f.b.tipT < 0.02 && !f.b.noStatic), ok = free ? (s > 0.35 && tch && c.kind !== 'stride') || (c.up1 < 99 && (P.p[0] - E[0]) * I[0] + (P.p[2] - E[2]) * I[2] > c.L.dep + 0.28 && (c.L.far - E[1] > -1.25 || P.p[1] - c.L.far < 1.95) && FT.every(f => { const S = this.sole(f); return (S[0] - E[0]) * I[0] + (S[2] - E[2]) * I[2] > c.L.dep + 0.08; })) || c.u >= z.t : c.u >= z.t && tops.length > 0 && P.p[1] - E[1] > 0.7; if (ok) { const v = this.vel.slice(), n = free && !tch; this.climbEnd(); this.stood(); this.sub = ''; if (free) { this.vt[0] = v[0] * 0.8; this.vt[1] = v[2] * 0.8; this.rise = null; this.rt = 0.3; if (n) { for (const f of FT) { f.swing = true; f.t = 0.99; f.b.tipT = 1; } this.noSup = 0.5; this.airT = 0.01; } } } else if (c.u >= z.t) { c.hang = (c.hang || 0) + dt; if (c.hang > 0.8) this.climbEnd('end'); } }
  },
});
