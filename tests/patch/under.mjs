// Під чужим тілом: див. under.js. Після збивання тіла не лишаються прозорими одне для одного, устати крізь лежачого зверху не можна
import fs from 'node:fs';
let s = fs.readFileSync('index.html', 'utf8'); const rep = (a, b) => { const n = s.split(a).length - 1; if (n !== 1) throw new Error('under: ' + n + ' збігів: ' + a.slice(0, 90)); s = s.replace(a, () => b); };
{ const i = s.indexOf("//  РОЗБІГ: удар плечем"), k = s.lastIndexOf('// ====', i); if (i < 0) throw new Error('under: місце'); s = s.slice(0, k) + fs.readFileSync('tests/patch/under.js', 'utf8') + s.slice(k); }
rep("this.koAt = -99;", "this.koAt = -99; this.arB = this.lgB = this.und = null; this.psh = this.undT = this.undN = 0; this.undD = 1; this.fcF = null; this.fcT = this.fcP = 0;");
rep("this.kdn = this.anc = null;", "this.kdn = this.anc = this.arB = this.lgB = this.und = this.passBy = this.fcF = null; this.psh = this.undT = this.fcT = 0;");
// зіткнення: руками обіймають, тож вони не заважають; ноги того, хто відпихає, проходять під чуже тіло
rep("const gg = h.grBy === g || g.grBy === h;", "const gg = h.grBy === g || g.grBy === h || h.arB === g || g.arB === h, l1 = h.lgB === g, l2 = g.lgB === h;");
rep("if (gg && u >= UARM && u < THIGH) continue;", "if (gg && u >= UARM && u < THIGH || l1 && u >= THIGH) continue;");
rep("if (gg && (x >= UARM && x < THIGH || u >= THIGH && x >= THIGH && (u & 1) !== 0 && (x & 1) !== 0)) continue;", "if (gg && (x >= UARM && x < THIGH || u >= THIGH && x >= THIGH && (u & 1) !== 0 && (x & 1) !== 0) || l2 && x >= THIGH) continue;");
rep("    switch (this.state) {\n      case 'hang': this.hanging(dt); break;", "    if (this.passBy || this.arB) this.apart(dt); if (this.state === 'down' || this.state === 'fall' && this.grounded > 0.05) this.undTick(dt); else if (this.und !== null) { this.und = null; this.undT = 0; }\n    switch (this.state) {\n      case 'hang': this.hanging(dt); break;");
rep("  startUp(rolled) {\n    if (this.mtBy) return;", "  startUp(rolled) {\n    if (this.mtBy) return; if (!rolled && (this.und = this.onMe()) !== null) return; // спершу скинути того, хто зверху");
rep("  kdnTick(dt) {\n", "  kdnTick(dt) {\n    if (this.kdn.k === 'push') return this.pushTick(dt);\n");
rep("  kdnArms(used) { const q = this.kdn; if", "  kdnArms(used) { const q = this.kdn; if (q.k === 'push') return this.pushArms(used); if");
rep("this.kdn.f.anc = null; this.kdn = null; } }", "this.kdn.f.anc = null; this.kdn = this.lgB = null; } }");
// удар лежачого: є хто зверху — відпихнути; ще падає — запам'ятати натиск; сидять верхи — виривається
rep("if (this.state === 'down' || this.state === 'fall' && this.grounded > 0.2) return this.kickUp();", "if (this.mtBy && this.mtBy.mt_) { this.mtBy.mt_.esc += 0.17; return true; } if (this.state === 'fall' && (this.passBy || this.arB) || this.state === 'down' || this.state === 'fall' && this.grounded > 0.2) { const o = this.kdn ? null : this.onMe(); if (o && this.legPush(o)) return true; if (this.state === 'fall' && this.player) this.psh = UND.ask; return this.kickUp(); }");
// збивання в обхват: прозорі лише мить удару, далі тримає обіймами, а не крізь тіло
rep("if (hold && far < 0.9 && q.land < 0.5) { this.passBy = f; this.passT = 0.35;", "if (q.t > 0.12 && this.passBy === f) { this.passBy = null; if (f.passBy === this) f.passBy = null; this.arB = f; } if (hold && far < 0.9 && q.land < 0.5) {");
// погляд в обличчя тому, кого б'є
rep("t = this.pu && this.pu.foe ? this.pu.foe.b[HEAD].p : this.threat ?", "G = this.gaze(), t = G || (this.threat ?"); rep("add(L.b.p, qrot(L.b.q, L.l)) : L.far) : this.look;", "add(L.b.p, qrot(L.b.q, L.l)) : L.far) : this.look);"); rep("p = clamp(-Math.atan2(d[1], hyp(d[0], d[2])), -0.5, 0.75);", "p = clamp(-Math.atan2(d[1], hyp(d[0], d[2])), -0.5, G ? 0.84 : 0.75);");
rep("const w = this.fgt * smooth(0.15, 0.5, this.calm); X.hp =", "X.pit += this.gazeDown(dt) * this.fgt; const w = this.fgt * smooth(0.15, 0.5, this.calm); X.hp =");
// тупати й копати лежачого — лише звідти, звідки нога справді дістає; інакше підступити ще
rep("rk = (M.low ? 0.13 : STR.rk) + (!q.low &&", "rk = (M.low ? 0.13 : q.low && q.foe ? q.kind === 'stomp' ? 0.02 + 0.10 * q.wait : 0.16 + 0.15 * q.wait : STR.rk) + (!q.low &&");
rep("if (q.wait > 1.4) { this.pu = null;", "if (q.wait > 1.4 || q.low && q.foe && late && q.near > 0.45) { this.pu = null;"); // відкотився задалеко — не бити повітря
// гравець під чиїмось тілом: будь-яка зброя в руках — кнопка атаки відпихає ногами; про це каже підказка й напис на кнопці телефона
rep("  playInfo() {", "  pinned() { const m = this.me; return m.und !== null || (m.state === 'fall' || m.state === 'down') && !!(m.passBy || m.arB); },\n  playInfo() {");
rep("const G = ARMS[me.gr || me.grBy || me.mt_ || me.kdn ||", "const G = ARMS[me.gr || me.grBy || me.mt_ || me.kdn || this.pinned() ||");
rep("if (me.mt_) return 4; if (ARMS[this.pl.w].mode !== 'fist'", "if (me.mt_) return 4; if (!me.nm.dead && !(me.ko > 0) && this.pinned()) return 10; if (ARMS[this.pl.w].mode !== 'fist'");
rep("'Стік до краю і «Удар» — перекинути'], 12] },", "'Стік до краю і «Удар» — перекинути'], 12], 10: [['Тисни ліву кнопку — відштовхнути ногами', 'Тисни «Скинь» — відштовхнути ногами'], 15] },");
rep("set($('b-hit'), 'textContent', i.fg === 3 ? 'Вирвись' :", "set($('b-hit'), 'textContent', i.fg === 3 ? 'Вирвись' : i.fg === 10 ? 'Скинь' :"); rep("i.fg === 2 || i.fg > 7 ? 'Пусти'", "i.fg === 2 || i.fg === 8 || i.fg === 9 ? 'Пусти'");
fs.writeFileSync('index.html', s); console.log('ok under');
