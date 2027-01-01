// @ голоси стікманів: жіночий і чоловічий, свій відтінок у кожної людини
// pitch — півтони від 278 Гц, resonance — наскільки коротший рот (форманти вищі), size — те саме для тембру, oqBase — м'якість складок, breathiness — придих,
// pace — темп, expression — виразність; airway — складки й тракт, speech — мелодія: range — розмах, peak — вершини, wave, drift — дрібне хитання, smile — усмішка, fall — спад, curl — завиток наприкінці.
// Чоловічий — звичайний дорослий, близько 135 Гц. Жіночий — молодий і м'який, близько 270 Гц: на октаву вищий, рот на чверть коротший, складки змикаються м'якше (oqBase), більше подиху.
// keen — наскільки високо свистять с, з і ц. Типове 1.6 підібране для дуже тонких голосів: у дорослих свист ліз на 10–12 кГц і губився на слабких динаміках, а живе «с» має центр біля 6 кГц у чоловіків і 7–8 у жінок
// Самої висоти для жіночності мало: з pitch −4.5 і resonance 0.95 голос здавався чоловічим, а з 5.9 і 1.304 — писклявим
// size = 1.24 · resonance · 0.897: тембр має йти за довжиною рота. Голос тонший — більші pitch і resonance, грубший — менші
export const VOICES = {
  f: { pitch: -0.5, resonance: 1.09, size: 1.212, oqBase: 0.67, breathiness: 1.25, pace: 1.03, expression: 1.15, airway: { phase: 50, edge: 2.1, rough: 0.25, keen: 1 }, speech: { range: 4.8, peak: 1.8, wave: 0.05, drift: 0.25, smile: 0.08, fall: 0.5, curl: 2 } },
  m: { pitch: -12.5, resonance: 0.84, size: 0.934, oqBase: 0.54, breathiness: 0.8, pace: 1.05, expression: 1.15, airway: { phase: 50, edge: 2.1, rough: 0.25, keen: 1 }, speech: { range: 4.8, peak: 1.8, smile: 0.09, fall: 0.6, curl: 1.6 } },
};
// Вдача міняє голос потроху: [півтони, рот, темп, придих, жвавість]
export const TEMPER = { bold: [-0.5, -0.012, 1.01, 0.96, 0.3], timid: [0.5, 0.012, 1.02, 1.14, -0.2], hot: [0.15, -0.006, 1.07, 0.94, 0.9], calm: [-0.3, 0, 0.95, 1.05, -0.7] };
// Розкид між людьми однієї статі: півтони, рот, м'якість, темп
export const SPREAD = { pitch: 0.95, mouth: 0.028, soft: 0.012, pace: 0.035 };

const vary = seed => { const n = Math.sin(seed * 12.9898 + 7.31) * 43758.5453; return 2 * (n - Math.floor(n)) - 1; }; // стале число −1…1

/** Голос людини: id — номер, sex — 'f' чи 'm', temper — вдача. Той самий номер завжди звучить однаково. */
export function personVoice(id, sex, temper) {
  const v = VOICES[sex] ?? VOICES.m, [tp, tm, tt, tb, lively] = TEMPER[temper] ?? [0, 0, 1, 1, 0], mouth = 1 + tm + vary(id + 307) * SPREAD.mouth;
  return {
    basePitch: 278 * 2 ** ((v.pitch + tp + vary(id + 101) * SPREAD.pitch) / 12), timbre: 1.24 * v.resonance * mouth, oqBase: v.oqBase + vary(id + 409) * SPREAD.soft, breathiness: v.breathiness * tb,
    speed: v.pace * tt * (1 + vary(id + 53) * SPREAD.pace), expression: v.expression, energy: vary(id), lively, tuning: { airway: v.airway, speech: v.speech, tone: { size: v.size * mouth } },
  };
}
