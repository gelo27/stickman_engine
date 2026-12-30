// @ клас Gunman: стрілець для випробувань
import { Z2 } from '../core/math.js';
import { ABD, CHEST, UARM, THIGH } from '../human/rig.js';

export class Gunman { constructor(h, foe, o = {}) { this.h = h; this.foe = foe; this.o = { n: 9, wait: 0.9, ...o }; h.gun = true; this.t = this.o.wait; h.agent = this; } update(dt) { const h = this.h, f = this.foe; h.want = Z2(); if (h.nm.dead || f.nm.dead) { h.aim = null; return; } h.aim ||= { h: f, shots: 0 }; this.t -= dt; if (this.t < 0 && this.o.n > 0 && h.stun <= 0) { this.t = 0.5 + Math.random() * 0.9; this.o.n--; h.aim.part = Math.random() < 0.7 ? CHEST : [ABD, THIGH, UARM][Math.random() * 3 | 0]; h.aim.shots = 1; } } }
