// @ клас Human: будова, відчуття, влучання, головний цикл update/think
import { Z2, Z3, Z4, V, set3, set4, add, sub, mul, dot, cross, hyp, len, norm, clamp, lerp, smooth, damp, qrot, qirot, qY } from '../core/math.js';
import { SPH, CAP } from '../physics/Shape.js';
import { setREC, Body } from '../physics/Body.js';
import { Joint } from '../physics/Joint.js';
import { FOC, NAP } from '../physics/World.js';
import { TUNE, PELVIS, ABD, CHEST, HEAD, UARM, FARM, THIGH, SHIN, NB, RIG, HIP_Y, KNEE_Y, SHO_Y, ELB_Y, HIP_X, SHO_X, TIP, UP, FELL, PARTS, JD, BRAIN, SEE } from './rig.js';
import { HP, STICKMAN_MOTION } from './STICKMAN_MOTION.js';
import { CLIMB, WND, TMB, WEB } from './config.js';
import { waterAt } from '../level/water.js';

export class Human {
  constructor(world, x, z, yaw, opt = {}) {
    this.w = world; this.opt = opt; this.b = []; this.j = []; this.yaw = yaw; this.y0 = opt.y || 0; this.lo = Z3(); this.hi = Z3(); this.near = []; this.nn = 0;
    const q = qY(yaw).slice(), org = [x, this.y0 + 0.005, z];
    this.bnV = 0; this.carT = this.rideT = this.dropT = this.causeT = -9; this.fr = new Float32Array(13); this.pk = new Float32Array(14); this.ci = [0, 0, 0]; this.nk = this.bnT = 0; this.hitT = -9; this.frA = false; this.cause = ''; this.foc = this.imp = this.tv = this.nap = this.napQ = this.napA = this.napP = this.napS = this.tz = this.bd = this.root = this.rootC = this.pairsUp = this.pairsArm = this.pairsAll = this.selfPairs = this.mass = this.com = this.vel = this.icp = this.vs = this.want = this.vt = this.look = this.state = this.sub = this.st = this.t = this.calm = this.stun = this.noSup = this.gy = this.unstable = this.last = this.dwell = this.lean = this.jolt = this.feet = this.pv = this.pvel = this.arm = this.grab = this.hold = this.shoveT = this.wound = this.woundT = this.jumpT = this.jumpQ = this.jump = this.threat = this.threatW = this.legWeak = this.armOff = this.palm = this.limp = this.pain = this.series = this.rx = this.auto = this.rt = this.brainN = this.bk = this.over = this.nm = this.steps = this.falls = this.fallDir = this.noise = this.fwd = this.left = this.upP = this.upC = this.parked = this.id = this.shown = this.modeT = this.fast = this.onStep = this.onShot = this.onHit = this.player = this.onShoved = this.onGrabbed = this.npc = this.xr = this.xw = this.xd = this.xp = this.carry = this.pu = this.saving = this.roofS = this.noGrab = this.helpless = this.wetN = this.wet = this.towT = this.liftY = this.roof = this.skipProp = this.cl = this.climbCd = this.stagD = this.sup = this.gun = this.aim = this.bdt = this.react = this.stagT = this.vp = this.w0 = this.of = this.bn = this.xn = this.ez = this.xx = this.gt = this.Le = this.Lt = this.Ls = this.leN = this.ltN = this.hasLoad = this.want0_ = this.towing = this.pick = this.pickT = this.dragT = this.saveCd = this.roofK = this.swT = this.gripCd = this.pressT = this.stk = this.slope = this.dn = this.yawS = this.turnA = this.man = this.vr = this.airT = this.gap = this.edge = this.qx = this.qz = this.obx = this.obz = this.hlx = this.hlz = this.hly = this.quiet = this.slick = this.gyv = this.terr = this.climb = this.arc = this.arcv = this.crouch = this.sag = this.adx = this.adz = this.hand2 = this.hr = this.bud0 = this.uI = this.uIi = this.uw = this.sn = this.sup_ = this.grf = this.grt = this.ext = this.hq = this.ik = this.teeter = this.armU = this.rest = this.bad = this.holding = this.bst = this.buoy = this.cand = this.cz = this.cs = this.helper = this.face = this.hurry = this.d = this.easy = this.may = this.slopeT = this.brk = this.gathT = this.dnT = this.gck = this.clk = this.yawV = this.gath = this.agent = this.foe = this.guard = this.kin = this.shp = this.tone = this.ik2 = this.ovh = this.tired = this.tries = this.stuckN = this.slip = this.rise = this.rq = this.fz = this.done = this.thr = this.why = this.grounded = this.slow = this.roll = this.curl = this.lieH = this.hung = this.prep = this.prone = this.rollOver = this.up0 = this.upH = this.uq0 = this.uqc = this.fail = this.gateT = this.al = this.re = this.uf = this.lead = this.u = this.fromKnees = this.uStart = this.nurse = this.solids = this.away = this.dbg = this.gys = this.aidT = this.whyUp = this.xf = this.lastHit = this.hg = this.helped = this.punchCd = this.shoved = this.fired = this.gunU = this.aimD = this.aimB = this.gunCd = this.hits_ = this.waterY = this.swP = this.swG = this.shore = this.stag = this.swK = this.far = this.post = this.thrift = this.gait = this.runS = this.hill = this.gvS = this.gradS = this.gp = this.gpr = this.gpt = this.gpe = this.gpl = this.gpa = this.hop = this.wcap = this.hs = this.hvy = this.hth = this.toss = this.onThrow = this.ko = this.dz = this.kickY = this.lastArm = this.lug = this.lugBy = this.lugP = this.lugT = this.passBy = this.passT = this.lugS = this.lugW = this.lose = this.luck = this.dev = this.xT = this.shv = this.kn = this.kv = this.upW = this.nearL = this.rl = this.mag = this.wpn = this.lob = this.lobCd = this.heave = this.eye = this.nextHit = this.cmb = this.cmbT = this.hv_ = this.onLob = this.onPellet = this.passP = this.passPT = this.rawF = this.lo_ = this.onSwing = this.onPin = this.onReload = this.fgt = this.fp = this.fgT = this.xh = this.wf = this.wl = this.wq_ = this.cmbL = this.ho = this.bkw = this.twa = this.vis = this.flame = this.heat = this.gd = this.gd0 = this.gd1 = this.gw = this.gL = this.kb = this.sw = this.bb = this.rlT = this.go_ = this.lv_ = this.onFire = this.gpo = this.tgT = this.act = this.cat = this.mourn = this.tgt = this.bt = this.spT = this.blk = this.blu = this.blB = this.blh = this.blA = this.blF = this.blL = this.safe = this.hpT = this.dieT = this.trT = this.pp = this.ppT = this.dread = this.sc = this.scT = this.dv = this.hid = this.inj = this.injT = this.injA = this.lame = this.lmp = this.gh = this.ev = this.evCd = this.ct = this.ctF = this.opn = this.pry = this.blT = this.blCd = this.blk0 = this.pok = this.gr = this.grBy = this.grCd = this.rsh = this.kdn = this.mtBy = this.sty = this.mt_ = this.tug = this.kdCd = this.anc = this.kArm = this.gaT = this.bow = this.wa = this.onDraw = this.onLoose = this.spn = this.koAt = this.arB = this.lgB = this.und = this.psh = this.undT = this.undN = this.undD = this.fcF = this.fcT = this.fcP = this.elb = this.elI = this.tmb = this.tmCd = this.gwL = this.gwT = this.zid = this.bp_ = this.sp_ = this.rq_ = this.rc_ = this.pt_ = this.h_ = this.bailT = this.rtT = this.skd = this.jp = undefined; this.dv = this.jp = this.web = this.wbn = null; this.jet = 0; this.ph = null; this.phv = 0; this.hid = null; this.pp = null; this.ppT = 0; this.gh = 1; this.inj = new Float64Array(4); this.bow = this.onDraw = this.onLoose = null; this.wa = Z3(); this.spn = 0; this.koAt = -99; this.arB = this.lgB = this.und = this.elb = this.tmb = this.rd = this.brd = this.shut = this.skd = null; this.elI = 0; this.tmCd = 0; this.psh = this.undT = this.undN = 0; this.undD = 1; this.fcF = null; this.fcT = this.fcP = 0; this.ev = this.ctF = this.pry = this.gr = this.grBy = this.rsh = this.kdn = this.mtBy = null; this.mt_ = null; this.evCd = this.ct = this.opn = this.blCd = this.grCd = this.tug = this.kdCd = this.gaT = 0; this.anc = this.kArm = null; this.blT = 9; this.sty = ''; this.injT = new Float64Array(4); this.injA = false; this.lame = 0; this.dread = this.sc = null; this.scT = 0; this.safe = this.hpT = this.dieT = 0; this.trT = -9; this.spT = 0; this.blk = false; this.blu = this.blB = 0; this.blh = this.blF = this.blL = null; this.blA = 0; this.bt = null; this.act = this.cat = this.nurse = this.tgt = null; this.mourn = false; this.foc = true; this.imp = 0.1; this.tv = Z3(); this.bd = true; this.nap = 0; this.napQ = this.napA = 0.1; this.napQ = this.napA = 0; this.tz = -0.5; this.tz = -1; this.napP = new Float64Array(NB * 7); this.napS = []; PARTS.forEach((P, i) => { const b = new Body(P[0], P[2]); b.human = this; b.part = i; b.bind = P[1]; b.place(add(org, qrot(q, P[1])), q); this.b.push(b); world.addBody(b); });
    const cap = (i, a, b, r, o) => { const c = PARTS[i][1]; this.b[i].add(CAP, { a: sub(a, c).slice(), b: sub(b, c).slice(), r, mu: 0.65, ...o }); };
    const sph = (i, a, r, o) => this.b[i].add(SPH, { a: sub(a, PARTS[i][1]).slice(), r, mu: 0.65, ...o });
    const rt = RIG.rTorso; cap(0, V(-0.03, 0.955, 0), V(0.03, 0.955, 0), rt); cap(1, V(0, 1.10, 0), V(0, 1.14, 0), rt - 0.004);
    cap(2, V(0, 1.24, 0), V(0, 1.38, 0), rt); cap(2, V(-SHO_X + 0.05, SHO_Y - 0.01, 0), V(SHO_X - 0.05, SHO_Y - 0.01, 0), 0.06); this.b[2].shapes[1].clav = true; sph(3, V(0, RIG.headY, 0), RIG.headR);
    for (const s of [1, -1]) {
      const k = s > 0 ? 0 : 2, sx = s * SHO_X, hx = s * HIP_X, ra = RIG.rArm, rl = RIG.rLeg;
      cap(UARM + k, V(sx, SHO_Y - 0.02, 0), V(sx, ELB_Y + 0.03, 0), ra); cap(FARM + k, V(sx, ELB_Y - 0.02, 0), V(sx, RIG.handY, 0), ra);
      cap(THIGH + k, V(hx, HIP_Y - 0.05, 0), V(hx, KNEE_Y + 0.03, 0), rl + 0.006); cap(SHIN + k, V(hx, KNEE_Y - 0.03, 0), V(hx, TIP + 0.05, 0), rl - 0.004);
      sph(SHIN + k, V(hx, TIP, 0), TIP, { foot: true, mu: 1.25 }); // опорний кінець ноги
    }
    for (const d of JD) {
      const o = { ...d.o, la: sub(d.at, PARTS[d.p][1]).slice(), lb: sub(d.at, PARTS[d.c][1]).slice() };
      const j = new Joint(this.b[d.p], this.b[d.c], o); j.d = d; j.tq = Z4(); j.prev = Z4(); j.weak = 0; this.j.push(j); world.addJoint(j);
    }
    // два «кореневі» мотори до світу: допоміжний момент рівноваги
    this.root = world.addJoint(new Joint(world.ground, this.b[PELVIS], { type: 'motor' }));
    this.rootC = world.addJoint(new Joint(world.ground, this.b[CHEST], { type: 'motor' }));
    // пари самозіткнень: руки/ноги проти тулуба
    const S = (a, l) => l.map(i => [this.b[a], this.b[i]]), rF = FARM + 2, rT = THIGH + 2, rS = SHIN + 2;
    const arms = [...S(UARM, [0, 1, 2]), ...S(UARM + 2, [0, 1, 2]), ...S(FARM, [0, 1, 2, 3, THIGH, rT, rF]), ...S(rF, [0, 1, 2, 3, THIGH, rT])]; this.pairsUp = [...arms, ...S(THIGH, [rT]), ...S(SHIN, [rS, rT]), ...S(rS, [THIGH])]; this.pairsArm = arms;
    this.pairsAll = this.pairsUp; this.selfPairs = this.pairsUp;
    this.mass = this.b.reduce((s, b) => s + b.m, 0);
    this.com = Z3(); this.vel = Z3(); this.icp = Z3(); this.vs = Z3();
    this.tk = this.mem = null; /* мова: sim/simTalk.js, пам'ять: sim/simMind.js */ this.want = Z2(); this.vt = Z2(); this.look = null; this.state = 'stand'; this.sub = 'idle'; this.st = 0; this.t = Math.random() * 10;
    this.calm = 1; this.stun = 0; this.noSup = 0; this.gy = this.y0; this.unstable = 0; this.last = 0; this.dwell = 0; this.lean = Z2(); this.jolt = 0;
    this.feet = [1, -1].map((s, i) => ({ i, s, b: this.b[SHIN + i * 2], plant: [x, this.y0, z], yaw, swing: false, t: 0, T: 0.35, from: Z3(), to: Z3(), y0: yaw, y1: yaw, pos: Z3(), since: 1, gb: world.ground, lift: 0, fz: 0, rate: 1, ex: 0, ez: 0, nx: 0, nz: 0, ny: this.y0, tick: 0, need: 0, moving: false, set: null , on: undefined, err: undefined, mu: undefined, over: undefined, F: undefined, lx: undefined, scuff: undefined, edge: undefined, wall: undefined, nb: undefined, lz: undefined, goal: undefined, lost: undefined, wk: undefined, low: undefined, clr: undefined, hgt: undefined, hgtT: undefined, cx: undefined, cy: undefined, cl: undefined, cn: undefined, rem: undefined, pol: undefined, kk: undefined, ext: undefined}));
    for (const f of this.feet) set3(f.plant, add(org, qrot(q, V(f.s * HIP_X, 0, 0))));
    this.pv = this.b.map(() => Z3()); this.pvel = Z3(); this.arm = [0, 1].map(() => ({ w: 0, t: Z3(), q: Z4(), e: 0, wound: 0 }));
    this.grab = false; this.hold = [null, null]; this.shoveT = 0; this.wound = null; this.woundT = 0; this.jumpT = this.jumpQ = 0; this.jump = false; this.threat = null; this.threatW = 0; this.legWeak = Z2(); this.armOff = Z2(); this.palm = [{ p: Z3(), on: false }, { p: Z3(), on: false }]; this.limp = Z2(); this.pain = 0; this.series = 0; this.rx = null; this.auto = Z2(); this.rt = 9;
    this.brainN = 2; this.bk = world.humans.length & 1; this.over = 0; this.nm = new STICKMAN_MOTION(this); this.steps = 0; this.falls = 0; this.fallDir = [0, 0, 1]; this.noise = Math.random() * 100;
    this.measure(1 / 120);
    set3(this.pvel, this.vel);
  }
  isHand(p) { return p === FARM || p === FARM + 2; }
  tip(b, y) { return add(b.p, qrot(b.q, V(0, y - PARTS[b.part][1][1], 0))); } // кінець руки або ноги
  sole(f) { const t = this.tip(f.b, TIP); t[1] -= TIP; return t; }
  hand(i) { return this.tip(this.b[FARM + i * 2], RIG.handY); }
  bounds() {
    this.bd = false;
    const lo = this.lo, hi = this.hi; lo[0] = lo[1] = lo[2] = 1e9; hi[0] = hi[1] = hi[2] = -1e9;
    for (const b of this.b) for (const s of b.shapes) for (let i = 0; i < 3; i++) { if (s.lo[i] < lo[i]) lo[i] = s.lo[i]; if (s.hi[i] > hi[i]) hi[i] = s.hi[i]; }
  }
  teleport(x, y, z, yaw) {
    if (this.nap) this.rouse();
    this.ev = this.pry = this.rsh = this.kdn = null; this.ct = this.opn = 0; this.xp = this.xd = this.xw = this.xr = 0; this.saving = this.pu = this.carry = null; this.liftY = this.towT = this.wet = this.wetN = this.helpless = this.noGrab = this.roofS = 0; this.roof = 9; for (const a of [this.Le, this.Lt, this.leN, this.ltN, this.Ls]) a && a.fill(0);
    this.unboard(); this.unride(); this.shut = null; const q = qY(yaw).slice(), org = [x, y + 0.01, z]; this.release(); this.unseize(); if (this.grBy) { this.grBy.unseize(); this.grBy = null; } if (this.mt_) { const m = this.mt_; this.mt_ = null; if (m.f.mtBy === this) m.f.mtBy = null; } if (this.mtBy) { this.mtBy.unmount(); this.mtBy = null; } this.kdn = this.anc = this.elb = this.tmb = this.arB = this.lgB = this.und = this.passBy = this.fcF = null; this.psh = this.undT = this.fcT = 0; this.unhang(); this.ungrip(0); this.ungrip(1); this.cl = null; this.climbCd = 0;
    this.b.forEach((b, i) => { b.v.fill(0); b.w.fill(0); b.place(add(org, qrot(q, PARTS[i][1])), q); this.pv[i].fill(0); }); this.pvel.fill(0);
    this.yaw = yaw; this.vt[0] = this.vt[1] = 0; this.state = 'stand'; this.calm = 1; this.stun = 0; this.gy = y; this.noSup = 0; this.woundT = 0; this.legWeak.fill(0); this.armOff.fill(0); this.limp.fill(0); this.inj.fill(0); this.injA = false; this.lame = 0; this.pain = 0; this.unbreak(); this.rx = null; this.stagD = 0; this.over = 0; this.sup = 0; this.nm.reset(); if (this.jp !== null) this.jp.thr = this.jp.held = 0; if (this.web !== null) this.webHome(); if (this.wbn !== null) this.unwrap();
    for (const f of this.feet) { f.swing = false; f.yaw = yaw; set3(f.plant, add(org, qrot(q, V(f.s * HIP_X, 0, 0)))); }
    for (const j of this.j) { j.mi.fill(0); j.pi.fill(0); for (const r of j.rows) r.acc = 0; }
  }

  // єдине місце, де віднімається здоров'я: k — частка повного, zone — куди, m — наскільки це небезпечніше для гравця, ніж звичайна шкода
  harm(k, zone, m = 1) {
    const n = this.nm, S = this.w.sim; if (!TUNE.mortal || !S || n.dead || this.off || this.safe > 0 || !(k > 0) || (S.test && !S.test.T.life)) return false;
    this.hpT = 0; n.health -= k * (this.player ? HP.me * m : 1); if (n.health > 0) return false; if (this.kin) S.free(this); this.dieT = 0; if (this.player ? this.vis === 1 && this.gun : this.gun && this.npc && this.npc.dl) S.dropGun(this); n.die(zone); if (this.player) S.emit('died', this.w.time - this.causeT < 1 ? this.cause : ''); return true;
  }
  // ---------------------------------------------------------------- датчики
  measure() {
    const c = this.com, v = this.vel; c.fill(0); v.fill(0);
    for (const b of this.b) for (let i = 0; i < 3; i++) { c[i] += b.p[i] * b.m; v[i] += b.v[i] * b.m; }
    for (let i = 0; i < 3; i++) { c[i] /= this.mass; v[i] /= this.mass; }
    this.fwd = [Math.sin(this.yaw), 0, Math.cos(this.yaw)]; this.left = [Math.cos(this.yaw), 0, -Math.sin(this.yaw)];
    this.upP = qrot(this.b[PELVIS].q, UP).slice(); this.upC = qrot(this.b[CHEST].q, UP).slice();
  }
  sense(dt) {
    // різка зміна швидкості центра мас = удар; він з'їдає «самовладання» (calm)
    const pv = this.pvel; if (this.state === 'web') { const a = this.web.a, h = this.pv[HEAD]; for (let i = 0; i < 3; i++) { pv[i] += a[i] * dt; h[i] += a[i] * dt; } } /* розгін, який дають нитка й м'язи, — не удар */ const soft_ = this.state === 'web' ? WEB.hurt : 1, dv = (hyp(this.vel[0] - pv[0], this.vel[1] - pv[1], this.vel[2] - pv[2]) - (this.pu && this.pu.spin && this.pu.hit ? 0.9 : 0.24)) * soft_; const E = this.dv !== null && this.dv.go || this.tmb !== null && this.tmb.go || this.rsh && this.rsh.on ? Math.max(0.8, this.ez || 0) : this.ez || 0; { const q = this.shv || (this.shv = Z2()), e = Math.exp(-dt / FELL.mem); q[0] *= e; q[1] *= e; if (dv > 0 && this.state === 'stand') { const x = this.vel[0] - pv[0], z = this.vel[2] - pv[2], l = hyp(x, z), u = hyp(pv[0], pv[2]), o = u > 0.5 && l > 1e-6 ? smooth(0.3, 0.8, -(x * pv[0] + z * pv[2]) / (u * l)) * smooth(u * 1.6, u, l) : 0, k = l > 0.24 ? (1 - 0.1 / l) * (1 - o * lerp(0.7, 1, E)) : 0; q[0] += x * k; q[1] += z * k; } /* сам набіг на перешкоду: це не поштовх, руки й ноги вже чекають удару */ } { const q = this.kv || (this.kv = [0, 0, 0, 0]); let k = (this.kn || 0) * Math.exp(-dt / 0.12); for (const f of this.feet) { const b = f.b, o = f.i * 2, d = hyp(b.v[0] - q[o], b.v[2] - q[o + 1]); q[o] = b.v[0]; q[o + 1] = b.v[2]; if (!f.swing && f.since > 0.06 && this.state === 'stand') k = Math.max(k, smooth(FELL.k0, FELL.k1, d) * (this.feet[1 - f.i].on ? 0.5 : 1)); } this.kn = k; } /* опору вибили: різкий удар по нозі, що вже стоїть */ const soft = 1 - 0.8 * E * smooth(5.5, 3.2, dv); let d = soft * Math.max(0, dv) * (this.state === 'stand' ? 0.17 : this.state === 'kneel' ? 0.05 : 0.3); if (dv > 1.15 + 1.7 * E && this.jumpT <= 0) this.nm.pushed(this.vel[0] - pv[0], this.vel[2] - pv[2], dv); if (TUNE.mortal && dv > 3.4) { this.nm.health -= (dv - 3.4) * (this.nm.flu > 0 ? 0.07 : 0.16) * (this.nm.cush > 0 ? this.nm.soft : 1); if (this.nm.health <= 0) this.nm.die(); } set3(pv, this.vel);
    const H = this.b[HEAD].v, hv = this.pv[HEAD], hj = hyp(H[0] - hv[0], H[1] - hv[1], H[2] - hv[2]) * soft_; set3(hv, H);
    if (hj > 2.2 + 2 * E) { d += (hj - 2.2 - 2 * E) * 0.12; if (hj > 6.5 + 4 * E) this.stun = Math.max(this.stun, Math.min(2.2, (hj - 5 - 4 * E) * 0.35) * (1 - 0.5 * E)); }
    if (dv > 0.06 && this.state === 'stand' && this.jumpT <= 0) this.react = Math.max(this.react || 0, (0.07 + 0.05 * Math.random()) * (1 - 0.7 * E) / TUNE.reflex); // мозок ще не знає про удар
    if (dv > 0.3 + 1.4 * E && this.state === 'stand') { this.stagT = 0; this.stagD = Math.max(this.stagD || 0, (0.6 + Math.random() * 1.2) * (1 - 0.6 * E)); } // хитання: тіло щосили бореться, але сил вистачає ненадовго
    this.stagT = (this.stagT ?? 9) + dt; if (this.stagT > this.stagD) this.stagD = 0;
    this.jolt = d; if (d > 0) this.calm = Math.max(0, this.calm - d);
    this.stun = Math.max(0, this.stun - dt * (1 + 1.2 * E));
    if (this.ko > 0) { this.ko -= dt; if (this.ko > 0) { this.stun = Math.max(this.stun, 0.4); if (this.state === 'stand') this.knock(); } } this.dz = Math.max(0, (this.dz || 0) - 0.06 * dt);
    if (!this.stun) this.calm = Math.min(1, this.calm + dt * (this.state === 'stand' ? 0.42 : 0.4) * (1 + 2.6 * E) * TUNE.recover);
    this.woundT = Math.max(0, this.woundT - dt);
    for (const j of this.j) j.weak = Math.max(0, j.weak - dt * 1.6);
    for (let i = 0; i < 2; i++) { this.legWeak[i] = Math.max(0, this.legWeak[i] - dt * 1.1); this.armOff[i] = Math.max(0, this.armOff[i] - dt); this.limp[i] = Math.max(0, this.limp[i] - dt * 0.09 * (1 + 2.5 * E) * TUNE.recover); } if (this.injA) this.injTick(dt);
    this.pain = Math.max(0, this.pain - dt * 0.11 * (1 + 2.5 * E) * TUNE.recover); if (this.rx && (this.rx.t += dt) > this.rx.d) this.rx = null;
    // сприйнята швидкість: під час затримки лишається старою, потім швидко наздоганяє
    this.react = Math.max(0, (this.react || 0) - dt); const vp = this.vp || (this.vp = this.vel.slice()), pr = this.react > 0 ? 0 : damp((this.calm > 0.9 ? 90 : 32) * (1 - 0.75 * this.nm.drunk), dt); for (let i = 0; i < 3; i++) vp[i] += (this.vel[i] - vp[i]) * pr;
    // капчер-поінт: де треба поставити ногу, щоб зупинитись
    const h = Math.max(0.4, this.com[1] - this.gy), k = Math.sqrt(h / 9.81), I = this.icp;
    this.w0 = 1 / k; I[0] = this.com[0] + (vp[0] - this.vs[0]) * k; I[2] = this.com[2] + (vp[2] - this.vs[2]) * k; I[1] = this.gy; if (this.hasLoad) { I[0] += this.Ls[0]; I[2] += this.Ls[1]; }
  }
  // Влучання. Реакція залежить від зони, боку та від того, котре це влучання поспіль.
  hit(part, at, imp) {
    const b = this.b[part], J = len(imp), n = this.series = this.w.time - (this.lastHit ?? -9) < 1.4 ? Math.min(6, this.series + 1) : 0; this.lastHit = this.w.time; const mv = part === HEAD ? 0.5 : 1; this.nm.bullet(b, mul(imp, mv), at); this.react = Math.max(this.react || 0, 0.06 + 0.04 * Math.random());
    const k = J / 95 * (1 + 0.3 * n), dir = norm(V(imp[0], 0, imp[2])), side = dot(sub(at, this.b[CHEST].p), this.left), ff = dot(dir, this.fwd), arm = part >= UARM && part < THIGH ? (part >= UARM + 2 ? 1 : 0) : -1, leg = part >= THIGH ? (part >= THIGH + 2 ? 1 : 0) : -1;
    const zone = part === HEAD ? 'голова' : part === CHEST ? 'груди' : part === ABD ? 'живіт' : part === PELVIS ? 'таз' : arm >= 0 ? 'рука' : part % 2 ? 'гомілка' : 'стегно';
    for (const j of this.j) if (j.B === b || j.A === b) j.weak = Math.min(1, j.weak + (arm >= 0 ? 1.4 : 0.6) * k);
    this.pain = Math.min(1.6, (this.pain || 0) + k * ({ голова: 0.4, груди: 0.24, живіт: 0.26, таз: 0.2, рука: 0.1, стегно: 0.2, гомілка: 0.16 })[zone]);
    // що робить тіло: tw — розворот плечей, pit — згин, roll — нахил убік, dip — підкошені ноги
    const r = this.rx = { zone, t: 0, d: 0.7, tw: 0, pit: 0, roll: 0, dip: 0, neck: Z2(), both: false, n };
    if (zone === 'голова') { r.d = 0.55; r.neck = [ff * 0.9 * Math.min(1.3, k), dot(dir, this.left) * -0.7 * Math.min(1.3, k)]; r.pit = ff * 0.25; r.dip = 0.06; if (Math.random() < 0.22 * k + 0.12 * n) this.stun = Math.max(this.stun, 0.5 + 0.7 * Math.random() * k); }
    if (zone === 'груди') { r.d = 0.75; r.tw = clamp(side * 7, -1, 1) * -ff * 0.65 * Math.min(1.4, k); r.pit = ff * 0.3 * Math.min(1.4, k); r.dip = 0.05; }
    if (zone === 'живіт') { r.d = 1.7; r.pit = 0.72 * Math.min(1.2, k); r.dip = 0.14; r.both = true; }
    if (zone === 'таз') { r.d = 0.9; r.pit = 0.35; r.roll = Math.sign(side || 1) * 0.25; r.dip = 0.1; }
    if (arm >= 0) { r.d = 0.9; r.tw = (arm ? -1 : 1) * -ff * 0.5; this.armOff[arm] = Math.min(2.2, this.armOff[arm] + 1.1 * k); if (this.hold[arm]) this.drop(arm); }
    if (leg >= 0) { const th = zone === 'стегно'; this.legWeak[leg] = Math.min(1, this.legWeak[leg] + (th ? 0.85 : 0.65) * k); this.limp[leg] = Math.min(1, this.limp[leg] + (th ? 0.7 : 0.5) * k); r.d = 0.7; r.dip = th ? 0.2 : 0.1; r.pit = 0.3; r.roll = (leg ? -1 : 1) * -0.22; if (!th && this.feet[leg].swing) this.legWeak[leg] = 1; }
    this.calm = Math.max(0, this.calm - (0.24 * k + 0.05 * n) * (1 - 0.55 * (this.ez || 0))); this.stagT = 0; this.stagD = Math.max(this.stagD || 0, 0.6 + Math.random() * 0.9);
    if (this.pain > 1 + 0.4 * (this.ez || 0) && Math.random() < 0.5) this.calm = Math.min(this.calm, 0.04); // назбиралося
    this.wound = { b, l: qirot(b.q, sub(at, b.p)).slice(), part, both: r.both }; this.woundT = 2.4 + 1.6 * Math.random();
    this.nm.shot({ part, zone, at, dir, k, n, ff }); this.maim(part, J / 80 * WND.gun * (part === SHIN || part === SHIN + 2 || part === FARM || part === FARM + 2 ? 0.9 : 1));
  }
  rootSet(R, q, kp, kd, t) { set4(R.qt, q); R.kp = kp; R.kd = kd; R.tmax = t; }

  // ---------------------------------------------------------------- головний тік
  sleep(v) { if (this.nap) this.rouse(); for (const b of this.b) { b.asleep = v; b.still = 0; } }
  rouse() { if (!this.nap) return; this.nap = 0; this.napQ = 0; this.napA = 0; for (const b of this.b) { b.asleep = false; b.still = 0; b.touch = 0; b.updJ(); } this.w.woke.push(this); }
  napOk() { // чи можна не рахувати його взагалі
    const n = this.nm; return this.state === 'down' && (this.ko > NAP.ko || n.dead) && !this.player && !this.held && this.wbn === null && !this.lugBy && !this.lug && !this.off && !this.kin && !this.holding && !this.carry && !this.towing && !this.saving && !n.fire && !n.zap && !n.bul.length && !n.pulses.length && (n.dead || !n.busy) && waterAt(this.com[0], this.com[2]) < this.com[1] - 0.45;
  }
  napWatch(dt) { // чи справді завмер: жодна частина тіла не зсунулась на 6 мм довше ніж NAP.t
    if ((this.napA += dt) < 0.06) return; const d = this.napA; this.napA = 0; const P = this.napP, B = this.b; let mv = 0; for (let i = 0, o = 0; i < NB; i++, o += 7) { const b = B[i], p = b.p, q = b.q, v = b.v, w = b.w; mv = Math.max(mv, hyp(p[0] - P[o], p[1] - P[o + 1], p[2] - P[o + 2]) + 0.4 * (1 - Math.abs(q[0] * P[o + 3] + q[1] * P[o + 4] + q[2] * P[o + 5] + q[3] * P[o + 6])), (len(v) + len(w) * 0.1 - 0.12) * 0.1); }
    if (mv > 0.006) { this.napQ = 0; for (let i = 0, o = 0; i < NB; i++, o += 7) { const p = B[i].p, q = B[i].q; P[o] = p[0]; P[o + 1] = p[1]; P[o + 2] = p[2]; P[o + 3] = q[0]; P[o + 4] = q[1]; P[o + 5] = q[2]; P[o + 6] = q[3]; } return; }
    if ((this.napQ += d) < NAP.t) return; this.napQ = 0; const w = this.w, L = this.napS; L.length = 0; let on = 0;
    for (const j of w.joints) if (j.on && (j.A.human === this) !== (j.B.human === this) && j.A.im && j.B.im) return; // хтось тримає
    for (const c of w.cache.values()) { const a = c.A.human === this, b = c.B.human === this; if (a === b) continue; const o = a ? c.B : c.A; if (o.post) return; if (c.max > 0) on++; if (!o.im && !o.moving) continue; if (!L.some(q => q.b === o)) L.push({ b: o, x: o.p[0], y: o.p[1], z: o.p[2] }); }
    if (!on) return; this.nap = 1; for (const b of B) { b.asleep = true; b.touch = 0; b.load = 0; b.v.fill(0); b.w.fill(0); b.f.fill(0); b.t.fill(0); b.J.fill(0); } this.vel.fill(0); this.pvel.fill(0); for (const v of this.pv) v.fill(0); this.xn = 0; if (this.of) this.of.fill(0);
  }
  napStep(dt) { // лише годинники; true — спить далі
    this.t += dt; this.st += dt; if (this.ko > 0) this.ko -= dt; this.dz = Math.max(0, (this.dz || 0) - 0.06 * dt); this.pain = Math.max(0, this.pain - dt * 0.11 * TUNE.recover); this.woundT = Math.max(0, this.woundT - dt); if (this.nm.dead) this.nm.deadT += dt;
    let ok = this.napOk(); for (const q of this.napS) { const p = q.b.p, x = p[0] - q.x, y = p[1] - q.y, z = p[2] - q.z; if (x * x + y * y + z * z > 1.5e-4) ok = false; } if (!ok) this.rouse(); return ok;
  }
  recForce(b, f, at) { const L = this.xf || (this.xf = []), q = L[this.xn] || (L[this.xn] = { b: null, f: Z3(), t: Z3() }); this.xn++; q.b = b; set3(q.f, f); if (at) set3(q.t, cross(sub(at, b.p), f)); else q.t.fill(0); }
  replay() { // повторити сили останньої думки
    const O = this.of; for (let i = 0, o = 0; i < NB; i++, o += 6) { const f = this.b[i].f, t = this.b[i].t; f[0] += O[o]; f[1] += O[o + 1]; f[2] += O[o + 2]; t[0] += O[o + 3]; t[1] += O[o + 4]; t[2] += O[o + 5]; }
    for (let i = 0; i < this.xn; i++) { const q = this.xf[i], b = q.b; if (b.asleep) b.wake(); for (let k = 0; k < 3; k++) { b.f[k] += q.f[k]; b.t[k] += q.t[k]; } }
  }
  update(dt) {
    if (this.nap) { if (this.napStep(dt)) return; } else if (this.state === 'down' && this.napOk()) { this.napWatch(dt); if (this.nap) return; } else this.napQ = 0;
    this.t += dt; this.st += dt; this.bdt = (this.bdt || 0) + dt; this.measure(); this.sense(dt); this.boneTick(dt); const n = BRAIN[this.state] && !this.player && !(this.state === 'stand' && (this.calm < 0.75 || this.nm.stag || this.noSup > 0 || this.airT > 0 || this.feet[0].gb.moving || this.feet[1].gb.moving || this.feet[0].gb.im || this.feet[1].gb.im || (this.hurry = Math.max(0, (this.hurry || 0) - dt, this.pu || this.react > 0 ? 0.4 : 0)) > 0)) ? this.tz >= 0 && this.st > 0.5 && this.state === 'down' ? 4 : this.brainN : this.thrift && !this.player && this.state === 'stand' && this.calm > 0.6 && !(this.hurry > 0 || this.noSup > 0 || this.airT > 0) ? 2 : 1; const W = this.w, V = this.vel, U = this.tv, jolt = n > 1 && this.state === 'stand' && hyp(V[0] - U[0], V[1] - U[1], V[2] - U[2]) > FOC.jolt, ex = !jolt && this.bk + 1 === n && n > 1 && this.calm > 0.9 && W.thk >= W.thq && this.state === this.bst && !this.jump; W.ths += 1 / n; /* черга: спокійний, якому пора думати в людний тік, думає на тік пізніше — і далі вже не збігається з іншими */ // гравець і той, хто збитий з рівноваги, думають на повну
    if ((++this.bk < n || ex) && !jolt && this.state === this.bst && !this.jump) return this.replay(); W.thk++; U[0] = V[0]; U[1] = V[1]; U[2] = V[2];
    const O = this.of || (this.of = new Float64Array(NB * 6)), bd = this.bdt; this.bdt = this.bk = 0; this.bn = n; this.xn = 0; for (let i = 0, o = 0; i < NB; i++, o += 6) { const f = this.b[i].f, t = this.b[i].t; O[o] = f[0]; O[o + 1] = f[1]; O[o + 2] = f[2]; O[o + 3] = t[0]; O[o + 4] = t[1]; O[o + 5] = t[2]; }
    setREC(this); try { this.think(bd); } finally { setREC(null); } this.bst = this.state; for (let i = 0, o = 0; i < NB; i++, o += 6) { const f = this.b[i].f, t = this.b[i].t; O[o] = f[0] - O[o]; O[o + 1] = f[1] - O[o + 1]; O[o + 2] = f[2] - O[o + 2]; O[o + 3] = t[0] - O[o + 3]; O[o + 4] = t[1] - O[o + 4]; O[o + 5] = t[2] - O[o + 5]; }
  }
  think(dt) {
    this.ez = this.player && !this.nm.drunk ? TUNE.arcade : 0;
    this.reflexes(dt); this.nm.update(dt); const want0 = this.want; this.assist(dt); if (this.nm.want && !this.towing) { const q = this.nm.want, e = this.nm.stag ? 0.6 * this.ez : 0; this.want = e && hyp(want0[0], want0[1]) > 0.1 ? [lerp(q[0], want0[0], e), lerp(q[1], want0[1], e)] : q; } if (FELL.on && this.state === 'stand' && !this.lug && !this.lugP && (!this.pu || this.pu.hit) && hyp(this.want[0], this.want[1]) < 0.15) for (const o of this.w.humans) if (o !== this && o.state === 'getup' && !o.off) { const x = this.com[0] - o.com[0], z = this.com[2] - o.com[2], l = hyp(x, z); if (l < FELL.near && Math.abs(this.gy - o.gy) < 0.6) { const k = 1.1 / Math.max(l, 0.05); this.want = l > 0.05 ? [x * k, z * k] : [-this.fwd[0], -this.fwd[2]]; } } this.trySwim(dt); if (this.jp !== null) this.jetTick(dt); if (this.web !== null) this.webTick(dt);
    for (const b of this.b) { b.gdrag = 0; b.angDamp = 0.15; } if (this.ko > 0 && this.holding) this.release();
    this.rootSet(this.root, this.root.qt, 0, 0, 0); this.rootSet(this.rootC, this.rootC.qt, 0, 0, 0);
    for (const b of this.b) b.noStatic = b.noTruck = false; { const s = this.state, c = s === 'climb' ? (this.cl && this.cl.kind === 'over' ? CLIMB.glideOver : this.cl && this.cl.kind === 'astride' ? CLIMB.glideAst : this.cl && this.cl.held ? CLIMB.glideHang : CLIMB.glide) : s === 'stand' ? 260 : 0, y = s === 'climb' ? -99 : this.gy + 0.5; for (let i = THIGH; i < NB; i++) { this.b[i].glide = c; this.b[i].gTop = y; } } for (const f of this.feet) f.b.shapes[0].ghost = this.b[THIGH + f.i * 2].shapes[0].ghost = this.state === 'stand' && this.calm > 0.55 && !f.wall; // поки баланс під контролем, гомілка не чіпляє ребра сходинок, стоїть лише кінчик
    this.selfPairs = this.state === 'stand' || this.state === 'getup' || this.state === 'kneel' ? this.pairsUp : this.state === 'climb' || this.state === 'hang' || this.state === 'ride' ? this.pairsArm : this.pairsAll;
    if (this.passBy || this.arB) this.apart(dt); if (this.state === 'down' || this.state === 'fall' && this.grounded > 0.05) this.undTick(dt); else if (this.und !== null) { this.und = null; this.undT = 0; }
    if (this.wbn !== null && this.webTied(dt)) { this.want = want0; return; }
    switch (this.state) {
      case 'hang': this.hanging(dt); break;
      case 'swim': this.swimming(dt); break;
      case 'fly': this.flying(dt); break;
      case 'web': this.webbing(dt); break;
      case 'ride': this.riding(dt); break;
      case 'stand': if (this.vel[1] < -TMB.land[0] && this.tumbleDrop()) { this.fall(dt); break; } if (this.tmb !== null) { if (this.tmb.go) this.tmb = null; else if (this.tmb.t >= this.tmb.prep) { this.tumbleGo(); this.fall(dt); break; } } if (this.dv !== null) { if (this.dv.go) this.dv = null; else { this.diveStep(dt); if (this.state === 'fall') { this.fall(dt); break; } } } if (this.tryGrip(dt)) this.hanging(dt); else if (this.brd === null && this.tryClimb(dt)) this.climbing(dt); else this.stand(dt); break;
      case 'climb': this.climbing(dt); break;
      case 'fall': if (this.tryGrip(dt)) this.hanging(dt); else if (this.holding && this.tryHang()) this.climbing(dt); else this.fall(dt); break;
      case 'down': this.down(dt); break;
      case 'getup': this.getup(dt); break;
      case 'kneel': this.kneel(dt); break;
    }
    this.want = want0;
    this.hands(dt);
  }
  go(s, sub = '') { if (this.rd !== null && s !== 'ride') this.unride(); if (this.nm.K && this.nm.K.wall) { this.feet[0].b.shapes[1].mu = this.feet[1].b.shapes[1].mu = 1.25; if (s !== 'kneel') this.nm.K.wall = false; } if (this.nap) this.rouse(); this.state = s; this.sub = sub; this.st = 0; if (s === 'fall') { this.falls++; this.grounded = 0; this.slow = 0; } }
  unhang() { if (this.hg) { for (let k = 0; k < 4; k++) this.offGrip(k); this.hg = null; this.gripCd = 0.9; } }
  knock() { if (this.rd !== null && (!this.rd.v.T.two || this.rd.v.T.fly) && this.rd.v.Y[1] > 0.4) return; /* кабіна захищає */ this.unhang(); if (this.cl) { this.ungrip(0); this.ungrip(1); this.cl = null; this.climbCd = 1.2; } if (this.state !== 'fall' && this.state !== 'down') this.go('fall', 'падіння'); this.calm = Math.min(this.calm, 0.15); }

  // загроза: щось важке швидко летить у нас
  sees(p, c = SEE.eye) { // чи в полі зору точка p: кут від того, куди зараз повернута голова (без голови — корпус)
    const H = this.b[HEAD], f = qrot(H.q, V(0, 0, 1)), l0 = hyp(f[0], f[2]), k = l0 > 0.3 && !this.kin, fx = k ? f[0] / l0 : Math.sin(this.yaw), fz = k ? f[2] / l0 : Math.cos(this.yaw), x = p[0] - this.com[0], z = p[2] - this.com[2], l = hyp(x, z); return l < 0.2 || (x * fx + z * fz) > c * l;
  }
}

export const mulIn = (a, s) => { a[0] *= s; a[1] *= s; a[2] *= s; };
