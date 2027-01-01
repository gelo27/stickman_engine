// node tests/arch.mjs — чи ціла будова js/: імпорти є, зайвих файлів немає, шари не сплутані, великих файлів не наросло
import fs from 'node:fs'; import path from 'node:path'; import { parse } from 'acorn'; import { modules } from './source.mjs';
const R = path.resolve('js') + path.sep, all = fs.readdirSync('js', { recursive: true }).filter(f => f.endsWith('.js')).map(f => path.join(R, f)), rel = f => path.relative(R, f).replaceAll('\\', '/'); let bad = 0; const no = (...a) => { bad++; console.log('НІ ', ...a); };
const src = new Map(all.map(f => [f, fs.readFileSync(f, 'utf8')]));
const ast = new Map([...src].map(([f, t]) => [f, parse(t, { ecmaVersion: 2024, sourceType: 'module', locations: true }).body])); // помилка синтаксису зупинить перевірку тут
const exported = f => new Set(ast.get(f).filter(n => n.type === 'ExportNamedDeclaration').flatMap(n => n.specifiers.map(s => s.exported.name).concat(n.declaration ? n.declaration.id ? [n.declaration.id.name] : n.declaration.declarations.map(d => d.id.name) : [])));
for (const [f, t] of src) for (const m of t.matchAll(/^import (?:\{([^}]*)\} from )?'(\.[^']+)';/gm)) {
  const to = path.resolve(path.dirname(f), m[2]), a = rel(f), b = rel(to); if (!src.has(to)) { no(a, '→ немає файлу', m[2]); continue; }
  const ex = exported(to); for (const n of (m[1] || '').split(',').map(x => x.trim()).filter(Boolean)) if (!ex.has(n)) no(a, '→', b, 'не експортує', n);
  if (!/^(game|view|audio)\//.test(a) && a !== 'main.js' && /^(game|view|audio)\//.test(b)) no('рушій не може залежати від екрана:', a, '→', b);
  if (/^(view|audio)\//.test(a) && /^game\//.test(b)) no(a, 'не може залежати від game/:', b);
}
// рушій іде в окремий потік, де немає ні three.js, ні сторінки
for (const f of modules('js/engine.js')) if (/from 'three|\b(?:document|window)\./.test(src.get(f).replace(/\/\/.*$/gm, ''))) no('three.js або DOM у рушії:', rel(f));
const live = new Set(['engine.js', 'worker.js', 'main.js', 'game/index.js', 'audio/motorsWorklet.js', 'audio/voice/voiceWorker.js', 'game/talk/uk.js', 'game/talk/ru.js', 'game/talk/en.js'].flatMap(f => modules('js/' + f))); for (const f of all) if (!live.has(f)) no('файл ніхто не імпортує (додай у engine.js чи game/index.js):', rel(f));
// методи дописують різними файлами: однакове ім'я мовчки замінило б попередній метод
const own = new Map(); for (const [f, B] of ast) for (const n of B) {
  const d = n.declaration || n, c = n.expression; let cls = '', M = []; if (d.type === 'ClassDeclaration') { cls = d.id.name; M = d.body.body.filter(m => !m.static); }
  else if (c && c.type === 'CallExpression' && c.callee.property?.name === 'assign' && c.arguments[0].property?.name === 'prototype') { cls = c.arguments[0].object.name; M = c.arguments[1].properties; }
  for (const m of M) { const k = cls + '.' + m.key.name; if (own.has(k) && own.get(k) !== rel(f)) no('метод описано двічі, діє останній:', k, own.get(k), rel(f)); own.set(k, rel(f)); }
}
for (const [f, t] of src) if (t.length > 65000 && !/physics\/wasm\.js$/.test(rel(f))) no('завеликий файл, розділи:', rel(f), Math.round(t.length / 1000) + ' тис. знаків');
for (const [f, t] of src) if (!t.startsWith('// @ ')) no('перший рядок має казати, що у файлі (// @ …):', rel(f));
await import('../js/engine.js'); // справжнє завантаження: порядок класів і таблиць
console.log(bad ? 'ПРОВАЛИ ' + bad : 'будова ціла: файлів ' + all.length); process.exit(bad ? 1 : 0);
