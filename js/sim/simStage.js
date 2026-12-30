// @ чи йде випробування
import { Sim } from './Sim.js';

Object.defineProperty(Sim.prototype, 'stage', { get() { return !!this.test && !this.test.T.life; } }); // випробування, де перехожі грають роль, а не живуть
