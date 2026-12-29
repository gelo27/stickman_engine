// Висіння: вставляє hang.js і під'єднує стан 'hang'
import fs from 'node:fs';
export default function (rep) {
  const src = fs.readFileSync(new URL('./hang.js', import.meta.url), 'utf8').replace(/\r\n/g, '\n');
  rep("// Вибух: імпульс слабшає з відстанню", src + "\n// Вибух: імпульс слабшає з відстанню");
  rep("      case 'stand': if (this.tryClimb(dt)) this.climbing(dt);", "      case 'hang': this.hanging(dt); break;\n      case 'stand': if (this.tryGrip(dt)) this.hanging(dt); else if (this.tryClimb(dt)) this.climbing(dt);");
  rep("      case 'fall': if (this.holding && this.tryHang()) this.climbing(dt);", "      case 'fall': if (this.tryGrip(dt)) this.hanging(dt); else if (this.holding && this.tryHang()) this.climbing(dt);");
  rep("this.state === 'climb' ? this.pairsArm", "this.state === 'climb' || this.state === 'hang' ? this.pairsArm");
  rep("    if (this.state === 'climb') return;\n", "    if (this.state === 'climb' || this.state === 'hang') return;\n");
  rep("this.release(); this.ungrip(0);", "this.release(); this.unhang(); this.ungrip(0);");
  rep("      for (const p of P) for (const s of p.shapes) {\n", "      for (const p of P) { if (p.tag === 'rope' && (h.hg || h.gripCd > 0)) continue; for (const s of p.shapes) {\n"); rep("this.pair(s, t, m); if (p.asleep && this.nc > n0) p.wake(); }\n      }\n", "this.pair(s, t, m); if (p.asleep && this.nc > n0) p.wake(); }\n      } }\n");
  rep("  knock() {", "  unhang() { if (this.hg) { for (let k = 0; k < 4; k++) this.offGrip(k); this.hg = null; this.gripCd = 0.9; } }\n  knock() { this.unhang();");
}
