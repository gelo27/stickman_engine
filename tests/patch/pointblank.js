// ============================================================================
//  ВПРИТУЛ: його б'ють лежачого, а він стріляє. Удар по руці зі зброєю збиває приціл, а кілька поспіль — вибивають її
// ============================================================================
// near — що таке «впритул», м; prep — скільки підводить зброю, щойно його притиснули, с; cd — пауза між пострілами; fl — на скільки збиває приціл кожен удар; calm — тримається, поки зброя в руках; dz — наскільки важче вирубати того, хто відстрілюється
// grip — скільки хвату збиває удар: у руку зі зброєю, в її плече, в голову, деінде; by — кулаком, ногою, битою; heal — хват вертається, за с; raise — піднята настільки зброя сама стає ціллю удару; reach — звідки дістає кулак; fly — як відлітає; hold — скільки такий постріл хитає того, хто зверху
// turn — як перевертається з живота на спину: жорсткість, гасіння, межа, рад/с²; stay — поки ворог ближче, не підводиться, а стріляє лежачи: відстань, межа часу лежання, найдовше
const PTB = { near: 1.25, prep: [0.32, 0.6], cd: [0.38, 0.85], fl: 0.17, calm: 0.5, dz: 0.55, grip: [0.29, 0.2, 0.12, 0.08], by: [1, 2.6, 3], heal: 0.12, raise: 0.4, reach: 0.80, fly: [2.6, 2.2], hold: 40, turn: [60, 9, 55], stay: [2.6, 0.55, 5] }, PBQ_ = { kind: 'cross' }, ROLL_ = [0, 1, 2, 3, 8, 10];
Object.assign(Human.prototype, {
  gunUp() { return this.gun && !this.player && this.aim !== null && !!this.aim && !!this.aim.at && this.gunU > PTB.raise && !(this.stun > 0) && !(this.ko > 0) && !this.nm.dead; }, // зброю вже підняв — по ній і треба бити
  gunWrist() { const F = this.b[FARM + 2 * this.gh], h = this.hand(this.gh); return { p: mix3(F.p, h, 0.6).slice(), v: F.v }; },
  armedLow() { return this.gun && !this.player && !(this.ko > 0) && !this.nm.dead && this.lying(); }, // лежить зі зброєю: нога йде по руці з нею
  loosen(k, J, n, q, by) { // удар послаблює хват; true — зброя вилетіла
    const w = this.npc, S = this.w.sim, M = MV[q.kind], T = this.w.time; if (!this.gun || this.player || !w || !S) return false; const g = FARM + 2 * this.gh, z = k === g ? 0 : k === g - UARM + SHO_ ? 1 : k === HEAD ? 2 : 3, D = w.dl;
    this.gwL = Math.max(0, (this.gwL || 0) - (T - (this.gwT || 0)) * PTB.heal) + PTB.grip[z] * PTB.by[M.bat ? 2 : M.leg ? 1 : 0] * clamp(J / M.J, 0.7, 1.4); this.gwT = T; if (D) { D.fl = Math.max(D.fl || 0, PTB.fl * (z < 2 ? 1.35 : 1)); if (z < 2) { this.gunU = Math.min(this.gunU || 0, 0.35); this.aimD = null; } }
    if (this.gwL < 1) return false; this.gwL = 0; const b = S.dropGun(this), l = hyp(n[0], n[2]) || 1, a = Math.random() - 0.5; b.v[0] += (n[0] / l + a) * PTB.fly[0]; b.v[2] += (n[2] / l - a) * PTB.fly[0]; b.v[1] += PTB.fly[1]; b.w[0] += 14 * a; b.w[1] += 9; b.w[2] += 12; w.set(''); by && by.onHit && by.onHit(b.p.slice(), 45, 'prop'); return true;
  },
  nearAim(dt, used, C) { // зігнутою рукою: лікоть збоку, передпліччя зі стволом дивиться просто в того, хто б'є
    const g = this.gh, s = g ? -1 : 1, A = this.aim, sh = add(C.p, qrot(C.q, V(s * SHO_X, SHO_Y - 1.33, 0))).slice(), lf = qrot(C.q, V(s, 0, 0)).slice(), up = qrot(C.q, UP).slice(), o = A.sw ? 0.35 : -0.55, e = norm(add(add(lf, mul(up, o)), V(0, 0.25, 0))).slice(), E = mad(sh, e, L_UA).slice(); E[1] = Math.max(E[1], this.gy + 0.09);
    const md = this.muzzle().d, d = norm(sub(A.at, E)).slice(), B = this.aimB || (this.aimB = Z3()), kb = this.gunU > 0.5 ? 9 * dt : 0; for (let i = 0; i < 3; i++) B[i] = clamp(B[i] * (1 - 0.5 * dt) + (d[i] - md[i]) * kb, -0.5, 0.5); const w = smooth(0, 0.6, this.gunU), p = mad(E, norm(add(d, B)), L_FA).slice();
    this.armTo(g, p, w, 3.2, e); used[g] = 1; this.gunCd = Math.max(0, (this.gunCd || 0) - dt); if (!(A.shots > 0) || this.gunCd > 0 || this.gunU < 0.75) return; const m = this.muzzle(), x = Math.acos(clamp(dot(m.d, norm(sub(A.at, E))), -1, 1)); A.w = (A.w || 0) + dt; if (x < 0.20 || (A.w > 0.35 && x < 0.55)) { A.shots--; A.w = 0; this.gunCd = 0.22; this.shootGun(m); }
  },
});
Object.assign(Walker.prototype, {
  pressed(dt, f, D, l) { // удари збивають, та поки зброя в руках — не здається
    const h = this.h; if (D.mt !== h.mtBy) { D.mt = h.mtBy; if (h.mtBy) { D.cd = Math.max(D.cd, lerp(PTB.prep[0], PTB.prep[1], Math.random())); D.n = 0; } } if (D.fl > 0) { D.fl -= dt; D.cd = Math.max(D.cd, 0.05); return false; }
    return true;
  },
  grit(dt, l) { // поки зброя в руках — тримається: не ціпеніє від кожного удару, перевертається на спину й не поспішає вставати під ногу
    const h = this.h, D = this.dl; if (h.stun > 0 || h.state !== 'down' && h.state !== 'fall') return; if ((h.mtBy || l < PTB.stay[0]) && h.calm < PTB.calm) h.calm = Math.min(PTB.calm, Math.max(h.calm, 0.3) + 1.2 * dt);
    if (h.state !== 'down') return; const C = h.b[CHEST], P = h.b[PELVIS], a = sub(C.p, P.p).slice(), al = len(a); if (al > 0.1 && Math.abs(a[1]) < 0.6 * al) { for (let i = 0; i < 3; i++) a[i] /= al; const z = qrot(C.q, V(0, 0, 1)).slice(), q = qrot(P.q, V(0, 0, 1)), y = Math.min(z[1], q[1]); if (y < 0.35) { const f = this.foe.com, g = V(f[0] - C.p[0], 0, f[2] - C.p[2]).slice(), gl = len(g) || 1, t = norm(V(g[0] / gl * 0.4, 1, g[2] / gl * 0.4)).slice(), e = Math.atan2(dot(cross(z, t).slice(), a), dot(z, t)), w = dot(C.w, a), k = clamp(e * PTB.turn[0] - w * PTB.turn[1], -PTB.turn[2], PTB.turn[2]) * dt; for (const i of ROLL_) for (let c = 0; c < 3; c++) h.b[i].w[c] += a[c] * k; h.st = Math.min(h.st, 0.5); } }
    if (l < PTB.stay[0] && (D.lie = (D.lie || 0) + dt) < PTB.stay[2]) h.st = Math.min(h.st, PTB.stay[1]);
  },
});
