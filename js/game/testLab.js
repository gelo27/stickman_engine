// @ панель випробувань
import { TUNE } from '../human/rig.js';
import { TESTS } from '../level/tests.js';
import { $ } from './dom.js';
import { canvas, me } from './stage.js';
import { send, tune } from './remote.js';
import { audio } from './sound.js';
import { foc } from './controls.js';
import { on } from './ui.js';
import { film } from './director.js';
import { webC } from './webFx.js';
import { gs } from './state.js';

// ---- випробування: кнопки, прогін, підсумок
let queue = [];
let score = null;
const say = t => $('res').textContent = t, TB = {};
export { say };
const lab = $('lab'), sect = t => { const h = document.createElement('h2'), g = document.createElement('div'); h.textContent = t; g.className = 'grid'; lab.append(h, g); return g; }, btn = (g, t, f, tip) => { const b = document.createElement('button'); b.textContent = t; if (tip) b.title = tip; b.addEventListener('click', e => { audio(); f(b); if (e.detail) b.blur(); }); g.append(b); return b; };
for (const g of [...new Set(TESTS.map(t => t.g))]) { const G = sect(g); for (const T of TESTS) if (T.g === g) TB[T.id] = btn(G, T.t, () => { queue = []; score = null; startTest(T); }); }
const all = document.createElement('button');
all.id = 'all';
all.textContent = 'Усі поспіль';
all.addEventListener('click', () => { audio(); if (queue.length) { stopTest(); say('Прогін зупинено.'); return; } queue = TESTS.slice(); score = { n: 0, stood: 0, up: 0, bad: [] }; nextTest(); all.blur(); });
$('res').after(all);
{ const G = sect('Стан персонажа'); TB.drunk_ = btn(G, "П'яний", () => send('nm', 'leanRandom', { amount: me.nm.drunk ? 0 : 1 })); TB.mortal = btn(G, 'HP і смерть', () => { tune({ mortal: TUNE.mortal ? 0 : 1 }); syncLab(); }, 'Удари, кулі, вибухи, вогонь і падіння віднімають HP; на нулі людина гине й за кілька секунд з’являється знову'); TB.life = btn(G, 'Живі перехожі', () => { tune({ life: TUNE.life ? 0 : 1 }); syncLab(); }, 'Дають здачі, заступаються, допомагають лежачим, ловлять або відкопують гранату. Вимкнено — лише гуляють і тікають'); btn(G, 'Знепритомніти', () => send('nm', 'bodyRelax')); btn(G, 'Вилікувати', () => { send('nm', 'setCharacterHealth', { health: 1 }); send('nm', 'stopAllBehaviours'); }); }
export const syncLab = () => { TB.drunk_.setAttribute('aria-pressed', !!me.nm.drunk); TB.mortal.setAttribute('aria-pressed', !!TUNE.mortal); TB.life.setAttribute('aria-pressed', !!TUNE.life); $('hpw').hidden = !TUNE.mortal; { const j = me.jet > 0; $('jtw').hidden = !j; document.body.classList.toggle('jpack', j); for (const id of ['b-jet', 'jetB']) $(id).setAttribute('aria-pressed', j); for (const id of ['b-web', 'webB']) $(id).setAttribute('aria-pressed', webC.on); $('left').style.marginTop = (TUNE.mortal ? 50 : 0) + (j ? 37 : 0) + 'px'; } };
syncLab();

export function startTest(T) { stopTest(1); film.cancel(); film.lastT = -99; gs.drag = null; canvas.classList.remove('grab'); const [x, y, z, a] = T.at; send('test', T.id); gs.cy = a + 0.55; gs.cp = 0.2; gs.idle = 0; gs.cd = gs.cdNow = 5; foc.set(x, y + 1.2, z); gs.test = { T }; TB[T.id].classList.add('run'); say(T.t + ': триває…'); }
export function stopTest(keep) { if (gs.test) { TB[gs.test.T.id].classList.remove('run'); gs.test = null; send('stopTest'); } if (!keep) { queue = []; score = null; all.textContent = 'Усі поспіль'; } }
function nextTest() { const T = queue.shift(); if (T) { startTest(T); all.textContent = 'Зупинити прогін, ще ' + queue.length; } else if (score) { say(`Прогін: ${score.n} станцій. Встояв на ${score.stood}, впав і встав на ${score.up}` + (score.bad.length ? ', не встиг підвестися: ' + score.bad.join(', ') : '') + '.'); score = null; all.textContent = 'Усі поспіль'; } }
export function endTest(id, q) { if (!gs.test || gs.test.T.id !== id) return; const T = gs.test.T, r = !q.fell ? `встояв, кроків: ${q.steps}` : q.up ? `впав, знову на ногах через ${(q.up - q.fell).toFixed(1)} с` : 'впав і ще не підвівся'; if (score) { score.n++; if (!q.fell) score.stood++; else if (q.up) score.up++; else score.bad.push(T.t); } TB[id].classList.remove('run'); gs.test = null; say(T.t + ': ' + r + '.'); if (score) nextTest(); }
on('labt', () => { const o = lab.hidden; lab.hidden = !o; $('labt').setAttribute('aria-expanded', o); });
if (innerWidth < 900) { lab.hidden = true; $('labt').setAttribute('aria-expanded', false); }
