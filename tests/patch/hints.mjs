// Підказки прийомів: гра каже, що можна зробити саме зараз (тримають — вирвись, лежить під ногами — сядь зверху), і замовкає, коли це вже показано досить
import fs from 'node:fs'; let s = fs.readFileSync('index.html', 'utf8'); const rep = (a, b) => { const n = s.split(a).length - 1; if (n !== 1) throw new Error('hints: ' + n + ' збігів: ' + a.slice(0, 90)); s = s.replace(a, () => b); };
rep("  playInfo() {", `  // яка зараз нагода в бійці: 1 — ворог поруч, 2 — тримаю когось, 3 — тримають мене, 4 — сиджу зверху, 5 — хтось лежить під ногами, 6 — біжу на когось, 7 — лежу, а ворог поруч
  chance() {
    const me = this.me; if (me.grBy || me.mtBy) return 3; if (me.gr) return me.gr.mv ? 2 : me.grNear(); if (me.mt_) return 4; if (ARMS[this.pl.w].mode !== 'fist' || me.lug || me.carry || me.lugP || me.nm.dead || me.ko > 0) return 0; const up = me.state === 'stand', dn = me.state === 'down'; if (!up && !dn) return 0; let lie = false, foe = false;
    for (const h of this.humans) { if (h === me || h.off || h.kin || Math.abs(h.gy - me.gy) > 0.6) continue; const d = hyp(h.com[0] - me.com[0], h.com[2] - me.com[2]); if (d > CMB.ev.near) continue; if (h.state === 'stand' && (h.foe === me || me.fgT > 0 && d < 2.2)) foe = true; else if (d < 1.1 && !h.nm.dead && h.lying()) lie = true; }
    if (dn) return foe ? 7 : 0; if (me.vel[0] * me.vel[0] + me.vel[2] * me.vel[2] > RSH.v * RSH.v && me.rushMark(3.4)) return 6; return foe ? 1 : lie ? 5 : 0;
  },
  playInfo() {`);
rep("bw: me.bow !== null ? me.bow.d : 0,", "fg: P.on ? this.chance() : 0, bw: me.bow !== null ? me.bow.d : 0,");
// у бійці стрибок без напрямку — теж ухил: назад, від того, хто поруч
rep("const me = this.me, I = this.in, l = hyp(I.x, I.z); if (l < 0.3 || me.state !== 'stand') return false; let on = false, hit = false;", "const me = this.me, I = this.in, l = hyp(I.x, I.z); if (me.state !== 'stand') return false; let on = false, hit = false, nd = 9, nh = null;");
rep("if (d > CMB.ev.near) continue; if (h.pu && h.pu.foe === me && !h.pu.hit) on = hit = true;", "if (d > CMB.ev.near) continue; if (d < nd && h.state === 'stand') { nd = d; nh = h; } if (h.pu && h.pu.foe === me && !h.pu.hit) on = hit = true;");
rep("return on && (hit || l < 5) && me.evade(I.x, I.z); }", "if (!on) return false; if (l < 0.3) return !!nh && me.evade(me.com[0] - nh.com[0], me.com[2] - nh.com[2]); return (hit || l < 5) && me.evade(I.x, I.z); }");
// кожну підказку видно, доки її не показано вдосталь; коли тримають — щоразу
rep("  const NAME = ARMS.map(a => a.n),", `  const HINT = { 2: [['Ліва кнопка — коліном, із рухом убік — кинути. E — відпустити', 'Удар — коліном, зі стіком убік — кинути'], 9], 3: [['Тисни ліву кнопку — вирватись', 'Тисни «Удар» — вирватись'], 99], 4: [['Ліва кнопка — бити, E — встати', '«Удар» — бити, «Взяти» — встати'], 6], 5: [['Ліва кнопка — копнути, утримуй — сісти зверху, E — підняти', 'Утримуй «Удар» — сісти зверху, «Взяти» — підняти'], 9], 6: [['Ліва кнопка — збити плечем, E — в обхват, пробіл і ліва — двома ногами', 'З розбігу: «Удар» — плечем, «Взяти» — в обхват'], 7], 7: [['Ліва кнопка — ногою знизу, E — хапнути за ногу', '«Удар» — ногою знизу, «Взяти» — за ногу'], 7], 8: [['Рух до стіни і ліва кнопка — вдарити ним об неї', 'Стік до стіни і «Удар» — вдарити об неї'], 12], 9: [['Рух до краю і ліва кнопка — перекинути через нього', 'Стік до краю і «Удар» — перекинути'], 12] },
    FIGHT_ = [['Права кнопка — блок. Вчасно закрився — бий у відповідь', '«Блок» вчасно — і бий у відповідь'], ['Пробіл — ухил, із рухом — у той бік', '«Ухил» зі стіком — у той бік'], ['E впритул — захват, потім ліва — коліном чи кидок', '«Взяти» впритул — захват'], ['Ліва кнопка з кроком назад — підсічка', '«Удар» зі стіком назад — підсічка']], hint = (g, dt) => {
      const K = pl.hk || (pl.hk = { n: 0, t: 0, s: {}, g: 0, w: 0 }); if (g !== K.g) { K.w += dt; if (K.w < (g ? 0.12 : 0.6)) g = K.g; else { K.g = g; K.w = 0; } } else K.w = 0; if (!g) return ''; /* без мигтіння на межі */
      if (g === 1) { if (K.n >= FIGHT_.length) return ''; K.t += dt; const t = FIGHT_[K.n][+phone]; if (K.t > 5.5) { K.t = 0; K.n++; } return t; } const H = HINT[g], q = K.s[g] || 0; if (q > H[1]) return ''; K.s[g] = q + dt; return H[0][+phone]; };
  const NAME = ARMS.map(a => a.n),`);
rep("const tip = pl.wh ? '' : phone ? pl.moved && pl.seen ? i.ld && !pl.thr ?", "const ht = pl.wh || !(phone ? pl.moved && pl.seen : pl.lock || pl.soft) ? '' : hint(i.fg | 0, dt), tip = pl.wh ? '' : ht ? ht : phone ? pl.moved && pl.seen ? i.ld && !pl.thr ?");
rep(" : i.fo && !far && !pl.blkd ? 'Права кнопка — блок: спереду не вдарять' : pl.used", " : pl.used");
// телефон: на кнопках те, що вони зроблять зараз
rep("+ (i.bw > 0.05 ? 'b' : '') + i.c4; if (key_", "+ (i.bw > 0.05 ? 'b' : '') + (phone ? 'f' + i.fg : '') + i.c4; if (key_");
rep("if (phone) { set($('b-hit'), 'textContent', i.ld || i.gv ? 'Кинути' :", "if (phone) { set($('b-jump'), 'textContent', i.fg === 3 ? 'Вирвись' : i.fg === 1 ? 'Ухил' : 'Стрибок'); set($('b-hit'), 'textContent', i.fg === 3 ? 'Вирвись' : i.ld || i.gv ? 'Кинути' :");
rep("set($('b-grab'), 'textContent', i.ld ? 'Покласти' :", "set($('b-grab'), 'textContent', i.fg === 2 || i.fg > 7 ? 'Пусти' : i.fg === 4 ? 'Встати' : i.ld ? 'Покласти' :");
// після нокауту гравця певний час можна лише похитнути: лежати не довше, ніж грати
rep("if (this.dz >= 1) { this.blackout(this.player ? 3 :", "if (this.dz >= 1 && this.player) { const t = this.w.time; if (t >= this.koAt && t - this.koAt < 25) { this.dz = 0.95; return false; } this.koAt = t; } if (this.dz >= 1) { this.blackout(this.player ? 3 :");
rep("this.spn = 0;", "this.spn = 0; this.koAt = -99;");
// вузький екран: підказка нижче за кнопки, довгий стан — двома рядками, а не під «Налаштування»
rep("@media(pointer:coarse){#tip{bottom:auto;top:192px;", "@media(pointer:coarse) and (max-width:480px){#state{max-width:calc(100vw - 212px);font-size:20px;line-height:1.2;overflow:hidden;text-overflow:ellipsis}}@media(pointer:coarse){#tip{bottom:auto;top:212px;");
fs.writeFileSync('index.html', s); console.log('ok hints');
