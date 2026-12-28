// Зброя лишається в руках: див. keepgun.js
import fs from 'node:fs';
let s = fs.readFileSync('index.html', 'utf8'); const rep = (a, b) => { const n = s.split(a).length - 1; if (n !== 1) throw new Error('keepgun: ' + n + ' збігів: ' + a.slice(0, 90)); s = s.replace(a, () => b); };
rep("const COW_ = { k: 'cower', at: null }", fs.readFileSync('tests/patch/keepgun.js', 'utf8') + "const COW_ = { k: 'cower', at: null }");
// лежить, падає, встає: зброя в руках, поки він притомний
{ const a = s.indexOf("if (m === 'duel') { h.aim = null; if (h.nm.dead || h.ko > 0 || h.lame"), b = s.indexOf("else if (m === 'pick') this.set('');", a); if (a < 0 || b < 0) throw new Error('keepgun: лежачий'); s = s.slice(0, a) + "if (m === 'duel') { if (h.nm.dead || h.ko > 0) { h.aim = null; if (h.gun && sim) sim.dropGun(h); this.set(''); } else if (!h.held || !this.beamed(dt)) this.lowDuel(dt); } else if (h.held && this.beamed(dt)) ; else if (h.dread !== null && this.ammo > 0 && this.lowDraw(h.dread)) ; " + s.slice(b); }
rep("if (h.nm.fire || h.nm.zap || h.held) { if (this.dl && h.gun && sim) { sim.dropGun(h); this.set(''); } return; } if (this.dl) this.dl.fell = undefined;", "if (h.nm.fire || h.nm.zap || h.held) { if (this.dl) h.aim = null; return; }");
// стоячи: рана, порожній магазин, біль — не привід кидати
rep("if (h.gun && this.swapGun(D)) return; if (h.gun) sim.dropGun(h); this.set(''); return this.scare(f.com, 6); }", "if (h.gun && this.swapGun(D)) return; this.set(''); return this.scare(f.com, 6); }");
rep("if (h.armOff[o] > 0.3 || this.T.nerve < 0.6 || (this.luckS ??= Math.random()) > HURT.swap) return false;", "if (h.armOff[o] > 0.4) return false;");
rep(" && this.T.nerve > 0.6 ? 0 : -1; }, // якою рукою ще може стріляти", " ? 0 : -1; }, // якою рукою ще може стріляти");
{ const a = s.indexOf("if (this.ammo <= 0 && !(h.aim && h.aim.shots > 0) && D.cd < 0.1) { sim.dropGun(h);"), b = s.indexOf("\n", a); if (a < 0) throw new Error('keepgun: набої'); s = s.slice(0, a) + "const dry = D.ph !== 'draw' && this.rearm(D, dt); // порожньо — міняє магазин, не спиняючись" + s.slice(b); }
rep("if (h.nm.health < 0.3 || (h.pain > 1.1 && this.T.nerve < 0.8)) { this.set(''); return this.scare(f.com, 7); } const o = [c[0], h.gy + 1.42, c[2]]", "D.weak = h.nm.health < 0.3 || h.pain > 1.1; const o = [c[0], h.gy + 1.42, c[2]]"); // кепсько — відступає, але відстрілюється
rep("const rd = l < PACK.near ? -1.5 :", "const rd = D.weak && l < PACK.far + 2 ? -1.9 : l < PACK.near ? -1.5 :");
rep("D.cd -= dt; if (!out) { h.aim = null; return; }", "D.cd -= dt; if (!out || dry) { h.aim = null; return; }");
rep("&& h.gunU > 0.85 && A.shots <= 0 && this.ammo > 0) {", "&& h.gunU > 0.85 && A.shots <= 0 && this.ammo > 0 && !dry) {");
rep("if (h_low(this.h)) this.set(''); else { if (this.dl", "if (h_low(this.h) && !this.dl) this.set(''); else { if (this.dl");
rep("h.state !== 'stand' || (h.agent && h.agent !== this.br) || h.held || h.lame || this.gunHand() < 0) return false; const low = h.nm.health < 0.3;", "(h.state !== 'stand' && this.mode !== 'duel') || (h.agent && h.agent !== this.br) || h.held || h.lame && !this.dl && !(this.ammo > 0) || this.gunHand() < 0) return false; const low = h.nm.health < 0.3 && !this.dl && !(this.ammo > 0);");
// випала — у ній ще є набої, хоч би чим закінчився бій
rep("k = n ? n.ammo : ARMS[1].mag, F = h.b[FARM + 2 * h.gh]", "k = n ? Math.max(3, n.ammo) : ARMS[1].mag, F = h.b[FARM + 2 * h.gh]");
// відповзає зі зброєю: горілиць, рука зі стволом вільна
rep("back: cf[1] > -0.25,", "back: cf[1] > -0.25 || !!this.gun,");
rep("if (this.armOff[i] > 0.4) continue; const s = i ? -1 : 1, sh = add(C.p, qrot(C.q, V(s * SHO_X, SHO_Y - 1.33, 0))).slice(), shield = S.back && i === S.arm &&", "if (this.armOff[i] > 0.4 || this.gun && i === this.gh && this.aim && this.aim.at) continue; const s = i ? -1 : 1, sh = add(C.p, qrot(C.q, V(s * SHO_X, SHO_Y - 1.33, 0))).slice(), shield = S.back && !this.gun && i === S.arm &&");
rep("(d < SCOOT.shield ? 'відповзає, затуляючись' : 'відповзає')", "(this.gun && this.aim ? 'відповзає, відстрілюється' : d < SCOOT.shield ? 'відповзає, затуляючись' : 'відповзає')");
rep("hm.held = true; hm.calm = Math.min(hm.calm, 0.3);", "hm.held = true; hm.calm = Math.min(hm.calm, hm.npc && hm.npc.dl ? KEEP.calm : 0.3);"); // озброєний у промені опановує себе й цілиться
fs.writeFileSync('index.html', s); console.log('ok keepgun');
