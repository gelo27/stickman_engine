// node tests/voice.mjs [uk|ru|en] — синтез мовлення: три мови, жіночі й чоловічі голоси, висота, гучність, швидкість
// WAV=папка — ще й записати фрази файлами .wav, щоб послухати
import fs from 'node:fs'; import path from 'node:path';
import { speakLine } from '../js/audio/voice/speak.js'; import { planUtterance } from '../js/audio/voice/plan/planner.js'; import { OUT_RATE } from '../js/audio/voice/airway/dsp.js'; import { TEMPER, personVoice } from '../js/audio/voice/people.js';
const T = { uk: ['Привіт! Ти бачив, як він полетів?', 'Ааааа! Рятуйте!', 'Ха-ха, ну ти й диванчик!'], ru: ['Привет! Ты видел, как он полетел?', 'Ааааа! Помогите!', 'Ха-ха, вот это поворот!'], en: ['Hello! Did you see him fly away?', 'Aaaaah! Help me!', 'Ha-ha, what a plot twist!'] };
const only = process.argv[2], out = process.env.WAV; let bad = 0; const ok = (c, ...m) => { if (!c) { bad++; console.log('ПРОВАЛ', ...m); } };
// висота голосу: найсильніший повтор у вікнах по 40 мс; медіана по дзвінких
const pitchOf = x => {
  const R = 4, sr = OUT_RATE / R, d = new Float32Array(x.length / R | 0); for (let i = 0; i < d.length; i++) { let s = 0; for (let k = 0; k < R; k++) s += x[i * R + k]; d[i] = s / R; } const F = [], n = sr * 0.04 | 0;
  for (let a = 0; a + 2 * n < d.length; a += n) { let e = 0; for (let i = 0; i < n; i++) e += d[a + i] ** 2; if (e / n < 4e-4) continue; let bv = 0, best = 0; const C = []; for (let L = sr / 650 | 0; L < sr / 65; L++) { let s = 0, q = 0; for (let i = 0; i < n; i++) { s += d[a + i] * d[a + i + L]; q += d[a + i + L] ** 2; } const c = s / Math.sqrt(e * q + 1e-9); C.push([L, c]); if (c > bv) bv = c; } if (bv < 0.6) continue; best = C.find(([, c], i) => i && c > bv * 0.93 && c >= C[i - 1][1] && c >= (C[i + 1]?.[1] ?? 0))?.[0]; if (best) F.push(sr / best); }
  return F.sort((a, b) => a - b)[F.length >> 1];
};
const wav = (x, f) => { const b = Buffer.alloc(44 + x.length * 2); b.write('RIFF', 0); b.writeUInt32LE(36 + x.length * 2, 4); b.write('WAVEfmt ', 8); b.writeUInt32LE(16, 16); b.writeUInt16LE(1, 20); b.writeUInt16LE(1, 22); b.writeUInt32LE(OUT_RATE, 24); b.writeUInt32LE(OUT_RATE * 2, 28); b.writeUInt16LE(2, 32); b.writeUInt16LE(16, 34); b.write('data', 36); b.writeUInt32LE(x.length * 2, 40); for (let i = 0; i < x.length; i++) b.writeInt16LE(Math.max(-1, Math.min(1, x[i])) * 32767, 44 + i * 2); fs.mkdirSync(out, { recursive: true }); fs.writeFileSync(path.join(out, f), b); };
let work = 0, sound = 0, warm = false; const tempers = Object.keys(TEMPER);
for (const lang of only ? [only] : Object.keys(T)) {
  const F = { f: [], m: [] }, G = {};
  for (const [i, text] of T[lang].entries()) for (const sex of ['f', 'm']) for (const id of i ? [3 + i] : [1, 2, 5]) {
    const temper = tempers[(id + i) % 4], t = performance.now(), { samples: x } = speakLine({ text, lang, id, sex, temper, mood: 'auto' }); if (warm) { work += performance.now() - t; sound += x.length / OUT_RATE; } warm = true;
    let pk = 0, e = 0; for (const v of x) { pk = Math.max(pk, Math.abs(v)); e += v * v; } const rms = Math.sqrt(e / x.length); ok(Number.isFinite(e), 'не число', lang, text); ok(pk < 1 && pk > 0.15, 'пік', pk, lang, text); ok(rms > 0.03 && rms < 0.35, 'гучність', rms, lang, text);
    const f = pitchOf(x); if (i !== 1) F[sex].push(f); G[i + '_' + id] = { ...G[i + '_' + id], [sex]: f }; if (out) wav(x, `${lang}_${i}_${sex}${id}.wav`); if (process.env.V) console.log(lang, sex, id, temper, 'висота', f | 0, 'Гц, основа', personVoice(id, sex, temper).basePitch | 0, 'с', (x.length / OUT_RATE).toFixed(2), 'пік', pk.toFixed(2), 'rms', rms.toFixed(3));
  }
  const mid = a => a.reduce((s, v) => s + v, 0) / a.length, [f, m] = [mid(F.f), mid(F.m)], st = 12 * Math.log2(f / m); console.log(lang, 'жіночі', f | 0, 'Гц, чоловічі', m | 0, 'Гц, різниця', st.toFixed(1), 'півтонів');
  ok(st > 8, 'голоси схожі', lang, st); for (const k in G) ok(k[0] === '1' || G[k].f > G[k].m * 1.15, 'та сама фраза звучить однаково високо', lang, k, G[k]); ok(m > 95 && m < 200, 'чоловічий не звичайної висоти', lang, m); ok(f > 230 && f < 390, 'жіночий не звичайної висоти', lang, f);
}
// англійська вимова: слова з двома вимовами, слабкі службові слова, злитне did you, t перед n
if (!only || only === 'en') {
  const say = text => planUtterance(text, { basePitch: 135, timbre: 1, speed: 1, expressiveness: 1, oqBase: 0.56, breathiness: 1, nasalBias: 0 }, { lang: 'en', intent: 'auto', intonation: 1 }).segs.reduce((o, s) => o + (s.type === 'ph' ? (s.wordInitial ? ' ' : '-') + s.key : ''), '') + ' ';
  for (const [text, yes] of [
    ['The map says I am lost.', ' s-eh-z '], ['I read it in a book.', ' r-eh-d '], ['Can you read it?', ' r-iy-d '], ['The floor is too close today.', ' k-l-ow-s '], ['Close the door!', ' k-l-ow-z '], ['Come closer.', ' k-l-ow-s-axr '],
    ['Are you even breathing?', ' b-r-iy-dh-ih-ng '], ['I object!', ' ax-b-jh-eh-k-t '], ['Put the object down.', ' aa-b-jh-eh-k-t '], ['Content will not film itself.', ' k-aa-n-t-eh-n-t '], ['That is no excuse.', '-k-y-uw-s '], ['Excuse me!', '-k-y-uw-z '], ['I have to go.', ' hh-ae-f '],
    ['What are you doing?', ' axr-r y-uh '], ['Your hair is on fire!', ' y-axr-r '], ['Is it yours or your mom?', ' y-axr-r '], ['Tell him now.', ' ih-m '], ['We could have known.', ' k-ax-d ax-v '], ['I have a plan.', ' hh-ae-v '], ['I dreamed that I had a face.', ' dh-ax-t '], ['Is that your car?', ' dh-ae-t '], ['It is for you.', ' y-uw '],
    ['Did you see it?', ' d-ih-jh uh '], ["Why don't you run?", ' d-ow-n-ch uh '], ['The button is red.', ' b-ah-t-n '], ["I didn't do it.", ' d-ih-d-n-t '], ['It is an important job.', '-p-ao-r-t-n-t '], ['Push the button.', ' b-ah-t-ax-n '], ['This is better.', ' b-eh-dx-axr '],
  ]) ok(say(text).includes(yes), 'вимова', text, 'чекали', yes, 'є', say(text));
}
// свист «с» має бути біля людського (центр 6–8 кГц), а не на 10–12, де його не чує слабкий динамік
for (const lang of only ? [only] : Object.keys(T)) for (const sex of ['m', 'f']) {
  const { segs, samples } = speakLine({ text: { uk: 'Оце сад тут.', ru: 'Это сад тут.', en: 'Say sad again.' }[lang], lang, id: 2, sex, temper: 'calm', mood: 'auto' }), s = segs.filter(s => 'сs'.includes(s.key) && s.type === 'ph').at(-1), n = 0.02 * OUT_RATE | 0; let up = 0, all = 0;
  for (let t = s.t0 + 0.03; t + 0.02 < s.t1 - 0.02; t += 0.01) for (let f = 1000; f < 11000; f += 200) { let re = 0, im = 0; for (let i = 0, a = t * OUT_RATE | 0, d = 2 * Math.PI * f / OUT_RATE; i < n; i++) { const v = samples[a + i] * (1 - Math.cos(2 * Math.PI * i / n)); re += v * Math.cos(d * i); im += v * Math.sin(d * i); } const e = re * re + im * im; all += e; up += e * f; }
  const mid = up / all / 1000; console.log(lang, sex, 'центр «с»', mid.toFixed(1), 'кГц'); ok(mid > 5 && mid < 8.8, 'свист «с» не на місці', lang, sex, mid);
}
const P = []; for (let id = 0; id < 40; id++) for (const t of tempers) P.push([personVoice(id, 'f', t).basePitch, personVoice(id, 'm', t).basePitch]); const lowF = Math.min(...P.map(p => p[0])), topM = Math.max(...P.map(p => p[1])); console.log('основа: найнижчий жіночий', lowF | 0, 'найвищий чоловічий', topM | 0); ok(12 * Math.log2(lowF / topM) > 7, 'діапазони сходяться'); ok(personVoice(2, 'f').timbre / personVoice(2, 'm').timbre > 1.2, 'рот у жінки такий, як у чоловіка');
console.log('швидкість:', (work / 1000 / sound).toFixed(2), 'с роботи на 1 с звуку'); ok(work / 1000 / sound < 0.9, 'повільно'); console.log(bad ? 'ПРОВАЛИ ' + bad : 'усе гаразд'); process.exit(bad ? 1 : 0);
