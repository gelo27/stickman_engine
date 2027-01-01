// @ квартал висоток і крани: за що чіпляється павутина
import { COL, LEVEL } from './config.js';
import { qY } from '../core/math.js';

// Висотки стоять за огорожею двома рядами, між ними проспект уздовж x (z ≈ 79): саме тут найзручніше летіти на павутині.
// [x, z, висота, півширина x, півширина z, колір]. Дорога до траси (x = −4) лишається вільною
export const CITY = [
  [-66, 69, 31, 5, 4.5, COL.blue], [-48, 69, 24, 5, 4.5, COL.gray], [-31, 69, 37, 4.5, 4.5, COL.teal], [-16, 69, 21, 4.5, 4.5, COL.sand],
  [8, 69, 29, 4.5, 4.5, COL.rust], [24, 69, 40, 5, 4.5, COL.gray], [41, 69, 26, 5, 4.5, COL.blue], [58, 69, 34, 5, 4.5, COL.sand], [75, 69, 23, 5, 4.5, COL.teal],
  [-52, 91, 34, 5, 5, COL.rust], [-15, 92, 28, 4.5, 5, COL.gray], [7, 91, 36, 4.5, 5, COL.blue], [41, 91, 31, 5, 5, COL.teal], [78, 90, 38, 5.5, 5, COL.gray],
];
export const STREET = [-59, 79, Math.PI / 2]; // де починається проспект і куди дивитись

// крани над майданчиком: [x, z, висота щогли, стріла вздовж x: від, до]
const CRANES = [[-46, 24, 27, -56, -7], [66, 31, 30, 14, 76]];

// полиці на боці проспекту: зручно притягнутись і перепочити. [перша висота, крок між вежами, друга висота, крок]
const SHELF = [8, 1.7, 15.5, 2.1];

export function buildCity(w, { box }) {
  const deco = (x, y, z, hx, hy, hz, o = {}) => LEVEL.solids.push({ p: [x, y, z], h: [hx, hy, hz], q: qY(0).slice(), col: COL.gray, ...o });
  CITY.forEach(([x, z, h, a, b], i) => { const s = z < STREET[1] ? 1 : -1; [SHELF[0] + i % 4 * SHELF[1], SHELF[2] + i % 3 * SHELF[3]].forEach((y, k) => { if (y < h - 4) box(x + (i + k & 1 ? 1 : -1) * (a - 1.25), y, z + s * (b + 0.55), 1.2, 0.13, 0.55, { col: COL.dark }); }); });
  for (const [x, z, h, a, b, c] of CITY) {
    box(x, h / 2, z, a, h / 2, b, { col: c }); for (let y = 2.6; y < h - 1.6; y += 3.2) deco(x, y, z, a + 0.03, 0.62, b + 0.03, { col: 0x3a4b55 }); // стрічки вікон
    for (const s of [-1, 1]) { box(x + s * (a - 0.15), h + 0.2, z, 0.15, 0.2, b, { col: COL.dark, walk: false }); box(x, h + 0.2, z + s * (b - 0.15), a - 0.3, 0.2, 0.15, { col: COL.dark, walk: false }); }
  }
  for (const [x, z, h, x0, x1] of CRANES) {
    box(x, h / 2, z, 0.55, h / 2, 0.55, { col: COL.sand, walk: false }); box(x, 0.3, z, 1.5, 0.3, 1.5, { col: COL.dark }); box((x0 + x1) / 2, h + 0.35, z, (x1 - x0) / 2, 0.35, 0.4, { col: COL.sand }); const s = x1 - x > x - x0 ? -1 : 1, e = s < 0 ? x0 : x1;
    box(e - s * 1.6, h - 0.9, z, 1.3, 0.9, 0.9, { col: COL.dark, walk: false }); deco(x + s * -1.3, h - 1, z, 0.75, 0.95, 0.8, { col: COL.teal }); box(x, h + 2.4, z, 0.3, 1.7, 0.3, { col: COL.sand, walk: false });
  }
  LEVEL.tall = w.statics.filter(s => s.hi[1] > 7 && s.q[0] === 0 && s.q[1] === 0 && s.q[2] === 0); // усе високе й рівно поставлене: сюди летить павутина
  LEVEL.perch = w.statics.filter(s => s.walk && s.hi[1] > 2.4 && s.hi[0] - s.lo[0] > 0.6 && s.hi[2] - s.lo[2] > 0.6 && s.q[0] === 0 && s.q[1] === 0 && s.q[2] === 0); // куди можна притягнутись і стати
}
