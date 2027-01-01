// @ стан керування: pl, key, stick
import * as THREE from 'three';
import { me } from './stage.js';

export const foc = new THREE.Vector3(me.com[0], 1.2, me.com[2]);

// ---- введення
export const key = {}, stick = { x: 0, y: 0, id: -1 }, tb = { run: false, grab: false, jump: false, down: false };
export const pl = { fire: false, aim: false, n: 0, t0: 0, A: 0, kick: 0, soft: false, lock: false, ask: false, askT: 0, got: false, box: false, raw: true, no: null, look: 0, sens: 1, R: null, hits: 0, hitT: 0, w: 0, wheel: 0, wh: false, wx: 0, wy: 0, ws: -1, fv: 0, ox: 0, oy: 0, tip: '' }; // намір гравця: тисне, цілиться, скільки разів натиснув
