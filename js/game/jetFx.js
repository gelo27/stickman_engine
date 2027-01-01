// @ джетпак на екрані: ранець за спиною, іскри, дим, пил від струменя, звук
import * as THREE from 'three';
import { hyp, clamp } from '../core/math.js';
import { CHEST } from '../human/rig.js';
import { lerpBody } from '../view/looks.js';
import { PAL } from '../view/Effects.js';
import { Jetpack } from '../view/Jetpack.js';
import { phone, scene, me, world } from './stage.js';
import { play, loop } from './sound.js';
import { fx, sk, calmM } from './feel.js';
import { vk } from './driving.js';

const J = new Jetpack(scene, !phone), _p = new THREE.Vector3(), _d = new THREE.Vector3(), GJ = { y: 0, body: null, n: [0, 1, 0], mu: 1 }; let e = 0, dust = 0, was = false, cough = 0;
export { J as jetR };

// раз на кадр: me.jet приходить зі світу — 0, якщо ранця немає, інакше 1 + тяга 0…15
export const jetFx = (dt, a) => {
  const T = vk.v && vk.v.T, on = me.jet > 0 && !me.off && !(T && (T.car || T.fly)), fly = me.state === 'fly', thr = on ? (me.jet - 1) / 15 : 0; J.root.visible = on; if (!on) { was = false; loop('jetL', 0); return; }
  lerpBody(me.b[CHEST], a, J.root.position, J.root.quaternion); J.update(dt, thr, fly ? 0 : 1); if (fly !== was) { was = fly; play(fly ? 'ignite' : 'vent', fly ? 0.75 : 0.4, me.com, 0, fly ? 0.9 : 1); }
  loop('jetL', thr > 0.02 ? 0.30 + 0.55 * thr : 0, me.com, 0.72 + 0.42 * thr); if (thr <= 0.03 || !(dt > 0)) return;
  const R = Math.random, v = me.vel, E = fx.emit.bind(fx); e += dt * (70 + 90 * thr) * fx.k; let n = 0; for (; e > 1; e--) {
    J.nozzle(n++ & 1, _p, _d); const u = R() * dt, s = 7 + 6 * thr + R() * 3, w = 1.1; if (R() < 0.8) E(_p.x + (_d.x * s + v[0]) * u, _p.y + (_d.y * s + v[1]) * u, _p.z + (_d.z * s + v[2]) * u, _d.x * s + v[0] + (R() - 0.5) * w, _d.y * s + v[1] + (R() - 0.5) * w, _d.z * s + v[2] + (R() - 0.5) * w, 0.07 + 0.09 * thr * (0.6 + R() * 0.8), 0.075, 0.03, PAL.fire, 0.7, -0.5, 1);
    else E(_p.x + _d.x * 0.6, _p.y + _d.y * 0.6, _p.z + _d.z * 0.6, _d.x * s * 0.35 + v[0] * 0.5, _d.y * s * 0.35 + v[1] * 0.5, _d.z * s * 0.35 + v[2] * 0.5, 0.5 + R() * 0.7, 0.08, 0.42 + R() * 0.3, PAL.smoke, 0.13, -0.35, 2.4);
  }
  J.nozzle(0, _p, _d); if (fx.flash < 7) { fx.light.position.set(me.com[0] + _d.x * 0.5, _p.y - 0.35, me.com[2] + _d.z * 0.5); fx.light.distance = 7; fx.flash = Math.max(fx.flash, 2.5 + 3 * thr + R()); }
  const g = world.groundAt(me.com[0], me.com[2], _p.y, GJ).y, h = _p.y - g; if (h < 3.4 && g > -1.2) { dust += dt * 46 * thr * (1 - h / 3.4) * fx.k; for (; dust > 1; dust--) { const q = R() * 6.2832, r = 0.15 + R() * 0.3, s = 1.6 + R() * 2.6 * (1.3 - h / 3.4), c = Math.cos(q), z = Math.sin(q); E(me.com[0] + c * r, g + 0.05, me.com[2] + z * r, c * s, 0.15 + R() * 0.5, z * s, 0.35 + R() * 0.5, 0.08, 0.45 + R() * 0.25, PAL.dust, 0.30, -0.2, 2.6); } }
  if (me.sub === 'пальне закінчується' && (cough -= dt) < 0) { cough = 0.16 + R() * 0.5; play('vent', 0.35, me.com, 0, 1.3); }
  const q = clamp(hyp(v[0], v[1], v[2]) / 14, 0, 1) * 0.05 + 0.02 * thr; sk.vx += (R() - 0.5) * q * calmM; sk.vy += (R() - 0.5) * q * calmM;
};
