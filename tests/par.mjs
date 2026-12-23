// Паралельний запуск: node tests/par.mjs file N [фільтр]
import { execFile } from 'node:child_process'; import os from 'node:os';
const [f = 'index.html', N = '24', only = ''] = process.argv.slice(2); process.argv[1] = 'x'; const { SC } = await import('./bench.mjs');
const L = Object.keys(SC).filter(k => new RegExp(only).test(k)), out = {}; let i = 0, bad = 0;
await Promise.all(Array.from({ length: Math.max(2, os.cpus().length - 1) }, async () => { while (i < L.length) { const k = L[i++]; out[k] = await new Promise(r => execFile(process.execPath, ['tests/bench.mjs', f, N, '^' + k + '$'], { maxBuffer: 1e8 }, (e, o, er) => { o = (o || '').split('\n').slice(1); const z = o.findIndex(x => /^NaN/.test(x)); if (z >= 0) bad += +o[z].split(': ')[1]; r(e ? k + ' ПОМИЛКА ' + er.slice(0, 600) : o.slice(0, z).join('\n')); })); } }));
console.log('сценарій     впав%  встав%  час   кроків  зсув  розрив(мм) vmax  тремт   кінець'); for (const k of L) if (out[k]) console.log(out[k]); console.log('NaN/вибухів:', bad);
