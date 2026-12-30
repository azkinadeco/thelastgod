// Medan lembah + pegunungan jauh. Satu tekstur data (tinggi, normal, kepadatan rumput) dipakai bersama rumput.
import { tanah } from './rinci.js';
import * as THREE from 'three';
import { SUN_XZ, time, kasar } from './atmosphere.js';

export const SIZE = 640, N = 321, CELL = SIZE / (N - 1);
const hash = (x, y) => { const s = Math.sin(x * 127.1 + y * 311.7) * 43758.5453; return s - Math.floor(s); };
const smooth = (a, b, x) => { const t = Math.min(1, Math.max(0, (x - a) / (b - a))); return t * t * (3 - 2 * t); };
export function noise(x, y) {
  const i = Math.floor(x), j = Math.floor(y), u = smooth(0, 1, x - i), v = smooth(0, 1, y - j);
  return (hash(i, j) * (1 - u) + hash(i + 1, j) * u) * (1 - v) + (hash(i, j + 1) * (1 - u) + hash(i + 1, j + 1) * u) * v;
}
export const fbm = (x, y, o = 4) => { let a = 0, k = .5; for (let i = 0; i < o; i++) { a += k * noise(x, y); x = x * 2.03 + 17; y = y * 2.03 + 9; k *= .5; } return a; };

// Mobil meluncur dari arah ini lalu berhenti di (0,0)
export const CAR_YAW = 0.55, SKID = new THREE.Vector2(-Math.cos(CAR_YAW), Math.sin(CAR_YAW));
export function skidMask(x, z) {
  const t = x * SKID.x + z * SKID.y; if (t < -3 || t > 44) return 0;
  const bend = Math.sin(t * .06) * 2.2 * smooth(5, 40, t), s = -x * SKID.y + z * SKID.x - bend;
  const w = 1.35 + .5 * noise(t * .6, 3) + smooth(4, -2, t) * .8;
  return smooth(w + .5, w - .4, Math.abs(s)) * smooth(44, 26, t) * smooth(-3, -1.5, t);
}
export const HOME = { x: -46, z: -82 }, HOME_YAW = Math.atan2(SUN_XZ.x, SUN_XZ.y); // tempat rumah Bab 1, depannya menghadap matahari
export const CAMP = { x: 70, z: 92, y: -4 }, KEMAH = typeof location !== 'undefined' && new URLSearchParams(location.search).get('bab') === '2'; // kemah bandit, gerbangnya juga menghadap matahari
export const KARAM = { x: 103, z: 80, y: 2.4 }, LAUT = typeof location !== 'undefined' && new URLSearchParams(location.search).get('bab') === '3'; // Pelabuhan Karam: tanah turun jadi teluk ke arah matahari
export const PUNCAK = { x: 45, z: 35, y: 40 }, MESA = typeof location !== 'undefined' && new URLSearchParams(location.search).get('bab')?.match(/^[45]$/), MENARA = MESA?.[0] === '5'; // mesa naga Bab 4, aula menara Bab 5
let lantai = null; export const setLantai = (f) => { lantai = f; }; // lantai buatan (dermaga) di atas tanah
export const MEDAN = { x: 30, z: -40, y: 1.4 }, PERANG = typeof location !== 'undefined' && new URLSearchParams(location.search).get('bab') === '7'; // medan perang Bab 7
export const PADANG = typeof location !== 'undefined' && !new URLSearchParams(location.search).get('bab'), SITUS = { kolam: { x: 28, z: -56 }, sarang: { x: -14, z: -78 }, kubur: { x: -70, z: -20 } }; // tempat singgah bab Void Sword, lihat padang.js
export const atHome = (x, z, r = 21) => PADANG && (Math.hypot(x - 28, z + 56) < 15 || Math.hypot(x + 14, z + 78) < 16 || Math.hypot(x + 70, z + 20) < 19) || Math.hypot(x - HOME.x, z - HOME.z) < r || KEMAH && Math.hypot(x - CAMP.x, z - CAMP.z) < r + 1 || MESA && Math.hypot(x - PUNCAK.x, z - PUNCAK.z) < 52 || PERANG && Math.hypot(x - MEDAN.x, z - MEDAN.z) < 30 || LAUT && ((x - KARAM.x) * SUN_XZ.x + (z - KARAM.z) * SUN_XZ.y > 6 || Math.hypot(x - KARAM.x, z - KARAM.z) < 33);
function rawHeight(x, z) {
  const across = Math.abs(x * SUN_XZ.y - z * SUN_XZ.x), along = x * SUN_XZ.x + z * SUN_XZ.y;
  let h = (fbm(x * .012 + 5, z * .012 + 8) - .47) * 13 + (fbm(x * .06, z * .06, 3) - .44) * 1.5;
  h += smooth(55, 300, across + (fbm(x * .01, z * .01) - .5) * 70) * 46;
  h += smooth(-70, -300, along) * 34 - smooth(20, 260, along) * 9;
  const near = smooth(34, 6, Math.hypot(x, z)); h = h * (1 - near) + near * .6;
  const hm = smooth(30, 15, Math.hypot(x - HOME.x, z - HOME.z)); h = h * (1 - hm) + 2.9 * hm;
  if (KEMAH) { const cm = smooth(38, 19, Math.hypot(x - CAMP.x, z - CAMP.z)); h = h * (1 - cm) + CAMP.y * cm; }
  if (LAUT) { const X = x - KARAM.x, Z = z - KARAM.z, lz = X * SUN_XZ.x + Z * SUN_XZ.y, lx = X * SUN_XZ.y - Z * SUN_XZ.x, n = fbm(x * .03 + 2, z * .03 + 8), dr = smooth(36, 20, Math.hypot(lx, lz + 3.5)), ds = smooth(12.6, 40, lz + (n - .5) * 14 * (1 - dr)), dk = smooth(-60, -10, lz) * smooth(190, 120, Math.abs(lx)); h = h * (1 - dk) + Math.max(h, 1.9 + n * 1.2) * dk; h = h * (1 - dr) + KARAM.y * dr; h = h * (1 - ds) + (-8 + smooth(75, 210, Math.abs(lx)) * 52 + (n - .5) * 5) * ds; }
  if (PERANG) { const m = smooth(48, 24, Math.hypot(x - MEDAN.x, z - MEDAN.z)); h = h * (1 - m) + MEDAN.y * m; }
  if (MESA) { const r0 = Math.hypot(x - PUNCAK.x, z - PUNCAK.z), tb = smooth(23, 33, r0), r = r0 + (fbm(x * .05 + 3, z * .05 + 1) - .5) * 9 + tb * ((fbm(x * .11 + 9, z * .11 + 2, 3) - .44) * 15 + Math.abs(noise(x * .09, z * .09) - .5) * 9 - 2); // dinding bersudut dan bertingkat, puncaknya tetap rata
    let m = smooth(49, 25, r); { const k = m * 3.2 + (noise(x * .04, z * .04) - .5) * .5 * tb, f = Math.floor(k), u = k - f, g = (f + smooth(.12, .62, u)) / 3.2; m = m * (1 - tb * .85) + Math.max(0, Math.min(1, g)) * tb * .85; } h = h * (1 - m) + (PUNCAK.y - 3 * smooth(17, 25, r) - (MENARA ? .7 : 0)) * m; } // aula punya lantai sendiri (setLantai)
  return h - skidMask(x, z) * .32 * (MESA || PERANG ? 0 : 1);
}
const H = new Float32Array(N * N);
for (let j = 0; j < N; j++) for (let i = 0; i < N; i++) H[j * N + i] = rawHeight(i * CELL - SIZE / 2, j * CELL - SIZE / 2);
const at = (i, j) => H[Math.min(N - 1, Math.max(0, j)) * N + Math.min(N - 1, Math.max(0, i))];
export function height(x, z) {
  if (lantai) { const y = lantai(x, z); if (y !== null) return y; }
  const u = (x + SIZE / 2) / CELL, v = (z + SIZE / 2) / CELL, i = Math.floor(u), j = Math.floor(v), a = u - i, b = v - j;
  // segitiga sama dengan mesh, supaya kaki dan benda menempel tepat
  const h00 = at(i, j), h10 = at(i + 1, j), h01 = at(i, j + 1), h11 = at(i + 1, j + 1);
  return a + b < 1 ? h00 + (h10 - h00) * a + (h01 - h00) * b : h11 + (h01 - h11) * (1 - a) + (h10 - h11) * (1 - b);
}
export const slope = (x, z) => Math.hypot(height(x + 1.5, z) - height(x - 1.5, z), height(x, z + 1.5) - height(x, z - 1.5)) / 3;

export function dataTexture() {
  const d = new Uint16Array(N * N * 4), hf = THREE.DataUtils.toHalfFloat;
  for (let j = 0; j < N; j++) for (let i = 0; i < N; i++) {
    const x = i * CELL - SIZE / 2, z = j * CELL - SIZE / 2, k = (j * N + i) * 4;
    const dx = (at(i + 1, j) - at(i - 1, j)) / (2 * CELL), dz = (at(i, j + 1) - at(i, j - 1)) / (2 * CELL);
    const bare = smooth(.60, .70, fbm(x * .05 + 40, z * .05 + 3));
    let g = (1 - skidMask(x, z) * 1.25) * (1 - bare * .8) * (1 - smooth(.50, .85, Math.hypot(dx, dz)));
    d[k] = hf(H[j * N + i]); d[k + 1] = hf(-dx); d[k + 2] = hf(-dz); d[k + 3] = hf(Math.max(0, Math.min(1, g)));
  }
  const t = new THREE.DataTexture(d, N, N, THREE.RGBAFormat, THREE.HalfFloatType);
  t.minFilter = t.magFilter = THREE.LinearFilter; t.needsUpdate = true; return t;
}
export function noiseTexture(S = 256) { // R besar, G sedang: ubin tanpa sambungan
  const d = new Uint8Array(S * S * 4), P = (x, y, p) => { const i = Math.floor(x), j = Math.floor(y), u = smooth(0, 1, x - i), v = smooth(0, 1, y - j), q = (a, b) => hash(((a % p) + p) % p + p * 3, ((b % p) + p) % p); return (q(i, j) * (1 - u) + q(i + 1, j) * u) * (1 - v) + (q(i, j + 1) * (1 - u) + q(i + 1, j + 1) * u) * v; };
  for (let y = 0; y < S; y++) for (let x = 0; x < S; x++) {
    const u = x / S, v = y / S, k = (y * S + x) * 4, F = (p) => .5 * P(u * p, v * p, p) + .27 * P(u * p * 2, v * p * 2, p * 2) + .15 * P(u * p * 4, v * p * 4, p * 4) + .08 * P(u * p * 8, v * p * 8, p * 8);
    d[k] = F(4) * 255; d[k + 1] = F(13) * 255; d[k + 2] = hash(x, y) * 255; d[k + 3] = 255;
  }
  const t = new THREE.DataTexture(d, S, S, THREE.RGBAFormat); t.wrapS = t.wrapT = THREE.RepeatWrapping;
  t.minFilter = THREE.LinearMipmapLinearFilter; t.magFilter = THREE.LinearFilter; t.generateMipmaps = true; t.needsUpdate = true; return t;
}
export const CLOUD_GLSL = `float cloudShade(vec2 p, float t){ float n = texture2D(uNoise, p*.0032 + vec2(t*.0016, t*.0007)).r; return mix(.30, 1., smoothstep(.40, .56, n)); }
float macro(vec2 p){ return texture2D(uNoise, p*.0085).g*.6 + texture2D(uNoise, p*.0021+.3).r*.4; }`;

export function buildTerrain(scene, tex, shared) {
  const geo = new THREE.PlaneGeometry(SIZE, SIZE, N - 1, N - 1).rotateX(-Math.PI / 2), p = geo.attributes.position, nr = geo.attributes.normal;
  for (let j = 0; j < N; j++) for (let i = 0; i < N; i++) {
    const k = j * N + i; p.setY(k, H[k]);
    const v = new THREE.Vector3(-(at(i + 1, j) - at(i - 1, j)), 2 * CELL, -(at(i, j + 1) - at(i, j - 1))).normalize(); nr.setXYZ(k, v.x, v.y, v.z);
  }
  geo.computeBoundingSphere();
  const mat = kasar(new THREE.MeshStandardMaterial({ roughness: 1, metalness: 0 }));
  mat.onBeforeCompile = (s) => {
    Object.assign(s.uniforms, { uData: shared.data, uNoise: shared.noise, uTime: time, gD: { value: tex.grassD }, gN: { value: tex.grassN }, mD: { value: tex.mudD }, mN: { value: tex.mudN }, rD: { value: tex.rockD }, rN: { value: tex.rockN } });
    s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nvarying vec3 vW; varying vec3 vWN;').replace('#include <begin_vertex>', '#include <begin_vertex>\nvW = position; vWN = normal;');
    s.fragmentShader = s.fragmentShader.replace('#include <common>', `#include <common>
      varying vec3 vW; varying vec3 vWN; uniform sampler2D uData,uNoise,gD,gN,mD,mN,rD,rN; uniform float uTime; ${CLOUD_GLSL}
      vec3 tN; float tR, tB;`)
      .replace('#include <map_fragment>', `
        vec2 q = vW.xz; float gm = texture2D(uData, (q/${SIZE}.+.5)*${((N - 1) / N).toFixed(6)}+${(.5 / N).toFixed(6)}).a;
        float mc = macro(q); vec3 wn = normalize(vWN); float sl = 1.-wn.y;
        vec3 g = texture2D(gD, q*.38).rgb, m = texture2D(mD, q*.31).rgb;
        vec2 ruv = abs(wn.x) > abs(wn.z) ? vW.zy : vW.xy; vec3 r = vec3(0.), b = vec3(0.,0.,1.);
        float dm = 1.-smoothstep(.25,.75, gm + (m.g-.3)*.9); float far = smoothstep(18., 90., length(vW-cameraPosition)); vec4 nk = texture2D(uNoise, q*.011+.13), nh = texture2D(uNoise, q*.047); // bercak besar dan rumpun
        float batuan = smoothstep(.60,.70, nk.g*.62+nh.g*.38 + smoothstep(.03,.14,sl)*.13)*smoothstep(40.,85.,length(vW-cameraPosition)); // singkapan batu di lereng jauh
        float rm = max(smoothstep(.16,.26, sl + (mc-.5)*.12), batuan);
        vec2 rx = dFdx(ruv)*.16, ry = dFdy(ruv)*.16; if (rm > 0.) { r = textureGrad(rD, ruv*.16, rx, ry).rgb; b = textureGrad(rN, ruv*.16, rx, ry).xyz*2.-1.; // tebing hanya dibaca di tempat curam
          float lp = texture2D(uNoise, vec2(vW.y*.030+nk.g*.22, .37)).g, ck = texture2D(uNoise, vec2(ruv.x*.050+nh.r*.10, vW.y*.019+nh.g*.05)).g, c2 = texture2D(uNoise, vec2((ruv.x+.8)*.050+nh.r*.10, vW.y*.019+nh.g*.05)).g; vec3 rb = textureGrad(rD, ruv*.037, rx*.23, ry*.23).rgb; // lapisan mendatar, celah tegak, dan bongkah besar
          r = mix(r, rb*1.15, .45)*(.50+.95*smoothstep(.36,.62,lp))*(.42+.80*smoothstep(.36,.54,ck)); r *= vec3(1.18,.92,.86); b.x += (ck-c2)*(2.5+4.*nh.g); }
        vec3 gc = g*mix(vec3(.50,.46,.26), vec3(.78,.62,.33), mc);
        // rumput dari jauh: warna sama dengan helai di dekat pemain, rumpun terang gelap, dan semak tua
        float rp = nh.g*.55 + texture2D(uNoise, q*.16).g*.45, hl = texture2D(uNoise, q*vec2(.021,.017)).b; vec3 fieldC = mix(vec3(.115,.120,.036), vec3(.36,.255,.10), smoothstep(.34,.62,mc*.55+nk.r*.45)); fieldC *= .50+1.05*smoothstep(.30,.68,rp)+.35*(hl-.5);
        float smk = smoothstep(.66,.72, nh.g*.7+texture2D(uNoise, q*.09+.4).g*.3)*far; fieldC = mix(fieldC, mix(vec3(.050,.048,.022), vec3(.13,.045,.05), step(.5,nk.g)), smk*.85); tB = far*gm*(1.-rm)*(1.-smk*.7)*smoothstep(.25,.7,rp);
        gc = mix(gc*.55, fieldC, far*gm);
        vec3 c = mix(gc, m*vec3(.62,.52,.46), dm); c = mix(c, r*vec3(.78,.70,.68), rm);
        diffuseColor.rgb = c * mix(.75, 1.2, mc);
        vec3 a = mix(texture2D(gN, q*.38).xyz, texture2D(mN, q*.31).xyz, dm)*2.-1.; tN = vec3(a.x,0.,a.y)*(1.-far*.6) + vec3(nh.r-.5,0.,nh.g-.5)*far*1.5;
        tN = mix(tN, abs(wn.x)>abs(wn.z) ? vec3(0.,b.y,b.x) : vec3(b.x,b.y,0.), rm)*1.1; tR = mix(.95,.8,max(dm,rm)*(1.-m.g));`)
      .replace('#include <emissivemap_fragment>', `{ vec3 vd = normalize(vW-cameraPosition); float bk = pow(max(dot(vd, vec3(${SUN_XZ.x.toFixed(4)},0.,${SUN_XZ.y.toFixed(4)})),0.),3.); totalEmissiveRadiance += diffuseColor.rgb*vec3(1.5,.92,.42)*tB*(.10+.75*bk)*cloudShade(vW.xz, uTime)*pow(dot(fogColor, vec3(.333)), 3.); }`) // helai tembus cahaya saat menghadap matahari
      .replace('#include <roughnessmap_fragment>', 'float roughnessFactor = tR;')
      .replace('#include <normal_fragment_maps>', 'normal = normalize(mat3(viewMatrix) * normalize(wn + tN));')
      .replace('#include <lights_fragment_begin>', THREE.ShaderChunk.lights_fragment_begin.replace('getDirectionalLightInfo( directionalLight, directLight );', 'getDirectionalLightInfo( directionalLight, directLight ); directLight.color *= cloudShade(vW.xz, uTime);'));
  };
  const m = new THREE.Mesh(geo, mat); m.userData.latar = 8; m.receiveShadow = true; scene.add(m); tanah(m);

  // Pegunungan jauh: cincin dengan celah ke arah matahari
  const A = 420, B = 64, pos = [], idx = [], sa = Math.atan2(SUN_XZ.y, SUN_XZ.x);
  for (let b = 0; b <= B; b++) for (let a = 0; a <= A; a++) {
    const t = b / B, an = a / A * Math.PI * 2, R = 285 + Math.pow(t, 1.5) * 2600, x = Math.cos(an) * R, z = Math.sin(an) * R;
    let da = Math.abs(((an - sa + Math.PI * 3) % (Math.PI * 2)) - Math.PI); const open = smooth(.16, .85, da);
    const wx = (fbm(x * .0022 + 1, z * .0022, 3) - .44) * 620, wz = (fbm(x * .0022 + 31, z * .0022 + 9, 3) - .44) * 620;
    let rg = 0, k = .52, pv = 1, fx = (x + wx) * .0021 + 3, fz = (z + wz) * .0021 + 7;
    for (let o = 0; o < 6; o++) { const n = 1 - Math.abs(noise(fx, fz) * 2 - 1); const m = n * n * pv; rg += k * m; pv = Math.min(1, m * 1.9); [fx, fz] = [fx * 1.68 - fz * 1.26 + 5, fx * 1.26 + fz * 1.68 + 2]; k *= .5; }
    const base = b === 0 ? -14 : (t < .12 ? -10 : 0);
    const y = b < 2 ? height(Math.max(-318, Math.min(318, x)), Math.max(-318, Math.min(318, z))) - 9 : base + 18 * open + rg * smooth(.03, .55, t) * (60 + 760 * open) - (1 - open) * 26;
    pos.push(x, y, z);
    if (a < A && b < B) { const i = b * (A + 1) + a; idx.push(i, i + 1, i + A + 1, i + 1, i + A + 2, i + A + 1); }
  }
  const mg = new THREE.BufferGeometry(); mg.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); mg.setIndex(idx); mg.computeVertexNormals();
  const mm = kasar(new THREE.MeshStandardMaterial({ roughness: 1 }));
  mm.onBeforeCompile = (s) => {
    Object.assign(s.uniforms, { rD: { value: tex.rockD }, uNoise: shared.noise });
    s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nvarying vec3 vW; varying vec3 vWN;').replace('#include <begin_vertex>', '#include <begin_vertex>\nvW = position; vWN = normal;');
    s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\nvarying vec3 vW; varying vec3 vWN; uniform sampler2D rD,uNoise;').replace('#include <map_fragment>', `
      vec3 w = abs(normalize(vWN)); vec3 r = texture2D(rD, vW.zy*.012).rgb*w.x + texture2D(rD, vW.xy*.012).rgb*w.z + texture2D(rD, vW.xz*.012).rgb*w.y;
      float n = texture2D(uNoise, vW.xz*.002).g; float gr = smoothstep(.62,.80, w.y + (n-.5)*.35) * smoothstep(330.,120., vW.y);
      float det = dot(r, vec3(.33)); float sn = smoothstep(.50,.62, w.y+(n-.5)*.3+(det-.35)*.7)*smoothstep(250.,400., vW.y+(n-.5)*160.);
      float l1 = texture2D(uNoise, vW.xz*.013).g, l2 = texture2D(uNoise, vW.xz*.041+.3).g; vec3 lereng = mix(vec3(.10,.095,.035), vec3(.27,.20,.085), smoothstep(.35,.65,n*.5+l1*.5))*(.45+1.1*smoothstep(.32,.68,l1*.5+l2*.5)); lereng = mix(lereng, vec3(.055,.045,.028), smoothstep(.58,.66,l2*.6+l1*.4)*.8); gr *= 1.-.55*smoothstep(.55,.70,l1*.6+n*.4);
      diffuseColor.rgb = mix(mix(r*r*vec3(1.35,1.18,1.25), lereng, gr), vec3(.78,.76,.84), sn);`);
  };
  const gunung = new THREE.Mesh(mg, mm); gunung.userData.latar = 9; scene.add(gunung);
}
