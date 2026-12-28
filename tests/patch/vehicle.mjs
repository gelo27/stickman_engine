// Транспорт: автомобіль, велосипед, самокат — див. vehicle*.js
import fs from 'node:fs';
let s = fs.readFileSync('index.html', 'utf8'); const rep = (a, b) => { const n = s.split(a).length - 1; if (n !== 1) throw new Error('vehicle: ' + n + ' збігів: ' + a.slice(0, 90)); s = s.replace(a, () => b); }; const T = f => fs.readFileSync('tests/patch/' + f, 'utf8');
rep("this.ammo = 0;", "this.ammo = 0; this.veh = null;");
{ const i = s.indexOf('\nclass Truck {'); if (i < 0) throw new Error('vehicle: місце'); s = s.slice(0, i + 1) + T('vehicle.js') + T('vehicle2.js') + s.slice(i + 1); }
rep("  buildYard(w, { box, top, prop, label, crate });\n}", "  buildYard(w, { box, top, prop, label, crate }); buildRoad(w, { box, top, prop, label, crate });\n}");
rep("this.truck = new Truck(w); this.level =", "this.truck = new Truck(w); this.vehs = garage(w); this.level =");
rep("this.truck.update(DT);\n", "this.truck.update(DT); for (let i = 0; i < this.vehs.length; i++) this.vehs[i].tick(DT);\n");
fs.writeFileSync('index.html', s); console.log('ok vehicle');
