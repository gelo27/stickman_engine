// Драбина: нове лазіння (ladder.js) замість гілки в hang.js; поручні над виступом; спуск згори; «вперед» на драбині — вгору за будь-якої камери
import fs from 'node:fs';
export default rep => {
  const src = fs.readFileSync(new URL('./ladder.js', import.meta.url), 'utf8');
  rep("// Вибух: імпульс слабшає з відстанню", src + "\n// Вибух: імпульс слабшає з відстанню");
  rep("  hanging(dt) {\n    const c = this.hg,", "  hanging(dt) {\n    if (this.hg.lad) return this.laddering(dt); const c = this.hg,");
  rep("      else if (G.kind === 'ladder') { const f = V(Math.sin(G.yaw), 0, Math.cos(G.yaw)), q = V(G.p[0] - P[0]", "      else if (G.kind === 'ladder') { continue; const f = V(Math.sin(G.yaw), 0, Math.cos(G.yaw)), q = V(G.p[0] - P[0]");
  rep("      if (d < bd) { bd = d; best = { G, s, dir }; }\n    }\n    return best;", "      if (d < bd) { bd = d; best = { G, s, dir }; }\n    }\n    return this.findLadder(mode) || best;");
  rep("if (up && hyp(q.G.p[0] - P.p[0], q.G.p[1] - P.p[2]) < 0.66) {", "if (q.G.kind === 'ladder' || (up && hyp(q.G.p[0] - P.p[0], q.G.p[1] - P.p[2]) < 0.66)) {");
  // вигляд: стійки піднімаються над виступом і заходять на нього поручнями
  const rail = "for (const s of [-1, 1]) { deco(XX + s * 0.25, YY + 0.5, ZZ, 0.025, 0.5, 0.025, { col: COL.sand }); deco(XX + s * 0.25, YY + 0.975, ZZ + WW, 0.024, 0.025, WW, { col: COL.sand }); deco(XX + s * 0.25, YY + 0.5, ZZ + WW * 2, 0.025, 0.5, 0.025, { col: COL.sand }); } ", R = (x, y, z, w) => rail.replaceAll('XX', x).replaceAll('YY', y).replaceAll('ZZ', z).replaceAll('WW', w);
  rep("w.grips.push({ kind: 'ladder', p: [x, z0], yaw: 0, y0: 0, y1: T, step: 0.3 });", R('x', 'T', 'z0', '0.25') + "w.grips.push({ kind: 'ladder', p: [x, z0], yaw: 0, y0: 0, y1: T, step: 0.3 });");
  rep("w.grips.push({ kind: 'ladder', p: [x, QUAY - 0.13], yaw: 0,", R('x', '0', '(QUAY - 0.13)', '0.22') + "w.grips.push({ kind: 'ladder', p: [x, QUAY - 0.13], yaw: 0,");
  rep("  startHang(g, mode) {\n    this.release();", "  startHang(g, mode) {\n    if (g.G.kind === 'ladder') return this.startLadder(g, mode); this.release();");
  rep('me.want[0] = I.x; me.want[1] = I.z;', 'me.want[0] = I.x; me.want[1] = I.z; me.rawF = I.r || 0;');
};
