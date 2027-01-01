// @ сміх: вдихи, поштовхи й висота
import { isLaugh } from './calls.js';
import { random, at } from './dsp.js';
// Сміх. Це не мова зі складів «ха»: груди виштовхують повітря поштовхами, а зв'язки ловлять його лише часом.
// Ритм, спад гучності, голосні спалахи, коротші за подих між ними, дедалі довші проміжки й вдих у кінці взято
// з вимірів щирого сміху (Kipper & Todt, Kohler, Lasarcyk & Trouvain, усі зі збірника
// The Phonetics of Laughter, 2007).

const ease = x => { x = Math.min(1, Math.max(0, x)); return x * x * (3 - 2 * x); };

// beat: секунд від спалаху до спалаху, voice: скільки з них звучить голос, top і end: півтони над звичним голосом
// у найвищому спалаху й в останньому, drop: наскільки падає кожен спалах, hop: наскільки спалахи неоднакові,
// fade: скільки дБ утрачає сміх до кінця, level: дБ загалом, air: сила подиху, firm: щільність змикання зв'язок.
const kinds = {
  open: { beat: 0.205, voice: 0.092, top: 5, end: 0, drop: 3.2, hop: 0.9, fade: 5, level: 2, air: 1, firm: 0.5 },
  maniacal: { beat: 0.192, voice: 0.086, top: 6.4, end: -1.5, drop: 3.4, hop: 1.3, fade: 6.5, level: 2.5, air: 1.15, firm: 0.48 },
  giggle: { beat: 0.168, voice: 0.074, top: 6.6, end: 3, drop: 2.2, hop: 1.3, fade: 4, level: 1, air: 0.8, firm: 0.55 },
  chuckle: { beat: 0.195, voice: 0.074, top: 1.8, end: -1.8, drop: 2.2, hop: 0.6, fade: 4.5, level: 0, air: 0.9, firm: 0.58 },
  snicker: { beat: 0.18, voice: 0.072, top: 3, end: 0, drop: 2.4, hop: 0.9, fade: 4, level: 0, air: 1.2, firm: 0.6 },
  deep: { beat: 0.272, voice: 0.155, top: 1.6, end: -2.6, drop: 4.2, hop: 0.5, fade: 2, level: 2, air: 0.8, firm: 0.45 },
};

/** Ряди звуків сміху. «Ха ха ха» трьома словами — теж один сміх. */
function bouts(segs) {
  const found = [];
  let run = null;
  segs.forEach((s, i) => {
    if (s.type === 'ph' && isLaugh(s)) { if (!run) found.push(run = { first: i, last: i }); run.last = i; }
    else if (s.type === 'ph' || s.type === 'pause' || s.t1 - s.t0 > 0.1) run = null;
  });
  return found.filter(b => segs.slice(b.first, b.last + 1).some(s => s.isVowel));
}

const isBreath = s => 'хгh'.includes(s.key) || s.key === 'hh';

/** Дає сміхові в спланованій фразі власний ритм і рот, а довкола додає подих. */
export function laughing(plan, voice = 0) {
  const runs = bouts(plan.segs);
  if (!runs.length) return plan;
  const { cr, segs } = plan, next = random(plan.N * 31 + segs.length + Math.round(voice * 100)), out = [], marks = [[0, 0]];
  let now = segs[0].t0;
  if (now > 0) marks.push([now, now]);
  const put = (s, seconds, source) => { out.push({ ...s, t0: now, t1: now += seconds }); marks.push([now, source]); };
  let i = 0;
  for (const { first, last } of runs) {
    for (; i < first; i++) put(segs[i], segs[i].t1 - segs[i].t0, segs[i].t1);
    const sounds = segs.slice(first, last + 1), vowels = sounds.filter(s => s.isVowel), count = vowels.length, kind = count >= 5 && sounds[0].w.laughKind === 'open' ? 'maniacal' : sounds[0].w.laughKind ?? 'open';
    const o = kinds[kind], peak = Math.min(1, count - 1), leap = count >= 5 ? Math.floor(count * 0.45) + 1 : -1, wave = next() > 0 ? 1 : -1;
    let k = 0, voiced = 0, before = null;
    const plans = vowels.map((v, n) => {
      const x = count > 1 ? n / (count - 1) : 0, past = count > 2 ? Math.max(0, (n - peak) / (count - 1 - peak)) : x, letters = Math.min(6, v.repeatSrc?.length || 1);
      const own = o.voice * (1 - 0.2 * x) * (1 + 0.12 * next()) * (1 + 0.45 * (letters - 1)) * (kind === 'deep' && n === count - 1 ? 1.25 : 1) * (count === 1 ? 1.25 : 1);
      return { voice: own, gap: Math.max(0.055, (o.beat - o.voice) * (1 + 0.45 * x) * (1 + 0.14 * next())),
        // Мелодія підіймається до другого спалаху, а далі нерівно котиться вниз. Довгий сміх ще раз зривається вгору.
        tone: (n < peak ? o.top - 1.6 : o.top + (o.end - o.top) * past) + o.hop * (0.6 * next() + (n % 2 ? 0.5 : -0.5) * wave) + (n === leap ? 2.6 : 0),
        loud: o.level - (n < peak ? 1 : o.fade * past) + 0.9 * next(), drop: o.drop * (1 + 0.25 * next()), x, o };
    });
    for (; i <= last; i++) {
      const s = segs[i], d = s.t1 - s.t0;
      if (s.type !== 'ph') { put(s, 0, s.t1); continue; }
      if (s.isVowel) { voiced = plans[k].voice; put({ ...s, laugh: plans[k++] }, voiced, s.t1); before = s; continue; }
      if (!isBreath(s)) { put({ ...s, laugh: { o } }, d * 1.08, s.t1); continue; }
      const opening = !before && out.at(-1)?.w !== s.w, closing = k === count;
      // Сміх виривається поштовхом повітря, а закінчується тим, що від нього лишилось.
      put({ ...s, laugh: { o, breath: closing ? 'last' : opening ? 'first' : 'out' } }, closing ? 0.19 : opening ? (count > 2 ? 0.12 : 0.085) : plans[k].gap, s.t1);
    }
    const end = out.at(-1), air = { type: 'ph', key: 'х', c: 'F', cIdx: 4, char: '', srcIdx: end.srcIdx, w: end.w, isVowel: false, durMul: 1, phraseKind: end.phraseKind, p: end.p }, source = segs[last].t1 - 0.004;
    if (end.isVowel) put({ ...air, laugh: { o, breath: 'last' } }, count > 2 ? 0.17 : 0.12, source);
    if (count >= 4) { // Легені вже порожні.
      put({ type: 'pause', kind: 'comma', char: '', srcIdx: end.srcIdx, durMul: 1, fixed: true }, 0.07 + 0.02 * next(), source);
      put({ ...air, laugh: { o, breath: 'in' } }, 0.27 + 0.03 * next(), source);
    }
    marks.push([now, segs[last].t1]);
  }
  for (; i < segs.length; i++) put(segs[i], segs[i].t1 - segs[i].t0, segs[i].t1);
  const total = now + plan.total - segs.at(-1).t1, N = Math.ceil(total * cr) + 2, from = new Float32Array(N);
  marks.push([total + 1, plan.total + 1]);
  for (let n = 0, m = 0; n < N; n++) {
    const t = n / cr;
    while (m < marks.length - 2 && t >= marks[m + 1][0]) m++;
    const [a, x] = marks[m], [b, y] = marks[m + 1];
    from[n] = b > a ? x + (y - x) * (t - a) / (b - a) : y;
  }
  const move = curve => Float32Array.from(from, t => at(curve, cr, t)), { telemetry } = plan;
  const curves = Object.fromEntries(Object.entries(plan.curves).map(([key, v]) => [key, move(v)])), areas = telemetry.areas.map(move);
  hold(out, { ...curves, areas }, curves, cr, N, next);
  return { ...plan, segs: out, N, total, speechEnd: now, curves, telemetry: { ...telemetry, areas, oq: move(telemetry.oq), velum: move(telemetry.velum) } };
}

/** Увесь сміх рот висить відкритий на одному голосному. Подих іде крізь ту саму форму, а язик,
 * за яким під час сміху ніхто не стежить, трохи осідає до середини. */
function hold(segs, { f1, f2, f3, f4, areas }, curves, cr, N, next) {
  const vowels = segs.filter(s => s.laugh && s.isVowel);
  const rows = [f1, f2, f3, f4, ...areas];
  const targets = new Map(vowels.map(v => {
    const mid = Math.min(N - 1, Math.round((v.t0 + v.t1) / 2 * cr)), sink = 0.12 * v.laugh.x, luck = [0.05, 0.05, 0.025, 0.025].map(r => r * next());
    return [v, rows.map((row, j) => j > 3 ? row[mid] : row[mid] * (1 + luck[j]) * (j === 1 ? (1650 / row[mid]) ** sink : 1))];
  }));
  segs.forEach((s, i) => {
    if (!s.laugh || !(s.isVowel || s.laugh.breath)) return;
    const near = s.isVowel ? s : segs.slice(i + 1).find(v => targets.has(v) && v.w === s.w) ?? segs.slice(0, i).findLast(v => targets.has(v));
    const goal = targets.get(near);
    if (!goal) return;
    const a = Math.max(0, Math.round(s.t0 * cr)), b = Math.min(N - 1, Math.round(s.t1 * cr)), drawn = s.laugh.breath === 'in';
    rows.forEach((row, j) => {
      // Вдих іде крізь напівзакритий рот.
      const aim = goal[j] * (drawn ? [0.8, 1.06, 1.02, 1][j] ?? 1 : 1), first = row[a];
      for (let k = a; k <= b; k++) row[k] = first + (aim - first) * ease((k - a) / Math.min(b - a + 1, 0.03 * cr));
    });
  });
  for (const s of segs) if (s.laugh?.breath) curves.af.fill(0, Math.max(0, Math.round((s.t0 - 0.01) * cr)), Math.min(N, Math.round((s.t1 + 0.01) * cr)));
}

/** Півтони над звичним голосом: кожен спалах починається високо й падає, бо поштовх повітря за ним слабне. */
export function laughTune(segs, cr, N) {
  const tune = new Float32Array(N), held = new Uint8Array(N), vowels = segs.filter(s => s.laugh && s.isVowel);
  const form = ({ tone, drop }, x) => tone + (x < 0.25 ? -1.4 * (1 - ease(x / 0.25)) : -drop * ease((x - 0.25) / 0.85));
  vowels.forEach((s, n) => {
    const follower = vowels[n + 1], end = follower && follower.t0 - s.t1 < 0.4 ? follower.t0 : s.t1 + 0.12;
    for (let k = Math.max(0, Math.round((s.t0 - (n ? 0 : 0.03)) * cr)); k < Math.min(N, end * cr); k++) {
      const t = k / cr, last = form(s.laugh, 1);
      tune[k] = t < s.t0 ? form(s.laugh, 0) : t <= s.t1 ? form(s.laugh, (t - s.t0) / (s.t1 - s.t0)) : last + ((follower && end === follower.t0 ? form(follower.laugh, 0) : last - 1) - last) * ease((t - s.t1) / (end - s.t1));
      held[k] = 1;
    }
  });
  return { tune, held };
}

/** Сила подиху протягом його довжини. Між двома спалахами повітря виривається одразу, а далі слабне. */
function puff(breath, x) {
  x = Math.min(1, Math.max(0, x));
  if (breath === 'in') return ease(x / 0.6) * (1 - ease((x - 0.75) / 0.25));
  if (breath === 'last') return (1 - ease(x)) ** 1.2;
  return breath === 'first' ? ease(x / 0.7) : 0.35 + 0.65 * (1 - ease((x - 0.1) / 0.75));
}

/** Голос і подих сміху в кривих, що керують трактом. Працює після всіх правил, написаних для мови. */
export function laughOut(segs, c, oq, dim, cr, N) {
  const span = (a, b, set) => { for (let k = Math.max(0, Math.ceil(a * cr)); k < Math.min(N, b * cr); k++) set(k, k / cr); };
  segs.forEach((s, i) => {
    const { o, breath } = s.laugh ?? {};
    if (!o) return;
    span(s.t0, s.t1, k => { dim[k] = 0; });
    if (breath) {
      const d = s.t1 - s.t0, after = segs[i - 1]?.isVowel && segs[i - 1].laugh, leads = segs[i + 1]?.isVowel;
      span(s.t0, s.t1, (k, t) => {
        const x = (t - s.t0) / d;
        // Зв'язки розходяться ще в русі, тож голос розчиняється в подиху.
        c.av[k] = after ? 0.3 * c.av[Math.max(0, Math.ceil(s.t0 * cr) - 1)] * (1 - ease((t - s.t0) / 0.028)) : 0;
        c.ah[k] = 1.7 * o.air * puff(breath, x) * (leads ? 1 - 0.6 * ease((t - s.t1 + 0.015) / 0.015) : 1);
        oq[k] = 0.8;
      });
      return;
    }
    if (!s.isVowel) { if ('NL'.includes(s.c)) span(s.t0, s.t1, k => { c.av[k] = Math.max(c.av[k], 0.95); }); return; }
    const top = 0.95, d = s.t1 - s.t0, rise = Math.min(0.02, d * 0.25);
    span(s.t0, s.t1, (k, t) => {
      const x = (t - s.t0) / d, up = ease((t - s.t0 + 0.004) / rise), down = ease((x - 0.45) / 0.55);
      c.av[k] = top * up * (1 - 0.62 * down);
      c.ah[k] = o.air * (0.1 * (1 - up) + 0.05 + 0.16 * down);
      oq[k] = Math.min(0.82, o.firm + 0.12 * (1 - up) + 0.2 * down);
      c.tilt[k] *= 1 - 0.3 * down;
    });
  });
}

// Наскільки подих навіть у найсильнішу мить тихіший за свій голосний, дБ.
export const breathDepth = s => s.laugh?.breath ? { in: 14, first: 12.5, last: 11 }[s.laugh.breath] ?? 11.5 : 0;
/** Та сама межа мить за миттю, щоб сильний подих тримав форму, а не ставав рівною смугою шуму. */
export const breathDip = (s, t) => s.laugh?.breath ? Math.min(20, -20 * Math.log10(Math.max(0.1, puff(s.laugh.breath, (t - s.t0) / (s.t1 - s.t0))))) : 0;
// Подих іде з глибини відкритого горла й не має гостроти с чи ш.
export const breathHue = [0, 0, 0, 0, -1.5, -3.5, -5, -8];
