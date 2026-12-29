// Рідший розрахунок «мозку»: плани кроків, пошук опор, IK і цілі м'язів рахуються раз на brainN тіків, а відчуття удару — щотіку.
// Між думками тіло тримають ті самі сили й цілі: власні сили запам'ятовуються як приріст за час думки, сили на чужі тіла (ящик у руках, пікап) — записом у REC.
export default rep => {
rep("class Body {\n", "let REC = null; // людина, чия «думка» зараз рахується: її сили на чужі тіла записуються, щоб повторити їх до наступної думки\nclass Body {\n");
rep("  force(f, at) {\n    if (this.asleep) this.wake();\n", "  force(f, at) {\n    if (this.asleep) this.wake(); if (REC && this.human !== REC) REC.recForce(this, f, at);\n");
rep("  update(dt) {\n    this.ez = this.player", `  recForce(b, f, at) { const L = this.xf || (this.xf = []), q = L[this.xn] || (L[this.xn] = { b: null, f: [0, 0, 0], t: [0, 0, 0] }); this.xn++; q.b = b; set3(q.f, f); if (at) set3(q.t, cross(sub(at, b.p), f)); else q.t.fill(0); }
  replay() { // повторити сили останньої думки
    const O = this.of; for (let i = 0, o = 0; i < NB; i++, o += 6) { const f = this.b[i].f, t = this.b[i].t; f[0] += O[o]; f[1] += O[o + 1]; f[2] += O[o + 2]; t[0] += O[o + 3]; t[1] += O[o + 4]; t[2] += O[o + 5]; }
    for (let i = 0; i < this.xn; i++) { const q = this.xf[i], b = q.b; if (b.asleep) b.wake(); for (let k = 0; k < 3; k++) { b.f[k] += q.f[k]; b.t[k] += q.t[k]; } }
  }
  update(dt) {
    this.t += dt; this.st += dt; this.bdt = (this.bdt || 0) + dt; this.measure(); this.sense(dt); const n = BRAIN[this.state] && !this.player && !(this.state === 'stand' && (this.calm < 0.75 || this.nm.stag || this.noSup > 0 || this.airT > 0 || this.feet[0].gb.moving || this.feet[1].gb.moving || this.feet[0].gb.im || this.feet[1].gb.im || (this.hurry = Math.max(0, (this.hurry || 0) - dt, this.react > 0 ? 0.4 : 0)) > 0)) ? this.brainN : this.thrift && !this.player && this.state === 'stand' && this.calm > 0.6 && !(this.hurry > 0 || this.noSup > 0 || this.airT > 0) ? 2 : 1; // гравець і той, хто збитий з рівноваги, думають на повну
    if (++this.bk < n && this.state === this.bst && !this.jump) return this.replay();
    const O = this.of || (this.of = new Float64Array(NB * 6)), bd = this.bdt; this.bdt = this.bk = 0; this.bn = n; this.xn = 0; for (let i = 0, o = 0; i < NB; i++, o += 6) { const f = this.b[i].f, t = this.b[i].t; O[o] = f[0]; O[o + 1] = f[1]; O[o + 2] = f[2]; O[o + 3] = t[0]; O[o + 4] = t[1]; O[o + 5] = t[2]; }
    REC = this; try { this.think(bd); } finally { REC = null; } this.bst = this.state; for (let i = 0, o = 0; i < NB; i++, o += 6) { const f = this.b[i].f, t = this.b[i].t; O[o] = f[0] - O[o]; O[o + 1] = f[1] - O[o + 1]; O[o + 2] = f[2] - O[o + 2]; O[o + 3] = t[0] - O[o + 3]; O[o + 4] = t[1] - O[o + 4]; O[o + 5] = t[2] - O[o + 5]; }
  }
  think(dt) {
    this.ez = this.player`);
rep("    this.t += dt; this.st += dt; this.measure(); this.sense(dt); this.reflexes(dt);", "    this.reflexes(dt);");
rep("this.stk = ((this.stk || 0) + 1) & 7)", "this.stk = ((this.stk || 0) + (this.bn || 1)) & 7)");
rep("    this.over = 0; this.nm = new Euphoria(this);", "    this.brainN = 2; this.bk = world.humans.length & 1; this.over = 0; this.nm = new Euphoria(this);");
rep("load.t[i] += q; C.t[i] -= q; }", "load.t[i] += q; C.t[i] -= q; if (REC) { V0_[0] = V0_[1] = V0_[2] = 0; REC.recForce(load, V0_); REC.xf[REC.xn - 1].t[i] = q; } }");
rep("class Human {\n", "const BRAIN = { stand: 1, fall: 1, down: 1, getup: 1, kneel: 0, climb: 0, hang: 1, swim: 1 }, V0_ = [0, 0, 0]; // у яких станах думати рідше\nclass Human {\n");
};
