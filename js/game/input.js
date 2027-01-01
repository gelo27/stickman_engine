// @ клавіатура, миша, дотик, кнопки
import * as THREE from 'three';
import { V, sub, mad, hyp, len, clamp, lerp, qirot } from '../core/math.js';
import { TUNE } from '../human/rig.js';
import { ARMS, BALL } from '../combat/weapons.js';
import { LEVEL } from '../level/config.js';
import { _v1 } from '../view/looks.js';
import { armIcon } from '../view/weaponArt.js';
import { $ } from './dom.js';
import { canvas, phone, scene, cam, sim, world, crowd } from './stage.js';
import { cast_, nadeG, nadeM, balls, bg, bm, gunM, rocketG, chargeG, lyingG } from './items.js';
import { send, tune } from './remote.js';
import { ac, vol, loud, play, audio, thud } from './sound.js';
import { key, stick, tb, pl } from './controls.js';
import { on } from './ui.js';
import { stopTest } from './testLab.js';
import { forceLines } from './debugDraw.js';
import { vk, vp, vPad, vBoost } from './driving.js';
import { film, setCine } from './director.js';
import { setTongue } from './talk.js';
import { gs } from './state.js';

// ---- камера
gs.cy = gs.saved?.cy ?? 0.35;

let orbit = null;
const typing = e => /INPUT|SELECT|TEXTAREA/.test(e.target.tagName) && e.target.type !== 'range';
addEventListener('keydown', e => { if (typing(e) || e.ctrlKey || e.metaKey) return; if (/^(Space|Arrow)/.test(e.code)) e.preventDefault(); if (e.code === 'Tab' && gs.tool === 'play' && (pl.lock || pl.soft)) { e.preventDefault(); if (!pl.wh) wheel(true); return; } if (e.repeat) return; audio(); key[e.code] = true; const a = { Space: () => send('jump'), KeyF: () => send('shove'), KeyQ: () => trip(), KeyT: () => setSlow(!gs.slow), KeyV: () => { if (gs.tool === 'play') gs.cd = gs.cd < 3.4 ? 4.4 : gs.cd < 5.6 ? 7 : 2.6; else ram(); }, KeyG: () => setDebug(!gs.debug), KeyR: () => send('reload'), KeyB: () => ballAt(), KeyX: () => pushMe(), Digit1: () => setArm(0), Digit2: () => setArm(1), Digit3: () => setArm(2), Digit4: () => setArm(3), Digit5: () => setArm(4), Digit6: () => setArm(5), Digit7: () => setArm(6), Digit8: () => setArm(7), Digit9: () => setArm(8), Digit0: () => setArm(9), Minus: () => setArm(10), Equal: () => setArm(11), BracketLeft: () => setArm(12), BracketRight: () => setArm(13), Backslash: () => setArm(14), KeyH: () => send('det'), KeyJ: () => send('jet'), KeyZ: () => send('web'), Escape: () => { if (pl.wh) wheel(false); else leave(); }, KeyK: () => send('nm', 'shotFallToKnees'), KeyN: () => send('ko'), KeyY: () => setCine(!film.on) }[e.code]; if (a) a(); });
addEventListener('keyup', e => { key[e.code] = false; if (e.code === 'Tab' && pl.wh) wheel(false, true); });
addEventListener('blur', () => { for (const k in key) key[k] = false; pl.fire = pl.aim = false; if (pl.wh) wheel(false); });
const rayFrom = e => { const r = canvas.getBoundingClientRect(), v = _v1.set((e.clientX - r.left) / r.width * 2 - 1, -(e.clientY - r.top) / r.height * 2 + 1, 0.5).unproject(cam).sub(cam.position).normalize(); return { o: cam.position.toArray(), d: v.toArray() }; };

// поворот камери: з прицілом і коли під прицілом хтось є — повільніше, щоб легше було втримати
export const look = (dx, dy, k) => { if (pl.wh) return; const i = pl.info, q = k * pl.sens * lerp(1, 0.5, pl.A) * (i && i.id >= 0 && (pl.A > 0.3 || pl.fire) ? phone ? 0.6 : 0.85 : 1); gs.cy -= dx * q; gs.cp = clamp(gs.cp + dy * q * 0.85, -0.8, 1.25); if (Math.abs(dx) + Math.abs(dy) > (vk.on && !phone ? 2 : 0)) gs.idle = 0; pl.look = gs.last; };
const press = v => { if (v && pl.wh) return; if (v && !pl.fire) { pl.n++; pl.t0 = gs.last; } pl.fire = v; }, playing = () => gs.tool === 'play', setArm = i => { if (gs.tool !== 'play') setTool('play'); send('arm', i); if (i !== pl.w) { play(i ? 'magin' : 'swish', i ? 0.35 : 0.2, null, 0, 1.25); if (i && i < 4) play('slide', 0.3, null, 0, 1.1, 0.09); } pl.w = i; pl.armT = gs.last; pl.used = true; if (pl.wh) wheel(false); };
export { press, setArm };

// кільце зброї: поки відкрите, час сповільнено; на ПК обирає напрям миші, на телефоні — дотик
const pickW = i => { if (i === pl.ws) return; pl.ws = i; for (const b of document.querySelectorAll('#ring button')) b.classList.toggle('sel', +b.dataset.w === i); const G = ARMS[i < 0 ? pl.w : i], n = pl.info && (i < 0 || i === pl.w) && G.mag ? pl.info.m + ' / ' + G.mag : ''; $('r-n').innerHTML = G.n + (n ? '<small>' + n + '</small>' : ''); };
export const wheel = (on, take) => { if (on === pl.wh || on && vk.on) return; pl.wh = on; pl.wx = pl.wy = 0; $('arms').classList.toggle('open', on); $('b-arm').setAttribute('aria-expanded', on); if (on) { pl.fire = false; pl.ws = -2; pickW(-1); } else if (take && pl.ws >= 0) setArm(pl.ws); };
ARMS.forEach((a, i) => { const b = document.createElement('button'), q = i / ARMS.length * 6.28318; b.dataset.w = i; b.setAttribute('aria-pressed', i === 0); b.style.setProperty('--x', Math.sin(q).toFixed(4)); b.style.setProperty('--y', (-Math.cos(q)).toFixed(4)); b.innerHTML = armIcon(i) + '<span>' + a.n + '</span>'; $('ring').append(b); });
$('arms').addEventListener('pointerdown', e => { if (e.target.closest('button')) return; e.preventDefault(); wheel(false); });

// захоплений курсор: гра ховає його лише тоді, коли браузер справді віддав мишу. Після Esc браузер відмовляє ще понад секунду — просимо знову, доки не віддасть.
// Де захоплення не буває зовсім (сторінка вбудована без дозволу) — курсор ховається лише над грою, а біля краю вікна камера докручується сама
const LOCK = { every: 200, for: 2800 }, ask = raw => { // raw — рух миші без прискорення; не всюди є
    if (pl.lock || !pl.ask || !playing()) return; let over = false, p; const no = e => { if (over || pl.lock) return; over = true; pl.no = null; if (raw && e && e.name === 'NotSupportedError') { pl.raw = false; ask(false); } else refused(e); };
    pl.no = no; try { p = raw ? canvas.requestPointerLock({ unadjustedMovement: true }) : canvas.requestPointerLock(); } catch (e) { return no(e); } if (p && p.catch) { pl.no = null; p.catch(no); } },
  refused = e => { const box = /sandbox/i.test(e && e.message || ''), late = performance.now() - pl.askT > LOCK.for; if (box) pl.box = true; if (pl.ask && !box && !late) { setTimeout(ask, LOCK.every, pl.raw !== false); return; } pl.ask = false; if (!pl.got && playing()) { pl.soft = true; modes(); } },
  enter = () => { audio(); if (!playing() || pl.lock || pl.box && pl.soft) return; pl.askT = performance.now(); if (!pl.ask) { pl.ask = true; ask(pl.raw !== false); } },
  leave = () => { pl.ask = false; if (pl.soft) { pl.soft = false; modes(); } }, modes = () => { const on = playing() && (pl.lock || pl.soft); if (!on) { pl.fire = pl.aim = false; pl.ox = pl.oy = 0; } document.body.classList.toggle('lock', on); document.body.classList.toggle('on', playing() && (on || phone)); };
export { modes };
document.addEventListener('pointerlockchange', () => { pl.lock = document.pointerLockElement === canvas; if (pl.lock) { pl.got = true; pl.ask = pl.soft = false; if (!playing()) document.exitPointerLock(); } modes(); });
document.addEventListener('pointerlockerror', () => { if (pl.no) pl.no(null); });
addEventListener('blur', () => { pl.ask = false; pl.ox = pl.oy = 0; });
document.documentElement.addEventListener('mouseleave', () => { if (pl.soft) { pl.ox = pl.oy = 0; pl.fire = pl.aim = false; } });
canvas.addEventListener('click', e => { if (e.pointerType !== 'touch' && !phone) enter(); });
addEventListener('mousemove', e => { if (!pl.lock && !pl.soft) return; const x = e.movementX, y = e.movementY; if (Math.abs(x) > 400 || Math.abs(y) > 400) return; if (pl.wh) { pl.wx += x; pl.wy += y; const l = hyp(pl.wx, pl.wy); if (l > 90) { pl.wx *= 90 / l; pl.wy *= 90 / l; } pickW(l < 26 ? -1 : Math.round((Math.atan2(pl.wx, -pl.wy) / 6.28318 + 1) * ARMS.length) % ARMS.length); return; } look(x, y, 0.0023); if (pl.soft) { const m = 0.06; pl.ox = e.clientX < innerWidth * m ? -1 : e.clientX > innerWidth * (1 - m) ? 1 : 0; pl.oy = e.clientY < innerHeight * m ? -1 : e.clientY > innerHeight * (1 - m) ? 1 : 0; } });
addEventListener('mousedown', e => { if (!pl.lock && !pl.soft) return; if (pl.wh) { if (e.button === 0) wheel(false, true); return; } if (e.button === 0) press(true); else if (e.button === 2) pl.aim = true; });
addEventListener('mouseup', e => { if (e.button === 0) press(false); else if (e.button === 2) pl.aim = false; });
const pointers = new Map(), pick = (R, max) => { sim.shapes(); return world.ray(R.o, R.d, max); }, sendLast = (n, R) => { const l = gs.cmds[gs.cmds.length - 1]; if (gs.remote && l && l[0] === n && l[2] === undefined) l[1] = R; else send(n, R); };
let pinch = 0;
canvas.addEventListener('pointerdown', e => {
  audio(); try { canvas.setPointerCapture(e.pointerId); } catch (_) { } const r = canvas.getBoundingClientRect(); if (document.activeElement && document.activeElement !== document.body) document.activeElement.blur();
  if (e.pointerType === 'touch' && e.clientX - r.left < r.width * 0.42 && e.clientY - r.top > r.height * 0.42 && stick.id < 0) { stick.id = e.pointerId; stick.x0 = e.clientX; stick.y0 = e.clientY; const s = $('stick'); s.style.left = e.clientX - r.left + 'px'; s.style.top = e.clientY - r.top + 'px'; s.classList.add('on'); return; }
  if (gs.tool === 'play' && e.pointerType !== 'touch') return; pointers.set(e.pointerId, { x: e.clientX, y: e.clientY }); if (pointers.size === 2) { const [a, b] = [...pointers.values()]; pinch = hyp(a.x - b.x, a.y - b.y); orbit = null; dropFire(); dropDrag(); return; }
  const R = rayFrom(e), h = gs.tool === 'play' ? null : pick(R, 60);
  if (gs.tool === 'hand' && e.button === 0 && h && h.body.im) { gs.drag = { id: e.pointerId }; send('grab', R, sim.ref(h.body), qirot(h.body.q, sub(h.p, h.body.p)).slice(), h.t); canvas.classList.add('grab'); return; }
  if (gs.tool === 'shot' && e.button === 0 && h && h.body.im) { fire = { id: e.pointerId }; send('fire', R); return; }
  orbit = { id: e.pointerId, x: e.clientX, y: e.clientY, mv: 0, btn: e.button, hit: h, R };
});
canvas.addEventListener('pointermove', e => {
  if (e.pointerId === stick.id) { const dx = e.clientX - stick.x0, dy = e.clientY - stick.y0, l = hyp(dx, dy), k = Math.min(1, l / 52); { const r = l > (tb.run ? 58 : 70); if (r !== tb.run) { tb.run = r; $('stick').classList.toggle('run', r); } } /* відтягнув далі за край — біг */ stick.x = l ? dx / l * k : 0; stick.y = l ? dy / l * k : 0; $('knob').style.transform = `translate(${stick.x * 44}px,${stick.y * 44}px)`; return; }
  const p = pointers.get(e.pointerId); if (p) { p.x = e.clientX; p.y = e.clientY; if (pointers.size === 2) { const [a, b] = [...pointers.values()], d = hyp(a.x - b.x, a.y - b.y); gs.cd = clamp(gs.cd * pinch / Math.max(d, 1), 2, 12); pinch = d; return; } }
  if (fire && fire.id === e.pointerId) sendLast('fire', rayFrom(e)); else if (gs.drag && gs.drag.id === e.pointerId) sendLast('drag', rayFrom(e)); else if (orbit && orbit.id === e.pointerId) { const dx = e.clientX - orbit.x, dy = e.clientY - orbit.y; orbit.x = e.clientX; orbit.y = e.clientY; orbit.mv += Math.abs(dx) + Math.abs(dy); if (gs.tool === 'play') look(dx, dy, 0.0060); else { gs.cy -= dx * 0.0052; gs.cp = clamp(gs.cp + dy * 0.004, -0.25, 1.25); gs.idle = 0; } } else if (e.pointerType === 'mouse' && gs.tool === 'hand') { const R = rayFrom(e), h = pick(R, 40); canvas.classList.toggle('over', !!(h && h.body.im)); }
});
const up = e => { if (e.pointerId === stick.id) { stick.id = -1; stick.x = stick.y = 0; tb.run = false; $('stick').classList.remove('run'); $('stick').classList.remove('on'); $('knob').style.transform = ''; return; } pointers.delete(e.pointerId); if (fire && fire.id === e.pointerId) dropFire(); if (gs.drag && gs.drag.id === e.pointerId) dropDrag(); if (orbit && orbit.id === e.pointerId) { if (orbit.mv < 7 && orbit.btn === 0 && e.type === 'pointerup') act(orbit); orbit = null; } };
canvas.addEventListener('pointerup', up);
canvas.addEventListener('pointercancel', up);
canvas.addEventListener('contextmenu', e => e.preventDefault());
canvas.addEventListener('wheel', e => { e.preventDefault(); if (pl.lock || pl.soft) { pl.wheel += e.deltaY; if (Math.abs(pl.wheel) > 40 && gs.last - (pl.armT || 0) > 110) { if (pl.info && pl.info.gv) { pl.armT = gs.last - 60; send('gvd', pl.wheel > 0 ? -1 : 1); } else setArm((pl.w + (pl.wheel > 0 ? 1 : ARMS.length - 1)) % ARMS.length); pl.wheel = 0; } } else gs.cd = clamp(gs.cd * Math.exp(e.deltaY * 0.0011), 2, 12); }, { passive: false });
const dropDrag = () => { if (gs.drag) send('drop'); gs.drag = null; canvas.classList.remove('grab'); }, dropFire = () => { if (fire) send('fire', null); fire = null; };
let fire = null; // затиснутий постріл: черга, поки кнопка внизу
export const blast = p => send('boom', Array.from(p));
function act({ hit, R }) { if (gs.tool === 'play') return; if (gs.tool === 'shotgun') return send('shotgun', R); if (gs.tool === 'taser') return send('taser', R); if (gs.tool === 'boom') { if (hit) blast(mad(hit.p, hit.n, 0.12).slice()); return; } if (gs.tool === 'ball') { const o = mad(R.o, R.d, 0.6), t = hit ? hit.p : mad(R.o, R.d, 20), d = sub(t, o), T = clamp(len(d) / 15, 0.12, 1.4), v = V(d[0] / T, d[1] / T + 4.9 * T, d[2] / T); send('ball', o.slice(), v.slice()); } else if (gs.tool === 'shot') send('shoot', R); }

// ---- м'ячі та дії
cast_();
export const syncBalls = () => { for (const q of balls) if (q.k !== q.b.kind) { const k = q.k = q.b.kind; q.m.visible = k !== 9 && k !== 8; q.m.material = k === 1 ? nadeM : k === 2 || k === 3 || k === 5 ? gunM : bm; q.m.geometry = k === 1 ? nadeG : k === 2 ? chargeG : k === 3 ? rocketG : k === 5 ? lyingG : bg; q.m.scale.setScalar(k === 4 ? BALL.r : k ? 1 : q.b.r); } for (const b of LEVEL.balls) if (!b.mesh) { const m = b.mesh = new THREE.Mesh(bg, bm); m.scale.setScalar(b.r); m.castShadow = m.receiveShadow = true; scene.add(m); balls.push({ b, m }); } }, ballAt = () => send('ballAt');
const pushMe = () => { send('push'); thud(0.4, 90); }, trip = () => send('trip'), ram = () => send('ram'), setSlow = v => { gs.slow = v; $('slow').setAttribute('aria-pressed', v); }, setDebug = v => { gs.debug = v; $('dbg').setAttribute('aria-pressed', v); for (const p of [crowd]) { p.mat.transparent = v; p.mat.opacity = v ? 0.32 : 1; p.mat.depthWrite = !v; p.mat.needsUpdate = true; } forceLines.visible = v; }, reset = () => { stopTest(); dropDrag(); send('reset'); }, setTool = t => { gs.tool = t; for (const b of document.querySelectorAll('#tools button')) b.setAttribute('aria-pressed', b.dataset.t === t); canvas.dataset.tool = t; if (t !== 'play' && pl.lock) document.exitPointerLock(); if (t !== 'play') pl.soft = pl.ask = false; modes(); };
export { ram, setDebug, setTool };

on('push', pushMe);
on('koB', () => send('ko'));
on('ram', ram);
on('trk', () => { if (gs.tool !== 'play') setTool('play'); stopTest(); send('track'); gs.cy = Math.PI / 2; });
on('ball', () => ballAt());
on('slow', () => setSlow(!gs.slow));
on('dbg', () => setDebug(!gs.debug));
on('reset', reset);
const setVol = (n, m = n <= 0) => { gs.volN = n; gs.mute = m; $('t-vol').value = Math.round(n * 100); $('o-vol').textContent = Math.round(n * 100) + '%'; $('snd').setAttribute('aria-pressed', !gs.mute); if (vol) vol.gain.setTargetAtTime(loud(), ac.currentTime, 0.02); try { localStorage.setItem('vol', Math.round(n * 100)); } catch (_) { } };
{ let n = 1; try { const v = localStorage.getItem('vol'); if (v !== null && +v >= 0 && +v <= 100) n = +v / 100; } catch (_) { } setVol(n); $('t-vol').addEventListener('input', e => { audio(); setVol(e.target.value / 100); }); }
{ const i = $('t-car'), o = $('o-car'), f = () => { gs.carN = i.value / 100; o.textContent = i.value + '%'; }; try { const v = localStorage.getItem('volCar'); if (v !== null && +v >= 0 && +v <= 100) i.value = v; } catch (_) { } f(); i.addEventListener('input', () => { audio(); f(); try { localStorage.setItem('volCar', i.value); } catch (_) { } }); }
{ const i = $('t-voice'), o = $('o-voice'), f = () => { gs.voiceN = i.value / 100; o.textContent = i.value + '%'; }; try { const v = localStorage.getItem('volVoice'); if (v !== null && +v >= 0 && +v <= 100) i.value = v; } catch (_) { } f(); i.addEventListener('input', () => { audio(); f(); try { localStorage.setItem('volVoice', i.value); } catch (_) { } }); }
{ const i = $('t-tongue'), c = $('t-subs'); try { const v = localStorage.getItem('tongue'); if (v && [...i.options].some(x => x.value === v)) i.value = v; c.checked = localStorage.getItem('subs') !== '0'; } catch (_) { } gs.tongue = i.value; gs.subs = c.checked; i.addEventListener('change', () => { setTongue(gs.tongue = i.value); try { localStorage.setItem('tongue', i.value); } catch (_) { } }); c.addEventListener('change', () => { gs.subs = c.checked; try { localStorage.setItem('subs', c.checked ? '1' : '0'); } catch (_) { } }); }
on('snd', () => setVol(gs.mute && gs.volN <= 0 ? 0.5 : gs.volN, !gs.mute));
for (const b of document.querySelectorAll('#tools button')) b.addEventListener('click', e => { audio(); setTool(b.dataset.t); if (e.detail) b.blur(); });
on('more', () => { const p = $('panel'), o = p.hidden; p.hidden = !o; $('more').setAttribute('aria-expanded', o); });
if (innerWidth < 900) { $('panel').hidden = true; $('more').setAttribute('aria-expanded', false); }
for (const k of ['arcade', 'muscle', 'assist', 'reflex', 'recover']) { const i = $('t-' + k), o = $('o-' + k), f = () => { tune({ [k]: i.value / 100 }); o.textContent = i.value + '%'; }; i.value = Math.round(TUNE[k] * 100); f(); i.addEventListener('input', f); }
on('defs', () => { for (const k of ['arcade', 'muscle', 'assist', 'reflex', 'recover']) { const i = $('t-' + k); i.value = k === 'arcade' ? 70 : 100; i.dispatchEvent(new Event('input')); } });
const hold = (id, d, u) => { const b = $(id); b.addEventListener('pointerdown', e => { e.preventDefault(); audio(); b.classList.add('on'); d(); }); for (const t of ['pointerup', 'pointercancel', 'pointerleave']) b.addEventListener(t, () => { b.classList.remove('on'); u && u(); }); };
hold('b-jump', () => { tb.jump = true; send('jump'); }, () => tb.jump = false);
hold('b-down', () => tb.down = true, () => tb.down = false);
hold('b-shove', () => send('shove'));
hold('b-grab', () => tb.grab = true, () => tb.grab = false);
{ const b = $('b-aim'); let far = true; b.addEventListener('pointerdown', e => { e.preventDefault(); audio(); far = pl.far; if (!far) { try { b.setPointerCapture(e.pointerId); } catch (_) { } b.classList.add('on'); pl.aim = true; } }); for (const t of ['pointerup', 'pointercancel']) b.addEventListener(t, () => { b.classList.remove('on'); if (!far) pl.aim = false; }); b.addEventListener('click', () => { if (pl.far && far) pl.aim = !pl.aim; }); }
/* приціл перемикається, блок — поки тримаєш */ on('b-arm', () => wheel(!pl.wh));
on('b-det', () => send(pl.wbb ? 'reload' : 'det')); // у прицілі з павутиною ця кнопка кидає павутинну бомбу
for (const id of ['b-jet', 'jetB']) on(id, () => { if (gs.tool !== 'play') setTool('play'); send('jet'); });
for (const id of ['b-web', 'webB']) on(id, () => { if (gs.tool !== 'play') setTool('play'); send('web'); });
on('cityB', () => { if (gs.tool !== 'play') setTool('play'); send('city'); });
for (const b of document.querySelectorAll('#arms button')) b.addEventListener('click', e => { audio(); setArm(+b.dataset.w); if (e.detail) b.blur(); });
{ const b = $('b-hit'); let id = -1, x = 0, y = 0; b.addEventListener('pointerdown', e => { e.preventDefault(); audio(); if (id >= 0) return; id = e.pointerId; x = e.clientX; y = e.clientY; try { b.setPointerCapture(id); } catch (_) { } b.classList.add('on'); press(true); }); // кнопку атаки можна тягнути: палець водночас цілиться
  b.addEventListener('pointermove', e => { if (e.pointerId !== id) return; look(e.clientX - x, e.clientY - y, 0.0060); x = e.clientX; y = e.clientY; }); for (const t of ['pointerup', 'pointercancel']) b.addEventListener(t, e => { if (e.pointerId !== id) return; id = -1; b.classList.remove('on'); press(false); }); }
{ const i = $('t-sens'), o = $('o-sens'); try { const v = +localStorage.getItem('sens'); if (v >= 30 && v <= 250) i.value = v; } catch (_) { } const f = () => { pl.sens = i.value / 100; o.textContent = i.value + '%'; }; f(); i.addEventListener('input', () => { f(); try { localStorage.setItem('sens', i.value); } catch (_) { } }); }
$('glb').addEventListener('change', async e => { const f = e.target.files[0], m = $('glbmsg'); if (!f) return; m.textContent = 'Читаю модель…'; try { const { GLTFLoader } = await import('three/addons/loaders/GLTFLoader.js'), g = await new GLTFLoader().parseAsync(await f.arrayBuffer(), ''), k = window.game.attachSkin(g.scene); m.textContent = `Підключено, кісток знайдено: ${k.found.length} з 12`; } catch (x) { m.textContent = 'Не вдалося підключити: ' + (x.message || x); } e.target.value = ''; });

// хто потрапляє в кадр, вирішує камера; решту (фізика, запис ходи чи сон) — симуляція
const cdir = new THREE.Vector3(), cwas = new THREE.Vector3();
let turnT = 0;
export const view = () => { cam.getWorldDirection(cdir); const T = performance.now(), da = cwas.lengthSq() ? cwas.angleTo(cdir) : 0, w = da / clamp((T - turnT) / 1000, 0.004, 0.1); cwas.copy(cdir); turnT = T; const half = Math.min(2.2, Math.atan(Math.tan(cam.fov * Math.PI / 360) * Math.max(1, cam.aspect)) + 0.3 + Math.min(0.8, w * 0.12)); // що швидше крутиться камера, то ширше беремо: сусіди готові до того, як увійдуть у кадр
  return { p: cam.position.toArray(), d: cdir.toArray(), c: Math.cos(half) }; };

// ---- керування: напрям від клавіш чи стіка відносно камери
export const input = () => {
  const f = (key.KeyW || key.ArrowUp ? 1 : 0) - (key.KeyS || key.ArrowDown ? 1 : 0) - stick.y, s = (key.KeyA || key.ArrowLeft ? 1 : 0) - (key.KeyD || key.ArrowRight ? 1 : 0) - stick.x; let m = hyp(f, s); const run = key.ShiftLeft || key.ShiftRight || tb.run, sp = m > 0.08 ? run ? 6.4 : stick.id >= 0 ? m < 0.6 ? 1.6 * m / 0.6 : lerp(1.6, 3.2, (Math.min(1, m) - 0.6) / 0.4) : 1.6 * Math.min(1, m) : 0, sn = Math.sin(gs.cy), cs = Math.cos(gs.cy), vs = vk.on ? vp.st >= 0 || vp.ped.size || vp.fly.size ? vPad() : (key.KeyW || key.ArrowUp) && (key.KeyS || key.ArrowDown) && vk.v && vk.v.T.car ? [1, clamp(s, -1, 1), 2] : [clamp(f, -1, 1), clamp(s, -1, 1), 0] : null; if (m < 1e-3) m = 1;
  return { x: (sn * f + cs * s) / m * sp, z: (cs * f - sn * s) / m * sp, r: f / m * sp, j: key.Space || tb.jump ? 1 : 0, d: key.KeyC || tb.down ? 1 : 0, grab: false, tap: tb.grab || !!key.KeyE, R: gs.tool === 'play' ? pl.R : null, aim: pl.A > 0.35 || pl.aim, fire: pl.fire, n: pl.n, as: phone ? 0.8 : pl.A > 0.35 ? 0.12 : 0.45, ...(vs ? { f: vs[0], s: vs[1], hb: vk.v && (!vk.v.T.two || vk.v.ki > 2) && (key.Space || tb.jump) ? 1 : vs[2], b: run || vBoost() ? 1 : 0, ...(vp.fly.size ? { u: vp.u } : null) } : null) };
};
