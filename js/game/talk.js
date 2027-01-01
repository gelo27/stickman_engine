// @ мова на екрані: голоси в просторі, бульбашки над головами, хід розмов
import * as THREE from 'three';
import { clamp } from '../core/math.js';
import { HEAD } from '../human/rig.js';
import { TALK, TOPICS, earOf } from '../npc/topics.js';
import { VoiceClient } from '../audio/voice/VoiceClient.js';
import { LOOKS, lerpBody } from '../view/looks.js';
import { $ } from './dom.js';
import { phone, cam, humans } from './stage.js';
import { ac, SP } from './sound.js';
import { send } from './remote.js';
import { Script, plain } from './talk/Script.js';
import { Heard } from './talk/Heard.js';
import { gs } from './state.js';

// voices — скільки голосів водночас; lv — гучність голосу поруч: балачка, репліка на подію, вигук; голоси — тло, тож тихіші за удари й постріли; far — на скільки метрів чути вдвічі тихіше; wait — скільки чекаємо звук (терміновий, звичайний), далі фраза лишається написом;
// read — скільки секунд на читання: початок і за кожну літеру; gap — пауза між репліками розмови; slow — повільніший пристрій (секунд роботи на секунду звуку) говорить по одному; hide — далі за стільки метрів напису над головою немає
const SAY = { voices: phone ? 2 : 4, lv: { chat: 0.5, line: 0.6, cry: 0.8 }, far: 5.5, wait: [0.7, 2.2], read: [0.9, 0.055], gap: [0.12, 0.45], slow: 0.55, bubbles: phone ? 2 : 4, lift: 0.34, hide: 15 };
const GIRLS = new Set([2, 6]), TEMPER = ['bold', 'timid', 'hot', 'calm']; // червоні й рожеві — жінки: номери кольорів у LOOKS
const sexOf = id => GIRLS.has(id % LOOKS.length) ? 'f' : 'm';

const client = new VoiceClient(), live = new Map(), chats = new Map(), _p = new THREE.Vector3(), _q = new THREE.Quaternion(), P3 = [0, 0, 0]; // live — хто зараз говорить: id → репліка
let script = null, want = '', warmed = '', T = 0;

// ---- мова: вибрана або та, якою користується гравець; набір реплік вантажиться лише один
const LANGS = { uk: () => import('./talk/uk.js'), ru: () => import('./talk/ru.js'), en: () => import('./talk/en.js') };
const native = () => { let l = ''; try { l = window.CrazyGames?.SDK?.user?.systemInfo?.locale || ''; } catch (_) { } l = (l || navigator.language || 'en').slice(0, 2).toLowerCase(); return LANGS[l] ? l : 'en'; };
export const setTongue = v => { const l = want = LANGS[v] ? v : native(); LANGS[l]().then(m => { if (l === want && script?.lang !== l) { quiet(); keepHeard(); script = new Script(l, m, Math.random, recall(l), sexOf); } }, e => console.warn('репліки:', e)); };

// ---- що гравець уже чув: зберігаємо поміж запусками, щоб завтра не почалося з тих самих фраз
const HEARD_KEY = 'stickman.heard.', KEEP_EVERY = 20; let keptT = 0; // раз на скільки секунд зберігаємо
const recall = l => { const H = new Heard(); try { H.load(localStorage.getItem(HEARD_KEY + l)); } catch (_) { } return H; };
const keepHeard = () => { keptT = T; if (script?.heard.dirty) try { localStorage.setItem(HEARD_KEY + script.lang, script.heard.save()); } catch (_) { } };
addEventListener('pagehide', keepHeard);

const voiced = () => !!ac && ac.state === 'running' && !gs.mute && gs.volN > 0 && gs.voiceN > 0 && !client.tired, level = S => SAY.lv[S.k] * gs.voiceN * gs.voiceN, pitch = () => 0.5 + 0.5 * gs.ts;
const readT = t => SAY.read[0] + SAY.read[1] * t.length, head = (id, a) => { lerpBody(humans[id].b[HEAD], a, _p, _q); return _p; };
const order = (q, id, temper, rank, prev = '') => client.line({ text: q.text, lang: script.lang, id, sex: sexOf(id), temper: TEMPER[temper], mood: q.mood, tone: q.tone, prev }, rank);

// ---- бульбашки: кілька готових елементів, щокадру рухається лише transform
const pool = [];
const bubble = () => { let b = pool.find(x => !x.on); if (!b) { if (pool.length >= SAY.bubbles) return null; const e = document.createElement('div'); e.className = 'say'; e.hidden = true; $('says').append(e); pool.push(b = { e, on: false, x: 0, y: 0, k: 0, w: 0, h: 0, vis: true }); } b.on = true; b.x = b.y = -1e4; b.k = 0; b.vis = true; return b; };
const drop = b => { if (!b) return; b.on = false; b.e.classList.remove('on'); b.e.hidden = true; };
const show = S => { if (!gs.subs) return; const b = S.b = bubble(); if (!b) return; b.e.textContent = S.text; b.e.style.setProperty('--c', '#' + LOOKS[S.id % LOOKS.length].toString(16).padStart(6, '0')); b.e.hidden = false; b.w = b.e.offsetWidth / 2; b.h = b.e.offsetHeight; b.e.classList.add('on'); };
const place = (S, a) => {
  const b = S.b; if (!b) return; const h = humans[S.id], d = cam.position.distanceTo(head(S.id, a)); _p.y += SAY.lift; _p.project(cam); const vis = !h.off && h.shown && _p.z < 1 && Math.abs(_p.x) < 1.05 && _p.y < 1.1 && _p.y > -1 && d < SAY.hide;
  if (vis !== b.vis) { b.vis = vis; b.e.style.visibility = vis ? '' : 'hidden'; } if (!vis) return; const k = clamp(1.12 - d * 0.028, 0.62, 1), m = b.w * k + 6, x = clamp((_p.x * 0.5 + 0.5) * innerWidth, m, innerWidth - m), y = Math.max(b.h * k + 6, (0.5 - _p.y * 0.5) * innerHeight); if (Math.abs(x - b.x) + Math.abs(y - b.y) < 0.4 && Math.abs(k - b.k) < 0.01) return;
  b.x = x; b.y = y; b.k = k; b.e.style.transform = `translate3d(${x.toFixed(1)}px,${y.toFixed(1)}px,0) translate(-50%,-100%) scale(${k.toFixed(2)})`;
};

// ---- репліка: замовлено голос → щойно досить звуку, звучить і пишеться → кінець
const finish = (S, cut) => { if (live.get(S.id) === S) live.delete(S.id); if (S.V && S.V.src === S.P) { S.V.src = null; S.V.end = ac.currentTime + 0.05; } if (S.P) S.P.stop(); else if (S.s && cut) client.forget(S.s); drop(S.b); S.b = null; S.over = true; if (!cut) S.done?.(); };
const silence = id => { const S = live.get(id); if (S) finish(S, true); };
const quiet = () => { for (const S of [...live.values()]) finish(S, true); chats.clear(); };
// S: { id, text, s — голос або null, p — важливість, k — котра гучність із SAY.lv, start(сек), done() }
const begin = S => { S.t = T; S.b = S.V = S.P = null; S.on = S.over = false; live.set(S.id, S); };
const open = (S, a) => { // починається: зі звуком, якщо він готовий, інакше лише напис
  S.on = true; const v = pitch(); let sec = readT(S.text); if (S.s && client.can(S.s) && voiced()) { const h = head(S.id, a); P3[0] = h.x; P3[1] = h.y; P3[2] = h.z; const len = S.s.sec / v, V = SP.spot(P3, 1, SAY.far, len + 0.6, level(S)); if (V) { S.V = V; S.P = S.s.play(ac, V.i, ac.currentTime + 0.01, v, () => { if (S.V === V && V.src === S.P) V.src = null; }); V.src = S.P; sec = len; } else client.forget(S.s); } else if (S.s) client.forget(S.s);
  S.t = T; S.end = T + sec + (S.P ? 0.05 : 0); S.hold = S.P ? Math.max(sec, Math.min(readT(S.text), sec + 0.8)) : sec; show(S); S.start?.(sec * gs.ts);
};
const loudest = () => { let n = 0; for (const S of live.values()) if (S.s && !S.over) n++; return n; };
const room = p => { const max = client.n > 2 && client.pace > SAY.slow ? 1 : SAY.voices; if (loudest() < max) return true; let w = null; for (const S of live.values()) if (S.s && S.p < p && (!w || S.p < w.p)) w = S; if (!w) return false; finish(w, true); return true; };

// ---- події симуляції
// x — що людина знає про подію (Sim.facts): котрий раз, попередня пригода, зброя, стосунки
export const sayEv = (id, topic, oid, n, temper, grudge, x = {}) => {
  const h = humans[id]; if (!h || !script || !(gs.subs || voiced())) { send('spoke', id, 0); return; } const p = TOPICS[topic].p, d = cam.position.distanceTo(head(id, 1)); if (d > TALK.far) { send('spoke', id, 0); return; }
  const q = script.line(topic, { sex: sexOf(id), temper: TEMPER[temper], other: oid >= 0 ? sexOf(oid) : 'm', by: oid === 0 ? 'me' : oid > 0 ? 'npc' : '', n, me: id, oid, x }); if (!q) { send('spoke', id, 0); return; }
  silence(id); const s = voiced() && room(p) ? order(q, id, temper, p >= TALK.big ? 0 : 1) : null; if (!s && !gs.subs) { send('spoke', id, 0); return; } begin({ id, text: plain(q.text), s, p, k: TOPICS[topic].x ? 'cry' : p > TALK.idle ? 'line' : 'chat', start: sec => send('spoke', id, Math.max(0.3, sec)) });
};
export const hushEv = id => silence(id);
// розмова: слова вибрано наперед, наступна репліка рахується, поки звучить ця
const step = C => {
  const q = C.L[C.i]; if (!q) { chats.delete(C.id); return; } const id = C.who[q.role], more = C.i < C.L.length - 1; if (live.has(id)) silence(id); const s = voiced() && room(2) ? order(q, id, C.temper[q.role], 1, C.i ? C.L[C.i - 1].text : '') : null;
  begin({ id, text: plain(q.text), s, p: 2, k: 'chat', start: sec => { if (chats.get(C.id) !== C) return; send('turn', C.id, q.role, Math.max(0.3, sec), more); if (more && voiced()) { const n = C.L[C.i + 1]; order(n, C.who[n.role], C.temper[n.role], 2, q.text); } }, done: () => { if (chats.get(C.id) !== C) return; C.i++; C.at = T + SAY.gap[0] + Math.random() * (SAY.gap[1] - SAY.gap[0]); if (!more) chats.delete(C.id); } });
};
// P — привід від npc/converse.js, rel — стосунки двох
export const chatEv = (id, a, b, P, ta, tb, rel) => {
  if (!script || !(gs.subs || voiced()) || cam.position.distanceTo(head(a, 1)) > TALK.far) { send('turn', id, -1, 0, false); return; } const who = [a, b], L = script.chat(P, who, [TEMPER[ta], TEMPER[tb]], rel); if (!L.length) { send('turn', id, -1, 0, false); return; } chats.set(id, { id, who, temper: [ta, tb], L, i: 0, at: T });
};
export const unchatEv = id => chats.delete(id);

// ---- щокадру
export const talkFx = (dt, a) => {
  T += dt; if (T - keptT > KEEP_EVERY) keepHeard(); if (!script) { if (!want) setTongue(gs.tongue); return; } if (warmed !== script.lang && voiced() && gs.frames > 90) { warmed = script.lang; client.warm(script.lang); } // перша фраза рахується довше — хай це буде німа
  for (const C of chats.values()) if (C.at <= T && !live.has(C.who[C.L[C.i].role])) { C.at = 1e9; step(C); }
  for (const S of live.values()) {
    if (!S.on) { const w = T - S.t; if (!S.s || S.s.failed || !voiced() || client.can(S.s)) open(S, a); else if (w > SAY.wait[S.p >= TALK.big ? 0 : 1]) { if (gs.subs) open(S, a); else { finish(S, true); send('spoke', S.id, 0); } } if (!S.on) continue; }
    if (S.V && S.P && S.V.src === S.P) { const h = head(S.id, a), p = S.V.p; p[0] = h.x; p[1] = h.y; p[2] = h.z; S.V.k = level(S); S.end = S.end + (S.P.end - ac.currentTime > S.end - T + 0.05 ? S.P.end - ac.currentTime - (S.end - T) : 0); } place(S, a);
    if (T >= S.end) { if (S.b && T < S.t + S.hold && S.p !== 2) continue; finish(S, false); }
  }
};
export const talking = () => ({ live: [...live.values()].map(S => ({ id: S.id, text: S.text, voice: !!S.P })), chats: chats.size, lang: script?.lang, pace: client.pace, tired: client.tired, made: client.n }); // для консолі й тестів
