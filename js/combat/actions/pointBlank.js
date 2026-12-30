// @ зброя впритул: руки
import { Z3, V, add, sub, mul, mad, dot, hyp, norm, mix3, clamp, smooth, qrot } from '../../core/math.js';
import { HEAD, FARM, SHO_Y, SHO_X, L_UA, L_FA, UP } from '../../human/rig.js';
import { Human } from '../../human/Human.js';
import { MV } from '../moves.js';
import { PTB } from '../config.js';

Object.assign(Human.prototype, {
  gunUp() { return this.gun && !this.player && this.aim !== null && !!this.aim && !!this.aim.at && this.gunU > PTB.raise && !(this.stun > 0) && !(this.ko > 0) && !this.nm.dead; }, // зброю вже підняв — по ній і треба бити
  gunWrist() { const F = this.b[FARM + 2 * this.gh], h = this.hand(this.gh); return { p: mix3(F.p, h, 0.6).slice(), v: F.v }; },
  armedLow() { return this.gun && !this.player && !(this.ko > 0) && !this.nm.dead && this.lying(); }, // лежить зі зброєю: нога йде по руці з нею
  loosen(k, J, n, q, by) { // удар послаблює хват; true — зброя вилетіла
    const w = this.npc, S = this.w.sim, M = MV[q.kind], T = this.w.time; if (!this.gun || this.player || !w || !S) return false; const g = FARM + 2 * this.gh, z = k === g ? 0 : k === g - 1 ? 1 : k === HEAD ? 2 : 3, D = w.dl;
    this.gwL = Math.max(0, (this.gwL || 0) - (T - (this.gwT || 0)) * PTB.heal) + PTB.grip[z] * PTB.by[M.bat ? 2 : M.leg ? 1 : 0] * clamp(J / M.J, 0.7, 1.4); this.gwT = T; if (D) { D.fl = Math.max(D.fl || 0, PTB.fl * (z < 2 ? 1.35 : 1)); if (z < 2) { this.gunU = Math.min(this.gunU || 0, 0.35); this.aimD = null; } }
    if (this.gwL < 1) return false; this.gwL = 0; const b = S.dropGun(this), l = hyp(n[0], n[2]) || 1, a = Math.random() - 0.5; b.v[0] += (n[0] / l + a) * PTB.fly[0]; b.v[2] += (n[2] / l - a) * PTB.fly[0]; b.v[1] += PTB.fly[1]; b.w[0] += 14 * a; b.w[1] += 9; b.w[2] += 12; w.set(''); by && by.onHit && by.onHit(b.p.slice(), 45, 'prop'); return true;
  },
  nearAim(dt, used, C) { // зігнутою рукою: лікоть збоку, передпліччя зі стволом дивиться просто в того, хто б'є
    const g = this.gh, s = g ? -1 : 1, A = this.aim, sh = add(C.p, qrot(C.q, V(s * SHO_X, SHO_Y - 1.33, 0))).slice(), lf = qrot(C.q, V(s, 0, 0)).slice(), up = qrot(C.q, UP).slice(), o = A.sw ? 0.35 : -0.55, e = norm(add(add(lf, mul(up, o)), V(0, 0.25, 0))).slice(), E = mad(sh, e, L_UA).slice(); E[1] = Math.max(E[1], this.gy + 0.09);
    const md = this.muzzle().d, d = norm(sub(A.at, E)).slice(), B = this.aimB || (this.aimB = Z3()), kb = this.gunU > 0.5 ? 9 * dt : 0; for (let i = 0; i < 3; i++) B[i] = clamp(B[i] * (1 - 0.5 * dt) + (d[i] - md[i]) * kb, -0.5, 0.5); const w = smooth(0, 0.6, this.gunU), p = mad(E, norm(add(d, B)), L_FA).slice();
    this.armTo(g, p, w, 3.2, e); used[g] = 1; this.gunCd = Math.max(0, (this.gunCd || 0) - dt); if (!(A.shots > 0) || this.gunCd > 0 || this.gunU < 0.75) return; const m = this.muzzle(), x = Math.acos(clamp(dot(m.d, norm(sub(A.at, E))), -1, 1)); A.w = (A.w || 0) + dt; if (x < 0.20 || (A.w > 0.35 && x < 0.55)) { A.shots--; A.w = 0; this.gunCd = 0.22; this.shootGun(m); }
  },
});
