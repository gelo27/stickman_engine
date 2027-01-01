// @ фраза → звук: план, подача й голосовий тракт разом
import { planUtterance, registerInfo } from './plan/planner.js';
import { delivery } from './plan/delivery.js';
import { feltIn } from './plan/feelings.js';
import { openAirway } from './airway/voice.js';
import { personVoice } from './people.js';

/** line: { text, lang: 'uk' | 'ru' | 'en', id, sex, temper, mood, tone, prev, take }. Повертає { length, samples, pieces }: pieces() рахує звук шматками й каже, скільки семплів уже готово. */
export function openLine({ text, lang, id = 0, sex = 'm', temper, mood, tone, prev = '', take = 0 }) {
  const p = personVoice(id, sex, temper), feel = feltIn(text) ?? mood ?? 'auto', { basePitch, timbre, oqBase } = p;
  const d = delivery({ mood: feel, tone: feel === mood || !mood ? tone : undefined, previous: prev.toLowerCase().replace(/\u0301/g, ''), take, energy: p.energy, lively: p.lively, speed: p.speed }), pitch = basePitch * 2 ** (d.pitch / 12);
  const plan = planUtterance(text, { basePitch: pitch, timbre, speed: d.speed, expressiveness: 1.35, oqBase, breathiness: p.breathiness, nasalBias: 0 }, { lang, intent: d.intent, intonation: d.intonation * p.expression, dialogue: d });
  return openAirway({ plan, timbre, basePitch: pitch, oqBase, bass: registerInfo(pitch, timbre).bass }, p.tuning);
}
/** Усе одразу — для тестів. */
export function speakLine(line) { const o = openLine(line); for (const n of o.pieces()) if (n < 0) break; return o; }
