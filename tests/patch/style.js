// ============================================================================
//  СТИЛІ: боксер, вуличний забіяка, борець, боягуз. І групове: один тримає ззаду, другий б'є
// ============================================================================
// P — стійка [таз, груди, нахил, крен, присід, вперед, убік, ліва кисть: назовні, вгору, вперед, права, лікті]; D, L — на якій відстані тримається й звідки б'є; rate — як часто; ev, bl — чи ухилиться, чи прикриється від удару, що летить у нього, pok — чи перехопить
// set — серії; gr — чи хапає; run — чим і як часто починає з розбігу; one — ударив і втік
const STANCE = a => { const p = Float64Array.from(GD_); a.forEach((x, i) => { p[i] = x; }); return p; };
const STY = {
  box: { D: 1.10, L: 1.62, rate: 1.25, ev: 0.34, bl: 0.42, pok: 0.10, bob: 1.8, gr: 0, run: null, set: [['jab', 'jab', 'cross'], ['jab', 'cross', 'hook'], ['jab', 'cross', 'hook', 'upper'], ['cross', 'hook'], ['jab', 'hook']], P: STANCE([-0.30, -0.46, 0.15, 0, 0.11, 0.02, 0, 0.09, 0.26, 0.27, -0.08, 0.25, 0.17, -1, -1]) },
  street: { D: 1.14, L: 1.78, rate: 1, ev: 0.10, bl: 0.14, pok: 0.03, bob: 0.7, gr: 0.08, run: { ram: 0.7, fly: 0.3, p: 0.75 }, set: [['hay', 'hook'], ['kick', 'hay'], ['hook', 'hook'], ['slap', 'hay'], ['round', 'cross'], ['hay']], P: STANCE([-0.10, -0.16, 0.04, 0.03, 0.04, 0, 0, 0.27, -0.02, 0.27, -0.29, -0.09, 0.17, -0.5, -0.4]) },
  wrest: { D: 0.98, L: 1.50, rate: 0.8, ev: 0.08, bl: 0.22, pok: 0.05, bob: 0.5, gr: 0.55, run: { tackle: 1, p: 0.6 }, set: [['hook', 'knee'], ['kick'], ['sweep'], ['cross', 'upper'], ['jab', 'knee']], P: STANCE([-0.06, -0.08, 0.34, 0, 0.17, 0.03, 0, 0.17, -0.08, 0.42, -0.17, -0.10, 0.40, -0.45, -0.45]) },
  coward: { D: 1.28, L: 1.80, rate: 0.9, ev: 0.16, bl: 0.30, pok: 0, bob: 2.2, gr: 0, run: null, one: true, set: [['slap'], ['jab'], ['kick'], ['hay']], P: STANCE([-0.06, -0.05, -0.12, 0, 0.06, -0.04, 0, 0.12, 0.27, 0.37, -0.12, 0.25, 0.33, -0.7, -0.7]) },
};
// react — за скільки помічає удар; evT — не ухиляється частіше; me — будь-який прийом, що валить гравця (підсічка, захват із кидком, розбіг), не частіше ніж раз на стільки секунд від усіх разом; gang — тримання ззаду: пауза після вдалого й невдалого, скільки пробує зайти за спину
const FIGHT = { react: [0.05, 0.16], evT: 2.5, me: 22, gang: [14.5, 5.5], flank: 3.6, dirs: 6 };
Object.assign(Brawler.prototype, {
  style() { return this.o.sim ? STY[this.h.sty] : undefined; },
  // ---- щотіку: повертає true, коли зайнятий своїм прийомом і звичайна бійка не потрібна
  styleTick(dt, f, l, nx, nz, dn, T) {
    const h = this.h, s = this.o.sim; if (h.rsh || h.ev) return true; if (h.gr) return this.holdTick(dt, f, nx, nz), true; this.react(dt, f, l, nx, nz, T); if (this.fl > 0) { if (this.flank(dt, f, l, nx, nz)) return true; }
    if (dn && !f.player && !h.pu && this.t <= 0 && h.calm > 0.6 && (h.sty === 'wrest' || h.sty === 'street') && l < 1.5 && h.mountable(f) && !this.top) { this.top = true; if (Math.random() < 0.5 && h.mountOn(f)) { this.hits = 3 + Math.random() * 4 | 0; return true; } } if (!dn) this.top = false; void s; return false;
  },
  react(dt, f, l, nx, nz, T) { // побачив замах — ухиляється чи прикривається
    const h = this.h, q = f.pu; this.evT = (this.evT || 0) - dt; if (this.bk > 0) { this.bk -= dt; h.blk = this.bk > 0 && !h.pu; if (!h.blk) this.bk = 0; }
    if (q && q !== this.seen && q.foe === h && (q.go || !q.leg && q.t > 0.03) && l < 2.6) { this.seen = q; const r = Math.random(), e = this.evT <= 0 ? T.ev : 0; this.rk = !h.sees(f.com, 0) || h.armOff[0] > 0.3 ? 0 : r < e ? 1 : r < e + T.bl ? 2 : 0; this.rt = lerp(FIGHT.react[0], FIGHT.react[1], Math.random()); }
    if (!this.rk || (this.rt -= dt) > 0) return; const k = this.rk; this.rk = 0; if (!q || q !== this.seen || q.hit) return;
    if (k === 1) { const a = Math.random(), d = Math.random() < 0.5 ? 1 : -1, w = a < 0.55 ? [nz * d, -nx * d] : a < 0.85 || h.sty !== 'box' ? [-nx + nz * d * 0.4, -nz - nx * d * 0.4] : [nx + nz * d * 0.6, nz - nx * d * 0.6]; if (h.evade(w[0], w[1])) { this.evT = FIGHT.evT; this.t = Math.min(this.t, 0.25); return; } }
    if (!h.pu || h.pu.t < h.pu.T * 0.12) { h.pu = null; h.pok = Math.random() < T.pok; h.blk = true; this.bk = 0.45 + 0.2 * Math.random(); }
  },
  // ---- серія свого стилю; повертає, чи почав
  attack(f, l, T) {
    const h = this.h, s = this.o.sim, w = f.player; if (T.gr && l < 1.25 && f.state === 'stand' && Math.random() < T.gr && (!w || s.rare('low', FIGHT.me, true)) && h.seize(f)) { if (w) s.rare('low', FIGHT.me); this.kn = 1 + Math.random() * 2 | 0; this.gt = 0; this.more = 0; return true; }
    const dz = f.dz || 0; if (dz > 0.5 || f.b[HEAD].p[1] - h.gy < 1.3 || h.ct > 0 || Math.random() < 0.12) { this.seq = null; this.more = 0; const ok = h.smart(); if (ok && !T.one) this.more = Math.random() * 2 | 0; if (ok && T.one) this.ran = true; return ok; }
    this.seq = T.set[Math.random() * T.set.length | 0]; this.sn = 0; return this.next(f);
  },
  next(f) { // наступний удар серії виростає з попереднього
    const h = this.h, q = h.pu; if (q && q.t < q.T * MV[q.kind].c) return false; if (!this.seq) return this.more > 0 && h.smart() ? (this.more--, true) : false; let k = this.seq[this.sn]; if (!k || f.state !== 'stand') return false; if (k === 'sweep' && f.player && !this.o.sim.rare('low', FIGHT.me)) k = 'kick';
    if (!h.strike(k, null, Math.random() < 0.8)) return false; this.sn++; if (STY[h.sty] && STY[h.sty].one) this.ran = true; return true;
  },
  // ---- тримає: спереду — коліно, ще одне й кидок туди, де є об що; ззаду — лише тримає
  holdTick(dt, f, nx, nz) {
    const h = this.h, g = h.gr, F = g.f, s = this.o.sim; h.want = Z2(); h.look = F.b[HEAD].p; if (g.mv || g.up < 1) return; if (g.k === 'back') { let pal = false; for (const n of s.npcs) if (n.h !== h && n.br && n.foe === F && n.h.state === 'stand' && hyp(n.h.com[0] - F.com[0], n.h.com[2] - F.com[2]) < 3) pal = true; this.al = pal ? 0 : (this.al || 0) + dt; if (this.al > 1.3) { this.al = 0; h.unseize(1); } return; }
    this.gt = (this.gt || 0) + dt; if (h.pu || g.t < 0.35 || this.gt < 0.42) return; if (this.kn > 0) { if (h.grapple(false)) { this.kn--; this.gt = 0; } return; } let b = null, bs = -1; const a0 = Math.random() * TAU;
    for (let i = 0; i < FIGHT.dirs; i++) { const a = a0 + i * TAU / FIGHT.dirs, x = Math.sin(a), z = Math.cos(a), q = h.around(F, x, z, F.player), w = q.k === 'run' ? 2.2 : q.k === 'wall' ? 3 : q.k === 'top' ? 2.4 : q.k === 'over' ? F.player && h.gy - q.y > 2.2 ? -2 : 2 : q.k === 'man' ? 1.6 : 1 + 0.6 * (x * nx + z * nz), v = w + 1.2 * Math.random(); if (v > bs) { bs = v; b = [x, z]; } } if (b) h.judo(b[0], b[1]); this.gt = 0;
  },
  topTick(dt) { // сидить зверху
    const h = this.h, m = h.mt_, f = m.f; h.look = f.b[HEAD].p; this.t -= dt; if (!m.on) return; if (this.hits <= 0 || f.ko > 0 || f.nm.dead || h.pain > 0.6) { if (this.t < -0.5) h.unmount(); return; } if (this.t <= 0 && h.pound()) { this.hits--; this.t = 0.34 + 0.3 * Math.random(); }
  },
  // ---- заходить за спину, поки інший відволікає
  flank(dt, f, l, nx, nz) {
    const h = this.h; this.fl -= dt; if (this.fl <= 0 || f.state !== 'stand' || f.grBy || f.gr || h.pu) { this.fl = 0; f.gaT = h.w.time + FIGHT.gang[1]; return false; } const F = f.fwd, bk = nx * F[0] + nz * F[2]; /* 1 — рівно за спиною */ if (l < 0.85 && bk > 0.62) { if (h.seize(f, 'back')) { f.gaT = h.w.time + FIGHT.gang[0]; this.fl = 0; this.al = 0; return true; } }
    const c = nz * F[0] - nx * F[2], s = this.fs = Math.abs(c) < 0.25 && bk < 0 ? this.fs || this.side || 1 : Math.sign(c) || 1, R = bk > 0.45 ? 0.5 : 1.35, v = clamp((l - R) * 2.6, -1.6, 2.2), t = 2.7 * (1 - smooth(0.5, 0.95, bk)); h.want = [nx * v - nz * s * t + f.vel[0] * 0.7, nz * v + nx * s * t + f.vel[2] * 0.7]; h.guard = bk < 0.3; return true;
  },
});
Object.assign(Walker.prototype, {
  // ---- розбіг: забіяка — плечем чи ногами, борець — в обхват
  charge(l, f, sim) {
    const h = this.h, T = STY[h.sty]; if (!T || !T.run || this.chN === this.foe && this.chT > h.t || l < (hyp(h.vel[0], h.vel[2]) > 2.5 ? 2.0 : 2.8) || l > 4.6 || f.state !== 'stand' || h.state !== 'stand' || h.calm < 0.7) return false; this.chN = this.foe; this.chT = h.t + 5; if (Math.random() > T.run.p || (f.player && !sim.rare('low', FIGHT.me, true)) || Math.abs(f.gy - h.gy) > 0.25) return false;
    const x = f.com[0] - h.com[0], z = f.com[2] - h.com[2], r = h.w.ray([h.com[0], h.gy + 0.55, h.com[2]], [x / l, 0, z / l], l, { skip: h, skip2: f }); if (r) return false; const k = T.run.tackle ? 'tackle' : Math.random() < T.run.ram ? 'ram' : 'fly'; if (!h.rush(k, f)) return false; if (f.player) sim.rare('low', FIGHT.me); return true;
  },
  // вдарив — і навтьоки
  bolt() { const f = this.foe; this.quit(); this.mad = 0; if (f) this.scare(f.com, 6); },
});
Object.assign(Sim.prototype, {
  rare(k, T, ask) { const R = this.rare_ || (this.rare_ = {}), t = this.w.time; if (t - (R[k] ?? -99) < T && t >= (R[k] ?? -99)) return false; if (!ask) R[k] = t; return true; }, // рідкісний прийом проти гравця: щоб не набридав
  gangs() { // двоє чи більше проти одного: хтось заходить за спину
    for (const f of this.humans) { if (f.off || f.state !== 'stand' || f.grBy || f.gr || f.gaT > this.w.time) continue; let b = null, k = 0, bs = 9, busy = false; for (const n of this.npcs) { if (!n.br || n.foe !== f || n.h.state !== 'stand') continue; k++; if (n.br.fl > 0) busy = true; if (n.h.sty === 'box' || n.h.sty === 'coward' || n.h.pu || n.h.injA) continue; const x = n.h.com[0] - f.com[0], z = n.h.com[2] - f.com[2], l = hyp(x, z) || 1, s = (x * f.fwd[0] + z * f.fwd[2]) / l + 0.2 * l; if (s < bs) { bs = s; b = n; } } if (k > 1 && b && !busy) { b.br.fl = FIGHT.flank; b.br.fs = 0; } }
  },
});
