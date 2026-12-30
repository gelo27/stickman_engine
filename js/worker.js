// @ тіло окремого потоку
import './engine.js';
import { WK } from './physics/wasm.js';
import { Sim } from './sim/Sim.js';

function simWorker() { // тіло окремого потоку: сам рахує короткими порціями (1/60 с) і після кожної віддає знімок; між порціями встигає почути свіже керування
  const sim = new Sim({ auto: true }); sim.w.lazy = true; const pool = [], ch = new MessageChannel(); let owe = 0, on = false, t = 0, C = 2, dbg = false, err = null, last = 0; const bad = x => { err = String(x && x.stack || x); };
  const go = () => {
    if (owe < C) { on = false; return; } owe -= C; t += C; last = 0; try { last = sim.run(C); } catch (x) { bad(x); }
    let b = pool.pop(); const need = Sim.size(sim.humans.length) * 4; if (!b || b.byteLength < need) b = new ArrayBuffer(need); sim.write(new Float32Array(b)); const ev = sim.ev; sim.ev = []; self.postMessage({ buf: b, t, n: C, ms: last, ev, info: sim.info(dbg), wasm: WK ? WK.name : '', err }, [b]); err = null;
    if (owe >= C) ch.port2.postMessage(0); else on = false;
  };
  ch.port1.onmessage = go; self.onmessage = e => {
    const m = e.data; for (const b of m.bufs) if (pool.length < 8) pool.push(b); sim.in = m.in; sim.view = m.view; dbg = m.dbg; C = m.c; for (const c of m.cmds) try { sim.cmd(...c); } catch (x) { bad(x); }
    owe = Math.min(owe + m.n, 6); if (!on && owe >= C) { on = true; go(); } // не встигає — світ сповільнюється, а не копить борг
  }; try { sim.warm(); } catch (x) { bad(x); } self.postMessage({ ready: true, wasm: WK ? WK.name : '', err });
}

simWorker();
