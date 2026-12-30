// Efek pertarungan: jejak bilah, percikan, gelombang tanah, peluru, api tanah. Semua dikolam, tanpa alokasi saat bertarung.
import * as THREE from 'three';
import { height } from './terrain.js';
import { Hantam } from './hantam.js';
const ADD = { transparent: true, depthWrite: false, blending: THREE.CustomBlending, blendSrc: THREE.OneFactor, blendDst: THREE.OneFactor, blendSrcAlpha: THREE.ZeroFactor, blendDstAlpha: THREE.OneFactor, side: THREE.DoubleSide };

export class Trail { // pita dari pangkal ke ujung bilah
  constructor(scene, rgb, n = 56) {
    this.n = n; this.pos = new Float32Array(n * 6); this.age = new Float32Array(n * 2); this.uv = new Float32Array(n * 2); for (let i = 0; i < n; i++) this.uv[i * 2 + 1] = 1; this.h = []; this.on = 0;
    const g = this.g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(this.pos, 3)); g.setAttribute('a', new THREE.BufferAttribute(this.age, 1)); g.setAttribute('e', new THREE.BufferAttribute(this.uv, 1)); const ix = []; for (let i = 0; i < n - 1; i++) { const a = i * 2; ix.push(a, a + 1, a + 3, a, a + 3, a + 2); } g.setIndex(ix);
    this.m = new THREE.Mesh(g, new THREE.ShaderMaterial({ ...ADD, uniforms: { c: { value: new THREE.Vector3(...rgb) } }, vertexShader: 'attribute float a,e; varying float vA,vE; void main(){ vA=a; vE=e; gl_Position=projectionMatrix*viewMatrix*vec4(position,1.); }', fragmentShader: 'varying float vA,vE; uniform vec3 c; float h(float n){ return fract(sin(n*91.7)*4375.); } void main(){ float in0=mix(.86,.30,vA*vA); float k=pow(vA,1.5)*smoothstep(in0,1.,vE); float s=.35+.65*h(floor(vE*44.)); vec3 q=c*k*s*(.4+.9*vE)+vec3(1.8,1.5,2.4)*pow(vE,22.)*vA; gl_FragColor=vec4(q,0.); }' }));
    this.m.frustumCulled = false; this.m.visible = false; scene.add(this.m);
  }
  update(dt, a, b, on) { // sampel per bingkai dihaluskan Catmull-Rom supaya busur tetap bulat di 30 fps
    const H = this.h; for (const s of H) s.t -= dt * (this.laju || 5.2); while (H.length && H[H.length - 1].t <= 0) H.pop();
    if (on) { const s = H.length >= 14 ? H.pop() : { a: new THREE.Vector3(), b: new THREE.Vector3(), t: 1 }; s.a.copy(a); s.b.copy(b); s.t = 1; H.unshift(s); }
    const L = H.length; this.m.visible = L > 1; if (L < 2) return; const cr = (p, q, r, s, u) => .5 * (2 * q + (r - p) * u + (2 * p - 5 * q + 4 * r - s) * u * u + (3 * q - p - 3 * r + s) * u * u * u);
    for (let i = 0; i < this.n; i++) { const f = i / (this.n - 1) * (L - 1), k = Math.min(L - 2, Math.floor(f)), u = f - k, P = [H[Math.max(0, k - 1)], H[k], H[k + 1], H[Math.min(L - 1, k + 2)]]; for (const [o, n] of [[0, 'a'], [3, 'b']]) ['x', 'y', 'z'].forEach((c, d) => { this.pos[i * 6 + o + d] = cr(P[0][n][c], P[1][n][c], P[2][n][c], P[3][n][c], u); }); this.age[i * 2] = this.age[i * 2 + 1] = Math.max(0, H[k].t + (H[k + 1].t - H[k].t) * u); }
    this.g.attributes.position.needsUpdate = this.g.attributes.a.needsUpdate = true;
  }
}

export class FX {
  constructor(scene, dpH, hemat) {
    this.h = new Hantam(scene, dpH, hemat); this.scene = scene; const N = this.N = 420; this.i = 0; this.p = new Float32Array(N * 3); this.v = new Float32Array(N * 3); this.c = new Float32Array(N * 3); this.l = new Float32Array(N * 2); this.gr = new Float32Array(N);
    const g = this.g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(this.p, 3)); g.setAttribute('col', new THREE.BufferAttribute(this.c, 3)); g.setAttribute('life', new THREE.BufferAttribute(this.l, 2));
    this.pts = new THREE.Points(g, new THREE.ShaderMaterial({ ...ADD, uniforms: { uH: dpH }, vertexShader: 'attribute vec3 col; attribute vec2 life; varying vec3 vC; uniform float uH; void main(){ vC=col*life.x; vec4 m=viewMatrix*vec4(position,1.); gl_Position=projectionMatrix*m; gl_PointSize=life.x>0.?clamp(life.y*uH/-m.z,1.5,60.):0.; }', fragmentShader: 'varying vec3 vC; void main(){ float d=length(gl_PointCoord-.5)*2.; float k=max(0.,1.-d); gl_FragColor=vec4(vC*k*k,0.); }' })); this.pts.frustumCulled = false; scene.add(this.pts);
    // gelombang di tanah
    this.rings = Array.from({ length: 9 }, () => { const q = new THREE.PlaneGeometry(2, 2, 20, 20).rotateX(-Math.PI / 2), m = new THREE.Mesh(q, new THREE.ShaderMaterial({ ...ADD, uniforms: { k: { value: 0 }, c: { value: new THREE.Vector3() }, warn: { value: 0 } }, vertexShader: 'varying vec2 p; void main(){ p=position.xz; gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.); }', fragmentShader: 'varying vec2 p; uniform float k,warn; uniform vec3 c; void main(){ float r=length(p); if(r>1.) discard; float a=atan(p.y,p.x); float e=.5+.5*sin(a*23.+sin(a*7.)*4.); float w=warn>.5? smoothstep(.93,.98,r)*.8+step(r,k)*.16+smoothstep(.03,.0,abs(r-k))*.5 : smoothstep(.16,.0,abs(r-k))*(1.-k)*(.75+.25*e); gl_FragColor=vec4(c*w,0.); }' })); m.visible = false; m.frustumCulled = false; scene.add(m); return { m, t: 0, d: 1 }; });
    // tombak cahaya
    const bg = new THREE.ConeGeometry(.055, 1.3, 6).rotateX(Math.PI / 2); this.bolts = Array.from({ length: 16 }, () => { const m = new THREE.Mesh(bg, new THREE.MeshBasicMaterial({ color: new THREE.Color(9, 5.5, 1.8) })); m.visible = false; scene.add(m); return { m, v: new THREE.Vector3(), t: 0, foe: null }; });
    this.light = new THREE.PointLight(0xffffff, 0, 9, 1.8); scene.add(this.light);
  }
  one(x, y, z, vx, vy, vz, r, g, b, size, life, grav = 6) { const i = this.i = (this.i + 1) % this.N, k = i * 3; this.p[k] = x; this.p[k + 1] = y; this.p[k + 2] = z; this.v[k] = vx; this.v[k + 1] = vy; this.v[k + 2] = vz; this.c[k] = r; this.c[k + 1] = g; this.c[k + 2] = b; this.l[i * 2] = 1; this.l[i * 2 + 1] = size; this.gr[i] = grav; this.dec = this.dec || new Float32Array(this.N); this.dec[i] = 1 / life; }
  burst(p, n, sp, rgb, size = .05, life = .5, grav = 7) { for (let i = 0; i < n; i++) { const a = Math.random() * 6.283, u = Math.random() * 2 - .7, s = sp * (.3 + Math.random()); this.one(p.x, p.y, p.z, Math.cos(a) * s, u * s * .8, Math.sin(a) * s, ...rgb, size * (.5 + Math.random()), life * (.5 + Math.random()), grav); } }
  flash(p, rgb, k) { this.light.position.copy(p); this.light.color.setRGB(...rgb); this.light.intensity = k; }
  ring(p, R, rgb, d = .55, warn = false) { const o = this.rings.find((q) => !q.m.visible) || this.rings[0]; o.m.visible = true; o.t = 0; o.d = d; o.m.material.uniforms.warn.value = warn ? 1 : 0; o.m.material.uniforms.k.value = 0; o.m.material.uniforms.c.value.set(...rgb); o.m.position.copy(p); o.m.scale.set(R, 1, R); const a = o.m.geometry.attributes.position; for (let i = 0; i < a.count; i++) a.setY(i, height(p.x + a.getX(i) * R, p.z + a.getZ(i) * R) - p.y + .16); a.needsUpdate = true; return o; }
  bolt(from, to, sp, foe, { rgb = [1, .5, .2], size = 1, fat = 1, grav = 0 } = {}) { /* grav > 0: melambung */ const b = this.bolts.find((q) => !q.m.visible); if (!b) return; b.m.visible = true; b.m.position.copy(from); b.v.subVectors(to, from).normalize().multiplyScalar(sp); b.m.lookAt(b.m.position.x + b.v.x, b.m.position.y + b.v.y, b.m.position.z + b.v.z); b.t = 3; b.foe = foe; b.rgb = rgb; b.grav = grav; if (grav) { const d = Math.hypot(to.x - from.x, to.z - from.z), T = d / sp; b.v.set((to.x - from.x) / T, (to.y - from.y) / T + grav * T / 2, (to.z - from.z) / T); } b.m.material.color.setRGB(rgb[0] * 3.4 + .15, rgb[1] * 3.4 + .15, rgb[2] * 3.4 + .15); b.m.scale.set(size * fat, size * fat, size); return b; }
  update(dt, onBolt) {
    this.h.update(dt);
    for (let i = 0; i < this.N; i++) { if (this.l[i * 2] <= 0) continue; const k = i * 3; this.l[i * 2] = Math.max(0, this.l[i * 2] - dt * this.dec[i]); this.v[k + 1] -= this.gr[i] * dt; const f = Math.exp(-dt * 1.8); for (let j = 0; j < 3; j++) { this.v[k + j] *= f; this.p[k + j] += this.v[k + j] * dt; } }
    for (const n of ['position', 'col', 'life']) this.g.attributes[n].needsUpdate = true;
    for (const o of this.rings) if (o.m.visible) { o.t = Math.min(1, o.t + dt / o.d); const warn = o.m.material.uniforms.warn.value; o.m.material.uniforms.k.value = warn ? o.t : 1 - (1 - o.t) ** 2.4; if (o.t >= 1) o.m.visible = false; }
    for (const b of this.bolts) if (b.m.visible) { b.v.y -= b.grav * dt; b.m.position.addScaledVector(b.v, dt); b.t -= dt; const p = b.m.position, c = b.rgb; if (b.grav) b.m.lookAt(p.x + b.v.x, p.y + b.v.y, p.z + b.v.z); this.one(p.x, p.y, p.z, 0, .2, 0, c[0] * 2.4, c[1] * 2.4, c[2] * 2.4, .07, .34, 0); if (b.t < 0 || p.y < height(p.x, p.z) || onBolt?.(b)) { b.m.visible = false; this.burst(p, 12, 3, c.map((x) => x * 3), .06, .4); if (b.grav) this.ring(p, 1.2, c.map((x) => x * 2.4), .4); } }
    this.light.intensity *= Math.exp(-dt * 11);
  }
  clear() { this.h.clear(); this.l.fill(0); for (const o of [...this.rings, ...this.bolts]) o.m.visible = false; }
}

export class Petals { // kelopak merah beterbangan mengitari kamera
  constructor(scene, n, time) { const g = new THREE.InstancedBufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute([-.5, 0, 0, 0, .28, .10, .5, 0, 0, 0, -.28, .10], 3)); g.setIndex([0, 1, 2, 0, 2, 3]); const s = new Float32Array(n * 4); for (let i = 0; i < s.length; i++) s[i] = Math.random(); g.setAttribute('s', new THREE.InstancedBufferAttribute(s, 4)); g.instanceCount = n;
    this.m = new THREE.Mesh(g, new THREE.ShaderMaterial({ side: THREE.DoubleSide, uniforms: { uTime: time, uSun: { value: new THREE.Vector3(1, .3, 0) } }, vertexShader: `attribute vec4 s; uniform float uTime; varying float vL; varying vec3 vC; void main(){ vec3 b=vec3(24.,7.,24.); vec3 v=vec3(1.1+s.w*.8,-.32-s.x*.25,.5+s.y*.5); vec3 p=s.xyz*b+v*uTime+vec3(sin(uTime*1.3+s.w*40.)*.5,sin(uTime*2.1+s.x*30.)*.25,cos(uTime*1.1+s.y*50.)*.5); vec3 o=cameraPosition; p=mod(p-o,b)-b*.5+o; p.y+=1.2; float a=uTime*(1.5+s.x*3.)+s.w*30., c=uTime*(1.+s.y*2.)+s.z*20.; vec3 q=position*(.035+.04*s.w); q=vec3(q.x*cos(a)-q.y*sin(a),q.x*sin(a)+q.y*cos(a),q.z); q=vec3(q.x,q.y*cos(c)-q.z*sin(c),q.y*sin(c)+q.z*cos(c)); vL=.55+.6*abs(sin(c)); vC=mix(vec3(.42,.05,.09),vec3(.75,.24,.30),s.z); gl_Position=projectionMatrix*viewMatrix*vec4(p+q,1.); }`, fragmentShader: 'varying float vL; varying vec3 vC; void main(){ gl_FragColor=vec4(vC*vL,1.); }' })); this.m.frustumCulled = false; scene.add(this.m); }
}
