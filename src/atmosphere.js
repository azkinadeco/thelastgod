// Langit, kabut, matahari. Warna kabut diukur dari foto langit (tools/prep_sky.py).
import * as THREE from 'three';
import { RGBELoader } from 'three/addons/loaders/RGBELoader.js';

export const SUN_SKY = new THREE.Vector3(0.7891, 0.0406, 0.6129).normalize(); // posisi di foto
export const SUN = new THREE.Vector3(0.7891, 0.19, 0.6129).normalize();       // arah cahaya, sedikit dinaikkan
const sx = SUN_SKY.x / Math.hypot(SUN_SKY.x, SUN_SKY.z), sz = SUN_SKY.z / Math.hypot(SUN_SKY.x, SUN_SKY.z);
export const SUN_XZ = new THREE.Vector2(sx, sz);
export const time = { value: 0 };
export const nightTint = new THREE.Color(1, 1, 1), god = { value: 0 }; // malam (1 = siang) dan langit dewa, dipakai Bab 1
export const rift = { value: 1 }; // lebar retakan langit

const f = (n) => n.toFixed(5);
export const FOG_GLSL = /* glsl */`
vec3 hazeColor(vec3 d){
  float a = dot(normalize(d.xz + vec2(1e-5)), vec2(${f(sx)}, ${f(sz)}));
  float up = clamp(d.y, 0., 1.);
  vec3 c = mix(vec3(.30,.30,.43), vec3(.80,.60,.64), smoothstep(-.7,.75,a));
  c += vec3(1.25,.56,.20) * pow(max(a,0.), 9.) * exp(-up*7.);
  c += vec3(3.2,1.5,.55) * pow(max(dot(d, vec3(${f(SUN_SKY.x)},${f(SUN_SKY.y)},${f(SUN_SKY.z)})),0.), 90.);
  return c;
}
vec3 nightC(vec3 c, vec3 N){ float k = smoothstep(0.,.8,N.r), l = dot(c,vec3(.33)); return mix(vec3(l)/(1.+l*.9), c, k)*N; }
float hazeAmount(float dist, float y0, float dy){
  // kabut tebal di lembah, tipis di atas (integral eksponensial)
  float k = .022, h = max(y0, -20.);
  float t = dy * k; float integ = abs(t) > 1e-3 ? (1. - exp(-t)) / t : 1.;
  float low = .0031 * exp(-h * k) * dist * integ;
  return 1. - exp(-low - .00022 * dist);
}`;

// Hitungan cahaya hemat, hasil gambar sama: lampu yang mati atau di luar jangkauan dilewati, dan bahan bertanda kasar() (tanah, batu, kayu) memakai cahaya langit rata-rata
// yang sudah dihitung (pada kekasaran 1 arah pantulannya memang sama persis dengan arah permukaan)
export const kasar = (m) => { (m.defines ??= {}).KASAR = ''; return m; };
const BENDERA = new URLSearchParams(location.search);
if (!BENDERA.has('cahayalama')) {
  const C = THREE.ShaderChunk; if (!BENDERA.has('lampulama')) { const RE = 'RE_Direct( directLight, geometryPosition', k = C.lights_fragment_begin.split(RE); if (k.length !== 4) console.warn('potongan cahaya Three berubah'); else C.lights_fragment_begin = k[0] + 'if ( directLight.visible ) ' + RE + k[1] + 'if ( directLight.visible ) ' + RE + k[2] + RE + k[3]; }
  C.lights_fragment_maps = C.lights_fragment_maps.replace('radiance += getIBLRadiance( geometryViewDir, geometryNormal, material.roughness );', `
    #ifdef KASAR
      radiance += iblIrradiance * RECIPROCAL_PI;
    #else
      radiance += getIBLRadiance( geometryViewDir, geometryNormal, material.roughness );
    #endif`);
}

// Ganti kabut bawaan Three untuk semua material
THREE.ShaderChunk.fog_pars_vertex = '#ifdef USE_FOG\n varying vec3 vFogV;\n#endif';
THREE.ShaderChunk.fog_vertex = '#ifdef USE_FOG\n vFogV = mvPosition.xyz;\n#endif';
THREE.ShaderChunk.fog_pars_fragment = `#ifdef USE_FOG\n varying vec3 vFogV;\n uniform vec3 fogColor;\n uniform float fogDensity;\n${FOG_GLSL}\n#endif`;
THREE.ShaderChunk.fog_fragment = `#ifdef USE_FOG
  vec3 fw = vFogV * mat3(viewMatrix); float fd = length(fw);
  gl_FragColor.rgb = mix(gl_FragColor.rgb, nightC(hazeColor(fw / fd), fogColor), hazeAmount(fd, cameraPosition.y, fw.y));
#endif`;

export async function buildSky(scene, renderer, load) {
  const [hdr, sky] = await Promise.all([
    new RGBELoader().setDataType(THREE.FloatType).loadAsync('assets/sky/env.hdr').then(load.tick),
    new THREE.TextureLoader().loadAsync('assets/sky/sky.jpg').then(load.tick),
  ]);
  // Setengah bawah foto = pantulan langit; ganti jadi tanah gelap supaya bagian bawah benda tidak menyala
  const { data, width, height } = hdr.image;
  for (let y = 0; y < height; y++) {
    const below = hdr.flipY ? y > height / 2 : y < height / 2;
    for (let x = 0; x < width; x++) {
      const i = (y * width + x) * 4;
      if (y > height / 2 + 4) { data[i] *= .16; data[i + 1] *= .13; data[i + 2] *= .09; }
      for (let c = 0; c < 3; c++) data[i + c] = Math.min(data[i + c], 14);
    }
  }
  hdr.mapping = THREE.EquirectangularReflectionMapping;
  const pm = new THREE.PMREMGenerator(renderer);
  scene.environment = pm.fromEquirectangular(hdr).texture;
  scene.environmentIntensity = 0.62;
  pm.dispose(); hdr.dispose();

  sky.wrapS = THREE.RepeatWrapping; sky.generateMipmaps = false; sky.minFilter = THREE.LinearFilter;
  const mat = new THREE.ShaderMaterial({
    side: THREE.BackSide, depthWrite: false, fog: false,
    uniforms: { sky: { value: sky }, time, rift, god, uN: { value: nightTint } },
    vertexShader: `varying vec3 vD; void main(){ vD = position; vec4 p = projectionMatrix * mat4(mat3(viewMatrix)) * vec4(position,1.); gl_Position = p.xyww; }`,
    fragmentShader: /* glsl */`
      varying vec3 vD; uniform sampler2D sky; uniform float time, rift, god; uniform vec3 uN;
      ${FOG_GLSL}
      float h1(float n){ return fract(sin(n*91.7)*43758.5); }
      float n1(float x){ float i=floor(x); return mix(h1(i),h1(i+1.),smoothstep(0.,1.,fract(x))); }
      vec3 samp(vec3 d){
        vec2 uv = vec2(atan(d.z,d.x)/6.2831853+.5, 1. - (90.-degrees(asin(clamp(d.y,-.09,1.))))/95.625);
        vec3 e = textureLod(sky, uv, 0.).rgb; e = pow(e, vec3(2.)); return e/max(1.02-e, .03);
      }
      void main(){
        vec3 d = normalize(vD);
        // Retakan: luka di langit tempat mobil Zero jatuh
        float az = atan(d.z,d.x) - ${f(Math.atan2(sz, sx) - 0.62)};
        az = mod(az+3.14159, 6.28318)-3.14159; float el = asin(d.y);
        float s = clamp((el-.17)/.40, 0., 1.);
        // garis patah lurus seperti kaca pecah, bukan petir
        float sg = s*6.+.3, si = floor(sg), sf = fract(sg);
        float mid = .20*(s-.5) + .060*(mix(h1(si+2.),h1(si+3.),sf)-.5);
        float wg = s*9., wid = .034*rift*pow(sin(3.14159*s),.75)*(.25+1.05*mix(h1(floor(wg)+31.),h1(floor(wg)+32.),fract(wg)));
        float ax = az*cos(el), dist = abs(ax-mid);
        // retakan cabang
        float br = 1.; for (int i=0;i<7;i++){ float k=float(i), s0=.12+.11*k, dir=h1(k+5.)>.5?1.:-1., L=.05+.10*h1(k+8.);
          float bx=(ax-(.20*(s0-.5)))*dir, by=el-(.17+.40*s0); float y0=bx*(h1(k+11.)-.35)*1.4+.006*(n1(bx*160.+k)-.5);
          float bw=.0022*(1.-bx/L); if (bx>0. && bx<L) br=min(br, abs(by-y0)/max(bw,1e-4)); }
        float inR = step(.001,s)*step(s,.999)*step(.0005,rift);
        float near = exp(-dist*17.)*inR*sin(3.14159*s);
        // pergeseran kotak-kotak di sekitar retakan
        float blk = floor(el*95.); float jit = step(.72, h1(blk + floor(time*1.7)*7.)) * near;
        vec3 sd = normalize(d + vec3(-d.z,0.,d.x)*jit*.05*(h1(blk)-.5));
        vec3 c = samp(sd);
        c = mix(hazeColor(d), c, smoothstep(-.005, .075, d.y));
        float core = smoothstep(wid, wid-.0015, dist)*inR;
        float rim = max(smoothstep(wid+.0028, wid, dist)*inR*(1.-core), smoothstep(1.,.2,br)*(1.-core)*.55*step(.0005,rift));
        float stars = step(.9965, h1(floor(az*900.)+floor(el*900.)*57.));
        vec3 deep = vec3(.012,.004,.03) + vec3(.22,.05,.42)*pow(n1(ax*60.+el*35.)*n1(el*80.-ax*30.+time*.05),2.)*2.; c = mix(c, deep+stars*vec3(1.5,1.2,2.), core);
        c += rim*vec3(2.6,1.1,4.2)*(.8+.2*sin(time*2.+s*20.)) + near*vec3(.10,.03,.20)*(.8+.2*sin(time*.9));
        c = nightC(c, uN); float nk = 1.-smoothstep(.0,.8,uN.r);
        if (nk > .01){ vec2 q = d.xz/(d.y+.35)*150.; vec2 qi = floor(q), qf = fract(q)-.5; float r = h1(qi.x+qi.y*57.3); c += step(.955,r)*smoothstep(.32,.0,length(qf))*(.35+1.6*h1(r*9.))*vec3(.75,.85,1.1)*nk*smoothstep(.02,.3,d.y)*(.8+.2*sin(time*2.+r*90.)); }
        if (god > .001){ float up = d.y, a = az*2.2; float ray = pow(n1(a*7.+time*.12)*n1(a*17.-time*.2),1.3); float ring = exp(-pow((up-.62-.05*n1(a*5.))*9.,2.)); c += god*(vec3(1.5,.86,.30)*(ray*smoothstep(-.02,.5,up)*1.1 + ring*.9) + vec3(3.2,2.2,1.)*smoothstep(.70,1.,up)); }
        gl_FragColor = vec4(c, 0.);  // alpha 0 = langit, dipakai god rays
      }`,
  });
  const dome = new THREE.Mesh(new THREE.SphereGeometry(1, 48, 32), mat);
  dome.frustumCulled = false; dome.renderOrder = 100; scene.add(dome);
  scene.fog = new THREE.FogExp2(0xffffff, 0.001); scene.fog.color = nightTint;

  const sun = new THREE.DirectionalLight(new THREE.Color(1.0, 0.62, 0.34), 5.2);
  sun.castShadow = true; sun.shadow.bias = -0.0006; sun.shadow.normalBias = 0.05;
  scene.add(sun, sun.target);
  return sun;
}

// Bayangan mengikuti kamera, dikunci ke texel supaya tidak berkedip
const _r = new THREE.Vector3(), _u = new THREE.Vector3(), _c = new THREE.Vector3(), _d = new THREE.Vector3();
export function followSun(sun, cam) {
  const r = sun.shadow.camera.right, texel = (2 * r) / sun.shadow.mapSize.x;
  cam.getWorldDirection(_d); _d.y = 0; _d.normalize();
  _c.copy(cam.position).addScaledVector(_d, r * 0.6);
  _r.set(0, 1, 0).cross(SUN).normalize(); _u.copy(SUN).cross(_r);
  const a = _c.dot(_r), b = _c.dot(_u);
  _c.addScaledVector(_r, Math.round(a / texel) * texel - a).addScaledVector(_u, Math.round(b / texel) * texel - b);
  sun.target.position.copy(_c); sun.position.copy(_c).addScaledVector(SUN, 140);
}
