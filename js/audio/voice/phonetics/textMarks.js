// @ позначки в тексті: смайли, *зітхає*, ~шепіт~, обірвані слова
// Short signs a writer puts into a line to say how it is spoken, not what is said:
//   :) ^^  smiling      :(  sad      :D xD  through laughter
//   *зітхає* *sighs* *вздыхает*   a sigh, said as «ех…» / «эх…» / "ahh…"
//   *сміється* *laughs*            a short laugh, «хе-хе»
//   я-я-я, т-т-ти                  stuttering
//   хот— ні                         a word broken off
//   ~~тремтить~~                   a shaking voice (one ~ on each side is a whisper)
// «…» and «?!» are punctuation and reach the phrase as its kind.

const blank = (s) => ' '.repeat(s.length);
const isLetter = (ch) => !!ch && /[\p{L}\p{M}'’ʼ]/u.test(ch);

// Обличчя стоїть окремо, між пробілами чи скраю, тож «A:D» чи «(:» усередині слова лишається як є.
const faces = [
  [/(?<![\p{L}\d])(?:[:;=]-?D+|[xXхХ]D+)(?![\p{L}\d])/gu, 'laughing'],
  [/(?<![\p{L}\d:;=])(?:[:;=]-?\(+|\)+-?:)(?![\p{L}\d])/gu, 'sad'],
  [/(?<![\p{L}\d:;=])(?:[:;=]-?\)+|\(+-?:|\^_*\^)(?![\p{L}\d])/gu, 'joyful'],
];

const sighs = [
  [/\*\s*(?:зітхає|зітхнув|зітхнула|зітхаю|зітх)\s*\*/giu, 'Ех…'],
  [/\*\s*(?:вздыхает|вздохнул|вздохнула|вздыхаю|вздох)\s*\*/giu, 'Эх…'],
  [/\*\s*(?:sighs?|sighing|sighed)\s*\*/giu, 'Ahh…'],
  [/\*\s*(?:сміється|засміявся|засміялася|хихоче)\s*\*/giu, 'Хе-хе,'],
  [/\*\s*(?:смеётся|смеется|засмеялся|засмеялась|хихикает)\s*\*/giu, 'Хе-хе,'],
  [/\*\s*(?:laughs?|laughing|chuckles?|giggles?)\s*\*/giu, 'Heh heh,'],
];

// Repeats said on purpose are words of their own: ой-ой-ой, так-так, ха-ха, ні-ні.
const meant = /^(?:о[йх]|а[йх]|у[хф]|е[хй]|ну|так|ага|угу|ні|не|да|нет|ля|ла|бла|тук|кап|цок|тік|oh|no|la|ta|tick|bla|yeah|yes|ho|ha|he|hi|hee|heh|ха|хе|хі|хи|хо|ги|гі)$/iu;

/** Читає знаки репліки й повертає її готовою до вимови. */
export function readTextMarks(source) {
  let text = source, mood;
  for (const [re, word] of sighs) text = text.replace(re, word);
  for (const [re, feeling] of faces) text = text.replace(re, m => { mood ??= feeling; return blank(m); });

  // ~~…~~ тремтить. Самі знаки стають пробілами, щоб одинарний ~ шепоту їх не побачив.
  const tremble = new Set();
  text = text.replace(/~~([^~]+)~~/gu, (m, inner, at) => { for (let k = 0; k < inner.length; k++) tremble.add(at + 2 + k); return '  ' + inner + '  '; });

  // хот— ні: a dash right after a letter, followed by a space, an end or a stop, breaks the word off.
  const cut = new Set();
  for (const m of text.matchAll(/[\p{L}\p{M}'’ʼ]+(?=[—–-](?:\s|$|[.,!?…]))/gu)) for (let k = 0; k < m[0].length; k++) cut.add((m.index ?? 0) + k);

  // я-я-я, т-т-ти: усі частини, крім останньої, короткі й починають останню.
  const stutter = new Map();
  text = text.replace(/[\p{L}\p{M}'’ʼ]+(?:-[\p{L}\p{M}'’ʼ]+)+/gu, (m, at) => {
    if (isLetter(text[at - 1])) return m;
    const parts = m.split('-'), last = parts.at(-1).toLowerCase(), first = parts[0].toLowerCase();
    const starts = parts.slice(0, -1).every(p => p.length <= 3 && p.toLowerCase() === first && last.startsWith(first));
    if (!starts || (parts.length < 3 && first.length >= last.length) || parts.every(p => meant.test(p))) return m;
    let k = at;
    parts.forEach((p, i) => { for (let j = 0; j < p.length; j++) stutter.set(k + j, i < parts.length - 1 ? 'part' : 'word'); k += p.length + 1; });
    return parts.join(' ');
  });
  // Обличчя чи знак у самому кінці лишає пробіли, а рядок із пробілом у кінці втратив би останню паузу.
  return { text: text.replace(/\s+$/u, ''), mood, cut, stutter, tremble };
}

/** Короткий смішок у репліці крізь сміх, щоб чути було сам сміх, а не лише його сліди. */
export function withChuckle(text, lang) {
  const chuckle = lang === 'en' ? 'heh heh' : 'хе-хе';
  // Сміх проривається після першої частини речення: люди сміються з того, що щойно сказали.
  const comma = text.search(/[,—–:;](?=\s*[\p{L}\d])/u);
  if (comma > 0 && comma < text.length - 6) return text.slice(0, comma + 1) + ' ' + chuckle + ',' + text.slice(comma + 1);
  return (lang === 'en' ? 'Heh heh' : 'Хе-хе') + ', ' + text.replace(/^\s+/u, '');
}

// Laughter written as words: ха-ха, хі-хі, хех, haha, heh.
const laughWords = /(?:^|[^\p{L}])(?:(?:[хx][аaеeіiиh][-‑ ]?){2,}[хx]?|хех|(?:hah?|heh|hih)(?:[-‑ ]?ha|[-‑ ]?he|[-‑ ]?hi)+|heh)(?!\p{L})/giu;
/** Чи вже сміється репліка словами. */
export const hasLaugh = (text) => text.toLowerCase().search(laughWords) >= 0;
