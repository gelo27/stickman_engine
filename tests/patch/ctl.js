// ---- гравець: приціл, зброя, кидки й одна кнопка атаки. Екран передає лише наміри (промінь прицілу, «цілюсь», «тисну»), усе решта вирішується тут
Object.assign(Sim.prototype, {
  play() { return this.pl || (this.pl = { on: false, w: 0, n: 0, held: 0, was: false, hit: 0, sight: { h: null, part: CHEST, p: Z3(), d: Z3() }, sT: -1, near: 0, pick: 0, turn: 0, q: null, qt: 0, scare: 0 }); },
  on_arm(i) { const P = this.play(), me = this.me; if (P.w === i) return; P.w = i; me.rl = 0; me.aim = null; me.lob = null; me.gunU = 0; P.was = false; } , on_reload() { this.me.reload(); },
  // що під прицілом: промінь починається за спиною гравця, тож ні він сам, ні його ноша не заважають; трохи повз людину — теж у людину
  sight(R, as) {
    const P = this.pl, S = P.sight, me = this.me, w = this.w, c = me.b[CHEST].p, o = R.o, d = R.d, t0 = Math.max(0, (c[0] - o[0]) * d[0] + (c[1] - o[1]) * d[1] + (c[2] - o[2]) * d[2]) + 0.2, s = mad(o, d, t0).slice(), hit = w.ray(s, d, 60, { skip: me, skip2: me.lug ? me.lug.h : null, skipB: me.carry || null }), was = S.h; let h = hit && hit.body.human || null, part = h ? hit.body.part : CHEST; set3(S.d, d); set3(S.p, hit ? hit.p : mad(s, d, 40));
    if (!h || (as > 0.5 && (h.nm.dead || h.ko > 0))) { h = null; let bs = 1; const far = hit ? hit.t + 1.5 : 45;
      for (const g of this.humans) { if (g === me || g.off || g.lugBy === me) continue; const low = g.state !== 'stand'; if (g.nm.dead || g.ko > 0) continue; const p = g.kin ? V(g.com[0], g.com[1] + 0.3, g.com[2]) : g.b[CHEST].p, x = p[0] - s[0], y = p[1] - s[1], z = p[2] - s[2], t = x * d[0] + y * d[1] + z * d[2]; if (t < 0.2 || t > far + (as > 0.5 ? 4 : 0) || t > 45) continue; const e = hyp(x - d[0] * t, (y - d[1] * t) * (as > 0.5 ? 0.6 : 0.8), z - d[2] * t), lim = (0.2 + as * t * 0.17) * (g === was ? 1.5 : 1) * (low ? 0.7 : 1), q = e / lim + t * 0.004; if (q < bs) { bs = q; h = g; } }
      if (h) { const p = h.kin ? V(h.com[0], h.com[1] + 0.3, h.com[2]).slice() : h.b[CHEST].p, e = me.b[HEAD].p, v = sub(p, e).slice(), l = len(v); if (w.ray(e, mul(v, 1 / l), l - 0.2, { staticOnly: true })) h = null; else { part = CHEST; set3(S.p, p); } } }
    S.h = h; S.part = part; P.sT = this.k; return S;
  },
  near() { // що можна взяти: 1 — річ, 2 — непритомного
    const me = this.me, c = me.com, f = me.fwd; if (me.state !== 'stand' || me.carry || me.lug) return 0; for (const h of this.humans) if (h !== me && !h.off && (h.ko > 0 || h.nm.dead) && h.state !== 'stand' && hyp(h.com[0] - c[0], h.com[2] - c[2]) < 1.3 && Math.abs(h.com[1] - me.gy) < 0.9) return 2;
    for (const b of this.w.props) if (lifts(b) && b.m <= LIFT) { const x = b.p[0] - c[0], z = b.p[2] - c[2], l = hyp(x, z), y = b.p[1] - me.gy; if (l - b.size / 2 < 0.95 && y > 0 && y < 1.3 && x * f[0] + z * f[2] > 0.2 * l) return 1; } return 0;
  },
  nade(p, v) { const b = makeBall(this.w, p, v, 0.07, 0.6); b.tag = 'nade'; b.kind = 1; b.fuse = HURL.fuse; b.angDamp = 2; b.touch = 9; this.fly.push({ b, h: null, v: v.slice(), t: 0.5 }); b.shapes[0].rest = 0.3; this.emit('toss'); return b; },
  control(I) {
    const me = this.me, P = this.play(), R = I.R, n = (I.n | 0) !== P.n; P.n = I.n | 0; if (this.test && n && R) { this.stopTest(); this.emit('testCut'); }
    if (!R || this.test) { if (P.on) { P.on = P.was = false; me.aim = me.heave = me.lob = me.eye = me.look = null; me.gun = this.gunOn; } return; } P.on = true;
    const st = me.state, up = st === 'stand', load = me.lug ? 2 : me.carry ? 1 : 0, l = hyp(R.d[0], R.d[2]) || 1, fire = !!I.fire; (me.eye || (me.eye = Z2()))[0] = R.d[0] / l; me.eye[1] = R.d[2] / l; P.held = fire ? P.held + DT : 0;
    const mode = load ? 3 : P.w === 4 ? 2 : P.w ? 1 : 0, go = fire || n || (P.was && !fire); me.wpn = P.w; me.gun = mode === 1 && !me.grab && !me.lugP && st !== 'climb' && st !== 'hang' && st !== 'swim'; me.lobCd = Math.max(0, (me.lobCd || 0) - DT);
    const S = mode && (I.aim || go || P.q || (this.k & 3) === 0) ? this.sight(R, I.as || 0) : P.sight; let show = null;
    if (mode === 1) {
      if (I.aim || fire || n) { const A = me.aim && me.aim.pl ? me.aim : (me.aim = { pl: 1, h: null, part: CHEST, p: Z3(), d: Z3(), shots: 0, trig: false, hold: 1, t: 0, zoom: false }); A.h = S.h; A.part = S.part; set3(A.p, S.p); set3(A.d, R.d); A.zoom = !!I.aim; A.hold = I.aim ? 0.12 : 0.9; if (n) { if (me.mag[P.w] <= 0) me.reload(); else A.shots = Math.min(2, A.shots + 1); } A.trig = fire && P.held > ARMS[P.w].auto; if (S.h && S.h.npc && !S.h.kin && this.k % 12 === 0 && !this.over) { const f = S.h, y = f.com[0] - me.com[0], z = f.com[2] - me.com[2]; if (y * y + z * z < 64 && me.gunU > 0.7) { f.npc.fear = Math.max(f.npc.fear, 2.5); f.npc.from = me; } } } // на кого наставили зброю, той тікає
      else if (me.aim && me.aim.pl) me.aim.trig = false;
    } else if (mode === 2) {
      if (me.lob && me.lob.s < 0 && !me.lob.go) { set3(me.lob.at, S.p); if (!fire) { me.lob.go = true; me.lob.t = Math.max(me.lob.t, 0.05); } } else if ((fire || n) && !me.lob && me.lobCd <= 0 && up && me.calm > 0.4 && !me.holding && (n || !P.was)) me.lob = { t: 0, s: -1, go: !fire, at: S.p.slice(), out: false, w: 0 }; if (me.lob && !me.lob.go) show = me.lob; else if (I.aim) show = S;
    } else if (mode === 3) {
      if (fire || I.aim) show = S; if ((P.was && !fire) || (n && !fire)) { P.q = { p: S.p.slice(), h: S.h }; P.qt = 1.6; } if (P.q) { if (me.throwAt(P.q)) { if (load === 2) this.latch = true; P.q = null; } else if ((P.qt -= DT) < 0) P.q = null; }
    } else {
      if (n) { me.nextHit = 0.5; let b = null, bd = 2.6; for (const h of this.w.far) { const x = h.com[0] - me.com[0], z = h.com[2] - me.com[2], d = hyp(x, z), c = (x * me.eye[0] + z * me.eye[1]) / (d || 1), e = (x * me.fwd[0] + z * me.fwd[2]) / (d || 1); if (d < bd && (d < 0.9 || Math.max(c, e) > 0.3)) { bd = d; b = h; } } if (b) b.toBody(); this.reach(); } else if (fire && P.held > 0.5) me.nextHit = 0.1;
      if (me.nextHit > 0) { me.nextHit -= DT; if (me.smart()) me.nextHit = 0; }
    }
    if (mode !== 3) P.q = null; if (mode !== 1 && me.aim) me.aim = null; if (mode !== 2) me.lob = null; P.was = fire;
    me.heave = show ? show.at || show.p : null; P.show = show; if (me.aim) me.look = me.aim.at || null; else { const L = P.look || (P.look = Z3()); set3(L, mad(me.b[HEAD].p, R.d, 8)); me.look = Math.abs(wrapPi(Math.atan2(R.d[0], R.d[2]) - me.yaw)) < 1.5 ? L : null; }
    if ((this.k & 7) === 0) P.near = this.near();
  },
  hurled() { // кинуте в польоті: граната не пролітає крізь стіни, рахує запал і лякає; влучання ящиком, м'ячем чи людиною валить
    const w = this.w, me = this.me; if (me.passP && (me.passPT -= DT) <= 0) me.passP = null; for (const b of LEVEL.balls) { if (b.kind !== 1) continue; const v = len(b.v); if (v * DT > 0.03) { const d = mul(b.v, 1 / v).slice(), r = w.ray(b.p, d, v * DT + 0.07, { staticOnly: true }); if (r && dot(d, r.n) < 0) { const k = dot(b.v, r.n) * 1.35; for (let i = 0; i < 3; i++) b.v[i] = (b.v[i] - r.n[i] * k) * 0.8; } } b.drag = b.touch < 0.12 ? 4.5 : 0; b.asleep = false; b.still = 0;
      if (b.fuse < HURL.fuse - 0.9 && !this.over && this.k % 16 === 0) for (const h of this.humans) if (h !== me && !h.off && h.npc && h.state === 'stand' && !h.npc.fear && hyp(h.com[0] - b.p[0], h.com[2] - b.p[2]) < 4) { this.free(h); h.npc.fear = 2.5; h.npc.from = b; }
      if ((b.fuse -= DT) <= 0) { const p = [b.p[0], b.p[1] + 0.12, b.p[2]]; b.kind = 9; b.v.fill(0); b.w.fill(0); b.place([(LEVEL.balls.indexOf(b) - 4) * 3, -70, 0]); b.asleep = true; b.shapes[0].r = 0.001; b.shapes[0].update(); this.blast(p); } }
    for (let i = this.fly.length - 1; i >= 0; i--) { const f = this.fly[i]; if ((f.t -= DT) <= 0) this.fly.splice(i, 1); else set3(f.v, f.b.v); } // швидкість до зіткнення
  },
  thrown(b) { this.fly.push({ b, h: b.human || null, v: Array.from(b.v), t: 1.6 }); this.emit('toss'); },
  struck(c) { for (let i = 0; i < this.fly.length; i++) { const f = this.fly[i], a = f.h ? c.A.human === f.h : c.A === f.b, b = f.h ? c.B.human === f.h : c.B === f.b; if (a === b) continue; const o = a ? c.B : c.A; if (o.human && o.human !== this.me) { this.fly.splice(i, 1); this.bowl(o.human, this.me, f.h ? f.h.mass : f.b.m, f.v, o.p, o.part === HEAD); return; } } },
  bowl(h, by, M, v, p, head) { // кинуте влучило в людину
    if (!h || h.off) return; const l = hyp(v[0], v[2]) || 1, k = M * hyp(v[0], v[1], v[2]) / 60, n = V(v[0] / l, 0, v[2] / l).slice(); h.b[CHEST].impulse(mul(n, Math.min(95, HURL.kick * k)), p); h.pain = Math.min(1.2, h.pain + 0.12 * Math.min(2, k)); h.react = Math.max(h.react || 0, 0.06); this.emit('hit', Array.from(p)); this.pl && this.pl.hit++;
    if (head && k > 0.6 && h.daze(0.5 * Math.min(1.6, k))) return; if (k > 0.6) { h.knock(); h.stun = Math.max(h.stun, 0.25); } else { h.calm = Math.max(0, h.calm - 0.35 * k); h.nm.stagger({ ...h.nm.cfg.staggerFall, dir: n, speed: 0.6 + k }); } h.onShoved && h.onShoved(by);
  },
  playInfo() { // що показати на екрані: зброя, набої, ноша, ціль, дуга кидка
    const P = this.play(), me = this.me, S = P.sight, o = { w: P.w, m: me.mag ? me.mag[P.w] | 0 : 0, rl: me.rl > 0 ? me.rl / ARMS[P.w].rl : 0, ld: me.lug ? 2 : me.carry ? 1 : 0, pk: P.near, id: P.on && S.h && this.k - P.sT < 8 ? S.h.id : -1, t: Array.from(S.h ? S.h.kin ? [S.h.com[0], S.h.com[1] + 0.3, S.h.com[2]] : S.h.b[CHEST].p : S.p), hit: P.hit + (me.hits_ || 0), arc: null }, q = P.show;
    if (q && (me.lug || me.carry || P.w === 4)) { let p, v, r = 0.07; if (P.w === 4 && !me.lug && !me.carry) { p = add(me.b[CHEST].p, add(mul(me.fwd, 0.45), V(0, 0.38, 0))).slice(); v = throwV(p, q.at || q.p, HURL.nade, 2); } else { const b = me.lug ? me.lug.h.b[CHEST] : me.carry; p = Array.from(b.p); v = me.hurlAbs(p, me.lug ? HURL.man : hurlMax(b.m, me.ez), { at: q.p, h: q.h }, Z3()); r = 0.2; } o.arc = { p, v: Array.from(v), r }; }
    return o;
  },
});
