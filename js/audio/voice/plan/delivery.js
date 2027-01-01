// @ подача: мелодія розмови, наголошені слова, паузи й темп фрази залежно від тону
import { interpolatePitch, ukrainianMelody, ukrainianQuestionWord } from './ukMelody.js';

// Тон — як саме кажуть фразу. Півтони від середини голосу: початок, підхід, вершина, спад, кінець (для англійської та вигуків).
const contours = {
  statement: [0.3, -1, 4, -0.8, -3], doubt: [-0.7, -2, 2.8, 0.4, 2], wonder: [2, -0.5, 5.8, 1, -2], sigh: [-0.6, -1, 1.3, -2, -4],
  invite: [1, -1.2, 4.3, 0.3, 1.4], echo: [-1, -1.5, 5.1, 2, 0.7], eager: [2, 0.1, 4.1, -0.6, -2.4], hesitate: [-1.2, -2, 0.9, -0.6, -2.6],
  tease: [0.4, -1, 4.6, 1, -2], proud: [1, -1, 5, 0.3, -2], agree: [0.3, -0.8, 4.3, -0.4, -2.7], gentle: [0.2, -0.8, 2.3, -0.5, -1.8],
  continuation: [0.2, -0.6, 2, 0.5, 1], question: [0.5, -1.2, 3.4, 0.6, 1.8],
};
// Українська мелодія йде за самим реченням, а тон лише міняє розмах (range), висоту (shift) і закінчення (end).
export const TONES = {
  statement: { range: 1, shift: 0, end: 0 }, doubt: { range: 0.86, shift: -0.2, end: 0.8 }, wonder: { range: 1.22, shift: 0.5, end: 0 },
  sigh: { range: 0.7, shift: -0.8, end: -0.3 }, invite: { range: 1.02, shift: 0.2, end: 0.3 }, echo: { range: 1.08, shift: 0.2, end: 0.2 },
  eager: { range: 1.12, shift: 0.5, end: 0.2 }, hesitate: { range: 0.78, shift: -0.4, end: 0.5 }, tease: { range: 1.1, shift: 0.2, end: 0.3 },
  proud: { range: 1.1, shift: 0.3, end: 0 }, agree: { range: 1, shift: 0.2, end: 0 }, gentle: { range: 0.86, shift: 0, end: 0.3 },
};
// Який тон у якого настрою, якщо фраза не назвала свого
const usual = { joyful: 'tease', tender: 'gentle', excited: 'eager', surprised: 'wonder', confused: 'doubt', sad: 'sigh', laughing: 'tease', crying: 'sigh' };
const weak = new Set('я ти він вона ми ви вони мені тобі це на у в і й а за о з із до тут ще але чи ты он она мы вы они мне тебе это и к с из от но ли i you he she we it on at the a to in and or for is was have'.split(' '));
const askingVerb = /..([еєиї]мо|[еєиї]мося|[еєиї]те|[еєиї]ш|[еєиї]шся)$/; // «Порибалимо?», «Хочеш?» питає про саму дію
const linkWord = /^(і|й|та|або|що|щоб|бо|коли|де|як|яка|який|яке|які|на|в|у|з|із|зі|до|для|від|біля|після|через|про|за|під|над|перед|без)$/;

function phraseTone(ph, tone) {
  if (ph.kind === 'comma') return tone === 'hesitate' ? tone : 'continuation';
  if (ph.kind === 'ellipsis') return tone === 'sigh' ? tone : 'hesitate';
  if (ph.kind === 'surprised_question') return 'echo';
  if (ph.kind === 'question') return ph.wh ? tone === 'tease' ? tone : 'statement' : ['invite', 'echo', 'doubt'].includes(tone) ? tone : 'question';
  if (ph.kind.startsWith('excl') && tone === 'statement') return 'eager';
  return tone === 'invite' || tone === 'echo' ? 'gentle' : tone;
}

/** Вдих посередині довгого шматка без розділових знаків. */
function longPhraseBreath(words, start, end) {
  let best = -1, distance = Infinity;
  for (let i = start + 2; i + 3 <= end; i++) {
    if (words[i].isFunc || linkWord.test(words[i].text) || !linkWord.test(words[i + 1].text)) continue; // прийменник не відриваємо від слова
    const d = Math.abs(i + 0.5 - (start + end) / 2); if (d < distance) { best = i; distance = d; }
  }
  return best;
}

const plainWords = text => text.toLowerCase().replace(/[\u0301’']/g, '').match(/\p{L}+/gu) ?? [];

/** «віднесеш» згадує «віднесу», «яблуко» — «яблуком». */
function sameWord(a, b) {
  if (a === b) return true; const long = Math.max(a.length, b.length), short = Math.min(a.length, b.length); if (short < 3 || long - short > 3) return false;
  let shared = 0; while (shared < short && a[shared] === b[shared]) shared++; return shared === short && long - short === 1 || shared >= Math.max(4, long * 0.65);
}

// Які слова фрази головні, які вже були в попередній репліці, де вдихнути. previous — на що відповідаємо.
function planWords(segments, previous, hesitant, emphasis) {
  const words = [], boundaries = new Map(), breaths = new Set(), ukrainian = segments.some(s => s.w && /[а-яіїєґ]/u.test(s.w.text));
  for (const s of segments) { if (s.w && words.at(-1) !== s.w) words.push(s.w); if (s.type === 'pause') boundaries.set(words.length - 1, s.kind ?? 'period'); }
  const heard = plainWords(previous), isGiven = t => heard.some(word => sameWord(word, t)), mentioned = [], result = [];
  const who = /(?:^|[^\p{L}])(?:хто|кто|who)(?!\p{L})/u.test(previous), where = /(?:^|[^\p{L}])(?:де|куди|звідки|где|куда|where)(?!\p{L})/u.test(previous);
  for (let i = 0, start = 0; i < words.length; i++) {
    const next = words[i + 1]?.text, clause = i - start >= 2 && !boundaries.has(i + 2) && /^(але|щоб|бо|якщо|чи|поки|тоді|но|чтобы|если|пока|but|because|if|or|before)$/.test(next);
    if (!boundaries.has(i) && i + 2 < words.length && !boundaries.has(i + 1) && clause) { if (ukrainian) breaths.add(i); else boundaries.set(i, 'light'); }
    const kind = boundaries.get(i); if (!kind) continue;
    if (ukrainian && i - start >= 7 && ![...breaths].some(b => b >= start && b < i)) { const breath = longPhraseBreath(words, start, i); if (breath >= 0) breaths.add(breath); }
    const asks = kind === 'question' && !ukrainianQuestionWord(words.slice(start, i + 1)), alternative = asks && words.slice(start + 1, i).some(w => w.text === 'чи');
    let focus = -1, best = -Infinity;
    for (let j = start; j <= i; j++) {
      const w = words[j], t = w.text, before = words[j - 1]?.text; if (w.focus) { focus = j; break; }
      const subject = /^(я|ти|ми|він|вона|вони|ви|ты|мы|он|она|они|вы|i|we|he|she|they|you)$/.test(t), actor = who && subject, contrast = /^(але|а|зате|но|зато|but|instead)$/.test(before);
      if ((!actor && !(contrast && subject) && (w.isFunc || weak.has(t))) || w.reaction) continue;
      let score = isGiven(t) ? -2 : 0; if (actor) score = 8; if (contrast && (!ukrainian || subject)) score = 4;
      if (where && /^(на|у|в|до|біля|з|із|около|in|at|by|to|from)$/.test(before)) score = 6;
      if (ukrainian && asks && !alternative) { if (j - start < 2 && askingVerb.test(t)) score += 3; if (/^(є|маєш|маєте|можна)$/.test(before)) score += 4; }
      if (score >= best) { best = score; focus = j; }
    }
    // відповідь, що повторює питання, тисне на нове слово
    const narrow = ukrainian && (best >= 3 && !asks || words.slice(start, i + 1).some((w, j) => j + start !== focus && !w.isFunc && !weak.has(w.text) && isGiven(w.text)));
    for (let j = start; j <= i; j++) {
      const w = words[j], primary = j === focus, plain = !w.isFunc && !weak.has(w.text), light = !primary && !plain, hold = hesitant && j === 0 && !primary;
      const old = ukrainian && !primary && plain && (isGiven(w.text) ? 0.45 : mentioned.some(word => sameWord(word, w.text)) ? 0.7 : 0);
      const scale = hold ? 1.19 : ukrainian ? primary ? 1 + (emphasis - 1) * 0.45 : light ? 0.86 : old ? 0.88 : 0.96 : primary ? emphasis : light ? 0.84 : j < focus ? 0.88 : 0.94;
      result.push({
        focus: primary, prominence: light ? 0.3 : old ? old : primary && narrow ? 1.35 : breaths.has(j) ? 1.2 : 1,
        vowels: { stressed: scale, unstressed: primary ? 0.98 : scale, phraseFinal: hold ? 1.19 : primary ? ukrainian ? 1.06 : 1.12 : 1.02 },
        gapAfter: light ? 0.72 : primary ? ukrainian ? 1 : 1.3 : hesitant && j === start && i - start >= 3 ? 2.1 : 1,
        pauseAfter: breaths.has(j) ? 0.065 : !ukrainian && j === focus - 1 && j > start && !light && !breaths.has(j - 1) ? 0.052 : j !== i ? undefined : kind === 'light' ? 0.075 :
          kind === 'comma' && start === 0 && i === 0 ? hesitant ? 0.29 : 0.13 : undefined,
      });
    }
    for (const w of words.slice(start, i + 1)) if (!w.isFunc && !weak.has(w.text)) mentioned.push(w.text);
    start = i + 1;
  }
  return result;
}

/** Подача однієї фрази. mood — настрій, tone — тон (як не задано, береться з настрою), previous — на що відповідає,
 * take — випадкове число −1…1 (та сама фраза щоразу звучить трохи інакше), energy — стале число людини, lively — наскільки вона жвава. */
export function delivery({ mood, tone: own, previous = '', take = 0, energy = 0, lively = 0, pitch = 0, speed = 1 }) {
  const tone = own ?? usual[mood] ?? 'statement', slow = tone === 'sigh' || tone === 'hesitate' || tone === 'doubt', bright = tone === 'tease' || tone === 'eager', range = (bright ? 1.04 : 1) + lively * 0.14 + take * 0.045;
  return {
    intent: mood, pitch: pitch + take * 0.1, opening: slow ? -0.45 : take * 0.35, speed: speed * ((slow ? 0.94 : bright ? 1.06 : 1) + energy * 0.03 + take * 0.014),
    pauseScale: 1 - energy * 0.105 - take * 0.03 + (slow ? 0.12 : 0), intonation: (slow ? 0.88 : bright ? 1.06 : 0.99) + energy * 0.075 + lively * 0.08,
    planWords: segments => planWords(segments, previous, slow, 1.13 + energy * 0.035),
    melody: (phrases, index, prominence) => { const m = TONES[tone]; return ukrainianMelody(phrases, index, { ...m, range: m.range * range, take }, prominence); },
    shape(phrases, cr, base, f0, av) {
      for (const ph of phrases) {
        const v = ph.nucleus; if (!v || ph.t1 <= ph.t0 || v.dur <= 0) continue; const english = ph.lang === 'en';
        if (!english && !ph.segs.some(s => s.w?.reaction)) { // висота вже готова: лише підтримати головний склад і дати фразі осісти
          const middle = v.t0 + v.dur * 0.45;
          for (let i = Math.ceil(ph.t0 * cr); i < ph.t1 * cr; i++) { const t = i / cr, accent = Math.exp(-(((t - middle) / 0.12) ** 2)), fade = Math.max(0, Math.min(1, (t - middle) / 0.3)); av[i] = Math.min(1.5, av[i] * 10 ** ((1.1 * accent - fade * (slow ? 1.8 : 1)) / 20)); }
          continue;
        }
        const rising = english && ph.kind === 'question' && !ph.wh && !v.w?.reaction, peak = v.t0 + v.dur * ((rising ? 0.36 : slow ? 0.68 : bright ? 0.42 : 0.53) + take * 0.05);
        const [start, low, high, release, end] = contours[phraseTone(ph, tone)], points = [[ph.t0, start]];
        if (rising) { const last = ph.segs.find(s => s.isFinalVowel) ?? v; points.push([peak, low * 0.75], [last.t1, 1.4 + end * 0.65]); } // англійське питання: низький наголос і підйом
        else { if (peak - ph.t0 > 0.15) points.push([Math.max(ph.t0 + 0.05, peak - 0.155), low]); points.push([peak, high]); if (ph.t1 - peak > 0.27) points.push([peak + 0.19, release]); points.push([ph.t1, end]); }
        for (let i = Math.ceil(ph.t0 * cr); i < ph.t1 * cr; i++) {
          const t = i / cr, near = Math.max(0, 1 - Math.max(0, Math.abs(t - peak) - 0.18) / 0.55), mix = (0.36 + 0.38 * near) * (english ? 0.84 : 1), original = 12 * Math.log2(f0[i] / base);
          f0[i] = Math.min(600, Math.max(50, base * 2 ** ((original + mix * (interpolatePitch(points, t) * range - original)) / 12)));
          const emphasis = Math.exp(-(((t - peak) / 0.115) ** 2)), fade = Math.max(0, Math.min(1, (t - peak) / 0.24)); av[i] = Math.min(1.5, av[i] * 10 ** ((2.45 * emphasis - fade * (slow ? 2.3 : 1.25)) / 20));
        }
      }
    },
  };
}
