// ============================================================================
//  4Б. СИМУЛЯЦІЯ: світ, люди, випробування й дії гравця без жодного малювання.
//  Той самий Sim працює або в окремому потоці (Web Worker), або в основному, якщо потоки недоступні.
//  Далекі люди (h.kin) не мають фізики: їх веде записаний цикл ходи (CLIP, tests/clipgen.mjs), а від дотику,
//  кулі чи наближення вони тієї ж миті стають повноцінним регдолом із тією самою позою і швидкістю.
// ============================================================================
let DT = 1 / 120; const CLIP = (() => { const c = /*CLIP*/null, s = atob(c.d), u = new Uint8Array(s.length); for (let i = 0; i < u.length; i++) u[i] = s.charCodeAt(i); const I = new Int16Array(u.buffer), F = Float64Array.from(I, x => x / 16000); return { ...c, idle: F.subarray(0, 84), walk: F.subarray(84) }; })();
const _rel = new Float64Array(84), _pa = new Float64Array(84), _pb = new Float64Array(84), KG = { y: 0, body: null, n: [0, 1, 0], mu: 1 };
const nl4 = (A, a, B, b, t, O, o) => { const s = A[a] * B[b] + A[a + 1] * B[b + 1] + A[a + 2] * B[b + 2] + A[a + 3] * B[b + 3] < 0 ? -1 : 1; const x = A[a] + (B[b] * s - A[a]) * t, y = A[a + 1] + (B[b + 1] * s - A[a + 1]) * t, z = A[a + 2] + (B[b + 2] * s - A[a + 2]) * t, w = A[a + 3] + (B[b + 3] * s - A[a + 3]) * t, l = 1 / hyp(x, y, z, w); O[o] = x * l; O[o + 1] = y * l; O[o + 2] = z * l; O[o + 3] = w * l; };
function kinPose(k, x, z, yaw, ph, O) { // поза всіх 12 тіл у світі
  const f = (ph - Math.floor(ph)) * CLIP.NF, i0 = Math.floor(f) % CLIP.NF * 84, i1 = (Math.floor(f) + 1) % CLIP.NF * 84, t = f - Math.floor(f), W = CLIP.walk, D = CLIP.idle, R = _rel, u = clamp(k.w, 0, 1), e = k.from ? smooth(0, 1, k.e) : 1;
  for (let o = 0; o < 84; o += 7) {
    for (let j = 0; j < 3; j++) { const a = W[i0 + o + j], b = a + (W[i1 + o + j] - a) * t; R[o + j] = D[o + j] + (b - D[o + j]) * u; } nl4(W, i0 + o + 3, W, i1 + o + 3, t, R, o + 3); nl4(D, o + 3, R, o + 3, u, R, o + 3);
    if (e < 1) { for (let j = 0; j < 3; j++) R[o + j] = k.from[o + j] + (R[o + j] - k.from[o + j]) * e; nl4(k.from, o + 3, R, o + 3, e, R, o + 3); }
  }
  const s = Math.sin(yaw), c = Math.cos(yaw), qs = Math.sin(yaw / 2), qc = Math.cos(yaw / 2); // qY(yaw) * R
  for (let o = 0; o < 84; o += 7) { const a = R[o], b = R[o + 2], X = R[o + 3], Y = R[o + 4], Z = R[o + 5], w = R[o + 6]; O[o] = x + a * c + b * s; O[o + 1] = k.gy + R[o + 1]; O[o + 2] = z + b * c - a * s; O[o + 3] = qc * X + qs * Z; O[o + 4] = qc * Y + qs * w; O[o + 5] = qc * Z - qs * X; O[o + 6] = qc * w - qs * Y; }
}
Object.assign(Human.prototype, {
  toKin() { // фізика → запис ходи: перші 0,35 с поза плавно перетікає
    const k = this.kin = { gy: this.gy, w: clamp(hyp(this.vel[0], this.vel[2]) / CLIP.v, 0, 1), ph: 0, vx: this.vel[0], vz: this.vel[2], e: 0, from: new Float64Array(84), n: Math.random() * 12 | 0, shown: true, avoid: 0 }, x = this.com[0], z = this.com[2], s = Math.sin(this.yaw), c = Math.cos(this.yaw), qs = Math.sin(-this.yaw / 2), qc = Math.cos(this.yaw / 2);
    this.release(); this.b.forEach((b, i) => { const o = i * 7, a = b.p[0] - x, d = b.p[2] - z, q = b.q; k.from[o] = a * c - d * s; k.from[o + 1] = b.p[1] - k.gy; k.from[o + 2] = d * c + a * s; k.from[o + 3] = qc * q[0] + qs * q[2]; k.from[o + 4] = qc * q[1] + qs * q[3]; k.from[o + 5] = qc * q[2] - qs * q[0]; k.from[o + 6] = qc * q[3] - qs * q[1]; });
    let best = 1e9; if (k.w > 0.2) for (let i = 0; i < CLIP.NF; i++) { let d = 0; for (const p of [SHIN, SHIN + 2, THIGH, THIGH + 2]) for (let j = 0; j < 3; j++) d += (CLIP.walk[i * 84 + p * 7 + j] - k.from[p * 7 + j]) ** 2; if (d < best) { best = d; k.ph = i / CLIP.NF; } }
    for (const b of this.b) { b.f.fill(0); b.t.fill(0); b.v.fill(0); b.w.fill(0); } this.sleep(true); this.modeT = 0; this.sub = '';
  },
  toBody() { // запис → фізика: поза й швидкості кожного тіла беруться із самого запису, тож ривка немає
    const k = this.kin; if (!k) return; this.kin = null; const dt = DT, x = this.com[0], z = this.com[2], v = hyp(k.vx, k.vz); kinPose(k, x, z, this.yaw, k.ph, _pa); kinPose(k, x - k.vx * dt, z - k.vz * dt, this.yaw - (k.yv || 0) * dt, k.ph - v * dt / CLIP.stride, _pb);
    this.b.forEach((b, i) => { const o = i * 7; b.place(V(_pa[o], _pa[o + 1] + 0.004, _pa[o + 2]), Q(_pa[o + 3], _pa[o + 4], _pa[o + 5], _pa[o + 6])); for (let j = 0; j < 3; j++) b.v[j] = (_pa[o + j] - _pb[o + j]) / dt; set3(b.w, mul(qlog(qmul(b.q, qconj(Q(_pb[o + 3], _pb[o + 4], _pb[o + 5], _pb[o + 6])))), 1 / dt)); b.f.fill(0); b.t.fill(0); b.asleep = false; b.still = 0; b.touch = b.tipT = 9; });
    for (const j of this.j) { const A = j.A, B = j.B, a = qrot(A.q, j.la), b = qrot(B.q, j.lb); for (let i = 0; i < 3; i++) B.p[i] = A.p[i] + a[i] - b[i]; } // суглоби сходяться точно
    for (const j of this.j) { j.mi.fill(0); j.pi.fill(0); for (const r of j.rows) r.acc = 0; set4(j.prev, qmul(qconj(j.A.q), j.B.q)); set4(j.tq, j.prev); }
    this.measure(); set3(this.pvel, this.vel); this.b.forEach((b, i) => set3(this.pv[i], b.v)); this.vp && set3(this.vp, this.vel); this.vr && (this.vr[0] = k.vx, this.vr[1] = k.vz); this.vt[0] = k.vx; this.vt[1] = k.vz; this.state = 'stand'; this.sub = ''; this.st = 0; this.bst = ''; this.bdt = this.bk = 0; this.calm = 1; this.stun = this.react = 0; this.jolt = 0; this.gy = k.gy; this.noSup = this.airT = this.jumpT = 0; this.gath = null; this.yawV = 0; this.modeT = 0;
    const sw = k.w > 0.35 ? CLIP.sw[Math.floor((k.ph - Math.floor(k.ph)) * CLIP.NF) % CLIP.NF] : 0; for (const f of this.feet) { const p = this.sole(f); f.swing = false; f.yaw = this.yaw; f.goal = null; f.since = 0.3; f.gb = this.w.ground; set3(f.plant, V(p[0], k.gy, p[2])); set3(f.pos, f.plant); if (!(sw >> f.i & 1)) { f.b.tipT = f.b.touch = 0; this.last = 1 - f.i; } } if (sw) this.last = sw === 1 ? 1 : 0;
    const w = this.w, i = w.far.indexOf(this); if (i >= 0) w.far.splice(i, 1); if (!w.humans.includes(this)) w.humans.push(this); if (w.sim) w.sim.dirty = true;
  },
  kinStep(dt, w) { // раз на тік: рух, а поза — лише якщо людину видно
    const k = this.kin, l = hyp(this.want[0], this.want[1]), m = l > CLIP.v * 1.15 ? CLIP.v * 1.15 / l : 1, ax = this.want[0] * m - k.vx, az = this.want[1] * m - k.vz, a = hyp(ax, az), q = a > 2.6 * dt ? 2.6 * dt / a : 1; k.vx += ax * q; k.vz += az * q; const v = hyp(k.vx, k.vz), y0 = this.yaw;
    if (k.pu > 0) k.pu -= dt; const ty = v > 0.25 && !(k.pu > 0) ? Math.atan2(k.vx, k.vz) : this.face ?? null; this.yaw = ty === null ? this.yaw : wrapPi(this.yaw + clamp(wrapPi(ty - this.yaw) * 6, -3.2, 3.2) * dt); k.yv = wrapPi(this.yaw - y0) / dt; this.com[0] += k.vx * dt; this.com[2] += k.vz * dt; this.vel[0] = k.vx; this.vel[1] = 0; this.vel[2] = k.vz; this.t += dt;
    k.ph += (k.pu > 0 && k.vx * Math.sin(this.yaw) + k.vz * Math.cos(this.yaw) < 0 ? -v : v) * dt / CLIP.stride; k.w += (clamp(v / CLIP.v * 1.05, 0, 1) - k.w) * damp(7, dt); if (k.from && (k.e += dt / 0.35) >= 1) k.from = null; this.com[1] = k.gy + 0.97; this.steps = this.steps | 0;
    if (w.lazy || !this.shown) k.shown = false; else this.posed();
  },
  posed() { // тіла стають туди, де людина є саме зараз; хто щойно ввійшов у кадр, не тягнеться зі старого місця
    const k = this.kin, n = !k.shown; kinPose(k, this.com[0], this.com[2], this.yaw, k.ph, _pa); for (let i = 0; i < NB; i++) { const b = this.b[i], o = i * 7; if (!n) { set3(b.p0, b.p); set4(b.q0, b.q); } b.p[0] = _pa[o]; b.p[1] = _pa[o + 1]; b.p[2] = _pa[o + 2]; b.q[0] = _pa[o + 3]; b.q[1] = _pa[o + 4]; b.q[2] = _pa[o + 5]; b.q[3] = _pa[o + 6]; if (n) { set3(b.p0, b.p); set4(b.q0, b.q); } } k.shown = true; this.shp = -1;
  },
  shapesNow() { if (this.shp === this.w.time) return; this.shp = this.w.time; if (this.kin && !this.kin.shown) { kinPose(this.kin, this.com[0], this.com[2], this.yaw, this.kin.ph, _pa); for (let i = 0; i < NB; i++) { const b = this.b[i], o = i * 7; for (let j = 0; j < 3; j++) b.p[j] = _pa[o + j]; for (let j = 0; j < 4; j++) b.q[j] = _pa[o + 3 + j]; } } for (const b of this.b) for (const s of b.shapes) s.update(); },
});
const FULL = 5, SPOTS = [[0, -1.5, 0.35], [0.4, 4.2, -2.6], [-3.6, 1.6, 2.2], [-6.5, -5.8, 0.6], [6.6, -3.4, -1.2]], CROWD = 40;
class Sim {
  constructor(o = {}) {
    const w = this.w = new World(); buildLevel(w); w.far = []; w.sim = this; this.truck = new Truck(w); this.level = w.bodies.filter(b => !b.human); this.spots = SPOTS.map(p => p.slice());
    this.humans = []; this.npcs = []; this.ev = []; this.lastHit = new WeakMap(); this.in = { x: 0, z: 0, grab: false }; this.view = null; this.budget = o.budget || 6; this.auto = !!o.auto; this.lodOn = true; this.hold = 0; this.test = null; this.drag = this.fire = null; this.k = 0; this.gunOn = false; this.load = this.unit = this.raw = this.late = this.calmAt = 0; this.over = false; this.full = FULL; this.dirty = false; this.ctx = { w, truck: this.truck, ball: (p, v) => this.addBall(p, v), boom: p => this.blast(p), o: [] };
    this.ensure(5); this.me = this.humans[0]; this.me.player = true; this.npcs.forEach((n, i) => n.t = 1.5 + i); this.sync();
  }
  emit(...a) { if (this.ev.length < 400) this.ev.push(a); }
  // ---- люди
  ensure(n) { // створює людей до n; хто не потрібен — вимкнений (off)
    const w = this.w; n = Math.min(n, CROWD); while (this.humans.length < n) {
      const i = this.humans.length, s = this.spots[i] || (this.spots[i] = this.freeSpot()), h = new Human(w, s[0], s[1], s[2], { lazy: 0.5 + (i % 5) * 0.25, kind: i % 2, swimT: i ? 45 : 0 }); this.humans.push(h); h.parked = false; h.id = i; h.shown = true; h.modeT = 9; h.fast = 0;
      if (i) { const n = new Walker(h); n.h = h; h.npc = n; n.t = Math.random() * 4; this.npcs.push(n); }
      h.onStep = (f, s) => this.emit('step', f.plant.slice(), s); h.onShot = (m, hit) => this.emit('shot', { p: Array.from(m.p), d: Array.from(m.d) }, hit ? { t: hit.t, p: hit.p.slice() } : null); h.onHit = (p, s, k, o, part, d, ko) => this.emit('hit', p ? Array.from(p) : Array.from(h.com), k || 'soft', s || 60, h.id, o ? o.id : -1, part === HEAD ? 1 : 0, ko ? 1 : 0, d ? Array.from(d) : null);
    }
  }
  freeSpot() { for (let k = 0; k < 200; k++) { const x = -13 + Math.random() * 27, z = QUAY + 4 + Math.random() * 22; if (this.flat(x, z, 0) && this.humans.every(h => hyp(h.com[0] - x, h.com[2] - z) > 1.4)) return [x, z, Math.random() * 6.28]; } return [(Math.random() - 0.5) * 16, 0, 0]; }
  flat(x, z, y, r = 0.45) { for (let i = 0; i < 5; i++) { const g = this.w.groundAt(x + (i === 1 ? r : i === 2 ? -r : 0), z + (i === 3 ? r : i === 4 ? -r : 0), y + 1.7, KG); if (Math.abs(g.y - y) > 0.03 || g.n[1] < 0.999 || g.mu < 0.3 || (g.body.im || g.body.moving)) return false; } const W = LEVEL.wind; return waterAt(x, z) < y - 0.2 && !(W && x > W.x0 && x < W.x1 && z > W.z0 && z < W.z1 + 1); }
  sync() { const H = this.w.humans, F = this.w.far; H.length = F.length = 0; for (const h of this.humans) if (!h.off && !h.fz) (h.kin ? F : H).push(h); this.park(); }
  park() { // тіла й суглоби тих, хто не рахується, зовсім виходять зі світу: сотні сплячих тіл теж коштують часу
    const w = this.w, out = h => h && (h.off || h.fz || h.kin); let ch = false; for (const h of this.humans) { const p = !!out(h); if (p !== !!h.parked) { h.parked = p; ch = true; } } if (!ch) return;
    const B = w.bodies.filter(b => !b.human), J = w.joints.filter(j => !(j.own || (j.own = j.A.human && j.A.human === j.B.human && j.A.human.j.includes(j) || this.humans.some(h => h.root === j || h.rootC === j)))); for (const h of this.humans) if (!h.parked) { B.push(...h.b); J.push(...h.j, h.root, h.rootC); } w.bodies.length = w.joints.length = 0; for (const b of B) w.bodies.push(b); for (const j of J) w.joints.push(j);
  }
  free(h) { h.kin && h.toBody(); if (h.fz) { h.fz = 0; h.sleep(false); this.sync(); } }
  wakeAll() { for (const h of this.humans) if (!h.off) this.free(h); this.hold = 90; }
  cast(n) { this.ensure(n); let out = false; this.humans.forEach((h, i) => { const off = i >= n; if (!!h.off === off) return; h.kin = null; h.off = off; h.nm.send('stopAllBehaviours'); freeAgent(h); h.release(); h.gun = false; this.home(h, i); out = out || off; }); if (out) { for (const h of this.humans) if (!h.off) { h.release(); h.foe = h.saving = null; } if (this.drag && this.drag.b.human && this.drag.b.human.off) this.drop(); } for (const h of this.humans) { if (h.kin) continue; if (h.off || h.fz) h.sleep(!!h.off); h.fz = 0; if (!h.off) h.sleep(false); } this.sync(); }
  crowd(n) { this.size = n; this.cast(this.test ? Math.max(n, 1 + this.ctx.o.length) : n); }
  home(h, i) { const s = this.spots[i]; if (h.kin || h.fz) { h.kin = null; h.fz = 0; h.sleep(false); } h.modeT = 0; h.teleport(s[0], 0, s[1], s[2]); this.sync(); }
  sees(h) { const V_ = this.view; let s = true; if (V_ && h.d > 5) { const a = h.com[0] - V_.p[0], b = h.com[1] - V_.p[1], c = h.com[2] - V_.p[2], l = hyp(a, b, c); s = l < 3 || (a * V_.d[0] + b * V_.d[1] + c * V_.d[2]) / l > V_.c; } return h.shown = s; } // чи потрапляє людина в кадр
  govern() { // диспетчер: чи рахувати ощадно. Вмикається із запасом — за прогнозом, а не коли кадр уже пропущено, — і не скаче: назад лише після 5 с спокою
    const T = this.w.time, ask = Math.max(this.load, this.unit * (this.pile() + 3)); if (T < this.calmAt - 5) this.calmAt = T; if (this.over ? ask > 4.2 : ask > 7 || this.late > 2.4) { this.over = true; this.calmAt = T; } else if (this.over && T - this.calmAt > 5) { this.over = false; this.late = 0; }
    this.full = this.over && this.raw > 7.5 ? 3 : FULL; return this.over; // зовсім повільний пристрій: менше людей із повною фізикою одночасно
  }
  lod() { // хто рахується повністю, хто йде за записом
    const me = this.me, T = this.truck, N = this.humans, L = this.rank || (this.rank = []), hot = this.load > 4.5, over = this.govern(), stay = over ? 0.6 : 0.8; this.w.tight = over && !this.test; if (this.hold > 0) this.hold -= 8; L.length = 0; let must = 1;
    for (const h of N) {
      if (h === me || h.off) continue; h.modeT += 8 * DT; const x = h.com[0], y = h.com[1], z = h.com[2], d = h.d = hyp(x - me.com[0], z - me.com[2]); this.sees(h); if (h.kin && h.shown && !h.kin.shown && !this.w.lazy) h.posed(); L.push(h);
      const busy = h.agent || h.foe || h.gun || h.saving || h.holding || h.carry || h.towing || h.hasLoad || (this.test && this.ctx.o.includes(h)) || (this.drag && this.drag.b.human === h) || h.npc.fear > 0;
      if (over && h.npc.fear > 0 && d > 3) h.npc.fear = 0; h.thrift = this.w.tight; h.easy = h.kin || (h.state === 'stand' && h.calm > (over ? 0.55 : 0.92) && !h.nm.stag && !h.nm.fire && !h.nm.zap && !h.nm.dead && !h.nm.drunk && h.pain < (over ? 0.5 : 0.15) && h.woundT <= 0 && !h.airT && h.noSup === 0 && (over || !(h.threatW > 0)) && Math.max(h.limp[0], h.limp[1]) < 0.1 && hyp(h.vel[0], h.vel[2]) < 1.9 && hyp(h.want[0], h.want[1]) < 2); h.may = this.lodOn && this.hold <= 0 && !busy && h.easy; if (!h.may) must++;
    }
    L.sort((a, b) => a.d + (a.shown ? 0 : 6) - b.d - (b.shown ? 0 : 6)); let room = over ? 0 : Math.max(1, this.budget - must), ch = false, rank = 0; // тим, хто падає чи б'ється, фізика потрібна завжди; решті — лише скільки лишилось місця
    for (const h of L) {
      let near = h.may && h.shown && room > 0 && h.d < (h.kin ? 9 : 11.5); if (near) room--;
      if (!h.kin) { h.brainN = !h.easy ? 2 : hot && !h.want[0] && !h.want[1] ? 4 : hot || h.d > 7 ? 3 : 2; }
      if (h.kin) { if (!h.may || (near && h.modeT > 0.8)) h.toBody(); continue; }
      const extra = over && ++rank > this.full, idle = h.may && !near && h.modeT > (extra ? 0.25 : stay) && (!over || extra || h.calm > 0.85); if (idle && !h.fz && this.flat(h.com[0], h.com[2], h.gy, 0.22) && (over ? hyp(h.com[0] - T.x, h.com[2] - T.z) > 3.4 && !this.inWay(h.com, 1.2) : hyp(h.com[0] - T.x, h.com[2] - T.z) > (T.speed > 0.8 ? 9 : 4)) && (extra || !this.threat(h, 1.35))) { h.toKin(); ch = true; continue; }
      const fz = idle && !h.shown && h.d > 7 ? 1 : 0; if (fz !== (h.fz || 0)) { h.fz = fz; h.sleep(!!fz); ch = true; } // стоїть невидимо на сходах чи помості: завмирає
    } if (ch) this.sync();
  }
  pile() { const m = this.me.com; let n = this.w.humans.length; for (const h of this.w.far) if (hyp(h.com[0] - m[0], h.com[2] - m[2]) < 1.8) n++; return n; } // скільки людей довелося б рахувати повністю, якщо гравець зараз зачепить купу
  posts() { // спрощена людина поруч із повною — одне тверде тіло: крізь неї не пройти, а поштовх зсуває її, як живу вагу
    const w = this.w, P = w.posts; P.length = 0; for (const h of w.far) {
      const c = h.com, k = h.kin; let on = false; for (const g of w.humans) if (hyp(g.com[0] - c[0], g.com[2] - c[2]) < 1.6) { on = true; break; } if (!on) { k.pr = 0.17; continue; }
      let b = h.post; if (!b) { b = h.post = new Body(0); b.post = h; b.moving = true; b.add(CAP, { a: [0, 0.36, 0], b: [0, 1.48, 0], r: 0.17, mu: 0.3 }); }
      k.pr = Math.min(0.17, (k.pr || 0.04) + DT * 0.4); b.p[0] = c[0]; b.p[1] = k.gy; b.p[2] = c[2]; set3(b.p0, b.p); b.v[0] = k.vx; b.v[2] = k.vz; const s = b.shapes[0]; s.r = k.pr; s.update(); P.push(b);
    }
  }
  pushed() { // що контакти зробили зі спрощеними: слабкий поштовх зсуває, сильний повертає повну фізику
    for (const b of this.w.posts) { const h = b.post, k = h.kin, J = b.f; if (!k) continue; const x = J[0] / 70, z = J[2] / 70, l = hyp(x, z); J.fill(0); if (l < 1e-4) continue; const q = Math.min(1, 0.35 / l); k.vx += x * q; k.vz += z * q; k.pu = 0.5; if (hyp(k.vx - h.want[0], k.vz - h.want[1]) > 1.3) h.toBody(); }
  }
  threat(h, k = 1) { // чи торкнеться його хтось за найближчі 0,25 с
    const T = this.w.tight, c = h.com, v = h.kin ? [h.kin.vx, h.kin.vz] : [h.vel[0], h.vel[2]]; for (const g of this.w.humans) { if (g === h) continue; const st = g.state === 'stand', sp = hyp(g.vel[0], g.vel[2]); if (g !== this.me && (st || T) && sp < (T ? st ? 2.6 : 1.3 : 1.9)) continue; const x = c[0] - g.com[0], z = c[2] - g.com[2], d2 = x * x + z * z; if (d2 > 9) continue; const a = v[0] - g.vel[0], b = v[1] - g.vel[2], t = clamp(-(x * a + z * b) / (a * a + b * b + 1e-6), 0, 0.25 * k), r = (T ? st ? 0.5 : 0.75 : st ? 0.62 : 1.15) * k; if (hyp(x + a * t, z + b * t) < r) return true; } return false;
  }
  inWay(c, m = 0) { const T = this.truck; if (T.speed <= 0.8) return false; const fx = Math.sin(T.yaw), fz = Math.cos(T.yaw), x = c[0] - T.x, z = c[2] - T.z, a = x * fx + z * fz; return a > -3.2 - m && a < 4 + T.speed * 1.1 + m && Math.abs(x * fz - z * fx) < 2.4 + m; } // чи на шляху пікапа
  reach(grab) { // удар, поштовх чи захват дістає і тих, хто йшов за записом, але лише тих, до кого справді дотягнутися: спереду, а захват — двох найближчих
    const me = this.me, fx = me.fwd[0], fz = me.fwd[2], L = []; if (grab && me.holding) return; for (const h of this.humans) { if (h === me || h.off || h.fz) continue; const x = h.com[0] - me.com[0], z = h.com[2] - me.com[2], a = x * fx + z * fz, s = Math.abs(x * fz - z * fx), d = hyp(x, z); if (d < (grab ? 1.15 : 1.45) && a > -0.15 && s < (grab ? 0.8 : 0.7)) L.push([d, h]); }
    L.sort((a, b) => a[0] - b[0]); for (const [, h] of grab ? L.slice(0, 2) : L) h.kin ? h.toBody() : h.modeT = Math.min(h.modeT, 0.2);
  }
  alarms() { // дотик, що ось-ось станеться: запис → фізика до, а не після нього
    const F = this.w.far, T = this.truck, tight = this.w.tight;
    for (let i = F.length - 1; i >= 0; i--) { const h = F[i], c = h.com, k = h.kin; let go = this.threat(h) || (!tight && hyp(h.want[0], h.want[1]) > 2) || this.inWay(c);
      if (!go) for (const p of this.w.props) { if (p.asleep || p === T.b || (!p.im && !p.moving)) continue; const v = len(p.v), x = c[0] - p.p[0], y = c[1] - p.p[1], z = c[2] - p.p[2], d = hyp(x, y, z), r = (p.rad || 0.5) + 0.7; if (d < r + 0.3 && (v > 0.3 || p.moving)) { go = true; break; } if (v > 2 && d < 9) { const a = (x * p.v[0] + y * p.v[1] + z * p.v[2]) / v; if (a > 0 && a < v * 0.35 && d * d - a * a < r * r) { go = true; break; } } }
      if (go) { h.toBody(); continue; }
      if (++k.n % 3 === 0) { // ями, сходи, ящики попереду: обійти, а не лізти
        const v = hyp(k.vx, k.vz), l = hyp(h.want[0], h.want[1]); if (l > 0.1 && !this.flat(c[0] + h.want[0] / l * 0.7, c[2] + h.want[1] / l * 0.7, k.gy)) { h.npc.goal = null; h.npc.t = 0.4 + Math.random(); h.want[0] = h.want[1] = 0; k.vx *= 0.3; k.vz *= 0.3; k.turn = (k.turn || 0) + 1; if (k.turn > 5 && !this.flat(c[0], c[2], k.gy, 0.22)) { h.toBody(); continue; } } else if (v > 0.5) k.turn = 0; }
      for (const L of [F, this.w.humans]) for (const g of L) { if (g === h) continue; const x = c[0] - g.com[0], z = c[2] - g.com[2], d = hyp(x, z); if (d > 0.75 || d < 1e-3) continue; const q = Math.min((0.75 - d) * 0.03, 0.006) / d; c[0] += x * q; c[2] += z * q; } } // розступаються
  }
  // ---- дії гравця: те саме викликають кнопки, тести й потік
  cmd(n, ...a) { return this['on_' + n](...a); }
  ray(R, max) { const h = this.w.ray(R.o, R.d, max); if (h && h.body.human) this.free(h.body.human); return h; }
  on_jump() { this.me.jump = true; } on_shove() { this.reach(); this.me.shove(); } on_punch() { this.reach(); this.me.punch(); } on_trip() { const me = this.me; me.knock(); me.b[CHEST].impulse(mul(me.fwd, 60)); }
  on_push() { const a = Math.random() * 6.28, J = 150 + Math.random() * 110, d = V(Math.sin(a) * J, 0, Math.cos(a) * J).slice(); for (const [i, k] of [[PELVIS, 0.35], [ABD, 0.15], [CHEST, 0.5]]) this.me.b[i].impulse(mul(d, k)); }
  on_ram() { this.truck.ram(this.me); } on_nm(name, p) { this.me.nm.send(name, p); } on_tune(o) { const m = TUNE.mortal; Object.assign(TUNE, o); if (m && !TUNE.mortal) for (const h of this.humans) if (!h.kin) h.nm.send('setCharacterHealth', { health: 1 }); }
  addBall(p, v) { makeBall(this.w, p, v); this.emit('ball'); } on_ball(p, v) { this.addBall(p, v); }
  on_ballAt() { const h = this.me, a = Math.random() * 6.28, d = 6, o = [h.com[0] + Math.sin(a) * d, h.gy + 1.5, h.com[2] + Math.cos(a) * d], T = 0.42, t = add(h.b[CHEST].p, V(h.vel[0] * T, 0, h.vel[2] * T)); this.addBall(o, [(t[0] - o[0]) / T, (t[1] - o[1]) / T + 4.9 * T, (t[2] - o[2]) / T]); }
  on_place(x, y, z, yaw) { this.me.teleport(x, y, z, yaw); } on_crowd(n) { this.crowd(n); } on_wakeAll() { this.wakeAll(); }
  on_gun(v) { this.gunOn = v; if (!this.test) { this.me.gun = v; this.me.aim = null; } }
  on_reset() { this.stopTest(); resetLevel(); this.humans.forEach((h, i) => { if (h.off) return; h.nm.drunk = 0; this.home(h, i); }); this.drop(); }
  shove(h) { if (h !== this.me) h.onShoved?.(this.me); }
  shoot(R, J) { const hit = this.ray(R, 60), f = this.fire; if (hit) this.emit('spark', hit.p); if (f && hit && hit.body.im) { f.b = hit.body; f.l = qirot(hit.body.q, sub(hit.p, hit.body.p)).slice(); } this.emit('bang', !!(hit && hit.body.im)); if (!hit || !hit.body.im) return; const j = mul(R.d, J).slice(), h = hit.body.human; if (h) { h.hit(hit.body.part, hit.p, j); this.shove(h); } else hit.body.impulse(mul(j, 0.8), hit.p); }
  on_shoot(R) { this.shoot(R, 95); } on_fire(R) { if (!R) { this.fire = null; return; } if (this.fire) { this.fire.R = R; return; } this.fire = { R, t: 0.3 }; this.shoot(R, 95); }
  blast(p) { for (const h of this.humans) if (!h.off && hyp(h.com[0] - p[0], h.com[2] - p[2]) < 6.5) this.free(h); const g = this.w.groundAt(p[0], p[2], p[1] + 0.2, KG), y = p[1] - g.y < 1 && !g.body.im && !g.body.moving ? g.y : null; explode(this.w, p); this.emit('boom', Array.from(p), y); } on_boom(p) { this.blast(p); }
  on_shotgun(R) { this.fire = null; const D = R.d.slice(), u = norm(cross(D, V(0, 1, 0))).slice(), v = cross(u, D).slice(); this.emit('shotgun'); for (let i = 0; i < 8; i++) { const a = i * 0.785, r = i ? 0.028 * (0.6 + 0.4 * Math.random()) : 0, d = norm(add(D, add(mul(u, Math.cos(a) * r), mul(v, Math.sin(a) * r)))).slice(), hit = this.ray({ o: R.o, d }, 60); if (!hit) continue; this.emit('spark', hit.p); const h = hit.body.human, k = clamp(1.25 - hit.t / 22, 0.35, 1); if (h) { h.hit(hit.body.part, hit.p, mul(d, 40 * k)); this.shove(h); } else if (hit.body.im) hit.body.impulse(mul(d, 36 * k), hit.p); } }
  on_taser(R) { const hit = this.ray(R, 40); this.emit('taser'); if (hit) this.emit('spark', hit.p); const h = hit && hit.body.human; if (h) { h.nm.send('electrocute'); this.emit('arc', h.id, add(R.o, V(0, -0.35, 0)).slice()); this.shove(h); } }
  on_aim(R, shot) { const me = this.me; if (!me.gun || this.test) return; const hit = this.w.ray(R.o, R.d, 60), h = hit && hit.body.human, p = (hit ? hit.p : mad(R.o, R.d, 30)).slice(), n = me.aim ? me.aim.shots : 0; if (h === me) return; if (h && shot) this.free(h); me.aim = h ? { h, part: hit.body.part, shots: n, hold: 3, t: 0 } : { p, shots: n, hold: 3, t: 0 }; if (shot) me.aim.shots = Math.min(3, n + 1); }
  ref(b) { return b.human ? [0, b.human.id, b.part] : LEVEL.balls.includes(b) ? [1, LEVEL.balls.indexOf(b)] : [2, this.level.indexOf(b)]; } // адреса тіла, однакова в обох потоках
  deref(r) { return r[0] === 0 ? this.humans[r[1]].b[r[2]] : r[0] === 1 ? LEVEL.balls[r[1]] : this.level[r[1]]; }
  on_grab(R, ref, l, depth) { const b = this.deref(ref); if (!b || !b.im) return; if (b.human) this.free(b.human); b.wake(); this.drag = { b, l, depth, R }; if (b.human) b.human.held = true; } on_drag(R) { if (this.drag) this.drag.R = R; }
  drop() { if (this.drag && this.drag.b.human) this.drag.b.human.held = false; this.drag = null; } on_drop() { this.drop(); } on_unfire() { this.fire = null; }
  // ---- випробування
  on_test(id) { const T = TESTS.find(t => t.id === id), me = this.me; this.stopTest(1); resetLevel(); this.drop(); me.nm.send('setCharacterHealth', { health: 1 }).send('stopAllBehaviours'); let [x, y, z, a] = T.at; if (T.ride) { const b = LEVEL[T.ride]; x = b.p[0]; z = b.p[2]; } me.want = [0, 0]; me.teleport(x, y, z, a); const w = T.with || []; if (1 + w.length > this.humans.filter(h => !h.off).length) this.cast(1 + w.length);
    this.ctx.o = w.map((q, k) => { const o = this.humans[k + 1]; this.free(o); o.nm.send('stopAllBehaviours'); freeAgent(o); o.teleport(...q); o.helper = false; o.agent = { update() { } }; return o; }); this.humans.forEach((h, i) => { if (i > w.length && !h.off && hyp(h.com[0] - x, h.com[2] - z) < 4) this.home(h, i); }); me.gun = false; me.aim = null; this.test = { T, t: 0, i: 0, fell: 0, up: 0, s0: me.steps }; this.emit('testOn', id); }
  stopTest() { const q = this.test; if (!q) return; q.T.end?.(this.me, this.ctx); const n = this.ctx.o.length; this.test = null; for (let k = 0; k <= n; k++) { const h = this.humans[k]; freeAgent(h); if (k) { h.nm.send('stopAllBehaviours'); h.nm.drunk = 0; this.home(h, k); } } this.ctx.o = []; if (this.size) this.cast(this.size); this.me.gun = this.gunOn; this.emit('testOff', q.T.id); }
  on_stopTest() { this.stopTest(); }
  tickTest() { const q = this.test, me = this.me; q.T.f(me, q.t, q.i++, this.ctx); q.t += DT; const down = /fall|down|getup|kneel/.test(me.state); if (down && !q.fell) q.fell = q.t; if (q.fell && !down && !q.up) q.up = q.t; if (down) q.up = 0; if (q.t < q.T.T) return; const r = { steps: me.steps - q.s0, fell: q.fell, up: q.up }; this.stopTest(); this.emit('testEnd', q.T.id, r); }
  // ---- прогрів: поки гра завантажується, люди «за лаштунками» роблять усе, що робитимуть у грі, — і браузер встигає оптимізувати код до першого удару, а не під час нього
  warm(max = 1800) {
    const t0 = performance.now(), me = this.me, o = this.humans[1], p = this.humans[2], ok = () => performance.now() - t0 < max, go = (n, x = 0, z = 0) => { for (let i = 0; i < n && ok(); i++) { this.in.x = x; this.in.z = z; this.tick(); } }, put = (h, x, z, a) => { this.free(h); h.teleport(x, 0, z, a); if (h.npc) h.npc.t = 9; h.want[0] = h.want[1] = 0; }; let r = 0; this.auto = false; this.view = { p: [0, 1.8, -5], d: [0, 0, 1], c: 0.6 };
    const acts = [() => { put(o, 0, 0, 3.1); put(me, 0, -2.6, 0); go(110, 0, 6.4); go(30); }, () => { put(p, 0, 0.8, 3.1); put(me, 0, 0, 0); this.on_shove(); go(40, 0, 1.4); this.on_punch(); go(40); }, () => { me.go('fall', 'падіння'); go(150); }, () => { put(o, 1, 0, 0); this.on_shoot({ o: [1, 1.2, -3], d: [0, 0, 1] }); go(40, 1.5); }, () => { put(me, -1, -1, 1.5); go(60, 6.4); this.on_jump(); go(70, 6.4); }, () => { this.w.tight = true; DT = 1 / 60; go(60, 0, 1.6); DT = 1 / 120; this.w.tight = false; }];
    while (ok() && r < 12) acts[r++ % acts.length]();
    DT = 1 / 120; this.on_reset(); for (const h of this.humans) { h.want[0] = h.want[1] = 0; h.nm.send('setCharacterHealth', { health: 1 }).send('stopAllBehaviours'); h.foe = null; h.steps = 0; } this.npcs.forEach((n, i) => { n.fear = 0; n.t = 1.5 + i; n.goal = null; }); this.in = { x: 0, z: 0, grab: false }; this.view = null; this.k = 0; this.over = false; this.late = this.raw = 0; this.load = this.unit = 0; this.budget = 6; this.auto = true; this.lastHit = new WeakMap(); this.sync(); const c = []; for (let i = 0; i < 10; i++) c.push(this.run(2)); c.sort((a, b) => a - b); this.load = c[5]; this.raw = c[5]; this.unit = c[5] / (this.w.humans.length + 3); this.k = 0; this.ev = []; return performance.now() - t0; // швидкість пристрою вже відома: економія діє з першого кадру
  }
  // ---- один тік 1/120 с
  tick() {
    const w = this.w, me = this.me, I = this.in, k = this.k++; me.want[0] = I.x; me.want[1] = I.z; me.grab = I.grab; if (I.grab && k % 8 === 0) this.reach(true); if (this.test && (I.x || I.z)) { this.stopTest(); this.emit('testCut'); } if (this.test) this.tickTest(); updateLevel(w, DT); this.truck.update(DT);
    for (let i = 0; i < this.npcs.length; i++) { const n = this.npcs[i], h = n.h, r = h.kin ? 12 : 4; if (!h.off && !h.fz && (k + i) % r === 0) n.update(DT * r, me, this.truck); }
    for (let i = 0; i < w.humans.length; i++) { const h = w.humans[i]; h.update(DT); if (waterForces(h, DT) > 6) h.teleport(h === me ? 0 : -6 + Math.random() * 12, 0, -9 + Math.random() * 3, 0); } waterProps(w, DT);
    const g = this.drag; if (g) { const b = g.b, hm = b.human, a = add(b.p, qrot(b.q, g.l)), v = b.velAt(a), t = mad(g.R.o, g.R.d, g.depth); g.a = a.slice(); g.t = t.slice(); const M = hm ? 34 : Math.min(b.m, 60), e = sub(t, a); let F = V(e[0] * 70 * M - v[0] * 11 * M, e[1] * 70 * M - v[1] * 11 * M, e[2] * 70 * M - v[2] * 11 * M); const l = len(F), mx = hm ? 1500 : b.m * 70; if (l > mx) F = mul(F, mx / l); b.force(F, a); if (hm && hm.state === 'getup') hm.go('fall'); }
    const f = this.fire; if (f && (f.t -= DT) <= 0) { f.t = 0.115; let R = f.R; const h = w.ray(R.o, R.d, 60); if (!(h && h.body.im) && f.b) { const o = R.o, t = add(f.b.p, qrot(f.b.q, f.l)), k = 0.05; R = { o, d: norm(V(t[0] - o[0] + (Math.random() - 0.5) * k, t[1] - o[1] + (Math.random() - 0.5) * k, t[2] - o[2] + (Math.random() - 0.5) * k)).slice() }; } this.shoot(R, 30); } // ціль відійшла з-під курсора — черга йде за нею
    if (this.dirty) { this.dirty = false; this.park(); } this.posts(); w.step(DT, w.subN = g ? 4 : w.autoSub()); if (w.posts.length) this.pushed(); for (let i = 0; i < w.far.length; i++) w.far[i].kinStep(DT, w); this.impacts(); if (w.far.length && k % 4 === 2) this.alarms(); if (k % 8 === 0) this.lod();
    for (const h of this.humans) if (h.com[1] < -25) { h.kin = null; h.teleport(0, 0, 0, 0); } for (const b of LEVEL.viz) if (b.p[1] < -25 && b.home) resetProp(b);
    if (w.broken) { const b = w.broken; w.broken = null; if (b.human) b.human.teleport(0, 0, 0, 0); else if (b.home) resetProp(b); else { b.v.fill(0); b.w.fill(0); b.place([0, 6, -4], [0, 0, 0, 1]); } } // запобіжник
  }
  impacts() { const w = this.w; for (const c of w.hits) { const v = -c.vn0; if (c.A.tag === 'nade' || c.B.tag === 'nade') { const a = c.A.tag === 'nade'; if (v > 0.8) this.knockN(a ? c.A : c.B, v, a ? c.B : c.A); continue; } if (v < 1.6) continue; const b = c.A.im ? c.A : c.B, k = b.human || b; if (b.human && (c.sa.foot || c.sb.foot) && b.human.state === 'stand') continue; const t = this.lastHit.get(k) || -9; if (w.time - t < 0.09) continue; this.lastHit.set(k, w.time); this.emit('impact', Array.from(b.p), v, b.human ? 'man' : b.tag, c.A.tag === 'truck' || c.B.tag === 'truck' ? 3 : 0); } }
  mix(a) { return this.wide ? (1 + a) / 2 : a; } // після подвійного кроку кадр лежить у другій його половині
  run(n) { // пристрій не встигає — один подвійний крок (1/60 с) замість двох
     const t = performance.now(); let i = 0; this.dbl = false; if (this.half || (this.over && !this.test && !this.drag && !this.fire)) { DT = 1 / 60; try { for (; i + 1 < n; i += 2) this.tick(); } finally { DT = 1 / 120; } this.dbl = i > 0 && i === n; } for (; i < n; i++) this.tick(); if (n) this.wide = this.dbl; const ms = performance.now() - t; if (this.auto && n) { const c = ms / n * 2 * (this.dbl ? this.w.subN < 4 ? 2.1 : 1.8 : 1); this.load += (c - this.load) * 0.03; this.raw += (ms / n * 2 - this.raw) * 0.03; this.late = this.late * 0.994 + (ms / n * 2 > 12 ? 1 : 0); this.unit += (c / (this.w.humans.length + 3) - this.unit) * 0.01; // ціна кадру, якби крок був звичайний
      if ((this.lt = (this.lt || 0) + n) > (this.load > 6 ? 60 : 180)) { this.lt = 0; if (this.load > 4.5 && this.budget > 2) this.budget = Math.max(2, this.budget - (this.load > 6 ? 3 : 1)); else if (this.load < 3 && this.budget < 9) this.budget++; } } return ms; } // повних людей стільки, скільки тягне пристрій
  // ---- знімок світу для малювання: плоский масив чисел
  static BF = 10; // чисел на тіло
  write(F) {
    let o = 0; const body = b => { const p = b.p, q = b.q, v = b.v; F[o] = p[0]; F[o + 1] = p[1]; F[o + 2] = p[2]; F[o + 3] = q[0]; F[o + 4] = q[1]; F[o + 5] = q[2]; F[o + 6] = q[3]; F[o + 7] = v[0]; F[o + 8] = v[1]; F[o + 9] = v[2]; o += 10; }, T = this.truck, BL = LEVEL.balls;
    F[o++] = this.humans.length; F[o++] = BL.length; F[o++] = LEVEL.ballN || 0; for (const x of [T.x, T.z, T.yaw, T.speed, T.steer, T.spin, T.pitch, T.roll, T.braking ? 1 : 0]) F[o++] = x; for (const b of this.level) body(b); for (const b of BL) body(b);
    for (const h of this.humans) { const n = h.nm; if (h.kin && !h.off && h !== this.me && this.sees(h) && !h.kin.shown) h.posed(); F[o++] = (h.off ? 1 : 0) | (h.kin ? 2 : 0) | (h.fz ? 4 : 0) | (n.fire ? 8 : 0) | (n.zap ? 16 : 0) | (h.gun ? 32 : 0) | (h.shown ? 64 : 0) | (n.drunk ? 128 : 0); F[o++] = STATES.indexOf(h.state); F[o++] = h.com[0]; F[o++] = h.com[1]; F[o++] = h.com[2]; F[o++] = h.vel[0]; F[o++] = h.vel[1]; F[o++] = h.vel[2]; F[o++] = h.gy; F[o++] = h.yaw; F[o++] = h.calm; F[o++] = h.stun; F[o++] = n.health; F[o++] = h.steps; if (!h.off && !h.fz && (h.shown || !h.kin)) for (const b of h.b) body(b); }
    return o;
  }
  read(F, dt = 1 / 60) { // те саме у зворотний бік: дзеркало в основному потоці; старе положення стає початком відрізка (p0), нове — кінцем (p); перенесеного на нове місце не тягнемо через весь полігон
    let o = 0, cut = !this.seq; const no = this.seq = (this.seq || 0) + 1; const body = b => { const p = b.p, q = b.q, a = b.p0, c = b.q0, v = b.v, x = F[o], y = F[o + 1], z = F[o + 2]; if (cut || hyp(x - p[0], y - p[1], z - p[2]) > 0.6 + 1.5 * dt * hyp(F[o + 7], F[o + 8], F[o + 9])) { a[0] = x; a[1] = y; a[2] = z; c[0] = F[o + 3]; c[1] = F[o + 4]; c[2] = F[o + 5]; c[3] = F[o + 6]; cut = !!b.human; } else { a[0] = p[0]; a[1] = p[1]; a[2] = p[2]; c[0] = q[0]; c[1] = q[1]; c[2] = q[2]; c[3] = q[3]; } p[0] = x; p[1] = y; p[2] = z; q[0] = F[o + 3]; q[1] = F[o + 4]; q[2] = F[o + 5]; q[3] = F[o + 6]; v[0] = F[o + 7]; v[1] = F[o + 8]; v[2] = F[o + 9]; o += 10; }, T = this.truck, nh = F[o++], nb = F[o++], bn = F[o++]; this.ensure(nh);
    T.x = F[o++]; T.z = F[o++]; T.yaw = F[o++]; T.speed = F[o++]; T.steer = F[o++]; T.spin = F[o++]; T.pitch = F[o++]; T.roll = F[o++]; T.braking = F[o++] > 0; while ((LEVEL.ballN || 0) < bn) makeBall(this.w, [0, -9, 0], [0, 0, 0]); for (const b of this.level) body(b); for (let i = 0; i < nb; i++) { const b = LEVEL.balls[i]; cut = !b.seq; b.seq = 1; body(b); }
    let ch = false; for (let i = 0; i < nh; i++) { const h = this.humans[i], f = F[o++], n = h.nm, off = !!(f & 1); if (!!h.off !== off) ch = true; h.off = off; h.far = !!(f & 2); h.fz = f & 4 ? 1 : 0; n.fire = f & 8 ? n.fire || {} : null; n.zap = f & 16 ? n.zap || {} : null; h.gun = !!(f & 32); h.shown = !!(f & 64); n.drunk = f & 128 ? 1 : 0; h.state = STATES[F[o++]]; for (let j = 0; j < 3; j++) h.com[j] = F[o++]; for (let j = 0; j < 3; j++) h.vel[j] = F[o++]; h.gy = F[o++]; h.yaw = F[o++]; h.calm = F[o++]; h.stun = F[o++]; n.health = F[o++]; h.steps = F[o++]; if (!off && !h.fz && (h.shown || !h.far)) { cut = h.seq !== no - 1; h.seq = no; for (const b of h.b) body(b); } }
    if (ch) { this.w.humans.length = 0; for (const h of this.humans) if (!h.off) this.w.humans.push(h); } this.stale = true;
  }
  shapes() { if (!this.stale) return; this.stale = false; for (const b of this.w.bodies) if (!(b.human && b.human.off)) for (const s of b.shapes) s.update(); } // форми дзеркала потрібні лише променям і скелету
  static size(n) { return 12 + 100 * Sim.BF + n * (14 + 12 * Sim.BF); }
  info(dbg) { const m = this.me, g = this.drag, ft = h => h.feet.map(f => ({ swing: f.swing, to: Array.from(f.to), plant: Array.from(f.plant), F: f.F ? Array.from(f.F) : null })), o = { sub: m.sub, want: [m.want[0], m.want[1]], icp: Array.from(m.icp), feet: ft(m), fwd: Array.from(m.fwd), left: Array.from(m.left), drag: g && g.a ? { a: g.a, t: g.t } : null, subN: this.w.subN, full: this.w.humans.length, far: this.w.far.length, budget: this.budget, over: this.over, test: this.test ? 1 + this.ctx.o.length : 0 };
    if (dbg) o.dbg = this.w.humans.map(h => ({ id: h.id, icp: Array.from(h.icp), grf: h.grf ? Array.from(h.grf) : null, feet: ft(h), hold: h.hold.map(j => j ? Array.from(add(j.A.p, qrot(j.A.q, j.la))) : null), sup: (h.sup_ || []).slice(0, h.sn).map(q => ({ part: q.b.part, f: Array.from(q.f), at: Array.from(q.at) })) })); return o; }
  adopt(info) { for (const h of this.humans) { h.kin = null; h.fz = 0; if (!h.off) { h.sleep(false); h.teleport(h.com[0], Math.max(h.gy, -0.2), h.com[2], h.yaw); } } this.sync(); void info; } // потік зник: дзеркало далі рахує саме
}
const STATES = ['stand', 'fall', 'down', 'getup', 'kneel', 'climb', 'hang', 'swim'];
function simWorker() { // тіло окремого потоку: сам рахує короткими порціями (1/60 с) і після кожної віддає знімок; між порціями встигає почути свіже керування
  const sim = new Sim({ auto: true }); sim.w.lazy = true; const pool = [], ch = new MessageChannel(); let owe = 0, on = false, t = 0, C = 2, dbg = false, err = null, last = 0; const bad = x => { err = String(x && x.stack || x); };
  const go = () => {
    if (owe < C) { on = false; return; } owe -= C; t += C; last = 0; try { last = sim.run(C); } catch (x) { bad(x); }
    let b = pool.pop(); const need = Sim.size(sim.humans.length) * 4; if (!b || b.byteLength < need) b = new ArrayBuffer(need); sim.write(new Float32Array(b)); const ev = sim.ev; sim.ev = []; self.postMessage({ buf: b, t, n: C, ms: last, ev, info: sim.info(dbg), wasm: WK ? WK.name : '', err }, [b]); err = null;
    if (owe >= C) ch.port2.postMessage(0); else on = false;
  };
  ch.port1.onmessage = go; self.onmessage = e => {
    const m = e.data; for (const b of m.bufs) if (pool.length < 8) pool.push(b); sim.in = m.in; sim.view = m.view; dbg = m.dbg; C = m.c; for (const c of m.cmds) try { sim.cmd(...c); } catch (x) { bad(x); }
    owe = Math.min(owe + m.n, 6); if (!on && owe >= C) { on = true; go(); } // не встигає — світ сповільнюється, а не копить борг
  }; try { sim.warm(); } catch (x) { bad(x); } self.postMessage({ ready: true, wasm: WK ? WK.name : '', err });
}
class Clock { // годинник показу: екран рівномірно йде між готовими знімками й тримається позаду останнього з запасом на довгі кроки
  constructor() { this.rt = 0; this.want = 0; this.r = 1; this.w = []; this.idle = 0; this.was = 0; this.E = 1e9; this.v = 1; this.h = 0; this.g = 0; }
  frame(st, TL) { // st — скільки тіків мало минути за кадр, TL — час останнього готового знімка
    // затримався сам екран (st велике) — потік тут ні до чого, запасу через це не додаємо
    const W = this.w; this.idle = TL === this.was ? this.idle + st : 0; this.was = TL; if (this.idle > 8) { W.length = 0; this.E = 1e9; this.v = this.r; return this.rt = Math.min(TL, this.rt + st * this.r); } // разова зупинка — ще не «світ повільніший»: міру швидкості не псуємо
    if (TL - this.rt > 18 || TL < this.rt) { W.length = 0; this.E = 1e9; this.rt = Math.max(TL - 4, TL < this.rt ? TL : 0); } this.want += st; if (st > 4.5) this.g = 4; if (this.g > 0) { this.g--; return this.rt = Math.min(TL, this.rt + st * this.v); } W.push([this.want, TL]); if (W.length > 45) W.shift(); const n = this.want - W[0][0]; if (n > 12) this.r += (clamp((TL - W[0][1]) / n, 0.2, 1) - this.r) * 0.2; const R = this.r > 0.96 ? 1 : this.r;
    // E — найпізніше, на скільки знімок запізнювався останнім часом: запізнення запам'ятовується одразу, а забувається аж за 6 с спокою, тож наступний довгий крок уже не видно
    let m = 1e9; for (const q of W) m = Math.min(m, q[1] - q[0] - (1 - R) * (this.want - q[0])); this.E -= (1 - R) * st; this.h += st; if (m < this.E + 0.4) this.h = 0; if (m < this.E) this.E = m; else if (this.h > 720) this.E += (m - this.E) * st / 240; this.E = Math.max(this.E, m - 5); const e = this.E - (this.rt + st * R - this.want + 0.2);
    const v = R + clamp(e * 0.08, -0.25 * R, 0.35); this.v += clamp(v - this.v, -0.06 * st, 0.06 * st); return this.rt = Math.min(TL, this.rt + st * clamp(this.v, 0, 1.25)); // швидкість показу міняється плавно: наздоганяти стрибком не можна
  }
}
