// @ чи торкаються двоє (струм)
import { V, lerp } from '../../core/math.js';
import { CAP } from '../../physics/Shape.js';
import { NB } from '../rig.js';
import { Human } from '../Human.js';
import { segGap } from '../../combat/config.js';

Object.assign(Human.prototype, {
  touching(o, gap) { // чи торкаються тіла двох людей; місце дотику або null
    for (let i = 0; i < NB; i++) { const s = this.b[i].shapes[0], a = s.a, b = s.type === CAP ? s.b : a; for (let k = 0; k < 3; k++) { const p = V(lerp(a[0], b[0], k / 2), lerp(a[1], b[1], k / 2), lerp(a[2], b[2], k / 2)); for (let j = 0; j < NB; j++) { const q = o.b[j].shapes[0]; if (segGap(p, q.a, q.type === CAP ? q.b : q.a) < s.r + q.r + gap) return p.slice(); } } } return null;
  },
});
