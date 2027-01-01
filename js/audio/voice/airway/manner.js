// @ манера: як настрій змінює голос
import { isCall, isLaugh } from './calls.js';
import { random } from './dsp.js';
// What makes a line sound spoken by somebody rather than read out: "е-е…" while thinking, the word the speaker means (*завтра*), quick small words, a smile or sadness on the lips and
// a whisper (~тихо~).

const ease = x => { x = Math.min(1, Math.max(0, x)); return x * x * (3 - 2 * x); };

export const manner = {
  // Малі слова проминають швидше. Позначене слово довше, вище й сильніше, а те, що за ним, лишається низьким.
  light: 0.9, stress: 1.16, rise: 3, peak: 5, fall: 1.6, effort: 1.6, loud: 2, after: 2.5, weaker: 2.5,
  // Звук роздуму: секунди його голосного й м, півтони під голосом, дБ і наскільки голосний зсувається до середини.
  filler: { vowel: 0.36, hum: 0.26, pitch: -1.6, sink: 0.9, effort: -2.5, blur: 0.35 },
  // Шепіт: дБ проти голосу й сила повітря.
  whisper: { loud: -8, air: 2.6, hue: [5, 5, 4, 1.5, -1, -2.5, -3.5, -4] },
};

// Губи й гортань для кожного виду реплік. Розтягнуті губи вкорочують рот (smile > 0), випнуті губи й низька
// гортань подовжують його; bright: обертони, air: подих у голосі, lax: розкритість зв'язок.
const faces = {
  bouncy: { smile: 0.04, bright: 1.05 }, excited: { smile: 0.05, bright: 1.08 }, tender: { smile: 0.025, air: 1.15 },
  sarcastic: { smile: 0.02 }, sad: { smile: -0.035, bright: 0.86, air: 1.35, lax: 0.04 }, quiet: { smile: -0.02, bright: 0.92, air: 1.2 },
  // Гнів і страх, виміряні на акторах CREMA-D, чию емоцію слухачі впізнали з самого голосу, проти спокійного запису
  // того ж речення тим самим актором. lift: на скільки півтонів підіймається весь голос (менше, якщо він уже високий),
  // range: скільки лишається від розмаху мелодії, loud: дБ, pop: сила вибухів, tremble: півтони швидкого тремтіння
  // переляканого голосу, hue: дБ на смугу BANDS для кожного голосного. Яскравість треба задавати саме через hue:
  // вирівнювач вертає кожному складові його забарвлення, хай би що робило джерело.
  // Гнів: стиснуті зв'язки, піднятий жорсткий голос і сильні приголосні.
  angry: { lift: 5, loud: 3, lax: -0.1, pop: 1.3, hue: [-2, -1.5, -0.5, 2.5, 3.5, 3.5, 3, 2] },
  // Страх: високо, вузько й трохи тремтливо, але майже не яскравіше за спокійну мову.
  scared: { lift: 7, range: 0.75, loud: 2, air: 1.1, tremble: 0.18 },
  // Крізь сміх: з усмішкою, вище й з подихом. Самі поштовхи сміху — у through.js.
  laughing: { smile: 0.05, lift: 3, range: 1.15, air: 1.3, bright: 1.05 },
  // Крізь сльози: опущені кутики губ, вищий, тремтливий, темніший голос із подихом.
  crying: { smile: -0.04, lift: 4, range: 1.2, air: 1.4, lax: 0.05, loud: -1, tremble: 0.45, hue: [1, 1, 0, -1, -2, -2, -2, -2] },
};
export const faceOf = style => faces[style] ?? {};
const highVoice = basePitch => Math.min(1, Math.max(0, (basePitch - 224) / 220));

const plainText = w => (w?.text ?? '').toLowerCase().replace(/[-‑–]/g, '');
// е-е, еее, ееем, э-э, uh, um, erm. «Ну» counts only when it trails off: «Ну… добре».
const thinking = /^(?:[еэ]+м*|u+h+|u+m+|e+r+m*|a+h*m+)$/u;
const isFiller = (s, after) => s.type === 'ph' && Boolean(s.w) && (thinking.test(plainText(s.w)) || (/^н[уy]+$/u.test(plainText(s.w)) && after?.kind === 'ellipsis'));

/** Позначає звуки роздуму й слово, яке виділив автор. */
export function prepare(segs) {
  const out = [];
  const pauseAfter = i => segs.slice(i + 1).find(n => n.type === 'pause' || (n.type === 'ph' && n.w !== segs[i].w));
  let focused = false;
  // Голосний, на якому тримається позначене слово: наголошений або перший у малому слові на кшталт «я».
  const carrier = new Map();
  for (const s of segs) if (s.w?.focus && s.isVowel && !isCall(s) && (s.isStressed || !carrier.has(s.w))) if (s.isStressed || !segs.some(n => n.w === s.w && n.isStressed)) carrier.set(s.w, s);
  segs.forEach((s, i) => {
    if (s.type === 'pause') focused = false;
    const after = pauseAfter(i);
    if (isFiller(s, after?.type === 'pause' ? after : null)) { out.push({ ...s, filler: true }); return; }
    // Слово між знаками * несе все речення. Вигуки й заповнювачі пауз мають власну мелодію.
    // Те, що йде за ним у тій самій фразі, втрачає свої наголоси.
    const ahead = !focused && s.isVowel && s.isStressed && [...carrier.values()].some(v => v.t0 > s.t0 && !segs.slice(i, segs.indexOf(v)).some(n => n.type === 'pause'));
    const own = carrier.get(s.w) === s ? { ...s, marked: true } : ahead ? { ...s, beforeMark: true } : s.w?.focus && s.type === 'ph' ? { ...s, markedWord: true } : focused && s.type === 'ph' ? { ...s, afterMark: true } : s;
    if (own.marked) focused = true;
    out.push(own);
  });
  return out;
}

/** На скільки довше триває звук: до вирівнювання довжин (`light`) і після нього (`own`). */
export const lightLength = s => s.w?.isFunc && !s.isStressed && !s.w.focus && !isCall(s) ? manner.light : 1;
export function ownLength(s, d) {
  if (s.filler) return Math.max(d, s.isVowel ? manner.filler.vowel : s.c === 'N' && s.wordFinal ? manner.filler.hum : d);
  return s.marked ? d * manner.stress : s.markedWord && s.isVowel ? d * 1.05 : d;
}

/** Рівна мелодія заповнювача паузи, у півтонах над голосом. */
export const fillerTune = x => manner.filler.pitch - manner.filler.sink * ease(x);

/** Слова пошепки й вираз обличчя репліки в кривих, що керують трактом. */
export function mannerOut(segs, c, oq, cr, N, style, basePitch = 224, seed = 1) {
  const span = (a, b, set) => { for (let k = Math.max(0, Math.ceil(a * cr)); k < Math.min(N, b * cr); k++) set(k, k / cr); };
  const face = faceOf(style);
  // Позначене слово вимовляють із більшою силою, ніж вирівнювач дав би звичайному наголошеному голосному.
  for (const s of segs) if (s.marked) s.loud = (s.loud ?? 0) + manner.loud;
  if (face.loud || face.hue) for (const s of segs) if (s.isVowel && !isLaugh(s)) {
    s.loud = (s.loud ?? 0) + (face.loud ?? 0); s.feel = true;
    if (face.hue) s.hue = (s.hue ?? face.hue.map(() => 0)).map((v, b) => v + face.hue[b]);
  }
  if (face.lift || face.range) feel(c, cr, N, face, basePitch, seed);
  if (face.bright || face.air || face.lax) for (const s of segs) if (s.isVowel && !isLaugh(s)) span(s.t0, s.t1, k => {
    c.tilt[k] *= face.bright ?? 1; c.ah[k] *= face.air ?? 1; oq[k] = Math.min(0.84, oq[k] + (face.lax ?? 0));
  });
  // Шепіт: зв'язки розведені, і йде лише повітря. Найсильніше — крізь голосні, слабше — крізь м, н, л і р.
  // Дзвінкі шиплячі й проривні втрачають голос, а свій шум зберігають.
  const all = style === 'whisper', quiet = new Float32Array(N), flow = new Float32Array(N);
  for (const s of segs) if (s.type === 'ph' && (all || s.whisper)) {
    const a = Math.max(0, Math.round(s.t0 * cr)), b = Math.min(N, Math.round(s.t1 * cr));
    quiet.fill(1, Math.max(0, a - Math.round(0.02 * cr)), Math.min(N, b + Math.round(0.03 * cr)));
    flow.fill(s.isVowel ? 1 : 'NLT'.includes(s.c) ? 0.45 : 0, a, b);
  }
  if (all || segs.some(s => s.whisper)) {
    const blur = (row, w) => { const out = new Float32Array(N); for (let i = 0; i < N; i++) { let v = 0, n = 0; for (let k = Math.max(0, i - w); k <= Math.min(N - 1, i + w); k++) { v += row[k]; n++; } out[i] = v / n; } return out; };
    const soft = blur(quiet, 6), air = blur(flow, 5);
    for (let i = 0; i < N; i++) if (soft[i]) {
      const q = soft[i];
      c.ah[i] += (Math.max(c.ah[i], manner.whisper.air * air[i]) - c.ah[i]) * q;
      c.av[i] *= 1 - q;
      oq[i] += (0.84 - oq[i]) * q;
    }
    // Саме лише повітря забарвлює голосний здебільшого вгорі. Трохи «тіла» повертаємо йому знизу.
    for (const s of segs) if (s.isVowel && (all || s.whisper)) { s.loud = (s.loud ?? 0) + manner.whisper.loud; s.whispered = true; s.hue = (s.hue ?? manner.whisper.hue.map(() => 0)).map((v, b) => v + manner.whisper.hue[b]); }
  }
}

/** Висота схвильованого голосу: піднята загалом, з вужчим розмахом, а зі страху ще й тремтить кілька разів на секунду. */
function feel(c, cr, N, face, basePitch, seed) {
  let sum = 0, n = 0;
  for (let i = 0; i < N; i++) if (c.av[i] > 0.1) { sum += Math.log2(c.f0[i]); n++; }
  const centre = n ? sum / n : Math.log2(basePitch), lift = (face.lift ?? 0) * (1 - 0.3 * highVoice(basePitch)) / 12, keep = face.range ?? 1;
  const next = random(seed), shake = face.tremble ?? 0, every = Math.round(cr * 0.08);
  let phase = 0, rate = 6, depth = 1;
  for (let i = 0; i < N; i++) {
    if (shake && i % every === 0) { rate = 6 + 1.5 * next(); depth = 0.75 + 0.25 * next(); } // Двох однакових тремтінь не буває.
    phase += 2 * Math.PI * rate / cr;
    const wave = shake ? shake * depth * Math.sin(phase) : 0;
    c.f0[i] = 2 ** (centre + (Math.log2(c.f0[i]) - centre) * keep + lift + wave / 12);
    if (shake) c.av[i] *= 1 + 0.5 * wave;
  }
}
