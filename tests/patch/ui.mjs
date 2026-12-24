import fs from 'node:fs'; let s = fs.readFileSync('index.html', 'utf8'); const R = f => fs.readFileSync('tests/patch/' + f, 'utf8');
const rep = (a, b) => { const n = s.split(a).length - 1; if (n !== 1) throw new Error(n + ' збігів: ' + a.slice(0, 100)); s = s.replace(a, () => b); };
const cut = (a, b, n) => { const i = s.indexOf(a), j = s.indexOf(b, i); if (i < 0 || j < 0) throw new Error('немає: ' + a); s = s.slice(0, i) + n + s.slice(j); };
cut("// ============================================================================\n//  6. СЦЕНА", "// ---- пікап: профіль кузова", R('scene.js'));
cut("const NOISE = `", "\nfunction bodyMaterial(col)", '');
// --- метадані, стилі
rep("<title>Стікман: активний регдол</title>", "<title>Стікман: полігон Euphoria</title>");
s = s.replace(/<meta name="claude:search"[^>]*>\n/, '');
s = s.replaceAll('<h1>Стікман: активний регдол</h1>', '<h1>Стікман: полігон Euphoria</h1>').replaceAll('<b>Стікман: активний регдол</b>', '<b>Стікман: полігон Euphoria</b>');
rep("--sand:#e3cdb2}", "--sand:#dde4e6}");
rep("#c[data-tool=ball],#c[data-tool=shot]{", "#c[data-tool=ball],#c[data-tool=shot],#c[data-tool=shotgun],#c[data-tool=taser],#c[data-tool=boom]{");
rep('</div><small>самовладання</small></div>', '</div><small>самовладання</small><div id="hpw" hidden><div id="hpbar"><div id="hp"></div></div><small>здоров’я</small></div></div>\n\n' + `<style>
#hpw{margin-top:7px}#hpbar{height:8px;background:#e3e7e6;border-radius:4px;overflow:hidden}#hp{height:100%;background:var(--rust);transform-origin:0 0}
#left{left:16px;top:150px;bottom:86px;width:270px;display:flex;flex-direction:column;align-items:flex-start;gap:8px;pointer-events:none}#left>*{pointer-events:auto}
#lab{background:var(--paper);border-radius:6px;padding:12px 14px 14px;width:100%;overflow-y:auto}#lab[hidden]{display:none}#lab h2{font-size:18px;font-weight:800;margin:14px 0 6px;line-height:1.1}#lab h2:first-child{margin-top:0}
.grid{display:grid;grid-template-columns:1fr 1fr;gap:5px}.grid button,#all{background:#eef1f0;min-height:36px;padding:4px 9px;font-size:16px;line-height:1.1;text-align:left}.grid button:hover,#all:hover{background:#dfe6e5}.grid button.run{background:var(--rust);color:#fff}.grid button[aria-pressed=true]{background:var(--ink);color:#fff}#all{width:100%;text-align:center;margin-top:8px;font-weight:700}
#res{margin:0;font-size:16px;min-height:2.7em;padding:8px 10px;background:var(--ink);color:#fff;border-radius:4px}
@media(max-width:560px){#left{top:106px;width:min(250px,calc(100vw - 32px))}}@media(max-height:640px){#left{top:126px}}@media(pointer:coarse){#left{bottom:240px}}@media(min-width:561px) and (max-width:1480px) and (pointer:fine){#left,#right{bottom:138px}}@media(pointer:coarse) and (max-height:520px){#left{bottom:68px}body #left{left:278px;top:14px}}
</style>
<div id="left" class="hud"><button id="labt" aria-expanded="true" aria-controls="lab">Випробування</button><div id="lab"><p id="res" role="status">Обери станцію: персонаж перенесеться туди й пройде її сам.</p></div></div>`);
rep(`<button data-t="shot" aria-pressed="false">Постріл</button>`, `<button data-t="shot" aria-pressed="false">Постріл</button><button data-t="shotgun" aria-pressed="false">Дробовик</button><button data-t="taser" aria-pressed="false">Тейзер</button><button data-t="boom" aria-pressed="false">Вибух</button>`);
rep(`<dt>1 2 3</dt><dd>рука, м'яч, постріл (утримуй — черга)</dd>`, `<dt>1 2 3</dt><dd>рука, м'яч, постріл (утримуй: черга)</dd><dt>4 5 6</dt><dd>дробовик, тейзер, вибух</dd><dt>K</dt><dd>впасти на коліна</dd>`);
// --- гра
rep('[2.2, 2.4, -2.6]', '[0.4, 4.2, -2.6]');
rep("const near = p =>", "const fx = new Effects(scene);\n  const near = p =>");
rep("Digit3: () => setTool('shot') }", "Digit3: () => setTool('shot'), Digit4: () => setTool('shotgun'), Digit5: () => setTool('taser'), Digit6: () => setTool('boom'), KeyK: () => me.nm.send('shotFallToKnees') }");
rep("  function act({ hit, R }) {", `  const blast = p => { explode(world, p); fx.boom(p); thud(1, 48); noise(220, 0.5, 0.7, 0.9, 'lowpass'); };
  const shotgun = R => { fire = null; const u = norm(cross(R.d, V(0, 1, 0))), v = cross(u, R.d).slice(), U = u.slice(); noise(900, 0.5, 0.2, 0.7); thud(0.7, 70); for (let i = 0; i < 8; i++) { const a = i * 0.785, r = i ? 0.028 * (0.6 + 0.4 * Math.random()) : 0, d = norm(add(R.d, add(mul(U, Math.cos(a) * r), mul(v, Math.sin(a) * r)))).slice(), hit = world.ray(R.o, d, 60); if (!hit) continue; spark(hit.p); const h = hit.body.human, k = clamp(1.25 - hit.t / 22, 0.35, 1); if (h) { h.hit(hit.body.part, hit.p, mul(d, 40 * k)); if (h !== me) h.onShoved?.(me); } else if (hit.body.im) hit.body.impulse(mul(d, 36 * k), hit.p); } };
  const taser = R => { const hit = world.ray(R.o, R.d, 40); noise(3200, 3, 0.25, 0.3); if (hit) spark(hit.p); const h = hit && hit.body.human; if (h) { h.nm.send('electrocute'); fx.arc(h, add(R.o, V(0, -0.35, 0))); if (h !== me) h.onShoved?.(me); } };
  function act({ hit, R }) { if (tool === 'shotgun') return shotgun(R); if (tool === 'taser') return taser(R); if (tool === 'boom') { if (hit) blast(mad(hit.p, hit.n, 0.12).slice()); return; }`);
rep("humans.forEach((h, i) => h.teleport(SP[i][0], 0, SP[i][1], SP[i][2])); dropDrag(); }", "stopTest(); resetLevel(); humans.forEach((h, i) => { h.nm.drunk = 0; h.teleport(SP[i][0], 0, SP[i][1], SP[i][2]); }); syncLab(); dropDrag(); }");
rep("  // ---- спалах влучання, лінія «руки»\n", `  // ---- випробування: кнопки, прогін, підсумок
  let test = null, queue = [], score = null; const say = t => $('res').textContent = t, TB = {}, ctx = { w: world, truck, ball: addBall, boom: blast };
  const lab = $('lab'), sect = t => { const h = document.createElement('h2'), g = document.createElement('div'); h.textContent = t; g.className = 'grid'; lab.append(h, g); return g; }, btn = (g, t, f, tip) => { const b = document.createElement('button'); b.textContent = t; if (tip) b.title = tip; b.addEventListener('click', e => { audio(); f(b); if (e.detail) b.blur(); }); g.append(b); return b; };
  for (const g of [...new Set(TESTS.map(t => t.g))]) { const G = sect(g); for (const T of TESTS) if (T.g === g) TB[T.id] = btn(G, T.t, () => { queue = []; score = null; startTest(T); }); }
  const all = document.createElement('button'); all.id = 'all'; all.textContent = 'Усі поспіль'; all.addEventListener('click', () => { audio(); if (queue.length) { stopTest(); say('Прогін зупинено.'); return; } queue = TESTS.slice(); score = { n: 0, stood: 0, up: 0, bad: [] }; nextTest(); all.blur(); }); $('res').after(all);
  { const G = sect('Стан персонажа'); TB.drunk_ = btn(G, "П'яний", () => { me.nm.send('leanRandom', { amount: me.nm.drunk ? 0 : 1 }); syncLab(); }); TB.mortal = btn(G, 'Смертність', () => { TUNE.mortal = TUNE.mortal ? 0 : 1; if (!TUNE.mortal) for (const h of humans) h.nm.send('setCharacterHealth', { health: 1 }); syncLab(); }, 'Влучання й удари віднімають здоров’я'); btn(G, 'Знепритомніти', () => me.nm.send('bodyRelax')); btn(G, 'Вилікувати', () => me.nm.send('setCharacterHealth', { health: 1 }).send('stopAllBehaviours') && syncLab()); }
  const syncLab = () => { TB.drunk_.setAttribute('aria-pressed', !!me.nm.drunk); TB.mortal.setAttribute('aria-pressed', !!TUNE.mortal); $('hpw').hidden = !TUNE.mortal; $('left').style.marginTop = TUNE.mortal ? '34px' : ''; }; syncLab();
  function startTest(T) { stopTest(1); resetLevel(); dropDrag(); me.nm.send('setCharacterHealth', { health: 1 }).send('stopAllBehaviours'); syncLab(); let [x, y, z, a] = T.at; if (T.ride) { const b = LEVEL[T.ride]; x = b.p[0]; z = b.p[2]; } me.want = [0, 0]; me.teleport(x, y, z, a); cy = a + 0.55; cp = 0.2; idle = 0; cd = cdNow = 5; foc.set(x, y + 1.2, z); test = { T, t: 0, i: 0, fell: 0, up: 0, s0: me.steps, best: 0 }; TB[T.id].classList.add('run'); say(T.t + ': триває…'); }
  function stopTest(keep) { if (test) { TB[test.T.id].classList.remove('run'); test.T.end?.(me); test = null; me.want = [0, 0]; } if (!keep) { queue = []; score = null; all.textContent = 'Усі поспіль'; } }
  function nextTest() { const T = queue.shift(); if (T) { startTest(T); all.textContent = 'Зупинити прогін, ще ' + queue.length; } else if (score) { say(\`Прогін: \${score.n} станцій. Встояв на \${score.stood}, впав і встав на \${score.up}\` + (score.bad.length ? ', не встиг підвестися: ' + score.bad.join(', ') : '') + '.'); score = null; all.textContent = 'Усі поспіль'; } }
  function tickTest() {
    const q = test; q.T.f(me, q.t, q.i++, ctx); q.t += DT; const down = me.state !== 'stand'; if (down && !q.fell) { q.fell = q.t; } if (q.fell && !down && !q.up) q.up = q.t; if (down) q.up = 0;
    if (q.t < q.T.T) return; const n = me.steps - q.s0, r = !q.fell ? \`встояв, кроків: \${n}\` : q.up ? \`впав, знову на ногах через \${(q.up - q.fell).toFixed(1)} с\` : 'впав і ще не підвівся'; if (score) { score.n++; if (!q.fell) score.stood++; else if (q.up) score.up++; else score.bad.push(q.T.t); } stopTest(1); say(q.T.t + ': ' + r + '.'); if (score) nextTest();
  }
  on('labt', () => { const o = lab.hidden; lab.hidden = !o; $('labt').setAttribute('aria-expanded', o); }); if (innerWidth < 900) { lab.hidden = true; $('labt').setAttribute('aria-expanded', false); }

  // ---- спалах влучання, лінія «руки»
`);
rep("me.grab = !!key.KeyE || tb.grab;", "me.grab = !!key.KeyE || tb.grab; if (test && sp > 0) { stopTest(); say('Випробування перервано: керуєш ти.'); } if (test) tickTest(); updateLevel(world, DT);");
rep("for (const { b, m } of S.crates) { lerpBody(b, a, m.position, m.quaternion); }", "for (const { b, m, u } of S.viz) { lerpBody(b, a, m.position, m.quaternion); if (u) u.value -= b.v[2] * sdt; } fx.update(sdt, humans, renderer.domElement.height * 1.0);");
rep("addEventListener('resize', size); size();", "addEventListener('resize', () => { size(); renderer.render(scene, cam); }); size(); // без чорного кадру");
rep("$('calm').style.transform =", "if (TUNE.mortal) $('hp').style.transform = `scaleX(${clamp(me.nm.health, 0, 1).toFixed(3)})`; $('calm').style.transform =");
rep("if (b.human) b.human.teleport(0, 0, 0, 0); else { b.v.fill(0); b.w.fill(0); b.place([0, 6, -4], [0, 0, 0, 1]); }", "if (b.human) b.human.teleport(0, 0, 0, 0); else if (b.home) resetProp(b); else { b.v.fill(0); b.w.fill(0); b.place([0, 6, -4], [0, 0, 0, 1]); }");
rep("Object.assign(window.game, { frame,", "Object.assign(window.game, { TESTS, startTest, blast, frame,");
// --- нові дії: удар, пістолет, партнери у випробуваннях, вода
rep(`<button data-t="taser" aria-pressed="false">Тейзер</button>`, `<button data-t="gun" aria-pressed="false">Пістолет</button><button data-t="taser" aria-pressed="false">Тейзер</button>`);
rep(`<dt>E</dt><dd>триматись (утримуй)</dd><dt>F</dt><dd>штовхнути того, хто попереду</dd>`, `<dt>E</dt><dd>утримуй: взяти ящик, людину, борт пікапа, перекладину</dd><dt>F</dt><dd>штовхнути або кинути ящик</dd><dt>C</dt><dd>ударити</dd><dt>7</dt><dd>пістолет у руці</dd>`);
rep(`<button id="b-shove">Поштовх</button>`, `<button id="b-shove">Поштовх</button><button id="b-punch">Удар</button>`);
rep("hold('b-shove', () => me.shove());", "hold('b-shove', () => me.shove()); hold('b-punch', () => me.punch());");
rep("KeyK: () => me.nm.send('shotFallToKnees') }[e.code]", "KeyK: () => me.nm.send('shotFallToKnees'), KeyC: () => me.punch(), Digit7: () => setTool('gun') }[e.code]");
rep("canvas.dataset.tool = t; };", "canvas.dataset.tool = t; if (!test) { me.gun = t === 'gun'; me.aim = null; } };");
rep("#c[data-tool=shotgun],", "#c[data-tool=shotgun],#c[data-tool=gun],");
rep("  function act({ hit, R }) { ", `  const aimAt = (hit, R, shot) => { if (!me.gun || test) return; const h = hit && hit.body.human, p = (hit ? hit.p : mad(R.o, R.d, 30)).slice(), n = me.aim ? me.aim.shots : 0; if (h === me) return; me.aim = h ? { h, part: hit.body.part, shots: n, hold: 3, t: 0 } : { p, shots: n, hold: 3, t: 0 }; if (shot) me.aim.shots = Math.min(3, n + 1); };
  function act({ hit, R }) { if (tool === 'gun') return aimAt(hit, R, 1); `);
rep("e.pointerType === 'mouse' && tool === 'hand') {", "e.pointerType === 'mouse' && tool === 'gun') { const R = rayFrom(e); aimAt(world.ray(R.o, R.d, 60), R); } else if (e.pointerType === 'mouse' && tool === 'hand') {");
rep("h.onHit = p => {", "h.onShot = (m, hit) => { const v = near(m.p); noise(1500, 0.6, 0.12, 0.6 * v); thud(0.5 * v, 110); fx.shot(m, hit); if (hit) spark(hit.p); }; h.onHit = p => {");
rep("i) => new Human(world, x, z, y, { lazy: 0.5 + i * 0.25 }))", "i) => new Human(world, x, z, y, { lazy: 0.5 + i * 0.25, kind: i % 2, swimT: i ? 45 : 0 }))");
// ---- запобіжник: хто все ж випав за край світу, повертається на майданчик
rep("    if (world.broken) {", "    for (const h of humans) if (h.com[1] < -25) h.teleport(0, 0, 0, 0); for (const b of LEVEL.viz) if (b.p[1] < -25 && b.home) resetProp(b);\n    if (world.broken) {");
rep("waterForces(h, DT) > 2.4", "waterForces(h, DT) > 6");
rep("me.teleport(x, y, z, a); cy = a + 0.55;", "me.teleport(x, y, z, a); ctx.o = (T.with || []).map((q, k) => { const o = humans[k + 1]; o.nm.send('stopAllBehaviours'); freeAgent(o); o.teleport(...q); o.helper = false; o.agent = { update() { } }; return o; }); me.gun = false; me.aim = null; cy = a + 0.55;");
rep("test.T.end?.(me); test = null; me.want = [0, 0]; }", "test.T.end?.(me, ctx); const n = ctx.o.length; test = null; for (let k = 0; k <= n; k++) { const h = humans[k]; freeAgent(h); if (k) { h.nm.send('stopAllBehaviours'); h.nm.drunk = 0; h.teleport(SP[k][0], 0, SP[k][1], SP[k][2]); } } ctx.o = []; me.gun = tool === 'gun'; syncLab(); }");
rep("const down = me.state !== 'stand'; if (down", "const down = /fall|down|getup|kneel/.test(me.state); if (down");
rep("const lying = me.state !== 'stand',", "const lying = /fall|down|getup|kneel/.test(me.state),");
rep("function resetLevel() { for (const b of LEVEL.viz) if (b.im) resetProp(b); }", "function resetLevel() { for (const b of LEVEL.viz) if (b.im) resetProp(b); resetYard(LEVEL.world); }");
rep("for (const p of puppets) p.update(a, sdt);", "for (const p of puppets) p.update(a, sdt); guns.update(a);");
rep("  // ---- звук: усе синтезовано", `  const guns = { g: humans.map(() => { const G = new THREE.Group(), m = new THREE.MeshStandardMaterial({ color: 0x20262a, roughness: 0.4, metalness: 0.5 }), a = new THREE.Mesh(new THREE.BoxGeometry(0.03, 0.2, 0.036), m), b = new THREE.Mesh(new THREE.BoxGeometry(0.028, 0.045, 0.11), m); a.position.set(0, -0.10, 0.045); b.position.set(0, -0.015, -0.005); a.castShadow = b.castShadow = true; G.add(a, b); G.visible = false; scene.add(G); return G; }), update(a) { humans.forEach((h, i) => { const G = this.g[i]; if (!(G.visible = !!h.gun)) return; lerpBody(h.b[FARM + 2], a, G.position, G.quaternion); _v1.set(0, RIG.handY - PARTS[FARM][1][1], 0).applyQuaternion(G.quaternion); G.position.add(_v1); }); } };
  // ---- звук: усе синтезовано`);
// ---- легкий режим: двоє людей замість п'яти, простіші тіні й роздільність; вмикається кнопкою або сам, якщо кадри повільні
rep("@media(pointer:coarse) and (max-height:520px){#left{", "@media(pointer:coarse) and (max-height:520px){body #right,body #left{"); rep("(pointer:fine){#left,#right{", "(pointer:fine){body #left,body #right{");
rep(`<button id="snd"`, `<button id="lite" aria-pressed="false">Легкий режим</button><button id="snd"`);
rep("for (const n of npcs) n.update(DT, me, truck);", "for (const n of npcs) if (!n.h.off) n.update(DT, me, truck);");
rep("    for (const h of humans) { h.update(DT);", "    for (const h of world.humans) { h.update(DT);");
rep("fx.update(sdt, humans,", "fx.update(sdt, world.humans,");
rep("for (const p of puppets) p.update(a, sdt);", "for (const p of puppets) if (!p.h.off) p.update(a, sdt);");
rep("  function startTest(T) {", `  let lite = false, liteSet = false;
  const cast = n => { let out = false; humans.forEach((h, i) => { const off = i >= n; if (!!h.off === off) return; h.off = off; puppets[i].mesh.visible = !off; h.nm.send('stopAllBehaviours'); freeAgent(h); h.release(); h.gun = false; h.teleport(SP[i][0], 0, SP[i][1], SP[i][2]); out = out || off; }); if (out) { for (const h of humans) if (!h.off) { h.release(); h.foe = h.saving = null; } if (drag && drag.b.human && drag.b.human.off) dropDrag(); } world.humans.length = 0; world.humans.push(...humans.filter(h => !h.off)); };
  const setLite = v => { lite = v; $('lite').setAttribute('aria-pressed', v); PR = v ? 1 : Math.min(devicePixelRatio || 1, 1.75); renderer.setPixelRatio(PR); const k = v ? 1024 : 2048, sh = S.sun.shadow; if (sh.mapSize.x !== k) { sh.mapSize.set(k, k); sh.map?.dispose(); sh.map = null; } size(); cast(v ? (test ? 1 + ctx.o.length : 2) : humans.length); }; on('lite', () => { liteSet = true; setLite(!lite); });
  function startTest(T) {`);
rep("ctx.o = (T.with || []).map(", "if (lite) cast(1 + (T.with || []).length); ctx.o = (T.with || []).map(");
rep("ctx.o = []; me.gun = tool === 'gun';", "ctx.o = []; if (lite) cast(2); me.gun = tool === 'gun';");
rep("if (!force) { slowF = slowF * 0.96 + (now - (frame.p || now)) * 0.04; frame.p = now; if (frames === 150 && slowF > 26 && PR > 1) { PR = 1; renderer.setPixelRatio(1); S.sun.shadow.mapSize.set(1024, 1024); S.sun.shadow.map?.dispose(); S.sun.shadow.map = null; size(); } }", "if (!force) { slowF = slowF * 0.98 + Math.min(100, now - (frame.p || now)) * 0.02; frame.p = now; if (!lite && !liteSet && frames > 200 && slowF > 22) { liteSet = true; setLite(true); say('Кадри йшли повільно, тому ввімкнувся легкий режим. Вимкнути можна кнопкою внизу.'); } }");
rep("Object.assign(window.game, { TESTS,", "Object.assign(window.game, { TESTS, setLite, humans, world,");
fs.writeFileSync('index.html', s); console.log('ok', s.length);
