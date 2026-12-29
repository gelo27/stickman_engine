// Збитий з ніг відповзає від нападника. Рух — scoot.js; хто саме страшний, каже мозок перехожого
import fs from 'node:fs';
let s = fs.readFileSync('index.html', 'utf8'); const rep = (a, b) => { const n = s.split(a).length - 1; if (n !== 1) throw new Error('scoot: ' + n + ' збігів: ' + a.slice(0, 90)); s = s.replace(a, () => b); };
rep("// ---- поведінка статистів: боєць, стрілець", fs.readFileSync(new URL('./scoot.js', import.meta.url), 'utf8') + "// ---- поведінка статистів: боєць, стрілець");
rep("this.pp = null; this.ppT = 0;", "this.pp = null; this.ppT = 0; this.dread = this.sc = null; this.scT = 0;");
rep("  down(dt) {\n", "  down(dt) {\n    if (this.scT > 0) this.scT -= dt; if (this.dread !== null || this.sc !== null) { if (this.scootMind(dt)) { this.scoot(dt); let tc = 9; for (const b of this.b) tc = Math.min(tc, b.touch); if (len(this.relV()) > 2.4 || tc > 0.25) { this.sc = null; this.go('fall', 'падіння'); } return; } }\n");
rep("    if (this.lug || this.lugP) this.lugArms(used);", "    if (this.sc !== null) { if (this.state === 'down') this.scootArms(dt, used, C); else this.sc = null; } if (this.lug || this.lugP) this.lugArms(used);");
// мозок: лежачи, пам'ятає, хто поруч небезпечний
rep("    if (h.passP && h !== player && (h.passPT -= dt) <= 0) h.passP = null; const m = this.mode; if (h.state !== 'stand') {", "    if (h.passP && h !== player && (h.passPT -= dt) <= 0) h.passP = null; const m = this.mode; h.dread = h.state === 'down' || h.state === 'fall' ? this.terror() : null; if (h.state !== 'stand') {");
rep("  gawk(by, t) {", `  terror() { // від кого лежачому варто відповзати: той, хто щойно бив чи цілиться, або місце, звідки страшно
    const h = this.h, a = this.hurtT < 6 ? this.by : null; if (a && !a.off && !(a.ko > 0) && !a.nm.dead && (a.state === 'stand' || a.state === 'climb') && (this.nerve(a) < LIFE.go || h.nm.health < 0.5)) return a.com; const p = this.fear > 0 ? this.from : null; return p && p[1] > -20 ? p : null;
  }
  gawk(by, t) {`);
rep("this.hits = this.hurtT < 2.5 ? this.hits + 1 : 1; this.hurtT = 0;", "this.hits = this.hurtT < 2.5 ? this.hits + 1 : 1; this.hurtT = 0; this.by = by;");
rep("this.from = this.foe = this.who = this.pal = this.nd = null;", "this.from = this.foe = this.who = this.pal = this.nd = this.by = null;");
// перекинутий через борт пікапа, центром ваги вже поза ним: усе одно їде з пікапом, а не «летить» разом із ним
rep("  relV() { const c = this.com,", `  rides() { // пікап, на якому тіло лежить чи висить, навіть якщо під центром ваги вже дорога
    const c = this.com, P = this.w.props; for (let i = 0; i < P.length; i++) { const b = P[i]; if (b.tag !== 'truck') continue; const l = qirot(b.q, sub(c, b.p)); if (Math.abs(l[0]) > 1.35 || Math.abs(l[2]) > 2.85 || l[1] < 0.55 || l[1] > 2.4) return null; for (const q of this.b) if (q.touch < 0.12) return b; return null; } return null;
  }
  relV() { const T = this.state === 'fall' || this.state === 'down' ? this.rides() : null; if (T) return sub(this.vel, T.velAt(this.com)); const c = this.com,`);
rep("  onTruck() { const b = this.w.groundAt(", "  onTruck() { if ((this.state === 'fall' || this.state === 'down') && this.rides()) return true; const b = this.w.groundAt(");
rep("T = G.body && G.body.tag === 'truck' ? G.body : null;", "T = G.body && G.body.tag === 'truck' ? G.body : this.rides();");
fs.writeFileSync('index.html', s);
