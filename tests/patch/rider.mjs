// Гравець б'є лежачого верхи — решта не стоїть і не дивиться: б'є його ногою — див. rider.js
import fs from 'node:fs';
let s = fs.readFileSync('index.html', 'utf8'); const rep = (a, b) => { const n = s.split(a).length - 1; if (n !== 1) throw new Error('rider: ' + n + ' збігів: ' + a.slice(0, 90)); s = s.replace(a, () => b); };
{ const i = s.indexOf("//  СТИЛІ: боксер"), k = s.lastIndexOf('// ====', i); if (i < 0) throw new Error('rider: місце'); s = s.slice(0, k) + fs.readFileSync('tests/patch/rider.js', 'utf8') + s.slice(k); }
rep("l = hyp(dx, dz) || 1, dn = f.state !== 'stand', nx = dx / l, nz = dz / l; h.look = f.b[HEAD].p; this.t -= dt;", "l = hyp(dx, dz) || 1, up_ = f.astride(), dn = f.state !== 'stand' && !up_, nx = dx / l, nz = dz / l; h.look = f.b[HEAD].p; this.t -= dt;");
rep("let sd = l < (S_ ? 2.2 : 1.6) ? this.side * 0.35 : 0;", "let sd = up_ ? l < 2.6 ? this.offSide(f, nx, nz) : 0 : l < (S_ ? 2.2 : 1.6) ? this.side * 0.35 : 0;");
rep("if (Math.random() < 0.08) h.shove(); else this.attack(f, l, T);", "if (up_) this.offKick(f, l); else if (Math.random() < 0.08) h.shove(); else this.attack(f, l, T);");
rep("const r = Math.random() * (S_ ? 0.88 : 1); if (r < 0.76)", "const r = Math.random() * (S_ ? 0.88 : 1); if (up_) this.offKick(f, l); else if (r < 0.76)");
rep(": K === 'knee' ? hy < 1.25 ? HEAD : ABD : q.back ? PELVIS : ABD;", ": K === 'knee' ? hy < 1.25 ? HEAD : ABD : t.astride() ? CHEST : q.back ? PELVIS : ABD;");
rep("k === HEAD, st = f.state === 'stand', leg = M.leg, slap = kind === 'slap',", "k === HEAD, st = f.state === 'stand', leg = M.leg, rd = f.astride(), slap = kind === 'slap',");
rep("f.react = Math.max(f.react || 0, 0.06);\n", "f.react = Math.max(f.react || 0, 0.06); if (rd) f.rideHit(this, n, J, q);\n");
// від удару хитається: доки не вмостився знову, коліна й корпус тримають слабше
rep("m.t += dt; this.passBy = f; this.passT = 9; K.hold = 99;", "m.t += dt; this.passBy = f; this.passT = 9; K.hold = 99; m.jl = Math.max(0, (m.jl || 0) - dt); m.hurt = Math.max(0, (m.hurt || 0) - dt / RID.back); const jl = 1 - 0.85 * smooth(0, RID.jolt, m.jl);");
rep("k = damp(hop ? 24 : 9, dt), sf = hop ? 0", "k = damp(hop ? 24 : 9, dt) * jl, sf = hop ? 0"); rep("e = damp(hop ? 22 : 13, dt), qy = qY(this.yaw).slice();", "e = damp(hop ? 22 : 13, dt) * jl, qy = qY(this.yaw).slice();");
rep("const m = this.mt_; if (!m || this.stun > 0) return false; if (!m.on ||", "const m = this.mt_; if (!m || this.stun > 0) return false; if (!m.on || m.jl > 0.1 ||");
// нахилився вдарити чи хитнувся від удару — ще не впав: верхи тримають коліна
rep("if (this.stun > 0 || this.upC[1] < 0.2 || P.p[1] - this.gy < 0.2 ||", "if (this.stun > 0 || this.upC[1] < (this.mt_ !== null ? RID.tip : 0.2) || P.p[1] - this.gy < 0.2 ||");
fs.writeFileSync('index.html', s); console.log('ok rider');
