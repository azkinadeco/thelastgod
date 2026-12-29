// Prolog "Lembur": menyetir di tol malam hujan. Dunia bergerak ke arah kamera, mobil tetap di z=0.
// Bahan di luar mobil menulis alpha 0, kabin alpha 1, supaya Post tahu bagian mana yang terkena air kaca.
import * as THREE from 'three';
import { Cabin, EYE } from './cabin.js';

const GAP = 34, NT = 4, LANE = 3.6; // jarak lampu jalan, jumlah mobil lain, lebar lajur
const U = { uS: { value: 0 }, uT: { value: 0 }, uX: { value: 0 }, uG: { value: 0 }, uBk: { value: 0 }, uCar: { value: Array.from({ length: NT }, () => new THREE.Vector3(0, 0, 60)) }, uOpp: { value: Array.from({ length: 6 }, () => new THREE.Vector3(-13, .7, -99)) }, uFl: { value: 0 } };
const LIGHT = /* glsl */`
uniform float uS,uT,uX,uG,uBk,uFl; uniform vec3 uCar[${NT}], uOpp[6];
const vec3 LC = vec3(1.,.56,.22);
float h1(float n){ return fract(sin(n*91.17)*43758.5); }
float h2(vec2 p){ return fract(sin(dot(p,vec2(127.1,311.7)))*43758.5); }
float vn(vec2 p){ vec2 i=floor(p),f=fract(p); f=f*f*(3.-2.*f); return mix(mix(h2(i),h2(i+vec2(1,0)),f.x),mix(h2(i+vec2(0,1)),h2(i+vec2(1,1)),f.x),f.y); }
vec3 lampPos(float i){ float z = uBk>.5 ? i*${GAP}.+mod(uS,${GAP}.) : -(i*${GAP}. - mod(uS,${GAP}.)); return vec3(8.6, 8.4, z); }
vec3 night(vec3 p, vec3 n){                     // lampu jalan + lampu depan mobil kita
  vec3 c = vec3(.020,.028,.056)*(n.y*.5+1.)+vec3(.16,.19,.34)*uFl*(n.y*.5+.6);
  for (int i=-1;i<4;i++){ vec3 d = lampPos(float(i))-p; float r=dot(d,d); c += LC*max(dot(n,d)/sqrt(r),0.)*62./(r+34.); }
  vec3 h = p-vec3(uX,.7,-1.8); float l=length(h); vec3 hd=h/l; float cone = (1.-uBk)*smoothstep(.90,.992,dot(hd,normalize(vec3(.03,-.045,-1.))));
  c += vec3(.86,.92,1.)*cone*(max(dot(n,-hd),0.)*.9+.03)*420./(l*l+110.);
  return c; }
vec3 air(vec3 c, float d){ return mix(c, vec3(.022,.020,.030)+LC*.018+vec3(.02,.03,.07)*uFl, 1.-exp(-d*.0105)); }
// versi murah untuk pantulan di jalan: warna langit dan kolom cahaya gedung tanpa jendela
vec3 cityR(vec3 d, float ha){ float h=d.y; vec3 c=mix(vec3(.080,.046,.056),vec3(.008,.013,.034),smoothstep(-.02,.42,h))+vec3(.20,.085,.030)*exp(-h*10.)*.8+vec3(.03,.07,.12)*exp(-h*7.)*.5+vec3(.30,.34,.55)*uFl*.4; float b=ha*40., f=fract(b), k=h1(floor(b)+13.7); c+=mix(vec3(1.,.55,.22),vec3(.25,.7,1.2),step(.62,h1(floor(b)+2.)))*k*k*k*smoothstep(0.,.3,f)*smoothstep(1.,.7,f)*exp(-h*22.)*.75; return c; }
// kota di cakrawala: tiga lapis gedung, jendela hangat/dingin, papan neon, lampu merah di puncak
vec3 city(vec3 d){ float h=d.y; vec3 c=mix(vec3(.080,.046,.056),vec3(.008,.013,.034),smoothstep(-.02,.42,h)); vec2 q=d.xz/(abs(h)+.10); float n=vn(q*1.3+uT*.02)*.62+vn(q*3.1-uT*.03)*.38; c*=.45+1.1*n; c+=vec3(.20,.085,.030)*exp(-abs(h)*10.)*(.45+.8*vn(vec2(d.x*4.,1.)))+vec3(.03,.07,.12)*exp(-abs(h)*7.)*vn(vec2(d.x*2.3+7.,3.));
  c+=vec3(.55,.62,1.)*uFl*smoothstep(.35,.85,n)*exp(-pow((d.x+.35)*1.6,2.));
  if(h>-.004&&h<.30) for(int k=0;k<3;k++){ float K=float(k), sc=mix(40.,120.,K*.5), a=atan(d.x,-d.z)*sc+K*13.7; float b=floor(a), f=fract(a), r=h1(b+K*31.), r2=h1(b*1.7+K*7.+2.); float ctr=exp(-pow((atan(d.x,-d.z)+.16)*1.7,2.)); float H=(.018+.085*r*r*r2+.060*r)*mix(1.,.62,K*.5)*(.45+.70*ctr); float w=.5-.12*r2-(h>H*.72?.10*r:0.); float ed=smoothstep(.5,.5-fwidth(a)*1.2,abs(f-.5)+.5-w); if(h<H&&ed>.02){
      float fd=.55-.42*K*.5; vec3 bc=mix(vec3(.050,.034,.046),vec3(.010,.012,.022),fd)+vec3(.10,.045,.02)*exp(-h*26.)*.55; vec2 u=vec2(f*(5.+floor(r2*5.)),h*sc*3.4); vec2 id=floor(u), fu=fract(u); float on=step(.60-.12*r,h2(id+b*7.3+K)); float px=fwidth(u.x)+fwidth(u.y); float wn=mix(smoothstep(.18,.32,fu.x)*smoothstep(.86,.72,fu.x)*smoothstep(.2,.34,fu.y)*smoothstep(.85,.7,fu.y)*on,.17,smoothstep(.5,1.4,px));
      vec3 wc=mix(vec3(1.,.62,.28),vec3(.55,.78,1.),step(.72,h2(vec2(b,3.)+K))); bc+=wc*wn*(.55+.9*h2(id+3.))*mix(1.05,.45,K*.5); if(r>.76&&k<2){ float st=smoothstep(.10,.03,abs(f-.5))*step(h,H*.9)*step(H*.30,h); vec3 nc=r2>.66?vec3(.1,.9,1.6):r2>.33?vec3(1.7,.15,.65):vec3(1.5,.55,.10); bc+=nc*st*(.75+.25*sin(uT*2.+b)); } c=mix(c,bc,ed); break; }
    if(r>.80){ vec2 t=vec2((f-.5)/sc,h-H-.004); c+=vec3(2.2,.10,.06)*exp(-dot(t,t)*160000.)*step(.0,sin(uT*2.4+b)); } }
  c=mix(c,vec3(.018,.015,.020),smoothstep(.0,-.012,h)); return c; }`;
const VS = `varying vec3 vP; varying vec3 vN; varying vec2 vUv2; void main(){ vUv2=uv; vec4 q=vec4(position,1.); vec3 n=normal;
#ifdef USE_INSTANCING
 q=instanceMatrix*q; n=mat3(instanceMatrix)*n;
#endif
 q=modelMatrix*q; vP=q.xyz; vN=normalize(mat3(modelMatrix)*n); gl_Position=projectionMatrix*viewMatrix*q; }`;
const mat = (fs, o = {}) => new THREE.ShaderMaterial({ vertexShader: VS, fragmentShader: `varying vec3 vP; varying vec3 vN; varying vec2 vUv2;\n${LIGHT}\n${fs}`, uniforms: { ...U, ...(o.u || {}) }, side: THREE.DoubleSide, ...(o.p || {}) });
const solid = (rgb, gloss = .3) => mat(`uniform vec3 col; void main(){ vec3 n=normalize(vN), v=normalize(cameraPosition-vP); if(dot(n,v)<0.)n=-n; vec3 c=col*night(vP,n);
  vec3 r=reflect(-v,n); for(int i=-1;i<4;i++) c+=LC*${gloss.toFixed(2)}*pow(max(dot(r,normalize(lampPos(float(i))-vP)),0.),60.)*2.; gl_FragColor=vec4(air(c,length(vP-cameraPosition)),0.); }`, { u: { col: { value: new THREE.Vector3(...rgb) } } });
const glow = (rgb) => mat('uniform vec3 col; void main(){ gl_FragColor=vec4(col*exp(-length(vP-cameraPosition)*.006),0.); }', { u: { col: { value: new THREE.Vector3(...rgb) } } });

const LINES = [ // [detik, teks]
  [2.5, 'Hampir jam dua belas. Lembur lagi, padahal ini hari Jumat.'], [8, 'Waktu kuliah, aku kenal hampir semua orang di kampus.'], [13.5, 'Sekarang yang menyapaku tiap pagi cuma mesin absen.'],
  [33, 'Nanti saja, Bu. Kutelepon balik kalau sudah sampai rumah.'], [39, 'Besok bangun jam enam, kerja, pulang malam. Lusa sama lagi.'], [45, 'Masa hidupku cuma begini terus sampai tua?']];
export const RING = 21, GLITCH = 51, END = 57;

export class Prologue {
  constructor(carGltf, ui, inside) {
    this.ui = ui; this.scene = new THREE.Scene(); this.cam = new THREE.PerspectiveCamera(62, 1, .05, 900); this.ambient = U;
    const S = this.scene, add = (g, m, p = S) => { const o = new THREE.Mesh(g, m); o.frustumCulled = false; p.add(o); return o; };
    // langit mendung + cahaya kota di cakrawala
    const sky = add(new THREE.SphereGeometry(800, 32, 16), mat(`void main(){ vec3 d=normalize(vP-cameraPosition); vec3 c=city(d);
      if(uG>0.){ float x=d.x-.10+.05*(vn(vec2(d.y*9.,2.))-.5)+.02*(vn(vec2(d.y*40.,5.))-.5); float w2=.09*uG*(.3+vn(vec2(d.y*12.,9.))); float k=smoothstep(w2,w2*.8,abs(x))*step(d.z,0.); c=mix(c,vec3(1.3,.85,.42)*(1.+d.y),k); c+=vec3(1.5,.6,2.8)*exp(-max(abs(x)-w2,0.)*40.)*uG*step(d.z,0.); }
      gl_FragColor=vec4(c,0.); }`, { p: { depthWrite: false } })); sky.renderOrder = 2; // terakhir di antara benda padat: bagian yang tertutup kabin dan jalan tidak dihitung
    // jalan basah: pantulan lampu dihitung langsung, tanpa render kedua
    const road = add(new THREE.PlaneGeometry(60, 420, 1, 1).rotateX(-Math.PI / 2), mat(`void main(){ vec2 w=vec2(vP.x, vP.z-uS); vec3 V=vP-cameraPosition; float dist=length(V); V/=dist;
      float ax=abs(vP.x+1.8-${LANE.toFixed(1)}*.0); float onR=max(smoothstep(7.5,7.4,abs(vP.x)),smoothstep(-9.6,-9.7,vP.x)*smoothstep(-19.6,-19.5,vP.x)); float g=vn(w*38.)*.5+vn(w*90.)*.5; float fade=exp(-dist*.05); g=mix(.5,g,fade);
      float pud=smoothstep(.50,.66,vn(w*vec2(.55,.16))*.7+vn(w*1.7)*.3); float rut=exp(-pow((abs(mod(vP.x+5.4,3.6)-1.8)-.8)*3.,2.)); float wet=clamp(.35+pud*.65+rut*.25,0.,1.);
      vec3 alb=mix(vec3(.045,.052,.034)*(.5+g), vec3(.085,.086,.092)*(.5+g), onR);
      float ln=smoothstep(.08,.06,abs(abs(vP.x)-7.0)); ln+=smoothstep(.08,.06,min(abs(vP.x-1.8),abs(vP.x+1.8)))*step(fract(w.y/11.),.42); alb=mix(alb,vec3(.55),ln*(.65+.35*g)*onR);
      vec3 c=alb*night(vP,vec3(0.,1.,0.));
      vec2 rp=w*vec2(9.,9.); float rip=(vn(rp+uT*7.)-.5)*.06*fade+(g-.5)*.10*(1.-pud*.85); float fr=.035+.96*pow(1.-max(-V.y,0.),5.);
      float zs=1.-2.*uBk; vec3 rf=vec3(0.); float ha=atan(V.x,-V.z*zs)+rip*.12, va=asin(V.y)+rip*.30; float kv=mix(5.,16.,pud);
      if(onR>0.) for(int i=0;i<6;i++){ vec3 m=lampPos(float(i))-cameraPosition; m.y=-(lampPos(float(i)).y)-cameraPosition.y; if(m.z*zs>-1.)continue; float r=length(m); float dh=(ha-atan(m.x-2.,-m.z*zs))*r*.75, dv=(va-asin(m.y/r)); rf+=LC*exp(-dh*dh)*exp(-dv*dv*kv*kv)*3.2; }
      for(int i=0;i<${NT};i++) for(int s=-1;s<2;s+=2){ vec3 m=uCar[i]+vec3(float(s)*.66,-.82,2.2*zs)-cameraPosition; m.y=-.82-cameraPosition.y; if(m.z*zs>-1.5||m.z*zs<-190.)continue; float r=length(m); float dh=(ha-atan(m.x,-m.z*zs))*r*3.2, dv=va-asin(m.y/r); rf+=mix(vec3(1.,.03,.015),vec3(1.,.93,.78),uBk)*exp(-dh*dh)*exp(-dv*dv*kv*kv*1.6)*2.6; }
      if(vP.x<2.) for(int i=0;i<6;i++){ vec3 m=uOpp[i]-cameraPosition; m.y=-uOpp[i].y-cameraPosition.y; if(m.z*zs>-2.)continue; float r=length(m); float dh=(ha-atan(m.x,-m.z*zs))*r*1.2, dv=va-asin(m.y/r); rf+=mix(vec3(1.,.93,.78),vec3(1.,.04,.02),uBk)*exp(-dh*dh)*exp(-dv*dv*kv*kv*1.2)*3.; }
      vec3 R=vec3(V.x+rip*.10,abs(V.y)*.55+.012+abs(rip)*.12,V.z); vec3 sk=cityR(normalize(R),ha); float cs=h1(floor(ha*46.)+3.); sk+=mix(vec3(1.,.5,.2),vec3(.2,.7,1.2),step(.6,h1(floor(ha*46.))))*pow(cs,9.)*.55*exp(-abs(V.y)*7.);  /* kota terpantul memanjang di aspal basah */
      c+=rf*wet*(.20+fr*1.25)*onR; c+=sk*wet*(.10+fr*1.1)*onR; c+=vec3(.05,.03,.02)*fr*wet*.6;
      float sp=h2(floor(w*7.)+floor(uT*18.)); c+=night(vP,vec3(0.,1.,0.))*.10*step(.965,sp)*smoothstep(.45,.25,length(fract(w*7.)-.5))*fade*onR;
      gl_FragColor=vec4(air(c,dist),0.); }`)); road.position.z = -90; road.scale.x = 1.4; road.renderOrder = 1;
    // pagar, tiang, lampu, pohon: di-instance lalu digeser per jarak lampu
    this.roll = []; const inst = (g, m, list, gap) => { const o = new THREE.InstancedMesh(g, m, list.length); list.forEach((p, i) => o.setMatrixAt(i, new THREE.Matrix4().compose(new THREE.Vector3(p[0], p[1], p[2]), new THREE.Quaternion().setFromEuler(new THREE.Euler(0, p[4] || 0, 0)), new THREE.Vector3(...(p[3] || [1, 1, 1]))))); o.frustumCulled = false; S.add(o); this.roll.push([o, gap]); return o; };
    const row = (n, gap, f) => { const k = Math.round(4 * GAP / gap); return Array.from({ length: n + k }, (_, i) => f(-(i - 1 - k) * gap, i)); } /* k baris di belakang mobil untuk spion */, steel = solid([.32, .33, .35], .5), dark = solid([.10, .13, .075], 0);
    inst(new THREE.CylinderGeometry(.07, .11, 8.6, 8), steel, row(10, GAP, (z) => [10.4, 4.3, z]), GAP);
    inst(new THREE.CylinderGeometry(.045, .05, 2.1, 6).rotateZ(Math.PI / 2 - .12), steel, row(10, GAP, (z) => [9.5, 8.55, z]), GAP);
    inst(new THREE.BoxGeometry(.7, .10, .26), glow([9, 5, 2]), row(10, GAP, (z) => [8.5, 8.42, z]), GAP);
    inst(new THREE.BoxGeometry(.05, .32, GAP), steel, row(9, GAP, (z) => [8.1, .72, z]), GAP); inst(new THREE.BoxGeometry(.05, .32, GAP), steel, row(9, GAP, (z) => [-8.1, .72, z]), GAP);
    inst(new THREE.BoxGeometry(.12, .8, .10), steel, row(66, GAP / 8, (z, i) => [i % 2 ? 8.2 : -8.2, .4, z]), GAP / 4);
    const tr = new THREE.IcosahedronGeometry(1, 5), tp = tr.attributes.position; for (let i = 0; i < tp.count; i++) { const X = tp.getX(i), Y = tp.getY(i), Z = tp.getZ(i), k = .92 + .16 * Math.sin(X * 5 + Y * 3) * Math.cos(Z * 6) + .10 * Math.sin(X * 13 + 1) * Math.sin(Y * 11) * Math.cos(Z * 12); tp.setXYZ(i, tp.getX(i) * k, tp.getY(i) * k, tp.getZ(i) * k); } tr.computeVertexNormals();
    const leafy = solid([.10, .13, .075], 0); leafy.fragmentShader = leafy.fragmentShader.replace('void main(){', 'void main(){ { float f=abs(dot(normalize(vN),normalize(cameraPosition-vP))); vec2 q=vP.xy*vec2(1.,1.1)+vec2(vP.z-uS,0.)*.8; float g=vn(q*3.2)*.55+vn(q*8.)*.45; if(f<g*.95-.05) discard; }').replace('vec3 c=col*', 'vec3 c=col*(.45+1.1*vn((vP.xy+vec2(vP.z-uS))*5.))*');
    inst(tr, leafy, row(80, GAP / 4, (z, i) => { const k = (i % 4) + 1, s = 1.8 + (k * 37 % 7) * .42; return [i % 2 ? 14 + (k * 53 % 9) : -23 - (k * 53 % 9), s * .8, z, [s, s * 1.35, s], k]; }), GAP);
    // cahaya: lingkar halo di tiap lampu, kerucut sorot berkabut, mata kucing di pagar
    const addB = { transparent: true, depthWrite: false, blending: THREE.CustomBlending, blendSrc: THREE.OneFactor, blendDst: THREE.OneFactor, blendSrcAlpha: THREE.ZeroFactor, blendDstAlpha: THREE.OneFactor };
    const HN = this.hn = 12 + NT * 4 + 12 + 34, hg = new THREE.InstancedBufferGeometry(); { const pq = new THREE.PlaneGeometry(2, 2); hg.index = pq.index; hg.attributes.position = pq.attributes.position; } hg.instanceCount = HN; this.hp = new THREE.InstancedBufferAttribute(new Float32Array(HN * 4), 4); this.hc = new THREE.InstancedBufferAttribute(new Float32Array(HN * 3), 3); this.hp.setUsage(THREE.DynamicDrawUsage); hg.setAttribute('hp', this.hp); hg.setAttribute('hc', this.hc);
    this.halo = add(hg, new THREE.ShaderMaterial({ ...addB, uniforms: U, vertexShader: 'attribute vec4 hp; attribute vec3 hc; varying vec2 v; varying vec3 c; void main(){ v=position.xy; vec4 m=viewMatrix*vec4(hp.xyz,1.); float d=-m.z; c=hc*exp(-d*.0065)*smoothstep(1.,6.,d); m.xy+=position.xy*hp.w*(1.+d*.010); m.z+=.35; gl_Position=projectionMatrix*m; }', fragmentShader: 'varying vec2 v; varying vec3 c; void main(){ float r=length(v); if(r>1.) discard; float a=pow(1.-r,3.)*.55+exp(-r*r*70.)*2.2+exp(-abs(v.y)*26.)*pow(1.-abs(v.x),4.)*.22; gl_FragColor=vec4(c*a,0.); }' }));
    const cone = new THREE.CylinderGeometry(.25, 4.6, 8.2, 20, 1, true); this.cones = inst(cone, new THREE.ShaderMaterial({ ...addB, side: THREE.DoubleSide, uniforms: U, vertexShader: VS, fragmentShader: `varying vec3 vP; varying vec3 vN; varying vec2 vUv2;\n${LIGHT}\nvoid main(){ vec3 v=normalize(cameraPosition-vP); float f=pow(abs(dot(normalize(vN),v)),2.2); float d=length(vP-cameraPosition); float r=.75+.5*vn(vec2(vP.x*2.+vP.z,vP.y*1.3+uT*7.)); gl_FragColor=vec4(LC*f*pow(vUv2.y,1.7)*r*.135*exp(-d*.009)*smoothstep(2.,9.,d),0.); }` }), row(10, GAP, (z) => [8.2, 4.35, z]), GAP);
    // jalur berlawanan: pembatas beton dan arus mobil
    inst(new THREE.BoxGeometry(.05, .32, GAP), steel, row(9, GAP, (z) => [-20.2, .72, z]), GAP); this.opp = []; const obody = solid([.03, .032, .04], .9), og = new THREE.BoxGeometry(1.78, .62, 4.2), ot = new THREE.BoxGeometry(1.45, .50, 2.1);
    for (let i = 0; i < 6; i++) { const w = new THREE.Group(); add(og, obody, w).position.y = .58; add(ot, obody, w).position.set(0, 1.08, -.2); S.add(w); this.opp.push({ o: w, x: i % 2 ? -12.4 : -16.2, z: -40 - i * 47 - (i * 29 % 17), v: 23 + (i * 7 % 5) }); }
    // jembatan layang bercahaya
    this.over = new THREE.Group(); S.add(this.over); const conc = solid([.20, .20, .21], .1); add(new THREE.BoxGeometry(64, 1.5, 9), conc, this.over).position.set(-4, 9.6, 0); add(new THREE.BoxGeometry(64, .9, .25), conc, this.over).position.set(-4, 10.7, 4.4); for (const px of [-21.8, -8.7, 11.8]) add(new THREE.BoxGeometry(1.3, 9, 5), conc, this.over).position.set(px, 4.4, 0);
    add(new THREE.BoxGeometry(64, .10, .10), glow([.5, 3.2, 5.2]), this.over).position.set(-4, 8.95, 4.55); add(new THREE.BoxGeometry(64, .07, .07), glow([4.6, .5, 2.6]), this.over).position.set(-4, 10.2, 4.6); this.oz = -300;
    // papan jalan
    const cv = document.createElement('canvas'); cv.width = 1024; cv.height = 384; const x = cv.getContext('2d'); x.fillStyle = '#0b5a3c'; x.fillRect(0, 0, 1024, 384); x.strokeStyle = x.fillStyle = '#f4f7f2'; x.lineWidth = 10; x.strokeRect(14, 14, 996, 356); x.font = '600 92px "Avenir Next", Arial'; x.fillText('Kota', 70, 150); x.fillText('Rumah', 70, 290); x.textAlign = 'right'; x.fillText('4 km', 950, 150); x.fillText('19 km', 950, 290);
    const st = new THREE.CanvasTexture(cv); st.anisotropy = 4; this.sign = new THREE.Group(); S.add(this.sign);
    add(new THREE.PlaneGeometry(6.4, 2.4), mat('uniform sampler2D t; void main(){ vec3 a=pow(texture2D(t,vUv2).rgb,vec3(2.2)); gl_FragColor=vec4(air(a*(night(vP,vec3(0.,0.,1.))*1.6+.10),length(vP-cameraPosition)),0.); }', { u: { t: { value: st } } }), this.sign).position.set(3.4, 6.6, 0);
    for (const px of [-9.4, 9.4]) add(new THREE.CylinderGeometry(.16, .16, 8, 8), steel, this.sign).position.set(px, 4, -.2); add(new THREE.BoxGeometry(18.8, .3, .3), steel, this.sign).position.set(0, 7.8, -.2);
    // mobil lain memakai bodi yang sama
    this.traffic = []; const paints = [[.02, .022, .03], [.20, .20, .21], [.12, .015, .02], [.03, .06, .11]]; let src = carGltf.scene;
    for (let i = 0; i < NT; i++) {
      const g = new THREE.Group(), body = solid(paints[i], .8), black = solid([.012, .012, .013], .3), tail = glow([5, .12, .06]);
      src.traverse((m) => { if (!m.isMesh || /seat/.test(m.material.name)) return; add(m.geometry, /tail/.test(m.material.name) ? tail : /body/.test(m.material.name) ? body : black, g); });
      for (const s of [-1, 1]) { add(new THREE.BoxGeometry(.05, .10, .30), tail, g).position.set(-2.27, .82, s * .56); add(new THREE.BoxGeometry(.05, .05, .14), glow([1.2, 1.1, .9]), g).position.set(-2.33, .60, s * .1); add(new THREE.BoxGeometry(.06, .13, .34), glow([9, 8.4, 7]), g).position.set(2.20, .66, s * .62); }
      g.rotation.y = Math.PI / 2; const w = new THREE.Group(); w.add(g); S.add(w); this.traffic.push({ o: w, tail, lampL: g.children[g.children.length - 6], lane: [1, -1, 0, 1][i] * LANE, z: -40 - i * 46, v: 21 + i * 1.3 });
    }
    // garis hujan
    const n = 700, rp = new Float32Array(n * 6), rs = new Float32Array(n * 2); for (let i = 0; i < n; i++) { const a = [Math.random() * 24 - 12, Math.random() * 9, -Math.random() * 34]; rp.set([...a, ...a], i * 6); rs[i * 2 + 1] = 1; }
    const rg = new THREE.BufferGeometry(); rg.setAttribute('position', new THREE.BufferAttribute(rp, 3)); rg.setAttribute('e', new THREE.BufferAttribute(rs, 1));
    this.rain = new THREE.LineSegments(rg, new THREE.ShaderMaterial({ transparent: true, depthWrite: false, blending: THREE.CustomBlending, blendSrc: THREE.OneFactor, blendDst: THREE.OneFactor, blendSrcAlpha: THREE.ZeroFactor, blendDstAlpha: THREE.OneFactor, uniforms: U, vertexShader: `attribute float e; varying vec3 vP; varying float vE; uniform float uS,uT; void main(){ vec3 p=position; p.y=mod(p.y-uT*9.,9.); p.z=-mod(-p.z-uS,34.)-1.5; p+=vec3(.02,.30,-.55)*e; vP=p; vE=e; gl_Position=projectionMatrix*viewMatrix*vec4(p,1.); }`, fragmentShader: `varying vec3 vP; varying float vE;\n${LIGHT}\nvoid main(){ gl_FragColor=vec4(night(vP,vec3(0.,.3,.95))*.115,0.); }` })); this.rain.frustumCulled = false; S.add(this.rain);
    const outside = solid([.62, .63, .64], .9); outside.fragmentShader = outside.fragmentShader.replace('void main(){', 'void main(){ if(vP.z>-1.17) discard;');
    this.rt = new THREE.WebGLRenderTarget(320, 108, { type: THREE.HalfFloatType }); this.back = new THREE.PerspectiveCamera(25, 3, .3, 400); this.back.rotation.y = Math.PI; this.r = inside.renderer; this.fr = 0;
    this.cab = new Cabin(S, inside.renderer, { ...inside, outside, U, gap: GAP, mirror: this.rt.texture }); this.eye = EYE;
    // percikan logam dan serpihan lampu saat bersenggolan
    const sn = this.sn = 90, sg = new THREE.BufferGeometry(); this.sp = new Float32Array(sn * 6); this.sv = new Float32Array(sn * 3); this.sl = new Float32Array(sn); this.sc = new Float32Array(sn * 6); sg.setAttribute('position', new THREE.BufferAttribute(this.sp, 3)); sg.setAttribute('col', new THREE.BufferAttribute(this.sc, 3)); this.si = 0;
    this.spk = new THREE.LineSegments(sg, new THREE.ShaderMaterial({ transparent: true, depthWrite: false, blending: THREE.CustomBlending, blendSrc: THREE.OneFactor, blendDst: THREE.OneFactor, blendSrcAlpha: THREE.ZeroFactor, blendDstAlpha: THREE.OneFactor, vertexShader: 'attribute vec3 col; varying vec3 c; void main(){ c=col; gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.); }', fragmentShader: 'varying vec3 c; void main(){ gl_FragColor=vec4(c,0.); }' })); this.spk.frustumCulled = false; S.add(this.spk);
  }
  sparks(x, y, z, n, k, rgb = [6, 3.2, 1.1]) { for (let j = 0; j < n; j++) { const i = this.si = (this.si + 1) % this.sn; this.sl[i] = .35 + Math.random() * .5; this.sv.set([(Math.random() - .5) * 5 * k, Math.random() * 3.4 * k + .4, (Math.random() - .2) * 5 * k], i * 3); const px = x + (Math.random() - .5) * .8, py = y + (Math.random() - .5) * .2; this.sp.set([px, py, z, px, py, z], i * 6); this.sc.set([...rgb, 0, 0, 0], i * 6); } }
  mirror() { // spion: dunia di belakang dirender kecil, selang satu bingkai
    if (this.fr++ % 3) return; const r = this.r, b = this.back, o = r.getRenderTarget(); b.position.set(this.cam.position.x, 1.25, 2.2); U.uBk.value = 1; this.cab.g.visible = this.rain.visible = this.spk.visible = this.sign.visible = false; r.setRenderTarget(this.rt); r.clear(); r.render(this.scene, b); r.setRenderTarget(o); this.cab.g.visible = this.rain.visible = this.spk.visible = true; U.uBk.value = 0;
  }
  // tabrakan: momentum dibagi, kedua badan mobil menyerap (pegas pitch/yaw/roll), kepala pengemudi terayun ke depan
  impact(c, dv, side) { const k = Math.min(1, dv / 9); if (c) { c.dv = Math.min(1.6, dv * .16); c.wy += (side || .35) * -.55 * k; c.wp -= 1.5 * k; c.wr += (side || .2) * .9 * k; c.brake = 1.6; c.haz = 9; if (k > .35) c.broken = true; } this.jolt.v += 1.5 * k + .25; this.jolt.w += (side || 0) * -1.2 * k; this.shake = Math.max(this.shake, .5 + 1.3 * k); this.audio?.crash?.(.35 + .65 * k); }
  halos() { // semua lingkar cahaya dalam satu gambar: lampu jalan, mobil searah, mobil lawan, mata kucing
    const p = this.hp.array, c = this.hc.array; let k = 0; const put = (x, y, z, w, r, g, b) => { p.set([x, y, z, w], k * 4); c.set([r, g, b], k * 3); k++; }, s = this.s; for (let i = 0; i < 12; i++) put(8.45, 8.36, -((i - 3) * GAP - s % GAP), 1.7, 2.0, 1.02, .36);
    for (const q of this.traffic) { const y = .82 + q.o.position.y, b = q.brake > 0 ? 1.8 : .8; for (const d of [-.62, .62]) { put(q.x + d, y, q.z + 2.35, .62, 1.5 * b, .05 * b, .025 * b); put(q.x + d * .95, y - .16, q.z - 2.3, .8, q.z > 0 ? 2.2 : 0, q.z > 0 ? 2.0 : 0, q.z > 0 ? 1.7 : 0); } }
    for (const q of this.opp) for (const d of [-.62, .62]) q.z < 1 ? put(q.x + d, .66, q.z + 2.2, 1.35, 2.3, 2.1, 1.75) : put(q.x + d, .74, q.z - 2.2, .6, 1.4, .05, .02);
    for (let i = 0; i < 34; i++) { const z = -(((i >> 1) - 1) * 8.5 - s % 8.5); i % 2 ? put(8.02, .95, z, .13, 1.3, .55, .10) : put(-8.02, .95, z, .13, 1.0, .9, .75); } this.hp.needsUpdate = this.hc.needsUpdate = true; }
  screens(v, st) { this.cab.gauges(v); if (st !== this.shown) { this.shown = st; this.cab.phoneDraw(st); } }
  begin(audio) { Object.assign(this, { t: 0, s: 0, x: LANE * .0, vx: 0, v: 24, st: 'idle', said: -1, audio, tick: 0, shake: 0, shown: null, look: { x: 0, y: 0 }, sz: -300, jolt: { p: 0, v: 0, r: 0, w: 0 }, hitCd: 0 }); for (const c of this.traffic) Object.assign(c, { dv: 0, x: c.lane, yaw: 0, wy: 0, pit: 0, wp: 0, rol: 0, wr: 0, brake: 0, haz: 0, broken: false, tl: c.lane }); this.ui.phone(false); this.screens(24, 'idle'); U.uG.value = 0; }
  decline() { if (this.st !== 'call') return; this.st = 'missed'; this.ui.phone(false); this.audio?.ring(false); this.screens(this.v, 'missed'); }
  update(dt, keys, aspect, post) { // true bila selesai
    this.t += dt; const t = this.t, k = keys, G = Math.max(0, (t - GLITCH) / (END - GLITCH));
    const steer = (k.KeyD || k.ArrowRight ? 1 : 0) - (k.KeyA || k.ArrowLeft ? 1 : 0), gas = (k.KeyW || k.ArrowUp ? 1 : 0) - (k.KeyS || k.ArrowDown ? 1 : 0);
    this.v += ((26 + gas * 8 + Math.max(0, t - 38) * .8) - this.v) * (1 - Math.exp(-dt * .8)); this.vx += (steer * 4.2 - this.vx) * (1 - Math.exp(-dt * 4)); this.x += this.vx * dt;
    if (Math.abs(this.x) > 5.9) { this.x = Math.sign(this.x) * 5.9; if (Math.abs(this.vx) > 1) { this.impact(null, Math.abs(this.vx) * 1.3, Math.sign(this.x)); this.v -= 1.2; } this.sparks(this.x + Math.sign(this.x) * 1.1, .7, -1.4, 8, .8); this.vx *= -.12; } this.s += this.v * dt;
    U.uS.value = this.s; U.uT.value = t; U.uX.value = this.x; U.uG.value = G;
    for (const [o, g] of this.roll) o.position.z = this.s % g; this.oz += this.v * dt; if (this.oz > 25) this.oz = -760; this.over.position.z = this.oz; this.over.visible = this.oz > -420;
    { const f = t % 13; U.uFl.value = f > 9 && f < 9.7 ? Math.max(0, Math.sin((f - 9) * 38)) * (9.7 - f) * 1.1 : 0; } this.opp.forEach((c, i) => { c.z += (this.v + c.v) * dt; if (c.z > 90) c.z = -250 - (i * 31 % 40); c.o.position.set(c.x, 0, c.z); U.uOpp.value[i].set(c.x, .66, c.z + 2.1); });
    this.hitCd -= dt; this.traffic.forEach((c, i) => {
      c.dv *= Math.exp(-dt * .7); const cv = c.v + c.dv - (c.haz > 0 ? 1.6 : 0); c.z += (this.v - cv) * dt; if (c.z > 105) { c.z = -170 - i * 22; c.lane = c.x = c.tl = (Math.floor(this.s * .37 + i * 5) % 3 - 1) * LANE; c.haz = 0; c.broken = false; } if (c.z < -230) c.z = -190;
      const o = this.traffic.find((q) => q !== c && Math.abs(q.x - c.x) < 1.6 && q.z < c.z && c.z - q.z < 9); if (o) c.z += (o.z + 9 - c.z) * Math.min(1, dt * 3);
      const dx = this.x - c.x, L = 4.75, W = 1.92; if (Math.abs(dx) < W && Math.abs(c.z) < L) { const penZ = L - Math.abs(c.z), penX = W - Math.abs(dx);
        if (penZ < penX * 1.4 && c.z < 0) { const dv = Math.max(0, this.v - cv); c.z = -L; if (dv > .8 && this.hitCd < 0) { this.impact(c, dv, Math.max(-1, Math.min(1, dx / W))); this.v = cv + c.dv - .6 - dv * .06; this.hitCd = .5; this.sparks(c.x + dx * .5, .62, -2.35, 18 + dv * 4, .6 + dv * .05); this.sparks(c.x + dx * .6, .8, -2.35, 10, .7, [3, .15, .1]); c.tl = Math.abs(c.lane) < 1 ? (dx > 0 ? -LANE : LANE) : c.lane; } else this.v = Math.min(this.v, cv + c.dv); }
        else { const sd = Math.sign(dx) || 1, dv = Math.max(0, -this.vx * sd); this.x = c.x + sd * W; if (dv > .5 && this.hitCd < 0) { this.impact(c, dv * 1.4, -sd); this.hitCd = .4; c.wx = -sd * dv * .35; } this.vx = Math.max(0, this.vx * sd) * sd + sd * .35; this.sparks(c.x + sd * .95, .7, Math.max(-2, Math.min(1, c.z)), 3, .7); } }
      c.wx = (c.wx || 0) * Math.exp(-dt * 2.5); c.x += (c.wx + (c.tl - c.x) * .55) * dt; const sp = (p, w, k, d) => [p + w * dt, w + (-k * p - d * w) * dt]; [c.yaw, c.wy] = sp(c.yaw, c.wy, 26, 3.6); [c.pit, c.wp] = sp(c.pit, c.wp, 95, 6); [c.rol, c.wr] = sp(c.rol, c.wr, 70, 5); c.brake -= dt; c.haz -= dt;
      const bk = c.brake > 0 ? 2.1 : 1, hz = c.haz > 0 && c.haz % .8 > .4 ? 1.9 : 1; c.tail.uniforms.col.value.set(5 * bk * (c.broken ? .55 : 1), .12 * bk + (hz > 1 ? 1.6 : 0), .06); c.lampL.visible = !c.broken;
      c.o.position.set(c.x, G > 0 ? G * G * 9 * (i % 2 ? 1 : .4) : Math.max(0, -c.pit) * .4, c.z); c.o.rotation.set(-c.pit * .10, c.yaw * .22 - (c.tl - c.x) * .012, G * (i - 1.5) + c.rol * .05, 'YXZ'); U.uCar.value[i].set(c.x, .82, c.z); });
    { const g = this.sp, v = this.sv; for (let i = 0; i < this.sn; i++) { const k = i * 6, q = i * 3; if (this.sl[i] <= 0) { this.sc[k] = this.sc[k + 1] = this.sc[k + 2] = 0; continue; } this.sl[i] -= dt; v[q + 1] -= 9.8 * dt; for (let j = 0; j < 3; j++) { g[k + 3 + j] = g[k + j]; g[k + j] += v[q + j] * dt; g[k + 3 + j] = g[k + j] - v[q + j] * .022; } if (g[k + 1] < .02) { g[k + 1] = .02; v[q + 1] *= -.4; } const f = Math.exp(-dt * 3); this.sc[k] *= f; this.sc[k + 1] *= f; this.sc[k + 2] *= f; } this.spk.geometry.attributes.position.needsUpdate = this.spk.geometry.attributes.col.needsUpdate = true; }
    { const j = this.jolt; j.p += j.v * dt; j.v += (-120 * j.p - 13 * j.v) * dt; j.r += j.w * dt; j.w += (-90 * j.r - 11 * j.w) * dt; }
    this.halos();
    this.sz += this.v * dt; if (this.sz > 20) this.sz = -640; this.sign.position.z = this.sz; this.sign.visible = this.sz > -330;
    if (this.st === 'idle' && t > RING) { this.st = 'call'; this.audio?.ring(true); this.ui.phone(true); this.screens(this.v, 'call'); } if (this.st === 'call' && t > RING + 11) this.decline();
    this.tick += dt; if (this.tick > .06) { this.tick = 0; this.screens(this.v, this.st); }
    let li = -1; LINES.forEach(([a], i) => { if (t > a && t < a + 4.6) li = i; }); if (li !== this.said) { this.said = li; this.ui.sub(li < 0 ? '' : LINES[li][1]); }
    this.shake *= Math.exp(-dt * 3); const sh = this.shake * .02 + this.v * .00003 + G * .03, c = this.cam, n = (a) => Math.sin(t * a) * Math.sin(t * a * .63 + 1);
    const J = this.jolt; c.position.set(this.x + .36 + n(31) * sh, 1.18 + n(37) * sh * 1.4, 0); this.cab.g.position.set(c.position.x + this.eye.x - n(29) * sh * .5, c.position.y - this.eye.y - n(33) * sh * .8, this.eye.z);
    c.position.z -= J.p * 1.5; c.position.y -= Math.abs(J.p) * .35; c.position.x += J.r * .5; c.rotation.set(-.035 - J.p * 1.5 + this.look.y + n(23) * sh * .3, -this.vx * .012 + this.look.x, -this.vx * .006 + J.r * .5 + G * G * .5, 'YXZ'); c.aspect = aspect; c.fov = 62 + G * G * 50; c.updateProjectionMatrix();
    c.updateMatrixWorld(); this.mirror();
    this.st_ = (this.st_ || 0) + (this.vx * .20 + n(3.1) * .012 - (this.st_ || 0)) * (1 - Math.exp(-dt * 8));
    const P = 1.5, ph = (t % P) / P, w = .5 - .5 * Math.cos(ph * Math.PI * 2); this.cab.update(this.st_, this.s, w); if (ph < this.pp) this.audio?.wiper(); this.pp = ph;
    const u = post.mOut.uniforms; u.rain.value = 1 - G; u.expo.value = 2.1 - G * .6; u.wipe.value = ph; u.glitch.value = G > 0 ? Math.min(1, .15 + G * 1.2) * (Math.sin(t * 40) > -.3 ? 1 : .2) : (t > GLITCH - 9 && Math.sin(t * 2.1) > .985 ? .35 : 0); u.fade.value = Math.min(1, t * .7) * (1 + Math.max(0, G - .72) * 40);
    this.audio?.drive(this.v, G); return t >= END;
  }
}
