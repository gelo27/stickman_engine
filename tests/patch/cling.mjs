// Падає — хапається за людину поруч: тримається чіпко, сусіда хитає, а часом обоє летять додолу
import fs from 'node:fs';
let s = fs.readFileSync('index.html', 'utf8'); const rep = (a, b) => { const n = s.split(a).length - 1; if (n !== 1) throw new Error('cling: ' + n + ' збігів: ' + a.slice(0, 90)); s = s.replace(a, () => b); };
rep("class Human {\n", `// R — до кого тягнеться; arm — куди дістає рука; hand — з якої відстані долоня вже хапає; f — як міцно тримає (за гравця слабше); life — скільки не відпускає; tug — наскільки це збиває сусіда
const CLING = { on: 1, R: 1.2, arm: 0.62, hand: 0.13, f: 640, fMe: 330, life: 0.9, more: 1.1, tug: 0.75 };
class Human {\n`);
rep("  findHold(sh, want, hand, auto) {\n", `  // за кого вхопитись: той, хто стоїть поруч і не позаду відносно того, куди несе; того, хто саме б'є чи штовхає, не хапають
  nearMate(vd, vl) {
    let best = null, bs = 9; for (const h of this.w.humans) { if (h === this || h.off || h.kin || h.state !== 'stand' || h.pu || h.shoveT > 0 || h.lug || h.lugP || h.nm.dead || h === this.lugP) continue; const x = h.com[0] - this.com[0], z = h.com[2] - this.com[2], l = hyp(x, z); if (l > CLING.R || Math.abs(h.gy - this.gy) > 0.6) continue; const c = vl > 0.5 ? (x * vd[0] + z * vd[2]) / (vl * Math.max(l, 0.05)) : 0.3; if (c < -0.4) continue; const e = l - 0.35 * c; if (e < bs) { bs = e; best = h; } } return best;
  }
  mateHold(h, sh, hp) { // найближче до долоні місце на руках чи тулубі сусіда, куди рука справді дістає
    let b = null, bd = 9; for (const i of HOLDS) { const s = h.b[i].shapes[0], u = sub(s.b, s.a), t = clamp(dot(sub(hp, s.a), u) / dot(u, u), 0.05, 0.95), c = mad(s.a, u, t), d = sub(hp, c), l = len(d); if (l < 1e-3) continue; const p = mad(c, d, s.r / l), r = len(sub(p, sh)); if (r > CLING.arm) continue; const e = Math.max(0, l - s.r) + 0.8 * Math.max(0, 0.22 - r); if (e < bd) { bd = e; b = b || { p: Z3(), body: null }; set3(b.p, p); b.body = h.b[i]; } } return b;
  }
  findHold(sh, want, hand, auto) {\n`);
rep("    for (let i = 0; i < 2; i++) {\n      this.auto[i] = Math.max(0, this.auto[i] - dt); if (this.armOff[i] > 0.1) { this.drop(i); continue; }", `    const mate = CLING.on && !this.grab && this.stun <= 0 && !(this.ko > 0) && !this.nm.dead && !this.nm.zap && !this.pu && (this.state === 'stand' ? lost && this.unstable > 0.55 && vl > 0.7 : this.state === 'fall' && this.st < 0.7 && this.grounded < 0.05) ? this.nearMate(vd, vl) : null;
    for (let i = 0; i < 2; i++) {\n      this.auto[i] = Math.max(0, this.auto[i] - dt); if (this.armOff[i] > 0.1) { this.drop(i); continue; }`);
rep("const t = this.findHold(sh, add(add(sh, mul(dirG, 0.42)), mul(lfC, s * 0.08)), hp, !this.grab); if (!t) continue;", "let t = mate && this.auto[i] <= 0 ? this.mateHold(mate, sh, hp) : null; const cl = t !== null; if (!cl) t = this.findHold(sh, add(add(sh, mul(dirG, 0.42)), mul(lfC, s * 0.08)), hp, !this.grab); if (!t) { if (mate) { const m = mate.b[CHEST].p; this.armTo(i, mad(sh, norm(sub(m, sh)), 0.55), 0.9, 1.4); used[i] = 1; } continue; }");
rep("if (used[i] || (this.gun && i) || (!this.grab && !(wantAuto && this.auto[i] <= 0))) continue; if (this.gt", "if (used[i] || (this.gun && i) || (!this.grab && !((wantAuto || mate) && this.auto[i] <= 0))) continue; if (this.gt");
rep("this.armTo(i, t.p, 1, 1.5); used[i] = 1; if (len(sub(t.p, hp)) < 0.12) {", "this.armTo(i, t.p, 1, cl ? 2.4 : 1.5); used[i] = 1; if (len(sub(t.p, hp)) < (cl ? CLING.hand : 0.12)) {");
rep("fmax: this.grab ? 900 : t.body.human ? 420 : 520 }); j.auto = !this.grab; j.life = 0.5 + Math.random() * 0.9;", "fmax: this.grab ? 900 : cl ? (mate.player ? CLING.fMe : CLING.f) : t.body.human ? 420 : 520 }); j.auto = !this.grab; j.life = cl ? CLING.life + Math.random() * CLING.more : 0.5 + Math.random() * 0.9; j.cl = cl; if (cl) { this.sub = 'хапається за людину'; mate.clung(this); }");
// падаючи, відпускає лише коли вже лежить; другий, якого тягнуть, хитається по-справжньому
rep("  drop(i) { if (this.hold[i]) {", `  clung(by) { const v = sub(by.vel, this.vel), l = hyp(v[0], v[2]), k = CLING.tug * (this.player ? 0.4 : 1); this.calm = Math.max(0.2, this.calm - 0.35 * k); this.nm.look = { b: by.b[HEAD], l: Z3(), far: by.b[HEAD].p.slice() }; this.nm.lookT = 0; if (l > 0.6 && !this.player) this.nm.pushed(v[0] * k, v[2] * k, l * k); if (this.nap) this.rouse(); }
  drop(i) { if (this.hold[i]) {`);
fs.writeFileSync('index.html', s);
