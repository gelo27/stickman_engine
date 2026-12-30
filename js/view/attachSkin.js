// @ своя модель GLB
import * as THREE from 'three';
import { PELVIS, ABD, CHEST, HEAD, UARM, FARM, THIGH, SHIN, RIG, PARTS } from '../human/rig.js';
import { _v1, _v2, _q1, _q3, _m1, lerpBody } from './looks.js';

// ---- СВІЙ СКІН ----------------------------------------------------------------
// attachSkin(human, root[, map]) — root: сцена з GLB, модель дивиться в +Z, стоїть у T- або A-позі.
// Кістки шукаються за назвою; кисті, пальці й стопи (якщо вони є) просто їдуть за батьком.
// Якщо назви нестандартні, передай map: { 0: 'МійТаз', 2: 'МоїГруди', 4: 'ЛівеПлече', ... } (індекси тіл — див. PELVIS…SHIN).
const L_ = /(^|[^a-z])(l|left)([^a-z]|$)|left/i, BONE_RX = [[PELVIS, /hips?$|pelvis/i], [ABD, /spine$|spine[._]?0*1$|abdomen|waist/i], [CHEST, /spine[._]?0*[23]$|chest|torso/i], [HEAD, /head$/i], [FARM, /fore_?arm|lower_?arm|elbow/i], [UARM, /(^|[^e])arm$|upper_?arm|arm[._-]?[lr]$/i], [SHIN, /shin|calf|lower_?leg|knee|(left|right)leg$|^leg[._-]?0*2/i], [THIGH, /thigh|up_?leg|upper_?leg|^leg[._-]?0*1/i]];
export function attachSkin(h, root, map) {
  root.updateMatrixWorld(true); const bones = []; root.traverse(o => { if (o.isBone) bones.push(o); if (o.isMesh) { o.castShadow = o.receiveShadow = true; o.frustumCulled = false; } }); if (!bones.length) throw new Error('У моделі немає кісток');
  const got = {}, clean = n => n.replace(/^.*(:|mixamorig)/i, '').replace(/[ ]/g, '_');
  if (map) for (const k in map) got[k] = bones.find(b => b.name === map[k]); else for (const b of bones) { const n = clean(b.name); for (const [i, rx] of BONE_RX) if (rx.test(n)) { const k = i < 4 ? i : L_.test(n) || /[._-]l$/i.test(n) ? i : i + 2; if (!got[k]) got[k] = b; break; } }
  if (!got[PELVIS]) got[PELVIS] = bones[0]; const box = new THREE.Box3().setFromObject(root), hgt = box.max.y - box.min.y, sc = (RIG.headY + RIG.headR) / hgt;
  // напрямок кістки в її bind-позі: до найдальшого нащадка-суглоба (або від батька, якщо нащадків нема)
  const W = b => b.getWorldPosition(new THREE.Vector3()), list = []; const next = { [PELVIS]: [ABD, CHEST, HEAD], [ABD]: [CHEST, HEAD], [CHEST]: [HEAD], [UARM]: [FARM], [UARM + 2]: [FARM + 2], [THIGH]: [SHIN], [THIGH + 2]: [SHIN + 2] };
  for (const b of bones) { // порядок traverse: батьки раніше за дітей
    const i = Object.keys(got).find(k => got[k] === b); if (i == null) continue; const k = +i, o = W(b); let d = null; for (const n of next[k] || []) if (got[n]) { d = W(got[n]).sub(o); break; } if (!d || d.lengthSq() < 1e-8) { const c = b.children.find(c => c.isBone); d = c ? W(c).sub(o) : new THREE.Vector3(0, 1, 0).applyQuaternion(b.getWorldQuaternion(new THREE.Quaternion())); }
    const want = new THREE.Vector3(0, k < 4 ? 1 : -1, 0), fix = k < 4 && d.y > 0 ? new THREE.Quaternion() : new THREE.Quaternion().setFromUnitVectors(d.normalize(), want), off = fix.multiply(b.getWorldQuaternion(new THREE.Quaternion()));
    list.push({ b, k, off, o: k === PELVIS ? o.clone().setY(o.y - box.min.y).multiplyScalar(sc).sub(new THREE.Vector3(...PARTS[PELVIS][1])) : null });
  }
  root.scale.multiplyScalar(sc); root.position.set(0, 0, 0); root.updateMatrixWorld(true);
  return { root, found: list.map(l => [l.k, l.b.name]), update(a) {
    for (const { b, k, off, o } of list) {
      lerpBody(h.b[k], a, _v1, _q1); b.parent.updateWorldMatrix(true, false); b.parent.matrixWorld.decompose(_v2, _q3, new THREE.Vector3());
      if (o) { _v2.copy(o).applyQuaternion(_q1).add(_v1); b.position.copy(_v2.applyMatrix4(_m1.copy(b.parent.matrixWorld).invert())); }
      b.quaternion.copy(_q3.invert().multiply(_q1).multiply(off)); b.updateMatrixWorld(true);
    }
  } };
}
