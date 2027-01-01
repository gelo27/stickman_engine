// @ план фрази: цілі висоти голосу для кожного складу
import { interpolatePitch } from './ukMelody.js';
export function pitchTargets({ ex, phrases, resolvedLang, delivery, cStyle, ukDialogue, dialogue, directF0, directMask, LIGHT_PRE_PARTICLES, cr, N, prosodyByWord, F0 }) {
  for (const ph of phrases) {
    const kind = ph.kind;
    const lp = ph.list;
    const { nucleus } = ph;
    if (!nucleus) continue;
    const phLang = ph.lang ?? resolvedLang;
    const phIsRu = phLang === 'ru';
    const phIsEn = phLang === 'en';
    const yesNo = (kind === 'question' || kind === 'surprised_question') && !ph.wh;
    const range = Math.min(ex * delivery.range, 1.25);
    const limit = 4.8;
    const reactionLimit = 5.6;
    const pitchShift = delivery.pitch * (0.55) * Math.min(1.25, ex);
    const slopeMul = delivery.slopeMul ?? 1;
    const stressLift = delivery.stressLift ?? 1;
    const baseline = (p) => pitchShift + (0.9 * (slopeMul <= 0.3 ? 0.55 : 1) - 2.55 * slopeMul * p) * range;

    // Російська ІК-3 для питань «так чи ні» проти низького підйому американського питання
    const isRuIk3 = phIsRu && yesNo;
    const isEnRise = phIsEn && yesNo;
    const accent = (phIsEn
      ? ({ period: 2.6, question: yesNo ? -0.6 : 3.0, surprised_question: 4.2, excl: 3.3, excl_strong: 3.9, comma: 2.0, ellipsis: 1.4 }[kind] ?? 2.5)
      : phIsRu
        ? ({ period: 2.5, question: yesNo ? 4.3 : 3.3, surprised_question: 5.2, excl: 3.3, excl_strong: 3.9, comma: 2.2, ellipsis: 1.4 }[kind] ?? 2.5)
        : ({ period: 2.6, question: yesNo ? 3.1 : 2.6, surprised_question: 4.6, excl: 3.2, excl_strong: 3.8, comma: 2.1, ellipsis: 1.4 }[kind] ?? 2.5)) * (lp === 'mid' ? 0.90 : lp === 'last' ? 1.08 : 1);

    const isUkNonFinalYesNo = !phIsRu && !phIsEn && yesNo && !nucleus.isFinalVowel;
    const baseEndMap = {
      period: (phIsRu || phIsEn) ? -3.0 : -2.7,
      question: isEnRise
        ? 4.0
        : isRuIk3
          ? (nucleus.isFinalVowel ? 3.4 : -1.1)
          : (yesNo ? (isUkNonFinalYesNo ? 1.65 : (ph.focus && !ph.focus.isFinalVowel ? 1.8 : 3.3)) : ((phIsRu || phIsEn) ? -2.3 : -1.9)),
      surprised_question: isRuIk3 && !nucleus.isFinalVowel ? 1.8 : 5.0,
      excl: -0.95,
      excl_strong: -0.65,
      comma: lp === 'mid' ? 1.05 : ((phIsRu || phIsEn) ? 1.40 : 1.20),
      ellipsis: -1.25
    };
    let rawEnd = baseEndMap[kind] ?? -2.0;
    if (kind === 'period' && delivery.periodEndOverride !== undefined) {
      rawEnd = delivery.periodEndOverride;
    } else if (kind === 'comma') {
      if (cStyle === 'confused') rawEnd = 2.4;
      else if (cStyle === 'surprised') rawEnd = 2.2;
      else if (cStyle === 'sad') rawEnd = -0.35;
      else if (cStyle === 'angry') rawEnd = -0.25;
      else if (cStyle === 'bouncy' || cStyle === 'excited') rawEnd += 0.55;
    } else if (kind === 'excl' || kind === 'excl_strong') {
      if (cStyle === 'angry') rawEnd = -2.4;
      else if (cStyle === 'sad') rawEnd = -2.2;
      else if (cStyle === 'surprised') rawEnd = kind === 'excl_strong' ? 2.4 : 2.1;
      else if (cStyle === 'bouncy' || cStyle === 'excited') rawEnd = kind === 'excl_strong' ? -0.35 : -0.55;
    } else if (kind === 'question' && !yesNo) {
      if (cStyle === 'confused') rawEnd = 1.9;
      else if (cStyle === 'surprised') rawEnd = 2.6;
      else if (cStyle === 'angry') rawEnd = -2.6;
    }
    // Вершина питання лишається на наголошеному голосному. Слабкі склади після нього заспокоюються.
    if (ukDialogue && kind === 'question') rawEnd = yesNo ? (nucleus.isFinalVowel ? 2.1 : -0.45) : -1.65;
    if (phIsEn && kind === 'question') {
      if (yesNo) rawEnd = 2.65;
      else if (dialogue && cStyle === 'confused') rawEnd = -1.4;
    }
    const end = pitchShift + (rawEnd + delivery.end + (lp === 'last' ? -0.7 : 0)) * range;
    const hasReaction = ph.segs.some(s => Boolean(s.w?.reaction));

    if (!hasReaction && directF0 && directMask) {
      const span = Math.max(0.05, ph.t1 - ph.t0);
      const firstPh = ph.segs.find(s => s.type === 'ph');
      const startsUnstressed = Boolean(firstPh && (!firstPh.isStressed || firstPh.w?.isFunc));
      const reset = dialogue ? (ph === phrases[0] ? dialogue.opening : 0.48) : 0;
      const startLift = reset + (startsUnstressed ? 0.16 : 0.72) * (slopeMul <= 0.3 ? 0.55 : 1);
      const pNuc = Math.max(0.18, nucleus.p ?? 0.5);
      const decl = (p) => pitchShift + (startLift - 1.55 * slopeMul * Math.min(p, pNuc)) * range;

      const isFallingEnd = end <= decl(pNuc);
      let nucCrest = isRuIk3 && !nucleus.isFinalVowel
        ? 0.56
        : cStyle === 'angry'
          ? delivery.crest
          : cStyle === 'excited'
            ? 0.38
            : cStyle === 'bouncy'
              ? 0.44
              : cStyle === 'surprised'
                ? 0.32
                : (cStyle === 'sarcastic' || cStyle === 'confused')
                  ? 0.68
                  : delivery.crest;
      if (nucleus.isFinalVowel && isFallingEnd && !yesNo && cStyle !== 'surprised' && cStyle !== 'confused') {
        nucCrest = Math.min(nucCrest, 0.45);
      }
      // Лишаємо місце для підйому знизу вгору в останньому дзвінкому складі.
      if (phIsEn && kind === 'question') nucCrest = Math.min(nucCrest, yesNo ? 0.37 : 0.46);
      const tNucPeak = nucleus.t0 + nucCrest * nucleus.dur;
      const declAtPeak = decl((tNucPeak - ph.t0) / span);

      const gestures = [];
      let preCount = 0;

      for (let si = 0; si < ph.segs.length; si++) {
        const s = ph.segs[si];
        if (!s.isVowel) continue;
        const primary = s === nucleus;
        if (!primary && !s.isStressed) continue;

        const tPeak = primary ? tNucPeak : (s.t0 + 0.46 * s.dur);
        let amp = 0;
        if (primary) {
          if (isEnRise) amp = -0.85 * range;
          else if (cStyle === 'angry') amp = (accent + 0.85) * range;
          else if (cStyle === 'surprised') amp = accent * 1.18 * range;
          else if (cStyle === 'sarcastic') amp = accent * 1.05 * range;
          else if (cStyle === 'confused') amp = Math.max(accent * 0.82, 2.0) * range;
          else if (cStyle === 'sad') amp = accent * 0.58 * range;
          else amp = accent * range;
          if (phIsEn && dialogue && !yesNo) amp *= kind === 'comma' ? 0.64 : 0.82;
        } else {
          const lightParticle = Boolean(s.w && (s.w.nSyll ?? 0) <= 1 && LIGHT_PRE_PARTICLES.has(s.w.text));
          const downstep = Math.pow(0.84, preCount++);
          let preAmp = (ph.focus ? 0.48 : 0.68) * stressLift * range * downstep * (lightParticle ? 0.60 : 1.0);
          if (cStyle === 'sad') preAmp *= 0.65;
          else if (cStyle === 'angry') preAmp *= 1.15;
          if (dialogue && ph.focus && tPeak > tNucPeak) preAmp *= 0.46;
          amp = Math.min(preAmp, Math.max(0.85, Math.abs(accent) * 0.68 * range));
        }

        let prevPh;
        for (let k = si - 1; k >= 0; k--) {
          if (ph.segs[k].type === 'ph') { prevPh = ph.segs[k]; break; }
        }
        const prevVoiced = Boolean(prevPh && prevPh.w === s.w && (prevPh.isVowel || prevPh.c === 'N' || prevPh.c === 'L' || prevPh.c === 'T'));
        const minRise = phIsEn ? (primary ? 0.115 : 0.085) : 0.052;
        const riseW = Math.max(minRise, (tPeak - s.t0) + (prevVoiced ? 0.032 : 0.014));
        const fallW = primary
          ? (isRuIk3 && !s.isFinalVowel
              ? 0.068
              : s.isFinalVowel
                ? Math.max(0.055, (s.t1 - tPeak) + (isFallingEnd ? 0 : 0.025))
                : Math.max(0.095, (s.t1 - tPeak) + 0.070))
          : Math.max(0.075, (s.t1 - tPeak) + 0.055);

        const wantsScoop = primary && amp > 1.2 && (
          cStyle === 'bouncy' || cStyle === 'excited' || cStyle === 'sarcastic' || cStyle === 'confused' || (yesNo && !isEnRise)
        );
        const scoopAmp = wantsScoop
          ? ((cStyle === 'sarcastic' || cStyle === 'confused') ? 0.85 * range : 0.45 * range)
          : 0;
        gestures.push({
          tPeak, riseW, fallW, amp,
          scoopT: wantsScoop ? s.t0 - 0.008 : undefined,
          scoopAmp,
        });
      }

      const i0 = Math.max(0, Math.floor(ph.t0 * cr));
      const i1 = Math.min(N - 1, Math.ceil(ph.t1 * cr));
      // Зміни висоти на кінцевих /s/, /t/ тощо нечутні.
      let pitchEnd = ph.t1;
      if (phIsEn) {
        for (let j = ph.segs.length - 1; j >= 0; j--) {
          const tail = ph.segs[j];
          if (!tail.isTail || tail.c === 'N' || tail.c === 'L' || tail.av) break;
          pitchEnd = tail.t0;
        }
      }
      const postSpan = Math.max(0.05, pitchEnd - tNucPeak);
      const melody = ukDialogue && !phIsEn
        ? dialogue.melody(phrases, phrases.indexOf(ph), w => prosodyByWord.get(w)?.prominence ?? 1) : null;
      // Попередня репліка забарвлює лише початок відповіді.
      const opening = ph === phrases[0] ? dialogue?.opening ?? 0 : 0;
      for (let idx = i0; idx <= i1; idx++) {
        const t = idx / cr;
        if (melody) {
          directF0[idx] = pitchShift + interpolatePitch(melody, t) + opening * Math.max(0, 1 - (t - ph.t0) / 0.5);
          directMask[idx] = 1;
          continue;
        }
        const p = Math.min(1, Math.max(0, (t - ph.t0) / span));
        let baseVal = decl(p);
        if (t > tNucPeak) {
          const u = Math.min(1, (t - tNucPeak) / postSpan);
          const e = u * u * (3 - 2 * u);
          baseVal = declAtPeak + (end - declAtPeak) * e;
        }
        let bump = 0;
        for (const g of gestures) {
          if (t >= g.tPeak - g.riseW && t <= g.tPeak) {
            const u = (t - (g.tPeak - g.riseW)) / g.riseW;
            bump += g.amp * 0.5 * (1 - Math.cos(Math.PI * u));
          } else if (t > g.tPeak && t <= g.tPeak + g.fallW) {
            const u = (t - g.tPeak) / g.fallW;
            bump += g.amp * 0.5 * (1 + Math.cos(Math.PI * u));
          }
          if (g.scoopT !== undefined && g.scoopAmp) {
            const dt = Math.abs(t - g.scoopT);
            if (dt < 0.045) bump -= g.scoopAmp * 0.5 * (1 + Math.cos(Math.PI * dt / 0.045));
          }
        }
        directF0[idx] = Math.max(-limit, Math.min(limit, baseVal + bump));
        directMask[idx] = 1;
      }
      const phIdx = phrases.indexOf(ph);
      const leadFloor = phIdx === 0 ? 0 : Math.max(0, i0 - Math.ceil(0.05 * cr));
      for (let idx = i0 - 1; idx >= leadFloor && !directMask[idx]; idx--) {
        directF0[idx] = directF0[i0];
        directMask[idx] = 1;
      }
      const nextPh = phrases[phIdx + 1];
      const tailCeil = !nextPh
        ? N - 1
        : Math.min(N - 1, Math.floor((nextPh.t0 - 0.02) * cr), Math.ceil((ph.t1 + 0.08) * cr));
      for (let idx = i1 + 1; idx <= tailCeil && !directMask[idx]; idx++) {
        directF0[idx] = directF0[i1];
        directMask[idx] = 1;
      }
      continue;
    }

    const add = (time, value) => F0.add(time, Math.max(-limit, Math.min(limit, value)));
    const addRx = (time, value) => F0.add(time, Math.max(-reactionLimit, Math.min(reactionLimit, value)));
    add(ph.t0, baseline(0));

    for (const s of ph.segs) {
      const w = s.w;
      if (w?.reaction) {
        if (s.wordInitial && w.reactionCore && w.reactionEnd) {
          const vowel = w.reactionCore;
          const last = w.reactionEnd;
          const rKind = w.reactionKind || 'period';
          const rxStyle = w.reaction.style;
          const mood = delivery.reaction || (
            rKind === 'excl' || rKind === 'excl_strong' || rKind === 'surprised_question'
              ? 'lively'
              : rKind === 'ellipsis' ? 'trailing' : 'soft'
          );
          const [start, peak, finish] = w.reaction[mood];
          const localRange = range * (0.74);
          const base = baseline(vowel.p ?? 0.5);

          if (rxStyle === 'laugh') {
            const laughVowels = ph.segs.filter(seg => seg.w === w && seg.isVowel);
            const lKind = w.laughKind ?? w.reaction.laughKind ?? 'open';
            const nV = Math.max(1, laughVowels.length);
            laughVowels.forEach((lv, k) => {
              const lastV = k === nV - 1;
              let sOff = start;
              let pOff = peak;
              let fOff = finish;
              let crestPos = 0.35;
              if (lKind === 'giggle') {
                const hop = k % 2 === 0 ? 0.65 : -0.35;
                const drop = k * 0.42;
                sOff = start + 2.4 + hop - drop * 0.4;
                pOff = peak + 3.0 + hop - drop * 0.5;
                fOff = finish + 1.4 - drop * 0.5;
                crestPos = 0.40;
              } else if (lKind === 'deep') {
                const drop = k * 1.45;
                sOff = start - 2.2 - drop * 0.65;
                pOff = peak - 1.8 - drop * 0.9;
                fOff = finish - 2.2 - drop * 0.85;
                crestPos = 0.30;
              } else if (lKind === 'chuckle') {
                const drop = k * 0.85;
                sOff = start * 0.7 - drop * 0.5;
                pOff = peak * 0.72 - drop * 0.75;
                fOff = finish * 0.8 - drop * 0.7;
                crestPos = 0.36;
              } else if (lKind === 'snicker') {
                const drop = k * 0.9;
                sOff = start * 0.75 - drop * 0.5;
                pOff = peak * 0.8 - drop * 0.8;
                fOff = finish - drop * 0.7;
                crestPos = 0.42;
              } else if (lKind === 'maniacal') {
                const progress = nV > 1 ? k / (nV - 1) : 0;
                const arc = k === 1 ? 1.4 : progress > 0.6 ? -(progress - 0.5) * 6.2 : 0.4;
                const zig = (k % 2 === 0 ? 0.85 : -0.75);
                sOff = start + arc + zig * 0.5;
                pOff = peak + 1.2 + arc + zig;
                fOff = finish + arc * 0.8 - (lastV ? 1.8 : 0);
                crestPos = 0.32;
              } else {
                const stepDrop = k * 1.1;
                sOff = start - stepDrop * 0.6;
                pOff = peak - stepDrop;
                fOff = finish - stepDrop * 0.75;
              }
              addRx(lv.t0, base + sOff * localRange);
              addRx(lv.t0 + lv.dur * crestPos, base + pOff * localRange);
              addRx(lv.t1, base + fOff * localRange);
            });
            continue;
          }

          if (rxStyle === 'shush' || rxStyle === 'scoff') {
            continue;
          }

          const kindBoost = rKind === 'surprised_question' ? 0.85 : rKind === 'excl_strong' ? 0.65 : 0;
          const crest = peak + kindBoost + (vowel.isFocus ? 0.45 : 0);
          const final = (
            rKind === 'surprised_question' && !w.reaction.breath
              ? Math.max(finish, 4.7)
              : rKind === 'question' && !w.reaction.breath
                ? Math.max(finish, 2.8)
                : finish
          ) + delivery.end * 0.45;

          addRx(s.t0, base + start * localRange);
          if ((rxStyle === 'surprise' || rxStyle === 'joy') && vowel.dur > 0.11) {
            addRx(vowel.t0 + vowel.dur * 0.09, base + (start - 0.35) * localRange);
          } else {
            addRx(vowel.t0 + vowel.dur * 0.12, base + start * localRange);
          }
          const crestRatio = rxStyle === 'surprise' || rxStyle === 'pain'
            ? 0.36 + (delivery.crest - 0.58) * 0.55
            : 0.42 + (delivery.crest - 0.58) * 0.65;
          addRx(vowel.t0 + vowel.dur * crestRatio, base + crest * localRange);
          addRx(vowel.t0 + vowel.dur * 0.86, base + (0.24 * crest + 0.76 * final) * localRange);
          addRx(last.t1, base + final * localRange);
        }
        continue;
      }
      if (!s.isVowel) continue;
      const base = baseline(s.p ?? 0.5);
      const primary = s === nucleus;
      let val = base;
      if (primary) val += accent * range;
      else if (s.isStressed) val += (ph.focus ? 0.52 : 0.92) * stressLift * range;
      if (s.key === 'і' || s.key === 'у' || s.key === 'и') val += 0.23 * range;

      if (isRuIk3 && primary && !s.isFinalVowel && cStyle !== 'angry' && cStyle !== 'sad' && cStyle !== 'sarcastic') {
        // Різкий підйом ІК-3 і одразу спад після центру
        add(s.t0 + 0.08 * s.dur, base);
        add(s.t0 + 0.56 * s.dur, val);
        add(s.t1 + 0.02, base - 0.6 * range);
      } else if (cStyle === 'angry' && (primary || s.isStressed)) {
        const peakBoost = primary ? 1.15 : 0.75;
        add(s.t0 + 0.05 * s.dur, base + 0.45 * range);
        add(s.t0 + delivery.crest * s.dur, val + peakBoost * range);
        add(s.t1, primary && s.isFinalVowel ? end : base - 1.05 * range);
      } else if (cStyle === 'sarcastic' && primary) {
        add(s.t0 + 0.14 * s.dur, base - 1.15 * range);
        add(s.t0 + delivery.crest * s.dur, base + accent * 1.15 * range);
        add(s.t1, s.isFinalVowel ? end : base - 0.55 * range);
      } else if (cStyle === 'confused' && primary) {
        add(s.t0 + 0.14 * s.dur, base - 0.85 * range);
        add(s.t0 + delivery.crest * s.dur, base + Math.max(accent * 0.85, 2.2) * range);
        if (s.isFinalVowel) add(s.t1, end);
      } else if (cStyle === 'surprised' && primary) {
        add(s.t0 + 0.06 * s.dur, base + 0.4 * range);
        add(s.t0 + delivery.crest * s.dur, base + accent * 1.25 * range);
        add(s.t1, s.isFinalVowel ? end : base + accent * 0.70 * range);
      } else if ((cStyle === 'bouncy' || cStyle === 'excited') && (primary || s.isStressed)) {
        add(s.t0 + 0.10 * s.dur, base - 0.25 * range);
        add(s.t0 + delivery.crest * s.dur, val);
        add(s.t1, s.isFinalVowel ? end : (0.62 * val + 0.38 * base));
      } else if (cStyle === 'sad' && (primary || s.isStressed)) {
        add(s.t0 + 0.18 * s.dur, base + (primary ? accent * 0.58 : 0.55 * stressLift) * range);
        add(s.t1, s.isFinalVowel ? end : base - 0.70 * range);
      } else if (cStyle === 'tender' && (primary || s.isStressed)) {
        add(s.t0 + 0.10 * s.dur, base - 0.20 * range);
        add(s.t0 + delivery.crest * s.dur, val);
        if (s.isFinalVowel) add(s.t1, end);
      } else {
        if (primary) add(s.t0 + 0.10 * s.dur, base);
        add(s.t0 + (primary ? delivery.crest : 0.45) * s.dur, val);
        if (s.isFinalVowel) add(s.t1, end);
      }
    }
    if (!ph.segs[ph.segs.length - 1]?.w?.reaction) add(ph.t1, end);
  }
}
