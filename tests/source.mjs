// Доступ тестів до коду гри. Гра — це index.html + модулі js/; старі знімки (baseline.html, before_gait.html) — один файл.
import fs from 'node:fs'; import path from 'node:path';
const read = f => fs.readFileSync(f, 'utf8').replace(/\r\n/g, '\n'), IMP = /^(?:import (?:[^'"]*? from )?|export \* from )'([^']+)';\n/gm;
export const split = file => /<script type="module" src=/.test(read(file)); // гра з модулів чи старий єдиний файл

// усі модулі від вхідного файлу в тому порядку, в якому їх виконує браузер
export const modules = entry => {
  const seen = new Set(), out = []; (function go(f) { if (seen.has(f)) return; seen.add(f); const t = read(f); for (const m of t.matchAll(IMP)) if (m[1].startsWith('.')) go(path.resolve(path.dirname(f), m[1])); out.push(f); })(path.resolve(entry)); return out;
};
// рушій без three.js одним шматком коду без import/export: щоб дістати внутрішнє й підмінити рядки (SUB=…, cost.mjs)
export const engine = file => {
  if (!split(file)) { const s = read(file); return s.slice(s.indexOf("import * as THREE from 'three';") + 31, s.indexOf('//  5. СКІН СТІКМАНА')); }
  return modules(path.join(path.dirname(file), 'js/engine.js')).map(f => read(f).replace(IMP, '').replace(/^export \{[^}]*\};\n/gm, '').replace(/^export (?=const|let|class|function|async)/gm, '')).join('\n');
};
// код одного модуля; у старому єдиному файлі — увесь файл
export const code = (file, mod) => split(file) ? read(path.join(path.dirname(file), 'js', mod)) : read(file);

const TYPE = { '.html': 'text/html; charset=utf-8', '.js': 'text/javascript; charset=utf-8' };
// відповідь на запит сторінки http://…/: сама сторінка file або файл поряд із нею. edit(текст) підміняє рядки в кожному файлі
export const page = (url, file = 'index.html', edit = x => x) => {
  const p = decodeURIComponent(new URL(url).pathname), root = path.resolve(path.dirname(file)), f = p === '/' ? path.resolve(file) : path.join(root, p);
  if (!f.startsWith(root + path.sep) || !fs.existsSync(f)) return { status: 404, body: '' }; const t = TYPE[path.extname(f)]; return t ? { contentType: t, body: edit(read(f)) } : { contentType: 'application/octet-stream', body: fs.readFileSync(f) }; // модель .glb — двійковий файл
};
// підміни [було, стало]: кожна мусить трапитись у коді гри рівно раз
export const edits = (file, L) => {
  const all = (split(file) ? [...new Set([file, ...['engine.js', 'worker.js', 'main.js', 'game/index.js'].flatMap(m => modules(path.join(path.dirname(file), 'js', m)))])] : [file]).map(read).join('\n');
  for (const [a] of L) if (all.split(a).length !== 2) throw new Error('підміна: ' + a.slice(0, 60)); return t => L.reduce((s, [a, b]) => s.replace(a, () => b), t);
};
