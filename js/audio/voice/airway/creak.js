// @ скрипучий голос наприкінці фраз
import { random } from './dsp.js';
import { isRest } from './phrase.js';
import { isCall, isLaugh, isHeld, isScream } from './calls.js';
// Фраза, що спадає, часто закінчується скрипом: зв'язки слабнуть, змикаються жорстко й сходяться рідко й нерівно,
// десь удвічі рідше, ніж у голосі перед тим. Живі люди так закінчують більшість розмовних речень
// (CREMA-D, чоловіки й жінки однаково: три кінці з чотирьох), а коли читають уголос — значно рідше (Lada: один із восьми).

export const creak = {
  // Яка частка спадних кінців фраз скрипить, для низького й високого голосу, за мовою.
  often: { en: [0.45, 0.3], uk: [0.25, 0.15], ru: [0.25, 0.15] }, low: 224, high: 444,
  // Як цю частку змінює настрій репліки.
  mood: { sad: 1.6, quiet: 1.4, tender: 1.15, sarcastic: 1.2, bouncy: 0.5, excited: 0, surprised: 0, confused: 0, scared: 0, whisper: 0, laughing: 0, crying: 1.5 },
  length: [0.05, 0.09], into: 0.025, // Скільки секунд скрипу перед кінцем голосу (згасання після нього теж скрипить) і за скільки слабнуть зв'язки.
  fall: 1, // На скільки півтонів кінець має лежати нижче за середину фрази: підйом у кінці — це питання, воно не скрипить.
  // У зв'язках: висота проти голосу перед скрипом, нерівність проміжків, неоднаковість імпульсів, наскільки щільніше змикаються.
  pitch: 0.48, uneven: 0.22, unequal: 0.35, closed: 0.16,
};

const ease = x => { x = Math.min(1, Math.max(0, x)); return x * x * (3 - 2 * x); };
const voicedTail = s => s.type === 'ph' && (s.isVowel || 'NLT'.includes(s.c));

/** Як глибоко кожна мить фрази занурилась у скрип, 0..1, у часі кривих. Якщо скрипу немає — undefined. */
export function creakCurve(segs, f0, cr, N, { lang = 'uk', basePitch, style, seed }) {
  const [low, high] = creak.often[lang] ?? creak.often.uk, x = Math.min(1, Math.max(0, (basePitch - creak.low) / (creak.high - creak.low)));
  const share = (low + (high - low) * x) * (creak.mood[style] ?? 1);
  if (share <= 0) return undefined;
  const next = random(seed), curve = new Float32Array(N), log = t => Math.log2(f0[Math.min(N - 1, Math.max(0, Math.round(t * cr)))]);
  let start = 0, any = false;
  segs.forEach((s, i) => {
    if (!isRest(s) || i === 0) return;
    const phrase = segs.slice(start, i), vowels = phrase.filter(v => v.isVowel);
    start = i + 1;
    const chance = (next() + 1) / 2, last = vowels.at(-1);
    if (!last || chance >= share) return;
    if (isCall(last) || isLaugh(last) || isHeld(last) || isScream(last) || last.shouted || last.filler || last.whisper || last.whispered || last.cut || last.trails || last.sigh || last.outraged) return;
    // Голос закінчується останнім голосним або м, н, л, р одразу за ним.
    let end = last.t1;
    for (const n of phrase.slice(phrase.indexOf(last) + 1)) { if (!voicedTail(n)) break; end = n.t1; }
    const middle = vowels.map(v => log((v.t0 + v.t1) / 2)).sort((a, b) => a - b)[vowels.length >> 1];
    if (12 * (middle - log(Math.max(last.t0, end - 0.03))) < creak.fall) return;
    const span = creak.length[0] + (creak.length[1] - creak.length[0]) * (next() + 1) / 2, from = Math.max(last.t0 + 0.03, end - span);
    for (let k = Math.max(0, Math.floor((from - 0.01) * cr)); k < Math.min(N, Math.ceil((end + 0.15) * cr)); k++) curve[k] = Math.max(curve[k], ease((k / cr - from) / creak.into));
    any = true;
  });
  return any ? curve : undefined;
}
