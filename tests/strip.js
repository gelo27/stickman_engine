// у консолі сторінки: strip({v:1.9}) — розкадровка збоку/спереду на канвасі поверх сторінки
window.strip = (rows, o = {}) => {
  const G = game, W = o.w || 118, HH = o.h || 200, N = o.n || 12; let c = document.getElementById('strip'); if (!c) { c = document.createElement('canvas'); c.id = 'strip'; c.style.cssText = 'position:fixed;left:0;top:0;z-index:99;background:#fff'; document.body.append(c); }
  c.width = W * N; c.height = HH * rows.length; c.style.width = c.width + 'px'; const x = c.getContext('2d'), src = G.renderer.domElement, dl = document.querySelectorAll('.hud'); const run = (n, set) => { for (let i = 0; i < n; i++) { set && set(i / 60); G.frame(performance.now(), 1 / 60); } };
  rows.forEach((r, ri) => {
    for (const k in G.key) G.key[k] = 0; G.humans.forEach((h, i) => { if (i) h.teleport(-35 - i * 2, 0, 0, 0); }); if (r.at) G.me.teleport(...r.at); else G.me.teleport(20, 0, -9, 0); r.init && r.init(G); let T = 0; const want = r.want || (() => [0, r.v || 0]), step = G.me.update; G.me.update = function (dt) { T += dt; const q = want(T, this); if (q) this.want = q; return step.call(this, dt); };
    run(Math.round((r.warm ?? 1.5) * 60)); for (let i = 0; i < N; i++) { run(r.dt || 3); const m = G.me, cam = G.cam, a = r.view ?? 1.57, d = r.d || 3.1, s = cam.aspect, cx = m.com[0], cz = m.com[2], cy = (r.fixY ?? m.gy) + (r.cy ?? 0.88), ya = r.abs ? 0 : m.yaw; cam.position.set(cx + Math.sin(ya + a) * d, cy + (r.up || 0.1), cz + Math.cos(ya + a) * d); cam.lookAt(cx, cy, cz); cam.updateMatrixWorld(); G.renderer.render(G.scene, cam);
      const sh = src.height * (r.zoom || 0.62), sw = sh * W / HH; x.drawImage(src, (src.width - sw) / 2, (src.height - sh) / 2, sw, sh, i * W, ri * HH, W, HH); x.fillStyle = '#000'; x.font = '10px sans-serif'; x.fillText((i ? '' : (r.t || '') + ' ') + m.state, i * W + 3, ri * HH + 11); }
    delete G.me.update; });
  G.renderer.render(G.scene, G.cam); return 'ok'; };
