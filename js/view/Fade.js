// @ клас Fade: слід змінної ширини
import * as THREE from 'three';

// стрічка, обличчям до камери, в якої кожна точка має свою ширину (w(i, відстань до ока)) й непрозорість (a(i)); n — скільки точок зараз
export class Fade {
  constructor(scene, max, color) { const g = this.g = new THREE.BufferGeometry(), I = []; this.P = new Float32Array(max * 6); this.C = new Float32Array(max * 8).fill(1); for (let i = 0; i < max - 1; i++) { const a = i * 2; I.push(a, a + 1, a + 2, a + 1, a + 3, a + 2); } g.setAttribute('position', new THREE.BufferAttribute(this.P, 3).setUsage(THREE.DynamicDrawUsage)); g.setAttribute('color', new THREE.BufferAttribute(this.C, 4).setUsage(THREE.DynamicDrawUsage)); g.setIndex(I); const m = this.m = new THREE.Mesh(g, new THREE.MeshBasicMaterial({ color, vertexColors: true, transparent: true, depthWrite: false, side: THREE.DoubleSide, toneMapped: false, fog: false })); m.visible = false; m.frustumCulled = false; m.renderOrder = 6; scene.add(m); }
  draw(n, at, w, a, cam) {
    if (n < 2) return this.hide(); const P = this.P, C = this.C, c = cam.position; for (let i = 0; i < n; i++) { const q = at(i), A = at(Math.max(0, i - 1)), B = at(Math.min(n - 1, i + 1)), dx = B[0] - A[0], dy = B[1] - A[1], dz = B[2] - A[2], ex = q[0] - c.x, ey = q[1] - c.y, ez = q[2] - c.z; let x = dy * ez - dz * ey, y = dz * ex - dx * ez, z = dx * ey - dy * ex; const l = w(i, Math.sqrt(ex * ex + ey * ey + ez * ez)) / (Math.sqrt(x * x + y * y + z * z) || 1), o = i * 6; x *= l; y *= l; z *= l; P[o] = q[0] + x; P[o + 1] = q[1] + y; P[o + 2] = q[2] + z; P[o + 3] = q[0] - x; P[o + 4] = q[1] - y; P[o + 5] = q[2] - z; C[i * 8 + 3] = C[i * 8 + 7] = Math.max(0, a(i)); }
    this.g.setDrawRange(0, (n - 1) * 6); this.g.attributes.position.needsUpdate = this.g.attributes.color.needsUpdate = true; this.m.visible = true;
  }
  hide() { this.m.visible = false; }
}
