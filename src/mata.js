// Mata biru api Zero sesudah gigitan Rahang: iris menyala (uApi di dioz.js) dan lidah api yang tertiup ke belakang dari ujung mata.
import * as THREE from 'three';
import { time } from './atmosphere.js';
import { damp } from './motion.js';
const FS = `varying vec2 v; uniform float time,k,s; float h(vec2 p){ return fract(sin(dot(p,vec2(127.1,311.7)))*43758.5); } float n(vec2 p){ vec2 i=floor(p),f=fract(p); f=f*f*(3.-2.*f); return mix(mix(h(i),h(i+vec2(1,0)),f.x),mix(h(i+vec2(0,1)),h(i+vec2(1,1)),f.x),f.y); }
void main(){ float x=v.x, y=(v.y-.32)*2.; float w=n(vec2(x*4.-time*5.+s*9.,y*3.))-.5, w2=n(vec2(x*9.-time*9.+s*5.,y*6.+4.))-.5; float c=.62*x*x+.30*w*x+.12*w2*x; float t=mix(.13,.02,pow(x,.7))*(1.+.7*w); float g=exp(-pow(abs(y-c)/max(t,.006),2.)); float c2=.15*x+.95*x*x*(.7+.5*n(vec2(time*3.+s,2.))); g+=.55*exp(-pow(abs(y-c2-.14*w)/max(t*.6,.005),2.))*smoothstep(.05,.25,x)*smoothstep(.72,.35,x);
 g*=smoothstep(1.,.45,x+.25*w)*smoothstep(0.,.05,x); float o=exp(-length(vec2(x*1.3,y))*7.)*.5; vec3 q=mix(vec3(.05,.42,3.2),vec3(.9,2.3,4.6),clamp(g*g*(1.2-x),0.,1.)); gl_FragColor=vec4((q*g+vec3(.04,.32,1.7)*o)*k,0.); }`;
export class MataApi {
  constructor(player) {
    this.p = player; this.k = { value: 0 }; this.sisa = 0; const E = player.d.parts?.d_eye, B = player.d.bones.Head; if (!E || !B) return; const g = E.geometry, a = g.attributes.position, i = E.skeleton.bones.indexOf(B), c = [new THREE.Vector3(), new THREE.Vector3()], n = [0, 0], q = new THREE.Vector3(); let depan = -1e9; for (let j = 0; j < a.count; j++) { q.fromBufferAttribute(a, j); const s = q.x > 0 ? 1 : 0; c[s].add(q); n[s]++; depan = Math.max(depan, q.z); }
    this.m = c.map((p, s) => { p.divideScalar(n[s] || 1); p.z = depan + .004; p.x += (s ? 1 : -1) * .006; const o = new THREE.Mesh(new THREE.PlaneGeometry(.15, .11).translate(.070, .020, 0), new THREE.ShaderMaterial({ transparent: true, depthWrite: false, side: THREE.DoubleSide, blending: THREE.CustomBlending, blendSrc: THREE.OneFactor, blendDst: THREE.OneFactor, blendSrcAlpha: THREE.ZeroFactor, blendDstAlpha: THREE.OneFactor, uniforms: { time, k: this.k, s: { value: s } }, vertexShader: 'varying vec2 v; void main(){ v=uv; gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.); }', fragmentShader: FS })); const I = E.skeleton.boneInverses[i]; o.matrixAutoUpdate = false; const M = new THREE.Matrix4().makeRotationY(s ? .50 : Math.PI - .50); M.setPosition(p); o.matrix.multiplyMatrices(I, M); o.frustumCulled = false; o.renderOrder = 121; o.visible = false; B.add(o); return o; });
  }
  nyala(t = 7) { this.sisa = Math.max(this.sisa, t); }
  update(dt) { this.sisa = Math.max(0, this.sisa - dt); const a = this.sisa > 0 ? 1 : 0, k = this.k; k.value += (a - k.value) * damp(a ? 14 : 1.6, dt); if (k.value < .004) k.value = 0; this.p.d.U.uApi.value = k.value; if (this.m) for (const o of this.m) o.visible = k.value > .01; }
}
