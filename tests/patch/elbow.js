// ============================================================================
//  ЛІКТЕМ НАЗАД: схопили ззаду за руки — розвертає плечі й б'є ліктем у голову тому, хто тримає
// ============================================================================
// T — тривалість, wu — доки замах, hu — мить удару (частки T), out — доки тягне далі; tw — розворот плечей: замах і удар; F — розганяє лікоть, Н; R — з якої відстані до центра голови влучив
// esc — наскільки слабшає хват від влучання й від самого ривка; dz — оглушений настільки вже не втримає; npc — як часто так боронився перехожий, с
const ELB = { T: 0.46, wu: 0.34, hu: 0.60, out: 0.78, tw: [-0.55, 1.25], pit: -0.20, F: 260, R: 0.185, esc: [0.52, 0.10], dz: 0.72, npc: [0.9, 2.0] };
MV.elbow = { ...MV.hook, J: 50, dz: 0.52, st: 0, hs: 0.05 };
Object.assign(Human.prototype, {
  elbow() {
    const o = this.grBy, g = o && o.gr; if (!g || g.k !== 'back' || g.up < 1 || g.mv && g.mv.go || this.stun > 0 || this.calm < 0.15 || this.state !== 'stand') return false; const e = this.elb; if (e !== null) { if (e.t > ELB.T * 0.4) e.ask = true; return true; }
    const x = o.b[HEAD].p[0] - this.b[CHEST].p[0], z = o.b[HEAD].p[2] - this.b[CHEST].p[2], sd = x * this.left[0] + z * this.left[2]; let i = Math.abs(sd) > 0.10 ? (sd > 0 ? 0 : 1) : 1 - (this.elI | 0); if (this.armOff[i] > 0.4) i = 1 - i; if (this.armOff[i] > 0.4) return false; // з того боку, де його голова
    this.elI = i; this.elb = { f: o, i, s: i ? -1 : 1, t: 0, T: ELB.T, hit: false, ask: false, kind: 'elbow', cv: 0, back: false, foe: o, hs: 0, v: Z3() }; this.onSwing && this.onSwing('hook'); return true;
  },
  elbAt(i) { return this.tip(this.b[UARM + i * 2], ELB_Y); }, // кінчик ліктя
  elbTick(dt, X) {
    const q = this.elb, f = q.f; if (q.hs > 0) { q.hs -= dt; dt *= 0.15; } q.t += dt; const u = q.t / q.T; if (u >= 1 || this.state !== 'stand' || this.stun > 0 || f.off || f.kin) { this.elb = null; if (q.ask && this.grBy) this.elbow(); return; }
    const a = smooth(0, ELB.wu * 0.7, u) * (1 - smooth(ELB.wu * 0.8, ELB.hu * 0.9, u)), b = smooth(ELB.wu * 0.8, ELB.hu, u) * (1 - smooth(ELB.out, 1, u)); X.tw += q.s * (ELB.tw[0] * a + ELB.tw[1] * b); X.hp += q.s * (-0.12 * a + 0.30 * b); X.pit += 0.10 * a + ELB.pit * b; X.dip += 0.05 * a; this.tug = 0.1; if (u > ELB.wu) this.look = f.b[HEAD].p; // через плече — на того, кого б'є
    if (q.hit || u < ELB.wu) return; const p = this.elbAt(q.i).slice(), H = f.b[HEAD].p, d = sub(H, p).slice(), l = len(d) || 1; if (u < ELB.out) { const k = ELB.F * Math.min(1.2, TUNE.muscle) * (0.5 + 0.5 * this.calm) / l; this.inner(this.b[UARM + q.i * 2], p, this.b[CHEST], V(d[0] * k, d[1] * k, d[2] * k).slice()); }
    if (l > ELB.R && !(u > ELB.hu && l < ELB.R + 0.07) || u > ELB.out + 0.06) return; q.hit = true; q.hs = 0.05; const n = norm(V(d[0], d[1] * 0.5 + 0.02, d[2])).slice(); this.blow(f, HEAD, mad(p, d, 0.5).slice(), n, MV.elbow.J * Math.min(1.3, TUNE.muscle) * (0.6 + 0.4 * this.calm) * (this.eye ? STR.pl : 1), q);
    const g = this.grBy === f && f.gr; if (!g) return; g.esc += ELB.esc[0]; if (g.esc >= 1 || (f.dz || 0) > ELB.dz || f.ko > 0) this.breakFree();
  },
  elbArm(used) { // передпліччя складене, кулак біля грудей; лікоть спершу вперед, тоді назад і вгору — в голову
    const q = this.elb, i = q.i, s = q.s, C = this.b[CHEST], u = q.t / q.T, S = add(C.p, qrot(C.q, V(s * SHO_X, SHO_Y - 1.33, 0))).slice(), z = qrot(C.q, V(0, 0, 1)).slice(), x = qrot(C.q, V(s, 0, 0)).slice(), k = smooth(ELB.wu * 0.75, ELB.hu * 0.9, u) * (1 - smooth(ELB.out, 1, u) * 0.7), t = norm(sub(q.f.b[HEAD].p, S)).slice(), w = norm(V(z[0] * 0.7 + x[0] * 0.5, 0.05, z[2] * 0.7 + x[2] * 0.5)).slice(), o = 1.6 * k * (1 - k), d = norm(V(lerp(w[0], t[0], k) + x[0] * o, lerp(w[1], t[1], k), lerp(w[2], t[2], k) + x[2] * o)).slice(), c = lerp(-0.10, 0.75, k), h = lerp(-0.95, -0.55, k), e = norm(V(z[0] * c + x[0] * h, 0.10, z[2] * c + x[2] * h)).slice();
    this.armTo(i, V(S[0] + d[0] * L_UA + e[0] * L_FA * 0.92, S[1] + d[1] * L_UA + e[1] * L_FA * 0.92, S[2] + d[2] * L_UA + e[2] * L_FA * 0.92).slice(), 1, 2.8, d); used[i] = 1;
  },
});
