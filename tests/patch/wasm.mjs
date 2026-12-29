// Підключення ядра на WebAssembly. Дані копіюються в пам'ять ядра на початку кроку й назад у кінці. Перше — SIMD (суглоби по 4 людини), якщо браузер його не знає — звичайне, якщо забороняє WASM — шлях на JavaScript
import fs from 'node:fs';
export default rep => {
const b64 = n => fs.readFileSync(new URL('../wasm/' + n + '.wasm', import.meta.url)).toString('base64');
rep("class World {\n", `// ---- ядро на WebAssembly: tests/wasm/simd.c, запас — tests/wasm/solver.c
const KERN = { SIMD: '${b64('simd')}', WASM: '${b64('solver')}' };
let WK = null; for (const name of ['SIMD', 'WASM']) if (!WK) try { const { instance: { exports: X } } = await WebAssembly.instantiate(Uint8Array.from(atob(KERN[name]), c => c.charCodeAt(0)), { m: { a: Math.atan2 } }); WK = { on: true, name, s: X.s, F: new Float64Array(X.memory.buffer), b: X.b() / 8, j: X.j() / 8, c: X.c() / 8 }; } catch (e) { WK = null; }
const JT = { ball: 0, hinge: 1, motor: 2, point: 3 }, wB = [], wJ = []; let wStamp = 0;
const wBody = (b, h, act, mov) => { // записує тіло в пам'ять ядра й повертає його номер
  const i = wB.length, F = WK.F; let o = WK.b + i * 36; wB.push(b); b.wi = i; b.ws = wStamp; const p = b.p, q = b.q, v = b.v, w = b.w, f = b.f, t = b.t, J = b.J, I = b.ii;
  F[o] = p[0]; F[o + 1] = p[1]; F[o + 2] = p[2]; F[o + 3] = q[0]; F[o + 4] = q[1]; F[o + 5] = q[2]; F[o + 6] = q[3]; F[o + 7] = v[0]; F[o + 8] = v[1]; F[o + 9] = v[2]; F[o + 10] = w[0]; F[o + 11] = w[1]; F[o + 12] = w[2];
  F[o + 13] = f[0]; F[o + 14] = f[1]; F[o + 15] = f[2]; F[o + 16] = t[0]; F[o + 17] = t[1]; F[o + 18] = t[2]; o += 19; for (let k = 0; k < 9; k++) F[o + k] = J[k]; F[o + 9] = I[0]; F[o + 10] = I[1]; F[o + 11] = I[2]; F[o + 12] = b.im; F[o + 13] = act ? Math.exp(-b.angDamp * h) : 1; F[o + 14] = 1 - b.gdrag * h; F[o + 15] = act; F[o + 16] = mov; return i;
};
const wIx = (b, h) => b.ws === wStamp ? b.wi : wBody(b, h, 0, 0);
function wasmStep(w, sub, h, sj, sc) {
  const B = w.bodies, Js = w.joints, F = WK.F, nc = w.nc; if (B.length > 1000 || Js.length > 1000 || nc > 4000) return false; wStamp++; wB.length = wJ.length = 0;
  for (let i = 0; i < B.length; i++) { const b = B[i]; if (!b.asleep && (b.im || b.moving)) wBody(b, h, b.im ? 1 : 0, 1); }
  let o = WK.j; for (let i = 0; i < Js.length; i++) {
    const j = Js[i]; if (!j.on || j.zz) continue; wJ.push(j); const la = j.la, lb = j.lb, cc = j.coneC, ax = j.axis, qt = j.qt, wt = j.wt, p = j.pi, m = j.mi;
    F[o] = wIx(j.A, h); F[o + 1] = wIx(j.B, h); F[o + 2] = JT[j.type]; F[o + 3] = la[0]; F[o + 4] = la[1]; F[o + 5] = la[2]; F[o + 6] = lb[0]; F[o + 7] = lb[1]; F[o + 8] = lb[2]; F[o + 9] = j.min || 0; F[o + 10] = j.max || 0; F[o + 11] = j.cone || 0; if (cc) { F[o + 12] = cc[0]; F[o + 13] = cc[1]; F[o + 14] = cc[2]; } F[o + 15] = ax[0]; F[o + 16] = ax[1]; F[o + 17] = ax[2]; F[o + 18] = j.twist || 0;
    F[o + 19] = qt[0]; F[o + 20] = qt[1]; F[o + 21] = qt[2]; F[o + 22] = qt[3]; F[o + 23] = wt[0]; F[o + 24] = wt[1]; F[o + 25] = wt[2]; F[o + 26] = j.kp; F[o + 27] = j.kd; F[o + 28] = j.tmax; F[o + 29] = j.fmax; F[o + 30] = p[0]; F[o + 31] = p[1]; F[o + 32] = p[2]; F[o + 33] = m[0]; F[o + 34] = m[1]; F[o + 35] = m[2];
    for (let k = 0; k < 3; k++) { const r = j.rows[k], e = o + 36 + k * 9; F[e] = r.on ? 1 : 0; F[e + 1] = r.side; F[e + 2] = r.acc; } o += 96;
  }
  o = WK.c; const P = w.pool; for (let i = 0; i < nc; i++, o += 33) {
    const c = P[i], n = c.n, u = c.u, t = c.t, ra = c.ra, rb = c.rb, la = c.la, lb = c.lb; F[o] = wIx(c.A, h); F[o + 1] = wIx(c.B, h); F[o + 2] = n[0]; F[o + 3] = n[1]; F[o + 4] = n[2]; F[o + 5] = u[0]; F[o + 6] = u[1]; F[o + 7] = u[2]; F[o + 8] = t[0]; F[o + 9] = t[1]; F[o + 10] = t[2]; F[o + 11] = ra[0]; F[o + 12] = ra[1]; F[o + 13] = ra[2]; F[o + 14] = rb[0]; F[o + 15] = rb[1]; F[o + 16] = rb[2]; F[o + 17] = la[0]; F[o + 18] = la[1]; F[o + 19] = la[2]; F[o + 20] = lb[0]; F[o + 21] = lb[1]; F[o + 22] = lb[2];
    F[o + 23] = c.adj; F[o + 24] = c.mn; F[o + 25] = c.mu; F[o + 26] = c.mt; F[o + 27] = c.fr; F[o + 28] = c.cap; F[o + 29] = c.in; F[o + 30] = c.iu; F[o + 31] = c.it; F[o + 32] = c.max;
  }
  WK.s(wB.length, wJ.length, nc, sub, h, w.g, sj.bias, sj.mass, sj.imp, sc.bias, sc.mass, sc.imp);
  o = WK.b; for (let i = 0; i < wB.length; i++, o += 36) { const b = wB[i]; if (!b.im && !b.moving) continue; const p = b.p, q = b.q, v = b.v, a = b.w, J = b.J; p[0] = F[o]; p[1] = F[o + 1]; p[2] = F[o + 2]; q[0] = F[o + 3]; q[1] = F[o + 4]; q[2] = F[o + 5]; q[3] = F[o + 6]; v[0] = F[o + 7]; v[1] = F[o + 8]; v[2] = F[o + 9]; a[0] = F[o + 10]; a[1] = F[o + 11]; a[2] = F[o + 12]; for (let k = 0; k < 9; k++) J[k] = F[o + 19 + k]; }
  o = WK.j; for (let i = 0; i < wJ.length; i++, o += 96) { const j = wJ[i], p = j.pi, m = j.mi; p[0] = F[o + 30]; p[1] = F[o + 31]; p[2] = F[o + 32]; m[0] = F[o + 33]; m[1] = F[o + 34]; m[2] = F[o + 35]; for (let k = 0; k < 3; k++) { const r = j.rows[k], e = o + 36 + k * 9; r.on = F[e] !== 0; r.side = F[e + 1]; r.acc = F[e + 2]; } }
  o = WK.c; for (let i = 0; i < nc; i++, o += 33) { const c = P[i]; c.in = F[o + 29]; c.iu = F[o + 30]; c.it = F[o + 31]; c.max = F[o + 32]; }
  return true;
}

class World {
`);
rep("    for (let k = 0; k < sub; k++) {\n      for (const b of B) if (b.im && !b.asleep) {", "    if (!(WK && WK.on && wasmStep(this, sub, h, sj, sc))) for (let k = 0; k < sub; k++) {\n      for (const b of B) if (b.im && !b.asleep) {");
};
