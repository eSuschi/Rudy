// Co kot robi ze zdobyczą: chwyt łapami, ugryzienie i potrząsanie, noszenie w pysku,
// podrzucanie i pacanie (zabawa), skubanie i jedzenie.
import * as THREE from 'three';
import { groundY } from './physics.js';

const _v = new THREE.Vector3();

export class Hunt {
  constructor(scene, world, cat, rig, prey) {
    this.scene = scene; this.world = world; this.cat = cat; this.rig = rig; this.prey = prey;
    this.items = [];            // { mesh, kind, name, color, state, pos, vel, t, scale, spin }
    this.held = null;           // zdobycz w pysku / pod łapami
    this.eaten = 0;
    this.events = [];
    this.puffT = 0;
  }

  get carrying() { return this.held && this.held.state === 'mouth'; }

  /** Najbliższa leżąca zdobycz w zasięgu pyska. */
  nearby(r = 0.55) {
    let best = null, bd = r;
    for (const it of this.items) {
      if (it.state !== 'ground') continue;
      const d = Math.hypot(it.pos.x - this.cat.pos.x, it.pos.z - this.cat.pos.z);
      if (d < bd && Math.abs(it.pos.y - this.cat.pos.y) < 0.5) { bd = d; best = it; }
    }
    return best;
  }

  /** Podpowiedź kontekstowa: co zrobi „interakcja". */
  prompt() {
    if (this.cat.busy) return null;
    if (this.carrying) return 'eat';
    if (!this.held && this.nearby()) return 'take';
    return null;
  }

  /** Zwierzę złapane: zostaje ciało, którym kot się zajmuje. */
  onCatch(p, inFlight) {
    if (this.held) this.drop();
    const mesh = p.mesh.clone(true); mesh.visible = true;
    this.scene.add(mesh);
    const color = p.kind === 'butterfly' ? 0xf2c43d : p.kind === 'mouse' ? 0x8f8a84 : p.kind === 'pigeon' ? 0xb9c0c9 : 0x8a6a4a;
    const it = { mesh, kind: p.kind, name: p.name, color, state: 'pinned', pos: p.pos.clone(), vel: new THREE.Vector3(), t: 0, scale: 1, spin: 0, roll: 0 };
    this.items.push(it); this.held = it;
    if (p.kind === 'butterfly') { it.state = 'mouth'; this.cat.startBusy('kill', 0.45); } // motyla kot po prostu chwyta
    else if (inFlight) { it.state = 'mouth'; this.pendingShake = true; }        // złapany w powietrzu: od razu w pysku
    else if (!this.cat.grounded) this.pendingPin = true;                        // kot spada na ofiarę: przyciśnie ją po wylądowaniu
    else this.cat.startBusy('kill', 1.15);
  }

  drop() {
    const it = this.held; if (!it) return;
    it.state = 'thrown'; it.vel.set(0, 0.5, 0); this.held = null;
  }

  /** Podrzucenie zdobyczy (zabawa). */
  toss() {
    const it = this.held; if (!it || it.state !== 'mouth') return false;
    const f = this.cat.forward, s = (Math.random() - 0.5) * 1.6;
    it.state = 'thrown'; it.vel.set(f.x * 2.0 + f.z * s, 3.6, f.z * 2.0 - f.x * s); it.spin = 8 + Math.random() * 8;
    this.held = null; this.events.push({ type: 'toss' });
    return true;
  }

  /** Pacnięcie leżącej zdobyczy. */
  bat(center) {
    let hit = false;
    for (const it of this.items) {
      if (it.state !== 'ground') continue;
      if (Math.hypot(it.pos.x - center.x, it.pos.z - center.z) < 0.4 && Math.abs(it.pos.y - this.cat.pos.y) < 0.5) {
        const f = this.cat.forward, s = (Math.random() - 0.5) * 2;
        it.state = 'thrown'; it.vel.set(f.x * 2.6 + f.z * s, 1.8, f.z * 2.6 - f.x * s); it.spin = 10; hit = true;
      }
    }
    return hit;
  }

  /** Interakcja: weź leżącą zdobycz albo zacznij jeść niesioną. */
  interact() {
    const c = this.cat;
    if (c.busy || !c.grounded) return false;
    if (this.carrying) { this.held.state = 'eating'; this.held.t = 0; c.startBusy('eat', this.held.kind === 'butterfly' ? 0.8 : this.held.kind === 'pigeon' ? 4.6 : 3.4); this.puffT = 0.5; return true; }
    const it = !this.held && this.nearby();
    if (it) { it.state = 'mouth'; this.held = it; c.startBusy('kill', 0.35); this.events.push({ type: 'take' }); return true; }
    return false;
  }

  /** Krok symulacji. */
  update(dt) {
    const c = this.cat, f = c.forward;
    // zdarzenia kota
    for (const ev of c.events) {
      if (ev._hunt) continue; ev._hunt = true;
      if (ev.type === 'land' && this.pendingShake && this.carrying) { this.pendingShake = false; c.startBusy('kill', 0.8); this.shakeOnly = true; }
      if (ev.type === 'land' && this.pendingPin) { this.pendingPin = false; if (this.held && this.held.state === 'pinned') c.startBusy('kill', 1.15); }
      if (ev.type === 'paw') this.bat(ev.center);
      if (ev.type === 'busyEnd') {
        if (ev.what === 'eat' && this.held) {
          if (ev.done) { this.remove(this.held); this.held = null; this.eaten++; this.events.push({ type: 'eaten' }); }
          else { this.held.state = 'ground'; this.held = null; } // przerwane: resztki zostają
        }
        if (ev.what === 'kill') { this.shakeOnly = false; if (this.held && this.held.state === 'pinned') this.held.state = 'mouth'; }
      }
    }
    const it = this.held;
    if (it && c.busy === 'kill') {
      const u = c.busyU;
      // najpierw przyciśnięcie łapami i ugryzienie w kark, potem potrząsanie w pysku
      if (it.state === 'pinned' && u > 0.3) { it.state = 'mouth'; this.puff(it, 8); this.events.push({ type: 'bite' }); }
      if (it.state === 'pinned') { _v.set(c.pos.x + f.x * 0.2, c.pos.y + 0.02, c.pos.z + f.z * 0.2); it.pos.lerp(_v, Math.min(1, dt * 18)); }
      else { this.puffT -= dt; if (this.puffT <= 0 && it.kind !== 'butterfly') { this.puffT = 0.22; this.puff(it, 3); this.events.push({ type: 'shake' }); } }
    }
    if (it && it.state === 'eating') {
      _v.set(c.pos.x + f.x * 0.2, c.pos.y + 0.02, c.pos.z + f.z * 0.2); it.pos.lerp(_v, Math.min(1, dt * 14));
      it.t += dt; it.scale = Math.max(0.25, 1 - c.busyU * 0.8);
      this.puffT -= dt;
      if (this.puffT <= 0) { this.puffT = 0.5; this.puff(it, it.kind === 'mouse' ? 2 : 5); this.events.push({ type: 'tear' }); }
    }
    // rzucone ciała: prosta balistyka do ziemi
    for (let i = this.items.length - 1; i >= 0; i--) {
      const o = this.items[i];
      if (o.state === 'thrown') {
        o.vel.y -= 16 * dt; o.pos.addScaledVector(o.vel, dt); o.roll += o.spin * dt;
        const gy = groundY(this.world, o.pos.x, o.pos.y + 0.3, o.pos.z, 0.4, c.collider);
        if (gy !== null && o.pos.y <= gy + 0.02 && o.vel.y <= 0) {
          o.pos.y = gy + 0.02;
          if (Math.abs(o.vel.y) > 1.5) { o.vel.y *= -0.3; o.vel.x *= 0.5; o.vel.z *= 0.5; o.spin *= 0.5; } else { o.state = 'ground'; o.t = 0; o.vel.set(0, 0, 0); }
        }
        if (o.pos.y < -5) { this.remove(o); }
      } else if (o.state === 'ground') { o.t += dt; if (o.t > 120) this.remove(o); }
    }
  }

  puff(it, n) { this.prey.puff(it.pos, it.color, n); }
  remove(it) { this.scene.remove(it.mesh); const i = this.items.indexOf(it); if (i >= 0) this.items.splice(i, 1); }

  /** Rysowanie: ciało w pysku wisi bezwładnie i kołysze się. */
  render(dt, time) {
    for (const o of this.items) {
      const m = o.mesh;
      if (o.state === 'mouth') {
        o.pos.copy(this.rig.mouthPos); o.pos.y -= 0.035;
        m.position.copy(o.pos);
        m.quaternion.copy(this.rig.head.quaternion);
        m.rotateY(Math.PI / 2); m.rotateZ(0.5 + Math.sin(time * 9) * 0.12 * Math.min(1, this.cat.speedH)); // w poprzek pyska, zwisa
      } else if (o.state === 'thrown') { m.position.copy(o.pos); m.rotation.set(o.roll, o.roll * 0.7, 1.2); }
      else { m.position.copy(o.pos); m.rotation.set(0, m.rotation.y, Math.PI / 2 - 0.15); } // leży na boku
      m.scale.setScalar(o.scale);
    }
  }
}
