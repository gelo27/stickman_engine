// Увага: гравець і ті, з ким він зараз діє чи хто найближче, думають часто; спокійна решта купи — рідше й по черзі, щоб думки не збігались в один тік.
// Рідко — не означає сліпо: щойно рух тіла змінився не так, як воно саме задумало (штовхнули, зачепили), людина думає негайно, не чекаючи черги.
// Хто хитається, той думає щотіку завжди: рідше думати в ту мить — зайві падіння (tests/topple.mjs), а економії майже нема (tests/melee.mjs)
import fs from 'node:fs';
let s = fs.readFileSync('index.html', 'utf8'); const rep = (a, b) => { const n = s.split(a).length - 1; if (n !== 1) throw new Error('focus: ' + n + ' збігів: ' + a.slice(0, 90)); s = s.replace(a, () => b); };
rep("const NAP = {", "const FOC = { on: true, n: 3, tight: 2, idle: 4, walk: 3, jolt: 0.12 }; // скільком найважливішим дістається часте мислення (звичайно й коли пристрій не встигає); раз на скільки тіків думає спокійна решта — стоячи й у русі; зміна швидкості, м/с, яку вже не можна проґавити\nconst NAP = {");
// скільки тіків між думками
rep(" ? this.brainN : this.thrift && !this.player && this.state === 'stand' && this.calm > 0.6 && !(this.hurry > 0 || this.noSup > 0 || this.airT > 0) ? 2 : 1;", " ? this.tz >= 0 && this.st > 0.5 && this.state === 'down' ? 4 : this.brainN : this.thrift && !this.player && this.state === 'stand' && this.calm > 0.6 && !(this.hurry > 0 || this.noSup > 0 || this.airT > 0) ? 2 : 1; const W = this.w, V = this.vel, U = this.tv, jolt = n > 1 && this.state === 'stand' && hyp(V[0] - U[0], V[1] - U[1], V[2] - U[2]) > FOC.jolt, ex = !jolt && this.bk + 1 === n && n > 1 && this.calm > 0.9 && W.thk >= W.thq && this.state === this.bst && !this.jump; W.ths += 1 / n; /* черга: спокійний, якому пора думати в людний тік, думає на тік пізніше — і далі вже не збігається з іншими */");
rep("    if (++this.bk < n && this.state === this.bst && !this.jump) return this.replay();\n", "    if ((++this.bk < n || ex) && !jolt && this.state === this.bst && !this.jump) return this.replay(); W.thk++; U[0] = V[0]; U[1] = V[1]; U[2] = V[2];\n");
rep("class World {\n", "class World {\n  thk = 0; thq = 99; ths = 0.5; // думок цього тіку, скільки їх має бути, сума часток\n");
rep("for (let i = 0; i < w.humans.length; i++) { const h = w.humans[i]; h.update(DT);", "w.thq = Math.ceil(w.ths - 1e-6); w.thk = 0; w.ths = 0; for (let i = 0; i < w.humans.length; i++) { const h = w.humans[i]; h.update(DT);");
// хто в центрі уваги гравця
rep("      if (!h.kin) { h.brainN = !h.easy ? 2 : hot && !h.want[0] && !h.want[1] ? 4 : hot || h.d > 7 ? 3 : 2; }", "      if (!h.kin) { h.brainN = !h.easy ? 2 : hot && !h.want[0] && !h.want[1] ? 4 : !h.foc && !h.want[0] && !h.want[1] ? FOC.idle : hot || h.d > 7 || !h.foc ? FOC.walk : 2; }");
rep("    L.sort((a, b) => a.d + (a.shown", "    this.focus(L);\n    L.sort((a, b) => a.d + (a.shown");
rep("  live() { let n = 0;", `  focus(L) { // важливість: з ким діє, кого щойно вдарив, хто ближче й попереду
    const me = this.me, F = me.fwd, K = this.w.tight ? FOC.tight : FOC.n, T = this.tops || (this.tops = []), g = this.drag && this.drag.b.human; T.length = 0;
    for (const h of L) { h.foc = !FOC.on; if (h.kin || h.nap) continue; const x = h.com[0] - me.com[0], z = h.com[2] - me.com[2], must = h === g || h.lugBy || h.held || h.holding || h.carry || h.towing || h.saving || (me.lug && me.lug.h === h) || (this.test && this.ctx.o.includes(h)); if (must) { h.foc = true; continue; }
      const hot = (me.pu && me.pu.foe === h) || (me.foe === h) || (h.react > 0 && h.d < 3); h.imp = h.d - (hot ? 3 : 0) - (h.foe === me && h.d < 2.5 ? 1 : 0) - 0.5 * (x * F[0] + z * F[2]) / Math.max(h.d, 0.3) + (h.shown ? 0 : 3); T.push(h); }
    for (let k = 0; k < K; k++) { let b = null; for (const h of T) if (!h.foc && (!b || h.imp < b.imp)) b = h; if (!b) break; b.foc = true; }
  }
  live() { let n = 0;`);
rep("this.bd = true; this.nap = 0;", "this.foc = true; this.imp = 0.1; this.tv = Z3(); this.bd = true; this.nap = 0;");
fs.writeFileSync('index.html', s);
