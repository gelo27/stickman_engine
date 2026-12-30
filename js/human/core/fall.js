// @ перестрибування, падіння, лежання
import { Z4, V, Q, set3, set4, add, sub, mul, cross, hyp, len, norm, clamp, lerp, smooth, damp, qmul, qrot, qX, qY, qZ, qnlerp } from '../../core/math.js';
import { NAP } from '../../physics/World.js';
import { PELVIS, CHEST, HEAD, SHIN, NB, SHO_X, FLOW, REF, J_SP1, J_SP2, J_NECK, J_SHO, J_ELB, J_HIP, J_KNE, GRD } from '../rig.js';
import { Human } from '../Human.js';
import { CLIMB } from '../config.js';

Object.assign(Human.prototype, {
  hurdle(L, sp) { // таз має пройти над бар'єром так, щоб підібрані ноги його не зачепили
    let f = this.feet.find(q => !q.swing && q.on && q.b.tipT < 0.05), late = false; const P = this.b[PELVIS].p; if (!f && REF.on && L.T <= CLIMB.step && this.noSup < 0.16) { f = this.feet[0].t < this.feet[1].t ? this.feet[0] : this.feet[1]; late = true; } if (!f || this.airT > (late ? 0.16 : 0.02)) return;
    const x = L.t + Math.min(L.dep, 0.5) * 0.5, tm = x / sp, top = L.E[1] + FLOW.hclr, vy = clamp((top - P[1]) / tm + 4.905 * tm, 1.2, 3.35); if (tm > FLOW.htm || tm < (late ? 0.07 : FLOW.hmn) || (late && vy - this.vel[1] > REF.air)) return;
    for (const b of this.b) b.v[1] += vy - this.vel[1]; set3(this.pv[HEAD], this.b[HEAD].v); this.pvel[1] = vy; for (const q of this.feet) q.b.tipT = 1; this.noSup = 0.5; this.airT = 0.01; this.hop = f.i + 1; this.climbCd = 0.35; this.onJump && this.onJump();
  },
  leap() { // відштовхування
    const v = this.vel, vy = 3.35; for (const b of this.b) { b.v[1] += vy - v[1]; b.v[0] += this.fwd[0] * 0.4; b.v[2] += this.fwd[2] * 0.4; } set3(this.pv[HEAD], this.b[HEAD].v); this.pvel[0] += this.fwd[0] * 0.4; this.pvel[2] += this.fwd[2] * 0.4; this.pvel[1] = vy;
    for (const f of this.feet) f.b.tipT = 1; this.noSup = 0.5; this.airT = 0.01; this.onJump && this.onJump();
  },
  tumble(d, top) { // поштовх ногами вгору й оберт уперед: таз має пройти над краєм
    const v = this.vel, vy = Math.max(v[1], Math.sqrt(2 * 9.81 * clamp(top + 0.16 - (this.com[1] - this.gy - 0.06), 0.05, 0.35))), ax = norm(cross(V(0, 1, 0), d)), c = this.com;
    for (const b of this.b) { const r = sub(b.p, c), t = mul(cross(ax, r), 1.3); b.v[0] += t[0]; b.v[1] += vy - v[1] + t[1]; b.v[2] += t[2]; b.w[0] += ax[0] * 1.3; b.w[1] += ax[1] * 1.3; b.w[2] += ax[2] * 1.3; } set3(this.pv[HEAD], this.b[HEAD].v); this.pvel[1] = vy;
    this.over = 1; this.why = 'over'; this.calm = Math.min(this.calm, 0.55); this.go('fall', 'перевалюється'); this.onJump && this.onJump();
  },
  land(f, v) { this.hop = 0; const s = -v[1]; this.crouch = clamp((s - 1) * 0.07, 0, 0.3); if (s > 4.6) this.calm = Math.max(0, this.calm - (s - 4.6 - 2.2 * (this.ez || 0)) * (s > 4.6 + 2.2 * (this.ez || 0) ? 0.45 : 0)); this.gy = f.plant[1]; this.onStep && this.onStep(f, 3 + s); },
  // ================================================================ ПАДІННЯ: захист, перекат, політ
  fall(dt) {
    if (this.tmb === null) { if (this.bailT > 0) this.bailRoll(); else if (this.st > 0.05) this.tumbleDrop(); } if (this.tmb !== null) { if (this.tmb.go) { this.tumbling(dt); if (this.tmb !== null || this.state !== 'fall') return; } else this.tmb = null; } if (this.dv !== null && this.dv.go) { this.diving(dt); if (this.dv !== null) return; } if (this.rsh) { if (this.rsh.on) { this.rushFall(dt); if (this.rsh || this.state !== 'fall') return; } else this.rsh = null; }
    const P = this.b[PELVIS], C = this.b[CHEST], v = this.relV(), sp = len(v), out = this.ik || (this.ik = {});
    const g = this.w.groundAt(C.p[0], C.p[2], Math.max(C.p[1], P.p[1]) + 0.1, GRD), gy = g.y, alt = Math.min(P.p[1], C.p[1]) - gy;
    let core = 9; for (const i of [0, 1, 2, 3]) core = Math.min(core, this.b[i].touch); this.gy = gy;
    let any = 9; for (let i = 0; i < NB; i++) any = Math.min(any, this.b[i].touch);
    const lowc = this.com[1] - gy < 0.45; if (core < 0.05 || (lowc && any < 0.05)) this.grounded += dt; const lying = core < 0.15 || (lowc && any < 0.15);
    // тіло саме знає, як воно розвернуте: беремо поточний фронт тулуба
    const cf = qrot(C.q, V(0, 0, 1)), cl = qrot(C.q, V(1, 0, 0));
    let d = V(v[0] * 0.35 + this.upC[0] * 1.3, 0, v[2] * 0.35 + this.upC[2] * 1.3); d = len(d) > 0.05 ? norm(d) : V(this.fwd[0], 0, this.fwd[2]);
    const k = damp(8, dt); this.fallDir[0] += (d[0] - this.fallDir[0]) * k; this.fallDir[2] += (d[2] - this.fallDir[2]) * k; const D = this.fallDir;
    const face = cf[1], ff = clamp(-face * 1.3 + (D[0] * this.fwd[0] + D[2] * this.fwd[2]) * (1 - Math.abs(face)), -1, 1), fl = D[0] * cl[0] + D[2] * cl[2];
    this.over = Math.max(0, (this.over || 0) - dt); const ov = this.over > 0 && !this.grounded ? 1 : 0;
    { const d = sp > 0.4 ? norm(V(v[0], 0, v[2])) : D, y0 = this.w.groundAt(this.com[0], this.com[2], this.com[1], GRD).y, y1 = this.w.groundAt(this.com[0] + d[0] * 0.45, this.com[2] + d[2] * 0.45, this.com[1], GRD).y, s = (y0 - y1) / 0.45; this.roll = lerp(this.roll || 0, s > 0.25 && s < 1.6 && lowc ? 1 : 0, damp(s > 0.25 ? 9 : 2.5, dt)); } // лежить на сходах чи схилі: котиться, а не гальмує
    const high = alt > 1.5, tuck = Math.max(this.nm.tuck, lying && sp > 1.6 ? 1 : 0, this.roll * 0.75), tone = this.stun > 0 ? 0.05 : lerp(0.32, 0.72, smooth(0, 0.5, this.calm)) * (this.holding ? 1.2 : 1); this.tone = tone;
    const fr = smooth(0.15, -0.35, ff), n1 = Math.sin(this.t * 5.3 + this.noise), n2 = Math.cos(this.t * 4.1 + this.noise * 2);
    this.curl = lerp(this.curl || 0, tuck, damp(tuck ? 10 : 4, dt)); const Q1 = this.curl;
    // хребет: вперед — прогин і голова вгору, назад — згрупуватись і підборіддя до грудей
    const sb = ov ? 0.55 : lerp(lerp(-0.12, 0.42, fr), 0.5, Q1); this.set(J_SP1, qmul(qX(sb), qZ(-fl * 0.12)), 0.6, 0.7); this.set(J_SP2, qmul(qX(sb), qZ(-fl * 0.12)), 0.6, 0.7);
    this.hq = set4(this.hq || Z4(), qnlerp(this.hq || Q(0, 0, 0, 1), qX(lerp(lerp(-0.55, 0.6, fr), 0.65, Q1)), damp(12, dt))); this.set(J_NECK, this.hq, 1.5, 1.2);
    for (let i = 0; i < 2; i++) {
      const s = i ? -1 : 1, a = i * 2, ph = this.t * 7 + i * Math.PI;
      let hip = lerp(-0.45, -0.95, fr), kn = lerp(0.75, 1.0, fr), ab = 0.14; if (i ? n1 > 0 : n1 <= 0) { hip -= 0.25; kn += 0.3; }
      hip = lerp(hip, -1.5, Q1); kn = lerp(kn, 1.7, Q1);
      if (high) { hip = -0.55 + 0.6 * Math.sin(ph); kn = 0.9 + 0.5 * Math.cos(ph); ab = 0.25; }
      if (ov) { const t = smooth(0.05, 0.3, this.st); hip = lerp(0.2, -0.35, t); kn = lerp(0.3, 1.5, t); }
      if (this.holding) { hip = -0.35 + 0.35 * Math.sin(ph * 0.7); kn = 0.7 + 0.4 * Math.cos(ph * 0.7); }
      this.set(J_HIP + a, qmul(qZ(s * ab), qX(hip)), 0.32, 0.55); this.set(J_KNE + a, qX(kn), 0.32, 0.55);
      // руки: база — прикрити голову
      this.set(J_SHO + a, qmul(qZ(s * 0.35), qmul(qX(-1.7), qY(s * 0.5))), 0.8); this.set(J_ELB + a, qX(-1.9), 0.8);
      if (high) { this.set(J_SHO + a, qmul(qZ(s * (1.5 + 0.5 * Math.sin(ph))), qX(-0.3 + 0.8 * Math.cos(ph))), 0.7); this.set(J_ELB + a, qX(-0.5 + 0.3 * Math.sin(ph))); } else if (!Q1 || Q1 < 0.6) {
        // випростати руку назустріч землі
        const sh = add(C.p, qrot(C.q, V(s * SHO_X, 0.09, 0))), side = fl * s, w = (1 - Q1) * clamp(1.1 + side * 1.4, 0.15, 1) * smooth(1.7, 0.9, sh[1] - gy) * smooth(0, 0.08, this.st), lead = lerp(0.30, 0.16, fr);
        const t = V(sh[0] + D[0] * lead + cl[0] * s * 0.10 + v[0] * 0.05, gy + 0.05, sh[2] + D[2] * lead + cl[2] * s * 0.10 + v[2] * 0.05); this.armTo(i, t, w, 1.25, fr > 0.5 ? norm(add(mul(cf, -0.8), mul(cl, s * 0.6))) : undefined);
      }
    }
    void n2; void out; void P;
    if (lying) for (const i of [0, 1, 2]) this.b[i].gdrag = 0.35 * (1 - this.roll); // тертя одягу об землю, гасить нескінченне котіння
    this.flush(dt, tone);
    this.sub = this.nm.dead ? 'мертвий' : this.nm.zap ? 'електрошок' : this.nm.fire ? 'горить' : this.ko > 0 ? 'непритомний' : this.stun > 0 ? 'приголомшений' : this.holding ? 'тримається' : ov ? 'перевалюється' : this.roll > 0.5 ? 'котиться схилом' : high ? 'летить' : Q1 > 0.4 ? 'групується' : lying ? 'гасить удар' : fr > 0.5 ? 'падає назад' : 'виставляє руки';
    this.lieH = this.holding && this.grounded > 0.05 && sp < 0.7 && this.com[1] - gy < 0.45 ? (this.lieH || 0) + dt : 0; if (this.lieH > 1.2) { this.lieH = 0; this.release(); this.noGrab = 2.5; }
    this.slow = (sp < (this.roll > 0.4 ? 0.35 : 0.7) && this.grounded > 0.05) ? this.slow + dt : 0; if ((this.slow > 0.28 * (1 - 0.7 * this.ez) || (this.st > 6 && sp < 2 && lying)) && !this.holding) this.go('down', 'лежить');
    this.hung = sp < 0.45 && any < 0.1 && !this.holding && !lowc ? (this.hung || 0) + dt : 0; if (this.hung > 0.45 && (this.ko > NAP.ko || this.nm.dead)) { this.hung = 0; this.go('down', 'лежить'); return; } if (this.hung > 0.45 && this.stun <= 0 && this.calm > 0.3) { this.hung = 0; this.startUp(); return; } // повис на бар'єрі чи став на коліна — виходимо в підйом звідти, де є
    // якщо ноги знову під нами й тіло вертикальне — підхоплюємо баланс без підйому
    if (this.st > 0.25 && this.calm > 0.45 && this.upC[1] > 0.86 && P.p[1] - gy > 0.7 && !this.holding && this.b[SHIN].tipT < 0.05) this.stood();
  },
  down(dt) {
    if (this.dv !== null && this.diveDown(dt)) return; if (this.mtBy && this.pinned(dt)) return; if (this.kdn && this.kdnTick(dt)) return; this.kdnMind(dt); if (this.kdn) return void this.kdnTick(dt);
    if (this.scT > 0) this.scT -= dt; if (this.dread !== null || this.sc !== null) { if (this.scootMind(dt)) { this.scoot(dt); let tc = 9; for (const b of this.b) tc = Math.min(tc, b.touch); if (len(this.relV()) > 2.4 || tc > 0.25) { this.sc = null; this.go('fall', 'падіння'); } return; } }
    if (this.ko > NAP.ko || this.nm.dead) { if (this.tz < 0) this.tz = this.t; } else this.tz = -1;
    if (((this.tries || 0) >= 2 || (this.st > 0.5 && this.onTruck())) && !this.lame && this.stun <= 0 && this.calm > 0.3 && !this.nm.dead && !this.nm.busy) { for (const i of [0, 1, 2]) this.b[i].gdrag = 0; return this.crawl(dt); } this.nm.crawl = null;
    const n = this.noise, T = this.tz < 0 ? this.t : this.tz, a = Math.sin(T * 1.9 + n), b = Math.sin(T * 1.3 + n * 2), tone = this.tz >= 0 ? 0.03 * (1 - 0.8 * smooth(0.3, 1.5, this.st)) : this.stun > 0 ? 0.03 : 0.2 + 0.12 * Math.max(0, a); this.tone = tone + 0.15;
    this.set(J_SP1, qmul(qX(0.12 + 0.1 * a), qY(0.15 * b)), 0.6); this.set(J_SP2, qmul(qX(0.12), qY(0.15 * b)), 0.6); this.set(J_NECK, qX(0.15 + 0.2 * b), 0.7);
    for (let i = 0; i < 2; i++) { const s = i ? -1 : 1, k = i * 2, c = Math.sin(T * 1.5 + i * 2.4 + n); this.set(J_HIP + k, qmul(qZ(s * 0.16), qX(-0.45 - 0.4 * c)), 0.45); this.set(J_KNE + k, qX(0.8 + 0.6 * c), 0.45); this.set(J_SHO + k, qmul(qZ(s * 0.5), qX(-0.35 - 0.3 * c)), 0.5); this.set(J_ELB + k, qX(-0.9 - 0.3 * c), 0.5); }
    if (this.tz >= 0 && this.st > 0.3) { const e = smooth(0.45, 0.1, len(this.vel)), q = 0.5 + 5 * e; const r = 0.15 + 5 * e * smooth(0.3, 1.2, this.st); for (const b of this.b) { b.gdrag = q; b.angDamp = r; } } else for (const i of [0, 1, 2]) this.b[i].gdrag = 0.5;
    this.flush(dt, tone); if (this.lame > 0 && this.tz < 0 && this.stun <= 0) this.clutch(); const wantUp = hyp(this.want[0], this.want[1]) > 0.1; this.sub = this.nm.dead ? 'мертвий' : this.nm.zap ? 'електрошок' : this.nm.fire ? 'збиває полум’я' : this.lame && !(this.ko > 0) ? 'тримається за ногу' : this.ko > 0 ? 'непритомний' : this.stun > 0 ? 'приголомшений' : this.pain > 0.45 ? 'корчиться від болю' : 'приходить до тями';
    let tc = 9; for (const b of this.b) tc = Math.min(tc, b.touch); if (len(this.relV()) > 1.6 || tc > 0.25) this.go('fall', 'падіння');
    else if (this.stun <= 0 && !this.lame && !this.nm.dead && !this.nm.busy && this.calm > 0.35 && this.st > ((wantUp ? 0.25 : this.opt.lazy ?? 0.7) + Math.min(1, this.pain || 0) * 1.6 + (this.tired || 0)) * (1 - 0.85 * this.ez)) this.startUp();
  },
});
