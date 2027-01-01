// @ англійські та російські звуки мовою українських правил тракту
import { laughing } from './laugh.js';
import { isLaughBreath } from './calls.js';
import { accents, shut } from './bands.js';
// Англійські й російські звуки для тракту. Кожен бере готові правила найближчого українського звука,
// а власні резонанси й довжини йому дає планувальник. Те, що не має української рідні, описано тут.
// key: чиї правила бере, tone: чиє забарвлення, place: куди приголосний веде резонанси (null — знає планувальник),
// mute: що лишається від гудіння в закритому роті після паузи, де англійські b, d, g починаються без голосу,
// freed: власний вибух (див. releases), swell: за скільки секунд звук виростає з тиші на початку фрази
// (якщо почати одразу, h чути як p, а w — як b), burstAt: висота вибуху, Гц, reachUp: вибух k і g може піднятись
// за переднім голосним як завгодно високо, parting: частка ch і jh, коли язик ще зімкнений,
// reach: наскільки далі за ціль тягнеться рот, бо передні голосні до неї не доходять, а ah (but, up) сусіди тягнуть уперед, до bet, rush: висота шипіння, Гц.
// Американське l: задня частина язика відтягнута вгору й назад, тож воно темне поруч із будь-яким голосним (CMU ARCTIC).
const darkL = [900, 1050, 780, 2750, 2850, 2650];
const en = {
  iy: { key: 'і', reach: [1.05, 1.05, 1.05] }, ih: { key: 'и', reach: [1.07, 1, 1.03] }, eh: { key: 'е', reach: [1.14, 0.96, 1.03] }, ae: { key: 'е', tone: 'а', open: 'а', reach: [1.18, 1.02, 1.05] }, aa: { key: 'а', reach: [1.03, 1.02, 1] }, ao: { key: 'о' }, ah: { key: 'а', reach: [1, 0.88, 1] },
  uh: { key: 'у', tone: 'о' }, uw: { key: 'у' }, er: { key: 'и', tone: 'а' }, axr: { key: 'и', tone: 'а' }, ax: { key: 'и', tone: 'а' },
  ey: { key: 'е', glide: true, reach: [1.08, 1.1, 1.06] }, ay: { key: 'а', glide: true }, oy: { key: 'о', glide: true }, aw: { key: 'а', glide: true }, ow: { key: 'о', glide: true },
  m: { key: 'м' }, n: { key: 'н' }, ng: { key: 'н', place: null, cIdx: 13 },
  l: { key: 'л', place: darkL }, dl: { key: 'л', place: darkL },
  // Язик збирається горбом посеред рота й нічого не торкається.
  r: { key: 'r', place: null, narrow: true }, w: { key: 'w', place: null, narrow: true, swell: 0.055 }, y: { key: 'й' },
  f: { key: 'ф' }, v: { key: 'в', tone: 'v', place: 'п' }, th: { key: 'ф', place: 'т', faint: 0.55, rush: 2600 }, dh: { key: 'dh', c: 'L', place: 'т' },
  s: { key: 'с' }, z: { key: 'з' }, sh: { key: 'ш', faint: 0.75 }, zh: { key: 'ж' }, ch: { key: 'ч', parting: 0.42 }, jh: { key: 'дж', parting: 0.36 },
  hh: { key: 'h', c: 'H', place: null, swell: 0.07 }, // Лише подих у формі наступного голосного.
  p: { key: 'п', puff: true, burstAt: 600 }, t: { key: 'т', puff: true, burstAt: 3000 }, k: { key: 'к', puff: true, reachUp: true }, b: { key: 'б', mute: 0.06 }, d: { key: 'д', mute: 0.06 }, g: { key: 'ґ', mute: 0.06, freed: [2.6, 0.005, 0.024], reachUp: true },
  dx: { key: 'р', c: 'T', place: 'т', cIdx: 19 },
};
const ru = {
  'ɐ': { key: 'а' }, 'ə': { key: 'и', tone: 'а' }, 'э': { key: 'е' }, 'ɛ': { key: 'е', reach: [1.05, 1.07, 1.05] }, 'е': { key: 'е', reach: [1.05, 1.08, 1.06] }, 'и': { key: 'і', reach: [1.05, 1.04, 1.05] }, 'ɪ': { key: 'і', reach: [1.03, 1.04, 1.03] }, 'ы': { key: 'и' },
  'г': { key: 'ґ' }, 'щ': { key: 'ш', soft: true }, 'ч': { key: 'ч', soft: true }, 'л': { key: 'л', hard: null }, 'в': { key: 'в', tone: 'в ru', place: 'п' },
};
const tables = { en, ru };
// В англійській коротких голосних значно більше, ніж в українській, і на них часто тримається все слово (bit, bet, but).
// У російській короткі лише слабкі. Їхні приголосні відпускають раніше, щоб лишилась середина, яка належить самому
// голосному. linger: проти звичного часу, share: найбільша частка голосного, яку може забрати один бік.
export const passing = { en: { linger: 0.7, share: 0.3 }, ru: { linger: 0.85, share: 0.38 } };
const laughBreath = { key: 'h', c: 'H', place: null };

// Високий голос має мало гармонік, щоб намалювати голосний, а в англійській розрізняти треба вдвічі більше голосних.
// Тому високі голоси говорять нею трохи нижче. down: півтони, from, full: висота, Гц, де це починається й де діє сповна.
const settled = { en: { down: 3, from: 290, full: 370 } };
function settle(take) {
  const own = settled[take.plan.lang], part = own ? Math.min(1, Math.max(0, Math.log(take.basePitch / own.from) / Math.log(own.full / own.from))) : 0;
  if (!part) return take;
  const lower = 2 ** (-own.down * part / 12), { curves } = take.plan;
  return { ...take, basePitch: take.basePitch * lower, plan: { ...take.plan, curves: { ...curves, f0: curves.f0.map(v => v * lower) } } };
}

export function translate(planned) {
  const take = settle(planned), table = tables[take.plan.lang], plan = laughing(take.plan, take.basePitch);
  if (!table && plan === take.plan) return take;
  // Перед l язик для uw ніколи не йде вперед: cool темне, а two — ні.
  const run = plan.segs.filter(s => s.type === 'ph' && s.t1 > s.t0), dark = new Set((plan.lang === 'en') ? run.filter((s, i) => s.key === 'uw' && /^d?l$/.test(run[i + 1]?.key)) : []);
  return { ...take, plan: { ...plan, segs: plan.segs.map(s => {
    const way = s.type === 'ph' && ((plan.lang !== 'en' || s.key === 'х') && isLaughBreath(s) ? laughBreath : table?.[s.key]);
    if (!way) return s;
    const { hard, ...rest } = way, own = { ...s, ...rest, spoken: s.key };
    if (dark.has(s)) own.reach = [1.05, 0.72, 1];
    if (hard !== undefined && !s.soft) own.place = hard;
    own.accent = accents[plan.lang]?.[s.key]; own.shut = shut[plan.lang]?.[s.key];
    return own;
  }) } };
}
