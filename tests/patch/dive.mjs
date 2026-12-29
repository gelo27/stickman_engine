// Стрибок убік від пікапа чи гранати. Рух — dive.js; коли саме, вирішує мозок перехожого
import fs from 'node:fs';
let s = fs.readFileSync('index.html', 'utf8'); const rep = (a, b) => { const n = s.split(a).length - 1; if (n !== 1) throw new Error('dive: ' + n + ' збігів: ' + a.slice(0, 90)); s = s.replace(a, () => b); };
rep("// ---- поведінка статистів: боєць, стрілець", fs.readFileSync(new URL('./dive.js', import.meta.url), 'utf8') + "// ---- поведінка статистів: боєць, стрілець");
rep("this.pp = null; this.ppT = 0;", "this.dv = null; this.pp = null; this.ppT = 0;");
rep("  fall(dt) {\n", "  fall(dt) {\n    if (this.dv !== null && this.dv.go) { this.diving(dt); if (this.dv !== null) return; }\n");
rep("  down(dt) {\n", "  down(dt) {\n    if (this.dv !== null && this.diveDown(dt)) return;\n");
rep("      case 'stand': if (this.tryGrip(dt))", "      case 'stand': if (this.dv !== null) { if (this.dv.go) this.dv = null; else { this.diveStep(dt); if (this.state === 'fall') { this.fall(dt); break; } } } if (this.tryGrip(dt))");
// ---- пікап: поки є час — відбігає; якщо не встигає — кидається вбік
{ const a = s.indexOf("  dodge(T) { const h = this.h"), b = s.indexOf("  stroll(dt, me, sim) {", a); if (a < 0 || b < 0) throw new Error('dive: dodge'); s = s.slice(0, a) + `  dodge(T) { // з-під коліс — убік: устигає відбігти — біжить, а ні — стрибає в останню мить
    const h = this.h, c = h.com, x = c[0] - T.x, z = c[2] - T.z, d = hyp(x, z), sn = Math.sin(T.yaw), cs = Math.cos(T.yaw), f = x * sn + z * cs; if (d > 9 || f <= 0 || T.speed <= 2) return false; const l = x * cs - z * sn, s = Math.sign(l) || 1; if (Math.abs(l) > 2.6) return false; const tt = (f - DIVE.nose) / T.speed, vl = (h.vel[0] * cs - h.vel[2] * sn) * s, go = DIVE.wide - Math.abs(l); /* стільки ще лишилось до безпечного місця */
    if (T.speed > 3 && tt > 0.05 && tt < DIVE.late && go > 0 && go / Math.max(0.3, vl + 0.9) > tt - 0.1 && (h.sees([T.x, 1, T.z], -0.5) || tt < 0.4)) { let k = s; const o = V(c[0], h.gy + 0.5, c[2]).slice(), w = h.w, free = q => { const r = w.ray(o, [cs * q, 0, -sn * q], 2.4, { skip: h, skipB: T.b }); return r ? r.t : 2.4; }; if (free(k) < 1.3 && Math.abs(l) < 0.6 && free(-k) > 1.6) k = -k; if (h.kin && w.sim) w.sim.free(h); if (free(k) > 0.9 && h.dive(cs * k + sn * 0.15, -sn * k + cs * 0.15)) return true; }
    if (d > 7) return false; this.steer(cs * s, -sn * s, 3.8, null); return true; }
` + s.slice(b); }
// ---- граната під ногами за мить до вибуху — стрибає геть і закриває голову
rep("    if (d > LIFE.safe) { h.want[0] = h.want[1] = 0; h.face =", "    { const b = this.nd; if (b && this.from === b.p && b.kind === 1 && !b.own && b.fuse < DIVE.fuse && b.fuse > 0.18 && d < DIVE.nade && this.dvN !== b) { this.dvN = b; if (h.kin && h.w.sim) h.w.sim.free(h); const u = this.dir && this.dir[0] * (c[0] - p[0]) + this.dir[1] * (c[2] - p[2]) > 0.2 * d ? this.dir : [(c[0] - p[0]) / (d || 1), (c[2] - p[2]) / (d || 1)], r = h.w.ray([c[0], h.gy + 0.5, c[2]], [u[0], 0, u[1]], 1.6, { skip: h }); if ((!r || r.t > 1) && h.dive(u[0], u[1], b.fuse + DIVE.cover)) return; } }\n    if (d > LIFE.safe) { h.want[0] = h.want[1] = 0; h.face =");
rep("this.skipN = null; this.noT = 0;", "this.skipN = this.dvN = null; this.noT = 0;");
// падає навмисно: приземлення на руки не приголомшує, як удар зненацька
rep("? 0.9 : 0.24); const E = this.ez || 0;", "? 0.9 : 0.24); const E = this.dv !== null && this.dv.go ? Math.max(0.8, this.ez || 0) : this.ez || 0;");
// залеглому, що закрив голову, дістається менше осколків
rep("h.harm(f * 1.4, 'груди', 1.2);", "h.harm(f * (h.dv !== null && h.com[1] - h.gy < 0.6 ? 0.8 : 1.4), 'груди', 1.2);");
fs.writeFileSync('index.html', s);
