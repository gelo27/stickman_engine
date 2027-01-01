// @ клас Walker: мозок перехожого
import { V, hyp, clamp, lerp } from '../core/math.js';
import { TUNE, PELVIS, CHEST, HEAD } from '../human/rig.js';
import { GRC, DIVE } from '../human/config.js';
import { waterAt } from '../level/water.js';
import { ELB, STY } from '../combat/config.js';
import { Brawler } from './Brawler.js';
import { freeAgent } from './freeAgent.js';
import { QUAY, LEVEL } from '../level/config.js';
import { TEMPER, LIFE, DEAL, shuffle, crewOf, armed, PACK, HURT, COW_, w_, h_low } from './config.js';

export class Walker {
  constructor(h) {
    this.own = this.drv = null; this.noV = 0; const i = Math.max(1, h.id | 0); while (DEAL.t.length < i) { const c = shuffle(['bold', 'timid', 'hot', 'calm']), y = shuffle(['box', 'street', 'wrest']); DEAL.t.push(...c); for (const t of c) DEAL.s.push(t === 'timid' ? 'coward' : y.pop()); DEAL.w.push(...shuffle(['dumb', 'smart', 'plain', Math.random() < 0.4 ? 'smart' : 'plain'])); } // у кожній четвірці є всі: вдача роздається, як карти
    this.h = h; this.t = Math.random() * 2; this.T = TEMPER[this.temper = DEAL.t[i - 1]]; h.sty = DEAL.s[i - 1]; this.wit = this.wit0 = DEAL.w[i - 1]; this.crew = crewOf(i); this.br = null; this.dl = null; this.reset(); this.deal(); h.onShoved = (by, sev) => this.hurt(by, sev); h.onGrabbed = by => { this.goal = null; this.t = Math.max(this.t, 1.2); if (by && by.player) this.hurt(by, 0.25); };
  }
  reset() { this.stow(); this.phoneOff(); this.rl_ = this.rlN = null; this.rlT = 0; if (this.it && this.it.who === this.h) this.it.who = null; this.it = null; this.pt = 0; this.luckG = Math.random(); this.sh = null; this.close = false; this.noH = this.hidT = this.pk = 0; this.luckH = Math.random(); this.goal = null; this.woke = false; this.fear = this.rage = this.left = this.lost = this.dn = this.downs = this.cool = this.think = this.aimT = this.calmT = 0; this.from = this.foe = this.who = this.pal = this.nd = this.by = null; this.mode = ''; this.slot = false; this.hurtT = 99; this.hits = 0; this.dir = null; this.dirT = 0; this.skipN = this.dvN = null; this.noT = 0; this.h.act = null; this.h.cat = null; if (this.br) { this.unbrawl(); } }
  get hot() { const m = this.mode; return !!this.br || m === 'cower' || m === 'hands' || m === 'warn' || m === 'tend' || m === 'catch' || m === 'hold' || m === 'kick' || m === 'duel' || (m === 'phpick' && this.pt > 0) || (m === 'behind' && this.close); } // справи, для яких потрібна справжня фізика
  set(m, left = 0) { if (this.mode === m) { this.left = Math.max(this.left, left); return; } if (this.br) this.unbrawl(); if ((this.mode === 'kick' || this.mode === 'catch') && this.nd && this.nd.who === this.h && !this.nd.own) this.nd.who = null; if (this.mode === 'tend' || this.mode === 'help') { if (this.who && this.who.nurse === this.h) this.who.nurse = null; this.who = null; } const h = this.h; if (this.dl !== null) this.stow(); if (this.it && this.it.who === h) this.it.who = null; this.it = null; if (this.mode === 'behind') this.sh = null; if (m === 'behind' || m === 'flee' || m === 'cower' || m === 'hands' || m === 'shelter') h.saving = null; /* рятується сам */ this.mode = m; this.left = left; this.lost = this.dn = 0; this.slot = false; h.act = null; h.guard = false; h.face = null; if (this.hot && h.w.sim) h.w.sim.free(h); }
  unbrawl() { const h = this.h; this.br = null; if (h.agent) { const g = h.gun; freeAgent(h); h.gun = g; } }
  // ---- почуття
  nerve(f) { // чи стане духу проти f саме зараз
    const h = this.h, d = hyp(f.com[0] - h.com[0], f.com[2] - h.com[2]), a = armed(f); let n = this.T.nerve - (a === 1 ? d < 2.2 ? 0.15 : 0.55 : a * 0.4) - 0.22 * this.downs - 0.25 * Math.max(0, h.pain - 0.3) - this.weak() - (h.nm.health < 0.5 ? 0.25 : 0) - ((h.dz || 0) > 0.6 ? 0.12 : 0);
    if (h.w.sim) for (const q of h.w.sim.npcs) if (q !== this && q.crew === this.crew && !q.h.off && q.mode === 'fight' && q.h.state === 'stand') n += 0.12; return n + Math.min(1.6, this.rage) * 0.25;
  }
  hurt(by, sev = 0.5) {
    const h = this.h, sim = h.w.sim; if (!by) { this.downs++; return; } /* знепритомнів: наступного разу буде обережніший */ if (h.agent && h.agent !== this.br) return; if (!by.b) return this.scare(by.com, 5); if (!TUNE.life || !sim || sim.stage) return this.scare(by.com, 4);
    if (by === h || (by.npc && by.npc.crew === this.crew)) return; this.hits = this.hurtT < 2.5 ? this.hits + 1 : 1; this.hurtT = 0; this.by = by; this.rage = Math.min(2.4, this.rage + sev * this.T.hot); if (this.mode === 'hold' || this.mode === 'kick' || this.mode === 'catch') return; this.decide(by, sev); sim.outcry(h, by);
  }
  decide(by, sev, pal) {
    if (this.wantGun(by)) return;
    const h = this.h, n = this.nerve(by) + (pal ? 0.10 : 0), d = hyp(by.com[0] - h.com[0], by.com[2] - h.com[2]); if (this.mode === 'fight' && this.foe === by && n > LIFE.warn) return;
    if (h.sty === 'coward' && !pal && n <= LIFE.go && d < 1.6 && armed(by) < 1 && !h_low(h) && this.cool <= 0 && Math.random() < 0.35) { this.fear = 0; this.set('fight', 3); this.foe = by; this.lost = this.dn = 0; this.think = 1.6; this.cool = 8; return; } /* загнаний боягуз: раз ударить — і втече */ if (n > LIFE.go) { this.fear = 0; this.set('fight', LIFE.tired * (0.7 + 0.6 * Math.random())); this.foe = by; this.lost = this.dn = 0; }
    else if (pal) this.gawk(by, 5); else if (n > LIFE.warn && armed(by) < 1 && sev < 0.8) { this.set('warn', 2.4); this.foe = by; }
    else if (d < 1.8 && (this.hits > 1 || this.T.nerve < 0.2) && Math.random() < 0.55) { this.set('cower', 1.6 + 1.6 * Math.random()); this.from = by.com; } else if (this.mode === 'cower') this.left = Math.max(this.left, 1); else this.scare(by.com, 4.5);
  }
  scare(p, t) { this.calmT = 0; if (this.mode === 'hold' || this.mode === 'kick') return; if (this.mode === 'shelter') { if (hyp(p[0] - this.h.com[0], p[2] - this.h.com[2]) > 2) { this.left = Math.max(this.left, t); return; } this.set(''); } if (this.lamed()) t = Math.max(t, 8); { const f = PACK.on && this.T.nerve > 0.4 ? this.foeAt(p) : null; if (f && (this.mode === 'duel' || this.mode === 'pick')) { if (h_low(this.h) && !this.dl) this.set(''); else { if (this.dl && f === this.foe) this.dl.sup = 1; return; } } else if (f && armed(f) === 1 && this.mode !== 'hands' && this.wantGun(f)) return; } if (this.mode === 'behind' && p === this.from && this.hurtT > 0.3) { this.left = Math.max(this.left, t); return; } if (this.mode !== 'cower' && this.mode !== 'behind' && this.tryHide(this.foeAt(p), t)) return; if (this.fear <= 0 || this.from !== p) this.dirT = 0; this.from = p; this.fear = Math.max(this.fear, t); if (this.mode !== 'cower') this.set('flee'); }
  terror() { // від кого лежачому варто відповзати: той, хто щойно бив чи цілиться, або місце, звідки страшно
    const h = this.h, a = this.hurtT < (h.lame ? 30 : 6) ? this.by : null; if (h.lame && a && !a.off && !a.nm.dead && a.state === 'stand') return a.com; if (a && !a.off && !(a.ko > 0) && !a.nm.dead && (a.state === 'stand' || a.state === 'climb') && (this.nerve(a) < LIFE.go || h.nm.health < 0.5)) return a.com; const p = this.fear > 0 ? this.from : null; return p && p[1] > -20 ? p : null;
  }
  gawk(by, t) { if (this.mode === '' || this.mode === 'watch' || this.mode === 'chat') { this.set('watch', t); this.foe = by; } }
  aimed(by) { // на нього наставили зброю, і він це бачить
    const h = this.h, d = hyp(by.com[0] - h.com[0], by.com[2] - h.com[2]); if (this.mode === 'hold' || this.mode === 'kick' || this.mode === 'catch' || h.agent && h.agent !== this.br) return; this.aimT = 0; if (this.mode === 'duel' || this.mode === 'pick') { if (this.dl && by === this.foe) this.dl.sup = Math.max(this.dl.sup, 0.5); return; } if (this.mode === 'hands') return; if (this.mode === 'behind') { this.left = Math.max(this.left, 1.5); return; } if (this.lamed() && h.state === 'stand' && this.mode !== 'cower') { if (this.mode === 'shelter') { if (d > 3) { this.left = Math.max(this.left, 1.5); return; } } else if (d > 3.5 && this.tryShelter(by.com, 4)) return; if (d < HURT.give && this.nerve(by) < LIFE.go) return this.yieldTo(by); } if (this.mode !== 'cower' && this.tryHide(by, 3)) return; if (this.nerve(by) > LIFE.go && d < 2.3 && this.rage > 0.2) { if (this.mode !== 'fight') this.decide(by, 0.5); return; }
    if (d < 5 && (this.T.nerve > 0.2 || Math.random() < 0.4)) { this.set('hands', 9); this.foe = by; } else this.scare(by.com, 3);
  }
  // ---- рух: навколо перешкод, людей, води й обривів
  steer(wx, wz, sp, skip) {
    const h = this.h, w = h.w, c = h.com, l = hyp(wx, wz); if (h.injA && h.kin && Math.max(h.limp[0], h.limp[1]) > 0.1) sp = Math.min(sp, 1.3); if (l < 0.05) { h.want[0] = h.want[1] = 0; return true; } wx /= l; wz /= l; const o = V(c[0], h.gy + 0.55, c[2]).slice(), L = Math.max(1.6, sp * 0.5), O = { skip: h, skip2: skip };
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
  update(dt, player) {
    const h = this.h, sim = w_(h); if (h.agent && h.agent !== this.br) { if (this.mode || this.br) { const a = h.agent; this.br = null; this.reset(); h.agent = a; } return; }
    if (h.grBy) { h.want[0] = h.want[1] = 0; h.look = h.grBy.b[HEAD].p; this.hurtT = 0; if (h.elb === null && h.grBy.gr && h.grBy.gr.k === 'back' && this.T.nerve > 0.5 && (this.elN = (this.elN ?? 0.8) - dt) < 0) { this.elN = lerp(ELB.npc[0], ELB.npc[1], Math.random()); h.elbow(); } return; } this.t -= dt; this.fear = Math.max(0, this.fear - dt); this.rage = Math.max(0, this.rage - 0.05 * dt); this.hurtT += dt; this.cool -= dt; this.aimT += dt; this.calmT += dt; this.noT -= dt; this.noH -= dt; if (this.br && h.agent !== this.br) this.br = null; h.helper = this.fear <= 0 && !!h.opt.kind && !this.mode;
    if (h.rd !== null) { this.wheel(dt, player, sim); return; }
    if (h.state === 'swim') { let b = null, d = 1e9; for (const e of LEVEL.exits || []) { const q = hyp(e[0] - h.com[0], e[1] - h.com[2]); if (q < d) { d = q; b = e; } } h.want = b ? [(b[0] - h.com[0]) / d * 1.2, (b[1] - h.com[2]) / d * 1.2] : [0, 1]; return; } if (h.state === 'hang') { h.want = [0, 1.2]; return; }
    if (h.passP && h !== player && (h.passPT -= dt) <= 0 && !h.stillIn(dt)) h.passP = null; if (this.rollMind(dt)) return; const m = this.mode; h.dread = h.state === 'down' || h.state === 'fall' ? this.terror() : null; if (h.state !== 'stand') { h.want[0] = h.want[1] = 0; h.act = null; if (m === 'duel') { if (h.nm.dead || h.ko > 0) { h.aim = null; if (h.gun && sim) sim.dropGun(h); this.set(''); } else if (!h.held || !this.beamed(dt)) this.lowDuel(dt); } else if (h.held && this.beamed(dt)) ; else if (this.ammo > 0 && (h.mtBy || h.dread !== null) && this.lowDraw(h.dread)) ; else if (m === 'pick') this.set(''); else if (m === 'fight') { this.slot = false; if (h.nm.dead) this.reset(); } else if (m === 'hold' || m === 'catch' || m === 'kick' || m === 'tend' || m === 'help' || m === 'hands' || m === 'warn' || m === 'cower' || m === 'behind' || m === 'phpick' || (m === 'shelter' && h.lame)) this.set(''); return; }
    if (h.nm.fire || h.nm.zap || h.held) { if (this.dl) h.aim = null; return; } if (sim && this.dodgeV(sim)) return; if (h.brd !== null) { if (this.fear > 0 || m === 'hands' || m === 'cower') h.unboard(); else return; }
    h.look = null; if (m !== 'watch' && m !== 'fight') h.face = null; if (m) { this[m](dt, player, sim); return; } if (this.own !== null && this.backTo(dt)) return; this.stroll(dt, player, sim);
  }
  dodge(T) { // з-під коліс — убік: устигає відбігти — біжить, а ні — стрибає в останню мить
    const h = this.h, c = h.com, x = c[0] - T.x, z = c[2] - T.z, d = hyp(x, z), sn = Math.sin(T.yaw), cs = Math.cos(T.yaw), f = x * sn + z * cs; if (d > 9 || f <= 0 || T.speed <= 2) return false; const l = x * cs - z * sn, s = Math.sign(l) || 1; if (Math.abs(l) > 2.6) return false; const tt = (f - DIVE.nose) / T.speed, vl = (h.vel[0] * cs - h.vel[2] * sn) * s, go = DIVE.wide - Math.abs(l); /* стільки ще лишилось до безпечного місця */
    if (T.speed > 3 && tt > 0.05 && tt < DIVE.late && go > 0 && go / Math.max(0.3, vl + 0.9) > tt - 0.1 && (h.sees([T.x, 1, T.z], -0.5) || tt < 0.4)) { let k = s; const o = V(c[0], h.gy + 0.5, c[2]).slice(), w = h.w, free = q => { const r = w.ray(o, [cs * q, 0, -sn * q], 2.4, { skip: h, skipB: T.b }); return r ? r.t : 2.4; }; if (free(k) < 1.3 && Math.abs(l) < 0.6 && free(-k) > 1.6) k = -k; if (h.kin && w.sim) w.sim.free(h); if (free(k) > 0.9 && h.dive(cs * k + sn * 0.15, -sn * k + cs * 0.15)) return true; }
    if (d > 7) return false; this.steer(cs * s, -sn * s, 3.8, null); return true; }
  stroll(dt, me, sim) { // гуляє: сам або до друзів; хто добрий — підходить до лежачого
    const h = this.h, c = h.com, pd = hyp(me.com[0] - c[0], me.com[2] - c[2]); if (pd < 4.5 && me !== h && h.sees(me.com, 0)) h.look = me.b[HEAD].p; if (sim && TUNE.life && (this.think -= dt) <= 0) { this.think = 0.7 + 0.5 * Math.random(); if (h.opt.kind && !sim.stage && this.calmT > 2.5 && this.findDown(sim)) return; if (PACK.on && !sim.stage && this.T.nerve > 0.6 && !this.ammo && this.calmT > 2) { const b = this.nearGun(5); if (b) { this.takeUp(b, null); return; } } }
    if (this.t <= 0) { this.t = 3 + Math.random() * 5; const p = Math.random() < 0.45 && sim && sim.npcs.find(q => q !== this && q.crew === this.crew && !q.h.off && q.h.state === 'stand' && hyp(q.h.com[0] - c[0], q.h.com[2] - c[2]) > 2.2), a = Math.random() * 6.28; this.goal = p ? [p.h.com[0] + Math.sin(a) * 1.3, p.h.com[2] + Math.cos(a) * 1.3] : Math.random() < 0.4 ? null : [-13 + Math.random() * 27, QUAY + 4 + Math.random() * 22]; }
    if (this.goal) { this.lost = 0; if (this.goto(this.goal[0], this.goal[1], this.cool > 0 ? 1.7 : 1.35) || this.lost > 0) { this.goal = null; this.t = Math.min(this.t, 4); } } else { h.want[0] = h.want[1] = 0; if (pd < 2.6) h.face = Math.atan2(me.com[0] - c[0], me.com[2] - c[2]); }
  }
  flee() {
    const h = this.h, p = this.from && this.danger(), c = h.com; if (!p || p[1] < -20 || this.fear <= 0) { this.set(''); this.from = null; this.goal = null; this.t = 1.5 + 2 * Math.random(); return; } const d = hyp(c[0] - p[0], c[2] - p[2]);
    { const b = this.nd; if (b && this.from === b.p && b.kind === 1 && !b.own && b.fuse < DIVE.fuse && b.fuse > 0.18 && d < DIVE.nade && this.dvN !== b) { this.dvN = b; if (h.kin && h.w.sim) h.w.sim.free(h); const u = this.dir && this.dir[0] * (c[0] - p[0]) + this.dir[1] * (c[2] - p[2]) > 0.2 * d ? this.dir : [(c[0] - p[0]) / (d || 1), (c[2] - p[2]) / (d || 1)], r = h.w.ray([c[0], h.gy + 0.5, c[2]], [u[0], 0, u[1]], 1.6, { skip: h }); if ((!r || r.t > 1) && h.dive(u[0], u[1], b.fuse + DIVE.cover)) return; } }
    if (this.lamed() && d < LIFE.safe && this.tryShelter(this.from, Math.max(3, this.fear))) return; if (d > LIFE.safe) { h.want[0] = h.want[1] = 0; h.face = Math.atan2(p[0] - c[0], p[2] - c[2]); return; } if (this.dirT <= 0.04 && this.noH <= 0 && d > 1.6 && this.tryHide(this.foeAt(this.from), Math.max(2, this.fear))) return; if ((this.dirT -= h.kin ? 0.1 : 0.0333) <= 0 && !this.escape() && d < 3.5 && this.T.nerve < 0.5) { const t = this.fear; this.set('cower', Math.min(t, 2.5)); return; } // нікуди — присідає й закриває голову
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
    if (this.foe.rd !== null) { this.foeRides(dt, this.foe); return; }
    const h = this.h, f = this.foe, x = f.com[0] - h.com[0], z = f.com[2] - h.com[2], l = hyp(x, z) || 1, up = f.state === 'stand' || f.state === 'kneel'; if (f.off || f.ko > 0 || f.nm.dead || f.lugBy || (this.left -= dt) < 0) return this.quit(); this.dn = up ? 0 : this.dn + dt; if (this.dn > 2.6 && f.state !== 'getup') return this.quit(); // лежачого не б'є
    this.lost = l > LIFE.give || Math.abs(f.com[1] - h.com[1]) > 1.3 || f.state === 'climb' || f.state === 'hang' || f.state === 'swim' ? this.lost + dt : 0; if (this.lost > 2.2) return this.quit(); if ((this.think -= dt) <= 0) { this.think = 0.4; if (this.nerve(f) < (h.injA && h.crippled() ? 0.5 : 0.28)) { this.slot = false; this.scare(f.com, 5); return; } }
    if (!this.slot) this.slot = sim.slotFree(this, f); h.look = f.b[HEAD].p;
    if (h.rsh) return; if (this.slot && !this.br && this.charge(l, f, sim)) return; if (this.slot && l < (this.br ? 2.9 : 2)) { if (!this.br) { sim.free(h); const T = STY[h.sty]; this.br = new Brawler(h, f, { rate: (this.temper === 'hot' ? 1.15 : 0.85) * T.rate, D: T.D, L: T.L, sim }); this.br.t = 0.15 + 0.4 * Math.random(); } return; }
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
