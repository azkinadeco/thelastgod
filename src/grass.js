// Rumput: ubin 6 m di-instance, 3 tingkat detail = 3 draw call. Dihitung di GPU, dipilah per ubin di CPU.
import * as THREE from 'three';
import { SUN, time } from './atmosphere.js';
import { SIZE, N, height, CLOUD_GLSL } from './terrain.js';

const TILE = 6;
function bladeTile(count, seg, seed) {
  let s = seed; const rnd = () => (s = (s * 16807) % 2147483647) / 2147483647;
  const pos = [], base = [], par = [], idx = []; let v = 0;
  const side = Math.ceil(Math.sqrt(count));
  for (let i = 0; i < count; i++) {
    const bx = ((i % side) + rnd()) / side * TILE, bz = (Math.floor(i / side) + rnd()) / side * TILE, p = [rnd() * 6.283, rnd(), rnd(), rnd()];
    for (let k = 0; k <= seg; k++) {
      const t = k / seg, tip = k === seg;
      for (const x of tip ? [0] : [-1, 1]) { pos.push(x, t, 0); base.push(bx, bz); par.push(...p); }
      if (k < seg) { const a = v + k * 2; if (k < seg - 1) idx.push(a, a + 1, a + 2, a + 1, a + 3, a + 2); else idx.push(a, a + 1, a + 2); }
    }
    v += seg * 2 + 1;
  }
  const g = new THREE.InstancedBufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  g.setAttribute('aBase', new THREE.Float32BufferAttribute(base, 2));
  g.setAttribute('aPar', new THREE.Float32BufferAttribute(par, 4));
  g.setIndex(idx); return g;
}

export function buildGrass(scene, shared, q) {
  const uniforms = THREE.UniformsUtils.merge([THREE.UniformsLib.lights, THREE.UniformsLib.fog, { uPlayer: { value: new THREE.Vector3(0, -99, 0) }, uRange: { value: q.grassRange }, uPx: { value: 0.001 }, uLie: { value: 0 }, uFire: { value: [new THREE.Vector4(), new THREE.Vector4()] } }]);
  uniforms.uData = shared.data; uniforms.uNoise = shared.noise; uniforms.uTime = time;
  const mk = (w) => new THREE.ShaderMaterial({
    uniforms: { ...uniforms, uWide: { value: w } }, lights: true, fog: true, side: THREE.DoubleSide,
    vertexShader: /* glsl */`
      #include <common>
      #include <fog_pars_vertex>
      #include <shadowmap_pars_vertex>
      attribute vec2 aBase; attribute vec4 aPar; attribute vec4 aTile;
      uniform sampler2D uData, uNoise; uniform float uTime, uRange, uWide, uPx; uniform vec3 uPlayer; uniform float uLie;
      varying vec3 vN; varying vec3 vWp; varying vec4 vC; varying float vT;
      void main(){
        vec2 b = aBase; if (aTile.z > .5) b = vec2(${TILE}. - b.y, b.x); if (aTile.w > .5) b.x = ${TILE}. - b.x;
        vec2 p = aTile.xy + b; float t = position.y;
        vec4 d = texture2D(uData, (p/${SIZE}.+.5)*${((N - 1) / N).toFixed(6)}+${(.5 / N).toFixed(6)});
        float dist = distance(vec3(p.x,d.x,p.y), cameraPosition);
        float n = texture2D(uNoise, p*.0085).g*.6 + texture2D(uNoise, p*.0021+.3).r*.4;
        float tuft = texture2D(uNoise, p*.045).g;
        float rnd = fract(aPar.w + aTile.x*.0137 + aTile.y*.0071);
        float keep = step(rnd*.92, d.a) * step(dist, uRange*(.72+.28*aPar.y));
        float kind = aPar.z;                                   // <.04 bunga, >.80 bulir
        float flower = step(kind,.035)*step(.50,n), seed = step(.86,kind)*step(.35,aPar.y);
        float H = (.16 + .62*aPar.y*aPar.y + .50*smoothstep(.35,.72,tuft)*(.35+.65*aPar.y)) * (.55+.75*n) * (1.+seed*.38+flower*.25) * mix(.35,1.,d.a) * keep;
        // angin: hembusan besar bergerak melintasi padang
        vec2 wd = normalize(vec2(-.78,.42));
        float gust = texture2D(uNoise, p*.0105 - wd*uTime*.085).r; gust = smoothstep(.32,.70,gust);
        float flut = sin(uTime*(3.2+aPar.y*2.5) + aPar.x*3. + p.x*.7)*.055*(.4+gust);
        float a = aPar.x; vec2 f = vec2(cos(a), sin(a));
        vec2 bend = f*(.16+.34*aPar.y) + wd*(.10+gust*.85) + f.yx*flut;
        vec2 away = p - uPlayer.xz; float pd = length(away); bend += away/max(pd,.05)*smoothstep(.85+uLie*1.0,.15+uLie*.7,pd)*(1.3+uLie*2.2);
        float bl = length(bend); bend *= min(1., 1.15/bl);
        float c = t*t; vec3 o = vec3(bend.x*c, t*(1.-.32*min(bl,1.2)*t), bend.y*c)*H;
        // lebar minimal ~1 piksel supaya rumput jauh tidak berkelip
        float w = (.0042+.0036*aPar.y)*uWide; w = max(w, dist*uPx*.62);
        float shape = (1.-t*t*.85);
        shape = mix(shape, .34 + .85*smoothstep(.62,.80,t)*smoothstep(1.02,.88,t), seed);
        shape = mix(shape, .28 + 4.2*smoothstep(.86,.92,t)*smoothstep(1.03,.97,t), flower);
        vec2 sd = vec2(-f.y,f.x);
        vec3 vd = normalize(cameraPosition - vec3(p.x,d.x,p.y)); vec2 fs = normalize(vec2(-vd.z,vd.x)); if (dot(fs,sd)<0.) fs=-fs;
        sd = normalize(mix(sd, fs, .55));                      // setengah menghadap kamera
        vec3 wp = vec3(p.x,d.x-.03,p.y) + o + vec3(sd.x,0.,sd.y)*position.x*w*shape*keep;
        vec3 gn = normalize(vec3(d.g,1.,d.b));
        vec3 bn = normalize(vec3(f.x,.35+bl*c,f.y) + vec3(sd.x,0.,sd.y)*position.x*.7);
        vN = normalize(mix(bn, gn, .45+.4*smoothstep(10.,60.,dist)));
        vec3 dry = mix(vec3(.36,.255,.095), vec3(.47,.33,.15), aPar.y), grn = mix(vec3(.105,.135,.036), vec3(.17,.17,.050), aPar.y);
        float dr = smoothstep(.36,.66, n + (aPar.w-.5)*.35 + gust*.06);
        vec3 col = mix(grn, dry, dr); col = mix(col*.55, col, smoothstep(0.,.7,t));
        col = mix(col, vec3(.56,.41,.27), seed*smoothstep(.60,.74,t));
        float fl = flower*smoothstep(.84,.90,t); col = mix(col, vec3(.42,.15,.85), fl);
        vC = vec4(col, fl); vT = t; vWp = wp;
        vec4 worldPosition = vec4(wp,1.); vec4 mvPosition = viewMatrix*worldPosition; gl_Position = projectionMatrix*mvPosition;
        vec3 transformedNormal = mat3(viewMatrix)*gn;
        #include <shadowmap_vertex>
        #include <fog_vertex>
      }`,
    fragmentShader: /* glsl */`
      #include <common>
      #include <packing>
      #include <fog_pars_fragment>
      #include <bsdfs>
      #include <lights_pars_begin>
      #include <shadowmap_pars_fragment>
      #include <shadowmask_pars_fragment>
      uniform sampler2D uNoise; uniform float uTime; uniform vec4 uFire[2];
      varying vec3 vN; varying vec3 vWp; varying vec4 vC; varying float vT;
      ${CLOUD_GLSL}
      void main(){
        vec3 L = vec3(${SUN.x.toFixed(4)},${SUN.y.toFixed(4)},${SUN.z.toFixed(4)}), V = normalize(cameraPosition-vWp), n = normalize(vN);
        vec3 sunC = vec3(1.,.62,.34)*5.2/PI; float ao = mix(.24,1.,smoothstep(0.,.7,vT));
        float sh = getShadowMask()*cloudShade(vWp.xz,uTime);
        float df = abs(dot(n,L))*.55 + .30; float back = pow(max(dot(-V,L),0.),3.5);
        vec3 amb = mix(vec3(.30,.25,.24), vec3(.62,.62,.92), n.y*.5+.5)*.95;
        vec3 trans = vC.rgb*vec3(1.35,1.05,.55);
        vec3 c = vC.rgb*amb*ao + vC.rgb*sunC*df*sh*ao + trans*sunC*back*1.7*sh*smoothstep(.1,.9,vT);
        vec3 h = normalize(L+V); c += sunC*sh*.035*pow(max(dot(n,h),0.),18.)*vT;
        c += vC.a*vec3(.30,.09,.75)*.9;
        c = nightC(c, fogColor); for (int i=0;i<2;i++) if (uFire[i].w > .001){ vec3 q = uFire[i].xyz-vWp; float r2 = dot(q,q); c += vC.rgb*vec3(1.,.42,.12)*ao*uFire[i].w*(.5+.5*abs(dot(n,q)/sqrt(r2)))/(r2+1.5)*3.; }
        gl_FragColor = vec4(c,1.);
        #include <fog_fragment>
      }`,
  });
  const D = q.grassDensity;
  const lods = [[Math.round(3000 * D), 4, 1.0, 11], [Math.round(1000 * D), 3, 1.45, 36], [Math.round(330 * D), 2, 2.9, q.grassRange]].map(([c, seg, w, far], i) => {
    const g = bladeTile(c, seg, 77 + i * 991), cap = 1600, a = new THREE.InstancedBufferAttribute(new Float32Array(cap * 4), 4);
    a.setUsage(THREE.DynamicDrawUsage); g.setAttribute('aTile', a); g.instanceCount = 0;
    const m = new THREE.Mesh(g, mk(w)); m.frustumCulled = false; m.receiveShadow = true; m.renderOrder = 10; scene.add(m);
    return { g, a, far, cap, n: 0, tris: g.index.count / 3 };
  });
  const fr = new THREE.Frustum(), pm = new THREE.Matrix4(), sp = new THREE.Sphere(new THREE.Vector3(), TILE * .5 * 1.42 + 1.6), hc = new Map();
  const hAt = (i, j) => { const k = i * 4096 + j; let h = hc.get(k); if (h === undefined) hc.set(k, h = height(i * TILE + TILE / 2, j * TILE + TILE / 2)); return h; };
  return {
    uniforms, stats: () => lods.reduce((s, l) => s + l.n * l.tris, 0),
    update(cam, px) {
      uniforms.uPx.value = px; fr.setFromProjectionMatrix(pm.multiplyMatrices(cam.projectionMatrix, cam.matrixWorldInverse));
      lods.forEach((l) => { l.n = 0; });
      const R = Math.ceil(q.grassRange / TILE), ci = Math.floor(cam.position.x / TILE), cj = Math.floor(cam.position.z / TILE), lim = SIZE / 2 / TILE - 1;
      // dari dekat ke jauh, supaya piksel yang tertutup tidak digambar ulang
      for (let r = 0; r <= R; r++) for (let i = -r; i <= r; i++) for (let j = -r; j <= r; j += (Math.abs(i) === r || r === 0) ? 1 : 2 * r) {
        const I = ci + i, J = cj + j; if (Math.abs(I) > lim || Math.abs(J) > lim) continue;
        const x = I * TILE + TILE / 2, z = J * TILE + TILE / 2, h = hAt(I, J), d = Math.hypot(x - cam.position.x, h - cam.position.y, z - cam.position.z);
        if (d - 4.3 > q.grassRange) continue; sp.center.set(x, h + .4, z); if (!fr.intersectsSphere(sp)) continue;
        const l = lods[d < lods[0].far ? 0 : d < lods[1].far ? 1 : 2]; if (l.n >= l.cap) continue;
        const s = Math.abs(I * 7 + J * 13) % 4; l.a.array.set([I * TILE, J * TILE, s & 1, s >> 1], l.n * 4); l.n++;
      }
      lods.forEach((l) => { l.g.instanceCount = l.n; l.a.clearUpdateRanges(); l.a.addUpdateRange(0, l.n * 4); l.a.needsUpdate = true; });
    },
  };
}
