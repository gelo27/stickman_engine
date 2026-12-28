// ============================================================================
//  ГІДРОЦИКЛ І ВЕРТОЛІТ: те саме тверде тіло, що й решта транспорту, але замість шин — вода й гвинт.
//  Гідроцикл тримають шість точок корпусу: кожна виштовхується рівно настільки, наскільки її накрила хвиля, тож він
//  сам гойдається, ріже хвилю носом і злітає з гребеня. Вертоліт летить туди, куди нахилено гвинт; помічник лише тримає висоту
//  й гасить знесення, коли клавіші відпущено, а удар об стіну чи людину його перемагає.
// ============================================================================
// хвилі: одна формула для фізики й для екрана; біля причалу спокійно, далі від берега — вищі. [кx, кz, амплітуда, швидкість фази]
const WAVE = { t: 0, t0: 0, W: [[0.10, 0.37, 0.24, 1.94], [-0.42, 0.52, 0.12, 2.56], [0.95, 0.55, 0.055, 3.28]], near: [QUAY - 7, QUAY - 38], far: [-70, -135], more: 0.5 };
function waveK(z) { return smooth(WAVE.near[0], WAVE.near[1], z) + WAVE.more * smooth(WAVE.far[0], WAVE.far[1], z); }
function waveY(x, z) { const k = waveK(z); if (k <= 0) return 0; const t = WAVE.t; let y = 0; for (const w of WAVE.W) y += w[2] * Math.sin(x * w[0] + z * w[1] + t * w[3]); return y * k; }
const WORLD = { x: 168, z0: -175, z1: 170, top: 62 }; // далі здуває назад
// acc, top, rev — тяга й межі швидкості; pt — точки плавучості [x, y, z]; k, c — пружність і опір води на точку; lat — скільки бічного зсуву тримає корпус; nz — де водомет
VEH.jet = { m: 260, I: [105, 125, 34], y: 0.42, rad: 1.7, w: [], sea: true, two: true, acc: 9.6, top: 20, rev: 3, brk: 6.5, lat: 9.5, pt: [[0.17, -0.20, 1.12], [-0.17, -0.20, 1.12], [0.40, -0.26, -0.05], [-0.40, -0.26, -0.05], [0.40, -0.26, -1.10], [-0.40, -0.26, -1.10]], k: 2300, c: 330, nz: -1.2, seat: [0, 0.50, -0.34], F: 3000, let: 0.24, out: 0.95, st: 0.5, sag: 0, up: 0, z: 1, L: 2 };
// R, hub — гвинт: радіус і висота над центром мас; tr — хвостовий гвинт [x, y, z, радіус]; climb, sink — швидкість підйому й спуску
VEH.heli = { m: 820, I: [1500, 1700, 620], y: 1.05, rad: 4.9, w: [], fly: true, two: true, top: 23, climb: 6.5, sink: 6, R: 3.7, hub: 1.62, tr: [-0.16, 0.72, -4.5, 0.62], seat: [0.34, -0.30, 0.26], F: 9500, let: 0.5, out: 1.55, st: 0.6, sag: 0, up: 0, z: 1, L: 3 };
VKIND.push('jet', 'heli');
const CR_ = { y: 0, body: null, n: [0, 1, 0], mu: 1 };
Object.assign(Veh.prototype, {
  craftShapes() {
    const T = this.T, b = this.b, B = (x, y, z, hx, hy, hz, o) => b.add(BOX, { a: [x, y - T.y, z], h: [hx, hy, hz], mu: 0.35, walk: false, ...o });
    if (T.sea) { B(0, 0.32, -0.25, 0.44, 0.15, 1.15, { mu: 0.12 }); B(0, 0.38, 1.12, 0.26, 0.15, 0.34, { mu: 0.12, q: qX(-0.2).slice() }); B(0, 0.62, -0.50, 0.16, 0.17, 0.62); B(0, 0.74, 0.58, 0.20, 0.15, 0.30); b.add(CAP, { a: [-0.32, 1.03 - T.y, 0.36], b: [0.32, 1.03 - T.y, 0.36], r: 0.022, mu: 0.5 }); return; }
    B(0, 0.52, 0.25, 0.76, 0.10, 1.15); B(0, 0.80, 1.42, 0.55, 0.30, 0.18); B(0, 1.20, -0.82, 0.74, 0.62, 0.30); B(0, 1.98, 0.10, 0.70, 0.07, 1.05); B(0, 1.45, 1.30, 0.52, 0.42, 0.02, { q: qX(-0.52).slice() }); B(0, 1.95, -4.42, 0.03, 0.42, 0.22);
    b.add(CAP, { a: [0, 1.55 - T.y, -1.0], b: [0, 1.72 - T.y, -4.5], r: 0.11, mu: 0.3 }); for (const s of [1, -1]) b.add(CAP, { a: [s * 0.95, 0.05 - T.y, -1.15], b: [s * 0.95, 0.05 - T.y, 1.45], r: 0.05, mu: 0.75 });
  },
  turn(ax, ay, az) { // обертальне прискорення у світових осях
    const b = this.b, I = this.T.I, L = [this.X, this.Y, this.Z]; for (let i = 0; i < 3; i++) { const A = L[i], q = (ax * A[0] + ay * A[1] + az * A[2]) * I[i]; b.t[0] += A[0] * q; b.t[1] += A[1] * q; b.t[2] += A[2] * q; }
  },
  toUp(n, k, d, lim, yaw = 0) { // нахиляє так, щоб верх дивився вздовж n; обертання навколо вертикалі прагне до yaw (рад/с)
    const w = this.b.w, c = cross(this.Y, n).slice(); let x = c[0] * k - w[0] * d, y = c[1] * k, z = c[2] * k - w[2] * d; const l = hyp(x, y, z); if (l > lim) { x *= lim / l; y *= lim / l; z *= lim / l; } this.turn(x, y + yaw, z);
  },
  craft(dt, on, dr) {
    const b = this.b, T = this.T, v = b.v, h = this.rider; if (b.asleep && !on && this.lift <= 0 && this.rpm < 0.02) { this.v = this.skid = 0; return; } if (on || this.rpm > 0.02 || this.lift > 0 || T.sea) { b.asleep = false; b.still = 0; }
    if (this.hv > 0) this.hv -= dt; this.axes(); this.v = dot(v, this.Z); this.jolt = hyp(v[0] - this.pv[0], v[1] - this.pv[1], v[2] - this.pv[2]); this.crash_(h); set3(this.pv, v); if (this.lift > 0) this.lift -= dt;
    const go = dr && !(this.hv > 0), M = T.m + (on ? h.mass : 0), f = this.flat(), fx = -f[2], fz = f[0]; // f — ліворуч по землі, (fx, fz) — уперед
    { const p = b.p, e = (a, m) => Math.max(0, Math.abs(a) - m) * Math.sign(a), x = e(p[0], WORLD.x), z = p[2] > 0 ? Math.max(0, p[2] - WORLD.z1) : -Math.max(0, WORLD.z0 - p[2]); if (x || z) { b.f[0] -= M * clamp(x * 0.8 + (x * v[0] > 0 ? v[0] : 0), -14, 14); b.f[2] -= M * clamp(z * 0.8 + (z * v[2] > 0 ? v[2] : 0), -14, 14); } } // край світу: зустрічний вітер
    if (T.sea) this.sail(dt, on, go, M, fx, fz); else this.soar(dt, on, go, M, fx, fz);
  },
  crash_(h) { const w = this.w, T = this.T, b = this.b, v = b.v, p = this.pv; if (this.jolt > (T.sea ? 2.2 : 1.6) && this.t > 0.5 && this.t - (this.crT || -9) > 0.22 && w.sim && !(T.sea && this.wt > 0)) { this.crT = this.t; const d = [(v[0] - p[0]) / this.jolt, (v[1] - p[1]) / this.jolt, (v[2] - p[2]) / this.jolt], e = 0.9; w.sim.emit('vcrash', [b.p[0] - d[0] * e, b.p[1] - d[1] * e, b.p[2] - d[2] * e], this.jolt, this.ki, h ? w.sim.humans.indexOf(h) : -1); if (T.fly && this.jolt > 7) this.dead_ = 3.5; } },
  // ---- гідроцикл
  sail(dt, on, go, M, fx, fz) {
    const b = this.b, T = this.T, P = T.pt, v = b.v, Y = this.Y, th = go ? this.th : 0, ws = go ? this.wish : 0, vf = v[0] * fx + v[2] * fz, sp = Math.abs(vf), pl = Math.min(1.3, sp / T.top); let wt = 0, stern = 0, slap = 0, dn = 0;
    this.steer += clamp(ws * T.st - this.steer, -3 * dt, 3 * dt);
    for (let i = 0; i < 6; i++) { const q = P[i], c = this.at(V(q[0], q[1], q[2])).slice(), W = waterAt(c[0], c[2]); if (W < -50) continue; const d = clamp(W - c[1], 0, 0.75); if (d <= 0) continue; const w = Math.min(1, d / 0.16), u = b.velAt(c), vy = u[1] - (z => { const k = waveK(c[2]); if (k <= 0) return 0; let s = 0; for (const a of WAVE.W) s += a[2] * a[3] * Math.cos(c[0] * a[0] + c[2] * a[1] + WAVE.t * a[3]); return s * k; })();
      wt += w / 6; if (i > 3) stern += w / 2; if (vy < -1.2) slap = Math.max(slap, -vy * w); dn = Math.max(dn, d);
      const lift = T.k * d * (1 + (i > 1 ? 0.75 : 0.25) * pl * pl), F = Math.max(0, lift - T.c * w * vy * (vy > 0 ? 0.55 : 1.15)); b.force(V(0, F, 0), c); }
    this.wt = wt; this.air = wt > 0.05 ? 0 : this.air + dt; if (this.air > 0.25) this.fl_ = true; if (this.fl_ && wt > 0.3) { this.fl_ = false; if (this.w.sim) this.w.sim.emit('vsplash', [b.p[0], b.p[1] - 0.2, b.p[2]], Math.min(9, slap + sp * 0.12), this.rider ? this.w.sim.humans.indexOf(this.rider) : -1); }
    const gas = th > 0 ? th : 0; this.brk = on && th < 0 && vf > 0.5; this.rpm += ((on ? 0.18 + (stern > 0.1 ? 0.62 * Math.abs(th) + 0.22 * pl : 0.95 * Math.abs(th)) : 0) - this.rpm) * Math.min(1, dt * 7);
    if (wt > 0) { const sk = this.hb && go ? 0.35 : 1, vs = v[0] * fz - v[2] * fx, k = wt * M; let a = -Math.sign(vf) * (0.35 * Math.min(1, sp) + T.acc * (sp / T.top) ** 2) - vf * 0.06; if (!on) a -= vf * 0.35; if (stern > 0.05) { const n = this.at(V(0, -0.05, T.nz)).slice(), s = th > 0 ? T.acc * (this.bst ? 1.22 : 1) * th : th < 0 ? (vf > 0.4 ? -T.brk : -2.6 * clamp(1 + vf / T.rev, 0, 1)) * -th : 0; b.force(V(fx * s * M * stern, 0, fz * s * M * stern), V(n[0], b.p[1] - 0.10, n[2])); } b.f[0] += fx * a * k; b.f[2] += fz * a * k;
      const l = clamp(-vs * 2.6, -T.lat, T.lat) * sk; b.f[0] += fz * l * k; b.f[2] -= fx * l * k; b.f[0] -= fx * Math.abs(l) * 0.05 * Math.sign(vf) * k; b.f[2] -= fz * Math.abs(l) * 0.05 * Math.sign(vf) * k; this.skid += (clamp(Math.abs(vs) * 0.28 + pl * 0.35, 0, 1) - this.skid) * Math.min(1, dt * 8);
      // водомет повертає лише тоді, коли жене воду: без газу кермо майже мертве
      const rate = ws * Math.sign(vf < -0.4 ? -1 : 1) * Math.min(1.75, 0.55 + sp * 0.32) * (gas > 0.05 ? 1 : 0.42 + 0.25 * Math.min(1, sp / 8)) * smooth(0, 1.2, sp + gas * 2) / (1 + sp * 0.028) * (sk < 1 ? 1.5 : 1), lean = clamp(ws * sp * 0.055, -0.52, 0.52), H = this.H, e = 0.05 * gas * Math.min(1, sp / 5); this.toUp(norm(V(H[0] * lean - fx * e, 1, H[2] * lean - fz * e)), 38, 8, 60 * Math.max(wt, 0.45), clamp((rate - b.w[1]) * 6, -14, 14) * wt);
      const g = 0.6 * dt * wt; b.w[0] *= 1 - g; b.w[2] *= 1 - g;
    } else { this.skid *= 1 - Math.min(1, dt * 4); if (on) { const p = go ? clamp(-this.th * 0.32, -0.32, 0.32) : 0, a = Math.atan2(v[1], Math.max(4, sp)) * 0.55; this.toUp(norm(V(this.H[0] * ws * 0.4 - fx * (a + p), 1, this.H[2] * ws * 0.4 - fz * (a + p))), 20, 7, 18, clamp(ws * 1.2 - b.w[1], -2, 2) * 3); } } // у повітрі рівняє ніс за польотом, газ і гальмо задирають і опускають його
    if (on && !this.fallen && Y[1] < 0.8 && Y[1] > 0.05 && !(this.rider.ko > 0) && !this.rider.nm.dead) this.toUp(UP, 60 * (0.8 - Y[1]) / 0.5, 5, 50); // водій вирівнює вагою, коли хвиля кладе набік
    this.yr = b.w[1]; this.lean = 0; this.fallen = on && Y[1] < 0.15 && this.t - (this.uT || 0) > 0.25; if (Y[1] >= 0.15) this.uT = this.t; if (!on && Y[1] < 0.6) this.toUp(Y[1] < -0.97 ? this.H : UP, 16, 3, 22); // перекинутий сам стає на днище
    { const s = hyp(v[0], v[1], v[2]) * 0.35; b.f[0] -= v[0] * s; b.f[1] -= v[1] * s; b.f[2] -= v[2] * s; }
    if (!on && wt > 0 && !(this.hv > 0)) { const H = b.home, p = b.p, x = H[0][0] - p[0], z = H[0][2] - p[2]; if (hyp(x, z) < 4) { b.f[0] += M * clamp(x * 1.2 - v[0] * 0.8, -2, 2); b.f[2] += M * clamp(z * 1.2 - v[2] * 0.8, -2, 2); const y0 = Math.atan2(2 * (H[1][0] * H[1][2] + H[1][3] * H[1][1]), 1 - 2 * (H[1][0] ** 2 + H[1][1] ** 2)); this.turn(0, clamp(wrapPi(y0 - this.yaw) * 1.5 - b.w[1] * 1.5, -2, 2), 0); } } // пришвартований
  },
  // ---- вертоліт
  under_() { const p = this.b.p, g = this.w.groundAt(p[0], p[2], p[1], CR_).y; return Math.max(g, waterAt(p[0], p[2])); },
  soar(dt, on, go, M, fx, fz) {
    const b = this.b, T = this.T, v = b.v, Y = this.Y, H = this.H, w = b.w, dead = this.dead_ > 0 || Y[1] < 0.1; if (this.dead_ > 0) this.dead_ -= dt; const wetR = waterAt(b.p[0], b.p[2]) > b.p[1] + 0.2; if (wetR) this.dead_ = 1;
    this.rpm = clamp(this.rpm + (on && !dead ? dt / 1.9 : -dt / (dead ? 1.2 : 4)), 0, 1); const r2 = this.rpm * this.rpm * this.rpm, gy = this.under_(), hh = b.p[1] - T.y - gy; this.alt = hh; let th = go ? this.th : 0, ws = go ? this.wish : 0, u = go ? this.up || 0 : 0; const vf = v[0] * fx + v[2] * fz, vl = v[0] * H[0] + v[2] * H[2];
    if (this.gnd && th > 0.3 && !u) this.tk = true; if (u || !th && hh > 1.5 || !on) this.tk = false; if (this.tk) { if (hh > 2.2) this.tk = false; else u = 0.7; } // «вперед» із землі: спершу сам підніметься
    if (hh < 0.14 && u <= 0 && gy > waterAt(b.p[0], b.p[2]) + 0.02 && Math.abs(v[1]) < 1.2 && Y[1] > 0.7) this.gnd = true; else if (u > 0 || hh > 0.5) this.gnd = false; this.air = this.gnd || hh < 0.2 ? 0 : this.air + dt; this.crank = 0;
    this.steer += clamp(ws * T.st - this.steer, -3 * dt, 3 * dt); this.dw[0] = this.dw[1] = 0; this.door[0] += (th - this.door[0]) * Math.min(1, dt * 8); this.door[1] += (u - this.door[1]) * Math.min(1, dt * 8);
    const s = hyp(v[0], v[1], v[2]) * 0.55; b.f[0] -= v[0] * s; b.f[1] -= v[1] * s; b.f[2] -= v[2] * s; this.fallen = false; this.brk = false; this.skid = 0;
    if (Y[1] < 0.4 && hyp(v[0], v[1], v[2]) < 2.5) this.lost += dt; else if (Y[1] > 0.7) this.lost = 0;
    if (this.lift > 0 || on && this.lost > 0.35 && ws) { this.toUp(Math.abs(Y[1]) < 0.98 || Y[1] > 0 ? UP : this.H, 16, 6, 16); b.f[1] += b.m * 6; } // перекинутий: ставлять на полози
    if (!on || !go) { this.ay = null; if (!this.gnd && r2 > 0.02 && !(this.hv > 0)) { b.f[0] += Y[0] * M * 5.2 * r2; b.f[1] += Y[1] * M * 5.2 * r2; b.f[2] += Y[2] * M * 5.2 * r2; this.toUp(UP, 5, 2, 4 * r2, (0.9 - w[1]) * r2); } return; } // без пілота падає, обертаючись на залишках обертів
    if (this.gnd) { this.ay = null; b.f[1] += M * 2.2 * r2; this.toUp(UP, 6, 2.5, 3 * r2); return; }
    const top = T.top, yr = ws * lerp(1.7, 0.95, Math.min(1, Math.abs(vf) / 16)), lim = 4.6; let af = clamp((th * (th < 0 ? 8 : top) - vf) * (Math.abs(th) > 0.05 ? 0.9 : 0.75), -lim, lim), al = clamp(-vl * 1.2 + yr * vf * 0.9, -lim, lim); if (!th && !ws && hyp(vf, vl) < 1.2) { const A = this.hp_ || (this.hp_ = [b.p[0], b.p[2]]), x = clamp(A[0] - b.p[0], -2, 2), z = clamp(A[1] - b.p[2], -2, 2); af += (x * fx + z * fz) * 0.9; al += (x * H[0] + z * H[2]) * 0.9; } else this.hp_ = null; /* відпустив — висить на місці */ if (hh < 0.6) { af *= 0.4; al *= 0.4; } // біля самої землі не кладеться, щоб не чиркнути полозом
    this.toUp(norm(V((fx * af + H[0] * al) / 9.81, 1, (fz * af + H[2] * al) / 9.81)), 20, 6.2, 11 * r2, clamp((yr - w[1]) * 5, -7, 7) * r2);
    let vt; if (u > 0.05) { vt = Math.min(T.climb, 1.2 + 1.5 * Math.max(0, hh)) * u; this.ay = null; /* відривається поволі */ } else if (u < -0.05) { const wt = waterAt(b.p[0], b.p[2]) >= gy; vt = Math.max(T.sink * u, wt ? -clamp((hh - 0.55) * 1.2, -1, 9) : -(0.7 + 0.9 * Math.max(0, hh)));  /* над водою зависає біля самої хвилі */ this.ay = null; } else { if (this.ay === null || this.ay === undefined) this.ay = b.p[1] + v[1] * 0.35; vt = clamp((this.ay - b.p[1]) * 1.6, -3, 3); } const c = b.p[1] - WORLD.top; if (c > 0) { vt = Math.min(vt, -c); this.ay = Math.min(this.ay || 1e9, WORLD.top); }
    const F = M * clamp(9.81 + (vt - v[1]) * 3.2, 2, 18) / Math.max(0.72, Y[1]) * r2; b.f[0] += Y[0] * F; b.f[1] += Y[1] * F; b.f[2] += Y[2] * F;
    if (r2 > 0.3) this.blades(dt, r2, gy, hh); if (v[1] > 0.3 && hh > 0.25 && hh < 2.2) this.skids(hh);
  },
  skids(hh) { // хто злий на пілота чи просто відчайдушний і стоїть поруч — підстрибує й хапається за полоз
    const w = this.w, b = this.b, H = this.H; for (const h of w.humans) { if (h === this.rider || h.off || !h.npc || h.skd !== null || h.state !== 'stand' || w.time < (h.rtT || 0) || Math.abs(h.gy - (b.p[1] - this.T.y - hh)) > 0.5) continue; const x = h.com[0] - b.p[0], z = h.com[2] - b.p[2], l = x * H[0] + z * H[2], f = z * H[0] - x * H[2]; if (Math.abs(Math.abs(l) - 0.95) > 0.75 || f < -1.3 || f > 1.6) continue; h.rtT = w.time + 6; const q = h.npc; if (!(q.foe === this.rider || h.foe === this.rider || q.temper === 'hot' || q.T && q.T.nerve > 0.75) || !h.freeHands()) continue; if (h.kin && w.sim) w.sim.free(h); h.unboard(); h.release(); h.skd = { v: this, s: l >= 0 ? 1 : -1, z: clamp(f, -0.8, 1.1), t: 0, j: false }; }
  },
  blades(dt, r2, gy, hh) { // гвинт — теж перешкода: чиркне по стіні чи землі — відкине й збиває оберти, зачепить людину — відкине її
    const b = this.b, T = this.T, w = this.w, Y = this.Y, hub = this.at(V(0, T.hub, 0)).slice(), k = this.bk_ = ((this.bk_ || 0) + 1) % 8; { const a = k * 2.3562 + this.t * 3, c = Math.cos(a) , s = Math.sin(a), d = V(this.X[0] * c + this.Z[0] * s, this.X[1] * c + this.Z[1] * s, this.X[2] * c + this.Z[2] * s).slice(), r = w.ray(hub, d, T.R, { staticOnly: true }); if (r) { const e = (T.R - r.t) / T.R; b.impulse(mul(d, -b.m * (0.5 + 1.6 * e)), mad(b.p, d, 0.6)); this.rpm = Math.max(0.35, this.rpm - 0.10); if (this.t - (this.blT || -9) > 0.12) { this.blT = this.t; w.sim && w.sim.emit('vblade', r.p, 1); } } }
    for (const h of w.humans) { if (h === this.rider || h.off) continue; const c = h.com, x = c[0] - b.p[0], z = c[2] - b.p[2], d2 = x * x + z * z; if (d2 > 64) continue; if (hh < 9 && c[1] < b.p[1] && d2 < 49 && !(this.t < (h.rtT || 0)) && !h.kin) { const l = Math.sqrt(d2) || 1, q = 70 * r2 * (1 - l / 7) * (1 - hh / 9); h.b[CHEST].f[0] += x / l * q; h.b[CHEST].f[2] += z / l * q; } // вітер від гвинта
      if (this.t < (h.rtT || 0)) continue; const tail = this.at(V(T.tr[0], T.tr[1], T.tr[2])).slice(); for (const i of [HEAD, CHEST, UARM, UARM + 2, FARM, FARM + 2]) { const p = h.b[i].p, e = sub(p, hub).slice(), y = dot(e, Y), r = len(e), g = sub(p, tail), main = Math.abs(y) < 0.13 && r < T.R + 0.05 && r > 0.3, back = len(g) < T.tr[3] + 0.12; if (!main && !back) continue; h.rtT = this.t + 0.6; if (h.kin && w.sim) w.sim.free(h); const o = norm(main ? add(cross(Y, e), mul(e, 0.5)) : add(g, V(0, 0.4, 0))).slice(); h.knock && h.knock(); for (const q of h.b) for (let j = 0; j < 3; j++) q.v[j] += o[j] * 5 * (0.6 + 0.4 * r2) + (j === 1 ? 1.5 : 0); h.harm(main ? 0.55 : 0.4, i === HEAD ? 'голова' : 'груди', 1.5); if (h.npc && this.rider) h.npc.hurt(this.rider, 1); this.rpm = Math.max(0.5, this.rpm - 0.12); w.sim && w.sim.emit('vblade', Array.from(p), 0); break; } }
  },
});
Object.assign(Human.prototype, {
  skidAt(i, out) { const K = this.skd, v = K.v, u = add(v.b.p, qrot(v.b.q, V(K.s * 0.95, 0.05 - v.T.y, K.z + (i ? -1 : 1) * 0.17 * K.s))); return set3(out, u); },
  skidArms(dt, used) { // тягнеться до полоза, підстрибує, повисає; довго не втримається, а різкий маневр скине одразу
    const K = this.skd, v = K.v, p = this.bp_ || (this.bp_ = Z3()); K.t += dt; const got = this.hold[0] && this.hold[0].A === v.b || this.hold[1] && this.hold[1].A === v.b; if (got) { this.skd = null; return; } this.skidAt(0, p); const h = p[1] - this.gy; if (K.t > 1.6 || this.state !== 'stand' && this.state !== 'fall' || this.stun > 0 || h > 3.1 || hyp(p[0] - this.com[0], p[2] - this.com[2]) > 1.5) { this.skd = null; return; }
    if (!K.j && h > 1.55) { K.j = true; const x = p[0] - this.com[0], z = p[2] - this.com[2], u = Math.max(1.2, v.b.v[1] + 0.9); for (const b of this.b) { b.v[0] += clamp(x * 2, -1.5, 1.5); b.v[1] += u; b.v[2] += clamp(z * 2, -1.5, 1.5); } this.go('fall', 'стрибає за полоз'); }
    let n = 0; for (let i = 0; i < 2; i++) { this.skidAt(i, p); this.armTo(i, p, 1, 2.2); used[i] = 1; if (len(sub(p, this.hand(i))) < 0.2) n |= 1 << i; } if (K.j && n) { if (this.state === 'stand') this.go('fall', 'висить'); for (let i = 0; i < 2; i++) { this.skidAt(i, p); if (len(sub(p, this.hand(i))) > 0.34) continue; this.take(i, v.b, p, 1000); const j = this.hold[i]; j.auto = true; j.age = 0; j.life = 5 + 9 * Math.random(); } this.sub = 'висить'; this.passP = v.b; this.passPT = 0.8; v.b.wake(); }
  },
});
