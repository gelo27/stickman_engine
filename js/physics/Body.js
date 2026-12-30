// @ тверде тіло: імпульси, сили, сон
import { Z3, Z4, Z9, set3, set4, add, sub, cross } from '../core/math.js';
import { Shape } from './Shape.js';

export let REC = null; // людина, чия «думка» зараз рахується: її сили на чужі тіла записуються, щоб повторити їх до наступної думки
export const setREC = v => { REC = v; }; // імпорт лише для читання, тож змінюють через цю функцію
export class Body {
  constructor(m, inertia) {
    this.m = m; this.im = m > 0 ? 1 / m : 0;
    this.ii = inertia ? inertia.map(x => 1 / x) : Z3();
    this.p = Z3(); this.q = Z4(); this.v = Z3(); this.w = Z3();
    this.f = Z3(); this.t = Z3(); this.J = Z9();
    this.p0 = Z3(); this.q0 = Z4(); // стан попереднього тіку для інтерполяції
    this.shapes = this.human = this.part = this.gdrag = this.angDamp = this.asleep = this.load = this.touch = this.tipT = this.noStatic = this.glide = this.gTop = this.tag = this.bed = this.bind = this.moving = this.rad = this.col = this.calm = this.grp = this.home = this.scroll = this.drag = this.rope = this.size = this.nohit = this.hz = this.wait = this.go = this.y0 = this.vy = this.noTruck = this.wi = this.ws = this.still = this.sp = this.sq = this.F = this.r = this.mesh = this.post = this.cand = this.cz = this.cs = this.kind = this.fuse = this.byT = this.vp = this.hitT = this.own = this.who = this.by = this.thr = this.bear = this.sf = this.ammo = this.veh = undefined; this.own = this.who = this.by = this.thr = this.bear = null; this.ammo = 0; this.veh = null; this.sf = false; this.shapes = []; this.human = null; this.part = -1; this.gdrag = 0; this.angDamp = 0.15; this.asleep = false;
    this.load = 0; this.imp = 0; this.press = 0; this.touch = 0; this.tipT = 0; // імпульс контакту зі світом і час від останнього торкання
    this.noStatic = false; this.glide = 0; this.gTop = 0; this.tag = '';
  }
  add(type, o) { const s = new Shape(type, this, o); this.shapes.push(s); return s; }
  place(p, q) { if (this.human === null) PLACED++; else this.human.bd = true; set3(this.p, p); if (q) set4(this.q, q); set3(this.p0, this.p); set4(this.q0, this.q); this.updJ(); for (const s of this.shapes) s.update(); }
  updJ() {
    const Q = this.q, x = Q[0], y = Q[1], z = Q[2], w = Q[3], I = this.ii, a = I[0], b = I[1], c = I[2], J = this.J;
    const r0 = 1 - 2 * (y * y + z * z), r1 = 2 * (x * y - w * z), r2 = 2 * (x * z + w * y);
    const r3 = 2 * (x * y + w * z), r4 = 1 - 2 * (x * x + z * z), r5 = 2 * (y * z - w * x);
    const r6 = 2 * (x * z - w * y), r7 = 2 * (y * z + w * x), r8 = 1 - 2 * (x * x + y * y);
    J[0] = r0 * r0 * a + r1 * r1 * b + r2 * r2 * c; J[4] = r3 * r3 * a + r4 * r4 * b + r5 * r5 * c; J[8] = r6 * r6 * a + r7 * r7 * b + r8 * r8 * c;
    J[1] = J[3] = r0 * r3 * a + r1 * r4 * b + r2 * r5 * c; J[2] = J[6] = r0 * r6 * a + r1 * r7 * b + r2 * r8 * c; J[5] = J[7] = r3 * r6 * a + r4 * r7 * b + r5 * r8 * c;
  }
  velAt(p) { return add(this.v, cross(this.w, sub(p, this.p))); }
  wake() { const h = this.human; if (h !== null && h.nap) h.rouse(); this.asleep = false; this.still = 0; }
  impulse(j, at) { // миттєвий імпульс у світовій точці
    if (!this.im) return; if (this.asleep) this.wake();
    const v = this.v, w = this.w, J = this.J;
    v[0] += j[0] * this.im; v[1] += j[1] * this.im; v[2] += j[2] * this.im;
    if (at) { const t = cross(sub(at, this.p), j); w[0] += J[0] * t[0] + J[1] * t[1] + J[2] * t[2]; w[1] += J[3] * t[0] + J[4] * t[1] + J[5] * t[2]; w[2] += J[6] * t[0] + J[7] * t[1] + J[8] * t[2]; }
  }
  force(f, at) {
    if (this.asleep) this.wake(); if (REC && this.human !== REC) REC.recForce(this, f, at);
    const F = this.f; F[0] += f[0]; F[1] += f[1]; F[2] += f[2];
    if (at) { const t = cross(sub(at, this.p), f), T = this.t; T[0] += t[0]; T[1] += t[1]; T[2] += t[2]; }
  }
}
export const applyAng = (b, x, y, z, s) => {
  const J = b.J, w = b.w; x *= s; y *= s; z *= s;
  w[0] += J[0] * x + J[1] * y + J[2] * z; w[1] += J[3] * x + J[4] * y + J[5] * z; w[2] += J[6] * x + J[7] * y + J[8] * z;
};

export let PLACED = 0; // скільки разів щось переставили
