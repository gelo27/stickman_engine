// @ захват, кидок
import { Z2, V, add, sub, mul, mad, cross, hyp, len, norm, clamp, lerp, smooth, wrapPi, damp, qrot, qY } from '../../core/math.js';
import { PELVIS, ABD, CHEST, HEAD, FARM, THIGH, SHIN, UP } from '../../human/rig.js';
import { Human } from '../../human/Human.js';
import { waterAt } from '../../level/water.js';
import { MV } from '../moves.js';
import { CMB, GRP } from '../config.js';
import { KG } from '../../human/gaitClip.js';

Object.assign(Human.prototype, {
  grabbable(h, R) { // кого можна схопити: того, хто стоїть перед ним, або притомного лежачого
    if (!h || h === this || h.off || h.nm.dead || h.ko > 0 || h.lugBy || h.held || h.gr || h.grBy || h.mtBy || h.nm.fire || h.nm.zap || Math.abs(h.gy - this.gy) > 0.5) return 9; const st = h.state, low = st === 'down' || st === 'getup' || (st === 'fall' && h.grounded > 0.1); if (st !== 'stand' && st !== 'kneel' && !low) return 9;
    const p = low ? h.b[CHEST].p : h.com, x = p[0] - this.com[0], z = p[2] - this.com[2], l = hyp(x, z) || 1, e = this.eye, c = Math.max((x * this.fwd[0] + z * this.fwd[2]) / l, e ? (x * e[0] + z * e[1]) / l : -1); return l < (R || GRP.near) + (low ? 0.4 : 0) && (c > 0.3 || l < 0.4) ? l + (low ? 0.4 : 0) : 9;
  },
  seizeNear(R) { let b = null, bd = 8; for (const h of this.w.humans) { const d = this.grabbable(h, R); if (d < bd) { bd = d; b = h; } } return b; },
  seize(f, k = 'front') {
    if (!f || this.gr || this.grBy || this.mt_ || this.grCd > 0 || !this.able() || this.calm < 0.4 || this.holding || this.lug || this.carry || this.ev || this.rsh || this.armOff[0] > 0.4 && this.armOff[1] > 0.4 || (k === 'front' && this.grabbable(f, 1.6) > 8) || f.gr || f.grBy || f.lugBy) return false;
    if (this.pu && this.pu.t > 0.1 && !this.pu.hit) return false; const sim = this.w.sim; if (sim) { if (f.kin) sim.free(f); if (this.kin) sim.free(this); } if (f.nap) f.rouse(); this.release(); this.pu = null; this.nm.stag = null; const low = f.state !== 'stand'; f.release(); f.pu = f.act = f.kdn = f.sc = null; f.nm.stag = null; f.nm.crawl = null; if (f.saving) f.saving = null;
    this.gr = { f, k, t: 0, n: 0, esc: 0, E: f.player ? GRP.me : lerp(GRP.esc[0], GRP.esc[1], Math.random()) * (f.crippled() ? 1.5 : 1) * (1 + 0.4 * Math.min(1, f.dz || 0)), up: low ? 0 : 1, y: Math.max(0.12, f.b[CHEST].p[1] - this.gy), on: 0, mv: null, bad: 0 }; f.grBy = this; f.opn = 0; f.onShoved && f.onShoved(this, 0.35); this.onGrab && this.onGrab(); this.onHit && this.onHit(f.b[CHEST].p.slice(), 20, 'grip', f, CHEST, null, 0); return true;
  },
  unseize(push = 0) { // відпустити; push — відштовхнути
    const g = this.gr; if (!g) return; this.gr = null; this.grCd = GRP.cd; const f = g.f; if (f.grBy === this) f.grBy = null; f.grCd = Math.max(f.grCd || 0, 0.5); if (!(push > 0) || f.state !== 'stand') return; const x = f.com[0] - this.com[0], z = f.com[2] - this.com[2], l = hyp(x, z) || 1, n = [x / l, 0, z / l]; for (const [b, w] of [[CHEST, 0.6], [PELVIS, 0.4]]) { f.b[b].impulse(mul(n, 70 * push * w)); this.b[b].impulse(mul(n, -14 * push * w)); } f.nm.stagger({ ...f.nm.cfg.staggerFall, dir: n, speed: 0.6 + 0.7 * push }); this.shoveT = this.shoveT || 0;
  },
  breakFree() { // вирвався: відштовхує того, хто тримав
    const o = this.grBy; if (!o) return; const g = o.gr; o.unseize(); o.grCd = 2.2; this.grBy = null; const x = o.com[0] - this.com[0], z = o.com[2] - this.com[2], l = hyp(x, z) || 1, n = [x / l, 0, z / l]; for (const [b, w] of [[CHEST, 0.65], [PELVIS, 0.35]]) o.b[b].impulse(mul(n, 62 * w)); o.openUp(o.player ? 0.4 : 0.8); if (!o.player) o.nm.stagger({ ...o.nm.cfg.staggerFall, dir: n, speed: 1.1 }); this.ct = CMB.win; this.ctF = o; this.onHit && this.onHit(o.b[CHEST].p.slice(), 40, 'shake', o, CHEST, n, 0); void g;
  },
  struggle(a) { const o = this.grBy; if (o && o.gr && o.gr.up >= 1 && !(o.gr.mv && o.gr.mv.go)) { o.gr.esc += a; this.tug = 0.25; } }, // пручається
  // ---- той, хто тримає: повертає [куди дивитись, найбільша швидкість]
  grTick(dt, X, st, ok) {
    const g = this.gr, f = g.f, C = this.com, F = f.com; g.t += dt; this.climbCd = Math.max(this.climbCd, 0.7); let x = F[0] - C[0], z = F[2] - C[2]; const d = hyp(x, z) || 1; x /= d; z /= d; const back = g.k === 'back', D = this.pu && this.pu.t < this.pu.T * 0.6 ? GRP.pull : GRP.D[back ? 1 : 0], M = g.mv;
    if (!st || !ok || f.off || f.kin || f.grBy !== this || this.calm < 0.22 || (!M && (f.nm.dead || f.ko > 0 || d > 1.3 || (g.up >= 1 && f.state !== 'stand')))) { this.unseize(); return null; }
    if (M) return this.mvTick(dt, X, g, M); f.calm = Math.max(f.calm, 0.6); f.nm.stag = null; if (this.player) this.calm = Math.max(this.calm, 0.55); this.fgT = 0.5;
    if (g.up < 1) return this.hoist(dt, X, g, d, x, z);
    g.esc += dt / g.E * (this.pu ? 0.2 : 1) * (f.player ? 1 : 1 - 0.5 * Math.min(1, f.dz || 0)); if (g.esc >= 1) { f.breakFree(); return null; }
    // удвох: той, кого тримають, — перед грудьми (або спиною до них), куди б не йшли
    const W = this.want, wl = hyp(W[0], W[1]), yf = Math.atan2(x, z); let yaw = yf; if (wl > 0.3 && !this.pu) { const a = wrapPi(Math.atan2(W[0], W[1]) - this.yaw); if (Math.abs(a) < 2.2) yaw = wrapPi(this.yaw + clamp(a, -0.5, 0.5)); } const T0 = C[0] + this.fwd[0] * D, T1 = C[2] + this.fwd[2] * D, on = smooth(0, 0.3, g.t), v = this.vel, u = f.vel, m = f.mass; let fx = ((T0 - F[0]) * 55 - (u[0] - v[0]) * 11) * m, fz = ((T1 - F[2]) * 55 - (u[2] - v[2]) * 11) * m; const fl = hyp(fx, fz), mx = GRP.F * 1.4 * on; if (fl > mx) { fx *= mx / fl; fz *= mx / fl; }
    for (const [i, w] of [[CHEST, 0.5], [ABD, 0.2], [PELVIS, 0.3]]) { f.b[i].force(V(fx * w, 0, fz * w)); this.b[i].force(V(-fx * w * 0.35, 0, -fz * w * 0.35)); }
    X.pit += back ? -0.04 : 0.10; X.dip += 0.06; if (d > D + 0.12 && !this.pu) this.want = [W[0] + x * Math.min(1, (d - D) * 3), W[1] + z * Math.min(1, (d - D) * 3)]; return [this.pu ? yf : yaw, GRP.v];
  },
  hoist(dt, X, g, d, x, z) { // підняти лежачого за комір: нахилитись, узяти, поставити перед собою
    const f = g.f, c = f.b[CHEST], P = f.b[PELVIS], ph = c.p[1] - this.gy; g.t2 = (g.t2 || 0) + dt; const lo = clamp((1.12 - ph) / 0.85, 0, 1), px = c.p[0] - this.com[0], pz = c.p[2] - this.com[2], pd = hyp(px, pz) || 1; X.dip = 0.44 * lo; X.pit = 1.02 * lo; const near = pd < 0.62; if (!g.on && near && g.t2 > 0.28) g.on = 1; if (!g.on) { this.want = pd > 0.42 ? [px / pd * Math.min(1.8, 0.4 + pd * 2), pz / pd * Math.min(1.8, 0.4 + pd * 2)] : Z2(); if (g.t2 > 1.7) this.unseize(); return [Math.atan2(px, pz), 1.8]; }
    if (f.state !== 'fall') f.go('fall', 'піднімають'); f.grounded = 0; f.sc = null; g.y = Math.min(1.34, g.y + dt * 1.9); this.want = Z2(); const F = this.fwd, tx = this.com[0] + F[0] * 0.47, tz = this.com[2] + F[2] * 0.47, y = this.gy + g.y, k = damp(24, dt), k2 = 0.36 * smooth(0.2, 1.1, g.y);
    for (const [b, ox, oy, w] of [[CHEST, 0, 0, 1], [ABD, 0.02, -0.19, 0.7], [PELVIS, 0.05 + 0.25 * (1 - smooth(0.4, 1.0, g.y)), -k2, 0.6]]) { const B = f.b[b], q = [clamp((tx + F[0] * ox - B.p[0]) * 9, -3, 3), clamp((y + oy - B.p[1]) * 10, -2.6, 2.6), clamp((tz + F[2] * ox - B.p[2]) * 9, -3, 3)]; for (let i = 0; i < 3; i++) B.v[i] += (q[i] - B.v[i]) * k * w; B.w[0] *= 1 - 0.3 * k; B.w[1] *= 1 - 0.3 * k; B.w[2] *= 1 - 0.3 * k; } f.launched();
    f.rootSet(f.root, qY(Math.atan2(-F[0], -F[2])).slice(), 420, 40, 120 * smooth(0.4, 1, g.y)); f.rootSet(f.rootC, qY(Math.atan2(-F[0], -F[2])).slice(), 420, 40, 120 * smooth(0.3, 0.9, g.y));
    if (P.p[1] - this.gy > 0.80 && f.upC[1] > 0.8 || g.t2 > 2.2) { if (P.p[1] - this.gy > 0.62 && f.upC[1] > 0.55) { f.yaw = Math.atan2(-F[0], -F[2]); f.stood(); f.stun = 0; f.calm = 0.75; g.up = 1; g.t = 0.3; g.E = 2.2 + 1.2 * Math.random(); } else { this.unseize(); f.go('fall', 'падіння'); } } return [null, 0.5];
  },
  // ---- той, кого тримають
  grHeld(dt, X) {
    const o = this.grBy, g = o.gr; if (!g || g.f !== this || o.off || o.kin || o.state !== 'stand') { if (g && g.f === this) o.unseize(); this.grBy = null; return null; } if (g.mv && g.mv.go || g.up < 1) return null; this.evCd = Math.max(this.evCd, 0.2); this.tug = Math.max(0, (this.tug || 0) - dt); const back = g.k === 'back', x = o.com[0] - this.com[0], z = o.com[2] - this.com[2], t = this.t, a = this.stun > 0 || this.elb !== null ? 0 : (this.tug > 0 ? 1 : 0.35) * (this.player ? 0.7 : 1), W = this.want;
    if (this.player && hyp(W[0], W[1]) > 0.5) g.esc += dt * 0.22; X.tw += 0.30 * a * Math.sin(t * 13); X.roll += 0.12 * a * Math.sin(t * 9.1); X.pit += back ? -0.10 + 0.10 * a * Math.sin(t * 7) : -0.06; X.dip += 0.05; const q = o.pu; if (q && q.foe === this && !q.hit && q.kind === 'knee') X.pit += 0.62 * smooth(0.1, MV.knee.hu, q.t / q.T); this.want = [o.vel[0] * 0.95, o.vel[2] * 0.95]; this.hurry = 0.3; this.look = o.b[HEAD].p; return Math.atan2(back ? -x : x, back ? -z : z);
  },
  // ---- що робити з тим, кого тримаєш: коліно, коліно, головою; з напрямком — кидок
  grapple(big, dir) {
    const g = this.gr, f = g.f, w = dir || (hyp(this.want[0], this.want[1]) > 0.5 ? this.want : null); if (g.mv || g.up < 1 || g.t < 0.12 || this.pu && this.pu.t < this.pu.T * MV[this.pu.kind].c) return false; if (w) return this.judo(w[0], w[1]);
    if (this.pu) this.pu = null; const k = g.k === 'back' ? 'knee' : big || g.n % 3 === 2 ? 'headb' : 'knee', f0 = this.foe; this.foe = f; this.punchCd = 0; const ok = this.strike(k, null, true); this.foe = f0; if (ok) { g.n++; g.esc = Math.max(0, g.esc - (f.player ? 0 : 0.12)); } return ok;
  },
  headHit(q) { // лоб летить у лоб
    const M = MV[q.kind], f = q.foe, u = q.t / q.T; if (!f || q.hit || q.dg || u < M.a || u > M.U[M.h + 1] + 0.05) return; const A = this.b[HEAD], B = f.b[HEAD], e = sub(B.p, A.p), d = len(e) || 1, n = mul(e, 1 / d).slice(), F = 420 * this.calm; A.force(mul(n, F)); this.b[CHEST].force(mul(n, -F * 0.6)); f.b[CHEST].force(mul(n, -F * 0.5)); if (d > 0.29 && !(u > M.hu + 0.05 && d < 0.46)) return;
    q.hit = true; q.hs = M.hs; q.pk = M.v; this.blow(f, HEAD, mad(A.p, n, d * 0.5).slice(), norm(V(n[0], 0.05, n[2])).slice(), M.J * this.oomph(q), q); A.impulse(mul(n, -9));
  },
  // ---- оточення в напрямку кидка
  around(f, dx, dz, near) {
    const w = this.w, gy = this.gy, nx = f.com[0] - this.com[0], nz = f.com[2] - this.com[2], nl = hyp(nx, nz) || 1, side = (nx * dx + nz * dz) / nl, B = side > -0.3 ? f.com : this.com, O = { skip: this, skip2: f }, at = (y, L) => { const r = w.ray(V(B[0], gy + y, B[2]).slice(), V(dx, 0, dz).slice(), L, O); return r && !(r.body && r.body.human) && !(r.body && r.body.im && r.body.m < 45) ? r : null; };
    const hi = at(1.42, GRP.wall), mid = at(0.95, GRP.wall); if (hi && mid && hi.n[0] * dx + hi.n[2] * dz < -0.45) return { k: 'wall', t: Math.min(hi.t, mid.t), p: hi.p.slice(), n: hi.n.slice() };
    const lows = [at(0.42, 1.25), at(0.68, 1.25), mid].filter(Boolean), G = s => w.groundAt(B[0] + dx * s, B[2] + dz * s, gy + 1.5, KG).y - gy; if (lows.length) { const r = lows.reduce((a, b) => a.t < b.t ? a : b), h = G(r.t + 0.05), h2 = G(r.t + 0.12), H = Math.max(h, h2); if (H > GRP.top[0] && H < GRP.top[1] && Math.abs(r.n[0] * dx + r.n[2] * dz) > 0.35) { let e = 0; for (let s = 0.15; s < 2.4; s += 0.15) { e = s; if (G(r.t + s) < H - 0.25) break; } const cl = w.ray(V(B[0], gy + H + 0.45, B[2]).slice(), V(dx, 0, dz).slice(), r.t + 1.2, O); if (cl && !(cl.body && cl.body.human)) { if (H > 0.8 && r.t < GRP.wall) return { k: 'wall', t: r.t, p: r.p.slice(), n: r.n.slice() }; } else return e < GRP.thin ? { k: 'over', t: r.t, H, e, y: G(r.t + e + 0.35) } : { k: 'top', t: r.t, H }; } }
    for (const s of [0.6, 0.9, 1.2, 1.5]) { const y = G(s), W = waterAt(B[0] + dx * s, B[2] + dz * s) - gy; if (y < -0.7 || W > y + 0.3) { if (y < -0.7 || W > -9) return { k: 'over', t: s, H: 0, e: 0.3, y: Math.max(y, W) }; } if (y > 0.4) break; }
    let m = null, bd = GRP.man; for (const h of w.humans) { if (h === this || h === f || h.off || h.ko > 0 || h.nm.dead || h.state !== 'stand' || (h.npc && this.npc && h.npc.crew === this.npc.crew) || Math.abs(h.gy - gy) > 0.5) continue; const x = h.com[0] - this.com[0], z = h.com[2] - this.com[2], l = hyp(x, z) || 1; if (l > 0.8 && l < bd && (x * dx + z * dz) / l > 0.82) { bd = l; m = h; } } const up = w.ray(V(B[0], gy + 1.2, B[2]).slice(), UP, 1.2, O); const r = near ? null : this.afar(at, G); if (r && (!m || r.t < bd)) return r; return m ? { k: 'man', h: m, t: bd } : { k: 'hip', t: 9, up: up ? up.t : 9 };
  },
  // далі, ніж дістати рукою: стіна, капот, край — туди його можна дотягти з розгону, якщо дорога рівна
  grNear() { // що є поруч, коли тримаєш: 8 — стіна чи капот, 9 — перила чи край; за раз один напрямок із восьми
    const g = this.gr, t = this.w.time, a = (g.wi = ((g.wi || 0) + 3) % 8) * Math.PI / 4, q = this.around(g.f, Math.sin(a), Math.cos(a)), k = q.to || q.k; if (k === 'wall' || k === 'top') g.w8 = t; else if (k === 'over') g.w9 = t; return t - (g.w8 ?? -9) < 0.5 ? 8 : t - (g.w9 ?? -9) < 0.5 ? 9 : 2;
  },
  afar(at, G) {
    const hi = at(1.42, GRP.far), mid = at(0.95, GRP.far); let t = 0, to = ''; if (hi && mid && Math.abs(hi.t - mid.t) < 0.4) { t = Math.min(hi.t, mid.t); to = 'wall'; } else { const L = [mid, at(0.68, GRP.far), at(0.42, GRP.far)].filter(Boolean); if (L.length) { t = Math.min(...L.map(r => r.t)); const H = Math.max(G(t + 0.05), G(t + 0.12)); if (H > GRP.top[0] && H < GRP.top[1]) to = 'top'; } }
    const L = to ? t - 0.25 : 2.7; for (let s = 0.4; s < L; s += 0.35) { const y = G(s); if (y < -0.7 && s > 1.4) return { k: 'run', to: 'over', t: s }; if (Math.abs(y) > 0.2) return null; } return to ? { k: 'run', to, t } : null;
  },
  judo(dx, dz) { // кидок: куди вказав, а чим закінчиться — вирішує те, що там стоїть
    const g = this.gr; if (!g) return false; const f = g.f, l = hyp(dx, dz) || 1; let q = this.around(f, dx /= l, dz /= l, f.player); /* гравця до стіни не тягнуть */ if (this.player && q.k === 'hip') for (const s of GRP.snap) { const c = Math.cos(s), n = Math.sin(s), x = dx * c + dz * n, z = dz * c - dx * n, p = this.around(f, x, z); if (p.k !== 'hip') { q = p; dx = x; dz = z; break; } } /* трохи повз стіну — усе одно об стіну */ if (q.k === 'man') { const x = q.h.com[0] - this.com[0], z = q.h.com[2] - this.com[2], e = hyp(x, z) || 1; dx = x / e; dz = z / e; } this.pu = null; g.mv = { k: q.k, q, d: [dx, 0, dz], t: 0, go: false, w: q.k === 'wall' ? 0.26 : q.k === 'top' ? 0.20 : GRP.wind, y0: this.yaw, hit: false }; f.pu = null; this.onSwing && this.onSwing('hay'); if (this.w.sim && f.npc) f.npc.throwN = (f.npc.throwN || 0) + 1; return true;
  },
  // поле швидкостей: усе тіло летить як одне ціле — центр зі швидкістю v, оберт w
  sway(v, w, k) { const c = this.com.slice(); for (const b of this.b) { const r = sub(b.p, c), t = cross(w, r); for (let i = 0; i < 3; i++) { b.v[i] += (v[i] + t[i] - b.v[i]) * k; b.w[i] += (w[i] - b.w[i]) * k * 0.7; } } this.launched(); },
  mvTick(dt, X, g, M) {
    const f = g.f, d = M.d, q = M.q, k = damp(34, dt); M.t += dt; f.calm = Math.max(f.calm, 0.4); f.nm.stag = null; if (this.player) this.calm = Math.max(this.calm, 0.6); this.fgT = 0.6; this.want = Z2(); const yd = Math.atan2(d[0], d[2]), wind = M.w;
    if (q.k === 'run') return this.drive(dt, X, g, M); if (!M.go) { // замах: підсісти під нього й розвернутись
      const u = clamp(M.t / wind, 0, 1), hip = q.k === 'hip' || q.k === 'over' || q.k === 'man', D = hip ? 0.27 : 0.36, x = f.com[0] - this.com[0], z = f.com[2] - this.com[2], l = hyp(x, z) || 1; const bk = q.k === 'wall' ? Math.sin(Math.PI * Math.min(1, u * 0.62)) : 0; X.dip = (hip ? 0.25 : 0.12) * u; X.pit = (hip ? 0.20 : -0.05) * u - 0.22 * bk; if (bk) this.want = [-d[0] * 1.3 * bk, -d[2] * 1.3 * bk]; /* відтягнув — і з розмаху */ for (const [i, w] of [[CHEST, 0.45], [ABD, 0.2], [PELVIS, 0.35]]) { const e = (l - D) * 60, F = clamp(-e * f.mass * w, -320 * w, 320 * w); f.b[i].force(V(x / l * F, 0, z / l * F)); this.b[i].force(V(-x / l * F * 0.4, 0, -z / l * F * 0.4)); }
      if (M.t >= wind) this.mvGo(M, f); return [hip ? yd : Math.atan2(x, z), 0.8];
    }
    const t = M.t, out = add(this.b[CHEST].p, mul(d, 0.35)); void out; let end = false; f.grounded = 0;
    if (q.k === 'wall') { // головою й плечима — об стіну
      const H = f.b[HEAD], Cn = f.b[CHEST], n = q.n, gap = b => (b.p[0] - q.p[0]) * n[0] + (b.p[2] - q.p[2]) * n[2], v = M.run ? 6.3 : 5.4, ks = damp(26, dt); X.pit = 0.30; X.dip = 0.05; this.want = [d[0] * 1.6, d[2] * 1.6]; for (const [b, m] of [[H, 1.1], [Cn, 1], [f.b[ABD], 0.8], [f.b[PELVIS], 0.62]]) { b.v[0] += (d[0] * v * m - b.v[0]) * ks; b.v[2] += (d[2] * v * m - b.v[2]) * ks; b.v[1] += (0.2 - b.v[1]) * ks * 0.5; } f.launched();
      if (gap(H) < 0.19 || gap(Cn) < 0.15 || t > 0.5) { end = true; if (t <= 0.5) this.smash(f, H.p, mul(n, -1).slice(), M.run ? 1.2 : 1, 'wall'); }
    } else if (q.k === 'top') { // головою й спиною — на капот чи стіл
      const y = this.gy + q.H, B = M.c0, T = 0.34, u = clamp(t / T, 0, 1), px = B[0] + d[0] * (q.t + 0.42), pz = B[2] + d[2] * (q.t + 0.42), ks = damp(24, dt); X.pit = 0.55 * u; X.dip = 0.06; this.want = [d[0] * 1.1, d[2] * 1.1]; const arc = 0.28 * Math.sin(Math.PI * Math.min(1, u * 1.1));
      for (const [i, off, hy] of [[HEAD, 0.28, 0.13], [CHEST, 0.02, 0.12], [ABD, -0.18, 0.12], [PELVIS, -0.38, 0.10]]) { const b = f.b[i], tx = px + d[0] * off, tz = pz + d[2] * off, ty = y + hy + arc, s = Math.max(0.05, T - t); b.v[0] += (clamp((tx - b.p[0]) / s, -6, 6) - b.v[0]) * ks; b.v[1] += (clamp((ty - b.p[1]) / s, -5, 5) - b.v[1]) * ks; b.v[2] += (clamp((tz - b.p[2]) / s, -6, 6) - b.v[2]) * ks; } f.launched(); if (t >= T) { end = true; for (const b of f.b) b.v[1] -= 1.6; this.smash(f, f.b[HEAD].p, [d[0] * 0.3, -0.95, d[2] * 0.3], 0.9, 'top'); }
    } else { // через стегно, через перила, на іншого
      const hip = q.k === 'hip', man = q.k === 'man', T = hip ? GRP.hip : man ? 0.26 : 0.34, u = clamp(t / T, 0, 1), ax = cross(UP, d).slice(), c = M.c0, by = M.by; let v, w; if (hip) { const e = smooth(0, 1, u), vx = 6 * u * (1 - u), ex = by[0] + d[0] * 0.92 - c[0], ez = by[2] + d[2] * 0.92 - c[2], y1 = this.gy + 0.24 - c[1]; void e; v = [ex / T * vx, (y1 * 2 * u + (q.up < 1.1 ? 0.08 : 0.34) * Math.PI * Math.cos(Math.PI * u)) / T, ez / T * vx]; w = mul(ax, 4.6 / T).slice(); X.pit = 0.25 + 0.85 * smooth(0, 0.7, u); X.dip = 0.20 * (1 - u * 0.4); }
      else if (man) { const s = clamp((q.t - 0.5) * 2.4, 3.6, 6.2); v = [d[0] * s, 2.0, d[2] * s]; w = mul(ax, 5).slice(); X.pit = 0.25 + 0.5 * u; X.dip = 0.12; } else { const hh = Math.max(0, q.H + 0.45 - (c[1] - this.gy)), vy = Math.sqrt(2 * 9.81 * (hh + 0.14)), L = q.t + q.e + 0.6, tf = 2 * vy / 9.81, vh = clamp(L / tf, 2.2, 4.0); v = [d[0] * vh, vy - 9.81 * t, d[2] * vh]; w = mul(ax, 5.2).slice(); X.pit = 0.15 + 0.35 * u; X.dip = 0.10 * (1 - u); }
      f.sway(v, w, k * smooth(0, 0.06, t + 0.02)); if (t >= T) { end = true; if (hip) this.smash(f, f.com, [0, -1, 0], 0.62, 'hip'); else { const s = this.w.sim; if (s && man) s.thrown(f.b[CHEST]); f.stun = Math.max(f.stun, f.player ? 0 : 0.4); this.shoved_(f, 0.7); f.harm(0.05, 'груди'); this.onSwing && this.onSwing('kick'); } }
    } if (end) { this.unseize(); this.grCd = 0.7; } return [yd, 1.8];
  },
  mvGo(M, f) { M.go = true; M.t = 0; M.c0 = f.com.slice(); f.go('fall', 'летить'); f.why = 'throw'; f.auto[0] = f.auto[1] = 2; f.nm.flu = 4; this.passBy = f; this.passT = 0.7; M.fw = f.fwd.slice(); M.by = this.com.slice(); },
  drive(dt, X, g, M) { // тягне за груди бігом, доки не буде об що вдарити; не дотяг — кидає через стегно
    const f = g.f, d = M.d, B = this.com, v = this.vel, e = smooth(0, 0.22, M.t), ks = damp(24, dt) * smooth(0, 0.12, M.t); if (!M.on) { M.on = true; M.n = 0; f.go('fall', 'тягнуть'); f.why = 'throw'; f.auto[0] = f.auto[1] = 2; f.nm.flu = 3; } this.passBy = f; this.passT = 0.7; f.grounded = 0; f.st = 0; X.pit = 0.17 * e; X.dip = 0.06 * e; this.want = [d[0] * GRP.run * e, d[2] * GRP.run * e];
    for (const [i, off, y] of [[HEAD, 0.44, 1.52], [CHEST, 0.45, 1.24], [ABD, 0.40, 1.03], [PELVIS, 0.34, 0.86]]) { const b = f.b[i], ex = B[0] + d[0] * off - b.p[0], ey = this.gy + y - b.p[1], ez = B[2] + d[2] * off - b.p[2]; b.v[0] += (v[0] + clamp(ex * 13, -4.5, 4.5) - b.v[0]) * ks; b.v[1] += (clamp(ey * 12, -2.5, 2.5) - b.v[1]) * ks; b.v[2] += (v[2] + clamp(ez * 13, -4.5, 4.5) - b.v[2]) * ks; }
    M.ph = (M.ph || 0) + dt * 15 * e; const kl = ks * 0.75; for (let i = 0; i < 2; i++) { const a = M.ph + i * Math.PI, s = Math.sin(a), up = Math.max(0, Math.cos(a)), w = i ? -0.10 : 0.10; /* задкує, ледь устигаючи переставляти ноги */
      for (const [b, off, y] of [[f.b[THIGH + 2 * i], 0.34 + 0.09 * s, 0.64 + 0.05 * up], [f.b[SHIN + 2 * i], 0.32 + 0.27 * s, 0.27 + 0.13 * up]]) { const ex = B[0] + d[0] * off - d[2] * w - b.p[0], ey = this.gy + y - b.p[1], ez = B[2] + d[2] * off + d[0] * w - b.p[2]; b.v[0] += (v[0] + clamp(ex * 16, -4.5, 4.5) - b.v[0]) * kl; b.v[1] += (clamp(ey * 15, -3.5, 3.5) - b.v[1]) * kl; b.v[2] += (v[2] + clamp(ez * 16, -4.5, 4.5) - b.v[2]) * kl; } } f.launched();
    if (M.n++ % 4 === 0 && M.t > 0.2) { const q = this.around(f, d[0], d[2], true); if (q.k !== 'hip' && q.k !== 'man') { M.k = q.k; M.q = q; M.run = true; this.mvGo(M, f); return [Math.atan2(d[0], d[2]), GRP.run]; } } if (M.t > GRP.runT || M.t > 0.45 && v[0] * d[0] + v[2] * d[2] < 0.5) { M.k = 'hip'; M.q = { k: 'hip', t: 9, up: 9 }; M.t = 0; M.w = 0.1; }
    return [Math.atan2(d[0], d[2]), GRP.run];
  },
  shoved_(f, s) { f.onShoved && f.onShoved(this, s); },
  smash(f, p, n, s, k) { // вдарили ним об щось
    const me = f.player; this.onHit && this.onHit(Array.from(p), 90 * s, k === 'hip' ? 'slam' : 'crash', f, k === 'hip' ? CHEST : HEAD, n, 0); f.pain = Math.min(1.2, f.pain + 0.35 * s); const dead = f.harm(0.17 * s * (this.eye ? 1.25 : 1), k === 'hip' ? 'груди' : 'голова'); if (!dead && f.daze((k === 'hip' ? 0.5 : 0.85) * s * (me ? 0.5 : 1))) { this.shoved_(f, 1); return; } f.stun = Math.max(f.stun, me ? 0.1 : 0.45 + 0.6 * s); f.calm = Math.min(f.calm, 0.25); if (f.state === 'stand') f.knock(); this.shoved_(f, 0.8);
  },
  // ---- руки: один тримає за груди чи за лікті, другий чіпляється за його руки або його руки заведені назад
  seizeArms(used) {
    const g = this.gr, f = g.f, C = f.b[CHEST]; if (this.stun > 0) return; const M = g.mv, tight = M || g.up < 1; for (let i = 0; i < 2; i++) { if (used[i] || this.armOff[i] > 0.4) continue; const s = i ? -1 : 1; let p; if (g.k === 'back') { const e = f.b[FARM + i * 2]; p = add(e.p, qrot(e.q, V(-s * 0.03, 0.10, 0.03))); } else { const x = this.com[0] - C.p[0], z = this.com[2] - C.p[2], l = hyp(x, z) || 1; p = V(C.p[0] + x / l * 0.075 + this.left[0] * s * 0.075, C.p[1] + 0.10, C.p[2] + z / l * 0.075 + this.left[2] * s * 0.075); } p = p.slice(); this.armTo(i, p, 1, tight ? 2.6 : 2.0, norm(add(mul(this.left, s * 0.6), V(0, -0.8, 0))).slice()); used[i] = 1; const h = this.hand(i).slice(), e = sub(p, h), l = len(e); if (l < 0.18) { const B = this.b[FARM + i * 2], v = sub(C.v, B.velAt(h)); let F = V(e[0] * 700 + v[0] * 14, e[1] * 700 + v[1] * 14, e[2] * 700 + v[2] * 14); const q = len(F); if (q > 120) F = mul(F, 120 / q); F = F.slice(); this.inner(B, h, this.b[CHEST], F); } }
  },
  heldArms(used) {
    const o = this.grBy, g = o.gr; if (!g || this.stun > 0 || this.pu) return; const C = this.b[CHEST], fw = this.fwd, lf = this.left; if (g.mv && g.mv.go) return; for (let i = 0; i < 2; i++) { if (used[i] || this.armOff[i] > 0.4) continue; const s = i ? -1 : 1; if (g.k === 'back') { const j = 0.03 * Math.sin(this.t * 14 + i) * (this.tug > 0 ? 2 : 1), p = V(C.p[0] + lf[0] * s * 0.36 - fw[0] * 0.16, C.p[1] - 0.12 + j, C.p[2] + lf[2] * s * 0.36 - fw[2] * 0.16).slice(); this.armTo(i, p, 1, 2.0, norm(V(-fw[0], -0.2, -fw[2])).slice()); } else { const h = o.b[FARM + (1 - i) * 2], p = add(h.p, qrot(h.q, V(0, -0.06, 0))).slice(); this.armTo(i, p, 0.9, 1.1, norm(add(mul(lf, s * 0.8), V(0, -0.7, 0))).slice()); } used[i] = 1; }
  },
});
