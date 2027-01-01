// @ крик: що змінюється, коли людина кричить
import { isScream, isLaugh } from './calls.js';
// Два знаки оклику: речення кричать. Крик — це не гучніший запис спокійного голосу. Висота підіймається й лишається
// вгорі, щелепа опускається, зв'язки змикаються різко, тож найбільше виграють обертони, а голосні тримаються довше.

// Півтони вгору, скільки лишається від осідання мелодії, дБ, розкритість зв'язок, обертони, подих і щелепа проти звичайної
// мови, довжини наголошених та інших голосних, висота, вище якої голос майже не лізе,
// і найвища хвиля, яку обмежувач бере чисто.
export const shout = { height: 4.5, accent: 1.3, sink: 0.45, loud: 5, tight: 0.9, bright: 1.02, breath: 0.4, jaw: 1.12, stressed: 1.3, vowel: 1.12, close: 0.35, ceiling: 5, peak: 0.98 };

// Ніхто не кричить «тсс», зітхання чи мугикання.
const quiet = new Set(['shush', 'scoff', 'sigh', 'hum']);

/** Позначає кожен звук викрикнутого речення, назад до кінця попереднього. */
export function markShouts(segs) {
  if (!segs.some(s => s.shout)) return segs;
  let loud = false;
  return segs.toReversed().map(s => {
    if (s.type === 'pause' && (s.shout || s.kind !== 'comma')) loud = Boolean(s.shout);
    return loud && s.type === 'ph' && !quiet.has(s.w?.reaction?.style) && !isScream(s) ? { ...s, shouted: true } : s;
  }).toReversed();
}

/** На скільки довше триває викрикнутий звук. Сміх тримає власний ритм. */
export const shoutLength = s => !s.shouted || !s.isVowel || isLaugh(s) ? 1 : s.isStressed ? shout.stressed : shout.vowel;
