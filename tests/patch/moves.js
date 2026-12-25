// ============================================================================
//  УДАРИ: ключові пози всього тіла, між ними — суцільна крива; поза удару підтягується до справжньої цілі
// ============================================================================
// Канали пози (для сторони, що б'є; друга сторона — дзеркало): 0 таз (+ — бік удару назад), 1 груди (+ — назад), 2 нахил уперед, 3 нахил убік удару, 4 присід, 5 вага вперед, 6 вага вбік удару,
//   7–9 рука, що б'є: назовні, вгору, вперед від центру грудей; 10–12 друга рука; 13 лікоть (−1 — вниз, +1 — вгору й назовні); 14–16 стопа від стегна (назовні, вгору, вперед); 17–19 куди дивиться бита (назовні, вгору, вперед), окремо в B
// h — номер пози, де рука чи нога торкається цілі; T — тривалість; a…b — коли б'є; c — звідки можна почати наступний удар; d — відстань між людьми; dir — куди летить у мить удару; ft — на скільки проходить крізь ціль
// J — імпульс, F — сила, v — швидкість; dz — скільки запаморочення дає в голову; st — чи хитає жертву
const G_L = [0.10, 0.17, 0.34], G_R = [0.10, 0.15, 0.21]; // захист: передня (ліва) і задня рука
const MV = {
  jab: { T: 0.42, a: 0.15, h: 2, b: 0.46, c: 0.60, d: 0.60, F: 240, v: 9, J: 26, dir: [0, 0.02, 1], ft: 0.05, dz: 0.14, st: 0.08, sp: 0.5, hs: 0.03, lead: 1, K: [
    [0], [0.13, 0.05, 0.08, 0.06, 0.02, 0.09, -0.02, 0, 0.14, 0.12, 0.20, 0.10, 0.17, 0.20, -1],
    [0.33, -0.38, -0.88, 0.27, 0, 0.11, 0.12, 0, -0.02, 0.18, 0.60, 0.08, 0.18, 0.15, -0.3], [0.45, -0.38, -0.86, 0.27, 0, 0.11, 0.12, 0, -0.02, 0.18, 0.60, 0.08, 0.18, 0.16, -0.3], [0.70, -0.14, -0.38, 0.15, 0, 0.09, 0.05, 0, 0.10, 0.15, 0.32, 0.10, 0.16, 0.20, -1], [1]] },
  cross: { T: 0.52, a: 0.20, h: 2, b: 0.50, c: 0.62, d: 0.58, F: 330, v: 11, J: 40, dir: [-0.12, 0, 1], ft: 0.14, dz: 0.30, st: 0.35, sp: 0.7, hs: 0.05, K: [
    [0], [0.16, 0.45, 0.70, 0.03, 0.08, 0.11, -0.05, 0.02, 0.19, 0.09, 0.08, 0.10, 0.18, 0.34, -0.8],
    [0.36, -0.55, -1.08, 0.34, -0.08, 0.11, 0.15, -0.02, -0.04, 0.17, 0.60, 0.13, 0.16, 0.10, 0.1], [0.49, -0.64, -1.22, 0.38, -0.10, 0.12, 0.17, -0.02, -0.12, 0.14, 0.58, 0.14, 0.14, 0.08, 0.1], [0.74, -0.12, -0.12, 0.14, 0, 0.09, 0.05, 0, 0.11, 0.14, 0.27, 0.11, 0.17, 0.28, -0.8], [1]] },
  hook: { T: 0.58, a: 0.24, h: 3, b: 0.56, c: 0.66, d: 0.53, F: 340, v: 11, J: 46, dir: [-0.94, -0.04, 0.32], ft: 0.26, dz: 0.55, st: 0.7, sp: 0.9, hs: 0.06, K: [
    [0], [0.18, 0.55, 0.90, 0.05, 0.14, 0.12, -0.03, 0.03, 0.34, 0.08, 0.02, 0.09, 0.19, 0.24, 0.1], [0.32, 0.02, 0.22, 0.09, 0.05, 0.11, 0.02, 0.01, 0.42, 0.15, 0.24, 0.10, 0.18, 0.18, 0.8],
    [0.42, -0.62, -0.80, 0.20, -0.14, 0.12, 0.10, -0.02, 0.10, 0.19, 0.44, 0.12, 0.17, 0.14, 1], [0.55, -0.88, -1.40, 0.24, -0.24, 0.13, 0.12, -0.04, -0.16, 0.14, 0.34, 0.14, 0.15, 0.12, 0.9], [0.78, -0.30, -0.45, 0.13, -0.04, 0.09, 0.04, 0, 0.04, 0.14, 0.30, 0.11, 0.17, 0.24, -0.5], [1]] },
  upper: { T: 0.60, a: 0.26, h: 2, b: 0.58, c: 0.68, d: 0.52, F: 340, v: 10, J: 44, dir: [-0.10, 0.92, 0.36], ft: 0.22, dz: 0.50, st: 1, sp: 0.9, hs: 0.06, K: [
    [0], [0.23, 0.40, 0.58, 0.30, 0.18, 0.21, -0.02, 0.04, 0.17, -0.20, 0.13, 0.10, 0.17, 0.26, -1], [0.44, -0.55, -0.75, -0.04, -0.06, -0.01, 0.10, -0.02, 0.02, 0.18, 0.42, 0.13, 0.15, 0.14, -1],
    [0.57, -0.62, -0.92, -0.12, -0.10, -0.02, 0.11, -0.02, -0.02, 0.38, 0.36, 0.14, 0.13, 0.12, -1], [0.80, -0.20, -0.28, 0.06, 0, 0.06, 0.04, 0, 0.09, 0.18, 0.30, 0.11, 0.16, 0.22, -1], [1]] },
  slap: { T: 0.52, a: 0.24, h: 3, b: 0.58, c: 0.64, d: 0.54, F: 210, v: 11, J: 17, dir: [-0.96, -0.06, 0.2], ft: 0.34, dz: 0.12, st: 0.2, sp: 0.5, hs: 0.02, K: [
    [0], [0.20, 0.30, 0.62, 0.02, 0.06, 0.06, -0.03, 0.02, 0.50, 0.14, 0.02, 0.12, 0.06, 0.24, 0], [0.33, 0, 0.12, 0.06, 0.02, 0.06, 0.02, 0, 0.52, 0.18, 0.26, 0.13, 0.05, 0.20, 0.2],
    [0.42, -0.35, -0.55, 0.10, -0.06, 0.05, 0.05, 0, 0.12, 0.19, 0.50, 0.15, 0.04, 0.14, 0.2], [0.57, -0.50, -1.05, 0.12, -0.12, 0.05, 0.06, 0, -0.30, 0.12, 0.34, 0.17, 0, 0.10, 0.2], [0.80, -0.18, -0.35, 0.10, 0, 0.06, 0.03, 0, 0.02, 0.10, 0.30, 0.12, 0.10, 0.22, -0.5], [1]] },
  hay: { T: 0.70, a: 0.30, h: 3, b: 0.60, c: 0.76, d: 0.62, F: 420, v: 13, J: 62, dir: [-0.62, -0.18, 0.76], ft: 0.34, dz: 0.80, st: 1, sp: 1.4, hs: 0.08, K: [
    [0], [0.24, 0.75, 1.20, -0.06, 0.18, 0.10, -0.08, 0.04, 0.34, 0.24, -0.16, 0.08, 0.20, 0.40, 0.4], [0.37, 0.05, 0.30, 0.10, 0.06, 0.10, 0.04, 0.02, 0.38, 0.30, 0.22, 0.11, 0.16, 0.24, 0.8],
    [0.46, -0.62, -0.95, 0.30, -0.10, 0.09, 0.14, -0.02, 0.02, 0.18, 0.52, 0.18, 0.08, 0.08, 0.8], [0.60, -0.95, -1.50, 0.44, -0.22, 0.14, 0.17, -0.05, -0.24, -0.04, 0.38, 0.24, 0, 0, 0.6], [0.82, -0.35, -0.55, 0.22, -0.06, 0.11, 0.08, 0, 0.02, 0.08, 0.30, 0.14, 0.12, 0.20, -0.4], [1]] },
  kick: { T: 0.78, a: 0.32, h: 3, b: 0.56, c: 0.72, d: 0.84, F: 560, v: 9, J: 150, leg: 1, dir: [0, 0.05, 1], ft: 0.08, dz: 0.6, st: 1, sp: 1.1, hs: 0.07, K: [
    [0], [0.16, 0.30, 0.18, 0.12, -0.04, 0.08, -0.01, -0.06, 0.16, 0.10, 0.12, 0.12, 0.16, 0.26, -0.6, 0.02, -0.72, -0.16], [0.33, 0.10, -0.10, -0.06, -0.10, 0.05, 0, -0.08, 0.20, 0.04, 0.10, 0.12, 0.18, 0.30, -0.4, 0.03, -0.30, 0.30],
    [0.45, -0.42, 0.22, -0.30, -0.10, 0.02, 0.03, -0.08, 0.32, -0.12, -0.06, 0.12, 0.16, 0.34, -0.2, 0, -0.05, 0.80], [0.56, -0.40, 0.24, -0.28, -0.09, 0.03, 0.04, -0.07, 0.34, -0.14, -0.08, 0.13, 0.14, 0.34, -0.2, 0, -0.06, 0.78], [0.76, -0.12, -0.05, 0.02, -0.03, 0.07, 0.06, -0.02, 0.20, 0.06, 0.16, 0.12, 0.16, 0.28, -0.6, 0.02, -0.55, 0.32], [1]] },
  round: { T: 0.84, a: 0.32, h: 3, b: 0.60, c: 0.78, d: 0.78, F: 520, v: 10, J: 125, leg: 1, dir: [-0.93, 0.05, 0.36], ft: 0.30, dz: 1.2, st: 1, sp: 1.3, hs: 0.07, ax: 0.85, K: [
    [0], [0.17, 0.45, 0.55, 0.10, 0.02, 0.10, -0.01, -0.05, 0.20, 0.10, 0.10, 0.10, 0.18, 0.32, -0.6, 0.04, -0.74, -0.18], [0.33, -0.12, 0.30, 0.02, -0.18, 0.05, 0.01, -0.08, 0.30, 0.02, 0.14, 0.11, 0.19, 0.28, -0.3, 0.38, -0.34, 0.16],
    [0.46, -0.80, -0.25, -0.06, -0.34, 0.02, 0.03, -0.09, 0.40, -0.14, -0.06, 0.10, 0.20, 0.22, 0, 0.05, -0.10, 0.74], [0.60, -1.15, -0.70, 0.02, -0.32, 0.04, 0.04, -0.07, 0.38, -0.12, -0.10, 0.10, 0.18, 0.20, 0, -0.34, -0.26, 0.56], [0.80, -0.45, -0.35, 0.10, -0.08, 0.08, 0.05, -0.02, 0.16, 0.10, 0.18, 0.11, 0.16, 0.24, -0.6, -0.04, -0.66, 0.26], [1]] },
  knee: { T: 0.62, a: 0.26, h: 2, b: 0.56, c: 0.70, d: 0.46, F: 520, v: 6, J: 105, leg: 2, dir: [0, 0.4, 0.9], ft: 0.05, dz: 0.8, st: 1, sp: 0.8, hs: 0.07, K: [
    [0], [0.20, 0.35, 0.20, 0.24, 0, 0.09, -0.02, -0.06, 0.12, 0.20, 0.42, 0.12, 0.20, 0.42, -0.4, 0.02, -0.72, -0.22], [0.42, -0.40, -0.05, -0.02, -0.06, 0.01, 0.06, -0.08, 0.12, -0.06, 0.24, 0.12, -0.06, 0.24, -0.8, -0.02, -0.46, 0.10],
    [0.55, -0.42, -0.08, 0.04, -0.06, 0.01, 0.07, -0.08, 0.13, -0.08, 0.22, 0.13, -0.08, 0.22, -0.8, -0.02, -0.44, 0.10], [0.78, -0.08, -0.10, 0.10, 0, 0.08, 0.04, -0.02, 0.12, 0.12, 0.26, 0.12, 0.14, 0.26, -0.8, 0.02, -0.68, 0.12], [1]] },
  stomp: { T: 0.76, a: 0.38, h: 2, b: 0.60, c: 0.76, d: 0.40, F: 600, v: 7, J: 120, leg: 1, dir: [0, -1, 0.1], ft: 0.04, dz: 0.8, st: 0, sp: 0, hs: 0.07, K: [
    [0], [0.34, 0.05, 0.10, 0.10, -0.08, -0.02, 0.02, -0.08, 0.36, 0.12, 0.14, 0.34, 0.14, 0.16, 0.1, 0.02, -0.34, 0.34], [0.50, -0.10, -0.10, 0.42, 0, 0.12, 0.06, -0.04, 0.30, -0.02, 0.10, 0.30, 0, 0.12, -0.2, 0.02, -0.74, 0.34], [0.62, -0.10, -0.10, 0.44, 0, 0.14, 0.06, -0.03, 0.28, -0.04, 0.10, 0.28, -0.02, 0.12, -0.2, 0.02, -0.74, 0.34], [0.82, 0, -0.05, 0.18, 0, 0.09, 0.02, 0, 0.16, 0.08, 0.20, 0.14, 0.10, 0.22, -0.6, 0.02, -0.72, 0.20], [1]] },
  // бита: завжди справа, обома руками; B — куди дивиться бита в кожній позі
  batH: { T: 0.74, a: 0.30, h: 3, b: 0.60, c: 0.68, d: 0.96, F: 420, v: 9, J: 120, bat: 1, dir: [-0.80, 0.04, 0.60], ft: 0, dz: 0.75, st: 1, sp: 1.6, hs: 0.08, K: [
    [0], [0.24, 0.60, 1.05, 0.04, 0.12, 0.12, -0.06, 0.05, 0.24, 0.10, 0.02], [0.36, 0.05, 0.35, 0.10, 0.04, 0.11, 0.04, 0.02, 0.28, 0.06, 0.24], [0.45, -0.55, -0.60, 0.16, -0.10, 0.11, 0.12, -0.02, 0.04, 0.04, 0.44], [0.58, -0.90, -1.30, 0.18, -0.18, 0.12, 0.14, -0.04, -0.22, 0.10, 0.34], [0.72, -0.72, -1.10, 0.10, -0.08, 0.09, 0.09, -0.02, -0.24, 0.17, 0.18], [1]],
    B: [0, [0.30, 0.62, -0.72], [0.92, 0.14, -0.10], [0.10, 0, 1], [-0.96, 0.10, 0.20], [-0.62, 0.50, -0.60], 0] },
  batB: { T: 0.66, a: 0.24, h: 3, b: 0.58, c: 0.68, d: 0.96, F: 400, v: 8, J: 100, bat: 1, dir: [0.84, 0.06, 0.55], ft: 0, dz: 0.6, st: 1, sp: 1.4, hs: 0.07, K: [
    [0], [0.20, -0.62, -1.15, 0.08, -0.08, 0.11, 0.04, -0.03, -0.24, 0.10, 0.16], [0.32, -0.20, -0.45, 0.10, -0.02, 0.11, 0.08, 0, -0.22, 0.05, 0.28], [0.42, 0.25, 0.25, 0.12, 0.04, 0.11, 0.10, 0.02, -0.02, 0.04, 0.44], [0.57, 0.55, 0.95, 0.08, 0.12, 0.11, 0.08, 0.04, 0.28, 0.10, 0.30], [0.74, 0.40, 0.75, 0.05, 0.08, 0.10, 0.03, 0.03, 0.26, 0.12, 0.16], [1]],
    B: [0, [-0.68, 0.42, -0.60], [-0.95, 0.12, 0.05], [-0.08, 0, 1], [0.94, 0.14, 0.25], [0.45, 0.70, -0.55], 0] },
  batO: { T: 0.80, a: 0.32, h: 3, b: 0.58, c: 0.76, d: 0.92, F: 460, v: 8, J: 130, bat: 1, dir: [-0.06, -0.86, 0.50], ft: 0, dz: 0.85, st: 0.8, sp: 1.0, hs: 0.09, K: [
    [0], [0.25, 0.25, 0.35, -0.16, 0.05, 0.02, -0.05, 0.02, 0.10, 0.42, 0.02], [0.37, 0.05, 0.05, -0.04, 0, 0.03, 0.04, 0, 0.06, 0.46, 0.22], [0.46, -0.15, -0.20, 0.34, -0.03, 0.12, 0.13, 0, 0.03, 0.10, 0.44], [0.60, -0.22, -0.30, 0.50, -0.05, 0.18, 0.14, 0, -0.02, -0.18, 0.36], [0.80, -0.05, -0.10, 0.22, 0, 0.12, 0.06, 0, 0.06, -0.02, 0.28], [1]],
    B: [0, [0.05, 0.45, -0.90], [0.03, 0.96, 0.28], [0, 0, 1], [-0.05, -0.80, 0.60], [0.10, 0.30, 0.90], 0] },
  batR: { T: 0.84, a: 0.36, h: 3, b: 0.62, c: 0.80, d: 1.00, F: 480, v: 11, J: 165, bat: 1, dir: [-0.62, 0.10, 0.78], ft: 0, dz: 1.1, st: 1, sp: 2.0, hs: 0.10, K: [
    [0], [0.28, 0.80, 1.30, -0.02, 0.16, 0.13, -0.09, 0.05, 0.26, 0.14, -0.06], [0.40, 0.10, 0.45, 0.10, 0.06, 0.12, 0.05, 0.02, 0.32, 0.06, 0.22], [0.49, -0.60, -0.65, 0.20, -0.12, 0.12, 0.15, -0.02, 0.04, 0.04, 0.45], [0.62, -1.00, -1.45, 0.22, -0.22, 0.14, 0.17, -0.05, -0.24, 0.12, 0.32], [0.78, -0.70, -1.05, 0.12, -0.08, 0.11, 0.09, -0.02, -0.24, 0.20, 0.16], [1]],
    B: [0, [0.22, 0.52, -0.82], [0.90, 0.06, -0.25], [0.12, 0, 1], [-0.95, 0.16, 0.10], [-0.55, 0.55, -0.62], 0] },
};
const BAT = { grip: 0.095, len: 0.80, sweet: 0.56, r: 0.085, arm: 0.45 }; // відстань між кистями, довжина від правої кисті, місце удару, товщина для влучання, виліт руки
const STR = { dec: 8, lead: 0.08, leg: 0.74, ll: 0.86, rk: 0.28, ko: 70, pl: 1.35, reach: 0.64, kp: 1500, kd: 42 }; // гальмування підходу, відстані ноги, поштовх нокауту, сила гравця, ведення кулака
const FT = { up: 6, dn: 3.5, hy: -0.22, cy: -0.36, pit: 0.10, dip: 0.07, bl: 0.24, hold: 2.4, lagB: 0.055, lagA: 0.035, lagL: 0.04 }; // бойова стійка: лівий бік уперед; lag — на скільки крива випереджає м'язи
// поза захисту для сторони s (1 — ліва): нею починається й закінчується кожен удар
function guardPose(s, out, off, bat) { const l = s > 0, a = l ? G_L : G_R, b = l ? G_R : G_L; out[off] = s * FT.hy; out[off + 1] = s * FT.cy; out[off + 2] = FT.pit; out[off + 3] = 0; out[off + 4] = FT.dip; out[off + 5] = out[off + 6] = 0; for (let k = 0; k < 3; k++) { out[off + 7 + k] = a[k]; out[off + 10 + k] = b[k]; } out[off + 13] = -1; out[off + 14] = 0.02; out[off + 15] = -0.80; out[off + 16] = 0; if (bat) { out[off + 7] = 0.17; out[off + 8] = 0.03; out[off + 9] = 0.18; } out[off + 17] = s > 0 ? -0.16 : 0.16; out[off + 18] = 0.92; out[off + 19] = -0.34; }
const NCH = 20, NP = 18; for (const n in MV) { const M = MV[n]; M.n = M.K.length; for (const s of [1, -1]) { const A = M[s > 0 ? 'L' : 'R'] = new Float64Array(M.n * NCH); M.K.forEach((k, i) => { guardPose(s, A, i * NCH, M.bat); if (k.length > 1) for (let c = 0; c < 17; c++) A[i * NCH + c] = k[c + 1] ?? 0; const b = M.B && M.B[i]; if (b) for (let c = 0; c < 3; c++) A[i * NCH + 17 + c] = b[c]; }); } M.U = Float64Array.from(M.K, k => k[0]); M.hu = M.U[M.h]; }
// крива крізь усі пози без зупинок у жодній; T — ціль у координатах пози удару (канал c0…c0+2), після неї кінцівка проходить крізь ціль за напрямом dir
function sampleMove(M, s, u, out, c0, T, D) {
  const U = M.U, n = M.n, A = s > 0 ? M.L : M.R; let i = 0; while (i < n - 2 && u >= U[i + 1]) i++; const u0 = U[i], du = U[i + 1] - u0, x = clamp((u - u0) / du, 0, 1), x2 = x * x, x3 = x2 * x, h00 = 2 * x3 - 3 * x2 + 1, h10 = x3 - 2 * x2 + x, h01 = 3 * x2 - 2 * x3, h11 = x3 - x2;
  const y = (k, c) => { const v = A[k * NCH + c]; if (D && c > 16 && k === M.h) return D[c - 17]; if (!T || c < c0 || c > c0 + 2) return v; const e = c - c0; return k === M.h ? T[e] : k === M.h + 1 && !M.bat ? T[e] + M.dir[e] * M.ft : v; };
  for (let c = 0; c < NCH; c++) { const p1 = y(i, c), p2 = y(i + 1, c), m1 = i > 0 ? (p2 - y(i - 1, c)) / (U[i + 1] - U[i - 1]) * du : 0, m2 = i < n - 2 ? (y(i + 2, c) - p1) / (U[i + 2] - U[i]) * du : 0; out[c] = h00 * p1 + h10 * m1 + h01 * p2 + h11 * m2; } return out;
}
// поза удару для сторони s → поза тіла «як є»: 0 таз, 1 груди, 2 нахил, 3 крен, 4 присід, 5 вага вперед, 6 вага вліво, 7–9 ліва кисть (вліво, вгору, вперед), 10–12 права, 13–14 лікті
function absPose(S, s, out) { const a = s > 0 ? 7 : 10, b = 17 - a; out[0] = s * S[0]; out[1] = s * S[1]; out[2] = S[2]; out[3] = -s * S[3]; out[4] = S[4]; out[5] = S[5]; out[6] = s * S[6]; out[a] = s * S[7]; out[a + 1] = S[8]; out[a + 2] = S[9]; out[b] = -s * S[10]; out[b + 1] = S[11]; out[b + 2] = S[12]; out[s > 0 ? 13 : 14] = S[13]; out[s > 0 ? 14 : 13] = -1; out[15] = s * S[17]; out[16] = S[18]; out[17] = S[19]; return out; }
const S1_ = new Float64Array(NCH), S2_ = new Float64Array(NCH), PA_ = new Float64Array(NP), PB_ = new Float64Array(NP), GD_ = (() => { guardPose(1, S1_, 0); return absPose(S1_, 1, new Float64Array(NP)); })(), GB_ = (() => { guardPose(-1, S1_, 0, 1); return absPose(S1_, -1, new Float64Array(NP)); })();
const COMBO = [['jab', 'cross', 'hook', 'round'], ['jab', 'jab', 'cross', 'upper'], ['cross', 'hook', 'kick'], ['jab', 'hook', 'cross', 'knee'], ['slap', 'cross', 'upper', 'kick'], ['hook', 'cross', 'round']];
const L3 = Z3(), D3 = Z3();
Object.assign(Human.prototype, {
  punch(i, high = Math.random() < 0.6) { if (i == null) i = this.lastArm === 0 ? 1 : 0; return this.strike(i ? 'cross' : 'jab', i, high); },
  // кого бити: гравець — туди, куди веде стік, інакше куди дивиться камера; інші — найближчого в той бік, куди йдуть чи дивляться
  mark(R) {
    if (this.foe) return this.foe; const w = this.want, l0 = hyp(w[0], w[1]), ey = this.eye, fx = l0 > 0.3 ? w[0] / l0 : ey ? ey[0] : this.fwd[0], fz = l0 > 0.3 ? w[1] / l0 : ey ? ey[1] : this.fwd[2]; let best = null, bs = 9;
    for (const h of this.w.humans) { if (h === this || h.off || h.lugBy) continue; const x = h.com[0] - this.com[0], z = h.com[2] - this.com[2], l = hyp(x, z) || 1, c = ey ? Math.max((x * fx + z * fz) / l, (x * this.fwd[0] + z * this.fwd[2]) / l - 0.25) : (x * fx + z * fz) / l; if (l > R || Math.abs(h.gy - this.gy) > 1.1 || (c < 0.1 && l > 0.9)) continue; const s = l - 0.7 * c + (h.state === 'stand' ? 0 : 0.5) + (h.ko > 0 ? 0.5 : 0); if (s < bs) { bs = s; best = h; } }
    return best;
  },
  strike(kind, i, high = true) {
    const q0 = this.pu, F = this.feet; if ((q0 && q0.t < q0.T * MV[q0.kind].c) || this.state !== 'stand' || (!q0 && this.punchCd > 0) || this.calm < 0.45 || this.holding || this.jumpT > 0 || this.airT > 0.05) return false; // серія: наступний удар виростає з проведення попереднього
    const foe = this.mark(kind === 'jab' && !this.eye ? 1.5 : 2.3); if (MV[kind].bat) { if (foe && foe.b[HEAD].p[1] - this.gy < 0.9) kind = 'batO'; } else if (foe && foe.b[HEAD].p[1] - this.gy < 0.75 && MV[kind].leg !== 1) { if (this.foe) return false; kind = 'stomp'; } else if (foe && kind === 'round' && foe.state !== 'stand') kind = 'kick'; // лежачого — ногою
    const M = MV[kind], last = q0 ? q0.i : -1; if (M.leg) i = F[0].swing ? 0 : F[1].swing ? 1 : (F[0].plant[0] - F[1].plant[0]) * this.fwd[0] + (F[0].plant[2] - F[1].plant[2]) * this.fwd[2] < 0.03 ? 0 : 1;
    else { if (M.lead) i = 0; else if (kind === 'cross' || M.bat) i = 1; else if (i == null) i = last >= 0 && !q0.leg ? 1 - last : 1; if (this.armOff[i] > 0.2) i = 1 - i; if (this.armOff[i] > 0.2) return false; this.lastArm = i; }
    const q = this.pu = { i, s: i ? -1 : 1, t: 0, T: M.T, foe, high, hit: false, sw: false, pk: 0, kind, leg: M.leg | 0, wait: 0, back: false, go: false, low: false, p0: null, el: 0, tb: q0 ? 0.12 : 0.09, b0: this.fp ? Float64Array.from(this.fp) : null, hs: 0, tp: null, at: null, v: Z3(), k: -1, D: 0, near: 0, cv: 0, px: 0, pz: 0, prop: null, hl: null, wall: false };
    if (foe) { const x = foe.com[0] - this.com[0], z = foe.com[2] - this.com[2], l = hyp(x, z) || 1; q.back = (x * foe.fwd[0] + z * foe.fwd[2]) / l > 0.35 && foe.state === 'stand'; }
    else if (M.leg === 1 || M.bat) { let bd = M.bat ? 1.7 : 1.25; for (const b of this.w.props) if (b.im && b.m < 60 && b.kind !== 9) { const x = b.p[0] - this.com[0], z = b.p[2] - this.com[2], l = hyp(x, z); if (l < bd && b.p[1] - this.gy < 1.1 && (x * this.fwd[0] + z * this.fwd[2]) > 0.5 * l) { bd = l; q.prop = b; } } }
    return true;
  },
  // куди цілить нога чи коліно: лежачому — в найближчу частину тулуба, зігнутому — в голову, стоячому — в живіт, у бік або під зад
  kickAt(q) {
    const t = q.foe, low = t.state !== 'stand' && t.state !== 'kneel', P = this.b[PELVIS].p, hy = t.b[HEAD].p[1] - this.gy, K = q.kind; let k = low ? (q.go && q.k > 0 ? q.k : -1) : K === 'round' ? hy < 1.42 ? HEAD : CHEST : K === 'knee' ? hy < 1.25 ? HEAD : ABD : q.back ? PELVIS : ABD;
    if (k < 0) { let bd = 9; for (const j of [CHEST, ABD, PELVIS, THIGH, THIGH + 2]) { const d = hyp(t.b[j].p[0] - P[0], t.b[j].p[2] - P[2]) + (j >= THIGH ? 0.1 : 0); if (d < bd) { bd = d; k = j; } } }
    q.k = k; q.low = low; return V(t.b[k].p[0], t.b[k].p[1] + (low ? 0.03 : k === PELVIS ? -0.04 : k === CHEST ? -0.10 : 0.02), t.b[k].p[2]);
  },
  // куди цілить кулак: веде голову чи живіт, а після влучання точка застигає — рука проходить крізь неї
  fistAt(q) {
    const f = q.foe, M = MV[q.kind], u = q.t / q.T; if (q.tp && (q.hit || u > M.hu)) return q.tp; if (M.bat && f.state !== 'stand' && f.state !== 'kneel') { const p = this.kickAt(q).slice(); return q.tp = p; } const b = f.b[q.high ? HEAD : M.bat ? CHEST : ABD], k = Math.min(0.12, Math.max(0, M.hu - u) * q.T), s = q.s, o = M.leg ? 0 : -0.04, d = M.dir;
    return q.tp = V(b.p[0] + b.v[0] * k + (this.left[0] * s * d[0] + this.fwd[0] * d[2]) * o, b.p[1] + b.v[1] * k + (q.high ? 0 : 0.10), b.p[2] + b.v[2] * k + (this.left[2] * s * d[0] + this.fwd[2] * d[2]) * o).slice();
  },
  // бойова стійка й удар: одна поза всього тіла, що плавно переходить з удару в удар і назад у захист; повертає, куди розвернутись
  fight(dt, X, st, ok) {
    let q = this.pu, yaw = null; if (q && (!st || !ok)) q = this.pu = null; this.fgT = Math.max(0, (this.fgT || 0) - dt); const sp = hyp(this.vel[0], this.vel[2]), rdy = st && ok && (this.guard || this.fgT > 0) && !this.holding && !this.carry && !this.gun && !this.lob && !(this.rt < 0.75), g = q ? 1 : rdy ? 1 - smooth(2, 3.2, sp) : 0;
    this.fgt = (this.fgt || 0) + clamp(g - (this.fgt || 0), -FT.dn * dt, (q ? 14 : FT.up) * dt); this.wf = this.wl = 0; if (this.fgt <= 0.001 && !q) { this.fp = null; return null; } const GD = this.vis > 0 && ARMS[this.vis].mode === 'bat' ? GB_ : GD_, P = this.fp || (this.fp = Float64Array.from(GD));
    if (q) yaw = this.strikeBody(dt, X, P); else { const a = damp(7, dt), t = this.t, b = Math.sin(t * 5.2), c = Math.sin(t * 2.6 + this.noise); for (let k = 0; k < NP; k++) P[k] += (GD[k] + (k === 4 ? 0.012 * b : k === 6 ? 0.018 * c : k === 1 ? 0.05 * c : k === 8 || k === 11 ? 0.010 * Math.sin(t * 5.2 + k) : k === 9 ? 0.015 * c : 0) - P[k]) * a; // погойдується
      if (this.eye && this.fgT > 0 && hyp(this.want[0], this.want[1]) < 0.1) { const f = this.mark(2.4); if (f && f.state === 'stand') yaw = Math.atan2(f.com[0] - this.com[0], f.com[2] - this.com[2]); } }
    const w = this.fgt * smooth(0.15, 0.5, this.calm); X.hp = P[0] * w; X.tw += P[1] * w; X.pit += P[2] * w; X.roll += P[3] * w; X.dip += P[4] * w; this.wf = P[5] * w; this.wl = P[6] * w; return yaw;
  },
  strikeBody(dt, X, P) {
    const q = this.pu, M = MV[q.kind], f = q.foe, s = q.s, leg = M.leg === 1, C = this.b[CHEST].p; let u = q.t / q.T, yaw = null;
    if (f) { const p = M.leg ? this.kickAt(q) : this.fistAt(q), x = p[0] - this.com[0], z = p[2] - this.com[2], l = hyp(x, z) || 1, dh = p[1] - this.gy - 0.86, e = l - (leg && q.kind !== 'stomp' ? Math.sqrt(Math.max(0.06, (q.low ? STR.ll : STR.leg) ** 2 - dh * dh)) : M.d); if (l > 0.15) yaw = Math.atan2(x, z);
      if (u < M.hu) { const v = e > 0 ? Math.min(3.8, Math.sqrt(STR.dec * e)) : Math.max(-1.4, e * 7), k = leg && u > 0.12 ? 0 : 1; this.want = Math.abs(e) > 0.05 && k ? [x / l * v + f.vel[0], z / l * v + f.vel[2]] : [f.vel[0] * 0.7 * k, f.vel[2] * 0.7 * k]; q.px = p[0] + f.vel[0] * 0.3; q.pz = p[2] + f.vel[2] * 0.3; q.D = l - e; q.near = e; q.cv = (x * (this.vel[0] - f.vel[0]) + z * (this.vel[2] - f.vel[2])) / l; }
      if (M.bat) { const dy = C[1] - 0.30 - p[1]; if (dy > 0) { X.pit += Math.min(0.62, dy * 0.85); X.dip += clamp(dy * 0.45, 0, 0.30); } } else if (!M.leg) { const dy = C[1] + 0.02 - p[1]; if (dy > 0.05) { X.pit += Math.min(0.75, (dy - 0.05) * 1.1); X.dip += clamp(dy - 0.2, 0, 0.32); } } // ціль нижча — нахилитись до неї
    } else if (q.prop) { // річ під ногою: підступити так, щоб нога її діставала, хоч де вона лежить
      const b = q.prop, x = b.p[0] - this.com[0], z = b.p[2] - this.com[2], l = hyp(x, z) || 1, dh = b.p[1] - this.gy - 0.86, vx = clamp(b.v[0], -3, 3), vz = clamp(b.v[2], -3, 3), e = l - (M.bat ? M.d - 0.04 : Math.sqrt(Math.max(0.06, STR.ll ** 2 - dh * dh))) - (b.size || 0.3) * 0.4; if (M.bat && C[1] - 0.30 > b.p[1]) { const dy = C[1] - 0.30 - b.p[1]; X.pit += Math.min(0.62, dy * 0.85); X.dip += clamp(dy * 0.45, 0, 0.30); } q.low = b.p[1] - this.gy < 0.45; if (l > 0.25) yaw = Math.atan2(x, z);
      if (u < M.b) { const v = e > 0 ? Math.min(3, Math.sqrt(STR.dec * e)) : Math.max(-1, e * 5), k = u > 0.12 ? 0 : 1; this.want = Math.abs(e) > 0.05 && k ? [x / l * v + vx, z / l * v + vz] : [vx * 0.5 * k, vz * 0.5 * k]; q.px = b.p[0] + vx * 0.25; q.pz = b.p[2] + vz * 0.25; q.D = l - e; q.near = e; q.cv = (x * (this.vel[0] - vx) + z * (this.vel[2] - vz)) / l; }
    } else if (u < M.b) { q.near = 0; if (this.eye) yaw = Math.atan2(this.eye[0], this.eye[1]); this.want = [this.want[0] * 0.5, this.want[1] * 0.5]; }
    if (f && !M.leg && !M.bat && !q.hit && u < M.a && f.state !== 'stand' && f.b[HEAD].p[1] - this.gy < 1.0) { this.pu = null; this.punchCd = 0.05; if (this.player) this.fgT = FT.hold; return yaw; } // ціль уже падає — рукою не доганяти
    if (!this.strikeTick(dt)) return yaw; u = q.t / q.T; const lim = q.go ? 1 : M.leg ? M.U[1] : M.a, uB = Math.min(lim, u + FT.lagB / q.T), uA = Math.min(lim, u + FT.lagA / q.T); let T = null, D = null;
    if (M.bat && (f || q.prop)) { const t = f ? this.fistAt(q) : q.prop.p, S = add(C, V(0, 0.02, 0)).slice(), d = sub(t, S).slice(), l = len(d) || 1, r = clamp(l - BAT.sweet, 0.26, BAT.arm), h = mad(S, d, r / l).slice(), e = norm(sub(t, h)).slice(), x = h[0] - C[0], z = h[2] - C[2]; T = L3; D = D3; T[0] = s * (x * this.left[0] + z * this.left[2]) + 0.05; T[1] = h[1] - C[1]; T[2] = x * this.fwd[0] + z * this.fwd[2]; D[0] = s * (e[0] * this.left[0] + e[2] * this.left[2]); D[1] = e[1]; D[2] = e[0] * this.fwd[0] + e[2] * this.fwd[2]; }
    else if (!M.leg && f) { const S = add(C, qrot(this.b[CHEST].q, V(s * SHO_X, SHO_Y - 1.33, 0))).slice(), d = sub(this.fistAt(q), S), l = len(d), e = add(S, mul(d, Math.min(1, STR.reach / Math.max(l, 0.01)))), x = e[0] - C[0], y = e[1] - C[1], z = e[2] - C[2]; T = L3; T[0] = s * (x * this.left[0] + z * this.left[2]); T[1] = y; T[2] = x * this.fwd[0] + z * this.fwd[2]; }
    absPose(sampleMove(M, s, uB, S1_), s, PA_); absPose(sampleMove(M, s, uA, S1_, 7, T, D), s, PB_); if (!M.leg) { sampleMove(M, s, Math.min(1, uA + 0.01), S2_, 7, T, D); const k = q.go ? 100 / q.T : 0; q.v[0] = (S2_[7] - S1_[7]) * s * k; q.v[1] = (S2_[8] - S1_[8]) * k; q.v[2] = (S2_[9] - S1_[9]) * k; }
    const w = q.b0 ? smooth(0, q.tb, q.el) : 1; for (let k = 0; k < NP; k++) { const v = k < 7 ? PA_[k] : PB_[k]; P[k] = w < 1 ? lerp(q.b0[k], v, w) : v; }
    if (leg) { const e = smooth(0.1, M.a, u) * (1 - smooth(M.b + 0.05, 0.95, u)); X.pit -= 0.30 * clamp((this.kickY || 0) - 0.75, 0, 0.7) * e; } return yaw; // що вища ціль, то далі корпус відхиляється від неї
  },
  // чи можна починати власне удар: ціль на відстані, для ноги — вага вже на опорній
  strikeTick(dt) {
    const q = this.pu, M = MV[q.kind], u = q.t / q.T, hold = M.leg ? 0.1 : M.a * 0.8; q.el += dt; if (!q.foe && !q.prop && u < M.a * 0.7 && this.eye) { q.foe = this.mark(2.3); if (q.foe && q.foe.b[HEAD].p[1] - this.gy < 0.75 && !M.leg && !M.bat) q.foe = null; } /* ціль, що з'явилась під час замаху */
    if (!q.go && u >= hold) { q.wait += dt; const e = q.near - Math.max(0, q.cv) * STR.lead, F = this.feet, late = q.wait > 0.8, rk = STR.rk + (!q.low && q.near - Math.max(0, q.cv) * 0.15 < 0.06 ? q.wait * 1.5 : 0), reach = o => q.D ? hyp(q.px - o.plant[0], q.pz - o.plant[2]) - q.D : 0; // нозі важливо, де стоїть опорна; ціль уже на відстані ноги — ідеальної постави довго не чекає
      if (!M.leg) q.go = e < 0.09 || late;
      else { for (const f of F) { const o = F[1 - f.i]; if (f.swing && f.t < 0.55 && o.on && !o.swing && (reach(o) < rk || late)) { q.i = f.i; q.go = true; } } // б'є та нога, що вже в кроці
        if (!q.go) { const o = F[1 - q.i]; q.go = o.on && !o.swing && !F[q.i].swing && (reach(o) < rk || late) && hyp(this.com[0] - o.plant[0], this.com[2] - o.plant[2]) < 0.16 + 0.4 * q.wait; } if (q.go) q.s = q.i ? -1 : 1; }
      if (q.wait > 1.4) { this.pu = null; this.punchCd = 0.1; return false; } if (!q.go) return true; }
    q.t += dt * (q.hs > 0 ? 0.28 : 1); q.hs -= dt; if (!q.sw && q.t >= q.T * M.a) { q.sw = true; this.onSwing && this.onSwing(q.kind); } if (q.t >= q.T || this.state !== 'stand') { this.pu = null; this.punchCd = 0.06; if (this.player) this.fgT = FT.hold; return false; } return true;
  },
  // найближча частина тіла цілі, якої торкнулась рука чи нога
  touches(f, p, r, L) { for (const k of L) { const b = f.b[k], a = b.shapes[0], c = a.type === CAP ? mix3(a.a, a.b, clamp(dot(sub(p, a.a), sub(a.b, a.a)) / Math.max(1e-6, dot(sub(a.b, a.a), sub(a.b, a.a))), 0, 1)) : a.a; if (len(sub(p, c)) < a.r + r) return k; } return -1; },
  fightArms(dt, used, C) {
    if (this.vis > 0 && ARMS[this.vis].mode === 'bat') return this.batArms(dt, used, C);
    const P = this.fp, w = this.fgt * smooth(0.2, 0.5, this.calm); if (!P || w < 0.02) return; const fw = this.fwd, lf = this.left;
    for (let i = 0; i < 2; i++) {
      const q = this.pu, hit = q && !q.leg && q.i === i; if (used[i] || this.hold[i] || this.armOff[i] > 0.5) { if (hit) this.pu = null; continue; }
      const s = i ? -1 : 1, a = i ? 10 : 7, e = P[13 + i], p = V(C.p[0] + lf[0] * P[a] + fw[0] * P[a + 2], C.p[1] + P[a + 1], C.p[2] + lf[2] * P[a] + fw[2] * P[a + 2]).slice(), k = s * (e > 0 ? 0.5 + 0.5 * e : 0.35);
      this.armTo(i, p, w, hit ? 3 : q ? 1.8 : 1.1, norm(V(lf[0] * k - fw[0] * 0.3, e > 0 ? e * 0.5 : e, lf[2] * k - fw[2] * 0.3)).slice()); used[i] = 1; if (hit && q.go) this.fistHit(q, i, p, C);
    }
  },
  fistHit(q, i, p, C) {
    const M = MV[q.kind], u = q.t / q.T, s = q.s, f = q.foe, fw = this.fwd, lf = this.left, H = this.b[FARM + i * 2], hp = this.hand(i).slice(), v = H.velAt(hp).slice(), x = q.v; q.pk = Math.max(q.pk, hyp(v[0] - this.vel[0], v[1], v[2] - this.vel[2]));
    if (u > M.a * 0.5 && u < M.U[M.h + 1] + 0.05) { const g = V((p[0] - hp[0]) * STR.kp + (lf[0] * x[0] + fw[0] * x[2] + C.v[0] - v[0]) * STR.kd, (p[1] - hp[1]) * STR.kp + (x[1] - v[1]) * STR.kd, (p[2] - hp[2]) * STR.kp + (lf[2] * x[0] + fw[2] * x[2] + C.v[2] - v[2]) * STR.kd), l = len(g), m = M.F * lerp(0.4, 1, this.calm); this.inner(H, hp, C, (l > m ? mul(g, m / l) : g).slice()); }
    if (!f || q.hit || u < M.a || u > M.U[M.h + 1] + 0.05) return; const k = this.touches(f, hp, 0.075, q.high ? [HEAD, UARM, UARM + 2, CHEST] : [ABD, CHEST, PELVIS, UARM, UARM + 2, HEAD]); if (k < 0) return; q.hit = true; q.hs = M.hs;
    const d = M.dir, n = norm(add(V(lf[0] * s * d[0] + fw[0] * d[2], d[1], lf[2] * s * d[0] + fw[2] * d[2]), mul(v, 0.5 / Math.max(1, len(v))))).slice(), J = M.J * clamp(q.pk / M.v, 0.6, 1.3) * this.oomph(q); this.blow(f, k, hp, n, J, q); H.impulse(mul(n, -J * 0.2), hp); C.impulse(mul(n, -J * 0.2));
  },
  oomph(q) { return Math.min(1.3, TUNE.muscle) * (this.eye ? STR.pl : 1) * (0.6 + 0.4 * this.calm) * (1 + 0.10 * clamp(q.cv, 0, 5)); }, // з розбігу — сильніше
  // нога: коліно вгору, випрямити крізь ціль, забрати назад; решту кроку доробить звичайна хода
  strikeLeg(f, dt) {
    const q = this.pu, M = MV[q.kind], s = f.s, fw = this.fwd, lf = this.left, u = q.t / q.T, P = this.b[PELVIS], hip = add(P.p, qrot(P.q, V(s * HIP_X, HIP_Y - 0.97, 0))).slice(), t = q.foe, kn = M.leg === 2; f.swing = true; f.t = 0.5; f.rate = 1; f.need = 9; f.yaw = this.yaw; set3(f.to, this.feet[1 - f.i].plant); f.b.noStatic = u > 0.2 && !(q.kind === 'stomp');
    if (t) { if (!q.at || !(q.hit || u > M.hu)) q.at = mad(this.kickAt(q), t.vel, 0.05).slice(); } else if (q.prop) q.at = mad(q.prop.p, q.prop.v, 0.04).slice(); const at = q.at; this.kickY = at ? clamp(at[1] - this.gy, 0.1, 1.5) : 0.9; let T = null;
    if (at && !kn) { const d = sub(at, hip), l = len(d) || 1, k = Math.min(1, LEG * 0.985 / l); T = L3; T[0] = s * (d[0] * lf[0] + d[2] * lf[2]) * k; T[1] = d[1] * k; T[2] = (d[0] * fw[0] + d[2] * fw[2]) * k; }
    if (!q.p0) q.p0 = V(f.pos[0], f.pos[1] + TIP, f.pos[2]).slice(); const uL = Math.min(1, u + FT.lagL / q.T); sampleMove(M, s, uL, S1_, 14, T); sampleMove(M, s, Math.min(1, uL + 0.01), S2_, 14, T); const o = S1_, w = smooth(0, M.U[1], u), g = V(hip[0] + lf[0] * s * o[14] + fw[0] * o[16], hip[1] + o[15], hip[2] + lf[2] * s * o[14] + fw[2] * o[16]), p = (w < 1 ? mix3(q.p0, g, w) : g).slice(); if (p[1] < this.gy + TIP) p[1] = this.gy + TIP; set3(f.pos, V(p[0], p[1] - TIP, p[2]));
    const B = kn ? this.b[THIGH + f.i * 2] : f.b, tp = this.tip(B, kn ? KNEE_Y : TIP).slice(), v = B.velAt(tp).slice(), z = 100 / q.T, last = M.U[M.h + 1] + 0.06; q.pk = Math.max(q.pk, hyp(v[0] - this.vel[0], v[1], v[2] - this.vel[2]));
    if (u > M.a * 0.6 && u < last) { let g; if (kn) { g = at && u > M.U[1] + 0.04 && !q.hit ? mul(norm(sub(at, tp)), M.F * 0.7) : null; } else g = V((p[0] - tp[0]) * STR.kp + ((lf[0] * s * (S2_[14] - o[14]) + fw[0] * (S2_[16] - o[16])) * z + this.vel[0] - v[0]) * STR.kd, (p[1] - tp[1]) * STR.kp + ((S2_[15] - o[15]) * z - v[1]) * STR.kd, (p[2] - tp[2]) * STR.kp + ((lf[2] * s * (S2_[14] - o[14]) + fw[2] * (S2_[16] - o[16])) * z + this.vel[2] - v[2]) * STR.kd); if (g) { const l = len(g), m = M.F * lerp(0.4, 1, this.calm); this.inner(B, tp, P, (l > m ? mul(g, m / l) : g).slice()); } }
    if (q.hit || u <= M.a || u > last) return; const d = M.dir, up = q.back && q.kind === 'kick', n = norm(V(lf[0] * s * d[0] + fw[0] * d[2], up ? 0.42 : q.kind === 'stomp' ? -1 : clamp(d[1] + (at ? (at[1] - hip[1]) * 0.4 : 0), -0.3, 0.5), lf[2] * s * d[0] + fw[2] * d[2])).slice();
    if (!t) { const b = q.prop; if (b && len(sub(b.p, tp)) < (b.rad || b.size || 0.3) + 0.12) { q.hit = true; q.hs = 0.03; b.impulse(add(mul(fw, Math.min(80, b.m * 8)), V(0, Math.min(28, b.m * 2.5), 0)), tp); this.onHit && this.onHit(tp, 60, 'prop'); } return; }
    const L = q.low ? [ABD, PELVIS, CHEST, THIGH, THIGH + 2, UARM, UARM + 2, FARM, FARM + 2, HEAD] : q.k === HEAD ? [HEAD, CHEST, UARM, UARM + 2, ABD] : u < M.b - 0.03 ? [PELVIS, ABD, CHEST] : [PELVIS, ABD, CHEST, THIGH, THIGH + 2, UARM, UARM + 2, FARM, FARM + 2]; let k = this.touches(t, tp, 0.10, L), hp = tp; if (k < 0 && q.kind === 'round') { hp = mix3(tp, this.tip(f.b, KNEE_Y), 0.35).slice(); k = this.touches(t, hp, 0.09, L); } if (k < 0) return; // дугою б'є й гомілка
    q.hit = true; q.hs = M.hs; this.blow(t, k, hp, n, M.J * clamp(q.pk / M.v, 0.6, 1.25) * this.oomph(q), q);
  },
  // удар дістав: поштовх, запаморочення, а реакція тіла випливає з того, куди й звідки прилетіло
  blow(f, k, p, n, J, q) {
    const kind = q.kind, M = MV[kind], sim = this.w.sim; if (f.kin && sim) sim.free(f); const hd = k === HEAD, st = f.state === 'stand', leg = M.leg, slap = kind === 'slap', g = clamp(J / (leg ? 130 : 46), 0.35, 1.5), blk = k >= UARM && k < THIGH ? 0.55 : 1; if (!st && leg) J *= 0.7; J *= blk;
    const ko = hd && f.daze(M.dz * clamp(J / M.J, 0.7, 1.4) * (q.back && !leg ? 2.4 : 1));
    if (hd) { f.b[HEAD].impulse(mul(n, leg ? Math.min(26, J * 0.2) : J * 0.42), p); f.b[CHEST].impulse(mul(n, leg ? J * 0.35 : J * (slap ? 0.17 : 0.34))); }
    else if (leg) for (const [b, w] of k === PELVIS ? [[PELVIS, 0.6], [ABD, 0.2], [CHEST, 0.2]] : [[k, 0.35], [PELVIS, 0.25], [ABD, 0.15], [CHEST, 0.25]]) f.b[b].impulse(mul(n, J * w), b === k ? p : undefined); else { f.b[k].impulse(mul(n, J), p); f.b[PELVIS].impulse(mul(n, J * 0.35)); }
    this.onHit && this.onHit(p, J, kind, f, k, n, ko); f.onShoved && f.onShoved(this); if (f.pu && !f.pu.hit && M.J >= 40 && !(f.player && M.J < 60)) f.pu = null; // сильний удар збиває зустрічний
    if (ko) { const o = clamp(J / M.J, 0.7, 1.5) * STR.ko; f.b[HEAD].impulse(mul(n, leg ? 12 : J * 0.5)); for (const [b, w] of [[CHEST, 0.6], [ABD, 0.2], [PELVIS, 0.2]]) f.b[b].impulse(V(n[0] * o * w, (0.25 + 0.55 * Math.max(0, n[1])) * o * w, n[2] * o * w)); return; } // останній удар кладе: тіло летить туди, куди його вдарили
    f.calm = Math.max(0, f.calm - (leg ? (q.back ? 0.12 : 0.24) * (1 - 0.5 * (f.ez || 0)) : ((hd ? 0.16 : 0.10) * g + 0.05 * Math.random()) * (slap ? 0.4 : 1)) * blk); f.pain = Math.min(1.2, f.pain + 0.11 * g); f.react = Math.max(f.react || 0, 0.06);
    const a = dot(n, f.fwd), b = dot(n, f.left), up = n[1], sd = dot(sub(p, f.b[CHEST].p), f.left); // a — штовхає вперед, b — вліво, sd — з якого боку прийшлось
    if (hd) f.rx = { zone: 'голова', t: 0, d: 0.42 + 0.22 * g, tw: (b * 0.55 - a * sd * 1.5) * g, pit: (a * 0.32 - up * 0.30) * g, roll: -b * 0.26 * g, dip: 0.05 * g * (1 - up), neck: [(a * 0.8 - up * 0.9 + 0.1) * g, -b * 0.8 * g, b * 0.95 * g], both: false, n: 0 };
    else { const gut = a < 0.2 && k !== CHEST && blk === 1; f.rx = { zone: k === PELVIS ? 'таз' : gut ? 'живіт' : 'груди', t: 0, d: (gut ? 0.7 : 0.45) + (leg ? 0.4 : 0.1) * g, tw: (b * 0.45 - a * sd * 2) * g, pit: gut ? 0.5 * g : k === PELVIS ? -0.3 * a : a * 0.3 * g, roll: -b * 0.22 * g, dip: gut ? 0.09 * g : 0, neck: [gut ? 0.25 : a * 0.3, -b * 0.3], both: gut, n: 0 }; }
    if (hd) { f.wound = { b: f.b[HEAD], l: [b > 0.3 ? -0.10 : b < -0.3 ? 0.10 : 0, -0.03, Math.abs(b) > 0.3 ? 0.05 : 0.10], part: k, both: false }; f.woundT = Math.max(f.woundT, slap ? 1.6 : 0.6 + 0.4 * g); } else if (k === PELVIS && a > 0.2) { f.wound = { b: f.b[PELVIS], l: [0, -0.02, -0.12], part: PELVIS, both: true }; f.woundT = 1.8; } else if (k < UARM) { f.wound = { b: f.b[k], l: [0, 0, 0.09], part: k, both: f.rx.both }; f.woundT = Math.max(f.woundT, leg ? 1.3 : 0.7); }
    if (st && Math.random() < M.st * blk) f.nm.stagger({ ...f.nm.cfg.staggerFall, dir: norm(V(n[0], 0, n[2])).slice(), speed: (q.back && leg ? 1.5 : M.sp) * (0.85 + 0.4 * Math.random()) });
  },
  // удари в голову накопичують запаморочення; пройшло межу — людина вимикається
  daze(a) { this.dz = (this.dz || 0) + a * (1 - 0.4 * (this.ez || 0)); if (this.dz >= 1) { this.blackout(this.player ? 3 : 14 + 6 * Math.random()); return true; } return false; },
  blackout(T) { this.dz = 0; this.ko = Math.max(this.ko || 0, T); this.stun = Math.max(this.stun, 0.5); this.pu = null; this.release(); this.rx = null; this.woundT = 0; this.knock(); this.calm = 0.1; this.onShoved && this.onShoved(null); },
  // одна кнопка атаки: який удар доречний саме зараз
  smart() {
    const q = this.pu; if (this.state !== 'stand' || this.shoveT > 0 || (q ? q.t < q.T * MV[q.kind].c : this.punchCd > 0)) return false; const f = this.mark(2.3), v = hyp(this.vel[0], this.vel[2]), T = this.w.time, n = this.cmb = T - (this.cmbT ?? -9) < 1.5 ? this.cmb + 1 : 0; let k; if (!n || !this.cmbL) this.cmbL = COMBO[Math.random() * COMBO.length | 0]; const L = this.cmbL; k = L[n % L.length];
    if (this.vis > 0 && ARMS[this.vis].mode === 'bat') { const hy = f ? f.b[HEAD].p[1] - this.gy : 2, d = f ? hyp(f.com[0] - this.com[0], f.com[2] - this.com[2]) : 9; k = hy < 0.9 ? 'batO' : v > 3 && d > 1.2 ? 'batR' : ['batH', 'batB', 'batO', 'batH', 'batB', 'batR'][n % 6]; }
    else if (!f) { for (const b of this.w.props) if (b.im && b.m < 60 && b.kind !== 9) { const x = b.p[0] - this.com[0], z = b.p[2] - this.com[2], l = hyp(x, z); if (l < 1.2 && b.p[1] - this.gy < 1.1 && x * this.fwd[0] + z * this.fwd[2] > 0.5 * l) { k = 'kick'; break; } } }
    else {
      const x = f.com[0] - this.com[0], z = f.com[2] - this.com[2], l = hyp(x, z) || 1, hy = f.b[HEAD].p[1] - this.gy, back = f.state === 'stand' && (x * f.fwd[0] + z * f.fwd[2]) / l > 0.45, r = Math.random();
      if (hy < 0.9) k = l < 0.8 ? 'stomp' : 'kick'; // лежачого — ногою
      else if (f.state === 'fall') k = 'kick'; else if (v > 3 && l > 0.9) k = r < 0.6 ? 'hay' : 'kick'; // з розбігу — з усього маху
      else if (back && n % 3 === 0 && l > 0.6) k = r < 0.7 ? 'kick' : 'hook'; // спиною до нас — копняк
      else if (hy < 1.3 && l < 0.85) k = r < 0.5 ? 'knee' : 'upper'; // зігнувся — коліном чи знизу
      else if ((f.dz || 0) > 0.55) k = l > 0.95 ? r < 0.6 ? 'round' : 'hay' : r < 0.45 ? 'upper' : r < 0.75 ? 'hook' : 'round'; // ледь стоїть — добити гарно
      else if (l > 1.5) k = r < 0.5 ? 'kick' : r < 0.8 ? 'round' : 'hay'; else if (l < 0.55 && r < 0.35) k = r < 0.15 ? 'knee' : 'upper';
    }
    const ok = this.strike(k, null, MV[k].bat ? k === 'batO' || Math.random() < 0.5 : true); if (ok) this.cmbT = T + MV[k].T * 0.5; else if (n) this.cmb--; return ok;
  },
});
