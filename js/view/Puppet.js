// @ клас Puppet: тіла → кістки
import * as THREE from 'three';

export class Puppet { // «фізичні тіла -> кістки» для вбудованого стікмана
  constructor(scene, h, col) { this.h = h; this.scene = scene; this.col = new THREE.Color(col); this.col.dark = this.col.getHSL({}).l < 0.25; this.low = false; this.tb = Math.random() * 4; this.bl = 0; this.skin = null; }
  update(a, dt, crowd) {
    const h = this.h; if (this.skin) { this.skin.update(a); return; }
    this.tb -= dt; this.bl += ((this.tb < 0.12 ? 1 : 0) - this.bl) * Math.min(1, dt * 30); if (this.tb < 0) this.tb = 2 + Math.random() * 3.5; crowd.put(h, a, this.low, this.col, this.bl, h.stun > 0 ? 1 : 0);
  }
  use(skin) { if (this.skin) this.scene.remove(this.skin.root); this.skin = skin; }
}
