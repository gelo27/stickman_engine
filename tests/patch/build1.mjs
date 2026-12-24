import fs from 'node:fs'; import * as A from './apply1.mjs'; let s = A.s;
const cut = (a, b, n) => { const i = s.indexOf(a), j = s.indexOf(b, i); if (i < 0 || j < 0) throw new Error('немає: ' + a); s = s.slice(0, i) + n + s.slice(j); };
cut("// ============================================================================\n//  4. ПОЛІГОН", "function makeBall(", A.R('level.js') + '\n' + A.R('yard.js') + '\n');
const rep = (a, b) => { const n = s.split(a).length - 1; if (n !== 1) throw new Error(n + ' збігів: ' + a.slice(0, 90)); s = s.replace(a, () => b); };
rep("this.why = this.stun > 0 ? 'stun'", "if (this.calm < 0.05 && !(this.stun > 0) && !this.bad && !air && !this.nm.dead && !this.nm.zap && this.nm.kneeCd <= 0 && hyp(v[0], v[2]) < 1.3 && Math.random() < 0.6 && this.nm.kneel({ hold: 0 })) return; this.why = this.stun > 0 ? 'stun'");
// підйом із колін: інша таблиця ключів, без упору руками в землю
rep("this.uStart = this.u; if (this.u)", "this.fromKnees = !!(this.nm.K && this.nm.K.done && up > 0.6); if (this.nm.K) this.nm.K.done = false; if (this.fromKnees) this.u = 0.5; this.uStart = this.fromKnees ? 0 : this.u; if (this.u)");
rep("    const K = this.prone\n", "    const K = this.fromKnees ? [[0, this.upH, 0, 0.15, 0.3, null, null, 0], [0.50, 0.47, -0.02, 0.12, 0.30, -0.46, -0.45, 0], [0.95, 0.52, -0.02, 0.28, 0.55, 0.14, -0.43, 0], [1.40, 0.66, 0.06, 0.40, 0.55, 0.14, -0.20, 0], [1.95, 0.90, 0.10, 0.12, 0.10, 0.14, 0.05, 0]] : this.prone\n");
rep("handing = L(7) > 0.25 || (this.prone && this.al < 0.9);", "handing = !this.fromKnees && (L(7) > 0.25 || (this.prone && this.al < 0.9));");
rep("(hands || T > 0.7 || this.gateT > 0.25)", "(hands || this.fromKnees || T > 0.7 || this.gateT > 0.25)");
rep("wt = this.prone && this.al < 0.9 ?", "wt = this.prone && !this.fromKnees && this.al < 0.9 ?");
rep("this.prone ? (T < 0.5 ? 'впирається руками'", "this.prone ? (T < 0.5 || (T < 0.6 && !this.fromKnees) ? 'впирається руками'");
// лід: зчеплення враховує і розподіл сил, і допомога балансу
rep("const GRD = { y: 0, body: null, n: [0, 1, 0] };", "const GRD = { y: 0, body: null, n: [0, 1, 0], mu: 1 };");
rep("out.y = y - r.t; out.body = s.body; set3(out.n, r.n);", "out.y = y - r.t; out.body = s.body; out.mu = s.mu; set3(out.n, r.n);");
rep("cap * 0.6, 1.0, this.b[PELVIS]", "cap * 0.6, f.mu == null ? 1 : f.mu, this.b[PELVIS]");
rep("f.plant[1] + 0.25, GRD); f.gb = g.body;", "f.plant[1] + 0.25, GRD); f.gb = g.body; f.mu = g.mu < 0.3 ? Math.sqrt(g.mu * 1.25) : 1; this.slick = lerp(this.slick || 0, g.mu < 0.3 ? 1 : 0, damp(5, dt));");
rep("* TUNE.assist; this.bud0 = ASSIST * bud;", "* TUNE.assist * (1 - 0.85 * (this.slick || 0)); this.bud0 = ASSIST * bud;");
rep("  down(dt) {\n", "  onTruck() { const b = this.w.groundAt(this.com[0], this.com[2], this.com[1], GRD).body; return !!b && b.tag === 'truck'; }\n  down(dt) {\n    if (((this.tries || 0) >= 4 || (this.st > 0.5 && this.onTruck())) && this.stun <= 0 && this.calm > 0.3 && !this.nm.dead && !this.nm.busy) { for (const i of [0, 1, 2]) this.b[i].gdrag = 0; return this.crawl(dt); } this.nm.crawl = null;\n");
rep("for (let i = 0; i < 4; i++) this.b[THIGH + i].noStatic = false;", "for (const b of this.b) b.noStatic = false;");
rep("this.tired = 0; this.tries = 0; this.slip", "this.tired = 0; this.tries = 0; this.stuckN = 0; this.slip");
rep("b.gdrag = 2.5 * d;", "if (b.asleep) continue; b.gdrag = Math.max(b.drag || 0, 2.5 * d);");
// сон нерухомих предметів: нічого не коштують, поки їх не зачеплять
rep("  impulse(j, at) { // миттєвий імпульс у світовій точці\n    if (!this.im) return;\n", "  wake() { this.asleep = false; this.still = 0; }\n  impulse(j, at) { // миттєвий імпульс у світовій точці\n    if (!this.im) return; if (this.asleep) this.wake();\n");
rep("  force(f, at) {\n", "  force(f, at) {\n    if (this.asleep) this.wake();\n");
rep("    for (const b of this.bodies) { b.updJ(); for (const s of b.shapes) s.update(); }\n", "    for (const b of this.bodies) { if (b.asleep) continue; b.updJ(); for (const s of b.shapes) s.update(); }\n");
rep("      if (!b.im) continue; if (b.noStatic)", "      if (!b.im || b.asleep) continue; if (b.noStatic)");
rep("(a.grp && a.grp === b.grp)) continue; const m = 0.02 + len(sub(a.v, b.v)) * dt * 1.2;\n      for (const s of a.shapes) for (const t of b.shapes) this.pair(s, t, m);", "(a.grp && a.grp === b.grp)) continue; const qa = a.asleep || (!a.im && !a.moving), qb = b.asleep || (!b.im && !b.moving); if (qa && qb) continue; const m = 0.02 + len(sub(a.v, b.v)) * dt * 1.2, n0 = this.nc;\n      for (const s of a.shapes) for (const t of b.shapes) this.pair(s, t, m);\n      if (this.nc > n0 && (a.asleep || b.asleep)) { const k = a.asleep ? b : a; if (!k.im || len(k.v) + len(k.w) * 0.3 > 0.12) { a.wake(); b.wake(); } }");
rep("for (const t of b.shapes) this.pair(s, t, m); }\n      }\n      for (let j = i + 1", "const n0 = this.nc; for (const t of b.shapes) this.pair(s, t, m); if (p.asleep && this.nc > n0) p.wake(); }\n      }\n      for (let j = i + 1");
rep("      for (const b of B) if (b.im) {\n", "      for (const b of B) if (b.im && !b.asleep) {\n");
rep("if (!b.im && !b.moving) continue;\n", "if (b.asleep || (!b.im && !b.moving)) continue;\n");
s = s.replaceAll("for (const j of J) if (j.on) ", "for (const j of J) if (j.on && !j.zz) ");
rep("this.collide(dt);\n", "this.collide(dt);\n    for (const j of J) j.zz = (j.A.asleep || !j.A.im) && (j.B.asleep || !j.B.im) && (j.A.asleep || j.B.asleep);\n");
rep("b.load = 0; b.touch += dt; b.tipT += dt; }", "b.load = 0; b.touch += dt; b.tipT += dt; if (b.im && !b.human) { const e = len(b.v) + len(b.w) * 0.35; if (b.asleep) { if (e > 0.12) b.wake(); else { b.v.fill(0); b.w.fill(0); } } else { const P = b.sp || (b.sp = [9, 9, 9]), D = b.sq || (b.sq = [0, 0, 0, 0]), mv = hyp(b.p[0] - P[0], b.p[1] - P[1], b.p[2] - P[2]) + 0.4 * (1 - Math.abs(D[0] * b.q[0] + D[1] * b.q[1] + D[2] * b.q[2] + D[3] * b.q[3])); if (mv > 0.006 || e > 0.4) { set3(P, b.p); set4(D, b.q); b.still = 0; } else b.still = (b.still || 0) + dt; if (b.still > 0.7) { b.asleep = true; b.v.fill(0); b.w.fill(0); } } } }");
// спокій тіла рахується відносно опори, що їде (пікап, платформа), а не відносно світу
rep("    const P = this.b[PELVIS], C = this.b[CHEST], v = this.vel, sp = len(v), out = this.ik", "    const P = this.b[PELVIS], C = this.b[CHEST], v = this.relV(), sp = len(v), out = this.ik");
rep("if (len(this.vel) > 1.6 || tc > 0.25) this.go('fall'", "if (len(this.relV()) > 1.6 || tc > 0.25) this.go('fall'");
rep("  onTruck() {", "  relV() { const c = this.com, g = this.w.groundAt(c[0], c[2], c[1], GRD), b = g.body; return b && b.moving && !b.human && c[1] - g.y < 0.6 ? sub(this.vel, b.v) : this.vel; }\n  onTruck() {");
rep("if (h.skipProp === p && h.isHand(b.part)) continue;", "if ((h.skipProp === p && h.isHand(b.part)) || (b.noTruck && p.tag === 'truck')) continue;");
s = s.replace("for (const b of this.b) b.noStatic = false;", "for (const b of this.b) b.noStatic = b.noTruck = false;");
(await import('./gait.mjs')).default(rep);
(await import('./climb.mjs')).default(rep);
(await import('./hang.mjs')).default(rep);
(await import('./acts.mjs')).default(rep, cut);
(await import('./arcade.mjs')).default(rep);
(await import('./perf.mjs')).default(rep);
fs.writeFileSync('index.html', s);
const f2 = 'tests/patch/ui.mjs'; if (fs.existsSync(f2)) await import('./ui.mjs');
