// @ павутина: ривок, притягання до точки, стіна, удар на нитці
import { V, set3, add, sub, mul, dot, cross, hyp, len, norm, clamp, lerp, smooth, damp, qmul, qX, qY, qbasis, qnlerp } from '../../core/math.js';
import { CHEST, GRD, UP } from '../rig.js';
import { Human } from '../Human.js';
import { WEB, WALLS } from '../config.js';

Object.assign(Human.prototype, {
  // ---- ривок: дві нитки вперед і різкий рух по прямій. Кожен наступний поспіль піднімає менше
  webZip() {
    const W = this.web, K = WEB.zip; if (W.zcd > 0) return false; const d = this.webHead(), o = this.b[CHEST].p.slice(); set3(W.d, d); W.vy = K.up[Math.min(W.z++, K.up.length - 1)];
    for (let i = 0; i < 2; i++) { const s = i ? -1 : 1, e = norm(V(d[0] + d[2] * s * 0.16, 0.10, d[2] - d[0] * s * 0.16)).slice(), r = this.w.ray(o, e, 45, WALLS), p = r ? r.p : add(o, mul(e, 28)); this.webShoot(i, p.slice(), 0.05); } W.zcd = K.cd; W.hard = 0; W.fT = 0; this.webGo('zip'); this.onWeb && this.onWeb('zip', o, W.z); return true;
  },
  webDash(dt) {
    const W = this.web, K = WEB.zip, v = this.vel, f = W.f, d = W.d, on = W.t < K.T, T = W.T, u = smooth(0.02, 0.12, W.t) * smooth(K.T, K.T * 0.55, W.t); W.ten = 0;
    if (on) { const x = (d[0] * K.v - v[0]) * 17, z = (d[2] * K.v - v[2]) * 17, k = Math.min(1, K.a / Math.max(1e-6, hyp(x, z))); f[0] += x * k; f[2] += z * k; f[1] += 9.81 + clamp((W.vy - v[1]) * 14, -K.a, K.a); } if (W.t > K.T * 0.62) this.webDrop();
    this.webFlare(); this.webTurn(dt, Math.atan2(d[0], d[2]), 9); T[0] = 0.10; for (let i = 0; i < 2; i++) { T[2 + i * 3] = lerp(-0.7, 0.18 - 0.30 * i, u); T[3 + i * 3] = lerp(1.1, 0.35 + 0.55 * i, u); T[4 + i * 3] = 0.08; const o = 8 + i * 3; T[o] = 0.42; T[o + 1] = -0.18; T[o + 2] = -0.24; if (W.ln[i].on) this.webReach(i, W.ln[i].p); }
    this.webPose(dt, lerp(0.35, 1.02, u), 0, 0.6, 1.3, 13); this.sub = 'ривок'; if (!on) { this.webGo('air'); W.nx = 0; }
  },
  // ---- притягання до точки: сідає точно на край; пробіл у мить дотику — зліт уперед
  zipTo(p, e = p, n = null) { // p — де стане, e — край, за який чіпляється, n — куди від стіни дивиться край: знизу спершу огинає його
    const W = this.web, s = this.state; if (W === null || !W.on || this.nm.dead || this.stun > 0 || W.cd > 0 || !(s === 'web' || (s === 'stand' || s === 'fall') && this.jetFree())) return false; const x = p[0] - this.com[0], z = p[2] - this.com[2], l = hyp(x, z) || 1; if (s === 'stand' && !(this.airT > 0.05)) this.webKick(0, 3.2, 0);
    set3(W.G, p); W.vi = n !== null && this.com[1] < p[1] + 1.2; if (W.vi) set3(W.V, V(e[0] + n[0] * 0.75, p[1] + 1.55, e[2] + n[2] * 0.75)); W.lq = 0; W.fT = 0; this.webDrop(); this.webGo('pt'); set3(W.d, V(x / l, 0, z / l)); for (let i = 0; i < 2; i++) { const q = i ? -0.22 : 0.22; this.webShoot(i, V(e[0] + W.d[2] * q, e[1], e[2] - W.d[0] * q).slice(), clamp(l / 260, 0.05, 0.14)); } this.onWeb && this.onWeb('pt', this.com, l); return true;
  },
  webPoint(dt) {
    const W = this.web, K = WEB.pt, c = this.com, v = this.vel, f = W.f, G = W.G, T = W.T; W.ten = 0; let x = G[0] - c[0], z = G[2] - c[2], h = hyp(x, z), y = G[1] + 0.98 + 0.9 * smooth(0.6, 3.5, h) - c[1], D = hyp(h, y), D0 = D; if (W.vi) { const Y = W.V; x = Y[0] - c[0]; y = Y[1] - c[1]; z = Y[2] - c[2]; h = hyp(x, z); D0 = hyp(h, y) || 1; D = D0 + 1.6; if (y < 0.45 || D0 < 0.7) W.vi = false; } if (W.held > 0 && W.held < 0.05) W.lq = W.t; const go = W.ln[0].u >= 1;
    if (go || W.t > 0.2) { const sp = Math.min(K.v, Math.sqrt(2 * K.a * D) * 0.9 + 0.6), a = V((x / D0 * sp - v[0]) * 15, (y / D0 * sp - v[1]) * 15, (z / D0 * sp - v[2]) * 15), l = len(a), k = Math.min(1, K.max * smooth(0, 0.10, W.t) / Math.max(1e-6, l)); f[0] += a[0] * k; f[1] += a[1] * k + 9.81; f[2] += a[2] * k; }
    if (!W.vi && D < 3.2) { const q = V((x * 5.5 - v[0]) * 18, (clamp(y * 6, -K.soft, 5) - v[1]) * 18, (z * 5.5 - v[2]) * 18), k = Math.min(1, K.max * 1.3 / Math.max(1e-6, len(q))); f[0] = q[0] * k; f[1] = q[1] * k + 9.81; f[2] = q[2] * k; } // останні метри: м'яко опускає на носки
    const near = smooth(6, 1.6, D), arr = !W.vi && h < 0.75 && y > -0.75 && (W.alt < 0.07 || W.alt < 0.3 && this.feet.some(q => q.b.tipT < 0.03)), flat = Math.atan2(y, Math.max(h, 0.01)); this.webTurn(dt, h > 0.5 ? Math.atan2(x, z) : this.yaw, 9);
    T[0] = lerp(0.06, 0.30, near); for (let i = 0; i < 2; i++) { T[2 + i * 3] = lerp(0.12 - 0.32 * i, -0.62 - 0.22 * i, near); T[3 + i * 3] = lerp(0.40 + 0.55 * i, 0.82 + 0.20 * i, near); T[4 + i * 3] = 0.08 + 0.10 * near; const o = 8 + i * 3; T[o] = 0.40; T[o + 1] = -0.06; T[o + 2] = 0.16; if (D > 2.4 && W.ln[i].on) this.webReach(i, W.ln[i].p); else W.ln[i].on = false; }
    this.webPose(dt, lerp(clamp(1.35 - flat, 0.1, 1.45), 0.12, near), 0, 0.6, 1.3, 12); this.sub = 'тягнеться до точки';
    if (!W.vi && W.lq > 0 && W.t - W.lq < K.late && h < 1.7 && y < 0.35) { this.webLaunch(); return; } // натиснув під самим краєм: зліт просто з льоту, без зупинки
    if (arr) { this.webDrop(); W.ptT = 0; W.hard = 7; this.webLand(); return; } if (W.t > 2.8 || W.t > 0.7 && len(v) < 1) { if (!W.vi && h < 1) W.ptT = 0; this.webDrop(); this.webGo('air'); }
  },
  webLaunch() { // зліт із точки
    const W = this.web, K = WEB.pt.off, v = this.vel, d = this.webHead(); if (this.state !== 'web') this.webGo('air'); else W.m = 'air'; W.t = 0; set3(W.d, d); this.webDrop(); this.webKick(d[0] * K[0] - v[0], K[1] - v[1], d[2] * K[0] - v[2]); W.ptT = 9; W.held = 0; W.air0 = false; W.nx = 0.3; W.hard = 0; W.tap = 0; W.noW = 0.2; this.webFlip(1, 0.72); this.onWeb && this.onWeb('launch', this.com, 1);
  },
  // ================================================================ СТІНА
  webNear() { // стіна впритул там, куди йде
    const W = this.web, w = this.want, l = hyp(w[0], w[1]); if (l < 0.5) return null; const r = this.w.ray(this.b[CHEST].p, V(w[0] / l, 0, w[1] / l).slice(), WEB.wall.near, WALLS); return r && Math.abs(r.n[1]) < 0.3 && r.s.hi[1] > this.com[1] + 0.6 && W !== null ? r : null;
  },
  webProbe() { // чи зараз влетить у стіну: тоді ставить на неї ноги
    const v = this.vel, s = len(v), W = this.web, o = this.b[CHEST].p; let r = s < WEB.wall.in ? null : this.w.ray(o, mul(v, 1 / s).slice(), 0.55 + s * 0.075, WALLS); if (r && (Math.abs(r.n[1]) > 0.3 || -dot(v, r.n) < WEB.wall.in)) r = null; if (r === null && (r = this.webNear()) === null) return false;
    const n = norm(V(r.n[0], 0, r.n[2])).slice(), q = Math.max(0, -dot(v, n)), y = Math.max(v[1], 0) + 0.55 * q; set3(W.n, n); set3(W.wv, V(v[0] + n[0] * q, clamp(v[1] > -6 ? y : v[1] * 0.5, -6, 9.5), v[2] + n[2] * q)); W.ph = 0; W.out = 0; W.fT = 0; W.hard = 0; W.ov = false; W.pl = dot(r.p, n); this.webDrop(); this.onWeb && this.onWeb('wall', r.p.slice(), q); return true;
  },
  webRun() { // біжить (Shift) просто на високу стіну: не впирається, а забігає на неї
    const W = this.web, w = this.want, l = hyp(w[0], w[1]), v = this.vel, s = hyp(v[0], v[2]), K = WEB.wall; if (l < K.dash[0] || s < K.dash[1] || W.noW > 0) return false; const r = this.w.ray(this.b[CHEST].p, V(w[0] / l, 0, w[1] / l).slice(), 0.5 + s * 0.075, WALLS); if (!r || Math.abs(r.n[1]) > 0.3 || r.s.hi[1] < this.com[1] + K.dash[2] || -(w[0] * r.n[0] + w[1] * r.n[2]) / l < 0.6 || !this.webProbe()) return false; this.webKick(0, Math.max(0, K.dash[3] - v[1]), 0); this.webGo('wall'); return true;
  },
  webWall(dt) {
    const W = this.web, K = WEB.wall, c = this.com, v = this.vel, n = W.n, f = W.f, T = W.T, w = this.w; W.ten = 0; const o = V(c[0], c[1], c[2]).slice(), back = mul(n, -1).slice(), r = w.ray(o, back, 2.2, WALLS), lat = V(n[2], 0, -n[0]).slice(); // lat — уздовж стіни
    if (!W.ov && (!r || dot(r.n, n) < 0.5)) { this.webOver(false); return; } if (!W.ov) W.pl = dot(r.p, r.n); const far = dot(c, n) - W.pl; if (!W.ov) { const k = damp(12, dt); for (let i = 0; i < 3; i++) n[i] += (r.n[i] - n[i]) * k; n[1] = 0; set3(n, norm(n)); }
    // куди хоче: до стіни — вгору, від неї — вниз, убік — уздовж
    const wl = W.wl, up = -(W.wx * n[0] + W.wz * n[2]), sd = W.wx * lat[0] + W.wz * lat[2], sp = wl > 0.1 ? (W.run ? K.v[1] : K.v[0]) : 0, wv = W.wv, a = K.a * dt, ty = Math.abs(up) > 0.25 ? up * sp : 0, ts = Math.abs(sd) > 0.25 ? sd * sp : 0, s0 = wv[0] * lat[0] + wv[2] * lat[2], s1 = s0 + clamp(ts - s0, -a, a); wv[0] = lat[0] * s1; wv[2] = lat[2] * s1; wv[1] += clamp(ty - wv[1], -a, a);
    // край: вище вже немає стіни — вилазить, доки ноги не вище за нього, й перескакує
    if (!W.ov && wv[1] > 0.4 && !w.ray(V(c[0], c[1] + 0.55 + wv[1] * 0.06, c[2]).slice(), back, far + 0.5, WALLS)) { W.ov = true; W.ovT = 0; W.G[1] = w.groundAt(c[0] - n[0] * (far + 0.25), c[2] - n[2] * (far + 0.25), c[1] + 1.6, GRD).y; } if (W.ov) { wv[1] = Math.max(wv[1], K.over[0]); wv[0] *= 0.9; wv[2] *= 0.9; W.ovT += dt; if (c[1] - 0.98 > W.G[1] || W.ovT > 0.6) { this.webOver(true); return; } }
    if (wv[1] < 0.2 && (W.alt < 0.12 || c[1] - 0.95 - W.floor < 0.02 && W.alt < 0.3)) { this.webDrop(); if (wv[1] < -0.5 || W.t > 0.25) { W.hard = 2; this.webLand(); return; } }
    if (W.held > 0 && W.held < 0.05 || W.tap > 0) { W.tap = 0; if (W.t > 0.06) { this.webHop(up, sd, lat); return; } }
    const run = smooth(3.4, 5.2, hyp(s1, wv[1])), D = lerp(K.d[0], K.d[1], run), vn = dot(v, n), an = (D - far) * 150 - vn * 25; for (let i = 0; i < 3; i++) f[i] += n[i] * clamp(an, -90, 420) + (wv[i] - (v[i] - n[i] * vn)) * 12; f[1] += 9.81;
    // поза: повзе, притулившись грудьми, або біжить по стіні ногами
    const mv = hyp(s1, wv[1]), m = mv > 0.3 ? norm(V(wv[0], wv[1], wv[2])).slice() : UP, face = Math.atan2(-n[0], -n[2]), qc = qmul(qY(face), qX(0.14)).slice(); let q = qc; if (run > 0) { const u = norm(add(mul(n, 0.86), mul(m, 0.50))).slice(), e = norm(sub(m, mul(u, dot(m, u)))).slice(); q = qnlerp(qc, qbasis(cross(u, e), u, e), run).slice(); }
    this.yaw = face; this.webTurn(dt, face, 0); W.ph += mv * dt * lerp(4.4, 3.5, run); T[0] = lerp(0.10, 0.06, run); T[1] = 0;
    for (let i = 0; i < 2; i++) { const g = Math.sin(W.ph + i * Math.PI), e = Math.cos(W.ph + i * Math.PI), j = 8 + i * 3, amp = smooth(0.1, 1, mv); T[2 + i * 3] = lerp(-1.35 + 0.42 * g * amp + 0.12 * i, -0.62 + 0.80 * g, run); T[3 + i * 3] = lerp(1.75 - 0.35 * g * amp - 0.10 * i, 0.85 - 0.62 * e, run); T[4 + i * 3] = lerp(0.62, 0.05, run); T[j] = lerp(0.31, 0.27, run); T[j + 1] = lerp(0.30 - 0.17 * g * amp + 0.05 * i, -0.18 + 0.10 * Math.abs(g), run); T[j + 2] = lerp(D - 0.02, 0.10 - 0.30 * g, run); }
    this.webPose(dt, 0, 0, lerp(0.8, 0.95, run), 1.1, 9, q); W.out = 0; this.sub = run > 0.5 ? 'біжить по стіні' : mv > 0.3 ? 'повзе по стіні' : 'тримається за стіну';
  },
  webOver(ledge) { // стіна скінчилась: угорі — перескок через край, збоку — далі летить
    const W = this.web, K = WEB.wall, v = this.vel, n = W.n; W.noW = K.lose; W.ov = false; if (ledge) this.webKick(-n[0] * K.over[1] - v[0], K.over[2] - v[1], -n[2] * K.over[1] - v[2]); W.hard = 0; this.webGo('air'); W.nx = 0.25; if (ledge) set3(W.d, V(-n[0], 0, -n[2]));
  },
  webHop(up, sd, lat) { // пробіл на стіні: убік чи назад — геть від неї, до неї — стрибок угору
    const W = this.web, K = WEB.wall, n = W.n, v = this.vel, climb = up > 0.5, a = climb ? 1.2 : K.off[0], y = climb ? K.up : K.off[1]; this.webKick(n[0] * a + lat[0] * sd * 4 - v[0], y - v[1], n[2] * a + lat[2] * sd * 4 - v[2]); W.noW = climb ? 0.25 : K.lose; W.hard = 0; this.webGo('air'); W.nx = 0.18; W.tap = 0; if (!climb) { W.d[0] = n[0]; W.d[1] = 0; W.d[2] = n[2]; this.webFlip(-1, 0.72); } this.onWeb && this.onWeb('hop', this.com, 1);
  },
  // ================================================================ УДАР НА НИТЦІ
  strikeTo(h) { // нитка в груди ворога й політ до нього ногами вперед
    const W = this.web, s = this.state; if (W === null || !W.on || this.nm.dead || this.stun > 0 || W.cd > 0 || !(s === 'web' || s === 'stand' && this.jetFree())) return false; const p = h.b[CHEST].p, x = p[0] - this.com[0], z = p[2] - this.com[2], l = hyp(x, z) || 1; if (s === 'stand' && !(this.airT > 0.05)) this.webKick(0, 2.4, 0); this.webDrop(); W.foe = h; W.fT = 0; this.webGo('hit'); set3(W.d, V(x / l, 0, z / l)); for (let i = 0; i < 2; i++) this.webShoot(i, p.slice(), clamp(l / 200, 0.05, 0.12)); this.onWeb && this.onWeb('zip', this.com, 0); return true;
  },
  webRush(dt) {
    const W = this.web, K = WEB.hit, h = W.foe, v = this.vel, f = W.f, T = W.T, c = this.com; W.ten = 0; if (!h || h.off || W.t > 1.7) { W.foe = null; this.webDrop(); this.webGo('air'); return; } const p = h.b[CHEST].p, x = p[0] + h.vel[0] * 0.05 - c[0], y = p[1] + 0.05 - c[1], z = p[2] + h.vel[2] * 0.05 - c[2], D = hyp(x, y, z) || 1, l = hyp(x, z) || 1; for (const L of W.ln) if (L.on) set3(L.p, p);
    if (W.ln[0].u >= 1 || W.t > 0.12) { const a = V((x / D * K.v - v[0]) * 16, (y / D * K.v - v[1]) * 16, (z / D * K.v - v[2]) * 16), q = len(a), k = Math.min(1, K.a * smooth(0, 0.1, W.t) / Math.max(1e-6, q)); for (let i = 0; i < 3; i++) f[i] += a[i] * k; f[1] += 9.81; }
    W.d[0] = x / l; W.d[2] = z / l; this.webTurn(dt, Math.atan2(x, z), 12); const near = smooth(7.5, 3.2, D); if (D < 3.4) this.webDrop(); T[0] = 0.12 + 0.1 * near; for (let i = 0; i < 2; i++) { T[2 + i * 3] = lerp(0.10 - 0.3 * i, -1.10 + 0.12 * i, near); T[3 + i * 3] = lerp(0.45 + 0.5 * i, 0.30 + 0.16 * i, near); T[4 + i * 3] = 0.06; const o = 8 + i * 3; T[o] = 0.42; T[o + 1] = -0.02; T[o + 2] = -0.06; if (W.ln[i].on) this.webReach(i, p); }
    this.webPose(dt, lerp(0.95, -0.62, near), 0, 0.85, 1.2, 15); this.sub = 'удар на нитці';
    if (D < 1.18) { const d = [x / l, 0, z / l], sp = len(v), q = K.back; W.foe = null; this.webDrop(); this.webKick(-d[0] * q[0] - v[0], q[1] - v[1], -d[2] * q[0] - v[2]); W.hard = 0; this.webGo('air'); W.d[0] = d[0]; W.d[2] = d[2]; W.nx = 0.25; W.fk = 1.2; this.webFlip(-1, 0.62); this.onStrike && this.onStrike(h, d, sp); }
  },
});
