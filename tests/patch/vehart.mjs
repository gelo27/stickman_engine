// Транспорт на екрані: моделі, стан у потоці, камера, HUD, звук — див. vehart.js
import fs from 'node:fs';
let s = fs.readFileSync('index.html', 'utf8'); const rep = (a, b, m = 1) => { const n = s.split(a).length - 1; if (n !== m) throw new Error('vehart: ' + n + ' збігів: ' + a.slice(0, 90)); s = s.split(a).join(b); };
{ const i = s.indexOf('\nfunction truckMesh(scene) {'); if (i < 0) throw new Error('vehart: місце'); s = s.slice(0, i + 1) + fs.readFileSync('tests/patch/vehart.js', 'utf8') + s.slice(i + 1); }
rep("tm = truckMesh(scene);", "tm = truckMesh(scene), va = vehArt(scene, sim.vehs, phone);");
rep("    { lerpBody(truck.b, a, tm.G.position, tm.G.quaternion);", "    va.draw(a);\n    { lerpBody(truck.b, a, tm.G.position, tm.G.quaternion);");
// ---- потік: те, чого не видно з самого тіла
rep("o = this.arrowsWrite(F, o); }\n", "o = this.arrowsWrite(F, o); } for (const v of this.vehs) o = v.write(F, o);\n");
rep("o = this.arrowsRead(F, o); }\n", "o = this.arrowsRead(F, o); } for (const v of this.vehs) o = v.read(F, o, this.humans);\n");
rep("return 56 + 10 * ARW.max", "return 58 + 24 * GARAGE.length + 10 * ARW.max");
fs.writeFileSync('index.html', s); console.log('ok vehart');
