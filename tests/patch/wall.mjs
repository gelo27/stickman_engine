// Опора на стіну, перила чи пікап і сповзання по стіні. Поведінка — wall.js
import fs from 'node:fs';
let s = fs.readFileSync('index.html', 'utf8'); const rep = (a, b) => { const n = s.split(a).length - 1; if (n !== 1) throw new Error('wall: ' + n + ' збігів: ' + a.slice(0, 90)); s = s.replace(a, () => b); };
rep("// ---- поведінка статистів: боєць, стрілець", fs.readFileSync(new URL('./wall.js', import.meta.url), 'utf8') + "// ---- поведінка статистів: боєць, стрілець");
rep("this.safe = this.hpT = this.dieT = 0;", "this.pp = null; this.ppT = 0; this.safe = this.hpT = this.dieT = 0;");
rep("    // 4) рука шукає стіну чи поручень, коли хитає\n", "    // 4) рука впирається в стіну чи поручень, коли хитає; на бігу — хоча б виставляє її\n    if (this.pp !== null || (this.state === 'stand' && (this.unstable > 0.2 || this.stagD > 0 || this.nm.stag || this.pain > 0.3 || this.nm.drunk || this.limp[0] > 0.4 || this.limp[1] > 0.4))) this.leanOn(dt, used, C, lfC);\n");
rep("  kneel(dt) {\n", "  kneel(dt) {\n    if (this.nm.K.wall) return this.slump(dt);\n");
rep("    this.ease(dt, pit, roll, dip, legs);\n  }", "    if (this.slY != null) this.slY = null; if (st && (this.sl || h.pain > 0.6)) h.slumpMind(dt);\n    this.ease(dt, pit, roll, dip, legs);\n  }");
rep("this.fv = 0; this.cv = null;", "this.fv = 0; this.cv = null; this.sl = null; this.slT = 0; this.slY = null;");
rep("{ const y = this.lifePose(X, st && ok); if (y != null) yawTo = y; }", "{ const y = this.lifePose(X, st && ok); if (y != null) yawTo = y; } if (N.slY != null && st && ok) yawTo = N.slY;");
// убитий біля стіни сповзає по ній, а не валиться пласко
rep("this.dead = true; if (!this.kneel({ hold: 0 })) h.knock(); }", "this.dead = true; if (!this.kneel({ hold: 0 })) h.knock(); } else { const W = h.state === 'stand' && zone !== 'голова' && hyp(h.vel[0], h.vel[2]) < 1.6 ? h.wallBy(0.5) : null; if (W && h.fwd[0] * W.n[0] + h.fwd[2] * W.n[2] > 0.3) h.slumpInto(W); }");
rep("h.state === 'stand' && zone !== 'голова' && Math.random() < 0.6 && hyp(", "h.state === 'stand' && zone !== 'голова' && Math.random() < 0.6 && !h.wallBy(0.5) && hyp(");
// поки сповзає, підошви ковзають; далі — знову тримають
rep("  go(s, sub = '') {", "  go(s, sub = '') { if (this.nm.K && this.nm.K.wall) { this.feet[0].b.shapes[1].mu = this.feet[1].b.shapes[1].mu = 1.25; if (s !== 'kneel') this.nm.K.wall = false; }");
fs.writeFileSync('index.html', s);
