// @ звуковий потік
// Аудіопотік: змішує голоси всіх двигунів поблизу
import { Mix } from './Mix.js';

registerProcessor('motors', class extends AudioWorkletProcessor {
  constructor() { super(); this.m = new Mix(sampleRate); this.b = []; this.port.onmessage = e => this.m.set(e.data); }
  process(i, o) { for (let k = 0; k < o.length; k++) this.b[k] = o[k][0]; this.m.render(this.b, this.b[0].length); return true; }
});
