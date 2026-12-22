// Mieszkańcy placu: kociara (głaszcze i karmi), zrzęda przy stoliku (goni z miotłą),
// przechodzień oraz pies na łańcuchu. Proste maszyny stanów + omijanie przeszkód promieniem.
import * as THREE from 'three';
import { Loft, dogTexture } from './loft.js';
import { RAPIER, G_WORLD, cg, QF } from './physics.js';

const rnd = (a, b) => a + Math.random() * (b - a);
const pick = (a) => a[(Math.random() * a.length) | 0];
const pickS = pick;
function angDiff(a, b) { let d = (b - a) % (Math.PI * 2); if (d > Math.PI) d -= Math.PI * 2; if (d < -Math.PI) d += Math.PI * 2; return d; }
export const M = (c) => new THREE.MeshStandardMaterial({ color: c, roughness: 0.85 });
const sph = new THREE.SphereGeometry(1, 14, 10), box = new THREE.BoxGeometry(1, 1, 1);
const _v = new THREE.Vector3();

export function part(geo, mat, parent, sx, sy, sz, x = 0, y = 0, z = 0) {
  const m = new THREE.Mesh(geo, mat); m.scale.set(sx, sy, sz); m.position.set(x, y, z); m.castShadow = true; parent.add(m); return m;
}

function humanMesh(c) {
  const g = new THREE.Group(), skin = M(c.skin || 0xe8b58f), shirt = M(c.shirt), pants = M(c.pants), hair = M(c.hair);
  const torso = new THREE.Group(); torso.position.y = 0.95; g.add(torso);
  part(new THREE.CapsuleGeometry(0.19, 0.42, 4, 12), shirt, torso, 1, 1, 0.8, 0, 0.28, 0);
  const head = new THREE.Group(); head.position.y = 0.74; torso.add(head);
  part(sph, skin, head, 0.12, 0.135, 0.125); part(sph, hair, head, 0.125, 0.1, 0.13, 0, 0.055, -0.015);
  part(sph, skin, head, 0.02, 0.02, 0.03, 0, -0.01, 0.12);
  for (const sx of [-1, 1]) { part(sph, M(0x2a2018), head, 0.014, 0.017, 0.01, sx * 0.045, 0.025, 0.108).castShadow = false; part(sph, skin, head, 0.018, 0.03, 0.02, sx * 0.118, 0.0, 0).castShadow = false; }
  part(new THREE.CylinderGeometry(0.05, 0.06, 0.1, 8), skin, torso, 1, 1, 1, 0, 0.64, 0).castShadow = false; // szyja
  const limb = (mat, len, r, x, y, parent) => { const p = new THREE.Group(); p.position.set(x, y, 0); parent.add(p); part(new THREE.CapsuleGeometry(r, len, 3, 8), mat, p, 1, 1, 1, 0, -len / 2 - r * 0.5, 0); return p; };
  const arms = [limb(shirt, 0.5, 0.055, -0.25, 0.52, torso), limb(shirt, 0.5, 0.055, 0.25, 0.52, torso)];
  const legs = [limb(pants, 0.72, 0.075, -0.1, 0.95, g), limb(pants, 0.72, 0.075, 0.1, 0.95, g)];
  for (const a of arms) part(sph, skin, a, 0.05, 0.06, 0.05, 0, -0.6, 0).castShadow = false; // dłonie
  for (const l of legs) part(sph, M(c.shoes || 0x3a2a20), l, 0.075, 0.05, 0.13, 0, -0.84, 0.04); // buty
  // miotła (widoczna tylko w pogoni)
  const broom = new THREE.Group(); broom.position.set(0, -0.55, 0.05); arms[1].add(broom); broom.visible = false;
  part(new THREE.CylinderGeometry(0.015, 0.015, 1.3, 6), M(0xb08a5a), broom, 1, 1, 1, 0, -0.2, 0.3).rotation.x = Math.PI / 2 - 0.5;
  part(box, M(0xd9b24a), broom, 0.3, 0.16, 0.06, 0, -0.52, 0.86);
  return { g, torso, head, arms, legs, broom };
}

function dogMesh() {
  const g = new THREE.Group(), fur = M(0x7a5230), dark = M(0x4a301c), light = M(0xc9a070), black = M(0x15110e);
  const body = new THREE.Group(); body.position.y = 0.42; g.add(body);
  // tułów: gładka skóra z głęboką klatką i wciętym brzuchem, zbudowana raz (pies nie zgina grzbietu)
  const skin = new Loft(22, 14, new THREE.MeshStandardMaterial({ map: dogTexture(0x7a5230, 0x4a301c, 0xc9a070), roughness: 0.9 }));
  const P = [[0, 0.03, -0.44, 0.02, 0.02], [0, 0.03, -0.38, 0.12, 0.13], [0, 0.01, -0.24, 0.16, 0.165], [0, 0.025, 0, 0.15, 0.145], [0, -0.01, 0.22, 0.17, 0.195], [0, 0.07, 0.34, 0.125, 0.14], [0, 0.17, 0.42, 0.1, 0.105]];
  skin.fromControls(P.map(([x, y, z]) => new THREE.Vector3(x, y, z)), P.map((q) => q[3]), P.map((q) => q[4])); skin.build(new THREE.Vector3(0, 1, 0)); skin.mesh.geometry.computeBoundingSphere(); skin.mesh.frustumCulled = true; body.add(skin.mesh);
  const head = new THREE.Group(); head.position.set(0, 0.2, 0.42); body.add(head);
  part(sph, fur, head, 0.15, 0.14, 0.16); part(sph, light, head, 0.075, 0.062, 0.12, 0, -0.045, 0.16); part(sph, light, head, 0.06, 0.035, 0.09, 0, -0.085, 0.13); part(sph, black, head, 0.036, 0.03, 0.03, 0, -0.02, 0.275);
  for (const sx of [-1, 1]) { // oklapnięte uszy, oczy, brwi
    const ear = part(sph, dark, head, 0.04, 0.095, 0.06, sx * 0.135, 0.01, -0.03); ear.rotation.z = sx * 0.35;
    part(sph, black, head, 0.024, 0.026, 0.016, sx * 0.07, 0.045, 0.13).castShadow = false; part(sph, light, head, 0.03, 0.014, 0.02, sx * 0.07, 0.082, 0.125).castShadow = false;
  }
  const tail = new THREE.Group(); tail.position.set(0, 0.12, -0.4); body.add(tail);
  const tm = part(new THREE.CylinderGeometry(0.014, 0.034, 0.3, 8), fur, tail, 1, 1, 1, 0, 0.14, -0.05); tm.rotation.x = -0.5; part(sph, light, tail, 0.02, 0.03, 0.02, 0, 0.275, -0.125).castShadow = false;
  const legs = [];
  for (const [x, z] of [[-0.12, 0.26], [0.12, 0.26], [-0.12, -0.26], [0.12, -0.26]]) {
    const p = new THREE.Group(); p.position.set(x, 0.38, z); g.add(p);
    part(new THREE.CylinderGeometry(z > 0 ? 0.056 : 0.07, 0.038, 0.34, 8), fur, p, 1, 1, 1, 0, -0.17, 0); part(sph, light, p, 0.05, 0.034, 0.066, 0, -0.35, 0.018); legs.push(p);
  }
  const collar = part(new THREE.TorusGeometry(0.118, 0.02, 6, 16), M(0xc0392b), body, 1, 1, 1, 0, 0.115, 0.36); collar.rotation.x = 0.75; // obroża z blaszką
  part(sph, M(0xd9b24a), body, 0.022, 0.026, 0.012, 0, 0.0, 0.43).castShadow = false;
  return { g, body, head, tail, legs };
}

class Agent {
  constructor(world, scene, x, z, r, h) {
    this.world = world; this.pos = new THREE.Vector3(x, 0, z); this.yaw = 0; this.speed = 0; this.phase = 0;
    this.r = r; this.h = h; this.avoid = 0; this.avoidT = 0; this.state = 'idle'; this.t = 0;
    this.body = world.createRigidBody(RAPIER.RigidBodyDesc.kinematicPositionBased().setTranslation(x, h / 2, z));
    this.collider = world.createCollider(RAPIER.ColliderDesc.capsule(Math.max(0.01, h / 2 - r), r).setCollisionGroups(cg(G_WORLD, 0xffff)), this.body);
  }
  dist(p) { return Math.hypot(p.x - this.pos.x, p.z - this.pos.z); }
  face(p, dt, rate = 8) { this.yaw += angDiff(this.yaw, Math.atan2(p.x - this.pos.x, p.z - this.pos.z)) * Math.min(1, dt * rate); }
  clear(dir, len) {
    const hit = this.world.castRay(new RAPIER.Ray({ x: this.pos.x, y: 0.45, z: this.pos.z }, { x: Math.sin(dir), y: 0, z: Math.cos(dir) }), len, true, QF.NO_DYNAMIC | QF.NO_KINEMATIC | QF.NO_SENSORS);
    return !hit;
  }
  /** Idź w stronę punktu, omijając stałe przeszkody. Zwraca odległość do celu. */
  goto(p, dt, maxSpeed, stopAt = 0.15) {
    const d = this.dist(p);
    let want = d > stopAt ? maxSpeed : 0;
    let dir = Math.atan2(p.x - this.pos.x, p.z - this.pos.z);
    if (want > 0) {
      this.avoidT -= dt;
      if (this.avoidT <= 0) {
        this.avoid = 0;
        const look = Math.min(d, 0.9 + this.r);
        if (!this.clear(dir, look)) {
          const order = Math.random() < 0.5 ? [1, -1] : [-1, 1];
          for (const a of [0.7, 1.25, 1.9]) { let found = false; for (const s of order) if (this.clear(dir + s * a, look)) { this.avoid = s * a; found = true; break; } if (found) break; }
          this.avoidT = 0.45;
        }
      }
      dir += this.avoid;
      this.yaw += angDiff(this.yaw, dir) * Math.min(1, dt * 9);
    }
    this.speed += (want - this.speed) * Math.min(1, dt * 8);
    this.pos.x += Math.sin(this.yaw) * this.speed * dt; this.pos.z += Math.cos(this.yaw) * this.speed * dt;
    this.phase += this.speed * dt;
    return d;
  }
  halt(dt) { this.speed += (0 - this.speed) * Math.min(1, dt * 10); }
  sync() { this.body.setNextKinematicTranslation({ x: this.pos.x, y: this.h / 2 + 0.02, z: this.pos.z }); }
}

export class Human extends Agent {
  constructor(world, scene, x, z, name, colors) {
    super(world, scene, x, z, 0.22, 1.7);
    this.name = name; const m = humanMesh(colors); Object.assign(this, { mesh: m.g, torso: m.torso, head: m.head, arms: m.arms, legs: m.legs, broom: m.broom });
    scene.add(this.mesh); this.home = new THREE.Vector3(x, 0, z); this.homeYaw = 0;
    this.crouch = 0; this.crouchT = 0; this.sitT = 0; this.sit = 0; this.swing = 0; this.lookAt = null; this.sayCd = 0;
  }
  render(dt) {
    this.crouch += (this.crouchT - this.crouch) * Math.min(1, dt * 6); this.sit += (this.sitT - this.sit) * Math.min(1, dt * 6);
    this.phaseT = (this.phaseT || 0) + dt; if (this.crouchT === 0) this.reach = null; this.bubbleY = 1.85 - 0.62 * this.crouch - 0.4 * this.sit;
    this.swing = Math.max(0, this.swing - dt * 2.5);
    const g = this.mesh; g.position.copy(this.pos); g.rotation.y = this.yaw;
    const sw = Math.sin(this.phase * 4.2) * Math.min(1, this.speed / 1.2) * 0.6;
    const low = 0.42 * this.crouch + 0.4 * this.sit;
    this.torso.position.y = 0.95 - low; this.torso.rotation.x = 0.62 * this.crouch + Math.min(0.25, this.speed * 0.04);
    for (let i = 0; i < 2; i++) {
      const s = i ? -1 : 1;
      this.legs[i].position.y = 0.95 - low; this.legs[i].rotation.x = s * sw - 1.45 * this.sit - 1.2 * this.crouch * (i ? 0.2 : 1);
      this.legs[i].scale.y = 1 - 0.45 * this.crouch;
      let ax = -s * sw * 0.8 - (i === 1 ? Math.sin(this.swing * Math.PI) * 2.2 + (this.broom.visible ? 0.9 : 0) : 0.25 * this.crouch);
      if (i === 1 && this.reach && this.crouch > 0.2) { // dłoń na grzbiecie kota, głaskanie tam i z powrotem
        const lean = this.torso.rotation.x, sy = this.torso.position.y + 0.52 * Math.cos(lean), sz = 0.52 * Math.sin(lean);
        const hd = Math.max(0.05, Math.hypot(this.reach.x - this.pos.x, this.reach.z - this.pos.z) - sz), down = Math.max(0.05, sy - (this.reach.y + 0.27));
        ax = (-Math.atan2(hd, down) - lean + Math.sin(this.phaseT * 5) * 0.13) * this.crouch;
      }
      this.arms[i].rotation.x = ax;
    }
    if (this.lookAt) { const d = angDiff(this.yaw, Math.atan2(this.lookAt.x - this.pos.x, this.lookAt.z - this.pos.z)); this.head.rotation.y += (THREE.MathUtils.clamp(d, -1.1, 1.1) - this.head.rotation.y) * Math.min(1, dt * 6); this.head.rotation.x = 0.35; }
    else { this.head.rotation.y *= 1 - Math.min(1, dt * 4); this.head.rotation.x *= 1 - Math.min(1, dt * 4); }
  }
}

class Dog extends Agent {
  constructor(world, scene, post, radius) {
    super(world, scene, post.x - 0.8, post.z + 0.3, 0.24, 0.6);
    const m = dogMesh(); Object.assign(this, { mesh: m.g, bodyG: m.body, head: m.head, tail: m.tail, legs: m.legs }); scene.add(this.mesh);
    this.post = post; this.radius = radius; this.rest = this.pos.clone(); this.state = 'sleep'; this.lie = 1; this.bark = 0; this.name = 'Burek';
    const geo = new THREE.BufferGeometry(); geo.setAttribute('position', new THREE.Float32BufferAttribute([0, 0, 0, 0, 0, 0], 3));
    this.chain = new THREE.Line(geo, new THREE.LineBasicMaterial({ color: 0x555555 })); this.chain.frustumCulled = false; scene.add(this.chain);
  }
  /** Punkt docelowy przycięty do długości łańcucha. */
  leash(p, out) {
    out.set(p.x, 0, p.z); const dx = p.x - this.post.x, dz = p.z - this.post.z, d = Math.hypot(dx, dz), R = this.radius - 0.3;
    if (d > R) out.set(this.post.x + dx / d * R, 0, this.post.z + dz / d * R);
    return out;
  }
  render(dt, time) {
    const lieT = this.state === 'sleep' ? 1 : 0; this.lie += (lieT - this.lie) * Math.min(1, dt * 5); this.bark = Math.max(0, this.bark - dt * 4);
    const g = this.mesh; g.position.copy(this.pos); g.rotation.y = this.yaw;
    this.bodyG.position.y = 0.42 - 0.24 * this.lie + Math.abs(Math.sin(this.phase * 5)) * 0.04 * Math.min(1, this.speed / 3);
    const sw = Math.sin(this.phase * 5) * Math.min(1, this.speed / 2) * 0.9;
    this.legs.forEach((l, i) => { l.rotation.x = (i % 3 === 0 ? sw : -sw) + (i < 2 ? -1.4 : 1.4) * this.lie; l.position.y = 0.38 - 0.22 * this.lie; });
    this.head.rotation.x = -0.5 * this.bark + 0.5 * this.lie; this.head.position.y = 0.2 - 0.12 * this.lie;
    this.tail.rotation.z = this.state === 'sleep' ? 0 : Math.sin(time * (this.state === 'chase' ? 16 : 7)) * 0.6;
    const a = this.chain.geometry.attributes.position; a.setXYZ(0, this.post.x, 0.5, this.post.z); a.setXYZ(1, this.pos.x, 0.5 - 0.2 * this.lie, this.pos.z); a.needsUpdate = true;
  }
}

export class Npcs {
  /** api: { say(agent,text,sec), toast(text), sound, hunt, bowl } */
  constructor(scene, world, cat, hunt, api) {
    this.scene = scene; this.world = world; this.cat = cat; this.hunt = hunt; this.api = api; this.events = [];
    this.stats = { pets: 0, fed: 0, shooed: 0, bitten: 0, stolen: 0, dogSlaps: 0 };
    const WG = cg(G_WORLD, 0xffff);
    // kociara przy domku + miska na zewnątrz
    this.basia = new Human(world, scene, 8.7, 6.4, 'Pani Basia', { shirt: 0xc86a8a, pants: 0x4a5a78, hair: 0x9a9a9a }); this.basia.homeYaw = -Math.PI / 2;
    this.bowlPos = new THREE.Vector3(9.25, 0, 3.5);
    const bw = part(new THREE.CylinderGeometry(0.12, 0.1, 0.05, 16), M(0x3f6fb5), scene, 1, 1, 1, this.bowlPos.x, 0.025, this.bowlPos.z); bw.receiveShadow = true;
    this.bowlFood = part(new THREE.CylinderGeometry(0.095, 0.095, 0.02, 14), M(0x8a5a3a), scene, 1, 1, 1, this.bowlPos.x, 0.05, this.bowlPos.z); this.bowlFood.visible = false;
    this.bowlFull = false; this.feedCd = 0;
    // drzwi domku: zamknięte, otwiera je Pani Basia (sama albo gdy kot miauczy pod drzwiami)
    const dg = new THREE.Group(); dg.position.set(10, 0, 4.55); scene.add(dg);
    part(box, M(0x7a5230), dg, 0.06, 2.0, 0.9, 0, 1.0, 0.45); part(sph, M(0xd9b24a), dg, 0.03, 0.03, 0.03, 0.05, 1.0, 0.8);
    const db = world.createRigidBody(RAPIER.RigidBodyDesc.kinematicPositionBased().setTranslation(10, 1.0, 5));
    world.createCollider(RAPIER.ColliderDesc.cuboid(0.03, 1.0, 0.45).setCollisionGroups(WG), db);
    this.door = { g: dg, body: db, ang: 0, target: 0, t: 0, center: new THREE.Vector3(10, 0, 5) };
    this.basia.inside = false; this.basia.planT = 50; this.basia.path = null;
    this.chair = new THREE.Vector3(11.6, 0, 6.62); /* siada na brzegu łóżka, twarzą do pokoju */ this.wpOut = new THREE.Vector3(9.3, 0, 5); this.wpIn = new THREE.Vector3(10.9, 0, 5); this.wpRoom = new THREE.Vector3(11.6, 0, 5.6);
    this.lap = false;
    // miska z wodą
    this.waterPos = new THREE.Vector3(9.25, 0, 2.95);
    part(new THREE.CylinderGeometry(0.12, 0.1, 0.05, 16), M(0xb9c0c9), scene, 1, 1, 1, this.waterPos.x, 0.025, this.waterPos.z);
    part(new THREE.CylinderGeometry(0.1, 0.1, 0.02, 14), new THREE.MeshStandardMaterial({ color: 0x6fb7e9, roughness: 0.15 }), scene, 1, 1, 1, this.waterPos.x, 0.045, this.waterPos.z);
    // zrzęda przy stoliku kawiarnianym + kiełbasa na talerzu
    this.zenek = new Human(world, scene, -7.85, 3, 'Pan Zenek', { shirt: 0x5d7a4a, pants: 0x3a3a3a, hair: 0x3b2a1a }); this.zenek.homeYaw = Math.PI / 2; this.zenek.yaw = Math.PI / 2;
    this.zenek.state = 'sit'; this.zenek.sitT = 1; this.anger = 0; this.sausage = null; this.sausageCd = 0; this.onTableT = 0;
    this.table = new THREE.Vector3(-7, 0.73, 3);
    // przechodzień
    this.marek = new Human(world, scene, -10.5, 9, 'Przechodzień', { shirt: 0x4a78b5, pants: 0x6a5a48, hair: 0xd9b24a });
    this.route = [new THREE.Vector3(-10.5, 0, 9), new THREE.Vector3(7, 0, 10), new THREE.Vector3(7.5, 0, -2), new THREE.Vector3(-10, 0, -2.6)]; this.routeI = 1; this.marek.state = 'walk';
    this.humans = [this.basia, this.zenek, this.marek];
    // pies na łańcuchu przy budzie
    const post = new THREE.Vector3(18, 0, -10);
    part(box, M(0x8a5a3a), scene, 1.1, 0.85, 1.3, 19.5, 0.425, -10); part(box, M(0x9a5b4a), scene, 1.3, 0.12, 1.5, 19.5, 0.9, -10);
    world.createCollider(RAPIER.ColliderDesc.cuboid(0.55, 0.48, 0.65).setTranslation(19.5, 0.48, -10).setCollisionGroups(WG));
    part(new THREE.CylinderGeometry(0.04, 0.04, 0.6, 8), M(0x555555), scene, 1, 1, 1, post.x, 0.3, post.z);
    this.dog = new Dog(world, scene, post, 8);
    this.agents = [...this.humans, this.dog];
    this._t = new THREE.Vector3();
  }

  say(a, text, sec = 2) { this.api.say(a, text, sec); }
  /** Kot dostaje miotłą albo od psa: odlatuje, gubi zdobycz. */
  shove(from, power, up) {
    const c = this.cat; let dx = c.pos.x - from.x, dz = c.pos.z - from.z; const d = Math.hypot(dx, dz) || 1; dx /= d; dz /= d;
    if (this.hunt.held) this.hunt.drop();
    c.busy = null; c.mode = 'air'; c.grounded = false; c.ballistic = false; c.pouncing = false; c.sinceGround = 1; c.stalk = false;
    c.vel.set(dx * power, up, dz * power); c.events.push({ type: 'shoved' });
  }
  /** Co kot może zrobić przy misce. */
  prompt() {
    const c = this.cat; if (c.busy || !c.grounded) return null;
    if (this.bowlFull && c.pos.distanceTo(this.bowlPos) < 0.5) return 'bowl';
    if (c.pos.distanceTo(this.waterPos) < 0.5) return 'drink';
    if (this.basia.inside && this.basia.sit > 0.7 && this.basia.state === 'idle' && c.pos.distanceTo(this.chair) < 1.3 && c.pos.y < 0.5) return 'lap';
    return null;
  }
  /** Wskocz na kolana. */
  hopOnLap() { if (this.prompt() !== 'lap') return false; this.cat.startBusy('lap', 600); this.lap = true; this.lapIn = { t: 0, from: this.cat.pos.clone() }; this.cat.events.push({ type: 'jump' }); this.stats.laps = (this.stats.laps || 0) + 1; this.say(this.basia, pickS(['No chodź, rudzielcu', 'O, wskoczył!']), 2); this.events.push({ type: 'purr' }); return true; }
  drink() { if (this.prompt() !== 'drink') return false; this.cat.startBusy('drink', 2.6); this.cat.yaw = Math.atan2(this.waterPos.x - this.cat.pos.x, this.waterPos.z - this.cat.pos.z); return true; }
  eatBowl() { if (this.prompt() !== 'bowl') return false; this.cat.startBusy('eat', 3); this.cat.yaw = Math.atan2(this.bowlPos.x - this.cat.pos.x, this.bowlPos.z - this.cat.pos.z); this.eatingBowl = true; return true; }

  update(dt) {
    const c = this.cat, cp = c.pos;
    let meow = false, pawHit = null, hiss = false;
    for (const ev of c.events) {
      if (ev._npc) continue; ev._npc = true;
      if (ev.type === 'meow') meow = true;
      if (ev.type === 'hiss') hiss = true;
      if (ev.type === 'paw') pawHit = ev;
      if (ev.type === 'busyEnd' && ev.what === 'eat' && this.eatingBowl) { this.eatingBowl = false; if (ev.done) { this.bowlFull = false; this.bowlFood.visible = false; this.stats.fed++; this.api.toast('Najedzony'); } }
    }
    this.hissNow = hiss;
    this.updateDoor(dt, meow);
    this.updateBasia(dt, meow); this.updateZenek(dt, meow, pawHit); this.updateMarek(dt, meow); this.updateDog(dt, meow, pawHit);
    for (const a of this.agents) a.sync();
  }

  openDoor(sec) { this.door.target = 1.7; this.door.t = Math.max(this.door.t, sec); }
  updateDoor(dt, meow) {
    const D = this.door, c = this.cat, b = this.basia;
    D.t -= dt;
    const inWay = (p) => Math.abs(p.x - 10) < 0.75 && Math.abs(p.z - 5) < 0.75;
    if (D.t <= 0 && D.target > 0 && !inWay(c.pos) && !inWay(b.pos)) D.target = 0;
    const da = D.target - D.ang; D.ang += Math.sign(da) * Math.min(Math.abs(da), 3.2 * dt);
    D.g.rotation.y = D.ang;
    const s = Math.sin(D.ang / 2), co = Math.cos(D.ang / 2);
    D.body.setNextKinematicTranslation({ x: 10 + Math.sin(D.ang) * 0.45, y: 1.0, z: 4.55 + Math.cos(D.ang) * 0.45 });
    D.body.setNextKinematicRotation({ x: 0, y: s, z: 0, w: co });
    // kot miauczy pod drzwiami: Pani Basia idzie otworzyć
    if (meow && c.pos.distanceTo(D.center) < 2.4 && D.target === 0 && b.state !== 'toDoor' && b.state !== 'pet') { b.state = 'toDoor'; b.t = 14; b.sitT = 0; b.path = null; this.say(b, pickS(['Już, już, otwieram', 'Idę, idę', 'A kto tam tak miauczy?']), 2); this.doorAsked = true; }
  }

  /** Idź kolejno przez punkty. Zwraca true na końcu. */
  walkPath(b, dt, speed) {
    if (!b.path || !b.path.length) return true;
    if (b.dist(this.door.center) < 1.7) this.openDoor(2.5);
    if (b.goto(b.path[0], dt, speed, 0.25) < 0.35) b.path.shift();
    return b.path.length === 0;
  }

  updateBasia(dt, meow) {
    const b = this.basia, c = this.cat, d = b.dist(c.pos); b.t -= dt; b.sayCd -= dt; this.feedCd -= dt; b.planT -= dt;
    const catInside = c.pos.x > 10.1 && c.pos.x < 15.9 && c.pos.z > 2.6 && c.pos.z < 7.4;
    // kolana: kot leży, dopóki gracz nie zeskoczy
    if (this.lap) {
      if (c.busy !== 'lap') { this.lap = false; b.reach = null; }
      else if (this.lapIn) { // wskok łukiem na kolana
        const j = this.lapIn; j.t += dt; const u = Math.min(1, j.t / 0.42), e = u * u * (3 - 2 * u);
        c.pos.set(j.from.x + (this.chair.x - j.from.x) * e, j.from.y + (0.56 - j.from.y) * e + Math.sin(Math.PI * u) * 0.28, j.from.z + (this.chair.z - 0.36 - j.from.z) * e);
        c.vel.set(0, (0.5 - u) * 6, 0); c.grounded = false; c.mode = 'ground'; c.yaw = Math.atan2(this.chair.x - j.from.x, this.chair.z - 0.36 - j.from.z); c.busyT = 600;
        c.body.setNextKinematicTranslation({ x: c.pos.x, y: c.pos.y + 0.2, z: c.pos.z }); if (u >= 1) { this.lapIn = null; c.events.push({ type: 'land', impact: 3 }); } return;
      }
      else { c.pos.set(this.chair.x, 0.56, this.chair.z - 0.36); c.vel.set(0, 0, 0); c.grounded = true; c.mode = 'ground'; c.yaw = Math.PI / 2; c.body.setNextKinematicTranslation({ x: c.pos.x, y: c.pos.y + 0.2, z: c.pos.z }); b.reach = c.pos; b.crouchT = 0.35; b.sitT = 1; this.petting = true; b.lookAt = c.pos; return; }
    }
    b.lookAt = d < 7 ? c.pos : null;
    const reachable = c.pos.y < 0.6;
    b.shy = Math.max(0, (b.shy || 0) - dt); this.petting = b.state === 'pet' && d < 1.1;
    if (this.hissNow && d < 4 && (b.state === 'come' || b.state === 'pet')) { b.state = 'idle'; b.crouchT = 0; b.shy = 14; this.say(b, 'Oj, dobrze już, nie ruszam', 2.2); }
    switch (b.state) {
      case 'toDoor': { // podejdź do drzwi z tej strony, po której jesteś, i otwórz
        const p = b.inside ? this.wpIn : this.wpOut; b.sitT = 0;
        if (b.goto(p, dt, 1.6, 0.3) < 0.45) { this.openDoor(12); this.say(b, catInside ? 'No idź, idź' : 'Wchodź, kocie', 2); b.state = 'idle'; b.planT = Math.max(b.planT, 20); }
        else if (b.t <= 0) b.state = 'idle';
        break;
      }
      case 'move': // przejście do domu albo na dwór
        b.sitT = 0; b.crouchT = 0;
        if (this.walkPath(b, dt, 1.25)) { b.inside = !b.inside; b.state = 'idle'; b.planT = rnd(70, 110); }
        break;
      case 'idle':
        b.crouchT = 0;
        if (b.inside) { // siedzi na krześle w domku
          if (b.dist(this.chair) > 1.2) { b.sitT = 0; b.goto(this.wpRoom, dt, 1.1, 0.2); }
          else { b.sitT = 1; b.speed = 0; b.pos.lerp(this.chair, Math.min(1, dt * 5)); b.yaw += angDiff(b.yaw, Math.PI) * Math.min(1, dt * 4); }
        } else { b.sitT = 0; b.goto(b.home, dt, 1.1, 0.3); if (b.dist(b.home) < 0.35) b.yaw += angDiff(b.yaw, b.homeYaw) * Math.min(1, dt * 3); }
        if (b.planT <= 0 && d > 2.5) { b.path = b.inside ? [this.wpRoom, this.wpIn, this.wpOut, b.home] : [this.wpOut, this.wpIn, this.wpRoom]; b.state = 'move'; break; }
        if (b.inside !== catInside) break; // przez ścianę nie głaszcze
        if (b.shy <= 0 && b.inside === catInside && ((meow && d < 10) || (d < 1.3 && c.speedH < 1.6 && reachable)) && !(b.inside && b.sit > 0.5 && d < 1.3)) { b.sitT = 0; b.state = 'come'; b.t = 9; this.say(b, pick(['Kici, kici!', 'O, rudzielec!', 'Chodź tu, kotku']), 2); }
        break;
      case 'come':
        if (this.hunt.held && d < 3 && b.sayCd <= 0) { this.say(b, pick(['Fuj! Zabierz to!', 'Co ty mi tu niesiesz?!']), 2.2); b.sayCd = 5; }
        if (d > 0.78) b.goto(c.pos, dt, 1.5, 0.72); else { b.halt(dt); b.face(c.pos, dt, 10); if (reachable && c.speedH < 1.2) { b.state = 'pet'; b.t = 3.2; this.say(b, pick(['Dobry kotek', 'No już, już', 'Jaki mięciutki']), 2.4); this.events.push({ type: 'purr' }); this.stats.pets++; } }
        if (b.t <= 0 || d > 14) b.state = 'idle';
        break;
      case 'pet':
        b.halt(dt); b.face(c.pos, dt, 10); b.crouchT = 1; b.reach = c.pos;
        if (d < 0.5) { const ax = b.pos.x - c.pos.x, az = b.pos.z - c.pos.z, al = Math.hypot(ax, az) || 1; b.pos.x += ax / al * 0.6 * dt; b.pos.z += az / al * 0.6 * dt; } // nie klęka na kocie
        if (d > 1.15) { b.state = 'idle'; b.crouchT = 0; }
        else if (b.t <= 0) { b.crouchT = 0; if (!this.bowlFull && this.feedCd <= 0 && !b.inside) { b.state = 'feed'; b.t = 12; this.say(b, 'Pewnie jesteś głodny', 2); } else b.state = 'idle'; }
        break;
      case 'feed': {
        this._t.set(this.bowlPos.x - 0.5, 0, this.bowlPos.z + 0.25);
        const dd = b.goto(this._t, dt, 1.4, 0.2);
        if (dd < 0.3) { b.halt(dt); b.face(this.bowlPos, dt); b.crouchT = 1; if (!b.pouring) { b.pouring = true; b.t = 1.4; } else if (b.t <= 0) { b.pouring = false; b.crouchT = 0; this.bowlFull = true; this.bowlFood.visible = true; this.feedCd = 45; this.say(b, 'Masz, jedz', 2.2); b.state = 'idle'; } }
        else if (b.t <= 0) { b.pouring = false; b.state = 'idle'; }
        break;
      }
    }
  }

  updateZenek(dt, meow, pawHit) {
    const z = this.zenek, c = this.cat, d = z.dist(c.pos); z.t -= dt; z.sayCd -= dt; this.sausageCd -= dt;
    // kiełbasa na talerzu (odnawia się po jakimś czasie)
    if ((!this.sausage || !this.hunt.items.includes(this.sausage)) && this.sausageCd <= 0 && z.state === 'sit') { this.sausage = this.hunt.addFood(new THREE.Vector3(-7.15, 0.75, 2.76)); this.sausageWas = true; }
    const stolen = this.sausage && this.sausage.state !== 'ground' && this.sausageWas;
    if (stolen) { this.sausageWas = false; this.sausageCd = 50; this.stats.stolen++; }
    const onTable = Math.abs(c.pos.x - this.table.x) < 0.6 && Math.abs(c.pos.z - this.table.z) < 0.6 && c.pos.y > 0.5 && c.pos.y < 1.2;
    this.onTableT = onTable ? this.onTableT + dt : 0;
    z.lookAt = d < 6 ? c.pos : null;
    switch (z.state) {
      case 'sit':
        z.sitT = 1; z.pos.lerp(z.home, Math.min(1, dt * 5)); z.yaw += angDiff(z.yaw, z.homeYaw) * Math.min(1, dt * 4); z.speed = 0;
        if (this.onTableT > 0.15 && z.sayCd <= 0 && !stolen && this.onTableT < 0.9) { this.say(z, 'Ej! Złaź ze stołu!', 1.6); z.sayCd = 2.5; }
        if (stolen || this.onTableT > 0.9 || (pawHit && pawHit.hits > 0 && d < 3.5)) {
          z.state = 'chase'; z.t = 9; z.sitT = 0; z.broom.visible = true; this.stats.shooed++;
          this.say(z, stolen ? 'Moja kiełbasa! Ty złodzieju!' : pick(['A sio! Sio!', 'Ja ci dam, sierściuchu!']), 2.2);
        } else if (meow && d < 5 && z.sayCd <= 0) { this.say(z, 'Cicho tam!', 1.5); z.sayCd = 4; }
        break;
      case 'chase': {
        const high = c.pos.y > 1.0;
        if (z.t > 8.1) { z.halt(dt); z.face(c.pos, dt); } // wstaje od stołu: kot ma chwilę na ucieczkę
        else if (this.hissNow && d < 3 && z.sayCd <= 1) { this.say(z, 'Nie sycz mi tu!', 1.6); z.sayCd = 3; }
        else if (high) { z.halt(dt); z.face(c.pos, dt); if (z.sayCd <= 0) { this.say(z, pick(['Zejdź no tylko!', 'Jeszcze cię dorwę!']), 2); z.sayCd = 3.5; } }
        else if (d > 0.95) (this.nav ? this.nav.go(z, c.pos, dt, 4.3, 0.9) : z.goto(c.pos, dt, 4.3, 0.9));
        else { z.halt(dt); z.face(c.pos, dt); if (z.swing <= 0) { z.swing = 1; this.shove(z.pos, 5.5, 4.2); this.say(z, 'Paszoł!', 1.2); this.events.push({ type: 'broom' }); z.t = Math.min(z.t, 2.5); } }
        if (z.t <= 0 || d > 16) { z.state = 'back'; z.broom.visible = false; this.say(z, 'I żebym cię tu więcej nie widział', 2.4); }
        break;
      }
      case 'back':
        this._t.set(z.home.x - 0.45, 0, z.home.z);
        if ((this.nav ? this.nav.go(z, this._t, dt, 1.3, 0.25) : z.goto(this._t, dt, 1.3, 0.25)) < 0.3) { z.state = 'sit'; z.sayCd = 2; this.onTableT = 0; }
        break;
    }
  }

  updateMarek(dt, meow) {
    const m = this.marek, c = this.cat, d = m.dist(c.pos); m.t -= dt; m.sayCd -= dt;
    m.lookAt = d < 4 ? c.pos : null;
    if (m.state === 'walk') {
      if (d < 0.75 && c.pos.y < 1) m.halt(dt); // nie wchodzi w kota
      else if (m.goto(this.route[this.routeI], dt, 1.25, 0.4) < 0.5) this.routeI = (this.routeI + 1) % this.route.length;
      if (d < 2.2 && m.sayCd <= 0) { this.say(m, this.hunt.held ? 'O rany, co on ma w pysku?' : pick(['O, kotek', 'Cześć, rudy', 'Kici kici']), 1.8); m.sayCd = 14; }
      if (meow && d < 5) { m.state = 'stop'; m.t = 2.2; }
      if (this.hissNow && d < 3) { m.state = 'stop'; m.t = 1.5; this.say(m, 'Dobra, dobra, już idę', 1.8); m.sayCd = 10; }
    } else { m.halt(dt); m.face(c.pos, dt); if (m.t <= 0) m.state = 'walk'; }
  }

  updateDog(dt, meow, pawHit) {
    const g = this.dog, c = this.cat, d = g.dist(c.pos); g.t -= dt;
    const fromPost = Math.hypot(c.pos.x - g.post.x, c.pos.z - g.post.z), inReach = fromPost < g.radius + 0.3, high = c.pos.y - g.pos.y > 0.75;
    // pacnięcie psa w nos
    this.threat = (g.state === 'chase' || g.state === 'guard' || g.state === 'standoff') && d < 3.4 ? g : null;
    g.sulk = Math.max(0, (g.sulk || 0) - dt);
    if (pawHit && d < 0.95 && g.state !== 'sleep' && g.state !== 'flinch' && g.state !== 'beaten') {
      this.stats.dogSlaps++; g.slaps = (g.slaps || 0) + 1; this.events.push({ type: 'yelp' });
      if (g.slaps >= 2) { g.state = 'beaten'; g.slaps = 0; g.sulk = 40; this.say(g, 'Kai, kai, kai!', 1.6); this.api.toast('Burek ma dość'); }
      else { g.state = 'flinch'; g.t = 2.2; this.say(g, 'Auu!', 1.2); }
    }
    // syk prosto w pysk: pies odpuszcza
    if (this.hissNow && d < 3.6 && (g.state === 'chase' || g.state === 'guard' || g.state === 'standoff') && Math.abs(angDiff(c.yaw, Math.atan2(g.pos.x - c.pos.x, g.pos.z - c.pos.z))) < 1.1) { g.state = 'return'; g.sulk = 12; this.say(g, 'Wrr…', 1.2); this.stats.hissWins = (this.stats.hissWins || 0) + 1; }
    // kot stoi przodem i się stawia: pies trzyma dystans i w końcu odpuszcza
    const facing = Math.abs(angDiff(c.yaw, Math.atan2(g.pos.x - c.pos.x, g.pos.z - c.pos.z))) < 1.0 && c.speedH < 1.6 && c.grounded && !c.busy;
    switch (g.state) {
      case 'sleep':
        g.speed = 0;
        if (g.sulk <= 0 && ((d < 5.5 && c.noise > 0.25) || d < 2.2 || (meow && d < 11))) { g.state = 'alert'; g.t = 0.7; g.bark = 1; this.events.push({ type: 'bark' }); this.say(g, 'Hau!', 1); }
        break;
      case 'alert': g.halt(dt); g.face(c.pos, dt, 10); if (g.t <= 0) { g.state = 'chase'; g.t = 10; g.lostT = 0; } break;
      case 'chase': {
        if (facing && d < 2.6) { g.state = 'standoff'; g.t = rnd(3.5, 5); this.events.push({ type: 'hiss' }); break; }
        const tgt = g.leash(c.pos, this._t);
        const dd = g.goto(tgt, dt, 6.0, 0.35);
        if (dd < 0.5) { g.halt(dt); g.face(c.pos, dt, 10); }
        if (g.barkT === undefined || (g.barkT -= dt) <= 0) { g.barkT = rnd(0.5, 1.1); g.bark = 1; this.events.push({ type: 'bark' }); if (Math.random() < 0.5) this.say(g, pick(['Hau! Hau!', 'Wrrr!']), 0.9); }
        if (d < 0.62 && !high && g.t < 9.6) { this.shove(g.pos, 3.6, 3.2); this.stats.bitten++; this.events.push({ type: 'bite' }); this.api.toast('Burek cię capnął! Odwróć się i pacnij go w nos'); g.state = 'guard'; g.t = 1.8; }
        g.lostT = (!inReach || high) ? g.lostT + dt : 0;
        if (g.lostT > 5 || g.t <= -8) { g.state = 'return'; }
        break;
      }
      case 'guard': g.halt(dt); g.face(c.pos, dt, 8); if (g.t <= 0) g.state = inReach && !high ? 'chase' : 'return'; if (g.state === 'chase') { g.t = 8; g.lostT = 0; } break;
      case 'standoff': // szczeka z bezpiecznej odległości
        g.face(c.pos, dt, 10);
        if (d < 1.35) { const ax = g.pos.x - c.pos.x, az = g.pos.z - c.pos.z, al = Math.hypot(ax, az) || 1; g.goto(g.leash(this._t.set(g.pos.x + ax / al, 0, g.pos.z + az / al), this._t), dt, 2.5, 0.1); } else g.halt(dt);
        if (g.barkT === undefined || (g.barkT -= dt) <= 0) { g.barkT = rnd(0.6, 1.2); g.bark = 1; this.events.push({ type: 'bark' }); }
        if (!facing) { g.state = 'chase'; g.t = 8; g.lostT = 0; }
        else if (g.t <= 0) { g.state = 'return'; g.sulk = 12; this.say(g, 'Wrr…', 1.2); }
        break;
      case 'beaten': // zbity: zmyka do budy
        if (g.goto(g.rest, dt, 5, 0.25) < 0.3) g.state = 'sleep';
        break;
      case 'flinch': { // odskakuje i skomle
        const ax = g.pos.x - c.pos.x, az = g.pos.z - c.pos.z, al = Math.hypot(ax, az) || 1;
        g.goto(g.leash(this._t.set(g.pos.x + ax / al * 3, 0, g.pos.z + az / al * 3), this._t), dt, 4.5, 0.2);
        if (g.t <= 0) { g.state = 'guard'; g.t = 1.5; }
        break;
      }
      case 'return':
        if (g.goto(g.rest, dt, 2.2, 0.25) < 0.3) { g.state = 'sleep'; g.yaw += 0; }
        if (d < 3 && inReach && !high && g.sulk <= 0) { g.state = 'chase'; g.t = 8; g.lostT = 0; }
        break;
    }
    // łańcuch: pies nie wyjdzie poza promień
    const px = g.pos.x - g.post.x, pz = g.pos.z - g.post.z, pd = Math.hypot(px, pz);
    if (pd > g.radius) { g.pos.x = g.post.x + px / pd * g.radius; g.pos.z = g.post.z + pz / pd * g.radius; }
  }

  render(dt, time) {
    const c = this.cat.pos;
    for (const h of this.humans) { const near = h.dist(c) < 85 && h.mesh.visible !== false || h.dist(c) < 85; if (h.lodOff !== !near) { h.lodOff = !near; h.mesh.visible = near; } if (near) h.render(dt); }
    const dn = this.dog.dist(c) < 85; this.dog.mesh.visible = dn; if (dn) this.dog.render(dt, time);
  }
}
