// @ хто де стоїть, постріл у шину
import { mul, mad } from '../core/math.js';
import { Veh } from './Veh.js';

// ---- хто де стоїть: ROADV — чиї номери їздять дорогою (по черзі, що більше людей), решта — вільні
export const GARAGE = [['car', -22.2, -7.6, -Math.PI / 2, 0], ['bike', -22.4, -0.6, -Math.PI / 2, 0], ['kick', -22.4, 1.9, -Math.PI / 2, 0], ['car', -36.8, 14, 0, 1], ['bike', -36.4, 22, 0, 1], ['kick', -36.4, 6, 0, 1]];
export const ROADV = [3, 4, 5, 13, 14];
export function tyreShot(w, o, d, hit, max) { // чи не влучило раніше в шину: кузов може трохи прикривати її зсередини
  const L = w.vehs; if (!L) return hit; let v = null, bt = 0, bi = 0; for (const c of L) { const r = c.tyreHit(o, d, hit ? hit.t + (hit.body === c.b ? 0.1 : 0) : max); if (r !== null && (v === null || r[0] < bt)) { v = c; bt = r[0]; bi = r[1]; } } if (v === null) return hit;
  return { t: bt, p: mad(o, d, bt).slice(), n: mul(d, -1).slice(), s: null, body: v.b, ty: bi };
}
export function garage(w) { const L = w.vehs = []; for (const [k, x, z, a, c] of GARAGE) { const v = new Veh(w, k, x, z, a, c); v.id = L.length; L.push(v); } return L; }

GARAGE.push(['jet', 18.0, -21, Math.PI, 0], ['jet', 22.0, -21, Math.PI, 1], ['heli', 30, -9.5, Math.PI, 0], ['scooter', -22.4, 4.4, -Math.PI / 2, 0], ['suv', -22.2, 7.0, -Math.PI / 2, 0], ['pickup', -22.2, 10.2, -Math.PI / 2, 0], ['sport', -22.2, 13.2, -Math.PI / 2, 0], ['suv', -37.0, 30, 0, 1], ['pickup', -37.0, 37, 0, 1], ['sport', -52.5, 121.2, Math.PI / 2, 1], ['car', -57.5, 121.2, Math.PI / 2, 2], ['suv', -62.5, 121.2, Math.PI / 2, 2], ['scooter', -47, 121.2, Math.PI / 2, 1], ['drift', -42.5, 121.2, Math.PI / 2, 0], ['drift', -22.2, -10.9, -Math.PI / 2, 0], ['volt', -67.5, 121.2, Math.PI / 2, 0], ['volt', -37.0, 44, 0, 1]);
