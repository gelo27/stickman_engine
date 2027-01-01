// Збирає рушій (js/engine.js, без three.js) в один модуль і повертає його внутрішнє. Приймає й старі знімки одним файлом.
import { engine } from './source.mjs';
export async function load(file, seed = 1, src = engine(file)) {
  for (const q of (process.env.SUB || '').split(';;').filter(Boolean)) { const [x, y] = q.split('=>'); if (!src.includes(x)) throw new Error('SUB: немає ' + x); src = src.replace(x, () => y); }
  const names = ['World', 'Human', 'Walker', 'Body', 'Joint', 'TUNE', 'buildLevel', 'makeBall', 'waterForces', 'waterProps', 'LEVEL', 'JD', 'PARTS', 'EUPHORIA', 'MOTION_BEHAVIORS', 'STICKMAN_MOTION', 'explode', 'TESTS', 'updateLevel', 'Brawler', 'Gunman', 'Passer', 'freeAgent', 'waterAt', 'fixTile', 'WK', 'Sim', 'CLIP', 'STATES', 'Q_stand', 'FLOW', 'RUN', 'GAIN', 'REF', 'FELL', 'ARMS', 'HURL', 'throwV', 'hurlMax', 'MV', 'STR', 'FT', 'NAP', 'FOC', 'PROP', 'CLING', 'SCOOT', 'DIVE', 'HIDE', 'TEMPER', 'TMB', 'PACK', 'COVER', 'LIFE', 'WND', 'HURT', 'CMB', 'GRP', 'GND', 'RSH', 'STY', 'ARW', 'UND', 'qrot', 'TIP', 'VEH', 'SEATS', 'WAVE', 'waveY', 'Veh', 'qirot', 'VKIND', 'GARAGE', 'ROADV', 'Truck', 'HP', 'BONE', 'SHOTS', 'Director', 'RACE', 'trackAt', 'surfAt', 'JPACK', 'WEB', 'WSH', 'CITY', 'STREET', 'PHONE', 'PH', 'TALK', 'CHAT', 'TOPICS', 'NEWS', 'HEARD'];
  const code = src + '\nconst __x={};' + names.map(n => `try{__x.${n}=${n}}catch(e){}`).join(';') + ';export default __x;';
  let s = seed >>> 0; Math.random = () => { s = (s + 0x6D2B79F5) | 0; let t = Math.imul(s ^ (s >>> 15), 1 | s); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
  const m = (await import('data:text/javascript;base64,' + Buffer.from(code + '//' + seed).toString('base64'))).default;
  m.MOTION_BEHAVIORS ??= m.EUPHORIA; // так ця таблиця зветься у старих знімках
  m.PATROL = [[15, -12], [17, 8.5], [-15, 8.5], [-14, -12]]; // пікап без водія їздить колом повз людей
  m.pickup = w => { if (!m.Veh) return new m.Truck(w); /* baseline.html — ще зі старим пікапом */ const v = new m.Veh(w, 'pickup', -14, -12, Math.PI / 2); (w.vehs = w.vehs || []).push(v); v.run(m.PATROL); v.update = dt => v.tick(dt); return v; };
  m.reseed = v => { s = v >>> 0; }; return m;
}
process.on('uncaughtException', e => { console.log('ПОМИЛКА JS:', e.message, (e.stack || '').split('\n').filter(x => /^\s+at /.test(x)).slice(0, 4).map(x => x.replace(/data:[^:]*/, '')).join(' ')); process.exit(1); });
