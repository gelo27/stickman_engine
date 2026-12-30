// @ форма тіла: куля, капсула, бокс
import { Z3, Z4, dbl, V, set3, set4, add, qmul, qrot } from '../core/math.js';

// ============================================================================
//  2. ФІЗИКА
//  Солвер на субкроках (TGS-soft, як у Box2D v3): імпульси з теплим стартом,
//  м'які обмеження й неявні мотори, тому навіть жорсткі «м'язи» не вибухають.
// ============================================================================
export const SPH = 0, CAP = 1, BOX = 2;
let shapeId = 1;
export class Shape {
  constructor(type, body, o) {
    this.id = shapeId++; this.type = type; this.body = body;
    this.la = dbl(o.a || Z3()); this.lb = dbl(o.b || Z3()); this.r = o.r || 0;
    this.h = dbl(o.h || Z3()); this.lq = dbl(o.q || Z4());
    this.mu = o.mu ?? 0.7; this.rest = o.rest || 0; this.foot = !!o.foot; this.ghost = false; this.soft = false; this.softHit = false; this.walk = o.walk !== false; this.sf = o.sf || 0;
    this.lev = this.a = this.b = this.q = this.lo = this.hi = this.clav = this.w_ = undefined; this.a = Z3(); this.b = Z3(); this.q = Z4();
    this.lo = Z3(); this.hi = Z3();
    this.update();
  }
  update() { // локальні -> світові координати + AABB
    const B = this.body, a = this.a, lo = this.lo, hi = this.hi;
    set3(a, add(B.p, qrot(B.q, this.la)));
    if (this.type === CAP) {
      const b = set3(this.b, add(B.p, qrot(B.q, this.lb)));
      for (let i = 0; i < 3; i++) { lo[i] = Math.min(a[i], b[i]) - this.r; hi[i] = Math.max(a[i], b[i]) + this.r; }
    } else if (this.type === SPH) {
      for (let i = 0; i < 3; i++) { lo[i] = a[i] - this.r; hi[i] = a[i] + this.r; }
    } else {
      const q = set4(this.q, qmul(B.q, this.lq)), h = this.h;
      const x = qrot(q, V(h[0], 0, 0)), y = qrot(q, V(0, h[1], 0)), z = qrot(q, V(0, 0, h[2]));
      for (let i = 0; i < 3; i++) { const e = Math.abs(x[i]) + Math.abs(y[i]) + Math.abs(z[i]); lo[i] = a[i] - e; hi[i] = a[i] + e; }
    }
  }
}
