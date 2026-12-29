// ============================================================================
//  3В. ПЕРЕЛІЗАННЯ: сходинка по коліно, бар'єр, стінка до 2.3 м, край, за який схопився в падінні
//  Не кліп: ключі задають лише, де має бути таз, стопи й руки відносно краю. Тягнуть і штовхають тіло
//  тільки руки, що справді вхопились (зчеплення рветься від перевантаження), і ноги, що торкаються опори.
//  Фаза чекає на тіло: не дотягнувся чи забракло сил — зривається у звичайне падіння.
//  Система координат: x — углиб перешкоди від грані, y — вгору від краю, l — ліворуч.
// ============================================================================
const CLIMB = { min: 0.38, step: 0.62, vault: 1.15, reach: 1.82, max: 2.3, thin: 0.5, lowN: 2, grip: 1500, arm: 720, press: 0.2 };
const GRC = { y: 0, body: null, n: [0, 1, 0], mu: 1 };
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
    const N = this.nm, wl = hyp(this.want[0], this.want[1]); this.climbCd = Math.max(0, (this.climbCd || 0) - dt);
    if (this.opt.climb === false || this.climbCd > 0 || wl < 0.3 || this.calm < 0.6 || this.stun > 0 || N.stag || N.kp || N.fire || N.zap || N.dead || N.drunk > 0.5 || this.jumpT > 0 || this.rt < 0.5 || this.armOff[0] > 0.1 || this.armOff[1] > 0.1 || this.noSup > 0.2) { this.pressT = 0; return false; }
    const sp = hyp(this.vel[0], this.vel[2]), run = wl > 2.4 && sp > 2, jump = this.jump; if (!jump && (this.clk = ((this.clk || 0) + 1) & 3)) return false;
    const d = V(this.want[0] / wl, 0, this.want[1] / wl); if (dot(d, this.fwd) < 0.75) { this.pressT = 0; return false; }
    const L = this.findLedge(d, jump ? 0.85 : run ? 0.34 + sp * 0.13 : 0.46); if (!L || this.holding || (this.grab && (L.b.tag === 'truck' || L.b.tag === 'crate')) || (L.T > CLIMB.reach && !jump)) { this.pressT = 0; return false; }
    this.pressT = (this.pressT || 0) + dt * 4; if (!jump && !(run && L.T < CLIMB.vault) && this.pressT < CLIMB.press * (L.T > CLIMB.vault ? 1.8 : 1)) return false;
    if (L.T <= CLIMB.step && !(run && L.over) && this.pressT < 1.2) { // нога, що лишається внизу, має стояти під вагою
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
    if (T <= CLIMB.step && !L.over && !held) { // висока сходинка: ногу нагору, вага на неї, друга слідом
      kind = 'step'; k(0.36, [clamp(f0[1 - lead].x + 0.06, -0.42, -0.1), 0.90 - T, f0[1 - lead].l * 0.6], { h: 0, pp: 0.1, pc: 0.3, A: O(0.17), B: G }); k(0.36, [0.03, Math.max(0.92 - T, 0.52), 0], { h: 0, pp: 0.3, pc: 0.62, A: O(0.17), B: G }); k(0.34, [0.15, 0.80, 0], { h: 0, pp: 0.15, pc: 0.3, A: O(0.17), B: A(-0.10, 0.12, -s * 0.11) }); k(0.26, [0.21, 0.88, 0], { h: 0, pp: 0.05, pc: 0.05, A: O(0.17), B: O(0.25, -s * 0.10) });
    } else if (L.over && T <= CLIMB.step && sp < 2 && !held) { // низький бар'єр: стати на нього однією ногою й зійти по той бік
      kind = 'stride'; const q = D * 0.5 + 0.03, l0 = f0[1 - lead].l; k(0.36, [clamp(f0[1 - lead].x + 0.06, -0.42, -0.1), 0.90 - T, l0 * 0.6], { h: 0, pp: 0.1, pc: 0.3, A: O(q, s * 0.07), B: G }); k(0.36, [q - 0.10, Math.max(0.92 - T, 0.52), 0], { h: 0, pp: 0.25, pc: 0.55, A: O(q, s * 0.07), B: G });
      k(0.32, [q - 0.02, 0.74, 0], { h: 0, pp: 0.15, pc: 0.35, A: O(q, s * 0.07), B: A(-0.12, 0.10, -s * 0.14) }); k(0.26, [q + 0.12, 0.74, 0], { h: 0, pp: 0.1, pc: 0.25, A: O(q, s * 0.07), B: A(D + 0.26, -0.02, -s * 0.13) }); k(0.22, [q + 0.30, 0.56, 0], { h: 0, pp: 0.05, pc: 0.15, A: O(q, s * 0.07), B: A(D + 0.42, -0.30, -s * 0.12) });
    } else if (L.over && T <= CLIMB.vault && !held) { // бар'єр: одна рука тримає вагу, ноги йдуть збоку над ним
      kind = 'over'; const f = L.far - L.E[1], q = 1 / lerp(1, 1.45, clamp(sp / 4.5, 0, 1)); k((sp > 2 ? 0.2 : 0.32) * q, [-0.36, lerp(0.70, 0.90, clamp((T - 0.4) / 0.7, 0, 1)) - T, 0], { pp: 0.3, pc: lerp(1.05, 0.5, clamp((T - 0.4) / 0.6, 0, 1)), A: G, B: G });
      k(0.24 * q, [-0.15, Math.max(0.2, 0.93 - T), s * 0.10], { pp: 0.3, pc: 0.7, roll: s * 0.4, A: A(-0.16, -0.12, s * 0.46), B: A(-0.30, -0.28, s * 0.30) }); k(0.24 * q, [D * 0.5 + 0.03, 0.32, s * 0.14], { h: lead ? 1 : 2, pp: 0.3, pc: 0.8, roll: s * 0.7, A: A(D * 0.5 + 0.22, 0.20, s * 0.66), B: A(D * 0.5 - 0.06, 0.18, s * 0.56) });
      k(0.24 * q, [D + 0.28, 0.20, s * 0.08], { h: lead ? 1 : 2, pp: 0.1, pc: 0.3, roll: s * 0.25, A: A(D + 0.48, -0.34, s * 0.28), B: A(D + 0.26, -0.30, s * 0.10) }); k(0.24 * q, [D + 0.44, Math.max(f + 0.84, -0.4), 0], { h: 0, pp: 0.08, pc: 0.16, A: A(D + 0.54, Math.max(f, -1.2), s * 0.1), B: A(D + 0.40, Math.max(f + 0.04, -1.16), -s * 0.1) });
    } else { // стінка: хват, підтягування ногами по стіні, упор на прямі руки
      kind = L.over ? 'astride' : 'up'; const low = T <= CLIMB.vault, y1 = held ? Math.max(-1.0, Math.min(-0.72, p0[1])) : low ? lerp(0.80, 0.92, clamp((T - CLIMB.step) / 0.5, 0, 1)) - T : clamp(0.96 - T, -0.84, 0), jmp = !held && T > CLIMB.reach, sup = Math.max(low ? 0.2 : 0.05, 0.96 - T);
      k(held ? 0.35 : 0.34, [T > 1.5 ? -0.25 : -0.33, y1, 0], { pp: low ? 0.2 : 0, pc: low ? lerp(0.9, 0.35, clamp((T - CLIMB.step) / 0.5, 0, 1)) : 0.04, A: held || jmp ? W(-0.05, y1 - 0.60, s * 0.12) : G, B: held || jmp ? W(-0.05, y1 - 0.78, -s * 0.12) : G });
      const n = low ? CLIMB.lowN : Math.max(2, Math.round((sup - y1) / 0.36)); for (let j = 1; j <= n; j++) { const e = j / n, y = lerp(y1, sup, e), u = j & 1, hi = W(-0.05, Math.max(y - 0.52, 0.08 - T), 0), lo = W(-0.05, Math.max(y - 0.78, 0.04 - T), 0); k(low ? 0.24 : 0.30, [lerp(-0.26, -0.18, e), y, s * (u ? 0.03 : -0.03)], { pp: 0.12, pc: lerp(0.06, 0.5, e * e), roll: (u ? s : -s) * 0.06, A: { ...(u ? hi : lo), l: s * 0.13 }, B: { ...(u ? lo : hi), l: -s * 0.13 } }); }
      if (low && !n) k(0.28, [-0.19, sup + 0.04, 0], { pp: 0.3, pc: 0.62, A: A(-0.20, -0.30, s * 0.16), B: A(-0.24, -Math.min(T - 0.06, 0.78), -s * 0.10) });
      if (kind === 'up') { // коліно на край, друга рука далі вперед, стопа під себе, встати
        const kn = { x: 0.13 - 0.42, y: 0.075, l: s * 0.13, m: 'k' }, l = -s * 0.12;
        k(0.36, [-0.12, 0.34, -s * 0.03], { pp: 0.85, pc: 1.2, roll: s * 0.08, A: kn, B: A(-0.16, -0.42, l) });
        k(0.32, [0.04, 0.42, 0], { pp: 0.75, pc: 1.15, mv: [1 - lead, 0.34], A: kn, B: A(-0.22, 0.02, l) });
        k(0.36, [0.12, 0.49, 0], { pp: 0.55, pc: 0.95, h: 1 << (1 - lead), A: kn, B: O(0.34, l) });
        k(0.34, [0.27, 0.68, 0], { h: 0, pp: 0.35, pc: 0.6, A: A(-0.02, 0.10, s * 0.12), B: O(0.34, l) });
        k(0.32, [0.31, 0.87, 0], { h: 0, pp: 0.06, pc: 0.1, A: O(0.27, s * 0.10), B: O(0.34, l) });
      } else { // перекинути ногу, лягти вздовж стінки, перехопитись і повиснути з того боку обличчям до неї
        const y = -s, c = -s * 0.36; k(0.38, [-0.10, 0.25, 0], { pp: 0.5, pc: 0.95, yaw: y * 0.4, roll: s * 0.25, A: A(0.02, 0.14, s * 0.42), B: W(-0.05, -0.52, -s * 0.1) });
        k(0.36, [D * 0.5, 0.19, -s * 0.05], { pp: 0.55, pc: 0.95, yaw: y * 1.35, A: A(D + 0.14, -0.40, s * 0.12), B: A(-0.20, -0.34, s * 0.05) });
        k(0.40, [D + 0.04, 0.19, -s * 0.18], { pp: 0.55, pc: 0.9, yaw: y * 2.1, mv: [lead, 0.05, -s * 0.52], A: A(D + 0.22, -0.52, -s * 0.10), B: A(D * 0.5 + 0.05, 0.17, s * 0.10) });
        k(0.40, [D + 0.24, 0.02, c], { pp: 0.2, pc: 0.5, yaw: y * 3.05, A: A(D + 0.16, -0.80, c - s * 0.1), B: A(D + 0.20, -0.62, c + s * 0.1) });
        k(0.32, [D + 0.30, -0.36, c], { pp: 0.05, pc: 0.1, yaw: y * 3.1, A: A(D + 0.26, -1.18, c - s * 0.1), B: A(D + 0.26, -1.16, c + s * 0.1) });
        k(0.10, [D + 0.34, -0.50, c], { h: 0, pp: 0.05, pc: 0.05, yaw: y * 3.1, A: A(D + 0.30, -1.32, c - s * 0.1), B: A(D + 0.30, -1.30, c + s * 0.1) });
      }
    }
    for (let i = 1; i < K.length; i++) { K[i].A ||= K[i - 1].A; K[i].B ||= K[i - 1].B; }
    for (let i = 0; i < K.length; i++) { const a = K[Math.max(0, i - 1)], c = K[Math.min(K.length - 1, i + 1)], q = Math.max(0.01, c.t - a.t); K[i].v = i === 0 ? [clamp(dot(this.vel, L.i), 0, 3), 0, 0] : i === K.length - 1 ? (kind === 'over' ? [sp * 0.6 + 0.8, -1, 0] : [0, 0, 0]) : [0, 1, 2].map(j => (c.p[j] - a.p[j]) / q); }
    this.release(); const tg = [0, 1].map(i => held && held[i] || add(add(L.E, mul(L.i, 0.05)), add(V(0, 0.035, 0), mul(L.lf, (i ? -1 : 1) * (kind === 'over' ? 0.17 : 0.21)))));
    this.cl = { L, K, kind, lead, s, u: 0, bad: 0, wait: 0, e: qirot(b.q, sub(L.E, b.p)).slice(), il: qirot(b.q, L.i).slice(), g: tg.map(p => qirot(b.q, sub(p, b.p)).slice()), grip: [null, null], over: [0, 0], q0: P.q.slice(), qc: this.b[CHEST].q.slice(), need: kind !== 'step' && kind !== 'stride', sp, held: !!held };
    this.go('climb', ''); this.vt[0] = this.vt[1] = 0; this.jump = false; if (!held && T > CLIMB.reach) this.leap(); this.onClimb && this.onClimb(kind);
  },
  ungrip(i) { const c = this.cl; if (c && c.grip[i]) { this.w.removeJoint(c.grip[i]); c.grip[i] = null; } if (c && !c.grip[0] && !c.grip[1]) this.skipProp = null; },
  climbEnd(why) { this.ungrip(0); this.ungrip(1); this.cl = null; this.climbCd = why ? 1.2 : 0.25; if (why) { this.why = why; this.go('fall', 'зривається'); } },
  climbing(dt) {
    const c = this.cl, w = this.w, P = this.b[PELVIS], C = this.b[CHEST], m = this.mass, b = c.L.b, K = c.K; if (!c) return this.go('fall', 'падіння');
    const E = add(b.p, qrot(b.q, c.e)), I = qrot(b.q, c.il); I[1] = 0; const il = 1 / Math.max(0.1, len(I)); I[0] *= il; I[2] *= il; const F = V(I[2], 0, -I[0]), at = (x, y, l) => V(E[0] + I[0] * x + F[0] * l, E[1] + y, E[2] + I[2] * x + F[2] * l), yw = Math.atan2(I[0], I[2]);
    let i = 0; while (i < K.length - 2 && c.u > K[i + 1].t) i++; const a = K[i], z = K[i + 1], T = Math.max(0.01, z.t - a.t), s = clamp((c.u - a.t) / T, 0, 1), s2 = s * s, s3 = s2 * s, e = s2 * (3 - 2 * s), L = k => lerp(a[k], z[k], e);
    const hold = z.mv && c.mvd !== i && c.kind === 'up' && !c.stood && (c.kw = (c.kw || 0) + dt) < 0.3; // перш ніж переставити руку, коліно має лягти на край
    const wf = c.kind === 'up' && i === K.length - 3 && !c.topN && (c.fw = (c.fw || 0) + dt) > 0; // рук не відпускати, поки стопа не стала на край
    if (wf && c.fw > 0.45) { c.fw = 0; c.retry = (c.retry || 0) + 1; if (c.retry > 3) return this.climbEnd('grip'); c.u = K[i - 1].t; } // стопа зачепилась за край: ще раз
    if (z.mv && c.mvd !== i && !hold) { c.mvd = i; const [h, x, l] = z.mv; this.ungrip(h); c.g[h] = qirot(b.q, sub(at(x, 0.035, l ?? (h ? -0.21 : 0.21)), b.p)).slice(); }
    // --- бажане місце таза: ермітів сплайн через ключі й швидкість уздовж нього
    const q = [0, 0, 0], qv = [0, 0, 0]; for (let j = 0; j < 3; j++) { const v0 = a.v[j] * T, v1 = z.v[j] * T; q[j] = (2 * s3 - 3 * s2 + 1) * a.p[j] + (s3 - 2 * s2 + s) * v0 + (3 * s2 - 2 * s3) * z.p[j] + (s3 - s2) * v1; qv[j] = ((6 * s2 - 6 * s) * (a.p[j] - z.p[j]) + (3 * s2 - 4 * s + 1) * v0 + (3 * s2 - 2 * s) * v1) / T; }
    const tp = at(q[0], q[1], q[2]), er = sub(tp, P.p), el = len(er), str = smooth(0.08, 0.45, this.calm) * Math.min(1.25, TUNE.muscle) * (1 - 0.3 * Math.min(1, this.pain));
    // --- руки: тягнуться до краю, хапають, відпускають
    let grips = 0; const mask = c.u < K[1].t ? 3 : wf ? a.h : z.h & (a.h || 3), want = c.need ? mask : 0;
    for (let k = 0; k < 2; k++) {
      const H = this.b[FARM + k * 2], on = want >> k & 1, g = c.grip[k]; if (on) H.noStatic = true;
      if (g) { const pl = len(g.pi) / w.h; c.over[k] = pl > g.fmax * 0.97 ? c.over[k] + dt : 0; if (!on || c.over[k] > 0.25 || this.armOff[k] > 0.1) { this.ungrip(k); if (c.over[k] > 0.25) c.slip = 1; } else grips++; }
      else if (on && this.armOff[k] < 0.1) { const p = add(b.p, qrot(b.q, c.g[k])), h = this.hand(k), d = sub(p, h), l = len(d), hv = H.velAt(h); let f = V(d[0] * 420 - (hv[0] - this.vel[0]) * 12, d[1] * 420 - (hv[1] - this.vel[1]) * 12, d[2] * 420 - (hv[2] - this.vel[2]) * 12); const fl = len(f); if (fl > 70) f = mul(f, 70 / fl); this.inner(H, h, C, f); if (l < 0.09) { const j = new Joint(b, H, { type: 'point', la: c.g[k], lb: [0, RIG.handY - PARTS[FARM][1][1], 0], fmax: CLIMB.grip * Math.min(1.2, TUNE.muscle) }); w.addJoint(j); c.grip[k] = j; this.skipProp = b.im || b !== w.ground ? b : null; grips++; this.onGrab && this.onGrab(); } }
    }
    if (grips && !c.got) { c.got = 1; if (!c.held && c.L.T > CLIMB.reach) { K[0].p = [dot(sub(P.p, E), I), P.p[1] - E[1], dot(sub(P.p, E), F)]; c.u = 0; } }
    const nw = (want & 1) + (want >> 1), rdy = !c.need || c.u < K[1].t || !want || grips >= nw || (grips && (c.wait > 0.3 || c.mvd)) || (c.mvd && c.stood > 0); c.wait = rdy && (grips >= nw || c.mvd) ? 0 : c.wait + dt;
    // --- фаза чекає на тіло
    const rate = (c.kind === 'over' ? 1 : lerp(0.85, 1.05, str)) * (hold || wf ? 0 : rdy ? clamp(1.35 - el * 3.2, c.kind === 'over' ? 0.4 : 0.12, 1) * clamp(1.5 - (c.lag || 0) * 3, 0.15, 1) : c.u + dt < K[1].t ? 1 : 0); c.u += dt * rate;
    // --- опора
    this.supBegin(); for (let k = 0; k < 2; k++) if (c.grip[k]) { const h = this.hand(k); this.supAdd(this.b[FARM + k * 2], h, CLIMB.arm * (c.kind === 'up' ? 1.1 : 1.45) * str, 1.6, C, h, 50 + k); }
    let wx = 0, wy = 0, wz = 0, stand = 0, lag = 0; const FT = this.feet, tops = [];
    for (const f of FT) {
      const ld = f.i === c.lead, fa = ld ? a.A : a.B, fb = ld ? z.A : z.B, same = fa === fb || (fa.m === fb.m && hyp(fa.x - fb.x, fa.y - fb.y, fa.l - fb.l) < 0.02), push = !same && fa.m === 'g' && !ld ? 0.45 : 0, sq = clamp((s - push) / (1 - push), 0, 1), sf = same ? 1 : sq * sq * (3 - 2 * sq), tip = f.b.tipT < 0.05, p = at(lerp(fa.x, fb.x, sf), lerp(fa.y, fb.y, sf), lerp(fa.l, fb.l, sf));
      let planted = (same && fb.m !== 'a') || (push > 0 && s < push); const S = this.sole(f), lx = (S[0] - E[0]) * I[0] + (S[2] - E[2]) * I[2], ly = S[1] - E[1];
      if (!same) { if (fb.m === 't' && s >= push) { if (lx < 0.03 && ly < -0.01) f.low = true; else if (ly > 0.07 || lx > 0.06 || s < 0.05) f.low = false; const go = f.clr = f.low ? (s < 0.05 ? 0 : Math.max(0, (f.clr || 0) - dt * 6)) : Math.max(s < 0.05 ? 0 : f.clr || 0, smooth(0.3, 0.85, sq)), x = lerp(Math.min(fa.x, -0.16), fb.x, go), y = lerp(lerp(fa.y, 0.15, smooth(0, 0.5, sq)), 0, smooth(0.6, 1, go) * smooth(0.6, 1, sq) * smooth(0.02, 0.07, lx)); set3(p, at(fa.x > 0.02 ? lerp(fa.x, fb.x, sf) : x, y, lerp(fa.l, fb.l, sf))); if (sq > 0.6 && tip && lx > 0.03 && ly > -0.05) planted = true; } else if (fb.m === 'w') { const back = 0.10 * Math.sin(Math.PI * s); p[0] -= I[0] * back; p[2] -= I[2] * back; } }
      if (fb.m === 't' || fb.m === 'k') lag = Math.max(lag, hyp(p[0] - S[0], p[1] - S[1], p[2] - S[2])); set3(f.pos, p); f.swing = true; f.gb = w.ground; set3(f.plant, p); f.yaw = yw + L('yaw'); const wall = fb.m === 'w' || (fa.m === 'w' && s < 0.4), sd = f.s;
      const kn = this.tip(f.b, KNEE_Y), kx = (kn[0] - E[0]) * I[0] + (kn[2] - E[2]) * I[2], ky = kn[1] - E[1], kk = fb.m === 'k' && kx > 0.03 && ky > 0.0, TH = this.b[THIGH + f.i * 2]; TH.noStatic = !kk; f.b.noStatic = !kk && !planted && !(fb.m === 't' && lx > 0.02 && ly > -0.02) && !(i === K.length - 2 && c.kind !== 'up' && c.kind !== 'step' && s > 0.35);
      if (kk && ky < 0.13 && (TH.touch < 0.05 || f.b.touch < 0.05)) { stand++; this.supAdd(TH, kn, 1300 * str * (1 - 0.6 * this.legWeak[f.i]), 0.8, P, kn, 60 + f.i); }
      if (planted && tip && fb.m !== 'w' && fb.m !== 'k') { stand++; this.supLeg(f, 1600 * str * (1 - 0.6 * this.legWeak[f.i])); if (fb.m === 't') tops.push(f); }
      if (fb.m === 'w' && same || (fb.m === 'w' && s > 0.75)) { if (Math.abs(lx + 0.05) < 0.06 && grips) { const N = 210 * str * (1 - 0.6 * this.legWeak[f.i]), fw = V(-I[0] * N, N * 0.75, -I[2] * N), hj = add(P.p, qrot(P.q, V(sd * HIP_X, HIP_Y - 0.97, 0))), t = this.tip(f.b, TIP); f.b.force([I[0] * N, -N * 0.75, I[2] * N], t); P.force(fw, hj); const tq = cross(sub(t, hj), fw); for (let k = 0; k < 3; k++) P.t[k] += tq[k]; wx += fw[0]; wy += fw[1]; wz += fw[2]; } f.b.noStatic = false; }
      // нога: коліно вперед-угору, а на стіні — вбік, щоб не впиралось у неї
      const out = this.ik || (this.ik = {}), pf = qrot(P.q, V(0, 0, 1)), pl = qrot(P.q, V(1, 0, 0)), wk = f.wk = lerp(f.wk || 0, wall ? 1 : 0, damp(12, dt)), pole = fb.m === 'k' ? norm(add(V(I[0], ky > 0.02 ? -0.1 : 0.5, I[2]), mul(F, sd * 0.12))) : norm(add(add(mul(pf, 1 - 0.55 * wk), V(0, 0.35, 0)), mul(pl, sd * (0.12 + 0.75 * wk)))), tg = this.ankle(p); this.limb(P, V(sd * HIP_X, HIP_Y - 0.97, 0), tg, L_TH, L_SH, pole, 1, out);
      const st = planted ? 0.5 : 0.6; this.set(J_HIP + f.i * 2, out.q, st, 0.9); this.set(J_KNE + f.i * 2, qX(out.a), st, 0.9);
      if (!planted || fb.m === 'w') { const t = this.tip(f.b, TIP), d = sub(tg, t), av = f.b.velAt(t); let g = V(d[0] * 800 - (av[0] - this.vel[0]) * 13, d[1] * 800 - (av[1] - this.vel[1]) * 13, d[2] * 800 - (av[2] - this.vel[2]) * 13); const l = len(g), mx = (fb.m === 't' ? 210 : 130) * Math.min(1, str + 0.2); if (l > mx) g = mul(g, mx / l); this.inner(f.b, t, P, g); }
    }
    c.topN = tops.length; c.lag = lag; c.q = q; c.elat = dot(er, F); c.eyaw = wrapPi(yw + L('yaw') - Math.atan2(qrot(P.q, V(0, 0, 1))[0], qrot(P.q, V(0, 0, 1))[2])); c.stood = stand; const belly = c.kind === 'astride' && q[1] < 0.24 && P.p[1] > E[1] && Math.min(P.touch, this.b[ABD].touch, this.b[THIGH].touch, this.b[THIGH + 2].touch) < 0.05; c.rest = lerp(c.rest || 0, belly ? 1 : 0, damp(12, dt)); // лежить животом на стінці: вагу тримає вона
    // --- сили: таз іде за ключами; усе, що не можуть дати руки й ноги, лишається недосягнутим
    const kp = c.kind === 'over' ? 95 : 62, kd = c.kind === 'over' ? 15 : 12, V0 = V(I[0] * qv[0] + F[0] * qv[2], qv[1], I[2] * qv[0] + F[2] * qv[2]), bv = b.velAt(E); let fx = er[0] * kp + (V0[0] * rate + bv[0] - this.vel[0]) * kd, fz = er[2] * kp + (V0[2] * rate + bv[2] - this.vel[2]) * kd; const fh = hyp(fx, fz), hm = c.kind === 'over' ? 11 : 6.5; if (fh > hm) { fx *= hm / fh; fz *= hm / fh; }
    const fy = clamp(9.81 * (1 - 0.4 * c.rest) * (1 - Math.min(1, this.buoy || 0)) + er[1] * kp + (V0[1] * rate + bv[1] - this.vel[1]) * kd, 0, 19), qa0 = qmul(qY(yw + L('yaw')), qmul(qZ(L('roll')), qX(L('pp')))), qb0 = qmul(qY(yw + L('yaw')), qmul(qZ(L('roll') * 0.8), qX(L('pc')))), qa = i ? qa0 : qnlerp(c.q0, qa0, e), qb = i ? qb0 : qnlerp(c.qc, qb0, e), ease = this.sn ? 1 : 0;
    const Tq = this.trunkMoment(qa, qb, 60, 11), tl = len(Tq), Td = mul(Tq, Math.min(1, 240 / Math.max(tl, 1))), help = ASSIST * TUNE.assist * 3 * str * ease;
    if (this.sn) { this.supSolve(V(fx * m - wx, Math.max(0, fy * m - wy), fz * m - wz), Td, help, 1.6); this.supApply(); } else this.grf = [0, 0, 0];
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
    c.free = !this.sn && c.u > K[1].t && c.kind !== 'over' ? (c.free || 0) + dt : 0; c.bad = (el > 0.4 && this.sn) || c.free > 0.2 ? c.bad + dt : Math.max(0, c.bad - dt); if (this.nm.dead || this.nm.zap || this.stun > 0 || this.calm < 0.14 || c.bad > 0.7 || c.free > 0.45 || c.wait > (this.buoy > 0.3 ? 1.6 : 0.75) || c.back > 0.12 || this.st > 7) { this.climbEnd(c.back > 0.12 ? 'letgo' : this.calm < 0.14 ? 'calm' : c.bad > 0.7 ? 'slip' : 'grip'); return; }
    if (lastK) { const free = c.kind === 'over' || c.kind === 'astride' || c.kind === 'stride', tch = FT.some(f => f.b.tipT < 0.02 && !f.b.noStatic), ok = free ? (s > 0.35 && tch && c.kind !== 'stride') || c.u >= z.t : c.u >= z.t && tops.length > 0 && P.p[1] - E[1] > 0.7; if (ok) { const v = this.vel.slice(), n = free && !tch; this.climbEnd(); this.stood(); this.sub = ''; if (free) { this.vt[0] = v[0] * 0.8; this.vt[1] = v[2] * 0.8; this.rise = null; this.rt = 0.3; if (n) { for (const f of FT) { f.swing = true; f.t = 0.99; f.b.tipT = 1; } this.noSup = 0.5; this.airT = 0.01; } } } else if (c.u >= z.t) { c.hang = (c.hang || 0) + dt; if (c.hang > 0.8) this.climbEnd('end'); } }
  },
});
