// @ точка входу
// Точка входу. Рушій (engine.js) вантажиться без three.js; екран (game/) — після готовності сторінки.
import './engine.js';
import { $ } from './game/dom.js';
import { gs } from './game/state.js';

const boot = d => requestAnimationFrame(() => setTimeout(async () => {
  gs.saved = d; // стан із попередньої версії сторінки, якщо її оновили наживо
  try { await import('./game/index.js'); } catch (e) { console.error(e); $('loadmsg').textContent = 'Не вдалося запустити: ' + e.message + '. Потрібен браузер із WebGL 2.'; }
}, 30));
window.claude?.hot?.ready ? window.claude.hot.ready(boot) : boot(window.claude?.hot?.data);
