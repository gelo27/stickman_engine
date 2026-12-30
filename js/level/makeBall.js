// @ м'яч
import { set3 } from '../core/math.js';
import { SPH } from '../physics/Shape.js';
import { Body } from '../physics/Body.js';
import { LEVEL } from './config.js';

export function makeBall(w, p, v, r = 0.2, m = 6.5) { const I = 0.4 * m * r * r, b = new Body(m, [I, I, I]); b.tag = 'ball'; b.rad = r; b.r = r; b.size = r * 1.7; b.kind = 0; b.angDamp = 0.5; b.add(SPH, { r, mu: 0.8, rest: 0.45 }); b.place(p); set3(b.v, v); w.addProp(b); LEVEL.balls.push(b); LEVEL.ballN = (LEVEL.ballN || 0) + 1; if (LEVEL.balls.length > 16) { const o = LEVEL.balls.shift(); for (const L of [w.props, w.bodies]) { const i = L.indexOf(o); if (i >= 0) L.splice(i, 1); } o.dead = true; } return b; }
