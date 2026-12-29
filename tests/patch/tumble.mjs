// Перекат через плече — див. tumble.js
import fs from 'node:fs';
let s = fs.readFileSync('index.html', 'utf8'); const rep = (a, b) => { const n = s.split(a).length - 1; if (n !== 1) throw new Error('tumble: ' + n + ' збігів: ' + a.slice(0, 90)); s = s.replace(a, () => b); };
{ const i = s.indexOf("//  РОЗБІГ: удар плечем"), k = s.lastIndexOf('// ====', i); if (i < 0) throw new Error('tumble: місце'); s = s.slice(0, k) + fs.readFileSync('tests/patch/tumble.js', 'utf8') + s.slice(k); }
rep("this.elb = null; this.elI = 0; this.psh", "this.elb = this.tmb = null; this.elI = 0; this.tmCd = 0; this.psh");
rep("this.kdn = this.anc = this.elb = this.arB =", "this.kdn = this.anc = this.elb = this.tmb = this.arB =");
rep("if (this.elb !== null) this.elbTick(dt, X);", "if (this.elb !== null) this.elbTick(dt, X); if (this.tmCd > 0) this.tmCd -= dt; const tz_ = this.tmb !== null && !this.tmb.go && this.state === 'stand' ? this.tumblePrep(dt, X) : null; if (tz_) { yawTo = tz_[0]; cap = tz_[1]; }");
rep("case 'stand': if (this.dv !== null) {", "case 'stand': if (this.vel[1] < -TMB.land[0] && this.tumbleDrop()) { this.fall(dt); break; } if (this.tmb !== null) { if (this.tmb.go) this.tmb = null; else if (this.tmb.t >= this.tmb.prep) { this.tumbleGo(); this.fall(dt); break; } } if (this.dv !== null) {");
rep("  fall(dt) {\n    if (this.dv !== null", "  fall(dt) {\n    if (this.tmb === null && this.st > 0.05) this.tumbleDrop(); if (this.tmb !== null) { if (this.tmb.go) { this.tumbling(dt); if (this.tmb !== null || this.state !== 'fall') return; } else this.tmb = null; } if (this.dv !== null");
rep("const E = this.dv !== null && this.dv.go ||", "const E = this.dv !== null && this.dv.go || this.tmb !== null && this.tmb.go ||");
rep("const fq_ = this.pu || this.ev ? 1 : 0", "const fq_ = this.pu || this.ev || this.tmb !== null ? 1 : 0");
// ---- перехожі
{ const i = s.indexOf('Object.assign(Walker.prototype'); if (i < 0) throw new Error('tumble: Walker'); const k = s.lastIndexOf('\n', i) + 1; s = s.slice(0, k) + fs.readFileSync('tests/patch/tumble2.js', 'utf8') + s.slice(k); }
rep("h.onShot = (m, hit, w) => (this.noise(m.p, LIFE.shot, h), 0)", "h.onShot = (m, hit, w) => (this.noise(m.p, LIFE.shot, h), this.whizzed(m, h), 0)");
rep("  shoot(R, J) { const hit = this.ray(R, 60)", "  whizzed(m, by) { if (this.stage || !TUNE.life) return; const p = m.p, d = m.d, e = hyp(d[0], d[2]) || 1; for (const n of this.npcs) { const h = n.h; if (h === by || h.off || by.npc && by.npc.crew === n.crew) continue; const x = h.com[0] - p[0], z = h.com[2] - p[2], t = (x * d[0] + z * d[2]) / e; if (t > 2 && t < TMB.npc.far && Math.abs(x * d[2] - z * d[0]) / e < TMB.npc.wide) n.whizz(by, d); } } // повз кого пройшла куля\n  shoot(R, J) { const hit = this.ray(R, 60)");
rep("if (h.passP && h !== player && (h.passPT -= dt) <= 0) h.passP = null; const m = this.mode;", "if (h.passP && h !== player && (h.passPT -= dt) <= 0) h.passP = null; if (this.rollMind(dt)) return; const m = this.mode;");
rep("reset() { this.stow(); if (this.it", "reset() { this.stow(); this.rl_ = this.rlN = null; this.rlT = 0; if (this.it");
// ---- керування: приціл і пробіл із напрямком; телефон — приціл, стік і «Стрибок»
rep("  on_jump() { if (this.me.grBy) { this.me.struggle(0.2); return; } if (this.dodgeKey()) return;", "  rollKey() { const I = this.in; return hyp(I.x, I.z) > 0.3 && this.me.rollTo(I.x, I.z); }\n  on_jump() { if (this.me.grBy) { this.me.struggle(0.2); return; } if (this.me.tmb !== null) return; const am_ = this.in.aim, gn = am_ && !/^(fist|bat)$/.test(ARMS[this.pl.w].mode); if (gn && this.rollKey()) return; if (this.dodgeKey()) return; if (am_ && this.rollKey()) return;");
rep("i.fg === 1 ? 'Ухил' : 'Стрибок'", "i.fg === 1 ? 'Ухил' : pl.aim ? 'Перекат' : 'Стрибок'");
rep("if (!me.nm.dead && !(me.ko > 0) && this.pinned()) return 10;", "if (!me.nm.dead && !(me.ko > 0) && this.pinned()) return 10; if (this.in.aim && me.state === 'stand' && GUNS[ARMS[this.pl.w].mode] && hyp(this.in.x, this.in.z) > 0.3 && me.tmb === null) return 12;");
rep("const HINT = { 2:", "const HINT = { 12: [['Пробіл — перекат у той бік', '«Перекат» — у той бік'], 5], 2:");
rep("рух, Shift — біг, Пробіл — стрибок</dd>", "рух, Shift — біг, Пробіл — стрибок; у прицілі з рухом — перекат; біжиш і падаєш з висоти — перекат сам</dd>");
fs.writeFileSync('index.html', s); console.log('ok tumble');
