// @ вода й хвилі
import { hyp, clamp, lerp, smooth, qY } from '../core/math.js';
import { CHEST, HEAD } from '../human/rig.js';
import { LANDX, QUAY, WATER, LEVEL, COL } from './config.js';

export function waterAt(x, z) { if (z < QUAY) return z > WAVE.near[0] ? WATER : WATER + waveY(x, z); for (const p of LEVEL.pools || []) if (x > p.x0 && x < p.x1 && z > p.z0 && z < p.z1) return p.y; return -99; }

// Вода: виштовхування й опір для кожного тіла окремо. Повертає секунди, скільки вже безпорадно у воді (плавець — 0)
export function waterForces(h, dt) {
  let wet = 0, bu = 0; const y0 = waterAt(h.com[0], h.com[2]); if (h.rd !== null && h.rd.v.T.sea && h.rd.v.Y[1] > 0.3 && h.b[CHEST].p[1] > y0 + 0.05) { h.wet = h.wetN = h.buoy = 0; return 0; } /* ноги в бризках не гальмують */ if (y0 < -50 || h.com[1] > y0 + 1.6) { h.wet = h.wetN = h.buoy = 0; return 0; } h.waterY = y0; const sw = h.state === 'swim';
  for (const b of h.b) { const y = waterAt(b.p[0], b.p[2]), d = clamp((y + 0.1 - b.p[1]) / 0.3, 0, 1); if (!d) continue; wet += d; const l = b.m * d * (b.part <= CHEST ? 1.13 : b.part === HEAD ? 1.0 : 0.95); b.f[1] += 9.81 * l; bu += l; b.gdrag = (sw ? 1.5 : 3) * d; b.w[0] *= 1 - d * dt; b.w[2] *= 1 - d * dt; }
  h.buoy = bu / h.mass; h.wetN = wet; h.wet = wet > 2 ? (h.wet || 0) + dt : 0; if (h.wet && !sw && h.state === 'fall') h.sub = h.nm.dead ? 'мертвий' : 'у воді'; if (h.wet && h.nm.fire) h.nm.fire = null; if (!h.wet || h.state === 'climb' || h.state === 'hang' || h.state === 'stand') return h.helpless = 0; return h.helpless = sw ? (h.opt.swimT && h.wet > h.opt.swimT ? h.wet : 0) : (h.helpless || 0) + dt;
}

// ============================================================================
//  ГІДРОЦИКЛ І ВЕРТОЛІТ: те саме тверде тіло, що й решта транспорту, але замість шин — вода й гвинт.
//  Гідроцикл тримають шість точок корпусу: кожна виштовхується рівно настільки, наскільки її накрила хвиля, тож він
//  сам гойдається, ріже хвилю носом і злітає з гребеня. Вертоліт летить туди, куди нахилено гвинт; помічник лише тримає висоту
//  й гасить знесення, коли клавіші відпущено, а удар об стіну чи людину його перемагає.
// ============================================================================
// хвилі: одна формула для фізики й для екрана; біля причалу спокійно, далі від берега — вищі. [кx, кz, амплітуда, швидкість фази]
export const WAVE = { t: 0, t0: 0, W: [[0.10, 0.37, 0.24, 1.94], [-0.42, 0.52, 0.12, 2.56], [0.95, 0.55, 0.055, 3.28]], near: [QUAY - 7, QUAY - 38], far: [-70, -135], more: 0.5 };
export function waveK(z) { return smooth(WAVE.near[0], WAVE.near[1], z) + WAVE.more * smooth(WAVE.far[0], WAVE.far[1], z); }
export function waveY(x, z) { const k = waveK(z); if (k <= 0) return 0; const t = WAVE.t; let y = 0; for (const w of WAVE.W) y += w[2] * Math.sin(x * w[0] + z * w[1] + t * w[3]); return y * k; }

// ---- море, причал, острів, платформа, дахи: куди плисти й куди сідати
export function buildSea(w, { box, top, prop, label, crate }) {
  const deco = (x, y, z, hx, hy, hz, o = {}) => LEVEL.solids.push({ p: [x, y, z], h: [hx, hy, hz], q: qY(o.yaw || 0).slice(), col: COL.gray, ...o });
  // земля за огорожею: сюди лише повітрям
  for (const s of [-1, 1]) box(s * (LANDX + 73), -1.5, 90 + QUAY, 73, 1.5, 90, { ground: true }); box(0, -1.5, 80 + QUAY + 50, LANDX, 1.5, 50, { ground: true });
  // плавучий причал зі сходинками
  { const x = 20; for (let i = 0; i < 4; i++) box(x, -0.21 * (i + 1) - 0.6, QUAY - 0.17 - i * 0.34, 1.3, 0.6, 0.17, { col: i & 1 ? COL.gray : COL.dark }); box(x, -1.40, QUAY - 1.36 - 4, 1.3, 0.35, 4, { col: COL.sand }); for (const s of [-1, 1]) for (const z of [2.0, 5.2, 9.0]) deco(x + s * 1.22, -0.85, QUAY - z, 0.06, 0.45, 0.06, { col: COL.dark }); label('ГІДРОЦИКЛИ', x, QUAY + 2.2, 0.7); }
  const pad = (x, y, z, r = 3.6) => { deco(x, y + 0.012, z, r, 0.012, r, { col: 0x3c464b }); if (y === 0) LEVEL.paved.push([x - r, x + r, z - r, z + r]); const L = 0xf1efe6, t = 0.11; for (const s of [-1, 1]) { deco(x + s * (r - 0.3), y + 0.03, z, t, 0.008, r - 0.3, { col: L }); deco(x, y + 0.03, z + s * (r - 0.3), r - 0.3, 0.008, t, { col: L }); deco(x + s * 0.75, y + 0.03, z, 0.17, 0.008, 1.25, { col: L }); } deco(x, y + 0.03, z, 0.6, 0.008, 0.17, { col: L }); (LEVEL.pads = LEVEL.pads || []).push([x, y, z]); };
  pad(30, 0, -9.5); label('ВЕРТОЛІТ', 30, -4.9, 0.7);
  // будинки за огорожею: дахи різної висоти
  for (const [x, z, h, r, c, m] of [[96, 6, 9, 6, COL.blue, 1], [108, 34, 17, 7, COL.teal, 1], [98, 66, 26, 6, COL.gray, 1], [-98, 10, 13, 7, COL.sand, 1], [-112, 42, 22, 6, COL.rust, 1], [-30, 92, 11, 8, COL.teal, 1], [22, 100, 20, 6, COL.blue, 1], [130, 12, 14, 7, COL.dark, 0], [-134, 14, 9, 8, COL.gray, 0], [60, 104, 8, 9, COL.sand, 0], [-70, 108, 16, 7, COL.dark, 0], [132, 62, 11, 8, COL.rust, 0], [-138, 70, 18, 7, COL.blue, 0]]) { box(x, h / 2, z, r, h / 2, r, { col: c }); if (m) { pad(x, h, z); for (const s of [-1, 1]) { box(x + s * (r - 0.12), h + 0.2, z, 0.12, 0.2, r, { col: COL.gray, walk: false }); box(x, h + 0.2, z + s * (r - 0.12), r - 0.24, 0.2, 0.12, { col: COL.gray, walk: false }); } } }
  // острів: пологі береги, пагорб із майданчиком
  { const X = -48, Z = -88, s = 0.17, L = 9; box(X, -2.4, Z, 11, 2.2, 9, { col: COL.sand, sf: 2 }); for (const [x, z, y, l] of [[0, 1, 0, 11], [0, -1, Math.PI, 11], [1, 0, Math.PI / 2, 9], [-1, 0, -Math.PI / 2, 9]]) { const hz = x ? 11 : 9, c = Math.cos(s), n = Math.sin(s); box(X + x * (hz + L * c - n * 0.6), -0.2 - L * n - c * 0.6, Z + z * (hz + L * c - n * 0.6), l, 0.6, L, { yaw: y, pitch: s, col: COL.sand, sf: 2 }); } box(X + 3, 0.9, Z - 1, 5, 1.3, 5, { col: COL.green, sf: 1 }); for (let i = 0; i < 7; i++) box(X - 2 - 0.32 * i - 0.16, (2.2 - 0.3 * (i + 1) - 0.2) / 2, Z - 1, 0.16, (2.2 - 0.3 * (i + 1) + 0.2) / 2, 1.2, { col: COL.gray }); pad(X + 3, 2.2, Z - 1); }
  // платформа в морі
  { const X = 52, Z = -76, H = 6; box(X, H - 0.3, Z, 7, 0.3, 7, { col: COL.rust }); for (const a of [-1, 1]) for (const c of [-1, 1]) box(X + a * 5.8, (H - 7) / 2, Z + c * 5.8, 0.45, (H + 6) / 2, 0.45, { col: COL.dark, walk: false }); pad(X, H, Z); }
  // трампліни для гідроцикла: передній край під водою
  for (const [x, z, y, h] of [[4, -52, Math.PI, 1.5], [-22, -58, Math.PI * 0.8, 1.1], [30, -108, Math.PI, 2.2]]) { const l = 8, a = Math.atan2(h + 0.7, l), hl = hyp(h + 0.7, l) / 2, T = 0.3, cs = Math.cos(y), sn = Math.sin(y), cy = WATER + (h - 0.7) / 2 - Math.cos(a) * T, k = Math.sin(a) * T; box(x + sn * k, cy, z + cs * k, 2.4, T, hl, { yaw: y, pitch: -a, col: COL.teal, mu: 0.12 }); }
}

export function waterProps(w, dt) { for (let i = w.props.length - 1; i >= 0; i--) { const b = w.props[i]; if (!b.im) continue; const d = clamp((waterAt(b.p[0], b.p[2]) + 0.15 - b.p[1]) / 0.4, 0, 1); if (b.asleep) continue; if (b.veh !== null && b.veh.T.sea) continue; b.gdrag = Math.max(b.drag || 0, 2.5 * d); if (b.veh !== null) { const v = b.veh; v.wetT = d > 0.3 ? v.wetT + dt : Math.max(0, v.wetT - 3 * dt); } if (d) { b.f[1] += b.m * 9.81 * d * (b.veh === null ? 1.25 : b.veh.T.two ? 0.55 : lerp(1.3, 0.62, smooth(2.5, 9, b.veh.wetT))); b.w[0] *= 1 - 2 * dt; b.w[2] *= 1 - 2 * dt; } if (b.veh !== null && b.p[1] < -9 && b.veh.rider === null) { b.veh.reset(); continue; } if (b.p[1] < -20) { b.v.fill(0); b.place([0, 6, 0]); } } }
