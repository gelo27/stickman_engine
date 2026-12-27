// ============================================================================
//  ЗА ЧУЖОЮ СПИНОЮ: пугливий ховається від ствола чи нападника за найближчою людиною й обертається разом із нею
// ============================================================================
// R — як далеко побіжить до «щита»; gap — на якій відстані за його спиною стоїть; max — скільки ховається найдовше; peek — на скільки визирає
const HIDE = { on: 1, R: 6, gap: 0.50, max: 14, peek: 0.24, near: 1.35 };
Object.assign(Walker.prototype, {
  foeAt(p) { const S = this.h.w.sim; if (S && p) for (const q of S.humans) if (q.com === p) return q; return null; }, // чи це жива людина, а не місце вибуху
  hider(q) { const o = q.hid; return o && o.npc && o.npc.mode === 'behind' && o.npc.sh === q ? o : null; },
  canShield(q, f) { const h = this.h; if (!q || q === h || q === f || q.off || q.state !== 'stand' || q.held || q.ko > 0 || q.nm.dead || q.nm.fire || Math.abs(q.gy - h.gy) > 0.4 || hyp(q.vel[0], q.vel[2]) > 2.2) return false; const o = this.hider(q); if (o && o !== h) return false; let u = q; for (let k = 0; k < 4 && u && u.npc && u.npc.mode === 'behind'; k++) { u = u.npc.sh; if (u === h) return false; } return !(q.npc && q.npc.mode === 'flee' && q.npc.fear > 0) && !(q.npc && q.npc.crew === (f.npc ? f.npc.crew : -1)); },
  findShield(f) { // хто поруч стоїть так, що за нього можна встигнути, не пробігаючи повз нападника
    const h = this.h, S = h.w.sim, c = h.com, p = f.com, me = hyp(c[0] - p[0], c[2] - p[2]); let B = null, bs = 1e9;
    for (const q of S.humans) { if (!this.canShield(q, f)) continue; const x = q.com[0] - p[0], z = q.com[2] - p[2], l = hyp(x, z); if (l < 1.1) continue; const X = q.com[0] + x / l * HIDE.gap - c[0], Z = q.com[2] + z / l * HIDE.gap - c[2], d = hyp(X, Z); if (d > HIDE.R) continue;
      const t = d > 0.01 ? clamp(((p[0] - c[0]) * X + (p[2] - c[2]) * Z) / (d * d), 0, 1) : 0, near = hyp(c[0] + X * t - p[0], c[2] + Z * t - p[2]); if (near < 1.7 && near < me - 0.2) continue;
      const s = d + (near < 3 && near < me - 0.5 ? 1.2 : 0) + (q.npc && q.npc.mode === 'behind' ? 0.9 : 0) - (q.npc && q.npc.mode === 'fight' ? 0.6 : 0) - (this.sh === q ? 0.8 : 0); if (s >= bs) continue; if (d > 0.6 && h.w.ray(V(c[0], h.gy + 0.55, c[2]).slice(), [X / d, 0, Z / d], d, { staticOnly: true })) continue; bs = s; B = q; }
    return B;
  },
  tryHide(f, t) {
    const h = this.h, S = h.w.sim; if (!HIDE.on || !f || !f.b || !S || S.stage || this.noH > 0 || this.hurtT < 0.7 || h.state !== 'stand' || (h.agent && h.agent !== this.br)) return false; if (this.T.nerve > 0.2 && !(this.T.nerve < 0.5 && this.luckH < 0.25)) return false;
    const q = this.findShield(f); if (!q) { this.noH = 0.5; return false; } this.set('behind', t); this.sh = q; q.hid = h; this.foe = f; this.from = f.com; this.hidT = 0; this.pk = 1 + Math.random(); this.close = false; return true;
  },
  behind(dt) {
    const h = this.h, f = this.foe, c = h.com; let q = this.sh; const run = () => { const p = f.com; this.set(''); this.noH = 2.5; this.scare(p, 3); }; if (!f || f.off || f.nm.dead || f.ko > 0 || f.state === 'down') { this.set(''); this.goal = null; this.t = 1.5; return; }
    const fx = f.com[0] - c[0], fz = f.com[2] - c[2], fl = hyp(fx, fz) || 1; this.hidT += dt; if (fl < 9 && (f.aim || armed(f) === 1 && f.gunU > 0.5)) this.left = Math.max(this.left, 1.2); if ((this.left -= dt) < 0 || this.hidT > HIDE.max) return fl < 7 || this.hidT > HIDE.max ? run() : this.set(''); if (this.hurtT < 0.1 || fl < HIDE.near) return run();
    if (!this.canShield(q, f)) { if ((q = this.findShield(f)) === null) return run(); this.sh = q; q.hid = h; this.close = false; }
    let nx = q.com[0] - f.com[0], nz = q.com[2] - f.com[2]; const l = hyp(nx, nz) || 1; if (l < 0.6) return run(); nx /= l; nz /= l; const rx = c[0] - q.com[0], rz = c[2] - q.com[2], al = rx * nx + rz * nz, la = rx * nz - rz * nx, sd = la < 0 ? -1 : 1; if ((this.pk -= dt) < -0.55) this.pk = 2 + 2.5 * Math.random(); const pe = this.pk < 0 && this.close ? HIDE.peek * sd : 0;
    let X = q.com[0] + nx * HIDE.gap + nz * pe, Z = q.com[2] + nz * HIDE.gap - nx * pe; if (al < 0.15 && Math.abs(la) < 0.75 && hyp(rx, rz) < 1.6) { X = q.com[0] + nz * sd * 0.8 + nx * 0.1; Z = q.com[2] - nx * sd * 0.8 + nz * 0.1; } /* спершу обійти, а не пхатись крізь людину */ const x = X - c[0], z = Z - c[2], e = hyp(x, z), was = this.close; this.close = e < (was ? 0.7 : 0.4); if (this.close && !was && h.w.sim) h.w.sim.free(h);
    h.look = f.b[HEAD].p; if (e < 1) { const v = e < 0.035 ? 0 : clamp(e * 4.6, 0.22, 2.8) / e, om = ((q.vel[0] - f.vel[0]) * nz - (q.vel[2] - f.vel[2]) * nx) / l * HIDE.gap; /* нападник обходить — обертається разом із ним */ h.want[0] = x * v + q.vel[0] * 0.9 + nz * om; h.want[1] = z * v + q.vel[2] * 0.9 - nx * om; h.face = Math.atan2(fx, fz); } else { h.face = null; if (!this.steer(x, z, Math.min(4.1, 1.4 + e * 1.6), q)) this.lost += dt; else this.lost = Math.max(0, this.lost - dt); if (this.lost > 0.8) return run(); }
    const A = this.ha || (this.ha = { k: 'hide', at: null, h: null, e: 0 }); A.at = f.com; A.h = q; A.e = e; h.act = e < 1.1 ? A : null;
  },
});
