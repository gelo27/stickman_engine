// ---- перехожий: вдача, пам'ять про кривдника, страх від справжньої небезпеки, заступництво, допомога лежачим, граната
// nerve — чи дає здачі, hot — як швидко закипає. Розум (граната): тупий ловить руками, кмітливий відкопує, звичайний тікає
const TEMPER = { bold: { nerve: 0.66, hot: 1 }, timid: { nerve: 0.10, hot: 0.4 }, hot: { nerve: 0.86, hot: 1.6 }, calm: { nerve: 0.44, hot: 0.8 } };
const LIFE = {
  go: 0.6, warn: 0.34, // з якої рішучості б'ється, з якої — лише відступає, піднявши руки в захист
  mob: 3, mobT: 2, ring: 2.5, // скільки б'ються з одним водночас (T — коли пристрій не встигає), на якій відстані чекає решта
  shot: 16, boom: 22, safe: 12, run: 4.1, jog: 2.7, // хто чує постріл і вибух, куди вже не страшно, біг і підбіг
  give: 7.5, tired: 26, // відстань, з якої облишає гонитву, і найдовша бійка, с
  help: 11, wake: 1.9, // звідки помітить лежачого, скільки його тормосить
  see: 10, hear: 4.5, blast: 6.5, // звідки бачить гранату, звідки чує, як вона дзенькнула, і де від неї страшно
  dumb: 0.8, smart: 0.9, kick: 11.5, lift: 4.4, // як часто тупий ловить, а кмітливий копає; швидкість гранати з-під ноги вперед і вгору
};
const DEAL = { t: [], w: [] }, shuffle = a => { for (let i = a.length - 1; i > 0; i--) { const j = Math.random() * (i + 1) | 0, x = a[i]; a[i] = a[j]; a[j] = x; } return a; };
const crewOf = i => { let k = 0; for (let c = 0; ; c++) { k += c % 3 === 2 ? 3 : 2; if (i <= k) return c; } }; // друзі: по двоє-троє
const armed = f => { const w = f.vis > 0 ? ARMS[f.vis].mode : ''; return GUNS[w] || f.gun ? 1 : w === 'bat' ? 0.35 : 0; };
class Walker {
  constructor(h) {
    const i = Math.max(1, h.id | 0); while (DEAL.t.length < i) { DEAL.t.push(...shuffle(['bold', 'timid', 'hot', 'calm'])); DEAL.w.push(...shuffle(['dumb', 'smart', 'plain', Math.random() < 0.4 ? 'smart' : 'plain'])); } // у кожній четвірці є всі: вдача роздається, як карти
    this.h = h; this.t = Math.random() * 2; this.T = TEMPER[this.temper = DEAL.t[i - 1]]; this.wit = this.wit0 = DEAL.w[i - 1]; this.crew = crewOf(i); this.br = null; this.reset(); h.onShoved = (by, sev) => this.hurt(by, sev); h.onGrabbed = by => { this.goal = null; this.t = Math.max(this.t, 1.2); if (by && by.player) this.hurt(by, 0.25); };
  }
  reset() { this.goal = null; this.woke = false; this.fear = this.rage = this.left = this.lost = this.dn = this.downs = this.cool = this.think = this.aimT = this.calmT = 0; this.from = this.foe = this.who = this.pal = this.nd = null; this.mode = ''; this.slot = false; this.hurtT = 99; this.hits = 0; this.dir = null; this.dirT = 0; this.skipN = null; this.noT = 0; this.h.act = null; this.h.cat = null; if (this.br) { this.unbrawl(); } }
  get hot() { const m = this.mode; return !!this.br || m === 'cower' || m === 'hands' || m === 'warn' || m === 'tend' || m === 'catch' || m === 'hold' || m === 'kick'; } // справи, для яких потрібна справжня фізика
  set(m, left = 0) { if (this.mode === m) { this.left = Math.max(this.left, left); return; } if (this.br) this.unbrawl(); if ((this.mode === 'kick' || this.mode === 'catch') && this.nd && this.nd.who === this.h && !this.nd.own) this.nd.who = null; if (this.mode === 'tend' || this.mode === 'help') { if (this.who && this.who.nurse === this.h) this.who.nurse = null; this.who = null; } const h = this.h; this.mode = m; this.left = left; this.lost = this.dn = 0; this.slot = false; h.act = null; h.guard = false; h.face = null; if (this.hot && h.w.sim) h.w.sim.free(h); }
  unbrawl() { const h = this.h; this.br = null; if (h.agent) { const g = h.gun; freeAgent(h); h.gun = g; } }
  // ---- почуття
  nerve(f) { // чи стане духу проти f саме зараз
    const h = this.h, d = hyp(f.com[0] - h.com[0], f.com[2] - h.com[2]), a = armed(f); let n = this.T.nerve - (a === 1 ? d < 2.2 ? 0.15 : 0.55 : a * 0.4) - 0.22 * this.downs - 0.25 * Math.max(0, h.pain - 0.3) - (h.nm.health < 0.5 ? 0.25 : 0) - ((h.dz || 0) > 0.6 ? 0.12 : 0);
    if (h.w.sim) for (const q of h.w.sim.npcs) if (q !== this && q.crew === this.crew && !q.h.off && q.mode === 'fight' && q.h.state === 'stand') n += 0.12; return n + Math.min(1.6, this.rage) * 0.25;
  }
  hurt(by, sev = 0.5) {
    const h = this.h, sim = h.w.sim; if (!by) { this.downs++; return; } /* знепритомнів: наступного разу буде обережніший */ if (h.agent && h.agent !== this.br) return; if (!by.b) return this.scare(by.com, 5); if (!TUNE.life || !sim || sim.stage) return this.scare(by.com, 4);
    if (by === h || (by.npc && by.npc.crew === this.crew)) return; this.hits = this.hurtT < 2.5 ? this.hits + 1 : 1; this.hurtT = 0; this.rage = Math.min(2.4, this.rage + sev * this.T.hot); if (this.mode === 'hold' || this.mode === 'kick' || this.mode === 'catch') return; this.decide(by, sev); sim.outcry(h, by);
  }
  decide(by, sev, pal) {
    const h = this.h, n = this.nerve(by) + (pal ? 0.10 : 0), d = hyp(by.com[0] - h.com[0], by.com[2] - h.com[2]); if (this.mode === 'fight' && this.foe === by && n > LIFE.warn) return;
    if (n > LIFE.go) { this.fear = 0; this.set('fight', LIFE.tired * (0.7 + 0.6 * Math.random())); this.foe = by; this.lost = this.dn = 0; }
    else if (pal) this.gawk(by, 5); else if (n > LIFE.warn && armed(by) < 1 && sev < 0.8) { this.set('warn', 2.4); this.foe = by; }
    else if (d < 1.8 && (this.hits > 1 || this.T.nerve < 0.2) && Math.random() < 0.55) { this.set('cower', 1.6 + 1.6 * Math.random()); this.from = by.com; } else if (this.mode === 'cower') this.left = Math.max(this.left, 1); else this.scare(by.com, 4.5);
  }
  scare(p, t) { this.calmT = 0; if (this.mode === 'hold' || this.mode === 'kick') return; if (this.fear <= 0 || this.from !== p) this.dirT = 0; this.from = p; this.fear = Math.max(this.fear, t); if (this.mode !== 'cower') this.set('flee'); }
  gawk(by, t) { if (this.mode === '' || this.mode === 'watch') { this.set('watch', t); this.foe = by; } }
  aimed(by) { // на нього наставили зброю, і він це бачить
    const h = this.h, d = hyp(by.com[0] - h.com[0], by.com[2] - h.com[2]); if (this.mode === 'hold' || this.mode === 'kick' || this.mode === 'catch' || h.agent && h.agent !== this.br) return; this.aimT = 0; if (this.mode === 'hands') return; if (this.nerve(by) > LIFE.go && d < 2.3 && this.rage > 0.2) { if (this.mode !== 'fight') this.decide(by, 0.5); return; }
    if (d < 5 && (this.T.nerve > 0.2 || Math.random() < 0.4)) { this.set('hands', 9); this.foe = by; } else this.scare(by.com, 3);
  }
  // ---- рух: навколо перешкод, людей, води й обривів
  steer(wx, wz, sp, skip) {
    const h = this.h, w = h.w, c = h.com, l = hyp(wx, wz); if (l < 0.05) { h.want[0] = h.want[1] = 0; return true; } wx /= l; wz /= l; const o = V(c[0], h.gy + 0.55, c[2]).slice(), L = Math.max(1.6, sp * 0.5), O = { skip: h, skip2: skip };
    const tr = a => { const x = wx * Math.cos(a) + wz * Math.sin(a), z = wz * Math.cos(a) - wx * Math.sin(a), r = w.ray(o, [x, 0, z], L, O), X = c[0] + x * 1.5, Z = c[2] + z * 1.5; let d = r ? r.t : L + 0.1; if (Z < QUAY + 1.2 || waterAt(X, Z) > h.gy - 0.2) d = 0.2; else if (d > 1.5) { const g = w.groundAt(X, Z, h.gy + 0.6, GRC); if (g.y < h.gy - 0.6) d = 0.3; } return { x, z, d }; };
    let b = tr(0); if (b.d < L) for (const a of [0.6, -0.6, 1.2, -1.2, 2, -2]) { const k = tr(a); if (k.d > b.d + 0.1) b = k; if (k.d > L) break; } if (b.d < 0.35) { h.want[0] = h.want[1] = 0; return false; } const v = b.d < 1 ? Math.min(sp, 0.7 + b.d * 1.6) : sp; h.want[0] = b.x * v; h.want[1] = b.z * v; return true;
  }
  goto(x, z, sp, stop = 0.7, skip) { const c = this.h.com, dx = x - c[0], dz = z - c[2]; if (hyp(dx, dz) < stop) { this.h.want[0] = this.h.want[1] = 0; return true; } if (!this.steer(dx, dz, sp, skip)) this.lost += 0.1; return false; }
  // звідки небезпека: від гранати, що ще летить чи котиться, тікають не від неї самої, а від місця, де вона спиниться
  danger() { const p = this.from, b = this.nd; if (!b || p !== b.p || b.kind !== 1) return p; const q = this.h.w.sim.nadeLand(b, this.h.gy, 0), k = b.p[1] - this.h.gy > 0.3 ? 0.45 : 0.6; return [q[0] + b.v[0] * k, b.p[1], q[1] + b.v[2] * k]; }
  // куди тікати: не просто «від», а туди, де справді вільно
  escape(sp) {
    const h = this.h, w = h.w, c = h.com, p = this.danger(), ax = c[0] - p[0], az = c[2] - p[2], al = hyp(ax, az) || 1, o = V(c[0], h.gy + 0.55, c[2]).slice(); let best = -9, D = null, open = 0;
    for (let k = 0; k < 10; k++) { const a = k * 0.6283 + this.t, x = Math.sin(a), z = Math.cos(a), r = w.ray(o, [x, 0, z], 5, { skip: h }), d = r ? r.t : 5; let s = (x * ax + z * az) / al * (al < 5 ? 1.6 : 1) + d * 0.24; for (const q of [1.5, 3.5]) if (q < d) { const X = c[0] + x * q, Z = c[2] + z * q; if (Z < QUAY + 1.2 || waterAt(X, Z) > h.gy - 0.2 || w.groundAt(X, Z, h.gy + 0.6, GRC).y < h.gy - 0.6) s -= q < 2 ? 3 : 1; } if (this.dir) s += 0.3 * (x * this.dir[0] + z * this.dir[1]); if (s > best) { best = s; D = [x, z]; open = d; } }
    this.dir = D; this.dirT = 0.5 + 0.3 * Math.random(); return best > 0.9 && open > 1.1;
  }
  // ---- раз на кілька тіків
  update(dt, player, truck) {
    const h = this.h, sim = w_(h); if (h.agent && h.agent !== this.br) { if (this.mode || this.br) { const a = h.agent; this.br = null; this.reset(); h.agent = a; } return; }
    this.t -= dt; this.fear = Math.max(0, this.fear - dt); this.rage = Math.max(0, this.rage - 0.05 * dt); this.hurtT += dt; this.cool -= dt; this.aimT += dt; this.calmT += dt; this.noT -= dt; if (this.br && h.agent !== this.br) this.br = null; h.helper = this.fear <= 0 && !!h.opt.kind && !this.mode;
    if (h.state === 'swim') { let b = null, d = 1e9; for (const e of LEVEL.exits || []) { const q = hyp(e[0] - h.com[0], e[1] - h.com[2]); if (q < d) { d = q; b = e; } } h.want = b ? [(b[0] - h.com[0]) / d * 1.2, (b[1] - h.com[2]) / d * 1.2] : [0, 1]; return; } if (h.state === 'hang') { h.want = [0, 1.2]; return; }
    if (h.passP && h !== player && (h.passPT -= dt) <= 0) h.passP = null; const m = this.mode; if (h.state !== 'stand') { h.want[0] = h.want[1] = 0; h.act = null; if (m === 'fight') { this.slot = false; if (h.nm.dead) this.reset(); } else if (m === 'hold' || m === 'catch' || m === 'kick' || m === 'tend' || m === 'help' || m === 'hands' || m === 'warn' || m === 'cower') this.set(''); return; }
    if (h.nm.fire || h.nm.zap || h.held) return; if (this.dodge(truck)) return;
    h.look = null; if (m !== 'watch' && m !== 'fight') h.face = null; if (m) { this[m](dt, player, sim); return; } this.stroll(dt, player, sim);
  }
  dodge(T) { const h = this.h, c = h.com, x = c[0] - T.x, z = c[2] - T.z, d = hyp(x, z), f = x * Math.sin(T.yaw) + z * Math.cos(T.yaw); if (d > 7 || f <= 0 || T.speed <= 2) return false; const s = Math.sign(x * Math.cos(T.yaw) - z * Math.sin(T.yaw)) || 1; if (Math.abs(x * Math.cos(T.yaw) - z * Math.sin(T.yaw)) > 2.6) return false; this.steer(Math.cos(T.yaw) * s, -Math.sin(T.yaw) * s, 3.8, null); return true; } // з-під коліс — убік
  stroll(dt, me, sim) { // гуляє: сам або до друзів; хто добрий — підходить до лежачого
    const h = this.h, c = h.com, pd = hyp(me.com[0] - c[0], me.com[2] - c[2]); if (pd < 4.5 && me !== h && h.sees(me.com, 0)) h.look = me.b[HEAD].p; if (sim && TUNE.life && (this.think -= dt) <= 0) { this.think = 0.7 + 0.5 * Math.random(); if (h.opt.kind && !sim.stage && this.calmT > 2.5 && this.findDown(sim)) return; }
    if (this.t <= 0) { this.t = 3 + Math.random() * 5; const p = Math.random() < 0.45 && sim && sim.npcs.find(q => q !== this && q.crew === this.crew && !q.h.off && q.h.state === 'stand' && hyp(q.h.com[0] - c[0], q.h.com[2] - c[2]) > 2.2), a = Math.random() * 6.28; this.goal = p ? [p.h.com[0] + Math.sin(a) * 1.3, p.h.com[2] + Math.cos(a) * 1.3] : Math.random() < 0.4 ? null : [-13 + Math.random() * 27, QUAY + 4 + Math.random() * 22]; }
    if (this.goal) { this.lost = 0; if (this.goto(this.goal[0], this.goal[1], this.cool > 0 ? 1.7 : 1.35) || this.lost > 0) { this.goal = null; this.t = Math.min(this.t, 4); } } else { h.want[0] = h.want[1] = 0; if (pd < 2.6) h.face = Math.atan2(me.com[0] - c[0], me.com[2] - c[2]); }
  }
  flee() {
    const h = this.h, p = this.from && this.danger(), c = h.com; if (!p || p[1] < -20 || this.fear <= 0) { this.set(''); this.from = null; this.goal = null; this.t = 1.5 + 2 * Math.random(); return; } const d = hyp(c[0] - p[0], c[2] - p[2]);
    if (d > LIFE.safe) { h.want[0] = h.want[1] = 0; h.face = Math.atan2(p[0] - c[0], p[2] - c[2]); return; } if ((this.dirT -= h.kin ? 0.1 : 0.0333) <= 0 && !this.escape() && d < 3.5 && this.T.nerve < 0.5) { const t = this.fear; this.set('cower', Math.min(t, 2.5)); return; } // нікуди — присідає й закриває голову
    if (this.dir) { this.dang = d; if (!this.steer(this.dir[0], this.dir[1], d < 7 ? LIFE.run * (0.92 + 0.16 * ((h.id | 0) % 5) / 4) : LIFE.jog)) this.dirT = 0; }
  }
  cower(dt) { const h = this.h; h.want[0] = h.want[1] = 0; h.act = COW_; if ((this.left -= dt) > 0) return; const p = this.from; this.set(''); if (p && p[1] > -20 && hyp(p[0] - h.com[0], p[2] - h.com[2]) < 6) this.scare(p, 3); }
  hands(dt) { // руки вгору, задкує
    const h = this.h, f = this.foe, x = h.com[0] - f.com[0], z = h.com[2] - f.com[2], l = hyp(x, z) || 1; if (this.aimT > 1 || (this.left -= dt) < 0 || f.off || f.state !== 'stand') { this.set(''); this.scare(f.com, 3.5); return; } h.look = f.b[HEAD].p; if (l < 6 && this.steer(x, z, 0.55, f)); else h.want[0] = h.want[1] = 0; h.act = { k: 'hands', at: f.com };
  }
  warn(dt) { // ще не б'ється: стає в захист і відступає
    const h = this.h, f = this.foe, x = h.com[0] - f.com[0], z = h.com[2] - f.com[2], l = hyp(x, z) || 1; if ((this.left -= dt) < 0 || f.state !== 'stand' || l > 4) { this.set(''); this.cool = 5; this.goal = [h.com[0] + x / l * 6, h.com[2] + z / l * 6]; this.t = 4; return; } h.look = f.b[HEAD].p; if (l < 2.3) this.steer(x, z, 0.8, f); else h.want[0] = h.want[1] = 0; h.guard = true; h.act = { k: 'warn', at: f.com };
  }
  watch(dt) { // дивиться на бійку здалеку
    const h = this.h, f = this.foe, x = h.com[0] - f.com[0], z = h.com[2] - f.com[2], l = hyp(x, z) || 1; if ((this.left -= dt) < 0 || !f || f.off) { this.set(''); return; } h.look = f.b[HEAD].p; h.face = Math.atan2(-x, -z); if (l < 3) this.steer(x, z, 1.4, null); else h.want[0] = h.want[1] = 0;
  }
  // ---- бійка: двоє-троє б'ються, решта чекає навколо
  fight(dt, me, sim) {
    const h = this.h, f = this.foe, x = f.com[0] - h.com[0], z = f.com[2] - h.com[2], l = hyp(x, z) || 1, up = f.state === 'stand' || f.state === 'kneel'; if (f.off || f.ko > 0 || f.nm.dead || f.lugBy || (this.left -= dt) < 0) return this.quit(); this.dn = up ? 0 : this.dn + dt; if (this.dn > 2.6 && f.state !== 'getup') return this.quit(); // лежачого не б'є
    this.lost = l > LIFE.give || Math.abs(f.com[1] - h.com[1]) > 1.3 || f.state === 'climb' || f.state === 'hang' || f.state === 'swim' ? this.lost + dt : 0; if (this.lost > 2.2) return this.quit(); if ((this.think -= dt) <= 0) { this.think = 0.4; if (this.nerve(f) < 0.28) { this.slot = false; this.scare(f.com, 5); return; } }
    if (!this.slot) this.slot = sim.slotFree(this, f); h.look = f.b[HEAD].p;
    if (this.slot && l < (this.br ? 2.9 : 2)) { if (!this.br) { sim.free(h); this.br = new Brawler(h, f, { rate: this.temper === 'hot' ? 1.15 : 0.85, D: 1.12, L: 1.75, sim }); this.br.t = 0.15 + 0.4 * Math.random(); } return; }
    if (this.br) this.unbrawl(); h.guard = !h.kin && l < 3.2; if (this.slot) { this.goto(f.com[0], f.com[2], l > 3 ? 3.7 : 2.2, 0.9, f); return; }
    const a = Math.atan2(-x, -z) + (h.id & 1 ? 0.5 : -0.5) * 0.6, X = f.com[0] + Math.sin(a) * LIFE.ring - h.com[0], Z = f.com[2] + Math.cos(a) * LIFE.ring - h.com[2], q = hyp(X, Z); h.face = Math.atan2(x, z); if (q > 0.35) this.steer(X, Z, Math.min(l > 4 ? 3.2 : 1.35, q * 1.6), f); else h.want[0] = h.want[1] = 0;
  }
  quit() { const h = this.h, f = this.foe; this.set(''); this.rage = Math.min(this.rage, 0.15); this.cool = 6; this.calmT = 0; if (f) { const x = h.com[0] - f.com[0], z = h.com[2] - f.com[2], l = hyp(x, z) || 1; this.goal = [h.com[0] + x / l * 5, h.com[2] + z / l * 5]; } this.t = 5; }
  // ---- допомога: підбігти, потормосити, дочекатись, доки підведеться
  findDown(sim) {
    const h = this.h, c = h.com; let b = null, bd = LIFE.help; for (const g of sim.humans) { if (g === h || g.off || g.nurse || g.lugBy || g.held || g.mourn || (g.state !== 'down' && g.state !== 'fall') || !(g.ko > 1.5 || g.nm.dead) || (this.grudge_ === g)) continue; const d = hyp(g.com[0] - c[0], g.com[2] - c[2]) - (g.npc && g.npc.crew === this.crew ? 4 : 0); if (d < bd && Math.abs(g.com[1] - h.gy) < 0.7 && waterAt(g.com[0], g.com[2]) < g.com[1] - 0.3 && (d < 3 || h.sees(g.com))) { bd = d; b = g; } }
    if (!b) return false; this.set('help', 9); this.who = b; b.nurse = h; return true;
  }
  bedside(g) { // де стати біля лежачого: збоку від грудей, з того боку, де вже стоїть, щоб не лізти через тіло
    const c = this.h.com, C = g.b[CHEST].p, H = g.b[HEAD].p, P = g.b[PELVIS].p; let x = H[0] - P[0], z = H[2] - P[2], l = hyp(x, z); const dx = c[0] - C[0], dz = c[2] - C[2], d = hyp(dx, dz) || 1; let nx = dx / d, nz = dz / d; if (l > 0.3) { x /= l; z /= l; const q = dx * -z + dz * x, k = q < 0 ? -1 : 1; nx = -z * k; nz = x * k; const al = dx * x + dz * z, far = Math.abs(q) < 0.45 && Math.abs(al) > 0.45; if (far) return [C[0] + nx * 1.0 + x * al * 0.6, C[2] + nz * 1.0 + z * al * 0.6, false]; } return [C[0] + nx * 0.55, C[2] + nz * 0.55, true];
  }
  help(dt) {
    const h = this.h, g = this.who; if (!g || g.off || g.lugBy || g.held || g.state === 'stand' || (this.left -= dt) < 0) return this.set(''); const q = this.bedside(g), x = q[0] - h.com[0], z = q[1] - h.com[2], d = hyp(x, z); h.look = g.b[HEAD].p; if (q[2] && d < 0.16 && hyp(h.vel[0], h.vel[2]) < 0.5) { this.mode = 'tend'; g.nurse = h; this.left = LIFE.wake * (0.8 + 0.5 * Math.random()) + (g.nm.dead ? 1.6 : 0); this.woke = false; h.w.sim.free(h); h.act = { k: 'tend', h: g, t: 0 }; return; }
    if (d < 1.2) h.face = Math.atan2(g.b[CHEST].p[0] - h.com[0], g.b[CHEST].p[2] - h.com[2]); if (d < 0.06) h.want[0] = h.want[1] = 0; else if (d < 1) { const v = clamp(d * 1.7, 0.12, 1.2); h.want[0] = x / d * v; h.want[1] = z / d * v; } else this.steer(x, z, d > 3 ? 2.9 : 1.35, g);
  }
  tend(dt) { // присів і тормосить; той отямився — відступає й подає руку
    const h = this.h, g = this.who; if (h.act && h.act.k === 'tend') h.act.t += dt; if (!g || g.off || g.lugBy || g.held) return this.set(''); const p = g.b[CHEST].p, x = h.com[0] - p[0], z = h.com[2] - p[2], l = hyp(x, z) || 1; h.look = g.b[HEAD].p; h.want[0] = h.want[1] = 0; if (this.woke || g.state === 'getup' || g.state === 'stand') {
      h.act = null; h.helper = true; h.face = Math.atan2(-x, -z); if (!this.woke) { this.woke = true; this.left = 6; } if (g.state === 'stand') this.left = Math.min(this.left, 1.1); if ((this.left -= dt) < 0) { this.set(''); this.goal = null; this.t = 1 + Math.random(); return; } if (l < 1.15) this.steer(x, z, 0.8, g); return; }
    if (l > 1.15) { this.mode = 'help'; this.left = 4; h.act = null; return; } if ((this.left -= dt) > 0) return; if (g.nm.dead) { g.mourn = true; this.set(''); this.goal = null; this.t = 2.5; return; } g.ko = Math.min(g.ko, 0.02); g.stun = Math.min(g.stun, 0.2); if (g.nap) g.rouse(); g.calm = Math.max(g.calm, 0.4); this.woke = true; this.left = 6; h.act = null; // отямився
  }
  // ---- граната
  catch(dt, me, sim) { // руки назустріч; саме́ взяття — у Sim.nadeTick, щотіку
    const h = this.h, q = h.cat; if (!q || q.b.kind !== 1 || q.b.own || (this.left -= dt) < 0 || q.b.touch < 0.05) { h.cat = null; this.set(''); if (this.nd && this.nd.kind === 1) this.scare(this.nd.p, 2.5); return; } h.look = q.b.p; const e = hyp(q.dx, q.dz), v = clamp(e / Math.max(0.12, q.t), 0, 2.2); h.want[0] = e > 0.05 ? q.dx / e * v : 0; h.want[1] = e > 0.05 ? q.dz / e * v : 0; h.act = { k: 'catch', at: q.b.p };
  }
  hold(dt, me, sim) { // тримає й роздивляється; хтось здогадається кинути назад, хтось — ні
    const h = this.h, b = this.nd; h.want[0] = h.want[1] = 0; if (!b || b.own !== h) { this.set(''); if (b && b.kind === 1) this.scare(b.p, 2.5); return; } h.look = b.p; h.act = { k: 'hold', at: null }; if (this.plan === 'stare' || h.lob) return; if (b.fuse < this.wake) { if (this.plan === 'drop') { sim.nadeLoose(b, [h.fwd[0] * 0.8, 0.5, h.fwd[2] * 0.8]); this.set(''); this.scare(b.p, 2.5); } else { const f = b.by && b.by !== h && !b.by.off ? b.by.com : [h.com[0] + h.fwd[0] * 9, h.gy, h.com[2] + h.fwd[2] * 9]; h.lob = { t: 0.12, s: -1, go: true, at: [f[0], h.gy, f[2]], h: null, k: 'nade', out: false, w: 0, pin: true }; } }
  }
  kick(dt, me, sim) { // підбігає й копає якнайдалі від себе та людей; промахнувся — пробує ще, доки є час
    const h = this.h, b = this.nd; if (!b || b.kind !== 1 || b.own) return this.set(''); if (b.thr === h && b.touch < 9 && b.who === h && this.done) { if (h.pu && b.fuse > 0.5) return; b.who = null; this.done = false; this.set(''); this.scare(b.p, 2); return; } if (h.pu) return;
    const v = hyp(b.v[0], b.v[2]), low = b.p[1] - h.gy < 0.35, p = sim.nadeLand(b, h.gy, 0.2), x = p[0] - h.com[0], z = p[1] - h.com[2], l = hyp(x, z) || 1, f = (x * h.fwd[0] + z * h.fwd[2]) / l; h.look = b.p; if (b.fuse < 0.28 + Math.max(0, l - 0.7) / 4 || (b.fuse < 0.75 && l > 1.6)) { b.who = null; this.set(''); this.scare(b.p, 2.5); return; } // вже не встигне
    h.face = Math.atan2(x, z); if (low && l < 1.3 && l > 0.3 && f > 0.4 && v < 7) { h.want[0] = h.want[1] = 0; if (h.punt(b, sim.clearWay(h, x / l, z / l))) return; } if (l > 0.75) this.steer(x, z, Math.min(4.2, 1 + l * 2.2), null); else if (l < 0.4) this.steer(-x, -z, 1.2, null); else h.want[0] = h.want[1] = 0;
  }
}
const COW_ = { k: 'cower', at: null }, w_ = h => h.w.sim || null;
// ---- пози, яких не було: закрити голову, руки вгору, тормосити лежачого, ловити й тримати
Object.assign(Human.prototype, {
  lifePose(X, ok) { // повертає, куди розвернутись
    const A = this.act; if (!A || !ok) return null; let at = A.at; if (A.k === 'cower') { X.dip += 0.34; X.pit += 0.62; return null; } if (A.k === 'hands') X.pit -= 0.05; else if (A.k === 'catch') X.dip += 0.07; else if (A.k === 'hold') X.pit += 0.10;
    else if (A.k === 'tend') { at = A.h.b[CHEST].p; const lo = clamp((1.0 - (at[1] - this.gy)) / 0.8, 0, 1) * smooth(1, 0.6, hyp(at[0] - this.com[0], at[2] - this.com[2])) * smooth(0, 0.8, A.t); X.dip = Math.max(X.dip, 0.36 * lo); X.pit = Math.max(X.pit, 1.05 * lo); }
    return at ? Math.atan2(at[0] - this.com[0], at[2] - this.com[2]) : null;
  },
  lifeArms(dt, used, C) {
    const A = this.act; if (!A || this.lob || this.stun > 0 || A.k === 'warn') return; const up = qrot(C.q, UP).slice(), H = this.b[HEAD], q = this.cat;
    for (let i = 0; i < 2; i++) {
      if (used[i] || this.hold[i] || this.armOff[i] > 0.4) continue; const s = i ? -1 : 1, lf = mul(this.left, s).slice(), sh = add(C.p, qrot(C.q, V(s * SHO_X, SHO_Y - 1.33, 0))).slice(); let p, k = 1.3, pole;
      if (A.k === 'cower') { p = add(H.p, add(mul(qrot(H.q, UP), 0.10), add(mul(lf, 0.075), mul(this.fwd, i ? 0.02 : -0.03)))); pole = norm(add(mul(lf, 0.6), add(mul(this.fwd, 0.7), V(0, -0.5, 0)))).slice(); }
      else if (A.k === 'hands') { p = add(sh, add(mul(lf, 0.15), add(V(0, 0.40, 0), mul(this.fwd, 0.13)))); pole = norm(add(mul(lf, 0.8), V(0, -0.6, 0))).slice(); }
      else if (A.k === 'tend') { let B = null, bd = 9; for (const k of [CHEST, UARM, UARM + 2, ABD]) { const b = A.h.b[k], d = len(sub(b.p, sh)); if (d < bd) { bd = d; B = b; } } const u = Math.sin(this.t * 13) * 0.035; p = add(B.p, add(mul(lf, 0.10), add(mul(this.fwd, -0.03 + u), V(0, 0.13 + Math.abs(u) * 0.3, 0)))); { const d = sub(p, sh).slice(), l = len(d); if (l > 0.57) p = mad(sh, d, 0.57 / l); } k = 1.1; }
      else if (A.k === 'catch') { if (!q) continue; const c = q.at, d = sub(c, sh).slice(), l = len(d) || 1, r = Math.min(0.56, l), w = smooth(0.62, 0.3, q.t); const g = add(C.p, add(mul(this.fwd, 0.26), add(mul(lf, 0.10), mul(up, 0.05)))).slice(); p = mix3(g, add(mad(sh, d, r / l), mul(lf, 0.055)), w); k = 2.2; }
      else if (A.k === 'hold') { const w = Math.sin(this.t * 2.6) * 0.02; p = add(C.p, add(mul(this.fwd, 0.31), add(mul(lf, i ? 0.02 : 0.05), V(0, (i ? 0.14 : 0.08) + w, 0)))); }
      if (!p) continue; this.armTo(i, p.slice(), 1, k, pole); used[i] = 1;
    }
  },
  punt(b, D) { // копнути саме цю річ
    this.tgt = b; this.pu = null; const ok = this.strike('punt', null, false); this.tgt = null; if (ok) { this.pu.dir = D; b.who = this; } return ok;
  },
});
Object.defineProperty(Sim.prototype, 'stage', { get() { return !!this.test && !this.test.T.life; } }); // випробування, де перехожі грають роль, а не живуть
Object.assign(Sim.prototype, {
  // постріл чи вибух: хто почув — тікає від справжнього місця, а не від гравця
  noise(p, R, by, boom) {
    if (this.stage || !TUNE.life) return; for (const n of this.npcs) { const h = n.h; if (h.off || h === by || (h.agent && h.agent !== n.br) || h.nm.dead || h.ko > 0) continue; const d = hyp(h.com[0] - p[0], h.com[2] - p[2]); n.calmT = 0; if (d > R) continue; if (n.mode === 'hands' || n.mode === 'hold' || n.mode === 'kick') continue; if (h.state !== 'stand') { n.scare(p, boom ? 6 : 4); continue; }
      if (n.mode === 'fight' && !boom && n.foe === by && n.nerve(by) > LIFE.warn) continue; if (!boom && d < 3 && n.T.nerve < 0.2 && Math.random() < 0.3) { n.set('cower', 2 + Math.random()); n.from = p; continue; } n.scare(by && !boom ? by.com : p, (boom ? 5 : 3.5) + 1.5 * Math.random()); }
  },
  outcry(v, by) { // когось б'ють: друзі заступаються, решта відходить і дивиться
    if (this.stage || !TUNE.life) return; for (const n of this.npcs) { const h = n.h; if (h === v || h === by || h.off || h.state !== 'stand' || (h.agent && h.agent !== n.br) || n.mode === 'fight' || n.mode === 'hold' || n.mode === 'kick' || n.mode === 'catch' || n.mode === 'cower') continue; const d = hyp(h.com[0] - v.com[0], h.com[2] - v.com[2]), mate = v.npc && n.crew === v.npc.crew; if (d > (mate ? 11 : 7.5) || (d > 3 && !h.sees(v.com) && !h.sees(by.com))) continue;
      if (mate) { n.rage = Math.min(2, n.rage + 0.5 * n.T.hot); n.decide(by, 0.5, true); } else if (d < 2.6 && n.T.nerve < 0.2) n.scare(by.com, 2); else if (n.fear <= 0) n.gawk(by, 4 + 3 * Math.random()); }
  },
  slotFree(n, f) { let k = 0, all = 0; const mx = this.over ? LIFE.mobT : LIFE.mob; for (const q of this.npcs) if (q !== n && q.slot && q.mode === 'fight') { all++; if (q.foe === f) k++; } return k < mx && all < mx + 1; },
  turn_(h, f) { let k = 0, a = 0; for (const q of this.npcs) if (q.h !== h && q.br && q.foe === f) { a++; if (q.h.pu) k++; } return k < (a > 1 && !f.player ? 2 : 1); }, // б'ють по черзі, а не всі разом
  // ---- граната: хто помітив, той вирішує за своїм розумом
  nadeLand(b, gy, T) { const p = b.p, v = b.v, h = p[1] - gy - 0.05; if (h > 0.25 || v[1] > 1) { const t = (v[1] + Math.sqrt(Math.max(0, v[1] * v[1] + 19.62 * Math.max(0, h)))) / 9.81, k = t + 0.15; return [p[0] + v[0] * k, p[2] + v[2] * k]; } return [p[0] + v[0] * T, p[2] + v[2] * T]; }, // де вона буде, коли до неї дійде нога
  clearWay(h, x, z) { let best = -9, D = [x, z]; for (const a of [0, 0.35, -0.35, 0.7, -0.7]) { const X = x * Math.cos(a) + z * Math.sin(a), Z = z * Math.cos(a) - x * Math.sin(a), r = this.w.ray([h.com[0], h.gy + 0.5, h.com[2]], [X, 0, Z], 10, { skip: h }); let s = (r ? r.t : 10) * 0.25 - Math.abs(a); for (const g of this.humans) if (g !== h && !g.off) { const p = g.com[0] - h.com[0], q = g.com[2] - h.com[2], t = p * X + q * Z; if (t > 0 && t < 11) s -= Math.max(0, 1 - Math.abs(p * Z - q * X) / 2.5) * (g.player ? 0.3 : 1); } if (s > best) { best = s; D = [X, Z]; } } return D; }, // бік, де людей менше й немає стіни
  nadeMinds(b) { // раз на 4 тіки
    const life = TUNE.life && !this.stage; for (const n of this.npcs) {
      const h = n.h; if (h.off || h.fz || h.state !== 'stand' || h.nm.dead || (h.agent && h.agent !== n.br) || h.held || h.lugBy || n.mode === 'hold' || n.mode === 'kick' || n.mode === 'catch' || n.skipN === b) continue; const x = b.p[0] - h.com[0], z = b.p[2] - h.com[2], d = hyp(x, z); if (d > (b.touch > 1 ? 14 : LIFE.see) || Math.abs(b.p[1] - h.com[1]) > 5) continue;
      const land = this.nadeLand(b, h.gy, 0.3), ld = hyp(land[0] - h.com[0], land[1] - h.com[2]), near = Math.min(d, ld); if (near > LIFE.blast) continue; const see = (n.nd === b && n.nt > 0.1) || h.sees(b.p) && !this.w.ray(h.kin ? [h.com[0], h.gy + 1.6, h.com[2]] : h.b[HEAD].p, mul([x, b.p[1] - h.gy - 1.6, z], 1 / hyp(x, b.p[1] - h.gy - 1.6, z)).slice(), d - 0.2, { staticOnly: true }), hear = b.touch < 0.4 && d < LIFE.hear; // помітив раз — пам'ятає
      if (!see && !hear) continue;
      if (n.nd !== b) { n.nd = b; n.nt = 0; n.luck = Math.random(); } n.nt += 4 * DT; const wit = life ? n.wit : 'plain', q = wit === 'dumb' && n.luck < LIFE.dumb && see && !b.who && b.touch > 0.3 && this.nadeComes(b, h); if (q) { if (n.nt < 0.1) continue; b.who = h; n.set('catch', q.t + 0.4); h.cat = q; h.act = { k: 'catch', at: b.p }; continue; }
      if (wit === 'smart' && n.luck < LIFE.smart && !b.who && n.nt > 0.12 && n.mode !== 'fight' && b.fuse > 0.55 + Math.max(0, ld - 0.8) / 3.6 && ld < 4.2) { b.who = h; n.done = false; n.set('kick'); continue; }
      if (n.nt > (wit === 'dumb' ? 0.7 : wit === 'smart' ? 0.2 : 0.35) && (b.touch < 1 || ld < 4)) { if (b.touch > 1 && wit === 'dumb' && b.fuse > 0.9) continue; n.scare(b.p, 2.6); }
    }
  },
  nadeComes(b, h) { // чи пролетить крізь простір, куди дістають руки, і саме спереду
    const v = b.v, s = hyp(v[0], v[2]); if (s < 2.5) return null; const x = b.p[0] - h.com[0], z = b.p[2] - h.com[2], d = hyp(x, z) || 1, t = -(x * (v[0] - h.vel[0]) + z * (v[2] - h.vel[2])) / ((v[0] - h.vel[0]) ** 2 + (v[2] - h.vel[2]) ** 2); if (t < 0.12 || t > 1.3 || (x * h.fwd[0] + z * h.fwd[2]) < 0.45 * d) return null;
    const T = Math.max(0.05, t - 0.38 / s), X = b.p[0] + v[0] * T, Y = b.p[1] + v[1] * T - 4.905 * T * T, Z = b.p[2] + v[2] * T, mx = x + (v[0] - h.vel[0]) * t, mz = z + (v[2] - h.vel[2]) * t, m = hyp(mx, mz), y = Y - h.gy; if (m > 0.35 + Math.min(1, T * 1.6) || y < 0.45 || y > 2.05) return null; return { b, t: T, at: [X, Y, Z], dx: mx, dz: mz };
  },
  nadeTick(b) { // щотіку: летить до того, хто ловить; або вже в руці. true — гранатою керує рука
    const h = b.own; if (h) {
      const n = h.npc; if (h.off || h.stun > 0 || h.state !== 'stand' || h.armOff[1] > 0.5 || h.held) { const v = h.b[FARM + 2].v; this.nadeLoose(b, [v[0], v[1] + 0.6, v[2]]); return false; }
      set3(b.p0, b.p); set4(b.q0, b.q); const F = h.b[FARM + 2], d = qrot(F.q, V(0, -1, 0)).slice(), p = h.hand(1).slice(); for (let i = 0; i < 3; i++) { b.p[i] = p[i] + d[i] * 0.045; b.v[i] = F.v[i]; } set4(b.q, F.q); for (const q of b.shapes) q.update(); if ((b.fuse -= DT) <= 0) { const at = Array.from(b.p); b.own = null; this.spend(b); if (n) n.set(''); this.blast(at); } return true;
    }
    const c = b.who; if (!c || !c.cat || c.cat.b !== b) return false; const q = c.cat, u = this.nadeComes(b, c); if (u) { q.t = u.t; set3(q.at, u.at); q.dx = u.dx; q.dz = u.dz; } else q.t = Math.max(0, q.t - DT);
    if (c.state !== 'stand' || c.stun > 0 || c.armOff[1] > 0.4) return false; const m = mul(add(c.hand(0), c.hand(1)), 0.5).slice(), w = b.v, s2 = w[0] * w[0] + w[1] * w[1] + w[2] * w[2], e = sub(m, b.p).slice(), k = clamp((e[0] * w[0] + e[1] * w[1] + e[2] * w[2]) / Math.max(1e-6, s2), 0, DT); if (Math.min(hyp(e[0] - w[0] * k, e[1] - w[1] * k, e[2] - w[2] * k)) < 0.17) { this.nadeCatch(b, c); return true; } return false;
  },
  nadeCatch(b, h) {
    const n = h.npc, j = mul(b.v, b.m).slice(); h.b[FARM].impulse(mul(j, 0.25)); h.b[FARM + 2].impulse(mul(j, 0.25)); h.b[CHEST].impulse(mul(j, 0.5)); this.detach(b); b.own = h; b.who = h; h.cat = null; b.v.fill(0); b.w.fill(0); b.asleep = false; n.nd = b; const r = Math.random(); n.plan = r < 0.45 || b.fuse < 0.75 ? 'stare' : r < 0.82 ? 'back' : 'drop'; n.wake = clamp(0.72 + 0.6 * Math.random(), 0.6, b.fuse - 0.35); n.set('hold'); h.act = { k: 'hold', at: null }; h.wpn = h.wpn | 0; this.emit('impact', Array.from(b.p), 1.6, 'nade', 1); this.caught = (this.caught || 0) + 1;
    h.onLob = (o, v, drop) => { if (b.own === h) { b.by = h; this.nadeLoose(b, drop ? [v[0] * 0.5, v[1] * 0.5, v[2] * 0.5] : v); if (!drop) { this.emit('toss', Array.from(o), 'nade', len(v), Array.from(v)); n.set(''); n.skipN = b; n.scare(Array.from(h.b[CHEST].p).map((x, i) => x + (i === 1 ? 0 : h.fwd[i] * 1.5)), 1.6); } } };
  },
  nadeLoose(b, v) { // знову в повітрі
    const h = b.own, w = this.w; if (!h) return; b.own = null; b.who = null; b.byT = 0.3; b.thr = h; h.passP = b; h.passPT = 0.35; h.lob = h.lob && !h.lob.out ? null : h.lob; set3(b.v, v); for (let i = 0; i < 3; i++) b.w[i] = (Math.random() - 0.5) * 12; if (!w.props.includes(b)) w.props.push(b); if (!w.bodies.includes(b)) w.bodies.push(b); b.updJ(); for (const q of b.shapes) q.update(); b.touch = 9; if (h.npc && h.npc.nd === b) h.npc.nd = null;
  },
});
// ---- сценки «Перехожі»: ті самі правила, що й у грі, лише обставини задано наперед
{
  const cast = (c, ...L) => { L.forEach(([t, w, k = 0], i) => { const o = c.o[i], n = o && o.npc; if (n) { n.T = TEMPER[t]; n.wit = w; n.t = 99; n.goal = null; n.kind0 = o.opt.kind; o.opt.kind = k; } }); }, end = (h, c) => { h.aim = null; h.gun = false; h.vis = 0; h.ko = 0; for (const o of c.o) { const n = o.npc; if (n) { n.reset(); n.T = TEMPER[n.temper]; n.wit = n.wit0; if (n.kind0 !== undefined) o.opt.kind = n.kind0; } } };
  const toss = (h, o, y, s) => { const S = h.w.sim; if (!S) return; const a = [h.com[0] + h.fwd[0] * 0.5, 1.75, h.com[2] + h.fwd[2] * 0.5], b = [o.com[0], y, o.com[2]], d = hyp(b[0] - a[0], b[2] - a[2]), T = d / s; S.play(); S.nade(a, [(b[0] - a[0]) / T, (b[1] - a[1]) / T + 4.905 * T, (b[2] - a[2]) / T]); };
  const g = 'Перехожі', life = true; TESTS.push(
    { id: 'lifeBack', g, life, t: 'Дає здачі', at: [30, 0, -7, 0], with: [[30.1, 0, -5.8, Math.PI]], T: 13, f(h, t, i, c) { if (i === 0) cast(c, ['hot', 'plain']); h.want = Z2(); if (i === 100 || i === 160) h.strike(i === 100 ? 'jab' : 'cross'); }, end },
    { id: 'lifeMates', g, life, t: 'Друзі заступаються', at: [30, 0, -7, 0], with: [[30.1, 0, -5.8, Math.PI], [32.4, 0, -4.2, -2.4]], T: 14, f(h, t, i, c) { if (i === 0) cast(c, ['bold', 'plain'], ['bold', 'plain']); h.want = Z2(); if (i === 100 || i === 160) h.strike(i === 100 ? 'jab' : 'cross'); }, end },
    { id: 'lifeHands', g, life, t: 'Руки вгору', at: [30, 0, -8, 0], with: [[30, 0, -4.8, Math.PI]], T: 9, f(h, t, i, c) { const o = c.o[0]; if (i === 0) { cast(c, ['calm', 'plain']); h.gun = true; h.vis = 1; } h.want = Z2(); h.aim = t < 6.5 ? { p: Array.from(o.kin ? add(o.com, V(0, 0.4, 0)) : o.b[CHEST].p), shots: 0 } : null; if (t > 1 && t < 6.5 && o.npc && o.npc.aimed && i % 4 === 0) o.npc.aimed(h); }, end },
    { id: 'lifeHelp', g, life, t: 'Допомога лежачому', at: [30, 0, -8, 0], with: [[31.5, 0, -3.5, -2.8]], T: 18, f(h, t, i, c) { if (i === 0) cast(c, ['calm', 'plain', 1]); h.want = Z2(); if (i === 60) h.blackout ? h.blackout(16) : h.knock(); }, end },
    { id: 'lifeCatch', g, life, t: 'Ловить гранату руками', at: [30, 0, -12, 0], with: [[30, 0, -4.5, Math.PI]], T: 8, f(h, t, i, c) { const o = c.o[0], n = o.npc; if (i === 0) cast(c, ['calm', 'dumb']); h.want = Z2(); if (n) n.luck = 0; if (i === 130) toss(h, o, 1.25, 11); }, end },
    { id: 'lifeKick', g, life, t: 'Відкопує гранату', at: [30, 0, -12, 0], with: [[30, 0, -4.5, Math.PI]], T: 8, f(h, t, i, c) { const o = c.o[0], n = o.npc; if (i === 0) cast(c, ['calm', 'smart']); h.want = Z2(); if (n) n.luck = 0; if (i === 130) toss(h, o, 0.05, 6.5); }, end });
}
