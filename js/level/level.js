// @ будівництво рівня
import { Z3, hyp, clamp, qmul, qX, qY, qZ } from '../core/math.js';
import { CAP, BOX } from '../physics/Shape.js';
import { Body } from '../physics/Body.js';
import { Joint } from '../physics/Joint.js';
import { buildSea } from './water.js';
import { RACE, LANDX, QUAY, LEVEL, COL } from './config.js';
import { buildTrack } from './track.js';
import { buildYard, updateYard, resetYard } from './yard.js';
import { buildRoad } from '../vehicles/road.js';
import { buildCity } from './city.js';

export function buildLevel(w) {
  const S = LEVEL.solids; S.length = LEVEL.crates.length = LEVEL.viz.length = LEVEL.balls.length = LEVEL.labels.length = LEVEL.paved.length = LEVEL.sand.length = 0; LEVEL.t = 0;
  const box = (x, y, z, hx, hy, hz, o = {}) => { const q = qmul(qY(o.yaw || 0), qmul(qX(o.pitch || 0), qZ(o.roll || 0))).slice(), a = { walk: o.walk }; if (o.mu) a.mu = o.mu; if (o.sf || o.ground) a.sf = o.sf || 1; w.addStatic([x, y, z], [hx, hy, hz], q, a); S.push({ p: [x, y, z], h: [hx, hy, hz], q, col: COL.gray, ...o }); };
  const top = (x, y, z, hx, hz, o) => box(x, y / 2, z, hx, y / 2, hz, o), label = (t, x, z, s = 0.55) => LEVEL.labels.push({ t, x, z, s });
  const prop = (b, col, grp) => { b.col = col; b.calm = !!grp; if (grp) b.grp = grp; b.home = [b.p.slice(), b.q.slice()]; w.addProp(b); LEVEL.viz.push(b); return b; };
  box(0, -1.5, 40 + QUAY, LANDX, 1.5, 40, { ground: true });
  for (const k of [-1, 1]) box(k * (LANDX - 0.3), 1.6, 40 + QUAY, 0.3, 1.6, 40, { walk: false }); for (const [a, b] of [[0.6 - LANDX, RACE.gx - 5], [RACE.gx + 5, LANDX - 0.6]]) box((a + b) / 2, 1.6, 80 + QUAY - 0.3, (b - a) / 2, 1.6, 0.3, { walk: false }); // огорожа, у ній ворота на трасу

  // --- майданчик: сходи з поручнями, рампа, бар'єри, бордюри
  box(8.2, 1.295, 2.6, 3.03, 1.295, 1.22, { col: COL.teal });
  for (let i = 0; i < 12; i++) { const t = 2.59 / 12 * (i + 1); box(5.01 - 0.31 * (11 - i), t / 2, 2.6, 0.155, t / 2, 0.62, { col: COL.gray, tone: i & 1 }); }
  { const a = Math.atan2(2.59 - 0.216, 3.41), L = hyp(3.41, 2.374) / 2; for (const z of [1.93, 3.27]) for (const y of [0.55, 0.98]) box(3.305, 1.403 + y, z, L + 0.1, 0.03, 0.03, { roll: a, walk: false, col: COL.sand }); } // поручні: за них можна схопитись
  box(-9, 0.5, 0.6, 2.6, 0.5, 1.9, { col: COL.blue }); for (let i = 0; i < 6; i++) top(-9, (i + 1) / 7, -3.06 + 0.32 * i, 1.9, 0.16, { col: COL.gray, tone: i & 1 });
  const pl = 4.4, pa = Math.asin(1 / pl); box(-9 + 2.6 + Math.cos(pa) * pl / 2 - 0.05 - Math.sin(pa) * 0.5, 0.4 - Math.cos(pa) * 0.5, 0.6, pl / 2, 0.6, 1.2, { roll: -pa, col: COL.blue }); // суцільний клин: у тонкій плиті могла застрягти нога
  for (const [x, z, y] of [[2.0, -8.6, 0], [4.9, -8.6, 0], [-3.4, 5.6, 0.5]]) { box(x, 0.40, z, 1.0, 0.40, 0.115, { yaw: y, mu: 0.35, col: COL.rust }); box(x, 0.07, z, 1.0, 0.07, 0.22, { yaw: y, col: COL.rust }); }
  box(-1.5, 0.08, -5.4, 2.4, 0.08, 0.16, { yaw: 0.15, col: COL.sand }); box(12.6, 0.08, -4.6, 0.16, 0.08, 2.2, { col: COL.sand }); box(0.6, 0.08, 7.8, 2.2, 0.08, 0.16, { col: COL.sand });

  // --- схили 10/20/30/40°
  [10, 20, 30, 40].forEach((g, i) => { const a = g * Math.PI / 180, x = -25 + i * 3.4, L = [6, 5, 4, 3.4][i], T = 0.5, ht = L * Math.sin(a), run = L * Math.cos(a), c = [COL.green, COL.sand, 0xe08a4a, COL.rust][i]; box(x, ht / 2 - Math.cos(a) * T, 14 + run / 2 + Math.sin(a) * T, 1.3, T, L / 2, { pitch: -a, col: c }); top(x, ht, 14 + run + 1.1, 1.3, 1.12, { col: c }); label(g + '°', x, 13.2, 0.8); });
  // --- довгі круті сходи
  for (let i = 0; i < 18; i++) top(-10.2, 0.2 * (i + 1), 14.15 + 0.3 * i, 1.4, 0.15, { col: i & 1 ? COL.gray : COL.dark }); top(-10.2, 3.6, 14 + 5.4 + 1.3, 1.4, 1.3, { col: COL.dark }); label('СХОДИ', -10.2, 13.2, 0.7);
  // --- вежі для падінь
  [3, 6, 10].forEach((h, i) => { top(-5.6 + i * 3.2, h, 20, 1, 1, { col: [COL.teal, COL.blue, COL.rust][i] }); label(h + ' М', -5.6 + i * 3.2, 17.6, 0.8); });
  // --- рухома платформа, конвеєр, млин
  { const b = new Body(0); b.moving = true; b.tag = 'platform'; b.rad = 0.1; b.add(BOX, { h: [1.4, 0.15, 1.4], mu: 0.95 }); b.place([5.6, 0.16, 16]); prop(b, COL.sand, 'platform'); LEVEL.platform = b; label('ПЛАТФОРМА', 5.6, 13.2, 0.6); }
  { const b = new Body(0); b.tag = 'belt'; b.rad = 0.1; b.add(BOX, { h: [0.9, 0.1, 3.4], mu: 0.95 }); b.place([10.2, 0.1, 17]); b.v[2] = -1.6; prop(b, COL.dark, 'belt'); b.scroll = true; LEVEL.belt = b; for (const s of [-1, 1]) box(10.2 + s * 1.0, 0.09, 17, 0.09, 0.09, 3.4, { col: COL.sand }); label('КОНВЕЄР', 10.2, 12.9, 0.6); }
  { const b = new Body(0); b.moving = true; b.tag = 'mill'; b.rad = 0.3; b.add(BOX, { h: [2.6, 0.11, 0.11], a: [0, 0.95, 0], mu: 0.5, walk: false }); b.add(BOX, { h: [0.11, 0.11, 2.2], a: [0, 0.32, 0], mu: 0.5, walk: false }); b.add(BOX, { h: [0.16, 0.6, 0.16], a: [0, 0.6, 0] }); b.place([16.5, 0, 17]); prop(b, COL.rust, 'mill'); LEVEL.mill = b; label('МЛИН', 16.5, 13.2, 0.7); }
  // --- гойдалка: дошка на шарнірі
  { const m = 34, L = 4.2, b = new Body(m, [m * L * L / 12, m * L * L / 12, 1.4]); b.tag = 'seesaw'; b.angDamp = 1.2; b.add(BOX, { h: [0.55, 0.05, L / 2], mu: 0.95 }); b.place([-22, 0.52, 25], qX(-0.235)); prop(b, COL.sand, 'seesaw'); w.addJoint(new Joint(w.ground, b, { type: 'hinge', la: [-22, 0.52, 25], lb: Z3(), min: -0.24, max: 0.24 })); box(-22, 0.2, 25, 0.5, 0.2, 0.1, { col: COL.dark }); label('ГОЙДАЛКА', -22, 21.7, 0.55); }
  // --- нерівний ґрунт
  { let s = 11; const r = () => (s = (s * 16807) % 2147483647) / 2147483647; for (let i = 0; i < 7; i++) for (let j = 0; j < 9; j++) { const h = 0.03 + 0.17 * r(); top(-17.6 + i * 0.62, h, 23.5 + j * 0.62, 0.31, 0.31, { col: [COL.gray, COL.dark, COL.green][(i * 2 + j) % 3] }); } label('НЕРІВНОСТІ', -15.7, 22.2, 0.55); }
  // --- лід
  box(-10, 0.01, 27, 1.9, 0.01, 3.2, { mu: 0.012, col: COL.ice, ice: true }); label('ЛІД', -10, 22.8, 0.8);
  // --- вузька балка й підвісний міст
  top(4, 0.6, 24.4, 0.8, 0.8, { col: COL.teal }); top(4, 0.6, 31.6, 0.8, 0.8, { col: COL.teal }); box(4, 0.5, 28, 0.13, 0.1, 2.9, { col: COL.rust }); label('БАЛКА', 4, 22.8, 0.7);
  { const x = 10, y = 1.6, n = 12, z0 = 25.3, st = 0.45; top(x, y, z0 - st / 2 - 1, 1.1, 1, { col: COL.blue }); top(x, y, z0 + (n - 0.5) * st + 1, 1.1, 1, { col: COL.blue }); let prev = w.ground, G = 'bridge'; for (let i = 0; i <= n; i++) { let b = null; if (i < n) { b = new Body(16, [0.5, 1.8, 1.35]); b.tag = 'plank'; b.gdrag = b.drag = 0.9; b.angDamp = 2.5; b.add(BOX, { h: [0.95, 0.045, 0.205], mu: 0.95 }); b.place([x, y - 0.05, z0 + i * st]); prop(b, i & 1 ? COL.sand : COL.gray, G); } for (const s of [-0.85, 0.85]) { const zc = z0 + (i - 0.5) * st; w.addJoint(new Joint(prev, b || w.ground, { type: 'point', la: prev === w.ground ? [x + s, y - 0.05, zc] : [s, 0, st / 2], lb: b ? [s, 0, -st / 2] : [x + s, y - 0.05, zc] })); } prev = b; } for (let i = 0; i < 8; i++) top(x + 1.5, 0.2 * (i + 1), 21.0 + 0.32 * i + 0.16, 0.38, 0.16, { col: i & 1 ? COL.gray : COL.dark }); label('МІСТ', x, 22.4, 0.7); }
  // --- груші на підвісах
  for (let i = 0; i < 3; i++) { const x = 16.6 + (i & 1 ? 0.5 : -0.5), z = 25 + i * 1.7, b = new Body(48, [6, 6, 1.6]); b.tag = 'bag'; b.angDamp = 0.12; b.rad = 0.4; b.add(CAP, { a: [0, 0.38, 0], b: [0, -0.38, 0], r: 0.22, mu: 0.5 }); b.place([x, 1.25, z]); prop(b, COL.rust); b.rope = 1.9; w.addJoint(new Joint(w.ground, b, { type: 'point', la: [x, 3.15, z], lb: [0, 1.9, 0] })); } for (const z of [23.8, 29.6]) for (const s of [-1, 1]) top(16.6 + s * 1.3, 3.2, z, 0.07, 0.07, { col: COL.dark }); for (const z of [23.8, 29.6]) box(16.6, 3.2, z, 1.4, 0.07, 0.07, { col: COL.dark }); for (const s of [-0.5, 0.5]) box(16.6 + s, 3.2, 26.7, 0.05, 0.05, 2.9, { col: COL.dark }); label('ГРУШІ', 16.6, 22.4, 0.7);
  // --- стінки для перелізання: товсті блоки (вилізти нагору) і тонкі бар'єри (перелізти)
  [0.45, 0.8, 1.2, 1.5, 1.8, 2.2].forEach((h, i) => { const x = 23 + i * 2.6; top(x, h, 17, 1.0, 1.4, { col: [COL.green, COL.sand, COL.teal, COL.blue, COL.rust, COL.dark][i] }); label(h.toFixed(1) + ' М', x, 14.3, 0.6); });
  [0.5, 0.8, 1.05, 1.4, 1.8].forEach((h, i) => { const x = 23 + i * 2.6; box(x, h / 2, 26, 1.0, h / 2, 0.12, { col: [COL.green, COL.sand, COL.teal, COL.blue, COL.rust][i] }); label(h.toFixed(1) + ' М', x, 24.2, 0.6); });
  // --- вода внизу за краєм, стінка позаду
  box(-1, 1.6, 36, 27, 1.6, 0.3, { col: COL.dark });

  // --- ящики: купа на майданчику й стіна
  const crate = (x, y, z, s, yaw = 0, col = COL.sand) => { const m = 260 * s * s * s * 0.55 + 6, I = m * s * s / 6, b = new Body(m, [I, I, I]); b.tag = 'crate'; b.size = s; b.rad = s * 0.75; b.angDamp = 0.6; b.add(BOX, { h: [s / 2, s / 2, s / 2], mu: 0.6 }); b.place([x, y + s / 2 + 0.005, z], qY(yaw)); prop(b, col); LEVEL.crates.push(b); return b; };
  crate(3.6, 0, 6.6, 0.8, 0.1); crate(4.5, 0, 6.5, 0.8, -0.05); crate(4.05, 0.8, 6.55, 0.7, 0.2); crate(-13.4, 0, -4.6, 0.75, 0.5); crate(6.4, 2.59, 3.0, 0.55, 0.3); crate(-10.6, 1.0, 1.7, 0.6, 0.15); crate(0.4, 0, -11.2, 0.7, 0.35);
  for (let j = 0; j < 3; j++) for (let i = 0; i < 4 - j; i++) crate(-4.6 + (i + j * 0.5) * 0.52, j * 0.505, 29, 0.5, 0, [COL.sand, COL.teal, COL.rust][j]); label('СТІНА', -3.8, 25.6, 0.7);
  { const X = -5.2, Z = 9.6; top(X, 0.62, Z, 1.5, 0.32, { col: COL.dark }); [[-1.2, 0.24, 3], [-0.72, 0.28, 4.5], [-0.2, 0.24, 3], [0.32, 0.30, 6], [0.84, 0.26, 3.5], [1.26, 0.24, 3]].forEach(([dx, s, m], i) => { const b = crate(X + dx, 0.62, Z, s, 0, [COL.sand, COL.teal, COL.rust, COL.blue, COL.green, COL.sand][i]), k = m / b.m; b.m *= k; b.im /= k; for (let j = 0; j < 3; j++) b.ii[j] /= k; }); label('КИДКИ', X, Z - 1.1, 0.6); }
  buildYard(w, { box, top, prop, label, crate }); buildRoad(w, { box, top, prop, label, crate }); buildSea(w, { box, top, prop, label, crate }); buildTrack(w, { box, top, label }); buildCity(w, { box });
}

// рух платформи, млина; викликати щотіку перед world.step
export function updateLevel(w, dt) {
  const t = LEVEL.t += dt, P = LEVEL.platform, M = LEVEL.mill; if (!P) return; const k = LEVEL.shake ?? 1; updateYard(w, dt);
  const px = 5.6 + Math.sin(t * 1.5) * 0.85 * k, pz = 16 + Math.sin(t * 1.07 + 1) * 0.5 * k; P.v[0] = clamp((px - P.p[0]) / dt, -2, 2); P.v[1] = 0; P.v[2] = clamp((pz - P.p[2]) / dt, -2, 2);
  const wy = 1.5; M.w[0] = M.w[2] = 0; M.w[1] = wy; M.v.fill(0);
  for (const b of LEVEL.viz) if (b.im && b.p[1] < -3) resetProp(b);
  const near = w.humans.some(h => Math.abs(h.com[0] - 10) < 4 && Math.abs(h.com[2] - 28) < 6); if (!near && t > 4) for (const b of LEVEL.viz) if (b.grp === 'bridge' && !b.asleep) { b.asleep = true; b.v.fill(0); b.w.fill(0); } // міст завмирає, поки на ньому нікого
}
export function resetProp(b) { b.wake(); b.v.fill(0); b.w.fill(0); b.place(b.home[0], b.home[1]); }
export function resetLevel() { for (const b of LEVEL.viz) if (b.im) resetProp(b); resetYard(LEVEL.world); }
