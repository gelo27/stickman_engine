// ============================================================================
//  ТОЙ, ХТО СИДИТЬ ЗВЕРХУ Й Б'Є, — ціль для решти: його б'ють ногою в груди чи в голову й скидають
// ============================================================================
// hold — скільки ударів витримає, не злетівши (гравець, перехожий); back — за скільки секунд знову вмостився; jolt — скільки хитається від удару, с; push — як далеко летить; axis — ноги й голова лежачого заважають підійти: заходять збоку; tip — настільки перекинувся, що вже падає
const RID = { hold: [1.7, 0.9], back: 3.5, jolt: 0.34, push: [46, 70], axis: [0.6, 0.95], tip: -0.45 };
Object.assign(Human.prototype, {
  astride() { return this.mt_ !== null && this.mt_ !== undefined && this.state === 'kneel'; },
  rideHit(by, n, J, q) { // у вершника влучили
    const m = this.mt_, leg = !!MV[q.kind].leg; m.p = null; m.ask = 0; m.jl = RID.jolt; m.hurt = (m.hurt || 0) + clamp(J / (leg ? 105 : 60), 0.4, 1.4); if (m.hurt < RID.hold[this.player ? 0 : 1]) return; const f = m.f, l = hyp(n[0], n[2]) || 1, P = RID.push[this.player ? 0 : 1]; this.unmount(-1); if (this.state === 'kneel') { this.why = 'збили'; this.go('fall', 'збили з нього'); }
    for (const [b, w] of [[CHEST, 0.6], [PELVIS, 0.4]]) this.b[b].impulse(V(n[0] / l * P * w, 16 * w, n[2] / l * P * w)); this.calm = Math.min(this.calm, this.player ? 0.6 : 0.35); if (!this.player) this.stun = Math.max(this.stun, 0.25); f.st = Math.min(f.st, 0.3); void by;
  },
});
Object.assign(Brawler.prototype, {
  offKick(f, l) { // чим дістати вершника: впритул коліном, інакше ногою
    const h = this.h, r = Math.random(), k = l < 0.7 ? 'knee' : r < 0.6 ? 'kick' : r < 0.85 ? 'round' : 'punt'; this.seq = null; this.more = 0; const ok = h.strike(k, null, true) || k === 'knee' && h.strike('kick', null, true); if (ok && STY[h.sty] && STY[h.sty].one) this.ran = true; return ok;
  },
  offSide(f, nx, nz) { // уздовж лежачого не підійти — обходить збоку
    const F = f.fwd, c = nx * F[0] + nz * F[2], s = nz * F[0] - nx * F[2]; return smooth(RID.axis[0], RID.axis[1], Math.abs(c)) * 1.3 * (Math.abs(s) < 0.05 ? (this.h.id & 1 ? 1 : -1) : Math.sign(s * c));
  },
});
