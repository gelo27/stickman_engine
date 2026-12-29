// Сон лежачих: непритомний чи мертвий, що завмер, не рахується — ні мозок, ні суглоби, ні контакти з підлогою. Для решти він твердий і нерухомий.
// Будить будь-що, що могло б його зрушити: удар, постріл, вибух, захват, дотик рухомого тіла, зсув того, на чому він лежить, вогонь, струм, кінець непритомності.
import fs from 'node:fs';
let s = fs.readFileSync('index.html', 'utf8'); const rep = (a, b, k = 1) => { const n = s.split(a).length - 1; if (n !== k) throw new Error('nap: ' + n + ' збігів: ' + a.slice(0, 90)); s = s.split(a).join(b); };
// ---- тіло
rep("  wake() { this.asleep = false; this.still = 0; }", "  wake() { const h = this.human; if (h !== null && h.nap) h.rouse(); this.asleep = false; this.still = 0; }");
// ---- людина
rep("  sleep(v) { for (const b of this.b) { b.asleep = v; b.still = 0; } }", `  sleep(v) { if (this.nap) this.rouse(); for (const b of this.b) { b.asleep = v; b.still = 0; } }
  rouse() { if (!this.nap) return; this.nap = 0; this.napQ = 0; this.napA = 0; for (const b of this.b) { b.asleep = false; b.still = 0; b.touch = 0; b.updJ(); } this.w.woke.push(this); }
  napOk() { // чи можна не рахувати його взагалі
    const n = this.nm; return this.state === 'down' && (this.ko > NAP.ko || n.dead) && !this.player && !this.held && !this.lugBy && !this.lug && !this.off && !this.kin && !this.holding && !this.carry && !this.towing && !this.saving && !n.fire && !n.zap && !n.bul.length && !n.pulses.length && (n.dead || !n.busy) && waterAt(this.com[0], this.com[2]) < this.com[1] - 0.45;
  }
  napWatch(dt) { // чи справді завмер: жодна частина тіла не зсунулась на 6 мм довше ніж NAP.t
    if ((this.napA += dt) < 0.06) return; const d = this.napA; this.napA = 0; const P = this.napP, B = this.b; let mv = 0; for (let i = 0, o = 0; i < NB; i++, o += 7) { const b = B[i], p = b.p, q = b.q, v = b.v, w = b.w; mv = Math.max(mv, hyp(p[0] - P[o], p[1] - P[o + 1], p[2] - P[o + 2]) + 0.4 * (1 - Math.abs(q[0] * P[o + 3] + q[1] * P[o + 4] + q[2] * P[o + 5] + q[3] * P[o + 6])), (len(v) + len(w) * 0.1 - 0.12) * 0.1); }
    if (mv > 0.006) { this.napQ = 0; for (let i = 0, o = 0; i < NB; i++, o += 7) { const p = B[i].p, q = B[i].q; P[o] = p[0]; P[o + 1] = p[1]; P[o + 2] = p[2]; P[o + 3] = q[0]; P[o + 4] = q[1]; P[o + 5] = q[2]; P[o + 6] = q[3]; } return; }
    if ((this.napQ += d) < NAP.t) return; this.napQ = 0; const w = this.w, L = this.napS; L.length = 0; let on = 0;
    for (const j of w.joints) if (j.on && (j.A.human === this) !== (j.B.human === this) && j.A.im && j.B.im) return; // хтось тримає
    for (const c of w.cache.values()) { const a = c.A.human === this, b = c.B.human === this; if (a === b) continue; const o = a ? c.B : c.A; if (o.post) return; if (c.max > 0) on++; if (!o.im && !o.moving) continue; if (!L.some(q => q.b === o)) L.push({ b: o, x: o.p[0], y: o.p[1], z: o.p[2] }); }
    if (!on) return; this.nap = 1; for (const b of B) { b.asleep = true; b.touch = 0; b.load = 0; b.v.fill(0); b.w.fill(0); b.f.fill(0); b.t.fill(0); b.J.fill(0); } this.vel.fill(0); this.pvel.fill(0); for (const v of this.pv) v.fill(0); this.xn = 0; if (this.of) this.of.fill(0);
  }
  napStep(dt) { // лише годинники; true — спить далі
    this.t += dt; this.st += dt; if (this.ko > 0) this.ko -= dt; this.dz = Math.max(0, (this.dz || 0) - 0.06 * dt); this.pain = Math.max(0, this.pain - dt * 0.11 * TUNE.recover); this.woundT = Math.max(0, this.woundT - dt); if (this.nm.dead) this.nm.deadT += dt;
    let ok = this.napOk(); for (const q of this.napS) { const p = q.b.p, x = p[0] - q.x, y = p[1] - q.y, z = p[2] - q.z; if (x * x + y * y + z * z > 1.5e-4) ok = false; } if (!ok) this.rouse(); return ok;
  }`);
rep("  update(dt) {\n    this.t += dt; this.st += dt; this.bdt = (this.bdt || 0) + dt;", "  update(dt) {\n    if (this.nap) { if (this.napStep(dt)) return; } else if (this.state === 'down' && this.napOk()) { this.napWatch(dt); if (this.nap) return; } else this.napQ = 0;\n    this.t += dt; this.st += dt; this.bdt = (this.bdt || 0) + dt;");
rep("  go(s, sub = '') { this.state = s;", "  go(s, sub = '') { if (this.nap) this.rouse(); this.state = s;");
rep("  teleport(x, y, z, yaw) {\n", "  teleport(x, y, z, yaw) {\n    if (this.nap) this.rouse();\n");
rep("class World {\n", "const NAP = { t: 0.6, ko: 0.35 };\nclass World {\n  woke = [];\n");
rep("PARTS.forEach((P, i) => { const b = new Body", "this.nap = 0; this.napQ = this.napA = 0.1; this.napQ = this.napA = 0; this.tz = -0.5; this.tz = -1; this.napP = new Float64Array(NB * 7); this.napS = []; PARTS.forEach((P, i) => { const b = new Body");
rep("  down(dt) {\n", "  down(dt) {\n    if (this.ko > NAP.ko || this.nm.dead) { if (this.tz < 0) this.tz = this.t; } else this.tz = -1;\n"); rep("const n = this.noise, T = this.t, a = Math.sin(T * 1.9 + n), b = Math.sin(T * 1.3 + n * 2), tone", "const n = this.noise, T = this.tz < 0 ? this.t : this.tz, a = Math.sin(T * 1.9 + n), b = Math.sin(T * 1.3 + n * 2), tone"); // непритомний не ворушиться
rep("if (this.hung > 0.45 && this.stun <= 0", "if (this.hung > 0.45 && (this.ko > NAP.ko || this.nm.dead)) { this.hung = 0; this.go('down', 'лежить'); return; } if (this.hung > 0.45 && this.stun <= 0"); // обм'як на комусь чи на краю: теж лежить
rep("    for (const i of [0, 1, 2]) this.b[i].gdrag = 0.5;\n    this.flush(dt, tone); const wantUp", "    if (this.tz >= 0 && this.st > 0.3) { const e = smooth(0.45, 0.1, len(this.vel)), q = 0.5 + 5 * e; const r = 0.15 + 5 * e * smooth(0.3, 1.2, this.st); for (const b of this.b) { b.gdrag = q; b.angDamp = r; } } else for (const i of [0, 1, 2]) this.b[i].gdrag = 0.5;\n    this.flush(dt, tone); const wantUp"); // майже завмер: одяг і земля гасять рештки руху
rep("    for (const b of this.b) b.gdrag = 0;\n", "    for (const b of this.b) { b.gdrag = 0; b.angDamp = 0.15; } if (this.ko > 0 && this.holding) this.release();\n");
rep(", tone = this.stun > 0 ? 0.03", ", tone = this.tz >= 0 ? 0.03 * (1 - 0.8 * smooth(0.3, 1.5, this.st)) : this.stun > 0 ? 0.03") ;
// ---- світ: той, хто спить, для сусідів — нерухома опора
rep("    let k = A.im + B.im; const a = A.J, b = B.J;", "    let k = (A.asleep && A.human !== null ? 0 : A.im) + (B.asleep && B.human !== null ? 0 : B.im); const a = A.J, b = B.J;");
rep("F[o + 12] = b.im; F[o + 13]", "F[o + 12] = b.asleep && b.human !== null ? 0 : b.im; F[o + 13]");
rep("    if (A.im) { A.v[0] -= x * A.im;", "    if (A.im && !(A.asleep && A.human !== null)) { A.v[0] -= x * A.im;"); rep("    if (B.im) { B.v[0] += x * B.im;", "    if (B.im && !(B.asleep && B.human !== null)) { B.v[0] += x * B.im;");
rep("const b = wB[i]; if (!b.im && !b.moving) continue; const p = b.p,", "const b = wB[i]; if ((!b.im && !b.moving) || (b.asleep && b.human !== null)) continue; const p = b.p,");
rep("  collide(dt) {\n    this.nc = 0;\n", "  stir(b) { return len(b.v) + len(b.w) * 0.3 > 0.12; } // чи досить рухоме, щоб розбудити\n  collide(dt) {\n    this.nc = 0; this.woke.length = 0;\n");
{ const a = "    for (let q = 0; q < BD.length; q++) { const b = BD[q], S = b.shapes;\n      if (!b.im || b.asleep) continue;", i = s.indexOf(a), e = "if (s.soft && !s.softHit) s.soft = false; }\n    }\n", j = s.indexOf(e, i); if (i < 0 || j < 0 || s.indexOf(a, i + 9) > 0) throw new Error('nap: статика');
  const body = s.slice(i + a.length, j + e.length - "    }\n".length); if (body.split('continue;').length - 1 !== 2) throw new Error('nap: continue ' + (body.split('continue;').length - 1)); s = s.slice(0, i) + "    for (let q = 0; q < BD.length; q++) { const b = BD[q]; if (b.im && !b.asleep) this.onStatic(b, dt); }\n" + s.slice(j + e.length);
  rep("  stir(b) {", "  onStatic(b, dt) { const S = b.shapes;\n     " + body.replace("S[k].soft = true; continue; }", "S[k].soft = true; return; }") + "  }\n  stir(b) {"); }
rep("const p = P[q], PS = p.shapes; if (p.tag === 'rope'", "const p = P[q], PS = p.shapes; if (h.nap && (p.asleep || (!p.im && !p.moving))) continue; if (p.tag === 'rope'");
rep("if (p.asleep && this.nc > n0) p.wake(); }", "if (this.nc > n0) { if (p.asleep) p.wake(); if (h.nap && this.stir(p)) h.rouse(); } }");
rep("if (!S[k].foot) this.pair(s, S[k], 0.02); } }", "if (!S[k].foot) this.pair(s, S[k], 0.02); if (h.nap && this.nc > n1 && this.stir(p)) h.rouse(); } }"); rep("for (let q = 0; q < this.posts.length; q++) { const p = this.posts[q],", "for (let q = 0, n1 = this.nc; q < this.posts.length; q++, n1 = this.nc) { const p = this.posts[q],");
rep("        const g = H[j]; if (g.lo[0] > hi[0]", "        const g = H[j]; if (h.nap && g.nap) continue; if (g.lo[0] > hi[0]");
rep("if (!Sb[l].foot) this.pair(Sa[k], Sb[l], m); } }\n      }\n", "if (!Sb[l].foot) this.pair(Sa[k], Sb[l], m); if (h.nap !== g.nap && this.nc > n2) { if (h.nap ? this.stir(b) : this.stir(a)) (h.nap ? h : g).rouse(); n2 = this.nc; } } }\n      }\n"); rep("        for (let u = 0; u < NB; u++) { const a = h.b[u], X = (i * NB + u) * 6;", "        let n2 = this.nc; for (let u = 0; u < NB; u++) { const a = h.b[u], X = (i * NB + u) * 6;");
rep("      const SP = h.selfPairs; for (", "      if (h.nap) continue; const SP = h.selfPairs; for (");
{ const a = "this.pair(Sa[k], t, 0.01); } }\n    }\n  }\n"; rep(a, a.slice(0, -4) + `    if (this.woke.length) { // щойно розбуджені: опора під ними й справжня вага в уже знайдених дотиках
      for (const h of this.woke) for (const b of h.b) if (!b.asleep) this.onStatic(b, dt);
      for (let i = 0; i < this.nc; i++) { const c = this.pool[i]; if (!this.woke.includes(c.A.human) && !this.woke.includes(c.B.human)) continue; c.mn = this.effm(c.A, c.B, c.ra, c.rb, c.n); c.mu = this.effm(c.A, c.B, c.ra, c.rb, c.u); c.mt = this.effm(c.A, c.B, c.ra, c.rb, c.t); }
    }
  }
`); }
rep("    for (const j of J) j.zz = (j.A.asleep || !j.A.im)", "    for (const j of J) if (j.on && j.A.asleep !== j.B.asleep && j.A.im && j.B.im) { const b = j.A.asleep ? j.A : j.B; if (b.human !== null && b.human.nap) b.wake(); } // за нього взялися руками\n    for (const j of J) j.zz = (j.A.asleep || !j.A.im)");
rep("for (const j of J) if (j.on && j.d) for (let k = 0; k < 2; k++) { const A = j.A, B = j.B, a = qrot", "for (const j of J) if (j.on && j.d && !(j.zz && j.A.human !== null)) for (let k = 0; k < 2; k++) { const A = j.A, B = j.B, a = qrot");
rep("else { b.v.fill(0); b.w.fill(0); } } else { const P = b.sp", "else { b.v.fill(0); b.w.fill(0); } } else { const P = b.sp", 1);
rep("b.touch += dt; b.tipT += dt; if (b.im && !b.human) {", "if (b.asleep && b.human !== null) { if (b.human.nap && len(b.v) + len(b.w) * 0.35 > 0.12) b.wake(); continue; } b.touch += dt; b.tipT += dt; if (b.im && !b.human) {");
rep("    let calm = true; for (const h of this.humans) if (h.state !== 'stand'", "    let calm = true; for (const h of this.humans) if (!h.nap && (h.state !== 'stand'"); rep("|| h.airT > 0.05) { calm = false; break; }", "|| h.airT > 0.05)) { calm = false; break; }");
// ---- симуляція: хто спить, той майже нічого не коштує, тож місця повної людини не займає
rep("h.may = this.lodOn && this.hold <= 0 && !busy && h.easy; if (!h.may) must++;", "h.may = this.lodOn && this.hold <= 0 && !busy && h.easy; if (!h.may && !h.nap) must++;");
rep("const extra = over && ++rank > this.full,", "const extra = over && !h.nap && ++rank > this.full,");
rep("  pile() { const m = this.me.com; let n = this.w.humans.length;", "  live() { let n = 0; for (const h of this.w.humans) if (!h.nap) n++; return n; }\n  pile() { const m = this.me.com; let n = this.live();");
rep("(c / (this.w.humans.length + 3) - this.unit)", "(c / (this.live() + 3) - this.unit)"); rep("this.unit = c[5] / (this.w.humans.length + 3)", "this.unit = c[5] / (this.live() + 3)");
rep("h.update(DT); if (waterForces(h, DT) > 6)", "h.update(DT); if (!h.nap && waterForces(h, DT) > 6)");
rep("full: this.w.humans.length,", "full: this.live(), nap: this.w.humans.length - this.live(),"); rep("(info ? info.full + '+' + info.far : world.humans.length + '+' + world.far.length)", "(info ? info.full + '+' + info.far + (info.nap ? ' · сплять ' + info.nap : '') : world.humans.length + '+' + world.far.length)");
fs.writeFileSync('index.html', s);
