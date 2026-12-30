// @ випробування TESTS (кнопки в панелі гри)
import { Z2, Z3, V, add, hyp, clamp } from '../core/math.js';
import { PELVIS, ABD, CHEST, UARM, THIGH } from '../human/rig.js';
import { Brawler } from '../npc/Brawler.js';
import { Gunman } from '../npc/Gunman.js';
import { Passer } from '../npc/Passer.js';
import { explode } from '../physics/explode.js';
import { QUAY, LEVEL } from './config.js';
import { makeBall } from './makeBall.js';
import { TEMPER } from '../npc/config.js';

// ---- випробування: ті самі сценарії запускає і кнопка в грі, і автотест у Node.
// at: [x, y, z, курс]; f(h, t, i, c): t — час від старту, i — номер тіку, c — { w, truck }
const kickBody = (h, x, z) => { for (const [b, k] of [[PELVIS, 0.35], [ABD, 0.15], [CHEST, 0.5]]) h.b[b].impulse([x * k, 0, z * k]); };
const goTo = (h, x, z, v) => { const dx = x - h.com[0], dz = z - h.com[2], l = hyp(dx, dz); h.want = l < 0.25 ? Z2() : [dx / l * v, dz / l * v]; };
const shootAt = (h, part, J, a = h.yaw + Math.PI, spread = 0.05) => { const b = h.b[part], d = V(Math.sin(a) * J, 0, Math.cos(a) * J), r = () => (Math.random() - 0.5) * 2 * spread; h.hit(part, add(b.p, V(-Math.sin(a) * 0.09 + r(), r() + 0.03, -Math.cos(a) * 0.09 + r())).slice(), d.slice()); };
export const TESTS = [
  { id: 'push', g: 'Баланс', t: 'Поштовхи', at: [0, 0, -2, 0], T: 12, f(h, t, i) { const n = [0, 360, 720].indexOf(i); if (n >= 0) { const a = Math.random() * 6.28, J = [120, 190, 280][n]; kickBody(h, Math.sin(a) * J, Math.cos(a) * J); } } },
  { id: 'platform', g: 'Баланс', t: 'Рухома платформа', at: [5.6, 0.31, 16, 0], ride: 'platform', T: 10, f() { } },
  { id: 'belt', g: 'Баланс', t: 'Конвеєр', at: [10.2, 0.2, 17, 0], T: 10, f(h, t) { h.want = [clamp((10.2 - h.com[0]) * 2, -0.6, 0.6), t < 6 ? 1.6 + clamp((17 - h.com[2]) * 1.2, -0.8, 0.8) : 0]; } },
  { id: 'seesaw', g: 'Баланс', t: 'Гойдалка', at: [-22, 0, 21.8, 0], T: 10, f(h, t) { goTo(h, -22, 28.4, 1.1); } },
  { id: 'beam', g: 'Баланс', t: 'Вузька балка', at: [4, 0.6, 24.4, 0], T: 11, f(h, t) { goTo(h, 4, 31.6, 1.0); } },
  { id: 'ice', g: 'Баланс', t: 'Лід', at: [-10, 0, 22.6, 0], T: 11, f(h, t) { h.want = t < 1.35 ? [0, 4.6] : t < 2.6 ? [-3.5, -3.5] : t < 5 ? Z2() : [0, 1.5]; } },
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
  { id: 'vaultRun', g: 'Перелізання', t: "Бар'єр на бігу", at: [25.6, 0, 20.4, 0], T: 6, f(h, t) { if (h.com[2] > 29.5) h.done = 1; h.want = t < 0.2 || h.done ? Z2() : [clamp((25.6 - h.com[0]) * 1.5, -0.6, 0.6), 4.6]; }, end(h) { h.done = 0; } },
  { id: 'mill', g: 'Удари', t: 'Млин', at: [18.2, 0, 17, -1.57], T: 10, f() { } },
  { id: 'bags', g: 'Удари', t: 'Груші', at: [16.6, 0, 23.0, 0], T: 11, f(h, t, i) { if (i === 0) for (const b of LEVEL.viz) if (b.tag === 'bag') { b.wake(); b.v[0] = b.p[0] > 16.6 ? 4 : -4; b.w[2] = b.v[0] / 1.9; } goTo(h, 16.6, 31, 1.7); } },
  { id: 'crates', g: 'Удари', t: 'Крізь ящики', at: [-3.8, 0, 25.0, 0], T: 9, f(h, t) { h.want = t < 1.6 ? [0, 5.2] : Z2(); } },
  { id: 'cannon', g: 'Удари', t: 'Гармата', at: [0, 0, -2, 0], T: 11, f(h, t, i, c) { if (i % 150 === 0 && i < 750) { const a = Math.random() * 6.28, d = 6, o = [h.com[0] + Math.sin(a) * d, 1.6, h.com[2] + Math.cos(a) * d], q = h.b[CHEST].p, T = 0.4; (c.ball || makeBall)(c.ball ? o : c.w, c.ball ? [(q[0] - o[0]) / T, (q[1] - o[1]) / T + 1.96, (q[2] - o[2]) / T] : o, c.ball ? undefined : [(q[0] - o[0]) / T, (q[1] - o[1]) / T + 1.96, (q[2] - o[2]) / T]); } } },
  { id: 'fall3', g: 'Удари', t: 'Вежа 3 м', at: [-5.6, 3, 19.6, Math.PI], T: 10, f(h, t, i) { if (i === 30) kickBody(h, 0, -230); } },
  { id: 'fall6', g: 'Удари', t: 'Вежа 6 м', at: [-2.4, 6, 19.6, Math.PI], T: 11, f(h, t, i) { if (i === 30) kickBody(h, 0, -230); } },
  { id: 'fall10', g: 'Удари', t: 'Вежа 10 м', at: [0.8, 10, 19.6, Math.PI], T: 13, f(h, t, i) { if (i === 30) kickBody(h, 0, -230); } },
  { id: 'truck', g: 'Удари', t: 'Наїзд пікапа', at: [0, 0, -2, 0], T: 15, f(h, t, i, c) { if (i === 0) { c.truck.put(-14, -12, 0.9, 5); c.truck.ram(h); } }, end(h, c) { c.truck.reset(); } },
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

TESTS.push(
  { id: 'barHang', g: 'Висіння', t: 'Турнік: вис', at: [42, 0, 16.75, 0], T: 9, f(h, t, i) { h.want = [t > 4 && t < 6.5 ? 1 : 0, 0]; if (i === 40) h.jump = true; } },
  { id: 'barPull', g: 'Висіння', t: 'Підтягування', at: [42, 0, 16.75, 0], T: 11, f(h, t, i) { h.want = Z2(); if (i === 40) h.jump = true; h.grab = t > 2 && t < 9 && (t % 2.4) < 1.5; }, end(h) { h.grab = false; } },
  { id: 'barSwing', g: 'Висіння', t: 'Розгойдування', at: [45.4, 0, 16.8, 0], T: 10, f(h, t, i) { h.want = [0, t > 1.5 && t < 7 && h.state === 'hang' ? 1 : 0]; if (i === 40) h.jump = true; if (t > 7 && h.state === 'hang' && h.vel[2] > 1.3 && h.com[2] > 17.1) h.jump = true; } },
  { id: 'rope', g: 'Висіння', t: 'Мотузка вгору', at: [49.5, 0, 16.7, 0], T: 13, f(h, t, i) { h.want = [0, t > 1.3 ? (t < 8 ? 1 : -1) : 0]; if (h.state === 'stand' && t > 3) h.want = Z2(); if (i === 40) h.jump = true; } },
  { id: 'ropeRun', g: 'Висіння', t: 'Мотузка з розбігу', at: [49.5, 0, 11.5, 0], T: 9, f(h, t) { h.want = h.state === 'stand' && t < 3 ? [clamp((49.5 - h.com[0]) * 2, -0.6, 0.6), 4.6] : Z2(); if (h.state === 'stand' && h.com[2] > 15.9 && h.com[2] < 16.6 && t < 3) h.jump = true; } },
  { id: 'ladder', g: 'Висіння', t: 'Драбина', at: [54, 0, 16.0, 0], T: 14, f(h, t) { if (h.com[1] > 3.9) goTo(h, 54, 18.6, 1.2); else h.want = [clamp((54 - h.com[0]) * 2, -0.4, 0.4), t > 0.3 ? 1.3 : 0]; } },
  { id: 'ladderDown', g: 'Висіння', t: 'Драбина вниз', at: [54, 0, 16.4, 0], T: 11, f(h, t) { h.want = [0, t < 3.2 ? 1.2 : h.state === 'hang' ? -1 : 0]; } },
  { id: 'dropBar', g: 'Висіння', t: 'Ривок у падінні', at: [58, 5, 18.2, Math.PI], T: 9, f(h, t, i) { h.want = [0, t > 0.4 && h.state === 'stand' && h.com[1] > 5 ? -1.6 : 0]; } },
  // --- пікап і люди
  { id: 'tow', g: 'Люди й пікап', t: 'Тримається за пікап', at: [-6.6, 0, -13.4, Math.PI / 2], T: 14, f(h, t, i, c) { const k = c.truck; if (i === 0) { k.put(-5, -12, Math.PI / 2); k.run([[15, -12], [17, 8.5], [-15, 8.5], [-14, -12]], 0); } h.grab = t > 0.3 && t < 12; if (k.ap) k.ap.cap = t < 1.5 ? 0 : t < 5 ? 2.6 : 5.5; h.want = t < 1.3 && !h.holding ? [0, 0.7] : Z2(); }, end(h, c) { h.grab = false; c.truck.reset(); } },
  { id: 'catch', g: 'Люди й пікап', t: 'Підхопити того, хто падає', at: [30, 0, -6, 0], with: [[30, 0, -7.15, 0]], T: 8, f(h, t, i, c) { const o = c.o[0]; if (i === 0) o.helper = true; if (i === 60) kickBody(h, 0, -215); if (t > 5) o.want = Z2(); }, end(h, c) { c.o[0].helper = false; } },
  { id: 'dragBody', g: 'Люди й пікап', t: 'Відтягти непритомного', at: [30, 0, -8, 0], with: [[30, 0, -6.7, 0]], T: 13, f(h, t, i, c) { const o = c.o[0]; if (i === 5) { o.knock(); o.b[CHEST].impulse([0, 0, -45]); } if (t < 12) o.stun = Math.max(o.stun, 0.5); h.grab = t > 2; h.want = h.holding && t > 4 ? [0, -1] : Z2(); }, end(h) { h.grab = false; } },
  { id: 'fight', g: 'Люди й пікап', t: 'Бійка', at: [30, 0, -6, 0], with: [[30, 0, -4.2, Math.PI]], T: 15, f(h, t, i, c) { if (i === 0) { h.helper = false; new Brawler(h, c.o[0]); new Brawler(c.o[0], h); } } },
  { id: 'crowd', g: 'Люди й пікап', t: 'Крізь натовп', at: [51.4, 0, 25.0, 0], with: [[51.0, 0, 33.8, Math.PI], [51.9, 0, 32.4, Math.PI], [51.2, 0, 31.0, Math.PI], [51.7, 0, 35.2, Math.PI]], T: 11, f(h, t, i, c) { if (i === 0) c.o.forEach((o, k) => new Passer(o, [[51.4 + (k & 1 ? 0.45 : -0.45), 24.6], [51.4 + (k & 1 ? 2.4 : -2.4), 23.2]], 1.4)); goTo(h, 51.4, 34.6, 1.5); } },
  { id: 'cmpDrunk', g: 'Люди й пікап', t: "Тверезий і п'яний", at: [28.8, 0.024, 3, 0], with: [[31.2, 0.024, 3, 0]], T: 9, f(h, t, i, c) { const o = c.o[0]; if (i === 0) o.nm.send('leanRandom', { amount: 1 }); const n = [60, 420].indexOf(i); if (n >= 0) for (const x of [h, o]) kickBody(x, 0, -[130, 185][n]); }, end(h, c) { c.o[0].nm.send('leanRandom', { amount: 0 }); } },
  { id: 'cmpHurt', g: 'Люди й пікап', t: 'Здоровий і поранений', at: [28.8, 0.024, 3, 0], with: [[31.2, 0.024, 3, 0]], T: 9, f(h, t, i, c) { const o = c.o[0]; if (i === 0) { o.limp[0] = 1; } if (t < 8) { o.pain = Math.max(o.pain, 0.8); o.limp[0] = Math.max(o.limp[0], 0.7); } if (i === 60) for (const x of [h, o]) kickBody(x, 0, -150); const v = t > 3 ? 1.5 : 0; h.want = [0, v]; o.want = [0, v]; } },
  // --- зброя, вага, вода
  { id: 'aim', g: 'Руки зайняті', t: 'Стрільба під поштовхами', at: [30, 0, -10, 0], T: 11, f(h, t, i) { if (i === 0) { h.gun = true; h.fired = 0; } h.aim ||= { p: [30.4, 1.4, -2], shots: 0 }; if (i % 80 === 79) h.aim.shots = 1; if (i % 260 === 200) { const a = Math.random() * 6.28, J = 130 + 25 * (i / 260 | 0); kickBody(h, Math.sin(a) * J, Math.cos(a) * J); } }, end(h) { h.gun = false; h.aim = null; } },
  { id: 'gunfight', g: 'Руки зайняті', t: 'Перестрілка', at: [30, 0, -10, 0], with: [[30, 0, -2.5, Math.PI]], T: 13, f(h, t, i, c) { if (i === 0) { new Gunman(h, c.o[0], { n: 5, wait: 1.1 }); new Gunman(c.o[0], h, { n: 5, wait: 1.5 }); } } },
  ...[0, 1, 2, 3].map(k => ({ id: 'carry' + k, g: 'Руки зайняті', t: 'Нести ' + [11, 17, 26, 40][k] + ' кг', at: [56 + (k & 1) * 1.6, 0, 26.15 + (k >> 1) * 1.8, 0], T: 11, f(h, t) { h.grab = t > 0.5 && t < 9.5; h.want = t > 3.2 && t < 8.5 ? (t < 5.8 ? [0, -1.4] : [-1.4, 0]) : Z2(); }, end(h) { h.grab = false; } })),
  { id: 'throwBox', g: 'Руки зайняті', t: 'Кинути ящик', at: [57.6, 0, 26.15, 0], T: 7, f(h, t, i) { h.grab = t > 0.5 && t < 5; if (i === 440) h.shove(); }, end(h) { h.grab = false; } },
  { id: 'swim', g: 'Руки зайняті', t: 'Плавання в басейні', at: [46.5, 2.0, 3.9, 0], T: 18, f(h, t) { h.want = h.state === 'swim' ? (t < 4 ? Z2() : [0, 1.1]) : h.com[1] > 2.5 && t > 6 ? Z2() : [0, 1.5]; } },
  { id: 'swimQuay', g: 'Руки зайняті', t: 'Падіння в море', at: [0, 0, QUAY + 1.2, Math.PI], T: 20, f(h, t) { h.want = h.com[1] > 0.6 ? (t < 3 ? [0, -1.6] : [0, h.com[2] < QUAY + 1 ? 0.8 : 0]) : t < 5 ? [0, h.state === 'swim' ? -0.8 : 0] : [clamp((0 - h.com[0]) * 1.5, -0.5, 0.5), 1.1]; } },
  // --- удари з прицілом і носіння людини
  ...[['hook', 'Хук у голову', 0], ['slap', 'Ляпас', 0], ['kick', 'Удар ногою', 0], ['butt', 'Копняк ззаду', 1]].map(([id, t, bk]) => ({ id: 'hit_' + id, g: 'Бійка', t, at: [30, 0, -7, 0], with: [[30.3, 0, -5.4, bk ? 0.1 : Math.PI]], T: 9, f(h, t, i, c) { h.want = Z2(); if (i === 120 || (!bk && (i === 360 || i === 600))) h.strike(id === 'butt' ? 'kick' : id); } })),
  { id: 'koCarry', g: 'Бійка', t: 'Вимкнути й понести', at: [30, 0, -8, 0], with: [[30.2, 0, -6.6, 0]], T: 15, f(h, t, i, c) { h.want = Z2(); if (i === 100) h.strike('hook'); h.grab = t > 3 && t < 11.5; if (h.lug && h.lug.y > 1 && t > 7 && t < 9.6) h.want = [1.2, 0.5]; if (h.lug && t > 10 && t < 10.2) h.shove(); }, end(h) { h.grab = false; } },
  // --- хитка опора
  { id: 'carousel', g: 'Пастки', t: 'Карусель', at: [44.4, 0.31, -9, 0], T: 14, f(h) { h.want = Z2(); } },
  { id: 'log', g: 'Пастки', t: 'Колода', at: [47.2, 0.84, -9, Math.PI / 2], T: 11, f(h) { goTo(h, 51.8, -9, 0.9); } },
  { id: 'rug', g: 'Пастки', t: 'Килим з-під ніг', at: [55.5, 0.035, -9, 0], T: 9, f(h) { h.want = Z2(); } },
  { id: 'tramp', g: 'Пастки', t: 'Батут', at: [43, 0.76, -1.5, 0], T: 12, f(h, t) { h.want = [clamp((43 - h.com[0]) * 1.5, -0.6, 0.6), clamp((-1.5 - h.com[2]) * 1.5, -0.6, 0.6)]; if (t > 0.6 && t < 7 && LEVEL.tramp.p[1] < LEVEL.tramp.y0 - 0.06 && LEVEL.tramp.vy > -0.5) h.jump = true; } },
  { id: 'fan', g: 'Пастки', t: 'Проти вітру', at: [49.5, 0, 1.4, Math.PI], T: 13, f(h, t) { h.want = [clamp((49.5 - h.com[0]) * 2, -0.5, 0.5), t < 7 ? (h.com[2] > -3.8 ? -1.4 : 0) : 0]; } },
  { id: 'doors', g: 'Пастки', t: "Двері, що б'ють", at: [55.5, 0, -6.2, 0], T: 11, f(h) { const e = 55.5 - h.com[0]; h.want = h.com[2] > 1.6 ? Z2() : [clamp(e * 3, -0.9, 0.9), Math.abs(e) > 0.2 ? 0.15 : 1.3]; } },
  { id: 'collapse', g: 'Пастки', t: 'Провал підлоги', at: [41.6, 1.5, 26.8, 0], T: 11, f(h) { h.want = h.com[1] > 2 ? [0, 1.1] : Z2(); } },
  { id: 'lowRoof', g: 'Пастки', t: 'Низька стеля', at: [46.8, 0, 25.6, 0], T: 12, f(h) { goTo(h, 46.8, 33, 1.3); } },
);

// ---- сценки «Перехожі»: ті самі правила, що й у грі, лише обставини задано наперед
{
  const cast = (c, ...L) => { L.forEach(([t, w, k = 0], i) => { const o = c.o[i], n = o && o.npc; if (n) { n.T = TEMPER[t]; n.wit = w; n.t = 99; n.goal = null; n.kind0 = o.opt.kind; o.opt.kind = k; } }); }, end = (h, c) => { h.aim = null; h.gun = false; h.vis = 0; h.ko = 0; for (const o of c.o) { const n = o.npc; if (n) { n.reset(); n.T = TEMPER[n.temper]; n.wit = n.wit0; if (n.kind0 !== undefined) o.opt.kind = n.kind0; } } };
  const toss = (h, o, y, s) => { const S = h.w.sim; if (!S) return; const a = [h.com[0] + h.fwd[0] * 0.5, 1.75, h.com[2] + h.fwd[2] * 0.5], b = [o.com[0], y, o.com[2]], d = hyp(b[0] - a[0], b[2] - a[2]), T = d / s; S.play(); S.nade(a, [(b[0] - a[0]) / T, (b[1] - a[1]) / T + 4.905 * T, (b[2] - a[2]) / T]); };
  const g = 'Перехожі', life = true; TESTS.push(
    { id: 'lifeBack', g, life, t: 'Дає здачі', at: [30, 0, -7, 0], with: [[30.1, 0, -5.8, Math.PI]], T: 13, f(h, t, i, c) { if (i === 0) cast(c, ['hot', 'plain']); h.want = Z2(); if (i === 100 || i === 160) h.strike(i === 100 ? 'jab' : 'cross'); }, end },
    { id: 'lifeMates', g, life, t: 'Друзі заступаються', at: [30, 0, -7, 0], with: [[30.1, 0, -5.8, Math.PI], [32.4, 0, -4.2, -2.4]], T: 14, f(h, t, i, c) { if (i === 0) cast(c, ['bold', 'plain'], ['bold', 'plain']); h.want = Z2(); if (i === 100 || i === 160) h.strike(i === 100 ? 'jab' : 'cross'); }, end },
    { id: 'lifeHands', g, life, t: 'Руки вгору', at: [30, 0, -8, 0], with: [[30, 0, -4.8, Math.PI]], T: 9, f(h, t, i, c) { const o = c.o[0]; if (i === 0) { cast(c, ['calm', 'plain']); h.gun = true; h.vis = 1; } h.want = Z2(); h.aim = t < 6.5 ? { p: Array.from(o.kin ? add(o.com, V(0, 0.4, 0)) : o.b[CHEST].p), shots: 0 } : null; if (t > 1 && t < 6.5 && o.npc && o.npc.aimed && i % 4 === 0) o.npc.aimed(h); }, end },
    { id: 'lifeHelp', g, life, t: 'Допомога лежачому', at: [30, 0, -8, 0], with: [[31.5, 0, -3.5, -2.8]], T: 18, f(h, t, i, c) { if (i === 0) cast(c, ['calm', 'plain', 1]); h.want = Z2(); if (i === 60) h.blackout ? h.blackout(16) : h.knock(); }, end },
    { id: 'lifeCatch', g, life, t: 'Ловить гранату руками', at: [30, 0, -12, 0], with: [[30, 0, -4.5, Math.PI]], T: 8, f(h, t, i, c) { const o = c.o[0], n = o.npc; if (i === 0) cast(c, ['calm', 'dumb']); h.want = Z2(); if (n) n.luck = 0; if (i === 130) toss(h, o, 1.25, 11); }, end },
    { id: 'lifeShield', g, life, t: 'Ховається за сусідом', at: [30, 0, -8, 0], with: [[30, 0, -4.4, Math.PI], [31.3, 0, -3.9, -2.8]], T: 12, f(h, t, i, c) { const o = c.o[0], q = c.o[1]; if (i === 0) { cast(c, ['timid', 'plain'], ['calm', 'plain']); if (q.npc) q.npc.luckH = 1; h.gun = true; h.vis = 1; } const a = t * 0.3, x = 30 - 4 * Math.sin(a) - h.com[0], z = -4 - 4 * Math.cos(a) - h.com[2]; h.want = t > 2 && t < 10 ? [x * 1.5, z * 1.5] : Z2(); h.aim = t < 10 ? { p: Array.from(o.kin ? add(o.com, V(0, 0.4, 0)) : o.b[CHEST].p), shots: 0 } : null; if (t > 0.8 && t < 10 && i % 4 === 0 && o.npc) { o.npc.aimed(h); if (t > 1.6) q.npc.aimed(h); } }, end },
    { id: 'lifeCover', g, life, t: 'Стріляє з-за укриття', at: [4.9, 0, -14, 0], with: [[5.2, 0, -6.4, Math.PI]], T: 16, f(h, t, i, c) { const o = c.o[0], n = o.npc; if (i === 0) { cast(c, ['hot', 'plain']); if (n) n.ammo = 14; } h.safe = 1; h.want = t > 7 && t < 9 ? [1.2, 0] : Z2(); if (i === 60 && n) n.duelOn(h, false); }, end },
    { id: 'lifePick', g, life, t: 'Підбирає пістолет', at: [30, 0, -11, 0], with: [[30, 0, -4, Math.PI]], T: 14, f(h, t, i, c) { const o = c.o[0], n = o.npc, S = h.w.sim; if (i === 0) { cast(c, ['bold', 'plain']); h.gun = true; h.vis = 1; if (n) { n.ammo = 0; n.rage = 1; n.luckG = 0; } } h.safe = 1; if (i === 30 && S) S.gunItem([31.6, 0.7, -4.6], Z3(), 8); h.want = Z2(); h.aim = t > 0.8 && t < 3 ? { p: Array.from(o.kin ? add(o.com, V(0, 0.4, 0)) : o.b[CHEST].p), shots: 0 } : null; if (i === 130 && n) n.wantGun(h); }, end },
    { id: 'lifeDive', g, life, t: 'Стрибає від гранати', at: [30, 0, -12, 0], with: [[30, 0, -4.5, 1.2]], T: 9, f(h, t, i, c) { const o = c.o[0], S = h.w.sim; if (i === 0) cast(c, ['calm', 'plain']); h.want = Z2(); if (i === 130 && S) { S.play(); S.nade([o.com[0] + 1.1, 1.2, o.com[2] - 0.5], [0, 0, 0]).fuse = 1.25; } }, end },
    { id: 'lifeKick', g, life, t: 'Відкопує гранату', at: [30, 0, -12, 0], with: [[30, 0, -4.5, Math.PI]], T: 8, f(h, t, i, c) { const o = c.o[0], n = o.npc; if (i === 0) cast(c, ['calm', 'smart']); h.want = Z2(); if (n) n.luck = 0; if (i === 130) toss(h, o, 0.05, 6.5); }, end });
}
