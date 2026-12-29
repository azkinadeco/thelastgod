// Dioz: gerak, jurus, kamera orang ketiga. Pertarungan membaca `hits` dan `state`; hanya berkas ini yang mengubah pose Dioz.
import { MataApi } from './mata.js';
import * as THREE from 'three';
import { salin } from './rinci.js';
import { height } from './terrain.js';
import { colliders } from './props.js';
import { dressDioz } from './dioz.js';
import { Trail } from './fx.js';
import { Motion, Feet, Gaze, Twist, Flow, restOf, tilt, damp, wrap, MOVES } from './motion.js';

export const SWORD = .85; // skala Void Sword
const V = () => new THREE.Vector3(), M = MOVES.dioz, X = V(), Y = V();
// c klip, s kecepatan, r jarak, arc busur cos, dmg luka, go laju maju, rec klip pemulihan, link detik klip mulai boleh sambung; waktu kena dan jejak dari moves.json
const mv = (c, o) => ({ c, s: 1, hit: M[c].hit, a: M[c].a - .04, b: M[c].b + .06, end: M[c].dur, ...o });
const ATK = [mv('Atk1', { s: .86, r: 3.1, arc: -.25, dmg: 16, rec: 'Rec1' }), mv('Atk2', { s: .92, r: 3.1, arc: -.25, dmg: 18, rec: 'Rec2' }), mv('Atk3', { s: 1.12, r: 3.4, arc: .2, dmg: 34, heavy: true, end: 1.12, root: .8 })];
export const BITE = { c: 'Bite', s: 1, hit: .14, a: 9, b: 9, end: .9, r: 3.2, arc: .35, dmg: 24, heavy: true, bite: true }; // Rahang Void: tahan = mulut membesar, lepas = gigit
// Jurus Azazela saat dimainkan (Player.alt = Reaper): pengendali tetap berkas ini, tubuhnya milik aza.js
const zv = (c, s, hit, end, o) => ({ c, s, hit, a: hit - .12, b: hit + .12, end, aza: true, ...o }), ATKZ = [zv('Reap', 1.55, .467, 1.02, { r: 3.5, arc: -.15, dmg: 19 }), zv('Spin', 1.40, .40, .82, { r: 3.3, arc: -2, dmg: 16 }), zv('Reap', 1.40, .467, 1.15, { r: 3.8, arc: -.3, dmg: 32, heavy: true })], EXEC = zv('Exec', 1.45, .733, 1.40, { r: 4.2, arc: -.1, dmg: 46, heavy: true, exec: true });
const FACE = { free: { angry: .10 }, armed: { angry: .55 }, atk: { shout: .75, angry: .5 }, dodge: { angry: .8 }, parry: { angry: 1 }, rip: { shout: .9 }, charge: { angry: 1 }, bite: { shout: 1, angry: .6 }, hit: { shock: .5, shout: .55 }, down: { shock: .6, shout: .4 }, dead: { blink: 1, shock: .2 } };

export class Player {
  constructor(scene, gltf, tex, nihil) {
    this.lv = typeof location === 'undefined' ? 0 : +new URLSearchParams(location.search).get('bab') || 0; /* tiap bab satu kekuatan baru: 4 gigi emas, 5 angin, 6 kulit bayangan, 7 lagu, 8 raja iblis tunduk */ this.scene = scene; this.d = dressDioz(gltf, tex); this.root = this.d.root; this.tw = new Twist(this.d.bones, restOf(this.d.bones)); this.flow = new Flow(this.d.bones); this.tight = 0; this.clips = gltf.animations; scene.add(this.root);
    this.m = new Motion(this.root, gltf.animations, 'dioz', { calm: ['Idle', 'Walk', 'Run', 'Sprint'], armed: ['FightIdle', 'FightWalk', 'FightRun', 'FightSprint'], pikul: ['Pikul', 'PikulWalk', 'FightRun', 'FightSprint'] }); this.feet = new Feet(this.d.bones, height); this.gaze = new Gaze(this.d.bones); this.rm = new THREE.Vector2(); this.turn = 0; this.lean = 0; this.roll = 0; this.look = V(); this.sac = 0;
    this.pos = V(); this.vel = new THREE.Vector2(); this.yaw = 0; this.pitch = 0; this.face = 0; this.bob = 0; this.cam = { p: V(), t: V(), dist: 3.2, fov: 52, shake: 0, init: false };
    this.nihil = nihil; this.fight = 0; this.trail = new Trail(scene, [1.5, .5, 3.2]); this._a = V(); this._b = V(); this.reset();
    // bayangan yang tertinggal saat Langkah Glitch
    const g = this.ghost = salin(this.root); this.gm = new THREE.ShaderMaterial({ transparent: true, depthWrite: false, blending: THREE.CustomBlending, blendSrc: THREE.OneFactor, blendDst: THREE.OneFactor, blendSrcAlpha: THREE.ZeroFactor, blendDstAlpha: THREE.OneFactor, uniforms: { k: { value: 0 } },
      vertexShader: '#include <common>\n#include <skinning_pars_vertex>\nuniform float k; varying vec3 vN; varying vec3 vW; void main(){\n#include <beginnormal_vertex>\n#include <skinbase_vertex>\n#include <skinnormal_vertex>\n#include <begin_vertex>\n#include <skinning_vertex>\n vec4 w=modelMatrix*vec4(transformed,1.); float b=floor(w.y*22.); w.x+=(fract(sin(b*12.9)*437.5)-.5)*(1.-k)*.5; vW=w.xyz; vN=normalize(mat3(modelMatrix)*objectNormal); gl_Position=projectionMatrix*viewMatrix*w; }',
      fragmentShader: 'uniform float k; varying vec3 vN; varying vec3 vW; void main(){ float f=pow(1.-abs(dot(normalize(vN),normalize(cameraPosition-vW))),1.6); if(fract(vW.y*22.)>.35+.65*k) discard; gl_FragColor=vec4(vec3(.55,.18,1.5)*(f+.12)*k*1.5,0.); }' });
    g.traverse((m) => { if (m.isMesh) { m.material = this.gm; m.castShadow = m.receiveShadow = false; m.frustumCulled = false; } }); g.visible = false; scene.add(g); this.gb = []; this.gs = []; g.traverse((b) => b.isBone && this.gb.push(b)); this.root.traverse((b) => b.isBone && this.gs.push(b));
  }
  // ganti tokoh: yang tidak dimainkan bersembunyi di Celah dan memulihkan diri
  swap(z, force) { if (!force && (!z?.on && !this.alt || !['free', 'atk', 'hit'].includes(this.state) || this.cdSwap > 0 || this.latch)) return false; const h = this.hp; this.hp = this.hpAlt ?? 100; this.hpAlt = h; this.cdSwap = 1.4; this.state = 'free'; this.t = 1; this.atk = null; this.queue = this.combo = 0; this.m.release(.1); if (this.alt) { const A = this.alt; this.alt = null; this.root.visible = true; A.freed(); } else { this.leave(); this.alt = z; this.pos.copy(z.pos); this.face = z.face; this.root.visible = false; z.taken(); } this.inv = .6; this.ev?.('swap'); return true; }
  reset() { if (this.alt) { const A = this.alt; this.alt = null; this.root.visible = true; A.freed(); } this.hpAlt = 100; this.cdSwap = 0; this.hp = 100; this.jejak = 0; this.state = 'free'; this.t = 0; this.combo = 0; this.queue = 0; this.cdDodge = 0; this.inv = 0; this.hits = []; this.lock = null; this.latch = null; this.charge = 0; this.jaw = 0; this.big = 1; this.m.release(.01); this.atk = null; }
  get armed() { return !!this.nihil?.st.held || !!this.bilah; } // bilah = golok bandit di Bab 2: tanpa Rahang, tanpa Void Sword
  get cur() { return this.m.cur; }
  play(n, fade = .16, speed = 1) { if (this.alt) { this.alt.act(n, fade, speed); if (!this.m.act[n]) return null; } return this.m.play(n, fade, speed); }
  leave() { if (this.alt) { this.alt.fade = .85; return; } this.ghost.visible = true; this.ghost.position.copy(this.root.position); this.ghost.quaternion.copy(this.root.quaternion); this.gb.forEach((b, i) => { b.position.copy(this.gs[i].position); b.quaternion.copy(this.gs[i].quaternion); }); this.gm.uniforms.k.value = 1; }
  busy() { return this.state !== 'free'; }
  attack() { if (!this.armed || this.state === 'dead' || this.state === 'cine') return; if (this.state === 'atk') { this.queue = .45; return; } if (this.state === 'free' || (this.state === 'dodge' && this.t > .28)) { if (this.t > .5 && this.state === 'free') this.combo = 0; this.strike((this.alt ? ATKZ : ATK)[this.combo % 3]); } else this.queue = .3; }
  strike(a) { if (this.bilah) a = { ...a, r: a.r * .84 }; else if (this.lv >= 5) a = { ...a, r: a.r + .45 }; const link = this.state === 'atk'; this.state = 'atk'; this.atk = a; this.t = 0; this.done = false; this.queue = 0; this.aim(a.r + 2.6); this.play(a.c, link ? .05 : .09, a.s); this.ev?.('swing', a); }
  exec() { if (this.jejak < 20 || !['free', 'atk'].includes(this.state)) return false; this.jejak -= 20; this.combo = 0; this.strike(EXEC); return true; }
  skill() { const k = this.biteStart(); if (k) this.auto = .55; return k; }
  biteStart() { if (this.alt) return this.exec(); if (this.kunci || !this.armed || this.bilah || this.jejak < 20 || !['free', 'atk'].includes(this.state)) return false; this.jejak -= 20; this.combo = 0; this.state = 'charge'; this.t = 0; this.charge = 0; this.auto = 0; this.atk = null; this.aim(9); this.play('BiteHold', .12, 1); this.ev?.('jaw'); return true; }
  biteEnd() { if (this.state === 'charge') this.want = true; }
  snap() { const c = this.charge; this.want = false; this.state = 'bite'; this.t = 0; this.done = false; this.latch = null; this.aim(7 + c * 2); this.atk = { ...BITE, dmg: (22 + 34 * c) * (this.lv >= 4 ? 1.25 : 1), r: 3.0 + 1.5 * c, charge: c }; this.play('Bite', .05, 1); this.ev?.('snap', this.atk); }
  dodge(mx, mz) { // arah gerak relatif hadap memilih klip: samping, mundur, atau berguling maju
    if (this.cdDodge > 0 || ['dead', 'cine', 'hit', 'down'].includes(this.state) || !this.armed) return; const l = Math.hypot(mx, mz), sf = Math.sin(this.face), cf = Math.cos(this.face); let lx = 0, lf = -1; if (l > .1) { lx = (mx * cf - mz * sf) / l; lf = (mx * sf + mz * cf) / l; } this.leave();
    this.state = 'dodge'; this.t = 0; this.inv = .36; this.cdDodge = this.gesit === false ? .58 : .46; this.combo = 0; let c = 'DodgeB', sp = 1.55, k = 2.3; if (lf > .55) { c = 'Roll'; sp = 2.15; k = .72; if (l > .1) this.face = Math.atan2(mx, mz); } else if (Math.abs(lx) > .6) { c = lx > 0 ? 'DodgeL' : 'DodgeR'; k = 1.45; const w = Math.atan2(mx, mz) - Math.sign(lx) * Math.PI / 2; this.face += wrap(w - this.face) * .7; } else if (l > .1) this.face = Math.atan2(-mx, -mz);
    this.rk = k; this.play(c, .06, sp); this.ev?.('dodge');
  }
  parry() { if (!this.armed || !['free', 'atk'].includes(this.state) || (this.state === 'atk' && !this.done && this.t > .1)) return; this.state = 'parry'; this.t = 0; this.combo = 0; this.aim(6); this.play('Parry', .05, 1.25); }
  aim(r) { // putar ke musuh terdekat yang searah gerak atau pandangan
    const f = this.foes?.() || []; let best = null, bs = 1e9; const w = this.wish; const wx = w && Math.hypot(w.x, w.y) > .1 ? w.x : -Math.sin(this.yaw), wz = w && Math.hypot(w.x, w.y) > .1 ? w.y : -Math.cos(this.yaw);
    for (const e of f) { const dx = e.pos.x - this.pos.x, dz = e.pos.z - this.pos.z, d = Math.hypot(dx, dz) - e.rad; if (d > r) continue; const c = (dx * wx + dz * wz) / (Math.hypot(dx, dz) * Math.hypot(wx, wz) + 1e-6), s = d - c * 2.4; if (s < bs) { bs = s; best = e; } }
    this.lock = best; if (best) this.face = Math.atan2(best.pos.x - this.pos.x, best.pos.z - this.pos.z);
  }
  hurt(dmg, from, heavy) { // 'parry' | 'miss' | 'hit' | 'dead'
    if (this.state === 'dead' || this.inv > 0) return 'miss'; const dx = from.x - this.pos.x, dz = from.z - this.pos.z, l = Math.hypot(dx, dz) || 1;
    if (this.state === 'parry' && this.t < .34) { this.face = Math.atan2(dx, dz); this.jejak = Math.min(100, this.jejak + 25); this.state = 'rip'; this.t = 0; this.inv = .9; this.done = false; this.play('Finish', .07, 1.5); return 'parry'; }
    this.hp = Math.max(0, this.hp - dmg * (this.lv >= 6 ? .88 : 1)); this.kx = -dx / l * (heavy ? 5 : 3.5); this.kz = -dz / l * (heavy ? 5 : 3.5); this.cam.shake = heavy ? .5 : .28; this.combo = 0;
    if (this.hp > 0 && !heavy && this.state === 'charge') { this.inv = .5; return 'hit'; } // menahan rahang: pukulan ringan tidak membatalkan
    if (this.hp <= 0 && (this.hpAlt ?? 0) > 12 && (this.alt || this.ally?.on)) { this.hp = 0; this.swap(this.ally, true); this.inv = 1.4; return 'hit'; } if (this.hp <= 0) { this.state = 'dead'; this.t = 0; this.play('Death', .12, 1.25); return 'dead'; }
    if (heavy) { this.state = 'down'; this.t = 0; this.up = false; this.face = Math.atan2(dx, dz); this.inv = 1.35; this.play('Knock', .06, 1.1); } else { if (this.state !== 'atk') { this.state = 'hit'; this.t = 0; this.play('Hit', .05, 1.15); } this.inv = .45; } return 'hit';
  }
  update(dt, keys, mv) {
    const p = this.pos, f = mv.f, s = mv.s, l = Math.hypot(f, s) || 1, sy = Math.sin(this.yaw), cy = Math.cos(this.yaw), run = mv.run, go = Math.hypot(f, s) > .1; this.t += dt; this.cdDodge -= dt; this.cdSwap -= dt; if (this.hpAlt < 80) this.hpAlt = Math.min(80, this.hpAlt + dt * 2.2); this.inv -= dt; this.queue -= dt; if (this.lv >= 7 && this.armed) this.jejak = Math.min(100, this.jejak + dt * 1.6); this.hits.length = 0;
    const wx = (-sy * f + cy * s) / l, wz = (-cy * f - sy * s) / l; this.wish = { x: wx * (go ? 1 : 0), y: wz * (go ? 1 : 0) }; let tx = 0, tz = 0, acc = 7; const armed = this.armed, face0 = this.face; let rk = 0;
    if (this.state === 'free') {
      const sp = armed ? (run ? (this.gesit === false ? 6.0 : 6.9) : 3.3) : run ? 4.9 : 1.55; if (go) { tx = wx * sp; tz = wz * sp; if (this.m.cur) this.m.release(.24); } else { acc = 9; if (this.m.cur && this.m.done(.22)) this.m.release(.26); }
      if (go) { const e = wrap(Math.atan2(wx, wz) - this.face), r = armed ? 11 : 7.5; this.face += Math.max(-r * dt, Math.min(r * dt, e * damp(armed ? 13 : 9, dt))); const k = Math.max(.25, Math.cos(Math.min(1.5, Math.abs(e)))); tx *= k; tz *= k; }
      else if (armed && this.lock && !this.lock.dead) this.face += wrap(Math.atan2(this.lock.pos.x - p.x, this.lock.pos.z - p.z) - this.face) * damp(6, dt); if (this.queue > 0) this.attack();
    } else if (this.state === 'atk') {
      const a = this.atk, t = this.t * a.s; rk = a.root || 0; acc = 24; if (t < a.hit && this.lock) { const d = Math.hypot(this.lock.pos.x - p.x, this.lock.pos.z - p.z) - this.lock.rad - 1.35, g = Math.max(0, Math.min(8.5, d / Math.max(.07, (a.hit - t) / a.s))); tx = Math.sin(this.face) * g; tz = Math.cos(this.face) * g; if (g > .5) rk = 0; this.face += wrap(Math.atan2(this.lock.pos.x - p.x, this.lock.pos.z - p.z) - this.face) * damp(9, dt); } else if (t < a.hit && !a.root) { tx = Math.sin(this.face) * 2.2; tz = Math.cos(this.face) * 2.2; }
      if (this.lock && t >= a.hit) rk *= Math.hypot(this.lock.pos.x - p.x, this.lock.pos.z - p.z) < this.lock.rad + 1.5 ? 0 : 1;
      if (!this.done && t >= a.hit) { this.done = true; this.hits.push(a); }
      if (t > a.end - .02) { if (this.queue > 0) { this.combo++; this.strike((this.alt ? ATKZ : ATK)[this.combo % 3]); } else if (this.queue > 0) { this.state = 'free'; this.combo = 0; this.attack(); } else { this.state = 'free'; this.t = 0; this.combo = a.rec ? this.combo + 1 : 0; if (a.rec) this.play(a.rec, .08, 1.15); } }
    } else if (this.state === 'dodge') { rk = this.rk; if (this.t > (this.cur?.n === 'Roll' ? .56 : .40)) { this.state = 'free'; this.t = 1; } }
    else if (this.state === 'parry') { if (this.t > .55) { this.state = 'free'; this.t = 1; } } else if (this.state === 'rip') { if (this.t > .12 && this.t < .32) { tx = Math.sin(this.face) * 4; tz = Math.cos(this.face) * 4; acc = 30; } if (this.t > .72) { this.state = 'free'; this.t = 1; } }
    else if (this.state === 'charge') { const e = this.lock && !this.lock.dead ? Math.atan2(this.lock.pos.x - p.x, this.lock.pos.z - p.z) : this.yaw + Math.PI; this.face += wrap(e - this.face) * damp(7, dt); if (go) { tx = wx * .8; tz = wz * .8; } const g = Math.min(dt / (this.lv >= 8 ? 1.4 : 2), 1 - this.charge, this.jejak / 40); if (this.t > .22) { this.charge += g; this.jejak = Math.max(0, this.jejak - g * 40); } if (this.auto && this.t > this.auto) this.want = true; if ((this.want && this.t > .30) || this.t > 3.6) this.snap(); }
    else if (this.state === 'bite') { const L = this.lock; if (!this.done) { if (L) { const d = Math.hypot(L.pos.x - p.x, L.pos.z - p.z) - L.rad - 1.9, g = Math.max(0, Math.min(24, d / Math.max(.05, .16 - this.t))); tx = Math.sin(this.face) * g; tz = Math.cos(this.face) * g; acc = 60; } else { tx = Math.sin(this.face) * 6; tz = Math.cos(this.face) * 6; acc = 40; } if (this.t > .16) { this.done = true; this.hits.push(this.atk); } } else acc = 30; if (this.latch) this.t = Math.min(this.t, .5); else if (this.done && this.t > .34) { this.state = 'free'; this.t = 1; this.play('BiteOut', .10, 1.1); } }
    else if (this.state === 'hit') { tx = this.kx * Math.exp(-this.t * 8); tz = this.kz * Math.exp(-this.t * 8); acc = 30; if (this.t > .34) { this.state = 'free'; this.t = 1; } }
    else if (this.state === 'down') { rk = .85; if (!this.up && this.t > .62) { this.up = true; this.play('GetUp', .16, 1.7); } if (this.t > 1.35) { this.state = 'free'; this.t = 1; } }
    const a = damp(acc, dt); this.vel.x += (tx - this.vel.x) * a; this.vel.y += (tz - this.vel.y) * a; p.x += this.vel.x * dt; p.z += this.vel.y * dt; this.rk2 = rk; const v = this.vel.length(); this.turn += (wrap(this.face - face0) / Math.max(dt, .001) - this.turn) * damp(8, dt); this.acc = (v - (this.v0 || 0)) / Math.max(dt, .001); this.v0 = v;
    this.m.step(dt, this.state === 'free' ? v : 0, armed ? this.gaya() : 'calm', this.rm); if (rk) { const c = Math.cos(this.face), n = Math.sin(this.face); p.x += (this.rm.x * c + this.rm.y * n) * rk; p.z += (-this.rm.x * n + this.rm.y * c) * rk; }
    for (let i = 0; i < 2; i++) for (const c of colliders) { const dx = p.x - c.x, dz = p.z - c.z, r = c.r + .30, d = Math.hypot(dx, dz); if (d < r && d > 1e-4) { p.x = c.x + dx / d * r; p.z = c.z + dz / d * r; } }
    if (this.arena) { const dx = p.x - this.arena.x, dz = p.z - this.arena.z, d = Math.hypot(dx, dz); if (d > this.arena.r) { p.x = this.arena.x + dx / d * this.arena.r; p.z = this.arena.z + dz / d * this.arena.r; } } const R = 235, d = Math.hypot(p.x, p.z); if (d > R) { p.x *= R / d; p.z *= R / d; }
    p.y += (height(p.x, p.z) - p.y) * damp(18, dt); this.bob = this.m.phase * Math.PI * 2 * 2; this.pose(dt, true);
  }
  gaya() { return !this.bilah && !this.alt && (this.state === 'cine' || this.state === 'free' && !this.foes().some((f) => f.active && !f.dead)) ? 'pikul' : 'armed'; } // Void Sword dipikul saat tidak ada musuh
  pose(dt, moved = false) { // tulis ke layar; dipakai juga oleh adegan
    if (!moved) this.m.step(dt, 0, this.armed ? this.gaya() : 'calm'); const v = this.vel, sp = v.length(), B = this.d.bones, free = this.m.loco; this.root.position.copy(this.pos); this.root.rotation.y = this.face; this.tight += ((['atk', 'bite', 'rip', 'parry', 'dodge', 'hit', 'down'].includes(this.state) ? 1 : this.state === 'cine' ? .6 : 0) - this.tight) * damp(14, dt); this.flow.apply(dt, this.tight); this.root.updateMatrixWorld(true);
    // condong ke belokan dan percepatan
    const s = Math.sin(this.face), c = Math.cos(this.face); this.roll += (Math.max(-.20, Math.min(.20, -this.turn * sp * .011)) * free - this.roll) * damp(7, dt); this.lean += (Math.max(-.16, Math.min(.16, (this.acc || 0) * .012)) * free - this.lean) * damp(5, dt); X.set(s, 0, c); Y.set(c, 0, -s); tilt(B.Hips, X, this.roll); tilt(B.Hips, Y, this.lean * .5); tilt(B.Spine1, Y, this.lean * .7);
    // tatapan: musuh terkunci, atau arah kamera
    let tg = null; if (this.lookAt) tg = this.lookAt; else if (['free', 'parry', 'charge', 'bite'].includes(this.state)) { if (this.armed && this.lock && !this.lock.dead) tg = this.look.set(this.lock.pos.x, this.lock.pos.y + (this.lock.eye || 1.3), this.lock.pos.z); else { const y = this.yaw, a = wrap(y + Math.PI - this.face); if (Math.abs(a) < 1.5) tg = this.look.set(this.pos.x - Math.sin(y) * 9, this.pos.y + 1.5 + Math.sin(this.pitch) * 5, this.pos.z - Math.cos(y) * 9); } } this.gaze.apply(dt, this.face, tg, this.lookAt ? 1 : .85);
    if (this.state !== 'dead' && this.state !== 'down') this.feet.apply(dt, this.pos.y, 1); this.tw.apply(); if (this.d.baju === 'jubah') { this.root.updateMatrixWorld(true); this.d.kibar(dt, v.x, v.y, this.face, ['atk', 'dodge', 'rip', 'bite'].includes(this.state) ? .8 : 0, this.pos.y); }
    (this.api ||= new MataApi(this)).update(dt); const U = this.d.U; U.uFight.value += ((this.fight) - U.uFight.value) * damp(3, dt); U.uSway.value.lerp(this._a.set(-(v.x * c - v.y * s) * .16 - this.turn * .05, sp * .06, -(v.x * s + v.y * c) * .2), damp(6, dt)); this.sac -= dt; if (this.sac < 0) { this.sac = .5 + Math.random() * 2; this.ex = (Math.random() - .5) * 1.1; this.ey = (Math.random() - .5) * .5; } U.uLook.value.x += ((this.ex || 0) - U.uLook.value.x) * damp(26, dt); U.uLook.value.y += ((this.ey || 0) - U.uLook.value.y) * damp(26, dt);
    const F = this.d.face; F.set(this.mood || (this.state === 'atk' && this.done && this.t > .5 ? FACE.armed : FACE[this.state === 'free' && this.armed ? 'armed' : this.state]) || FACE.free); F.update(dt);
    if (this.armed && !this.bilah) { const c = this.charge, T = performance.now() * .001, ch = this.state === 'charge', bt = this.state === 'bite'; const jo = ch ? .18 + .82 * c + .04 * Math.sin(T * 22) * c : bt ? (this.done ? (this.latch ? .30 + .10 * Math.sin(T * 17) : 0) : .45 + .55 * c) : 0, bg = ch || bt ? 1 + 1.05 * c : 1; this.jaw += (jo - this.jaw) * damp(bt && this.done ? 38 : 14, dt); this.big += (bg - this.big) * damp(ch ? 10 : 6, dt); this.nihil.jaw(Math.max(0, this.jaw), this.big); if (ch) this.cam.shake = Math.max(this.cam.shake, c * .10); }
    const g = this.gm.uniforms.k; if (this.ghost.visible) { g.value -= dt * 2.1; if (g.value <= 0) this.ghost.visible = false; }
    if (this.armed) { const h = B.Sword; h.updateWorldMatrix(true, false); const bl = this.bilah; h.localToWorld(this._a.set(0, bl ? .35 : .62 * SWORD + .25, 0)); h.localToWorld(this._b.set(0, bl ? 1.12 : (.62 + 2.1) * SWORD, 0)); const a = this.atk, t = this.t * (a?.s || 1); this.trail.update(dt, this._a, this._b, (this.state === 'atk' && t > a.a && t < a.b) || (this.state === 'rip' && this.t > .25 && this.t < .5) && !this.alt); }
  }
  camera(dt, cam, aspect) {
    const C = this.cam, f = this.armed; if (f) { C.dist += ((this.boss ? 5.4 : 4.1) - C.dist) * damp(2, dt); } else C.dist += (3.0 - C.dist) * damp(2, dt);
    const sy = Math.sin(this.yaw), cy = Math.cos(this.yaw), cp = Math.cos(this.pitch), sp = Math.sin(this.pitch), side = f ? (this.boss ? 1.15 : .95) : .48, up = f ? 1.66 : 1.55; const k = aspect < 1 ? 1.3 : 1;
    this._a.set(this.pos.x + cy * side, this.pos.y + up, this.pos.z - sy * side); if (!C.init) { C.t.copy(this._a); C.init = true; } C.t.x += (this._a.x - C.t.x) * damp(11, dt); C.t.y += (this._a.y - C.t.y) * damp(9, dt); C.t.z += (this._a.z - C.t.z) * damp(11, dt);
    let D = C.dist * k; const dx = sy * cp, dy = -sp, dz = cy * cp; for (const c of colliders) { const ox = c.x - C.t.x, oz = c.z - C.t.z, b = ox * dx + oz * dz; if (b < .3 || b > D + c.r) continue; const q = ox * ox + oz * oz - b * b, r = Math.min(c.r, 1.1) * .8; if (q < r * r && c.r > .5) D = Math.max(1.1, Math.min(D, b - Math.sqrt(r * r - q))); }
    C.d = C.d === undefined ? D : C.d + (D - C.d) * damp(D < C.d ? 16 : 3, dt); cam.position.set(C.t.x + dx * C.d, C.t.y + dy * C.d, C.t.z + dz * C.d); const h = height(cam.position.x, cam.position.z) + .32; if (cam.position.y < h) cam.position.y = h;
    C.shake *= Math.exp(-dt * 7); const T = performance.now() * .001, n = (a) => Math.sin(T * a) * Math.sin(T * a * .71 + 2); cam.rotation.set(this.pitch + n(41) * C.shake * .05, this.yaw + n(37) * C.shake * .05, n(29) * C.shake * .04, 'YXZ'); cam.position.y += n(47) * C.shake * .12;
    const fov = (f ? 56 : 52) + (this.state === 'dodge' ? 7 : this.state === 'charge' ? -6 * this.charge : 0) + Math.min(5, this.vel.length() * .7); C.fov += (fov - C.fov) * damp(6, dt); if (Math.abs(cam.fov - C.fov) > .03) { cam.fov = C.fov; cam.updateProjectionMatrix(); }
  }
}
