// Efek kamera: bloom bertingkat, god rays, tonemap, gradasi warna.
import * as THREE from 'three';
const VS = 'varying vec2 v; void main(){ v = uv; gl_Position = vec4(position.xy, 0., 1.); }';

export class Post {
  constructor(renderer, q) {
    this.r = renderer; this.q = q;
    this.cam = new THREE.OrthographicCamera(-1, 1, 1, -1, 0, 1); this.scene = new THREE.Scene();
    this.quad = new THREE.Mesh(new THREE.BufferGeometry().setAttribute('position', new THREE.Float32BufferAttribute([-1, -1, 0, 3, -1, 0, -1, 3, 0], 3)).setAttribute('uv', new THREE.Float32BufferAttribute([0, 0, 2, 0, 0, 2], 2))); this.quad.frustumCulled = false; this.scene.add(this.quad);
    const mk = (fs, u) => new THREE.ShaderMaterial({ vertexShader: VS, fragmentShader: 'varying vec2 v;\n' + fs, uniforms: u, depthTest: false, depthWrite: false });
    const rt = (o) => new THREE.WebGLRenderTarget(4, 4, { type: THREE.HalfFloatType, minFilter: THREE.LinearFilter, magFilter: THREE.LinearFilter, depthBuffer: false, ...o });
    this.main = rt({ depthBuffer: true, samples: q.msaa }); this.down = []; this.up = [];
    for (let i = 0; i < q.bloomLevels; i++) { this.down.push(rt()); this.up.push(rt()); } this.ray = rt(); this.ray2 = rt();
    const T = () => ({ value: null }), px = () => ({ value: new THREE.Vector2() });
    this.mDown = mk(`uniform sampler2D t; uniform vec2 px; uniform float first;
      vec3 s(vec2 o){ vec3 c = min(texture2D(t, v+o*px).rgb, vec3(40.)); if (first>.5){ float l=max(c.r,max(c.g,c.b)); c*=1./(1.+l*.12); } return c; }
      void main(){ vec3 c = s(vec2(0.))*4. + s(vec2(-1.)) + s(vec2(1.)) + s(vec2(1.,-1.)) + s(vec2(-1.,1.)); gl_FragColor = vec4(c/8., 1.); }`, { t: T(), px: px(), first: { value: 0 } });
    this.mUp = mk(`uniform sampler2D t, b; uniform vec2 px; void main(){ vec3 c = vec3(0.);
      c += texture2D(t, v+px*vec2(-1.,0.)).rgb*2. + texture2D(t, v+px*vec2(1.,0.)).rgb*2. + texture2D(t, v+px*vec2(0.,1.)).rgb*2. + texture2D(t, v+px*vec2(0.,-1.)).rgb*2.;
      c += texture2D(t, v+px).rgb + texture2D(t, v-px).rgb + texture2D(t, v+px*vec2(1.,-1.)).rgb + texture2D(t, v+px*vec2(-1.,1.)).rgb;
      gl_FragColor = vec4(mix(texture2D(b, v).rgb, c/12., .62), 1.); }`, { t: T(), b: T(), px: px() });
    this.mRay = mk(`uniform sampler2D t; uniform vec2 sun; uniform float asp; void main(){ // hanya langit di dekat matahari yang memancar
      vec2 d = (sun - v)*.86/${q.rayTaps}.; vec2 p = v + d*fract(52.98*fract(dot(gl_FragCoord.xy, vec2(.0671,.00584)))); vec3 c = vec3(0.); float w = 1.;
      for (int i=0;i<${q.rayTaps};i++){ vec4 s = texture2D(t, p); vec2 e = (p-sun)*vec2(asp,1.); c += min(s.rgb, vec3(6.))*(1.-s.a)*exp(-dot(e,e)*9.)*w; w *= ${Math.pow(.12, 1 / q.rayTaps).toFixed(4)}; p += d; }
      gl_FragColor = vec4(c/${q.rayTaps}., 1.); }`, { t: T(), sun: px(), asp: { value: 1 } });
    this.mOut = mk(`uniform sampler2D t, bl, ry; uniform vec2 px; uniform float time, rayK, fade, sharp, glitch;
      vec3 aces(vec3 x){ const mat3 a = mat3(.59719,.07600,.02840,.35458,.90834,.13383,.04823,.01566,.83777); const mat3 b = mat3(1.60475,-.10208,-.00327,-.53108,1.10813,-.07276,-.07367,-.00605,1.07602);
        x = a*x; x = (x*(x+.0245786)-.000090537)/(x*(.983729*x+.4329510)+.238081); return clamp(b*x,0.,1.); }
      float h(vec2 p){ return fract(sin(dot(p,vec2(12.9898,78.233)))*43758.5453); }
      uniform float rain, wipe, asp, expo;
      vec2 drops(vec2 p, float sc, float seed, float age){ // geseran UV oleh tetes air di kaca
        vec2 q = p*sc; q.y += seed; vec2 id = floor(q); float r = h(id+seed), born = fract(r*7.3 + floor(time/1.5)*.37);
        vec2 c = fract(q) - vec2(.25+.5*h(id+3.1), .25+.5*h(id+7.7)); c.y *= .82; float rad = (.10+.26*r*r)*smoothstep(born*.8, born*.8+.12, age)*step(.42, h(id+11.)); 
        float d = length(c); return d < rad ? c/sc*(1.-d/rad*.3)*-2.6 : vec2(0.); }
      vec3 S(vec2 u){ return min(texture2D(t,u).rgb, vec3(60.)); }
      void main(){ vec2 u = v; vec2 e = v-.5;
        if (glitch > .001){ float b = floor(v.y*34.); u.x += (h(vec2(b, floor(time*24.)))-.5)*step(.6,h(vec2(b*3.,floor(time*15.))))*.14*glitch; }
        if (rain > .01){ float out_ = 1.-texture2D(t,v).a; if (out_ > .5){ vec2 p = v*vec2(asp,1.);
          float side = clamp((v.x-.02)*1.1, 0., 1.), pass1 = side*.5, pass2 = 1.-side*.5; float age = wipe > pass2 ? wipe-pass2 : wipe > pass1 ? wipe-pass1 : wipe+1.-pass2; float cl = smoothstep(.97,.80,v.y)*1.; age = mix(1., age*1.5, cl);
          vec2 o = drops(p, 16., 1., age) + drops(p, 31., 4., age) + drops(p+.013, 58., 9., age); vec2 nu = u+o*rain; if (texture2D(t,nu).a < .5) u = nu; } }
        vec3 c = S(u); float ca = .0011*dot(e,e)*4. + glitch*.012; c.r = S(u+e*ca).r; c.b = S(u-e*ca).b;
        if (sharp > 0.){ vec3 n = (S(u+vec2(px.x,0.))+S(u-vec2(px.x,0.))+S(u+vec2(0.,px.y))+S(u-vec2(0.,px.y)))*.25; c = max(c + clamp(c-n, -.25*c-.01, .25*c+.01)*sharp, 0.); }
        c = mix(c, texture2D(bl,u).rgb, .115); c += texture2D(ry,u).rgb*rayK*vec3(1.,.74,.52);
        c *= .74*expo; c *= 1. - dot(e,e)*.75;
        c = aces(c); float l = dot(c, vec3(.2126,.7152,.0722));
        c = mix(c, c*vec3(.93,.95,1.12)+vec3(.004,.002,.013), (1.-smoothstep(0.,.42,l))*.8);  // bayangan ke ungu
        c = mix(c, c*vec3(1.045,1.,.93), smoothstep(.35,.95,l)); c = mix(vec3(l), c, 1.16); c = mix(c, c*c*(3.-2.*c), .22);
        c = pow(max(c,0.), vec3(1./2.2)); c += (h(v*917.+fract(time))-.5)*.022; gl_FragColor = vec4(c*fade, 1.); }`,
    { t: T(), bl: T(), ry: T(), px: px(), time: { value: 0 }, rayK: { value: 0 }, fade: { value: 1 }, sharp: { value: q.sharp }, glitch: { value: 0 }, rain: { value: 0 }, wipe: { value: 0 }, asp: { value: 1 }, expo: { value: 1 } });
    this._v = new THREE.Vector3();
  }
  size(w, h) {
    this.w = w; this.h = h; this.main.setSize(w, h);
    this.down.forEach((d, i) => { const W = Math.max(2, w >> (i + 1)), H = Math.max(2, h >> (i + 1)); d.setSize(W, H); this.up[i].setSize(W, H); });
    this.ray.setSize(w >> 2, h >> 2); this.ray2.setSize(w >> 2, h >> 2);
  }
  pass(mat, target) { this.quad.material = mat; this.r.setRenderTarget(target); this.r.render(this.scene, this.cam); }
  render(scene, camera, sunDir, t) {
    const r = this.r, u = this.mOut.uniforms; r.setRenderTarget(this.main); r.clear(); r.render(scene, camera);
    let src = this.main;
    this.down.forEach((d, i) => { const m = this.mDown.uniforms; m.t.value = src.texture; m.px.value.set(1 / src.width, 1 / src.height); m.first.value = i ? 0 : 1; this.pass(this.mDown, d); src = d; });
    for (let i = this.down.length - 2; i >= 0; i--) { const m = this.mUp.uniforms; m.t.value = src.texture; m.b.value = this.down[i].texture; m.px.value.set(1 / src.width, 1 / src.height); this.pass(this.mUp, this.up[i]); src = this.up[i]; }
    u.bl.value = src.texture;
    const s = this._v.copy(sunDir).multiplyScalar(1000).add(camera.position).project(camera); let k = 0;
    if (s.z < 1) { const o = Math.max(Math.abs(s.x), Math.abs(s.y)); k = Math.max(0, 1 - Math.max(0, o - .9) / .6); }
    if (k > 0) {
      const m = this.mRay.uniforms; m.sun.value.set(s.x * .5 + .5, s.y * .5 + .5); m.asp.value = this.w / this.h;
      m.t.value = this.main.texture; this.pass(this.mRay, this.ray);
      const d = this.mUp.uniforms; d.t.value = this.ray.texture; d.b.value = this.ray.texture; d.px.value.set(1.5 / this.ray.width, 1.5 / this.ray.height); this.pass(this.mUp, this.ray2);
    }
    u.ry.value = this.ray2.texture; u.rayK.value = k * 1.0; u.t.value = this.main.texture; u.px.value.set(1 / this.w, 1 / this.h); u.time.value = t % 100; u.asp.value = this.w / this.h;
    this.pass(this.mOut, null);
  }
}
