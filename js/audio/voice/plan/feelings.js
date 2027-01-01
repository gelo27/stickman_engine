// @ почуття, які видно з самих слів: сміх, сльози, страх, злість
import { readTextMarks } from '../phonetics/textMarks.js';

// Слова, які прямо називають почуття. Слово й голос не мають сперечатись, тож вони важливіші за настрій теми.
// Слова з буденним значенням («досить добре», «хватит ли») рахуємо лише в сердитому звороті.
const cues = [
  ['scared', /(?:^|[^\p{L}])(?:бою(?:ся|сь)|страшно|рятуйте|лишенько|жах|спасите|ужас|(?:i'?m|i am) (?:so )?(?:scared|afraid|frightened)|terrified)(?!\p{L})/u],
  ['angry', /(?:^|[^\p{L}])(?:досить\s*!|(?:вже|з мене) досить|досить вже|відчепис[ья]|набридло|дратує|як ти смієш|геть звідси|злюся|хватит\s*!|(?:с меня|уже) хватит|хватит уже|отстань|надоело|бесит|как ты смеешь|убирайся|злюсь|(?:that'?s )?enough\s*!|enough (?:already|of this)|how dare|leave me alone|get out|(?:i'?m|i am) (?:so )?angry|so annoying)(?!\p{L})/u],
];
// Записаний сміх («Ха-ха, ну ти й диванчик!») забарвлює й решту фрази. Сльози впізнаємо лише названі.
const laugh = /(?:^|[^\p{L}])(?:(?:[хx][аaеeіiиh][-‑ ]?){2,}[хx]?|(?:hah?|heh|hih)(?:[-‑ ]?ha|[-‑ ]?he|[-‑ ]?hi)+)(?!\p{L})/giu;
const tears = /(?:^|[^\p{L}])(?:крізь сльози|ридаю|схлип\p{L}*|сквозь сл[её]зы|рыдаю|всхлип\p{L}*|(?:i'?m|i am) crying|sobs?|sobbing)(?!\p{L})/u;

/** Почуття, яке називає фраза, або undefined. */
export function feltIn(text) {
  const face = readTextMarks(text).mood; if (face) return face; // намальована усмішка — найпряміша підказка
  const plain = text.toLowerCase().replace(/[’`]/g, "'").replace(/\u0301/g, '');
  if (tears.test(plain)) return 'crying';
  if (plain.search(laugh) >= 0 && /\p{L}{2,}/u.test(plain.replace(laugh, ' '))) return 'laughing';
  return cues.find(([, re]) => re.test(plain))?.[0];
}
