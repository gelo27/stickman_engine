// Перехожі за кермом, витягування, наїзди, ухиляння від транспорту — див. traffic.js, traffic2.js
import fs from 'node:fs';
let s = fs.readFileSync('index.html', 'utf8'); const rep = (a, b, m = 1) => { const n = s.split(a).length - 1; if (n !== m) throw new Error('traffic: ' + n + ' збігів: ' + a.slice(0, 90)); s = s.split(a).join(b); }; const T = f => fs.readFileSync('tests/patch/' + f, 'utf8');
{ const c = s.indexOf('\nclass Walker {'), i = s.indexOf('\nObject.assign(Walker.prototype, {', c); if (c < 0 || i < 0) throw new Error('traffic: місце'); s = s.slice(0, i + 1) + T('traffic.js') + s.slice(i + 1); }
rep("\n  alarms() {", "\n" + T('traffic2.js') + "  alarms() {");
// --- машина-привид і водій-запис
rep("    if (b.asleep && !on && this.lift <= 0) { this.v = this.skid = 0;", "    if (this.gh) { this.ghost(dt); return; }\n    if (b.asleep && !on && this.lift <= 0) { this.v = this.skid = 0;");
rep("this.X = [1, 0, 0]; this.Y = [0, 1, 0];", "this.gh = false; this.ge = this.ii0 = null; this.idle = 0; this.X = [1, 0, 0]; this.Y = [0, 1, 0];");
rep("    const k = this.kin, l = hyp(this.want[0], this.want[1]), mx = CLIP.rv * 1.08,", "    if (this.kin.v) { this.rideStep(dt, w); return; }\n    const k = this.kin, l = hyp(this.want[0], this.want[1]), mx = CLIP.rv * 1.08,");
rep("const k = this.kin, n = !k.shown; kinPose(k, this.com[0], this.com[2], this.yaw, k.ph, _pa);", "const k = this.kin, n = !k.shown; if (k.v) this.ridePose(_pa); else kinPose(k, this.com[0], this.com[2], this.yaw, k.ph, _pa);");
rep("if (this.kin && !this.kin.shown) { kinPose(this.kin, this.com[0], this.com[2], this.yaw, this.kin.ph, _pa);", "if (this.kin && !this.kin.shown) { if (this.kin.v) this.ridePose(_pa); else kinPose(this.kin, this.com[0], this.com[2], this.yaw, this.kin.ph, _pa);");
rep("\n  toBody() {", "\n  toBody() { if (this.kin.v) { this.rideBody(); return; }");
rep("if (!h.may && !h.nap) must++;", "if (!h.may && !h.nap && !(h.kin && h.rd !== null)) must++;");
rep("      let near = h.may && h.shown && room > 0", "      if (h.rd !== null) { h.brainN = 2; if (h.npc.rideLod(this)) ch = true; continue; }\n      let near = h.may && h.shown && room > 0");
rep("const h = F[i], c = h.com, k = h.kin; let go =", "const h = F[i], c = h.com, k = h.kin; if (h.rd !== null) { this.alarmV(h); continue; } let go =");
rep("const c = h.com, k = h.kin; let on = false; for (const g of w.humans)", "const c = h.com, k = h.kin; let on = false; if (k.v) continue; for (const g of w.humans)");
// --- розум
rep("    if (h.state === 'swim') { let b = null, d = 1e9;", "    if (h.rd !== null) { this.wheel(dt, player, sim); return; }\n    if (h.state === 'swim') { let b = null, d = 1e9;");
rep("if (this.dodge(truck)) return;\n", "if (this.dodge(truck) || sim && this.dodgeV(sim)) return; if (h.brd !== null) { if (this.fear > 0 || m === 'hands' || m === 'cower') h.unboard(); else return; }\n");
rep("this[m](dt, player, sim); return; } this.stroll(dt, player, sim);", "this[m](dt, player, sim); return; } if (this.own !== null && this.backTo(dt)) return; this.stroll(dt, player, sim);");
rep("  fight(dt, me, sim) {\n", "  fight(dt, me, sim) {\n    if (this.foe.rd !== null) { this.foeRides(dt, this.foe); return; }\n");
rep("  constructor(h) {\n    const i = Math.max(1, h.id | 0);", "  constructor(h) {\n    this.own = this.drv = null; this.noV = 0; const i = Math.max(1, h.id | 0);");
// --- світ
rep("if (k % 30 === 0 && !this.stage && TUNE.life) this.gangs();", "if (k % 30 === 0 && !this.stage && TUNE.life) this.gangs(); if (k % 60 === 0 && !this.test && !this.stage && (this.view || this.traf)) this.traffic(60 * DT);");
rep("(B.moving && A.human) ? 14000 : 1e9);", "(B.moving && A.human) ? 14000 : (A.veh !== null && B.human) || (B.veh !== null && A.human) ? VCAP : 1e9);");
rep("if (a > 0 && a < 9 && l < 1.5) gap = Math.min(gap, a - 3.2); }", "if (a > 0 && a < 9 && l < 1.5) gap = Math.min(gap, a - 3.2); } for (const v of this.w.vehs) { const p = v.b.p, dx = p[0] - this.x, dz = p[2] - this.z, a = dx * fx + dz * fz, l = Math.abs(dx * fz - dz * fx), q = v.T.two ? 0.4 : 1.6; if (a > 0 && a < 9 + q && l < 1.2 + q) gap = Math.min(gap, a - 2.7 - q); }");
rep("if (v > HP.truck) { const m = c.A.tag === 'truck'", "if (v > 1.8 && (c.A.veh !== null || c.B.veh !== null)) this.runOver(c, v); if (v > HP.truck) { const m = c.A.tag === 'truck'");
rep("  on_reset() { this.stopTest(); resetLevel();", "  on_reset() { this.stopTest(); resetLevel(); for (const v of this.vehs) v.reset(); this.trOn = false;");
fs.writeFileSync('index.html', s); console.log('ok traffic');
