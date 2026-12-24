// ============================================================================
//  4Б. НОВІ ПЛОЩАДКИ (на схід від старих, x > 38)
// ============================================================================
function buildYard(w, { box, top, prop, label, crate }) {
  const deco = (x, y, z, hx, hy, hz, o = {}) => LEVEL.solids.push({ p: [x, y, z], h: [hx, hy, hz], q: qmul(qY(o.yaw || 0), qmul(qX(o.pitch || 0), qZ(o.roll || 0))).slice(), col: COL.gray, ...o });
  w.grips = [];
  // --- турніки: низький, високий
  [[42, 2.35, COL.teal], [45.4, 2.5, COL.blue]].forEach(([x, y, c]) => { const z = 17; for (const s of [-1, 1]) box(x + s * 1.3, y / 2 + 0.05, z, 0.05, y / 2 + 0.05, 0.05, { col: c, walk: false }); deco(x, y, z, 1.3, 0.017, 0.017, { col: COL.dark }); w.grips.push({ kind: 'bar', a: [x - 1.25, y, z], b: [x + 1.25, y, z] }); }); label('ТУРНІКИ', 43.7, 14.3, 0.7);
  // --- мотузка на порталі
  { const x = 49.5, z = 17, H = 5.2, n = 10, L = 4.5; for (const s of [-1, 1]) box(x + s * 1.6, H / 2 + 0.06, z, 0.07, H / 2 + 0.06, 0.07, { col: COL.dark, walk: false }); box(x, H + 0.06, z, 1.7, 0.06, 0.07, { col: COL.dark, walk: false }); const seg = []; let prev = w.ground; for (let i = 0; i < n; i++) { const l = L / n, b = new Body(2.6, [0.12, 0.06, 0.12]); b.tag = 'rope'; b.rad = 0.05; b.gdrag = b.drag = 0.35; b.angDamp = 1.5; b.add(CAP, { a: [0, l / 2, 0], b: [0, -l / 2, 0], r: 0.02, mu: 0.6 }); b.place([x, H - l * (i + 0.5), z]); b.nohit = true; prop(b, COL.sand, 'rope'); w.addJoint(new Joint(prev, b, { type: 'point', la: i ? [0, -l / 2, 0] : [x, H, z], lb: [0, l / 2, 0] })); prev = b; seg.push(b); } w.grips.push({ kind: 'rope', seg, L }); LEVEL.rope = seg; label('МОТУЗКА', x, 14.3, 0.7); }
  // --- драбина до помосту
  { const x = 54, z = 18, T = 3.3, z0 = 17; top(x, T, z + 0.6, 1.2, 1.4, { col: COL.blue }); for (const s of [-1, 1]) deco(x + s * 0.25, T / 2, z0 - 0.0, 0.025, T / 2, 0.025, { col: COL.sand }); for (let y = 0.3; y < T - 0.1; y += 0.3) deco(x, y, z0, 0.25, 0.017, 0.017, { col: COL.sand }); w.grips.push({ kind: 'ladder', p: [x, z0], yaw: 0, y0: 0, y1: T, step: 0.3 }); label('ДРАБИНА', x, 14.3, 0.7); }
  // --- вежа з перекладиною на рятунок
  { const x = 58, z = 18.4; top(x, 5, z, 0.9, 0.9, { col: COL.rust }); for (const s of [-1, 1]) deco(x + s * 0.8, 4.4, z - 1.8, 0.03, 0.03, 0.9, { col: COL.dark }); deco(x, 4.4, z - 2.7, 0.83, 0.02, 0.02, { col: COL.dark }); w.grips.push({ kind: 'bar', a: [x - 0.8, 4.4, z - 2.7], b: [x + 0.8, 4.4, z - 2.7] }); label('РИВОК', x, 14.3, 0.7); }
}
TESTS.push(
  { id: 'barHang', g: 'Висіння', t: 'Турнік: вис', at: [42, 0, 16.75, 0], T: 9, f(h, t, i) { h.want = [t > 4 && t < 6.5 ? 1 : 0, 0]; if (i === 40) h.jump = true; } },
  { id: 'barPull', g: 'Висіння', t: 'Підтягування', at: [42, 0, 16.75, 0], T: 11, f(h, t, i) { h.want = [0, 0]; if (i === 40) h.jump = true; h.grab = t > 2 && t < 9 && (t % 2.4) < 1.5; }, end(h) { h.grab = false; } },
  { id: 'barSwing', g: 'Висіння', t: 'Розгойдування', at: [45.4, 0, 16.8, 0], T: 10, f(h, t, i) { h.want = [0, t > 1.5 && t < 7 && h.state === 'hang' ? 1 : 0]; if (i === 40) h.jump = true; if (t > 7 && h.state === 'hang' && h.vel[2] > 1.3 && h.com[2] > 17.1) h.jump = true; } },
  { id: 'rope', g: 'Висіння', t: 'Мотузка вгору', at: [49.5, 0, 16.7, 0], T: 13, f(h, t, i) { h.want = [0, t > 1.3 ? (t < 8 ? 1 : -1) : 0]; if (h.state === 'stand' && t > 3) h.want = [0, 0]; if (i === 40) h.jump = true; } },
  { id: 'ropeRun', g: 'Висіння', t: 'Мотузка з розбігу', at: [49.5, 0, 11.5, 0], T: 9, f(h, t) { h.want = h.state === 'stand' && t < 3 ? [clamp((49.5 - h.com[0]) * 2, -0.6, 0.6), 4.6] : [0, 0]; if (h.state === 'stand' && h.com[2] > 15.9 && h.com[2] < 16.6 && t < 3) h.jump = true; } },
  { id: 'ladder', g: 'Висіння', t: 'Драбина', at: [54, 0, 16.0, 0], T: 11, f(h, t) { if (h.com[1] > 3.9) goTo(h, 54, 18.6, 1.2); else h.want = [clamp((54 - h.com[0]) * 2, -0.4, 0.4), t > 0.3 ? 1.3 : 0]; } },
  { id: 'ladderDown', g: 'Висіння', t: 'Драбина вниз', at: [54, 0, 16.4, 0], T: 11, f(h, t) { h.want = [0, t < 3.2 ? 1.2 : h.state === 'hang' ? -1 : 0]; } },
  { id: 'dropBar', g: 'Висіння', t: 'Ривок у падінні', at: [58, 5, 18.2, Math.PI], T: 9, f(h, t, i) { h.want = [0, t > 0.4 && h.state === 'stand' && h.com[1] > 5 ? -1.6 : 0]; } },
);
