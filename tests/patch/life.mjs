// Чуття й вдача людей: що людина бачить і чує, кого боїться, кому дає здачі. Мозок перехожого — life.js
import fs from 'node:fs';
let s = fs.readFileSync('index.html', 'utf8'); const rep = (a, b) => { const n = s.split(a).length - 1; if (n !== 1) throw new Error('life: ' + n + ' збігів: ' + a.slice(0, 90)); s = s.replace(a, () => b); };
// ---- спиною ніхто не бачить: руками закриваються лише від того, що летить у полі зору, і ніколи не заводять їх за спину
rep("  reflexes(dt) {\n", `  sees(p, c = SEE.eye) { // чи в полі зору точка p: кут від того, куди зараз повернута голова (без голови — корпус)
    const H = this.b[HEAD], f = qrot(H.q, V(0, 0, 1)), l0 = hyp(f[0], f[2]), k = l0 > 0.3 && !this.kin, fx = k ? f[0] / l0 : Math.sin(this.yaw), fz = k ? f[2] / l0 : Math.cos(this.yaw), x = p[0] - this.com[0], z = p[2] - this.com[2], l = hyp(x, z); return l < 0.2 || (x * fx + z * fz) > c * l;
  }
  reflexes(dt) {
`);
rep("if (miss < ex + 0.55) { bt = tt; best = p; }", "if (miss < ex + 0.55 && this.sees(p.p)) { bt = tt; best = p; }");
rep("{ const p = add(add(C.p, mul(this.thr, 0.42)), add(V(0, 0.16, 0), mul(lfC, (i ? -1 : 1) * 0.10)));", "{ const T = this.thr, a = T[0] * fwC[0] + T[1] * fwC[1] + T[2] * fwC[2], g = a < SEE.arm ? norm(add(T, mul(fwC, SEE.arm - a))) : T, p = add(add(C.p, mul(g, 0.42)), add(V(0, 0.16, 0), mul(lfC, (i ? -1 : 1) * 0.10))); /* загроза вже збоку чи позаду — руки лишаються перед собою */");
rep("class Human {\n", "const SEE = { eye: -0.1, arm: 0.35 }; // косинус краю поля зору (близько 95° від погляду) і як далеко вбік можна виставити руки\nclass Human {\n");
// ---- мозок перехожого
const src = n => fs.readFileSync(new URL('./' + n, import.meta.url), 'utf8');
{ const a = s.indexOf('// ---- перехожі: гуляють'), b = s.indexOf('function waterProps(', a); if (a < 0 || b < 0) throw new Error('life: Walker'); s = s.slice(0, a) + s.slice(b); }
rep("const STATES = ['stand',", src('life.js') + "const STATES = ['stand',");
rep("this.foc = true; this.imp = 0.1; this.tv = Z3();", "this.act = this.cat = this.nurse = this.tgt = null; this.mourn = false; this.foc = true; this.imp = 0.1; this.tv = Z3();");
rep("this.shapes = []; this.human", "this.own = this.who = this.by = this.thr = null; this.shapes = []; this.human");
rep("X.hp = 0; { const y = this.fight(dt, X, st, ok); if (y != null) yawTo = y; }", "{ const y = this.lifePose(X, st && ok); if (y != null) yawTo = y; } X.hp = 0; { const y = this.fight(dt, X, st, ok); if (y != null) yawTo = y; }");
rep("    this.fightArms(dt, used, C);\n", "    if (this.act !== null) this.lifeArms(dt, used, C);\n    this.fightArms(dt, used, C);\n");
// за скільки образили: слабкий ляпас — не те саме, що копняк
rep("f.onShoved && f.onShoved(this); if (f.pu && !f.pu.hit", "f.onShoved && f.onShoved(this, clamp(M.J / 75, 0.3, 1.1) + (ko ? 0.5 : 0)); if (f.pu && !f.pu.hit");
// удар ногою по речі під ногами: рухливий, низький, саме в неї
rep("  round: { T: 0.84,", "  punt: { T: 0.50, a: 0.16, h: 3, b: 0.58, c: 0.74, d: 0.84, F: 520, v: 9, J: 100, leg: 1, dir: [0, 0.05, 1], ft: 0.08, dz: 0.4, st: 1, sp: 0.8, hs: 0.03, K: [\n    [0], [0.16, 0.25, 0.15, 0.08, -0.02, 0.07, 0, -0.05, 0.16, 0.08, 0.12, 0.12, 0.14, 0.24, -0.6, 0.02, -0.74, -0.22], [0.28, 0.05, -0.05, 0.04, -0.05, 0.06, 0.02, -0.06, 0.20, 0.04, 0.10, 0.12, 0.16, 0.28, -0.5, 0.02, -0.72, 0.10],\n    [0.42, -0.35, 0.18, -0.08, -0.07, 0.03, 0.03, -0.07, 0.28, -0.06, -0.02, 0.12, 0.16, 0.32, -0.3, 0, -0.62, 0.52], [0.58, -0.35, 0.18, -0.16, -0.07, 0.03, 0.04, -0.06, 0.28, -0.08, -0.02, 0.12, 0.15, 0.32, -0.3, 0, -0.30, 0.66], [0.78, -0.12, -0.05, 0.02, -0.03, 0.06, 0.05, -0.02, 0.18, 0.06, 0.14, 0.12, 0.16, 0.26, -0.6, 0.02, -0.58, 0.28], [1]] },\n  round: { T: 0.84,");
rep("const foe = this.mark(kind === 'jab' && !this.eye ? 1.5 : 2.3); if (MV[kind].bat)", "const foe = this.tgt ? null : this.mark(kind === 'jab' && !this.eye ? 1.5 : 2.3); if (MV[kind].bat)");
rep("else if (M.leg === 1 || M.bat) { let bd = M.bat ? 1.7 : 1.25;", "else if (this.tgt) q.prop = this.tgt; else if (M.leg === 1 || M.bat) { let bd = M.bat ? 1.7 : 1.25;");
rep("q.hit = true; q.hs = 0.03; b.impulse(add(mul(fw, Math.min(80, b.m * 8)), V(0, Math.min(28, b.m * 2.5), 0)), tp);", "q.hit = true; q.hs = 0.03; if (b.tag === 'nade') { const D = q.dir || [fw[0], fw[2]], c = Math.max(0.5, D[0] * fw[0] + D[1] * fw[2]), V_ = LIFE.kick * (0.85 + 0.3 * Math.random()) * c; b.impulse([b.m * (D[0] * V_ - b.v[0]), b.m * (LIFE.lift * (0.8 + 0.4 * Math.random()) - b.v[1]), b.m * (D[1] * V_ - b.v[2])]); b.w[0] = D[1] * 22; b.w[2] = -D[0] * 22; b.byT = 0.3; b.thr = this; this.passP = b; this.passPT = 0.4; if (this.npc) this.npc.done = true; } else b.impulse(add(mul(fw, Math.min(80, b.m * 8)), V(0, Math.min(28, b.m * 2.5), 0)), tp);");
rep("late = q.wait > 0.8,", "late = q.wait > (q.prop && q.prop.tag === 'nade' ? 0.2 : 0.8),");
rep("if (b && len(sub(b.p, tp)) < (b.rad || b.size || 0.3) + 0.12) {", "if (b && len(sub(b.p, tp)) < (b.rad || b.size || 0.3) + (b.tag === 'nade' ? 0.22 : 0.12)) {");
rep("back: false, go: false, low: false,", "back: false, dir: null, go: false, low: false,");
// вуличний боєць: тримає відстань, не збивається з іншими в одну точку, б'є в чергу; у випробуваннях — як було
rep("const D = dn ? 1.6 : 0.80, v = clamp((l - D) * 2.6, -1.1, 1.5), sd = l < 1.6 ? this.side * 0.35 : 0;", "const S_ = this.o.sim, D = dn ? 1.7 : this.o.D || 0.80, v = clamp((l - D) * 2.6, -1.1, S_ ? 2.4 : 1.5); let sd = l < (S_ ? 2.2 : 1.6) ? this.side * 0.35 : 0; if (S_ && l < 3.2) for (const g of h.w.humans) if (g !== h && g !== f && g.state === 'stand') { const p = g.com[0] - f.com[0], q = g.com[2] - f.com[2], e = hyp(p, q); if (e < 3 && (g.npc && g.npc.foe === f || hyp(g.com[0] - h.com[0], g.com[2] - h.com[2]) < 1)) { const tq = (q * nx - p * nz) / (e || 1), al = Math.acos(clamp(-(p * nx + q * nz) / (e || 1), -1, 1)); if (al < 1.5) sd += (Math.abs(tq) < 0.05 ? (h.id & 1 ? 1 : -1) : -Math.sign(tq)) * (1.5 - al) * (l > e ? 1.1 : 0.45); } }");
rep("if (l < 1.05) { const r = Math.random();", "if (S_ && !S_.turn_(h, f)) { this.t = 0.12 + 0.2 * Math.random(); return; } if (l < (this.o.L || 1.05)) { const r = Math.random() * (S_ ? 0.88 : 1);");
// постріли й вибухи чує світ
rep("h.onShot = (m, hit, w) => this.emit('shot',", "h.onShot = (m, hit, w) => (this.noise(m.p, LIFE.shot, h), 0) || this.emit('shot',");
rep("  shoot(R, J) { const hit = this.ray(R, 60), f = this.fire;", "  shoot(R, J) { const hit = this.ray(R, 60), f = this.fire; if (hit && !(f && f.b)) this.noise(hit.p.slice(), LIFE.shot * 0.6, null);");
rep("on_shotgun(R) { this.fire = null;", "on_shotgun(R) { this.fire = null; { const p = this.ray(R, 60); if (p) this.noise(p.p.slice(), LIFE.shot * 0.7, null); }");
rep("for (const h of this.humans) if (!h.off && h.npc && !h.nm.fire && len(sub(h.com, p)) > 5 && len(sub(h.com, p)) < 14) { h.npc.fear = Math.max(h.npc.fear, 2.5); h.npc.from = { com: p, p }; }", "{ const P = Array.from(p); if (TUNE.life && !this.test) this.noise(P, LIFE.boom, null, 1); else for (const h of this.humans) if (!h.off && h.npc && !h.nm.fire && len(sub(h.com, p)) > 5 && len(sub(h.com, p)) < 14) h.npc.scare(P, 2.5); }");
rep("this.emit('rocket', Array.from(m.p), d, me.id);", "this.emit('rocket', Array.from(m.p), d, me.id); this.noise(Array.from(m.p), LIFE.shot, me);");
// наставлена зброя лякає лише того, хто її бачить
rep("if (y * y + z * z < 64 && me.gunU > 0.7) { f.npc.fear = Math.max(f.npc.fear, 2.5); f.npc.from = me; }", "if (y * y + z * z < 64 && me.gunU > 0.7 && f.sees(me.com)) { if (TUNE.life) f.npc.aimed(me); else f.npc.scare(me.com, 2.5); }");
rep("if (h.npc) { h.npc.fear = Math.max(h.npc.fear, 2.5); h.npc.from = this.me; } if (h.heat", "if (h.npc) h.npc.scare(this.me.com, 2.5); if (h.heat");
rep("  blackout(T) { this.dz = 0;", "  blackout(T) { if (this.kin && this.w.sim) this.w.sim.free(this); this.dz = 0;");
// граната: ловлять, копають, тікають від неї самої
rep("if (b.fuse < HURL.fuse - 0.9 && !this.over && this.k % 16 === 0) for (const h of this.humans) if (h !== me && !h.off && h.npc && h.state === 'stand' && !h.npc.fear && hyp(h.com[0] - b.p[0], h.com[2] - b.p[2]) < 4) { this.free(h); h.npc.fear = 2.5; h.npc.from = b; }", "if (this.k % 4 === 0 && b.fuse < HURL.fuse - 0.1) this.nadeMinds(b);");
rep("{ if (b.kind !== 1) continue; const v = len(b.v), wl = len(b.w);", "{ if (b.kind !== 1 || this.nadeTick(b)) continue; const v = len(b.v), wl = len(b.w);");
rep("{ skip: b.byT > 0 ? this.me : null, skipB: b }); if (!r) return; const o = r.body, h = o.human,", "{ skip: b.byT > 0 ? b.thr || this.me : null, skipB: b }); if (!r) return; const o = r.body, h = o.human; if (h && h.cat && h.cat.b === b && h.state === 'stand') return this.nadeCatch(b, h); const");
// скільки людей рахувати повністю: зайняті справою — завжди, переляканий натовп може бігти й за записом
rep("|| h.held || h.npc.fear > 0;", "|| h.held || h.npc.hot;");
rep("if (over && h.npc.fear > 0 && d > 3) h.npc.fear = 0; h.thrift", "const fl = h.npc.fear > 0 && h.npc.mode === 'flee'; h.thrift");
rep("Math.max(h.limp[0], h.limp[1]) < 0.1 && hyp(h.vel[0], h.vel[2]) < 1.9 && hyp(h.want[0], h.want[1]) < 2);", "Math.max(h.limp[0], h.limp[1]) < 0.1 && hyp(h.vel[0], h.vel[2]) < (fl ? 4.6 : 1.9) && hyp(h.want[0], h.want[1]) < (fl ? 5 : 2));");
rep("let go = this.threat(h) || (!tight && hyp(h.want[0], h.want[1]) > 2) || this.inWay(c);", "let go = this.threat(h) || this.inWay(c);");
rep("const v = hyp(k.vx, k.vz), l = hyp(h.want[0], h.want[1]); if (l > 0.1 && !this.flat(c[0] + h.want[0] / l * 0.7, c[2] + h.want[1] / l * 0.7, k.gy)) { h.npc.goal = null;", "const v = hyp(k.vx, k.vz), l = hyp(h.want[0], h.want[1]), q = Math.max(0.7, v * 0.4); if (l > 0.1 && (!this.flat(c[0] + h.want[0] / l * q, c[2] + h.want[1] / l * q, k.gy) || (q > 1 && !this.flat(c[0] + h.want[0] / l * 0.7, c[2] + h.want[1] / l * 0.7, k.gy)))) { if (h.npc.mode && h.npc.mode !== 'flee' && h.npc.mode !== 'watch') { h.toBody(); continue; } h.npc.goal = null; h.npc.dirT = 0; h.npc.dir = null;");
// запис бігу: переляканий натовп біжить без фізики
rep("return { ...c, idle: F.subarray(0, 84), walk: F.subarray(84) }; })();", "const g = atob(c.r), y = new Uint8Array(g.length); for (let i = 0; i < y.length; i++) y[i] = g.charCodeAt(i); return { ...c, idle: F.subarray(0, 84), walk: F.subarray(84), run: Float64Array.from(new Int16Array(y.buffer), x => x / 16000) }; })(), gaitW = v => v <= CLIP.v * 1.15 ? Math.min(1, v / CLIP.v * 1.05) : 1 + clamp((v - CLIP.v * 1.15) / (CLIP.rv - CLIP.v * 1.15), 0, 1), strideOf = w => w > 1 ? CLIP.stride + (CLIP.rs - CLIP.stride) * (w - 1) : CLIP.stride; // 0…1 — від стояння до ходи, 1…2 — від ходи до бігу");
rep("R[o + j] = D[o + j] + (b - D[o + j]) * u; } nl4(W, i0 + o + 3, W, i1 + o + 3, t, R, o + 3); nl4(D, o + 3, R, o + 3, u, R, o + 3);", "R[o + j] = D[o + j] + (b - D[o + j]) * u; } nl4(W, i0 + o + 3, W, i1 + o + 3, t, R, o + 3); nl4(D, o + 3, R, o + 3, u, R, o + 3); if (r_ > 0) { for (let j = 0; j < 3; j++) { const a = G_[i0 + o + j], b = a + (G_[i1 + o + j] - a) * t; R[o + j] += (b - R[o + j]) * r_; } nl4(G_, i0 + o + 3, G_, i1 + o + 3, t, _rq, 0); nl4(R, o + 3, _rq, 0, r_, R, o + 3); }");
rep("u = clamp(k.w, 0, 1), e = k.from ? smooth(0, 1, k.e) : 1;", "u = clamp(k.w, 0, 1), r_ = clamp(k.w - 1, 0, 1), G_ = CLIP.run, e = k.from ? smooth(0, 1, k.e) : 1;");
rep("const nl4 = (A, a, B, b, t, O, o)", "const _rq = new Float64Array(4); const nl4 = (A, a, B, b, t, O, o)");
rep("w: clamp(hyp(this.vel[0], this.vel[2]) / CLIP.v, 0, 1), ph: 0,", "w: gaitW(hyp(this.vel[0], this.vel[2])), ph: 0,");
rep("let best = 1e9; if (k.w > 0.2) for (let i = 0; i < CLIP.NF; i++) { let d = 0;", "let best = 1e9; const WK_ = k.w > 1.5 ? CLIP.run : CLIP.walk; if (k.w > 0.2) for (let i = 0; i < CLIP.NF; i++) { let d = 0;");
rep("d += (CLIP.walk[i * 84 + p * 7 + j]", "d += (WK_[i * 84 + p * 7 + j]");
rep("k.ph - v * dt / CLIP.stride, _pb);", "k.ph - v * dt / strideOf(k.w), _pb);");
rep("const sw = k.w > 0.35 ? CLIP.sw[", "const sw = k.w > 0.35 ? (k.w > 1.5 ? CLIP.rw : CLIP.sw)[");
rep("m = l > CLIP.v * 1.15 ? CLIP.v * 1.15 / l : 1, ax = this.want[0] * m - k.vx, az = this.want[1] * m - k.vz, a = hyp(ax, az), q = a > 2.6 * dt ? 2.6 * dt / a : 1;", "mx = CLIP.rv * 1.08, m = l > mx ? mx / l : 1, ax = this.want[0] * m - k.vx, az = this.want[1] * m - k.vz, a = hyp(ax, az), am = l > 2 ? 5 : 2.6, q = a > am * dt ? am * dt / a : 1;");
rep("? -v : v) * dt / CLIP.stride; k.w += (clamp(v / CLIP.v * 1.05, 0, 1) - k.w) * damp(7, dt);", "? -v : v) * dt / strideOf(k.w); k.w += (gaitW(v) - k.w) * damp(7, dt);");
// новий початок: ніхто нічого не пам'ятає
rep("home(h, i) { const s = this.spots[i];", "home(h, i) { const s = this.spots[i]; if (h.npc) h.npc.reset(); h.mourn = false; h.nurse = null;");
rep("this.npcs.forEach((n, i) => { n.fear = 0; n.t = 1.5 + i; n.goal = null; });", "this.npcs.forEach((n, i) => { n.reset(); n.t = 1.5 + i; });");
rep("  on_test(id) { const T = TESTS.find(t => t.id === id), me = this.me;", "  on_test(id) { for (const n of this.npcs) n.reset(); const T = TESTS.find(t => t.id === id), me = this.me;");
rep("o.helper = false; o.agent = { update() { } }; return o; });", "o.helper = false; if (!T.life) o.agent = { update() { } }; return o; });");
rep("btn(G, 'Знепритомніти', () => send('nm', 'bodyRelax'));", "TB.life = btn(G, 'Живі перехожі', () => { tune({ life: TUNE.life ? 0 : 1 }); syncLab(); }, 'Дають здачі, заступаються, допомагають лежачим, ловлять або відкопують гранату. Вимкнено — лише гуляють і тікають'); btn(G, 'Знепритомніти', () => send('nm', 'bodyRelax'));");
rep("TB.mortal.setAttribute('aria-pressed', !!TUNE.mortal);", "TB.mortal.setAttribute('aria-pressed', !!TUNE.mortal); TB.life.setAttribute('aria-pressed', !!TUNE.life);");
rep("  mortal: 0,", "  life: 1,      // 1 = перехожі дають здачі, заступаються, допомагають і бояться справжньої небезпеки; 0 = лише тікають\n  mortal: 0,");
fs.writeFileSync('index.html', s);
