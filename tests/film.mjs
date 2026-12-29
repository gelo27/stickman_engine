// THREE=<папка npm-пакета three> node tests/film.mjs [папка для знімків] — кінокамера: вмикається лише для рідкісних пригод гравця, а бійки, постріли, вибухи поруч, перехожі й дрібні удари її не чіпають
import { createRequire } from 'node:module'; import fs from 'node:fs'; import path from 'node:path';
const { chromium } = createRequire('/')('playwright'), TH = process.env.THREE, dir = process.argv[2], only = process.env.K || ''; let bad = 0;
const b = await chromium.launch({ args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader'] }), p = await b.newPage({ viewport: { width: 1280, height: 720 } }); p.on('pageerror', e => { bad++; console.log('ПОМИЛКА', e.message, (e.stack || '').split('\n')[1]); }); p.on('console', m => m.type() === 'error' && !/ERR_FAILED/.test(m.text()) && console.log('консоль:', m.text().slice(0, 200)));
await p.route('**/*', r => { const u = r.request().url(); if (u.startsWith('http://x/')) return r.fulfill({ contentType: 'text/html; charset=utf-8', body: fs.readFileSync(process.env.F || 'index.html') }); if (u.includes('three@')) return r.fulfill({ contentType: 'text/javascript', body: fs.readFileSync(path.join(TH, u.split(/three@[\d.]+\//)[1])) }); return r.abort(); });
await p.goto('http://x/#test'); await p.waitForFunction(() => window.game && window.game.frame, null, { timeout: 170000, polling: 300 });
await p.evaluate(() => { // кадри без малювання: малюємо лише ті, що знімаємо
  window.go = (n, each) => { const R = game.renderer, rr = R.render; window.RR = () => rr.call(R, game.scene, game.cam); R.render = () => { }; for (let i = 0; i < n; i++) { game.frame((window.T_ = (window.T_ || performance.now()) + 33.3), 0.0333); if (each && each(i) === false) break; } R.render = rr; };
  window.clean = (n = 1) => { const s = game.sim, me = game.me; s.stopTest(); s.traf = 0; s.crowd(n); if (me.rd) me.unride(); for (const v of s.vehs) { if (v.rider && v.rider !== me) v.rider.unride(); v.reset(); } me.nm.send('setCharacterHealth', { health: 1 }); me.want = [0, 0]; game.film.cancel(); game.film.lastT = -99; game.press(false); game.setArm(0); game.key.KeyW = false; window.HOLD = 0; };
});
// S — підготовка, U — щокадру, sec — скільки триває, want — які показ очікуємо ('' — жодного)
const CASES = {
  'бійка: гравець б\'є й отримує': ['', 12, `clean(4); game.setTool('play'); game.me.teleport(-44,0,-8,0); go(5); for (const c of s.npcs) c.h.teleport(-44+Math.random()*2,0,-6.8+Math.random(),3);`, `if(i%14===0){game.press(true)} if(i%14===3){game.press(false)} `],
  'перехожий гине поруч': ['', 6, `clean(5); me.teleport(-44,0,-8,0); go(5); window.H=s.npcs[0].h; s.free(H); H.teleport(-44,0,-5,0); go(5); H.nm.send('setCharacterHealth',{health:0});`, ``],
  'вибух поруч із перехожим': ['', 5, `clean(5); me.teleport(-44,0,-8,0); go(5); window.H=s.npcs[0].h; s.free(H); H.teleport(-44,0,1,0); go(5); s.blast([-44,0.3,1.5],1);`, ``],
  'гравець збиває перехожого авто': ['', 5, `clean(3); const v=VE('sport'); v.put(-34,-12,0); me.teleport(-37,0,-12,0); me.mount(v,1); go(40); v.put_=0; window.H=s.npcs[0].h; s.free(H); H.teleport(-34,0,-2,0); drive(v,11);`, ``],
  'дрібний удар авто об стіну': ['', 4, `clean(1); race('suv',-65,0,-1.5708,6);`, ``],
  'пробіжка й стрибки': ['', 12, `clean(1); me.teleport(-44,0,-8,0);`, `me.want=[Math.sin(i/40)*4.5,Math.cos(i/40)*4.5]; if(i%30===0) game.send('jump');`],
  'спотикання й падіння з 2 м': ['', 5, `clean(1); me.teleport(-44,2,-8,0); me.knock();`, ``],
  'самокат падає на 5 м/с': ['', 5, `clean(1); const v=VE('scooter'); v.put(-34,-12,0); me.teleport(-36,0,-12,0); me.mount(v,1); go(60); drive(v,5); go(3); if (me.rd) me.bail(1); else window.NORIDE=1;`, ``],
  'сам вистрибнув зі скутера на ходу': ['', 4, `clean(1); window.HOLD=1; race('scooter',-29,0,-1.5708,10); me.bail(1);`, ``],
  'стріляє — кіно не заважає': ['', 4, `clean(1); me.teleport(-44,0,-8,0); go(4); game.setArm(3); game.press(true); go(4); me.teleport(-44,9,-8,0); me.knock();`, `if(i===20) me.teleport(-44,0.5,-8,0)`],
  'гравця збиває швидке авто': ['hit', 4, `clean(1); me.teleport(-34,0,4,1.57); go(8); const v=VE('pickup'); v.put(-34,-10,0,17);`, ``],
  'важка аварія': ['crash', 4, `clean(1); window.HOLD=1; race('sport',-29,0,-1.5708,16);`, ``],
  'довгий стрибок на авто': ['jump', 4, `clean(1); window.HOLD=1; race('sport',-52,-14,0,9);`, ``],
  'падіння з 9 м': ['fall', 4, `clean(1); me.teleport(-44,9,-8,0); me.knock();`, ``],
  'виліт зі скутера на швидкості': ['eject', 4, `clean(1); window.HOLD=1; race('scooter',-29,0,-1.5708,12);`, ``],
  'загибель гравця': ['death', 4, `clean(1); me.teleport(-44,0,-8,0); go(8); me.nm.send('setCharacterHealth',{health:0});`, ``],
};
await p.evaluate(() => { window.VE = k => game.sim.vehs.find(v => v.kind === k); window.drive = (v, sp) => { const a = v.yaw; v.b.wake(); v.b.v[0] = Math.sin(a) * sp; v.b.v[2] = Math.cos(a) * sp; for (const q of v.wh) q.v = sp; for (let i = 0; i < 3; i++) v.pv[i] = v.b.v[i]; if (v.rider) for (const q of v.rider.b) { q.v[0] = v.b.v[0]; q.v[1] = v.b.v[1]; q.v[2] = v.b.v[2]; } };
  window.race = (k, x, z, yaw, sp, max = 200) => { const v = VE(k), me = game.me; v.put(x, z, yaw); me.teleport(x + Math.cos(yaw) * v.T.out, 0, z - Math.sin(yaw) * v.T.out, yaw); go(10); me.mount(v, 1); game.view(yaw, 0.2, 5); go(40); game.key.KeyW = true; go(max, () => v.v < sp && !!me.rd); window.V0 = v.v; if (!window.HOLD) game.key.KeyW = false; return v; }; });
for (const [name, [want, sec, S, U]] of Object.entries(CASES)) {
  if (!name.includes(only)) continue; const n0 = bad;
  const r = await p.evaluate(([S, U, sec, SN]) => { const s = game.sim, me = game.me, f = game.film; new Function('s', 'me', 'f', S)(s, me, f); const u = new Function('i', 's', 'me', U || ''), n0 = f.shots, K = []; let on = 0, vm = 0, dead = 0, was = 0, tsm = 1, lost = 0, first = -1; window.PICS = []; window.SNAP = SN; window.DBG = 1;
    go(Math.round(sec * 30), i => { u(i, s, me); const c = document.body.classList.contains('cine'); if (f.cur && window.DBG && !K.length) K.push('hp ' + me.nm.health.toFixed(2) + ' ' + (me.cause || '') + ' rd ' + !!me.rd + ' ' + me.state); if (f.cur && K[K.length - 1] !== f.cur.k) K.push(f.cur.k); { const v = me.vel, l = Math.hypot(v[0], v[1], v[2]); if (me.rd) was = 1; else if (was) { was = 0; vm = l; } if (me.nm.health <= 0) dead = 1; } if (c) { on++; if (first < 0) first = i; tsm = Math.min(tsm, f.ts); if (f.cur) { const p = f.cur.subj[0].b.p, q = f.pos; const d = Math.hypot(p[0] - q[0], p[1] - q[1], p[2] - q[2]), h = s.w.ray(q.slice(), [(p[0] - q[0]) / d, (p[1] - q[1]) / d, (p[2] - q[2]) / d], d - 0.3, { staticOnly: true }); if (h) lost++; } }
      if (window.SNAP && c && [6, 20, 36].includes(i - first)) { window.RR(); window.PICS.push(game.renderer.domElement.toDataURL('image/jpeg', 0.85)); } }); return { K, shots: f.shots - n0, on: +(on / 30).toFixed(1), ts: +tsm.toFixed(2), lost, ts1: f.ts, v0: +(window.V0 || 0).toFixed(1), dead, vm: +vm.toFixed(1), hp: +me.nm.health.toFixed(2) }; }, [S, U, sec, !!dir]);
  const okk = want ? r.K.includes(want) && r.shots === 1 && r.on > 0.6 && r.ts < 0.45 : r.shots === 0 && r.on === 0; if (!okk) bad++; console.log(okk ? 'ok ' : 'НІ ', name, '| чекали:', want || '—', '|', JSON.stringify(r));
  if (dir) { const L = await p.evaluate(() => window.PICS); L.forEach((x, i) => fs.writeFileSync(path.join(dir, `film-${want || 'none'}-${i}.jpg`), Buffer.from(x.split(',')[1], 'base64'))); }
}
console.log(bad ? 'ПРОВАЛИ: ' + bad : 'усе гаразд'); await b.close(); process.exit(bad ? 1 : 0);
