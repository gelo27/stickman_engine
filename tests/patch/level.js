// ============================================================================
//  4. ПОЛІГОН: чекерний майданчик зі станціями
//  Усе, з чим стикаються тіла, — орієнтовані бокси; рендер малює ті самі розміри.
//  Клітинка 0.5 м (на дрібних деталях 0.25 м), тож відстані й висоти видно на око.
// ============================================================================
const LANDX = 74, QUAY = -17, WATER = -1.5; // край майданчика (z) і рівень води в басейні
const LEVEL = { solids: [], crates: [], viz: [], balls: [], labels: [], waypoints: [[-14, -12], [15, -12], [17, 8.5], [-15, 8.5]], spawn: [0, 0, 0], t: 0 };
const COL = { gray: 0xd8dcdc, dark: 0x6b7a80, rust: 0xd0563f, teal: 0x3d939c, sand: 0xe0b25a, blue: 0x5b86b5, green: 0x8aa35a, ice: 0xbfe6f2 };

function buildLevel(w) {
  const S = LEVEL.solids; S.length = LEVEL.crates.length = LEVEL.viz.length = LEVEL.balls.length = LEVEL.labels.length = 0; LEVEL.t = 0;
  const box = (x, y, z, hx, hy, hz, o = {}) => { const q = qmul(qY(o.yaw || 0), qmul(qX(o.pitch || 0), qZ(o.roll || 0))).slice(), a = { walk: o.walk }; if (o.mu) a.mu = o.mu; w.addStatic([x, y, z], [hx, hy, hz], q, a); S.push({ p: [x, y, z], h: [hx, hy, hz], q, col: COL.gray, ...o }); };
  const top = (x, y, z, hx, hz, o) => box(x, y / 2, z, hx, y / 2, hz, o), label = (t, x, z, s = 0.55) => LEVEL.labels.push({ t, x, z, s });
  const prop = (b, col, grp) => { b.col = col; b.calm = !!grp; if (grp) b.grp = grp; b.home = [b.p.slice(), b.q.slice()]; w.addProp(b); LEVEL.viz.push(b); return b; };
  box(0, -1.5, 40 + QUAY, LANDX, 1.5, 40, { ground: true });
  for (const k of [-1, 1]) box(k * (LANDX - 0.3), 1.6, 40 + QUAY, 0.3, 1.6, 40, { walk: false }); box(0, 1.6, 80 + QUAY - 0.3, LANDX - 0.6, 1.6, 0.3, { walk: false }); // огорожа: за край світу не вийти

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
  { const m = 34, L = 4.2, b = new Body(m, [m * L * L / 12, m * L * L / 12, 1.4]); b.tag = 'seesaw'; b.angDamp = 1.2; b.add(BOX, { h: [0.55, 0.05, L / 2], mu: 0.95 }); b.place([-22, 0.52, 25], qX(-0.235)); prop(b, COL.sand, 'seesaw'); w.addJoint(new Joint(w.ground, b, { type: 'hinge', la: [-22, 0.52, 25], lb: [0, 0, 0], min: -0.24, max: 0.24 })); box(-22, 0.2, 25, 0.5, 0.2, 0.1, { col: COL.dark }); label('ГОЙДАЛКА', -22, 21.7, 0.55); }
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
  buildYard(w, { box, top, prop, label, crate });
}
// рух платформи, млина; викликати щотіку перед world.step
function updateLevel(w, dt) {
  const t = LEVEL.t += dt, P = LEVEL.platform, M = LEVEL.mill; if (!P) return; const k = LEVEL.shake ?? 1; updateYard(w, dt);
  const px = 5.6 + Math.sin(t * 1.5) * 0.85 * k, pz = 16 + Math.sin(t * 1.07 + 1) * 0.5 * k; P.v[0] = clamp((px - P.p[0]) / dt, -2, 2); P.v[1] = 0; P.v[2] = clamp((pz - P.p[2]) / dt, -2, 2);
  const wy = 1.5; M.w[0] = M.w[2] = 0; M.w[1] = wy; M.v.fill(0);
  for (const b of LEVEL.viz) if (b.im && b.p[1] < -3) resetProp(b);
  const near = w.humans.some(h => Math.abs(h.com[0] - 10) < 4 && Math.abs(h.com[2] - 28) < 6); if (!near && t > 4) for (const b of LEVEL.viz) if (b.grp === 'bridge' && !b.asleep) { b.asleep = true; b.v.fill(0); b.w.fill(0); } // міст завмирає, поки на ньому нікого
}
function resetProp(b) { b.wake(); b.v.fill(0); b.w.fill(0); b.place(b.home[0], b.home[1]); }
function resetLevel() { for (const b of LEVEL.viz) if (b.im) resetProp(b); }

// ---- випробування: ті самі сценарії запускає і кнопка в грі, і автотест у Node.
// at: [x, y, z, курс]; f(h, t, i, c): t — час від старту, i — номер тіку, c — { w, truck }
const kickBody = (h, x, z) => { for (const [b, k] of [[PELVIS, 0.35], [ABD, 0.15], [CHEST, 0.5]]) h.b[b].impulse([x * k, 0, z * k]); };
const goTo = (h, x, z, v) => { const dx = x - h.com[0], dz = z - h.com[2], l = hyp(dx, dz); h.want = l < 0.25 ? [0, 0] : [dx / l * v, dz / l * v]; };
const shootAt = (h, part, J, a = h.yaw + Math.PI, spread = 0.05) => { const b = h.b[part], d = V(Math.sin(a) * J, 0, Math.cos(a) * J), r = () => (Math.random() - 0.5) * 2 * spread; h.hit(part, add(b.p, V(-Math.sin(a) * 0.09 + r(), r() + 0.03, -Math.cos(a) * 0.09 + r())).slice(), d.slice()); };
const TESTS = [
  { id: 'push', g: 'Баланс', t: 'Поштовхи', at: [0, 0, -2, 0], T: 12, f(h, t, i) { const n = [0, 360, 720].indexOf(i); if (n >= 0) { const a = Math.random() * 6.28, J = [120, 190, 280][n]; kickBody(h, Math.sin(a) * J, Math.cos(a) * J); } } },
  { id: 'platform', g: 'Баланс', t: 'Рухома платформа', at: [5.6, 0.31, 16, 0], ride: 'platform', T: 10, f() { } },
  { id: 'belt', g: 'Баланс', t: 'Конвеєр', at: [10.2, 0.2, 17, 0], T: 10, f(h, t) { h.want = [clamp((10.2 - h.com[0]) * 2, -0.6, 0.6), t < 6 ? 1.6 + clamp((17 - h.com[2]) * 1.2, -0.8, 0.8) : 0]; } },
  { id: 'seesaw', g: 'Баланс', t: 'Гойдалка', at: [-22, 0, 21.8, 0], T: 10, f(h, t) { goTo(h, -22, 28.4, 1.1); } },
  { id: 'beam', g: 'Баланс', t: 'Вузька балка', at: [4, 0.6, 24.4, 0], T: 11, f(h, t) { goTo(h, 4, 31.6, 1.0); } },
  { id: 'ice', g: 'Баланс', t: 'Лід', at: [-10, 0, 22.6, 0], T: 11, f(h, t) { h.want = t < 1.35 ? [0, 4.6] : t < 2.6 ? [-3.5, -3.5] : t < 5 ? [0, 0] : [0, 1.5]; } },
  { id: 'drunk', g: 'Баланс', t: "П'яна хода", at: [-6, 0, -3, 1.57], T: 14, f(h, t, i) { if (i === 0) h.nm.send('leanRandom', { amount: 1 }); goTo(h, t < 7 ? 6 : -6, -3, 1.5); }, end(h) { h.nm.send('leanRandom', { amount: 0 }); } },
  { id: 'slope10', g: 'Місцевість', t: 'Схил 10°', at: [-25, 0, 13, 0], T: 9, f(h) { goTo(h, -25, 21, 1.8); } },
  { id: 'slope20', g: 'Місцевість', t: 'Схил 20°', at: [-21.6, 0, 13, 0], T: 9, f(h) { goTo(h, -21.6, 19.8, 1.8); } },
  { id: 'slope30', g: 'Місцевість', t: 'Схил 30°', at: [-18.2, 0, 13, 0], T: 9, f(h) { goTo(h, -18.2, 18.6, 1.8); } },
  { id: 'slope40', g: 'Місцевість', t: 'Схил 40°', at: [-14.8, 0, 13, 0], T: 9, f(h) { goTo(h, -14.8, 17.7, 1.8); } },
  { id: 'rough', g: 'Місцевість', t: 'Нерівності', at: [-15.7, 0, 22.4, 0], T: 10, f(h) { goTo(h, -15.7, 30, 1.7); } },
  { id: 'stairsUp', g: 'Місцевість', t: 'Сходи вгору', at: [-10.2, 0, 13, 0], T: 13, f(h) { goTo(h, -10.2, 20.6, 1.5); } },
  { id: 'stairsFall', g: 'Місцевість', t: 'Падіння зі сходів', at: [-10.2, 3.6, 19.9, Math.PI], T: 12, f(h, t, i) { if (i === 40) kickBody(h, 0, -380); } },
  { id: 'bridge', g: 'Місцевість', t: 'Підвісний міст', at: [10, 1.6, 24.2, 0], T: 11, f(h) { goTo(h, 10, 31.6, 1.2); } },
  ...[0.45, 0.8, 1.2, 1.5, 1.8, 2.2].map((H, i) => ({ id: 'wall' + Math.round(H * 100), g: 'Перелізання', t: 'Стінка ' + H + ' м', at: [23 + i * 2.6, 0, 14.6, 0], T: 7, f(h, t) { const x = 23 + i * 2.6; if (h.com[1] > H + 0.7 && h.com[2] > 16) goTo(h, x, 17, 1.2); else h.want = [clamp((x - h.com[0]) * 1.5, -0.4, 0.4), t < 0.3 ? 0 : 1.5]; if (H > 1.85 && h.state === 'stand' && h.com[2] > 15.0 && h.com[1] < 1.3) h.jump = true; } })),
  ...[0.5, 0.8, 1.05, 1.4, 1.8].map((H, i) => ({ id: 'bar' + Math.round(H * 100), g: 'Перелізання', t: "Бар'єр " + H + ' м', at: [23 + i * 2.6, 0, 24.4, 0], T: 7, f(h, t) { const x = 23 + i * 2.6; if (h.com[2] > 26.6) goTo(h, x, 28.2, 1.4); else h.want = [clamp((x - h.com[0]) * 1.5, -0.4, 0.4), t < 0.3 ? 0 : 1.5]; } })),
  { id: 'vaultRun', g: 'Перелізання', t: "Бар'єр на бігу", at: [25.6, 0, 20.4, 0], T: 6, f(h, t) { if (h.com[2] > 29.5) h.done = 1; h.want = t < 0.2 || h.done ? [0, 0] : [clamp((25.6 - h.com[0]) * 1.5, -0.6, 0.6), 4.6]; }, end(h) { h.done = 0; } },
  { id: 'mill', g: 'Удари', t: 'Млин', at: [18.2, 0, 17, -1.57], T: 10, f() { } },
  { id: 'bags', g: 'Удари', t: 'Груші', at: [16.6, 0, 23.0, 0], T: 11, f(h, t, i) { if (i === 0) for (const b of LEVEL.viz) if (b.tag === 'bag') { b.wake(); b.v[0] = b.p[0] > 16.6 ? 4 : -4; b.w[2] = b.v[0] / 1.9; } goTo(h, 16.6, 31, 1.7); } },
  { id: 'crates', g: 'Удари', t: 'Крізь ящики', at: [-3.8, 0, 25.0, 0], T: 9, f(h, t) { h.want = t < 1.6 ? [0, 5.2] : [0, 0]; } },
  { id: 'cannon', g: 'Удари', t: 'Гармата', at: [0, 0, -2, 0], T: 11, f(h, t, i, c) { if (i % 150 === 0 && i < 750) { const a = Math.random() * 6.28, d = 6, o = [h.com[0] + Math.sin(a) * d, 1.6, h.com[2] + Math.cos(a) * d], q = h.b[CHEST].p, T = 0.4; (c.ball || makeBall)(c.ball ? o : c.w, c.ball ? [(q[0] - o[0]) / T, (q[1] - o[1]) / T + 1.96, (q[2] - o[2]) / T] : o, c.ball ? undefined : [(q[0] - o[0]) / T, (q[1] - o[1]) / T + 1.96, (q[2] - o[2]) / T]); } } },
  { id: 'fall3', g: 'Удари', t: 'Вежа 3 м', at: [-5.6, 3, 19.6, Math.PI], T: 10, f(h, t, i) { if (i === 30) kickBody(h, 0, -230); } },
  { id: 'fall6', g: 'Удари', t: 'Вежа 6 м', at: [-2.4, 6, 19.6, Math.PI], T: 11, f(h, t, i) { if (i === 30) kickBody(h, 0, -230); } },
  { id: 'fall10', g: 'Удари', t: 'Вежа 10 м', at: [0.8, 10, 19.6, Math.PI], T: 13, f(h, t, i) { if (i === 30) kickBody(h, 0, -230); } },
  { id: 'truck', g: 'Удари', t: 'Наїзд пікапа', at: [0, 0, -2, 0], T: 15, f(h, t, i, c) { if (i === 0) { const k = c.truck; k.x = -14; k.z = -12; k.yaw = 0.9; k.speed = 5; k.steer = 0; k.stuck = 0; k.b.place([k.x, 0, k.z], qY(k.yaw)); k.ram(h); } } },
  { id: 'boom', g: 'Удари', t: 'Вибух поруч', at: [0, 0, -2, 0], T: 12, f(h, t, i, c) { if (i === 40) { const a = Math.random() * 6.28, p = [h.com[0] + Math.sin(a) * 1.8, 0.2, h.com[2] + Math.cos(a) * 1.8]; (c.boom || (q => explode(c.w, q)))(p); } } },
  { id: 'gut', g: 'Реакції', t: 'Постріл у живіт', at: [0, 0, -2, 0], T: 9, f(h, t, i) { if (i === 30) shootAt(h, ABD, 105); } },
  { id: 'leg', g: 'Реакції', t: 'Постріл у ногу', at: [0, 0, -4, 0], T: 10, f(h, t, i) { h.want = [0, t < 5 ? 1.8 : 0]; if (i === 130) shootAt(h, THIGH + 2 * (Math.random() < 0.5), 100); } },
  { id: 'burst', g: 'Реакції', t: 'Черга', at: [0, 0, -2, 0], T: 13, f(h, t, i) { if (i >= 30 && i < 170 && i % 13 === 0) shootAt(h, [CHEST, ABD, PELVIS, UARM][Math.random() * 4 | 0], 34); } },
  { id: 'shotgun', g: 'Реакції', t: 'Дробовик', at: [0, 0, -2, 0], T: 12, f(h, t, i) { if (i === 30) for (let k = 0; k < 8; k++) shootAt(h, [CHEST, CHEST, ABD, UARM, UARM + 2][k % 5], 38, h.yaw + Math.PI, 0.09); } },
  { id: 'knees', g: 'Реакції', t: 'На коліна', at: [0, 0, -2, 0], T: 9, f(h, t, i) { if (i === 30) h.nm.send('shotFallToKnees', { hold: 2 }); } },
  { id: 'zap', g: 'Реакції', t: 'Електрошок', at: [0, 0, -2, 0], T: 10, f(h, t, i) { if (i === 30) h.nm.send('electrocute'); } },
  { id: 'fire', g: 'Реакції', t: 'Вогонь', at: [0, 0, -2, 0], T: 15, f(h, t, i) { if (i === 30) h.nm.send('onFire'); } },
  { id: 'writhe', g: 'Реакції', t: 'Корчиться', at: [0, 0, -2, 0], T: 12, f(h, t, i) { if (i === 30) h.nm.send('injuredOnGround'); } },
];
