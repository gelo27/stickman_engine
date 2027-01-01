// @ мова перехожого: спинитись, глянути на того, з ким говорить, жестикулювати; режим розмови удвох
import { hyp } from '../../core/math.js';
import { TALK, CHAT } from '../topics.js';
import { Walker } from '../Walker.js';

Object.assign(Walker.prototype, {
  // ---- викликає Sim після телефону: мова лише доповнює те, що людина робить, і поступається всьому важливішому
  talkMind(dt, sim) {
    const h = this.h, P = h.ph, k = h.tk; if (P === null || k === null) return; const t = h.w.time, own = k.until > t, chat = this.mode === 'chat', m = this.mode;
    if (!TALK.on || sim.test || !(own || chat) || !(m === '' || chat || m === 'watch' || m === 'flee' && this.phoneFree()) || P.mode || P.k > 0 || !this.handsFree()) { if (P.gs !== '') { P.gs = ''; P.gh = null; } return; }
    const o = k.to && !k.to.off ? k.to : null, g = own ? k.g : chat ? k.idle : ''; if (g !== P.gs || own && P.gu !== k.u) { P.gs = g; P.gt = 0; P.gu = k.u; if (g) P.gi = h.armOff[P.gi] > 0.3 ? 1 - P.gi : P.gi; } P.gh = o; P.gy = own ? 1 : 0;
    if (o !== null) h.look = P.gs !== '' ? P.lk : o.com; if (own && k.stop && m === '' && o !== null) { h.want[0] = h.want[1] = 0; this.goal = null; this.t = Math.max(this.t, 0.8); h.face = Math.atan2(o.com[0] - h.com[0], o.com[2] - h.com[2]); }
  },
  chatFree() { const h = this.h, P = h.ph; return this.mode === '' && !h.off && !h.fz && this.fear <= 0 && this.calmT > 3 && this.cool <= 0 && P !== null && !P.mode && P.k <= 0 && !P.b && !P.ring && P.lost <= 0 && !h.nurse && !h.passP && this.handsFree(); }, // чи є настрій і вільні руки, щоб побалакати
  // ---- розмова: підійшов, став навпроти й слухає; хто й що каже — вирішують Sim і екран
  chat(dt) {
    const h = this.h, C = this.ch, q = C && (C.a === this ? C.b : C.a); if (!C || C.end || (this.left -= dt) < 0 || q.mode !== 'chat' || q.ch !== C) { this.ch = null; this.set(''); this.goal = null; this.t = 1 + Math.random() * 2; return; }
    const o = q.h, x = o.com[0] - h.com[0], z = o.com[2] - h.com[2], l = hyp(x, z) || 1, G = CHAT.gap; h.tk.to = o; if (h.look === null) h.look = o.com; if (l > (C.near ? G[1] + 0.25 : 1.25)) { this.lost = 0; if (this.steer(x, z, l > 3 ? 1.5 : 1.1, o)) C.stuck = 0; else if ((C.stuck = (C.stuck || 0) + dt) > 1.5) C.end = true; return; }
    h.face = Math.atan2(x, z); if (l < G[0]) this.steer(-x, -z, 0.5, o); else h.want[0] = h.want[1] = 0;
  },
});
