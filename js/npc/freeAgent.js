// @ проста воля, коли мозку немає
import { Z2 } from '../core/math.js';

export function freeAgent(h) { h.agent = null; h.foe = null; h.guard = false; h.gun = false; h.aim = null; h.pu = null; h.grab = false; h.look = null; h.want = Z2(); h.saving = null; h.noGrab = 0; h.release(); h.unseize(); h.unmount(); h.kdn = h.rsh = null; h.blk = false; }
