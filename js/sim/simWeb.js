// @ павутина гравця: одягнути, точка для притягання, постріли, бомба, зашморг, удар на нитці
import { Z3, V, set3, add, sub, mul, mad, hyp, len, norm, clamp, lerp, smooth, qrot, qirot } from '../core/math.js';
import { PELVIS, CHEST, HEAD } from '../human/rig.js';
import { WEB, WSH, WALLS } from '../human/config.js';
import { ARMS, throwV } from '../combat/weapons.js';
import { LEVEL } from '../level/config.js';
import { STREET } from '../level/city.js';
import { DT, Sim } from './Sim.js';

// стан бойової павутини: q — згустки в польоті, cd — пауза пострілу, bcd — пауза бомби, wl — зашморг, mk — край під прицілом, h — чия черга рук
Object.assign(Sim.prototype, {
  webS() { return this.wbs || (this.wbs = { q: [], cd: 0, bcd: 0, wl: null, mk: null, mw: null, h: 0, was: false, tapped: false }); },
  webOn() { const W = this.me.web; return W !== null && W.on; },
  webFists() { return this.webOn() && !!this.pl && ARMS[this.pl.w].mode !== undefined && /^(fist|bat)$/.test(ARMS[this.pl.w].mode); }, // руки вільні для бойової павутини
  on_web() {
    const me = this.me, on = !this.webOn(); if (on && me.jp !== null && me.jp.on && !me.wearJet(false)) return; if (!me.wearWeb(on)) return; me.onWeb = (k, p, a) => this.emit('web', k, Array.from(p), a); me.onStrike = (h, d, v) => this.webStrike(h, d, v); if (!on) this.webFree(false); this.emit('web', on ? 'on' : 'off', Array.from(me.com), 0);
  },
  on_city() { // на вулицю між висотками, одразу з павутиною
    this.stopTest(); const me = this.me; if (me.rd !== null) me.unride(); me.teleport(STREET[0], 0, STREET[1], STREET[2]); if (!this.webOn()) this.on_web(); this.emit('city', STREET[2]);
  },
  // ================================================================ щотіку
  webCtl(I) { // кнопки, що не залежать від зброї в руках: притягання до точки
    const X = this.webS(), me = this.me, d = !!I.d; X.cd = Math.max(0, X.cd - DT); X.bcd = Math.max(0, X.bcd - DT); if (X.q.length) this.webFly(); if (X.wl !== null) this.webWhirl(I); if (!this.webOn()) { X.mk = null; X.was = d; return; }
    if (this.k % 6 === 0) this.webMarkAt(I.R); if (d && !X.was && X.mk !== null) { const m = X.mk; if (me.zipTo(m.p, m.e, m.n)) X.mk = null; } X.was = d;
  },
  webAimed(P, S, I, n, fire) { // цілиться павутиною: ліва кнопка — постріл, затиснута — черга
    const X = this.webS(), me = this.me; if (X.wl === null && me.state === 'stand' && !(me.stun > 0)) me.webAim(ARMS[P.w].mode === 'bat' ? 0 : 1 - X.h, S.h ? S.h.b[CHEST].p : S.p, 0.12); /* рука, що стрілятиме, вже простягнута до цілі */ if (X.wl !== null || !(n || fire && P.held > 0.28) || X.cd > 0 || !(me.state === 'stand' || me.state === 'web' || me.state === 'kneel') || me.stun > 0) return; X.cd = n ? WSH.cd : WSH.cd * 1.5; const i = ARMS[P.w].mode === 'bat' ? 0 : X.h = 1 - X.h; me.webAim(i, S.h ? S.h.b[CHEST].p : S.p, 0.3); X.q.push({ w: 0.06, i, p: Z3(), v: Z3(), at: S.p.slice(), h: S.h, part: S.h && S.b && S.b.human === S.h ? S.b.part : CHEST, t: 0.9, b: 0 });
  },
  on_reload2() { const X = this.webS(), me = this.me, P = this.pl; if (!this.webFists() || X.bcd > 0 || !P || !P.on || !(me.state === 'stand' || me.state === 'web') || me.stun > 0) return false; const S = this.sight(this.in.R, 0.4); X.bcd = WSH.bomb.cd; me.webAim(0, S.p, 0.35); X.q.push({ w: 0.1, i: 0, p: Z3(), v: Z3(), at: (S.h ? S.h.b[CHEST].p : S.p).slice(), h: null, part: CHEST, t: 1.6, b: 1 }); return true; }, // R: бомба
  webFly() { // згустки: летять, трохи довертають до цілі, влучають
    const L = this.webS().q, me = this.me, w = this.w; for (let k = L.length - 1; k >= 0; k--) {
      const q = L[k]; if (q.w > 0) { if ((q.w -= DT) > 0) continue; set3(q.p, me.hand(q.i)); const to = q.h && !q.h.off ? q.h.b[q.part].p : q.at, V1 = q.b ? WSH.bomb.v : WSH.v; if (q.b) set3(q.v, throwV(q.p, to, V1, 0, Z3())); else { const d = sub(to, q.p), l = len(d) || 1, t = l / V1, e = q.h ? norm(V(d[0] + q.h.vel[0] * t, d[1] + q.h.vel[1] * t, d[2] + q.h.vel[2] * t)) : mul(d, 1 / l); set3(q.v, mul(e, V1)); } this.emit('web', q.b ? 'bomb' : 'shot', q.p.slice(), 0); }
      if ((q.t -= DT) <= 0) { if (q.b) this.webBoom(q.p.slice()); L.splice(k, 1); continue; }
      if (q.b) q.v[1] -= 9.81 * DT; else if (q.h && !q.h.off) { const d = norm(sub(q.h.b[q.part].p, q.p)), v = len(q.v), a = 1 - Math.exp(-DT * 14); for (let i = 0; i < 3; i++) q.v[i] += (d[i] * v - q.v[i]) * a; }
      const v = len(q.v), d = mul(q.v, 1 / v).slice(), r = w.ray(q.p, d, v * DT + 0.04, { skip: me }); if (!r) { for (let i = 0; i < 3; i++) q.p[i] += q.v[i] * DT; continue; } L.splice(k, 1); if (q.b) { this.webBoom(mad(r.p, r.n, 0.1).slice()); continue; } this.webHit(r, d);
    }
  },
  webHit(r, d) {
    const b = r.body, h = b.human, p = r.p.slice(); if (!h) { this.emit('web', 'splat', p, r.n.slice()); if (b.im) { b.wake && b.wake(); b.impulse(mul(d, Math.min(WSH.J, b.m * 3)), p); } return; }
    this.emit('web', 'hit', p, h.id); this.webSnare(h, b.part, d, 1); this.play().hit++;
  },
  webSnare(h, part, d, k) { // людину влучила павутина
    this.free(h); if (h.off || h.rd !== null) return; if (h.gun) { const g = this.dropGun(h); g.v[0] -= d[0] * 5; g.v[1] += 2.5; g.v[2] -= d[2] * 5; } const n = h.wrapWeb(part, k), J = WSH.J * (n >= 3 ? 2.2 : 1), D = norm(V(d[0], Math.max(0.05, d[1] * 0.5), d[2])).slice(); h.b[part].impulse(mul(D, J * 0.35)); h.b[CHEST].impulse(mul(D, J * 0.65)); if (part === HEAD) h.daze(0.2); h.react = Math.max(h.react || 0, 0.06);
    if (n < 3 && !h.wbn.legs) { h.calm = Math.max(0.25, h.calm - 0.2 * n); h.nm.stagger({ ...h.nm.cfg.staggerFall, dir: D, speed: 0.5 + 0.35 * n }); } else { h.knock(); const o = h.b[CHEST].p, r = this.w.ray(o, norm(V(d[0], 0, d[2])).slice(), WSH.wall, WALLS); if (n >= 3 && r && Math.abs(r.n[1]) < 0.3 && r.s && r.s.hi[1] > o[1] + 0.2) { h.webWallAt(r.p, r.n); this.emit('web', 'stuck', r.p.slice(), r.n.slice()); } } // за спиною стіна — приліплює до неї
    this.shove(h); if (h.npc && !h.foe) h.npc.scare(this.me.com, 3); if (this.k - (this.wbN || 0) > 30) { this.wbN = this.k; this.noise(Array.from(h.com), 5, this.me); }
  },
  webBoom(p) { const R = WSH.bomb.R; this.emit('web', 'boom', p, R); for (const h of this.humans) { if (h === this.me || h.off) continue; const e = V(h.com[0] - p[0], h.com[1] - p[1], h.com[2] - p[2]), l = len(e); if (l > R) continue; const d = mul(e, 1 / Math.max(l, 0.1)).slice(); if (l > 1 && this.w.ray(p, d, l - 0.3, WALLS)) continue; this.webSnare(h, CHEST, d, l < R * 0.62 ? 3 : 2); } },
  // ---- удар на нитці
  on_shove2() { // F: далеко ворог — летить до нього; упритул лишається звичайний поштовх
    const me = this.me, P = this.pl, H = WEB.hit.far; if (!this.webOn() || me.gun || this.webS().wl !== null || me.gr || me.grBy) return false; let h = null; if (P && P.on && this.in.R) { const S = this.sight(this.in.R, 0.8); h = S.h; } if (!h) { let bs = 9; for (const g of this.humans) { if (g === me || g.off || g.nm.dead || g.ko > 0 || g.wbn !== null && g.wbn.n >= 3) continue; const x = g.com[0] - me.com[0], z = g.com[2] - me.com[2], l = hyp(x, z), c = (x * me.fwd[0] + z * me.fwd[2]) / (l || 1); if (l > 14 || c < 0.55) continue; const e = l * 0.1 - c * 2; if (e < bs) { bs = e; h = g; } } }
    if (!h) return false; const p = h.kin ? h.com : h.b[CHEST].p, e = sub(p, me.b[CHEST].p).slice(), l = len(e); if (l < H[0] || l > H[1] || this.w.ray(me.b[CHEST].p, mul(e, 1 / l).slice(), l - 0.3, WALLS)) return false; this.free(h); return me.strikeTo(h);
  },
  webStrike(h, d, v) {
    const K = WEB.hit, p = h.b[CHEST].p.slice(); this.free(h); h.harm(0.10, 'груди'); if (h.gun) this.dropGun(h); if (h.wbn !== null && h.wbn.wall) { h.calm = 0; } h.b[CHEST].impulse(V(d[0] * K.J * 0.7, K.J * 0.16, d[2] * K.J * 0.7).slice(), p); h.b[PELVIS].impulse(V(d[0] * K.J * 0.4, 0, d[2] * K.J * 0.4).slice()); h.pain = Math.min(1.2, h.pain + 0.3); if (!h.daze(K.dz)) { h.knock(); h.stun = Math.max(h.stun, 0.4); } this.emit('hit', p, 'kick', 1.6, this.me.id, h.id, 0, 0, d.slice()); this.shove(h);
  },
  // ================================================================ ЗАШМОРГ: накинув нитку, розкрутив над головою, жбурнув
  webGrab() { // E у прицілі. Повертає, чи було що хапати
    const X = this.webS(), me = this.me, I = this.in, P = this.pl, K = WSH.whirl; if (!this.webFists() || !I.aim || !P || !P.on || X.wl !== null || me.state !== 'stand' || me.stun > 0 || me.lug || me.carry) return false; const S = this.sight(I.R, 0.6), b = S.h ? S.h.b[CHEST] : S.b; if (!b || !b.im || b.kind === 9 || b.kind === 3 || b.veh !== null || b.tag === 'plank' || b.tag === 'rope' || !b.human && b.m > K.m) return false; const at = b.human ? b.p : S.p; if (len(sub(at, me.b[CHEST].p)) > K.L) return false;
    const h = b.human; if (h) { this.free(h); if (h.rd !== null) h.thrown('grav'); if (h.wbn !== null && h.wbn.wall) h.unwrap(); if (h.gun) this.dropGun(h); if (h.lugBy) h.lugBy.unlug(); h.release(); h.held = true; } else b.wake && b.wake(); const x = b.p[0] - me.com[0], z = b.p[2] - me.com[2]; X.wl = { b, h: h || null, t: -0.10, l: h ? Z3() : qirot(b.q, sub(at, b.p)).slice(), a: Math.atan2(x, z), w: 0, R: hyp(x, z), y: b.p[1], m: h ? h.mass : b.m, s: x * me.left[0] + z * me.left[2] > 0 ? -1 : 1, i: ARMS[P.w].mode === 'bat' ? 0 : 1 }; me.webAim(X.wl.i, at, 0.3); this.emit('web', 'thwip', at.slice(), 0); return true;
  },
  webWhirl(I) {
    const X = this.webS(), g = X.wl, me = this.me, K = WSH.whirl, b = g.b, h = g.h; if (b.dead || b.kind === 9 || h && h.off || me.state !== 'stand' || me.stun > 0 || !this.webOn()) return this.webFree(true); g.t += DT; const T = g.t, c = me.com; me.webAim(g.i, b.p, 0.2); me.grab = this.latch = false; if (T < 0) return; if (!I.tap && T > 0.12) return this.webThrow(); if (T > K.max) return this.webThrow();
    // спершу підтягує, далі веде колом над головою дедалі швидше
    const u = smooth(0, K.T, T), sp = Math.min(1, Math.sqrt(75 / g.m)); g.w = lerp(K.w[0], K.w[1], u) * sp; g.a += g.w * g.s * DT; const R = lerp(g.R, K.R, smooth(0, 0.35 + 0.035 * g.R, T)), y = lerp(g.y, c[1] + 1.25 + 0.15 * Math.sin(g.a * 2), smooth(0, 0.5, T)), t = V(c[0] + Math.sin(g.a) * R, y, c[2] + Math.cos(g.a) * R).slice(), dR = (R - (g.R0 ?? R)) / DT, tv = V(Math.cos(g.a) * R * g.w * g.s + Math.sin(g.a) * dR + me.vel[0], 0, -Math.sin(g.a) * R * g.w * g.s + Math.cos(g.a) * dR + me.vel[2]).slice(), M = g.m; g.R0 = R;
    const v = h ? h.vel : b.v, e = sub(t, h ? h.com : b.p), cx = -Math.sin(g.a) * R * g.w * g.w, cz = -Math.cos(g.a) * R * g.w * g.w, q = Math.min(1, T * 4), F = V(e[0] * 90 + (tv[0] - v[0]) * 13 + cx, e[1] * 90 - v[1] * 13 + 9.81, e[2] * 90 + (tv[2] - v[2]) * 13 + cz).slice(), l = len(F), mx = 170 * q; if (l > mx) for (let i = 0; i < 3; i++) F[i] *= mx / l;
    if (h) { for (const o of h.b) o.force(mul(F, o.m * 0.72)); b.force(mul(F, M * 0.28)); h.held = true; h.calm = Math.min(h.calm, 0.3); if (h.state !== 'fall') h.go('fall', 'на нитці'); if (h.npc) h.npc.fear = 0; } else { b.force(mul(F, M)); b.asleep = false; const z = 1 - 2 * DT; for (let i = 0; i < 3; i++) b.w[i] *= z; }
    const k = Math.min(0.10, 22 / M); me.b[CHEST].force(V(-F[0] * M * k, 0, -F[2] * M * k)); if (hyp(b.p[0] - c[0], b.p[2] - c[2]) > K.L + 3 || T > 1.2 && len(e) > 3.5) return this.webFree(true); // застрягло
  },
  webThrow() {
    const X = this.webS(), g = X.wl, me = this.me, K = WSH.whirl, b = g.b, h = g.h, R = this.in.R, S = R ? this.sight(R, 0.6) : null, o = (h ? h.com : b.p).slice(), u = smooth(0.1, K.T, g.t), V1 = (h ? K.man : clamp(Math.sqrt(2 * 5200 / b.m), 8, K.v)) * lerp(0.5, 1, u); let at = S ? (S.h && S.h !== h ? S.h.b[CHEST].p : S.p).slice() : mad(o, me.fwd, 8).slice(); if (S && (S.b === b || S.h === h && h)) at = mad(me.b[CHEST].p, R.d, 14).slice(); const v = throwV(o, at, V1, 0, Z3()); this.webFree(false); me.webAim(g.i, at, 0.35);
    if (h) { for (const q of h.b) { set3(q.v, v); q.f.fill(0); for (let i = 0; i < 3; i++) q.w[i] *= 0.5; } h.launched(); h.nm.cush = 3; h.nm.soft = K.soft; if (h.state !== 'fall') h.go('fall', 'летить'); h.calm = Math.min(h.calm, 0.3); this.shove(h); } else { set3(b.v, v); b.f.fill(0); b.w[0] += (Math.random() - 0.5) * 6; b.w[2] += (Math.random() - 0.5) * 6; } me.passP = b; me.passPT = 0.35; this.fly.push({ b, h, v: Array.from(b.v), t: 1.8 }); me.b[CHEST].impulse(mul(norm(v), -20)); this.emit('web', 'throw', o, g.m);
  },
  webFree(q) { const X = this.webS(), g = X.wl; if (g === null) return; X.wl = null; if (g.h) g.h.held = false; if (q) this.emit('web', 'let', g.b.p.slice(), 0); },
  // ================================================================ точка для притягання: край даху чи виступ, найближчий до прицілу
  webMarkAt(R) {
    const X = this.webS(), me = this.me, W = me.web, K = WEB.pt, c = me.b[CHEST].p; X.mk = null; if (!R || W.m === 'pt' && me.state === 'web' || me.rd !== null || !(me.state === 'web' || me.state === 'stand')) return; const old = X.mo; let bs = K.ang, B = null; const o = R.o, d = R.d;
    for (const s of LEVEL.perch) {
      const a = s.lo, b = s.hi, y = b[1]; if (y < me.gy + 1.6 && y < c[1] - 6) continue; if (a[0] > c[0] + K.far[1] || b[0] < c[0] - K.far[1] || a[2] > c[2] + K.far[1] || b[2] < c[2] - K.far[1]) continue; const ix = Math.min(0.7, (b[0] - a[0]) / 2), iz = Math.min(0.7, (b[2] - a[2]) / 2), x0 = a[0] + ix, x1 = b[0] - ix, z0 = a[2] + iz, z1 = b[2] - iz;
      for (let e = 0; e < 4; e++) for (let k = 0; k <= 8; k++) { const f = k / 8, nx = e === 2 ? -1 : e === 3 ? 1 : 0, nz = e === 0 ? -1 : e === 1 ? 1 : 0, x = e < 2 ? lerp(x0, x1, f) : e === 2 ? x0 : x1, z = e < 2 ? e ? z1 : z0 : lerp(z0, z1, f), ex = nx ? nx < 0 ? a[0] : b[0] : x, ez = nz ? nz < 0 ? a[2] : b[2] : z, px = ex - o[0], py = y + 0.2 - o[1], pz = ez - o[2], t = px * d[0] + py * d[1] + pz * d[2]; if (t < 2) continue; const q = Math.acos(Math.min(1, t / hyp(px, py, pz))); if (q > bs) continue; const l = hyp(x - c[0], y - c[1], z - c[2]); if (l < K.far[0] || l > K.far[1]) continue; const sc = q + l * 0.0006 - (old && hyp(old[0] - ex, old[1] - y - 0.2, old[2] - ez) < 0.1 ? 0.03 : 0); if (sc >= bs) continue; const g = V(ex + nx * 0.12, y + 0.5, ez + nz * 0.12).slice(), v = sub(g, c).slice(), L = len(v); if (this.w.ray(c, mul(v, 1 / L).slice(), L - 0.1, WALLS)) continue; bs = sc; B = { p: [x, y, z], e: [ex, y + 0.2, ez], n: [nx, 0, nz] }; }
    }
    X.mk = B; X.mo = B && B.e; // видно має бути сам край: на середину даху знизу не глянеш
  },
  webInfo() { // для екрана: нитки, згустки, точка, прийом
    const me = this.me, W = me.web, X = this.wbs; if (W === null || !X) return null; const ln = []; if (me.state === 'web' || W.ln[0].on || W.ln[1].on) for (let i = 0; i < 2; i++) { const L = W.ln[i]; if (L.on) ln.push([i, L.p[0], L.p[1], L.p[2], L.u, 0]); } if (X.wl !== null) { const g = X.wl, p = add(g.b.p, qrot(g.b.q, g.l)); ln.push([g.i, p[0], p[1], p[2], clamp((g.t + 0.1) / 0.1, 0, 1), 1]); }
    const q = []; for (const s of X.q) if (!(s.w > 0)) q.push([s.p[0], s.p[1], s.p[2], s.v[0], s.v[1], s.v[2], s.b]); return { on: W.on ? 1 : 0, m: me.state === 'web' ? W.m : '', ln, q, mk: X.mk && X.mk.e, b: X.bcd / WSH.bomb.cd, wl: X.wl !== null ? 1 : 0, dv: me.state === 'web' ? W.dv : 0 };
  },
});
