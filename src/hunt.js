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
    this.eaten = 0; this.struggle = null; this.escapes = 0; this.remains = [];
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
    const it = { mesh, kind: p.kind, name: p.name, color, state: 'pinned', pos: p.pos.clone(), vel: new THREE.Vector3(), t: 0, scale: 1, spin: 0, roll: 0, src: p };
    this.struggle = null;
    this.items.push(it); this.held = it;
    if (p.kind === 'butterfly') { it.state = 'mouth'; this.cat.startBusy('kill', 0.45); } // motyla kot po prostu chwyta
    else if (inFlight) { it.state = 'mouth'; this.pendingShake = true; }        // złapany w powietrzu: od razu w pysku
    else if (!this.cat.grounded) this.pendingPin = true;                        // kot spada na ofiarę: przyciśnie ją po wylądowaniu
    else this.beginKill();
  }

  /** Chwyt na ziemi. Czasem ofiara walczy: trzeba ją docisnąć łapą, zanim się wyrwie. */
  beginKill() {
    const it = this.held; if (!it) return;
    const chance = it.kind === 'pigeon' ? 0.7 : it.kind === 'mouse' ? 0.45 : 0.4;
    if (Math.random() < chance || this.forceStruggle) {
      this.struggle = { esc: 0.3, hits: 0, need: it.kind === 'pigeon' ? 3 : 2, rate: it.kind === 'pigeon' ? 0.42 : 0.34 };
      this.cat.startBusy('kill', 30); this.events.push({ type: 'struggle' });
    } else this.cat.startBusy('kill', 1.15);
  }

  /** Docisk łapą w czasie szarpaniny. */
  slam() {
    const st = this.struggle; if (!st || !this.held) return false;
    st.esc = Math.max(0, st.esc - 0.34); st.hits++; this.puff(this.held, 3); this.events.push({ type: 'slam' });
    if (st.hits >= st.need) { this.struggle = null; this.held.state = 'mouth'; this.puff(this.held, 8); this.cat.startBusy('kill', 0.85); this.events.push({ type: 'bite' }); }
    return true;
  }

  /** Jedzenie leżące u ludzi (np. kiełbasa na talerzu). */
  addFood(pos, o = {}) {
    const color = o.color || 0xb5553c;
    const geo = o.fish ? new THREE.SphereGeometry(1, 10, 8).scale(0.03, 0.018, 0.085) : new THREE.CapsuleGeometry(0.018, 0.09, 3, 8);
    const mesh = new THREE.Mesh(geo, new THREE.MeshStandardMaterial({ color, roughness: o.fish ? 0.35 : 0.6, metalness: o.fish ? 0.3 : 0 }));
    mesh.castShadow = true; this.scene.add(mesh);
    const it = { mesh, kind: 'food', name: o.name || 'Kiełbasa', color, state: 'ground', pos: pos.clone(), vel: new THREE.Vector3(), t: -1e6, scale: 1, spin: 0, roll: 0 };
    this.items.push(it); return it;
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

  /** Zabawa łapą: lekkie trącenie, mocniejsze pacnięcie, czasem podbicie w górę. */
  bat(center) {
    let hit = false;
    for (const it of this.items) {
      if (it.state !== 'ground') continue;
      if (Math.hypot(it.pos.x - center.x, it.pos.z - center.z) < 0.5 && Math.abs(it.pos.y - this.cat.pos.y) < 0.5) {
        const f = this.cat.forward, s = (Math.random() - 0.5) * 2; this.batN = (this.batN || 0) + 1;
        const soft = this.cat.stalk, kind = soft ? 0 : this.batN % 3;
        if (kind === 0) it.vel.set(f.x * 1.2 + f.z * s * 0.4, 0.9, f.z * 1.2 - f.x * s * 0.4);        // trącenie
        else if (kind === 1) it.vel.set(f.x * 2.8 + f.z * s, 1.6, f.z * 2.8 - f.x * s);               // pacnięcie
        else it.vel.set(f.x * 0.9 + f.z * s * 0.5, 4.2, f.z * 0.9 - f.x * s * 0.5);                   // podbicie w górę (da się złapać w skoku)
        it.state = 'thrown'; it.spin = 6 + kind * 5; it.t = Math.min(it.t, 0); hit = true;
        if (it.kind !== 'food') this.puff(it, 1);
      }
    }
    return hit;
  }

  /** Interakcja: weź leżącą zdobycz albo zacznij jeść niesioną. */
  interact() {
    const c = this.cat;
    if (c.busy || !c.grounded) return false;
    if (this.carrying) { this.held.state = 'eating'; this.held.t = 0; c.startBusy('eat', this.held.kind === 'butterfly' ? 0.8 : this.held.kind === 'food' ? 2.4 : this.held.kind === 'pigeon' ? 4.6 : 3.4); this.puffT = 0.5; return true; }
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
      if (ev.type === 'land' && this.pendingPin) { this.pendingPin = false; if (this.held && this.held.state === 'pinned') this.beginKill(); }
      if (ev.type === 'paw') this.bat(ev.center);
      if (ev.type === 'busyEnd') {
        if (ev.what === 'eat' && this.held) {
          if (ev.done) { this.leftovers(this.held); this.remove(this.held); this.held = null; this.eaten++; this.events.push({ type: 'eaten' }); }
          else { this.held.state = 'ground'; this.held = null; } // przerwane: resztki zostają
        }
        if (ev.what === 'kill') { this.shakeOnly = false; if (this.held && this.held.state === 'pinned') this.held.state = 'mouth'; }
      }
    }
    const it = this.held;
    if (it && c.busy === 'kill') {
      const u = c.busyU;
      // najpierw przyciśnięcie łapami i ugryzienie w kark, potem potrząsanie w pysku
      const st = this.struggle;
      if (st) { // ofiara się wyrywa
        st.esc += st.rate * dt; it.roll += dt * 30;
        if (st.esc >= 1) { // uciekła
          this.struggle = null; this.held = null; this.remove(it); c.busy = null; this.escapes++;
          this.prey.release(it.src, it.pos, c); this.events.push({ type: 'escaped', kind: it.kind });
          return;
        }
      } else if (it.state === 'pinned' && u > 0.3) { it.state = 'mouth'; this.puff(it, 8); this.events.push({ type: 'bite' }); }
      if (it.state === 'pinned') { _v.set(c.pos.x + f.x * 0.2, c.pos.y + 0.02, c.pos.z + f.z * 0.2); it.pos.lerp(_v, Math.min(1, dt * 18)); }
      else if (it.state === 'mouth') { this.puffT -= dt; if (this.puffT <= 0 && it.kind !== 'butterfly' && it.kind !== 'food') { this.puffT = 0.22; this.puff(it, 3); this.events.push({ type: 'shake' }); } }
    }
    if (it && it.state === 'eating') {
      _v.set(c.pos.x + f.x * 0.2, c.pos.y + 0.02, c.pos.z + f.z * 0.2); it.pos.lerp(_v, Math.min(1, dt * 14));
      it.t += dt; it.scale = Math.max(0.25, 1 - c.busyU * 0.8);
      this.puffT -= dt;
      if (this.puffT <= 0) { this.puffT = 0.5; if (it.kind !== 'food') this.puff(it, it.kind === 'mouse' ? 2 : 5); this.events.push({ type: 'tear' }); }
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
    for (let i = this.remains.length - 1; i >= 0; i--) { const r = this.remains[i]; r.t -= dt; if (r.t <= 0) { this.scene.remove(r.g); this.remains.splice(i, 1); } }
  }

  /** Resztki po jedzeniu: pióra albo kępki sierści, znikają po paru minutach. */
  leftovers(it) {
    if (it.kind === 'food' || it.kind === 'butterfly') return;
    const g = new THREE.Group(), mat = new THREE.MeshStandardMaterial({ color: it.color, roughness: 1, side: THREE.DoubleSide });
    const n = it.kind === 'mouse' ? 4 : 9;
    for (let i = 0; i < n; i++) { const f = new THREE.Mesh(new THREE.PlaneGeometry(0.05, 0.018), mat); f.position.set((Math.random() - 0.5) * 0.3, 0.004 + i * 0.0006, (Math.random() - 0.5) * 0.3); f.rotation.set(-Math.PI / 2, 0, Math.random() * 6.28); g.add(f); }
    if (it.kind === 'mouse') { const t = new THREE.Mesh(new THREE.CylinderGeometry(0.002, 0.003, 0.07, 5), new THREE.MeshStandardMaterial({ color: 0xe7a6a6 })); t.rotation.z = Math.PI / 2; t.position.y = 0.004; g.add(t); }
    g.position.copy(it.pos); g.position.y = this.cat.pos.y; this.scene.add(g); this.remains.push({ g, t: 150 });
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
      else if (o.kind === 'food') { m.position.copy(o.pos); m.rotation.set(0, 0.6, Math.PI / 2); }
      else { m.position.copy(o.pos); m.rotation.set(0, m.rotation.y, Math.PI / 2 - 0.15 + (this.struggle && o === this.held ? Math.sin(time * 38) * 0.5 : 0)); } // leży na boku
      m.scale.setScalar(o.scale);
    }
  }
}
