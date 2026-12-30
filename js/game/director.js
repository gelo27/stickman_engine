// @ режисерська камера
import * as THREE from 'three';
import { mul, hyp, lerp, smooth } from '../core/math.js';
import { Director } from '../sim/Director.js';
import { _v2, _q2 } from '../view/looks.js';
import { SUN } from '../view/scene.js';
import { $ } from './dom.js';
import { cam, sim, world, me, va } from './stage.js';
import { calmM } from './feel.js';
import { pl } from './controls.js';
import { on } from './ui.js';
import { gs } from './state.js';

// ---- режисер: коли трапляється видовище, час сповільнюється, а камеру веде він; гравець далі керує, а приціл чи постріл одразу вертає звичайну камеру
const film = new Director(world, sim, me), BK = { t: 1, f: 55, p: new THREE.Vector3(), q: new THREE.Quaternion() };
export { film };
{ const l = Math.hypot(SUN.x, SUN.z) || 1; film.sun = [SUN.x / l, SUN.z / l]; }
export const setCine = v => { film.on = v; if (!v) film.cancel(); $('cine').setAttribute('aria-pressed', v); };
on('cine', () => setCine(!film.on));
setCine(calmM === 1);
export const filmCam = (dt, a) => {
  if (film.cur && film.cur.k !== 'death' && (pl.aim || pl.fire || gs.drag || pl.wh)) film.cancel(); film.scan(dt); const c = film.frame(dt, cam.aspect, cam.position.toArray(), a); if (c !== gs.cine) { gs.cine = c; document.body.classList.toggle('cine', c); }
  if (c) { cam.position.fromArray(film.pos); cam.lookAt(film.at[0], film.at[1], film.at[2]); cam.fov = film.fov; cam.near = 0.12; cam.updateProjectionMatrix(); BK.t = 0; BK.p.copy(cam.position); BK.q.copy(cam.quaternion); BK.f = cam.fov; va.cull(cam); return; }
  if (BK.t >= 1) return; BK.t += dt / 0.7; const e = smooth(0, 1, BK.t), g = [cam.position.x - BK.p.x, cam.position.y - BK.p.y, cam.position.z - BK.p.z], L = hyp(g[0], g[1], g[2]); if (BK.t >= 1 || L > 16 || L > 0.1 && BK.t < 0.1 && world.ray(BK.p.toArray(), mul(g, 1 / L).slice(), L, { staticOnly: true })) { BK.t = 1; return; } // назад до гравця: плавно, якщо шлях вільний
  cam.position.lerpVectors(BK.p, _v2.copy(cam.position), e); _q2.copy(cam.quaternion); cam.quaternion.copy(BK.q).slerp(_q2, e); cam.fov = lerp(BK.f, cam.fov, e); cam.updateProjectionMatrix(); va.cull(cam);
};
