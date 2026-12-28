// Гідроцикл і вертоліт: фізика, хвилі, ширший світ — див. craft.js, craft2.js
import fs from 'node:fs';
let s = fs.readFileSync('index.html', 'utf8'); const rep = (a, b, m = 1) => { const n = s.split(a).length - 1; if (n !== m) throw new Error('craft: ' + n + ' збігів: ' + a.slice(0, 90)); s = s.split(a).join(b); }; const T = f => fs.readFileSync('tests/patch/' + f, 'utf8');
{ const i = s.indexOf('\nclass Truck {'); if (i < 0) throw new Error('craft: місце'); s = s.slice(0, i + 1) + T('craft.js') + T('craft2.js') + s.slice(i + 1); }
rep("buildRoad(w, { box, top, prop, label, crate });\n}", "buildRoad(w, { box, top, prop, label, crate }); buildSea(w, { box, top, prop, label, crate });\n}");
rep("if (z < QUAY) return WATER; for", "if (z < QUAY) return z > WAVE.near[0] ? WATER : WATER + waveY(x, z); for");
rep("    if (!T.two) { // нижче — в метрах від землі", "    if (T.sea || T.fly) this.craftShapes(); else if (!T.two) { // нижче — в метрах від землі");
rep("this.mot = T.two ? w.addJoint", "this.up = this.wt = this.dead_ = this.alt = 0; this.gnd = true; this.ay = null; this.mot = T.two && T.w.length ? w.addJoint");
rep("b.home = [[x, T.y + 0.005, z], T.two ?", "b.home = [[x, T.sea ? WATER + 0.12 : T.y + (T.fly ? 0.03 : 0.005), z], T.two && T.w.length ?");
rep("this.steer = this.th = this.wish = this.hb = this.wetT", "this.steer = this.th = this.wish = this.up = this.rpm = this.dead_ = this.hb = this.wetT");
rep("  drive(th, st, hb, bst) { ", "  drive(th, st, hb, bst, up = 0) { this.up = up; ");
rep("  jumpUp() { if (!this.T.two ||", "  jumpUp() { if (!this.T.two || !this.wh.length ||");
rep("    if (b.asleep && !on && this.lift <= 0) { this.v = this.skid = 0; this.quiet = 1; return; }", "    if (T.sea || T.fly) { this.craft(dt, on, dr); return; }\n    if (b.asleep && !on && this.lift <= 0) { this.v = this.skid = 0; this.quiet = 1; return; }");
rep("  let wet = 0, bu = 0; const y0 = waterAt(h.com[0], h.com[2]);", "  let wet = 0, bu = 0; const y0 = waterAt(h.com[0], h.com[2]); if (h.rd !== null && h.rd.v.T.sea && h.rd.v.Y[1] > 0.3 && h.b[CHEST].p[1] > y0 + 0.05) { h.wet = h.wetN = h.buoy = 0; return 0; } /* ноги в бризках не гальмують */");
rep("updateLevel(w, DT); this.truck", "updateLevel(w, DT); WAVE.t0 = WAVE.t; WAVE.t += DT; this.alt = me.rd !== null ? me.rd.v.alt : 0; this.truck");
rep("b.gdrag = Math.max(b.drag || 0, 2.5 * d);", "if (b.veh !== null && b.veh.T.sea) continue; b.gdrag = Math.max(b.drag || 0, 2.5 * d);");
rep("this.rd = this.brd = this.shut = null; this.elI = 0;", "this.rd = this.brd = this.shut = this.skd = null; this.elI = 0;");
rep("else if (this.shut !== null) this.shutArm(dt, used); this.armActs", "else if (this.shut !== null) this.shutArm(dt, used); else if (this.skd !== null) this.skidArms(dt, used); this.armActs");
rep("const s = this.state; if ((this.wetN || 0)", "const s = this.state; if (this.rd !== null) return false; if ((this.wetN || 0)");
// ---- потік: час хвиль
rep("for (const v of this.vehs) o = v.write(F, o);", "F[o++] = WAVE.t; F[o++] = this.me.rd !== null ? this.me.rd.v.alt : 0; for (const v of this.vehs) o = v.write(F, o);");
rep("for (const v of this.vehs) o = v.read(F, o, this.humans);", "WAVE.t0 = WAVE.t; WAVE.t = F[o++]; if (Math.abs(WAVE.t - WAVE.t0) > 0.5) WAVE.t0 = WAVE.t; this.alt = F[o++]; for (const v of this.vehs) o = v.read(F, o, this.humans);");
// ---- повернення на місце
rep("const away = hyp(p[0] - H[0], p[2] - H[2]) > 1.5 || v.fallen || v.Y[1] < 0.7; if (away && ((v.idle > (i < 3 ? 90 : 20) || p[1] < -0.6 && v.idle > 8)", "const sea = v.T.sea, away = hyp(p[0] - H[0], p[2] - H[2]) > (sea ? 4 : 1.5) || v.fallen || v.Y[1] < 0.7; if (away && ((v.idle > (sea || v.T.fly ? 60 : i < 3 ? 90 : 20) || !sea && p[1] < -0.6 && v.idle > 8)");
rep("|| p[1] < -0.6 && v.idle > 45)) {", "|| !sea && p[1] < -0.6 && v.idle > 45)) {"); rep("      if (i < 3) continue; const q = i - 3 < want", "      if (i < 3 || i > 5) continue; const q = i - 3 < want");
fs.writeFileSync('index.html', s); console.log('ok craft');
