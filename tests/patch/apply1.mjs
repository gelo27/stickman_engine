import fs from 'node:fs';
let s = fs.readFileSync('tests/baseline.html', 'utf8').replace(/\r\n/g, '\n'); const R = f => fs.readFileSync('tests/patch/' + f, 'utf8');
const rep = (a, b) => { const n = s.split(a).length - 1; if (n !== 1) throw new Error(n + ' збігів: ' + a.slice(0, 90)); s = s.replace(a, () => b); };
const before = (a, b) => rep(a, b + a), after = (a, b) => rep(a, a + b);
// --- світ
rep("const n = c.n; n[0] = nx; n[1] = ny; n[2] = nz;\n", "const n = c.n; n[0] = nx; n[1] = ny; n[2] = nz; c.cap = (A.moving && B.human) || (B.moving && A.human) ? 14000 : 1e9; // рухома «нескінченна» маса не може розчавити тіло\n");
rep("const ni = Math.max(0, c.in + d); d = ni - c.in; c.in = ni; if (ni > c.max)", "const ni = Math.min(c.cap * h, Math.max(0, c.in + d)); d = ni - c.in; c.in = ni; if (ni > c.max)");
rep("const a = P[i], b = P[j]; if (!a.im && !b.im) continue;", "const a = P[i], b = P[j]; if ((!a.im && !b.im) || (a.grp && a.grp === b.grp)) continue;");
before("    // пружний відскок\n", `    // запобіжник для суглобів: якщо тіло затисло й суглоб розтягло понад 2 см, стягуємо його геометрично
    for (const j of J) if (j.on && j.d) for (let k = 0; k < 2; k++) { const A = j.A, B = j.B, a = qrot(A.q, j.la), b = qrot(B.q, j.lb), e = V(B.p[0] + b[0] - A.p[0] - a[0], B.p[1] + b[1] - A.p[1] - a[1], B.p[2] + b[2] - A.p[2] - a[2]), l = len(e); if (l < 0.02) break; const q = 0.6 * (1 - 0.02 / l) / (A.im + B.im); for (let i = 0; i < 3; i++) { A.p[i] += e[i] * q * A.im; B.p[i] -= e[i] * q * B.im; } }
`);
rep("    const test = (s) => {\n", "    const far = s => { const m = best ? best.t : max; let t0 = 0, t1 = m; for (let i = 0; i < 3; i++) { const lo = s.lo[i], hi = s.hi[i], q = d[i]; if (q < 1e-9 && q > -1e-9) { if (o[i] < lo || o[i] > hi) return true; continue; } let a = (lo - o[i]) / q, b = (hi - o[i]) / q; if (a > b) { const x = a; a = b; b = x; } if (a > t0) t0 = a; if (b < t1) t1 = b; if (t0 > t1) return true; } return false; };\n    const test = (s) => {\n      if (far(s)) return;\n");
// --- людина
rep("  recover: 1,   // швидкість повернення самовладання\n", "  recover: 1,   // швидкість повернення самовладання\n  mortal: 0,    // 1 = влучання й удари віднімають здоров'я, персонаж може померти\n");
rep("this.steps = 0; this.falls = 0;", "this.over = 0; this.nm = new Euphoria(this); this.steps = 0; this.falls = 0;");
rep("this.rx = null; this.stagD = 0;\n    for (const f of this.feet)", "this.rx = null; this.stagD = 0; this.over = 0; this.sup = 0; this.nm.reset();\n    for (const f of this.feet)");
rep("let d = Math.max(0, dv) * (this.state === 'stand' ? 0.17 : 0.3); set3(pv, this.vel);", "let d = Math.max(0, dv) * (this.state === 'stand' ? 0.17 : this.state === 'kneel' ? 0.05 : 0.3); if (dv > 1.15 && this.jumpT <= 0) this.nm.pushed(this.vel[0] - pv[0], this.vel[2] - pv[2], dv); if (TUNE.mortal && dv > 3.4) { this.nm.health -= (dv - 3.4) * 0.16; if (this.nm.health <= 0) this.nm.die(); } set3(pv, this.vel);");
rep("damp(this.calm > 0.9 ? 90 : 32, dt)", "damp((this.calm > 0.9 ? 90 : 32) * (1 - 0.75 * this.nm.drunk), dt)");
rep("b.impulse(mul(imp, mv), at); for (let i = 0; i < 3; i++) this.pvel[i] += imp[i] * mv / this.mass; if (part === HEAD) set3(this.pv[HEAD], b.v); this.react", "this.nm.bullet(b, mul(imp, mv), at); this.react");
rep("this.woundT = 2.4 + 1.6 * Math.random();\n", "this.woundT = 2.4 + 1.6 * Math.random();\n    this.nm.shot({ part, zone, at, dir, k, n, ff });\n");
rep("  flush(dt, tone) {\n", "  flush(dt, tone) {\n    tone *= this.nm.pose(dt);\n");
rep("this.measure(); this.sense(dt); this.reflexes(dt);\n", "this.measure(); this.sense(dt); this.reflexes(dt); this.nm.update(dt); const want0 = this.want; if (this.nm.want) this.want = this.nm.want;\n");
rep("      case 'getup': this.getup(dt); break;\n    }\n", "      case 'getup': this.getup(dt); break;\n      case 'kneel': this.kneel(dt); break;\n    }\n    this.want = want0;\n");
rep("this.state === 'stand' || this.state === 'getup' ? this.pairsUp", "this.state === 'stand' || this.state === 'getup' || this.state === 'kneel' ? this.pairsUp");
rep("for (const p of this.w.props) {\n      const v", "for (const p of this.w.props) {\n      if (p.calm) continue; const v");
rep("cw = ctrl * Math.min(1,", "cw = this.nm.stag || this.nm.fire ? 1 : ctrl * Math.min(1,");
rep("if (wl > 0.1 && ctrl > 0.2) {", "if (wl > 0.1 && ctrl > 0.2 && !this.nm.noTurn) {");
rep("else if (this.face != null)", "else if (this.face != null && !this.nm.noTurn)");
rep("clum = (1 - smooth(0.35, 0.95, this.calm));", "clum = Math.max(1 - smooth(0.35, 0.95, this.calm), 0.6 * this.nm.drunk);");
rep("? x : 0)), 0.2, 1);\n    let hd = 0.948", "? x : 0)), 0.2, 1) * this.nm.legs;\n    let hd = 0.948 - this.nm.dip");
rep("const rPit = X ? X.pit * xe : 0,", "const rPit = (X ? X.pit * xe : 0) + this.nm.pit,"); rep("rRoll = (X ? X.roll * xe : 0) -", "rRoll = (X ? X.roll * xe : 0) + this.nm.roll -");
rep("this.sub = air ? 'у повітрі' :", "this.sub = air ? 'у повітрі' : this.nm.zap ? 'електрошок' : this.nm.fire ? 'горить' :"); rep(": U > 0.45 ? (ev > 0.8", ": this.nm.stag ? 'хитається' : U > 0.45 ? (ev > 0.8");
rep("t = this.threat ? this.threat.p : this.look;", "L = this.nm.look, t = this.threat ? this.threat.p : L ? (this.nm.lookT < 0.9 && L.b !== this.b[HEAD] ? add(L.b.p, qrot(L.b.q, L.l)) : L.far) : this.look;");
rep("p = clamp(-Math.atan2(d[1], hyp(d[0], d[2])), -0.5, 0.6)", "p = clamp(-Math.atan2(d[1], hyp(d[0], d[2])), -0.5, 0.75)");
rep("if (this.stun > 0) { this.release(); return; }", "if (this.stun > 0 || this.nm.noHands) { this.release(); return; }");
rep("smooth(0, 0.22, this.w.time - (this.lastHit || 0))", "smooth(0.12, 0.45, this.w.time - (this.lastHit || 0))");
rep("const high = alt > 1.5, tuck = Math.max(", "const high = alt > 1.5, tuck = Math.max(this.nm.tuck, ");
rep("this.sub = this.stun > 0 ? 'приголомшений' : this.holding ?", "this.sub = this.nm.dead ? 'мертвий' : this.nm.zap ? 'електрошок' : this.nm.fire ? 'горить' : this.stun > 0 ? 'приголомшений' : this.holding ?");
rep("this.sub = this.stun > 0 ? 'приголомшений' : 'приходить до тями';", "this.sub = this.nm.dead ? 'мертвий' : this.nm.zap ? 'електрошок' : this.nm.fire ? 'збиває полум’я' : this.stun > 0 ? 'приголомшений' : this.pain > 0.45 ? 'корчиться від болю' : 'приходить до тями';");
rep("else if (this.stun <= 0 && this.calm > 0.35 && this.st >", "else if (this.stun <= 0 && !this.nm.dead && !this.nm.busy && this.calm > 0.35 && this.st >");
before("  // ================================================================ ПІДЙОМ\n", R('kneel.js'));
before("// ============================================================================\n//  4. ПОЛІГОН", R('euphoria.js'));
export { s, rep, before, after, R };
