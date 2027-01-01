// @ жива вимова: наголоси, мелодія, зусилля й дрібні неточності
import { isRest, lengths, describe, tuneOf } from './phrase.js';
import { breathHue, laughTune, laughOut } from './laugh.js';
import { manner, prepare, lightLength, ownLength, fillerTune, faceOf, mannerOut } from './manner.js';
import { at, random } from './dsp.js';
import { markPhrases, markedLength, markedTune, marksOut } from './marks.js';
import { markShouts, shoutLength, shout } from './shout.js';
import { keepsTime, markCarriers, isHeld, isScream, isLaugh, isCall, isDrawn, screamTune, scream } from './calls.js';
import { carriage } from './melodies.js';
import { approach, PARTING } from './consonants.js';
import { passing } from './languages.js';
import { throughOut } from './through.js';
import { creakCurve } from './creak.js';
// Наближає сплановану фразу до виміряної живої мови (Lada, Apache 2.0, двадцять речень, порівняно звук за
// звуком): ритм, мелодія, забарвлення голосних, стики звуків і кінці фраз.

export const human = {
  vowel: 0.87, consonant: 0.98, pause: 0.75, // Тривалість проти плану. Голосний у кінці фрази зберігає довжину.
  range: 3.7, accent: 1.5, peak: 1.4, level: 0, lift: 0.018, // Повільна мелодія, швидкі рухи всередині складів, гучність на півтон.
  glide: 0.012, join: 0.024, fade: 0.3, close: 1,     // Секунди: рух язика, стики гучності, кінець фрази.
  travel: 4.5, variety: 0.8, soften: 0.1, // Рух язика в межах голосного, різниця між повторами, м'якші зв'язки на краях голосних.
  colour: 1, drift: 0.5, wave: 0.25, lead: 0.45, sag: 0.9, ebb: 0.2,
  strike: 0.6, early: 0.006, // Наскільки сильний перший цикл після глухого звука й за скільки секунд до його кінця він настає.
  pace: 1, swing: 0.12, uneven: 0.08, own: 0.5, drop: 0.5, reach: 5, floor: 0.5, stir: 0, shape: 1.2, lean: 0, trail: 0.35, // Довжини за місцем у фразі, їхня випадкова частка й скільки лишається власної мелодії планувальника.
  contrast: 0.68, push: 0.5, shine: 0.04, slack: 0.006, blur: 0, hue: 0.3, gleam: 0.6, ring: 0.8, sparkle: 0.7, chance: 0,
  // Наскільки склади неоднакові й наскільки за цим ідуть тиск, яскравість, змикання зв'язок і забарвлення голосних.
  murmur: 0.5, pop: 2.3, even: 1, back: 5, pinch: 1, lip: 8000, // Голос усередині закритих б, д, ґ, сила кожного розмикання, місце к і х та шипіння в, Гц.
  sigh: 0.25, // Повітря, що після вибуху п, т, к виходить із відкритого горла, доки зв'язки не зімкнуться знову.
  aspirate: 0.026, // Секунди подиху після англійських p, t, k перед наголошеним голосним, доки не повернеться голос.
  smile: 0, fall: 1, curl: 0, // Розтягнуті губи, наскільки осідають розповідні речення й на скільки півтонів фраза підвертається в самому кінці.
  locus: 1, linger: 0.042, ahead: 0.6, within: 1, // Як далеко приголосні ведуть резонанси, як довго, скільки з того перед приголосним і скільки свого лишають м і н.
        // Нерівний дрейф висоти й наскільки голосний слабне перед наступним звуком.
};

// Множники формант і яскравість джерела для кожного голосного.
const colours = {
  'і': { f2: 0.90, f3: 0.93, f4: 0.97, tilt: 1 }, 'й': { f2: 0.93, f3: 0.95, f4: 0.98, tilt: 1 },
  'е': { f2: 0.93, f3: 0.98, f4: 1, tilt: 0.74 },
  'о': { f2: 1, f3: 1, f4: 1, tilt: 1.7 }, 'у': { f2: 1.03, f3: 1, f4: 1, tilt: 1.8 },
};

const ease = x => { x = Math.min(1, Math.max(0, x)); return x * x * (3 - 2 * x); };

function smooth(curve, reach) {
  if (reach < 1) return Float32Array.from(curve);
  const out = new Float32Array(curve.length), w = Array.from({ length: 2 * reach + 1 }, (_, k) => 1 + Math.cos(Math.PI * (k - reach) / (reach + 1)));
  let whole = 0;
  for (const v of w) whole += v;
  for (let i = 0; i < curve.length; i++) {
    let v = 0, sum = 0;
    if (i >= reach && i + reach < curve.length) {
      for (let k = 0, j = i - reach; k < w.length; k++, j++) v += w[k] * curve[j];
      out[i] = v / whole;
      continue;
    }
    for (let k = -reach; k <= reach; k++) { const j = i + k; if (j < 0 || j >= curve.length) continue; v += w[k + reach] * curve[j]; sum += w[k + reach]; }
    out[i] = v / sum;
  }
  return out;
}

// Яким гучним виходить кожен голосний сам собою, дБ, і що додає його місце в слові. Виміряно на записах.
const openness = { 'а': 0, 'е': -2.3, 'о': -3.6, 'и': -4, 'і': -4.8, 'у': -6 };

/** Люди докладають сили дуже нерівно. Наголос, місце в слові й спад мелодії вирішують, наскільки сильний склад,
 * а гучність, яскравість і чіткість ідуть за цим одним числом. */
function spendEffort(segs, o, pitchOf, next) {
  let word = [], phrase = [];
  const closeWord = () => {
    const vowels = word.filter(s => s.isVowel), k = vowels.findIndex(s => s.isStressed);
    vowels.forEach((s, i) => { phrase.push([s, k < 0 ? 0.3 : i === k ? 1.4 : i === k - 1 ? 1 : i < k ? 0 : i === k + 1 ? -1 : -1.8]); });
    word = [];
  };
  const closePhrase = () => {
    closeWord();
    let mood = 0;
    phrase.forEach(([s, weight], i) => {
      mood = 0.5 * mood + next();
      const st = Math.min(2.5, Math.max(-6, pitchOf(s)));
      s.effort = o.contrast * (weight + (openness[s.key] ?? -3) + 0.45 * st - 2.5 * i / Math.max(1, phrase.length - 1) + o.chance * mood);
    });
    phrase = [];
  };
  for (const s of segs) { if (isRest(s)) closePhrase(); else if (s.type !== 'ph') closeWord(); else word.push(s); }
  closePhrase();
  const all = segs.filter(s => s.isVowel), mean = all.reduce((a, s) => a + s.effort, 0) / Math.max(1, all.length);
  // Навіть найслабший склад не відстає надто від попереднього. Раптовий провал чути так, ніби голос зник.
  let before = null;
  for (const s of segs) {
    if (isRest(s)) before = null;
    if (!s.isVowel) continue;
    if (before) s.effort = Math.max(s.effort, before.effort - o.reach);
    before = s;
  }
  for (const s of segs) if (s.laugh?.breath) s.hue = breathHue;
  for (const s of all) { s.effort = s.laugh?.loud ?? Math.max(-11, s.effort - mean) + (s.marked ? manner.effort : s.afterMark ? -manner.weaker : 0) + (s.filler ? manner.filler.effort : 0);
    // Вищий або жвавіший склад ще й яскравіший, і жодні два не мають точно однакового забарвлення.
    const st = Math.min(5, Math.max(-6, pitchOf(s))), bright = o.ring * st + o.gleam * (next() + next()) * 1.22;
    s.hue = [0, 0.1, 0.4, 0.7, 1, 1, 1, 1].map((v, b) => v * bright + (b ? (o.hue + (b > 5 ? o.sparkle : 0)) * (next() + next()) * 1.22 : 0));
  }
}

// Розмикання: сила вибуху, як швидко він згасає й за скільки секунд іде голос.
// Голос має повернутись, поки рот іще розкривається: саме цей рух дає відрізнити п, т і к.
export const releases = {
  'п': [0.4, 0.007, 0.014], 'т': [0.13, 0.009, 0.012], 'к': [2, 0.011, 0.022],
  'б': [0.5, 0.005, 0.004], 'д': [0.14, 0.007, 0.005], 'ґ': [1, 0.009, 0.012],
};

const through = { wait: 0.05, breath: 0.3 }; // Секунди від англійського вибуху до голосу за r, l, w і скільки їх заповнює повітря.

const BURST = { 'п': 1100, 'б': 1000, 'т': 2600, 'д': 2400 }; // Гц, для рота звичайної довжини.

/** Профіль перерізів на одну мить за раз, у новому часі й без стрибків. Коли потрібен перший звук, більша частина
 * фрази ще попереду, тож наперед нічого не рахується. */
function calmAreas({ areas, clock, cr, N }, reach) {
  const rows = [], w = Array.from({ length: 2 * reach + 1 }, (_, k) => 1 + Math.cos(Math.PI * (k - reach) / (reach + 1)));
  const row = j => rows[j] ??= Float32Array.from(areas, a => clock ? at(a, cr, clock[j]) : a[j]);
  return i => Array.from(areas, (_, section) => {
    let v = 0, sum = 0;
    for (let k = -reach; k <= reach; k++) { const j = i + k; if (j < 0 || j >= N) continue; v += w[k + reach] * row(j)[section]; sum += w[k + reach]; }
    return Math.fround(v / sum);
  });
}

/** Дає кожному звукові довжину, якої просить його місце у фразі, і переносить усі криві в новий час. */
function retime(plan, o) {
  const { cr } = plan, segs = markPhrases(prepare(markShouts(plan.segs)), plan.style, plan.segs.length * 37 + plan.N), marks = [[0, 0]], out = [], next = random(segs.length * 7919 + plan.N);
  const natural = lengths(segs, plan.lang), plain = (s, i) => {
    const d = s.t1 - s.t0, last = i === segs.length - 1;
    if (keepsTime(s) || s.fixed) return 1;
    // Слова однієї фрази зливаються. Крихітні проміжки, які ставить між ними планувальник, вирізаємо.
    return last ? 1 : s.type !== 'ph' && !isRest(s) ? 0 : isRest(s) ? Math.min(1, Math.max(o.pause, 0.11 / d)) : s.isVowel ? (isRest(segs[i + 1]) ? 0.92 : o.vowel) : s.key === 'в' || s.key === 'ж' ? 0.8 * o.consonant : s.key === 'к' ? 0.87 * o.consonant : o.consonant;
  };
  for (const s of segs) if (keepsTime(s) || s.fixed) natural.delete(s);
  // Люди весь час пришвидшуються й сповільнюються: і за кілька складів, і від звука до звука.
  let tempo = 0;
  const wish = segs.map((s, i) => {
    const d = (s.t1 - s.t0) * plain(s, i) * lightLength(s);
    if (!natural.has(s) || d <= 0) return d;
    if (s.isVowel) tempo = 0.6 * tempo + o.swing * next();
    const own = natural.get(s) * Math.exp(tempo + o.uneven * (next() + next()));
    return d * Math.min(1.7, Math.max(0.55, own / d)) ** o.pace;
  });
  // Міняються лише пропорції. Кожна фраза триває рівно стільки, скільки тривала.
  const took = i => natural.has(segs[i]) ? (segs[i].t1 - segs[i].t0) * plain(segs[i], i) : 0;
  for (let a = 0; a < segs.length;) {
    let b = a, sum = 0, goal = 0;
    for (; b < segs.length && (b === a || !isRest(segs[b])); b++) if (natural.has(segs[b])) { sum += wish[b]; goal += took(b); }
    for (let i = a; i < b; i++) if (natural.has(segs[i])) wish[i] = Math.max(segs[i].isVowel ? 0.045 : segs[i].c === 'T' ? 0.035 : 0.042, wish[i] * goal / sum);
    a = b;
  }
  segs.forEach((s, i) => { wish[i] = markedLength(segs, i, ownLength(s, wish[i] * shoutLength(s))); });
  let shift = segs[0].t0;
  if (shift > 0) marks.push([shift, shift]);
  segs.forEach((s, i) => {
    out.push({ ...s, t0: shift, t1: shift += wish[i] });
    marks.push([shift, s.t1]);
  });
  const tail = plan.total - segs.at(-1).t1, total = shift + tail;
  marks.push([total + 1, plan.total + 1]);
  const N = Math.ceil(total * cr) + 2, from = new Float32Array(N);
  for (let i = 0, m = 0; i < N; i++) {
    const t = i / cr;
    while (m < marks.length - 2 && t >= marks[m + 1][0]) m++;
    const [a, x] = marks[m], [b, y] = marks[m + 1];
    from[i] = b > a ? x + (y - x) * (t - a) / (b - a) : x;
  }
  const move = curve => Float32Array.from(from, t => at(curve, cr, t));
  const curves = Object.fromEntries(Object.entries(plan.curves).map(([k, v]) => [k, move(v)])), { areas, oq, velum } = plan.telemetry;
  return { ...plan, segs: out, N, total, speechEnd: shift, clock: from, curves, telemetry: { areas, oq: move(oq), velum: move(velum) } };
}

export function lively(take, options = {}) {
  const o = { ...human, ...options };
  const plan = retime(take.plan, o), { cr, N, segs } = plan, c = { ...plan.curves }, freed = o.releases ?? releases;
  const voiced = [...c.f0].filter((_, i) => c.av[i] > 0.1).sort((a, b) => a - b), middle = take.register?.middle ?? voiced[voiced.length >> 1] ?? take.basePitch;

  markCarriers(segs);
  // Протяжний голосний тримають, а не відпускають після першої половини. Осідає лише кінець.
  c.av = Float32Array.from(c.av); c.tilt = Float32Array.from(c.tilt); c.f1 = Float32Array.from(c.f1);
  for (const s of segs) if (isHeld(s)) {
    const a = Math.max(0, Math.round(s.t0 * cr)), b = Math.min(N, Math.round(s.t1 * cr)), top = Math.max(...c.av.subarray(a, b)), sink = isScream(s) ? 0.25 : 0.5;
    const full = a + c.av.subarray(a, b).findIndex(v => v >= top * 0.9);
    // Рот теж лишається відкритим: якщо закрити його рано, решта вигуку стане глухою.
    const wide = Math.max(...c.f1.subarray(a, b)), opened = a + c.f1.subarray(a, b).indexOf(wide);
    for (let k = opened; k < b; k++) c.f1[k] = Math.max(c.f1[k], wide * (1 - 0.15 * ease((k - opened) / (b - opened))));
    for (let k = full; k < b; k++) {
      const x = ease(((k - a) / (b - a) - 0.45) / 0.55);
      c.av[k] = Math.max(c.av[k], top * (1 - sink * x));
      c.tilt[k] = Math.max(c.tilt[k], c.tilt[full] * (1 - sink * 0.6 * x));
    }
  }
  const shouted = segs.some(s => s.shouted), gestured = new Uint8Array(N);
  if (shouted) for (const s of segs) if (isLaugh(s)) gestured.fill(1, Math.max(0, Math.floor(s.t0 * cr)), Math.ceil(s.t1 * cr));
  const melody = speak();
  c.f0 = melody.map(v => middle * 2 ** (v / 12));

  function speak() {
    // Мелодія: дрейф фрази й швидкі повороти на складах ростуть по-різному,
    // тож наголоси стають виразнішими, а питання й розповідь зберігають напрямок.
    const span = 14, st = Float32Array.from(c.f0, f => 12 * Math.log2(f / middle)), slow = smooth(st, Math.round(0.16 * cr));
    const turn = new Float32Array(N);
    segs.forEach((s, i) => {
      if (!s.isVowel || !s.isStressed || s.afterMark || isRest(segs[i + 1])) return;
      const a = s.t0 - 0.05, b = s.t1 + 0.04, peak = a + (b - a) * 0.58;
      for (let k = Math.max(0, Math.ceil(a * cr)); k < Math.min(N, b * cr); k++) {
        const t = k / cr;
        turn[k] += 1.3 * (t < peak ? ease((t - a) / (peak - a)) : 1 - ease((t - peak) / (b - peak))) - 0.35;
      }
    });
    const bent = smooth(st.map((v, i) => slow[i] * o.range + (v - slow[i]) * o.accent + turn[i] * o.peak), Math.round(0.012 * cr));
    // Люди переступають зі складу на склад і тримають кожен голосний майже рівно. Висота, що ковзає крізь кожен
    // голосний, звучить як сирена, тому більша частина руху припадає на приголосні.
    // Ненаголошені склади ведуть від одного наголосу до іншого. Самі собою вони гойдаються вгору-вниз.
    const anchors = [], vowels = segs.map((s, i) => ({ s, i })).filter(v => v.s.isVowel).map(v => {
      const a = Math.max(0, Math.round(v.s.t0 * cr)), b = Math.min(N - 1, Math.round(v.s.t1 * cr));
      let mean = 0;
      for (let k = a; k <= b; k++) mean += bent[k] / (b - a + 1);
      return { ...v, mean, goal: mean, at: (v.s.t0 + v.s.t1) / 2 };
    });
    for (let i = 0; i < vowels.length; i++) {
      const breaks = (p, q) => segs.slice(p.i, q.i).some(isRest);
      const pillar = k => !vowels[k - 1] || !vowels[k + 1] || vowels[k].s.isStressed || breaks(vowels[k - 1], vowels[k]) || breaks(vowels[k], vowels[k + 1]);
      if (pillar(i)) continue;
      let a = i - 1, b = i + 1;
      while (!pillar(a)) a--;
      while (!pillar(b)) b++;
      const x = (vowels[i].at - vowels[a].at) / (vowels[b].at - vowels[a].at);
      const line = vowels[a].mean + (vowels[b].mean - vowels[a].mean) * x - o.sag * Math.sin(Math.PI * x);
      vowels[i].goal = vowels[i].mean + o.lead * (line - vowels[i].mean);
    }
    const goals = new Map(vowels.map(v => [v.s, v.goal])), average = (row, a, b) => { let v = 0; for (let k = a; k <= b; k++) v += row[k] / (b - a + 1); return v; };
  // Місце складу в реченні вирішує, яка в нього висота й куди він рухається.
  // У записаних мелодіях англійської та російської лежить зміст, тож до них додаємо менше.
  const loose = (plan.lang ?? 'uk') === 'uk' ? 1 : 0.4, tunes = new Map(), places = describe(segs, plan.lang), sway = random(N * 31 + segs.length);
  const own = carriage[plan.lang], roam = random(N * 53 + segs.length * 11);
  let stray = 0;
  for (const { s, goal } of vowels) {
    if (isCall(s)) continue;
    const tune = o.shape && tuneOf(places.get(s), goal, o.own, plan.lang), chance = (s.isStressed ? 1 : 0.5) * o.stir * (sway() + sway()) / 1.2;
    if (!tune) continue;
    const spot = places.get(s);
    if (['statement', 'asking', 'exclaim'].includes(spot.kind)) for (let k = 0; k < 3; k++) if (tune[k] < 0) tune[k] *= o.fall;
    if (o.curl && spot.kind !== 'question' && spot.left === 0) tune[2] += o.curl * loose;
    // Позначене слово підіймається й спадає, хіба що саме на ньому зростає питання.
    if (s.marked && spot.kind !== 'question') { tune[0] = Math.max(tune[0] + manner.rise, manner.peak); tune[1] -= 0.4 * manner.rise; tune[2] -= manner.fall; }
    if (s.beforeMark && spot.kind !== 'question') tune[0] -= 0.4 * manner.after;
    if (s.afterMark && spot.kind !== 'question') { tune[0] -= manner.after; tune[1] *= 0.3; tune[2] *= 0.5; }
    markedTune(s, spot.role, tune); // «…» висить, обірване слово не спадає.
    // Жодні два наголоси не рухаються однаково. Одні підіймаються, інші спадають, і частина задуму планувальника лишається.
    const lean = o.lean * (sway() + sway()) / 1.2;
    if (own) stray = own.pass * stray + own.free * (roam() + roam()) * 1.22 * (spot.left ? 1 : 0.4);
    goals.set(s, tune[0] + chance + stray); tunes.set(s, [tune[0], o.shape * tune[1] - lean, o.shape * tune[2] + lean]);
  }
    segs.forEach((s, i) => {
      if (!s.isVowel) return;
      const a = Math.max(0, Math.round(s.t0 * cr)), b = Math.min(N - 1, Math.round(s.t1 * cr));
      let mean = 0;
      for (let k = a; k <= b; k++) mean += bent[k] / (b - a + 1);
      const move = Math.abs(bent[b] - bent[a]), keep = isRest(segs[i + 1]) ? Math.min(0.75, 6 / Math.max(move, 1)) : 1 - o.level;
      // Один рух на голосний: лишаємо нахил і прибираємо зайві згини, бо від них голос здається хвилястим.
      let slope = 0, spread = 1e-9;
      for (let k = a; k <= b; k++) { const x = k - (a + b) / 2; slope += x * (bent[k] - mean); spread += x * x; }
      slope /= spread;
      for (let k = a; k <= b; k++) {
        const tune = tunes.get(s), x = (k - a) / Math.max(1, b - a);
        const spot = places.get(s), cry = /excl/.test(spot?.kind);
        // A vowel held this long has room for the whole rise and fall. So has a cry of a single syllable: упс, хей, фух.
        if (tune && (isDrawn(s) || (cry && spot.count === 1))) {
          anchors.push([k, Math.min(4.5, goals.get(s) + (cry ? 1.2 : 0)) + (st[k] - average(st, a, b)) * 1.15 - bent[k]]);
          continue;
        }
        const full = Math.min(1.15, (s.t1 - s.t0) / 0.085);
      if (tune) { // Згин через три точки, у короткому голосному менший.
        const bend = full * (x < 0.5 ? tune[1] * ((0.5 - x) / 0.38) ** 1.3 : tune[2] * ((x - 0.5) / 0.38) ** 1.3);
        anchors.push([k, goals.get(s) + bend + slope * (k - (a + b) / 2) * o.trail * loose + (bent[k] - mean - slope * (k - (a + b) / 2)) * o.wave - bent[k]]);
        continue;
      }
      const line = slope * (k - (a + b) / 2);
        anchors.push([k, goals.get(s) + line * keep + (bent[k] - mean - line) * o.wave - bent[k]]);
      }
    });
    // Крик підіймає всю лінію й дає їй осісти значно менше.
    const strained = new Float32Array(N), pressed = new Float32Array(N);
    if (shouted) for (const s of segs) if (s.shouted) {
      const a = Math.max(0, Math.round((s.t0 - 0.01) * cr)), b = Math.min(N, Math.round((s.t1 + 0.05) * cr));
      strained.fill(isLaugh(s) ? 0.45 : 1, a, b);
      if (s.isVowel && s.isStressed && !isCall(s)) pressed.fill(1, a, b);
    }
    const strain = shouted && smooth(strained, Math.round(0.03 * cr)), press = shouted && smooth(pressed, Math.round(0.05 * cr));
    const raise = (v, i) => {
      if (!shouted || !strain[i]) return v;
      const high = v + shout.height + shout.accent * press[i] + (v < 0 && !gestured[i] ? (shout.sink - 1) * v : 0), over = Math.max(0, high - shout.ceiling);
      return v + strain[i] * (high - over + 3 * Math.tanh(over / 5) - v);
    };
    // Calls and laughs are gestures the planner drew as a whole: ого leaps up, хаха comes down in steps.
    const gesture = smooth(st, Math.round(0.016 * cr)), called = new Float32Array(N);
    for (const s of segs) if (isCall(s)) called.fill(1, Math.max(0, Math.round((s.t0 - 0.01) * cr)), Math.min(N, Math.round((s.t1 + 0.04) * cr)));
    for (const s of segs) if (isScream(s)) for (let a = Math.max(0, Math.round((s.t0 - 0.01) * cr)), b = Math.min(N - 1, Math.round((s.t1 + 0.04) * cr)), k = a; k <= b; k++) {
      gesture[k] = screamTune(Math.min(1, Math.max(0, (k / cr - s.t0) / (s.t1 - s.t0))), s.t1 - s.t0) / 1.15; called[k] = 1;
    }
    const laugh = laughTune(segs, cr, N), usual = 12 * Math.log2(take.basePitch / middle);
    for (let i = 0; i < N; i++) if (laugh.held[i]) { gesture[i] = (laugh.tune[i] + usual) / 1.15; called[i] = 1; }
    // Роздум уголос не має мелодії: голос лишається низьким і рівним і трохи осідає.
    for (const s of segs) if (s.filler) {
      const word = segs.filter(n => n.w === s.w && n.type === 'ph'), a = word[0].t0, b = word.at(-1).t1;
      for (let k = Math.max(0, Math.round((s.t0 - 0.01) * cr)); k < Math.min(N, (s.t1 + 0.03) * cr); k++) { gesture[k] = (fillerTune((k / cr - a) / (b - a)) + usual) / 1.15; called[k] = 1; }
    }
    const calling = smooth(called, Math.round(0.02 * cr));
    const shift = new Float32Array(N);
    for (let i = 0; i + 1 < anchors.length; i++) {
      const [a, x] = anchors[i], [b, y] = anchors[i + 1];
      for (let k = a; k <= b; k++) shift[k] = b > a ? x + (y - x) * ease((k - a) / (b - a)) : x;
    }
    // М'язи ніколи не бувають зовсім нерухомі: повільний нерівний дрейф на частку півтону.
    const next = random(Math.round(take.basePitch * 1000) + N), drift = smooth(smooth(Float32Array.from({ length: N }, next), 45), 45).map(v => v * 2.2);
    return smooth(bent.map((v, i) => v + shift[i]), 5).map((v, i) => v + (gesture[i] * 1.15 - v) * calling[i]).map((v, i) => span * Math.tanh(v / span) + o.drift * drift[i]).map(raise);
  }

  const chanceOf = random(Math.round(take.basePitch * 613) + segs.length * 7);
  (spendEffort)(segs, o, s => { const a = Math.round(s.t0 * cr), b = Math.max(a + 1, Math.round(s.t1 * cr)); let m = 0; for (let k = a; k < b; k++) m += melody[Math.min(N - 1, k)] / (b - a); return m; }, chanceOf);

  // Забарвлення голосних, змішане із сусідами.
  const shade = { f2: new Float32Array(N).fill(1), f3: new Float32Array(N).fill(1), f4: new Float32Array(N).fill(1), tilt: new Float32Array(N).fill(1) };
  for (const s of segs) {
    const v = s.type === 'ph' && colours[s.key], own = s.spoken && plan.lang === 'en';
    if (v) for (const k in shade) if (!own || k === 'tilt') shade[k].fill(1 + (v[k] - 1) * o.colour, Math.max(0, Math.round(s.t0 * cr)), Math.min(N, Math.round(s.t1 * cr)));
  }
  const smile = o.smile + (faceOf(plan.style).smile ?? 0);
  if (smile) { // Розтягнуті губи вкорочують рот на голосних. Приголосні тримають свої місця.
    const lips = new Float32Array(N);
    for (const s of segs) if (s.isVowel) lips.fill(smile, Math.max(0, Math.round(s.t0 * cr)), Math.min(N, Math.round(s.t1 * cr)));
    const wide = smooth(lips, 10);
    for (const [k, part] of [['f2', 1], ['f3', 0.8], ['f1', 0.3]]) c[k] = c[k].map((v, i) => v * (1 + wide[i] * part));
  }
  if (segs.some(s => s.reach)) ['f1', 'f2', 'f3'].forEach((k, j) => {
    const aim = new Float32Array(N).fill(1);
    for (const s of segs) if (s.reach) aim.fill(s.reach[j], Math.max(0, Math.round(s.t0 * cr)), Math.min(N, Math.round(s.t1 * cr)));
    const g = smooth(aim, 10);
    c[k] = c[k].map((v, i) => v * g[i]);
  });
  const reach = Math.round(o.glide * cr);
  for (const k of ['f2', 'f3', 'f4', 'tilt']) { const g = smooth(shade[k], 10); c[k] = c[k].map((v, i) => v * g[i]); }
  for (const k of ['f1', 'f2', 'f3', 'f4']) c[k] = smooth(c[k], reach);

  // У живої людини немає двох однакових голосних. Язик увесь час рухається до наступного звука, слабкі й короткі
  // голосні не доходять до цілі, і кожен повтор потрапляє трохи в інше місце.
  const oq = Float32Array.from(plan.telemetry.oq), chance = random(Math.round(take.basePitch * 977) + segs.length), breadth = {};
  for (const k of ['f1', 'f2', 'f3', 'f4', 'tilt', 'oq']) breadth[k] = new Float32Array(N).fill(1);
  for (const s of segs) if (isHeld(s)) {
    const a = Math.max(0, Math.round(s.t0 * cr)), b = Math.min(N, Math.round(s.t1 * cr)), firm = Math.min(...oq.subarray(a, b));
    for (let k = a; k < b; k++) oq[k] = Math.min(oq[k], firm + 0.08 * (k - a) / (b - a));
  }
  const neutral = { f1: 560 * take.timbre, f2: 1650 * take.timbre };
  segs.forEach(s => {
    if (!s.isVowel) return;
    const a = Math.max(0, Math.round(s.t0 * cr)), b = Math.min(N - 1, Math.round(s.t1 * cr)), mid = (a + b) >> 1, d = s.t1 - s.t0;
    const own = s.effort - o.contrast * (openness[s.key] ?? -3) - 3, weak = Math.min(0.4, (s.isStressed ? 0 : 0.16 * Math.min(1, 0.07 / d) * o.variety) + o.blur * Math.max(0, -own) + (s.filler ? manner.filler.blur : 0)), luck = [0.06, 0.06, 0.035, 0.03].map(v => (chance() + chance()) / 2 * v * o.variety);
    const firm = (s.isStressed ? -0.02 : 0.015) + (chance() + chance()) / 2 * 0.05, shine = (s.isStressed ? 1.1 : 0.92) * (1 + chance() * 0.16);
    ['f1', 'f2', 'f3', 'f4'].forEach((k, j) => {
      const centre = c[k][mid], own = centre * (1 + luck[j]) * (neutral[k] ? (neutral[k] / centre) ** weak : 1);
      for (let i = a; i <= b; i++) breadth[k][i] = own * (s.glide ? c[k][i] / centre : Math.exp(Math.min(0.3, Math.max(-0.3, Math.log(c[k][i] / centre) * (isHeld(s) ? 1 : o.travel))))) / c[k][i];
    });
    for (let i = a; i <= b; i++) {
      const x = Math.abs((i - mid) / Math.max(1, b - mid));
      breadth.oq[i] = 1 + firm * o.variety - o.slack * own + o.soften * (ease(x) * 2 - 0.5);
      breadth.tilt[i] = (1 + (shine - 1) * o.variety) * 2 ** (o.shine * own) * (1 - 2 * o.soften * ease(x));
    }
  });
  for (const k of ['f1', 'f2', 'f3', 'f4', 'tilt']) { const g = smooth(breadth[k], 7); for (let i = 0; i < N; i++) c[k][i] *= g[i]; }
  { const g = smooth(breadth.oq, 7); for (let i = 0; i < N; i++) oq[i] = Math.min(0.84, oq[i] * g[i]); }
  for (const s of segs) if (isScream(s)) {
    s.loud = scream.loud;
    for (let i = Math.max(0, Math.round(s.t0 * cr)); i < Math.min(N, s.t1 * cr); i++) { oq[i] *= scream.tight; c.tilt[i] *= scream.bright; c.f1[i] = Math.max(c.f1[i], 1.04 * c.f0[i]); c.f2[i] = Math.max(c.f2[i], 1.45 * c.f1[i]); }
  }
  if (shouted) for (const s of segs) if (s.shouted) {
    const part = isLaugh(s) ? 0.5 : 1;
    if (s.isVowel) { s.loud = shout.loud * part; s.effort *= 0.65; if ('иіеу'.includes(s.key)) s.hue = s.hue.map((v, b) => v + [0, 0, 0, -1, -3, -3, -2, -1][b]); } // Вузькі голосні стали б верескливими.
    if (!s.isVowel && !'NLT'.includes(s.c)) continue;
    for (let i = Math.max(0, Math.round(s.t0 * cr)); i < Math.min(N, s.t1 * cr); i++) {
      oq[i] *= 1 - (1 - shout.tight) * part; c.tilt[i] *= 1 + (shout.bright - 1) * part; c.ah[i] *= 1 - (1 - shout.breath) * part;
      if (s.isVowel) { c.f1[i] = Math.max(c.f1[i] * (1 + (shout.jaw - 1) * part), 1.04 * c.f0[i]); c.f2[i] = Math.max(c.f2[i], 1.45 * c.f1[i]); }
    }
  }
  // На високій ноті співак відкриває рот, доки найнижчий резонанс не перестане бути нижчим за ноту.
  const areasAt = calmAreas({ areas: plan.telemetry.areas, clock: plan.clock, cr, N }, Math.round(reach * 0.8));

  // Між двома дзвінкими звуками зв'язки не спиняються, тож дрібні провали на стиках слів заповнюємо.
  const runs = segs.map(s => s.type === 'ph' ? s.isVowel || 'NLT'.includes(s.c) || 'зжг'.includes(s.key) : s.t1 - s.t0 < 0.06 && 'join');
  const linked = new Float32Array(N), soft = smooth(c.av, Math.round(o.join * cr));
  segs.forEach((s, i) => { if (runs[i] === true || (runs[i] === 'join' && runs[i - 1] === true && runs[i + 1] === true)) linked.fill(1, Math.max(0, Math.round(s.t0 * cr)), Math.min(N, Math.round(s.t1 * cr))); });
  const link = smooth(linked, 5);
  segs.forEach((s, i) => { if (runs[i] !== 'join' || !runs[i - 1] || !runs[i + 1]) return;
    const a = at(c.av, cr, s.t0 - 0.012), b = at(c.av, cr, s.t1 + 0.012);
    for (let k = Math.max(0, Math.round((s.t0 - 0.012) * cr)); k <= Math.min(N - 1, (s.t1 + 0.012) * cr); k++) soft[k] = Math.max(soft[k], 0.94 * Math.min(a, b)); });
  c.av = c.av.map((v, i) => (v + (soft[i] - v) * link[i]) * 2 ** (o.lift * melody[i]));

  for (const s of segs) if (s.isVowel) for (let k = Math.max(0, Math.ceil(s.t0 * cr)); k < Math.min(N, s.t1 * cr); k++) {
    c.av[k] *= 1 - o.ebb * ease(((k / cr - s.t0) / (s.t1 - s.t0) - 0.5) / 0.5);
  }
  c.av = smooth(c.av, 3);
  const push = new Float32Array(N), spots = segs.filter(s => s.isVowel);
  spots.forEach((s, i) => {
    // Кожен голосний тримає свою силу майже до кінця. Міняють її приголосні між ними.
    const n = spots[i + 1], a = Math.round((s.t0 + 4 * s.t1) / 5 * cr), b = n ? Math.max(a + 1, Math.round((4 * n.t0 + n.t1) / 5 * cr)) : N;
    if (!i) push.fill(s.effort, 0, a);
    for (let k = a; k < Math.min(N, b); k++) push[k] = s.effort + ((n?.effort ?? s.effort) - s.effort) * ease((k - a) / (b - a));
  });
  c.av = c.av.map((v, i) => v * 10 ** (o.push * push[i] / 20));

  // Решта приголосних теж має свої місця, і вони зсуваються за сусідніми голосними.
  if (o.locus) approach(c, { segs, cr, N }, take.timbre, { ...o, linger: o.linger * (passing[plan.lang]?.linger ?? 1), share: passing[plan.lang]?.share });

  // The back of the tongue meets the palate wherever the neighbouring vowel already holds it:
  // far back in ко, near the front in кі. One fixed place would turn ко into something like кьо.
  segs.forEach((s, i) => {
    if (s.type !== 'ph' || !'кґх'.includes(s.key)) return;
    const near = [segs.slice(0, i).findLast(n => n.t1 > n.t0), segs.slice(i + 1).find(n => n.t1 > n.t0)].map(v => v?.isVowel ? at(c.f2, cr, (v.t0 + v.t1) / 2) : 0);
    const [a, b] = [near[0] || near[1], near[1] || near[0]];
    if (!a) return;
    s.cavity = b;
    for (let k = Math.max(0, Math.round((s.t0 - 0.05) * cr)); k < Math.min(N, (s.t1 + 0.05) * cr); k++) {
      const t = k / cr, x = ease((t - s.t0) / (s.t1 - s.t0)), own = (a + (b - a) * x) * 1.1 + 50;
      const hold = o.pinch * ease((t - s.t0 + 0.05) / 0.05) * (1 - ease((t - s.t1) / 0.05));
      if (own < c.f2[k]) c.f2[k] += (own - c.f2[k]) * hold;
    }
  });
  for (const s of segs) if (s.rush) for (let k = Math.max(0, Math.round((s.t0 - 0.01) * cr)); k < Math.min(N, (s.t1 + 0.01) * cr); k++) { c.nf[k] = s.rush; c.nq[k] = 0.9; }
  // х утворюється там, де к, тому його шипіння низьке — на висоті порожнини перед язиком.
  for (const s of segs) if (s.key === 'х') for (let k = Math.max(0, Math.round((s.t0 - 0.01) * cr)); k < Math.min(N, (s.t1 + 0.01) * cr); k++) {
    c.nf[k] = Math.min(1900, Math.max(900, 0.95 * (s.cavity ?? 1400))); c.nq[k] = 2.2; c.af[k] *= o.back;
  }
  // в шипить там, де губа торкається зубів, високо й широко, як ф.
  for (const s of segs) if (s.key === 'в') for (let k = Math.max(0, Math.round((s.t0 - 0.01) * cr)); k < Math.min(N, (s.t1 + 0.01) * cr); k++) { c.nf[k] = o.lip; c.nq[k] = 0.5; }
  // Язик відпускає ч і ц після третини їхньої довжини. Решта — шипіння.
  for (const s of segs) if (s.type === 'ph' && s.c === 'A') {
    const d = s.t1 - s.t0, from = s.t0 + (s.parting ?? PARTING) * d, full = at(c.af, cr, s.t0 + 0.6 * d);
    for (let k = Math.max(0, Math.ceil(from * cr)); k < Math.min(N, (s.t0 + 0.6 * d) * cr); k++) c.af[k] = Math.max(c.af[k], full * ease((k / cr - from) / 0.008));
  }
  // Вибух п і б іде з губ і лежить низько, а т і д — одразу за зубами.
  for (const s of segs) if (s.type === 'ph' && s.c === 'P' && BURST[s.key] && !s.soft) c.nf.fill((s.burstAt || BURST[s.key]) * take.timbre, Math.max(0, Math.ceil(s.t0 * cr)), Math.min(N, Math.ceil((s.t1 + 0.02) * cr)));
  const strong = faceOf(plan.style).pop ?? 1; // Сердита людина випльовує проривні звуки.
  segs.forEach((s, i) => {
    const way = s.type === 'ph' && s.c === 'P' && freed[s.key];
    if (!way) return;
    const [burst, fade, own] = s.freed ?? way, next = segs.slice(i + 1).find(n => n.t1 > n.t0), voicedStop = 'бдґ'.includes(s.key), open = next?.isVowel;
    // Англійські p, t, k відкриваються в струмінь подиху: найдовший перед наголосом, а після s і в button (freed) його нема.
    const prev = segs.slice(0, i).findLast(n => n.t1 > n.t0), opensWord = !prev || prev.w !== s.w;
    const breath = s.puff && !s.freed && open && prev?.key !== 'с' ? o.aspirate * (next.isStressed ? 1 : opensWord ? 0.6 : 0.3) : 0, airy = breath > 0, lag = own + breath;
    s.release = s.t1 - (isRest(next) ? 0.03 : Math.min(lag, (s.t1 - s.t0) * (airy ? 0.6 : 0.4)));
    s.voiceAt = s.release + own * 0.6 + breath;
    // За вибухом слабкого складу теж менше повітря.
    const push = open ? 10 ** (o.even * Math.min(0, next.effort ?? 0) / 20) : 0.6;
    const before = at(c.av, cr, s.t0 - 0.015), after = at(c.av, cr, s.t1 + 0.015), hum = o.murmur * Math.max(0.5, before, after) * (s.mute && isRest(prev) ? s.mute : 1);
    const place = 'кґ'.includes(s.key) ? Math.min(s.reachUp ? 2500 * take.timbre : 2600, Math.max(900, s.cavity ?? 1600)) : 0;
    for (let k = Math.max(0, Math.ceil((s.t0 - 0.005) * cr)); k < Math.min(N, (s.t1 + 0.03) * cr); k++) {
      const t = k / cr, since = t - s.release, puff = since < 0 ? 0 : o.pop * strong * burst * push * Math.exp(-since / fade);
      c.af[k] = t < s.t1 || open ? puff : Math.max(puff, c.af[k]);
      if (place && since > -0.01 && (t < s.t1 || open)) { c.nf[k] = place; c.nq[k] = 2.5; }
      if (open && t > s.release) c.av[k] = Math.max(c.av[k], after * ease((t - s.voiceAt) / 0.010));
      if (t >= s.t1) continue;
      if (voicedStop && since > 0) c.ah[k] = Math.max(c.ah[k], 0.6 * o.sigh);
      if (voicedStop) c.av[k] = Math.max(hum * (isRest(next) ? 1 - ease((t - s.t0) / (s.t1 - s.t0)) : 1) * (before > 0.05 ? 1 : ease((t - s.t0) / 0.02)), t < s.t0 + 0.01 ? c.av[k] : 0);
      else { c.av[k] *= 1 - ease((t - s.t0 + 0.004) / 0.014) * (t < s.voiceAt ? 1 : 0); c.ah[k] = since < 0 ? 0 : airy ? 0.3 : o.sigh; }
    }
  });

  // Англійські p, t, k дихають і крізь наступні r, l, w чи y: без цього tree чути як three, а crack — як drag.
  segs.forEach((s, i) => {
    if (!s.puff || !s.release) return;
    const run = segs.slice(i + 1).filter(n => n.t1 > n.t0), [glide, vowel] = run, before = segs.slice(0, i).findLast(n => n.t1 > n.t0);
    if (!'r w y l dl'.split(' ').includes(glide?.spoken) || glide.w !== s.w || !vowel?.isVowel || (before?.key === 'с' && before.w === s.w)) return;
    const back = Math.min(s.release + through.wait * (vowel.isStressed ? 1 : 0.75), glide.t1 - 0.008);
    s.voiceAt = back;
    for (let k = Math.ceil(s.release * cr); k < Math.min(N, glide.t1 * cr); k++) {
      const x = ease((k / cr - back) / 0.014);
      c.av[k] *= x; c.ah[k] = Math.max(c.ah[k], through.breath * (1 - x));
    }
  });

  // Фраза, що починається подихом або округленими губами, виростає з тиші.
  segs.forEach((s, i) => {
    if (!s.swell || !isRest(segs.slice(0, i).findLast(n => n.t1 > n.t0))) return;
    const span = Math.min(s.swell, (s.t1 - s.t0) * 0.85);
    for (let k = Math.max(0, Math.floor((s.t0 - 0.03) * cr)); k < Math.min(N, (s.t0 + span) * cr); k++) {
      const x = 0.04 + 0.96 * ease((k / cr - s.t0) / span) ** 1.5;
      c.av[k] *= x; c.ah[k] *= x; c.af[k] *= x;
    }
  });

  // Після глухого звука зв'язки вже притиснуті повітрям за ними, тож голосний набирає повної сили за два-три
  // цикли. Повільне наростання відділило б кожен склад від решти.
  if (o.strike) segs.forEach((s, i) => {
    const next = segs.slice(i + 1).find(n => n.t1 > n.t0);
    if (s.type !== 'ph' || !'птксшхфцч'.includes(s.key) || !next?.isVowel) return;
    const start = s.release ? Math.min(s.t1, s.voiceAt + freed[s.key][2] * 0.3) : s.t1 - o.early, full = at(c.av, cr, Math.min(s.t1 + 0.04, (next.t0 + next.t1) / 2));
    s.strike = start;
    const first = s.release ? Math.min(1, o.strike * 1.4) : o.strike;
    for (let k = Math.max(0, Math.ceil(start * cr)); k < Math.min(N, (s.t1 + 0.04) * cr); k++) c.av[k] = Math.max(c.av[k], full * (first + (1 - first) * ease((k / cr - start) / 0.012)));
  });

  // Фразі бракує повітря: спершу зникають високі обертони, далі весь голос, а після останнього голосного лишається слід.
  const dim = new Float32Array(N);
  segs.forEach((s, i) => {
    if (!isRest(s) || i === 0) return;
    let j = i - 1;
    while (j > 0 && !segs[j].isVowel) j--;
    const firm = segs[j].shouted, shutting = firm ? shout.close : o.close;
    const end = s.t0, open = segs[i - 1].isVowel, start = Math.max(end - ((isHeld(segs[j]) || firm) ? 0.13 : o.fade), segs[0].t0), drop = (firm ? 0.5 : 1) * o.drop * (segs[j].isStressed ? 0.36 : 0.52);
    if (!segs[j].isVowel || segs.slice(0, i).findLast(n => n.type === 'ph')?.cutEnd) return; // Обірване слово спиняється, а не згасає.
    // Уривчаста нота коротша за саме згасання, тож її силу читаємо всередині ноти.
    const held = at(c.av, cr, Math.max(start, end - 0.11));
    for (let k = Math.max(0, Math.ceil(start * cr)); k < Math.min(N, (end + 0.05) * cr); k++) {
      const t = k / cr, x = ease((t - start) / (end - start));
      c.tilt[k] *= 1 - 0.72 * x * shutting;
      dim[k] = x * shutting;
      oq[k] = Math.min(0.84, oq[k] + 0.09 * x);
      if (!open) { c.av[k] *= 1 - 0.45 * x; c.ah[k] *= 1 - 0.6 * x; continue; }
      const level = held * (1 - drop * 0.5 * ease((t - start) / (end - start))) * (1 - ease((t - end + 0.03) / 0.08));
      c.av[k] = t > end - 0.11 ? level : Math.min(c.av[k], Math.max(level, c.av[k] * (1 - drop * x)));
      c.ah[k] *= (1 - 0.85 * x) * (1 - ease((t - end + 0.04) / 0.05));
    }
  });
  // Останній слабкий склад тихіший, але вимовлений. Зв'язки зберігають досить сили, щоб його було чути.
  {
    let before = 0;
    segs.forEach((s, i) => {
      if (isRest(s)) before = 0;
      if (!s.isVowel) return;
      const d = s.t1 - s.t0, own = (at(c.av, cr, s.t0 + d * 0.35) + at(c.av, cr, s.t0 + d * 0.5) + at(c.av, cr, s.t0 + d * 0.65)) / 3;
      const k = Math.min(5, Math.max(1, o.floor * before / Math.max(0.02, own))), next = segs.slice(i + 1).find(n => n.t1 > n.t0), tail = isRest(next) ? 0.06 : 0.03;
      if (k > 1) for (let n = Math.max(0, Math.ceil((s.t0 - 0.03) * cr)); n < Math.min(N, (s.t1 + tail) * cr); n++)
        c.av[n] *= 1 + (k - 1) * ease((n / cr - s.t0 + 0.03) / 0.04) * (1 - ease((n / cr - s.t1) / tail));
      // На закінченнях на кшталт -си й -ки планувальник вимикає голос зовсім, і склад губиться.
      const least = o.floor * before;
      if (own * k < least * 0.95) for (let n = Math.max(0, Math.ceil(s.t0 * cr)); n < Math.min(N, (s.t1 + tail) * cr); n++)
        c.av[n] = Math.max(c.av[n], least * (0.5 + 0.5 * ease((n / cr - s.t0) / 0.014)) * (1 - ease((n / cr - s.t1 + 0.03) / (tail + 0.03))));
      before = Math.max(own * k, least);
    });
  }
  // Перший голосний розкривається за кілька циклів, а не вмикається.
  segs.forEach((s, i) => { if (s.type === 'ph' && runs[i] === true && isRest(segs[i - 1])) for (let k = Math.max(0, Math.ceil(s.t0 * cr)); k < Math.min(N, (s.t0 + 0.05) * cr); k++) c.tilt[k] *= 0.55 + 0.45 * ease((k / cr - s.t0) / 0.05); });
  mannerOut(segs, c, oq, cr, N, plan.style, take.basePitch, Math.round(take.basePitch * 53) + segs.length);
  const cut = throughOut(segs, c, oq, cr, N, plan.style, Math.round(take.basePitch * 71) + segs.length);
  laughOut(segs, c, oq, dim, cr, N);
  const stops = marksOut(segs, c, oq, cr, N, cut, Math.round(take.basePitch * 89) + segs.length);
  // Спадний кінець може зануритись у скрип. Скрип стиснутий, а не з подихом, тож подих згасання зникає разом з ним.
  const creak = creakCurve(segs, c.f0, cr, N, { lang: plan.lang, basePitch: take.basePitch, style: plan.style, seed: Math.round(take.basePitch * 131) + segs.length * 17 });
  if (creak) for (let k = 0; k < N; k++) if (creak[k]) c.ah[k] *= 1 - 0.7 * creak[k];
  return { ...take, basePitch: middle, plan: { ...plan, curves: c, telemetry: { ...plan.telemetry, areasAt, oq, dim, creak, cut: stops } } };
}
