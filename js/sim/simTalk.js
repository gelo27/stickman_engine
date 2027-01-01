// @ мова: хто, коли й про що говорить; слова обирає й озвучує екран (game/talk.js)
import { hyp } from '../core/math.js';
import { TUNE } from '../human/rig.js';
import { armed } from '../npc/config.js';
import { TALK, CHAT, TOPICS, earOf } from '../npc/topics.js';
import { converse } from '../npc/converse.js';
import { Sim } from './Sim.js';

// Свої випадкові числа: розмови не збивають випадковість фізики, тож прогони без мови й з нею можна порівнювати
let tkSeed = 20270101; export const tkRnd = () => { tkSeed = (tkSeed + 0x6D2B79F5) >>> 0; let t = Math.imul(tkSeed ^ (tkSeed >>> 15), 1 | tkSeed); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
const tkSpan = a => a[0] + (a[1] - a[0]) * tkRnd(), tkPick = a => a[tkRnd() * a.length | 0], TEMPERS_ = ['bold', 'timid', 'hot', 'calm'], BEATS = ['beat', 'both', 'beat', 'shrug', 'chin', 'point', 'both', 'beat'];
// Пам'ять мовця: until — доки говорить, pr — важливість цього, rest і own — доки мовчить про чуже й про своє, cd — теми, про які ще рано, to — до кого, g — жест, idle — поза слухача, u — номер репліки; gr — образа на гравця; pd — як далеко гравець, near — скільки той стоїть впритул, told — уже щось йому сказав, bumpN і bumpT — скільки разів і коли штовхнув
const newTalk = () => ({ until: -9, pr: 0, rest: 0, own: 0, cd: {}, to: null, g: '', idle: '', u: 0, stop: false, hitBy: -1, hitN: 0, hitT: -99, gr: 0, out: false, nurse: null, st: 'stand', mode: '', web: false, rd: null, lost: false, film: false, seen: '', seenT: -99, near: 0, pd: 99, told: false, bumpN: 0, bumpT: -99, odd: '', x: false, cryT: -9, topic: '', v: [0, 0, 0], kin: true, wob: false, air: false });

// Подія світу → чия це мова
export const HEARD = {
  hit(S, p, k, s, by, to, hd, ko) { const v = S.humans[to], o = S.humans[by] || null; if (!v || v === o || /^(blk|parry|slip|grip|shake)/.test(k)) return; S.blow(v, o); if (o) S.befriend(o, v, -0.35); S.news(v, ko ? 'ko' : 'hit', o); if (!ko) { if (!S.say(v, 'hit', o)) S.cry(v, 'ouch', o); return; } S.cry(v, 'faint'); if (o) S.say(o, 'won', v); S.witness(v.com, 'seeKo', v, 2, o); },
  ahit(S, h) { const v = S.humans[h.id]; if (v) { S.blow(v, S.me); S.cry(v, 'ouch', S.me); S.say(v, 'arrow', S.me, 0.7); } },
  shot(S, m, hit, w, id) { if (hit && hit.k === 1 && S.humans[hit.id]) S.hitBy(S.humans[hit.id], S.humans[id]); },
  pellet(S, hit) { if (hit && hit.k === 1 && S.humans[hit.id]) S.hitBy(S.humans[hit.id], S.me); },
  reload(S, p, w, T, id) { if (id > 0) S.say(S.humans[id], 'reload', null); },
  boom(S, p) { S.news(null, 'boom', null, p); S.calmT = S.w.time + TALK.shock; for (const h of S.humans) { const d = h.off ? 99 : hyp(h.com[0] - p[0], h.com[2] - p[2]); if (d < 16) S.choke(h); if (d < 9) S.cry(h, d < 5 ? 'scream' : 'oof', null, 0.8); } S.witness(p, 'seeBoom', null, 2, null, 30); },
  bone(S, p, i, id) { const h = S.humans[id]; if (h) { S.cry(h, 'ouch'); S.say(h, 'bone', null, 0.8); } },
  vman(S, p, v, k, id) { let b = null, bd = 1.5; for (const h of S.humans) { if (h.off || h.id === id) continue; const d = hyp(h.com[0] - p[0], h.com[2] - p[2]); if (d < bd) { bd = d; b = h; } } if (b) { S.blow(b, S.humans[id] || null); S.news(b, 'runover', S.humans[id] || null); S.cry(b, 'ouch'); S.say(b, 'runover', S.humans[id] || null, 0.9); } },
  vcrash(S, p, v, k, id) { if (v < 3.5) return; S.news(S.humans[id] || null, 'crash', null, p); if (S.humans[id]) S.say(S.humans[id], 'crash', null); S.witness(p, 'seeCrash', S.humans[id] || null, 1, null); },
  swing(S, p, k, id) { if (S.humans[id] && !/^(blk|parry|slip|grip|shake)/.test(k)) S.cry(S.humans[id], 'effort', null, 0.25); },
  wrap(S, id, n) { if (n > 0 && S.humans[id] && !S.say(S.humans[id], 'webbed')) S.cry(S.humans[id], 'oof', null, 0.7); },
  gvfire(S, o, d, id) { if (S.humans[id]) { S.choke(S.humans[id]); S.cry(S.humans[id], 'scream'); } },
  phone(S, k, p, id) { if (k === 'snap' && S.humans[id]) S.say(S.humans[id], 'selfie', null); },
  born(S, p, id) { const h = S.humans[id]; if (h) { h.tk = null; S.say(h, 'reborn', null); } },
};

Object.assign(Sim.prototype, {
  overheard(a) { const f = HEARD[a[0]]; if (f !== undefined && TALK.on && !this.test && TUNE.life && this.tq) f(this, a[1], a[2], a[3], a[4], a[5], a[6], a[7]); },
  tongueOf(h) { return h.tk || (h.tk = newTalk()); },
  choke(h) { const k = h.tk; if (k !== null && k.pr < TALK.big) this.hush(h); }, // збило з думки: дрібниця обривається на півслові
  blow(v, o) { this.choke(v); const k = this.tongueOf(v), t = this.w.time; k.hitN = o && k.hitBy === o.id && t - k.hitT < TALK.again ? k.hitN + 1 : 1; k.hitBy = o ? o.id : -1; k.hitT = t; if (o && o.player && !v.player) k.gr = Math.min(3, k.gr + 1); },
  hitBy(v, o) { this.blow(v, o); if (!this.say(v, 'shot', o || null)) this.cry(v, 'ouch'); this.news(v, 'shot', o || null); },
  /** Людина хоче щось сказати. o — про кого чи кому. Повертає, чи скаже. Гравець завжди мовчить: ні фраз, ні вигуків. */
  say(h, topic, o = null, wait = -1) {
    const T = TOPICS[topic], k = this.tongueOf(h), t = this.w.time; if (h.player || !TALK.on || !TUNE.life || this.test || !this.tq || h.off || h.fz || h.nm.dead || h.ko > 0 || this.tq.length > 10) return false;
    const big = T.p >= TALK.big, busy = t < k.until && !k.x, on = topic === 'call' && k.topic === 'call' && t < k.until + 12; if (t < (k.cd[topic] || -9) || t < (this.tcd[topic] || -9) || T.p < TALK.dire && !on && t < (big ? k.own : k.rest) || busy && T.p <= k.pr || hyp(h.com[0] - this.me.com[0], h.com[2] - this.me.com[2]) > earOf(T.p)) return false;
    if (on ? this.talking(3) > 0 : T.p <= TALK.idle ? t < this.calmT : big ? T.p < TALK.dire && this.talking(3) >= TALK.max : t < this.hushT || this.talking(3) > 0) return false; if (tkRnd() > T.k) { k.cd[topic] = t + T.c * 0.5; return false; } // про чуже — лише в тиші, про своє — одразу; on — телефонну розмову вже почато, тож вона триває
    k.cd[topic] = t + T.c; this.tcd[topic] = t + T.g; this.tq.push({ t: t + (wait >= 0 ? wait : tkSpan(T.w)), h, topic, o }); return true;
  },
  /** Вигук: одразу, без черги й пауз; p — як часто. Обриває дрібнішу мову, а важливішу й рівну — ні (рівну інколи). */
  cry(h, topic, o = null, p = 1) {
    const T = TOPICS[topic], k = this.tongueOf(h), t = this.w.time; if (h.player || !TALK.on || !TUNE.life || this.test || !this.tq || h.off || h.fz || h.nm.dead && topic !== 'faint' || h.ko > 0 && topic !== 'faint' || t < k.cryT || this.yells() >= TALK.yell && topic !== 'scream' || hyp(h.com[0] - this.me.com[0], h.com[2] - this.me.com[2]) > earOf(T.p)) return false;
    if (t < k.until && (T.p < k.pr || T.p === k.pr && !k.x && tkRnd() < 0.6) || tkRnd() > p) return false; k.cryT = t + TALK.cry; k.until = t + 0.9; k.pr = T.p; k.x = true; k.topic = topic; k.g = ''; k.stop = false; k.u++; this.emit('say', h.id, topic, o ? o.id : -1, 0, h.npc ? TEMPERS_.indexOf(h.npc.temper) : 0, 0); return true;
  },
  yells() { let n = 0; const t = this.w.time; for (const h of this.humans) if (h.tk !== null && h.tk.x && h.tk.until > t && !h.off) n++; return n; },
  /** Скільки людей зараз кажуть чи от-от скажуть щось важливіше за p. */
  talking(p = 0) { let n = this.tq.length; const t = this.w.time; for (const h of this.humans) if (h.tk !== null && h.tk.until > t && !h.tk.x && h.tk.pr >= p && !h.off) n++; return n; },
  utter(h, topic, o) { // черга дійшла: чи ще доречно
    const T = TOPICS[topic], k = this.tongueOf(h), t = this.w.time; if (h.off || h.nm.dead || h.ko > 0 || !k.x && T.p <= k.pr && t < k.until || o && o.off) return; if (h.npc && h.npc.mode === 'chat' && T.p < 4) return;
    k.x = false; k.topic = topic; k.until = t + 2; k.pr = T.p; k.rest = t + 2 + tkSpan(TALK.rest); k.own = t + 2 + TALK.own; k.to = o; k.stop = !!T.s; k.u++; k.g = T.a || (tkRnd() < 0.5 ? tkPick(BEATS) : ''); this.emit('say', h.id, topic, o ? o.id : -1, topic === 'bump' ? k.bumpN : k.hitN, h.npc ? TEMPERS_.indexOf(h.npc.temper) : 0, k.gr >= 1 ? 1 : 0, this.facts(h, topic, o));
  },
  hush(h) { const k = h.tk; if (k === null || k.until <= this.w.time) return; k.until = this.w.time; k.pr = 0; this.emit('hush', h.id); },
  witness(p, topic, who, n, but, R = TALK.see) { // хто це бачив і ще здатен дивуватись: найближчі n
    const L = []; for (const q of this.npcs) { const h = q.h; if (h === who || h === but || h.off || h.fz || h.state !== 'stand' || h.ko > 0 || q.mode === 'fight' || q.mode === 'duel') continue; const d = hyp(h.com[0] - p[0], h.com[2] - p[2]); if (d < R && (d < 4 || R > 20 || h.sees(p))) L.push([d, h]); }
    L.sort((a, b) => a[0] - b[0]); let w = 0; for (const [, h] of L.slice(0, n)) { if (this.say(h, topic, who, tkSpan(TOPICS[topic].w) + w)) w += 0.9 + tkRnd(); }
  },
  // ---- 10 разів на секунду: черга реплік, зміни в кожній людині, погляд одного з перехожих, розмови
  talkTick(dt) {
    const t = this.w.time; if (!this.tq) { this.tq = []; this.tcd = {}; this.tnews = []; this.tally = {}; this.bonds = new Map(); this.newsN = 0; this.chats = []; this.chatT = 4; this.chatN = this.tkI = this.calmT = this.hushT = 0; } if (!TALK.on || this.test || !TUNE.life) { if (this.tq.length || this.chats.length) this.talkOff(); return; }
    if (this.talking() > 0) { this.calmT = Math.max(this.calmT, t + tkSpan(TALK.lull)); this.hushT = Math.max(this.hushT, t + tkSpan(TALK.pause)); } // решта чекає, поки всі договорять і трохи помовчать
    for (let i = this.tq.length - 1; i >= 0; i--) { const q = this.tq[i]; if (q.t <= t) { this.tq.splice(i, 1); this.utter(q.h, q.topic, q.o); } }
    for (const h of this.humans) if (!h.off && !h.fz) this.tongue(h, this.tongueOf(h), t, dt); const N = this.npcs; if (N.length) { const n = N[this.tkI = (this.tkI + 1) % N.length]; if (!n.h.off && !n.h.fz) this.glance(n, n.h.tk, t); for (const q of N) if (!q.h.off && !q.h.fz) this.meet(q, q.h.tk, t, dt); } this.chatTick(dt, t);
  },
  talkOff() { this.tq.length = 0; for (const C of this.chats) { C.end = true; this.emit('unchat', C.id); } this.chats.length = 0; for (const h of this.humans) if (h.tk !== null) this.hush(h); },
  oddOf(g) { const n = g.nm, q = g.npc; return n.fire ? 'seeFire' : g.state === 'fly' ? 'seeJet' : g.state === 'web' ? 'seeSwing' : n.zap ? 'seeZap' : g.held ? 'seeHeld' : g.wbn !== null ? 'seeWeb' : g.rd === null && (q && (q.br || q.mode === 'duel') || g.pu && g.pu.foe) ? 'seeFight' : g.state !== 'stand' && (n.dead || g.ko > 1) ? 'seeKo' : ''; },
  tongue(h, k, t, dt) { // що в людині змінилось відтоді, як дивились
    const N = h.nm, st = h.state, n = h.npc, me = this.me, ko = h.ko > 0 || !!N.dead; if (k.gr > 0) k.gr = Math.max(0, k.gr - dt / TALK.fade); if (ko) { if (!k.out) { k.out = true; if (!k.x) this.hush(h); } if (h.nurse) k.nurse = h.nurse; k.st = st; k.mode = n ? n.mode : ''; return; }
    const odd = this.oddOf(h); if (odd !== k.odd) { k.odd = odd; const w = { seeFire: 'fire', seeZap: 'zap', seeWeb: 'web', seeHeld: 'held', seeFight: 'fight', seeJet: 'jet' }[odd]; if (w) this.news(h, w, w === 'held' || w === 'web' ? me : w === 'fight' ? n && n.foe || me : this.blame(h)); }
    const u = h.vel, V0 = k.v, dv = h.kin || k.kin || h.rd !== null ? 0 : hyp(u[0] - V0[0], u[1] - V0[1], u[2] - V0[2]), sp = hyp(u[0], u[1], u[2]), free = t - k.hitT > 0.5; V0[0] = u[0]; V0[1] = u[1]; V0[2] = u[2]; k.kin = h.kin;
    if (dv > TALK.bang && free && !h.held) { if (k.topic === 'fly' || k.topic === 'scream') this.hush(h); this.cry(h, 'ouch'); if (st === 'stand') this.say(h, 'bonk'); } // врізався або гепнувся
    const wob = st === 'stand' && (h.sub === 'крок відновлення' || !!N.stag); if (wob && !k.wob && free) { this.cry(h, 'oof', null, 0.7); this.say(h, 'trip'); } k.wob = wob; if (h.sub === 'балансує на краю') this.say(h, 'edge'); else if (st === 'hang' && /^(висить|пальці|хапається)/.test(h.sub)) this.say(h, 'hang');
    const air = h.jumpT > 0 || st === 'climb'; if (air && !k.air) this.cry(h, 'effort', null, 0.35); k.air = air; if (st === 'fall' && !N.fire && !N.zap && sp > TALK.fast && !(t < k.until)) this.cry(h, 'scream', null, 0.5);
    if (N.fire) { if (!this.say(h, 'fire') && !(t < k.until)) this.cry(h, 'scream', null, 0.3); } else if (N.zap) { if (!this.say(h, 'zap') && !(t < k.until)) this.cry(h, 'scream', null, 0.3); } else if (st === 'fall' && h.com[1] - h.gy > 1.9 && hyp(h.vel[0], h.vel[1], h.vel[2]) > 5.5) { if (this.say(h, 'fly') || h.player) this.news(h, 'fly', this.blame(h)); } else if (h.held && n) this.say(h, 'held', me); else if (h.lugBy) this.say(h, 'lugged', h.lugBy); else if (h.grBy) this.say(h, 'grabbed', h.grBy); else if (st === 'swim') { this.say(h, 'swim'); } else if (h.wbn !== null) this.say(h, 'webbed'); else if (k.web) this.say(h, 'freed'); k.web = h.wbn !== null;
    if (st !== k.st) { const was = k.st; k.st = st; if (was === 'stand' && (st === 'fall' || st === 'down')) { this.choke(h); if (t - k.hitT > 1.2) { this.cry(h, 'oof'); this.say(h, 'fell'); this.news(h, 'fell'); if (h === me) this.witness(h.com, 'seeFall', h, 1, null, 9); } } else if (st === 'stand' && (was === 'getup' || was === 'kneel')) { if (k.out) { const q = k.nurse; k.out = false; k.nurse = null; if (!(q && q !== h && !q.off && this.say(h, 'thanks', q))) this.say(h, 'woke'); else this.befriend(h, q, 0.4); } else if (N.drunk) this.say(h, 'dizzy'); else if (n && (n.mode === '' || n.mode === 'watch')) { const q = this.blame(h, TALK.blame); if (q && q !== h && !q.off && hyp(q.com[0] - h.com[0], q.com[2] - h.com[2]) < 8) this.say(h, 'gotup', q); } } else if (st === 'swim') this.news(h, 'swim'); }
    const v = h.rd !== null ? h.rd.v : null; if (v !== k.rd) { if (n && v) this.say(h, 'drive'); else if (n && k.rd && me.rd !== null && me.rd.v === k.rd) { this.blow(h, me); this.news(h, 'jacked', me); this.say(h, 'jacked', me); } k.rd = v; } if (!n) return; if (n.mode !== k.mode) { const was = k.mode; k.mode = n.mode; this.turned(n, was, n.mode, t); }
    const P = h.ph; if (P === null) return; if (!!P.b !== k.lost) { k.lost = !!P.b; this.say(h, k.lost ? 'phlost' : P.lost > 0 ? 'phlost' : 'phup'); } if ((P.mode === 'film') !== k.film) { k.film = P.mode === 'film'; if (k.film) this.say(h, 'film', P.ht); } if (P.mode === 'call' && P.talk && P.k >= 1) this.say(h, 'call');
  },
  turned(n, was, m) { // перехожий узявся за нове
    const h = n.h, f = n.foe; if (m === 'fight') this.say(h, 'taunt', f); else if (m === 'warn' || m === 'hands' || m === 'duel') this.say(h, m, f); else if (m === 'cower' || m === 'catch' || m === 'hold' || m === 'kick') this.say(h, m); else if (m === 'flee') { if (n.nd && n.from === n.nd.p) this.say(h, 'nade'); else this.say(h, 'flee', n.foeAt(n.from)); }
    else if (m === 'behind') { const s = n.sh && (n.sh.b ? n.sh : n.sh.h) || null; if (this.say(h, 'hide', s) && s && s.npc) this.say(s, 'shield', h); } else if (m === 'pick') this.say(h, 'pickgun'); else if (m === 'help') this.say(h, 'help', n.who); else if (m === '' && was === 'fight' && f) { if (f.ko > 0 || f.nm.dead || f.state === 'down') this.say(h, 'won', f); else this.say(h, 'quit', f); } else if (m === '' && was === 'tend') { for (const g of this.humans) if (g.mourn && !g.off && hyp(g.com[0] - h.com[0], g.com[2] - h.com[2]) < 2) { this.say(h, 'mourn', g); break; } }
  },
  glance(n, k, t) { // один перехожий озирається: чи нема чогось дивного, чи не йде назустріч знайомий
    const h = n.h; if (!(n.mode === '' || n.mode === 'watch' || n.mode === 'chat') || h.state !== 'stand' || h.ko > 0 || n.fear > 0 || h.rd !== null || h.held || h.nm.fire) return;
    let B = null, bs = 1e9, bt = ''; for (const g of this.humans) { if (g === h || g.off) continue; const o = this.oddOf(g); if (o === '') continue; const d = hyp(g.com[0] - h.com[0], g.com[2] - h.com[2]), R = TALK.see * (o === 'seeJet' || o === 'seeSwing' ? 2 : 1); if (d > R || k.seen === o + g.id && t - k.seenT < 60 || d >= bs || d > 4 && !h.sees(g.com)) continue; bs = d; B = g; bt = o; } if (B && (bs < 3 || this.seen(h, B.com, 40))) { k.seen = bt + B.id; k.seenT = t; if (this.say(h, bt, B)) return; }
    if (n.mode !== '' || t < this.calmT || hyp(h.vel[0], h.vel[2]) < 0.5) return; for (const q of this.npcs) { const g = q.h; if (q === n || g.off || q.mode !== '' || g.state !== 'stand' || hyp(g.com[0] - h.com[0], g.com[2] - h.com[2]) > 2.6 || this.bond(h, g).n < 1 || !h.sees(g.com)) continue; if (this.say(h, 'greet', g)) { if (tkRnd() < 0.7) this.answer(g, h, 1.9 + tkRnd() * 0.5); return; } }
  },
  answer(g, h, w) { const a = this.tcd.greet, c = this.calmT; this.tcd.greet = -9; this.calmT = 0; this.say(g, 'greet', h, w); this.tcd.greet = a; this.calmT = c; }, // на вітання відповідають, хоч тиші вже й нема
  /** Гравець поруч: штовхнув, мало не збив машиною, прийшов зі зброєю чи після бійки, спинився впритул. */
  meet(n, k, t, dt) {
    const h = n.h, me = this.me, x = me.com[0] - h.com[0], z = me.com[2] - h.com[2], d = hyp(x, z) || 1e-3, was = k.pd; k.pd = d; if (d > 3) { k.near = 0; k.told = false; } if (d > 8 || me.off || me.ko > 0 || me.nm.dead || h.state !== 'stand' || h.ko > 0 || h.rd !== null || h.held || h.nm.fire || h.grBy || !(n.mode === '' || n.mode === 'watch' || n.mode === 'chat')) return;
    const u = me.vel[0], v = me.vel[2], s = hyp(u, v), f = -(x * u + z * v) / (s || 1); if (me.rd !== null) { const M = TALK.miss; if (s > M[0] && f > -1.5 && f < M[2] && Math.abs(x * v - z * u) / s < M[1]) this.say(h, 'seeCar', me); return; }
    if (d < TALK.bump[0] && s * f / d > TALK.bump[1] && t - k.hitT > 3) { const fresh = t - k.bumpT > 1.5; if (fresh) k.bumpN = t - k.bumpT < 30 ? k.bumpN + 1 : 1; k.bumpT = t; if (fresh) this.say(h, 'bump', me); return; }
    if (k.gr >= 0.6 && d < TALK.meet + 1 && t - k.hitT > 7 && h.sees(me.com) && this.say(h, 'grudge', me)) return; if (armed(me) === 1 && d < 4.5 && h.sees(me.com) && this.say(h, 'seeGun', me)) return; if (n.mode !== '' || me.state !== 'stand') return;
    if (-(x * Math.sin(me.yaw) + z * Math.cos(me.yaw)) / d < 0.7) { k.near = Math.min(k.near, 0); return; } if (d < TALK.meet && was >= TALK.meet && s < 3 && k.gr < 0.3 && h.sees(me.com) && this.say(h, 'greetMe', me)) return; if (d > 2.1 || s > 0.35) return;
    k.near += dt; if (k.near > TALK.stare[1]) { k.near = -25; this.say(h, 'stare', me); } else if (k.near > TALK.stare[0] && !k.told) k.told = this.say(h, 'share', me);
  },
  // ---- розмови: Sim зводить двох докупи, екран обирає слова й каже, хто говорить і як довго
  chatTick(dt, t) {
    for (let i = this.chats.length - 1; i >= 0; i--) { const C = this.chats[i], a = C.a, b = C.b, A = a.mode === 'chat' && a.ch === C, B = b.mode === 'chat' && b.ch === C; C.t += dt; C.w -= dt; if (hyp(a.h.com[0] - this.me.com[0], a.h.com[2] - this.me.com[2]) > CHAT.leave) C.end = true; if (!C.near && A && B && hyp(a.h.com[0] - b.h.com[0], a.h.com[2] - b.h.com[2]) < CHAT.gap[1]) { C.near = true; C.w = CHAT.wait; this.chatPlan(C, t); } if (!A || !B || C.end || C.w < 0 || C.t > CHAT.last) this.chatEnd(C, i, A, B); }
    if ((this.chatT -= dt) > 0) return; this.chatT = 1.5; let all = 0; for (const n of this.npcs) if (!n.h.off) all++; if (t < this.calmT || this.chats.length >= Math.ceil(all / CHAT.room)) return; const me = this.me, p = me.com; if (me.off || hyp(me.vel[0], me.vel[2]) > CHAT.slow) return; let a = null, b = null, bs = 1e9;
    for (const n of this.npcs) { if (!n.chatFree() || n.h.tk === null || n.h.tk.until > t) continue; const d = hyp(n.h.com[0] - p[0], n.h.com[2] - p[2]); if (d > CHAT.near || this.chats.some(C => hyp(C.a.h.com[0] - n.h.com[0], C.a.h.com[2] - n.h.com[2]) < CHAT.apart)) continue; for (const q of this.npcs) { if (q === n || !q.chatFree() || q.h.tk === null || q.h.tk.until > t) continue; const e = hyp(n.h.com[0] - q.h.com[0], n.h.com[2] - q.h.com[2]); if (e > CHAT.far || Math.abs(n.h.gy - q.h.gy) > 0.4) continue; const s = e + d * 0.35 + (q.crew === n.crew ? -3 : 0) + (n.chT > t - 40 ? 6 : 0) + tkRnd() * 6; if (s < bs) { bs = s; a = n; b = q; } } } if (a) this.chatStart(a, b, t);
  },
  chatStart(a, b, t) {
    const C = { id: ++this.chatN, a, b, t: 0, w: 12, near: false, end: false, P: null, n: 0, stuck: 0 }; this.chats.push(C);
    for (const n of [a, b]) { n.set('chat', CHAT.last + 2); n.ch = C; n.chT = t; n.h.tk.idle = tkPick(n.temper === 'bold' || n.temper === 'hot' ? ['hips', 'arms', 'hips', ''] : n.temper === 'calm' ? ['arms', '', 'chin'] : ['', '', 'arms']); }
  },
  chatPlan(C, t) { // стали поруч: за пам'яттю, вдачею і стосунками обираємо, про що говорити; екран зробить із цього слова
    const a = C.a.h, b = C.b.h, B = this.bond(a, b), foe = this.foes(a, b), side = h => ({ id: h.id, temper: h.npc.temper, mem: this.mindOf(h) }), P = C.P = converse(side(a), side(b), { t, bond: B.f, foe }, tkRnd), ev = e => e ? { k: e.k, by: e.by, to: e.to } : null; C.foe = foe;
    this.emit('chat', C.id, a.id, b.id, { i: P.i, src: P.src, ok: P.ok, e: ev(P.e), e2: ev(P.e2) }, TEMPERS_.indexOf(C.a.temper), TEMPERS_.indexOf(C.b.temper), foe ? 'foe' : B.f > 0.25 ? 'friend' : B.n > 0 ? 'met' : ''); B.n++;
  },
  chatSaid(C, more) { // розказане запам'ятовує слухач; розмова зближує, а сварка закінчується миром чи новою образою
    const P = C.P, a = C.a.h, b = C.b.h; if (P === null) return; if (C.n++ === 0 && P.e && this.mindOf(a).knows(P.e)) this.mindOf(b).add(P.e, a.id); if (!more && P.e2) this.mindOf(a).add(P.e2, b.id); this.befriend(a, b, !more && C.foe ? P.ok ? 0.5 : -0.3 : 0.03);
  },
  chatEnd(C, i, A, B) {
    this.chats.splice(i, 1); this.emit('unchat', C.id); this.chatT = tkSpan(CHAT.every); const cut = !A || !B; C.end = true; for (const [n, on, other] of [[C.a, A, B], [C.b, B, A]]) { const k = n.h.tk; if (k === null) continue; if (k.pr <= 2) this.hush(n.h); k.to = null; if (on) { n.ch = null; n.set(''); n.goal = null; n.t = 0.6 + 2 * tkRnd(); if (cut && !other && C.near) this.say(n.h, 'left', n === C.a ? C.b.h : C.a.h); } }
  },
  // екран почав репліку: role — хто з двох (0, 1; −1 — слів нема), sec — скільки триватиме, more — чи буде ще
  on_turn(id, role, sec, more) {
    const C = this.chats && this.chats.find(c => c.id === id); if (!C) return; if (role < 0) { C.end = true; return; } const a = (role ? C.b : C.a).h, b = (role ? C.a : C.b).h, k = this.tongueOf(a), t = this.w.time; if (k.until > t && k.pr > 2) return;
    k.until = t + sec; k.pr = 2; k.to = b; k.u++; k.g = tkPick(BEATS); k.stop = false; C.w = sec + (more ? 3 : 0.5); if (b.tk !== null) b.tk.to = a; this.chatSaid(C, more);
  },
  on_spoke(id, sec) { const h = this.humans[id], k = h && h.tk; if (!k) return; const t = this.w.time; if (k.x) k.until = t + sec; else if (sec > 0) { k.until = t + sec; k.rest = Math.max(k.rest, k.until + TALK.rest[0]); k.own = k.until + TALK.own; } else { k.until = t; k.pr = 0; } }, // екран знає справжню тривалість; 0 — промовчав
});
