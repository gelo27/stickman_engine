// @ пози перехожих: руки вгору, закрити голову
import { V, add, sub, mul, mad, hyp, len, norm, mix3, clamp, smooth, qrot } from '../../core/math.js';
import { PELVIS, ABD, CHEST, HEAD, UARM, SHO_Y, SHO_X, UP } from '../rig.js';
import { Human } from '../Human.js';

// ---- пози, яких не було: закрити голову, руки вгору, тормосити лежачого, ловити й тримати
Object.assign(Human.prototype, {
  lifePose(X, ok) { // повертає, куди розвернутись
    const A = this.act; if (!A || !ok) return null; let at = A.at; if (A.k === 'cower') { X.dip += 0.34; X.pit += 0.62; return null; } if (A.k === 'hands') X.pit -= 0.05; else if (A.k === 'duck') { const u = smooth(0, 1, A.u); X.dip += u * (A.low ? clamp(1.72 - A.H, 0.3, 0.47) : 0.06); X.pit += u * (A.low ? clamp((1.3 - A.H) * 2.2, 0.25, 1.05) : 0.04); } else if (A.k === 'pick') { const lo = clamp((1.0 - (at[1] - this.gy)) / 0.8, 0, 1) * smooth(1, 0.6, hyp(at[0] - this.com[0], at[2] - this.com[2])) * smooth(0, 0.5, A.t); X.dip = Math.max(X.dip, 0.42 * lo); X.pit = Math.max(X.pit, 1.12 * lo); } else if (A.k === 'hide') { const u = smooth(1.1, 0.35, A.e); X.dip += 0.20 * u; X.pit += 0.30 * u; } else if (A.k === 'catch') X.dip += 0.07; else if (A.k === 'hold') X.pit += 0.10;
    else if (A.k === 'tend') { at = A.h.b[CHEST].p; const lo = clamp((1.0 - (at[1] - this.gy)) / 0.8, 0, 1) * smooth(1, 0.6, hyp(at[0] - this.com[0], at[2] - this.com[2])) * smooth(0, 0.8, A.t); X.dip = Math.max(X.dip, 0.36 * lo); X.pit = Math.max(X.pit, 1.05 * lo); }
    return at ? Math.atan2(at[0] - this.com[0], at[2] - this.com[2]) : null;
  },
  lifeArms(dt, used, C) {
    const A = this.act; if (!A || this.lob || this.stun > 0 || A.k === 'warn') return; const up = qrot(C.q, UP).slice(), H = this.b[HEAD], q = this.cat;
    for (let i = 0; i < 2; i++) {
      if ((used[i] && A.k !== 'swap') || this.hold[i] || this.armOff[i] > 0.4) continue; const s = i ? -1 : 1, lf = mul(this.left, s).slice(), sh = add(C.p, qrot(C.q, V(s * SHO_X, SHO_Y - 1.33, 0))).slice(); let p, k = 1.3, pole;
      if (A.k === 'cower') { p = add(H.p, add(mul(qrot(H.q, UP), 0.10), add(mul(lf, 0.075), mul(this.fwd, i ? 0.02 : -0.03)))); pole = norm(add(mul(lf, 0.6), add(mul(this.fwd, 0.7), V(0, -0.5, 0)))).slice(); }
      else if (A.k === 'hands') { p = add(sh, add(mul(lf, 0.15), add(V(0, 0.40, 0), mul(this.fwd, 0.13)))); pole = norm(add(mul(lf, 0.8), V(0, -0.6, 0))).slice(); }
      else if (A.k === 'tend') { let B = null, bd = 9; for (const k of [CHEST, UARM, UARM + 2, ABD]) { const b = A.h.b[k], d = len(sub(b.p, sh)); if (d < bd) { bd = d; B = b; } } const u = Math.sin(this.t * 13) * 0.035; p = add(B.p, add(mul(lf, 0.10), add(mul(this.fwd, -0.03 + u), V(0, 0.13 + Math.abs(u) * 0.3, 0)))); { const d = sub(p, sh).slice(), l = len(d); if (l > 0.57) p = mad(sh, d, 0.57 / l); } k = 1.1; }
      else if (A.k === 'swap') { if (i !== A.i) continue; p = A.at.slice(); pole = norm(add(mul(lf, 0.6), V(0, -0.8, 0))).slice(); k = 1.9; } else if (A.k === 'draw') { if (i !== this.gh) continue; const P = this.b[PELVIS]; p = add(P.p, add(mul(lf, 0.16), add(mul(this.fwd, -0.05), V(0, 0.08, 0)))); pole = norm(add(mul(lf, 0.5), mul(this.fwd, -0.9))).slice(); k = 1.8; }
      else if (A.k === 'pick') { if (i !== (A.i ?? this.gh)) continue; p = A.at.slice(); { const D = sub(p, sh).slice(), L = len(D); if (L > 0.58) p = mad(sh, D, 0.58 / L); } k = 1.7; }
      else if (A.k === 'duck') { if (!A.arms) continue; p = add(C.p, add(mul(this.fwd, 0.24), add(mul(lf, i ? 0.06 : 0.02), V(0, i ? 0.06 : -0.02, 0)))); pole = norm(add(mul(lf, 0.5), V(0, -0.8, 0))).slice(); k = 1.2; }
      else if (A.k === 'hide') { if (A.e > 0.8) continue; const B = A.h.b[CHEST], d = V(C.p[0] - B.p[0], 0, C.p[2] - B.p[2]), l = hyp(d[0], d[2]) || 1; p = add(B.p, add(mul(lf, 0.15), V(d[0] / l * 0.13, 0.12, d[2] / l * 0.13))); { const D = sub(p, sh).slice(), L = len(D); if (L > 0.54) p = mad(sh, D, 0.54 / L); } pole = norm(add(mul(lf, 0.7), V(0, -0.7, 0))).slice(); k = 0.9; }
      else if (A.k === 'catch') { if (!q) continue; const c = q.at, d = sub(c, sh).slice(), l = len(d) || 1, r = Math.min(0.56, l), w = smooth(0.62, 0.3, q.t); const g = add(C.p, add(mul(this.fwd, 0.26), add(mul(lf, 0.10), mul(up, 0.05)))).slice(); p = mix3(g, add(mad(sh, d, r / l), mul(lf, 0.055)), w); k = 2.2; }
      else if (A.k === 'hold') { const w = Math.sin(this.t * 2.6) * 0.02; p = add(C.p, add(mul(this.fwd, 0.31), add(mul(lf, i ? 0.02 : 0.05), V(0, (i ? 0.14 : 0.08) + w, 0)))); }
      if (!p) continue; this.armTo(i, p.slice(), 1, k, pole); used[i] = 1;
    }
  },
  punt(b, D) { // копнути саме цю річ
    this.tgt = b; this.pu = null; const ok = this.strike('punt', null, false); this.tgt = null; if (ok) { this.pu.dir = D; b.who = this; } return ok;
  },
});
