// Cat, celah panel, lampu, dan kaca coupe putih Dioz. Semua garis dihitung per piksel dari posisi asli (UV) supaya tajam dari dekat.
import * as THREE from 'three';
import { noise } from './terrain.js';

const PARS = /* glsl */`
varying vec3 vR; varying float vPm; uniform float uDirt,uHead,uTail,uDoor,uPart;
float sdB(vec2 p, vec2 b, float r){ vec2 q=abs(p)-b+r; return length(max(q,0.))+min(max(q.x,q.y),0.)-r; }
float ln(float d, float w){ float a=fwidth(d)+1e-5; return 1.-smoothstep(w-a*.6,w+a*.9,abs(d)); }
float fil(float d){ float a=fwidth(d)+1e-5; return 1.-smoothstep(-a,a,d); }
float hc(vec3 p){ p=fract(p*.3183+.1); p*=17.; return fract(p.x*p.y*p.z*(p.x+p.y+p.z)); }
float nc(vec3 x){ vec3 i=floor(x),f=fract(x); f=f*f*(3.-2.*f); return mix(mix(mix(hc(i),hc(i+vec3(1,0,0)),f.x),mix(hc(i+vec3(0,1,0)),hc(i+vec3(1,1,0)),f.x),f.y),mix(mix(hc(i+vec3(0,0,1)),hc(i+vec3(1,0,1)),f.x),mix(hc(i+vec3(0,1,1)),hc(i+vec3(1,1,1)),f.x),f.y),f.z); }`;
// Kaca pada kabin: p<1 samping, p>1 atap
const WIN = /* glsl */`
float win(float x, float p){ float s=max(max(.07+.62*smoothstep(-.52,-1.04,x)-p, p-.91), max(x-.90,-1.0-x)); float f=max(1.10-p,.24-x); float r=max(max(1.20-p,x+.70),-1.60-x); return min(min(s,f),r); }`;
const PAINT = /* glsl */`
  vec3 q=vR; float ay=abs(q.y), cv=pow(ay/.9,2.7), fx=q.x+.40*cv*smoothstep(1.15,2.0,q.x), bx=q.x-.26*cv*smoothstep(-1.4,-2.0,q.x), side=1.-step(1.12,vPm), blk=0., gap=0., head=0., tail=0., mt=0.;
  float ar=min(length(q.xz-vec2(1.27,.335)),length(q.xz-vec2(-1.205,.335)));
  if (ay>.55){ if (ar<.392) discard; gap=max(gap,.5*(1.-smoothstep(.392,.402,ar))); }
  float mid=step(-1.6,q.x)*step(q.x,1.62);
  float dr=sdB(q.xz-vec2(.10+.07*(q.z-.6),.63),vec2(.62,.41),.10); if(uDoor>.002){ float isD=step(dr,0.)*step(.55,ay)*step(vPm,1.2)*step(q.y,0.); if(abs(isD-uPart)>.5) discard; if(uPart<.5 && vPm>=1.2 && q.x>-.95 && q.x<.62) discard; } gap=max(gap,ln(dr,.0032)*step(.60,ay)*step(vPm,1.2));
  gap=max(gap,.8*ln(sdB(q.xz-vec2(-.33,.765),vec2(.095,.017),.016),.0022)*side*step(.6,ay)); // gagang pintu
  float in1=max(max(abs(q.x+.80-.42*(q.z-.62))-.062*(1.+.9*(q.z-.5)),abs(q.z-.625)-.155),.5-ay); blk=max(blk,fil(in1)*(1.-step(1.,vPm)));
  blk=max(blk,fil(q.z-.192)*mid*side);
  gap=max(gap,.9*ln(q.z-.245,.0025)*mid*side*step(abs(q.x),.83));
  // kap depan
  float hl=ay-(.60-.10*smoothstep(1.,1.85,q.x)), hf=fx-1.93; gap=max(gap,ln(max(hl,hf),.0030)*step(1.,vPm)*step(.9,q.x));
  // lampu depan oval
  vec2 hp=vec2(q.x-1.63,ay-.665); hp=mat2(.985,.17,-.17,.985)*hp; float he=length(hp/vec2(.215,.128))-1.; float hs=step(.86,vPm)*step(1.,q.x); head=fil(he*.12)*hs; gap=max(gap,ln(he*.12,.0035)*step(.0,he)*hs);
  // muka: semua jarak dihitung di luar cabang supaya fwidth tidak patah
  float fr_=step(1.965,fx), ia=sdB(vec2(ay-.60,q.z-.325-.04*(ay-.6)),vec2(.20,.085),.045), ib=sdB(vec2(ay,q.z-.285),vec2(.33,.062),.03), ic=sdB(vec2(ay-.62,q.z-.475),vec2(.135,.018),.012);
  blk=max(blk,max(fil(ia),fil(ib))*fr_); gap=max(gap,ln(ic,.002)*fr_); head=max(head,fil(ic+.007)*2.*fr_);
  // belakang
  float bk=step(bx,-1.905), tz=.792-.02*ay, ta=sdB(vec2(ay-.625,q.z-tz),vec2(.215,.036+.012*ay),.028), tb=sdB(vec2(ay,q.z-.785),vec2(.42,.005),.004);
  tail=max(fil(ta),fil(tb)*2.)*bk; gap=max(gap,ln(ta,.003)*bk); blk=max(blk,max(fil(q.z-.375+.05*smoothstep(.55,.85,ay)),fil(sdB(vec2(ay-.70,q.z-.50),vec2(.085,.022),.018)))*bk);
  gap=max(gap,ln(sdB(vec2(ay,q.z-.575),vec2(.30,.075),.03),.003)*bk); mt=fil(sdB(vec2(ay,q.z-.570),vec2(.215,.052),.008))*bk;
  float dk=step(1.,vPm)*step(q.x,-1.); gap=max(gap,ln(max(ay-.56,-q.x-1.79),.0030)*dk); blk=max(blk,.9*fil(sdB(vec2(ay,q.x+1.705),vec2(.42,.040),.01))*step(.45,fract(q.x*60.))*dk);
  float n=nc(q*3.1)*.55+nc(q*9.)*.3+nc(q*31.)*.15, low=smoothstep(.78,.18,q.z);
  float strk=nc(vec3(q.x*26.,q.y*8.,q.z*1.4)); float dirt=uDirt*clamp(low*1.05*smoothstep(.22,.62,n+low*.25)+.42*smoothstep(.48,.80,n*.7+strk*.35)+.10,0.,1.);
  vec3 dc=vec3(.115,.085,.052)*(.7+.6*nc(q*40.));
  diffuseColor.rgb=mix(vec3(.80,.805,.80),vec3(.012),blk); diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.86)*(.4+.6*step(.12,abs(fract(q.y*19.)-.5))),mt);
  if(head>0. && head<=1.){ vec3 hcx=vec3(.02,.021,.024); for(int i=0;i<4;i++){ vec2 o=vec2(i<2?-.055:.055,(i==0||i==2)?-.030:.030); hcx+=vec3(.55,.60,.68)*smoothstep(.026,.012,length(hp-o)); } diffuseColor.rgb=mix(diffuseColor.rgb,hcx,head); }
  diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.20,.004,.006),min(tail,1.));
  diffuseColor.rgb=mix(diffuseColor.rgb,dc,dirt*(1.-.6*min(head,1.))*.92); diffuseColor.rgb*=1.-.93*gap; if(uDoor>.002 && !gl_FrontFacing){ blk=1.; diffuseColor.rgb=mix(vec3(.030,.022,.018),vec3(.16,.075,.040),step(.45,q.z)*step(q.z,.80)); }
  float rgh=mix(.26,.62,blk); rgh=mix(rgh,.10,max(min(head,1.),min(tail,1.))); rgh=mix(rgh,.92,dirt); rgh=mix(rgh,.95,gap); float coat=(1.-blk)*(1.-dirt)*(1.-gap);`;
const EMIT = /* glsl */`vec3 em=vec3(0.); if(head>0.){ if(head>1.) em+=vec3(1.,.93,.82)*7.*uHead; else for(int i=0;i<4;i++){ vec2 o=vec2(i<2?-.055:.055,(i==0||i==2)?-.030:.030); em+=vec3(1.,.90,.74)*14.*uHead*smoothstep(.022,.008,length(hp-o)); } }
  em+=vec3(1.,.02,.015)*min(tail,1.)*(tail>1.?5.:1.4+1.6*step(.35,fract(q.y*28.)))*uTail; totalEmissiveRadiance+=em*(1.-dirt*.6);`;
const DIRT = 'float n=nc(q*3.1)*.6+nc(q*13.)*.4; float strk=nc(vec3(q.x*22.,q.y*9.,q.z*1.3)); float dirt=uDirt*clamp(.55*smoothstep(.42,.80,n*.65+strk*.4)+.10,0.,1.); vec3 dc=vec3(.115,.085,.052);';

export function caymanMaterials(dirt = .75, share = null) {
  const DW = 'if(uDoor>.002){ float isD=step(-.50,q.x)*step(q.x,.86)*step(vPm,1.0)*step(q.y,0.); if(abs(isD-uPart)>.5) discard; }';
  const U = share ? { ...share, uPart: { value: 1 } } : { uDoor: { value: 0 }, uPart: { value: 0 }, uDirt: { value: dirt }, uHead: { value: 0 }, uTail: { value: .3 } };
  const hook = (m, body, emit, key) => {
    m.onBeforeCompile = (s) => {
      Object.assign(s.uniforms, U);
      s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nattribute vec2 aA,aB; varying vec3 vR; varying float vPm; uniform float uDoor,uPart;').replace('#include <begin_vertex>', '#include <begin_vertex>\nvR=vec3(aA.x,aB.x,aA.y); vPm=aB.y; if(uPart>.5){ float c=cos(uDoor),d=sin(uDoor); vec2 r=transformed.xz-vec2(.72,.86); transformed.xz=vec2(r.x*c+r.y*d,-r.x*d+r.y*c)+vec2(.72,.86); }');
      s.fragmentShader = s.fragmentShader.replace('#include <common>', `#include <common>\n${PARS}\n${WIN}`).replace('#include <color_fragment>', `#include <color_fragment>\n${body}`)
        .replace('#include <roughnessmap_fragment>', 'float roughnessFactor=rgh;').replace('#include <emissivemap_fragment>', `#include <emissivemap_fragment>\n${emit}`)
        .replace('#include <lights_physical_fragment>', '#include <lights_physical_fragment>\nmaterial.clearcoat*=coat;');
    };
    m.customProgramCacheKey = () => key; return m;
  };
  const paint = () => new THREE.MeshPhysicalMaterial({ color: 0xffffff, roughness: .3, clearcoat: 1, clearcoatRoughness: .06, side: THREE.DoubleSide, envMapIntensity: 1.1 });
  const mats = {
    c_body: hook(paint(), PAINT, EMIT, 'cb'),
    c_green: hook(paint(), `vec3 q=vR; ${DW} float w=win(q.x,vPm); if(w<-.034) discard; ${DIRT} float fr=1.-smoothstep(.006,.010,w); diffuseColor.rgb=mix(vec3(.80,.805,.80),vec3(.010),fr); diffuseColor.rgb=mix(diffuseColor.rgb,dc,dirt*.8); float rgh=mix(mix(.26,.35,fr),.9,dirt); float coat=1.-dirt;`, '', 'cg'),
    c_glass: hook(new THREE.MeshPhysicalMaterial({ color: 0xffffff, transparent: true, roughness: .05, depthWrite: false, side: THREE.DoubleSide, envMapIntensity: 1.5 }), `vec3 q=vR; ${DW} float w=win(q.x,vPm); if(w>-.030) discard; ${DIRT} diffuseColor.rgb=mix(vec3(.010,.014,.015),dc,dirt); float fz=1.-abs(dot(normalize(vNormal),normalize(vViewPosition))); diffuseColor.a=clamp(.42+dirt*.55+.45*fz*fz*fz,0.,.97); float rgh=mix(.05,.8,dirt);`, '', 'cl'),
    c_paint: new THREE.MeshPhysicalMaterial({ color: 0xe6e6e4, roughness: .3, clearcoat: 1, clearcoatRoughness: .1 }),
    c_black: new THREE.MeshStandardMaterial({ color: 0x0a0a0b, roughness: .8, side: THREE.DoubleSide }), c_rubber: new THREE.MeshStandardMaterial({ color: 0x141312, roughness: .93 }),
    c_rim: new THREE.MeshStandardMaterial({ color: 0x9a9a9c, roughness: .34, metalness: .95 }), c_disc: new THREE.MeshStandardMaterial({ color: 0x55565a, roughness: .42, metalness: .9, side: THREE.DoubleSide }),
    c_seat: new THREE.MeshStandardMaterial({ color: 0x17130f, roughness: .7 }),
  };
  mats.c_glass.onBeforeCompile = ((f) => (s) => { f(s); s.fragmentShader = s.fragmentShader.replace('\nmaterial.clearcoat*=coat;', ''); })(mats.c_glass.onBeforeCompile);
  for (const n in mats) mats[n].name = n; return { mats, U };
}
export function dressCayman(gltf, dirt) {
  const { mats, U } = caymanMaterials(dirt), car = gltf.scene, extra = [];
  car.traverse((m) => {
    if (!m.isMesh) return; const g = m.geometry, n = m.material.name; m.material = mats[n] || m.material; m.castShadow = m.receiveShadow = true;
    if (n === 'c_body' || n === 'c_green') { g.setAttribute('aA', g.attributes.uv); g.setAttribute('aB', g.attributes.uv1); }
    if (n === 'c_green') extra.push([m, new THREE.Mesh(g, mats.c_glass)]);
  });
  extra.forEach(([m, x]) => { m.parent.add(x); x.renderOrder = 3; });
  const dm = caymanMaterials(dirt, U).mats, door = new THREE.Group(), src = []; car.traverse((m) => { if (m.isMesh && ['c_body', 'c_green', 'c_glass'].includes(m.material.name)) src.push(m); }); for (const m of src) { const o = new THREE.Mesh(m.geometry, dm[m.material.name]); o.castShadow = o.receiveShadow = true; o.renderOrder = m.renderOrder; o.frustumCulled = false; door.add(o); } door.visible = false; car.add(door);
  return { car, U, mats, door };
}
export const flicker = (t) => (noise(Math.floor(t * 11) * .37, 2) > .33 && Math.sin(t * .7) > -.6 ? 1 : .05); // lampu sekarat
