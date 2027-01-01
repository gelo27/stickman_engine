// @ увесь голос: спланована фраза на вході, готовий звук на виході
import { human, releases, lively } from './lively.js';
import { settings, renderTract, mouthShapes } from './tract.js';
import { openness, steadiness, toner, evener, husher } from './tone.js';
import { closing, OUT_RATE, finisher } from './dsp.js';
import { bands } from './bands.js';
import { translate } from './languages.js';
// Спланована фраза на вході, готовий звук на виході: увесь голос, шматок за шматком або одним викликом.

/** Усі числа, якими можна налаштувати голос, за етапами. */
export const defaults = { speech: human, airway: settings, tone: openness, loudness: steadiness, closing, bands, releases };

// Голосні доходять до обмежувача значно нижче його коліна, бо тиск на нього сплющує піки, і голос
// звучить напружено. Решту сили додаємо після нього.
const INTO = 0.615, OUT = 1.70;

const overlay = (table, changes) => Object.fromEntries(Object.entries(table).map(([key, row]) =>
  [key, changes?.[key] ? row.map((v, i) => changes[key][i] ?? v) : row]));

const named = s => s.spoken ? { ...s, key: s.spoken } : s;

/** У `tuning` лише те, що відрізняється від `defaults`. `pieces` заповнює `samples` по порядку й віддає, скільки вже остаточних. */
export function openAirway(take, tuning = {}) {
  const person = lively(translate(take), { ...tuning.speech, releases: overlay(releases, tuning.releases) }), { plan } = person;
  const airway = { ...settings, ...tuning.airway }, length = Math.ceil((plan.total + 0.05) * OUT_RATE);
  const raw = new Float32Array(length), samples = new Float32Array(length);
  function* pieces() {
    const tone = toner(raw, plan, overlay(bands, tuning.bands), tuning.tone), even = evener(raw, plan, tuning.loudness), hush = husher(raw, plan, tuning.loudness);
    const finish = finisher(raw, samples, take.bass, INTO, tuning.closing);
    let done = 0;
    for (const ready of renderTract(person, airway, mouthShapes(person, airway), raw)) {
      const last = ready === length, end = finish(hush(even(tone(ready), last), last), last);
      for (let i = done; i < end; i++) {
        const v = samples[i] * OUT * plan.gain, size = Math.abs(v);
        samples[i] = size < 0.8 ? v : Math.sign(v) * (0.8 + 0.18 * Math.tanh((size - 0.8) / 0.18)); // Запас для рідкісного високого піка.
      }
      if (end > done) { if (!Number.isFinite(samples[end - 1])) throw Error('The airway voice produced no usable sound'); yield done = end; }
    }
  }
  return { segs: plan.segs.map(named), length, samples, pieces };
}

export function speakAirway(take, tuning) {
  const { pieces, samples, segs } = openAirway(take, tuning);
  for (const _ of pieces());
  return { samples, segs };
}
