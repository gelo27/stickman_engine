// Транспорт у руках гравця: клавіші й стік, камера, панель, підказки, звук — див. drive.js, drivesnd.js
import fs from 'node:fs';
let s = fs.readFileSync('index.html', 'utf8'); const rep = (a, b, m = 1) => { const n = s.split(a).length - 1; if (n !== m) throw new Error('drive: ' + n + ' збігів: ' + a.slice(0, 90)); s = s.split(a).join(b); }; const T = f => fs.readFileSync('tests/patch/' + f, 'utf8');
rep("    gravL: [1,", T('drivesnd.js') + "    gravL: [1,");
rep("  const playHud = dt => {", T('drive.js') + "  const playHud = dt => {");
rep("if (!SB[n] || !SB[n].length)", "if (!SB[n] || !SB[n].length)", 0);
rep("if (v < 0.01 || !SB[n] || !SB[n].length) return; const q = ac.createBufferSource(), g = ac.createGain(); q.buffer = SB[n][0];", "const N = n.split('#')[0]; if (v < 0.01 || !SB[N] || !SB[N].length) return; const q = ac.createBufferSource(), g = ac.createGain(); q.buffer = SB[N][0];");
// ---- симуляція: сигнал, події, що зараз можна
rep("P.held = fire ? P.held + DT : 0;\n", "P.held = fire ? P.held + DT : 0; if (me.rd !== null) { if (fire || n) me.rd.v.horn = Math.max(me.rd.v.horn, 0.1); P.was = P.hv = false; P.q = P.show = null; P.near = 0; if (P.gv) this.ungrav(1); me.gun = me.blk = false; me.vis = me.flame = me.nextHit = 0; me.aim = me.lob = me.heave = me.look = null; return; }\n");
rep("  clutchKey() { const me = this.me, P = this.play(); ", "  vehWish() { // транспорт, у який зараз сяде гравець; річ чи непритомний під ногами й ворог упритул — важливіші\n    const me = this.me, P = this.play(); if (me.rd !== null || me.brd !== null || me.state !== 'stand' || me.grBy || me.mt_ || me.gr || me.lug || me.carry || me.lugP || P.gv || me.pick) return null; const v = this.nearVeh(P.near ? 0.8 : 2.6); if (!v) return null; for (const h of this.humans) if (h !== me && !h.off && h.foe === me && h.state === 'stand') { const x = h.com[0] - me.com[0], z = h.com[2] - me.com[2], d = hyp(x, z); if (d < 1.1 && x * me.fwd[0] + z * me.fwd[2] > 0.4 * d) return null; } return v;\n  }\n  clutchKey() { const me = this.me, P = this.play(); ");
rep("if (me.state === 'stand' && !me.grBy && !me.mt_ && !me.gr && !me.lug && !me.carry && !me.lugP && !P.gv && !me.pick) { const v = this.nearVeh(); if (v && me.board(v)) return true; } ", "{ const v = this.vehWish(); if (v && me.board(v)) return true; } ");
rep("    const me = this.me; if (me.grBy || me.mtBy) return me.grBy", "    const me = this.me; if (me.rd !== null) { const v = me.rd.v, j = v.claim; return j && j.brd && j.brd.j === me ? 17 : v.lost > 0.35 ? 18 : 14 + v.ki; } if (me.grBy || me.mtBy) return me.grBy");
rep("fg: P.on ? this.chance() : 0,", "fg: P.on ? this.chance() : 0, vh: me.rd !== null && me.rd.ph !== 'pull' ? me.rd.v.ki + 1 : 0, vs: me.rd !== null ? hyp(me.rd.v.b.v[0], me.rd.v.b.v[2]) * 3.6 : 0, vc: P.on ? (() => { const v = this.vehWish(); return v ? v.ki + (v.rider ? 4 : 1) : 0; })() : 0,");
rep("  alight() {\n", "  onMount(v, k) { const s = this.w.sim; if (s) s.emit('vm', Array.from(v.b.p), v.ki, k, s.humans.indexOf(this)); }, // 0 — вийшов, 1 — сів, 2 — вистрибнув, 3 — вилетів, 4 — витягли\n  alight() {\n");
rep("set3(this.pv, v);\n", "if (this.jolt > (T.two ? 1.5 : 1.2) && this.t > 0.5 && this.t - (this.crT || -9) > 0.22 && w.sim) { this.crT = this.t; const d = [(v[0] - this.pv[0]) / this.jolt, (v[1] - this.pv[1]) / this.jolt, (v[2] - this.pv[2]) / this.jolt], e = T.two ? 0.6 : 0.8 + 1.1 * Math.abs(dot(d, Z)); w.sim.emit('vcrash', [b.p[0] - d[0] * e, b.p[1] - d[1] * e, b.p[2] - d[2] * e], this.jolt, this.ki, h ? w.sim.humans.indexOf(h) : -1); } set3(this.pv, v);\n");
rep("    if (e > HP.truck) { m.harm((e - HP.truck) * HP.truckK * k,", "    if (e > 2) this.emit('vman', Array.from(b.p), e * k, V_.ki, D ? this.humans.indexOf(D) : -1);\n    if (e > HP.truck) { m.harm((e - HP.truck) * HP.truckK * k,");
// ---- події на екрані
rep("    pick(p, k) {", `    vm(p, k, c, id) { if (c === 1) play(k === 0 ? 'ign' : k === 2 ? 'kon' : 'metal', k === 0 ? 0.6 : k === 2 ? 0.35 : 0.22, p, 0, 1, k ? 0 : 0.12); else if (c === 0 && k === 2) play('kon', 0.25, p, 0, 0.7); else if (c > 1) play('swoosh', 0.45, p, 0, 0.9); if (c === 3 && mine(id)) { jolt(0.4, 0.3, (Math.random() - 0.5) * 0.8, 0.4); buzz([40, 20, 30]); } },
    vcrash(p, v, k, id) { const f = clamp((v - 1) * 0.2, 0.12, 1) * (k ? 0.6 : 1), R = Math.random; play('crash', f, p, 14, k ? 1.35 : 1); if (k) play('metal', 0.6 * f, p); for (let i = fx.num(k ? 5 : 16 * f + 3); i--;) fx.emit(p[0], p[1], p[2], (R() - 0.5) * 6, R() * 3.5, (R() - 0.5) * 6, 0.2 + R() * 0.3, 0.045, 0.01, PAL.spark, 1, 9.8, 0.6); fx.puff(p, 6 * f + 2, 1.5, 0.28); if (mine(id)) { jolt(0.25 * f, 0.35 * f, (R() - 0.5) * 1.1 * f, 0.7 * f); buzz(Math.round(20 + 60 * f)); } },
    vman(p, v, k, id) { const f = clamp(v * 0.09, 0.15, 1); play('body', f, p, 0, 0.85); play('kick', 0.8 * f, p, 0, 0.75); if (k === 0) play('doorC', 0.6 * f, p, 0, 0.8); if (mine(id)) { jolt(0.1 * f, 0.3 * f, (Math.random() - 0.5) * 0.6 * f, 0.35 * f); buzz(Math.round(15 + 35 * f)); } },
    pick(p, k) {`);
// ---- керування
rep("tb = { run: false, grab: false };", "tb = { run: false, grab: false, jump: false };");
rep("hold('b-jump', () => send('jump'));", "hold('b-jump', () => { tb.jump = true; send('jump'); }, () => tb.jump = false);");
rep("const wheel = (on, take) => { if (on === pl.wh) return;", "const wheel = (on, take) => { if (on === pl.wh || on && vk.on) return;");
rep("sn = Math.sin(cy), cs = Math.cos(cy); if (m < 1e-3) m = 1;\n", "sn = Math.sin(cy), cs = Math.cos(cy), vs = vk.on ? stick.id >= 0 ? vStick() : [clamp(f, -1, 1), clamp(s, -1, 1)] : null; if (m < 1e-3) m = 1;\n");
rep("n: pl.n, as: phone ? 0.8 : pl.A > 0.35 ? 0.12 : 0.45 };", "n: pl.n, as: phone ? 0.8 : pl.A > 0.35 ? 0.12 : 0.45, ...(vs ? { f: vs[0], s: vs[1], hb: vk.v && !vk.v.T.two && (key.Space || tb.jump) ? 1 : 0, b: run ? 1 : 0 } : null) };");
// ---- камера
rep("lerpBody(C, a, _v1, _q1); const lying =", "lerpBody(C, a, _v1, _q1); if (vk.v = vehMe()) { lerpBody(vk.v.b, a, _v1, vk.q); _v1.y += vk.v.ki === 0 ? 0.42 : vk.v.ki === 1 ? 0.62 : 0.86; } const lying =");
rep("k = 1 - Math.exp(-dt * lerp(9, 18, pl.A)), ky = 1 - Math.exp(-dt * lerp(5, 12, pl.A));", "k = 1 - Math.exp(-dt * lerp(9, 18, Math.max(pl.A, vk.k))), ky = 1 - Math.exp(-dt * lerp(5, 12, pl.A));");
rep("    const cq = cp - pl.kick,", "    vehCam(dt, a); const cq = cp - pl.kick,");
rep("wide ? 0.28 : 0; const up = P_ ? wide ? lerp(0.30, 0.24, A) : lerp(0.42, 0.28, A) : 0.12, cdA = lerp(cd, Math.min(cd, 1.9), A);", "wide ? 0.28 : 0; side *= 1 - vk.k; const up = lerp(P_ ? wide ? lerp(0.30, 0.24, A) : lerp(0.42, 0.28, A) : 0.12, vk.u, vk.k), cdA = lerp(cd, Math.min(cd, 1.9), A) + vk.d * vk.k;");
rep("* (1 - 0.24 * A) + (pl.fv || 0);", "* (1 - 0.24 * A) + (pl.fv || 0) + vk.f;");
rep("    va.draw(a);\n", "    va.draw(a); vehFx(sdt, dt);\n");
// ---- панель і підказки
rep("    if (!zoom || !pl.R || i.gv) pl.zm = 0;", "    if (vehHud(i, dt)) return P; if (!zoom || !pl.R || i.gv) pl.zm = 0;");
rep(" : i.pk ? 'E — ' + (i.pk === 2 ? 'підняти людину' : 'взяти')", " : i.vc ? 'E — ' + vTip(i.vc) : i.pk ? 'E — ' + (i.pk === 2 ? 'підняти людину' : 'взяти')");
rep("i.pk === 2 ? 'Підняти' : 'Взяти');", "i.vc ? i.vc > 3 ? 'Витягти' : 'Сісти' : i.pk === 2 ? 'Підняти' : 'Взяти');");
rep("classList.toggle('can', i.pk > 0 && !i.ld)", "classList.toggle('can', (i.pk > 0 || i.vc > 0) && !i.ld)");
rep("key_ = w + am + i.ld + i.pk + pl.aim", "key_ = w + am + i.ld + i.pk + (i.vc || '') + pl.aim");
rep("'Тисни «Лікоть» — назад у голову'], 99] }", "'Тисни «Лікоть» — назад у голову'], 99], 14: [['W і S — газ і гальмо, пробіл — ручник, ліва кнопка — сигнал, E — вийти', 'Стік угору — газ, униз — гальмо. «Вийти» — вийти'], 9], 15: [['W — педалі, Shift — сильніше, пробіл — стрибок, E — зійти', 'Стік — їхати, за край — сильніше. «Зійти» — зійти'], 8], 16: [['W — газ, S — гальмо, Shift — швидше, пробіл — стрибок, E — зійти', 'Стік угору — газ, униз — гальмо, за край — швидше'], 8], 17: [['Тебе витягають: тисни газ!', 'Тебе витягають: газуй!'], 99], 18: [['A і D — розгойдати й поставити на колеса', 'Стік ліворуч-праворуч — поставити на колеса'], 99] }");
rep("<dt>F</dt><dd>штовхнути</dd>", "<dt>Транспорт</dt><dd>E — сісти або витягти того, хто за кермом; WASD — газ, гальмо, кермо; Пробіл — ручник або стрибок; Shift — сильніше; ліва — сигнал; E — вийти, на ходу — вистрибнути</dd><dt>F</dt><dd>штовхнути</dd>");
rep("body.lock #arms{pointer-events:none}", "body.lock #arms{pointer-events:none}body.ride #touch #b-aim,body.ride #touch #b-shove,body.ride #touch #b-det{display:none}body.ride #b-arm{pointer-events:none}body.ride #am-m{font-size:26px}");
fs.writeFileSync('index.html', s); console.log('ok drive');
