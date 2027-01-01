// @ реакції натовпу на шум і гранати
import { V, set3, set4, add, sub, mul, hyp, len, clamp, qrot } from '../core/math.js';
import { TUNE, CHEST, HEAD, FARM } from '../human/rig.js';
import { DT, Sim } from './Sim.js';
import { LIFE } from '../npc/config.js';

Object.assign(Sim.prototype, {
  // постріл чи вибух: хто почув — тікає від справжнього місця, а не від гравця
  noise(p, R, by, boom) {
    this.loudAt(p, boom ? null : by);
    if (this.stage || !TUNE.life) return; for (const n of this.npcs) { const h = n.h; if (h.off || h === by || (h.agent && h.agent !== n.br) || h.nm.dead || h.ko > 0) continue; const d = hyp(h.com[0] - p[0], h.com[2] - p[2]); n.calmT = 0; if (d > R) continue; if (by && !boom && by.npc && by.npc.crew === n.crew) continue; if (n.mode === 'hands' || n.mode === 'hold' || n.mode === 'kick') continue; if (h.state !== 'stand') { n.scare(p, boom ? 6 : 4); continue; }
      if (n.mode === 'fight' && !boom && n.foe === by && n.nerve(by) > LIFE.warn) { n.wantGun(by); continue; } if (!boom && d < 3 && n.T.nerve < 0.2 && Math.random() < 0.3) { n.set('cower', 2 + Math.random()); n.from = p; continue; } n.scare(by && !boom ? by.com : p, (boom ? 5 : 3.5) + 1.5 * Math.random()); }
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
