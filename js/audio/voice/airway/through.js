// @ злитність: як звуки переходять один в одного
import { random } from './dsp.js';
import { isCall, isLaugh } from './calls.js';
import { marks } from './marks.js';
import { isRest } from './phrase.js';
// Мова впереміш з іншим станом тіла: слова крізь сміх або крізь сльози.
// Крізь сміх люди не рубають кожне слово: вони усміхаються, більше дихають, відверто сміються між частинами речення
// (у репліку, де сміху нема, планувальник ставить «хе-хе») і часом просміюють сам голосний, «ва-а-адав», коли голос
// рветься на поштовхах подиху зі спадною висотою самого сміху (Trouvain; Nwokah та ін.: мова зі сміхом вища, з
// подихом, пульсує в темпі сміху й трапляється короткими острівцями, а не на ціле речення).
// Крізь сльози голос тремтить і часом зривається вгору на тонку високу ноту, а в паузах подих втягують поштовхами:
// схлип, що закінчується перехопленням у горлі.

const ease = x => { x = Math.min(1, Math.max(0, x)); return x * x * (3 - 2 * x); };

const through = {
  // chance: частка наголошених голосних, де голос зривається, crack: півтони вгору, hold: секунди зірваної ноти;
  // sob: поштовхи вдиху в паузі, кожен триває `pull` секунд, їхня сила й перехоплення в кінці останнього.
  crying: { chance: 0.35, crack: 7, hold: 0.11, sob: 3, pull: 0.075, air: 1.5, catch: 0.022, room: 0.15 },
};

/** Розбиває голосні людини, що сміється, на імпульси або дає тій, що плаче, зриви й схлипи. Повертає, де голос
 * обрізано, 0..1: тракт перекриває провали між дзвінкими звуками, а ці обриви мають уціліти. */
export function throughOut(segs, c, oq, cr, N, style, seed) {
  if (style === 'laughing') return laughing(segs, c, oq, cr, N, random(seed));
  if (style === 'crying') crying(segs, c, oq, cr, N, random(seed));
}

const spoken = s => s.isVowel && !isCall(s) && !isLaugh(s);

function laughing(segs, c, oq, cr, N, next) {
  const o = marks.laughed, cut = new Float32Array(N);
  // Просміяний голосний: голос раз у раз рветься на поштовхах подиху, «ва-а-адав», і кожен імпульс нижчий за
  // попередній, як спалахи сміху. Один такий голосний на фразу; решту слів кажуть просто з усмішкою.
  for (const s of segs) {
    if (!s.laughed) continue;
    const beat = o.beat * (1 + 0.1 * next());
    for (let n = 0, at = s.t0 + 0.07 + 0.02 * next(); at < s.t1 - 0.05; n++, at += beat * (1 + 0.12 * next())) {
      const a = at, b = at + o.gap * (0.85 + 0.15 * next()), lift = o.hop - o.step * n;
      for (let k = Math.max(0, Math.floor((a - 0.01) * cr)); k < Math.min(N, Math.ceil((b + beat) * cr)); k++) {
        const t = k / cr, x = (t - a) / (b - a), shut = x > 0 && x < 1 ? Math.sin(Math.PI * x) : 0;
        if (t < s.t1) {
          cut[k] = Math.max(cut[k], o.cut * ease(shut * 1.6));
          c.ah[k] = Math.max(c.ah[k], o.breath * ease(shut * 1.4));
          oq[k] = Math.min(0.84, oq[k] + 0.15 * shut);
        }
        // Імпульс після спалаху починається на своїй висоті й трохи осідає.
        if (t >= b && t < s.t1 + 0.03) c.f0[k] *= 2 ** (lift * (0.7 + 0.3 * Math.exp(-(t - b) / 0.05)) * ease((t - b) / 0.015) / 12);
      }
    }
  }
  return cut;
}

function crying(segs, c, oq, cr, N, next) {
  const o = through.crying;
  // На деяких наголошених голосних голос зривається вгору на тонку ноту.
  for (const s of segs) {
    if (!spoken(s) || !s.isStressed || (next() + 1) / 2 > o.chance) continue;
    const d = s.t1 - s.t0, a = s.t0 + d * (0.25 + 0.3 * (next() + 1) / 2), b = Math.min(s.t1 + 0.02, a + o.hold);
    for (let k = Math.max(0, Math.floor(a * cr)); k < Math.min(N, Math.ceil(b * cr)); k++) {
      const t = k / cr, up = ease((t - a) / 0.012) * (1 - ease((t - b + 0.02) / 0.02));
      c.f0[k] *= 2 ** (o.crack * up / 12);
      oq[k] = Math.min(0.84, oq[k] + 0.15 * up); // Тонкий голос, схожий на фальцет: зв'язки майже не змикаються.
      c.ah[k] += 0.4 * up;
    }
  }
  // У досить довгій паузі подих втягують поштовхами: схлип, який закриває перехоплення в горлі.
  segs.forEach((s, i) => {
    if (!isRest(s) || i === 0 || s.t1 - s.t0 < o.room) return;
    // Усередині репліки схлип займає кінець паузи, перед наступними словами. Після останніх слів іде одразу за ними.
    const last = i === segs.length - 1, room = last ? Math.min(s.t1 - s.t0, 0.5) : s.t1 - s.t0;
    const count = Math.max(1, Math.min(o.sob, Math.floor((room - 0.1) / o.pull))), start = last ? s.t0 + 0.1 : s.t1 - 0.04 - count * o.pull;
    for (let n = 0; n < count; n++) {
      const a = start + n * o.pull * (1 + 0.15 * next()), strong = o.air * (n === count - 1 ? 1 : 0.7 + 0.2 * next());
      for (let k = Math.max(0, Math.floor(a * cr)); k < Math.min(N, Math.ceil((a + o.pull) * cr)); k++) {
        const x = (k / cr - a) / o.pull;
        c.ah[k] = Math.max(c.ah[k], strong * ease(x / 0.15) * (1 - ease((x - 0.55) / 0.45)));
      }
      // Останній поштовх обривається, коли зв'язки клацають на втягнутому повітрі: коротке високе «ик».
      if (n === count - 1) for (let k = Math.max(0, Math.floor((a + o.pull * 0.8) * cr)); k < Math.min(N, Math.ceil((a + o.pull * 0.8 + o.catch) * cr)); k++) {
        const x = (k / cr - a - o.pull * 0.8) / o.catch, bump = Math.sin(Math.PI * Math.min(1, Math.max(0, x)));
        c.av[k] = Math.max(c.av[k], 0.35 * bump);
        c.f0[k] = Math.max(c.f0[k], c.f0[k] * 1.5);
        oq[k] = Math.min(oq[k], 0.5);
      }
    }
  });
}
