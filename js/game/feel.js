// @ тряска камери, вібрація, екземпляр Effects
import { hyp, clamp } from '../core/math.js';
import { Effects } from '../view/Effects.js';
import { phone, scene, cam } from './stage.js';
import { rt } from './sound.js';
import { pl } from './controls.js';
import { gs } from './state.js';

export const fx = new Effects(scene, phone);

// струс камери: пружина для поштовхів (нахил, поворот, крен) і дрож для вибухів; приціл від нього не зсувається
export const calmM = matchMedia('(prefers-reduced-motion:reduce)').matches ? 0.25 : 1, sk = { x: 0, y: 0, z: 0, vx: 0, vy: 0, vz: 0, t: 0, n: 0 }, jolt = (x, y, z, t = 0) => { sk.vx += x * calmM; sk.vy += y * calmM; sk.vz += z * calmM; sk.t = Math.min(1, Math.max(sk.t, t * calmM)); }, shake = dt => { for (let i = 0; i < 3; i++) { const h = dt / 3; for (const k of ['x', 'y', 'z']) { sk['v' + k] += (-260 * sk[k] - 17 * sk['v' + k]) * h; sk[k] += sk['v' + k] * h; } } sk.t *= Math.exp(-dt * 2.3); sk.n += dt; const a = sk.t * sk.t * 0.045, n = sk.n, x = sk.x + a * Math.sin(n * 47) * Math.cos(n * 13), y = sk.y + a * Math.sin(n * 39 + 1) * Math.cos(n * 17), z = sk.z + a * 0.8 * Math.sin(n * 43 + 2); if (Math.abs(x) + Math.abs(y) + Math.abs(z) > 1e-4) { cam.rotateX(x); cam.rotateY(y); cam.rotateZ(z); }
  let rx = 0, ry = 0, rz = 0, px = 0, py = 0, fv = 0; for (let i = QK.length - 1; i >= 0; i--) { const q = QK[i]; q.t += dt; if (q.t < 0) continue; const A = q.a; if (!q.on) { q.on = true; sk.vx += 0.95 * A; sk.vy += 0.45 * A * q.s; sk.vz -= 1.25 * A * (Math.abs(q.s) > 0.2 ? Math.sign(q.s) : q.n > 50 ? 1 : -1); buzz(A > 0.12 ? [Math.round(30 + 110 * Math.min(1, A)), 25, Math.round(60 * Math.min(1, A)), 30, 25] : 12); }
    const u = q.t / q.T; if (u >= 1) { QK.splice(i, 1); continue; } const e = A * (1 - u) * (1 - u), m = q.n + q.t, h = 1 - u; rx += e * (0.026 * Math.sin(m * 53) + h * 0.017 * Math.sin(m * 131 + 1)); ry += e * (0.018 * Math.sin(m * 43 + 2) + h * 0.011 * Math.sin(m * 117)); rz += e * (0.032 * Math.sin(m * 47 + 4) + h * 0.013 * Math.sin(m * 139)); px += e * (0.055 * Math.sin(m * 49 + 1) + h * 0.02 * Math.sin(m * 123)); py += e * (0.065 * Math.sin(m * 59 + 3) + h * 0.022 * Math.sin(m * 127)); fv += A * 8 * Math.exp(-q.t * 9); }
  if (rx || rz || px) { const c = v => clamp(v, -0.075, 0.075); cam.translateX(clamp(px, -0.14, 0.14)); cam.translateY(clamp(py, -0.14, 0.14)); cam.rotateX(c(rx)); cam.rotateY(c(ry)); cam.rotateZ(c(rz)); } pl.fv = Math.min(9, fv); };
export const QK = [], quake = (p, k = 1) => { const x = p[0] - cam.position.x, z = p[2] - cam.position.z, d = hyp(x, p[1] - cam.position.y, z), f = clamp(1.04 - d / 46, 0, 1), a = Math.min(1.2, 1.15 * k * f * f) * calmM * (gs.tool === 'play' ? 1 : 0.6); if (a < 0.015) return; rt.setFromMatrixColumn(cam.matrixWorld, 0); if (QK.length > 5) QK.shift(); QK.push({ a, t: -d / 340, T: 0.6 + 0.85 * Math.min(1, a), s: (x * rt.x + z * rt.z) / (d || 1), n: Math.random() * 100, on: false }); };

export const buzz = n => { if (phone && !gs.mute && navigator.vibrate) try { navigator.vibrate(n); } catch (_) { } };
