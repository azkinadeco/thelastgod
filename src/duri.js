// Duri tulang Gru: mencuat dari tanah, bertahan sebentar, lalu tenggelam lagi. Satu InstancedMesh.
import * as THREE from 'three';
import { NOISE } from './foes.js';
const N = 72, M = new THREE.Matrix4(), Q = new THREE.Quaternion(), P = new THREE.Vector3(), S = new THREE.Vector3(), E = new THREE.Euler();
export class Duri {
  constructor(scene) {
    const g = new THREE.CylinderGeometry(.004, .13, 1, 7, 8, true).translate(0, .5, 0), p = g.attributes.position; for (let i = 0; i < p.count; i++) { const y = p.getY(i); p.setX(i, p.getX(i) + .16 * y * y); } g.computeVertexNormals();
    const m = new THREE.MeshStandardMaterial({ color: 0xcabda2, roughness: .6 }); m.onBeforeCompile = (s) => { s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nvarying vec3 vO;').replace('#include <begin_vertex>', '#include <begin_vertex>\nvO=position;'); s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\nvarying vec3 vO; ' + NOISE).replace('#include <color_fragment>', 'diffuseColor.rgb*=mix(vec3(.30,.24,.26),vec3(1.),smoothstep(.2,.65,ns(vO*vec3(30.,9.,30.))));'); s.fragmentShader = s.fragmentShader.replace('#include <opaque_fragment>', 'outgoingLight+=vec3(.5,.10,1.4)*smoothstep(.42,.0,vO.y);\n#include <opaque_fragment>'); };
    this.m = new THREE.InstancedMesh(g, m, N); this.m.frustumCulled = false; this.m.castShadow = true; this.m.visible = false; scene.add(this.m); this.a = Array.from({ length: N }, () => ({ t: 9, x: 0, y: 0, z: 0, s: 1, q: new THREE.Quaternion() })); this.i = 0; for (let i = 0; i < N; i++) this.m.setMatrixAt(i, M.makeScale(0, 0, 0));
  }
  at(q, r) { this.m.visible = true; for (let k = 0; k < 6; k++) { const d = this.a[this.i++ % N], u = k / 6 * 6.28 + Math.random(), l = k ? r * (.35 + Math.random() * .45) : 0; d.t = -Math.random() * .06; d.x = q.x + Math.cos(u) * l; d.z = q.z + Math.sin(u) * l; d.y = q.y - .08; d.s = (k ? .55 + Math.random() * .5 : 1.35) * r; d.q.setFromEuler(E.set(Math.sin(u) * (k ? .45 : .1), Math.random() * 6.28, -Math.cos(u) * (k ? .45 : .1))); } }
  update(dt) { if (!this.m.visible) return; let on = false; this.a.forEach((d, i) => { if (d.t > 1.6) return; d.t += dt; const t = d.t, k = t <= 0 ? 0 : t < .09 ? 1.12 * t / .09 : t < .16 ? 1.12 - .12 * (t - .09) / .07 : t < .95 ? 1 : Math.max(0, 1 - (t - .95) / .6); on = true; this.m.setMatrixAt(i, M.compose(P.set(d.x, d.y, d.z), d.q, S.set(d.s * Math.min(1, k * 2), d.s * k, d.s * Math.min(1, k * 2)))); }); this.m.instanceMatrix.needsUpdate = true; this.m.visible = on; }
  clear() { for (const d of this.a) d.t = 9; this.m.visible = false; for (let i = 0; i < N; i++) this.m.setMatrixAt(i, M.makeScale(0, 0, 0)); }
}
