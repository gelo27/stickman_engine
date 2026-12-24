// Оптимізація рушія: присипляння людей, менше підкроків у спокої, сітка статики для пошуку землі
export default rep => {
rep("const h = dt / sub, B = this.bodies, J = this.joints; this.h = h; this.time += dt;", `const h = dt / sub, B = this.bodies, J = this.joints, hr = h / this.h; this.time += dt;
    if (Math.abs(hr - 1) > 1e-6) { // інший крок: накопичені імпульси «теплого старту» масштабуються, щоб перемикання не смикало
      const k = Math.min(hr, 4); for (const j of J) { for (let i = 0; i < 3; i++) { j.pi[i] *= k; j.mi[i] *= k; j.rows[i].acc *= k; } } for (const c of this.cache.values()) { c.in *= k; c.iu *= k; c.it *= k; }
    } this.h = h;`);
// підкроки: спокійній ході вистачає двох, бійці, падінню й лазінню — чотири
rep("  step(dt, sub = 4) {", `  autoSub() {
    let calm = true; for (const h of this.humans) if (h.state !== 'stand' || h.calm < 0.75 || h.nm.stag || h.nm.zap || h.nm.fire || h.holding || h.carry || h.towing || h.saving || h.unstable > 0.6 || h.airT > 0.05) { calm = false; break; }
    if (calm) for (const b of this.props) if (b.im && !b.asleep && b.im < 1 && len(b.v) > 2.5 && this.humans.some(h => hyp(b.p[0] - h.com[0], b.p[2] - h.com[2]) < 6)) { calm = false; break; }
    this.quietT = calm ? (this.quietT || 0) + 1 : 0; return this.quietT > 30 ? 2 : this.tight ? 3 : 4; // розв'язувач у WASM дешевий: 3 коштує майже як 2, а суглоби й рівновага кращі
  }
  step(dt, sub = 4) {`);
rep("    for (const s of this.statics) test(s);\n    for (const b of this.props) for (const s of b.shapes) test(s);", `    if (this.gridN !== this.statics.length) { // клітинки 4×4 м: під ногами шукаємо лише серед найближчих боксів
      this.gridN = this.statics.length; const G = this.grid = new Map(); this.gridBig = []; for (const s of this.statics) { const a = Math.floor(s.lo[0] / 4), b = Math.floor(s.hi[0] / 4), c = Math.floor(s.lo[2] / 4), e = Math.floor(s.hi[2] / 4); if ((b - a + 1) * (e - c + 1) > 60) { this.gridBig.push(s); continue; } for (let i = a; i <= b; i++) for (let k = c; k <= e; k++) { const q = i * 4096 + k, L = G.get(q); L ? L.push(s) : G.set(q, [s]); } }
    }
    for (const s of this.gridBig) test(s); const cell = this.grid.get(Math.floor(x / 4) * 4096 + Math.floor(z / 4)); if (cell) for (const s of cell) test(s);
    for (const b of this.props) for (const s of b.shapes) test(s);`);
// заморожена людина не рахується взагалі: ні мозок, ні тіла
rep("  update(dt) {\n    this.ez =", "  sleep(v) { for (const b of this.b) { b.asleep = v; b.still = 0; } }\n  update(dt) {\n    this.ez =");
};
