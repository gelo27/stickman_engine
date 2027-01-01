// @ «нервова система» human.nm: поведінки MOTION_BEHAVIORS і здоров'я
import { Z2, V, set3, add, sub, mul, mad, dot, cross, hyp, norm, clamp, lerp, smooth, damp, qmul, qrot, qirot, qX, qY, qZ, qnlerp } from '../core/math.js';
import { PELVIS, ABD, CHEST, HEAD, UARM, THIGH, J_SP1, J_SP2, J_NECK, J_SHO, J_ELB, J_HIP, J_KNE, GRD } from './rig.js';
import { WND } from './config.js';

// ============================================================================
//  3Б. НЕРВОВА СИСТЕМА: поведінки в дусі NaturalMotion Euphoria
//  Людина вище вміє стояти, ходити, падати й вставати. Цей шар додає те, чим Euphoria
//  відрізняється від звичайного активного регдола: окремі поведінки-«повідомлення» з параметрами,
//  які можна надсилати ззовні та які змішуються між собою:
//      human.nm.send('shotFallToKnees', { hold: 2 })
//  Назви поведінок відповідають відомим з GTA V; реалізація власна, числа підібрані автотестом.
// ============================================================================
const MOTION_BEHAVIORS = {
  shot: { t: 'Влучання', p: { impulsePeriod: 0.10, minLeakage: 0.2, looseness: 0.8, weaknessZero: 0.06, weaknessRamp: 0.45, snapMag: 1, unSnapInterval: 0.09, unSnapRatio: 0.35, kneesProb: 1.6, staggerProb: 0.7 } },
  staggerFall: { t: 'Хитання', p: { dir: null, speed: 1.6, maxSteps: 8, perStepReduction: 0.05 } },
  shotFallToKnees: { t: 'На коліна', p: { hold: 0, balanceTime: 0.35, maxSpeed: 0.5 } }, // спершу гасить поштовх балансом, тоді осідає; hold = 0: тривалість залежить від болю
  injuredOnGround: { t: 'Корчиться', p: { pain: 1.3, time: 4 } },
  highFall: { t: 'Падіння з висоти', p: { armsUp: 1, prepare: 0.42, foetalLean: 0.35 } },
  braceForImpact: { t: 'Захист від удару', p: { leanAway: 0.22, crouch: 0.08 } },
  electrocute: { t: 'Електрошок', p: { time: 1.9, largeMag: 0.42, rate: 13 } },
  onFire: { t: 'Горить', p: { run: 3.6, roll: 2.8 } },
  leanRandom: { t: "П'яний", p: { amount: 1 } },
  bodyRelax: { t: 'Знепритомніти', p: { time: 2.5 } },
  setCharacterHealth: { t: 'Здоров’я', p: { health: 1 } },
  stopAllBehaviours: { t: 'Скинути', p: {} },
};

// частки повного здоров'я. me — у скільки разів гравець міцніший; back/npcBack — за скільки секунд повертається; rest — скільки спокою треба, щоб почало відновлюватись; heal — за секунду
export const HP = { me: 0.45, back: 4, npcBack: 7, rest: 5, npcRest: 14, heal: 0.09, npcHeal: 0.03, safe: 2, head: 0.0024, body: 0.0013, fall: 7.2, fallK: 0.11, wall: 5.5, wallK: 0.10, truck: 2.5, truckK: 0.07, burn: 0.09, zap: 0.07 };
export class STICKMAN_MOTION {
  constructor(h) { this.h = h; this.drunk = 0; this.cfg = {}; for (const k in MOTION_BEHAVIORS) this.cfg[k] = { ...MOTION_BEHAVIORS[k].p }; this.reset(); }
  reset() {
    this.pit = this.roll = this.tw = this.dip = 0; this.legs = 1; this.loose = 0; this.looseT = 0; this.bul = []; this.pulses = []; this.tuck = 0; this.power = 0; this.want = null; this.noTurn = false; this.noHands = false; this.look = null; this.lookT = 0;
    this.stag = null; this.K = null; this.kp = null; this.writhe = 0; this.crawl = null; this.zap = null; this.fire = null; this.cush = 0; this.soft = 1; this.health = 1; this.dead = false; this.deadT = 0; this.fv = this.flu = 0; this.cv = null; this.sl = null; this.slT = 0; this.slY = null; this.lx = this.ly = this.tx = this.ty = 0; this.lt = 0; this.kneeCd = 0; this.busy = false;
  }
  crash(dt) { if (this.flu > 0) this.flu -= dt; if (this.cush > 0) this.cush -= dt; // падіння з висоти й удар об стіну: важить, скільки швидкості тіло втратило за мить
    const h = this.h, v = h.vel, d = -v[1], L = this.cv || (this.cv = Z2()), st = h.state; if (h.held || h.wet || st === 'hang' || st === 'climb' || st === 'swim' || st === 'web' || h.towing) { this.fv = 0; L[0] = v[0]; L[1] = v[2]; return; }
    if (st === 'fly') this.fv = 0; else if (d > this.fv) this.fv = d; else if (this.fv > 0) { if (d < this.fv * 0.4) { if (this.fv > HP.fall - 0.7) h.landed((this.fv - HP.fall + 0.7) * (this.flu > 0 ? 0.6 : 1)); if (this.fv > HP.fall) h.harm((this.fv - HP.fall) * HP.fallK * (this.cush > 0 ? this.soft : this.flu > 0 ? 0.5 : 1), 'груди', 1.4); this.fv = 0; } }
    const a = hyp(L[0], L[1]), e = hyp(v[0] - L[0], v[2] - L[1]); if (e > HP.wall && hyp(v[0], v[2]) < a * 0.6) { h.harm((e - HP.wall + 1) * HP.wallK * (this.cush > 0 ? this.soft : this.flu > 0 ? 0.6 : 1), 'груди', 1.4); L[0] = v[0]; L[1] = v[2]; } else { const k = damp(9, dt); L[0] += (v[0] - L[0]) * k; L[1] += (v[2] - L[1]) * k; }
  }
  configure(name, p) { Object.assign(this.cfg[name], p); return this; }
  send(name, p) {
    const c = this.cfg[name]; if (!c) throw new Error('невідома поведінка: ' + name); const o = { ...c, ...p }, h = this.h;
    if (this.dead && name !== 'setCharacterHealth' && name !== 'stopAllBehaviours') return this;
    switch (name) {
      case 'staggerFall': this.stagger(o); break;
      case 'shotFallToKnees': this.kp = { t: 0, ...o }; this.stag = null; break;
      case 'injuredOnGround': h.pain = Math.max(h.pain, o.pain); if (h.state !== 'down') h.knock(); if (!h.wound) this.fakeWound(ABD); h.woundT = o.time + 2; this.writhe = o.time; break;
      case 'electrocute': this.zap = { t: 0, ...o }; h.release(); break;
      case 'onFire': if (!this.fire) this.fire = { t: 0, a: h.yaw, at: 0, run: 2.6 + Math.random() * 1.6, sp: o.run, roll: o.roll, rt: 0 }; break;
      case 'leanRandom': this.drunk = clamp(o.amount, 0, 1); break;
      case 'bodyRelax': h.stun = Math.max(h.stun, o.time); break;
      case 'setCharacterHealth': this.health = o.health; if (o.health <= 0) this.die(); else if (this.dead) { this.dead = false; h.calm = 0.6; } break;
      case 'stopAllBehaviours': { const d = this.drunk; this.reset(); this.drunk = d * 0; h.stun = 0; h.pain = 0; h.woundT = 0; h.limp.fill(0); h.inj.fill(0); h.injA = false; h.lame = 0; h.unbreak(0); h.armOff[0] = h.armOff[1] = 0; break; }
    } return this;
  }
  fakeWound(part) { const h = this.h, b = h.b[part]; h.wound = { b, l: [0, 0, 0.09], part, both: true }; h.lastHit = h.w.time; }

  // ---- куля: імпульс розтягнуто на ~0.1 с, тож тіло «приймає» його, а не смикається за один кадр
  bullet(b, imp, at) { const c = this.cfg.shot; this.bul.push({ b, l: qirot(b.q, sub(at, b.p)).slice(), i: imp.slice(), t: 0, T: c.impulsePeriod, k: c.minLeakage }); }
  shot(o) {
    const h = this.h, c = this.cfg.shot, { part, zone, at, dir, k, n, ff } = o, b = h.b[part];
    this.loose = Math.max(this.loose, Math.min(1, c.looseness * k)); this.looseT = 0; this.power += k;
    // різкий поштовх суглобів у напрямку кулі й менший зворотний: внутрішня пара моментів, центр мас не чіпає
    const pr = part === CHEST || part === ABD ? [CHEST, PELVIS, 105] : part === HEAD ? [HEAD, CHEST, 11] : part === PELVIS ? [PELVIS, CHEST, 80] : part < THIGH ? [part, part === UARM || part === UARM + 2 ? CHEST : part - 1, 9] : part % 2 ? [part, part - 1, 26] : [part, PELVIS, 34];
    const r = sub(at, b.p), ax = norm(add(cross(add(r, V(0, 0.08, 0)), dir), V(0, 0.001, 0))), T = pr[2] * Math.min(1.5, k) * c.snapMag; this.pulses.push({ a: h.b[pr[0]], b: h.b[pr[1]], ax: ax.slice(), T, t: 0, d: 0.045 }, { a: h.b[pr[0]], b: h.b[pr[1]], ax: ax.slice(), T: -T * c.unSnapRatio, t: -c.unSnapInterval, d: 0.06 });
    this.look = { b, l: qirot(b.q, r).slice(), far: mad(at, dir, -8).slice() }; this.lookT = 0;
    if (h.harm(k * ({ голова: 1.3, груди: 0.36, живіт: 0.27, таз: 0.22, стегно: 0.14, гомілка: 0.1, рука: 0.08 })[zone], zone)) return;
    if (h.state !== 'stand' || h.stun > 0) return;
    const back = dot(h.vel, h.fwd) < -1.1, pk = (1 - 0.8 * (h.ez || 0)) * c.kneesProb * k * (({ живіт: 0.34, таз: 0.26, стегно: 0.36, гомілка: 0.28, груди: 0.12 })[zone] || 0) * (0.7 + h.pain) * (back ? 0.2 : 1);
    if (this.kneeCd <= 0 && Math.random() < pk) this.send('shotFallToKnees'); else if (!this.K && !this.kp && (this.power > 1.1 || Math.random() < c.staggerProb * k) && zone !== 'рука') this.stagger({ ...this.cfg.staggerFall, dir, speed: Math.min(2.4, 0.85 + 0.45 * this.power + 0.1 * n) });
    void ff;
  }
  pushed(dx, dz, dv) { if (this.h.state === 'stand' && !this.dead && dv > 1.15 && hyp(dx, dz) > 0.4 * dv && !this.kp) this.stagger({ ...this.cfg.staggerFall, dir: [dx, 0, dz], speed: Math.min(2.6, 0.5 + 0.55 * dv) }); }
  stagger(o) {
    const h = this.h; if (h.state !== 'stand' || h.stun > 0) return; let d = o.dir; if (!d) { const a = Math.random() * 6.28; d = [Math.sin(a), 0, Math.cos(a)]; } const l = hyp(d[0], d[2]) || 1; d = [d[0] / l, 0, d[2] / l];
    if (this.stag) { const s = this.stag, x = s.d[0] * s.v + d[0] * o.speed, z = s.d[2] * s.v + d[2] * o.speed, q = hyp(x, z) || 1; d = [x / q, 0, z / q]; o.speed = Math.min(2.8, Math.max(o.speed, q * 0.75)); }
    this.stag = { d, s0: o.speed, v: o.speed, n0: h.steps, N: Math.round(o.maxSteps * (0.55 + 0.6 * Math.random())), red: o.perStepReduction, t: 0, w: (Math.random() - 0.5) * 1.6 };
  }
  kneel(o) {
    const h = this.h; if (h.state !== 'stand' || h.stun > 0 || h.upC[1] < 0.7 || h.com[1] - h.gy < 0.7 || !h.sup) return false; this.stag = null; this.kneeCd = 5;
    this.K = { t: 0, h0: h.b[PELVIS].p[1] - h.gy, one: o.one ?? -1, hold: o.hold || (this.dead ? 0.5 + 0.9 * Math.random() : 0.9 + 1.1 * Math.random() + 1.1 * Math.min(1.4, h.pain)), pl: h.feet.map(f => f.swing ? add(h.sole(f), V(0, 0, 0)).slice() : f.plant.slice()), on: 0, side: Math.random() < 0.5 ? -1 : 1, fwd: Math.random() < 0.6 };
    if (this.K.one >= 0) h.kneePlan(this.K); for (const p of this.K.pl) p[1] = h.w.groundAt(p[0], p[2], h.gy + 0.4, GRD).y; h.go('kneel', 'падає на коліна'); return true;
  }
  die(zone) {
    const h = this.h; if (this.dead) return; this.health = 0; h.release(); if (h.state === 'stand' && zone !== 'голова' && Math.random() < 0.6 && !h.wallBy(0.5) && hyp(h.vel[0], h.vel[2]) < 0.8) { this.dead = true; if (!this.kneel({ hold: 0 })) h.knock(); } else { const W = h.state === 'stand' && zone !== 'голова' && hyp(h.vel[0], h.vel[2]) < 1.6 ? h.wallBy(0.5) : null; if (W && h.fwd[0] * W.n[0] + h.fwd[2] * W.n[2] > 0.3) h.slumpInto(W); } this.dead = true; this.deadT = 0; this.fire = null; this.zap = null; if (h.state !== 'kneel' && h.state !== 'fall') h.knock();
  }

  // ---- щотіку, до контролера стану
  update(dt) {
    const h = this.h, c = this.cfg.shot;
    for (let i = this.bul.length - 1; i >= 0; i--) { const q = this.bul[i], a = q.t ? smooth(0, q.T, q.t) : 0; q.t += dt; const e = q.k * (a ? 0 : 1) + (1 - q.k) * (smooth(0, q.T, q.t) - a), j = mul(q.i, e); q.b.impulse(j, add(q.b.p, qrot(q.b.q, q.l))); for (let k = 0; k < 3; k++) h.pvel[k] += j[k] / h.mass; if (q.b.part === HEAD) set3(h.pv[HEAD], q.b.v); if (q.t >= q.T) this.bul.splice(i, 1); }
    for (let i = this.pulses.length - 1; i >= 0; i--) { const p = this.pulses[i]; p.t += dt; if (p.t < 0) continue; if (p.t > p.d) { this.pulses.splice(i, 1); continue; } const s = p.T * Math.sin(Math.PI * p.t / p.d) * 1.57; for (let k = 0; k < 3; k++) { p.a.t[k] += p.ax[k] * s; p.b.t[k] -= p.ax[k] * s; } }
    this.looseT += dt; this.looseW = this.loose * (1 - smooth(c.weaknessZero, c.weaknessZero + c.weaknessRamp, this.looseT)); if (this.looseT > 1) this.loose = 0;
    this.power = Math.max(0, this.power - dt * 1.1); this.kneeCd -= dt; this.lookT += dt; if (this.lookT > 2.2) this.look = null;
    if (!this.dead) { this.crash(dt); if (this.fire) h.harm(HP.burn * dt, 'груди'); else if (this.zap) h.harm(HP.zap * dt, 'груди'); }
    let pit = 0, roll = 0, dip = 0, legs = 1; this.want = null; this.noTurn = false; this.noHands = false; this.busy = false; this.tuck = Math.max(0, this.tuck - dt * 1.4);
    if (this.dead) { this.deadT += dt; h.calm = 0; this.noHands = this.deadT > 0.9 || h.state === 'down'; this.stag = null; if (h.state === 'stand' || h.state === 'getup') h.knock(); return void this.ease(dt, 0, 0, 0, 0.3); }
    const st = h.state === 'stand';
    // хитання: ноги наздоганяють тіло, яке несе в бік удару; з кожним кроком вони слабші
    if (this.stag) {
      const s = this.stag, n = h.steps - s.n0, u = n / s.N; s.t += dt; s.v = s.s0 * Math.pow(Math.max(0, 1 - Math.max(u, s.t / 4.5)), 0.7);
      if (!st || u >= 1 || s.v < 0.35 || (s.t > 1.2 && hyp(h.vel[0], h.vel[2]) < 0.25) || s.t > 4 - 4.4 * (h.ez || 0)) this.stag = null; else { const a = s.w * dt, x = s.d[0], z = s.d[2]; s.d[0] = x * Math.cos(a) + z * Math.sin(a); s.d[2] = z * Math.cos(a) - x * Math.sin(a); const f = dot(s.d, h.fwd), l = dot(s.d, h.left), e = smooth(0, 0.25, s.t) * s.v; this.want = [s.d[0] * s.v, s.d[2] * s.v]; this.noTurn = true; pit += f * e * (f > 0 ? 0.17 : 0.09); roll -= l * e * 0.12; legs *= Math.max(0.55, 1 - s.red * n); dip += 0.012 * n; h.calm = Math.min(h.calm, 0.5 + 0.4 * u); }
    }
    if (this.kp && this.kp.one >= 0) { const q = this.kp, i = q.one; q.t += dt; legs *= 0.75; dip += 0.10; pit += 0.12; if (!st || q.t > 1.2) this.kp = null; else if (q.t > 0.05 && h.stun <= 0 && (h.feet[i].on || q.t > 0.3)) { if (hyp(h.vel[0], h.vel[2]) > WND.run + 0.3 || !this.kneel(q)) { if (h.lame || q.t > 0.5) { h.why = 'нога підламалась'; h.knock(); this.kp = null; } } else this.kp = null; } }
    if (this.kp && !(this.kp.one >= 0)) { const q = this.kp; q.t += dt; legs *= 0.8; dip += 0.05; pit += 0.1; if (!st || q.t > 2.6) this.kp = null; else if (q.t > q.balanceTime && hyp(h.vel[0], h.vel[2]) < q.maxSpeed && h.feet[0].on && h.feet[1].on && !(h.react > 0)) { this.kp = null; this.kneel(q); } }
    // біль: людина згорблена, поки він не минув
    if (st) { pit += 0.2 * Math.min(1.2, h.pain); dip += 0.035 * Math.min(1, h.pain); }
    // щось важке летить у нас: відхилитись і присісти
    if (st && h.threat && h.threatW > 0 && (!h.threat.im || h.threat.m > 30)) { const b = this.cfg.braceForImpact, w = h.threatW; pit -= dot(h.thr, h.fwd) * b.leanAway * w; roll += dot(h.thr, h.left) * b.leanAway * w; dip += b.crouch * w; }
    // п'яна хода: випадковий нахил, що змінюється, і курс, який пливе
    if (this.drunk > 0) { this.lt -= dt; if (this.lt <= 0) { this.lt = 0.5 + Math.random() * 0.9; const a = Math.random() * 6.28, r = this.drunk * (0.08 + 0.12 * Math.random()); this.tx = Math.cos(a) * r; this.ty = Math.sin(a) * r; } const k = damp(2.2, dt); this.lx += (this.tx - this.lx) * k; this.ly += (this.ty - this.ly) * k; if (st) { pit += this.lx; roll += this.ly; const x = h.want[0], z = h.want[1], s = hyp(x, z); if (s > 0.1 && !this.want) { const a = (Math.sin(h.t * 0.9 + h.noise) * 0.55 + Math.sin(h.t * 2.3) * 0.2) * this.drunk, q = 1 - 0.35 * this.drunk; this.want = [(x * Math.cos(a) + z * Math.sin(a)) * q, (z * Math.cos(a) - x * Math.sin(a)) * q]; } } }
    if (this.writhe > 0 && h.state === 'down') { this.writhe -= dt; this.busy = true; h.pain = Math.max(h.pain, 0.7); }
    if (this.fire) { const F = this.fire; F.t += dt; this.busy = true; if (h.wet) this.fire = null; else if (st && F.t < F.run) { F.at -= dt; if (F.at <= 0) { F.at = 0.5 + Math.random() * 0.6; const home = Math.atan2(-h.com[0], -3 - h.com[2]); F.a += (Math.random() - 0.5) * 2.4; if (hyp(h.com[0], h.com[2] + 3) > 7) F.a = home + (Math.random() - 0.5); } this.want = [Math.sin(F.a) * F.sp, Math.cos(F.a) * F.sp]; h.pain = Math.max(h.pain, 0.25); } else { if (st) h.knock(); if (h.grounded > 0.05 || h.state === 'down') { F.rt += dt; const C = h.b[CHEST], P = h.b[PELVIS], ax = norm(sub(C.p, P.p)), s = Math.sin(F.rt * 2.6) > -0.2 ? 1 : -1, w = dot(C.w, ax), q = clamp((s * 4.5 - w) * 14, -75, 75); for (let k = 0; k < 3; k++) { C.t[k] += ax[k] * q * 0.6; P.t[k] += ax[k] * q * 0.4; } } h.pain = Math.max(h.pain, 0.8); if (F.rt > F.roll || F.t > 14) { this.fire = null; h.calm = Math.min(h.calm, 0.4); } } }
    if (this.zap) { const z = this.zap; z.t += dt; this.noHands = this.busy = true; h.calm = Math.min(h.calm, z.t < 0.45 ? 0.5 : 0.04); dip += 0.05; if (z.t > z.time) { this.zap = null; h.stun = Math.max(h.stun, h.player ? 0.05 : 0.7); h.pain = Math.max(h.pain, h.player ? 0.1 : 0.5); } }
    if (this.slY != null) this.slY = null; if (st && (this.sl || h.pain > 0.6)) h.slumpMind(dt);
    this.ease(dt, pit, roll, dip, legs);
  }
  ease(dt, pit, roll, dip, legs) { const k = damp(9, dt); this.pit += (pit - this.pit) * k; this.roll += (roll - this.roll) * k; this.dip += (dip - this.dip) * k; this.legs += (legs - this.legs) * k; }

  // ---- після контролера стану, перед моторами: правимо цілі суглобів. Повертає множник тонусу
  pose(dt) {
    const h = this.h, J = h.j, set = (i, q, k, d = 1) => h.set(i, q, k, d), st = h.state; let tone = 1;
    if (this.looseW > 0) for (const i of [J_SP1, J_SP2, J_NECK, J_SHO, J_ELB, J_SHO + 2, J_ELB + 2]) { J[i].k *= 1 - 0.8 * this.looseW; J[i].dk *= 1 - 0.5 * this.looseW; }
    if (this.dead) { const e = smooth(0, h.state === 'kneel' ? 2.5 : 1.1, this.deadT), tw = this.deadT < 3 && Math.sin(this.deadT * 23) > 0.93 ? 0.12 : 0; for (const j of J) j.dk *= lerp(1, 1.6, e); return lerp(0.8, 0.035, e) + tw; }
    if (st === 'fall' && !h.grounded && !h.holding) this.highFall(dt, set);
    if (st === 'down' && h.pain > 0.4 && h.stun <= 0 && !this.fire) { // корчиться: згорнутись довкола рани, відштовхуватись п'ятою
      const e = smooth(0.4, 0.8, h.pain), T = h.t, a = Math.sin(T * 1.7 + h.noise), leg = h.wound && h.wound.part >= THIGH ? (h.wound.part >= THIGH + 2 ? 1 : 0) : -1; const sp = 0.30 + 0.16 * a; for (const j of [J_SP1, J_SP2]) set(j, qnlerp(J[j].tq, qmul(qX(sp), qZ(0.12 * Math.sin(T * 1.1))), e), 0.7); set(J_NECK, qmul(qX(0.35 + 0.2 * a), qY(0.3 * Math.sin(T * 0.8))), 0.8);
      for (let i = 0; i < 2; i++) { const c = Math.sin(T * 2.1 + i * 2.6), s = i ? -1 : 1, up = leg < 0 || leg === i; set(J_HIP + i * 2, qnlerp(J[J_HIP + i * 2].tq, qmul(qZ(s * 0.1), qX(up ? -1.15 - 0.25 * a : -0.55 - 0.5 * c)), e), 0.55); set(J_KNE + i * 2, qX(lerp(1, up ? 1.5 + 0.2 * a : 0.9 + 0.7 * c, e)), 0.55); } tone = 1 + 0.7 * e;
    }
    if (this.fire && st === 'stand') { const T = h.t * 11; for (let i = 0; i < 2; i++) { const s = i ? -1 : 1; set(J_SHO + i * 2, qmul(qZ(s * (1.5 + 0.5 * Math.sin(T + i * 2))), qX(-0.5 + 0.7 * Math.cos(T * 1.3 + i))), 1.1); set(J_ELB + i * 2, qX(-0.8 - 0.6 * Math.sin(T * 0.9 + i)), 1); } } else if (this.fire && h.grounded) { for (let i = 0; i < 2; i++) { const s = i ? -1 : 1; set(J_SHO + i * 2, qmul(qZ(-s * 0.1), qX(-0.9)), 0.8); set(J_ELB + i * 2, qX(-2.1), 0.8); set(J_HIP + i * 2, qX(-0.15), 0.5); set(J_KNE + i * 2, qX(0.25), 0.5); } tone = 1.6; }
    if (this.zap) { const z = this.zap, w = z.t * z.rate * 6.283, A = z.largeMag * (0.6 + 0.4 * Math.sin(z.t * 31)), e = smooth(0, 0.08, z.t); for (let i = 0; i < J.length; i++) { const n = Math.sin(w + i * 2.4) * A, m = Math.cos(w * 0.83 + i * 1.7) * A, hinge = J[i].type === 'hinge', arm = i >= J_SHO && i < J_HIP, b = hinge ? qX(arm ? -1.7 + n : clamp(0.2 + n, 0.02, 1)) : arm ? qmul(qZ((i > J_ELB ? -1 : 1) * 0.3 + m * 0.5), qX(-0.6 + n)) : i < 3 ? qmul(qX(-0.12 + n * 0.35), qZ(m * 0.25)) : qmul(qX(-0.1 + n * 0.6), qZ(m * 0.3)); set(i, qnlerp(J[i].tq, b, st === 'stand' && !arm && i >= J_HIP ? 0.25 * e : e), st === 'stand' && i >= J_HIP ? J[i].k : 0.8, 0.9); } tone = st === 'stand' ? 1 : 0.95 / Math.max(0.3, h.tone || 0.5); }
    return tone;
  }
  highFall(dt, set) { // політ: крутить руками й перебирає ногами; перед землею — ноги назустріч або згрупуватись
    const h = this.h, c = this.cfg.highFall, v = -h.vel[1]; if (v < 3.2 || h.stun > 0) return; const alt = Math.max(0, Math.min(h.com[1] - 0.85, h.b[PELVIS].p[1] - 0.8) - h.gy), tti = (-v + Math.sqrt(v * v + 19.62 * alt)) / 9.81, e = smooth(c.prepare, c.prepare * 0.45, tti); if (e <= 0) return; h.prep = 1;
    const up = Math.min(h.upP[1], h.upC[1] + 0.2), feet = smooth(c.foetalLean, c.foetalLean + 0.35, up), J = h.j, mixT = (i, q, k) => set(i, qnlerp(J[i].tq, q, e), lerp(J[i].k, k, e), 1.1);
    for (let i = 0; i < 2; i++) { const s = i ? -1 : 1; mixT(J_HIP + i * 2, qmul(qZ(s * 0.1), qX(lerp(-1.7, -0.42, feet))), 0.7); mixT(J_KNE + i * 2, qX(lerp(2.0, 0.62, feet)), 0.7); mixT(J_SHO + i * 2, feet > 0.5 ? qmul(qZ(s * 0.9), qX(-0.7)) : qmul(qZ(s * 0.3), qmul(qX(-2.1), qY(s * 0.5))), 0.8); mixT(J_ELB + i * 2, qX(feet > 0.5 ? -0.6 : -2.1), 0.8); }
    for (const j of [J_SP1, J_SP2]) mixT(j, qX(lerp(0.5, 0.18, feet)), 0.8); this.tuck = Math.max(this.tuck, e * lerp(1, 0.5, feet));
  }
}
