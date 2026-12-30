// node tests/unchanged.mjs [коміт=HEAD] — чи поводиться рушій точнісінько так само, як у коміті: та сама хвилина бійки з тими самими зернами.
// Після перебудови коду мусить бути «однаково»; після зміни поведінки «інакше» — очікувано.
import crypto from 'node:crypto'; import fs from 'node:fs'; import os from 'node:os'; import path from 'node:path'; import { execFileSync } from 'node:child_process';
import { load } from './load.mjs'; const ref = process.argv[2] || 'HEAD', dir = fs.mkdtempSync(path.join(os.tmpdir(), 'same-'));
const run = async (file, seed) => {
  const M = await load(file, seed), S = new M.Sim({}), h = crypto.createHash('sha1'); S.cmd('crowd', 15); let r = seed * 9301 + 7; const R = () => (r = (r * 16807) % 2147483647) / 2147483647, C = ['push', 'trip', 'ram', 'ko'];
  for (let i = 0; i < 120 * 30; i++) { if (i % 240 === 0) S.cmd(C[i / 240 % 4]); if (i % 37 === 0) { S.in.grab = R() < 0.3; S.in.x = R() * 8 - 4; S.in.z = R() * 8 - 4; } S.tick(); if (i % 10 === 0) h.update(Buffer.from(new Float64Array(S.humans.flatMap(o => [...o.com])).buffer)); }
  return h.digest('hex').slice(0, 12);
};
try {
  fs.writeFileSync(path.join(dir, 'a.tar'), execFileSync('git', ['archive', ref], { maxBuffer: 1 << 28 })); execFileSync('tar', ['xf', 'a.tar'], { cwd: dir }); let bad = 0;
  for (const seed of [1, 2, 3]) { const a = await run(path.join(dir, 'index.html'), seed), b = await run('index.html', seed); if (a !== b) bad++; console.log(a === b ? 'однаково' : 'ІНАКШЕ  ', 'зерно ' + seed, a, b); } process.exitCode = bad ? 1 : 0;
} finally { fs.rmSync(dir, { recursive: true, force: true }); }
