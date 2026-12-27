// ============================================================================
//  ЗБРОЯ Й КИДКИ: що вміють руки, коли гравець цілиться
// ============================================================================
// mode — як поводиться; two — тримати двома руками (як саме, див. GRIP); len, mu — де дуло від правої кисті; kb — віддача в плече
const ARMS = [
  { n: 'Кулаки', mode: 'fist' },
  { n: 'Пістолет', mode: 'gun', mag: 12, cd: 0.2, J: 80, n_: 1, spr: 0.007, rl: 1.25, up: 1.1, auto: 0.3 },
  { n: 'Автомат', mode: 'gun', two: 'rifle', len: 0.58, mu: 0.06, kb: 0.022, mag: 30, cd: 0.1, J: 36, n_: 1, spr: 0.018, rl: 1.6, up: 0.8, auto: 0 },
  { n: 'Дробовик', mode: 'gun', two: 'rifle', len: 0.60, mu: 0.062, kb: 0.075, mag: 6, cd: 0.8, J: 36, n_: 8, spr: 0.04, rl: 2.0, up: 3.2, auto: 0.3 },
  { n: 'Граната', mode: 'nade', cd: 0.6 },
  { n: 'Бита', mode: 'bat' },
  { n: 'Тейзер', mode: 'taser', mag: 1, cd: 0.4, rl: 1.5, up: 0.3, auto: 9 },
  { n: 'РПГ', mode: 'rpg', two: 'tube', len: 0.52, mu: 0.10, kb: 0.09, mag: 1, cd: 0.5, rl: 2.3, up: 2.0, auto: 9 },
  { n: 'Вогнемет', mode: 'flame', two: 'hip', len: 0.62, mu: 0.05, mag: 100, cd: 0, rl: 2.0, up: 0, auto: 0 },
  { n: 'C4', mode: 'c4', cd: 0.45 },
  { n: "М'яч", mode: 'ball', cd: 0.35 },
  { n: 'Гравіпушка', mode: 'grav', two: 'hip', len: 0.46, mu: 0.04, up: 0, cd: 0 },
  { n: 'Лук', mode: 'bow', mag: 12, cd: 0.1, rl: 1.5, up: 0, auto: 0 },
  { n: 'Кулемет', mode: 'gun', two: 'heavy', len: 0.80, mu: 0.055, kb: 0.026, mag: 120, cd: 0.074, J: 42, n_: 1, spr: 0.022, rl: 3.2, up: 0.9, auto: 0, push: 6.5, vm: 4.4, vf: 1.9 },
  { n: 'Мініган', mode: 'gun', two: 'mini', len: 0.80, mu: 0, kb: 0.007, mag: 500, cd: 0.024, J: 16, n_: 1, spr: 0.030, rl: 4, up: 0.10, auto: 0, push: 3.2, vm: 3.0, vf: 1.2, spin: 0.75 },
]; // push — віддача в тіло на постріл; vm, vf — найбільша швидкість із нею в руках і під час стрільби; spin — за скільки секунд розкручуються стволи
const GUNS = { gun: 1, taser: 1, rpg: 1, flame: 1, grav: 1, bow: 1 }, LOBS = { nade: 1, c4: 1, ball: 1 }; // що цілиться стволом, а що кидає рука
// дворучна зброя. ready — стоїть і йде, run — біжить: права кисть [вліво, вгору, вперед] від центру грудей і куди дивиться ствол; S — звідки цілиться (плече чи стегно), a — кисть від неї, gap — ліва кисть далі по стволу
const GRIP = {
  rifle: { ready: [-0.16, -0.25, 0.16, 0.62, -0.26, 0.74], run: [-0.15, -0.19, 0.21, 0.70, 0.56, 0.45], S: [-0.11, 0.045, 0.02], a: 0.17, gap: 0.26 },
  tube: { ready: [-0.17, -0.24, 0.17, 0.62, 0.16, 0.77], run: [-0.16, -0.20, 0.22, 0.66, 0.60, 0.46], S: [-0.17, 0.045, 0.04], a: 0.16, gap: 0.20 },
  hip: { ready: [-0.18, -0.24, 0.13, 0.52, -0.14, 0.84], run: [-0.16, -0.19, 0.19, 0.68, 0.48, 0.55], S: [-0.17, -0.13, 0.02], a: 0.14, gap: 0.27 },
  heavy: { ready: [-0.18, -0.26, 0.13, 0.46, -0.10, 0.88], run: [-0.17, -0.20, 0.18, 0.66, 0.40, 0.64], S: [-0.175, -0.10, 0.03], a: 0.14, gap: 0.29 },
  mini: { ready: [-0.20, -0.33, 0.06, 0.40, -0.12, 0.90], run: [-0.20, -0.30, 0.08, 0.52, 0.10, 0.85], S: [-0.21, -0.27, 0.02], a: 0.10, gap: 0.27, up: 0.135 }, // ліва кисть — на ручці зверху
};
const PORT = [-0.13, -0.07, 0.25, 0.42, 0.40, 0.82]; // перезаряджає: зброю піднято перед грудьми
const BALL = { r: 0.13, m: 1.6, v: 17, M: 4.4 }, C4 = { v: 11, max: 6, r: 0.05 }, RKT = { v0: 16, a: 70, v: 42, k: 1.25, life: 4, r: 0.045 }, FLAME = { L: 7.5, v: 14, use: 11, heat: 0.14 }, ZAP = { L: 9, T: 2.9 }, GRAV = { L: 16, d: 2.9, near: 1.7, far: 9, man: 17, E: 1300, m: 120, y: [0.85, 0.9, 1.1, 1.75, 1.4, 1.85, 1.2, 1.5] }; // y — найнижча висота хвату: таз, живіт, груди, голова, плече, передпліччя, стегно, гомілка — щоб тіло відривалось від землі, за що б не взяли
const HURL = { E0: 170, E1: 430, top: 12, man: 6.2, nade: 17, fuse: 2.6, lead: 1, kick: 42 };
const NADE = { r: 0.046, m: 0.45, I: 0.0016, e: 0.36, spin: 9, roll: 2.4 }; // радіус корпусу, вага, інерція, пружність, перекидання в польоті, опір кочення
const lifts = b => b.tag === 'crate' || b.tag === 'ball'; // що можна взяти двома руками
// швидкість кидка з o в t: mode 0 — щосили по прямій дузі, 1 — рівно так, щоб упало в точку, 2 — навісом (граната)
function throwV(o, t, vm, mode, out = Z3()) {
  const dx = t[0] - o[0], dz = t[2] - o[2], x = Math.max(0.05, hyp(dx, dz)), y = t[1] - o[1], g = 9.81; let v = vm, a;
  const lob = th => { const c = Math.cos(th), d = 2 * c * c * (x * Math.tan(th) - y); return d > 1e-4 ? Math.sqrt(g * x * x / d) : 1e9; };
  if (mode === 2) { a = clamp(Math.atan2(y, x) + 0.55, 0.62, 1.35); v = lob(a); if (v > vm) { v = vm; a = -1; } }
  else if (mode === 1) { a = clamp(Math.atan2(y, x) + 0.55, 0.12, 1.3); v = lob(a); if (v < 2) v = 2; if (v > vm) { v = vm; a = -1; } }
  else a = -1;
  if (a === -1) { const q = v * v * v * v - g * (g * x * x + 2 * y * v * v); a = q < 0 ? clamp(Math.PI / 4 + Math.atan2(y, x) / 2, 0.3, 1.4) : Math.atan2(v * v - Math.sqrt(q), g * x); }
  const h = v * Math.cos(a); out[0] = dx / x * h; out[1] = v * Math.sin(a); out[2] = dz / x * h; return out;
}
const hurlMax = (m, e) => Math.min(HURL.top, Math.sqrt(2 * lerp(HURL.E0, HURL.E1, clamp(e / 0.7, 0, 1.2)) / m)); // важче — повільніше: рукам вистачає певної роботи
Object.assign(Human.prototype, {
  // куди летіти кинутому: рухома людина — з випередженням; повертає швидкість відносно того, хто кидає
  hurl(o, vm, q) { const v = this.hurlAbs(o, vm, q, this.hv_ || (this.hv_ = Z3())); return sub(v, this.vel).slice(); },
  hurlAbs(o, vm, q, out) {
    let t = q.at; if (q.h) { const c = q.h.b[CHEST].p, T = Math.min(1.2, hyp(c[0] - o[0], c[2] - o[2]) / vm) * HURL.lead; t = V(c[0] + q.h.vel[0] * T, c[1] + 0.02, c[2] + q.h.vel[2] * T); }
    return throwV(o, t, vm, q.h ? 0 : 1, out);
  },
  aside(p) { return Math.abs(wrapPi(Math.atan2(p[0] - this.com[0], p[2] - this.com[2]) - this.yaw)); },
  // замах чекає, доки тіло розвернеться до цілі
  facing(q, dt) { if (!q.at || (q.w = (q.w || 0) + dt) > 0.75) return true; return this.aside(q.h ? q.h.com : q.at) < 0.22; },
  throwAt(S) { // кинути те, що в руках, у людину чи в точку
    const at = S.p.slice(), h = S.h || null; if (this.lug) { if (this.lug.toss < 0 && this.lug.y > 0.8) { this.lug.toss = 0; this.lug.aim = { at, h, w: 0 }; return true; } return false; }
    if (this.carry && this.state === 'stand' && this.liftY > 0.6) { if (!this.toss) this.toss = { t: 0, at, h, w: 0 }; return true; } return false;
  },
  fling(b, q) { // мить викиду: рівно та швидкість, з якою річ долетить
    const W = this.hurl(b.p, hurlMax(b.m, this.ez), q), J = mul(sub(add(this.vel, W), b.v), b.m).slice(); this.toss = null; this.release(); this.grab = false; this.noGrab = 0.7; this.passP = b; this.passPT = 0.35; b.impulse(J); b.w.fill(0); b.f.fill(0); this.b[CHEST].impulse(mul(J, -0.4)); this.onThrow && this.onThrow(b);
  },
  flingMan(q) {
    const h = q.h, V1 = add(this.vel, this.hurl(h.com, HURL.man, q.aim)).slice(), J = Z3(); this.unlug(0.6); this.grab = false; for (const b of h.b) { for (let i = 0; i < 3; i++) { const d = V1[i] - b.v[i]; b.v[i] = V1[i]; J[i] += d * b.m; } b.w[0] *= 0.4; b.w[1] *= 0.4; b.w[2] *= 0.4; b.f.fill(0); }
    this.b[CHEST].impulse(V(-J[0] * 0.15, 0, -J[2] * 0.15)); if (h.state !== 'fall') h.go('fall', 'летить'); this.onThrow && this.onThrow(h.b[CHEST]); this.noGrab = 0.9;
  },
  // ---- перезаряджання: ліва рука — до пояса й назад до зброї
  reload() { const G = ARMS[this.wpn]; if (!G || !G.mag || this.rl > 0 || this.mag[this.wpn] >= G.mag) return; this.rl = G.rl; this.onReload && this.onReload(this.wpn, G.rl); },
  armsTick(dt, used, C) {
    if (this.rl > 0 && !(this.stun > 0)) { this.rl -= dt; const G = ARMS[this.wpn] || ARMS[1]; if (this.rl <= 0) { if (G.mag && this.mag) this.mag[this.wpn] = G.mag; }
      else if (this.gun && !G.two && this.state === 'stand' && this.armOff[1] < 0.4) { const u = 1 - this.rl / G.rl, w = Math.sin(Math.PI * clamp(u * 1.1 - 0.05, 0, 1)), g = add(C.p, add(mul(this.fwd, 0.30), add(mul(this.left, -0.05), V(0, 0.02, 0)))).slice(), b = add(C.p, add(mul(this.left, 0.19), add(mul(this.fwd, 0.05), V(0, -0.42, 0)))), k = smooth(0, 0.15, u) * smooth(1, 0.88, u); this.armTo(1, g, k, 1.5, norm(add(V(0, -1, 0), mul(this.left, -0.4)))); used[1] = 1; if (this.armOff[0] < 0.3 && !this.hold[0]) { this.armTo(0, mix3(add(g, mul(this.left, 0.05)), b, w * w), k, 1.5); used[0] = 1; } } }
    if (this.lob) this.lobArm(dt, used, C);
  },
  lobV(o, q) { const v = this.lv_ || (this.lv_ = Z3()); return q.k === 'ball' ? this.hurlAbs(o, BALL.v, q, v) : q.k === 'c4' ? q.h ? this.hurlAbs(o, C4.v, q, v) : throwV(o, q.at, C4.v, 1, v) : throwV(o, q.at, HURL.nade, 2, v); },
  // ---- граната, C4, м'яч: рука заведена за голову, доки кнопку тримають; відпустили — кидок
  lobArm(dt, used, C) {
    const q = this.lob, up = this.state === 'stand' || this.state === 'kneel'; if (!up || this.stun > 0 || this.armOff[1] > 0.5 || this.holding) { this.lob = null; if (q.pin && !q.out && q.k === 'nade') { const o = this.hand(1).slice(); this.onLob && this.onLob(o, this.b[FARM + 2].velAt(o).slice(), true); } return; } // збили з ніг, а чеку вже висмикнуто: граната випадає з руки
    q.t += dt; if (!q.pin && q.t > 0.1) { q.pin = true; q.k === 'nade' && this.onPin && this.onPin(this.hand(1)); } const fw = this.fwd, sh = add(C.p, qrot(C.q, V(-SHO_X, SHO_Y - 1.33, 0))).slice(), back = add(sh, add(mul(fw, -0.20), add(mul(this.left, -0.20), V(0, 0.24, 0)))).slice(), d = norm(V(q.at[0] - sh[0], 0, q.at[2] - sh[2])).slice(); let p = back;
    if (q.s < 0) { if (q.go && q.t > 0.22 && this.facing(q, dt)) q.s = 0; } else {
      q.s += dt; const u = q.s / 0.17, a = add(sh, add(mul(fw, 0.05), V(0, 0.55, 0))), f = add(sh, add(mul(d, 0.52), V(0, 0.22, 0))), e = Math.min(1, u), g = 1 - e; p = V(g * g * back[0] + 2 * g * e * a[0] + e * e * f[0], g * g * back[1] + 2 * g * e * a[1] + e * e * f[1], g * g * back[2] + 2 * g * e * a[2] + e * e * f[2]).slice(); if (u > 1) p = mix3(p, add(C.p, add(mul(fw, 0.30), add(mul(this.left, 0.05), V(0, -0.15, 0)))), smooth(1.2, 2.6, u)).slice();
      if (u > 0.72 && !q.out) { q.out = true; const o = this.hand(1).slice(); this.onLob && this.onLob(o, this.lobV(o, q).slice(), false, q.k); } if (u > 2.8) { this.lob = null; this.lobCd = ARMS[this.wpn].cd || 0.5; return; }
    }
    this.armTo(1, p, smooth(0, 0.18, q.t), q.s < 0 ? 1.8 : 3, norm(add(mul(this.left, -1), V(0, 0.3, 0)))); used[1] = 1; if (!used[0] && !this.hold[0] && q.s < 0.1) { this.armTo(0, add(C.p, add(mul(d, 0.50), add(mul(this.left, 0.10), V(0, 0.16, 0)))), 0.9 * smooth(0, 0.2, q.t), 1.2); used[0] = 1; }
  },
  // ---- постріл гравця: куля летить у те, що під прицілом; хитає — розкид більший
  shootArm(m, G, A) {
    const w = this.w, F = this.b[FARM + 2], C = this.b[CHEST], up = this.state === 'stand' || this.state === 'kneel'; let d = sub(A.at, m.p); d = len(d) < 0.9 ? A.d.slice() : norm(d).slice(); const spr = G.spr * (1 + (up ? 2.5 : 5) * (1 - this.calm) + 2 * Math.min(1, this.unstable) + 0.5 * Math.min(1, hyp(this.vel[0], this.vel[2]) / 3)) * (A.zoom ? 1 : 1.7);
    const u = norm(cross(d, UP)).slice(), v = cross(u, d).slice(); F.impulse(add(mul(d, -1.5), V(0, G.up, 0)), m.p); C.impulse(mul(d, -2 - G.up * 2)); this.fired = (this.fired || 0) + 1; this.kb = Math.min(0.12, (this.kb || 0) + (G.kb || 0)); if (--this.mag[this.wpn] <= 0) this.reload(); let first = null, any = false;
    for (let i = 0; i < G.n_; i++) {
      const a = Math.random() * 6.283, r = spr * Math.sqrt(Math.random()) * (G.n_ > 1 && !i ? 0 : 1), e = norm(add(d, add(mul(u, Math.cos(a) * r), mul(v, Math.sin(a) * r)))).slice(), hit = w.ray(m.p, e, 70, { skip: this }); if (!i || (hit && !first)) first = hit; if (!hit) continue; const k = G.n_ > 1 ? clamp(1.25 - hit.t / 20, 0.3, 1) : 1, j = mul(e, G.J * k).slice(), h = hit.body.human;
      if (h) { if (h.kin && w.sim) w.sim.free(h); h.hit(hit.body.part, hit.p, j); any = true; h.onShoved && h.onShoved(this); } else if (hit.body.im) { hit.body.wake(); hit.body.impulse(mul(j, 0.6), hit.p); } if (i && this.onPellet) this.onPellet(hit);
    }
    if (any) this.hits_ = (this.hits_ || 0) + 1; this.onShot && this.onShot({ p: m.p, d }, first, this.wpn); return first;
  },
  // ---- спуск: ствол уже на цілі — постріл; магазин порожній — перезарядка
  trigger(dt, G, A) {
    if (!G || G.mode === 'grav' || G.mode === 'flame' || (A.shots <= 0 && !A.trig) || this.gunCd > 0 || this.gunU < 0.8) return; if (G.mag && this.mag[this.wpn] <= 0) { A.shots = 0; this.reload(); return; }
    const m = this.muzzle(), e = Math.acos(clamp(dot(m.d, norm(sub(A.at, m.p))), -1, 1)); A.w = (A.w || 0) + dt; if (e < 0.22 || A.w > 0.35) { A.shots = Math.max(0, A.shots - 1); A.w = 0; this.gunCd = G.cd; if (G.mode === 'gun') this.shootArm(m, G, A); else { this.kb = Math.min(0.12, (this.kb || 0) + (G.kb || 0)); this.b[FARM + 2].impulse(V(0, G.up, 0), m.p); if (--this.mag[this.wpn] <= 0) this.rlT = G.mode === 'taser' ? 1 : 0.45; this.onFire && this.onFire(G, m, A); } }
  },
  // ---- дворучна зброя: у спокої ствол донизу впоперек тіла, на бігу — перед грудьми, у прицілі — від плеча; гойдається з кроком і важить
  gripArms(dt, used, C) {
    const G = ARMS[this.wpn], K = GRIP[G.two], A = this.aim, on = A && A.at && !(this.rl > 0), sp = hyp(this.vel[0], this.vel[2]), r = smooth(2.4, 4.4, sp), F = this.feet, lf = this.left; this.gunU = lerp(this.gunU || 0, on ? 1 : 0, damp(on ? 13 : 5, dt)); if (this.hold[1]) this.drop(1); const w = smooth(0.02, 0.95, this.gunU); this.gw = lerp(this.gw || 0, 1, damp(9, dt)); this.kb = (this.kb || 0) * Math.exp(-dt * 15); this.gunCd = Math.max(0, (this.gunCd || 0) - dt);
    { const a = F[0].pos, b = F[1].pos, d = clamp(((a[0] - b[0]) * this.fwd[0] + (a[2] - b[2]) * this.fwd[2]) / 0.6, -1, 1) * smooth(0.3, 1.2, sp); this.sw = lerp(this.sw || 0, d, damp(12, dt)); this.bb = lerp(this.bb || 0, clamp(-(this.vel[1] - this.vs[1]) * 0.045, -0.05, 0.05), damp(18, dt)); }
    const P = this.gpo || (this.gpo = Float64Array.from(K.ready)), rl = this.rl > 0 ? smooth(0, 0.22, 1 - this.rl / G.rl) * smooth(0, 0.16, this.rl / G.rl) : 0, sw = this.sw * (1 - 0.8 * rl), br = 0.006 * Math.sin(this.t * 1.7), ks = damp(10, dt); for (let k = 0; k < 6; k++) { let v = lerp(lerp(K.ready[k], K.run[k], r), PORT[k], rl); if (k === 0) v += sw * lerp(0.016, 0.050, r); else if (k === 1) v += br; else if (k === 2) v += -Math.abs(sw) * 0.02 * r; else if (k === 3) v += sw * lerp(0.05, 0.15, r); else if (k === 5) v -= sw * lerp(0.03, 0.10, r); P[k] += (v - P[k]) * ks; }
    let H = add(C.p, qrot(C.q, V(P[0], P[1] + this.bb, P[2]))).slice(), d = norm(qrot(C.q, V(P[3], P[4], P[5]))).slice();
    if (w > 0.001 && A && A.at) {
      const S = add(C.p, qrot(C.q, V(K.S[0], K.S[1], K.S[2]))).slice(), g = norm(sub(A.at, V(S[0], S[1] + G.mu, S[2]))).slice(), u = this.aimD || (this.aimD = g.slice()), k = damp(lerp(3, 22, smooth(0.2, 0.9, this.calm)), dt); for (let i = 0; i < 3; i++) u[i] += (g[i] - u[i]) * k; const l = len(u) || 1; for (let i = 0; i < 3; i++) u[i] /= l;
      const wob = 0.008 + 0.14 * (1 - this.calm) + 0.09 * Math.min(1, this.unstable), t = this.t, n = norm(add(u, add(mul(lf, wob * (Math.sin(t * 7.3) + 0.5 * Math.sin(t * 12.1))), V(0, wob * (Math.sin(t * 5.9 + 1) + 0.4 * Math.sin(t * 14)) + this.kb * 1.5, 0)))).slice(), h = mad(S, n, K.a - this.kb).slice(); H = mix3(H, h, w).slice(); d = norm(mix3(d, n, w)).slice();
    } else if (!on) this.aimD = null;
    if (used[1] || this.hold[1]) return; let loose = this.unstable > 0.8 || this.calm < 0.25;
    { const q = sub(this.hand(0), this.hand(1)), l = len(q); if (!loose && !rl && !this.hold[0] && l > 0.05 && dot(q, d) < 0.35 * l) this.tgT = (this.tgT || 0) + dt; else if (this.tgT > 0) this.tgT = this.tgT > 0.18 ? this.tgT + dt : 0; if (this.tgT > 0.18) { // руки схрестились і зачепились: розвести в боки й узятися знову
      const u = this.tgT - 0.18; if (u > 0.55) this.tgT = 0; else { this.armTo(1, add(C.p, qrot(C.q, V(-0.30, -0.20, 0.10))).slice(), 1, 2, norm(add(V(0, -1, 0), mul(lf, -0.7))).slice()); used[1] = 1; if (!used[0]) { this.armTo(0, add(C.p, qrot(C.q, u < 0.22 ? V(0.34, -0.10, 0.12) : V(0.16, -0.02, 0.40))).slice(), 1, 2, norm(add(V(0, -1, 0), mul(lf, 0.6))).slice()); used[0] = 1; } this.gL = 0.5; const e = this.gd || (this.gd = d.slice()), k = damp(14, dt); for (let i = 0; i < 3; i++) e[i] += (d[i] - e[i]) * k; const n = len(e) || 1; for (let i = 0; i < 3; i++) e[i] /= n; return; } } }
    const L = mad(H, d, K.gap).slice(); this.armTo(1, H, this.gw, lerp(1.35 + 0.65 * r, 2, w), norm(add(V(0, -1, 0), mul(lf, -lerp(0.75, 0.55, w)))).slice()); used[1] = 1;
    if (!used[0] && !this.hold[0] && this.armOff[0] < 0.2 && !loose) {
      let p = L; if (rl > 0) { const u = 1 - this.rl / G.rl, tube = G.two === 'tube', m = mad(H, d, tube ? 0.44 : 0.12).slice(), b = add(C.p, qrot(C.q, tube ? V(0.10, -0.05, 0.02) : V(0.17, -0.42, 0.08))).slice(); if (!tube) m[1] -= 0.10; const a = smooth(0.12, 0.26, u), c = smooth(0.34, 0.48, u), e = smooth(0.60, 0.72, u), z = smooth(0.82, 0.94, u); p = mix3(mix3(mix3(mix3(L, m, a), b, c), m, e), L, z).slice(); } // ліва кисть: зброя → магазин → пояс → магазин → зброя
      this.armTo(0, p, this.gw, lerp(1.4 + 0.7 * r, 2, w), norm(add(V(0, -1, 0), mul(lf, 0.45))).slice()); used[0] = 1; this.gL = rl > 0.02 ? 0.5 : 1; } else this.gL = 0.5;
    const e = this.gd || (this.gd = d.slice()), q = sub(this.hand(0), this.hand(1)), l = len(q), k = damp(30, dt); let t = d; if (this.gL === 1 && l > 0.14) t = norm(add(mul(q, 0.65 / l), mul(d, 0.35))); for (let i = 0; i < 3; i++) e[i] += (t[i] - e[i]) * k; const n = len(e) || 1; for (let i = 0; i < 3; i++) e[i] /= n; // ствол лежить у долонях: напрям — від правої кисті до лівої
    if (on && A) this.trigger(dt, G, A);
  },
  // ---- бита: на плечі, поки йде; обома руками — у стійці й ударі
  batArms(dt, used, C) {
    const q = this.pu, P = this.fp, w = P ? this.fgt * smooth(0.15, 0.45, this.calm) : 0, sp = hyp(this.vel[0], this.vel[2]), r = smooth(2.4, 4.4, sp), fw = this.fwd, lf = this.left, F = this.feet; if (used[1] || this.hold[1] || this.armOff[1] > 0.5) { if (q && MV[q.kind].bat) this.pu = null; return; }
    { const a = F[0].pos, b = F[1].pos, d = clamp(((a[0] - b[0]) * fw[0] + (a[2] - b[2]) * fw[2]) / 0.6, -1, 1) * smooth(0.3, 1.2, sp); this.sw = lerp(this.sw || 0, d, damp(12, dt)); this.gw = lerp(this.gw || 0, 1, damp(9, dt)); } const s = this.sw, L = [-0.20, lerp(-0.12, -0.17, r), 0.15 + s * lerp(0.02, 0.10, r), lerp(0.03, 0.14, r), lerp(0.78, 0.95, r), lerp(-0.62, 0.22, r) - s * 0.10];
    let H = add(C.p, qrot(C.q, V(L[0], L[1], L[2]))).slice(), d = norm(qrot(C.q, V(L[3], L[4], L[5]))).slice(); if (w > 0) { const h = V(C.p[0] + lf[0] * P[10] + fw[0] * P[12], C.p[1] + P[11], C.p[2] + lf[2] * P[10] + fw[2] * P[12]).slice(), e = norm(V(lf[0] * P[15] + fw[0] * P[17], P[16], lf[2] * P[15] + fw[2] * P[17])).slice(); H = mix3(H, h, w).slice(); d = norm(mix3(d, e, w)).slice(); }
    { const y = H[1] + d[1] * BAT.len; if (y < this.gy + 0.06) { d[1] = clamp((this.gy + 0.06 - H[1]) / BAT.len, -0.95, 0.95); d = norm(d).slice(); } } const e = this.gd || (this.gd = d.slice()), k = damp(q ? 70 : 13, dt), o = this.go_ || (this.go_ = Z3()); set3(o, e); for (let i = 0; i < 3; i++) e[i] += (d[i] - e[i]) * k; const n = len(e) || 1; for (let i = 0; i < 3; i++) e[i] /= n; this.gL = 1;
    this.armTo(1, H, this.gw, q ? 3 : 1.3, norm(add(V(0, -1, 0), mul(lf, -0.7))).slice()); used[1] = 1; const h = this.hand(1).slice(); if (w > 0.2 && !used[0] && !this.hold[0] && this.armOff[0] < 0.3) { this.armTo(0, mad(h, e, -BAT.grip), smooth(0.2, 0.6, w), q ? 2.4 : 1.2, norm(add(V(0, -1, 0), mul(lf, 0.5))).slice()); used[0] = 1; }
    if (q && MV[q.kind].bat && q.go) this.batHit(q, H, h, o, e, C);
  },
  batHit(q, p, hp, d0, d1, C) { // уся довжина бити щотіка: хто на шляху, той і дістав; речі відлітають, м'ячі відбиває туди, куди дивишся
    const M = MV[q.kind], u = q.t / q.T, s = q.s, fw = this.fwd, lf = this.left, H = this.b[FARM + 2], v = H.velAt(hp).slice(), x = q.v, sp = mul(sub(d1, d0), 1 / DT).slice(), tv = add(v, mul(sp, BAT.sweet)).slice(); q.pk = Math.max(q.pk, len(tv) * 0.6);
    if (u > M.a * 0.5 && u < M.U[M.h + 1] + 0.05) { const g = V((p[0] - hp[0]) * STR.kp + (lf[0] * x[0] + fw[0] * x[2] + C.v[0] - v[0]) * STR.kd, (p[1] - hp[1]) * STR.kp + (x[1] - v[1]) * STR.kd, (p[2] - hp[2]) * STR.kp + (lf[2] * x[0] + fw[2] * x[2] + C.v[2] - v[2]) * STR.kd), l = len(g), m = M.F * lerp(0.4, 1, this.calm); this.inner(H, hp, C, (l > m ? mul(g, m / l) : g).slice()); }
    if (u < M.a || u > M.U[M.h + 1] + 0.05) return; const L = q.hl || (q.hl = []), D = M.dir, n = norm(V(lf[0] * s * D[0] + fw[0] * D[2], D[1], lf[2] * s * D[0] + fw[2] * D[2])).slice(), at = [0.30, 0.48, 0.64, 0.78];
    for (const f of this.w.humans) { if (f === this || f.off || L.includes(f) || L.length > 3 || hyp(f.com[0] - this.com[0], f.com[2] - this.com[2]) > 1.9) continue; const O = f.state === 'stand' || f.state === 'kneel' ? q.high ? [HEAD, CHEST, UARM, UARM + 2, FARM, FARM + 2, ABD] : [CHEST, ABD, PELVIS, UARM, UARM + 2, FARM, FARM + 2, HEAD, THIGH, THIGH + 2] : [CHEST, ABD, PELVIS, HEAD, THIGH, THIGH + 2, UARM, UARM + 2, FARM, FARM + 2, SHIN_, SHIN_ + 2];
      let k = -1, c = null; for (const m of [0.5, 1]) { const e = mix3(d0, d1, m).slice(); for (const a of at) { c = mad(hp, e, a).slice(); k = this.touches(f, c, BAT.r, O); if (k >= 0) break; } if (k >= 0) break; } if (k < 0) continue; if (f === q.foe) q.hit = true; L.push(f); q.hs = M.hs; const J = M.J * clamp(q.pk / M.v, 0.65, 1.25) * this.oomph(q) * (L.length > 1 ? 0.75 : 1); this.blow(f, k, c, n, J, q); H.impulse(mul(n, -J * 0.06), hp); }
    for (const b of this.w.props) { if (!b.im || b.kind === 9 || L.includes(b) || hyp(b.p[0] - hp[0], b.p[1] - hp[1], b.p[2] - hp[2]) > 1.8) continue; let c = null; for (const a of at) { c = mad(hp, d1, a).slice(); if (len(sub(c, b.p)) < (b.tag === 'ball' || b.tag === 'nade' ? b.rad + 0.10 : (b.size || b.rad || 0.3) * 0.62 + 0.05)) break; c = null; } if (!c) continue; L.push(b); q.hs = 0.03; b.wake();
      if (b.tag === 'ball' || b.tag === 'nade') { const e = this.eye, g = e ? V(e[0], 0.34, e[1]) : V(n[0], 0.3, n[2]), z = 19 * Math.min(1, Math.sqrt(3 / b.m)); set3(b.v, mul(norm(g), z)); this.onThrow && b.tag === 'ball' && this.onThrow(b); } else b.impulse(add(mul(n, Math.min(150, b.m * 9)), V(0, Math.min(36, b.m * 2.4), 0)), c); this.onHit && this.onHit(c, 90, 'batP'); }
    if (!q.wall) { const r = this.w.ray(hp, d1, BAT.len, { staticOnly: true }); if (r && r.t < BAT.len - 0.04) { q.wall = true; q.hs = 0.05; this.onHit && this.onHit(r.p, 60, 'batW'); H.impulse(mul(n, -10), hp); if (u < M.b) q.t = Math.max(q.t, q.T * M.b); } } // у стіну — дзвенить і віддає в руки
  },
});
const SHIN_ = THIGH + 1;
