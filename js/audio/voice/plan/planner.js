// @ план фрази: звуки, тривалості, висота й криві для тракту
import { readTextMarks, hasLaugh, withChuckle } from '../phonetics/textMarks.js';
import { INTENTS } from './moods.js';
import { enTextToSegments, connectEnglishSpeech, EN_MIN_DURATION, EN_WH_WORDS } from '../phonetics/en.js';
import { ruTextToSegments, RU_MIN_DURATION, RU_WH_WORDS, RU_FULL_SOFT } from '../phonetics/ru.js';
import { textToSegments, whisperedLetters, MIN_DURATION, rnd, IOT_GLIDE_MIN, WH_WORDS, FULL_SOFT } from '../phonetics/uk.js';
import { ukrainianRhythm } from './ukRhythm.js';
import { ukrainianQuestionWord } from './ukMelody.js';
import { Track, formantTargets, areaTargets, smoothNoise } from './targets.js';
import { pitchTargets } from './pitchTargets.js';
export function registerInfo(basePitch, timbre) {
  const score = Math.log2(basePitch / 130) + Math.log2(timbre);
  return {
    bass: Math.max(0, Math.min(1, -score / 0.6)),
    high: Math.max(0, Math.min(1, (score - 0.45) / 0.7))
  };
}

function hashTextSeed(text) {
  let h = 2166136261;
  for (let i = 0; i < text.length; i++) {
    h ^= text.charCodeAt(i);
    h = Math.imul(h, 16777619);
  }
  return (h >>> 0) || 1;
}

export function planUtterance(
  text,
  opts,
  { intent = 'auto', lang = 'uk', intonation = 1, prosody, dialogue }
  = {}
) {
  // Знаки в рядку («:)», «я-я-я», «хот—», «~~…~~», «*зітхає*») кажуть, як його вимовляти. Обличчя важливіше за намір.
  {
    const mood = readTextMarks(text).mood;
    if (mood) intent = mood;
    if (intent === 'laughing' && !hasLaugh(text)) text = withChuckle(text, lang);
  }
  const marks = readTextMarks(text);
  if (marks) text = marks.text;
  const delivery = Object.hasOwn(INTENTS, intent) ? INTENTS[intent] : INTENTS.auto;
  const cStyle = delivery.contourStyle ?? 'neutral';
  const ex = opts.expressiveness;
  const rate = 1 / (opts.speed * delivery.pace);
  const tm = opts.timbre;
  const cr = 500;
  const reg = registerInfo(opts.basePitch, opts.timbre);
  const fast = Math.max(0, Math.min(1, (opts.speed * delivery.pace - 1.05) / 0.5));

  const resolvedLang = lang;
  const isRu = resolvedLang === 'ru';
  const isEn = resolvedLang === 'en';
  const ukDialogue = dialogue && resolvedLang === 'uk';

  const segs = isEn ? enTextToSegments(text) : isRu ? ruTextToSegments(text) : textToSegments(text);
  let N0 = segs.length;
  if (text.includes('~')) {
    const quiet = whisperedLetters(text);
    for (const s of segs) if (s.type === 'ph' && quiet.has(s.srcIdx)) s.whisper = true;
  }
  if (marks) for (const s of segs ) if (s.type === 'ph') {
    if (marks.cut.has(s.srcIdx)) s.cut = true;
    const stutter = marks.stutter.get(s.srcIdx);
    if (stutter) s.stutter = stutter;
    if (marks.tremble.has(s.srcIdx)) s.tremble = true;
  }

  const emptyCurves = {
    f0: new Float32Array(2), f1: new Float32Array(2), f2: new Float32Array(2),
    f3: new Float32Array(2), f4: new Float32Array(2), av: new Float32Array(2),
    ah: new Float32Array(2), af: new Float32Array(2), nf: new Float32Array(2),
    nq: new Float32Array(2), tilt: new Float32Array(2), nzF: new Float32Array(2),
    nzG: new Float32Array(2)
  };
  const emptyTelemetry = {
    oq: new Float32Array(2), ta: new Float32Array(2), velum: new Float32Array(2),
    trill: new Float32Array(2), cIdx: new Float32Array(2),
    areas: Array.from({ length: 24 }, () => new Float32Array(2))
  };

  if (!N0) {
    return { segs, lang: resolvedLang, empty: true, cr, N: 2, speechEnd: 0, total: 0.1, gain: 1, high: reg.high, curves: emptyCurves, telemetry: emptyTelemetry };
  }

  const prosodyByWord = new Map();
  if (dialogue) prosody = dialogue.planWords(segs);
  if (prosody) {
    for (const { w } of segs) {
      if (w && !prosodyByWord.has(w)) prosodyByWord.set(w, prosody[prosodyByWord.size]);
    }
  }

  const pauseOverrides = new Map();
  if (dialogue) {
    segs.forEach((s, i) => {
      const word = segs[i - 1]?.w;
      if (!word || s.type === 'ph') return;
      const duration = prosodyByWord.get(word)?.pauseAfter;
      if (duration === undefined) return;
      // Короткий вступ перед англійським центром не має скидати висоту чи починати нову фразу.
      if ((s.type === 'gap' && word.lang === 'en') && duration < 0.06) {
        pauseOverrides.set(s, duration * 0.55);
        return;
      }
      if (s.type === 'gap' && !ukDialogue) {
        s.type = 'pause';
        s.kind = 'comma';
      }
      pauseOverrides.set(s, duration);
    });
  }

  // --- 1. Фразова структура: тип завершальної паузи, фінальна голосна, "хвіст" ---
  let kindAhead = 'period', found = false;
  for (let i = N0 - 1; i >= 0; i--) {
    const s = segs[i];
    if (s.type === 'pause') {
      kindAhead = s.kind || 'period';
      found = false;
      continue;
    }
    s.phraseKind = kindAhead;
    if (s.type === 'ph') {
      if (s.w?.reaction && s.wordFinal) {
        const closesPhrase = segs[i + 1]?.type === 'pause';
        s.w.reactionKind = closesPhrase ? kindAhead : 'comma';
      }
      if (!found) {
        if (s.isVowel) { s.isFinalVowel = true; found = true; }
        else s.isTail = true;
      }
    }
  }

  const focused = new Map();
  let focus = null;
  for (const s of segs) {
    if (s.type === 'pause') {
      if (focus) { focus.isFocus = true; focused.set(s, focus); }
      focus = null;
    } else if (s.w && (s.isVowel || s.isReactionCore) &&
      (s.w.focus || prosodyByWord.get(s.w)?.focus) && (!focus || (focus.w === s.w && s.isStressed))) {
      focus = s;
    }
  }

  connectEnglishSpeech(segs);
  N0 = segs.length; // did you → didja: деякі звуки зникають

  // --- 2. Тривалості ---
  const PAUSE = {
    comma: 0.15,
    period: 0.34,
    question: 0.36,
    surprised_question: 0.36,
    excl: 0.34,
    excl_strong: 0.35,
    ellipsis: 0.55
  };
  const flexibleRate = rate < 1 ? rate * rate : rate;
  const rhythm = ukDialogue ? ukrainianRhythm(segs) : null;
  segs.forEach((s, i) => {
    if (s.type === 'pause') {
      const pMul = s.kind === 'comma' ? delivery.comma : (delivery.pauseMul ?? 1);
      s.dur = (s.implicit ? 0.10 : (PAUSE[s.kind || 'period'] ?? 0.34)) * Math.pow(rate, 0.75) * pMul;
      if (dialogue && i < segs.length - 1) {
        s.dur = Math.min(0.6, (pauseOverrides.get(s) ?? s.dur) * dialogue.pauseScale);
      }
      // Паузою між репліками керує наступний мовець. Тут лишаємо тільки згасання голосу.
      if (dialogue && i === segs.length - 1) s.dur = 0.055;
    } else if (s.type === 'gap') {
      const previousWord = segs[i - 1]?.w;
      const gapScale = previousWord ? prosodyByWord.get(previousWord)?.gapAfter ?? 1 : 1;
      s.dur = pauseOverrides.get(s) ?? (s.func ? 0.009 : 0.026) * rate * gapScale;
      const left = segs[i - 1], right = segs[i + 1];
      if ((previousWord?.lang === 'en') && right?.w?.lang === 'en' &&
          !previousWord.reaction && !right.w.reaction && !pauseOverrides.has(s) && gapScale <= 1.3) {
        if (right.isVowel && !left.isVowel) s.dur *= 0.35;
        else if (left.c === 'P' && right.c === 'P') s.dur *= 0.25;
        else if (s.func) s.dur *= 0.70;
      }
    } else {
      let d = (s.dur0 ?? 0.08) * s.durMul;
      const segLang = s.w?.lang ?? resolvedLang;
      const segIsRu = segLang === 'ru';
      const segIsEn = segLang === 'en';
      const segMinDurTable = segIsEn ? EN_MIN_DURATION : segIsRu ? RU_MIN_DURATION : MIN_DURATION;
      if (s.w?.reaction) {
        if (s.isReactionCore && (s.w.reactionKind === 'excl' || s.w.reactionKind === 'excl_strong')) d *= 0.98;
        if (s.isReactionCore && s.w.reactionKind === 'ellipsis') d *= 1.18;
        if (s.isReactionCore && s.w.reaction.style === 'surprise' && s.w.reactionKind === 'surprised_question') d *= 1.10;
        if (s.isReactionCore && s.isFocus) d *= 1.18;
        if (!s.isReactionCore && s.wordFinal && (s.isVowel || s.c === 'L' || s.c === 'N' || s.c === 'F')) {
          d *= s.w.reactionKind === 'ellipsis' ? 1.28 : 1.16;
        }
      } else if (s.isVowel) {
        if (segIsEn) {
          // Англійський ритм від наголосу до наголосу: сильні наголошені склади проти стиснутих шва й слабких службових слів
          if (s.isStressed || s.isFocus) d *= 1.24;
          else if (s.w?.isFunc) d *= 0.64 * (1 - 0.14 * fast);
          else if (s.key === 'ax' || s.key === 'axr') d *= 0.72 * (1 - 0.14 * fast);
          else d *= 0.84 * (1 - 0.14 * fast);
        } else if (segIsRu) {
          // Російський ритм за довготою: широкий наголошений голосний проти стиснутих переднаголошених і шва
          if (s.isStressed || s.isFocus) d *= 1.24;
          else if (s.w?.isFunc) d *= 0.68 * (1 - 0.14 * fast);
          else if (s.key === 'ə') d *= 0.74 * (1 - 0.14 * fast);
          else if (s.isPretonic || s.key === 'ɐ' || s.key === 'ɪ' || s.key === 'ɛ') d *= 0.85 * (1 - 0.14 * fast);
          else d *= 0.82 * (1 - 0.14 * fast);
        } else {
          d *= s.isStressed || s.isFocus ? 1.15 : (s.w?.isFunc ? 0.72 : 0.90) * (1 - 0.16 * fast);
        }
        const enDialogue = segIsEn && dialogue;
        if (s.isFinalVowel && enDialogue) d *= s.isStressed ? 1.13 : 1.07;
        else if (s.isFinalVowel) d *= ukDialogue ? (s.isStressed ? 1.12 : 1.06) : s.phraseKind === 'comma' ? 1.16 : 1.28;
        else if (s.wordFinal && !s.w?.isFunc) d *= 1.05;
        d *= 1.06;
        if (s.isFocus) d *= ukDialogue || enDialogue ? 1.09 : 1.25;
        d *= (s.isStressed || s.isFocus || s.isFinalVowel)
          ? (delivery.vowelDur ?? 1)
          : (delivery.unstressedDur ?? 1);
      } else if (s.isTail) {
        d *= 1.09;
      } else if (segIsEn && s.w?.isFunc && !s.w.focus && !prosodyByWord.get(s.w)?.focus) {
        d *= 0.84;
      }
      const vowel = s.isVowel && s.w ? prosodyByWord.get(s.w)?.vowels : undefined;
      if (vowel) {
        const ending = s.isFinalVowel ? vowel.phraseFinal : undefined;
        const stress = s.isStressed || s.isFocus ? vowel.stressed : vowel.unstressed;
        d *= ending ?? stress ?? vowel.scale ?? 1;
      }
      if (rhythm) d *= rhythm.get(s) ?? 1;
      d *= 1 + (rnd(i) - 0.5) * 0.10;
      const minimum = (s.iotGlide ? IOT_GLIDE_MIN : (segMinDurTable[s.key || 'а'] ?? 0.04)) * Math.min(1.65, s.durMul);
      s.dur = minimum + Math.max(0, d - minimum) * flexibleRate;
    }
  });

  const LEAD = 0.04;
  let t = LEAD;
  segs.forEach(s => { s.t0 = t; t += s.dur; s.t1 = t; });
  const speechEnd = t, total = t + 0.12;
  const N = Math.ceil(total * cr) + 2;

  // --- 3. Фрази ---
  const phrases = [];
  let curP = null;
  segs.forEach(s => {
    if (s.type === 'pause') {
      if (curP) { curP.pause = s; phrases.push(curP); curP = null; }
    } else {
      if (!curP) curP = { segs: [], pause: null, t0: 0, t1: 0, kind: 'period', focus: null, nucleus: undefined, wh: false, wc: 0 };
      curP.segs.push(s);
    }
  });
  if (curP) phrases.push(curP);

  phrases.forEach(ph => {
    const a = ph.segs[0], b = ph.segs[ph.segs.length - 1];
    ph.t0 = a.t0; ph.t1 = b.t1;
    ph.kind = ph.pause ? (ph.pause.kind || 'period') : 'period';
    ph.focus = ph.pause ? focused.get(ph.pause) : null;
    const findLastSeg = (pred) => {
      for (let i = ph.segs.length - 1; i >= 0; i--) {
        if (pred(ph.segs[i])) return ph.segs[i];
      }
      return undefined;
    };
    const first = ph.segs.find(s => s.type === 'ph');
    const phLang = first?.w?.lang ?? resolvedLang;
    ph.lang = phLang;
    let nuc = ph.focus || findLastSeg(s => Boolean(s.isStressed && !s.w?.isFunc)) || findLastSeg(s => Boolean(s.isVowel));
    if (!ph.focus && phLang === 'en' && nuc?.w && (nuc.w.text === 'there' || nuc.w.text === 'here')) {
      const earlier = findLastSeg(s => Boolean(s.isStressed && !s.w?.isFunc && s.w !== nuc.w));
      if (earlier) {
        nuc.isStressed = false;
        nuc = earlier;
      }
    }
    ph.nucleus = nuc;
    const phWhDict = phLang === 'en' ? EN_WH_WORDS : phLang === 'ru' ? RU_WH_WORDS : WH_WORDS;
    ph.wh = !!(first?.w && phWhDict.has(first.w.text));
    if (dialogue && first?.w && /^(а|і|ну|и|но|в|во|на|о|об|с|к|у|от|до|из|за|по|для|and|but|so|at|in|on|for|with|to|from|about)$/.test(first.w.text)) {
      const next = ph.segs.find(s => s.w && s.w !== first.w);
      if (next?.w && phWhDict.has(next.w.text)) ph.wh = true;
    }
    if (ukDialogue && phLang === 'uk') {
      ph.wh = Boolean(ukrainianQuestionWord([...new Set(ph.segs.flatMap(s => s.w ? [s.w] : []))]));
    }
    const settles = ph.wh || phLang !== 'uk' && /^(or|или)$/.test(first?.w?.text ?? '');
    const span = Math.max(0.05, ph.t1 - ph.t0);
    ph.wc = new Set(ph.segs.filter(s => s.type === 'ph' && s.w).map(s => s.w)).size;
    ph.segs.forEach(s => { s.phrase = ph; if (settles) s.settles = true; s.p = Math.min(1, Math.max(0, ((s.t0 + s.t1) / 2 - ph.t0) / span)); });
  });

  phrases.forEach((ph, i) => {
    const pv = phrases[i - 1], nx = phrases[i + 1];
    if (ph.kind === 'comma' && ph.wc <= 2 && ((pv && pv.kind === 'comma' && pv.wc <= 2) || (nx && nx.wc <= 2))) ph.list = 'mid';
  });
  phrases.forEach((ph, i) => {
    const pv = phrases[i - 1];
    if (!ph.list && ph.wc <= 2 && pv && pv.list === 'mid') ph.list = 'last';
  });

  // --- 4. Рівні гучності сегментів ---
  segs.forEach(s => {
    if (s.type !== 'ph') return;
    const lvl = s.isVowel
          ? (s.isFocus ? 1.08 : s.isStressed ? (s.phrase?.focus ? 0.94 : 1.0) : s.w?.isFunc ? 0.72 : (s.key === 'ə' ? 0.78 : 0.84))
          : s.isReactionCore ? (s.isFocus ? 0.80 : 0.68) : (s.av || 0);
    const excitedReaction = s.w?.reactionKind === 'excl' || s.w?.reactionKind === 'excl_strong' || s.w?.reactionKind === 'surprised_question';
    const rStyle = s.w?.reaction?.style;
    const reactionGain = s.w?.reaction
      ? (s.isVowel
          ? (excitedReaction ? 1.07 : s.w.reaction.breath ? 0.78 : 0.92)
          : (rStyle === 'shush' || rStyle === 'scoff' ? 1.06 : 0.85))
      : 1;
    const emotionLvl = s.isVowel
          ? ((cStyle === 'angry' || cStyle === 'excited') && (s.isStressed || s.isFocus)
              ? 1.08
              : (cStyle === 'sad' || cStyle === 'quiet') && (s.isStressed || s.isFocus)
                ? 0.94
                : 1)
          : (!s.isReactionCore ? (delivery.burstMul ?? 1) : 1);
    // Слова, які вже звучали в розмові, кажуть трохи тихіше.
    const prominence = ukDialogue && s.w && !s.w.isFunc ? prosodyByWord.get(s.w)?.prominence ?? 1 : 1;
    s.level = lvl * emotionLvl * reactionGain * (1 - delivery.decay * (s.p ?? 0) * ex) *
      (0.8 + 0.2 * Math.min(1, prominence));
  });

  // --- 5. Контур F0 (у півтонах відносно базової висоти) ---
  const F0 = new Track(0);
  const directF0 = (ex > 0) ? new Float32Array(N) : null;
  const directMask = (ex > 0) ? new Uint8Array(N) : null;
  const LIGHT_PRE_PARTICLES = new Set(['ось', 'вже', 'тут', 'там', 'ще', 'вот', 'уже', 'здесь', 'there', 'here']);

  if (ex > 0) pitchTargets({ ex, phrases, resolvedLang, delivery, cStyle, ukDialogue, dialogue, directF0, directMask, LIGHT_PRE_PARTICLES, cr, N, prosodyByWord, F0 });

  // --- 6. Асиметричні переходи формант і незалежні переходи гучності ---
  const before = new Float32Array(N0 + 1);
  const after = new Float32Array(N0 + 1);
  const amplitude = new Float32Array(N0 + 1);
  for (let i = 1; i < N0; i++) {
    const a = segs[i - 1], b = segs[i];
    let lead = 0.018, trail = 0.016, fade = 0.010;
    let fadeSpan = Math.min(a.dur, b.dur);
    if (a.type === 'pause' || b.type === 'pause') {
      lead = trail = 0.013; fade = 0.011;
    } else if (a.type === 'gap' || b.type === 'gap') {
      const linked = ((a.type === 'gap' ? a : b).dur < 0.012) &&
        (a.type === 'gap' ? b : a).w?.lang === 'en';
      lead = trail = linked ? 0.017 : 0.009;
      fade = linked ? 0.012 : 0.006;
      // Крихітний проміжок між словами не має вимагати майже миттєвої зміни гучності.
      if (linked) fadeSpan = (a.type === 'gap' ? b : a).dur;
    } else if (a.isVowel && b.isVowel) {
      lead = 0.023; trail = 0.026; fade = 0.016;
    } else if (b.isVowel) {
      lead = a.soft || a.key === 'й' ? 0.028 : (a.c === 'P' || a.c === 'A' ? 0.008 : 0.018);
      trail = a.soft ? 0.024 : 0.015;
    } else if (a.isVowel) {
      lead = b.c === 'P' || b.c === 'A' ? 0.018 : 0.024;
      trail = b.soft ? 0.018 : 0.010;
    }
    if (a.type === 'ph' && b.type === 'ph' && !(a.isVowel && b.isVowel)
      && (['N', 'L', 'T'].includes(a.c || '') || ['N', 'L', 'T'].includes(b.c || ''))) {
      lead *= 1.38; trail *= 1.32;
    }
    if (isEn && (a.key === 'r' || b.key === 'r')) {
      lead *= 0.78;
      trail *= 0.78;
    }
    lead *= 1 + 0.22 * reg.bass; trail *= 1 + 0.22 * reg.bass;
    before[i] = Math.min(lead * Math.sqrt(rate), 0.43 * a.dur);
    after[i] = Math.min(trail * Math.sqrt(rate), 0.43 * b.dur);
    amplitude[i] = Math.min(fade, 0.32 * fadeSpan);
  }

  // --- 7. Доріжки параметрів ---
  const T = {
    f1: new Track(500), f2: new Track(1500), f3: new Track(2500), f4: new Track(3500),
    av: new Track(0), ah: new Track(0), af: new Track(0), nf: new Track(3000), nq: new Track(1),
    tilt: new Track(3500), nzF: new Track(1200), nzG: new Track(0),
    oq: new Track(opts.oqBase), ta: new Track(0.014), velum: new Track(0),
    trill: new Track(0), cIdx: new Track(16),
    areas: Array.from({ length: 24 }, () => new Track(2.5))
  };
  (['av', 'ah', 'af', 'nzG', 'velum', 'trill'] ).forEach(k => T[k].add(0, 0));
  if (LEAD > 0.014) {
    (['av', 'ah', 'af'] ).forEach(k => T[k].add(LEAD - 0.012, 0));
  }

  for (let i = 0; i < N0; i++) {
    const s = segs[i];
    const aA = s.t0 + amplitude[i], bA = s.t1 - amplitude[i + 1];
    const aF = s.t0 + after[i], bF = s.t1 - before[i + 1];
    const both = (tr, a, b, v) => { tr.add(a, v); tr.add(b, v); };

    if (s.type === 'pause') {
      both(T.av, aA, bA, 0); both(T.af, aA, bA, 0); both(T.ah, aA, bA, 0);
      both(T.velum, aA, bA, 0); both(T.trill, aA, bA, 0);
      continue;
    }
    if (s.type === 'gap') {
      const p = segs[i - 1], n = segs[i + 1];
      const mid = (s.t0 + s.t1) / 2;
      T.av.add(mid, Math.min(p?.level || 0, n?.level || 0) * (s.func ? 0.88 : 0.70));
      T.af.add(mid, 0);
      T.ah.add(mid, 0);
      T.trill.add(mid, 0);
      continue;
    }

    const segLang = s.w?.lang ?? resolvedLang;
    const sIsRu = segLang === 'ru';
    const sIsEn = segLang === 'en';
    const f = formantTargets(segs, i, fast, sIsRu, sIsEn);
    if (s.isVowel) {
      if (cStyle === 'bouncy' || cStyle === 'excited') {
        const rounded = s.key === 'у' || s.key === 'о' || s.key === 'uw' || s.key === 'ow';
        f[1] *= rounded ? 1.012 : 1.028;
        f[2] *= 1.020;
      } else if (cStyle === 'sad') {
        f[0] *= 0.97;
        f[1] *= 0.975;
      } else if (cStyle === 'surprised' && (s.isStressed || s.isFocus)) {
        f[0] *= 1.055;
      } else if (cStyle === 'angry' && (s.isStressed || s.isFocus)) {
        f[0] *= 1.035;
      }
    }
    const aVec = areaTargets(segs, i, fast);
    const previous = segs[i - 1];
    const nextSegForFormants = segs[i + 1];

    // Рухомі американські дифтонги, хід F3 для r і напруження /æ/ перед носовими
    const enDiphthongs = {
      'ey': { f1: [520, 350], f2: [1900, 2230], f3: [2580, 2880] },
      'ay': { f1: [nextSegForFormants && ['p', 't', 'k', 'f', 'th', 's', 'sh', 'ch'].includes(nextSegForFormants.key || '') ? 645 : 735, 410], f2: [1230, 2060], f3: [2500, 2720] },
      'oy': { f1: [530, 370], f2: [880, 2040], f3: [2450, 2700] },
      'aw': { f1: [720, 420], f2: [1320, 860], f3: [2480, 2340] },
      'ow': { f1: [510, 355], f2: [1030, 740], f3: [2420, 2320] }
    };

    if (sIsEn && s.isVowel && s.key && Object.hasOwn(enDiphthongs, s.key)) {
      const dph = enDiphthongs[s.key];
      const nucHold = 0.28;
      const glideEndFrac = 0.84;
      const nucEnd = Math.max(aF, s.t0 + s.dur * nucHold);
      const glideEnd = Math.max(nucEnd, Math.min(bF, s.t0 + s.dur * glideEndFrac));
      T.f1.add(aF, dph.f1[0] * tm); T.f1.add(nucEnd, dph.f1[0] * tm); T.f1.add(glideEnd, dph.f1[1] * tm); T.f1.add(bF, dph.f1[1] * tm);
      T.f2.add(aF, dph.f2[0] * tm); T.f2.add(nucEnd, dph.f2[0] * tm); T.f2.add(glideEnd, dph.f2[1] * tm); T.f2.add(bF, dph.f2[1] * tm);
      T.f3.add(aF, dph.f3[0] * tm); T.f3.add(nucEnd, dph.f3[0] * tm); T.f3.add(glideEnd, dph.f3[1] * tm); T.f3.add(bF, dph.f3[1] * tm);
    } else if (sIsEn && s.isVowel && s.key === 'ae' && nextSegForFormants && ['m', 'n', 'ng'].includes(nextSegForFormants.key || '')) {
      // Американське /æ/ перед носовим підіймається й ковзає (man, can, hand)
      const mid = Math.max(aF, s.t0 + s.dur * 0.55);
      T.f1.add(aF, 550 * tm); T.f1.add(mid, 675 * tm); T.f1.add(bF, 685 * tm);
      T.f2.add(aF, 1940 * tm); T.f2.add(mid, 1740 * tm); T.f2.add(bF, 1690 * tm);
      both(T.f3, aF, bF, f[2] * tm);
    } else if (sIsEn && s.isVowel && s.key === 'uw') {
      // Американське [ʉu]: трохи вперед, далі округлене
      const glide = Math.max(aF, s.t0 + s.dur * 0.65);
      both(T.f1, aF, bF, f[0] * tm);
      // Протягнуту ноту співають далі в глибині рота, ніж вимовляють голосний.
      const [from, to] = [1520, 1380];
      T.f2.add(aF, from * tm); T.f2.add(glide, to * tm); T.f2.add(bF, to * tm);
      both(T.f3, aF, bF, f[2] * tm);
    } else if (sIsEn && s.isVowel && (s.key === 'er' || s.key === 'axr')) {
      // Глибокий хід F3 для американського r
      const settle = Math.max(aF, s.t0 + s.dur * 0.55);
      both(T.f1, aF, bF, f[0] * tm);
      both(T.f2, aF, bF, f[1] * tm);
      T.f3.add(aF, 1720 * tm); T.f3.add(settle, 1550 * tm); T.f3.add(bF, 1540 * tm);
    } else {
      if ((s.isReactionCore && s.w?.reaction) && s.w.reaction.jawOpen) {
        const crestT = Math.max(aF, Math.min(bF, s.t0 + s.dur * 0.36));
        const jawAdd = s.w.reaction.jawOpen * Math.min(1.25, 0.5 + 0.5 * ex);
        T.f1.add(aF, f[0] * tm);
        T.f1.add(crestT, (f[0] + jawAdd) * tm);
        T.f1.add(bF, (f[0] + jawAdd * 0.28) * tm);
      } else {
        both(T.f1, aF, bF, f[0] * tm);
      }

      if ((s.isReactionCore && s.w?.reaction) && s.w.reaction.f2Glide) {
        const [f2Start, f2End] = s.w.reaction.f2Glide;
        const holdT = Math.max(aF, s.t0 + s.dur * 0.30);
        const glideT = Math.max(holdT, Math.min(bF, s.t0 + s.dur * 0.85));
        T.f2.add(aF, f2Start * tm);
        T.f2.add(holdT, f2Start * tm);
        T.f2.add(glideT, f2End * tm);
        T.f2.add(bF, f2End * tm);
        both(T.f3, aF, bF, f[2] * tm);
      } else if (s.isVowel && (previous?.key === 'к' || (sIsRu && previous?.key === 'г') || (sIsEn && (previous?.key === 'k' || previous?.key === 'g')))) {
        const releaseFormants = formantTargets(segs, i - 1, fast, sIsRu, sIsEn);
        const settle = s.t0 + Math.min(0.044, s.dur * 0.52);
        T.f2.add(s.t0, (0.72 * releaseFormants[1] + 0.28 * f[1]) * tm);
        T.f3.add(s.t0, (0.72 * releaseFormants[2] + 0.28 * f[2]) * tm);
        T.f2.add(settle, f[1] * tm); T.f2.add(bF, f[1] * tm);
        T.f3.add(settle, (sIsEn && nextSegForFormants?.key === 'r' ? 1620 : f[2]) * tm);
        T.f3.add(bF, (sIsEn && nextSegForFormants?.key === 'r' ? 1600 : f[2]) * tm);
      } else if (sIsRu && s.key === 'ы') {
        // Російське «ы» [ɨ]: починається в глибині (~1160 Гц) і ковзає вперед (~1520 Гц)
        const entry = s.t0 + Math.min(0.008, s.dur * 0.12);
        const settle = Math.max(aF, Math.min(bF, s.t0 + s.dur * 0.52));
        T.f2.add(entry, 1150 * tm);
        T.f2.add(settle, 1510 * tm);
        T.f2.add(bF, 1480 * tm);
        both(T.f3, aF, bF, f[2] * tm);
      } else if (s.iotation && s.key !== 'і' && s.key !== 'и') {
        const softSet = sIsRu ? RU_FULL_SOFT : FULL_SOFT;
        const front = s.iotation === 'glide'
          ? (sIsRu ? 0.64 : 0.61)
          : softSet.has(previous?.key || '') ? (sIsRu ? 0.59 : 0.53) : (sIsRu ? 0.42 : 0.36);
        const entry = s.t0 + Math.min(0.010, s.dur * 0.13);
        const settle = Math.max(aF, Math.min(bF, s.t0 + 0.042, s.t0 + s.dur * 0.51));
        const onset = f[1] + (2280 - f[1]) * front;
        T.f2.add(entry, onset * tm);
        T.f2.add(settle, f[1] * tm);
        T.f2.add(bF, f[1] * tm);
        both(T.f3, aF, bF, f[2] * tm);
      } else if (sIsRu && s.isVowel && previous && !previous.isVowel && previous.soft && s.key !== 'и' && s.key !== 'ɪ') {
        // Audible Russian palatal offglide after soft consonant (e.g., мать, дядя, люк, лёгкий)
        const entry = s.t0 + Math.min(0.010, s.dur * 0.14);
        const settle = Math.max(aF, Math.min(bF, s.t0 + 0.040, s.t0 + s.dur * 0.48));
        const onset = f[1] + (2260 - f[1]) * 0.48;
        T.f2.add(entry, onset * tm);
        T.f2.add(settle, f[1] * tm);
        T.f2.add(bF, f[1] * tm);
        both(T.f3, aF, bF, f[2] * tm);
      } else {
        both(T.f2, aF, bF, f[1] * tm);
        if (sIsEn && s.isVowel && nextSegForFormants?.key === 'r') {
          const midR = Math.max(aF, s.t0 + s.dur * 0.45);
          T.f3.add(aF, f[2] * tm);
          T.f3.add(midR, (0.55 * f[2] + 0.45 * 1620) * tm);
          T.f3.add(bF, 1620 * tm);
        } else {
          both(T.f3, aF, bF, f[2] * tm);
        }
      }
    }
    both(T.f4, aF, bF, f[3] * tm);

    const noiseCenter = (s.key === 'к' || (sIsRu && s.key === 'г') || (sIsEn && (s.key === 'k' || s.key === 'g')))
      ? 0.5 * (f[1] + f[2])
      : (s.nf || 2500);
    both(T.nf, aF, bF, noiseCenter * (0.55 + 0.45 * tm));
    both(T.nq, aF, bF, s.nq || 1);

    const rx = s.w?.reaction;
    const prevSeg = segs[i - 1], nextSeg = segs[i + 1];
    const beforePause = !nextSeg || nextSeg.type === 'pause';
    const dur = s.dur;
    const isRxFinalTail = Boolean(rx && (s.wordFinal || (s.isReactionCore && !nextSeg?.isVowel && nextSeg?.c !== 'L' && nextSeg?.c !== 'N')));

    if (rx?.tiltRange) {
      const brightScale = 0.7 + 0.3 * tm;
      T.tilt.add(aA, rx.tiltRange[0] * brightScale);
      if (isRxFinalTail && beforePause) {
        T.tilt.add(s.t0 + dur * 0.62, rx.tiltRange[1] * brightScale);
        T.tilt.add(s.t1, rx.tiltRange[1] * brightScale * 0.78);
      } else {
        T.tilt.add(bA, rx.tiltRange[1] * brightScale);
      }
    } else {
      const emotionTilt = delivery.tiltMul ?? 1;
      const tl = (s.isVowel ? (s.isStressed ? 4300 : 3500) : 3800
      ) * (1) * (0.7 + 0.3 * tm) * emotionTilt;
      if ((sIsEn) && s.isVowel && !rx) {
        // До наголосу голосний яскравішає, а далі розслабляється.
        const strong = s.isStressed || s.isFocus;
        T.tilt.add(aA, tl * 0.91);
        T.tilt.add(aA + (bA - aA) * 0.38, tl * (strong ? 1.02 : 0.95));
        T.tilt.add(bA, tl * (s.isFinalVowel ? 0.78 : 0.89));
      } else {
        both(T.tilt, aA, bA, tl);
      }
    }
    both(T.nzF, aF, bF, (s.nz || 1200) * tm);
    both(T.nzG, aA, bA, s.nz ? -16 : 0);

    for (let m = 0; m < 24; m++) both(T.areas[m], aF, bF, aVec[m]);
    both(T.cIdx, aF, bF, s.cIdx ?? 16);
    both(T.trill, aA, bA, rx?.style === 'shiver' && s.isReactionCore ? 1.0 : (s.trill || 0));
    both(T.velum, aA, bA, s.velum || 0);
    if (rx?.oqRange) {
      const oqShift = opts.oqBase - 0.58 + delivery.oqShift * 0.5;
      const oqStart = Math.max(0.42, Math.min(0.82, rx.oqRange[0] + oqShift));
      const oqEnd = Math.max(0.42, Math.min(0.82, rx.oqRange[1] + oqShift));
      T.oq.add(aA, oqStart);
      if (isRxFinalTail && beforePause) {
        T.oq.add(s.t0 + dur * 0.60, oqEnd);
        T.oq.add(s.t1, Math.min(0.84, oqEnd + 0.11));
      } else {
        T.oq.add(bA, oqEnd);
      }
    } else {
      const segOq = opts.oqBase + delivery.oqShift + (s.isVowel ? (s.isStressed ? -0.04 : 0.02) : 0.03);
      const clampedOq = Math.max(0.42, Math.min(0.82, segOq));
      both(T.oq, aA, bA, clampedOq);
    }
    const segTa = Math.max(0.007, 0.014 + delivery.taShift * 0.7 + (s.isFinalVowel ? 0.006 : 0));
    both(T.ta, aA, bA, Math.max(0.007, Math.min(0.068, segTa)));

    const lvl = s.level ?? 0.8;
    const noiseLevel = (s.af || 0) * (delivery.burstMul ?? 1);

    // Особливі виразні вигуки («тсс», пирхання, тремтіння, сміх)
    if (rx) {
      if (rx.style === 'shush' && !s.isVowel) {
        T.av.add(aA, 0); T.av.add(bA, 0);
        if (s.key === 'т' || s.key === 'п' || s.key === 'ц') {
          T.af.add(s.t0, 0); T.af.add(s.t0 + dur * 0.45, 0); T.af.add(s.t0 + dur * 0.72, noiseLevel * 0.7); T.af.add(s.t1, 0);
          both(T.ah, aA, bA, 0);
        } else {
          T.af.add(s.t0, 0);
          T.af.add(s.t0 + dur * 0.14, noiseLevel * 1.15);
          T.af.add(s.t0 + dur * 0.62, noiseLevel * 0.92);
          T.af.add(s.t0 + dur * 0.86, noiseLevel * 0.36);
          T.af.add(s.t1, 0);
          T.ah.add(s.t0, 0.03);
          T.ah.add(s.t0 + dur * 0.45, 0.09);
          T.ah.add(s.t1, 0);
        }
        continue;
      }
      if (rx.style === 'scoff' && (s.key === 'ф' || s.key === 'f' || s.key === 'х' || s.key === 'hh')) {
        both(T.av, aA, bA, 0);
        T.af.add(s.t0, 0);
        T.af.add(s.t0 + dur * 0.10, noiseLevel * 1.32);
        T.af.add(s.t0 + dur * 0.48, noiseLevel * 0.82);
        T.af.add(s.t0 + dur * 0.80, noiseLevel * 0.28);
        T.af.add(s.t1, 0);
        T.ah.add(s.t0, 0.05);
        T.ah.add(s.t0 + dur * 0.24, 0.19);
        T.ah.add(s.t0 + dur * 0.72, 0.08);
        T.ah.add(s.t1, 0);
        continue;
      }
      if (rx.style === 'shiver' && s.isReactionCore) {
        const pulses = Math.max(4, Math.round(dur * 24));
        T.av.add(s.t0, lvl * 0.35);
        for (let p = 0; p < pulses; p++) {
          const pt = s.t0 + (p + 0.5) * (dur / pulses);
          const fadeEnv = p >= pulses - 2 ? 0.65 : 1;
          T.av.add(pt - (dur / pulses) * 0.25, lvl * 1.05 * fadeEnv);
          T.av.add(pt, lvl * 0.38 * fadeEnv);
        }
        T.av.add(s.t1, lvl * 0.02);
        T.af.add(s.t0, 0.02); T.af.add(s.t0 + dur * 0.72, 0.06); T.af.add(s.t1, 0);
        T.ah.add(s.t0, 0.04); T.ah.add(s.t0 + dur * 0.5, 0.09); T.ah.add(s.t1, 0);
        continue;
      }
      if (rx.style === 'laugh') {
        const lKind = s.w?.laughKind ?? rx.laughKind ?? 'open';
        const isSnicker = lKind === 'snicker';
        const isChuckle = lKind === 'chuckle';
        const isGiggle = lKind === 'giggle';
        const isDeep = lKind === 'deep';
        const isManiacal = lKind === 'maniacal';
        if (s.isVowel) {
          const peakMul = isSnicker ? 0.76 : isChuckle ? 0.84 : isGiggle ? 0.96 : isManiacal ? 1.18 : isDeep ? 1.14 : 1.12;
          const peakAt = isSnicker ? 0.38 : isGiggle ? 0.18 : 0.22;
          const midHold = s.wordFinal ? (isDeep ? 0.68 : 0.60) : (isGiggle ? 0.56 : 0.68);
          const midMul = s.wordFinal ? 0.58 : (isGiggle ? 0.68 : 0.84);
          const endMul = s.wordFinal ? 0.02 : (isGiggle || isManiacal ? 0.06 : 0.14);
          const breathBase = isSnicker ? 0.15 : isChuckle ? 0.11 : isGiggle ? 0.07 : 0.04;
          const breathFinal = isSnicker ? 0.16 : isChuckle ? 0.13 : isManiacal ? 0.14 : 0.09;

          T.av.add(s.t0, lvl * (isSnicker ? 0.08 : 0.22));
          T.av.add(s.t0 + dur * peakAt, lvl * peakMul);
          T.av.add(s.t0 + dur * midHold, lvl * midMul);
          T.av.add(s.t1, lvl * endMul);
          both(T.af, aA, bA, 0);
          T.ah.add(s.t0, breathBase);
          T.ah.add(s.t0 + dur * 0.58, s.wordFinal ? breathFinal : breathBase * 0.75);
          T.ah.add(s.t1, s.wordFinal ? 0 : breathBase * 0.5);
        } else if (s.c === 'N' || s.c === 'L') {
          T.av.add(s.t0, lvl * 0.75);
          T.av.add(s.t0 + dur * 0.5, lvl * 0.95);
          T.av.add(s.t1, lvl * 0.65);
          both(T.af, aA, bA, 0);
          both(T.ah, aA, bA, 0.02);
        } else if (s.c === 'P') {
          const vb = s.vb || 0;
          const rel = s.t0 + dur * 0.50;
          T.av.add(aA, vb); T.av.add(rel, vb); T.av.add(bA, 0);
          T.af.add(aA, 0); T.af.add(rel, 0); T.af.add(rel + (s.t1 - rel) * 0.35, noiseLevel * 0.95); T.af.add(s.t1, 0);
          T.ah.add(aA, 0); T.ah.add(rel, 0); T.ah.add(rel + (s.t1 - rel) * 0.5, isSnicker ? 0.22 : 0.14); T.ah.add(s.t1, 0);
        } else {
          const fricMul = isSnicker ? 1.15 : isChuckle ? 0.85 : isDeep ? 0.55 : 0.72;
          const aspPeak = isSnicker ? 0.30 : isChuckle ? 0.28 : isGiggle ? 0.20 : 0.25;
          both(T.av, aA, bA, 0);
          T.af.add(s.t0, 0); T.af.add(s.t0 + dur * 0.42, noiseLevel * fricMul); T.af.add(s.t1, 0);
          T.ah.add(s.t0, 0.06); T.ah.add(s.t0 + dur * 0.45, aspPeak); T.ah.add(s.t1, 0.06);
        }
        continue;
      }
    }

    if (s.isReactionCore && rx) {
      const breath = rx.breath;
      const nextVoiced = Boolean(nextSeg && nextSeg.w === s.w && (nextSeg.isVowel || nextSeg.c === 'L' || nextSeg.c === 'N' || nextSeg.c === 'T'));
      const carriesVoice = !s.wordFinal && nextVoiced && !breath;
      const isSharp = rx.style === 'surprise' || rx.style === 'pain' || rx.style === 'joy';
      const isTrailing = s.w?.reactionKind === 'ellipsis' || rx.style === 'sigh' || rx.style === 'hum';
      const attackFrac = isSharp ? 0.13 : 0.22;
      const bc = rx.breathCurve || (breath ? [0.02, 0.05, 0.11] : [0, 0, 0]);
      const breathScale = Math.min(1.4, 0.6 + 0.4 * ex);

      T.av.add(s.t0, lvl * (s.wordInitial ? (isSharp ? 0.24 : 0.14) : 0.42));
      T.av.add(s.t0 + dur * attackFrac, lvl * (isSharp ? 1.06 : 1.0));
      if (carriesVoice) {
        const handoff = nextSeg?.isVowel ? 0.72 : 0.48;
        T.av.add(s.t0 + dur * 0.72, lvl * 0.90);
        T.av.add(s.t1, lvl * handoff);
      } else if (isTrailing) {
        T.av.add(s.t0 + dur * 0.46, lvl * (breath ? 0.80 : 0.92));
        T.av.add(s.t0 + dur * 0.76, lvl * 0.36);
        T.av.add(s.t1, lvl * 0.015);
      } else {
        const holdFrac = dur > 0.26 ? 0.66 : 0.56;
        T.av.add(s.t0 + dur * holdFrac, lvl * (breath ? 0.78 : 0.94));
        T.av.add(s.t0 + dur * 0.83, lvl * 0.42);
        T.av.add(s.t1, lvl * 0.018);
      }
      both(T.af, aA, bA, 0);
      T.ah.add(s.t0, bc[0] * breathScale);
      T.ah.add(s.t0 + dur * 0.48, bc[1] * breathScale);
      if (s.wordFinal || beforePause) {
        const peakBreath = Math.max(bc[1], bc[2], breath ? 0.08 : 0.03) * breathScale;
        T.ah.add(s.t0 + dur * 0.76, peakBreath);
        T.ah.add(s.t1, 0);
      } else {
        T.ah.add(s.t1, bc[2] * breathScale);
      }
      continue;
    }

    // Плавне продовження й відпускання останніх звуків у словах-вигуках
    if (rx && !s.isReactionCore && (s.wordFinal || (prevSeg?.isReactionCore && s.isVowel))) {
      const afterCore = Boolean(prevSeg?.isReactionCore);
      if (s.isVowel) {
        T.av.add(s.t0, lvl * (afterCore ? 0.72 : 0.35));
        T.av.add(s.t0 + dur * 0.30, lvl * (afterCore ? 0.86 : 0.96));
        T.av.add(s.t0 + dur * 0.64, lvl * 0.55);
        T.av.add(s.t1, lvl * 0.02);
        both(T.af, aA, bA, 0);
        T.ah.add(s.t0, 0.01);
        T.ah.add(s.t0 + dur * 0.70, rx.breath ? 0.09 : 0.04);
        T.ah.add(s.t1, 0);
        continue;
      }
      if ((s.c === 'L' || s.c === 'N' || s.c === 'T') && s.wordFinal) {
        T.av.add(s.t0, lvl * (afterCore ? 1.08 : 0.85));
        T.av.add(s.t0 + dur * 0.45, lvl * 0.82);
        T.av.add(s.t1, lvl * 0.02);
        T.af.add(s.t0, noiseLevel * 0.7); T.af.add(s.t0 + dur * 0.6, noiseLevel * 0.4); T.af.add(s.t1, 0);
        T.ah.add(s.t0, s.ah || 0); T.ah.add(s.t0 + dur * 0.6, 0.03); T.ah.add(s.t1, 0);
        continue;
      }
    }

    switch (s.c) {
      case 'V': {
        const endBreath = s.isFinalVowel && (s.phraseKind === 'period' || s.phraseKind === 'ellipsis');
        const afterPause = !prevSeg || prevSeg.type === 'pause';
        if (afterPause) {
          if (delivery.softOnset) {
            T.av.add(aA, lvl * 0.08);
            T.av.add(aA + Math.min(0.055, dur * 0.45), lvl);
          } else if (cStyle === 'angry' || cStyle === 'excited') {
            T.av.add(aA, lvl * 0.68);
            T.av.add(aA + Math.min(0.018, dur * 0.22), lvl * 1.15);
            T.av.add(aA + Math.min(0.050, dur * 0.50), lvl);
          } else {
            T.av.add(aA, lvl * 0.22);
            T.av.add(aA + Math.min(0.032, dur * 0.32), lvl);
          }
        } else if (s.isStressed && !afterPause && dur > 0.07) {
          const boost = (cStyle === 'angry' || cStyle === 'excited') ? 1.18 : delivery.softOnset ? 1.04 : 1.10;
          T.av.add(aA, lvl); T.av.add(aA + 0.018, lvl * boost); T.av.add(aA + 0.055, lvl);
        } else {
          T.av.add(aA, lvl);
        }
        if (endBreath) T.av.add(s.t0 + 0.55 * dur, lvl);
        if (beforePause) {
          const relSpan = Math.min(s.durMul >= 1.6 ? 0.14 : 0.085, dur * 0.45);
          T.av.add(Math.max(aA, bA - relSpan), lvl * (endBreath ? 0.78 : 0.88));
          T.av.add(Math.max(aA, bA - relSpan * 0.35), lvl * 0.36);
          T.av.add(bA, lvl * 0.03);
        } else {
          T.av.add(bA, endBreath ? lvl * 0.7 : lvl);
        }
        both(T.af, aA, bA, 0);
        if (endBreath) {
          T.ah.add(aA, 0.02);
          T.ah.add(Math.max(aA, bA - 0.02), 0.10);
          T.ah.add(s.t1, 0);
        } else {
          both(T.ah, aA, bA, 0);
        }
        break;
      }
      case 'N':
      case 'L': {
        if (beforePause && dur > 0.035) {
          T.av.add(aA, lvl);
          T.av.add(aA + (bA - aA) * 0.55, lvl * (0.78));
          T.av.add(bA, lvl * (0.16));
          T.af.add(aA, noiseLevel); T.af.add(bA, noiseLevel * 0.3);
          T.ah.add(aA, s.ah || 0); T.ah.add(bA, 0);
        } else {
          both(T.av, aA, bA, lvl);
          both(T.af, aA, bA, noiseLevel);
          both(T.ah, aA, bA, s.ah || 0);
        }
        break;
      }
      case 'T': {
        const taps = dur >= 0.085 ? 2 : 1;
        T.av.add(aA, lvl);
        for (let k = 0; k < taps; k++) {
          const c = s.t0 + dur * (k + 0.5) / taps;
          T.av.add(c - 0.007, lvl); T.av.add(c, lvl * 0.3); T.av.add(c + 0.007, lvl);
          T.f1.add(c - 0.008, f[0] * tm); T.f1.add(c, f[0] * tm * 0.70); T.f1.add(c + 0.008, f[0] * tm);
          T.f2.add(c, f[1] * tm * 1.06);
        }
        T.av.add(bA, beforePause ? lvl * (0.22) : lvl);
        both(T.af, aA, bA, 0);
        both(T.ah, aA, bA, s.ah || 0);
        break;
      }
      case 'F': {
        if (beforePause) {
          T.av.add(aA, lvl); T.av.add(Math.max(aA, bA - dur * 0.35), lvl * 0.65); T.av.add(bA, lvl * (rx ? 0.03 : 0.20));
        } else {
          both(T.av, aA, bA, lvl);
        }
        const fade = Math.min(0.014, dur * 0.24);
        if (s.key === 'ж') {
          const attack = Math.min(0.018, dur * 0.22);
          T.af.add(s.t0, 0);
          T.af.add(s.t0 + attack, noiseLevel);
          T.af.add(s.t1 - Math.min(0.011, dur * 0.16), noiseLevel * 0.90);
          T.af.add(s.t1, 0);
          both(T.ah, aA, bA, 0);
        } else if (rx?.breath) {
          T.af.add(s.t0, 0);
          T.af.add(s.t0 + dur * 0.24, noiseLevel * 0.67);
          T.af.add(s.t0 + dur * 0.60, noiseLevel * 0.38);
          T.af.add(s.t1, 0);
          T.ah.add(s.t0, 0.075);
          T.ah.add(s.t0 + dur * 0.28, 0.15);
          T.ah.add(s.t0 + dur * 0.65, 0.075);
          T.ah.add(s.t1, 0);
        } else {
          T.af.add(s.t0, 0); T.af.add(s.t0 + fade, noiseLevel);
          T.af.add(s.t1 - (beforePause ? Math.max(fade, dur * 0.28) : fade), noiseLevel * (beforePause ? 0.65 : 1));
          T.af.add(s.t1, 0);
          both(T.ah, aA, bA, s.ah || 0);
        }
        break;
      }
      case 'P': {
        if (s.key === 'dx') {
          // Американське [ɾ]: дуже швидкий дзвінкий удар із крихітним розмиканням
          const mid = s.t0 + dur * 0.5;
          T.av.add(aA, lvl * 0.8); T.av.add(mid, lvl * 0.42); T.av.add(bA, lvl * 0.85);
          T.af.add(aA, 0); T.af.add(mid, noiseLevel * 0.6); T.af.add(bA, 0);
          both(T.ah, aA, bA, 0);
          break;
        }
        const velar = s.key === 'к' || (sIsRu && s.key === 'г') || (sIsEn && (s.key === 'k' || s.key === 'g'));
        const release = s.t0 + dur * (velar ? 0.60 : 0.48);
        const burst = s.t1 - release;
        const next = segs[i + 1];
        const clustered = next?.c === 'P' || next?.c === 'A';
        const amplitude = noiseLevel * (clustered ? 0.58 * (1 - 0.3 * fast) : 1);
        const vb = s.vb || 0;
        const aspiration = sIsEn ? (s.ah || 0) : (s.ah || 0) * (s.w?.isLatin ? 0.85 : 0.28);
        T.av.add(aA, vb); T.av.add(release, vb); T.av.add(bA, 0);
        T.af.add(aA, 0); T.af.add(release, 0);
        T.af.add(release + 0.23 * burst, amplitude);
        T.af.add(release + (velar ? 0.66 : 0.53) * burst, amplitude * (velar ? 0.49 : 0.34));
        T.af.add(s.t1, 0);
        T.ah.add(aA, 0); T.ah.add(release, 0);
        T.ah.add(release + 0.45 * burst, aspiration);
        T.ah.add(s.t1, 0);
        break;
      }
      case 'A': {
        const release = s.t0 + dur * 0.39;
        const frication = s.t1 - release;
        T.av.add(aA, s.vb || 0);
        T.av.add(release, s.vb || 0);
        T.av.add(release + 0.24 * frication, lvl);
        T.av.add(bA, lvl * 0.55);
        T.af.add(aA, 0); T.af.add(release, 0);
        T.af.add(release + 0.22 * frication, noiseLevel);
        T.af.add(s.t1 - 0.26 * frication, noiseLevel * 0.80);
        T.af.add(s.t1, 0);
        both(T.ah, aA, bA, 0);
        break;
      }
    }
  }

  // --- 8. Вибірка кривих ---
  const f0st = F0.sample(N, cr);
  if (f0st && directF0 && directMask) {
    for (let i = 0; i < N; i++) {
      if (directMask[i]) f0st[i] = directF0[i];
    }
  }
  const baseSeed = hashTextSeed(text);
  const driftScale = (cStyle === 'sad' || cStyle === 'confused') ? 1.25 : cStyle === 'angry' ? 0.85 : 0.9;
  const drift = smoothNoise(N, cr, 2.5, 0.16 * (0.45 + 0.55 * Math.min(ex, 1.5)) * driftScale, baseSeed ^ 0x1357);
  const jitScale = delivery.jitterMul ?? 1;
  const jit = smoothNoise(N, cr, 70, 0.06 * jitScale, baseSeed ^ 0x2468);

  const onset = new Float32Array(N), tailW = new Float32Array(N), longEnd = new Float32Array(N);
  const microF0 = new Float32Array(N);
  const IF0 = {
    'і': 0.55, 'iy': 0.55, 'у': 0.45, 'uw': 0.45, 'и': 0.30, 'ih': 0.30, 'ы': 0.30, 'ɪ': 0.30,
    'а': -0.25, 'aa': -0.25, 'ae': -0.22, 'ah': -0.18, 'о': -0.05, 'е': 0
  };
  const VOICELESS_SET = new Set(['п', 'т', 'к', 'ф', 'с', 'ш', 'х', 'ц', 'ч', 'p', 't', 'k', 'f', 'th', 's', 'sh', 'ch', 'hh']);
  const VOICED_SET = new Set(['б', 'д', 'ґ', 'з', 'ж', 'дж', 'дз', 'b', 'd', 'g', 'v', 'dh', 'z', 'zh', 'jh']);

  segs.forEach((sg, idx) => {
    if (sg.type !== 'ph') return;
    if (sg.isVowel) {
      const a0 = Math.max(0, Math.floor(sg.t0 * cr)), a1 = Math.min(N - 1, Math.ceil((sg.t0 + 0.035) * cr));
      for (let i = a0; i <= a1; i++) onset[i] = Math.max(onset[i], 1 - (i - a0) / (a1 - a0 + 1));
      const closes = sg.isFinalVowel || segs[idx + 1]?.type === 'pause';
      const b0 = Math.max(0, Math.floor((sg.t1 - Math.min(0.12, sg.dur * 0.6)) * cr)), b1 = Math.min(N - 1, Math.ceil(sg.t1 * cr));
      for (let i = b0; i <= b1; i++) {
        const r = (i - b0) / (b1 - b0 + 1);
        if (closes) { onset[i] = Math.max(onset[i], r); tailW[i] = Math.max(tailW[i], r); }
        if (sg.wordFinal && sg.w && (sg.w.nSyll ?? 0) >= 3) longEnd[i] = Math.max(longEnd[i], r);
      }
      if (ex > 0) {
        const if0 = (IF0[sg.key || ''] ?? 0) * Math.min(1, ex);
        if (if0 !== 0) {
          const v0 = Math.max(0, Math.floor(sg.t0 * cr)), v1 = Math.min(N - 1, Math.ceil(sg.t1 * cr));
          for (let i = v0; i <= v1; i++) {
            const frac = (i / cr - sg.t0) / Math.max(0.01, sg.dur);
            microF0[i] += if0 * Math.sin(Math.PI * Math.min(1, Math.max(0, frac)));
          }
        }
      }
    }
    if ((ex > 0) && (sg.isVowel || sg.c === 'N' || sg.c === 'L')) {
      const prev = segs[idx - 1];
      if (prev?.type === 'ph' && !prev.isVowel && prev.key) {
        const delta = VOICELESS_SET.has(prev.key) ? 0.90 : VOICED_SET.has(prev.key) ? -0.45 : 0;
        if (delta !== 0) {
          const rampStart = sg.t0 - 0.008;
          const rampSpan = 0.012;
          const m0 = Math.max(0, Math.floor(rampStart * cr));
          const m1 = Math.min(N - 1, Math.ceil((sg.t0 + 0.11) * cr));
          const scale = Math.min(1.1, ex);
          for (let i = m0; i <= m1; i++) {
            const t = i / cr;
            const u = Math.min(1, Math.max(0, (t - rampStart) / rampSpan));
            const rise = 0.5 * (1 - Math.cos(Math.PI * u));
            microF0[i] += delta * scale * rise * Math.exp(-Math.max(0, t - sg.t0) / 0.030);
          }
        }
      }
    }
  });

  const fastJ = smoothNoise(N, cr, 130, 1, baseSeed ^ 0x369c);
  const fastS = smoothNoise(N, cr, 130, 1, baseSeed ^ 0x48be);
  const shim = smoothNoise(N, cr, 50, 0.03, baseSeed ^ 0x5adf);
  const clamp = (arr, lo, hi, def) => {
    for (let i = 0; i < arr.length; i++) {
      const v = arr[i];
      arr[i] = Number.isFinite(v) ? Math.min(hi, Math.max(lo, v)) : def;
    }
    return arr;
  };

  const f0 = new Float32Array(N);
  {
    let cursor = 0;
    const fastJDepth = 0.075;
    for (let i = 0; i < N; i++) {
      const time = i / cr;
      while (cursor < N0 - 1 && time >= segs[cursor].t1) cursor++;
      const s = segs[cursor];
      let rxMod = 0;
      if (s.w?.reaction) {
        const age = time - s.t0;
        if (s.isReactionCore && s.w.reaction.style === 'shiver') {
          const env = Math.min(1, age / 0.03, (s.t1 - time) / 0.04);
          rxMod = Math.sin(2 * Math.PI * 22 * age) * (0.65) * Math.max(0, env);
        } else if (s.w.reaction.style === 'laugh' && s.isVowel && s.w.laughKind === 'maniacal' && ex > 0) {
          const env = Math.max(0, Math.min(1, age / 0.025, (s.t1 - time) / 0.03));
          rxMod = Math.sin(2 * Math.PI * 10.5 * age) * (0.24) * env * Math.min(1.2, ex);
        } else if (s.w.reaction.vibrato && s.isVowel && (s.isReactionCore || s.wordFinal) && s.dur > 0.16 && ex > 0) {
          const env = Math.max(0, Math.min(1, (age - 0.05) / 0.07, (s.t1 - time) / 0.05));
          rxMod = Math.sin(2 * Math.PI * 5.6 * age) * (0.14) * env * Math.min(1.2, ex);
        }
      } else if (s.isVowel && ((s.durMul >= 1.65 && s.dur > 0.22) || (delivery.tremor && (s.isStressed || s.isFinalVowel) && s.dur > 0.22)) && ex > 0) {
        const age = time - s.t0;
        const env = Math.max(0, Math.min(1, (age - 0.05) / 0.07, (s.t1 - time) / 0.05));
        const depth = s.durMul >= 1.65
          ? (0.12)
          : (delivery.tremor ?? 0) * (0.55);
        const rateHz = cStyle === 'sad' ? 6.1 : 5.4;
        rxMod = Math.sin(2 * Math.PI * rateHz * age) * depth * env * Math.min(1.2, ex);
      }
      f0[i] = opts.basePitch * Math.pow(2, (f0st[i] * intonation + microF0[i] + drift[i] + jit[i] + rxMod + fastJ[i] * fastJDepth * (0.12 + onset[i])) / 12);
    }
    clamp(f0, 50, 600, opts.basePitch);
  }

  const f1 = clamp(T.f1.sample(N, cr), 150, 6500, 1000);
  const f2 = clamp(T.f2.sample(N, cr), 150, 6500, 1000);
  const f3 = clamp(T.f3.sample(N, cr), 150, 6500, 1000);
  const f4 = clamp(T.f4.sample(N, cr), 150, 6500, 1000);

  const av = T.av.sample(N, cr);
  for (let i = 0; i < N; i++) av[i] *= 1 + shim[i] + fastS[i] * (0.045) * (0.12 + onset[i]);
  clamp(av, 0, 1.5, 0);
  if (dialogue) dialogue.shape(phrases, cr, opts.basePitch, f0, av);
  const rawAv = (delivery.breathAdd || delivery.voiceScale !== undefined)
    ? av.slice()
    : av;
  if (delivery.voiceScale !== undefined) {
    for (let i = 0; i < N; i++) av[i] *= delivery.voiceScale;
  }

  const ah = clamp(T.ah.sample(N, cr), 0, 1.5, 0);
  const af = clamp(T.af.sample(N, cr), 0, 2, 0);
  const nf = clamp(T.nf.sample(N, cr), 300, 9000, 3000);
  const nq = clamp(T.nq.sample(N, cr), 0.3, 12, 1);
  const tilt = clamp(T.tilt.sample(N, cr), 1500, 9000, 3500);
  for (let i = 0; i < N; i++) tilt[i] *= 1 - 0.2 * reg.high + 0.08 * reg.bass;

  {
    const t0i = Math.floor(speechEnd * cr), len = Math.max(2, Math.round(0.07 * cr));
    for (let i = 0; i < N; i++) {
      let g = 1;
      if (i >= t0i) { const x = Math.min(1, (i - t0i) / len); g = 1 - x * x * (3 - 2 * x); }
      if (i < 6) g = Math.min(g, i / 6);
      if (g < 1) { av[i] *= g; rawAv[i] *= g; ah[i] *= g; af[i] *= g; }
    }
  }

  {
    const ref = opts.basePitch, k = 0.03;
    for (let i = 0; i < N; i++) {
      const st = 12 * Math.log2(f0[i] / ref);
      tilt[i] *= Math.max(0.70, Math.min(1.04, 1 - k * Math.max(0, st) + 0.01 * Math.max(0, -st)));
    }
  }

  {
    if (delivery.breathAdd) {
      const isWhisper = cStyle === 'whisper';
      const breathAmt = delivery.breathAdd * (isWhisper ? 1 : Math.min(1.25, 0.45 + 0.55 * ex));
      for (let i = 0; i < N; i++) {
        if (rawAv[i] > 0.005) {
          ah[i] = Math.min(1.5, ah[i] + rawAv[i] * breathAmt);
        }
      }
    }
    const quiet = delivery.gain < 0.8 && cStyle !== 'whisper' ? 0.35 : 0;
    for (let i = 0; i < N; i++) {
      const st = 12 * Math.log2(f0[i] / opts.basePitch);
      const low = Math.max(0, Math.min(1, (-st - 1.5) / 4));
      const w = Math.min(1, 0.7 * low + 0.55 * longEnd[i] + 0.35 * tailW[i] + quiet);
      const voiced = Math.min(1, av[i] * 3);
      ah[i] = Math.min(1.5, ah[i] + w * voiced * 0.06);
      tilt[i] *= 1 - 0.16 * w * voiced;
    }
  }

  const nzF = clamp(T.nzF.sample(N, cr), 300, 4000, 1200);
  const nzG = clamp(T.nzG.sample(N, cr), -30, 0, 0);

  const breathDiff = Math.abs(opts.breathiness - 1.0) > 0.001;
  const oqDiff = Math.abs(opts.oqBase - 0.58) > 0.001;
  const extraNasal = (delivery.nasalAdd ?? 0) + opts.nasalBias;
  const nasalDiff = extraNasal > 0.001;
  if (breathDiff || oqDiff || nasalDiff) {
    const tiltFactor = oqDiff ? Math.max(0.65, Math.min(1.35, 1 - (opts.oqBase - 0.58) * 1.4)) : 1;
    const extraBreath = opts.breathiness > 1.0 ? (opts.breathiness - 1.0) * 0.06 : 0;
    for (let i = 0; i < N; i++) {
      if (breathDiff) {
        const voiced = Math.min(1, av[i] * 3);
        ah[i] = Math.max(0, Math.min(1.5, ah[i] * opts.breathiness + extraBreath * voiced));
      }
      if (oqDiff) tilt[i] = Math.max(1200, Math.min(9000, tilt[i] * tiltFactor));
      if (nasalDiff) nzG[i] = Math.max(-28, nzG[i] - extraNasal * 24);
    }
  }

  const oq = clamp(T.oq.sample(N, cr), 0.40, 0.84, opts.oqBase);
  const ta = clamp(T.ta.sample(N, cr), 0.006, 0.072, 0.014);
  const velum = clamp(T.velum.sample(N, cr), 0, 1, 0);
  if (nasalDiff) {
    for (let i = 0; i < N; i++) velum[i] = Math.min(1, velum[i] + extraNasal * 0.85);
  }
  const trill = clamp(T.trill.sample(N, cr), 0, 1, 0);
  const cIdx = clamp(T.cIdx.sample(N, cr), 1, 23, 16);
  const areas = T.areas.map(tr => clamp(tr.sample(N, cr), 0.02, 8.8, 2.5));

  return { segs,
    lang: resolvedLang,
    cr,
    N,
    speechEnd,
    total,
    gain: delivery.gain,
    style: cStyle,
    high: reg.high,
    curves: { f0, f1, f2, f3, f4, av, ah, af, nf, nq, tilt, nzF, nzG },
    telemetry: { oq, ta, velum, trill, cIdx, areas } };
}
