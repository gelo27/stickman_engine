// Бита як справжнє тверде тіло в обох долонях і замахи, у яких руки й бита йдуть однією дугою. Поведінка — bat.js
import fs from 'node:fs';
let s = fs.readFileSync('index.html', 'utf8'); const rep = (a, b) => { const n = s.split(a).length - 1; if (n !== 1) throw new Error('bat: ' + n + ' збігів: ' + a.slice(0, 90)); s = s.replace(a, () => b); };
// ---- світ: речі в руках стикаються з усім, крім власника
rep("this.own = this.who = this.by = this.thr = null; this.shapes = [];", "this.own = this.who = this.by = this.thr = this.bear = null; this.sf = false; this.shapes = [];");
rep("  thk = 0; thq = 99;", "  tools = []; thk = 0; thq = 99;");
rep("const m = 0.02 + len(b.v) * dt * 1.2, h = b.human, L", "const m = 0.02 + (len(b.v) + (b.bear !== null ? len(b.w) * 0.5 : 0)) * dt * 1.2, h = b.human, L");
rep("c.cap = A.post ? 2500 :", "c.cap = B.bear !== null && (A.im || A.moving || A.post) ? B.bear.bt.k > 0.5 ? BT.capS : BT.cap : A.post ? 2500 :");
rep("  collide(dt) {\n", `  toolPairs(dt) { // бита проти речей і людей
    for (let i = 0; i < this.tools.length; i++) { const t = this.tools[i], s = t.shapes[0], lo = s.lo, hi = s.hi, P = this.props, H = this.humans, m0 = 0.02 + (len(t.v) + len(t.w) * 0.5) * dt * 1.1; if (t.asleep) continue; let deep = s.softHit; s.soft = t.sf; s.softHit = false; const near = (S, m) => S.lo[0] - m < hi[0] && S.hi[0] + m > lo[0] && S.lo[1] - m < hi[1] && S.hi[1] + m > lo[1] && S.lo[2] - m < hi[2] && S.hi[2] + m > lo[2];
      for (let q = 0; q < P.length; q++) { const p = P[q], S = p.shapes, n0 = this.nc; if (p.kind === 9 || p === t.bear.passP) continue; const m = m0 + len(p.v) * dt; for (let k = 0; k < S.length; k++) if (near(S[k], m)) this.pair(S[k], s, m); if (this.nc > n0 && p.asleep && this.stir(t)) p.wake(); }
      for (let q = 0; q < H.length; q++) { const h = H[q]; if (h === t.bear || h.lugBy === t.bear || h.lo[0] - m0 > hi[0] || lo[0] > h.hi[0] + m0 || h.lo[1] - m0 > hi[1] || lo[1] > h.hi[1] + m0 || h.lo[2] - m0 > hi[2] || lo[2] > h.hi[2] + m0) continue; const n0 = this.nc; for (let u = 0; u < NB; u++) { const b = h.b[u], S = b.shapes, m = m0 + len(b.v) * dt; for (let k = 0; k < S.length; k++) if (!S[k].foot && near(S[k], m)) this.pair(S[k], s, m); } if (h.nap && this.nc > n0 && this.stir(t)) h.rouse(); }
      for (let q = 0; q < this.posts.length; q++) { const S = this.posts[q].shapes[0]; if (near(S, 0.02)) this.pair(S, s, 0.02); }
      if (!(deep || s.softHit)) t.sf = false; s.soft = t.sf; }
  }
  collide(dt) {
`);
rep("    if (this.woke.length) { // щойно розбуджені", "    if (this.tools.length) this.toolPairs(dt);\n    if (this.woke.length) { // щойно розбуджені");
rep("for (const h of this.humans) if (!h.nap && (h.state !== 'stand' ||", "for (const h of this.humans) if (!h.nap && ((h.bt !== null && h.pu) || h.state !== 'stand' ||");
rep("if (sb.soft && !this.gl && sep < -0.035 && ny < 0.6)", "if (sb.soft && !this.gl && (sb.body.bear !== null ? sep < 0 : sep < -0.035 && ny < 0.6))");
// ---- людина
rep("this.act = this.cat = this.nurse", "this.bt = null; this.act = this.cat = this.nurse");
rep("const qnlerp = ", "const qbetween = (a, b) => { const c = dot(a, b); if (c < -0.9999) { const n = Math.abs(a[0]) < 0.7 ? norm(cross(a, V(1, 0, 0))) : norm(cross(a, V(0, 1, 0))); return Q(n[0], n[1], n[2], 0); } const n = cross(a, b); return qnorm(Q(n[0], n[1], n[2], 1 + c)); }; // найкоротший поворот від a до b\nconst qnlerp = ");
{ const a = s.indexOf("  // ---- бита: на плечі, поки йде;"), b = s.indexOf("const SHIN_ = THIGH + 1;", a); if (a < 0 || b < 0) throw new Error('bat: batArms'); s = s.slice(0, a) + "});\n" + fs.readFileSync(new URL('./bat.js', import.meta.url), 'utf8').replaceAll('qnorm_', 'qnorm') + s.slice(b); }
rep("if (h.nap) continue; const SP = h.selfPairs; for (let q = 0; q < SP.length; q++) { const a = SP[q][0], Sa = a.shapes,", "if (h.nap) continue; const SP = h.selfPairs, tw = h.bt !== null && h.bt.two; for (let q = 0; q < SP.length; q++) { const a = SP[q][0], Sa = a.shapes; if (tw && a.part >= UARM && a.part < THIGH && SP[q][1].part >= UARM && SP[q][1].part < THIGH) continue; const"); // долоні поруч на руків'ї: передпліччя не заплутуються одне об одне
// ---- замахи: кисті йдуть дугою навколо корпусу, руки випрямляються до цілі, бита відстає й доганяє їх у мить удару
const mv = (n, head, K, B) => { const a = s.indexOf('  ' + n + ': { T:'), b = s.indexOf('] },\n', a) + 5; if (a < 0 || b < 5) throw new Error('bat: ' + n); s = s.slice(0, a) + '  ' + n + ': { ' + head + ', K: [\n    ' + JSON.stringify(K).slice(1) + ',\n    B: ' + JSON.stringify(B) + ' },\n' + s.slice(b); };
// колонки K: час, таз, груди, нахил, крен, присід, вага вперед, вага вбік, права кисть (вправо, вгору, вперед); B — куди дивиться бита (вправо, вгору, вперед)
mv('batH', 'T: 0.78, a: 0.30, h: 3, b: 0.60, c: 0.68, d: 1.00, F: 420, v: 9, J: 120, bat: 1, dir: [-0.80, 0.04, 0.60], ft: 0, dz: 0.75, st: 1, sp: 1.6, hs: 0.06', [
  [0], [0.24, 0.62, 1.12, 0.03, 0.10, 0.12, -0.08, 0.05, 0.29, 0.15, -0.04], [0.36, 0.02, 0.35, 0.10, 0.02, 0.12, 0.05, 0.02, 0.26, 0.03, 0.26], [0.45, -0.52, -0.55, 0.15, -0.09, 0.11, 0.12, -0.02, 0.05, 0.03, 0.48], [0.57, -0.92, -1.35, 0.16, -0.16, 0.11, 0.14, -0.05, -0.28, 0.09, 0.36], [0.74, -0.80, -1.25, 0.06, -0.06, 0.08, 0.10, -0.03, -0.30, 0.20, 0.16], [1]],
  [0, [0.28, 0.72, -0.62], [0.92, 0.10, -0.38], [0.06, 0, 1], [-0.94, 0.16, 0.26], [-0.40, 0.45, -0.80], 0]);
mv('batB', 'T: 0.72, a: 0.26, h: 3, b: 0.58, c: 0.68, d: 1.00, F: 400, v: 8, J: 100, bat: 1, dir: [0.84, 0.06, 0.55], ft: 0, dz: 0.6, st: 1, sp: 1.4, hs: 0.05', [
  [0], [0.21, -0.62, -1.20, 0.06, -0.06, 0.11, 0.04, -0.04, -0.30, 0.13, 0.08], [0.33, -0.18, -0.45, 0.10, -0.02, 0.11, 0.08, 0, -0.27, 0.04, 0.28], [0.43, 0.28, 0.30, 0.12, 0.04, 0.11, 0.11, 0.02, -0.02, 0.03, 0.48], [0.57, 0.62, 1.05, 0.10, 0.12, 0.11, 0.10, 0.05, 0.33, 0.09, 0.32], [0.75, 0.45, 0.85, 0.04, 0.06, 0.09, 0.04, 0.03, 0.30, 0.13, 0.12], [1]],
  [0, [-0.40, 0.66, -0.64], [-0.94, 0.10, -0.30], [-0.06, 0, 1], [0.94, 0.16, 0.26], [0.40, 0.72, -0.56], 0]);
mv('batO', 'T: 0.82, a: 0.32, h: 3, b: 0.58, c: 0.76, d: 0.96, F: 460, v: 8, J: 130, bat: 1, dir: [-0.06, -0.86, 0.50], ft: 0, dz: 0.85, st: 0.8, sp: 1.0, hs: 0.07', [
  [0], [0.25, 0.22, 0.30, -0.18, 0.04, 0.02, -0.06, 0.02, 0.07, 0.50, 0.10], [0.37, 0.05, 0.05, -0.02, 0, 0.04, 0.05, 0, 0.05, 0.47, 0.28], [0.46, -0.12, -0.16, 0.34, -0.03, 0.13, 0.14, 0, 0.03, 0.08, 0.47], [0.60, -0.20, -0.28, 0.52, -0.05, 0.20, 0.15, 0, -0.02, -0.24, 0.36], [0.80, -0.05, -0.10, 0.22, 0, 0.12, 0.06, 0, 0.08, -0.06, 0.26], [1]],
  [0, [0.05, 0.40, -0.92], [0.03, 0.98, -0.15], [0, 0, 1], [-0.05, -0.72, 0.70], [0.12, 0.45, 0.85], 0]);
mv('batR', 'T: 0.86, a: 0.36, h: 3, b: 0.62, c: 0.80, d: 1.04, F: 480, v: 11, J: 165, bat: 1, dir: [-0.62, 0.10, 0.78], ft: 0, dz: 1.1, st: 1, sp: 2.0, hs: 0.08', [
  [0], [0.28, 0.80, 1.36, -0.04, 0.14, 0.13, -0.10, 0.05, 0.30, 0.18, -0.10], [0.40, 0.08, 0.45, 0.10, 0.04, 0.13, 0.06, 0.02, 0.30, 0.05, 0.24], [0.49, -0.58, -0.62, 0.19, -0.11, 0.12, 0.16, -0.02, 0.05, 0.04, 0.50], [0.61, -1.02, -1.50, 0.20, -0.20, 0.13, 0.18, -0.06, -0.30, 0.12, 0.34], [0.79, -0.85, -1.30, 0.08, -0.07, 0.10, 0.11, -0.03, -0.31, 0.23, 0.14], [1]],
  [0, [0.24, 0.66, -0.72], [0.90, 0.08, -0.42], [0.08, 0, 1], [-0.94, 0.20, 0.24], [-0.38, 0.48, -0.80], 0]);
rep("const BAT = { grip: 0.095, len: 0.80, sweet: 0.56, r: 0.085, arm: 0.45 };", "const BAT = { grip: 0.095, len: 0.80, sweet: 0.56, r: 0.085, arm: 0.49 };");
rep("if (bat) { out[off + 7] = 0.17; out[off + 8] = 0.03; out[off + 9] = 0.18; }", "if (bat) { out[off + 7] = 0.21; out[off + 8] = 0.05; out[off + 9] = 0.17; }");
// ---- гра
rep("w.step(DT, w.subN = g || (this.pl && this.pl.gv) ? 4 : w.autoSub());", "me.batTick(DT); w.step(DT, w.subN = g || (this.pl && this.pl.gv) ? 4 : w.autoSub()); me.batSeen();");
rep("if (!me.vis || !(G.two || G.mode === 'bat')) { me.gd = null; return; }", "if (G.mode === 'bat' && me.bt) return; if (!me.vis || !(G.two || G.mode === 'bat')) { me.gd = null; return; }");
rep("if (this.fly.length) this.struck(c); const v = -c.vn0;", "if (this.fly.length) this.struck(c); const v = -c.vn0; if (c.B.bear !== null && c.B.bear.batClang(add(c.B.p, c.rb).slice(), v, c.A)) continue;");
fs.writeFileSync('index.html', s);
