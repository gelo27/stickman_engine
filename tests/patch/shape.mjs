// Сталі «форми» об'єктів: усі властивості заводяться в конструкторі, усі вектори одразу дробові. Інакше компілятор браузера раз по раз викидає вже прискорений код (ривки й повільність)
import fs from 'node:fs'; const K = JSON.parse(fs.readFileSync(new URL('./shape.json', import.meta.url), 'utf8'));
export default (rep, all) => {
all(src => { const e = src.indexOf('//  5. СКІН СТІ'), a = src.indexOf('//  2. ФІЗИКА'); let m = src.slice(a, e); const w = (lit, fn) => { m = m.replace(new RegExp('(^|[^\\w\\])])' + lit.replace(/[[\]]/g, '\\$&'), 'gm'), (x, p) => p + fn); }; w('[0, 0, 0, 0, 0, 0, 0, 0, 0]', 'Z9()'); w('[0, 0, 0, 1]', 'Z4()'); w('[0, 0, 0]', 'Z3()'); w('[0, 0]', 'Z2()'); return src.slice(0, a) + m + src.slice(e); });
rep("const RING = 2048,", "const Z2 = () => { const a = [0.1, 0.1]; a[0] = a[1] = 0; return a; }, Z3 = () => { const a = [0.1, 0.1, 0.1]; a[0] = a[1] = a[2] = 0; return a; }, Z4 = () => { const a = [0.1, 0.1, 0.1, 1]; a[0] = a[1] = a[2] = 0; return a; }, Z9 = () => { const a = [0.1, 0, 0, 0, 0, 0, 0, 0, 0]; a[0] = 0; return a; }, dbl = a => { const r = a.length === 4 ? Z4() : Z3(); for (let i = 0; i < a.length; i++) r[i] = a[i]; return r; }; // масиви одразу дробові\nconst RING = 2048,");
const miss = (n, body) => K[n].filter(k => !new RegExp('this\\.' + k.replace('$', '\\$') + ' = ').test(body)), line = L => L.length ? L.map(k => 'this.' + k).join(' = ') + ' = undefined;' : '';
all(src => {
  const ctor = (cls, end, n) => { const i = src.indexOf('class ' + cls + ' {'), j = src.indexOf(end, i); if (i < 0 || j < 0) throw new Error('shape: ' + cls); src = src.slice(0, j) + line(miss(n, src.slice(i, j))) + ' ' + src.slice(j); };
  ctor('Body', "this.shapes = []; this.human", 'Body'); ctor('Joint', "this.rows = [newRow()", 'Joint'); ctor('Shape', "this.a = Z3();", 'Shape'); ctor('Human', "PARTS.forEach((P, i) => { const b = new Body", 'Human');
  const i = src.indexOf('this.feet = [1, -1].map((s, i) => ({'), j = src.indexOf('}));', i), L = src.slice(i, j); src = src.slice(0, j) + K.foot.filter(k => !new RegExp('[ {]' + k + '[:,]').test(L)).map(k => ', ' + k + ': undefined').join('') + src.slice(j); return src;
});
rep("this.la = o.a || Z3(); this.lb = o.b || Z3(); this.r", "this.la = dbl(o.a || Z3()); this.lb = dbl(o.b || Z3()); this.r"); rep("this.h = o.h || Z3(); this.lq = o.q || Z4();", "this.h = dbl(o.h || Z3()); this.lq = dbl(o.q || Z4());");
};
