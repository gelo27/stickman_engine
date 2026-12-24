// Розрізає завелику функцію мозку на частини, щоб браузер оптимізував кожну окремо: один 55-кілобайтний шматок він перекомпільовує секундами, а рідкісна ситуація скидає всю роботу. Математика не міняється — лише межі функцій.
// Запуск: node --expose-internals tests/patch/split.mjs (викликає build1.mjs). TYPES=файл — вивести інструментований варіант для split.json
import fs from 'node:fs'; import { createRequire } from 'node:module';
const { parse } = createRequire(import.meta.url)('internal/deps/acorn/acorn/dist/acorn'); let s = fs.readFileSync('index.html', 'utf8'); const types = JSON.parse(fs.existsSync('tests/patch/split.json') ? fs.readFileSync('tests/patch/split.json', 'utf8') : '{}'), out = [];
function cutOut(name) { const i = s.indexOf(`\n  ${name}(`); if (i < 0 || s.indexOf(`\n  ${name}(`, i + 5) > 0) throw new Error('split: ' + name); let d = 0, q = s.indexOf('{', i), k = q; const t = parse('class X{' + s.slice(i, s.indexOf('\n  }\n', i) + 5) + '}', { ecmaVersion: 'latest' }).body[0].body.body[0]; return { i: i + 1, src: 'class X{\n' + s.slice(i + 1, s.indexOf('\n  }\n', i) + 5) + '}', end: s.indexOf('\n  }\n', i) + 5, fn: t }; }
function names(p, L = []) { if (!p) return L; if (p.type === 'Identifier') L.push(p.name); else if (p.type === 'ArrayPattern') p.elements.forEach(e => names(e, L)); else if (p.type === 'ObjectPattern') p.properties.forEach(e => names(e.value || e.argument, L)); else if (p.type === 'AssignmentPattern') names(p.left, L); else if (p.type === 'RestElement') names(p.argument, L); return L; }
const declsOf = L => { const D = new Set(); for (const n of L) if (n.type === 'VariableDeclaration') for (const d of n.declarations) names(d.id).forEach(x => D.add(x)); else if (n.type === 'FunctionDeclaration' || n.type === 'ClassDeclaration') D.add(n.id.name); return D; };
function scan(stmt, top) { // які верхні змінні читає, які змінює, що змінює чи ловить замикання, де return
  const R = new Set(), W = new Set(), CR = new Set(), CW = new Set(), ret = []; const walk = (n, sh, fn) => {
    if (!n || typeof n.type !== 'string') return; const vis = x => top.has(x) && !sh.some(S => S.has(x)), kids = (m, S, f) => { for (const k in m) { if (k === 'type' || k === 'start' || k === 'end') continue; const v = m[k]; if (Array.isArray(v)) v.forEach(e => e && walk(e, S, f)); else if (v && typeof v === 'object') walk(v, S, f); } };
    const wr = p => { for (const x of names(p)) if (vis(x)) { W.add(x); if (fn) CW.add(x); } };
    switch (n.type) {
      case 'Identifier': if (vis(n.name)) { R.add(n.name); if (fn) CR.add(n.name); } return;
      case 'MemberExpression': walk(n.object, sh, fn); if (n.computed) walk(n.property, sh, fn); return;
      case 'Property': if (n.computed) walk(n.key, sh, fn); walk(n.value, sh, fn); return;
      case 'AssignmentExpression': wr(n.left); walk(n.left, sh, fn); walk(n.right, sh, fn); return;
      case 'UpdateExpression': wr(n.argument); walk(n.argument, sh, fn); return;
      case 'ReturnStatement': if (!fn) ret.push(n); walk(n.argument, sh, fn); return;
      case 'BlockStatement': kids(n, [...sh, declsOf(n.body)], fn); return;
      case 'ForStatement': kids(n, [...sh, declsOf([n.init].filter(Boolean))], fn); return;
      case 'ForOfStatement': case 'ForInStatement': if (n.left.type !== 'VariableDeclaration') wr(n.left); kids(n, [...sh, declsOf([n.left])], fn); return;
      case 'CatchClause': kids(n, [...sh, new Set(names(n.param))], fn); return;
      case 'ArrowFunctionExpression': case 'FunctionExpression': case 'FunctionDeclaration': { const P = new Set(); n.params.forEach(p => names(p).forEach(x => P.add(x))); if (n.body.type === 'BlockStatement') declsOf(n.body.body).forEach(x => P.add(x)); n.params.forEach(p => walk(p, [...sh, P], true)); walk(n.body, [...sh, P], true); return; }
      case 'VariableDeclarator': walk(n.id.type === 'Identifier' ? null : n.id, sh, fn); walk(n.init, sh, fn); return;
      default: kids(n, sh, fn);
    }
  }; walk(stmt, [], false); return { R, W, CR, CW, ret };
}
function split(name, K, max) {
  const c = cutOut(name), src = c.src, m = parse(src, { ecmaVersion: 'latest' }).body[0].body.body[0], B = m.value.body.body, params = m.value.params.map(p => src.slice(p.start, p.end)).join(', '), top = declsOf(B), I = B.map(b => ({ ...scan(b, top), D: declsOf([b]), z: b.end - b.start })), N = B.length;
  const cross = k => { const D = new Set(), U = new Set(); for (let i = 0; i < k; i++) I[i].D.forEach(x => D.add(x)); for (let i = k; i < N; i++) I[i].R.forEach(x => D.has(x) && U.add(x)); return U; };
  // замикання, що ловлять змінювану пізніше змінну, не можна відривати від неї
  const ban = new Set(); for (let i = 0; i < N; i++) for (const x of [...I[i].CR, ...I[i].CW]) { const isFn = I[i].D.size > 0; if (!isFn) continue; const writes = I.map((q, j) => (j !== i && q.W.has(x) && j > i) ? j : -1).filter(j => j >= 0), uses = I.map((q, j) => j > i && [...I[i].D].some(d => q.R.has(d)) ? j : -1).filter(j => j >= 0), last = Math.max(-1, ...uses); if (I[i].CW.has(x) || writes.some(j => j <= last)) for (let k = i + 1; k <= last; k++) ban.add(k); }
  const X = Array.from({ length: N + 1 }, (_, k) => k && k < N ? cross(k).size : 0), pre = [0]; I.forEach(q => pre.push(pre[pre.length - 1] + q.z)); const best = Array.from({ length: K + 1 }, () => Array(N + 1).fill(1e9)), from = best.map(a => a.slice()); best[0][0] = 0;
  for (let g = 1; g <= K; g++) for (let b = 1; b <= N; b++) { if (b < N && ban.has(b)) continue; for (let a = 0; a < b; a++) { const z = pre[b] - pre[a], v = best[g - 1][a] + (b < N ? X[b] : 0) + Math.max(0, z - max) ** 2 / 4e4; if (v < best[g][b]) { best[g][b] = v; from[g][b] = a; } } }
  let b = N; const G = []; for (let g = K; g > 0; g--) { const a = from[g][b]; G.unshift([a, b]); b = a; }
  const shared = new Set(); G.slice(1).forEach(([a]) => cross(a).forEach(x => shared.add(x))); const Q = 'Q_' + name, T = types[name] || {}; let code = `  ${name}(${params}) { ${G.map((_, g) => `if (this.${name}${g}(${params})) return;`).slice(0, -1).join(' ')} this.${name}${G.length - 1}(${params}); } // частини нижче: межі ставить tests/patch/split.mjs\n`;
  G.forEach(([a, z], g) => { const own = new Set(), R = new Set(), W = new Set(); for (let i = a; i < z; i++) { I[i].D.forEach(x => own.add(x)); I[i].R.forEach(x => R.add(x)); I[i].W.forEach(x => W.add(x)); } const later = new Set(); for (let i = z; i < N; i++) I[i].R.forEach(x => later.add(x));
    const ld = [...R].filter(x => !own.has(x)), cs = ld.filter(x => !W.has(x)), lt = ld.filter(x => W.has(x)), st = [...shared].filter(x => later.has(x) && (own.has(x) || W.has(x)));
    let t = src.slice(a ? B[a - 1].end : m.value.body.start + 1, z === N ? m.value.body.end - 1 : B[z - 1].end); const base = a ? B[a - 1].end : m.value.body.start + 1, rets = I.slice(a, z).flatMap(q => q.ret).sort((x, y) => y.start - x.start); for (const r of rets) { if (r.argument) throw new Error('split: return зі значенням'); t = t.slice(0, r.start - base) + 'return true;' + t.slice(r.end - base); }
    code += `  ${name}${g}(${params}) {${cs.length ? ` const ${cs.map(x => `${x} = ${Q}.${x}`).join(', ')};` : ''}${lt.length ? ` let ${lt.map(x => `${x} = ${Q}.${x}`).join(', ')};` : ''}${t.replace(/\s+$/, '')}\n${st.length ? '    ' + st.map(x => `${Q}.${x} = ${x};`).join(' ') + (process.env.TYPES ? ` for (const k in ${Q}) (globalThis.TY_ ||= {})[k + ':' + typeof ${Q}[k]] = 1;` : '') + '\n' : ''}  }\n`; });
  const decl = `const ${Q} = { ${[...shared].map(x => `${x}: ${T[x] === 'number' ? '0.5' : T[x] === 'boolean' ? 'false' : 'null'}`).join(', ')} }; // спільні змінні частин ${name}\n`; s = s.slice(0, c.i) + code + s.slice(c.end); out.push([name, decl]); console.log(`  ${name}: ${G.map(([a, z]) => pre[z] - pre[a]).join(' + ')} символів, спільних змінних ${shared.size}${Object.keys(T).length ? '' : ' (типи не задано)'}`); const miss = [...shared].filter(x => !(x in T)); if (miss.length && !process.env.TYPES) console.log('  немає типу:', miss.join(' '));
}
split('stand', 7, 5200);
const h = s.search(/\nclass Human\b/); if (h < 0) throw new Error('split: Human'); s = s.slice(0, h + 1) + out.map(o => o[1]).join('') + s.slice(h + 1); fs.writeFileSync(process.env.TYPES || 'index.html', s); console.log('ok', s.length);
