// @ дорога й стоянка
import { hyp, qmul, qX, qY, qZ } from '../core/math.js';
import { LEVEL, COL } from '../level/config.js';

// ---- дорога, стоянка, трампліни: західна частина майданчика й довга смуга позаду
const ROAD = { x0: -64, x1: -32, z0: -9, z1: 50, w: 3.1, r: 7 }; // кільце, яким їздять перехожі: середина смуги, півширина, радіус повороту
export function buildRoad(w, { box, top, prop, label, crate }) {
  const deco = (x, y, z, hx, hy, hz, o = {}) => { LEVEL.solids.push({ p: [x, y, z], h: [hx, hy, hz], q: qmul(qY(o.yaw || 0), qmul(qX(o.pitch || 0), qZ(o.roll || 0))).slice(), col: COL.gray, ...o }); if (o.col === A) LEVEL.paved.push([x - hx, x + hx, z - hz, z + hz]); }, R = ROAD, W = R.w, A = 0x3c464b, L = 0xe9e6d8, mx = (R.x0 + R.x1) / 2, mz = (R.z0 + R.z1) / 2;
  for (const x of [R.x0, R.x1]) deco(x, 0.003, mz, W, 0.003, (R.z1 - R.z0) / 2 + W, { col: A }); for (const z of [R.z0, R.z1]) deco(mx, 0.003, z, (R.x1 - R.x0) / 2 - W, 0.003, W, { col: A }); deco((R.x1 + W + 66) / 2, 0.003, R.z1, (66 - R.x1 - W) / 2, 0.003, W, { col: A });
  for (let z = R.z0 + 6; z < R.z1 - 4; z += 5) for (const x of [R.x0, R.x1]) deco(x, 0.007, z, 0.07, 0.003, 1.1, { col: L }); for (let x = R.x0 + 6; x < 64; x += 5) { deco(x, 0.007, R.z1, 1.1, 0.003, 0.07, { col: L }); if (x < R.x1 - 4) deco(x, 0.007, R.z0, 1.1, 0.003, 0.07, { col: L }); }
  { const P = [], n = 6; for (const [cx, cz, a0] of [[R.x1 - R.r, R.z0 + R.r, 0], [R.x1 - R.r, R.z1 - R.r, 1], [R.x0 + R.r, R.z1 - R.r, 2], [R.x0 + R.r, R.z0 + R.r, 3]]) { if (a0 === 0) for (let z = R.z0 + R.r; z < R.z1 - R.r - 3; z += 7) P.push([R.x1, z]); if (a0 === 1) for (let i = 0; i <= n; i++) { const a = i / n * Math.PI / 2; P.push([cx + Math.cos(a) * R.r, cz + Math.sin(a) * R.r]); } if (a0 === 1) for (let x = R.x1 - R.r - 6; x > R.x0 + R.r + 3; x -= 6) P.push([x, R.z1]); if (a0 === 2) { for (let i = 0; i <= n; i++) { const a = Math.PI / 2 + i / n * Math.PI / 2; P.push([cx + Math.cos(a) * R.r, cz + Math.sin(a) * R.r]); } for (let z = R.z1 - R.r - 7; z > R.z0 + R.r + 3; z -= 7) P.push([R.x0, z]); } if (a0 === 3) { for (let i = 0; i <= n; i++) { const a = Math.PI + i / n * Math.PI / 2; P.push([cx + Math.cos(a) * R.r, cz + Math.sin(a) * R.r]); } for (let x = R.x0 + R.r + 6; x < R.x1 - R.r - 3; x += 6) P.push([x, R.z0]); for (let i = 0; i < n; i++) { const a = -Math.PI / 2 + i / n * Math.PI / 2; P.push([R.x1 - R.r + Math.cos(a) * R.r, R.z0 + R.r + Math.sin(a) * R.r]); } } } LEVEL.road = P; }
  // стоянка біля старту
  deco(-22.2, 0.003, 2.6, 3.6, 0.003, 12.4, { col: A }); for (const z of [-9.6, -5.6, -1.9, 0.6, 3.1, 5.5, 8.6, 11.7, 14.8]) deco(-22.2, 0.007, z, 2.6, 0.003, 0.05, { col: L }); label('ТРАНСПОРТ', -18.2, -4, 0.7); LEVEL.pit = [-26, -18.4, -10, 15.2]; // тут міняють пробиті колеса
  { const S = [-60.4, -55.4, 16, 35]; LEVEL.sand.push(S); deco((S[0] + S[1]) / 2, 0.003, (S[2] + S[3]) / 2, (S[1] - S[0]) / 2, 0.003, (S[3] - S[2]) / 2, { col: 0xd9bd84 }); label('ПІСОК', -57.9, 14.6, 0.7); } deco(-52, 0.003, -0.15, 2.1, 0.003, 5.75, { col: A }); // розгін перед трампліном
  // трамплін із приземленням, менший — для велосипеда, хвилі
  const wedge = (x, z, len_, h, hx, yaw, col) => { const a = Math.atan2(h, len_), l = hyp(len_, h) / 2, T = 0.5, sn = Math.sin(yaw), cs = Math.cos(yaw), k = -Math.sin(a) * -T; box(x + sn * k, h / 2 - Math.cos(a) * T, z + cs * k, hx, T, l, { yaw, pitch: -a, col }); };
  wedge(-52, 12, 6, 1.25, 2.1, 0, COL.teal); label('ТРАМПЛІН', -52, 6.6, 0.8); wedge(-43, 10, 3.2, 0.75, 1.4, 0, COL.sand); box(-43, 0.375, 13.4, 1.4, 0.375, 1.82, { col: COL.sand }); wedge(-43, 17, 3.6, 0.75, 1.4, Math.PI, COL.sand); /* стіл: перелетів чи ні — приземлення рівне */
  for (let i = 0; i < 4; i++) { wedge(-43, 27.2 + i * 3.4, 1.3, 0.22, 1.6, 0, COL.blue); wedge(-43, 28.5 + i * 3.4, 1.3, 0.22, 1.6, Math.PI, COL.blue); }
  for (let j = 0; j < 3; j++) for (let i = 0; i < 3 - j; i++) crate(-52 + (i - 1 + j * 0.5) * 0.66, j * 0.625, 40, 0.62, 0, [COL.sand, COL.rust, COL.teal][j]);
}
