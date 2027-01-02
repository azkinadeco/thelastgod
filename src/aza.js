// Azazela, Fallenstar Reaper, dan Ksatria Merah penjaganya: sabit, gerak sekutu, eksekusi musuh sekarat.
import * as THREE from 'three';
import { Body, fx, NOISE, tembusi } from './foes.js';
import { Azazela } from './azazela.js';
import { height } from './terrain.js';
import { time } from './atmosphere.js';
import { Trail } from './fx.js';
import { damp, wrap } from './motion.js';

const V = () => new THREE.Vector3(), rnd = (a, b) => a + Math.random() * (b - a);
// sabit: batang melengkung halus, bilah bulan sabit bertepi pijar, duri, dan mata merah di sambungannya. Sumbu +Y = arah bilah
export function buildScythe(U) {
  const g = new THREE.Group(), dark = fx(new THREE.MeshPhysicalMaterial({ color: 0x17141a, roughness: .38, metalness: .85, clearcoat: .4, envMapIntensity: 1.3 }), U, { key: 'sy' }), red = tembusi(new THREE.MeshPhysicalMaterial({ color: 0x5a0508, roughness: .08, clearcoat: 1, emissive: 0xff1a10, emissiveIntensity: 1.6 })), add = (geo, m, f) => { const o = new THREE.Mesh(geo, m); f?.(o); o.castShadow = true; g.add(o); return o; };
  const C = new THREE.CatmullRomCurve3([[0, -.95, .05], [0, -.45, -.012], [0, .1, 0], [0, .65, .02], [0, 1.12, -.03]].map((p) => new THREE.Vector3(...p))); add(new THREE.TubeGeometry(C, 40, .0165, 10), dark);
  for (const [y, r] of [[-.93, .028], [-.35, .024], [.42, .024], [.88, .030], [1.02, .034]]) add(new THREE.TorusGeometry(r, .008, 8, 18).rotateX(Math.PI / 2), dark, (o) => o.position.copy(C.getPoint((y + .95) / 2.07)));
  add(new THREE.ConeGeometry(.026, .22, 8).rotateX(Math.PI), dark, (o) => o.position.set(0, -1.05, .06));
  const s = new THREE.Shape(); s.moveTo(-.10, .10); s.bezierCurveTo(.25, .30, .85, .20, 1.22, -.42); s.bezierCurveTo(.92, -.06, .52, .04, .16, -.02); s.lineTo(.10, -.10); s.lineTo(.02, -.02); s.lineTo(-.06, -.09); s.bezierCurveTo(-.16, -.02, -.24, .0, -.34, .14); s.bezierCurveTo(-.24, .10, -.16, .10, -.10, .10);
  const eg = new THREE.ExtrudeGeometry(s, { depth: .012, bevelEnabled: true, bevelThickness: .012, bevelSize: .022, bevelSegments: 2, curveSegments: 28 }).translate(0, 0, -.006);
  const steel = fx(new THREE.MeshPhysicalMaterial({ color: 0x8d929c, roughness: .22, metalness: 1, envMapIntensity: 1.6 }), U, { head: '', key: 'bl', frag: 'float up=vO.y-(.12+.30*vO.x-.55*vO.x*vO.x); float ed=smoothstep(-.02,-.10,up)*step(.1,vO.x); outgoingLight*=mix(.42+.5*ns(vO*vec3(30.,60.,30.)),1.25,ed); float ru=smoothstep(.60,.66,ns(vO*vec3(24.,24.,1.)+4.))*(1.-ed)*step(0.,vO.x); outgoingLight+=vec3(2.6,.12,.08)*ru*(.6+.4*sin(uTime*2.+vO.x*9.));' });
  add(eg, steel, (o) => { o.position.set(0, 1.08, -.03); o.rotation.y = -Math.PI / 2; });
  add(new THREE.SphereGeometry(.036, 18, 14), red, (o) => o.position.set(0, 1.12, -.03)); for (let i = 0; i < 4; i++) add(new THREE.ConeGeometry(.013, .16, 6), dark, (o) => { const a = -.5 + i * .33; o.position.set(0, 1.20, -.06 - .05 * i); o.rotation.x = -a - .3; });
  return g;
}
const ATK = [{ c: 'Reap', s: 1.25, r: 2.9, dmg: 17 }, { c: 'Spin', s: 1.1, r: 2.6, dmg: 13 }];
export class Reaper {
  constructor(scene, A, C) {
    this.C = C; this.b = new Azazela(scene, A.aza, { low: A.low }); this.k = new Body(scene, A.knight, { scale: 1.75, hairT: A.hairT }); this.k.footOn = false; for (const b of [this.b, this.k]) for (const n of ['hair', 'head', 'gold', 'gem', 'orb', 'horn']) if (b.parts[n]) b.parts[n].castShadow = false; /* bayangan cukup dari badan, zirah, dan kain */ this.pos = V(); this.kp = V(); this.on = false; this.face = this.kf = 0; this.v = new THREE.Vector2(); this.t = 0; this.cd = 1; this.state = 'free'; this.gone = 1; this.kg = 1; this.kgTo = 1; this.air = 0; this.look = V(); this._a = V(); this._b = V();
    this.U = { uHit: { value: 0 }, uGone: { value: 0 }, uBurn: { value: V().set(4, .3, .2) }, uTime: time }; this.sc = buildScythe(this.U); this.held = true; this.scene = scene; this.b.bones.Sword.add(this.sc); this.tr = new Trail(scene, [4.2, .35, .3], 30); this.vis(false);
  }
  vis(v) { this.b.vis(v); this.k.vis(v); this.sc.visible = v; if (!v) this.tr.m.visible = false; }
  leave() { this.on = false; this.vis(false); this.hold(); }
  hold() { this.held = true; this.b.bones.Sword.add(this.sc); this.sc.position.set(0, 0, 0); this.sc.quaternion.identity(); this.sc.scale.setScalar(1 / (this.b.bones.Sword.getWorldScale(this._a).x || 1)); }
  drop(x, y, z, tilt) { this.held = false; this.scene.add(this.sc); this.sc.visible = true; this.sc.scale.setScalar(1.15); this.sc.position.set(x, y, z); this.sc.rotation.set(Math.PI + tilt, .6, .12); } // sabit lepas, bilah di bawah
  join() { // mulai bertarung di samping Zero
    const P = this.C.p; if (!this.on) { this.on = true; this.vis(true); this.pos.set(P.pos.x + Math.cos(P.face) * 1.6, 0, P.pos.z - Math.sin(P.face) * 1.6); this.gone = 0; this.b.set('uGone', 0); } this.hold(); this.state = 'free'; this.cd = 1.5; this.kgTo = 1; this.b.m.release(.2);
  }
  play(c, f = .12, s = 1) { return this.b.m.play(c, f, s); }
  target() { let b = null, bs = 1e9; for (const f of this.C.p.foes()) { const s = f.pos.distanceTo(this.pos) + 14 * (f.hp / f.max > .3) + (f.air > .8 ? 5 : 0); if (s < bs) { bs = s; b = f; } } return b; }
  taken() { this.ctl = true; this.state = 'free'; this.fade = 0; this.kgTo = 1; this.b.m.release(.15); }
  freed() { this.ctl = false; this.state = 'free'; this.cd = 1; this.kgTo = 1; this.b.m.release(.2); this.b.set('uGone', 0); const P = this.C.p; this.pos.set(P.pos.x + Math.cos(P.face) * 1.7, P.pos.y, P.pos.z - Math.sin(P.face) * 1.7); }
  act(n, f, s) { if (HIT[n]) { this.a = { c: n }; this.h = HIT[n][0] / s; this.play(n, f, s); this.b.m.ancang(HIT[n][0]); if (n === 'Exec') { const P = this.C.p, L = P.lock, x = L ? L.pos.x : P.pos.x + Math.sin(P.face) * 2, z = L ? L.pos.z : P.pos.z + Math.cos(P.face) * 2; this.kgTo = 0; this.kp.set(P.pos.x + Math.sin(P.face) * 1.5 + Math.cos(P.face) * 2.5, 0, P.pos.z + Math.cos(P.face) * 1.5 - Math.sin(P.face) * 2.5); this.kf = Math.atan2(x - this.kp.x, z - this.kp.z); /* depan kiri: tidak menutupi kamera */ this.k.m.play('Slam', .05, 1.45); this.C.fx.ring(this.C.ground(x, z), 2.2, [3.4, .4, .2], this.h, true); } } else if (n === 'Parry') this.play('Call', .06, 2.2); else if (n === 'Finish') { this.a = { c: 'Reap' }; this.play('Reap', .05, 2.1); } else if (n === 'Knock' || n === 'Death') this.play('Land', .06, n === 'Death' ? .5 : 1); }
  drive(dt) { // dimainkan pemain: posisi dan keadaan dari Player
    const P = this.C.p; this.pos.copy(P.pos); this.face = P.face; this.t = P.t; const s = P.state; this.state = s === 'atk' || s === 'rip' ? 'atk' : 'free'; if (s === 'rip') this.h = .22; if (s !== 'atk') this.kgTo = 1; const mv = P.vel.length(); if (s === 'free' && this.b.m.cur && (mv > 1 || this.b.m.done(.25))) this.b.m.release(.22);
    this.fade = Math.max(s === 'dead' ? Math.min(1, P.t * .7) : 0, (this.fade || 0) - dt * 2.3); this.b.set('uGone', this.fade); const L = P.lock; if (L && !L.dead) this.look.set(L.pos.x, L.pos.y + L.k.h, L.pos.z); else this.look.set(P.pos.x + Math.sin(P.face) * 6, P.pos.y + 1.6, P.pos.z + Math.cos(P.face) * 6);
    if (s === 'dodge' && Math.random() < dt * 60) this.C.fx.burst(this._a.set(P.pos.x, P.pos.y + rnd(.3, 1.6), P.pos.z), 2, 1.2, [3.4, .3, .2], .07, .5, -1); this.pose(dt, s === 'free' ? mv : 0, this.look, s === 'atk' ? { angry: .7 } : s === 'hit' || s === 'down' ? { shock: .5 } : { smirk: .25, angry: .15 });
  }
  update(dt) {
    if (!this.on) return; if (this.ctl) return this.drive(dt); const C = this.C, P = C.p; this.t += dt; this.cd -= dt; let vx = 0, vz = 0; const f = C.on ? (this.tg && !this.tg.dead && this.tg.active && this.state === 'atk' ? this.tg : this.target()) : null, tx = f ? f.pos.x : P.pos.x + Math.cos(P.face) * 1.7 - Math.sin(P.face) * .8, tz = f ? f.pos.z : P.pos.z - Math.sin(P.face) * 1.7 - Math.cos(P.face) * .8, dx = tx - this.pos.x, dz = tz - this.pos.z, d = Math.hypot(dx, dz) || .01;
    if (this.state === 'free') { const near = f ? f.rad + 1.7 : .5; if (d > near + .3) { const s = d > near + 3 ? 4.8 : 2.4; vx = dx / d * s; vz = dz / d * s; } if (f || d > 1) this.face += wrap(Math.atan2(dx, dz) - this.face) * damp(7, dt); else this.face += wrap(P.face - this.face) * damp(3, dt);
      if (f && this.cd < 0 && d < f.rad + 2.5) { this.exec = !f.k.boss && f.hp / f.max < .30; const a = this.exec ? { c: 'Exec', s: 1.25, r: 3.6, dmg: 999, heavy: true } : ATK[Math.random() < .65 ? 0 : 1]; this.a = a; this.tg = f; this.state = 'atk'; this.t = 0; this.hit = false; const m = this.b.m.clips?.[a.c] || HIT[a.c]; this.h = HIT[a.c][0] / a.s; this.end = HIT[a.c][1] / a.s; void m; this.play(a.c, .16, a.s); this.b.m.ancang(HIT[a.c][0]); if (this.exec) { this.kgTo = 0; this.kp.set(this.pos.x - dx / d * 1.6, 0, this.pos.z - dz / d * 1.6); this.kf = Math.atan2(dx, dz); this.k.m.play('Slam', .05, 1.25); C.fx.ring(C.ground(f.pos.x, f.pos.z), 1.8, [3.4, .4, .2], this.h, true); } } }
    else { if (f && this.t < this.h) this.face += wrap(Math.atan2(dx, dz) - this.face) * damp(9, dt); if (!this.hit && this.t >= this.h) { this.hit = true; this.strike(); } if (this.t > this.end) { this.state = 'free'; this.cd = this.exec ? .7 : rnd(.8, 1.6); this.kgTo = 1; this.b.m.release(.25); } }
    const k = damp(8, dt); this.v.x += (vx - this.v.x) * k; this.v.y += (vz - this.v.y) * k; this.pos.x += this.v.x * dt; this.pos.z += this.v.y * dt; for (const o of [P, f]) if (o) { const ax = this.pos.x - o.pos.x, az = this.pos.z - o.pos.z, r = (o.rad || .4) + .75, q = Math.hypot(ax, az); if (q < r && q > .01) { this.pos.x = o.pos.x + ax / q * r; this.pos.z = o.pos.z + az / q * r; } }
    this.pos.y = height(this.pos.x, this.pos.z); if (f) this.look.set(f.pos.x, f.pos.y + f.k.h, f.pos.z); else this.look.set(P.pos.x, P.pos.y + 1.6, P.pos.z); this.pose(dt, this.v.length(), this.look, f ? { angry: .5, smirk: .2 } : { smirk: .3 });
  }
  strike() { const C = this.C, a = this.a, s = Math.sin(this.face), c = Math.cos(this.face); C.wind.swing(true); if (this.exec) { const f = this.tg; C.wind.slam(); C.fx.burst(this._a.set(f.pos.x, f.pos.y + 1, f.pos.z), 46, 8, [4, .5, .15], .09, .9); C.fx.ring(C.ground(f.pos.x, f.pos.z), 3, [3.6, .5, .2], .5); C.p.cam.shake = Math.max(C.p.cam.shake, .3); C.fx.h.tanah(C.ground(f.pos.x, f.pos.z).clone(), 1.4, [4, .6, .25]); if (!f.dead && f.active) C.damage(f, { dmg: 999, heavy: true, ally: true, rgb: [3.6, .5, .3] }, s, c); return; }
    for (const f of C.p.foes()) { const x = f.pos.x - this.pos.x, z = f.pos.z - this.pos.z, d = Math.hypot(x, z); if (d < a.r + f.rad && f.air < 1.4 && (a.c === 'Spin' || (x * s + z * c) / d > .1)) C.damage(f, { dmg: a.dmg, ally: true, rgb: [3.4, .4, .3] }, x, z); } }
  pose(dt, v, look, mood) {
    this.b.face.set(mood); this.b.footOn = this.air < .05; this.b.pose(dt, this.pos, this.face, v, look, this.pos.y + this.air); this.kg += Math.max(-dt * 1.9, Math.min(dt * 1.6, this.kgTo - this.kg)); const vis = this.kg < .99; if (vis !== this.k.root.visible) this.k.vis(vis);
    if (vis) { this.k.set('uGone', Math.max(0, this.kg)); this.kp.y = height(this.kp.x, this.kp.z); this.k.pose(dt, this.kp, this.kf, 0, look, this.kp.y); if (this.kg > .05 && Math.random() < dt * 50) this.C.fx.burst(this._a.set(this.kp.x + rnd(-.8, .8), this.kp.y + rnd(.1, 3), this.kp.z + rnd(-.8, .8)), 2, 1, [4, .9, .15], .08, .8, -2); }
    if (this.held) { const h = this.h, t = this.t, to = this.state !== 'atk' ? 0 : this.a.c === 'Reap' ? (t < h + .28 ? 1.35 : .2) : this.a.c === 'Exec' ? (t > h - .25 && t < h + .35 ? .75 : 0) : .25; this.tilt = (this.tilt || 0) + (to - (this.tilt || 0)) * damp(to > .5 ? 13 : 6, dt); this.sc.rotation.set(this.tilt, 0, 0); /* saat menebas batang direbahkan ke depan supaya bilah menyapu setinggi pinggang */ const hot = this.state === 'atk' && Math.abs(this.t - this.h) < .2; this.sc.updateWorldMatrix(true, false); this.sc.localToWorld(this._a.set(0, 1.0, .1)); this.sc.localToWorld(this._b.set(0, .75, 1.15)); this.tr.update(dt, this._a, this._b, hot); }
  }
}
const HIT = { Reap: [.467, 1.25], Spin: [.40, .87], Exec: [.733, 1.45] };
