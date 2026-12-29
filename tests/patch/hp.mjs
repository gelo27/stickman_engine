// Здоров'я: його віднімають удари, кулі, вибухи, вогонь, розряд, пікап, кинуті речі й падіння з висоти. На нулі людина падає замертво, а за кілька секунд з'являється знову
import fs from 'node:fs';
let s = fs.readFileSync('index.html', 'utf8'); const rep = (a, b) => { const n = s.split(a).length - 1; if (n !== 1) throw new Error('hp: ' + n + ' збігів: ' + a.slice(0, 90)); s = s.replace(a, () => b); };
rep("  mortal: 0,", "  mortal: 1,");
rep("class Euphoria {", `// частки повного здоров'я. me — у скільки разів гравець міцніший; back/npcBack — за скільки секунд повертається; rest — скільки спокою треба, щоб почало відновлюватись; heal — за секунду
const HP = { me: 0.45, back: 4, npcBack: 7, rest: 5, npcRest: 14, heal: 0.09, npcHeal: 0.03, safe: 2, head: 0.0024, body: 0.0013, fall: 7.2, fallK: 0.11, wall: 5.5, wallK: 0.10, truck: 2.5, truckK: 0.07, burn: 0.09, zap: 0.07 };
class Euphoria {`);
rep("  configure(name, p) {", `  crash(dt) { // падіння з висоти й удар об стіну: важить, скільки швидкості тіло втратило за мить
    const h = this.h, v = h.vel, d = -v[1], L = this.cv || (this.cv = Z2()), st = h.state; if (h.held || h.wet || st === 'hang' || st === 'climb' || st === 'swim' || h.towing) { this.fv = 0; L[0] = v[0]; L[1] = v[2]; return; }
    if (d > this.fv) this.fv = d; else if (this.fv > 0) { if (d < this.fv * 0.4) { if (this.fv > HP.fall) h.harm((this.fv - HP.fall) * HP.fallK, 'груди', 1.4); this.fv = 0; } }
    const a = hyp(L[0], L[1]), e = hyp(v[0] - L[0], v[2] - L[1]); if (e > HP.wall && hyp(v[0], v[2]) < a * 0.6) { h.harm((e - HP.wall + 1) * HP.wallK, 'груди', 1.4); L[0] = v[0]; L[1] = v[2]; } else { const k = damp(9, dt); L[0] += (v[0] - L[0]) * k; L[1] += (v[2] - L[1]) * k; }
  }
  configure(name, p) {`);
rep("this.health = 1; this.dead = false; this.deadT = 0;", "this.health = 1; this.dead = false; this.deadT = 0; this.fv = 0; this.cv = null;");
rep("  // ---------------------------------------------------------------- датчики\n  measure() {", `  // єдине місце, де віднімається здоров'я: k — частка повного, zone — куди, m — наскільки це небезпечніше для гравця, ніж звичайна шкода
  harm(k, zone, m = 1) {
    const n = this.nm, S = this.w.sim; if (!TUNE.mortal || !S || n.dead || this.off || this.safe > 0 || !(k > 0) || (S.test && !S.test.T.life)) return false;
    this.hpT = 0; n.health -= k * (this.player ? HP.me * m : 1); if (n.health > 0) return false; if (this.kin) S.free(this); this.dieT = 0; n.die(zone); return true;
  },
  // ---------------------------------------------------------------- датчики
  measure() {`.replace('  },\n  // ----', '  }\n  // ----'));
rep("if (TUNE.mortal && !this.dead) { this.health -= k * ({ голова: 1.1, груди: 0.36, живіт: 0.27, таз: 0.22, стегно: 0.14, гомілка: 0.1, рука: 0.08 })[zone]; if (this.health <= 0) { this.die(zone); return; } }", "if (h.harm(k * ({ голова: 1.3, груди: 0.36, живіт: 0.27, таз: 0.22, стегно: 0.14, гомілка: 0.1, рука: 0.08 })[zone], zone)) return;");
rep("if (TUNE.mortal) { h.nm.health -= f * 1.5; if (h.nm.health <= 0) h.nm.die('груди'); }", "h.harm(f * 1.4, 'груди', 1.2);");
rep("    let pit = 0, roll = 0, dip = 0, legs = 1; this.want = null; this.noTurn = false;", "    if (!this.dead) { this.crash(dt); if (this.fire) h.harm(HP.burn * dt, 'груди'); else if (this.zap) h.harm(HP.zap * dt, 'груди'); }\n    let pit = 0, roll = 0, dip = 0, legs = 1; this.want = null; this.noTurn = false;");
rep("if (!st && leg) J *= 0.7; J *= blk;", "if (!st && leg) J *= 0.7; J *= blk; const end = f.harm(J * (hd ? HP.head : HP.body) * (leg ? 0.75 : M.bat ? 0.6 : 1), hd ? 'голова' : 'груди');");
rep("const ko = hd && f.daze(", "const ko = end || hd && f.daze(");
rep("  bowl(h, by, M, v, p, head, kind) { // кинуте влучило в людину", "  bowl(h, by, M, v, p, head, kind) { // кинуте влучило в людину\n    h.harm(Math.min(0.45, M * len(v) * 0.0015 * (head ? 1.5 : 1)), head ? 'голова' : 'груди');");
rep("if (this.fly.length) this.struck(c); const v = -c.vn0;", "if (this.fly.length) this.struck(c); const v = -c.vn0; if (v > HP.truck) { const m = c.A.tag === 'truck' ? c.B.human : c.B.tag === 'truck' ? c.A.human : null; if (m && w.time - (m.trT || -9) > 0.4) { m.trT = w.time; m.harm((v - HP.truck) * HP.truckK, 'груди', 1.3); } }");
rep("this.spT = 0; this.blk = false;", "this.safe = this.hpT = this.dieT = 0; this.trT = -9; this.spT = 0; this.blk = false;");
// ---- відновлення, смерть і повернення
rep("  mix(a) { return this.wide", `  vitals(dt) {
    const me = this.me; for (const h of this.humans) { if (h.off) continue; const n = h.nm, p = h === me; if (h.safe > 0) h.safe -= dt; if (!n.dead) { h.hpT += dt; if (n.health < 1 && h.hpT > (p ? HP.rest : HP.npcRest)) n.health = Math.min(1, n.health + (p ? HP.heal : HP.npcHeal) * dt); continue; }
      h.dieT += dt; if (h.dieT > (p ? HP.back : HP.npcBack) && !this.test && !h.held && !(me.lug && me.lug.h === h)) { this.reborn(h); break; } }
  },
  reborn(h) { // з'являється на вільному рівному місці: перехожий — подалі від очей, гравець — неподалік, але не під носом у кривдника
    const me = this.me, p = h === me, i = this.humans.indexOf(h), V_ = this.view, old = h.com.slice(); let s = null, bs = -1e9; for (let k = 0; k < 14; k++) { const q = this.freeSpot(), a = hyp(q[0] - old[0], q[1] - old[2]), b = hyp(q[0] - me.com[0], q[1] - me.com[2]); let c = 0; if (p) { c = -Math.abs(a - 8); for (const o of this.npcs) if (!o.h.off && o.foe === me) c -= Math.max(0, 8 - hyp(q[0] - o.h.com[0], q[1] - o.h.com[2])) * 2; } else { c = Math.min(b, 12); if (V_ && ((q[0] - V_.p[0]) * V_.d[0] + (q[1] - V_.p[2]) * V_.d[2]) > V_.c * hyp(q[0] - V_.p[0], q[1] - V_.p[2])) c -= 7; } if (c > bs) { bs = c; s = q; } }
    for (const o of this.humans) { if (o === h || o.off) continue; for (let k = 0; k < 2; k++) if (o.hold[k] && o.hold[k].A.human === h) o.drop(k); if (o.saving && o.saving.h === h) o.saving = null; if (o.lug && o.lug.h === h) o.unlug(); if (o.lugP === h) o.lugP = null; if (o.npc && (o.npc.foe === h || (p && o.foe === me) || o.npc.who === h || o.npc.pal === h)) { o.npc.reset(); o.foe = null; } } if (h.lug) h.unlug(); if (this.drag && this.drag.b.human === h) this.drop();
    this.emit('gone', old); this.spots[i] = s; h.ko = h.dz = 0; h.woundT = 0; h.wound = null; h.trT = -9; if (p) { h.aim = h.lob = h.heave = null; h.shoveT = 0; } this.home(h, i); h.safe = HP.safe; h.hpT = 9; this.emit('born', h.com.slice(), h.id);
  },
  mix(a) { return this.wide`.replace(/\},\n  reborn/, '}\n  reborn').replace(/\},\n  mix/, '}\n  mix'));
rep("this.impacts(); if (w.far.length && k % 4 === 2) this.alarms();", "this.impacts(); if (k % 12 === 7) this.vitals(DT * 12); if (w.far.length && k % 4 === 2) this.alarms();");
// ---- екран: смужка над пораненим, завіса, коли гравець загинув, і червоний край від болю
rep("  const looks = (a, sdt) => {", `  const bars = (() => { // один виклик малювання на всіх, і той лише коли є що показати
    const N = CROWD, g = new THREE.InstancedBufferGeometry(), A = new THREE.InstancedBufferAttribute(new Float32Array(N * 4), 4).setUsage(THREE.DynamicDrawUsage), was = [], left = []; g.setAttribute('position', new THREE.BufferAttribute(new Float32Array([-1, -1, 0, 1, -1, 0, 1, 1, 0, -1, 1, 0]), 3)); g.setIndex([0, 1, 2, 0, 2, 3]); g.setAttribute('iP', A);
    const m = new THREE.Mesh(g, new THREE.ShaderMaterial({ transparent: true, depthWrite: false, vertexShader: 'attribute vec4 iP; varying vec3 q; void main(){ q = vec3(position.xy, iP.w); vec4 c = modelViewMatrix * vec4(iP.xyz, 1.0); c.xy += position.xy * vec2(0.19, 0.026) * clamp(-c.z * 0.17, 0.8, 2.4); gl_Position = projectionMatrix * c; }', fragmentShader: 'varying vec3 q; void main(){ vec2 a = vec2(abs(q.x) * 8.0, abs(q.y)); vec2 r = max(a - vec2(7.0, 0.0), 0.0); if (dot(r, r) > 1.0) discard; float e = step(0.93, abs(q.x)) + step(0.62, a.y); vec3 f = mix(vec3(0.86, 0.22, 0.14), vec3(0.96, 0.96, 0.93), smoothstep(0.25, 0.45, q.z)); float on = step(q.x * 0.5 / 0.93 + 0.5, q.z) * (1.0 - min(e, 1.0)); gl_FragColor = vec4(mix(vec3(0.07, 0.10, 0.11), f, on), mix(0.62, 1.0, on)); }' })); m.frustumCulled = false; m.renderOrder = 5; m.visible = false; scene.add(m);
    return { m, update(a, dt) { let n = 0; if (TUNE.mortal) for (let i = 0; i < humans.length; i++) { const h = humans[i], k = h.nm.health; if (h === me || h.off) { left[i] = 0; continue; } if (k < (was[i] ?? 1) - 0.004) left[i] = k <= 0 ? 0.7 : 3.5; else if (k > (was[i] ?? 1) + 0.3) left[i] = 0; was[i] = k; if (!(left[i] > 0) || h.fz || !h.shown || n >= N) continue; left[i] -= dt; lerpBody(h.b[HEAD], a, _v1, _q1); A.setXYZW(n++, _v1.x, _v1.y + 0.24, _v1.z, clamp(k, 0, 1)); } m.visible = n > 0; if (n) { g.instanceCount = n; A.needsUpdate = true; } } };
  })();
  let hpWas = 1, ouch = 0, ouchW = -1, deadW = null; const vitals = dt => { const k = me.nm.health, dd = TUNE.mortal && k <= 0; if (k < hpWas - 0.004) ouch = Math.min(1, ouch + 0.25 + (hpWas - k) * 2.5); hpWas = k; ouch *= Math.exp(-dt * 2.2); const w = TUNE.mortal ? Math.round(clamp(Math.max(ouch, k < 0.3 ? 0.45 * (1 - k / 0.3) + 0.15 : 0), 0, 1) * 20) / 20 : 0; if (w !== ouchW) { ouchW = w; const e = $('ouch'); e.hidden = !w; e.style.opacity = w; } if (dd !== deadW) { deadW = dd; $('dead').classList.toggle('on', dd); } };
  const looks = (a, sdt) => {`);
rep("crowd.end(); };", "crowd.end(); bars.update(a, sdt); vitals(sdt); };");
rep("    boom(p, y, k = 1) {", "    gone(p) { fx.puff([p[0], p[1] - 0.6, p[2]], 12, 0.9, 0.42); play('swish', 0.16, p, 0, 0.7); }, born(p, id) { fx.puff([p[0], p[1] - 0.6, p[2]], 9, 0.7, 0.3); if (mine(id)) { foc.set(p[0], p[1], p[2]); play('swish', 0.3, null, 0, 0.8); } },\n    boom(p, y, k = 1) {");
rep('<div id="perf" hidden></div>', '<div id="ouch" hidden></div><div id="dead"><b>Загинув</b><span>За мить повернешся</span></div><div id="perf" hidden></div>');
rep("#hpw{margin-top:7px}", "#ouch{position:fixed;inset:0;z-index:2;pointer-events:none;background:radial-gradient(ellipse at center,transparent 52%,rgba(150,20,10,.55) 100%)}#dead{position:fixed;inset:0;z-index:4;pointer-events:none;display:flex;flex-direction:column;align-items:center;justify-content:center;gap:6px;background:rgba(14,18,20,.55);color:#fff;opacity:0;visibility:hidden;transition:opacity .6s,visibility .6s}#dead.on{opacity:1;visibility:visible}#dead b{font-size:clamp(38px,8vw,72px);font-weight:800;line-height:1}#dead span{font-size:18px}#hpw{margin-top:7px}");
rep("btn(G, 'Смертність',", "btn(G, 'HP і смерть',"); rep("'Влучання й удари віднімають здоров’я'", "'Удари, кулі, вибухи, вогонь і падіння віднімають HP; на нулі людина гине й за кілька секунд з’являється знову'");
rep("#tip{bottom:auto;top:112px;max-width:260px}", "#tip{bottom:auto;top:192px;max-width:260px}"); rep("TUNE.mortal ? '34px' : ''", "TUNE.mortal ? '50px' : ''"); // панель стала вищою на рядок здоров'я
fs.writeFileSync('index.html', s);
