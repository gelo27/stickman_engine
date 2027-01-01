// @ фраза: наголоси, паузи й спад до кінця
import { melodies, carriage } from './melodies.js';
import { paces } from './pace.js';
// З чого складається речення: які склади його тримають, скільки там триває кожен звук і куди йде
// мелодія. Українські таблиці виміряно на живому дикторі (Lada, Apache 2.0, двадцять речень),
// англійські — на американських (CMU ARCTIC). Російська мелодія йде за описаними
// в літературі: див. melodies.js.

export const isRest = s => !s || s.type === 'pause' || (s.type !== 'ph' && s.t1 - s.t0 > 0.1);

/** Дає кожному звукові місце: склади від наголосу, слова у фразі, відстань до кінця. */
export function describe(segs, lang = 'uk') {
  const places = new Map();
  let words = [], word = [];
  const closeWord = () => { if (word.length) words.push(word); word = []; };
  const closePhrase = () => {
    closeWord();
    const sounds = words.flat(), vowels = sounds.filter(s => s.isVowel), stressed = vowels.filter(s => s.isStressed);
    const first = vowels.indexOf(stressed[0]), closing = sounds.findLast(s => s.phraseKind);
    // Українську виміряно з останнім наголосом у центрі. В інших мовах слово вибирає планувальник.
    // Слово, яке позначив автор, — центр у будь-якій мові.
    const centre = vowels.findLast(s => s.marked) ?? (lang === 'uk' ? null : vowels.findLast(s => s.isFocus)), nucleus = vowels.indexOf(centre ?? stressed.at(-1));
    const kind = lang === 'uk' ? closing?.phraseKind : tuneKind(closing);
    let n = 0;
    for (const w of words) {
      const own = w.filter(s => s.isVowel), stress = own.findIndex(s => s.isStressed);
      w.forEach((s, i) => {
        const v = s.isVowel ? own.indexOf(s) : -1, coming = own.length - w.slice(i).filter(x => x.isVowel).length;
        const p = { kind, count: vowels.length, syllable: n, left: vowels.length - 1 - n, first, nucleus, inWord: own.length, initial: i === 0, final: i === w.length - 1,
          // Склади від наголосу. Приголосний належить голосному після нього.
          rel: stress < 0 ? null : (s.isVowel ? v : Math.min(coming, own.length - 1)) - stress };
        if (s.isVowel) { p.role = roleOf(p); n++; }
        places.set(s, p);
      });
    }
    words = [];
  };
  for (const s of segs) { if (isRest(s)) closePhrase(); else if (s.type !== 'ph') closeWord(); else word.push(s); }
  closePhrase();
  return places;
}

const kinds = { comma: 'comma', question: 'question', surprised_question: 'question', excl: 'exclaim', excl_strong: 'exclaim' };
const tuneKind = s => s?.settles && kinds[s.phraseKind] === 'question' ? 'asking' : kinds[s?.phraseKind] ?? 'statement';

function roleOf({ syllable: i, first, nucleus, count, rel }) {
  const last = i === count - 1 ? 'Last' : '';
  if (nucleus < 0) return 'loose';
  if (i === nucleus) return 'nucleus' + last;
  if (i > nucleus) return 'after' + last;
  return i === first ? 'first' : rel === 0 ? 'accent' : i < first ? 'start' : 'valley';
}

// Півтони довкола середини голосу на початку, в центрі й у кінці голосного.
const open = { start: [2.3, 1.9, 1.5], first: [2.6, 4.2, 4], accent: [1.4, 2, 1.7], valley: [1.9, 1.4, 0.9] };
const live = {
  comma: { ...open, nucleus: [2.8, 3.4, 1.8], nucleusLast: [1.2, 3.4, 1.8], after: [0, -0.8, -1], afterLast: [-0.5, -1.2, -1.2] },
  question: { ...open, accent: [2.1, 2.5, 2.1] },
  statement: { start: [1.8, 1.7, 1], first: [2.4, 3.6, 3.3], accent: [0.9, 1.2, 0.9], valley: [0, -0.2, -0.6],
    nucleus: [-0.7, -2, -3.2], nucleusLast: [-1.2, -2.7, -5.2], after: [-3.8, -5, -5.8], afterLast: [-5, -6.2, -7.3] },
};
// Де планувальник у середньому ставить центр тих самих складів. Що понад це — його власний задум.
const planned = {
  comma: { start: -0.5, first: 3.3, accent: 2.5, valley: 1.6, nucleus: 2.9, nucleusLast: 2.6, after: 3.3, afterLast: 3.3 },
  question: { start: 0.2, first: 2.5, accent: 0.3, valley: -0.4 },
  statement: { start: -0.4, first: 3.9, accent: 0.4, valley: -0.3, nucleus: -0.5, nucleusLast: 0, after: -8.5, afterLast: -9.3 },
};

const tunes = { uk: { live, planned }, ...melodies };

/** Мелодія одного голосного: [центр, крок від початку, крок до кінця] або нічого, де планувальник знає краще. */
export function tuneOf(place, goal, own, lang = 'uk') {
  const { live, planned } = tunes[lang] ?? tunes.uk, kind = place.kind === 'surprised_question' ? 'question' : place.kind in live ? place.kind : 'statement', shape = live[kind][place.role];
  if (!shape) return null;
  const [a, mid, b] = shape, span = Math.max(1, place.nucleus - place.first);
  // Між першим наголосом і останнім голос потроху осідає.
  const sink = place.role === 'accent' || place.role === 'valley' ? (carriage[lang]?.sink ?? 1.6) * (0.5 - (place.syllable - place.first) / span) : 0;
  const will = Math.max(-3, Math.min(3, own * (goal - (planned[kind]?.[place.role] ?? goal))));
  return [1.15 * (mid + sink) + will, a - mid, b - mid];
}

const CLASS = { а: 'а', е: 'е', и: 'и', о: 'о', у: 'у', і: 'і' };
/** Від чого залежить довжина звука. */
// Дзвінкі змички й шиплячі, після яких англійський голосний довший.
const VOICED = new Set(['b', 'd', 'g', 'v', 'dh', 'z', 'zh', 'jh']);

function traits(s, place, before, after) {
  const f = { any: 1 }, beside = x => isRest(x) ? 'rest' : x.isVowel ? 'vowel' : x.c, key = s.spoken ?? s.key;
  const end = Math.min(3, place.left), word = Math.min(4, place.inWord);
  // Довжина від планувальника теж важить: він знає про темп, виділення й сам звук.
  f[s.isVowel ? 'v planned' : 'c planned'] = Math.log((s.t1 - s.t0) / 0.08);
  if (s.isVowel) {
    f['v'] = 1; f['v' + (CLASS[key] ?? key)] = 1;
    if (s.w?.isFunc && !s.isStressed) f['v weak word'] = 1;
    if (VOICED.has(after?.spoken)) f['v before voiced'] = 1;
    f['v rel ' + (place.rel === null ? 'none' : Math.max(-2, Math.min(2, place.rel)))] = 1;
    f[`v end ${end}${place.rel === 0 ? ' stressed' : ''}`] = 1; f['v word ' + word] = 1;
    f['v after ' + beside(before)] = 1; f['v before ' + beside(after)] = 1;
    if (place.final) f['v final'] = 1;
    if (place.syllable === 0) f['v opening'] = 1;
  } else {
    f['c' + s.c] = 1; f['c' + key] = 1; f[s.c + ' after ' + (beside(before) === 'vowel' ? 'vowel' : beside(before) === 'rest' ? 'rest' : 'sound')] = 1;
    f[s.c + ' before ' + (beside(after) === 'vowel' ? 'vowel' : beside(after) === 'rest' ? 'rest' : 'sound')] = 1;
    if (place.initial) f['c initial'] = 1;
    if (place.final) f['c final'] = 1;
    if (place.rel === 0) f['c stressed'] = 1;
    f['c end ' + Math.max(0, end)] = 1;
  }
  return f;
}

const solid = s => s.t1 > s.t0 && s.type === 'ph';
/** Без таблиці для мови лишаються довжини планувальника. Додається лише сповільнення перед паузою:
 * останній склад і те, що його закриває. */
const settling = (s, place) => place.left > 0 ? 1 : s.isVowel ? (place.rel === 0 ? 1.08 : 1.28) : place.left < 0 ? 1.2 : 1;

/** Природні довжини в секундах для всіх звуків фрази, незалежно від темпу мовця. */
export function lengths(segs, lang = 'uk', weights = paces[lang]) {
  const places = describe(segs, lang), sounds = segs.filter(s => solid(s) || isRest(s));
  return new Map(sounds.flatMap((s, i) => {
    if (!places.has(s)) return [];
    if (!weights) return [[s, (s.t1 - s.t0) * settling(s, places.get(s))]];
    let sum = 0;
    for (const [k, v] of Object.entries(traits(s, places.get(s), sounds[i - 1], sounds[i + 1]))) sum += v * (weights[k] ?? 0);
    return [[s, Math.exp(sum)]];
  }));
}
