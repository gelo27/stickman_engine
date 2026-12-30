// @ кольори людей, lerpBody
import * as THREE from 'three';
import { lerp } from '../core/math.js';

export const LOOKS = [0xf2f0ea, 0xe0a126, 0xc8412d, 0x2a7f88, 0x2b3338, 0x7fa650, 0xd98c9a, 0x5a6fb0, 0xb7a58c];
export const _v1 = new THREE.Vector3(), _v2 = new THREE.Vector3(), _q1 = new THREE.Quaternion(), _q2 = new THREE.Quaternion(), _q3 = new THREE.Quaternion(), _one = new THREE.Vector3(1, 1, 1), _m1 = new THREE.Matrix4();
export function lerpBody(b, a, p, q) { p.set(lerp(b.p0[0], b.p[0], a), lerp(b.p0[1], b.p[1], a), lerp(b.p0[2], b.p[2], a)); q.set(b.q0[0], b.q0[1], b.q0[2], b.q0[3]).slerp(_q2.set(b.q[0], b.q[1], b.q[2], b.q[3]), a); }
