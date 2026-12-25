// Керування новими ударами й носінням: клавіші, кнопки телефона, випробування
import fs from 'node:fs';
let s = fs.readFileSync('index.html', 'utf8'); const rep = (a, b) => { const n = s.split(a).length - 1; if (n !== 1) throw new Error('keys: ' + n + ' збігів: ' + a.slice(0, 90)); s = s.replace(a, () => b); };
rep(`<button id="b-punch">Удар</button>`, `<button id="b-punch">Удар</button><button id="b-kick">Нога</button><button id="b-slap">Ляпас</button>`);
rep("#touch{right:14px;bottom:76px;display:none;grid-template-columns:repeat(2,78px);gap:10px}#touch button{height:64px;padding:0;border-radius:32px;", "#touch{right:12px;bottom:74px;display:none;grid-template-columns:repeat(3,70px);gap:8px}#b-run{grid-column:3}#touch button{height:58px;padding:0;border-radius:29px;"); rep("touch-action:none;font-weight:700;font-size:15px}", "touch-action:none;font-weight:700;font-size:14px}");
rep("hold('b-punch', () => send('punch'));", "hold('b-punch', () => send('punch')); hold('b-kick', () => send('strike', 'kick')); hold('b-slap', () => send('strike', 'slap'));");
rep("KeyC: () => send('punch'),", "KeyC: () => send('punch'), KeyZ: () => send('strike', 'kick'), KeyH: () => send('strike', 'slap'), KeyN: () => send('ko'),");
rep("<dt>F</dt><dd>штовхнути або кинути ящик</dd><dt>C</dt><dd>ударити</dd>", "<dt>F</dt><dd>штовхнути; кинути ящик або людину</dd><dt>C</dt><dd>хук у голову</dd><dt>Z</dt><dd>ударити ногою, ззаду — копняк</dd><dt>H</dt><dd>ляпас</dd><dt>N</dt><dd>вимкнути найближчого</dd>");
rep("<dd>утримуй: взяти ящик, людину, борт пікапа, перекладину</dd>", "<dd>утримуй: взяти ящик, борт пікапа, перекладину; непритомного — на руки</dd>");
rep(`<button id="push">Штовхнути мене</button>`, `<button id="koB" title="Найближча людина непритомніє: підійди й тримай, щоб узяти на руки">Вимкнути найближчого</button><button id="push">Штовхнути мене</button>`);
rep("on('push', pushMe);", "on('push', pushMe); on('koB', () => send('ko'));");
// «Взяти»: короткий натиск — сам підходить, піднімає й несе без утримання; ще раз натиснув — кладе
rep("grab: !!key.KeyE || tb.grab };", "grab: !!key.KeyE, tap: tb.grab };");
rep("me.grab = I.grab;", "{ const c = !!me.lug || (!!me.carry && me.liftY > 0.6), d = !!I.tap; if (d && !this.wasTap && this.latch) { this.latch = false; this.untap = true; } else if (!d && this.wasTap && !this.untap && (c || me.pick || me.lugP || me.lug || (me.hold[0] && me.hold[1] && lifts(me.hold[0].A)))) { this.latch = true; this.latT = 2.6; } if (!d) this.untap = false; if (c) this.latT = 0; else if (this.latch && (this.latT = (this.latT || 0) - DT) <= 0) this.latch = false; this.wasTap = d; me.grab = I.grab || this.latch || (d && !this.untap); }");
rep("this.in = { x: 0, z: 0, grab: false }; this.view = null; this.budget", "this.in = { x: 0, z: 0, grab: false, tap: false }; this.latch = this.untap = this.wasTap = false; this.view = null; this.budget");
rep("if (I.grab && k % 8 === 0) this.reach(true);", "if (me.grab && k % 8 === 0) this.reach(true);");
// гравець б'є з прицілом і розмахом
rep("on_punch() { this.reach(); this.me.punch(); }", "on_punch() { this.reach(); this.me.strike('hook'); }");
rep("const me = this.me, h = (this.reach(), me.mark(2.5)); if (h) h.blackout(20);", "const me = this.me; this.reach(); let h = me.mark(2.5), bd = 12; if (!h) for (const o of this.humans) { const d = hyp(o.com[0] - me.com[0], o.com[2] - me.com[2]); if (o !== me && !o.off && !(o.ko > 0) && d < bd) { bd = d; h = o; } } if (h) { this.free(h); h.blackout(25); }");
// натовп меншає (легкий режим, кнопка «Людей»): того, кого несуть, не забирати, і рук не розтискати, якщо в них не прибрана людина
rep("const off = i >= n; if (!!h.off === off) return;", "const off = i >= n && !(this.me.lug && this.me.lug.h === h); if (!!h.off === off) return;");
rep("if (!h.off) { h.release(); h.foe = h.saving = null; }", "if (!h.off) { for (let k = 0; k < 2; k++) { const j = h.hold[k], o = j && (j.a.human === h ? j.b.human : j.a.human); if (o && o.off) h.drop(k); } if (h.lug && h.lug.h.off) h.unlug(); h.foe = h.saving = null; }");
// випробування
const D = (o, dx, dz) => `h.want = [clamp((${dx}) * 2, -0.8, 0.8), clamp((${dz}) * 2, -0.8, 0.8)]`; void D;
rep("  // --- хитка опора\n", `  // --- удари з прицілом і носіння людини
  ...[['hook', 'Хук у голову', 0], ['slap', 'Ляпас', 0], ['kick', 'Удар ногою', 0], ['butt', 'Копняк ззаду', 1]].map(([id, t, bk]) => ({ id: 'hit_' + id, g: 'Бійка', t, at: [30, 0, -7, 0], with: [[30.3, 0, -5.4, bk ? 0.1 : Math.PI]], T: 9, f(h, t, i, c) { h.want = Z2(); if (i === 120 || (!bk && (i === 360 || i === 600))) h.strike(id === 'butt' ? 'kick' : id); } })),
  { id: 'koCarry', g: 'Бійка', t: 'Вимкнути й понести', at: [30, 0, -8, 0], with: [[30.2, 0, -6.6, 0]], T: 15, f(h, t, i, c) { h.want = Z2(); if (i === 100) h.strike('hook'); h.grab = t > 3 && t < 11.5; if (h.lug && h.lug.y > 1 && t > 7 && t < 9.6) h.want = [1.2, 0.5]; if (h.lug && t > 10 && t < 10.2) h.shove(); }, end(h) { h.grab = false; } },
  // --- хитка опора
`);
fs.writeFileSync('index.html', s);
