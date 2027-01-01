// @ вигуки й крики: як їх упізнати серед звуків фрази
// Calls, laughter and drawn-out words (ага, хахаха, дууууже). Their tune and timing are gestures of their
// own, so the rules measured on ordinary sentences must not flatten or shorten them.

export const isCall = s => Boolean(s?.w?.reaction);
export const isLaugh = s => s?.w?.reaction?.style === 'laugh';
/** Голосний, який усередині звичайного слова написали багатьма літерами. */
export const isDrawn = s => s.isVowel && s.durMul >= 1.6 && !isCall(s);
/** «Ааааа!» окремо — це крик. Три літери або без знака оклику — лише подив чи роздум. */
export const isScream = s => Boolean(s.isVowel && s.repeatSrc?.length >= 4 && /excl/.test(s.phraseKind ?? '') && /^([аеіиaei])\1+h*$/u.test(s.w?.text ?? ''));
// На скільки півтонів вище за звичний голос, на скільки дБ гучніше за звичайний голосний і як щільно стиснуті зв'язки.
export const scream = { height: 8, loud: 5, tight: 0.8, bright: 1.6 };
/** Голос одразу стрибає вгору, тримається з легкою напругою й обривається вниз. */
export const screamTune = (x, seconds) => {
  const up = Math.min(1, x * seconds / 0.09), down = Math.max(0, (x - 0.72) / 0.28);
  return scream.height * (0.45 + 0.55 * up * (2 - up)) + 0.8 * Math.sin(Math.PI * Math.min(1, x * 1.2)) - 5 * down * down;
};
export const isHeld = s => s.isVowel && !isLaugh(s) && (isDrawn(s) || (isCall(s) && s.t1 - s.t0 > 0.2));
/** Зберігає довжину, яку дав планувальник. */
export const keepsTime = s => isCall(s) || isDrawn(s);
export const isLaughBreath = s => isLaugh(s) && (s.key === 'х' || s.key === 'г' || s.key === 'hh');

/** Marks the sound that carries a word without vowels: ммм, бррр, тссс. */
export function markCarriers(segs) {
  for (const s of segs) if (isCall(s) && !s.isVowel && s.t1 > s.t0 && s.isReactionCore && !segs.some(v => v.isVowel && v.w?.text === s.w.text)) s.carries = 'NLT'.includes(s.c) ? 'hum' : 'hiss';
}
