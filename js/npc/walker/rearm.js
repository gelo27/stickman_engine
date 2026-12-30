// @ перезаряджання, промінь тейзера чи гравігармати
import { Z3, V, sub, dot, hyp, len, norm, clamp, lerp, wrapPi, qrot } from '../../core/math.js';
import { CHEST, HEAD } from '../../human/rig.js';
import { PTB } from '../../combat/config.js';
import { PACK, TWIST_, KEEP } from '../config.js';
import { Walker } from '../Walker.js';

Object.assign(Walker.prototype, {
  rearm(D, dt) { // true — саме міняє магазин
    if (this.ammo > 0) { D.rl = 0; return false; } const h = this.h; if (h.aim && h.aim.shots > 0) return false; if (!(D.rl > 0)) { D.rl = KEEP.rl * (0.85 + 0.3 * Math.random()); D.n = 0; } D.rl -= dt; h.aim = null; if (D.rl <= 0) { D.rl = 0; this.ammo = KEEP.clip[0] + (Math.random() * (KEEP.clip[1] - KEEP.clip[0] + 1) | 0); D.cd = 0.2; return false; } return true;
  },
  beamer() { const h = this.h, S = h.w.sim, P = S && S.pl; return h.held && P && P.gv && P.gv.b.human === h ? S.me : null; }, // хто тримає його гравіпушкою
  beamed(dt) { // висить у промені: зброю дістає й стріляє в того, хто тримає; грудьми розвертається до нього
    const h = this.h, f = this.beamer(); if (!f || h.nm.dead || h.ko > 0) return false; if (!this.dl) { if (!(this.ammo > 0) || h.stun > 0 || h.calm < 0.2 || this.gunHand() < 0 || f.nm.dead || !PACK.on || h.w.sim.stage) return false; this.duelOn(f, false); } this.foe = f;
    const c = h.b[CHEST], z = qrot(c.q, V(0, 0, 1)), x = f.com[0] - c.p[0], y = f.com[2] - c.p[2], up = hyp(z[0], z[2]); if (up > 0.25 && h.calm > 0.2) { const e = wrapPi(Math.atan2(x, y) - Math.atan2(z[0], z[2])), k = clamp(e * KEEP.turn[0] - c.w[1] * KEEP.turn[1], -KEEP.turn[2], KEEP.turn[2]) * dt; for (const i of TWIST_) h.b[i].w[1] += k; } this.lowDuel(dt); return true;
  },
  lowDraw(p) { // лежить, а зброя ще в кишені: дістає її проти того, від кого відповзає
    const h = this.h, S = h.w.sim, on = h.mtBy, f = on || (p ? this.foeAt(p) : null); if (!f || !(this.ammo > 0) || this.dl || !PACK.on || !S || S.stage || h.state !== 'down' || h.nm.dead || h.ko > 0 || h.stun > 0 || !on && h.calm < 0.35 || h.held || this.gunHand() < 0 || f.nm.dead || hyp(f.com[0] - h.com[0], f.com[2] - h.com[2]) > KEEP.far || (h.agent && h.agent !== this.br)) return false; let k = 0; for (const q of S.npcs) if (q !== this && q.mode === 'duel' && !q.h.off) k++; if (k > PACK.slots && !on) return false; this.duelOn(f, false); return true;
  },
  lowDuel(dt) { // стріляє з землі: лежачи на спині, сидячи, відповзаючи
    const h = this.h, f = this.foe, D = this.dl; if (!D) return; D.cv = null; D.sup = 0; if (D.ph !== 'draw') D.ph = 'go'; if (!f || f.off || f.nm.dead) { h.aim = null; return; } D.t += dt; D.cd -= dt; this.left = Math.max(this.left, 4); if (h.mtBy && f !== h.mtBy) { this.foe = h.mtBy; return; } const air = h.held && this.beamer() !== null, l0 = hyp(f.com[0] - h.com[0], f.com[2] - h.com[2]), ok = this.pressed(dt, f, D, l0); if (!air) this.grit(dt, l0); const can = (air ? h.state === 'fall' || h.state === 'down' : h.state === 'down' || h.state === 'kneel' || h.state === 'fall' && h.grounded > 0.25 && h.st > 0.35 && len(h.vel) < 1.2) && !(h.stun > 0) && h.calm > 0.22 && !h.grBy && (air || !h.held) && !h.nm.zap && !h.nm.fire && !(h.kdn && h.kdn.k === 'push');
    if (!can) { h.aim = null; return; } if (D.ph === 'draw') { if (D.t > KEEP.T) { D.ph = 'go'; D.t = 0; h.gun = true; } return; } h.gun = true; if (h.sc && !h.sc.back) { h.sc = null; h.scT = 0; } /* ниць не вистрелиш — перевертається на спину */ if (h.armOff[h.gh] > 0.5) { h.aim = null; if (h.armOff[1 - h.gh] < 0.4 && (D.hs = (D.hs || 0) + dt) > 0.7) { D.hs = 0; h.gh = 1 - h.gh; h.aimD = null; } return; } if (this.rearm(D, dt)) return;
    const c = h.b[CHEST], T = f.kin ? [f.com[0], f.com[1] + 0.3, f.com[2]] : f.b[CHEST].p, u = [T[0] - c.p[0], T[1] - c.p[1], T[2] - c.p[2]], l = len(u) || 1, z = qrot(c.q, V(0, 0, 1)), side = (z[0] * u[0] + z[1] * u[1] + z[2] * u[2]) / l; if (side < KEEP.cos || l > KEEP.far + 4 || f.ko > 0) { h.aim = null; return; } const pb = !air && (!!h.mtBy || l < PTB.near && h.state !== 'kneel');
    if ((this.think -= dt) <= 0) { this.think = 0.25; const d = [u[0] / l, u[1] / l, u[2] / l], r = h.w.ray(Array.from(c.p), d, l - 0.2, { skip: h }), q = r && r.body.human; D.see = !r || q === f || !!q; D.lane = !q || q === f || q !== f && !(q.npc && q.npc.crew === this.crew); this.lost = D.see ? 0 : this.lost + 0.25; }
    h.look = f.b[HEAD].p; if (D.n <= 0 && D.cd <= 0) { D.n = 1 + (Math.random() * 2.6 | 0); D.cd = 0.35 + 0.8 * Math.random(); this.aimErr(D, f, pb ? 0 : l * KEEP.low); } const A = h.aim && !h.aim.pl ? h.aim : (h.aim = { h: null, p: Z3(), shots: 0 }), lead = l / 60; for (let i = 0; i < 3; i++) A.p[i] = T[i] + D.e[i] + f.vel[i] * lead; A.at = A.p; A.pb = pb; if (!ok) { A.shots = 0; return; }
    if (pb) { D.lift = 0; const m = h.muzzle(), e = dot(m.d, norm(sub(A.p, m.p))); D.jam = e < 0.8 && h.gunU > 0.7 ? (D.jam || 0) + dt : 0; if (D.jam > 0.35) { D.jam = 0; A.sw = !A.sw; h.aimB = null; } if (D.n > 0 && D.cd <= 0 && h.gunU > 0.7 && A.shots <= 0) { A.shots = 1; D.n--; this.ammo--; D.cd = lerp(PTB.cd[0], PTB.cd[1], Math.random()); } return; } // лікоть уперся — переставляє його
    { const m = h.muzzle(), e = dot(m.d, norm(sub(A.p, m.p))); D.jam = e < 0.75 && h.gunU > 0.7 ? (D.jam || 0) + dt : 0; if (e > 0.85) D.jams = 0; if (D.jam > 0.45) { D.jam = 0; D.lift = 0.5; if ((D.jams = (D.jams || 0) + 1) > 1 && h.armOff[1 - h.gh] < 0.4) { D.jams = 0; h.gh = 1 - h.gh; } h.aimB = null; h.aimD = null; } if (D.lift > 0) { D.lift -= dt; A.shots = 0; const s = h.gh ? -1 : 1, x = qrot(c.q, V(s * 0.5, 0, 1.4)); A.at = [c.p[0] + x[0] + u[0] / l * 0.4, c.p[1] + Math.max(1, x[1] + 0.6), c.p[2] + x[2] + u[2] / l * 0.4]; return; } } // рука зачепилась за землю чи за себе: спершу вгору, тоді на ціль; а як притиснута тілом — перекладає в другу
    if (D.n > 0 && D.cd <= 0 && D.see && D.lane && h.gunU > 0.75 && A.shots <= 0) { A.shots = 1; D.n--; this.ammo--; D.cd = 0.32 + 0.3 * Math.random(); }
  },
});
