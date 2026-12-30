// @ східні майданчики
import { Z3, V, clamp, smooth, qmul, qX, qY, qZ } from '../core/math.js';
import { CAP, BOX } from '../physics/Shape.js';
import { Body } from '../physics/Body.js';
import { Joint } from '../physics/Joint.js';
import { QUAY, LEVEL, COL } from './config.js';
import { resetProp } from './level.js';

// ============================================================================
//  4Б. НОВІ ПЛОЩАДКИ (на схід від старих, x > 38)
// ============================================================================
export function buildYard(w, { box, top, prop, label, crate }) {
  const deco = (x, y, z, hx, hy, hz, o = {}) => LEVEL.solids.push({ p: [x, y, z], h: [hx, hy, hz], q: qmul(qY(o.yaw || 0), qmul(qX(o.pitch || 0), qZ(o.roll || 0))).slice(), col: COL.gray, ...o });
  w.grips = [];
  // --- турніки: низький, високий
  [[42, 2.35, COL.teal], [45.4, 2.5, COL.blue]].forEach(([x, y, c]) => { const z = 17; for (const s of [-1, 1]) box(x + s * 1.3, y / 2 + 0.05, z, 0.05, y / 2 + 0.05, 0.05, { col: c, walk: false }); deco(x, y, z, 1.3, 0.017, 0.017, { col: COL.dark }); w.grips.push({ kind: 'bar', a: [x - 1.25, y, z], b: [x + 1.25, y, z] }); }); label('ТУРНІКИ', 43.7, 14.3, 0.7);
  // --- мотузка на порталі
  { const x = 49.5, z = 17, H = 5.2, n = 10, L = 4.5; for (const s of [-1, 1]) box(x + s * 1.6, H / 2 + 0.06, z, 0.07, H / 2 + 0.06, 0.07, { col: COL.dark, walk: false }); box(x, H + 0.06, z, 1.7, 0.06, 0.07, { col: COL.dark, walk: false }); const seg = []; let prev = w.ground; for (let i = 0; i < n; i++) { const l = L / n, b = new Body(2.6, [0.12, 0.06, 0.12]); b.tag = 'rope'; b.rad = 0.05; b.gdrag = b.drag = 0.35; b.angDamp = 1.5; b.add(CAP, { a: [0, l / 2, 0], b: [0, -l / 2, 0], r: 0.02, mu: 0.6 }); b.place([x, H - l * (i + 0.5), z]); b.nohit = true; prop(b, COL.sand, 'rope'); w.addJoint(new Joint(prev, b, { type: 'point', la: i ? [0, -l / 2, 0] : [x, H, z], lb: [0, l / 2, 0] })); prev = b; seg.push(b); } w.grips.push({ kind: 'rope', seg, L }); LEVEL.rope = seg; label('МОТУЗКА', x, 14.3, 0.7); }
  // --- драбина до помосту
  { const x = 54, z = 18, T = 3.3, z0 = 17; top(x, T, z + 0.6, 1.2, 1.4, { col: COL.blue }); for (const s of [-1, 1]) deco(x + s * 0.25, T / 2, z0 - 0.0, 0.025, T / 2, 0.025, { col: COL.sand }); for (let y = 0.3; y < T - 0.1; y += 0.3) deco(x, y, z0, 0.25, 0.017, 0.017, { col: COL.sand }); for (const s of [-1, 1]) { deco(x + s * 0.25, T + 0.5, z0, 0.025, 0.5, 0.025, { col: COL.sand }); deco(x + s * 0.25, T + 0.975, z0 + 0.25, 0.024, 0.025, 0.25, { col: COL.sand }); deco(x + s * 0.25, T + 0.5, z0 + 0.25 * 2, 0.025, 0.5, 0.025, { col: COL.sand }); } w.grips.push({ kind: 'ladder', p: [x, z0], yaw: 0, y0: 0, y1: T, step: 0.3 }); label('ДРАБИНА', x, 14.3, 0.7); }
  // --- вежа з перекладиною на рятунок
  { const x = 58, z = 18.4; top(x, 5, z, 0.9, 0.9, { col: COL.rust }); for (const s of [-1, 1]) deco(x + s * 0.8, 4.4, z - 1.8, 0.03, 0.03, 0.9, { col: COL.dark }); deco(x, 4.4, z - 2.7, 0.83, 0.02, 0.02, { col: COL.dark }); w.grips.push({ kind: 'bar', a: [x - 0.8, 4.4, z - 2.7], b: [x + 0.8, 4.4, z - 2.7] }); label('РИВОК', x, 14.3, 0.7); }
  // --- карусель: диск із боксів, розкручується й сповільнюється
  { const x = 43, z = -9, b = new Body(0); b.moving = true; b.tag = 'carousel'; b.rad = 0.3; for (let i = 0; i < 4; i++) b.add(BOX, { h: [2.5, 0.15, 1.035], q: qY(i * Math.PI / 4).slice(), mu: 0.95 }); b.add(BOX, { a: [0, 0.7, 0], h: [0.06, 0.55, 0.06], mu: 0.8, walk: false }); for (let i = 0; i < 2; i++) b.add(BOX, { a: [0, 1.2, 0], h: [0.9, 0.03, 0.03], q: qY(i * Math.PI / 2).slice(), mu: 0.9, walk: false }); b.place([x, 0.16, z]); prop(b, COL.teal, 'carousel'); LEVEL.carousel = b; label('КАРУСЕЛЬ', x, z - 3.6, 0.7); }
  // --- колода на осі: крутиться під ногами
  { const x = 49.5, z = -9, r = 0.30, y = 0.55, m = 130, b = new Body(m, [m * r * r / 2, m, m]); b.tag = 'log'; b.angDamp = 0.9; for (let i = 0; i < 4; i++) b.add(BOX, { h: [1.45, r * 0.924, r * 0.383], q: qX(i * Math.PI / 4).slice(), mu: 0.95 }); b.place([x, y, z]); prop(b, COL.sand, 'log'); w.addJoint(new Joint(w.ground, b, { type: 'hinge', la: [x, y, z], lb: Z3() })); for (const s of [-1, 1]) top(x + s * 2.25, y + r - 0.02, z, 0.72, 0.8, { col: COL.blue }); LEVEL.log = b; label('КОЛОДА', x, z - 3.6, 0.7); }
  // --- килим, який висмикують з-під ніг
  { const x = 55.5, z = -9, b = new Body(0); b.moving = true; b.tag = 'rug'; b.rad = 0.05; b.add(BOX, { h: [1.0, 0.015, 1.5], mu: 0.95 }); b.place([x, 0.018, z]); prop(b, COL.rust, 'rug'); LEVEL.rug = b; b.hz = z; b.wait = 0; b.go = 0; label('КИЛИМ', x, z - 3.6, 0.7); }
  // --- батут
  { const x = 43, z = -1.5, y = 0.75, b = new Body(0); b.moving = true; b.tag = 'tramp'; b.rad = 0.1; b.add(BOX, { h: [1.55, 0.06, 1.55], mu: 0.95 }); b.place([x, y - 0.06, z]); prop(b, COL.dark, 'tramp'); b.y0 = y - 0.06; b.vy = 0; LEVEL.tramp = b; for (const s of [-1, 1]) { box(x + s * 1.72, y / 2, z, 0.15, y / 2, 1.87, { col: COL.blue }); box(x, y / 2, z + s * 1.72, 1.57, y / 2, 0.15, { col: COL.blue }); } label('БАТУТ', x, z - 3.0, 0.7); }
  // --- вентилятор: вітер поривами вздовж +z
  { const x = 49.5, z = -5.4, b = new Body(0); b.moving = true; b.tag = 'fan'; b.rad = 0.1; for (let i = 0; i < 2; i++) b.add(BOX, { h: [0.95, 0.14, 0.02], q: qmul(qZ(i * Math.PI / 2), qX(0.4)).slice(), walk: false }); b.place([x, 1.25, z]); prop(b, COL.rust, 'fan'); LEVEL.fan = b; for (const s of [-1, 1]) box(x + s * 1.12, 1.2, z, 0.06, 1.2, 0.16, { col: COL.dark, walk: false }); for (const y of [0.08, 2.4]) box(x, y, z, 1.18, 0.06, 0.16, { col: COL.dark, walk: false }); LEVEL.wind = { x0: x - 1.3, x1: x + 1.3, z0: z + 0.2, z1: z + 7, v: 0 }; label('ВЕНТИЛЯТОР', x, z + 0.9, 0.5); }
  // --- двері, що б'ють: три прорізи поспіль
  { LEVEL.doors = []; const x = 55.5; [-4.5, -2.4, -0.3].forEach((z, i) => { const s = i & 1 ? 1 : -1; for (const k of [-1, 1]) box(x + k * 0.72, 1.1, z, 0.12, 1.1, 0.09, { col: COL.dark, walk: false }); box(x, 2.28, z, 0.84, 0.08, 0.09, { col: COL.dark, walk: false }); const b = new Body(0); b.moving = true; b.tag = 'door'; b.rad = 0.1; b.add(BOX, { a: [-s * 0.56, 1.05, 0], h: [0.53, 1.02, 0.025], mu: 0.5, walk: false }); b.place([x + s * 0.58, 0.02, z]); prop(b, [COL.sand, COL.teal, COL.rust][i], 'door' + i); LEVEL.doors.push({ b, a: 0, s, t: i * 1.1 }); }); label('ДВЕРІ', x, -5.9, 0.7); }
  // --- підлога, що провалюється: плити тримаються, поки на них не постояти
  { const X = 41.6, Z = 28, H = 1.5, s = 0.9; LEVEL.tiles = []; top(X, H, Z - 1.2, 1.35, 0.75, { col: COL.blue }); top(X, H, Z + 0.45 * 7 + 0.9 + 0.75, 1.35, 0.75, { col: COL.blue }); for (let i = 0; i < 7; i++) top(X + 1.75, H / 7 * (i + 1), Z - 1.75 - 0.32 * (6 - i), 0.38, 0.16, { col: i & 1 ? COL.gray : COL.dark }); top(X + 1.75, H, Z - 1.0, 0.38, 0.59, { col: COL.blue }); for (let j = 0; j < 4; j++) for (let i = 0; i < 3; i++) { const b = new Body(20, [1.4, 2.7, 1.4]); b.tag = 'tile'; b.angDamp = 0.6; b.rad = 0.45; b.add(BOX, { h: [s / 2 - 0.01, 0.05, s / 2 - 0.01], mu: 0.95 }); const p = [X + (i - 1) * s, H - 0.05, Z + s * j]; b.place(p); prop(b, (i + j) & 1 ? COL.sand : COL.rust, 'tiles'); const J = [[-1, -1], [1, -1], [0, 1]].map(([a, c]) => w.addJoint(new Joint(w.ground, b, { type: 'point', la: [p[0] + a * 0.42, p[1], p[2] + c * 0.42], lb: [a * 0.42, 0, c * 0.42] }))); LEVEL.tiles.push({ b, J, t: 0, off: 0, hold: 0.35 + 0.5 * ((i * 7 + j * 5) % 6) / 6 }); } label('ПРОВАЛ', X, 24.6, 0.7); }
  // --- низька стеля: балки щораз нижче
  { const x = 46.8; [1.58, 1.42, 1.28].forEach((h, i) => { const z = 27.4 + i * 1.7; box(x, h + 0.12, z, 1.1, 0.12, 0.55, { col: [COL.green, COL.sand, COL.rust][i], walk: false }); for (const s of [-1, 1]) box(x + s * 1.16, (h + 0.24) / 2, z, 0.06, (h + 0.24) / 2, 0.55, { col: COL.dark, walk: false }); label(h.toFixed(2) + ' М', x + 1.8, z, 0.4); }); label('НИЗЬКА СТЕЛЯ', x, 25.4, 0.6); }
  // --- коридор, де назустріч ідуть люди
  { const x = 51.4; for (const s of [-1, 1]) box(x + s * 1.15, 0.75, 29.5, 0.08, 0.75, 3.6, { col: COL.gray, walk: false }); label('НАТОВП', x, 24.8, 0.7); }
  // --- вантажі: 11, 18, 28, 42 кг
  { [0.32, 0.42, 0.52, 0.62].forEach((s, i) => { const c = crate(56 + (i & 1) * 1.6, 0, 27 + (i >> 1) * 1.8, s, 0, [COL.green, COL.sand, COL.teal, COL.rust][i]); LEVEL['load' + i] = c; label(Math.round(c.m) + ' КГ', 56 + (i & 1) * 1.6, 26.1 + (i >> 1) * 1.8, 0.35); }); label('ВАНТАЖІ', 56.8, 24.8, 0.7); }
  // --- басейн із палубою: вода по край, вилізти можна будь-де
  { const x0 = 43, x1 = 50, z0 = 4.5, z1 = 10.2, H = 2.0, W = 1.78, t = 0.6; for (const s of [0, 1]) { box(s ? x1 + t : x0 - t, H / 2, (z0 + z1) / 2, t, H / 2, (z1 - z0) / 2 + t * 2, { col: COL.blue }); box((x0 + x1) / 2, H / 2, s ? z1 + t : z0 - t, (x1 - x0) / 2, H / 2, t, { col: COL.blue }); } for (let i = 0; i < 10; i++) top(x0 - t * 2 - 0.4, H / 10 * (i + 1), z0 + 0.3 * i, 0.4, 0.15, { col: i & 1 ? COL.gray : COL.dark }); LEVEL.pools = [{ x0, x1, z0, z1, y: W }]; label('БАСЕЙН', 46.5, 2.4, 0.6); }
  // --- драбини з моря нагору на причал
  LEVEL.world = w; LEVEL.exits = []; for (const x of [-10, 0, 10]) { for (const s of [-1, 1]) deco(x + s * 0.25, -1.75, QUAY - 0.13, 0.025, 1.9, 0.025, { col: COL.sand }); for (let y = -3.3; y < -0.1; y += 0.3) deco(x, y, QUAY - 0.13, 0.25, 0.017, 0.017, { col: COL.sand }); for (const s of [-1, 1]) { deco(x + s * 0.25, 0 + 0.5, (QUAY - 0.13), 0.025, 0.5, 0.025, { col: COL.sand }); deco(x + s * 0.25, 0 + 0.975, (QUAY - 0.13) + 0.22, 0.024, 0.025, 0.22, { col: COL.sand }); deco(x + s * 0.25, 0 + 0.5, (QUAY - 0.13) + 0.22 * 2, 0.025, 0.5, 0.025, { col: COL.sand }); } w.grips.push({ kind: 'ladder', p: [x, QUAY - 0.13], yaw: 0, y0: -3.6, y1: 0, step: 0.3 }); LEVEL.exits.push([x, QUAY]); }
  // --- два однакові місця поруч: порівняння
  for (const s of [-1, 1]) box(30 + s * 1.2, 0.012, 3, 0.8, 0.012, 0.8, { col: s < 0 ? COL.teal : COL.rust }); label('ПОРІВНЯННЯ', 30, 0.9, 0.6);
}

// Рух нових станцій; викликається з updateLevel щотіку
export function updateYard(w, dt) {
  const t = LEVEL.t, C = LEVEL.carousel, R = LEVEL.rug, T = LEVEL.tramp, F = LEVEL.fan, on = (b, x, y, z) => w.humans.some(h => Math.abs(h.com[0] - b.p[0]) < x && Math.abs(h.com[2] - b.p[2]) < z && h.com[1] > b.p[1] && h.com[1] < b.p[1] + y);
  for (const h of w.humans) if (h.agent) h.agent.update(dt);
  C.v.fill(0); C.w[0] = C.w[2] = 0; const cw = on(C, 3, 2, 3) ? clamp(Math.sin((LEVEL.ct = (LEVEL.ct || 0) + dt) * 0.35) * 2.0, -1.7, 1.7) : (LEVEL.ct = 0); C.w[1] += clamp(cw - C.w[1], -1.6 * dt, 1.6 * dt);
  { const L = LEVEL.log; void L; }
  // килим: постояв секунду — ривок; далі повзе назад, коли порожній
  { const s = on(R, 0.95, 1.6, 1.45); R.w.fill(0); R.v[0] = R.v[1] = 0; if (R.go > 0) { R.go -= dt; R.v[2] = -Math.min(4.6, (0.45 - R.go) * 42); if (R.go <= 0) { R.v[2] = 0; R.wait = -5; } } else { R.wait = s ? R.wait + dt : R.wait < 0 ? R.wait + dt : 0; const e = R.hz - R.p[2]; R.v[2] = !on(R, 1.3, 1.6, 2.0) && !s && R.wait >= -1 && Math.abs(e) > 0.01 ? clamp(e * 4, -0.8, 0.8) : 0; if (R.wait > 1.3 && Math.abs(e) < 0.1) R.go = 0.45; } }
  // батут: полотно як пружина з масою, навантаження — справжня сила контактів
  { const y = T.p[1] - T.y0; T.v[0] = T.v[2] = 0; T.w.fill(0); T.F = (T.F || 0) + (Math.min(7000, T.load / (w.h || 1 / 480)) - (T.F || 0)) * 0.3; T.vy += (-y * 6000 - T.vy * 260 - T.F) / 40 * dt; if (y < -0.55 && T.vy < 0) T.vy = 0; T.vy = clamp(T.vy, -6, 6); if (Math.abs(y) < 1e-4 && Math.abs(T.vy) < 1e-3) T.vy = 0; T.v[1] = T.vy; }
  // вентилятор: пориви до 19 м/с; сила ~ v² і площа тіла
  { const W = LEVEL.wind, busy = w.humans.some(h => h.com[0] > W.x0 && h.com[0] < W.x1 && h.com[2] > W.z0 && h.com[2] < W.z1 + 1), a = busy ? (LEVEL.wt = (LEVEL.wt || 0) + dt) : (LEVEL.wt = 0); W.v = busy ? 26 * (0.55 - 0.45 * Math.cos(a * 1.3)) * smooth(0, 1.5, a) : Math.max(0, W.v - 6 * dt); F.v.fill(0); F.w[0] = F.w[1] = 0; F.w[2] = 2 + W.v * 0.7;
    if (W.v > 0.5) for (const h of w.humans) { const c = h.com; if (c[0] < W.x0 || c[0] > W.x1 || c[2] < W.z0 || c[2] > W.z1 + 1) continue; let S = 0; const k = 1 - 0.5 * clamp((c[2] - W.z0) / (W.z1 - W.z0), 0, 1); for (const b of h.b) { const A = [0.07, 0.06, 0.12, 0.05, 0.03, 0.025, 0.03, 0.025, 0.06, 0.045, 0.06, 0.045][b.part], u = W.v * k - b.v[2], f = 0.6 * 1.1 * A * u * Math.abs(u); b.force(V(0, 0, f)); S += f; } h.extra && h.leN && h.extra([0, 0, S], c); } }
  // двері: зачинені, різко розчахуються, постоять і назад
  for (const D of LEVEL.doors) { D.t += dt; const u = D.t % 3.4, g = u < 1.2 ? 0 : u < 2.4 ? 1.75 : 0, v = clamp((g * D.s - D.a) / dt, -4.2, 4.2); D.b.v.fill(0); D.b.w[0] = D.b.w[2] = 0; D.b.w[1] = v; D.a += v * dt; }
  // плити
  for (const q of LEVEL.tiles) { const b = q.b; if (q.off > 0) { q.off -= dt; if (q.off <= 0) { if (w.humans.some(h => Math.abs(h.com[0] - q.b.home[0][0]) < 2.4 && Math.abs(h.com[2] - b.home[0][2]) < 3.2)) q.off = 1; else fixTile(w, q); } } else { const s = b.touch < 0.03 && w.humans.some(h => h.state !== 'climb' && Math.abs(h.com[0] - b.p[0]) < 0.6 && Math.abs(h.com[2] - b.p[2]) < 0.6 && h.com[1] > b.p[1]); q.t = s ? q.t + dt : Math.max(0, q.t - dt); if (q.t > q.hold) { for (const j of q.J) w.removeJoint(j); b.wake(); q.off = 5; } } }
}
export function resetYard(w) {
  if (!w) return; for (const q of LEVEL.tiles) fixTile(w, q); LEVEL.wt = LEVEL.ct = LEVEL.wind.v = 0; for (const k of ['carousel', 'rug', 'tramp', 'fan']) { const b = LEVEL[k]; b.v.fill(0); b.w.fill(0); b.place(b.home[0], b.home[1]); } LEVEL.rug.go = LEVEL.rug.wait = LEVEL.tramp.vy = LEVEL.tramp.F = 0; LEVEL.doors.forEach((D, i) => { D.a = 0; D.t = i * 1.1; D.b.v.fill(0); D.b.w.fill(0); D.b.place(D.b.home[0], D.b.home[1]); });
}
function fixTile(w, q) { q.off = q.t = 0; resetProp(q.b); for (const j of q.J) { j.mi.fill(0); j.pi.fill(0); for (const r of j.rows) r.acc = 0; if (!w.joints.includes(j)) w.addJoint(j); } }
