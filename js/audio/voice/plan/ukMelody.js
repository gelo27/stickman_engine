// @ українська мелодія речення
export function interpolatePitch(points, t) {
  if (t <= points[0][0]) return points[0][1];
  for (let i = 1; i < points.length; i++) {
    const [a, y] = points[i - 1], [b, z] = points[i];
    if (t > b) continue;
    const u = (t - a) / (b - a);
    return y + (z - y) * u * u * (3 - 2 * u);
  }
  return points[points.length - 1][1];
}

const questionWord = /^(хто|що|де|куди|звідки|звідкіля|коли|чому|навіщо|нащо|скільки|наскільки|доки|відколи|як|як(ий|а|е|і|у|ого|ої|ому|ій|ою|им|их|ими)|котр(ий|а|е|і|у|ого|ої|ому|ій|ою|им|их|ими)|чи(й|я|є|ї|ю|його|єї|йому|їм|їх)|к(ого|ому|им)|ч(ого|ому|им))$/;

/** Перед питальним словом може стояти частка чи прийменник: «а про що…», «о котрій…». */
export function ukrainianQuestionWord(words) {
  for (const word of words.slice(0, 3)) {
    if (questionWord.test(word.text)) return word;
    if (!word.isFunc && !/^(але|отже|то|ну|біля|після|через|щодо)$/.test(word.text)) return undefined;
  }
  return undefined;
}

/**
 * Будує висоту однієї фрази з її наголошених голосних, центру й кінцевого розділового знака,
 * тож новим реченням не потрібна власна мелодія.
 */
export function ukrainianMelody(phrases, index, mood,
  prominence) {
  const ph = phrases[index];
  const nucleus = ph.nucleus;
  const words = [];
  for (const { w } of ph.segs) if (w && words[words.length - 1] !== w) words.push(w);
  const asks = ph.kind === 'question' || ph.kind === 'surprised_question';
  const wh = asks ? ukrainianQuestionWord(words) : undefined;
  // «Чай чи кава?» зростає на першому варіанті й закривається на останньому.
  const or = asks && !wh ? words.findIndex((w, i) => i > 0 && w.text === 'чи') : -1;
  const exclaims = ph.kind.startsWith('excl');
  const continues = ph.kind === 'comma';

  const accents = [];
  for (const vowel of ph.segs) {
    if (!vowel.isVowel || !vowel.w) continue;
    const asking = vowel.w === wh && (vowel.isStressed || (vowel.w.nSyll ?? 1) === 1);
    if (vowel === nucleus || asking || vowel.isStressed && !vowel.w.isFunc) {
      accents.push({ vowel, weight: vowel === nucleus ? Math.max(1, prominence(vowel.w)) : asking ? 1.2 : prominence(vowel.w) });
    }
  }
  const centre = accents.findIndex(a => a.vowel === nucleus);
  const choice = or > 0 ? accents.reduce((last, a, i) => i < centre && words.indexOf(a.vowel.w) < or ? i : last, -1) : -1;
  // У довгих фразах між першим наголосом і центром чергуються сильніші й легші удари.
  for (let i = centre - 2, light = true; i > 0; i--, light = !light) {
    if (light && accents[i].vowel.w !== wh) accents[i].weight *= 0.72;
  }

  // Частина речення після коми продовжує спуск. Нове речення повертає більшу частину висоти.
  let level = 0;
  for (let i = 1; i <= index; i++) level = phrases[i - 1].kind === 'comma' ? level - 0.45 : level * 0.5 - 0.15;
  level = Math.max(-1.1, level) + (exclaims ? 0.5 : 0);
  const span = Math.max(0.05, nucleus.t0 - ph.t0);
  const floor = (t) => level + 0.5 - 1.5 * Math.min(1, Math.max(0, (t - ph.t0) / span)) * Math.min(1, span / 0.7);
  const vary = (i) => 1 + 0.12 * Math.sin(mood.take * 5 + i * 2.4);

  const points = [];
  const add = (t, value) => {
    while (points.length > 1 && points[points.length - 1][0] > t - 0.015) points.pop();
    if (!points.length || t > points[0][0] + 0.015) points.push([t, value]);
    else points[0][1] = value;
  };
  add(ph.t0, floor(ph.t0) + 0.35);

  accents.forEach(({ vowel: v, weight }, i) => {
    const onset = v.t0 - 0.015;
    const base = floor(v.t0);
    if (i > centre) {
      // Відоме після центру лишається низьким, лише зі слідом наголосу.
      if (!asks && !continues) add(v.t0 + v.dur * 0.5, level - 1.7 + 0.5 * weight);
      return;
    }
    if (i < centre && i !== choice) {
      const height = (i === 0 ? 2.9 : 2.2) * weight * vary(i) * (exclaims ? 1.15 : asks && !wh ? 0.75 : 1);
      add(onset, base);
      add(v.t0 + v.dur * (v.isFinalVowel || v.wordFinal ? 0.7 : 0.88), base + height);
      return;
    }
    const last = v.isFinalVowel;
    const strength = vary(i);
    if (i === choice || asks && !wh && or < 0) {
      // Питання «так чи ні» відрізняються від розповіді крутим підйомом на наголошеному голосному.
      add(onset, base - 0.5);
      add(v.t0 + v.dur * (last ? 0.82 : 0.68), level + (ph.kind === 'surprised_question' ? 5.6 : 4.5) * strength);
      if (i !== choice && !last) add(v.t1 + 0.09, level + 0.7);
      return;
    }
    if (continues) {
      add(onset, base - 0.3);
      add(v.t0 + v.dur * 0.85, level + (ph.list ? 1.8 : 2.4) * strength);
      return;
    }
    // Центр не в кінці фрази або єдине слово потребує власної вершини.
    const single = accents.length === 1;
    const peak = accents[i].vowel.w === wh ? 3.6 : i < accents.length - 1 ? 3.3 : exclaims ? 3.2 :
      single ? 2.3 : ph.kind === 'ellipsis' ? 0.9 : 2;
    add(onset - 0.03, base + (single ? 0.2 : 0.5));
    add(v.t0 + v.dur * (last ? 0.26 : 0.36), Math.max(base + 0.8, level + peak * weight * strength - (single ? 0 : 0.35)));
    add(v.t1 + (last ? -0.01 : 0.02), level + (exclaims ? -0.6 : ph.kind === 'ellipsis' ? -0.9 : -1.8));
  });

  const close = asks
    ? wh || or > 0 ? -2.1 : nucleus.isFinalVowel ? 3.7 : -0.4
    : continues ? (nucleus.isFinalVowel ? 2 : 1.1) : exclaims ? -2.2 : ph.kind === 'ellipsis' ? -1.2 : -3;
  add(ph.t1, level + close + mood.end);
  return points.map(([t, value]) => {
    const pitch = mood.shift + value * mood.range;
    // Жвавий мовець і здивоване питання додаються одне до одного. Пом'якшуємо верхівку, щоб не пищало.
    return [t, pitch > 4.5 ? 4.5 + 2 * Math.tanh((pitch - 4.5) / 2) : pitch];
  });
}
