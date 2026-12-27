// Власний кидок гри (гравіпушка, жбурляння людини руками) — не удар: датчики мають знати нову швидкість, інакше людина «гине» ще в мить поштовху
import fs from 'node:fs';
let s = fs.readFileSync('index.html', 'utf8'); const rep = (a, b) => { const n = s.split(a).length - 1; if (n !== 1) throw new Error('push: ' + n + ' збігів: ' + a.slice(0, 90)); s = s.replace(a, () => b); };
rep("  flingMan(q) {", `  launched() { // швидкість тілу щойно задала сама гра: удар рахується лише від справжнього зіткнення
    this.measure(); set3(this.pvel, this.vel); this.b.forEach((b, i) => set3(this.pv[i], b.v)); const n = this.nm; n.flu = 4; n.fv = Math.max(0, -this.vel[1]); if (n.cv) { n.cv[0] = this.vel[0]; n.cv[1] = this.vel[2]; }
  },
  flingMan(q) {`);
rep("b.w[2] *= 0.4; b.f.fill(0); }\n", "b.w[2] *= 0.4; b.f.fill(0); } h.launched();\n");
rep("q.w[2] *= 0.5; } if (h.state !== 'fall') h.go('fall', 'летить');", "q.w[2] *= 0.5; } h.launched(); if (h.state !== 'fall') h.go('fall', 'летить');");
// кинутий летить розслабленим і котиться: приземлення шкодить удвічі менше, ніж власне падіння
rep("this.fv = 0; this.cv = null; this.sl", "this.fv = this.flu = 0; this.cv = null; this.sl");
rep("  crash(dt) {", "  crash(dt) { if (this.flu > 0) this.flu -= dt;");
rep("if (TUNE.mortal && dv > 3.4) { this.nm.health -= (dv - 3.4) * 0.16;", "if (TUNE.mortal && dv > 3.4) { this.nm.health -= (dv - 3.4) * (this.nm.flu > 0 ? 0.07 : 0.16);");
rep("h.harm((this.fv - HP.fall) * HP.fallK, 'груди', 1.4)", "h.harm((this.fv - HP.fall) * HP.fallK * (this.flu > 0 ? 0.5 : 1), 'груди', 1.4)");
rep("h.harm((e - HP.wall + 1) * HP.wallK, 'груди', 1.4)", "h.harm((e - HP.wall + 1) * HP.wallK * (this.flu > 0 ? 0.6 : 1), 'груди', 1.4)");
fs.writeFileSync('index.html', s);
