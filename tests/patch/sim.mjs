// Симуляція без малювання (sim.js) і поправки ядра для людей, що йдуть за записом
import fs from 'node:fs'; const U = n => new URL(n, import.meta.url);
export default rep => {
rep("// ============================================================================\n//  5. СКІН", fs.readFileSync(U('./sim.js'), 'utf8').replace('/*CLIP*/null', () => fs.readFileSync(U('./clip.json'), 'utf8').trim()) + "// ============================================================================\n//  5. СКІН");
rep("for (const b of h.b) for (const s of b.shapes) test(s); }\n    if (best) best.p", "for (const b of h.b) for (const s of b.shapes) test(s);\n      if (!opt.noHuman && this.far) for (const h of this.far) if (h !== opt.skip) { const c = h.com, x = c[0] - o[0], y = c[1] - 0.1 - o[1], z = c[2] - o[2], t = x * d[0] + y * d[1] + z * d[2]; if (t < -1.1 || t > (best ? best.t : max) + 1.1 || x * x + y * y + z * z - t * t > 1.3) continue; h.shapesNow(); for (const b of h.b) for (const s of b.shapes) test(s); } }\n    if (best) best.p");
rep("for (const h of this.w.humans) { const dx = h.com[0] - this.x, dz", "for (const L of [this.w.humans, this.w.far || []]) for (const h of L) { const dx = h.com[0] - this.x, dz");
rep("LEVEL.balls.push(b); if (LEVEL.balls.length > 8)", "LEVEL.balls.push(b); LEVEL.ballN = (LEVEL.ballN || 0) + 1; if (LEVEL.balls.length > 8)");
rep("DT = 1 / 120;\nfunction start", "UI = 1;\nfunction start");
};
