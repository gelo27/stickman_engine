# python3 tests/pose.py пози.json id t0 t1 кадрів out.png — стрічка скелетів: збоку (вгорі) і спереду (внизу); ліве червоне, праве синє
import json, sys, math
from PIL import Image, ImageDraw
D = json.load(open(sys.argv[1]))[sys.argv[2]]; t0, t1, n, out = float(sys.argv[3]), float(sys.argv[4]), int(sys.argv[5]), sys.argv[6]
W, H, S = 190, 230, 105; cols = min(n, 10); rows = math.ceil(n / cols); im = Image.new('RGB', (W * cols, 2 * H * rows), 'white'); d = ImageDraw.Draw(im)
for k in range(n):
    t = t0 + (t1 - t0) * k / max(1, n - 1); r = min(D, key=lambda q: abs(q['t'] - t)); p = r['p']; c = p[0]; f = (math.sin(r['yaw']), math.cos(r['yaw'])); l = (f[1], -f[0])
    for v in (0, 1):
        ox, oy = (k % cols) * W + W / 2, ((k // cols) * 2 + v) * H + H * 0.52; ax = f if v == 0 else (-l[0], -l[1])
        q = lambda a: (ox + ((a[0] - c[0]) * ax[0] + (a[2] - c[2]) * ax[1]) * S, oy - (a[1] - c[1]) * S)
        if 'box' in r: # стінка тесту ledge: верх, грань і дальній край уздовж z
            q2 = lambda z, y: (ox + (z - c[2]) * S, oy - (y - c[1]) * S); h_, z0, z1 = r['box']; X0, Y0, X1, Y1 = (k % cols) * W, ((k // cols) * 2 + v) * H, (k % cols + 1) * W - 1, ((k // cols) * 2 + v + 1) * H - 1; cl = lambda q: (min(max(q[0], X0), X1), min(max(q[1], Y0), Y1))
            if v == 0: ax = (0, 1); d.rectangle([cl(q2(z0, h_)), cl(q2(z1, 0))], fill='#ddd', outline='#888'); d.line([cl((X0, oy + c[1] * S)), cl((X1, oy + c[1] * S))], fill='#888')
            else: ax = (-1, 0); d.line([cl((X0, oy - (h_ - c[1]) * S)), cl((X1, oy - (h_ - c[1]) * S))], fill='#888')
        elif v == 0: d.line([(ox + (i - 4) * 0.2 * S, oy - (g - c[1]) * S) for i, g in enumerate(r['g'])], fill='#888', width=2)
        for u in r.get('o', []): # інші люди поруч — сірим
            for s in (9, 3): d.line([q(u[1]), q(u[s]), q(u[s + 1]), q(u[s + 2])], fill='#aaa', width=3); d.line([q(u[0]), q(u[s + 3]), q(u[s + 4]), q(u[s + 5])], fill='#aaa', width=5)
            d.line([q(u[0]), q(u[1])], fill='#888', width=6); hh = q(u[2]); d.ellipse([hh[0] - 10, hh[1] - 10, hh[0] + 10, hh[1] + 10], fill='#888')
        if 'load' in r: d.polygon([q(a) for a in r['load']], outline='#a60')
        for s, col in ((9, '#2255dd'), (3, '#dd2222')):
            d.line([q(p[1]), q(p[s]), q(p[s + 1]), q(p[s + 2])], fill=col, width=4); d.line([q(p[0]), q(p[s + 3]), q(p[s + 4]), q(p[s + 5])], fill=col, width=6)
        if 'com' in r: m = q(r['com']); d.ellipse([m[0] - 4, m[1] - 4, m[0] + 4, m[1] + 4], outline='#0a0', width=2)
        d.line([q(p[0]), q(p[1])], fill='black', width=7); hh = q(p[2]); d.ellipse([hh[0] - 11, hh[1] - 11, hh[0] + 11, hh[1] + 11], fill='black'); d.rectangle([(k % cols) * W, ((k // cols) * 2 + v) * H, (k % cols + 1) * W - 1, ((k // cols) * 2 + v + 1) * H - 1], outline='#ccc')
        if v == 0: d.text(((k % cols) * W + 4, (k // cols) * 2 * H + 3), f"{r['t']:.2f} v{r['v']:.1f} {r['sw'][0]:.2f}/{r['sw'][1]:.2f}", fill='black')
im.save(out)
