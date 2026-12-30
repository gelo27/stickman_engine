// @ клас Strip: стрічка (дріт, розряд)
import * as THREE from 'three';

// стрічка, що завжди повернута до камери: дріт тейзера, розряд, промінь гравіпушки
export class Strip {
  constructor(scene, n, color, op) { this.n = n; this.P = new Float32Array(n * 6); const g = this.g = new THREE.BufferGeometry(), I = []; for (let i = 0; i < n - 1; i++) { const a = i * 2; I.push(a, a + 1, a + 2, a + 1, a + 3, a + 2); } g.setAttribute('position', new THREE.BufferAttribute(this.P, 3).setUsage(THREE.DynamicDrawUsage)); g.setIndex(I); const m = this.m = new THREE.Mesh(g, new THREE.MeshBasicMaterial({ color, transparent: true, opacity: op, depthWrite: false, side: THREE.DoubleSide, toneMapped: false })); m.visible = false; m.frustumCulled = false; m.renderOrder = 6; scene.add(m); this.q = [0, 0, 0]; this.r = [0, 0, 0]; }
  draw(at, w, cam) { const P = this.P, n = this.n, q = this.q, r = this.r, c = cam.position; at(0, q); for (let i = 0; i < n; i++) { if (i < n - 1) at(i + 1, r); const a = i < n - 1 ? q : this.l, b = r, dx = b[0] - a[0], dy = b[1] - a[1], dz = b[2] - a[2], ex = q[0] - c.x, ey = q[1] - c.y, ez = q[2] - c.z; let x = dy * ez - dz * ey, y = dz * ex - dx * ez, z = dx * ey - dy * ex; const l = (Math.sqrt(x * x + y * y + z * z) || 1) / (typeof w === 'function' ? w(i / (n - 1)) : w), o = i * 6; x /= l; y /= l; z /= l; P[o] = q[0] + x; P[o + 1] = q[1] + y; P[o + 2] = q[2] + z; P[o + 3] = q[0] - x; P[o + 4] = q[1] - y; P[o + 5] = q[2] - z; if (i < n - 1) { (this.l || (this.l = [0, 0, 0]))[0] = q[0]; this.l[1] = q[1]; this.l[2] = q[2]; q[0] = r[0]; q[1] = r[1]; q[2] = r[2]; } } this.g.attributes.position.needsUpdate = true; this.m.visible = true; }
  hide() { this.m.visible = false; }
}
