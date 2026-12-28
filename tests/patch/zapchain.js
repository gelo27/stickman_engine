// ---- струм іде далі: хто торкнувся того, кого б'є тейзер, — того б'є теж, а від нього наступного. Один постріл дістає кожного раз
// gap — проміжок, який струм ще перескакує, м; keep — яка частка тривалості лишається наступному, min — найкоротший розряд; me — гравцеві: він недовго без керування; each — раз на стільки тіків перевіряє дотики; far — далі центри мас торкатись не можуть
const ZCH = { gap: 0.035, keep: 0.86, min: 1.1, me: 0.6, each: 6, far: 2.1 }; let ZID = 0;
const segGap = (p, a, b) => { const x = b[0] - a[0], y = b[1] - a[1], z = b[2] - a[2], t = clamp(((p[0] - a[0]) * x + (p[1] - a[1]) * y + (p[2] - a[2]) * z) / Math.max(1e-6, x * x + y * y + z * z), 0, 1); return hyp(p[0] - a[0] - x * t, p[1] - a[1] - y * t, p[2] - a[2] - z * t); };
Object.assign(Human.prototype, {
  touching(o, gap) { // чи торкаються тіла двох людей; місце дотику або null
    for (let i = 0; i < NB; i++) { const s = this.b[i].shapes[0], a = s.a, b = s.type === CAP ? s.b : a; for (let k = 0; k < 3; k++) { const p = V(lerp(a[0], b[0], k / 2), lerp(a[1], b[1], k / 2), lerp(a[2], b[2], k / 2)); for (let j = 0; j < NB; j++) { const q = o.b[j].shapes[0]; if (segGap(p, q.a, q.type === CAP ? q.b : q.a) < s.r + q.r + gap) return p.slice(); } } } return null;
  },
});
Object.assign(Sim.prototype, {
  current() { // струм по ланцюжку
    let any = false; const H = this.humans; for (const h of H) if (!h.off && h.nm.zap) { any = true; break; } if (!any) return;
    for (const h of H) { const z = h.nm.zap; if (!z || h.off || z.t < 0.05 || z.t > z.time - 0.05) continue; z.id ||= ++ZID; h.zid = z.id; if (h.kin) h.shapesNow();
      for (const o of H) { if (o === h || o.off || o.zid === z.id || o.nm.zap || Math.abs(o.com[0] - h.com[0]) > ZCH.far || Math.abs(o.com[2] - h.com[2]) > ZCH.far) continue; if (o.kin) o.shapesNow(); const p = h.touching(o, ZCH.gap); if (!p) continue;
        this.free(o); if (o.nap) o.rouse(); o.zid = z.id; const T = o.player ? ZCH.me : Math.max(ZCH.min, z.time * ZCH.keep), d = norm(sub(o.com, h.com)); o.nm.send('electrocute', { time: T, id: z.id }); if (!o.nm.zap) continue; o.nm.zap.t = 0; const J = o.player ? 10 : 16; o.b[CHEST].impulse(V(d[0] * J, 8, d[2] * J)); if (o.npc && !o.nm.dead) o.npc.scare(h.com, 4); this.emit('zapjump', Array.from(p), o.id); } }
  },
});
