// Zwierzyna: wróble, gołębie i myszy. Każde ma czujność (0..1), która rośnie,
// gdy kot jest blisko, głośny albo widoczny. Przy pełnej czujności zwierzę ucieka.
import * as THREE from 'three';

const clamp = THREE.MathUtils.clamp, lerp = THREE.MathUtils.lerp;
const rnd = (a, b) => a + Math.random() * (b - a);
function angDiff(a, b) { let d = (b - a) % (Math.PI * 2); if (d > Math.PI) d -= Math.PI * 2; if (d < -Math.PI) d += Math.PI * 2; return d; }

const sph = new THREE.SphereGeometry(1, 12, 8);
const M = (c) => new THREE.MeshStandardMaterial({ color: c, roughness: 0.9 });

function birdMesh(kind) {
  const g = new THREE.Group();
  const big = kind === 'pigeon';
  const body = M(big ? 0x8d97a6 : 0x8a6a4a), belly = M(big ? 0xb9c0c9 : 0xd8c7ab), dark = M(big ? 0x4d5868 : 0x4a3524), beak = M(0xe0a030);
  const s = big ? 1.5 : 1;
  const b = new THREE.Mesh(sph, body); b.scale.set(0.035 * s, 0.035 * s, 0.055 * s); b.position.y = 0.045 * s; g.add(b);
  const bl = new THREE.Mesh(sph, belly); bl.scale.set(0.03 * s, 0.028 * s, 0.04 * s); bl.position.set(0, 0.036 * s, 0.012 * s); g.add(bl);
  const head = new THREE.Group(); head.position.set(0, 0.078 * s, 0.035 * s); g.add(head);
  const h = new THREE.Mesh(sph, big ? dark : body); h.scale.setScalar(0.024 * s); head.add(h);
  const bk = new THREE.Mesh(new THREE.ConeGeometry(0.008 * s, 0.022 * s, 5), beak); bk.rotation.x = Math.PI / 2; bk.position.z = 0.03 * s; head.add(bk);
  const tail = new THREE.Mesh(new THREE.BoxGeometry(0.03 * s, 0.006, 0.05 * s), dark); tail.position.set(0, 0.05 * s, -0.065 * s); tail.rotation.x = 0.25; g.add(tail);
  const wings = [];
  for (const sx of [-1, 1]) {
    const pivot = new THREE.Group(); pivot.position.set(sx * 0.028 * s, 0.058 * s, 0); g.add(pivot);
    const w = new THREE.Mesh(new THREE.BoxGeometry(0.075 * s, 0.006, 0.055 * s), dark); w.position.x = sx * 0.036 * s; pivot.add(w);
    pivot.userData.sx = sx; wings.push(pivot);
  }
  g.traverse((o) => { if (o.isMesh) o.castShadow = true; });
  return { g, head, wings, height: 0.06 * s };
}

function mouseMesh() {
  const g = new THREE.Group();
  const grey = M(0x8f8a84), pink = M(0xe7a6a6);
  const b = new THREE.Mesh(sph, grey); b.scale.set(0.022, 0.02, 0.04); b.position.y = 0.02; g.add(b);
  const h = new THREE.Mesh(sph, grey); h.scale.set(0.015, 0.014, 0.02); h.position.set(0, 0.022, 0.04); g.add(h);
  for (const sx of [-1, 1]) { const e = new THREE.Mesh(sph, pink); e.scale.set(0.009, 0.009, 0.003); e.position.set(sx * 0.012, 0.036, 0.036); g.add(e); }
  const t = new THREE.Mesh(new THREE.CylinderGeometry(0.002, 0.003, 0.07, 5), pink); t.rotation.x = Math.PI / 2 - 0.2; t.position.set(0, 0.014, -0.07); g.add(t);
  g.traverse((o) => { if (o.isMesh) o.castShadow = true; });
  return { g, height: 0.03 };
}

class Prey {
  constructor(kind, name) {
    this.kind = kind; this.name = name;
    this.pos = new THREE.Vector3(); this.yaw = rnd(0, 6.28);
    this.awareness = 0; this.targetable = true; this.state = 'idle'; this.t = rnd(0, 2);
    this.alive = true;
  }
  /** Tempo przyrostu czujności wobec kota (na sekundę). */
  sense(cat, dt, hearing, sight) {
    if (this.stun > 0) { this.stun -= dt; return 0; }
    const dx = cat.pos.x - this.pos.x, dz = cat.pos.z - this.pos.z, dy = cat.pos.y - this.pos.y;
    const d = Math.hypot(dx, dz, dy * 0.6);
    this.dist = d;
    const range = 11;
    let rate = 0;
    if (d < range) {
      const near = (1 - d / range); const base = near * near * 1.45;
      const facing = Math.abs(angDiff(this.yaw, Math.atan2(dx, dz))) < 1.75 ? 1 : 0.35; // z tyłu trudniej zauważyć
      rate = base * (cat.visibility * sight * facing + cat.noise * hearing * 1.4);
    }
    if (d < 0.8) rate = 12;
    if (rate > 0.05) this.awareness = Math.min(1, this.awareness + rate * dt);
    else this.awareness = Math.max(0, this.awareness - 0.22 * dt);
    return d;
  }
}

class Bird extends Prey {
  constructor(scene, kind, spot, level) {
    super(kind, kind === 'pigeon' ? 'Gołąb' : 'Wróbel');
    this.level = level; this.spot = spot;
    const m = birdMesh(kind); this.mesh = m.g; this.head = m.head; this.wings = m.wings; this.height = m.height;
    scene.add(this.mesh);
    this.home = new THREE.Vector3(); this.dest = new THREE.Vector3(); this.from = new THREE.Vector3();
    this.pickGround(this.pos); this.dest.copy(this.pos);
    this.hop = 0; this.flap = 0; this.flyT = 0; this.flyDur = 1; this.peck = 0;
  }
  pickGround(out) { const a = rnd(0, 6.28), r = Math.sqrt(Math.random()) * this.spot.r; return out.set(this.spot.x + Math.cos(a) * r, 0, this.spot.z + Math.sin(a) * r); }
  get catchable() { return this.state === 'fly' && this.flyT * this.flyDur > 0.18; }
  flyTo(p, next) { this.from.copy(this.pos); this.dest.copy(p); this.flyT = 0; this.flyDur = clamp(this.from.distanceTo(p) / 9, 0.7, 2.6); this.state = 'fly'; this.next = next; this.yaw = Math.atan2(p.x - this.pos.x, p.z - this.pos.z); }
  flee(cat) {
    // najdalsza od kota żerdź z kilku losowych
    let best = null, bd = -1;
    for (let i = 0; i < 4; i++) { const p = this.level.perches[(Math.random() * this.level.perches.length) | 0]; const d = p.distanceTo(cat.pos); if (d > bd) { bd = d; best = p; } }
    this.targetable = false; this.awareness = 1;
    this.flyTo(best, 'perched');
    return true;
  }
  update(dt, cat) {
    this.t -= dt;
    const onGround = this.state === 'idle' || this.state === 'hop' || this.state === 'alert';
    if (onGround) {
      this.sense(cat, dt, 1, 1);
      if (this.awareness >= 1) { this.flee(cat); return 'flee'; }
      if (this.awareness > 0.45) { this.state = 'alert'; }
      else if (this.state === 'alert') { this.state = 'idle'; this.t = rnd(0.3, 1); }
    }
    switch (this.state) {
      case 'idle':
        this.peck = Math.max(0, Math.sin(this.t * 9)) * 0.9;
        if (this.t <= 0) { this.pickGround(this.dest); this.state = 'hop'; }
        break;
      case 'hop': {
        const dx = this.dest.x - this.pos.x, dz = this.dest.z - this.pos.z, d = Math.hypot(dx, dz);
        this.peck = 0;
        if (d < 0.06) { this.state = 'idle'; this.t = rnd(1.2, 4.5); this.pos.y = 0; break; }
        this.yaw += angDiff(this.yaw, Math.atan2(dx, dz)) * Math.min(1, dt * 12);
        const sp = 0.45; this.pos.x += dx / d * sp * dt; this.pos.z += dz / d * sp * dt;
        this.hop = (this.hop + dt * 5.5) % 1; this.pos.y = Math.abs(Math.sin(this.hop * Math.PI)) * 0.035;
        break;
      }
      case 'alert':
        this.peck = 0; this.pos.y = 0;
        this.yaw += angDiff(this.yaw, Math.atan2(cat.pos.x - this.pos.x, cat.pos.z - this.pos.z)) * Math.min(1, dt * 6);
        break;
      case 'fly': {
        this.flyT += dt / this.flyDur; const u = Math.min(1, this.flyT), e = u * u * (3 - 2 * u);
        this.pos.lerpVectors(this.from, this.dest, e);
        this.pos.y += Math.sin(Math.PI * u) * (1.2 + this.from.distanceTo(this.dest) * 0.08);
        if (u >= 1) { this.state = this.next; this.t = this.next === 'perched' ? rnd(7, 14) : rnd(0.5, 2); this.pos.copy(this.dest); if (this.next === 'idle') { this.targetable = true; this.awareness = 0.2; } }
        break;
      }
      case 'perched':
        this.awareness = Math.max(0, this.awareness - dt * 0.2);
        if (this.t <= 0) {
          const d = Math.hypot(cat.pos.x - this.spot.x, cat.pos.z - this.spot.z);
          if (d > 9) { this.pickGround(this.home); this.flyTo(this.home, 'idle'); } else this.t = rnd(3, 6);
        }
        break;
      case 'caught':
        if (this.t <= 0) { // nowy ptak przylatuje po jakimś czasie
          const p = this.level.perches[(Math.random() * this.level.perches.length) | 0];
          this.pos.copy(p); this.mesh.visible = true; this.state = 'perched'; this.t = rnd(4, 9); this.awareness = 0;
        }
        break;
    }
    return null;
  }
  render(dt) {
    const m = this.mesh; m.position.copy(this.pos); m.rotation.y = this.yaw;
    const flying = this.state === 'fly';
    this.flap += dt * (flying ? 38 : 0);
    const a = flying ? Math.sin(this.flap) * 1.0 : -1.25;
    for (const w of this.wings) { w.rotation.z = w.userData.sx * a; w.scale.x = flying ? 1 : 0.55; }
    this.head.position.y = lerp(0.078, 0.03, this.peck) * (this.kind === 'pigeon' ? 1.5 : 1);
    this.head.rotation.x = this.peck * 1.1 + (this.state === 'alert' ? -0.35 : 0);
    m.rotation.x = flying ? -0.25 : 0;
  }
}

function butterflyMesh(color) {
  const g = new THREE.Group();
  const body = new THREE.Mesh(sph, M(0x2b2118)); body.scale.set(0.006, 0.006, 0.022); g.add(body);
  const wm = new THREE.MeshStandardMaterial({ color, roughness: 0.7, side: THREE.DoubleSide });
  const wings = [];
  for (const sx of [-1, 1]) {
    const pivot = new THREE.Group(); g.add(pivot);
    const w = new THREE.Mesh(new THREE.CircleGeometry(0.03, 10), wm); w.rotation.x = -Math.PI / 2; w.position.x = sx * 0.028; w.scale.set(1, 1.25, 1); pivot.add(w);
    pivot.userData.sx = sx; wings.push(pivot);
  }
  g.traverse((o) => { if (o.isMesh) o.castShadow = true; });
  return { g, wings };
}

/** Motyl: lata nisko wokół krzaka. Łapie się go w skoku (albo skokiem na namierzony cel). */
class Butterfly extends Prey {
  constructor(scene, spot, color) {
    super('butterfly', 'Motyl');
    this.spot = spot; const m = butterflyMesh(color); this.mesh = m.g; this.wings = m.wings; this.height = 0.02; scene.add(this.mesh);
    this.ph = rnd(0, 100); this.r = rnd(0.8, 1.8); this.w = rnd(0.5, 0.9) * (Math.random() < 0.5 ? -1 : 1); this.catchable = true;
    this.place(0);
  }
  place(dt) {
    this.ph += dt;
    const a = this.ph * this.w, r = this.r + Math.sin(this.ph * 0.7) * 0.5;
    const px = this.pos.x, pz = this.pos.z;
    this.pos.set(this.spot.x + Math.cos(a) * r, 0.75 + Math.sin(this.ph * 1.9) * 0.3 + Math.sin(this.ph * 5.3) * 0.07, this.spot.z + Math.sin(a) * r);
    if (dt > 0) this.yaw = Math.atan2(this.pos.x - px, this.pos.z - pz);
  }
  update(dt, cat) {
    this.t -= dt;
    if (this.state === 'caught') { if (this.t <= 0) { this.state = 'idle'; this.mesh.visible = true; this.targetable = true; this.catchable = true; } return null; }
    this.place(dt); this.dist = this.pos.distanceTo(cat.pos);
    return null;
  }
  flee() { return false; }
  render() {
    this.mesh.position.copy(this.pos); this.mesh.rotation.y = this.yaw;
    const a = Math.sin(performance.now() * 0.03 + this.ph) * 0.9 + 0.3;
    for (const w of this.wings) w.rotation.z = w.userData.sx * a;
  }
}

class Mouse extends Prey {
  constructor(scene, path) {
    super('mouse', 'Mysz');
    this.path = path; const m = mouseMesh(); this.mesh = m.g; this.height = m.height; scene.add(this.mesh);
    this.u = Math.random(); this.dir = Math.random() < 0.5 ? 1 : -1; this.len = path.a.distanceTo(path.b);
    this.pos.lerpVectors(path.a, path.b, this.u); this.speed = 0; this.state = 'sniff'; this.t = rnd(0.5, 2);
  }
  flee() { this.state = 'run'; this.dir = this.u < 0.5 ? -1 : 1; this.awareness = 1; return true; }
  update(dt, cat) {
    this.t -= dt;
    if (this.state === 'hidden') {
      if (this.t <= 0 && cat.pos.distanceTo(this.pos) > 5) { this.state = 'sniff'; this.t = rnd(1, 2); this.targetable = true; this.mesh.visible = true; this.awareness = 0; this.dir = this.u < 0.5 ? 1 : -1; this.u = this.u < 0.5 ? 0.03 : 0.97; }
      return null;
    }
    if (this.state !== 'run') {
      this.sense(cat, dt, 1.6, 0.55);
      if (this.awareness >= 1) { this.flee(); return 'flee'; }
    }
    let sp = 0;
    if (this.state === 'sniff') { if (this.t <= 0) { this.state = 'scurry'; this.t = rnd(0.6, 1.8); if (Math.random() < 0.3) this.dir = -this.dir; } }
    else if (this.state === 'scurry') { sp = 1.1; if (this.t <= 0) { this.state = 'sniff'; this.t = rnd(0.8, 3); } }
    else if (this.state === 'run') sp = 4.2;
    this.speed += (sp - this.speed) * Math.min(1, dt * 12);
    this.u += this.dir * this.speed * dt / this.len;
    if (this.u <= 0 || this.u >= 1) {
      this.u = clamp(this.u, 0, 1);
      if (this.state === 'run') { this.state = 'hidden'; this.t = rnd(7, 14); this.targetable = false; this.mesh.visible = false; }
      else this.dir = -this.dir;
    }
    this.pos.lerpVectors(this.path.a, this.path.b, this.u);
    this.yaw = Math.atan2((this.path.b.x - this.path.a.x) * this.dir, (this.path.b.z - this.path.a.z) * this.dir);
    return null;
  }
  render() { this.mesh.position.copy(this.pos); this.mesh.rotation.y = this.yaw; this.mesh.position.y += this.speed > 0.2 ? Math.abs(Math.sin(performance.now() * 0.03)) * 0.006 : 0; }
}

export class PreyManager {
  constructor(scene, level) {
    this.scene = scene; this.level = level; this.list = [];
    level.birdSpots.forEach((s, i) => {
      const n = s.n || (i === 4 ? 3 : 2);
      for (let k = 0; k < n; k++) this.list.push(new Bird(scene, s.kind || (i === 4 || i === 5 ? 'pigeon' : 'sparrow'), s, level));
    });
    for (const p of level.mousePaths) { this.list.push(new Mouse(scene, p)); this.list.push(new Mouse(scene, p)); }
    const cols = [0xf2c43d, 0xffffff, 0xf08a24, 0x9ad0f5];
    level.flutterSpots.forEach((s, i) => { this.list.push(new Butterfly(scene, s, cols[i % 4])); this.list.push(new Butterfly(scene, s, cols[(i + 1) % 4])); });
    this.caught = 0; this.caughtBy = {};
    this.events = [];
    // piórka
    this.puffs = [];
    this.puffGeo = new THREE.PlaneGeometry(0.03, 0.012);
  }

  targets() { return this.list; }

  catch(p, inFlight = false) {
    p.targetable = false; if (p.kind === 'butterfly') p.catchable = false; p.state = p.kind === 'mouse' ? 'hidden' : 'caught'; p.t = rnd(14, 24); p.mesh.visible = false;
    this.caught++; this.caughtBy[p.name] = (this.caughtBy[p.name] || 0) + 1;
    this.puff(p.pos, p.kind === 'butterfly' ? 0xf2c43d : p.kind === 'mouse' ? 0x8f8a84 : p.kind === 'pigeon' ? 0xb9c0c9 : 0x8a6a4a, 6);
    this.events.push({ type: 'caught', prey: p, inFlight });
  }

  puff(pos, color, n = 14) {
    const mat = new THREE.MeshBasicMaterial({ color, side: THREE.DoubleSide, transparent: true });
    for (let i = 0; i < n; i++) {
      const m = new THREE.Mesh(this.puffGeo, mat); m.position.copy(pos); m.position.y += 0.05;
      this.scene.add(m);
      this.puffs.push({ m, mat, v: new THREE.Vector3(rnd(-1, 1), rnd(1, 2.6), rnd(-1, 1)), life: 1, spin: rnd(-9, 9) });
    }
  }

  /** Krok symulacji. */
  update(dt, cat) {
    for (const p of this.list) {
      const r = p.update(dt, cat);
      if (r === 'flee') this.events.push({ type: 'flee', prey: p });
    }
    // miauczenie płoszy
    for (const ev of cat.events) {
      if (ev.type === 'hiss' && !ev._prey) { ev._prey = true; for (const p of this.list) if (p.targetable && p.pos.distanceTo(cat.pos) < 6) p.awareness = 1; }
      if (ev.type === 'meow' && !ev._prey) {
        ev._prey = true;
        for (const p of this.list) if (p.targetable && p.pos.distanceTo(cat.pos) < 9) p.awareness = Math.max(p.awareness, p.pos.distanceTo(cat.pos) < 5 ? 1 : 0.7);
      }
      if (ev.type === 'paw' && !ev._prey) {
        ev._prey = true;
        for (const p of this.list) if (p.targetable && Math.hypot(p.pos.x - ev.center.x, p.pos.z - ev.center.z) < 0.42 && Math.abs(p.pos.y - cat.pos.y) < 0.5) this.catch(p);
      }
    }
    // łapanie w skoku: wszystko, co lata albo siedzi tam, gdzie kot ląduje
    if (!cat.grounded && cat.mode === 'air') {
      const f = cat.forward, hx = cat.pos.x + f.x * 0.16, hy = cat.pos.y + 0.18, hz = cat.pos.z + f.z * 0.16;
      for (const p of this.list) {
        if (p.state === 'caught' || p.state === 'hidden') continue;
        const air = p.catchable, ground = p.targetable && !air && cat.vel.y < 0;
        if (!air && !ground) continue;
        const dx = p.pos.x - hx, dy = p.pos.y - hy, dz = p.pos.z - hz;
        if (air ? dx * dx + dy * dy + dz * dz < 0.5 * 0.5 : (dx * dx + dz * dz < 0.55 * 0.55 && Math.abs(p.pos.y - cat.pos.y) < 0.5)) { this.catch(p, air && p.kind !== 'butterfly'); break; }
      }
    }
  }

  /** Ofiara wyrwała się kotu: ptak odlatuje, mysz ucieka do nory. */
  release(p, pos, cat) {
    if (!p) return;
    this.caught = Math.max(0, this.caught - 1); this.caughtBy[p.name] = Math.max(0, (this.caughtBy[p.name] || 1) - 1);
    p.mesh.visible = true; p.awareness = 1; p.stun = 0;
    if (p.kind === 'mouse') { p.state = 'run'; p.targetable = false; p.dir = p.u < 0.5 ? -1 : 1; }
    else if (p.flyTo) { p.pos.copy(pos); p.pos.y = Math.max(0, pos.y); p.flee(cat); }
  }

  /** Zwierzę dostaje ostatnią szansę w chwili skoku kota. */
  reactToPounce(p) {
    p.stun = 0.9;
    if (p.awareness > 0.72 && Math.random() < 0.85) { p.flee({ pos: p.pos.clone().add(new THREE.Vector3(1, 0, 1)) }); this.events.push({ type: 'flee', prey: p, dodged: true }); return false; }
    return true;
  }

  render(dt) {
    for (const p of this.list) if (p.mesh.visible) p.render(dt);
    for (let i = this.puffs.length - 1; i >= 0; i--) {
      const f = this.puffs[i]; f.life -= dt * 0.9;
      f.v.y -= 3.2 * dt; f.v.multiplyScalar(1 - 1.6 * dt);
      f.m.position.addScaledVector(f.v, dt); f.m.rotation.x += f.spin * dt; f.m.rotation.z += f.spin * 0.7 * dt;
      f.mat.opacity = Math.max(0, f.life);
      if (f.life <= 0 || f.m.position.y < 0.01) { this.scene.remove(f.m); this.puffs.splice(i, 1); }
    }
  }
}
