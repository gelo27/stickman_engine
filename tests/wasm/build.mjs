// node tests/wasm/build.mjs — solver.c → solver.wasm (запас), simd.c → simd.wasm (основне); потрібні clang і wasm-ld. Далі node tests/patch/build1.mjs вбудовує обидва в index.html
import { execSync } from 'node:child_process'; import fs from 'node:fs'; const d = new URL('.', import.meta.url).pathname;
export const cc = (src, out, f) => { execSync(`clang --target=wasm32 -ffp-contract=off -nostdlib -Wall -Wno-misleading-indentation -Wl,--no-entry -Wl,--strip-all ${f} -o ${out} ${d}${src}`, { stdio: 'inherit', env: { ...process.env, PATH: process.env.PATH + ':/usr/lib/llvm-18/bin' } }); return fs.statSync(out).size; };
export const SIMD = '-msimd128 -mbulk-memory -fno-strict-aliasing -Wl,-z,stack-size=65536';
if (process.argv[1].endsWith('build.mjs')) { console.log('solver', cc('solver.c', d + 'solver.wasm', '-O3 -Wl,-z,stack-size=16384'), 'байтів'); console.log('simd', cc('simd.c', d + 'simd.wasm', '-Os ' + SIMD), 'байтів'); }
