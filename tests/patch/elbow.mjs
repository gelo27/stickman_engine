// Тримають ззаду за руки: кнопка атаки б'є ліктем назад у голову — див. elbow.js
import fs from 'node:fs';
let s = fs.readFileSync('index.html', 'utf8'); const rep = (a, b) => { const n = s.split(a).length - 1; if (n !== 1) throw new Error('elbow: ' + n + ' збігів: ' + a.slice(0, 90)); s = s.replace(a, () => b); };
{ const i = s.indexOf("//  РОЗБІГ: удар плечем"), k = s.lastIndexOf('// ====', i); if (i < 0) throw new Error('elbow: місце'); s = s.slice(0, k) + fs.readFileSync('tests/patch/elbow.js', 'utf8') + s.slice(k); }
rep("this.arB = this.lgB = this.und = null; this.psh", "this.arB = this.lgB = this.und = this.elb = null; this.elI = 0; this.psh");
rep("this.kdn = this.anc = this.arB =", "this.kdn = this.anc = this.elb = this.arB =");
rep("if (this.grBy) { this.struggle(0.17); return true; } const q = this.pu;", "if (this.grBy) { if (this.elbow()) this.struggle(ELB.esc[1]); else this.struggle(0.17); return true; } const q = this.pu;");
rep("hz = this.grBy ? this.grHeld(dt, X) : null;", "hz = this.grBy ? this.grHeld(dt, X) : null; if (this.elb !== null) this.elbTick(dt, X);");
rep("if (this.grBy && this.grBy.gr) this.heldArms(used);", "if (this.elb !== null) this.elbArm(used); if (this.grBy && this.grBy.gr) this.heldArms(used);");
rep("a = this.stun > 0 ? 0 : (this.tug > 0 ? 1 : 0.35)", "a = this.stun > 0 || this.elb !== null ? 0 : (this.tug > 0 ? 1 : 0.35)"); // б'є, а не борсається
rep(": this.grBy ? 'виривається' :", ": this.elb !== null ? 'б’є ліктем назад' : this.grBy ? 'виривається' :");
rep("if (h.grBy) { h.want[0] = h.want[1] = 0; h.look = h.grBy.b[HEAD].p; this.hurtT = 0; return; }", "if (h.grBy) { h.want[0] = h.want[1] = 0; h.look = h.grBy.b[HEAD].p; this.hurtT = 0; if (h.elb === null && h.grBy.gr && h.grBy.gr.k === 'back' && this.T.nerve > 0.5 && (this.elN = (this.elN ?? 0.8) - dt) < 0) { this.elN = lerp(ELB.npc[0], ELB.npc[1], Math.random()); h.elbow(); } return; }");
rep("if (me.grBy || me.mtBy) return 3;", "if (me.grBy || me.mtBy) return me.grBy && me.grBy.gr && me.grBy.gr.k === 'back' ? 11 : 3;");
rep("'Тисни «Скинь» — відштовхнути ногами'], 15] },", "'Тисни «Скинь» — відштовхнути ногами'], 15], 11: [['Тисни ліву кнопку — ліктем назад у голову', 'Тисни «Лікоть» — назад у голову'], 99] },");
rep("i.fg === 10 ? 'Скинь' :", "i.fg === 10 ? 'Скинь' : i.fg === 11 ? 'Лікоть' :"); rep("set($('b-jump'), 'textContent', i.fg === 3 ? 'Вирвись' :", "set($('b-jump'), 'textContent', i.fg === 3 || i.fg === 11 ? 'Вирвись' :");
rep("  Object.assign(BLOW, { grip: [", "  Object.assign(BLOW, { elbow: ['swish', 1, 0, 0.9, [['crack', 0.6, 1], ['punch', 0.9, 0.85]], [['crack', 1, 0.85], ['punch', 0.9, 0.75]]] });\n  Object.assign(BLOW, { grip: [");
fs.writeFileSync('index.html', s); console.log('ok elbow');
