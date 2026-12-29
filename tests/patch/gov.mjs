// Рівні кадри: журнал просадок із причиною, рідші оновлення екранних елементів, межа одночасних звуків, 60 к/с на швидших екранах телефонів, раніша реакція роздільності
import fs from 'node:fs';
let s = fs.readFileSync('index.html', 'utf8'); const rep = (a, b) => { const n = s.split(a).length - 1; if (n !== 1) throw new Error('gov: ' + n + ' збігів: ' + a.slice(0, 90)); s = s.replace(a, () => b); };
// небо малюється останнім і лише там, де його справді видно
rep("sky.renderOrder = -10;", "sky.renderOrder = 5;");
// журнал: кожен пропущений кадр і кожна зупинка руху з причиною
rep("  const JL = [], jolts =", `  const HL = [], hs = { js: 0, rd: 0, rz: false, T: 16.7, G: [], gp: 0, al: 0 }, note = (why, ms) => { HL.push([last, why, ms]); if (HL.length > 200) HL.shift(); if (why !== 'фізика') hs.al++; if (why === 'відеочип') hs.gp++; };
  const hitch = gap => { // чому попередній кадр затримався: свій код, зміна роздільності, інша робота браузера чи відеочип
    if (gap < 2) return; const G = hs.G; G.push(gap); if (G.length > 50) { G.sort((a, b) => a - b); hs.T = clamp(G[25], 4, 17.5); G.length = 0; } const T = hs.T; if (gap < T * 1.6 || gap > 600 || frames < 90) return; note(hs.rz ? 'зміна роздільності' : hs.js > T * 0.65 ? hs.rd > hs.js / 2 ? 'малювання' : 'код кадру' : performance.now() - last > T * 0.6 ? 'браузер' : 'відеочип', gap);
  }, journal = () => { while (HL.length && HL[0][0] < last - 30000) HL.shift(); if (!HL.length) return 'просадок за 30 с немає'; const g = {}; let m = 0; for (const [, w, ms] of HL) { g[w] = (g[w] || 0) + 1; m = Math.max(m, ms); } return 'просадок за 30 с: ' + HL.length + ' (' + Object.entries(g).sort((a, b) => b[1] - a[1]).map(([w, n]) => w + ' ' + n).join(', ') + '; найдовша ' + m.toFixed(0) + ' мс)'; };
  const JL = [], jolts =`);
rep("if (t - o < st * 0.25) froze++;", "if (t - o < st * 0.25) { froze++; if (frames > 90) note('фізика', wms); }");
rep("    const dt = force || Math.min(0.05, (now - last) / 1000); last = now;", "    const js0 = performance.now(), gap = now - last, dt = force || Math.min(0.05, gap / 1000); last = now; if (!force) hitch(gap); hs.rz = resQ;");
rep("render(); pf.draw += performance.now() - rd0; frames++;", "render(); hs.rd = performance.now() - rd0; pf.draw += hs.rd; hs.js = performance.now() - js0; frames++;");
rep("' к/с · світ '", "' к/с · ' + journal() + ' · світ '");
rep("' · підкроків ' + world.subN", "(info && info.over ? ' · ощадно' : '') + ' · підкроків ' + world.subN");
// екранні елементи: положення лічильника — лише коли змінився екран, смуга самовладання — 10 разів на секунду
rep("if (!$('perf').hidden) perfAt(), $('perf').textContent =", "if (!$('perf').hidden) $('perf').textContent =");
rep("addEventListener('resize', () => { size();", "addEventListener('resize', () => { size(); perfAt();");
rep("{ const q = Math.round(me.calm * 100); if (q !== calmQ) {", "if (frames % 6 === 0) { const q = Math.round(me.calm * 100); if (q !== calmQ) {");
// звуки: у купі-малій за мить народжуються десятки ударів — чути лише перші
rep("  const noise = (f, q, t, v, type = 'bandpass') => { if (!ac || mute || v < 0.004) return;", "  let vT = 0, vN = 0, vL = 0; const voice = v => { const t = ac.currentTime * 1000; if (t - vT > 80 || t < vT) { vT = t; vN = vL = 0; } return v > 0.35 ? ++vL <= 10 : ++vN <= 6; }; /* гучні й тихі окремо: кроки натовпу не глушать пострілу */\n  const noise = (f, q, t, v, type = 'bandpass') => { if (!ac || mute || v < 0.004 || !voice(v)) return;");
rep("const thud = (v, f = 85) => { if (!ac || mute || v < 0.01) return;", "const thud = (v, f = 85) => { if (!ac || mute || v < 0.01 || !voice(v)) return;");
// роздільність знижується вже за 5% пропущених кадрів (два вікна поспіль), а не за 12%
rep("if (f > 18.8 && busy < 13", "pf.bad = f > 17.6 ? (pf.bad || 0) + 1 : 0; const chip = hs.gp * 2 >= hs.al; hs.gp = hs.al = 0; if ((f > 18.8 || pf.bad > 1) && chip && busy < 13"); // і лише коли гальмує саме відеочип: інакше зміна роздільності — зайвий ривок
// телефон із екраном 120 Гц: рівні 60 к/с замість стрибків 70–110 і зайвого нагріву
rep("renderer.setAnimationLoop(t => frame(t));", "{ const D = []; let was = 0, skip = 1, c = 0; renderer.setAnimationLoop(t => { if (phone) { D.push(t - was); was = t; if (D.length > 60) { D.sort((a, b) => a - b); const k = D[30] > 2 && D[30] < 9.5 ? Math.round(16.67 / D[30]) : 1; if (k !== skip) { skip = k; hs.G.length = HL.length = 0; hs.T = 16.7; } D.length = 0; } if (skip > 1 && ++c % skip) return; } frame(t); }); }");
fs.writeFileSync('index.html', s); console.log('ok', s.length);
