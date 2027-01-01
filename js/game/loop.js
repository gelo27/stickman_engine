// @ кадр frame() і запуск циклу
import * as THREE from 'three';
import { V, hyp, clamp, lerp, wrapPi } from '../core/math.js';
import { TUNE, CHEST } from '../human/rig.js';
import { waveY } from '../level/water.js';
import { ARMS } from '../combat/weapons.js';
import { RACE, QUAY, WATER } from '../level/config.js';
import { trackAt } from '../level/track.js';
import { TESTS } from '../level/tests.js';
import { DT } from '../sim/Sim.js';
import { Clock } from '../view/Clock.js';
import { _v1, _v2, _q1, lerpBody } from '../view/looks.js';
import { attachSkin } from '../view/attachSkin.js';
import { SUN } from '../view/scene.js';
import { PAL } from '../view/Effects.js';
import { $ } from './dom.js';
import { phone, renderer, scene, cam, sim, world, truck, humans, me, S, va, puppets } from './stage.js';
import { balls, bowR, guns } from './items.js';
import { back, got, send, opened, local, applyInfo } from './remote.js';
import { ac, SB, SP, play, LP, MOT, audio } from './sound.js';
import { EV, events } from './events.js';
import { fx, sk, shake, QK, quake } from './feel.js';
import { look, press, setArm, modes, blast, syncBalls, ballAt, ram, setDebug, setTool, view, input } from './input.js';
import { foc, key, stick, pl } from './controls.js';
import { syncLab, startTest } from './testLab.js';
import { setShadows, resQ, setRes, applyRes, pf, showPerf, render, HL, hs, note, hitch, perf, cast, setLite } from './quality.js';
import { looks, playHud } from './hud.js';
import { sp, spFree, spark, ropeG, rope, dotM, pyres, wires, beam, heavyFx } from './effects.js';
import { drawDebug, plot } from './debugDraw.js';
import { VCAM, vk, vehMe, lap, lapTick, vehCam } from './driving.js';
import { seaDraw, vehFx } from './vehicleFx.js';
import { film, filmCam } from './director.js';
import { jetFx, jetR } from './jetFx.js';
import { webFx, webR, webC } from './webFx.js';
import { phoneFx } from './phoneFx.js';
import { talkFx, talking } from './talk.js';
import { gs } from './state.js';

Object.assign(window, { game: { world, me, humans, truck, TUNE, sim, scene, cam, renderer, frame: t => frame(t), attachSkin: (root, map) => { const k = attachSkin(me, root, map); scene.add(root); puppets[0].use(k); return k; } } }); // для консолі

// скільки тіків порахувати: у потоці — попросити й показати останній готовий знімок, інакше порахувати тут
let alpha = 1;
const advance = dt => {
  if (gs.remote) {
    gs.waitT += dt; if (gs.waitT > (gs.remote.ready ? 3 : 8)) local('немає відповіді');
    else {
      if (gs.remote.ready) { let n = 0; while (acc >= DT / 2 && n < 7) { n++; acc -= DT; } if (acc > DT) acc = 0; const bufs = back.splice(0); gs.remote.postMessage({ n, c: gs.ts < 0.9 ? 1 : 2, in: input(), view: view(), cmds: gs.cmds, bufs, dbg: gs.debug }, bufs); gs.cmds = []; } else acc = Math.min(acc, 7 * DT);
      if (!gs.clock && got.length) { gs.clock = new Clock(); gs.clock.rt = gs.tB = got[0].t - got[0].n; } // знімки чекають свого часу; події звучать разом із кадром, якому належать
      if (gs.clock) { const o = gs.clock.rt, st = dt * gs.ts / DT, t = gs.clock.frame(st, got.length ? got[got.length - 1].t : gs.tB); if (t - o < st * 0.25) { gs.froze++; if (gs.frames > 90) note('фізика', gs.wms); } while (got.length && t > gs.tB) { const m = got.shift(); sim.read(new Float32Array(m.buf), m.n * DT); gs.tA = gs.tB; gs.tB = m.t; applyInfo(m.info); events(m.ev); back.push(m.buf); } alpha = gs.tB > gs.tA ? clamp((t - gs.tA) / (gs.tB - gs.tA), 0, 1) : 1; }
      pf.phys += gs.wms; gs.wms = 0; return; }
  }
  sim.in = input(); sim.view = view(); let n = 0; while (acc >= DT && n < 7) { n++; acc -= DT; } if (acc > DT) acc = 0; pf.ticks += n; pf.phys += sim.run(n); alpha = sim.mix(clamp(acc / DT, 0, 1)); const L = sim.ev; sim.ev = []; events(L);
};

// ---- кадр
let calmQ = -1;
let acc = 0;
gs.last = performance.now();
let slowF = 0;
let sub_ = '';
let subT = 0;

function frame(now, force) {
  const js0 = performance.now(), gap = now - gs.last, dt = force || Math.min(0.05, gap / 1000); gs.last = now; if (!force) hitch(gap); hs.rz = resQ; film.hands = pl.A > 0.2 || !!(pl.aim || pl.fire || pl.wh || gs.drag); gs.tsB += ((gs.slow ? 0.2 : pl.wh ? 0.3 : 1) - gs.tsB) * Math.min(1, dt * 10); gs.ts = Math.min(gs.tsB, film.time(dt)); acc += dt * gs.ts; pf.want += (gs.last - (pf.seen || gs.last)) * 0.12 * gs.ts; pf.seen = gs.last; advance(dt); syncBalls(); const a = alpha, sdt = dt * gs.ts; S.t.value += sdt;
  looks(a, sdt); guns.update(a); if (gs.remote) for (const h of humans) if (h.nm.fire && !h.off) { sim.shapes(); break; } for (const o of S.viz) { const { b, m, u } = o; if (u) u.value -= b.v[2] * sdt; const p = b.p, q = b.q, c = b.p0, d = b.q0, k = o.k || (m.matrixAutoUpdate = m.matrixWorldAutoUpdate = false, o.k = [NaN, 0, 0, 0, 0, 0, 0]); if (k[0] === p[0] && k[1] === p[1] && k[2] === p[2] && k[3] === q[0] && k[4] === q[1] && k[5] === q[2] && k[6] === q[3] && c[0] === p[0] && c[1] === p[1] && c[2] === p[2] && d[0] === q[0] && d[1] === q[1] && d[2] === q[2]) { if (o.done) continue; o.done = true; } else o.done = false; k[0] = p[0]; k[1] = p[1]; k[2] = p[2]; k[3] = q[0]; k[4] = q[1]; k[5] = q[2]; k[6] = q[3]; lerpBody(b, a, m.position, m.quaternion); m.updateMatrix(); m.matrixWorld.copy(m.matrix); for (const x of m.children) { if (x.matrixAutoUpdate) { x.updateMatrix(); x.matrixAutoUpdate = false; } x.updateMatrixWorld(true); } for (const x of o.box) S.dyn.setMatrixAt(x.di, x.matrixWorld); if (o.box.length) S.dyn.instanceMatrix.needsUpdate = true; } /* нерухоме не перераховується; саме так, а не двома скісними: далі в цьому ж рядку живе код */ heavyFx(sdt, a); jetFx(sdt, a); webFx(sdt, a); phoneFx(sdt, a); fx.update(sdt, world.humans, renderer.domElement.height * 1.0); for (let i = balls.length - 1; i >= 0; i--) { const { b, m } = balls[i]; if (b.dead) { scene.remove(m); balls.splice(i, 1); } else { lerpBody(b, a, m.position, m.quaternion); if (b.kind === 3 && sdt > 0.002) { const v = b.v, R = Math.random, p = m.position; for (let k = 0; k < 6; k++) { const u = (k + R()) * sdt / 6 + 0.006; fx.emit(p.x - v[0] * u, p.y - v[1] * u, p.z - v[2] * u, (R() - 0.5) * 0.7, 0.25 + R() * 0.3, (R() - 0.5) * 0.7, 0.7 + R() * 0.8, 0.12, 0.75, PAL.smoke, 0.34, -0.1, 1.5); if (k < 3) fx.emit(p.x - v[0] * u * 0.5, p.y - v[1] * u * 0.5, p.z - v[2] * u * 0.5, 0, 0, 0, 0.07, 0.2, 0.08, PAL.fire, 1); } fx.light.position.copy(p); fx.light.distance = 9; fx.flash = Math.max(fx.flash, 18); } else if ((b.kind === 1 || b.kind === 4) && sdt > 0.002) { const v = b.v, l = hyp(v[0], v[1], v[2]); if (l > 4) for (let k = 0; k < 3; k++) { const u = k * sdt / 3; fx.emit(m.position.x - v[0] * u, m.position.y - v[1] * u, m.position.z - v[2] * u, v[0] * 0.05, 0.1, v[2] * 0.05, 0.3, 0.05, 0.11, PAL.smoke, 0.10, 0, 2); } } } }
  va.draw(a); vehFx(sdt, dt); lapTick(sdt); seaDraw(a, dt); va.cull(cam);
  // камера: м'яко їде за грудьми, не заходить у стіни
  const C = me.b[CHEST]; lerpBody(C, a, _v1, _q1); if (vk.v = vehMe()) { lerpBody(vk.v.b, a, _v1, vk.q); _v1.y += VCAM[vk.v.ki][0]; } const lying = /fall|down|getup|kneel/.test(me.state), ty = lying ? Math.max(_v1.y, me.gy + 0.55) : _v1.y - 0.02, k = 1 - Math.exp(-dt * lerp(9, 18, Math.max(pl.A, vk.k, webC.k))), ky = 1 - Math.exp(-dt * lerp(5, 12, Math.max(pl.A, webC.k))); foc.x += (_v1.x - foc.x) * k; foc.z += (_v1.z - foc.z) * k; foc.y += (ty - foc.y) * ky; gs.idle += dt; const P_ = playHud(dt), mv = hyp(me.want[0], me.want[1]); if (gs.idle > (P_ ? 2.4 : 1.4) && mv > 0.5 && !gs.drag && !(P_ && (pl.lock || pl.soft || pl.A > 0.1 || pl.fire))) { const d = wrapPi(me.yaw - gs.cy); if (Math.abs(d) < 2.5) gs.cy += d * Math.min(1, dt * (stick.id >= 0 ? 1.5 : 0.7)); }
  vehCam(dt, a); const cq = gs.cp - pl.kick, cx = Math.cos(cq), dir = V(-Math.sin(gs.cy) * cx, Math.sin(cq), -Math.cos(gs.cy) * cx).slice(), wide = cam.aspect > 1.1, A = pl.A; let side = P_ ? wide ? lerp(0.36, 0.5, A) : lerp(0.10, 0.32, A) : wide ? 0.28 : 0; /* лук високий і тримається попереду: камера відходить далі вбік і вгору, щоб ні він, ні руки не затуляли ціль */ const bw = pl.bwA = lerp(pl.bwA || 0, P_ && me.bow !== null && ARMS[pl.w].mode === 'bow' ? 1 : 0, 1 - Math.exp(-dt * 8)), Ab = A * bw; side += Ab * (wide ? 0.30 : 0.12); side *= 1 - vk.k; const up = lerp((P_ ? wide ? lerp(0.30, 0.24, A) : lerp(0.42, 0.28, A) : 0.12) + Ab * (wide ? 0.16 : 0.26), vk.u, vk.k), cdA = lerp(gs.cd, Math.min(gs.cd, lerp(1.9, 2.3, bw)), A) + vk.d * vk.k + webC.d * (1 - A) + webC.w;
  if (side > 0.02) { const h = world.ray(V(foc.x, foc.y + up, foc.z), V(-Math.cos(gs.cy), 0, Math.sin(gs.cy)), side + 0.2, { staticOnly: true }); if (h) side = Math.max(0, h.t - 0.2); } const fo = V(foc.x - Math.cos(gs.cy) * side, foc.y + up, foc.z + Math.sin(gs.cy) * side).slice(), hit = world.ray(fo, dir, cdA + 0.3, { staticOnly: true }); { const f = (innerWidth < innerHeight ? 66 : 55) * (1 - 0.24 * A) + (pl.fv || 0) + vk.f + webC.f; if (Math.abs(f - cam.fov) > 0.02) { cam.fov = f; cam.updateProjectionMatrix(); } } const want = hit ? Math.max(0.7, hit.t - 0.25) : cdA; gs.cdNow += (want - gs.cdNow) * (want < gs.cdNow ? 1 - Math.exp(-dt * (hit ? 25 : 14)) : 1 - Math.exp(-dt * (P_ ? 7 : 4))); cam.position.set(fo[0] + dir[0] * gs.cdNow, Math.max(fo[2] + dir[2] * gs.cdNow < QUAY ? WATER + 0.3 + waveY(fo[0] + dir[0] * gs.cdNow, fo[2] + dir[2] * gs.cdNow) : 0.15, fo[1] + dir[1] * gs.cdNow), fo[2] + dir[2] * gs.cdNow); cam.lookAt(fo[0], fo[1], fo[2]); { const n = clamp(gs.cdNow * 0.08, 0.08, 0.5); if (Math.abs(cam.near - n) > 0.02) { cam.near = n; cam.updateProjectionMatrix(); } } if (P_) { cam.getWorldDirection(_v2); pl.R = { o: cam.position.toArray(), d: _v2.toArray() }; } shake(sdt); filmCam(dt, a); SP.tick(dt); talkFx(dt, a);
  { const g = 26 / 2048, sx = gs.cine ? film.at[0] : foc.x, sz = gs.cine ? film.at[2] : foc.z; S.sun.target.position.x = Math.round(sx / g) * g; S.sun.target.position.z = Math.round(sz / g) * g; S.sun.target.position.y = 0; S.sun.position.copy(SUN).multiplyScalar(38).add(S.sun.target.position); }
  for (let i = sp.length - 1; i >= 0; i--) { const q = sp[i]; q.t += dt; q.m.scale.setScalar(1 + q.t * 9); q.m.material.opacity = 1 - q.t / 0.28; if (q.t > 0.28) { q.m.visible = false; sp.splice(i, 1); spFree.push(q); } }
  { const g = gs.remote ? gs.info && gs.info.drag : sim.drag; rope.visible = dotM.visible = !!(gs.drag && g && g.a); if (rope.visible) { ropeG.attributes.position.array.set([...g.a, ...g.t]); ropeG.attributes.position.needsUpdate = true; dotM.position.set(...g.a); } }
  if (gs.debug) drawDebug(); if (!$('panel').hidden && gs.frames % 2 === 0) plot();
  if (me.sub !== sub_ && (subT > 0.16 || me.sub === '')) { sub_ = me.sub; subT = 0; $('state').textContent = sub_.charAt(0).toUpperCase() + sub_.slice(1); } subT += dt; if (TUNE.mortal) $('hp').style.transform = `scaleX(${clamp(me.nm.health, 0, 1).toFixed(3)})`; if (gs.frames % 6 === 0) { const q = Math.round(me.calm * 100); if (q !== calmQ) { calmQ = q; const st = $('calm').style; st.transform = 'scaleX(' + q / 100 + ')'; st.background = q < 35 ? '#c8412d' : q < 75 ? '#e0a126' : '#1f6f78'; } }
  if (gs.frames % 12 === 0) syncLab(); if (resQ) applyRes(); const rd0 = performance.now(); render(); hs.rd = performance.now() - rd0; pf.draw += hs.rd; hs.js = performance.now() - js0; gs.frames++;
  if (!force) perf(now);
}
Object.assign(window.game, { talking, heavy: { webR, webC, jetR, bowR, pyres, wires, beam, QK, quake, LP, MOT, SP, lap, lapTick, RACE, trackAt }, fx, SB, play, sk, balls, audio, ac: () => ac, guns, EV, pl, press, look, setArm, modes, camera: () => ({ cy: gs.cy, cp: gs.cp, A: pl.A, p: cam.position.toArray(), fov: cam.fov }), TESTS, spark, renderer, scene, setLite, setRes, setShadows, showPerf, wakeAll: () => sim.wakeAll(), cast: n => { gs.crowdN = n; gs.picked = true; cast(); }, sim, send, local, remote: () => gs.remote, info: () => gs.info, humans, world, startTest, blast, frame, setDebug, setTool, ballAt, ram, film, view: (y, p, d) => { gs.cy = y; gs.cp = p; gs.cd = gs.cdNow = d; foc.set(me.com[0], me.com[1] + 0.2, me.com[2]); }, key });
{ const hid = []; scene.traverse(o => { if (!o.visible) { hid.push(o); o.visible = true; } }); try { renderer.compile(scene, cam); const cull = [], cnt = []; scene.traverse(o => { if (o.frustumCulled) { cull.push(o); o.frustumCulled = false; } if (o.isInstancedMesh && !o.count) { cnt.push(o); o.count = 1; } }); const g = fx.g, vp = renderer.getViewport(new THREE.Vector4()); g.setDrawRange(0, 1); renderer.setViewport(0, 0, 8, 8); renderer.render(scene, cam); renderer.setViewport(vp); g.setDrawRange(0, 0); for (const o of cull) o.frustumCulled = true; for (const o of cnt) o.count = 0; } catch (e) { } for (const o of hid) o.visible = false; } // шейдери зібрано заздалегідь: перший постріл не смикає кадр
cast();
setTool('play');
if (gs.remote && !gs.remote.ready) $('loadmsg').textContent = 'Розминаю стікманів…'; else opened(); // картинка готова, а потік ще прогріває код
if (!/[#&]test/.test(location.hash)) { const D = []; let was = 0, skip = 1, c = 0; renderer.setAnimationLoop(t => { if (phone) { D.push(t - was); was = t; if (D.length > 60) { D.sort((a, b) => a - b); const k = D[30] > 2 && D[30] < 9.5 ? Math.round(16.67 / D[30]) : 1; if (k !== skip) { skip = k; hs.G.length = HL.length = 0; hs.T = 16.7; } D.length = 0; } if (skip > 1 && ++c % skip) return; } frame(t); }); }
