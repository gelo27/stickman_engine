// Перелізання: вставляє climb.js після класу Human і під'єднує новий стан до головного тіку
import fs from 'node:fs';
export default function (rep) {
  const src = fs.readFileSync(new URL('./climb.js', import.meta.url), 'utf8').replace(/\r\n/g, '\n');
  rep("// Вибух: імпульс слабшає з відстанню", src + "\n// Вибух: імпульс слабшає з відстанню");
  rep("      case 'stand': this.stand(dt); break;\n      case 'fall': this.fall(dt); break;", "      case 'stand': if (this.tryClimb(dt)) this.climbing(dt); else this.stand(dt); break;\n      case 'climb': this.climbing(dt); break;\n      case 'fall': if (this.holding && this.tryHang()) this.climbing(dt); else this.fall(dt); break;");
  rep("this.state === 'getup' || this.state === 'kneel' ? this.pairsUp : this.pairsAll;", "this.state === 'getup' || this.state === 'kneel' ? this.pairsUp : this.state === 'climb' ? this.pairsArm : this.pairsAll;");
  rep("  hands(dt) {\n", "  hands(dt) {\n    if (this.state === 'climb') return;\n");
  rep("org = [x, y + 0.01, z]; this.release();", "org = [x, y + 0.01, z]; this.release(); this.ungrip(0); this.ungrip(1); this.cl = null; this.climbCd = 0;");
  rep("knock() { if (this.state", "knock() { if (this.cl) { this.ungrip(0); this.ungrip(1); this.cl = null; this.climbCd = 1.2; } if (this.state");
}
