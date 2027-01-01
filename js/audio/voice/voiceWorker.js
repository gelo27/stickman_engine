// @ потік мовлення: рахує голоси поза головним потоком
import { OUT_RATE } from './airway/dsp.js';
import { openLine } from './speak.js';

// Повідомлення: { id, rank, line } — порахувати, { id, rank } — змінити чергу, { id, cancel } — забути. Відповіді: { id, length } → { id, part } … → { id, done, pace } або { id, error }.
// Фрази йдуть по черзі шматками: спершу з меншим rank (0 — крик просто зараз, 1 — звичайна, 2 — наперед), а рівні — навперемін, тож нова починається одразу
const L = [], turn = new MessageChannel(), find = id => L.findIndex(l => l.id === id);
onmessage = ({ data: { id, rank, line, cancel } }) => {
  const i = find(id); if (cancel) { if (i >= 0) L.splice(i, 1); return; } if (!line) { if (i >= 0) L[i].rank = rank; return; }
  L.push({ id, rank, line, sent: 0, spent: 0, o: null, g: null }); if (L.length === 1) turn.port2.postMessage(0);
};
turn.port1.onmessage = () => {
  if (!L.length) return; let k = 0; for (let i = 1; i < L.length; i++) if (L[i].rank < L[k].rank) k = i; const [l] = L.splice(k, 1), { id } = l, t = performance.now();
  try {
    if (!l.o) { l.o = openLine(l.line); l.g = l.o.pieces(); l.spent += performance.now() - t; postMessage({ id, length: l.o.length }); L.push(l); } else {
      const { done, value } = l.g.next(); l.spent += performance.now() - t;
      if (done) postMessage({ id, done: true, pace: l.spent / 1000 / (l.o.length / OUT_RATE) }); else { const part = l.o.samples.slice(l.sent, value); l.sent = value; postMessage({ id, part }, [part.buffer]); L.push(l); }
    }
  } catch (e) { postMessage({ id, error: String(e) }); }
  if (L.length) turn.port2.postMessage(0);
};
