// Дії: вставляє acts.js і під'єднує стан 'swim', вантаж у балансі, руки під завданням
import fs from 'node:fs';
export default function (rep, cut) {
  const src = fs.readFileSync(new URL('./acts.js', import.meta.url), 'utf8').replace(/\r\n/g, '\n');
  cut("// вода біля причалу: виштовхування й опір\n", "function waterProps(", ''); rep("clamp((WATER + 0.15 - b.p[1]) / 0.4, 0, 1)", "clamp((waterAt(b.p[0], b.p[2]) + 0.15 - b.p[1]) / 0.4, 0, 1)");
  rep("// Вибух: імпульс слабшає з відстанню", src + "\n// Вибух: імпульс слабшає з відстанню");
  rep("if (this.nm.want) this.want = this.nm.want;", "this.assist(dt); if (this.nm.want && !this.towing) this.want = this.nm.want; this.trySwim(dt);");
  rep("      case 'hang': this.hanging(dt); break;\n", "      case 'hang': this.hanging(dt); break;\n      case 'swim': this.swimming(dt); break;\n");
  rep("    if (this.state === 'climb' || this.state === 'hang') return;\n", "    if (this.state === 'climb' || this.state === 'hang' || this.state === 'swim') return;\n");
  rep("lfC = qrot(C.q, V(1, 0, 0)); let used = [0, 0], any = false;", "lfC = qrot(C.q, V(1, 0, 0)); let used = [0, 0], any = false; if (this.state !== 'stand') this.pu = null;");
  rep("    // 1) хапання: за командою або саме, коли втрачає рівновагу\n", "    this.armActs(dt, used, C, fwC, lfC);\n    // 1) хапання: за командою або саме, коли втрачає рівновагу\n");
  rep("      if (!this.grab && !(wantAuto && this.auto[i] <= 0)) continue;\n", "      if (used[i] || (this.gun && i) || (!this.grab && !(wantAuto && this.auto[i] <= 0))) continue; if (this.gt && !(this.pick && this.pick.tag === 'crate')) dirG = norm(sub(this.gt, sh)).slice();\n");
  rep("vl = len(vd), dirG = vl", "vl = len(vd); let dirG = vl");
  rep("if (this.threatW > 0.02 && this.state", "if (this.threatW > 0.02 && !this.carry && this.state");
  rep("this.arc - this.nm.dip -", "this.arc - this.nm.dip - (this.xd || 0) -"); rep("xe : 0) + this.nm.pit, rTw = X ? X.tw * xe : 0,", "xe : 0) + this.nm.pit + (this.xp || 0), rTw = (X ? X.tw * xe : 0) + (this.xw || 0),"); rep("+ this.nm.roll - 0.10", "+ this.nm.roll + (this.xr || 0) - 0.10");
  rep("this.supSolve(V(gx * m, gyf * m, gz * m), Td, this.bud0, GAIN.wa);", "if (this.hasLoad) { const L = this.Le, T = this.Lt; this.supSolve(V(gx * m - L[0], Math.max(0, gyf * m - L[1]), gz * m - L[2]), V(Td[0] - T[0], Td[1] - T[1], Td[2] - T[2]), this.bud0, GAIN.wa); } else this.supSolve(V(gx * m, gyf * m, gz * m), Td, this.bud0, GAIN.wa);");
  rep("gx = (mx - this.com[0]) * 26 - v[0] * 9; gz = (mz - this.com[2]) * 26 - v[2] * 9;", "gx = (mx - this.com[0] - (this.hasLoad ? this.Ls[0] : 0)) * 26 - v[0] * 9; gz = (mz - this.com[2] - (this.hasLoad ? this.Ls[1] : 0)) * 26 - v[2] * 9;");
  rep("I[1] = this.gy;\n", "I[1] = this.gy; if (this.hasLoad) { I[0] += this.Ls[0]; I[2] += this.Ls[1]; }\n");
  rep("  shove() { if (this.state === 'stand' && this.shoveT <= 0)", "  shove() { if (this.carry && this.state === 'stand') { const b = this.carry; this.release(); this.noGrab = 0.7; const J = Math.min(b.m * 5, 95), d = add(mul(this.fwd, J), V(0, J * 0.45, 0)).slice(); b.impulse(d); this.b[CHEST].impulse(mul(d, -0.6)); return; } if (this.state === 'stand' && this.shoveT <= 0)");
  rep("  teleport(x, y, z, yaw) {\n", "  teleport(x, y, z, yaw) {\n    this.xp = this.xd = this.xw = this.xr = 0; this.saving = this.pu = this.carry = null; this.liftY = this.towT = this.wet = this.wetN = this.helpless = this.noGrab = this.roofS = 0; this.roof = 9; for (const a of [this.Le, this.Lt, this.leN, this.ltN, this.Ls]) a && a.fill(0);\n");
  rep("a > (mode === 'walk' ? 0.42 : 0.6)", "a > (mode === 'walk' ? 0.42 : mode === 'swim' ? 0.95 : 0.6)"); rep("else { if (mode === 'walk') continue; let m = 9;", "else { if (mode === 'walk' || mode === 'swim') continue; let m = 9;"); rep("if (mode === 'walk') continue; if (mode === 'jump' ?", "if (mode === 'walk' || mode === 'swim') continue; if (mode === 'jump' ?");
  rep("    const h = this.h; this.t -= dt; this.fear", "    const h = this.h; if (h.agent) return; h.helper = this.fear <= 0 && !!h.opt.kind; if (h.state === 'swim') { let b = null, d = 1e9; for (const e of LEVEL.exits || []) { const q = hyp(e[0] - h.com[0], e[1] - h.com[2]); if (q < d) { d = q; b = e; } } h.want = b ? [(b[0] - h.com[0]) / d * 1.2, (b[1] - h.com[2]) / d * 1.2] : [0, 1]; return; } if (h.state === 'hang') { h.want = [0, 1.2]; return; } this.t -= dt; this.fear");
  rep("    let best = null, bt = 0.75 * TUNE.reflex;", "    if (this.carry) { this.threat = null; this.threatW = 0; return; } let best = null, bt = 0.75 * TUNE.reflex;");
  // пікап може їхати з заданою швидкістю
  rep("let tx, tz, want = 5.5;", "let tx, tz, want = this.cap ?? 5.5;");
  rep("this.calm = Math.max(this.calm, 0.7); this.tired = 0;", "this.calm = Math.max(this.calm, 0.7); this.edge = this.ovh = 0; this.tired = 0;");
  rep("if (!st || u >= 1 || s.v < 0.35) this.stag = null;", "if (!st || u >= 1 || s.v < 0.35 || (s.t > 1.2 && hyp(h.vel[0], h.vel[2]) < 0.25) || s.t > 4) this.stag = null;"); // уперся в стіну: хитання скінчилось
  rep("!this.dead && dv > 1.15 && !this.kp) this.stagger(", "!this.dead && dv > 1.15 && hyp(dx, dz) > 0.4 * dv && !this.kp) this.stagger("); // приземлення згори — не поштовх
// ---- сидить ногами над обривом: вставати туди нікуди, тож перекотитись на живіт і встати від краю
rep("if (this.rollOver) this.prone = true;", "if (!this.prone && !rolled && l > 0.12 && up < 0.75) { const D = this.w.groundAt(P.p[0] - ax[0] / l * 0.5, P.p[2] - ax[2] / l * 0.5, P.p[1] + 0.1, GRD).y; if (D < gy - 0.3) this.rollOver = true; } if (this.rollOver) this.prone = true;");
rep("if (((this.tries || 0) >= 4 ||", "if (((this.tries || 0) >= 2 ||");
rep("* 9, 0, 5 + 1.5 * lv) * e;", "* 9, 0, 7.5 + 1.5 * lv) * e;");
rep("> 0.45 ? 5 : 2) * e * this.mass / 3", "> 0.45 ? 5 : 4) * e * this.mass / 3");
rep("if (K.t > 1.5) { N.crawl = null; this.tries = 2;", "if (K.t > 1.5) { N.crawl = null; this.tries = 1;");
// ---- уже лежить і нікуди не летить: відпустити опору й вставати
rep("    this.slow = (sp < (this.roll > 0.4 ? 0.35 : 0.7) && this.grounded > 0.05)", "    this.lieH = this.holding && this.grounded > 0.05 && sp < 0.7 && this.com[1] - gy < 0.45 ? (this.lieH || 0) + dt : 0; if (this.lieH > 1.2) { this.lieH = 0; this.release(); this.noGrab = 2.5; }\n    this.slow = (sp < (this.roll > 0.4 ? 0.35 : 0.7) && this.grounded > 0.05)");
}
