// Batu dan lantai dunia kosmik (Bab 6 dan 8): retakan, lapisan, urat bercahaya, tonjolan halus. Dihitung di kartu grafis, tanpa gambar tambahan.
import { time } from './atmosphere.js';
const N = `uniform float tCd; varying vec3 vC; float ch(vec3 p){ p=fract(p*.3183+.1); p*=17.; return fract(p.x*p.y*p.z*(p.x+p.y+p.z)); } float cn(vec3 x){ vec3 i=floor(x),f=fract(x); f=f*f*(3.-2.*f); return mix(mix(mix(ch(i),ch(i+vec3(1,0,0)),f.x),mix(ch(i+vec3(0,1,0)),ch(i+vec3(1,1,0)),f.x),f.y),mix(mix(ch(i+vec3(0,0,1)),ch(i+vec3(1,0,1)),f.x),mix(ch(i+vec3(0,1,1)),ch(i+vec3(1,1,1)),f.x),f.y),f.z); }`;
const v3 = (a) => `vec3(${a.map((x) => x.toFixed(3)).join()})`;
// urat = warna cahaya, s = kerapatan pola, terang = pengali, tonjol = kedalaman lekuk (meter), licin = lantai mengilap (tanpa tonjolan)
export function cadas(m, { urat = [.3, 1.2, 1.4], s = 1, terang = 1, tonjol = .05, licin = 0, tepi = [0, 0, 0] } = {}) {
  const lama = m.onBeforeCompile; m.onBeforeCompile = (k, r) => { lama?.call(m, k, r); k.uniforms.tCd = time; const S = s.toFixed(3);
    k.vertexShader = k.vertexShader.replace('void main() {', 'varying vec3 vC;\nvoid main() {').replace('#include <begin_vertex>', `#include <begin_vertex>
      { vec4 w=vec4(position,1.);
      #ifdef USE_INSTANCING
        w=instanceMatrix*w;
      #endif
        vC=(modelMatrix*w).xyz; }`);
    k.fragmentShader = k.fragmentShader.replace('void main() {', N + '\nvoid main() {');
    if (licin) k.fragmentShader = k.fragmentShader.replace('#include <roughnessmap_fragment>', `#include <roughnessmap_fragment>\n float lg=cn(vC*${S}*.55); roughnessFactor=clamp(roughnessFactor+(lg-.5)*.34+.10*cn(vC*${S}*7.)*lg,.06,1.);`);
    else k.fragmentShader = k.fragmentShader.replace('#include <normal_fragment_maps>', `#include <normal_fragment_maps>
 { vec3 p=vC*${S}; float hh=(cn(p*1.3)*.60+cn(p*3.4)*.28+cn(p*8.)*.12*(1.-smoothstep(.2,.7,fwidth(p.x+p.y+p.z)*8.)))*${tonjol.toFixed(3)}; vec3 sx=dFdx(-vViewPosition), sy=dFdy(-vViewPosition), r1=cross(sy,normal), r2=cross(normal,sx); float dt=dot(sx,r1); vec3 gr=sign(dt)*(dFdx(hh)*r1+dFdy(hh)*r2); normal=normalize(abs(dt)*normal-gr); }`);
    k.fragmentShader = k.fragmentShader.replace('#include <opaque_fragment>', licin ? `{ vec3 p=vC*${S}; float a=cn(p*.5); vec3 w=p+.30*vec3(cn(p*3.7),0.,cn(p*3.7+8.))+.10*vec3(cn(p*11.),0.,cn(p*11.+5.)); float pt=smoothstep(.40,.62,cn(p*1.7+3.)), u=abs(cn(w*vec3(1.1,1.,1.1)+a*1.6)-.5)+.06*(1.-pt), h=abs(cn(w*3.1)-.5)+.05*smoothstep(.45,.6,cn(p*2.9+6.)), g=smoothstep(.45,.75,cn(p*.23+5.)); outgoingLight*=(.74+.5*a)*(1.-.35*smoothstep(.02,.0,h)); outgoingLight+=${v3(urat)}*(smoothstep(.022,.0,u)*(.25+.9*g)+smoothstep(.10,.0,u)*g*.16)*(.75+.25*sin(tCd*.8+a*9.)); outgoingLight=max(outgoingLight,0.); }\n#include <opaque_fragment>`
      : `{ vec3 p=vC*${S}; float a=cn(p*.55), b=cn(p*2.2), l=cn(vec3(a*3.,p.y*2.6+a*1.6,1.)), pt=smoothstep(.40,.60,cn(p*1.6+3.)); vec3 w=p+.34*vec3(cn(p*3.3),cn(p*3.3+4.),cn(p*3.3+8.))+.10*vec3(cn(p*10.),cn(p*10.+4.),cn(p*10.+8.)); float c=abs(cn(w*1.15+a)-.5)+.07*(1.-pt), d=abs(cn(w*4.2)-.5), g=smoothstep(.46,.72,cn(p*.30+9.)); outgoingLight*=${terang.toFixed(3)}*(.50+.80*a)*(.70+.55*b)*(.72+.55*l); outgoingLight*=1.-.55*smoothstep(.030,.0,d); outgoingLight=mix(outgoingLight,outgoingLight*.22,smoothstep(.055,.0,c)*.9); outgoingLight+=${v3(urat)}*(smoothstep(.016,.002,c)+.20*smoothstep(.075,.0,c))*g*(.72+.28*sin(tCd*1.1+p.y*1.7+a*8.)); float f=1.-abs(dot(normalize(vViewPosition),normal)); outgoingLight+=${v3(tepi)}*f*f*f; }\n#include <opaque_fragment>`); };
  const kunci = m.customProgramCacheKey?.bind(m); m.customProgramCacheKey = () => (kunci ? kunci() : '') + 'cadas' + [urat, s, terang, tonjol, licin, tepi].join(); m.needsUpdate = true; return m;
}
