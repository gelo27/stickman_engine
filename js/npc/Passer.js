// @ клас Passer: ходить маршрутом
import { Z2, hyp } from '../core/math.js';

export class Passer { constructor(h, path, v = 1.3) { this.h = h; this.path = path; this.i = 0; this.v = v; h.agent = this; } update() { const h = this.h, p = this.path[this.i]; if (h.state !== 'stand') { h.want = Z2(); return; } if (hyp(p[0] - h.com[0], p[1] - h.com[2]) < 0.6) this.i = (this.i + 1) % this.path.length; let dx = p[0] - h.com[0], dz = p[1] - h.com[2], l = hyp(dx, dz) || 1, s = 0; dx /= l; dz /= l; for (const o of h.w.humans) if (o !== h) { const x = o.com[0] - h.com[0], z = o.com[2] - h.com[2], a = x * dx + z * dz, b = x * dz - z * dx; if (a > 0 && a < 1.5 && Math.abs(b) < 0.5) s += (b >= 0 ? -1 : 1) * (1 - a / 1.7) * 0.8; } h.want = [(dx + dz * s) * this.v, (dz - dx * s) * this.v]; } }
