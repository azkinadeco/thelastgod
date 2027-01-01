// Bahan semi realistis untuk tokoh milik pemilik: bentuk dan berkas aset TIDAK diubah, semua detail dihitung di bahan dari letak titik pada pose diam.
// ?rupa=lama mengembalikan tampilan aslinya.
import * as THREE from 'three';
export const mutu = { hemat: false }; // true di preset Low: satu bacaan gambar, bukan tiga
export const NYATA = !/[?&]rupa=lama/.test(location.search);
const acak = (x, y, s) => { const h = Math.sin(x * 127.1 + y * 311.7 + s * 74.7) * 43758.5453; return h - Math.floor(h); }, TEX = {};
function ubin(nama, N, tinggi) { // rg = kemiringan, b = tinggi, a = belang lembut; semuanya bersambung di tepi
  if (TEX[nama]) return TEX[nama]; const H = new Float32Array(N * N), D = new Uint8Array(N * N * 4); for (let y = 0; y < N; y++) for (let x = 0; x < N; x++) H[y * N + x] = tinggi(x / N, y / N);
  const nz = (u, v, k, s) => { const x = u * k, y = v * k, i = Math.floor(x), j = Math.floor(y), e = x - i, f = y - j, a = e * e * (3 - 2 * e), b = f * f * (3 - 2 * f), q = (p, r) => acak((i + p) % k, (j + r) % k, s); return (q(0, 0) * (1 - a) + q(1, 0) * a) * (1 - b) + (q(0, 1) * (1 - a) + q(1, 1) * a) * b; }, kl = (x) => Math.max(0, Math.min(255, x * 255));
  for (let y = 0; y < N; y++) for (let x = 0; x < N; x++) { const i = y * N + x, g = (a, b) => H[((y + b + N) % N) * N + (x + a + N) % N], u = x / N, v = y / N; D[i * 4] = kl(.5 + (g(1, 0) - g(-1, 0)) * 1.1); D[i * 4 + 1] = kl(.5 + (g(0, 1) - g(0, -1)) * 1.1); D[i * 4 + 2] = kl(H[i]); D[i * 4 + 3] = kl(nz(u, v, 5, 1) * .5 + nz(u, v, 11, 2) * .3 + nz(u, v, 23, 3) * .2); }
  const t = new THREE.DataTexture(D, N, N); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.magFilter = THREE.LinearFilter; t.minFilter = THREE.LinearMipmapLinearFilter; t.generateMipmaps = true; t.anisotropy = 4; t.needsUpdate = true; return (TEX[nama] = t);
}
const sel = (u, v, k, s) => { const x = u * k, y = v * k, i = Math.floor(x), j = Math.floor(y); let a = 9, b = 9; for (let q = -1; q < 2; q++) for (let p = -1; p < 2; p++) { const m = (i + p + k) % k, n = (j + q + k) % k, d = Math.hypot(i + p + acak(m, n, s) - x, j + q + acak(m, n, s + 5) - y); if (d < a) { b = a; a = d; } else if (d < b) b = d; } return [a, b]; };
const halus = (a, b, x) => { const t = Math.max(0, Math.min(1, (x - a) / (b - a))); return t * t * (3 - 2 * t); };
const UBIN = {
  kulit: () => ubin('kulit', 512, (u, v) => { const [a] = sel(u, v, 40, 1), [c, d] = sel(u, v, 26, 9); return .80 - .55 * (1 - halus(.05, .36, a)) - .22 * (1 - halus(0, .16, d - c)); }),
  jaket: () => ubin('jaket', 512, (u, v) => { const [a, b] = sel(u, v, 34, 3), [c, d] = sel(u, v, 11, 7); return .15 + .62 * halus(.02, .30, b - a) + .20 * halus(0, .12, d - c); }),
  kain: () => ubin('kain', 256, (u, v) => { const k = 32, x = u * k, y = v * k, g = (Math.floor(x) + Math.floor(y)) % 4 < 2, a = Math.sin(x * Math.PI) ** 2, b = Math.sin(y * Math.PI) ** 2; return .2 + .6 * (g ? a * (.6 + .4 * b) : b * (.6 + .4 * a)) + .12 * acak(Math.floor(x), Math.floor(y), 4); }),
};
const GORES = Array.from({ length: 46 }, (_, i) => { const a = (i % 3 ? .35 : 1.9) + (acak(i, 3, 2) - .5) * .9; return [acak(i, 1, 2), acak(i, 2, 2), Math.cos(a), Math.sin(a), .03 + .13 * acak(i, 4, 2), .25 + .75 * acak(i, 5, 2)]; });
UBIN.logam = () => ubin('logam', 256, (u, v) => { let h = .72; const [a] = sel(u, v, 9, 4); h -= .10 * (1 - halus(0, .5, a)); for (const [x, y, c, s, l, k] of GORES) { let p = u - x, q = v - y; p -= Math.round(p); q -= Math.round(q); const t = p * c + q * s, n = Math.abs(q * c - p * s); if (n < .006 && Math.abs(t) < l) h -= .42 * k * (1 - n / .006) * (1 - (t / l) ** 2); } return h + .05 * acak(Math.round(u * 256), Math.round(v * 256), 6); });
const TIGA_HEMAT = `vec4 tiga(float s,out vec3 g){ vec3 n=abs(vBn), p=vBp*s, dx=dFdx(p), dy=dFdy(p); vec4 t; if(n.x>n.y&&n.x>n.z){ t=textureGrad(tUbin,p.zy,dx.zy,dy.zy); g=vec3(0.,t.g-.5,t.r-.5); } else if(n.y>n.z){ t=textureGrad(tUbin,p.xz+.37,dx.xz,dy.xz); g=vec3(t.r-.5,0.,t.g-.5); } else { t=textureGrad(tUbin,p.xy+.71,dx.xy,dy.xy); g=vec3(t.r-.5,t.g-.5,0.); } return t; }`;
const ATUR = { kulit: ['kulit', 30, .85], rambut: ['kain', 60, 0], jaket: ['jaket', 15, .62], kain: ['kain', 30, .42], kemeja: ['kain', 30, .42], sepatu: ['jaket', 40, .22], mata: ['kain', 1, 0], daging: ['kulit', 30, .55], kainHalus: ['kain', 30, .38], sarung: ['jaket', 26, .45] };
const GL_UMUM = `uniform sampler2D tUbin; varying vec3 vBp,vBn; varying mat3 vBm; vec3 gGr; vec4 gUb; float gLicin,gBibir,gSkin,gUntai;
float nh(vec2 p){ return fract(sin(dot(p,vec2(127.1,311.7)))*43758.5453); } float nv(vec2 p){ vec2 i=floor(p),f=fract(p); f=f*f*(3.-2.*f); return mix(mix(nh(i),nh(i+vec2(1,0)),f.x),mix(nh(i+vec2(0,1)),nh(i+vec2(1,1)),f.x),f.y); }
float bola(vec3 p,vec3 c,vec3 r){ vec3 q=(p-c)/r; return exp(-dot(q,q)); }
vec4 tiga(float s,out vec3 g){ vec3 w=pow(abs(normalize(vBn)),vec3(5.)); w/=w.x+w.y+w.z; vec3 p=vBp*s; vec4 x=texture2D(tUbin,p.zy),y=texture2D(tUbin,p.xz+.37),z=texture2D(tUbin,p.xy+.71); vec2 a=x.rg-.5,b=y.rg-.5,c=z.rg-.5; g=vec3(0.,a.y,a.x)*w.x+vec3(b.x,0.,b.y)*w.y+vec3(c.x,c.y,0.)*w.z; return x*w.x+y*w.y+z*w.z; }
vec4 belang(float s){ vec3 p=vBp*s; return texture2D(tUbin,p.xy+p.zy*vec2(.73,.21)); } // satu bacaan: cukup untuk belang lembut
`;
// warna tiap jenis bahan, disisipkan sesudah gambar aslinya dibaca
const WARNA = {
  kulit: `{ vec3 P=vec3(abs(vBp.x),vBp.yz); vec3 c=diffuseColor.rgb; float l=dot(c,vec3(.3,.59,.11)), garis=1.-smoothstep(.10,.34,l), muka=smoothstep(1.585,1.615,vBp.y)*smoothstep(.02,.06,vBp.z); garis*=1.-.92*bola(P,vec3(0.,1.6345,.11),vec3(.014,.0026,.04)); vec3 dasar=vec3(.870,.625,.490);
   vec3 k=mix(min(c,vec3(.9,.66,.5))*vec3(.91,.87,.86),dasar,.95); k*=mix(vec3(1.),vec3(.90,.80,.76),.75*bola(vBp,vec3(0.,1.592,.035),vec3(.060,.022,.05))+.5*smoothstep(.0,.9,bola(P,vec3(.011,1.692,.108),vec3(.006,.016,.012)))+.6*bola(P,vec3(.034,1.7215,.105),vec3(.020,.0045,.02))); // bayangan gaya cel diredam, cahaya game yang membentuk wajah
   { float dd=smoothstep(.015,.04,vBp.z)*step(vBp.y,1.56), sl=(P.y-1.486-.20*P.x)/.0036, tu=exp(-sl*sl)*smoothstep(.009,.017,P.x)*smoothstep(.078,.050,P.x), te=P.x/.0042, tg=exp(-te*te)*smoothstep(1.474,1.450,P.y), ot=(P.x-.010-.42*(P.y-1.495))/.0042, ur=exp(-ot*ot)*smoothstep(1.495,1.510,P.y)*smoothstep(1.56,1.535,P.y); // selangka, belah dada, urat leher
   k*=mix(vec3(1.),vec3(.74,.58,.52),dd*clamp(.62*tu+.55*tg+.30*ur+.5*bola(P,vec3(0.,1.489,.06),vec3(.010,.008,.05)),0.,.75)); k*=mix(vec3(1.),vec3(.86,.77,.72),dd*smoothstep(1.503,1.472,P.y)); }
   vec4 bl=belang(5.); k*=1.+(bl.a-.5)*vec3(.16,.24,.26); k*=mix(vec3(1.),vec3(.94,.87,.84),(1.-gUb.b));
   float rona=.55*bola(P,vec3(.040,1.682,.095),vec3(.020,.016,.04))+.55*bola(P,vec3(0.,1.671,.130),vec3(.011,.009,.02))+.7*smoothstep(.066,.076,P.x)*smoothstep(1.66,1.68,P.y)+.25*bola(P,vec3(0.,1.615,.10),vec3(.016,.010,.03))+.30*bola(P,vec3(.036,1.706,.10),vec3(.018,.007,.03)); k*=mix(vec3(1.),vec3(.98,.80,.77),clamp(rona,0.,1.));
   float hidup=bola(P,vec3(0.,1.655,.115),vec3(.016,.006,.03))+smoothstep(1.655,1.625,P.y)*muka; k*=mix(vec3(1.),vec3(.955,.965,.975),clamp(hidup,0.,1.)*.7); // bayang cukur sangat tipis
   float lx=1.-P.x/.0215; gBibir=muka*step(.09,vBp.z)*smoothstep(0.,.35,lx)*smoothstep(1.6285,1.6325,P.y)*smoothstep(1.6485,1.6455,P.y+.10*max(0.,P.x-.006)); k=mix(k,k*vec3(.90,.66,.64)*(.94+.12*nv(vec2(vBp.x*2600.,vBp.y*260.))),gBibir*.72);
   float alis=muka*smoothstep(1.7135,1.7165,P.y-.0006)*step(P.y,1.7385)*smoothstep(-.0006,.0016,P.y-(1.7165+.17*(P.x-.012)))*step(.006,P.x), bawah=muka*smoothstep(1.7135,1.7115,P.y);
   float arah=P.y-.34*P.x, u1=nv(vec2(arah*3600.,P.x*190.)), u2=nv(vec2((P.y-.62*P.x)*3100.+9.,P.x*170.)), helai=smoothstep(.22,.62,max(u1,u2)); vec3 gelap=mix(c,vec3(.020,.014,.011),.8);
   float tutup=garis*mix(1.,mix(.74,.98,helai),alis)*mix(1.,.58,bawah); gSkin=1.-tutup; diffuseColor.rgb=mix(k,gelap,tutup); gLicin=.60-.13*bola(P,vec3(0.,1.765,.125),vec3(.035,.022,.04))-.15*bola(P,vec3(0.,1.685,.13),vec3(.010,.028,.03))-.07*bola(P,vec3(.038,1.690,.10),vec3(.016,.012,.03)); gLicin=mix(gLicin+(1.-gUb.b)*.16,.36,gBibir); }`,
  rambut: `{ vec2 sel=fract(vMapUv*12.); float s=vMapUv.x*12., a=nv(vec2(s*34.,vMapUv.y*9.)), b=nv(vec2(s*80.+3.,vMapUv.y*14.)), c2=nv(vec2(s*9.,vMapUv.y*5.)); gUntai=a*.6+b*.4; float l=dot(diffuseColor.rgb,vec3(.33)); vec3 d=vec3(.0230,.0195,.0200); diffuseColor.rgb=mix(diffuseColor.rgb,d,.62)*(.35+1.25*gUntai)*(.75+.50*c2); gLicin=.50+.16*(1.-gUntai); }`,
  jaket: `{ vec4 b=belang(2.1); float l=dot(diffuseColor.rgb,vec3(.33)); diffuseColor.rgb*=.78+.34*gUb.b; diffuseColor.rgb=mix(diffuseColor.rgb,diffuseColor.rgb*vec3(1.10,1.02,.94),b.a); gLicin=mix(.58,.38,smoothstep(.35,.8,gUb.b))+(b.a-.5)*.26; }`,
  kain: `{ vec4 b=belang(3.3); diffuseColor.rgb*=(.74+.50*gUb.b)*(.90+.20*b.a); gLicin=.90-.10*gUb.b; }`,
  // kemeja Zero: jahitan di lipatan kerah V, jalur kancing, dan kancing (posisinya dari tools/kerah_zero.py)
  kemeja: `{ vec4 b=belang(3.3); diffuseColor.rgb*=(.74+.50*gUb.b)*(.90+.20*b.a); gLicin=.90-.10*gUb.b; if(vBp.y>1.06&&vBp.z>.03){ float x=abs(vBp.x), y=vBp.y, t=max(0.,y-1.406), lb=y<1.4855?.0095+.165*t:.0122, d=lb-(x-.52*t+1.4*t*t), k=step(1.408,y)*step(y,1.545);
   float putus=smoothstep(.30,.42,abs(fract(y*330.)-.5)*2.); diffuseColor.rgb*=1.-.5*k*smoothstep(-.0055,-.0004,d)*step(d,-.0002); diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.085,.080,.082),k*putus*smoothstep(.0007,.0003,abs(d-.0028))*.85); diffuseColor.rgb*=1.+.9*k*smoothstep(.0012,.0,d)*step(0.,d);
   float j=step(y,1.400)*max(smoothstep(.0007,.0003,abs(vBp.x+.0160)),smoothstep(.0007,.0003,abs(vBp.x-.0080))); diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.075,.070,.072),j*putus*.8);
   float yk=y>1.3535?1.382:y>1.2965?1.325:y>1.238?1.268:y>1.1825?1.208:y>1.1315?1.157:1.106; vec2 q=vec2(vBp.x+.004,y-yk); float r=length(q), kc=smoothstep(.0066,.0060,r); diffuseColor.rgb*=1.-.55*smoothstep(.0095,.0062,r)*(1.-kc); vec2 lg=abs(q)-.0014; vec3 wk=vec3(.060,.056,.058)*(1.+.7*smoothstep(.0042,.0052,r))*(1.-.9*smoothstep(.0009,.0005,length(lg))); diffuseColor.rgb=mix(diffuseColor.rgb,wk,kc); gLicin=mix(gLicin,.32,kc); } }`,
  // kulit bertekstur foto (Sirenna, Cthollia): warnanya dipertahankan, hanya pori, belang tipis, dan kilap
  daging: `{ vec3 c=diffuseColor.rgb; float l=dot(c,vec3(.3,.59,.11)), mr=(c.r-c.g)/max(c.r,.02); gSkin=smoothstep(.10,.32,l); gBibir=smoothstep(.55,.75,mr)*step(.02,l); vec4 bl=belang(5.); c*=1.+(bl.a-.5)*vec3(.10,.16,.17)*gSkin; c*=mix(vec3(1.),vec3(.95,.89,.87),(1.-gUb.b)*gSkin); diffuseColor.rgb=c; gLicin=mix(.52+(1.-gUb.b)*.18,.34,gBibir); }`,
  kainHalus: `{ vec4 b=belang(3.3); diffuseColor.rgb*=(.78+.44*gUb.b)*(.92+.16*b.a); gLicin=.84-.10*gUb.b; }`,
  sarung: `{ vec4 b=belang(2.6); diffuseColor.rgb*=.82+.28*gUb.b; gLicin=mix(.56,.36,smoothstep(.35,.8,gUb.b))+(b.a-.5)*.2; }`,
  sepatu: `{ vec4 b=belang(4.); diffuseColor.rgb*=(.90+.12*gUb.b)*mix(vec3(1.),vec3(.90,.87,.82),smoothstep(.45,.75,b.a)*.6); gLicin=.50+.20*(1.-gUb.b); }`,
};
const MATA = `{ float y=vBp.y; vec2 q=ep; float a=atan(q.y,q.x), r=length(q); float ser=nv(vec2(a*9.55,r*2.))*.5+nv(vec2(a*23.,r*3.+5.))*.5; ser=mix(ser,nv(vec2(a*4.+20.,r*7.)),.25);
 vec3 sk=vec3(.60,.555,.53)*(1.-.10*nv(eu*60.)); sk=mix(sk,vec3(.52,.27,.23),smoothstep(1.5,2.9,r)*.45); float ur=smoothstep(.62,.72,nv(vec2(a*14.,r*2.5))); sk=mix(sk,vec3(.50,.20,.17),ur*.16*smoothstep(1.2,2.2,r));
 vec3 ir=mix(vec3(.070,.036,.020),vec3(.135,.078,.044),smoothstep(.40,.80,r))*(.45+1.15*ser); ir+=vec3(.095,.052,.026)*smoothstep(-.15,.75,q.y)*smoothstep(.34,.6,r)*(.4+.8*ser); ir*=mix(1.,.16,smoothstep(.74,1.,r)); ir=mix(ir,vec3(.0025),smoothstep(.37,.31,r));
 vec3 m=mix(ir,sk,smoothstep(.93,1.08,r)); m*=1.-.62*smoothstep(1.7125,1.7195,y); diffuseColor.rgb=m; }`;
export function nyata(h, jenis) {
  const [u, sk, kuat] = ATUR[jenis]; h.uniforms.tUbin = { value: UBIN[u]() };
  h.vertexShader = h.vertexShader.replace('#include <common>', '#include <common>\nvarying vec3 vBp,vBn; varying mat3 vBm;').replace('#include <defaultnormal_vertex>', `#include <defaultnormal_vertex>\n vBp=position; vBn=normal;\n #ifdef USE_SKINNING\n vBm=normalMatrix*mat3(skinMatrix);\n #else\n vBm=normalMatrix;\n #endif`);
  let f = h.fragmentShader.replace('#include <common>', '#include <common>\n' + (mutu.hemat ? GL_UMUM.replace(/vec4 tiga\(.*/, TIGA_HEMAT) : GL_UMUM)).replace('void main() {', 'void main() { gGr=vec3(0.); gUb=vec4(.5); gLicin=.5; gBibir=0.; gSkin=1.; gUntai=.5;' + (kuat ? ` gUb=tiga(${sk.toFixed(1)},gGr);` : ''));
  if (jenis === 'mata') f = f.replace('diffuseColor*=texture2D(map,eu); vec2 ep=(eu-.5)/.168; float er=length(ep);', `vec2 ep=(eu-.5)/.168; float er=length(ep); ${MATA}`).replace('#include <lights_fragment_end>', `#include <lights_fragment_end>\n { vec3 Vn=normalize(vViewPosition); vec2 kp=ep-vec2(-.42,-.04)-Vn.xy*vec2(.25,-.25); float k=(1.-smoothstep(.10,.20,length(kp*vec2(.80,1.2))))+.30*(1.-smoothstep(.04,.13,length(ep-vec2(.34,.40)-Vn.xy*vec2(.2,-.2)))); reflectedLight.directSpecular+=k*(fogColor*1.5+.35)*(1.-uFight*.6); }`);
  else {
    f = f.replace('#include <map_fragment>', '#include <map_fragment>\n' + WARNA[jenis]).replace('#include <roughnessmap_fragment>', `#include <roughnessmap_fragment>\n roughnessFactor=${jenis === 'sepatu' ? 'mix(roughnessFactor,gLicin,.5)' : 'gLicin'};`);
    if (kuat) f = f.replace('#include <normal_fragment_maps>', `#include <normal_fragment_maps>\n { vec3 G=vBm*gGr; G-=normal*dot(G,normal); normal=normalize(normal-G*${kuat.toFixed(2)}*faceDirection${jenis === 'kulit' || jenis === 'daging' ? '*gSkin*(1.-.6*gBibir)' : ''}); }`);
  }
  if (jenis === 'rambut') f = f.replace('#include <lights_fragment_end>', `#include <lights_fragment_end>\n { float tp=1.-saturate(dot(normal,normalize(vViewPosition))), at=.5+.5*normal.y; reflectedLight.indirectSpecular+=fogColor*(.022+.085*at*at)*(.10+1.5*gUntai*gUntai)*(.35+.65*tp); }`);
  let P = THREE.ShaderChunk.lights_physical_pars_fragment; const asal = 'vec3 irradiance = dotNL * directLight.color;'; if (!P.includes(asal)) { console.warn('nyata: potongan cahaya tidak dikenal'); h.fragmentShader = f; return; }
  // kulit: cahaya merembes merah di batas terang dan gelap; rambut: kilap memanjang mengikuti helai; kain: bulu halus di tepi
  if (jenis === 'kulit' || jenis === 'daging') P = P.replace(asal, 'vec3 wr=vec3(.34,.13,.07)*gSkin; float nl0=dot(geometryNormal,directLight.direction); vec3 irradiance=clamp((nl0+wr)/((1.+wr)*(1.+.35*wr)),0.,1.)*directLight.color;').replace('reflectedLight.directSpecular += irradiance *', 'reflectedLight.directSpecular += dotNL * directLight.color *');
  if (jenis === 'rambut') P = P.replace(asal, asal + ' { vec3 dx=dFdx(vViewPosition),dy=dFdy(vViewPosition); vec2 a=dFdx(vMapUv),b=dFdy(vMapUv); vec3 T=-(dx*b.x-dy*a.x)*sign(a.y*b.x-b.y*a.x+1e-12); float tl=dot(T,T); if(tl>0.){ T*=inversesqrt(tl); T=normalize(T+geometryNormal*(gUntai-.5)*.55); vec3 Hh=normalize(directLight.direction+geometryViewDir); float th=dot(T,Hh), s1=sqrt(max(0.,1.-th*th)), ti=dot(normalize(T+geometryNormal*.14),Hh), s2=sqrt(max(0.,1.-ti*ti)), bs=smoothstep(-.15,.45,dot(geometryNormal,directLight.direction)); reflectedLight.directSpecular+=directLight.color*bs*(vec3(.020,.021,.024)*pow(s1,120.)*(.3+gUntai)+vec3(.011,.0095,.009)*pow(s2,26.)*gUntai); } }');
  if (jenis === 'kain' || jenis === 'kemeja' || jenis === 'kainHalus') P = P.replace(asal, asal + ' reflectedLight.directDiffuse+=irradiance*diffuseColorBulu*pow(1.-saturate(dot(geometryNormal,geometryViewDir)),3.);').replace('struct PhysicalMaterial', 'const vec3 diffuseColorBulu=vec3(.016,.016,.018);\nstruct PhysicalMaterial');
  h.fragmentShader = f.replace('#include <lights_physical_pars_fragment>', P);
}
// lapisan halus untuk semua tokoh buatan sendiri (dewa, bos, musuh): pori, butir kulit, anyaman kain, goresan logam. Dipasang dari fx() di foes.js
const LAPIS = { kulit: ['kulit', 30, .40], tubuh: ['jaket', 24, .34], logam: ['logam', 9, .30], kain: ['kain', 27, .34] };
export function lapis(h, k) {
  const [u, sk, kuat] = LAPIS[k]; h.uniforms.tUbin = { value: UBIN[u]() };
  h.vertexShader = h.vertexShader.replace('#include <common>', '#include <common>\nvarying vec3 vBp,vBn; varying mat3 vBm;').replace('#include <defaultnormal_vertex>', '#include <defaultnormal_vertex>\n vBp=position; vBn=normal;\n #ifdef USE_SKINNING\n vBm=normalMatrix*mat3(skinMatrix);\n #else\n vBm=normalMatrix;\n #endif');
  const W = { kulit: 'diffuseColor.rgb*=mix(vec3(.95,.89,.87),vec3(1.02),gUb.b)*(1.+(bl.a-.5)*vec3(.08,.14,.15)); roughnessFactor=clamp(roughnessFactor+(.62-gUb.b)*.22,.2,1.);',
    tubuh: 'diffuseColor.rgb*=mix(.84,1.08,gUb.b)*(1.+(bl.a-.5)*mix(.16,.26,metalnessFactor)); roughnessFactor=clamp(roughnessFactor+(.55-gUb.b)*.20+(bl.a-.5)*.22*metalnessFactor,.12,1.);',
    logam: 'diffuseColor.rgb*=mix(.70,1.04,smoothstep(.30,.72,gUb.b))*(1.+(bl.a-.5)*.24); roughnessFactor=clamp(roughnessFactor+(.70-gUb.b)*.35+(bl.a-.5)*.26,.10,1.);',
    kain: 'diffuseColor.rgb*=mix(.76,1.16,gUb.b)*(1.+(bl.a-.5)*.18); roughnessFactor=clamp(roughnessFactor+.06-gUb.b*.10,.2,1.);' }[k];
  h.fragmentShader = h.fragmentShader.replace('#include <common>', '#include <common>\n' + (mutu.hemat ? GL_UMUM.replace(/vec4 tiga\(.*/, TIGA_HEMAT) : GL_UMUM)).replace('#include <metalnessmap_fragment>', `#include <metalnessmap_fragment>\n { gGr=vec3(0.); gUb=tiga(${sk.toFixed(1)},gGr); vec4 bl=belang(${(sk * .14).toFixed(2)}); ${W} }`)
    .replace('#include <normal_fragment_maps>', `#include <normal_fragment_maps>\n { float dk=smoothstep(14.,5.,length(vViewPosition)); vec3 G=vBm*gGr; G-=normal*dot(G,normal); normal=normalize(normal-G*${kuat.toFixed(2)}*dk*faceDirection); }`);
  if (k === 'kain') { const asal = 'vec3 irradiance = dotNL * directLight.color;', P = THREE.ShaderChunk.lights_physical_pars_fragment; if (P.includes(asal)) h.fragmentShader = h.fragmentShader.replace('#include <lights_physical_pars_fragment>', P.replace(asal, asal + ' reflectedLight.directDiffuse+=irradiance*(material.diffuseColor*.10+.006)*pow(1.-saturate(dot(geometryNormal,geometryViewDir)),3.);')); }
}
export function rapikan(m, n) { // untuk tokoh yang memakai bahan bawaan asetnya
  const j = !NYATA ? null : /Body_[1-4]$/.test(n) ? 'daging' : /skirt|bra|under/.test(n) ? 'kainHalus' : /glove/.test(n) ? 'sarung' : null; if (!j) return; m.onBeforeCompile = (h) => nyata(h, j); m.customProgramCacheKey = () => 'rapi' + j;
}
export const jenis = (n) => /Kulit/.test(n) ? 'kulit' : /Rambut/.test(n) ? 'rambut' : /Mata$/.test(n) ? 'mata' : /Mantel/.test(n) ? 'jaket' : /Baju$/.test(n) ? 'kemeja' : /Baju/.test(n) ? 'kain' : /Sepatu/.test(n) ? 'sepatu' : null;
