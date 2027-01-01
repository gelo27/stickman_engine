// @ смартфони на екрані: коробочки в руках і на землі, світло екрана, дзвінок, затвор
import * as THREE from 'three';
import { HEAD, FARM, RIG, PARTS } from '../human/rig.js';
import { LEVEL } from '../level/config.js';
import { lerpBody, _one } from '../view/looks.js';
import { PAL } from '../view/Effects.js';
import { phone, scene, cam, humans } from './stage.js';
import { play } from './sound.js';
import { fx } from './feel.js';

// екран дивиться вздовж +Z, верх — +Y; w, h, d — розміри, м (трохи більші за справжні, щоб було видно здалеку)
const N = 64, W = 0.082, H = 0.165, D = 0.014, CASE = [0x23292c, 0xe9e4d2, 0x2f5d8a, 0xb5382b, 0x4a6239, 0xd58aa5].map(c => new THREE.Color(c)), GLOW = { 1: 0xbfe6ff, 2: 0x3fbf6a, 3: 0xe8f0f2, 4: 0xffe9c8, 5: 0xe8f0f2 }, turn = [];
const box = (w, h, d, x, y, z) => new THREE.BoxGeometry(w, h, d).translate(x, y, z), inst = (g, m, sh) => { const q = new THREE.InstancedMesh(g, m, N); for (let i = 0; i < N; i++) q.setColorAt(i, CASE[0]); q.instanceMatrix.setUsage(THREE.DynamicDrawUsage); q.frustumCulled = false; q.castShadow = sh; q.count = 0; scene.add(q); return q; };
const body = inst(box(W, H, D, 0, 0, 0), new THREE.MeshStandardMaterial({ roughness: 0.4, metalness: 0.2 }), !phone), eye = inst(box(0.026, 0.036, 0.006, 0.020, H / 2 - 0.028, -D / 2 - 0.003), new THREE.MeshStandardMaterial({ color: 0x14181a, roughness: 0.25, metalness: 0.4 }), false), face = inst(new THREE.PlaneGeometry(W - 0.010, H - 0.018).translate(0, 0, D / 2 + 0.0008), new THREE.MeshBasicMaterial(), false);
const _p = new THREE.Vector3(), _h = new THREE.Vector3(), _o = new THREE.Vector3(), _x = new THREE.Vector3(), _y = new THREE.Vector3(), _z = new THREE.Vector3(), _q = new THREE.Quaternion(), _r = new THREE.Quaternion(), _m = new THREE.Matrix4(), _c = new THREE.Color(); let n = 0, T = 0;
const tip = (h, i, a, o) => { lerpBody(h.b[FARM + 2 * i], a, o, _q); return o.add(_x.set(0, RIG.handY - PARTS[FARM][1][1], 0).applyQuaternion(_q)); };
const put = (p, q, id, col, k) => { if (n >= N) return; _m.compose(p, q, _one); body.setMatrixAt(n, _m); eye.setMatrixAt(n, _m); face.setMatrixAt(n, _m); body.setColorAt(n, CASE[id % CASE.length]); face.setColorAt(n, _c.set(col).multiplyScalar(k)); n++; };

export const phoneFx = (dt, a) => {
  n = 0; T += dt; const f = 1 - Math.exp(-dt * 14);
  for (const h of humans) { const v = h.phv, m = v & 7, t = turn[h.id] || (turn[h.id] = { q: new THREE.Quaternion(), on: false, tap: 0 }); if (!v || h.off || h.fz || !h.shown) { t.on = false; continue; }
    const i = v & 8 ? 0 : 1, land = m === 3; tip(h, i, a, _p); if (land) _p.lerp(tip(h, 1 - i, a, _o), 0.5); lerpBody(h.b[HEAD], a, _h, _q); _z.copy(_h).sub(_p).normalize(); const fx_ = Math.sin(h.yaw), fz = Math.cos(h.yaw);
    if (m === 2) _y.set(-fx_ * 0.45, 1, -fz * 0.45); else if (land) _y.crossVectors(_z, _x.set(0, 1, 0)); else _y.set(fx_ * 0.3, 1, fz * 0.3); _y.addScaledVector(_z, -_y.dot(_z)).normalize(); _x.crossVectors(_y, _z); _r.setFromRotationMatrix(_m.makeBasis(_x, _y, _z)); if (t.on) t.q.slerp(_r, f); else { t.q.copy(_r); t.on = true; }
    _p.addScaledVector(_z.set(0, 0, 1).applyQuaternion(t.q), m === 2 ? 0.022 : 0.048); if (!land) _p.addScaledVector(_y.set(0, 1, 0).applyQuaternion(t.q), 0.045); put(_p, t.q, h.id, GLOW[m] || 0xffffff, m === 1 ? 0.85 + 0.15 * Math.sin(T * 1.3 + h.id) : m === 2 ? 0.7 : 0.95);
    if (m === 1 && (t.tap -= dt) < 0) { t.tap = 0.12 + Math.random() ** 2 * 0.9; if (cam.position.distanceToSquared(_p) < 36) play('phtick', 0.04, [_p.x, _p.y, _p.z], 0, 0.9 + 0.3 * Math.random()); } }
  for (const b of LEVEL.balls) if (b.kind === 8) { lerpBody(b, a, _p, _q); put(_p, _q, LEVEL.balls.indexOf(b), 0x6f8fa0, 0.5); }
  for (const q of [body, eye, face]) { q.count = n; q.visible = n > 0; if (n) { q.instanceMatrix.needsUpdate = true; q.instanceColor.needsUpdate = true; } }
};
// подія зі світу: ring — дзвонить, snap — знімок, up — підняв, end — відхилив
export const phoneEv = (k, p, id) => { if (k === 'ring') play('phring' + (id % 3), 0.10, p); else if (k === 'snap') { play('phsnap', 0.2, p); fx.emit(p[0], p[1], p[2], 0, 0, 0, 0.10, 0.10, 0.42, PAL.glow, 0.9); } else if (k === 'up') play('slap', 0.12, p, 0, 1.5); else play('beep', 0.12, p, 0, 0.5); };
