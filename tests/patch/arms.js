// ============================================================================
//  ЗБРОЯ Й КИДКИ: що вміють руки, коли гравець цілиться
// ============================================================================
const ARMS = [
  { n: 'Кулаки' },
  { n: 'Пістолет', mag: 12, cd: 0.2, J: 80, n_: 1, spr: 0.007, rl: 1.25, up: 1.1, auto: 0.3 },
  { n: 'Автомат', mag: 30, cd: 0.1, J: 36, n_: 1, spr: 0.018, rl: 1.6, up: 0.8, auto: 0 },
  { n: 'Дробовик', mag: 6, cd: 0.8, J: 36, n_: 8, spr: 0.04, rl: 2.0, up: 3.2, auto: 0.3 },
  { n: 'Граната', cd: 0.6 },
];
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
      else if (this.gun && this.state === 'stand' && this.armOff[1] < 0.4) { const u = 1 - this.rl / G.rl, w = Math.sin(Math.PI * clamp(u * 1.1 - 0.05, 0, 1)), g = add(C.p, add(mul(this.fwd, 0.30), add(mul(this.left, -0.05), V(0, 0.02, 0)))).slice(), b = add(C.p, add(mul(this.left, 0.19), add(mul(this.fwd, 0.05), V(0, -0.42, 0)))), k = smooth(0, 0.15, u) * smooth(1, 0.88, u); this.armTo(1, g, k, 1.5, norm(add(V(0, -1, 0), mul(this.left, -0.4)))); used[1] = 1; if (this.armOff[0] < 0.3 && !this.hold[0]) { this.armTo(0, mix3(add(g, mul(this.left, 0.05)), b, w * w), k, 1.5); used[0] = 1; } } }
    if (this.lob) this.lobArm(dt, used, C);
  },
  // ---- граната: рука заведена за голову, доки кнопку тримають; відпустили — кидок
  lobArm(dt, used, C) {
    const q = this.lob, up = this.state === 'stand' || this.state === 'kneel'; if (!up || this.stun > 0 || this.armOff[1] > 0.5 || this.holding) { this.lob = null; if (q.pin && !q.out) { const o = this.hand(1).slice(); this.onLob && this.onLob(o, this.b[FARM + 2].velAt(o).slice(), true); } return; } // збили з ніг, а чеку вже висмикнуто: граната випадає з руки
    q.t += dt; if (!q.pin && q.t > 0.1) { q.pin = true; this.onPin && this.onPin(this.hand(1)); } const fw = this.fwd, sh = add(C.p, qrot(C.q, V(-SHO_X, SHO_Y - 1.33, 0))).slice(), back = add(sh, add(mul(fw, -0.20), add(mul(this.left, -0.20), V(0, 0.24, 0)))).slice(), d = norm(V(q.at[0] - sh[0], 0, q.at[2] - sh[2])).slice(); let p = back;
    if (q.s < 0) { if (q.go && q.t > 0.22 && this.facing(q, dt)) q.s = 0; } else {
      q.s += dt; const u = q.s / 0.17, a = add(sh, add(mul(fw, 0.05), V(0, 0.55, 0))), f = add(sh, add(mul(d, 0.52), V(0, 0.22, 0))), e = Math.min(1, u), g = 1 - e; p = V(g * g * back[0] + 2 * g * e * a[0] + e * e * f[0], g * g * back[1] + 2 * g * e * a[1] + e * e * f[1], g * g * back[2] + 2 * g * e * a[2] + e * e * f[2]).slice(); if (u > 1) p = mix3(p, add(C.p, add(mul(fw, 0.30), add(mul(this.left, 0.05), V(0, -0.15, 0)))), smooth(1.2, 2.6, u)).slice();
      if (u > 0.72 && !q.out) { q.out = true; const o = this.hand(1).slice(); this.onLob && this.onLob(o, throwV(o, q.at, HURL.nade, 2).slice()); } if (u > 2.8) { this.lob = null; this.lobCd = ARMS[4].cd; return; }
    }
    this.armTo(1, p, smooth(0, 0.18, q.t), q.s < 0 ? 1.8 : 3, norm(add(mul(this.left, -1), V(0, 0.3, 0)))); used[1] = 1; if (!used[0] && !this.hold[0] && q.s < 0.1) { this.armTo(0, add(C.p, add(mul(d, 0.50), add(mul(this.left, 0.10), V(0, 0.16, 0)))), 0.9 * smooth(0, 0.2, q.t), 1.2); used[0] = 1; }
  },
  // ---- постріл гравця: куля летить у те, що під прицілом; хитає — розкид більший
  shootArm(m, G, A) {
    const w = this.w, F = this.b[FARM + 2], C = this.b[CHEST], up = this.state === 'stand' || this.state === 'kneel'; let d = sub(A.at, m.p); d = len(d) < 0.9 ? A.d.slice() : norm(d).slice(); const spr = G.spr * (1 + (up ? 2.5 : 5) * (1 - this.calm) + 2 * Math.min(1, this.unstable) + 0.5 * Math.min(1, hyp(this.vel[0], this.vel[2]) / 3)) * (A.zoom ? 1 : 1.7);
    const u = norm(cross(d, UP)).slice(), v = cross(u, d).slice(); F.impulse(add(mul(d, -1.5), V(0, G.up, 0)), m.p); C.impulse(mul(d, -2 - G.up * 2)); this.fired = (this.fired || 0) + 1; if (--this.mag[this.wpn] <= 0) this.reload(); let first = null, any = false;
    for (let i = 0; i < G.n_; i++) {
      const a = Math.random() * 6.283, r = spr * Math.sqrt(Math.random()) * (G.n_ > 1 && !i ? 0 : 1), e = norm(add(d, add(mul(u, Math.cos(a) * r), mul(v, Math.sin(a) * r)))).slice(), hit = w.ray(m.p, e, 70, { skip: this }); if (!i || (hit && !first)) first = hit; if (!hit) continue; const k = G.n_ > 1 ? clamp(1.25 - hit.t / 20, 0.3, 1) : 1, j = mul(e, G.J * k).slice(), h = hit.body.human;
      if (h) { if (h.kin && w.sim) w.sim.free(h); h.hit(hit.body.part, hit.p, j); any = true; h.onShoved && h.onShoved(this); } else if (hit.body.im) { hit.body.wake(); hit.body.impulse(mul(j, 0.6), hit.p); } if (i && this.onPellet) this.onPellet(hit);
    }
    if (any) this.hits_ = (this.hits_ || 0) + 1; this.onShot && this.onShot({ p: m.p, d }, first, this.wpn); return first;
  },
  // ---- одна кнопка атаки: який удар доречний саме зараз
  smart() {
    if (this.state !== 'stand' || this.pu || this.punchCd > 0 || this.shoveT > 0) return false; const f = this.mark(2.3), v = hyp(this.vel[0], this.vel[2]), T = this.w.time, n = this.cmb = T - (this.cmbT ?? -9) < 1.6 ? this.cmb + 1 : 0; let k;
    if (!f) { let near = false; for (const b of this.w.props) if (b.im && b.m < 60 && b.kind !== 9) { const x = b.p[0] - this.com[0], z = b.p[2] - this.com[2], l = hyp(x, z); if (l < 1.2 && b.p[1] - this.gy < 1.1 && x * this.fwd[0] + z * this.fwd[2] > 0.5 * l) { near = true; break; } } k = near ? 'kick' : n % 3 === 2 ? 'hook' : 'jab'; }
    else {
      const x = f.com[0] - this.com[0], z = f.com[2] - this.com[2], l = hyp(x, z) || 1, low = f.b[HEAD].p[1] - this.gy < 0.9, back = f.state === 'stand' && (x * f.fwd[0] + z * f.fwd[2]) / l > 0.45, dizzy = f.woundT > 0 || f.calm < 0.5;
      if (low) k = 'kick'; else if (back && n % 3 === 0 && l > 0.6) k = 'kick'; // лежачого — ногою, спиною до нас — копняк
      else if (l > 1.25 || v > 2.6) k = l > 1.7 || v > 2.6 ? 'kick' : 'hook'; // далеко чи з розбігу — нога дістає раніше за руку
      else k = dizzy ? ['slap', 'hook', 'kick'][n % 3] : ['jab', 'hook', 'slap', 'kick'][n % 4]; // зблизька — серія
    }
    const ok = this.strike(k); if (ok) this.cmbT = T; else if (n) this.cmb--; return ok;
  },
});
