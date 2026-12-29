// Інтерфейс гри говорить із симуляцією командами; сама симуляція (sim.js) іде у Web Worker, а тут лишається її дзеркало для малювання
import fs from 'node:fs';
let s = fs.readFileSync('index.html', 'utf8'); const rep = (a, b) => { const n = s.split(a).length - 1; if (n !== 1) throw new Error('worker: ' + n + ' збігів: ' + a.slice(0, 90)); s = s.replace(a, () => b); };
const cut = (a, b, n) => { const i = s.indexOf(a), j = s.indexOf(b, i + 1); if (i < 0 || j < 0) throw new Error('worker: немає ' + (i < 0 ? a : b)); s = s.slice(0, i) + n + s.slice(j); };
rep(", UI = 1;\nfunction start", ";\nfunction start");
rep(", world = new World(); buildLevel(world);", ", sim = new Sim({ auto: true }), world = sim.w, truck = sim.truck, humans = sim.humans, me = sim.me;");
rep("kit = buildBody(), truck = new Truck(world), tm", "kit = buildBody(), low = buildBody(0.036), tm");
cut("  const SP = [[0, -1.5", "  Object.assign(window, { game:", `  const puppets = [], cast_ = () => { while (puppets.length < humans.length) { const i = puppets.length; puppets.push(new Puppet(scene, humans[i], kit, LOOKS[i % LOOKS.length])); guns.add(); } };
  // ---- симуляція: окремий потік, а якщо він недоступний — тут же, в основному
  let remote = null, waitT = 0, wms = 0, wasmW = '', cmds = [], info = null, clock = null, tA = 0, tB = 0, peak = 0, froze = 0; const back = [], got = [], send = (...c) => { if (remote) cmds.push(c); else return sim.cmd(...c); }, tune = o => { if (remote) Object.assign(TUNE, o); send('tune', o); };
  const opened = () => { $('load')?.remove(); document.body.classList.add('ready'); }, local = why => { if (!remote) return; const r = remote; remote = null; r.terminate(); URL.revokeObjectURL(r.url); opened(); got.length = 0; info = null; for (const h of humans) { h.hold = [null, null]; h.sn = 0; h.sup_ = []; h.far = false; } for (const b of world.bodies) b.f.fill(0); sim.shapes(); sim.adopt(); if (test) stopTest(); for (const c of cmds) sim.cmd(...c); cmds = []; console.warn('Окремий потік недоступний, рахую в основному:', why); };
  if (!/[#&](test|local)/.test(location.hash)) try {
    const t = document.getElementById('app').textContent, a = t.indexOf("import * as THREE from 'three';") + 31, b = t.indexOf('//  5. СКІН СТІ' + 'КМАНА'), url = URL.createObjectURL(new Blob([t.slice(a, b) + '\\nsimWorker();'], { type: 'text/javascript' })), W = new Worker(url, { type: 'module' }); W.url = url; W.ready = false;
    W.onmessage = e => { const m = e.data; if (remote !== W) return; waitT = 0; if (m.ready) { W.ready = true; wasmW = m.wasm; if (m.err) console.error('прогрів:', m.err); opened(); return; } if (m.err) console.error('потік:', m.err); wms += m.ms; peak = Math.max(peak, m.ms * 2 / m.n); pf.ticks += m.n; got.push(m); }; W.onerror = e => { e.preventDefault?.(); local(e.message || 'помилка запуску'); }; remote = W;
  } catch (e) { console.warn(e); }
  const applyInfo = f => { // те, чого немає у знімку: стопи, рівновага, підпис дії
    info = f; me.sub = f.sub; me.want[0] = f.want[0]; me.want[1] = f.want[1]; me.fwd = f.fwd; me.left = f.left; world.subN = f.subN; const feet = (h, L) => L.forEach((q, i) => { const o = h.feet[i]; o.swing = q.swing; set3(o.to, q.to); set3(o.plant, q.plant); o.F = q.F; }); set3(me.icp, f.icp); feet(me, f.feet);
    if (f.dbg) { for (const h of humans) h.grf = null; for (const d of f.dbg) { const h = humans[d.id]; if (!h) continue; set3(h.icp, d.icp); h.grf = d.grf; feet(h, d.feet); h.hold = d.hold.map(p => p && { A: { p, q: [0, 0, 0, 1] }, la: [0, 0, 0] }); h.sup_ = d.sup.map(q => ({ b: { part: q.part }, f: q.f, at: q.at })); h.sn = d.sup.length; } }
  };
  if (saved && saved.tune) tune(saved.tune); if (saved && saved.p) send('place', ...saved.p);
  window.claude?.hot?.snapshot?.(() => ({ tune: { ...TUNE }, p: [me.com[0], me.gy, me.com[2], me.yaw] }));
`);
cut("  const guns = { g: humans.map(", "  // ---- звук", `  const guns = { g: [], m: new THREE.MeshStandardMaterial({ color: 0x20262a, roughness: 0.4, metalness: 0.5 }), add() { const G = new THREE.Group(), m = this.m, a = new THREE.Mesh(new THREE.BoxGeometry(0.03, 0.2, 0.036), m), b = new THREE.Mesh(new THREE.BoxGeometry(0.028, 0.045, 0.11), m); a.position.set(0, -0.10, 0.045); b.position.set(0, -0.015, -0.005); a.castShadow = b.castShadow = true; G.add(a, b); G.visible = false; scene.add(G); this.g.push(G); }, update(a) { this.g.forEach((G, i) => { const h = humans[i]; if (!(G.visible = !!h.gun && !h.off)) return; lerpBody(h.b[FARM + 2], a, G.position, G.quaternion); _v1.set(0, RIG.handY - PARTS[FARM][1][1], 0).applyQuaternion(G.quaternion); G.position.add(_v1); }); } }; cast_();
`);
cut("  for (const h of humans) { h.onStep = (f, s)", "\n  // ---- камера", `  const EV = { // події симуляції: звук, спалахи, підсумки випробувань
    step(p, s) { const v = near(p) * clamp(0.05 + s * 0.035, 0, 0.3); noise(650 + Math.random() * 300, 1.1, 0.07, v); thud(v * 0.7, 70); }, shot(m, hit) { const v = near(m.p); noise(1500, 0.6, 0.12, 0.6 * v); thud(0.5 * v, 110); fx.shot(m, hit); if (hit) spark(hit.p); }, hit(p) { const v = p ? near(p) : 1; thud(0.5 * v, 95); noise(900, 0.7, 0.09, 0.3 * v); }, spark: p => spark(p),
    bang(b) { noise(1700, 0.7, 0.08, b ? 0.5 : 0.35); if (b) thud(0.5, 120); }, ball: () => noise(420, 0.6, 0.16, 0.2), boom(p) { fx.boom(p); thud(1, 48); noise(220, 0.5, 0.7, 0.9, 'lowpass'); }, shotgun() { noise(900, 0.5, 0.2, 0.7); thud(0.7, 70); }, taser: () => noise(3200, 3, 0.25, 0.3), arc: (id, o) => fx.arc(humans[id], o),
    impact(p, v, tag, tr) { const a = near(p) * clamp((v - 1.2) * 0.09, 0, 0.7); thud(a, tag === 'crate' ? 130 : tr ? 60 : 88); noise(tr ? 1500 : tag === 'crate' ? 1100 : 480, tr ? 2.5 : 0.8, tr ? 0.22 : 0.1, a * 0.7); },
    testCut() { stopTest(); say('Випробування перервано: керуєш ти.'); }, testEnd: (id, r) => endTest(id, r),
  }, events = L => { for (const [n, ...a] of L) EV[n] && EV[n](...a); };
`);
rep("saved?.cy ?? 0.35", "saved?.cy ?? 0.35");
// клавіші й кнопки
rep("Space: () => me.jump = true, KeyF: () => me.shove()", "Space: () => send('jump'), KeyF: () => send('shove')"); rep("KeyB: () => ballAt(me)", "KeyB: () => ballAt()"); rep("KeyK: () => me.nm.send('shotFallToKnees'), KeyC: () => me.punch()", "KeyK: () => send('nm', 'shotFallToKnees'), KeyC: () => send('punch')");
rep("pinch = hyp(a.x - b.x, a.y - b.y); orbit = fire = null; dropDrag(); return; }", "pinch = hyp(a.x - b.x, a.y - b.y); orbit = null; dropFire(); dropDrag(); return; }");
rep("const R = rayFrom(e), h = world.ray(R.o, R.d, 60);\n", "const R = rayFrom(e), h = pick(R, 60);\n");
rep("drag = { id: e.pointerId, b: h.body, l: qirot(h.body.q, sub(h.p, h.body.p)).slice(), depth: h.t, t: h.p.slice(), R }; if (h.body.human) h.body.human.held = true; canvas", "drag = { id: e.pointerId }; send('grab', R, sim.ref(h.body), qirot(h.body.q, sub(h.p, h.body.p)).slice(), h.t); canvas");
rep("fire = { id: e.pointerId, R, t: 0.3 }; shoot(R, 95); return;", "fire = { id: e.pointerId }; send('fire', R); return;");
rep("if (fire && fire.id === e.pointerId) fire.R = rayFrom(e); else if (drag && drag.id === e.pointerId) drag.R = rayFrom(e);", "if (fire && fire.id === e.pointerId) sendLast('fire', rayFrom(e)); else if (drag && drag.id === e.pointerId) sendLast('drag', rayFrom(e));");
rep("tool === 'gun') { const R = rayFrom(e); aimAt(world.ray(R.o, R.d, 60), R); }", "tool === 'gun') sendLast('aim', rayFrom(e));"); rep("const R = rayFrom(e), h = world.ray(R.o, R.d, 40); canvas", "const R = rayFrom(e), h = pick(R, 40); canvas");
rep("if (fire && fire.id === e.pointerId) fire = null;", "if (fire && fire.id === e.pointerId) dropFire();");
rep("  const pointers = new Map(); let pinch = 0;", "  const pointers = new Map(), pick = (R, max) => { sim.shapes(); return world.ray(R.o, R.d, max); }, sendLast = (n, R) => { const l = cmds[cmds.length - 1]; if (remote && l && l[0] === n && l[2] === undefined) l[1] = R; else send(n, R); }; let pinch = 0;");
cut("  const dropDrag = () =>", "  function act({ hit, R })", "  const dropDrag = () => { if (drag) send('drop'); drag = null; canvas.classList.remove('grab'); }, dropFire = () => { if (fire) send('fire', null); fire = null; };\n  let fire = null; // затиснутий постріл: черга, поки кнопка внизу\n  const blast = p => send('boom', Array.from(p));\n");
rep("if (tool === 'gun') return aimAt(hit, R, 1); if (tool === 'shotgun') return shotgun(R); if (tool === 'taser') return taser(R);", "if (tool === 'gun') return send('aim', R, 1); if (tool === 'shotgun') return send('shotgun', R); if (tool === 'taser') return send('taser', R);");
rep("addBall(o.slice(), v.slice()); } else if (tool === 'shot') shoot(R, 95); }", "send('ball', o.slice(), v.slice()); } else if (tool === 'shot') send('shoot', R); }");
cut("  function addBall(p, v) {", "  const pushMe = ", "  const syncBalls = () => { for (const b of LEVEL.balls) if (!b.mesh) { const m = b.mesh = new THREE.Mesh(bg, bm); m.scale.setScalar(b.r); m.castShadow = m.receiveShadow = true; scene.add(m); balls.push({ b, m }); } }, ballAt = () => send('ballAt');\n");
cut("  const pushMe = () => {", "setSlow = v =>", "  const pushMe = () => { send('push'); thud(0.4, 90); }, trip = () => send('trip'), ram = () => send('ram'), ");
rep("reset = () => { stopTest(); resetLevel(); humans.forEach((h, i) => { h.nm.drunk = 0; h.teleport(SP[i][0], 0, SP[i][1], SP[i][2]); }); syncLab(); dropDrag(); }", "reset = () => { stopTest(); dropDrag(); send('reset'); }");
rep("canvas.dataset.tool = t; if (!test) { me.gun = t === 'gun'; me.aim = null; } };", "canvas.dataset.tool = t; send('gun', t === 'gun'); };"); rep("on('ball', () => ballAt(me));", "on('ball', () => ballAt());");
rep("TUNE[k] = i.value / 100; o.textContent", "tune({ [k]: i.value / 100 }); o.textContent");
rep("hold('b-jump', () => me.jump = true); hold('b-shove', () => me.shove()); hold('b-punch', () => me.punch());", "hold('b-jump', () => send('jump')); hold('b-shove', () => send('shove')); hold('b-punch', () => send('punch'));");
rep(", ctx = { w: world, truck, ball: addBall, boom: blast };", ";");
rep("() => { me.nm.send('leanRandom', { amount: me.nm.drunk ? 0 : 1 }); syncLab(); }", "() => send('nm', 'leanRandom', { amount: me.nm.drunk ? 0 : 1 })");
rep("TUNE.mortal = TUNE.mortal ? 0 : 1; if (!TUNE.mortal) for (const h of humans) h.nm.send('setCharacterHealth', { health: 1 }); syncLab();", "tune({ mortal: TUNE.mortal ? 0 : 1 }); syncLab();");
rep("() => me.nm.send('bodyRelax')", "() => send('nm', 'bodyRelax')"); rep("() => me.nm.send('setCharacterHealth', { health: 1 }).send('stopAllBehaviours') && syncLab()", "() => { send('nm', 'setCharacterHealth', { health: 1 }); send('nm', 'stopAllBehaviours'); }");
// далекі люди: видимість і груба сітка
cut("  // люди, яких не видно й поруч немає, завмирають", "  // лічильник і автопідбір", `  // хто потрапляє в кадр, вирішує камера; решту (фізика, запис ходи чи сон) — симуляція
  const cdir = new THREE.Vector3(), cwas = new THREE.Vector3(); let turnT = 0; const view = () => { cam.getWorldDirection(cdir); const T = performance.now(), da = cwas.lengthSq() ? cwas.angleTo(cdir) : 0, w = da / clamp((T - turnT) / 1000, 0.004, 0.1); cwas.copy(cdir); turnT = T; const half = Math.min(2.2, Math.atan(Math.tan(cam.fov * Math.PI / 360) * Math.max(1, cam.aspect)) + 0.3 + Math.min(0.8, w * 0.12)); // що швидше крутиться камера, то ширше беремо: сусіди готові до того, як увійдуть у кадр
    return { p: cam.position.toArray(), d: cdir.toArray(), c: Math.cos(half) }; };
  const looks = (a, sdt) => { cast_(); for (const p of puppets) { const h = p.h, m = p.mesh; if (h.off || h.fz || !(h === me || h.shown)) { if (m.visible) m.visible = false; continue; } p.update(a, sdt); if (p.skin) continue; m.visible = true; const d = cam.position.distanceTo(_v1.set(h.com[0], h.com[1], h.com[2])), lo = m.geometry === low.geo; if (d > (lo ? 8 : 9)) { if (!lo) m.geometry = low.geo; } else if (lo) m.geometry = kit.geo; m.castShadow = d < 18; } };
`);
rep(" · людей ' + world.humans.length + ' · підкроків ' + world.subN + (WK ? ' · WASM' : ' · JS');", " · людей ' + (info ? info.full + '+' + info.far : world.humans.length + '+' + world.far.length) + ' · підкроків ' + world.subN + ' · ' + ((remote ? wasmW : WK && WK.name) || 'JS') + (remote ? ' · окремий потік' : '');");
rep("dr = pf.draw / pf.n, busy = ph + dr;", "dr = pf.draw / pf.n, busy = remote ? dr : ph + dr;");
cut("  const cast = n => {", "  const setLite = v =>", "  let crowdN = 5, picked = false; const cast = () => { const n = lite && !picked ? 2 : crowdN; send('crowd', n); $('crowd').textContent = 'Людей: ' + n; }; on('crowd', () => { crowdN = lite && !picked ? 5 : crowdN < 15 ? 15 : crowdN < 30 ? 30 : 5; picked = true; cast(); });\n");
rep("size(); cast(v ? (test ? 1 + ctx.o.length : 2) : humans.length); };", "size(); cast(); };");
rep(`<button id="shd" aria-pressed="true">Тіні</button>`, `<button id="crowd" title="Скільки людей на полігоні: 5, 15 або 30">Людей: 5</button><button id="shd" aria-pressed="true">Тіні</button>`);
cut("  function startTest(T) {", "  function nextTest()", `  function startTest(T) { stopTest(1); drag = null; canvas.classList.remove('grab'); const [x, y, z, a] = T.at; send('test', T.id); cy = a + 0.55; cp = 0.2; idle = 0; cd = cdNow = 5; foc.set(x, y + 1.2, z); test = { T }; TB[T.id].classList.add('run'); say(T.t + ': триває…'); }
  function stopTest(keep) { if (test) { TB[test.T.id].classList.remove('run'); test = null; send('stopTest'); } if (!keep) { queue = []; score = null; all.textContent = 'Усі поспіль'; } }
`);
cut("  function tickTest() {", "  on('labt'", `  function endTest(id, q) { if (!test || test.T.id !== id) return; const T = test.T, r = !q.fell ? \`встояв, кроків: \${q.steps}\` : q.up ? \`впав, знову на ногах через \${(q.up - q.fell).toFixed(1)} с\` : 'впав і ще не підвівся'; if (score) { score.n++; if (!q.fell) score.stood++; else if (q.up) score.up++; else score.bad.push(T.t); } TB[id].classList.remove('run'); test = null; say(T.t + ': ' + r + '.'); if (score) nextTest(); }
`);
rep("ln = 0; for (const h of humans) {\n", "ln = 0; sim.shapes(); for (const h of humans) {\n      if (h.off || h.fz) continue; const kin = !!h.kin || !!h.far; if (h.kin) h.shapesNow();\n");
rep("circ(c, Z_, Y_, 0.05, CY); line(c, g, CY); if ((h.state", "circ(c, Z_, Y_, 0.05, CY); line(c, g, CY); if (kin) continue; if ((h.state");
cut("  // ---- фізичний тік\n", "  // ---- кадр\n", `  // ---- керування: напрям від клавіш чи стіка відносно камери
  const input = () => {
    const f = (key.KeyW || key.ArrowUp ? 1 : 0) - (key.KeyS || key.ArrowDown ? 1 : 0) - stick.y, s = (key.KeyA || key.ArrowLeft ? 1 : 0) - (key.KeyD || key.ArrowRight ? 1 : 0) - stick.x; let m = hyp(f, s); const run = key.ShiftLeft || key.ShiftRight || tb.run, sp = m > 0.08 ? (run ? 6.4 : 1.6) * Math.min(1, m) : 0, sn = Math.sin(cy), cs = Math.cos(cy); if (m < 1e-3) m = 1;
    return { x: (sn * f + cs * s) / m * sp, z: (cs * f - sn * s) / m * sp, grab: !!key.KeyE || tb.grab };
  };
  // скільки тіків порахувати: у потоці — попросити й показати останній готовий знімок, інакше порахувати тут
  let alpha = 1, noAlpha = 0; const advance = dt => {
    if (remote) {
      waitT += dt; if (waitT > (remote.ready ? 3 : 8)) local('немає відповіді');
      else {
        if (remote.ready) { let n = 0; while (acc >= DT / 2 && n < 7) { n++; acc -= DT; } if (acc > DT) acc = 0; const bufs = back.splice(0); remote.postMessage({ n, c: ts < 0.9 ? 1 : 2, in: input(), view: view(), cmds, bufs, dbg: debug }, bufs); cmds = []; } else acc = Math.min(acc, 7 * DT);
        if (!clock && got.length) { clock = new Clock(); clock.rt = tB = got[0].t - got[0].n; } // знімки чекають свого часу; події звучать разом із кадром, якому належать
        if (clock) { const o = clock.rt, st = dt * ts / DT, t = clock.frame(st, got.length ? got[got.length - 1].t : tB); if (t - o < st * 0.25) froze++; while (got.length && t > tB) { const m = got.shift(); sim.read(new Float32Array(m.buf), m.n * DT); tA = tB; tB = m.t; applyInfo(m.info); events(m.ev); back.push(m.buf); } alpha = tB > tA ? clamp((t - tA) / (tB - tA), 0, 1) : 1; }
        pf.phys += wms; wms = 0; return; }
    }
    sim.in = input(); sim.view = view(); let n = 0; while (acc >= DT && n < 7) { n++; acc -= DT; } if (acc > DT) acc = 0; pf.ticks += n; pf.phys += sim.run(n); alpha = sim.mix(clamp(acc / DT, 0, 1)); const L = sim.ev; sim.ev = []; events(L); me.gun = !!me.gun;
  };
`);
rep("acc += dt * ts; let n = 0; const tk0 = performance.now(); while (acc >= DT && n++ < 7) { tick(); acc -= DT; } pf.phys += performance.now() - tk0; if (acc > DT) acc = 0; const a = clamp(acc / DT, 0, 1), sdt", "acc += dt * ts; pf.want += (last - (pf.seen || last)) * 0.12 * ts; pf.seen = last; advance(dt); syncBalls(); const a = alpha, sdt");
rep("    for (const p of puppets) if (!p.h.off && !p.h.fz) p.update(a, sdt); guns.update(a);", "    looks(a, sdt); guns.update(a); if (remote) for (const h of humans) if (h.nm.fire && !h.off) { sim.shapes(); break; }");
rep("rope.visible = dotM.visible = !!(drag && drag.a); if (rope.visible) { ropeG.attributes.position.array.set([...drag.a, ...drag.t]); ropeG.attributes.position.needsUpdate = true; dotM.position.set(...drag.a); }", "{ const g = remote ? info && info.drag : sim.drag; rope.visible = dotM.visible = !!(drag && g && g.a); if (rope.visible) { ropeG.attributes.position.array.set([...g.a, ...g.t]); ropeG.attributes.position.needsUpdate = true; dotM.position.set(...g.a); } }");
rep("    lod(); if (resQ)", "    if (frames % 12 === 0) syncLab(); if (resQ)");
rep("wakeAll, cast, humans, world, startTest, blast, frame, setDebug, setTool, ballAt, ram,", "wakeAll: () => sim.wakeAll(), cast: n => { crowdN = n; picked = true; cast(); }, sim, send, local, remote: () => remote, info: () => info, humans, world, startTest, blast, frame, setDebug, setTool, ballAt, ram,");
rep("{ world, me, humans, truck, TUNE,", "{ world, me, humans, truck, TUNE, sim,");
rep(`<script type="module">\nimport * as THREE`, `<script type="module" id="app">\nimport * as THREE`);
// сітка персонажа: грубіша копія для далеких
rep("function buildBody() {", "function buildBody(H = 0.0165) {"); rep("  const H = 0.0165, { pos: P, idx } =", "  const { pos: P, idx } =");
rep("const LOOKS = [0xf2f0ea, 0xe0a126, 0xc8412d, 0x2a7f88, 0x2b3338];", "const LOOKS = [0xf2f0ea, 0xe0a126, 0xc8412d, 0x2a7f88, 0x2b3338, 0x7fa650, 0xd98c9a, 0x5a6fb0, 0xb7a58c];");
rep("$('load').remove(); document.body.classList.add('ready');", "if (remote && !remote.ready) $('loadmsg').textContent = 'Розминаю стікманів…'; else opened(); // картинка готова, а потік ще прогріває код");
s = s.replaceAll(", noAlpha = 0;", ";").replace(" me.gun = !!me.gun;", ""); fs.writeFileSync('index.html', s); console.log('ok', s.length);
