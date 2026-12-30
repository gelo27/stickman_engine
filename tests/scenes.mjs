export default ({ push, shot }) => ({
  knees: { need: 'MOTION_BEHAVIORS', T: 12, f(h, t, w, r, M, i) { if (i === 0) h.nm.send('shotFallToKnees'); if (h.state === 'kneel') { r.kt = (r.kt || 0) + 1 / 120; r.kon = h.nm.K.on; } }, report: R => 'на колінах, с: ' + R.map(r => (r.kon || 0).toFixed(1)).join(' ') },
  gutBig: { T: 14, f: shot(1, 130, 3, 40) },
  zap: { need: 'MOTION_BEHAVIORS', T: 10, f(h, t, w, r, M, i) { if (i === 0) h.nm.send('electrocute'); } },
  fire: { need: 'MOTION_BEHAVIORS', T: 16, f(h, t, w, r, M, i) { if (i === 0) h.nm.send('onFire'); } },
  drunk: { need: 'MOTION_BEHAVIORS', T: 14, f(h, t, w, r, M, i) { if (i === 0) h.nm.send('leanRandom'); const a = Math.atan2(-h.com[0], -h.com[2]); if (t > 0) h.want = [Math.sin(t * .5) * 1.7, Math.cos(t * .5) * 1.7]; } },
  boom: { need: 'MOTION_BEHAVIORS', T: 14, f(h, t, w, r, M, i) { if (i === 0) M.explode(w, [h.com[0] + 1.6, .2, h.com[2] + .5]); } },
  dead: { need: 'MOTION_BEHAVIORS', T: 9, f(h, t, w, r, M, i) { M.TUNE.mortal = 1; if (i === 0) h.nm.die('груди'); if (t > 8.9) M.TUNE.mortal = 0; } },
});
