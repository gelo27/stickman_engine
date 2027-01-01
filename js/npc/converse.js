// @ про що двоє говоритимуть: сварка, свіжа новина, власна пригода чи просто життя; саму розмову складає game/talk/

// Вдача числами 0…1: open — відвертість, touch — образливість, conf — упевненість. До них у кожної людини додається своє відхилення до ±wide
const NATURE = { bold: { open: 0.45, touch: 0.3, conf: 0.85 }, timid: { open: 0.6, touch: 0.45, conf: 0.15 }, hot: { open: 0.35, touch: 0.85, conf: 0.7 }, calm: { open: 0.7, touch: 0.1, conf: 0.5 } };
// news, talk — як охоче починають із новини й із життя; told — у скільки разів рідше згадують те, про що вже говорили; top — як часто слухач відповідає своєю пригодою
export const CONVERSE = { wide: 0.22, news: 1.5, talk: 0.9, told: 0.3, top: 0.55 };

const mix = (a, b) => { let x = Math.imul(a + 1, 0x9E3779B1) ^ Math.imul(b + 7, 0x85EBCA6B); x = Math.imul(x ^ (x >>> 15), 0xC2B2AE35); return ((x ^ (x >>> 13)) >>> 0) / 4294967296; };
/** Постійна вдача людини: однакова за всю гру. */
export const natureOf = (id, temper) => { const N = NATURE[temper] || NATURE.calm, o = {}; let i = 0; for (const k in N) o[k] = Math.max(0, Math.min(1, N[k] + (mix(id, i++) - 0.5) * 2 * CONVERSE.wide)); return o; };

/**
 * Обирає, з чого A починає розмову з B. A, B: { id, temper, mem }. c: { t — час, bond — приязнь −1…1, foe — чи посварені }. R — випадкове число 0…1.
 * i — привід: sorry, reproach — після сварки (ok — чи помиряться); saw — бачив сам, rumor — переказали, recall — бачили обоє, mine — зі мною, you — з тобою, did — це зробив я, caught — це зробив ти; talk — про життя.
 * e — про яку подію, src — від кого чуто, e2 — пригода самого B, якою він відповість.
 */
export function converse(A, B, c, R) {
  const a = natureOf(A.id, A.temper), b = natureOf(B.id, B.temper), P = { i: 'talk', e: null, src: -1, e2: null, ok: false };
  if (c.foe) { P.i = R() < 0.35 + 0.4 * a.open - 0.3 * a.touch ? 'sorry' : 'reproach'; P.ok = R() < (P.i === 'sorry' ? 0.85 : 0.5) - 0.45 * b.touch + 0.3 * b.open; return P; }
  const x = A.mem.best(c.t, R, m => !(m.e.to === A.id && m.e.by === B.id) && !(m.e.to === B.id && m.e.by === A.id)); if (x === null) return P; const own = x.e.to === A.id || x.e.by === A.id || x.e.to === B.id, w = CONVERSE.news * (x.said ? CONVERSE.told : 1) * (own ? 1.3 : 1); if (R() * (w + CONVERSE.talk) > w) return P;
  const e = x.e; x.said++; P.e = e; P.src = x.src; P.i = e.to === A.id ? 'mine' : e.to === B.id ? 'you' : e.by === A.id ? 'did' : e.by === B.id ? 'caught' : x.src >= 0 ? 'rumor' : B.mem.knows(e) ? 'recall' : 'saw';
  if (/^(saw|rumor|recall|mine)$/.test(P.i) && R() < CONVERSE.top * (0.4 + b.conf)) { const y = B.mem.best(c.t, R, m => m.e !== e && m.src < 0 && m.e.to === B.id && m.e.by !== A.id); if (y !== null) { y.said++; P.e2 = y.e; } }
  return P;
}
