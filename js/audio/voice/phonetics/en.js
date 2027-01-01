// @ англійська фонетика: текст → звуки
import { PHONEMES } from './ukSounds.js';
import { dictionarySounds } from './enWords.js';
import { EN_INTERJECTIONS } from './enCalls.js';
import { drawnLength, drawnFactor, focusStarts, isStressMark } from './uk.js';
const EN_VOWELS = 'aeiouy';
const EN_DIGIT_WORDS = ['zero', 'one', 'two', 'three', 'four', 'five', 'six', 'seven', 'eight', 'nine'];

const EN_FUNC_WORDS = new Set([
  'the', 'a', 'an', 'and', 'or', 'but', 'in', 'on', 'at', 'to', 'for', 'of', 'from', 'with',
  'by', 'as', 'is', 'am', 'are', 'was', 'were', 'be', 'been', 'have', 'has', 'had',
  'do', 'does', 'did', 'will', 'would', 'can', 'could', 'should', 'shall', 'may', 'might', 'must',
  'i', 'you', 'he', 'she', 'it', 'we', 'they', 'me', 'him', 'her', 'us', 'them',
  'my', 'your', 'his', 'its', 'our', 'their', 'this', 'that', 'than', 'then', 'so', 'if', 'into', 'upon',
  "i'm", "i'll", "i've", "i'd", "you're", "you'll", "you've", "you'd",
  "he's", "she's", "it's", "he'd", "she'd", "we're", "we'll", "we've", "we'd",
  "they're", "they'll", "they've", "they'd"
]);

export const EN_WH_WORDS = new Set([
  'what', 'where', 'when', 'why', 'who', 'whom', 'whose', 'which', 'how'
]);

export const EN_MIN_DURATION = {
  // Монофтонги й дифтонги
  'iy': 0.056, 'ih': 0.042, 'eh': 0.048, 'ae': 0.056, 'aa': 0.056, 'ao': 0.056,
  'ah': 0.046, 'uh': 0.044, 'uw': 0.056, 'er': 0.062, 'axr': 0.044, 'ax': 0.036,
  'ey': 0.064, 'ay': 0.068, 'oy': 0.068, 'aw': 0.068, 'ow': 0.064,
  // Сонорні й напівголосні
  'm': 0.042, 'n': 0.040, 'ng': 0.046, 'l': 0.040, 'dl': 0.046, 'r': 0.042, 'w': 0.036, 'y': 0.034,
  // Щілинні
  'f': 0.050, 'v': 0.038, 'th': 0.048, 'dh': 0.036, 's': 0.054, 'z': 0.046, 'sh': 0.060, 'zh': 0.052, 'hh': 0.038,
  // Проривні й африкати
  'p': 0.044, 'b': 0.038, 't': 0.044, 'd': 0.038, 'dx': 0.024, 'k': 0.048, 'g': 0.042, 'ch': 0.062, 'jh': 0.056
};

// Акустика фонем американської англійської (GenAm) і форми тракту на 24 ділянки
const EN_PHONEMES = {
  // Голосні (монофтонги)
  'iy': { ...PHONEMES['і'], f1: 285, f2: 2290, f3: 3020, f4: 3740, dur: 0.122 },
  'ih': { ...PHONEMES['и'], f1: 410, f2: 1900, f3: 2620, f4: 3520, dur: 0.088, jaw: 0.42, tongueX: 0.74, tongueY: 0.74 },
  'eh': { ...PHONEMES['е'], f1: 565, f2: 1790, f3: 2560, f4: 3500, dur: 0.098 },
  'ae': {
    ...PHONEMES['а'],
    f1: 695, f2: 1720, f3: 2520, f4: 3480, dur: 0.120, cIdx: 12,
    // Вузьке горло, що рівно відкривається до розтягнутих губ. Горб посередині стягнув би його до голосного з «but».
    areas: [0.38, 0.40, 0.84, 1.33, 1.56, 1.88, 2.02, 2.27, 2.43, 2.48, 2.69, 2.80, 2.76, 2.80, 2.88, 3.01, 3.10, 3.29, 3.49, 3.90, 4.51, 5.64, 8.09, 8.93],
    jaw: 0.80, tongueX: 0.64, tongueY: 0.24, tongueTip: 0.14, lips: 0.46
  },
  'aa': { ...PHONEMES['а'], f1: 730, f2: 1120, f3: 2500, f4: 3440, dur: 0.118, jaw: 0.85, tongueX: 0.28, tongueY: 0.14, lips: 0.42 },
  'ao': { ...PHONEMES['о'], f1: 550, f2: 880, f3: 2440, f4: 3380, dur: 0.122, jaw: 0.62, tongueX: 0.20, tongueY: 0.36, lips: -0.45 },
  'ah': { ...PHONEMES['а'], f1: 585, f2: 1250, f3: 2480, f4: 3420, dur: 0.098, jaw: 0.68, tongueX: 0.38, tongueY: 0.26, lips: 0.22 },
  'uh': { ...PHONEMES['у'], f1: 430, f2: 1150, f3: 2360, f4: 3340, dur: 0.088, jaw: 0.44, tongueX: 0.28, tongueY: 0.66, lips: -0.48 },
  // Американське [u] стоїть значно далі вперед, ніж слов'янське у.
  'uw': { ...PHONEMES['у'], f1: 330, f2: 1450, f3: 2380, f4: 3350, dur: 0.122,
    areas: [1.47, 1.21, 1.30, 1.43, 1.73, 2.17, 2.62, 2.63, 3.48, 4.89, 7.43, 8.00, 6.66, 5.49, 4.86, 4.21, 3.36, 2.60, 1.93, 1.65, 1.47, 1.44, 0.82, 0.50],
    jaw: 0.30, tongueX: 0.24, tongueY: 0.82, lips: -0.82 },
  // Голосні з призвуком r (прикмета американської вимови — низька F3)
  'er': {
    ...PHONEMES['е'],
    f1: 470, f2: 1350, f3: 1580, f4: 3320, dur: 0.132, cIdx: 14,
    areas: [1.45, 1.30, 1.18, 1.15, 1.25, 1.48, 1.80, 2.15, 2.40, 2.50, 2.35, 1.95, 1.35, 0.82, 0.62, 0.72, 1.10, 1.55, 1.85, 2.00, 1.95, 1.75, 1.50, 1.25],
    jaw: 0.44, tongueX: 0.48, tongueY: 0.56, tongueTip: 0.62, lips: -0.35
  },
  'axr': {
    ...PHONEMES['а'],
    f1: 485, f2: 1380, f3: 1650, f4: 3340, dur: 0.086, cIdx: 14,
    areas: [1.48, 1.35, 1.25, 1.22, 1.32, 1.55, 1.85, 2.18, 2.42, 2.48, 2.32, 1.98, 1.45, 0.96, 0.78, 0.88, 1.20, 1.58, 1.85, 1.98, 1.92, 1.74, 1.52, 1.30],
    jaw: 0.44, tongueX: 0.48, tongueY: 0.52, tongueTip: 0.54, lips: -0.22
  },
  'ax': { ...PHONEMES['а'], f1: 495, f2: 1460, f3: 2480, f4: 3420, dur: 0.064, jaw: 0.46, tongueX: 0.50, tongueY: 0.46 },

  // Дифтонги (основи; F1/F2/F3 у русі веде планувальник)
  'ey': { ...PHONEMES['е'], f1: 480, f2: 1960, f3: 2640, f4: 3560, dur: 0.132 },
  'ay': { ...PHONEMES['а'], f1: 715, f2: 1320, f3: 2520, f4: 3480, dur: 0.140 },
  'oy': { ...PHONEMES['о'], f1: 520, f2: 920, f3: 2460, f4: 3420, dur: 0.138 },
  'aw': { ...PHONEMES['а'], f1: 705, f2: 1290, f3: 2480, f4: 3420, dur: 0.138 },
  'ow': { ...PHONEMES['о'], f1: 495, f2: 960, f3: 2420, f4: 3360, dur: 0.132 },

  // Сонорні й напівголосні
  'm': PHONEMES['м'],
  'n': { ...PHONEMES['н'], f2: 1620, f3: 2520, dur: 0.076 },
  // Задньоязикове носове [ŋ]
  'ng': {
    ...PHONEMES['н'],
    f1: 255, f2: 1850, f3: 2560, f4: 3420, av: 0.13, nz: 1950, velum: 0.95, dur: 0.084, cIdx: 9,
    tongueX: 0.25, tongueY: 0.85, tongueTip: 0.12
  },
  // Американське [l] доволі темне навіть перед голосним (четверо дикторів ARCTIC: F2 близько 940 Гц у чоловічому голосі), а після нього ще темніше.
  'l': { ...PHONEMES['л'], f1: 370, f2: 980, f3: 2700, f4: 3460, av: 0.34, dur: 0.072 },
  'dl': {
    ...PHONEMES['л'],
    f1: 400, f2: 880, f3: 2650, f4: 3450, av: 0.33, dur: 0.082,
    tongueX: 0.28, tongueY: 0.64, tongueTip: 0.78
  },
  // Американське [ɹ], горбом або загином язика (БЕЗ дрижання, глибока F3)
  'r': {
    ...PHONEMES['л'],
    c: 'L', f1: 375, f2: 1240, f3: 1490, f4: 3280, av: 0.38, trill: 0, dur: 0.076, cIdx: 14,
    areas: [1.50, 1.38, 1.28, 1.25, 1.35, 1.58, 1.92, 2.25, 2.45, 2.40, 2.15, 1.65, 1.05, 0.56, 0.42, 0.58, 0.98, 1.45, 1.78, 1.90, 1.82, 1.60, 1.35, 1.10],
    jaw: 0.32, tongueX: 0.46, tongueY: 0.62, tongueTip: 0.72, lips: -0.38
  },
  // Губно-задньоязикове [w]
  'w': {
    ...PHONEMES['у'],
    c: 'L', f1: 300, f2: 630, f3: 2240, f4: 3280, av: 0.36, dur: 0.068, cIdx: 23,
    jaw: 0.24, tongueX: 0.16, tongueY: 0.84, tongueTip: 0.06, lips: -0.92
  },
  'y': { ...PHONEMES['й'], av: 0.31, dur: 0.062 },

  // Щілинні
  'f': { ...PHONEMES['ф'], af: 0.31, nq: 0.85 },
  'v': {
    ...PHONEMES['в'],
    f1: 305, f2: 1080, f3: 2340, f4: 3260, av: 0.29, af: 0.16, nf: 3800, nq: 0.90, dur: 0.074, lips: -0.74
  },
  // Міжзубні [θ] і [ð]: слабкий широкосмуговий шум, у [ð] ще й голос.
  'th': {
    ...PHONEMES['ф'],
    f1: 330, f2: 1480, f3: 2520, f4: 3480, av: 0, af: 0.24, nf: 5200, nq: 0.50, dur: 0.088, cIdx: 21,
    tongueX: 0.78, tongueY: 0.58, tongueTip: 0.95, lips: 0.04
  },
  'dh': {
    ...PHONEMES['ф'],
    f1: 315, f2: 1480, f3: 2520, f4: 3480, av: 0.30, af: 0.11, nf: 4800, nq: 0.48, dur: 0.068, cIdx: 21,
    tongueX: 0.78, tongueY: 0.58, tongueTip: 0.95, lips: 0.04
  },
  's': { ...PHONEMES['с'], nf: 6600, nq: 2.1, af: 0.48, dur: 0.094 },
  'z': { ...PHONEMES['з'], nf: 5800, nq: 1.9, av: 0.34, af: 0.32, dur: 0.080 },
  'sh': { ...PHONEMES['ш'], nf: 2850, nq: 1.45, f2: 1780, f3: 2550, af: 0.54, dur: 0.104 },
  'zh': { ...PHONEMES['ж'], nf: 2650, nq: 1.35, f2: 1760, f3: 2520, av: 0.36, af: 0.38, dur: 0.092 },
  // Гортанний подих [h] (НЕ задньоязикове [x])
  'hh': {
    ...PHONEMES['х'],
    f1: 500, f2: 1500, f3: 2500, f4: 3450, av: 0, af: 0.09, ah: 0.44, nf: 1650, nq: 0.55, dur: 0.066, cIdx: 1,
    jaw: 0.45, tongueX: 0.50, tongueY: 0.45, tongueTip: 0.15
  },

  // Проривні й африкати
  'p': { ...PHONEMES['п'], ah: 0.30, dur: 0.082 },
  'b': { ...PHONEMES['б'], vb: 0.11, af: 0.16, dur: 0.072 },
  't': { ...PHONEMES['т'], f2: 1750, ah: 0.32, nf: 3900, dur: 0.080 },
  'd': { ...PHONEMES['д'], f2: 1720, nf: 3500, vb: 0.11, af: 0.20, dur: 0.072 },
  // Американський одноударний [ɾ] між голосними (water, better, city)
  'dx': {
    ...PHONEMES['д'],
    c: 'P', f1: 350, f2: 1660, f3: 2480, f4: 3440, av: 0.28, vb: 0.30, af: 0.08, ah: 0, nf: 2800, nq: 0.9, dur: 0.032,
    tongueTip: 0.85
  },
  'k': { ...PHONEMES['к'], ah: 0.30, dur: 0.084 },
  'g': { ...PHONEMES['ґ'], vb: 0.11, af: 0.18, dur: 0.074 },
  'ch': { ...PHONEMES['ч'], f2: 1850, f3: 2560, nf: 3200, nq: 1.45, af: 0.54, dur: 0.104 },
  'jh': { ...PHONEMES['дж'], f2: 1820, f3: 2540, nf: 2950, nq: 1.40, vb: 0.34, af: 0.42, dur: 0.098 }
};

const EN_VOWEL_SET = new Set([
  'iy', 'ih', 'eh', 'ae', 'aa', 'ao', 'ah', 'uh', 'uw', 'er', 'axr', 'ax', 'ey', 'ay', 'oy', 'aw', 'ow'
]);

const EN_VOICELESS_OBS = new Set(['p', 't', 'k', 'f', 'th', 's', 'sh', 'ch']);
const EN_VOICED_OBS = new Set(['b', 'd', 'g', 'v', 'dh', 'z', 'zh', 'jh']);
const EN_SIBILANTS = new Set(['s', 'z', 'sh', 'zh', 'ch', 'jh']);

// Фонеми через пробіл; перед наголошеним голосним стоїть «*»

// Вибух, якого нема: рот лишається закритим, повітря виходить носом (сила, згасання, затримка голосу). І наскільки довше n, яке саме тримає склад
const NASAL_RELEASE = [0, 0.004, 0.012], SYLLABIC_N = 1.9;

const EN_LEXICON = {
  // Службові слова й займенники
  'the': 'dh ax', 'a': 'ax', 'an': 'ax n', 'and': 'ax n d', 'or': 'ao r', 'but': 'b ah t',
  'in': 'ih n', 'on': 'aa n', 'at': 'ae t', 'to': 't ax', 'for': 'f axr', 'of': 'ax v',
  'from': 'f r ah m', 'with': 'w ih dh', 'by': 'b ay', 'as': 'ae z', 'into': 'ih n t uw',
  'is': 'ih z', 'am': 'ae m', 'are': 'aa r', 'was': 'w ah z', 'were': 'w er',
  'be': 'b iy', 'been': 'b ih n', 'being': 'b *iy ih ng',
  'have': 'hh ae v', 'has': 'hh ae z', 'had': 'hh ae d', 'do': 'd uw', 'does': 'd ah z', 'did': 'd ih d',
  'will': 'w ih l', 'would': 'w uh d', 'can': 'k ae n', 'could': 'k uh d', 'should': 'sh uh d',
  'may': 'm ey', 'might': 'm ay t', 'must': 'm ah s t', 'shall': 'sh ae l',
  'i': 'ay', 'you': 'y uw', 'he': 'hh iy', 'she': 'sh iy', 'it': 'ih t', 'we': 'w iy', 'they': 'dh ey',
  'me': 'm iy', 'him': 'hh ih m', 'her': 'hh er', 'us': 'ah s', 'them': 'dh eh m',
  'my': 'm ay', 'your': 'y uh r', 'his': 'hh ih z', 'its': 'ih t s', 'our': 'aw axr', 'their': 'dh eh r',
  'this': 'dh ih s', 'that': 'dh ae t', 'these': 'dh iy z', 'those': 'dh ow z',
  'not': 'n aa t', 'no': 'n ow', 'yes': 'y eh s', 'yeah': 'y ae', 'so': 's ow',
  'if': 'ih f', 'than': 'dh ae n', 'then': 'dh eh n', 'up': 'ah p', 'out': 'aw t',

  // Питальні слова
  'what': 'w *ah t', 'where': 'w *eh r', 'when': 'w *eh n', 'why': 'w *ay',
  'who': 'hh *uw', 'whom': 'hh *uw m', 'whose': 'hh *uw z', 'which': 'w *ih ch', 'how': 'hh *aw',

  // Скорочення
  "i'm": 'ay m', "i'll": 'ay l', "i've": 'ay v', "i'd": 'ay d',
  "you're": 'y uh r', "you'll": 'y uw l', "you've": 'y uw v', "you'd": 'y uw d',
  "he's": 'hh iy z', "she's": 'sh iy z', "it's": 'ih t s',
  "we're": 'w ih r', "we'll": 'w iy l', "we've": 'w iy v',
  "they're": 'dh eh r', "they'll": 'dh ey l', "they've": 'dh ey v',
  "that's": 'dh *ae t s', "there's": 'dh *eh r z', "here's": 'hh *ih r z', "what's": 'w *ah t s', "who's": 'hh *uw z',
  "don't": 'd *ow n t', "doesn't": 'd *ah z ax n t', "didn't": 'd *ih d ax n t',
  "can't": 'k *ae n t', "won't": 'w *ow n t', "wouldn't": 'w *uh d ax n t', "couldn't": 'k *uh d ax n t',
  "shouldn't": 'sh *uh d ax n t', "isn't": 'ih z ax n t', "aren't": 'aa r n t', "wasn't": 'w *ah z ax n t',
  "let's": 'l *eh t s',

  // Числа
  'zero': 'z *ih r ow', 'one': 'w *ah n', 'two': 't *uw', 'three': 'th r *iy', 'four': 'f *ao r',
  'five': 'f *ay v', 'six': 's *ih k s', 'seven': 's *eh v ax n', 'eight': '*ey t', 'nine': 'n *ay n',
  'ten': 't *eh n', 'hundred': 'hh *ah n d r ax d', 'thousand': 'th *aw z ax n d', 'million': 'm *ih l y ax n',

  // Вітання й повсякденні слова
  'hello': 'hh ax l *ow', 'hi': 'hh *ay', 'hey': 'hh *ey', 'bye': 'b *ay', 'goodbye': 'g uh d b *ay',
  'please': 'p l *iy z', 'thank': 'th *ae ng k', 'thanks': 'th *ae ng k s', 'sorry': 's *aa r iy',
  'welcome': 'w *eh l k ax m', 'excuse': 'ih k s k y *uw z',
  'good': 'g *uh d', 'great': 'g r *ey t', 'nice': 'n *ay s', 'fine': 'f *ay n', 'okay': '*ow k *ey', 'ok': '*ow k *ey',
  'bad': 'b *ae d', 'well': 'w *eh l', 'better': 'b *eh t axr', 'best': 'b *eh s t',
  'morning': 'm *ao r n ih ng', 'afternoon': 'ae f t axr n *uw n', 'evening': '*iy v n ih ng', 'night': 'n *ay t',
  'today': 't ax d *ey', 'tomorrow': 't ax m *aa r ow', 'yesterday': 'y *eh s t axr d ey',
  'day': 'd *ey', 'week': 'w *iy k', 'month': 'm *ah n th', 'time': 't *ay m',
  'now': 'n *aw', 'always': '*ao l w ey z', 'never': 'n *eh v axr', 'sometimes': 's *ah m t ay m z',
  'here': 'hh *ih r', 'there': 'dh *eh r', 'everywhere': '*eh v r iy w eh r', 'around': 'ax r *aw n d',
  'about': 'ax b *aw t', 'above': 'ax b *ah v', 'under': '*ah n d axr', 'over': '*ow v axr',
  'very': 'v *eh r iy', 'really': 'r *iy l iy', 'actually': '*ae k ch uw ax l iy', 'probably': 'p r *aa b ax b l iy',
  'just': 'dʒ *ah s t'.replace('dʒ', 'jh'), 'only': '*ow n l iy', 'also': '*ao l s ow', 'still': 's t *ih l',

  // Мовлення, звук, техніка, показ акценту
  'world': 'w *er l d', 'word': 'w *er d', 'work': 'w *er k', 'using': 'y *uw z ih ng',
  'pure': 'p y *uh r', 'web': 'w *eh b', 'audio': '*ao d iy ow', 'api': '*ey p iy *ay',
  'speaking': 's p *iy k ih ng', 'speak': 's p *iy k', 'speech': 's p *iy ch', 'voice': 'v *oy s',
  'sound': 's *aw n d', 'sounds': 's *aw n d z', 'accent': '*ae k s eh n t', 'american': 'ax m *eh r ih k ax n',
  'english': '*ih ng g l ih sh', 'language': 'l *ae ng g w ih jh', 'natural': 'n *ae ch axr ax l',
  'clear': 'k l *ih r', 'clearly': 'k l *ih r l iy', 'system': 's *ih s t ax m', 'model': 'm *aa d ax l',
  'vocal': 'v *ow k ax l', 'tract': 't r *ae k t', 'wave': 'w *ey v', 'frequency': 'f r *iy k w ax n s iy',
  'formant': 'f *ao r m ax n t', 'engine': '*eh n jh ih n', 'studio': 's t *uw d iy ow',
  'digital': 'd *ih jh ih t ax l', 'computer': 'k ax m p y *uw t axr', 'music': 'm y *uw z ih k',
  'song': 's *ao ng', 'sing': 's *ih ng', 'singing': 's *ih ng ih ng', 'test': 't *eh s t',
  'phrase': 'f r *ey z', 'sentence': 's *eh n t ax n s', 'meaning': 'm *iy n ih ng',

  // Звичні американські [ɾ], голосні, приголосні, неправильні слова
  'all': '*ao l', 'done': 'd *ah n',
  'water': 'w *ao t axr', 'city': 's *ih t iy', 'little': 'l *ih t ax l', 'bottle': 'b *aa t ax l',
  'butter': 'b *ah t axr', 'letter': 'l *eh t axr', 'matter': 'm *ae t axr', 'pretty': 'p r *ih t iy',
  'ready': 'r *eh d iy', 'party': 'p *aa r t iy', 'dirty': 'd *er t iy', 'forty': 'f *ao r t iy',
  'mother': 'm *ah dh axr', 'father': 'f *aa dh axr', 'brother': 'b r *ah dh axr', 'sister': 's *ih s t axr',
  'family': 'f *ae m ax l iy', 'friend': 'f r *eh n d', 'people': 'p *iy p ax l', 'person': 'p *er s ax n',
  'man': 'm *ae n', 'men': 'm *eh n', 'woman': 'w *uh m ax n', 'women': 'w *ih m ih n', 'child': 'ch *ay l d',
  'children': 'ch *ih l d r ax n', 'name': 'n *ey m', 'home': 'hh *ow m', 'house': 'hh *aw s',
  'room': 'r *uw m', 'door': 'd *ao r', 'window': 'w *ih n d ow', 'table': 't *ey b ax l', 'chair': 'ch *eh r',
  'book': 'b *uh k', 'look': 'l *uh k', 'cool': 'k *uw l', 'school': 's k *uw l', 'food': 'f *uw d',
  'coffee': 'k *ao f iy', 'tea': 't *iy', 'apple': '*ae p ax l', 'bread': 'b r *eh d',
  'love': 'l *ah v', 'like': 'l *ay k', 'want': 'w *aa n t', 'need': 'n *iy d', 'know': 'n *ow',
  'think': 'th *ih ng k', 'thought': 'th *ao t', 'feel': 'f *iy l', 'see': 's *iy', 'hear': 'hh *ih r',
  'heard': 'hh *er d', 'listen': 'l *ih s ax n', 'watch': 'w *aa ch', 'make': 'm *ey k', 'made': 'm *ey d',
  'take': 't *ey k', 'give': 'g *ih v', 'get': 'g *eh t', 'got': 'g *aa t', 'go': 'g *ow', 'going': 'g *ow ih ng',
  'come': 'k *ah m', 'came': 'k *ey m', 'say': 's *ey', 'said': 's *eh d', 'tell': 't *eh l', 'told': 't *ow l d',
  'ask': '*ae s k', 'answer': '*ae n s axr', 'question': 'k w *eh s ch ax n', 'talk': 't *ao k', 'walk': 'w *ao k',
  'read': 'r *iy d', 'write': 'r *ay t', 'wrote': 'r *ow t', 'written': 'r *ih t ax n', 'learn': 'l *er n',
  'play': 'p l *ey', 'run': 'r *ah n', 'move': 'm *uw v', 'live': 'l *ih v', 'life': 'l *ay f',
  'start': 's t *aa r t', 'stop': 's t *aa p', 'open': '*ow p ax n', 'close': 'k l *ow z',
  'right': 'r *ay t', 'left': 'l *eh f t', 'wrong': 'r *ao ng', 'true': 't r *uw', 'real': 'r *iy l',
  'new': 'n *uw', 'old': '*ow l d', 'young': 'y *ah ng', 'big': 'b *ih g', 'small': 's m *ao l',
  'long': 'l *ao ng', 'short': 'sh *ao r t', 'high': 'hh *ay', 'low': 'l *ow', 'fast': 'f *ae s t',
  'slow': 's l *ow', 'hard': 'hh *aa r d', 'easy': '*iy z iy', 'happy': 'hh *ae p iy', 'bright': 'b r *ay t',
  'light': 'l *ay t', 'dark': 'd *aa r k', 'warm': 'w *ao r m', 'cold': 'k *ow l d', 'hot': 'hh *aa t',
  'sun': 's *ah n', 'moon': 'm *uw n', 'star': 's t *aa r', 'sky': 's k *ay', 'cloud': 'k l *aw d',
  'rain': 'r *ey n', 'wind': 'w *ih n d', 'snow': 's n *ow', 'tree': 't r *iy', 'forest': 'f *ao r ax s t',
  'river': 'r *ih v axr', 'ocean': '*ow sh ax n', 'earth': '*er th', 'fire': 'f *ay axr', 'air': '*eh r',
  'bird': 'b *er d', 'dog': 'd *ao g', 'cat': 'k *ae t', 'fish': 'f *ih sh',
  'color': 'k *ah l axr', 'red': 'r *eh d', 'blue': 'b l *uw', 'green': 'g r *iy n', 'white': 'w *ay t', 'black': 'b l *ae k',
  'hand': 'hh *ae n d', 'head': 'hh *eh d', 'eye': '*ay', 'eyes': '*ay z', 'heart': 'hh *aa r t',
  'through': 'th r *uw', 'though': 'dh *ow', 'although': 'ao l dh *ow', 'enough': 'ih n *ah f',
  'tough': 't *ah f', 'laugh': 'l *ae f', 'cough': 'k *ao f', 'often': '*ao f ax n', 'island': '*ay l ax n d',
  'hour': '*aw axr', 'honest': '*aa n ax s t', 'castle': 'k *ae s ax l', 'busy': 'b *ih z iy',
  'build': 'b *ih l d', 'sure': 'sh *uh r', 'future': 'f y *uw ch axr', 'picture': 'p *ih k ch axr',
  'nature': 'n *ey ch axr', 'measure': 'm *eh zh axr', 'vision': 'v *ih zh ax n', 'usual': 'y *uw zh uw ax l',
  'machine': 'm ax sh *iy n', 'special': 's p *eh sh ax l', 'phone': 'f *ow n', 'photo': 'f *ow t ow',
  'something': 's *ah m th ih ng', 'nothing': 'n *ah th ih ng', 'everything': '*eh v r iy th ih ng',
  'thing': 'th *ih ng', 'shine': 'sh *ay n', 'brown': 'b r *aw n', 'cow': 'k *aw',
  'down': 'd *aw n', 'town': 't *aw n', 'flow': 'f l *ow', 'stone': 's t *ow n',
  'butterfly': 'b *ah dx axr f l ay', 'strawberry': 's t r *ao b eh r iy',
  'developer': 'd ih v *eh l ax p axr', 'communication': 'k ax m y uw n ih k *ey sh ax n',
  'someone': 's *ah m w ah n', 'everyone': '*eh v r iy w ah n', 'somebody': 's *ah m b aa d iy',
  'because': 'b iy k *ao z', 'without': 'w ih dh *aw t', 'another': 'ax n *ah dh axr',
  'together': 't ax g *eh dh axr', 'already': 'ao l r *eh d iy', 'however': 'hh aw *eh v axr',
  'different': 'd *ih f axr ax n t', 'important': 'ih m p *ao r t ax n t', 'example': 'ih g z *ae m p ax l',
  'worldwide': 'w *er l d w ay d', 'california': 'k ae l ax f *ao r n y ax', 'newyork': 'n uw y *ao r k',
  'pickaxe': 'p *ih k ae k s', 'regrow': 'r iy g r *ow', 'herringbone': 'hh *eh r ih ng b ow n',
  // Імена
  'oksana': 'aa k s *aa n ax', 'taras': 't aa r *aa s', 'halia': 'hh *aa l y ax', 'bohdan': 'b ao hh d *aa n',
  'lida': 'l *iy d ax', 'ostap': 'ao s t *aa p', 'yaryna': 'y ax r *ih n ax', 'stepan': 's t eh p *aa n',
  'marta': 'm *aa r t ax', 'ihor': '*iy hh ao r', 'sofia': 's ax f *iy ax', 'marko': 'm *aa r k ow',
  'olena': 'ow l *eh n ax', 'danylo': 'd ax n *ih l ow', 'vira': 'v *iy r ax', 'nazar': 'n ax z *aa r',
  'iryna': 'ih r *ih n ax', 'maksym': 'm ax k s *ih m', 'zlata': 'z l *aa t ax', 'lev': 'l *eh v',
  'kateryna': 'k ae t eh r *ih n ax', 'pavlo': 'p ax v l *ow', 'solomiya': 's aa l ow m *iy y ax',
  'roman': 'r ow m *aa n', 'lesya': 'l *eh s y ax', 'viktor': 'v *ih k t axr', 'nadiya': 'n ax d *iy y ax',
  'andriy': 'aa n d r *iy', 'daryna': 'd ax r *ih n ax',
  "o'clock": 'ax k l *aa k',
  // Слова з двома вимовами: та, що потрібна в мовленні
  'use': 'y *uw z', 'used': 'y *uw z d', 'year': 'y *ih r', 'says': 's *eh z', 'closer': 'k l *ow s axr', 'closest': 'k l *ow s ax s t',
  'content': 'k *aa n t eh n t', 'excuses': 'ih k s k y *uw s ih z',
  // Слова про спів і хор
  'twinkle': 't w *ih ng k ax l', 'wonder': 'w *ah n d axr', 'silver': 's *ih l v axr',
  'golden': 'g *ow l d ax n', 'gentle': 'jh *eh n t ax l', 'gently': 'jh *eh n t l iy',
  'horizon': 'hh axr *ay z ax n', 'forever': 'f axr *eh v axr', 'harmony': 'hh *aa r m ax n iy',
  'melody': 'm *eh l ax d iy', 'whisper': 'w *ih s p axr', 'quiet': 'k w *ay ax t',
  'beneath': 'b ih n *iy th', 'below': 'b ih l *ow', 'behind': 'b ih hh *ay n d', 'away': 'ax w *ey', 'anew': 'ax n *uw',
  'tonight': 't ax n *ay t', 'climb': 'k l *ay m', 'drift': 'd r *ih f t', 'fill': 'f *ih l',
  'bring': 'b r *ih ng', 'loud': 'l *aw d', 'sweet': 's w *iy t', 'stream': 's t r *iy m',
  'dream': 'd r *iy m', 'sleep': 's l *iy p', 'safe': 's *ey f', 'soft': 's *ao f t',
  'moonbeam': 'm *uw n b iy m', 'moonbeams': 'm *uw n b iy m z', 'dance': 'd *ae n s',
  'beam': 'b *iy m', 'bloom': 'b l *uw m', 'boom': 'b *uw m', 'ooh': '*uw', 'ahh': '*aa',
  'dum': 'd *ah m', 'la': 'l *aa', 'ba': 'b *aa', 'rhythm': 'r *ih dh ax m',
  'summer': 's *ah m axr', 'winter': 'w *ih n t axr', 'autumn': '*ao t ax m',
  'spring': 's p r *ih ng', 'flower': 'f l *aw axr', 'shadow': 'sh *ae d ow',
  'meadow': 'm *eh d ow', 'glow': 'g l *ow', 'follow': 'f *aa l ow', 'hollow': 'hh *aa l ow',
  'starlight': 's t *aa r l ay t', 'moonlight': 'm *uw n l ay t', 'sunrise': 's *ah n r ay z',
  'shining': 'sh *ay n ih ng', 'dancing': 'd *ae n s ih ng',
  'breeze': 'b r *iy z', 'shore': 'sh *ao r', 'dreams': 'd r *iy m z',
  'blow': 'b l *ow', 'blows': 'b l *ow z', 'waves': 'w *ey v z',
  'roll': 'r *ow l', 'skies': 's k *ay z', 'rise': 'r *ay z',
  'rest': 'r *eh s t', 'peace': 'p *iy s', 'lift': 'l *ih f t', 'till': 't *ih l',
  'wait': 'w *ey t', 'waits': 'w *ey t s', 'fall': 'f *ao l', 'glows': 'g l *ow z',
  'u': 'y *uw', 'oh': '*ow', 'uh': '*ah', 'touch': 't *ah ch', 'hits': 'hh *ih t s',
  'makes': 'm *ey k s', 'lord': 'l *ao r d', 'blessing': 'b l *eh s ih ng', 'mind': 'm *ay n d',
  'rhyme': 'r *ay m', 'hype': 'hh *ay p', 'feet': 'f *iy t', 'feels': 'f *iy l z',
  'super': 's *uw p axr', 'dope': 'd *ow p', 'homeboy': 'hh *ow m b oy', 'oaktown': '*ow k t aw n',
  'known': 'n *ow n', 'such': 's *ah ch', 'beat': 'b *iy t', 'living': 'l *ih v ih ng',
  'hammer': 'hh *ae m axr', 'break': 'b r *ey k', 'da': 'd *aa'
};

// Ті самі букви, інша вимова: [звуки, чи доречні вони тут (слово перед, слово після, слово ще раніше)]. Порожній рядок — край фрази.
const ASKS = /^(?:do|does|did|can|can't|could|will|would|should|must|may|let|to|don't|didn't|won't)$/;
const TWO_WAYS = {
  close: ['k l *ow s', (b, a) => /^(?:too|so|very|how|this|that|really|pretty|as|gets?|getting|got|comes?|came|stay|stand|stood|is|are|was|were|am|(?:i|he|she|it|that|you|we|they)'(?:m|s|re))$/.test(b) || /^(?:to|enough|by|call|calls|friends?)$/.test(a)],
  read: ['r *eh d', (b, a, bb) => /^(?:have|has|had|(?:i|you|we|they)'ve|was|were|been|already|just|never|once|he|she)$/.test(b) && !ASKS.test(bb) || /^(?:i|you|we|they)$/.test(b) && !ASKS.test(bb) && /^(?:it|that|this|about|somewhere|in|your|the|a|once|yesterday)$/.test(a)],
  live: ['l *ay v', (b, a) => /^(?:go|goes|going|went)$/.test(b) || /^(?:show|shows|stream|streams|music|tv|video|audience|coverage|concert)$/.test(a)],
  use: ['y *uw s', b => /^(?:no|any|the|of|what|much)$/.test(b)],
  excuse: ['ih k s k y *uw s', b => /^(?:an?|no|any|my|your|his|her|the|this|that|good|best|bad|worst|poor|lame|great)$/.test(b)],
  object: ['ax b jh *eh k t', b => /^(?:i|we|you|they|to|strongly|must)$/.test(b)],
  content: ['k ax n t *eh n t', (b, a) => /^(?:am|is|are|was|were|i'm|feel|feels|so|very|quite|perfectly)$/.test(b) && /^(?:|with|to)$/.test(a)],
  used: ['y *uw s t', (b, a) => a === 'to'], supposed: ['s ax p *ow s t', (b, a) => a === 'to'],
  have: ['hh ae f', (b, a) => a === 'to'], has: ['hh ae s', (b, a) => a === 'to'],
};

function mkEnPh(rawKey, src, extra = {}) {
  const stressed = rawKey.startsWith('*');
  const key = stressed ? rawKey.slice(1) : rawKey;
  const base = EN_PHONEMES[key] || EN_PHONEMES['ax'];
  return {
    ...base,
    type: 'ph',
    key,
    char: key,
    srcIdx: src,
    dur0: base.dur,
    dur: base.dur,
    isVowel: EN_VOWEL_SET.has(key),
    isStressed: stressed,
    soft: false,
    durMul: 1,
    li: -1,
    t0: 0,
    t1: 0,
    areas: base.areas.slice(),
    ...extra
  };
}

function parseLexTokens(entry) {
  return entry.trim().split(/\s+/);
}

// Запасні правила американської вимови для довільних невідомих англійських слів
function ruleG2P(word) {
  const w = word.toLowerCase().replace(/[^a-z]/g, '');
  if (!w) return [];
  if (w.length === 1) {
    if (w === 'a') return ['ax'];
    if (w === 'i') return ['ay'];
    return [EN_PHONEMES[w] ? w : 'ax'];
  }

  // Німе e в кінці (CVCe: make, time, hope, cute, theme, shines, stones)
  let body = w;
  let silentE = false;
  let trailingSuffix = null;
  if (w.length >= 5 && (w.endsWith('es') || w.endsWith('ed')) && !/(?:ss|sh|ch|x|z)es$/u.test(w)) {
    const stemE = w.slice(0, -1);
    const pre = stemE[stemE.length - 2];
    const pre2 = stemE[stemE.length - 3];
    if (!EN_VOWELS.includes(pre) && EN_VOWELS.includes(pre2)) {
      body = stemE.slice(0, -1);
      silentE = true;
      trailingSuffix = w.endsWith('es') ? 'z' : 'd';
    }
  } else if (w.length >= 4 && w.endsWith('e') && !/(?:le|ee|ae|ie|oe|ue|ye)$/u.test(w)) {
    const pre = w[w.length - 2];
    const pre2 = w[w.length - 3];
    if (!EN_VOWELS.includes(pre) && EN_VOWELS.includes(pre2)) {
      silentE = true;
      body = w.slice(0, -1);
    }
  }

  const phones = [];
  let i = 0;
  while (i < body.length) {
    const rest = body.slice(i);
    const ch = body[i];
    const n1 = body[i + 1] || '';
    const p1 = i > 0 ? body[i - 1] : '';

    // Поширені суфікси й сполучення з кількох літер
    if (rest === 'tion' || rest === 'tions') {
      phones.push('sh', 'ax', 'n');
      if (rest.endsWith('s')) phones.push('z');
      i += rest.length;
      continue;
    }
    if (rest === 'sion' || rest === 'sions') {
      const voicedPre = EN_VOWELS.includes(p1) || p1 === 'r';
      phones.push(voicedPre ? 'zh' : 'sh', 'ax', 'n');
      if (rest.endsWith('s')) phones.push('z');
      i += rest.length;
      continue;
    }
    if (rest.startsWith('tious') || rest.startsWith('cious')) {
      phones.push('sh', 'ax', 's');
      i += 5;
      continue;
    }
    if (rest.startsWith('eigh')) { phones.push('ey'); i += 4; continue; }
    if (rest.startsWith('igh')) { phones.push('ay'); i += 3; continue; }
    if (rest.startsWith('ough')) { phones.push('ao'); i += 4; continue; }
    if (rest.startsWith('augh')) { phones.push('ao'); i += 4; continue; }
    if (rest.startsWith('tch')) { phones.push('ch'); i += 3; continue; }
    if (rest.startsWith('dge')) { phones.push('jh'); i += 3; continue; }
    if (rest.startsWith('sch')) { phones.push('s', 'k'); i += 3; continue; }

    // Початкові сполучення з німою літерою: kn-, wr-, gn-, wh-
    if (i === 0 && (rest.startsWith('kn') || rest.startsWith('gn'))) { phones.push('n'); i += 2; continue; }
    if (i === 0 && rest.startsWith('wr')) { phones.push('r'); i += 2; continue; }
    if (rest.startsWith('wh')) { phones.push(rest.startsWith('who') ? 'hh' : 'w'); i += 2; continue; }

    // Дві літери на один приголосний
    if (rest.startsWith('sh')) { phones.push('sh'); i += 2; continue; }
    if (rest.startsWith('ch')) { phones.push('ch'); i += 2; continue; }
    if (rest.startsWith('th')) {
      const voicedTh = i > 0 && i + 2 < body.length && EN_VOWELS.includes(p1) && EN_VOWELS.includes(body[i + 2]);
      phones.push(voicedTh ? 'dh' : 'th');
      i += 2;
      continue;
    }
    if (rest.startsWith('ph')) { phones.push('f'); i += 2; continue; }
    if (rest.startsWith('ng')) {
      phones.push('ng');
      if (i + 2 < body.length && EN_VOWELS.includes(body[i + 2]) && !rest.startsWith('nger') && !rest.startsWith('nging')) {
        phones.push('g');
      }
      i += 2;
      continue;
    }
    if (rest.startsWith('qu')) { phones.push('k', 'w'); i += 2; continue; }
    if (rest.startsWith('ck')) { phones.push('k'); i += 2; continue; }

    // Голосні з призвуком r
    if (rest.startsWith('ar')) {
      if (i + 2 < body.length && EN_VOWELS.includes(body[i + 2])) {
        phones.push('eh', 'r');
      } else {
        phones.push('aa', 'r');
      }
      i += 2;
      continue;
    }
    if (rest.startsWith('or')) {
      phones.push(i + 2 === body.length || !EN_VOWELS.includes(body[i + 2]) ? 'ao' : 'ao', 'r');
      i += 2;
      continue;
    }
    if (rest.startsWith('er') || rest.startsWith('ir') || rest.startsWith('ur')) {
      if (i + 2 < body.length && EN_VOWELS.includes(body[i + 2])) {
        phones.push(ch === 'e' ? 'eh' : ch === 'i' ? 'ih' : 'ah', 'r');
      } else {
        phones.push(i > 0 && i + 2 === body.length ? 'axr' : 'er');
      }
      i += 2;
      continue;
    }

    // Дві літери на один голосний
    if (rest.startsWith('ee') || rest.startsWith('ea')) { phones.push('iy'); i += 2; continue; }
    if (rest.startsWith('oo')) { phones.push(/[kd]$/.test(rest.slice(2, 3)) ? 'uh' : 'uw'); i += 2; continue; }
    if (rest.startsWith('ai') || rest.startsWith('ay')) { phones.push('ey'); i += 2; continue; }
    if (rest.startsWith('oa')) { phones.push('ow'); i += 2; continue; }
    if (rest.startsWith('oi') || rest.startsWith('oy')) { phones.push('oy'); i += 2; continue; }
    if (rest.startsWith('au') || rest.startsWith('aw')) { phones.push('ao'); i += 2; continue; }
    if (rest.startsWith('ou') || rest.startsWith('ow')) {
      const longOw = rest.startsWith('ow') && (
        (i > 2 && rest === 'ow') ||
        /^(?:kn|sl|fl|bl|gr|thr|cr|sh)ow/u.test(body.slice(Math.max(0, i - 3)))
      );
      phones.push(longOw ? 'ow' : 'aw');
      i += 2;
      continue;
    }
    if (rest.startsWith('ew')) { phones.push('uw'); i += 2; continue; }
    if (rest.startsWith('ie')) { phones.push(i + 2 === body.length ? 'ay' : 'iy'); i += 2; continue; }

    // Подвоєні приголосні зливаються
    if (!EN_VOWELS.includes(ch) && ch === n1) {
      i++;
      continue;
    }

    // Кінцеве складове -le (table, little, apple, bottle)
    if (rest === 'le' && i > 0 && !EN_VOWELS.includes(p1)) {
      phones.push('ax', 'dl');
      i += 2;
      continue;
    }

    // Окремі голосні (з німим e довші, якщо це останній голосний перед кінцевим приголосним)
    if (EN_VOWELS.includes(ch)) {
      const isLastVowelBeforeMagicE = silentE && i === body.length - 2;
      const isOpenFinal = i === body.length - 1;
      if (ch === 'a') phones.push(isLastVowelBeforeMagicE ? 'ey' : (n1 === 'l' && body[i + 2] === 'l' ? 'ao' : 'ae'));
      else if (ch === 'e') phones.push(isLastVowelBeforeMagicE || isOpenFinal ? 'iy' : 'eh');
      else if (ch === 'i') phones.push(isLastVowelBeforeMagicE || isOpenFinal ? 'ay' : 'ih');
      else if (ch === 'o') phones.push(isLastVowelBeforeMagicE || isOpenFinal ? 'ow' : 'aa');
      else if (ch === 'u') {
        if (isLastVowelBeforeMagicE) {
          if (['p', 'b', 'f', 'v', 'k', 'g', 'm', 'hh'].includes(p1)) phones.push('y', 'uw');
          else phones.push('uw');
        } else {
          phones.push('ah');
        }
      } else if (ch === 'y') {
        if (i === 0 && EN_VOWELS.includes(n1)) phones.push('y');
        else if (isOpenFinal) phones.push(phones.some(p => EN_VOWEL_SET.has(p)) ? 'iy' : 'ay');
        else phones.push('ih');
      }
      i++;
      continue;
    }

    // Окремі приголосні
    if (ch === 'c') {
      phones.push('eiy'.includes(n1) ? 's' : 'k');
    } else if (ch === 'g') {
      phones.push('eiy'.includes(n1) && i + 1 < body.length ? 'jh' : 'g');
    } else if (ch === 'h') {
      if (i === 0 || EN_VOWELS.includes(n1)) phones.push('hh');
    } else if (ch === 'j') {
      phones.push('jh');
    } else if (ch === 'n' && n1 === 'k') {
      phones.push('ng');
    } else if (ch === 'q') {
      phones.push('k');
    } else if (ch === 's') {
      const intervocalic = i > 0 && EN_VOWELS.includes(p1) && EN_VOWELS.includes(n1);
      const voicedFinal = i === body.length - 1 && ['m', 'n', 'g', 'l', 'r', 'b', 'd', 'v'].includes(p1);
      phones.push(intervocalic || voicedFinal ? 'z' : 's');
    } else if (ch === 'x') {
      if (i === 0) phones.push('z');
      else phones.push('k', 's');
    } else if (EN_PHONEMES[ch]) {
      phones.push(ch);
    }
    i++;
  }

  if (trailingSuffix) {
    const lastP = phones[phones.length - 1];
    if (trailingSuffix === 'z' && EN_VOICELESS_OBS.has(lastP || '')) phones.push('s');
    else if (trailingSuffix === 'd' && EN_VOICELESS_OBS.has(lastP || '')) phones.push('t');
    else phones.push(trailingSuffix);
  }

  // Місце наголосу й ослаблення ненаголошених голосних у невідомих багатоскладових словах
  const vowelSlots = [];
  phones.forEach((p, idx) => { if (EN_VOWEL_SET.has(p)) vowelSlots.push(idx); });
  if (vowelSlots.length > 0) {
    let stressSlot = 0;
    if (vowelSlots.length >= 2) {
      if (/(?:tion|sion|ic|ity|ety|ious|eous)$/u.test(w)) {
        stressSlot = Math.max(0, vowelSlots.length - 2);
      } else if (/^(?:re|be|de|pre|pro|con|com|un|in|im|ex|a(?=[a-z]{3,}))/u.test(w) && vowelSlots.length >= 2) {
        stressSlot = 1;
      }
    }
    vowelSlots.forEach((pIdx, slot) => {
      if (slot === stressSlot) {
        phones[pIdx] = '*' + phones[pIdx];
      } else if (phones[pIdx] === 'ae' || phones[pIdx] === 'eh' || phones[pIdx] === 'ah' || phones[pIdx] === 'aa' || phones[pIdx] === 'ao') {
        // Ненаголошені центральні голосні стають на шва
        phones[pIdx] = 'ax';
      } else if (phones[pIdx] === 'er') {
        phones[pIdx] = 'axr';
      }
    });
  }

  return phones;
}

const knownWord = (word) =>
  Object.hasOwn(EN_LEXICON, word) ? parseLexTokens(EN_LEXICON[word]) : dictionarySounds(word);

/** Закінчення множини, присвійності чи дієслова -s підлаштовується під сусідів. */
function withS(base) {
  const last = base[base.length - 1]?.replace('*', '') || '';
  return EN_SIBILANTS.has(last) ? [...base, 'ih', 'z'] : [...base, EN_VOICELESS_OBS.has(last) ? 's' : 'z'];
}

/** Чим може бути слово без закінчення: «bak» — це bake, «stopp» — stop, «happi» — happy. */
function knownStem(stem) {
  const end = stem[stem.length - 1];
  // Striped походить від stripe: у strip було б подвоєне p. Так само breathing — від breathe, а не від breath.
  const single = /(?:^|[^aeiou])[aeiouy][^aeiouwxy]$|[aeiou]th$/.test(stem) ? knownWord(stem + 'e') : undefined;
  return single ?? knownWord(stem) ?? knownWord(stem + 'e')
    ?? (stem.length > 2 && end === stem[stem.length - 2] ? knownWord(stem.slice(0, -1)) : undefined)
    ?? (end === 'i' ? knownWord(stem.slice(0, -1) + 'y') : undefined);
}

/** Закінчення, що лишають наголос слова на місці. */
const EN_SUFFIXES = [
  ['ness', ['n', 'ax', 's']], ['less', ['l', 'ax', 's']], ['ment', ['m', 'ax', 'n', 't']], ['ful', ['f', 'ax', 'l']],
  ['able', ['ax', 'b', 'ax', 'l']], ['est', ['ax', 's', 't']], ['er', ['axr']], ['y', ['iy']],
];
/** Закінчення, схожі на другу половину складного слова. */
const EN_NOT_SECOND = new Set(['able', 'age', 'ant', 'art', 'ate', 'eight', 'end', 'ice', 'ill', 'ion', 'king', 'led', 'one', 'red', 'ring', 'ten']);

/** Birdhouses, flagpoles. */
function pluralCompound(word) {
  const base = compound(word.slice(0, -1));
  return base ? withS(base) : null;
}

/** Birdhouse, flagpole: два відомі слова з наголосом на першому. */
function compound(word) {
  for (let at = word.length - 3; word.length > 6 && at > 2; at--) {
    const second = word.slice(at), first = word.slice(0, at);
    if (EN_NOT_SECOND.has(second) || EN_FUNC_WORDS.has(second)) continue;
    const a = knownWord(first), b = a && knownWord(second);
    if (b) return [...a, ...b.slice(a[a.length - 1] === b[0] ? 1 : 0).map(p => p.replace('*', ''))];
  }
  return undefined;
}

function lookupWithMorphology(word) {
  const whole = knownWord(word);
  if (whole) return whole;

  if (word.length > 2 && word.endsWith("'s")) {
    const base = lookupWithMorphology(word.slice(0, -2));
    if (base) return withS(base);
  }

  // -ing
  if (word.length > 4 && word.endsWith('ing')) {
    const base = knownStem(word.slice(0, -3));
    if (base) return [...base, 'ih', 'ng'];
  }
  // -ed
  if (word.length > 3 && word.endsWith('ed')) {
    const base = knownStem(word.slice(0, -2));
    if (base) {
      const last = base[base.length - 1]?.replace('*', '');
      if (last === 't' || last === 'd') return [...base, 'ih', 'd'];
      if (EN_VOICELESS_OBS.has(last || '')) return [...base, 't'];
      return [...base, 'd'];
    }
  }
  // -s / -es
  if (word.length > 2 && word.endsWith('s') && !word.endsWith('ss')) {
    const cands = word.endsWith('es') ? [word.slice(0, -1), word.slice(0, -2)] : [word.slice(0, -1)];
    if (word.endsWith('ies') && word.length > 4) cands.unshift(word.slice(0, -3) + 'y');
    for (const cand of cands) {
      const base = cand && knownWord(cand);
      if (base) {
        return withS(base);
      }
    }
  }
  // -ly
  if (word.length > 4 && word.endsWith('ly')) {
    const stem = word.slice(0, -2);
    const base = lookupWithMorphology(stem);
    if (base) return [...base.slice(0, base[base.length - 1] === 'l' ? -1 : undefined), 'l', 'iy'];
    const happy = stem.endsWith('i') && knownWord(stem.slice(0, -1) + 'y');
    if (happy) return [...happy.slice(0, -1), 'ax', 'l', 'iy'];
  }
  for (const [ending, sounds] of EN_SUFFIXES) {
    const base = word.length > ending.length + 2 && word.endsWith(ending) && knownStem(word.slice(0, -ending.length));
    if (base) return [...base, ...sounds];
  }
  // un-
  const plain = word.length > 5 && word.startsWith('un') ? lookupWithMorphology(word.slice(2)) : null;
  return plain ? ['ah', 'n', ...plain] : compound(word) ?? (/[^s]s$/.test(word) ? pluralCompound(word) : null);
}

function enInterjectionSegments(letters, tk, allowContextual = false) {
  const text = letters.join('').toLowerCase();
  const tkSrc = tk.src ;
  for (const profile of EN_INTERJECTIONS) {
    if (profile.contextualPunctOnly && !allowContextual) continue;
    const match = profile.pattern.exec(text);
    if (!match) continue;
    const w = { text, isFunc: false, isLatin: true, focus: tk.focus, reaction: profile, lang: 'en' };
    const sounds = [];
    let coreSoundIdx = -1;

    if (profile.syllablePattern) {
      const flags = profile.syllablePattern.flags.includes('g') ? profile.syllablePattern.flags : `${profile.syllablePattern.flags}g`;
      const sylls = Array.from(text.matchAll(new RegExp(profile.syllablePattern.source, flags)));
      if (!sylls.length) continue;
      const effectiveKind = (profile.laughKind === 'open' && sylls.length >= 5) ? 'maniacal' : (profile.laughKind ?? 'open');
      w.laughKind = effectiveKind;
      const nSyll = sylls.length;
      for (let sIdx = 0; sIdx < nSyll; sIdx++) {
        const m = sylls[sIdx];
        const isLast = sIdx === nSyll - 1;
        const isMid = sIdx > 0 && !isLast;
        const rateMul = effectiveKind === 'maniacal'
          ? (isLast ? 1.32 : isMid ? 0.84 : 0.96)
          : effectiveKind === 'deep'
            ? (isLast ? 1.28 : 1.08)
            : effectiveKind === 'giggle'
              ? (isLast ? 1.12 : 0.88)
              : (isLast ? 1.16 : 1.0);
        let localAt = m.index ?? 0;
        const groups = m.slice(1);
        for (let gi = 0; gi < groups.length; gi++) {
          const run = groups[gi];
          if (!run) continue;
          const first = localAt;
          localAt += run.length;
          const ch = run[0];
          const fallbackKey = ch === 'o' ? 'ow' : ch === 'a' ? 'aa' : ch === 'e' ? 'eh' : ch === 'i' ? 'iy' : ch === 'u' ? 'ah' : ch === 'w' ? 'w' : ch === 'h' ? 'hh' : EN_PHONEMES[ch] ? ch : 'm';
          const key = profile.syllablePhones?.[gi] || fallbackKey;
          const durVal = profile.syllableDur?.[gi] ?? profile.duration[gi] ?? 0.08;
          const stretchVal = profile.syllableStretch?.[gi] ?? 0.015;
          const rawDur = Math.min(durVal + stretchVal * 4, durVal + stretchVal * (run.length - 1));
          const soundIdx = sounds.length;
          const seg = mkEnPh(key, tkSrc[first], {
            w,
            char: ch,
            dur0: rawDur * rateMul,
            repeatSrc: run.length > 1 ? tkSrc.slice(first, localAt) : undefined
          });
          if (coreSoundIdx < 0 && seg.isVowel) coreSoundIdx = soundIdx;
          sounds.push(seg);
        }
      }
      if (!sounds.length) continue;
      const clampedCore = Math.max(0, Math.min(sounds.length - 1, coreSoundIdx >= 0 ? coreSoundIdx : 0));
      sounds[0].wordInitial = true;
      sounds[sounds.length - 1].wordFinal = true;
      w.reactionCore = sounds[clampedCore];
      w.reactionCore.isReactionCore = true;
      w.reactionCore.isStressed = true;
      w.reactionEnd = sounds[sounds.length - 1];
      return sounds;
    }

    let at = 0;
    const groups = match.slice(1);
    for (let i = 0; i < groups.length; i++) {
      const run = groups[i];
      if (!run) continue;
      const first = at;
      at += run.length;
      const ch = run[0];
      const fallbackKey = ch === 'o' ? 'ow' : ch === 'a' ? 'aa' : ch === 'e' ? 'eh' : ch === 'i' ? 'iy' : ch === 'u' ? 'ah' : ch === 'w' ? 'w' : ch === 'h' ? 'hh' : EN_PHONEMES[ch] ? ch : 'm';
      const key = profile.phones?.[i] || fallbackKey;
      const durVal = profile.duration[i] ?? profile.duration[profile.duration.length - 1] ?? 0.1;
      const stretchVal = profile.stretch[i] ?? 0;
      const capVal = profile.cap[i] ?? durVal;
      const soundIdx = sounds.length;
      if (i === profile.vowel) coreSoundIdx = soundIdx;
      if ((tk.mark ?? -1) >= first && (tk.mark ?? -1) < at && EN_VOWELS.includes(ch)) coreSoundIdx = soundIdx;
      sounds.push(mkEnPh(key, tkSrc[first], {
        w,
        char: ch,
        dur0: drawnLength(durVal, stretchVal, capVal, run.length),
        repeatSrc: run.length > 1 ? tkSrc.slice(first, at) : undefined,
        ...(profile.style === 'shiver' && key === 'r' ? { trill: 1.0, c: 'T', af: 0.04 } : {})
      }));
    }
    if (!sounds.length) continue;
    const clampedCore = Math.max(0, Math.min(sounds.length - 1, coreSoundIdx >= 0 ? coreSoundIdx : profile.vowel));
    sounds[0].wordInitial = true;
    sounds[sounds.length - 1].wordFinal = true;
    w.reactionCore = sounds[clampedCore];
    w.reactionCore.isReactionCore = true;
    w.reactionCore.isStressed = true;
    w.reactionEnd = sounds[sounds.length - 1];
    return sounds;
  }
  return null;
}

/** «Heeey» і «soooo» — це «hey» і «so», де один звук протягнули. Знаходить просте слово й місце, де його протягнуто. */
function plainWord(word) {
  const parts = word.match(/([a-z'])\1*/g) ?? [], long = parts.filter(p => p.length > 2).length;
  if (!long || long > 4) return null;
  let best = null;
  for (let pick = 0; pick < 2 ** long; pick++) {
    let k = 0, text = '';
    const runs = [];
    for (const part of parts) {
      if (part.length < 3) { text += part; continue; }
      runs.push({ at: text.length, vowel: /[aeiouy]/.test(part[0]), length: part.length });
      text += part[0].repeat(pick >> k++ & 1 ? 1 : 2);
    }
    // Слово зі щоденного списку важливіше за рідкісне, а далі подвоєна літера — за одинарну.
    const rank = Object.hasOwn(EN_LEXICON, text) || EN_FUNC_WORDS.has(text) ? 2 : lookupWithMorphology(text) ? 1 : 0;
    if (rank && (!best || rank > best.rank)) best = { word: text, runs, rank };
  }
  return best;
}

function enWordToSegments(tk, nextWordStartVowel, allowContextual = false) {
  const orig = tk.letters ?? [];
  const letters = orig.map(c => c.toLowerCase());
  const src = (tk.src ).slice();

  const reaction = enInterjectionSegments(letters, tk, allowContextual);
  if (reaction) return reaction;

  const spelling = letters.join('');
  const spelled = spelling.replace(/[^a-z']/g, '');
  if (!spelled) return [];
  const drawn = Object.hasOwn(EN_LEXICON, spelled) ? null : plainWord(spelled), clean = drawn?.word ?? spelled;

  const isFunc = !drawn && (tk.mark ?? -1) < 0 && EN_FUNC_WORDS.has(clean);
  let phoneTokens = null;

  // «The» звучить як [ði] перед голосним і коли виділене, а перед приголосними у звичайній мові — [ðə].
  if (clean === 'the') {
    const emphasized = tk.focus || (tk.mark ?? -1) >= 0;
    const weakVowel = 'ax';
    const vowel = emphasized ? '*iy' : nextWordStartVowel === false ? weakVowel : 'iy';
    phoneTokens = ['dh', vowel];
  } else if (clean === 'to' && nextWordStartVowel) {
    phoneTokens = ['t', 'uw'];
  } else {
    phoneTokens = tk.sounds ?? (lookupWithMorphology(clean) || ruleG2P(clean));
  }

  if (!phoneTokens.length) return [];

  // Рівно розкладаємо номери літер джерела по ряду фонем
  const nPh = phoneTokens.length;
  const nSrc = src.length;
  const out = phoneTokens.map((tok, idx) => {
    const sIdx = src[Math.min(nSrc - 1, Math.floor((idx * nSrc) / nPh))];
    return mkEnPh(tok, sIdx);
  });

  for (const { at, vowel, length } of drawn?.runs ?? []) {
    const groups = clean.slice(0, at + 1).match(vowel ? /[aeiouy]+/g : /[^aeiouy']+/g)?.length ?? 1;
    const held = out.filter(s => Boolean(s.isVowel) === vowel)[Math.max(0, groups - 1)] ?? out.filter(s => Boolean(s.isVowel) === vowel).at(-1);
    if (!held) continue;
    held.durMul = vowel ? drawnFactor(length) : Math.min(2.05, 1 + 0.35 * (length - 1));
    if (vowel) for (const s of out) if (s.isVowel) s.isStressed = s === held;
  }

  // Явний наголос, якщо людина поставила знак над голосним
  if ((tk.mark ?? -1) >= 0) {
    const targetPos = (tk.mark ?? 0) / Math.max(1, nSrc);
    let bestVowel = null;
    let bestDist = Infinity;
    out.forEach((s, idx) => {
      if (!s.isVowel) return;
      s.isStressed = false;
      const dist = Math.abs(idx / Math.max(1, nPh) - targetPos);
      if (dist < bestDist) { bestDist = dist; bestVowel = s; }
    });
    if (bestVowel) (bestVowel ).isStressed = true;
  }

  // Повнозначне слово з кількох складів мусить мати головний наголос
  if (!isFunc && !out.some(s => s.isVowel && s.isStressed)) {
    const firstV = out.find(s => s.isVowel);
    if (firstV) firstV.isStressed = true;
  }

  // Button, important, didn't: язик не відпускає t чи d, повітря йде просто в ніс. Чи зникне сам голосний, вирішує connectEnglishSpeech.
  for (let i = 1; i + 2 < out.length; i++) {
    const [stop, weak, n] = out.slice(i, i + 3), before = out[i - 1].isVowel ? out[i - 1] : out[i - 1].key === 'r' || out[i - 1].key === 'n' && stop.key === 't' ? out[i - 2] : null;
    if (!'td'.includes(stop.key) || weak.key !== 'ax' || n.key !== 'n' || out[i + 3]?.isVowel || !before?.isVowel || !before.isStressed) continue;
    Object.assign(stop, { ah: 0, af: 0, freed: stop.key === 't' ? NASAL_RELEASE : undefined, held: true });
    weak.nasal = true;
  }

  // Насамкінець — варіанти звуків американської вимови
  for (let i = 0; i < out.length; i++) {
    const cur = out[i];
    const prev = i > 0 ? out[i - 1] : null;
    const next = i + 1 < out.length ? out[i + 1] : null;

    // 1. Темне L [ɫ] після голосного чи в кінці складу
    if (cur.key === 'l' && prev?.isVowel && (!next || !next.isVowel)) {
      out[i] = mkEnPh('dl', cur.srcIdx, { char: cur.char, durMul: cur.durMul });
      continue;
    }

    // 2. Американське [ɾ] між голосними в мовленні (у співі t/d лишаються чіткими)
    const next2 = i + 2 < out.length ? out[i + 2] : null;
    const isHiatusD = cur.key === 'd' && next?.key === 'iy' && next2?.isVowel;
    if ((cur.key === 't' || cur.key === 'd')
      && !isHiatusD && !cur.held
      && prev && (prev.isVowel || prev.key === 'r')
      && next && next.isVowel && !next.isStressed
      && (prev.isStressed || (i >= 2 && out[i - 2]?.isStressed && prev.key === 'r'))) {
      out[i] = mkEnPh('dx', cur.srcIdx, { char: cur.char });
      continue;
    }

    // 3. p, t, k без подиху після s (і м'якший подих у кінці слова)
    if (cur.key === 'p' || cur.key === 't' || cur.key === 'k') {
      if (prev?.key === 's') {
        cur.ah = 0.06;
      } else if (!next?.isVowel || (next && !next.isStressed && i > 0)) {
        cur.ah = 0.09;
      }
    }

    // 4. Голосний коротший перед глухим і довший перед дзвінким (у співі не вкорочуємо)
    if (cur.isVowel && next && !next.isVowel) {
      if (EN_VOICELESS_OBS.has(next.key || '')) {
        cur.durMul *= 0.85;
      } else if (EN_VOICED_OBS.has(next.key || '') || next.key === 'r' || next.key === 'dl') {
        cur.durMul *= 1.12;
      }
    }
  }

  const nSyll = out.filter(s => s.isVowel).length;
  const w = { text: clean, isFunc, isLatin: true, focus: tk.focus, nSyll, lang: 'en' };
  out.forEach(s => { s.w = w; });
  out[0].wordInitial = true;
  out[out.length - 1].wordFinal = true;
  return out;
}

// Слабкі форми ставимо, коли вже відомі смисловий центр і межі подиху.
// Службове слово поза центром фрази люди ковтають: your стає yer, can — kn, you — yuh. Без цього мова звучить, як диктант.
const weakForms = new Map([
  ...['can', 'at', 'as', 'am', 'was', 'from', 'than', 'them', 'does', 'but', 'us', 'must', 'could', 'would', 'should'].map(w => [w, 'ax']),
  ...['are', 'your', "you're", 'were', 'or', 'her'].map(w => [w, 'axr']), ['you', 'uh'],
]);
const strongForms = new Map([['to', 'uw'], ['of', 'ah'], ['and', 'ae'], ['an', 'ae'], ['a', 'ey']]);
// Have, has, had слабшають лише як допоміжні (could have known), а не коли щось справді мають (I have a plan).
const HELPERS = /^(?:could|would|should|might|must|may)$/, OWNED = /^(?:|an?|the|no|some|any|it|this|that|my|your|his|her|our|their)$/, BETWEEN = /^(?:not|never|just|already|ever|always|really)$/;
const PARTICIPLE = /^(?:\w{3,}ed|been|seen|gone|got|done|had|lost|told|known|made|come|become|met|won|taken|given|eaten|broken|forgotten|fallen|drawn|flown|left|heard|found|felt|said|thought|brought|bought)$/;
// That слабшає як сполучник (I dreamed that I had a face), а не як вказівка (Is that your car?).
const CLAUSE = /^(?:(?:i|you|he|she|it|we|they|there)(?:'\w+)?|the|a|an|my|your|his|her|our|their|nobody|everyone|somebody)$/, POINTS = /^(?:is|was|are|isn't|wasn't|what's|did|does|do|will|like|see|and|but|)$/;
// D і t перед you стають j і ch: did you → didja, don't you → doncha.
const JOINS_YOU = /^(?:did|would|could|should|had|\w+n't)$/;

/** Заміняє звук, зберігаючи його місце в тексті й фразі. */
function resound(s, key) {
  const spec = EN_PHONEMES[key];
  Object.assign(s, spec, { key, char: key, dur0: spec.dur, areas: spec.areas.slice() });
}

/** Яким стає голосний службового слова поза центром фрази, або нічого. */
function weakVowel(word, before, after) {
  const { text } = word;
  if (text === 'are' && !before) return; // «Are you…?» на початку питання вимовляють повністю.
  if (/^ha(?:ve|s|d)$/.test(text)) return HELPERS.test(before) && !OWNED.test(after) || PARTICIPLE.test(after) ? 'ax' : undefined;
  if (text === 'that') return CLAUSE.test(after) && !POINTS.test(before) ? 'ax' : undefined;
  if (text === 'do') return /^(?:you|we|they)$/.test(after) ? 'ax' : undefined;
  return word.isFunc ? weakForms.get(text) : undefined;
}

export function connectEnglishSpeech(segs) {
  // Слова фрази з сусідами: порожній рядок — край фрази.
  const places = new Map(), line = [];
  for (const s of segs) if (s.type === 'pause') line.push(null); else if (s.w && line.at(-1) !== s.w) line.push(s.w);
  line.forEach((w, i) => {
    if (!w) return;
    let k = i + 1; if (/^ha(?:ve|s|d)$/.test(w.text)) while (BETWEEN.test(line[k]?.text ?? '')) k++;
    places.set(w, [line[i - 1]?.text ?? '', line[k]?.text ?? '']);
  });
  for (let i = 0; i < segs.length; i++) {
    const s = segs[i], word = s.w;
    if (word?.lang !== 'en' || word.reaction) continue;
    // Склад тримає саме n. Наприкінці фрази голосний лишається коротким, бо інакше весь склад згасне разом із голосом.
    if (s.nasal && !s.isFinalVowel && !s.isFocus) {
      segs[i - 1].freed = NASAL_RELEASE; segs[i + 1].durMul *= SYLLABIC_N;
      segs.splice(i--, 1);
      continue;
    }
    if (s.isVowel) {
      const prominent = s.isStressed || s.isFocus || s.isFinalVowel;
      const key = prominent ? (s.key === 'ax' ? strongForms.get(word.text) : undefined) : weakVowel(word, ...places.get(word));
      if (key) {
        resound(s, key);
        if (!prominent) {
          s.durMul = 1; // Подовження /æ/ перед дзвінким приголосним не переходить на шва.
          if (key === 'axr' && segs[i + 1]?.key === 'r' && segs[i + 1].w === word) segs[i + 1].durMul *= 0.5; // r уже в самому голосному
        }
        word.weak = !prominent;
      }
      // Tell him, is he, could have: після приголосного h зникає.
      const first = segs[i - 1], gap = segs[i - 2], left = segs[i - 3];
      if (first?.key === 'hh' && first.w === word && !prominent && (word.weak || /^(?:he|him|his)$/.test(word.text)) && gap?.type === 'gap' && left?.type === 'ph' && !left.isVowel) {
        s.wordInitial = true;
        segs.splice(--i, 1);
      }
    }
    if (s.key === 'y' && s.wordInitial && /^you(?:r|'re)?$/.test(word.text) && segs[i - 1]?.type === 'gap') {
      const left = segs[i - 2], vowel = segs[i + 1];
      if (left?.type === 'ph' && 'td'.includes(left.key) && JOINS_YOU.test(left.w?.text ?? '') && !vowel?.isFocus) {
        resound(left, left.key === 'd' ? 'jh' : 'ch');
        left.durMul = 1;
        vowel.wordInitial = true;
        segs.splice(i--, 1);
        continue;
      }
    }
    if (s.wordFinal && segs[i + 1]?.type === 'gap') {
      const next = segs[i + 2];
      if (next?.w?.lang !== 'en' || next.w.reaction) continue;
      // Одна змичка на сусідні проривні, найпомітніше у «want to» й «good day».
      if (s.c === 'P' && next.c === 'P' && s.key !== 'dx') {
        const same = s.key === next.key;
        s.ah = 0;
        s.af = (s.af ?? 0) * (same ? 0 : 0.32);
        s.durMul *= same ? 0.48 : 0.76;
      }
    }
  }
}

const NUMBER = /^\d+(?::\d\d(?!\d)|(?:,\d{3})+(?!\d))?(?:\.\d+)?(?:(?:st|nd|rd|th)(?![a-z]))?/i;
const teens = 'ten eleven twelve thirteen fourteen fifteen sixteen seventeen eighteen nineteen'.split(' ');
const tens = ' ten twenty thirty forty fifty sixty seventy eighty ninety'.split(' ');
const ordinals = { one: 'first', two: 'second', three: 'third', five: 'fifth', eight: 'eighth', nine: 'ninth', twelve: 'twelfth' };

function cardinal(n) {
  if (n < 10) return [EN_DIGIT_WORDS[n]];
  if (n < 20) return [teens[n - 10]];
  if (n < 100) return [tens[Math.floor(n / 10)], ...(n % 10 ? cardinal(n % 10) : [])];
  const [size, name] = n < 1000 ? [100, 'hundred'] : n < 1e6 ? [1000, 'thousand'] : [1e6, 'million'] ;
  const rest = n % size;
  return [...cardinal(Math.floor(n / size)), name, ...(rest ? cardinal(rest) : [])];
}

/** «7:30» — це «seven thirty», «14:00» — «two o'clock», «21st» — «twenty first». */
function numberWords(text) {
  const clock = text.match(/^(\d+):(\d\d)$/);
  if (clock) {
    const minute = +clock[2], hour = cardinal(+clock[1] % 12 || 12);
    return [...hour, ...(minute === 0 ? ["o'clock"] : minute < 10 ? ['oh', ...cardinal(minute)] : cardinal(minute))];
  }
  const [whole, fraction] = text.replace(/,/g, '').replace(/[a-z]+$/i, '').split('.');
  // Коди й дуже довгі числа читаються цифра за цифрою.
  const spoken = whole.length > 9 || whole.length > 1 && whole[0] === '0' ? Array.from(whole, d => EN_DIGIT_WORDS[+d]) : cardinal(+whole);
  if (/[a-z]$/i.test(text)) {
    const last = spoken[spoken.length - 1];
    spoken[spoken.length - 1] = ordinals[last] ?? (last.endsWith('y') ? last.slice(0, -1) + 'ieth' : last + 'th');
  }
  return fraction ? [...spoken, 'point', ...Array.from(fraction, d => EN_DIGIT_WORDS[+d])] : spoken;
}

export function enTextToSegments(rawText) {
  const raw = Array.from(rawText);
  const focused = focusStarts(rawText);
  const humJoiners = new Set();
  const EN_REACTION_JOINER = /(?:m+(?:[-‑–]m+)+|a+(?:[-‑–]a+)+|o+(?:[-‑–]o+)+|e+(?:[-‑–]e+)+|u+h+[-‑–]o+h+|u+h+[-‑–]h?u+h+|n+u+h+[-‑–]u+h+|w+o{2,}[-‑–]h+o{2,}|y+a+[-‑–]h+o{2,}|b+o{2,}[-‑–]h+o{2,}|o+h+[-‑–]o+h+|o+h+[-‑–]m+y+|a+(?:[-‑–]h+a+)+|t+e{2,}[-‑–]h+e{2,}(?:[-‑–]h+e{2,})*|(?:m+w+|b+w+)a+[-‑–]?h+a+(?:[-‑–]?h+a+)*|p+f+[-‑–]?h+a+(?:[-‑–]h+a+)*|h+e+h+(?:[-‑–]h+e+h+)*|h+[aeio]+(?:[-‑–]h+[aeio]+)+)/iu.source;
  for (const match of rawText.matchAll(new RegExp(/(?<![\p{L}\p{M}])/u.source + EN_REACTION_JOINER + /(?![\p{L}\p{M}])/u.source, 'giu'))) {
    for (let i = 0; i < match[0].length; i++) {
      if ('-‑–'.includes(match[0][i])) humJoiners.add((match.index ?? 0) + i);
    }
  }

  const isLetter = (c) => /\p{L}/u.test(c);
  const isApos = (c) => c === "'" || c === '’' || c === 'ʼ';
  const tokens = [];
  let cur = null;
  const flush = () => { if (cur) { tokens.push(cur); cur = null; } };

  for (let k = 0, offset = 0; k < raw.length; offset += raw[k++].length) {
    const ch = raw[k];
    if (humJoiners.has(offset)) continue;
    if (isApos(ch) && cur && k + 1 < raw.length && isLetter(raw[k + 1])) {
      cur.letters.push("'");
      (cur.src ).push(k);
    } else if (isLetter(ch) && !isApos(ch)) {
      if (!cur) cur = { type: 'word', letters: [], src: [], mark: -1, focus: focused.has(offset) };
      cur.letters.push(ch);
      (cur.src ).push(k);
    } else if (isStressMark(ch)) {
      const vowel = cur?.letters?.at(-1);
      if (vowel && EN_VOWELS.includes(vowel.toLowerCase())) cur.mark = cur.letters.length - 1;
    } else if (/\d/.test(ch)) {
      flush();
      const digits = raw.slice(k).join('').match(NUMBER)[0], last = k + digits.length - 1;
      for (const word of numberWords(digits)) {
        tokens.push({ type: 'word', letters: Array.from(word), src: Array.from(word, () => k), mark: -1 });
      }
      for (; k < last; k++) offset += raw[k].length;
    } else if (ch === '-' || ch === '–' || ch === '—') {
      const joiner = cur && raw[k + 1] && isLetter(raw[k + 1]) && (cur.letters?.length ?? 0) > 0;
      flush();
      if (!joiner) tokens.push({ type: 'punct', ch: ',', src: k });
    } else if (/\s/.test(ch)) {
      flush();
      if (ch === '\n') tokens.push({ type: 'punct', ch: '.', src: k });
    } else if ('.,!?;:…'.includes(ch)) {
      flush();
      tokens.push({ type: 'punct', ch, src: k });
    } else {
      flush();
    }
  }
  flush();

  const segs = [];
  let pending = null;
  let prevWasWord = false, prevFunc = false;

  const flushPunct = () => {
    if (!pending) return;
    const s = pending.chars;
    let kind = 'comma';
    if (s.includes('?') && s.includes('!')) kind = 'surprised_question';
    else if (s.includes('?')) kind = 'question';
    else if ((s.match(/!/g) || []).length >= 2) kind = 'excl_strong';
    else if (s.includes('!')) kind = 'excl';
    else if (s.includes('…') || (s.match(/\./g) || []).length >= 3) kind = 'ellipsis';
    else if (s.includes('.')) kind = 'period';
    if (segs.length && segs[segs.length - 1].type !== 'pause') {
      segs.push({ type: 'pause', kind, shout: (s.match(/!/g) || []).length >= 2, char: s[0], srcIdx: pending.src, dur: 0, durMul: 1, t0: 0, t1: 0 });
    }
    pending = null;
  };

  for (let idx = 0; idx < tokens.length; idx++) {
    const tk = tokens[idx];
    if (tk.type === 'word') {
      const nextTk = tokens[idx + 1];
      const nextWord = nextTk?.type === 'word' ? nextTk.letters?.join('').toLowerCase() : undefined;
      const needsNextSound = /^(?:the|to)$/i.test(tk.letters?.join('') ?? '');
      const nextPhone = nextWord && needsNextSound ? (lookupWithMorphology(nextWord) ?? ruleG2P(nextWord))[0] : undefined;
      const nextStartsVowel = nextPhone ? EN_VOWEL_SET.has(nextPhone.replace(/^\*/, '')) : undefined;
      const allowCtx = nextTk?.type === 'punct' && '!?…'.includes(nextTk.ch || '');
      const spelling = k => tokens[k]?.type === 'word' ? tokens[k].letters.join('').toLowerCase() : '', own = spelling(idx);
      if (Object.hasOwn(TWO_WAYS, own) && TWO_WAYS[own][1](spelling(idx - 1), spelling(idx + 1), spelling(idx - 1) && spelling(idx - 2))) tk.sounds = parseLexTokens(TWO_WAYS[own][0]);
      const phs = enWordToSegments(tk, nextStartsVowel, allowCtx);
      if (!phs.length) continue;
      flushPunct();
      if (prevWasWord) {
        // Кінцеве /t/ приєднується до ненаголошеного службового слова за ним, як у «got it».
        const final = segs.at(-1);
        const precedingVowel = segs.at(-2);
        const initial = phs[0];
        if ((final?.key === 't') && precedingVowel?.isVowel && precedingVowel.isStressed &&
          initial.isVowel && !initial.isStressed && initial.w?.isFunc && !initial.w.focus) {
          segs[segs.length - 1] = mkEnPh('dx', final.srcIdx, { char: final.char, w: final.w, wordFinal: true });
        }
        segs.push({ type: 'gap', char: ' ', srcIdx: phs[0].srcIdx, func: prevFunc || phs[0].w?.isFunc, dur: 0, durMul: 1, t0: 0, t1: 0 });
      }
      segs.push(...phs);
      prevWasWord = true;
      prevFunc = !!phs[0].w?.isFunc;
    } else {
      if (!pending) pending = { chars: '', src: tk.src };
      pending.chars += tk.ch;
      prevWasWord = false;
    }
  }
  flushPunct();

  if (segs.length && segs[segs.length - 1].type !== 'pause') {
    segs.push({ type: 'pause', kind: 'period', implicit: true, char: '.', srcIdx: raw.length - 1, dur: 0, durMul: 1, t0: 0, t1: 0 });
  }

  // Якщо фраза складається лише зі службових слів («Yes!», «You?»), наголос на останньому
  let start = 0;
  for (let i = 0; i < segs.length; i++) {
    if (segs[i].type !== 'pause') continue;
    const chunk = segs.slice(start, i).filter(s => s.type === 'ph');
    if (chunk.length && chunk.every(s => s.w?.isFunc)) {
      const w = chunk[chunk.length - 1].w;
      w.isFunc = false;
      const vs = chunk.filter(s => s.w === w && s.isVowel);
      if (vs.length && !vs.some(s => s.isStressed)) vs[vs.length - 1].isStressed = true;
    }
    start = i + 1;
  }
  return segs;
}
