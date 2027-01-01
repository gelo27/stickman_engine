// @ модель дрифт-кара з assets/drift_car.glb
import * as THREE from 'three';

// ============================================================================
//  Модель із Blender замість простих форм. Поки файл вантажиться (або якщо не завантажився), видно авто з VART.drift.
//  Кольори й затінення — у вершинах, текстур нема. Розміри збігаються з VEH.drift: 0 — на землі під центром мас, ніс — у +Z.
//  Вузли: Body, Interior, Door_L і Door_R (початок — на завісах), Helm (extras.tilt — нахил), Hub_* → Wheel_*, Caliper_*
// ============================================================================
const URL_ = new URL('../../assets/drift_car.glb', import.meta.url).href;
// близькі матеріали зведено разом: кожен — окремий виклик малювання
const LOOK = { CarTire: 'CarTrim', CarInterior: 'CarTrim', CarRim: 'CarLamp' };
const BUMP = 0.065; // м: вище колесо на екрані не піднімається, бо шина пройшла б крізь крило (буває лише після жорсткого приземлення)

// A — сітки дрифт-карів із vehArt; M — список, який щокадру оновлює матриці; tail — матеріал ліхтарів, що світяться; prepare(об'єкт) збирає шейдери наперед
export async function dressDrift(A, { scene, M, tail, phone, x, prepare }) {
  const [{ GLTFLoader }, { mergeGeometries }] = await Promise.all([import('three/addons/loaders/GLTFLoader.js'), import('three/addons/utils/BufferGeometryUtils.js')]);
  const root = (await new GLTFLoader().loadAsync(URL_)).scene, mats = {}, done = {}, N = n => { const o = root.getObjectByName(n); if (!o) throw new Error('у моделі немає ' + n); return o; };
  root.updateMatrixWorld(true); root.traverse(o => { if (o.isMesh) mats[o.material.name] ??= o.material; });
  const mat = n => { if (done[n]) return done[n]; const s = mats[n], m = phone ? new THREE.MeshLambertMaterial({ vertexColors: true, transparent: s.transparent }) : s; if (s.transparent) m.depthWrite = false; return done[n] = m; };
  // частина машини: усі її сітки разом, окрема група трикутників на матеріал. pick каже, які матеріали брати; at — звідки рахувати координати
  const part = (names, pick, at = [0, 0, 0], y = 1) => {
    const by = new Map(); for (const n of names) N(n).traverse(o => { if (!o.isMesh || !pick(o.material.name)) return; const g = o.geometry.clone().applyMatrix4(o.matrixWorld).translate(-at[0], -at[1], -at[2]).scale(1, y, y), k = LOOK[o.material.name] || o.material.name; if (!by.has(k)) by.set(k, []); by.get(k).push(g); });
    const K = [...by.keys()], g = mergeGeometries(K.map(k => mergeGeometries(by.get(k))), true); return [g, K.map(mat)];
  };
  const swap = (I, [g, m]) => { I.geometry.dispose(); I.geometry = g; I.material = m; };
  const add = (k, per, [g, m], glass) => { const I = A[k] = new THREE.InstancedMesh(g, m, A.list.length * per); I.instanceMatrix.setUsage(THREE.DynamicDrawUsage); I.frustumCulled = false; I.castShadow = I.receiveShadow = !glass; if (glass) I.renderOrder = 3; scene.add(I); M.push(I); };
  const glass = n => n === 'CarGlass', lit = n => n === 'CarBrakeLight', beam = n => n === 'CarHeadlight', solid = n => !glass(n) && !lit(n) && !beam(n), at = n => N(n).getWorldPosition(new THREE.Vector3()).toArray();
  const hinge = s => { const p = at(s); return [p[0], 0, p[2]]; }, hub = at('Hub_FL'); hub[0] = x; // колесо сидить трохи глибше під крилом, ніж точка підвіски
  const S = { body: part(['Body', 'Interior'], solid), door: part(['Door_L'], solid, hinge('Door_L')), doorR: part(['Door_R'], solid, hinge('Door_R')), helm: part(['Helm'], solid, at('Helm')), wheel: part(['Wheel_FL'], solid, hub), rim: part(['Wheel_FL'], n => n !== 'CarTire', hub, 0.93), glass: part(['Body'], glass) };
  const T = [part(['Body'], lit)[0], tail], L = [part(['Body'], beam)[0], tail], C = part(['Caliper_FL'], solid, hub), G = ['Door_L', 'Door_R'].map(n => part([n], glass, hinge(n))); // спершу все зібрати, тоді міняти: зламаний файл не лишить пів машини
  if (prepare) { const W = new THREE.Group(), c = new THREE.Color(1, 1, 1); for (const [g, m] of [S.body, S.wheel, S.glass, C]) for (const t of [true, false]) { const I = new THREE.InstancedMesh(g, m, 1); if (t) I.setColorAt(0, c); I.receiveShadow = true; W.add(I); } await prepare(W); } // без цього перший кадр із машиною смикнувся б
  for (const k in S) swap(A[k], S[k]); swap(A.tail, T); swap(A.lamp, L); add('caliper', 4, C); add('glassL', 1, G[0], true); add('glassR', 1, G[1], true);
  A.glb = { tilt: N('Helm').userData.tilt, bump: BUMP };
}
