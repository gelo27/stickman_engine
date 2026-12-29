// Пугливі ховаються за іншими людьми. Рух — hide.js; тут — коли саме це спадає на думку і як при цьому тримаються
import fs from 'node:fs';
let s = fs.readFileSync('index.html', 'utf8'); const rep = (a, b) => { const n = s.split(a).length - 1; if (n !== 1) throw new Error('hide: ' + n + ' збігів: ' + a.slice(0, 90)); s = s.replace(a, () => b); };
rep("const COW_ = { k: 'cower', at: null }", fs.readFileSync(new URL('./hide.js', import.meta.url), 'utf8') + "const COW_ = { k: 'cower', at: null }");
rep("  reset() { this.goal = null; this.woke = false;", "  reset() { this.sh = null; this.close = false; this.noH = this.hidT = this.pk = 0; this.luckH = Math.random(); this.goal = null; this.woke = false;");
rep("m === 'catch' || m === 'hold' || m === 'kick'; } // справи", "m === 'catch' || m === 'hold' || m === 'kick' || (m === 'behind' && this.close); } // справи");
rep("const h = this.h; this.mode = m; this.left = left; this.lost", "const h = this.h; if (this.mode === 'behind') this.sh = null; if (m === 'behind' || m === 'flee' || m === 'cower' || m === 'hands') h.saving = null; /* рятується сам */ this.mode = m; this.left = left; this.lost");
rep("this.calmT += dt; this.noT -= dt;", "this.calmT += dt; this.noT -= dt; this.noH -= dt;");
rep("  scare(p, t) { this.calmT = 0; if (this.mode === 'hold' || this.mode === 'kick') return;", "  scare(p, t) { this.calmT = 0; if (this.mode === 'hold' || this.mode === 'kick') return; if (this.mode === 'behind' && p === this.from && this.hurtT > 0.3) { this.left = Math.max(this.left, t); return; } if (this.mode !== 'cower' && this.mode !== 'behind' && this.tryHide(this.foeAt(p), t)) return;");
rep("this.aimT = 0; if (this.mode === 'hands') return;", "this.aimT = 0; if (this.mode === 'hands') return; if (this.mode === 'behind') { this.left = Math.max(this.left, 1.5); return; } if (this.mode !== 'cower' && this.tryHide(by, 3)) return;");
rep("if ((this.dirT -= h.kin ? 0.1 : 0.0333) <= 0 && !this.escape()", "if (this.dirT <= 0.04 && this.noH <= 0 && d > 1.6 && this.tryHide(this.foeAt(this.from), Math.max(2, this.fear))) return; if ((this.dirT -= h.kin ? 0.1 : 0.0333) <= 0 && !this.escape()");
rep("|| m === 'warn' || m === 'cower') this.set(''); return; }", "|| m === 'warn' || m === 'cower' || m === 'behind') this.set(''); return; }");
rep("this.pp = null; this.ppT = 0;", "this.hid = null; this.pp = null; this.ppT = 0;");
// поза: присів за чужою спиною, руки на його плечах
rep("else if (A.k === 'catch') X.dip += 0.07;", "else if (A.k === 'hide') { const u = smooth(1.1, 0.35, A.e); X.dip += 0.20 * u; X.pit += 0.30 * u; } else if (A.k === 'catch') X.dip += 0.07;");
rep("      else if (A.k === 'catch') { if (!q) continue;", "      else if (A.k === 'hide') { if (A.e > 0.8) continue; const B = A.h.b[CHEST], d = V(C.p[0] - B.p[0], 0, C.p[2] - B.p[2]), l = hyp(d[0], d[2]) || 1; p = add(B.p, add(mul(lf, 0.15), V(d[0] / l * 0.13, 0.12, d[2] / l * 0.13))); { const D = sub(p, sh).slice(), L = len(D); if (L > 0.54) p = mad(sh, D, 0.54 / L); } pole = norm(add(mul(lf, 0.7), V(0, -0.7, 0))).slice(); k = 0.9; }\n      else if (A.k === 'catch') { if (!q) continue;");
fs.writeFileSync('index.html', s);
