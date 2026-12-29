// Струм тейзера по ланцюжку: див. zapchain.js
import fs from 'node:fs';
let s = fs.readFileSync('index.html', 'utf8'); const rep = (a, b) => { const n = s.split(a).length - 1; if (n !== 1) throw new Error('zapchain: ' + n + ' збігів: ' + a.slice(0, 90)); s = s.replace(a, () => b); };
rep("const COW_ = { k: 'cower', at: null }", fs.readFileSync('tests/patch/zapchain.js', 'utf8') + "const COW_ = { k: 'cower', at: null }");
rep("this.charges(); this.gravTick();", "this.charges(); if (this.k % ZCH.each === 0) this.current(); this.gravTick();");
rep("if (z.t > z.time) { this.zap = null; h.stun = Math.max(h.stun, 0.7); h.pain = Math.max(h.pain, 0.5); }", "if (z.t > z.time) { this.zap = null; h.stun = Math.max(h.stun, h.player ? 0.05 : 0.7); h.pain = Math.max(h.pain, h.player ? 0.1 : 0.5); }");
rep("    rocket(p, d, id) { play('launch'", "    zapjump(p, id) { play('tshot', 0.5, p, 10, 1.35); play('flesh', 0.3, p, 0, 1.4, 0.02); const R = Math.random; for (let i = fx.num(14); i--;) fx.emit(p[0], p[1], p[2], (R() - 0.5) * 6, R() * 3.5, (R() - 0.5) * 6, 0.14 + R() * 0.2, 0.06, 0.015, PAL.zap, 1); fx.emit(p[0], p[1], p[2], 0, 0, 0, 0.1, 0.25, 0.5, PAL.zap, 1); if (mine(id)) { jolt(0.25, (R() - 0.5) * 0.4, (R() - 0.5) * 0.7, 0.3); buzz([30, 15, 30, 15, 40]); } },\n    rocket(p, d, id) { play('launch'");
fs.writeFileSync('index.html', s); console.log('ok zapchain');
