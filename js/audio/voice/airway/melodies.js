// @ мелодії речень для англійської та російської
// Sentence tunes of English and Russian: semitones around the middle of the voice at the beginning,
// centre and end of a vowel. "asking" is a question that names what it asks for (what, где) or ends a choice.

// Англійські розповідні речення й коми виміряно на двох американських дикторах (CMU ARCTIC, slt і bdl, сорок речень).
// Наголос там голосу майже не підіймає: голосний починається високо, трохи осідає, і все речення котиться вниз.
// Саме через стрибок на кожному наголосі голос звучить як машина. Питань у записах немає, тож вони зберігають
// описані в літературі підйоми (ToBI) на слові, яке питає, а дорога до нього така сама спокійна.
const en = {
  statement: { start: [1.4, 1.2, 1.2], first: [1.6, 1.4, 1.3], accent: [1, 0.6, 0.2], valley: [0.3, 0.1, -0.2],
    nucleus: [0.2, -0.2, -0.9], nucleusLast: [-0.4, -1.4, -2.9], after: [-1.4, -1.8, -2.2], afterLast: [-3, -3.7, -4.2] },
  exclaim: { start: [1.5, 1.5, 1.6], first: [2.5, 2.7, 2.2], accent: [1.6, 1.5, 0.8], valley: [0.6, 0.4, 0],
    nucleus: [2, 2, -0.2], nucleusLast: [2.2, 1, -3.4], after: [-1.8, -2.6, -3.2], afterLast: [-3.2, -4.2, -5] },
  asking: { start: [1.8, 1.8, 1.9], first: [2.6, 2.6, 1.9], accent: [1.1, 0.8, 0.3], valley: [0.4, 0.1, -0.3],
    nucleus: [1, 1, -0.8], nucleusLast: [1.2, 0, -3], after: [-1.8, -2.4, -3], afterLast: [-3, -3.9, -4.6] },
  question: { start: [1, 0.9, 0.8], first: [1.2, 1, 0.6], accent: [0.4, 0.2, -0.1], valley: [0.1, -0.2, -0.4],
    nucleus: [-1.2, -0.9, 0.7], nucleusLast: [-1.3, 0.5, 4.4], after: [1.6, 2.4, 3], afterLast: [2.8, 4, 5.6] },
  comma: { start: [1.8, 1.4, 1.3], first: [1.8, 1.5, 1.4], accent: [1.3, 0.9, 0.6], valley: [1.2, 0.9, 0.6],
    nucleus: [1.4, 1, 0.5], nucleusLast: [1.2, -0.3, 0.4], after: [-0.2, -0.5, -0.4], afterLast: [-1, -1, -0.2] },
};

// Російська за Бризгуновою: ІК-1 — розповідь, ІК-2 — питання з питальним словом, ІК-3 — питання «так чи ні», увесь зміст
// якого в різкому підйомі на одному наголошеному голосному, менший підйом перед комою, ІК-5 — вигуки.
const ru = {
  statement: { start: [0.2, 0.4, 0.7], first: [1.8, 3, 2.6], accent: [0.9, 1.5, 1], valley: [0.3, 0, -0.4],
    nucleus: [0.8, -0.6, -3], nucleusLast: [0.6, -1.2, -4.8], after: [-3.8, -4.6, -5.2], afterLast: [-4.6, -5.6, -6.4] },
  exclaim: { start: [0.6, 1, 1.6], first: [2.8, 4.6, 4.2], accent: [2, 2.8, 2.3], valley: [1.6, 1.4, 1],
    nucleus: [2.6, 2.6, -0.8], nucleusLast: [2.8, 1.4, -3.8], after: [-2.8, -4, -4.8], afterLast: [-4, -5.2, -6.2] },
  asking: { start: [1.4, 1.8, 2.4], first: [3, 4.4, 3.4], accent: [0.8, 1.3, 0.8], valley: [0.4, 0, -0.4],
    nucleus: [1.8, 1.6, -1.2], nucleusLast: [1.8, 0.4, -3.6], after: [-2.8, -3.8, -4.4], afterLast: [-3.8, -4.8, -5.6] },
  question: { start: [0.2, 0.2, 0.2], first: [0.8, 1.3, 0.9], accent: [0.2, 0.5, 0.2], valley: [0, -0.3, -0.6],
    nucleus: [0.4, 3.8, 6.2], nucleusLast: [0, 3.2, 5.2], after: [-0.4, -2.2, -3], afterLast: [-2.6, -3.8, -4.4] },
  comma: { start: [0.3, 0.5, 0.7], first: [1.6, 2.6, 2.2], accent: [0.9, 1.4, 1], valley: [0.4, 0.1, -0.2],
    nucleus: [0.6, 2.6, 3.6], nucleusLast: [0.6, 2, 3.2], after: [1.4, 0.4, -0.2], afterLast: [0.2, -0.6, -1] },
};

// Де планувальник у середньому ставить центр тих самих складів: за вісімдесятьма записаними фразами кожної мови.
const planned = {
  en: {
    statement: { start: 1.5, first: 3.7, accent: 0.2, valley: -0.1, nucleus: 7.3, nucleusLast: 5.1, after: -4.4, afterLast: -8.8 },
    exclaim: { start: 2.7, first: 1.8, accent: -2, valley: -0.9, nucleus: 9.3, nucleusLast: 4.7, afterLast: -5.6 },
    asking: { start: 2.3, first: 3.7, accent: 1.8, valley: 1.5, nucleus: 7.7, after: -3.7, afterLast: -7.2 },
    question: { start: 1.3, first: 2.5, accent: 0.1, valley: -1.1, nucleus: -2.8, nucleusLast: 0.7, after: 4.8, afterLast: 8.9 },
    comma: { start: -0.9, first: 2, accent: -0.3, valley: -0.2, nucleus: 3.8, nucleusLast: 4.2, afterLast: 3.4 },
  },
  ru: {
    statement: { start: 2.7, first: 3.7, accent: 0.9, valley: -0.5, nucleus: 5, nucleusLast: 0.7, after: -8.3, afterLast: -13.7 },
    exclaim: { start: 1.1, first: 2.3, valley: 1.1, nucleus: 8.4, nucleusLast: 6.4, after: -6, afterLast: -6.9 },
    asking: { start: 0.9, first: 4.1, accent: 1.5, valley: 0.9, nucleus: 7, nucleusLast: 1.5, afterLast: -10 },
    question: { start: 2.9, first: 3.4, accent: 0.9, valley: 0.5, nucleus: 8.7, nucleusLast: 13.2, after: -2.6, afterLast: -5.8 },
    comma: { start: -0.4, first: 1.1, accent: -1.9, valley: -2.3, nucleus: 4, nucleusLast: 2.4, after: 1.9, afterLast: 4.3 },
  },
};

// У таблицях — рівне читання. Ці два молоді голоси говорять жвавіше.
const wider = table => Object.fromEntries(Object.entries(table).map(([kind, roles]) =>
  [kind, Object.fromEntries(Object.entries(roles).map(([role, bend]) => [role, bend.map(v => v * 1.3)]))]));

export const melodies = { en: { live: wider(en), planned: planned.en }, ru: { live: wider(ru), planned: planned.ru } };

/** Як мова веде мелодію. sink: скільки півтонів утрачають уздовж фрази наголоси й склади між ними,
 * free: наскільки склад випадково відходить від таблиці й скільки з того передає наступному.
 * У живому читанні не всі наголоси однакові (виміряно на тих самих записах). */
export const carriage = { en: { sink: 2.4, free: 1.1, pass: 0.35 } };
