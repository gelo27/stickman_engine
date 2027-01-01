// @ план фрази: форманти, форма рота, згладжені криві
import { RU_FULL_SOFT } from '../phonetics/ru.js';
import { FULL_SOFT } from '../phonetics/uk.js';
import { PHONEMES } from '../phonetics/ukSounds.js';
export class Track {
  p = [];
  def;
  constructor(def = 0) {
    this.def = def;
  }
  add(t, v) {
    this.p.push([t, v]);
    return this;
  }
  sample(N, cr) {
    const out = new Float32Array(N);
    if (!this.p.length) {
      out.fill(this.def);
      return out;
    }
    const q = this.p.map((a, i) => [a[0], a[1], i]).sort((a, b) => a[0] - b[0] || a[2] - b[2]);
    let j = 0;
    for (let i = 0; i < N; i++) {
      const t = i / cr;
      while (j < q.length - 1 && q[j + 1][0] <= t) j++;
      if (t <= q[0][0]) {
        out[i] = q[0][1];
        continue;
      }
      if (j >= q.length - 1) {
        out[i] = q[q.length - 1][1];
        continue;
      }
      const t0 = q[j][0], t1 = q[j + 1][0];
      const s = t1 > t0 ? (t - t0) / (t1 - t0) : 1;
      const e = s * s * (3 - 2 * s);
      out[i] = q[j][1] + (q[j + 1][1] - q[j][1]) * e;
    }
    return out;
  }
}

export function smoothNoise(N, cr, cutoff, sigma, seed = 1) {
  const out = new Float32Array(N);
  const a = 1 - Math.exp(-2 * Math.PI * cutoff / cr);
  let state = (seed >>> 0) || 1;
  const nextRand = () => {
    state = (state + 0x6D2B79F5) >>> 0;
    let t = Math.imul(state ^ (state >>> 15), 1 | state);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
  let y = 0, sum = 0;
  for (let i = 0; i < N; i++) {
    y += ((nextRand() * 2 - 1) - y) * a;
    out[i] = y;
    sum += y;
  }
  const mean = N > 0 ? sum / N : 0;
  let s2 = 0;
  for (let i = 0; i < N; i++) {
    const centered = out[i] - mean;
    out[i] = centered;
    s2 += centered * centered;
  }
  const rms = Math.sqrt(s2 / Math.max(1, N)) || 1;
  for (let i = 0; i < N; i++) out[i] *= sigma / rms;
  return out;
}

export function formantTargets(
  segs,
  i,
  fast,
  isRu,
  isEn
) {
  const s = segs[i];
  let f1 = s.f1 ?? 500, f2 = s.f2 ?? 1500, f3 = s.f3 ?? 2500, f4 = s.f4 ?? 3500;
  if (s.isVowel) {
    if (isEn) {
      const isReduced = s.key === 'ax' || s.key === 'axr';
      if (!isReduced) {
        const keep = (s.key === 'iy' || s.key === 'uw' || s.key === 'er' || s.key === 'ae' || s.key === 'aa') ? 0.72 : 1;
        const r = (s.isStressed ? 0 : (s.w?.isFunc ? 0.16 : 0.06) * (1 + fast)) * keep * (1);
        f1 += (500 - f1) * r;
        f2 += (1460 - f2) * r;
        f3 += (2480 - f3) * r;
        if (s.isStressed) {
          f1 += (f1 - 500) * 0.06;
          f2 += (f2 - 1460) * 0.06;
        }
      }
    } else if (isRu) {
      // Послаблені російські голосні (ɐ, ə, ɪ, ɛ) вже мають ослаблені цілі
      const isReduced = s.key === 'ɐ' || s.key === 'ə' || s.key === 'ɪ' || s.key === 'ɛ';
      if (!isReduced) {
        const keep = (s.key === 'ы' || s.key === 'и') ? 0.50 : 1;
        const r = (s.isStressed ? 0 : (s.w?.isFunc ? 0.20 : 0.08) * (1 + fast)) * keep * (1);
        f1 += (510 - f1) * r;
        f2 += (1450 - f2) * r;
        f3 += (2520 - f3) * r;
        if (s.isStressed) {
          f1 += (f1 - 510) * 0.08;
          f2 += (f2 - 1450) * 0.08;
        }
      }
    } else {
      const keep = (s.key === 'и' || s.key === 'і') ? 0.45 : 1;
      const r = (s.isStressed ? 0 : (s.w?.isFunc ? 0.22 : 0.10) * (1 + 1.1 * (fast || 0))) * keep * (1);
      f1 += (520 - f1) * r;
      f2 += (1500 - f2) * r;
      f3 += (2550 - f3) * r;
      if (s.isStressed) {
        f1 += (f1 - 520) * 0.07;
        f2 += (f2 - 1500) * 0.07;
      }
    }
  } else {
    const nx = segs[i + 1];
    if (isEn) {
      if (s.key === 'hh' && nx?.isVowel) {
        return [nx.f1 ?? f1, nx.f2 ?? f2, nx.f3 ?? f3, f4];
      }
      if (s.key === 'k' || s.key === 'g') {
        const vowel = nx?.isVowel ? nx : segs[i - 1];
        if (vowel?.isVowel) {
          const place = Math.min(2380, 1080 + 0.55 * (vowel.f2 ?? 1350));
          return [f1, place - 120, place + 180, f4];
        }
      }
      if (nx?.isVowel) {
        const blend = (s.key === 'w' || s.key === 'y' || s.key === 'r')
          ? 0.08
          : s.key === 'dl' ? 0.12 : 0.22;
        f2 += ((nx.f2 ?? 1500) - f2) * blend;
        f3 += ((nx.f3 ?? 2500) - f3) * blend * 0.45;
      }
      return [f1, f2, f3, f4];
    }

    if (s.soft && s.key !== 'й') {
      const strength = isRu
        ? (RU_FULL_SOFT.has(s.key || '') ? 0.67 : 0.42)
        : (FULL_SOFT.has(s.key || '') ? 0.59 : 0.34);
      const targetF2 = isRu ? 2380 : 2340;
      const targetF3 = isRu ? 3000 : 2950;
      f2 += (targetF2 - f2) * strength;
      f3 += (targetF3 - f3) * strength * (isRu ? 0.52 : 0.48);
      f1 *= 1 - (isRu ? 0.12 : 0.10) * strength;
    }
    if (s.key === 'к' || (isRu && s.key === 'г')) {
      const vowel = nx?.isVowel ? nx : segs[i - 1];
      if (vowel?.isVowel) {
        const minPalatal = isRu && s.soft ? 2260 : 0;
        const place = Math.max(minPalatal, Math.min(2420, 1120 + 0.57 * (vowel.f2 ?? 1250)));
        return [f1, place - 120, place + 180, f4];
      }
    }
    if (nx?.isVowel) {
      const blend = s.iotGlide
        ? 0.045
        : s.soft
          ? (isRu ? 0.08 : 0.10)
          : isRu && s.key === 'л'
            ? 0.20 // Зберігаємо темне російське [ɫ]
            : s.c === 'L' ? 0.35 : 0.26;
      f2 += ((nx.f2 ?? 1500) - f2) * blend;
      f3 += ((nx.f3 ?? 2500) - f3) * blend * 0.5;
      if (!isRu && s.key === 'в' && !s.soft && (nx.key === 'о' || nx.key === 'у')) f2 *= 0.90;
    }
  }
  return [f1, f2, f3, f4];
}

export function areaTargets(segs, i, fast) {
  const s = segs[i];
  const baseAreas = (s.areas ?? PHONEMES['а'].areas).slice();

  if (s.isVowel) {
    const keep = (s.key === 'и' || s.key === 'і' || s.key === 'ы') ? 0.5 : 1.0;
    const red = (s.isStressed ? 0 : (s.w?.isFunc ? 0.22 : 0.10) * (1 + fast)) * keep * (1);
    if (red > 0.001) {
      for (let m = 0; m < 24; m++) baseAreas[m] += (2.5 - baseAreas[m]) * red;
    }
    return baseAreas;
  }

  if (s.soft && s.key !== 'й') {
    const iAreas = PHONEMES['і'].areas;
    const strength = FULL_SOFT.has(s.key || '') ? 0.52 : 0.30;
    for (let m = 3; m < 20; m++) {
      if (s.cIdx !== undefined && Math.abs(m - s.cIdx) <= 1 && (s.c === 'P' || s.c === 'A' || s.c === 'F' || s.c === 'N')) continue;
      baseAreas[m] += (iAreas[m] - baseAreas[m]) * strength;
    }
  }

  const nx = segs[i + 1]?.isVowel ? segs[i + 1] : (segs[i - 1]?.isVowel ? segs[i - 1] : null);
  if (nx && nx.areas) {
    const blend = s.c === 'P' || s.c === 'A' ? 0.45 : 0.35;
    for (let m = 0; m < 24; m++) {
      if (s.cIdx !== undefined && Math.abs(m - s.cIdx) <= 2) continue;
      baseAreas[m] += (nx.areas[m] - baseAreas[m]) * blend;
    }
  }
  return baseAreas;
}
