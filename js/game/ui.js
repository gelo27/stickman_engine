// @ кнопки: on, set
import { $ } from './dom.js';
import { audio } from './sound.js';

export const on = (id, f) => $(id).addEventListener('click', e => { audio(); f(e); if (e.detail) e.currentTarget.blur(); });

export const set = (el, k, v) => { if (el[k] !== v) el[k] = v; };
