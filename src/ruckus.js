// Zamieszanie i hycel: im więcej psot, tym głośniej na podwórku. Gdy miarka się przebierze, ktoś dzwoni po hycla.
import * as THREE from 'three';
import { RAPIER, QF } from './physics.js';
import { Human, part, M } from './npc.js';

const pick = (a) => a[(Math.random() * a.length) | 0];

export class Ruckus {
  /** g: { scene, world, cat, npcs, cats, prey, flags, api: { say, toast } } */
  constructor(g) {
    Object.assign(this, g); this.level = 0; this.events = []; this.stats = { calls: 0, escapes: 0, netEscapes: 0, taken: 0 };
    const h = this.h = new Human(g.world, g.scene, 60, 60, 'Hycel', { shirt: 0x7d8a6a, pants: 0x4a4f45, hair: 0x5a5a5a });
    // siatka na kiju zamiast miotły
    h.broom.clear(); h.broom.visible = true;
    part(new THREE.CylinderGeometry(0.014, 0.014, 1.5, 6), M(0x8a8f95), h.broom, 1, 1, 1, 0, -0.26, 0.42).rotation.x = Math.PI / 2 - 0.5;
    const ring = part(new THREE.TorusGeometry(0.24, 0.014, 6, 18), M(0x8a8f95), h.broom, 1, 1, 1, 0, -0.62, 1.22); ring.rotation.x = Math.PI / 2;
    const sack = new THREE.Mesh(new THREE.ConeGeometry(0.24, 0.42, 10, 3, true), new THREE.MeshBasicMaterial({ color: 0xe8e2d0, wireframe: true, transparent: true, opacity: 0.7 }));
    sack.position.set(0, -0.84, 1.22); sack.rotation.x = Math.PI; h.broom.add(sack);
    // kopuła siatki nad złapanym kotem
    this.dome = new THREE.Mesh(new THREE.SphereGeometry(0.34, 10, 6, 0, Math.PI * 2, 0, Math.PI / 2), new THREE.MeshBasicMaterial({ color: 0xe8e2d0, wireframe: true, transparent: true, opacity: 0.8 }));
    this.dome.visible = false; g.scene.add(this.dome);
    h.mesh.visible = false; h.state = 'off'; this.net = null; this.last = new THREE.Vector3(); this.unseen = 0; this.total = 0;
    this.exits = [new THREE.Vector3(-10.5, 0, 9), new THREE.Vector3(7, 0, 10), new THREE.Vector3(-10, 0, -2.6), new THREE.Vector3(-18, 0, 0), new THREE.Vector3(20, 0, 14), new THREE.Vector3(20, 0, -20), new THREE.Vector3(-20, 0, 18), new THREE.Vector3(37, 0, -20), new THREE.Vector3(63, 0, 2), new THREE.Vector3(98, 0, 12.4), new THREE.Vector3(96, 0, -20)]; // hycel przyjeżdża też do miasta
    this.prev = null; this._t = new THREE.Vector3();
  }
  get active() { return this.h.state !== 'off' && this.h.state !== 'called'; }
  add(v) { if (this.h.state === 'off') this.level = Math.min(1, this.level + v); }
  mash() { if (this.net) { this.net.m += 0.08; this.events.push({ type: 'mash' }); } }
  status() { return this.net ? `W siatce! Klep łapą!  ${'■'.repeat(Math.round(Math.max(0, this.net.m) * 8)).padEnd(8, '□')}` : ''; }

  /** Czy hycel widzi kota: blisko, w linii wzroku. */
  sees() {
    const h = this.h, c = this.cat, d = h.dist(c.pos); if (d > 15) return false;
    const dx = c.pos.x - h.pos.x, dy = c.pos.y + 0.15 - 1.5, dz = c.pos.z - h.pos.z, len = Math.hypot(dx, dy, dz) || 1;
    return !this.world.castRay(new RAPIER.Ray({ x: h.pos.x, y: 1.5, z: h.pos.z }, { x: dx / len, y: dy / len, z: dz / len }), len - 0.25, true, QF.NO_DYNAMIC | QF.NO_KINEMATIC | QF.NO_SENSORS);
  }

  /** Zbieranie zamieszania z tego, co kot właśnie nabroił. */
  collect(dt) {
    const n = this.npcs, k = this.cats, c = this.cat;
    const now = { stolen: n.stats.stolen, shooed: n.stats.shooed, slaps: n.stats.dogSlaps, knocks: this.flags.knocks, fight: !!k.fight, clinch: !!k.clinch, caught: this.prey.caught, hisses: c.stats.hisses || 0 };
    const p = this.prev; this.prev = now; if (!p) return;
    const nearHuman = n.humans.some((x) => x !== this.h && x.dist(c.pos) < 7);
    if (now.stolen > p.stolen) this.add(0.4);
    if (now.shooed > p.shooed) this.add(0.22);
    if (now.slaps > p.slaps) this.add(0.12);
    if (now.knocks > p.knocks) this.add(0.04 * (now.knocks - p.knocks));
    if (now.fight && !p.fight) this.add(0.2);
    if (now.clinch && !p.clinch) this.add(0.15);
    if (now.caught > p.caught && nearHuman) this.add(0.08);
    if (now.hisses > p.hisses && nearHuman) this.add(0.07);
    if (n.dog.state === 'chase' || n.dog.state === 'standoff') this.add(0.035 * dt);
    if (n.onTableT > 0) this.add(0.06 * dt);
    if (this.h.state === 'off' && this.level < 1) this.level = Math.max(0, this.level - 0.009 * dt);
    if (this.level > 0.55 && !this.warned) { this.warned = true; this.api.toast('Robi się głośno. Jak przesadzisz, ktoś zadzwoni po hycla'); }
  }

  leave(text, escaped) {
    const h = this.h; h.state = 'leave'; h.t = 25; this.net = null; this.dome.visible = false;
    let best = this.exits[0]; for (const e of this.exits) if (e.distanceTo(this.cat.pos) > best.distanceTo(this.cat.pos)) best = e; this.exit = best;
    if (text) this.api.say(h, text, 2.6);
    if (escaped) { this.stats.escapes++; this.api.toast('Hycel odjeżdża z pustą siatką'); this.events.push({ type: 'escaped' }); }
    this.level = 0.3;
  }

  update(dt) {
    const h = this.h, c = this.cat, d = h.dist(c.pos); h.t -= dt; h.sayCd -= dt;
    this.collect(dt);
    const say = (t, sec = 2.2, cd = 3) => { if (h.sayCd <= 0) { this.api.say(h, t, sec); h.sayCd = cd; } };
    switch (h.state) {
      case 'off':
        if (this.level >= 1) {
          h.state = 'called'; h.t = 7; this.stats.calls++; const z = this.npcs.zenek;
          this.api.say(z, 'Halo, hycel? Jest tu taki jeden rudy…', 3.2); this.api.toast('Za dużo zamieszania. Ktoś zadzwonił po hycla!'); this.events.push({ type: 'called' });
        }
        break;
      case 'called':
        if (h.t <= 0) {
          let best = null; for (const e of this.exits) { const q = e.distanceTo(c.pos); if (q > 16 && (!best || q < best.distanceTo(c.pos))) best = e; } best = best || this.exits[0]; // najbliższe wejście, ale nie pod nosem
          h.pos.copy(best); h.mesh.visible = true; h.state = 'search'; h.t = 14 + best.distanceTo(c.pos) / 2.4; this.last.copy(c.pos); this.unseen = 0; this.total = 0; this.nets = 0; h.sayCd = 0;
          this.api.toast('Przyjechał hycel. Zwiewaj, schowaj się albo właź wysoko'); this.events.push({ type: 'arrived' });
        }
        break;
      case 'search': // idzie tam, gdzie ostatnio widział kota, i się rozgląda
        h.lookAt = null;
        if (this.nav.go(h, this.last, dt, 2.6, 0.6) < 0.8) { h.halt(dt); h.yaw += dt * 1.6; }
        if (this.sees()) { h.state = 'chase'; say(pick(['O, jest rudzielec!', 'Tu jesteś!', 'Kici, kici… chodź no tu']), 2, 4); }
        else if (h.t <= 0) this.leave(pick(['Uciekł, cholernik', 'Nie ma go. Szkoda mojego czasu']), true);
        break;
      case 'chase': {
        this.total += dt; h.lookAt = c.pos;
        const seen = this.sees(); if (seen) { this.last.copy(c.pos); this.unseen = 0; } else this.unseen += dt;
        const high = c.pos.y > 1.5 && c.grounded || c.mode === 'climb';
        if (this.unseen > 2.5) { h.state = 'search'; h.t = 9; say(pick(['Gdzie on polazł?', 'No gdzie jesteś…']), 2, 4); }
        else if (high && d < 3.5) { h.state = 'wait'; h.t = 11; }
        else if (d > 1.45 || c.pos.y > 1.2) this.nav.go(h, seen ? c.pos : this.last, dt, 4.0, 1.2);
        else { h.state = 'swing'; h.t = 0.45; say('Mam cię!', 1, 0.5); }
        if (this.total > 50) this.leave('Dość tego, wracam do bazy', true);
        break;
      }
      case 'swing': // zamach siatką: jest chwila na unik
        h.halt(dt); h.face(c.pos, dt, 10); h.lookAt = c.pos;
        if (h.t <= 0) {
          h.swing = 1; this.events.push({ type: 'swish' });
          if (d < 1.7 && c.pos.y < 1.3 && c.busy !== 'clinch') {
            this.net = { m: 0.35, t: 0, x: c.pos.x, y: c.pos.y, z: c.pos.z }; h.state = 'netted'; this.nets++;
            if (this.cats.clinch) this.cats.clinch = null; this.cats.fight = null;
            c.startBusy('net', 9); c.vel.set(0, 0, 0); this.events.push({ type: 'netted' });
          } else { h.state = 'recover'; h.t = 0.9; }
        }
        break;
      case 'recover': h.halt(dt); if (h.t <= 0) h.state = this.nets >= 2 ? 'giveup' : 'chase'; break;
      case 'giveup': this.leave('A niech to… Za szybki jesteś', true); break;
      case 'netted': {
        const k = this.net; k.t += dt; k.m -= 0.14 * dt; h.halt(dt); h.face(c.pos, dt, 6); h.lookAt = c.pos;
        c.pos.set(k.x, k.y, k.z); c.vel.set(0, 0, 0); c.grounded = true; c.mode = 'ground'; c.busyT = 2; c.body.setNextKinematicTranslation({ x: k.x, y: k.y + 0.2, z: k.z });
        this.dome.visible = true; this.dome.position.set(k.x, k.y, k.z); this.dome.rotation.y += dt * 0.6;
        if (k.m >= 1) { // wyrwał się
          this.net = null; this.dome.visible = false; c.busyT = 0; this.stats.netEscapes++; this.npcs.shove(h.pos, 5.2, 3.6);
          this.api.say(h, pick(['Au! Drapie, bestia!', 'A niech to!']), 1.8); h.state = 'recover'; h.t = 1.8; this.events.push({ type: 'free' });
        } else if (k.m <= 0 || k.t > 6) { // zabrany
          this.net = null; this.dome.visible = false; c.busyT = 0; this.stats.taken++; h.state = 'off'; h.mesh.visible = false; h.pos.set(60, 0, 60); this.level = 0;
          this.events.push({ type: 'taken' });
        }
        break;
      }
      case 'wait': // kot siedzi wysoko: hycel stoi pod spodem i namawia
        h.halt(dt); h.face(c.pos, dt, 5); h.lookAt = c.pos;
        say(pick(['Złaź, kiciu, nic ci nie zrobię', 'No chodź, mam kiełbaskę', 'Nie będę tu stał do wieczora']), 2.4, 4);
        if (!(c.pos.y > 1.5 || c.mode === 'climb')) h.state = 'chase';
        else if (h.t <= 0) this.leave('Dobra, siedź tam sobie', true);
        break;
      case 'leave':
        h.lookAt = null;
        if (this.nav.go(h, this.exit, dt, 1.8, 0.5) < 0.8 || h.t <= 0) { h.state = 'off'; h.mesh.visible = false; h.pos.set(60, 0, 60); }
        break;
    }
    h.sync();
  }
  render(dt) { if (this.h.mesh.visible) this.h.render(dt); }
}
