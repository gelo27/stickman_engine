// Удар прикладом: хтось підійшов упритул, а в руках зброя — атака не стріляє в упор, а вирубує: пістолетом згори, довгою зброєю — прикладом у голову
import fs from 'node:fs';
let s = fs.readFileSync('index.html', 'utf8'); const rep = (a, b) => { const n = s.split(a).length - 1; if (n !== 1) throw new Error('butt: ' + n + ' збігів: ' + a.slice(0, 90)); s = s.replace(a, () => b); };
rep("  punt: { T: 0.50,", `  whip: { T: 0.60, a: 0.22, h: 2, b: 0.56, c: 0.70, d: 0.56, F: 360, v: 9, J: 50, dir: [-0.50, -0.62, 0.60], ft: 0.34, dz: 1.9, st: 1, sp: 0.8, hs: 0.07, butt: 1, K: [
    [0, 0.10, 0.12, 0.05, 0, 0.07, 0, 0, 0.20, 0.04, 0.34, 0.12, 0.02, 0.30, -0.6], [0.22, 0.42, 0.72, -0.05, 0.10, 0.08, -0.03, 0.02, 0.30, 0.44, 0.02, 0.10, 0.08, 0.32, 0.4],
    [0.42, -0.42, -0.72, 0.26, -0.08, 0.12, 0.11, -0.02, 0.05, 0.24, 0.48, 0.15, 0.08, 0.18, 0.3], [0.58, -0.60, -1.05, 0.36, -0.12, 0.14, 0.12, -0.03, -0.12, -0.04, 0.42, 0.17, 0.06, 0.12, -0.2], [0.80, -0.20, -0.30, 0.16, -0.03, 0.09, 0.04, 0, 0.06, -0.02, 0.36, 0.14, 0.04, 0.24, -0.6], [1, 0.10, 0.12, 0.05, 0, 0.07, 0, 0, 0.20, 0.04, 0.34, 0.12, 0.02, 0.30, -0.6]] },
  butt: { T: 0.66, a: 0.24, h: 2, b: 0.56, c: 0.72, d: 0.62, F: 460, v: 8, J: 60, dir: [-0.62, 0.10, 0.76], ft: 0.16, dz: 1.9, st: 1, sp: 1.0, hs: 0.08, butt: 2, K: [
    [0, 0.15, 0.20, 0.04, 0, 0.06, 0, 0, 0.17, -0.22, 0.18, 0.02, -0.12, 0.38, -0.6], [0.24, 0.42, 0.62, 0.06, 0.08, 0.13, -0.04, 0.02, 0.26, -0.12, -0.04, 0.06, 0.06, 0.18, -0.2],
    [0.42, -0.50, -0.78, 0.20, -0.08, 0.10, 0.12, -0.02, 0.02, 0.16, 0.42, 0.20, 0.12, 0.20, 0.5], [0.56, -0.72, -1.10, 0.26, -0.12, 0.11, 0.13, -0.03, -0.14, 0.18, 0.40, 0.24, 0.10, 0.10, 0.5], [0.80, -0.15, -0.25, 0.10, -0.02, 0.08, 0.04, 0, 0.10, -0.08, 0.28, 0.10, -0.02, 0.36, -0.4], [1, 0.15, 0.20, 0.04, 0, 0.06, 0, 0, 0.17, -0.22, 0.18, 0.02, -0.12, 0.38, -0.6]] },
  punt: { T: 0.50,`);
rep("const COMBO = [", "const BUTT = { near: 1.05, held: 0.8, cos: 0.35, len: 0.24, gap: 0.27, side: 0.10, back: 0.17 }; // як близько — клік і затиснута кнопка; наскільки «спереду»; приклад за правою долонею, між долонями; де стоїть долоня, коли приклад торкається голови\nconst COMBO = [");
// хто саме заважає: стоїть (або на колінах) упритул там, куди дивиться камера або сама людина
rep("  // одна кнопка атаки: який удар доречний саме зараз", `  tooClose(R) {
    const e = this.eye || [this.fwd[0], this.fwd[2]], C = this.com; let best = null, bd = R; for (const h of this.w.humans) { if (h === this || h.off || h.ko > 0 || h.nm.dead || h.nm.zap || h.lugBy || (h.state !== 'stand' && h.state !== 'kneel') || Math.abs(h.gy - this.gy) > 0.8) continue; const x = h.com[0] - C[0], z = h.com[2] - C[2], l = hyp(x, z) || 1; if (l < bd && x * e[0] + z * e[1] > BUTT.cos * l && h.b[HEAD].p[1] - this.gy > 0.85) { bd = l; best = h; } }
    return best;
  },
  buttHit(h) { // пістолетом — згори, прикладом — збоку
    if (this.state !== 'stand' || this.pu || this.punchCd > 0 || this.shoveT > 0 || this.lob) return false; if (h.kin && this.w.sim) this.w.sim.free(h); const f = this.foe; this.foe = h; const ok = this.strike(ARMS[this.wpn].two ? 'butt' : 'whip', 1, true); this.foe = f; return ok;
  },
  // одна кнопка атаки: який удар доречний саме зараз`);
rep("else if (kind === 'cross' || M.bat) i = 1;", "else if (kind === 'cross' || M.bat || M.butt) i = 1;");
// ---- руки: поки б'є прикладом, зброю веде удар, а не приціл
rep("{ const G = this.gun && this.player && ARMS[this.wpn], two =", "const bt = this.pu && MV[this.pu.kind].butt; { const G = this.gun && this.player && ARMS[this.wpn], two =");
rep("if (this.gun && !(this.stun > 0) && this.armOff[1] < 0.4 && (two ||", "if (this.gun && !bt && !(this.stun > 0) && this.armOff[1] < 0.4 && (two ||");
rep("else if (this.gun && !G.two && this.state === 'stand' && this.armOff[1] < 0.4) { const u = 1 - this.rl / G.rl,", "else if (this.gun && !G.two && this.state === 'stand' && this.armOff[1] < 0.4 && !(this.pu && MV[this.pu.kind].butt)) { const u = 1 - this.rl / G.rl,");
rep("    for (let i = 0; i < 2; i++) {\n      const q = this.pu, hit = q && !q.leg && q.i === i;", "    if (this.pu && MV[this.pu.kind].butt === 2) return this.buttArms(dt, used, C, P, w, fw, lf);\n    for (let i = 0; i < 2; i++) {\n      const q = this.pu, hit = q && !q.leg && q.i === i;");
rep("  fistHit(q, i, p, C) {", `  buttArms(dt, used, C, P, w, fw, lf) { // обидві долоні на зброї: права веде приклад, ліва тримає цівку на своїй відстані
    const q = this.pu; if (used[1] || this.armOff[1] > 0.4) { this.pu = null; return; } const at = a => V(C.p[0] + lf[0] * P[a] + fw[0] * P[a + 2], C.p[1] + P[a + 1], C.p[2] + lf[2] * P[a] + fw[2] * P[a + 2]).slice(), R = at(10), d = norm(sub(at(7), R)).slice(), L = mad(R, d, BUTT.gap).slice();
    this.armTo(1, R, w, 3, norm(V(-lf[0] * 0.7, -0.35, -lf[2] * 0.7)).slice()); used[1] = 1; if (!used[0] && !this.hold[0] && this.armOff[0] < 0.2) { this.armTo(0, L, w, 2.4, norm(V(lf[0] * 0.8, -0.6, lf[2] * 0.8)).slice()); used[0] = 1; this.gL = 1; } else this.gL = 0.5;
    const e = this.gd || (this.gd = d.slice()), x = sub(this.hand(0), this.hand(1)), l = len(x), k = damp(26, dt), t = this.gL === 1 && l > 0.12 ? norm(add(mul(x, 0.6 / l), mul(d, 0.4))).slice() : d; for (let i = 0; i < 3; i++) e[i] += (t[i] - e[i]) * k; const n = len(e) || 1; for (let i = 0; i < 3; i++) e[i] /= n; if (q.go) this.fistHit(q, 1, R, C);
  },
  fistHit(q, i, p, C) {`);
// торкається не лише долоня, а й приклад за нею; вирубає, навіть якщо людина закрилась
rep("const bk = f.blocks(this), k = this.touches(f, hp, bk ? 0.10 : 0.075, bk ? BK_L : q.high ? [HEAD, UARM, UARM + 2, CHEST] : [ABD, CHEST, PELVIS, UARM, UARM + 2, HEAD]); if (k < 0) return;",
  "const bk = !M.butt && f.blocks(this); let k = this.touches(f, hp, bk ? 0.10 : 0.075, bk ? BK_L : q.high ? [HEAD, UARM, UARM + 2, CHEST] : [ABD, CHEST, PELVIS, UARM, UARM + 2, HEAD]); if (M.butt && k !== HEAD) { for (const a of [0.12, BUTT.len]) { const c = M.butt === 2 ? mad(hp, this.gd, -a).slice() : mad(hp, qrot(H.q, V(0, -1, 0)), a * 0.7).slice(), j = this.touches(f, c, 0.075, [HEAD]); if (j === HEAD) { set3(hp, c); k = HEAD; break; } } if (k !== HEAD && u < M.hu + 0.06) return; } if (k < 0) return;");
rep("if (f.blocks(this)) return this.blocked(f, k, p, n, J, q); const hd = k === HEAD", "if (!M.butt && f.blocks(this)) return this.blocked(f, k, p, n, J, q); const hd = k === HEAD");
rep("const ko = end || hd && f.daze(", "const ko = end || (hd || M.butt) && f.daze(");
rep("T = L3; T[0] = s * (x * this.left[0] + z * this.left[2]); T[1] = y; T[2] = x * this.fwd[0] + z * this.fwd[2]; }\n    absPose(", "T = L3; T[0] = s * (x * this.left[0] + z * this.left[2]); T[1] = y; T[2] = x * this.fwd[0] + z * this.fwd[2]; if (M.butt === 2) { T[0] -= BUTT.side; T[2] -= BUTT.back; } }\n    absPose(");
rep("stomp: 'топче' }[this.pu.kind]", "stomp: 'топче', whip: \"б'є пістолетом\", butt: \"б'є прикладом\" }[this.pu.kind]");
// ---- гравець: клік упритул — приклад; кнопку тримає й стріляє чергою, а хтось наліз — теж
rep("      if (I.aim || fire || n || P.gv || (md === 'grav' && P.gvW > 0)) { const A =", "      if (!fire) P.bt = false; let bt = !!me.pu; if (!bt && (n || fire) && md !== 'grav' && me.gun) { const h = me.tooClose(n ? BUTT.near : BUTT.held); if (h && me.buttHit(h)) { bt = true; if (n) P.bt = true; if (me.aim) me.aim.shots = 0; } }\n      if (I.aim || fire || n || P.gv || (md === 'grav' && P.gvW > 0)) { const A =");
rep("else { if (n) { if (me.mag[P.w] <= 0)", "else { if (n && !bt) { if (me.mag[P.w] <= 0)");
rep("A.trig = fire && P.held > G.auto; }", "A.trig = fire && P.held > G.auto && !bt && !P.bt; }");
rep("on = A && (A.trig || A.shots > 0) && me.gunU > 0.6", "on = A && A.at && !me.pu && (A.trig || A.shots > 0) && me.gunU > 0.6");
// ---- звук
rep("  const BLOW = { jab:", "  const BLOW = { whip: ['swoosh', 1.0, -0.05, 1.1, [['punch', 0.9, 0.9], ['wood', 0.3, 1.5]], [['crack', 1, 0.95], ['wood', 0.4, 1.4]]], butt: ['swoosh', 0.85, -0.06, 1.3, [['punch', 1, 0.75], ['wood', 0.5, 1.0]], [['crack', 1, 0.85], ['wood', 0.6, 1.1], ['punch', 0.5, 0.8]]], jab:");
fs.writeFileSync('index.html', s);
console.log('ok butt');
