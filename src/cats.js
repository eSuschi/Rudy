// Inne koty: czarny rywal pilnujący terytorium (syczenie, pojedynek na łapy) i łaciata kumpelka.
import * as THREE from 'three';
import { RAPIER, QF } from './physics.js';
import { CatRig } from './catrig.js';

const rnd = (a, b) => a + Math.random() * (b - a);
function angDiff(a, b) { let d = (b - a) % (Math.PI * 2); if (d > Math.PI) d -= Math.PI * 2; if (d < -Math.PI) d += Math.PI * 2; return d; }

class CatNpc {
  constructor(scene, world, x, z, name, pal) {
    this.world = world; this.name = name; this.h = 0.3;
    // stan w formacie, który rozumie animacja kota
    this.s = { pos: new THREE.Vector3(x, 0, z), vel: new THREE.Vector3(), yaw: rnd(0, 6), speedH: 0, grounded: true, mode: 'ground', stalk: false, sprinting: false, pouncing: false, charge: 0, turnRate: 0, events: [], busy: null, busyU: 0, climbV: 0, climbSide: 0, pawSide: 1, onBeam: false };
    this.pos = this.s.pos; this.rig = new CatRig(scene, pal); this.home = new THREE.Vector3(x, 0, z);
    this.state = 'roam'; this.t = rnd(1, 4); this.dest = this.home.clone(); this.avoid = 0; this.avoidT = 0; this.look = null;
  }
  dist(p) { return Math.hypot(p.x - this.pos.x, p.z - this.pos.z); }
  face(p, dt, rate = 9) { const d = angDiff(this.s.yaw, Math.atan2(p.x - this.pos.x, p.z - this.pos.z)); this.s.yaw += d * Math.min(1, dt * rate); }
  clear(dir, len) { return !this.world.castRay(new RAPIER.Ray({ x: this.pos.x, y: 0.15, z: this.pos.z }, { x: Math.sin(dir), y: 0, z: Math.cos(dir) }), len, true, QF.NO_DYNAMIC | QF.NO_KINEMATIC | QF.NO_SENSORS); }
  goto(p, dt, speed, stopAt = 0.12) {
    const s = this.s, d = this.dist(p); let want = d > stopAt ? speed : 0;
    if (want > 0) {
      let dir = Math.atan2(p.x - this.pos.x, p.z - this.pos.z);
      this.avoidT -= dt;
      if (this.avoidT <= 0) { this.avoid = 0; const look = Math.min(d, 0.7); if (!this.clear(dir, look)) { for (const a of [0.8, -0.8, 1.5, -1.5]) if (this.clear(dir + a, look)) { this.avoid = a; break; } this.avoidT = 0.4; } }
      const dd = angDiff(s.yaw, dir + this.avoid), step = 10 * dt; const ap = Math.abs(dd) < step ? dd : Math.sign(dd) * step; s.yaw += ap; s.turnRate = ap / dt;
    } else s.turnRate = 0;
    s.speedH += (want - s.speedH) * Math.min(1, dt * 9);
    s.vel.set(Math.sin(s.yaw) * s.speedH, 0, Math.cos(s.yaw) * s.speedH);
    this.pos.addScaledVector(s.vel, dt); s.sprinting = s.speedH > 4;
    return d;
  }
  halt(dt) { const s = this.s; s.speedH += (0 - s.speedH) * Math.min(1, dt * 12); s.vel.set(0, 0, 0); s.turnRate = 0; s.sprinting = false; }
  swat() { this.s.pawSide = -this.s.pawSide; this.s.events.push({ type: 'paw' }); }
  render(dt) { this.rig.update(dt, this.s, this.pos, this.s.yaw, this.look, this.world); this.s.events.length = 0; }
}

export class Cats {
  /** api: { say(agent,text,sec), toast(text) } */
  constructor(scene, world, cat, npcs, api) {
    this.cat = cat; this.npcs = npcs; this.api = api; this.events = []; this.threat = null;
    this.stats = { wins: 0, losses: 0, greets: 0 };
    this.rival = new CatNpc(scene, world, 2.5, -12.2, 'Smoluch', { orange: 0x2a2623, dark: 0x171514, cream: 0x34302c, eye: 0xf2c43d });
    this.rival.terr = new THREE.Vector3(2.5, 0, -12.2); this.rival.terrR = 4.2;
    this.buddy = new CatNpc(scene, world, 7.2, 8.6, 'Łatka', { orange: 0xe9e4da, dark: 0x8a8580, cream: 0xffffff, eye: 0x6fb7e9 });
    this.list = [this.rival, this.buddy];
    this.fight = null; // { me, him }
    this._t = new THREE.Vector3();
  }

  /** Tekst stanu pojedynku do podpowiedzi. */
  status() { const f = this.fight; if (!f) return ''; const dots = (n) => '●'.repeat(3 - n) + '○'.repeat(n); return `Pojedynek  Rudy ${dots(f.me)}  ${dots(f.him)} Smoluch`; }

  update(dt) {
    const c = this.cat; let paw = null, meow = false; this.hissNow = false;
    for (const ev of c.events) { if (ev._cats) continue; ev._cats = true; if (ev.type === 'paw') paw = ev; if (ev.type === 'meow') meow = true; if (ev.type === 'hiss') this.hissNow = true; }
    this.updateRival(dt, paw); this.updateBuddy(dt, meow);
    // koty nie wchodzą w siebie
    for (const k of this.list) { const d = k.dist(c.pos); if (d < 0.3 && d > 1e-3 && Math.abs(c.pos.y - k.pos.y) < 0.3) { k.pos.x += (k.pos.x - c.pos.x) / d * (0.3 - d); k.pos.z += (k.pos.z - c.pos.z) / d * (0.3 - d); } }
  }

  updateRival(dt, paw) {
    const r = this.rival, c = this.cat, s = r.s, d = r.dist(c.pos); r.t -= dt;
    const inTerr = Math.hypot(c.pos.x - r.terr.x, c.pos.z - r.terr.z) < r.terrR + 1 && c.pos.y < 0.8;
    r.look = d < 6 ? this._t.set(c.pos.x, c.pos.y + 0.2, c.pos.z) : null;
    r.rig.archT = r.state === 'warn' || r.state === 'fight'; r.bubbleY = 0.5; this.buddy.bubbleY = 0.5;
    this.threat = (r.state === 'warn' || r.state === 'fight') && d < 3 ? r : null;
    // moja łapa trafia rywala
    r.inv = Math.max(0, (r.inv || 0) - dt);
    if (paw && d < 0.7 && r.inv <= 0 && (r.state === 'fight' || r.state === 'warn') && Math.abs(angDiff(c.yaw, Math.atan2(r.pos.x - c.pos.x, r.pos.z - c.pos.z))) < 1.1) {
      if (!this.fight) this.fight = { me: 0, him: 0 };
      this.fight.him++; r.state = 'fight'; r.stagger = 0.35; r.wind = 0; r.inv = 0.8; r.cool = 0.25; // po trafieniu odskakuje i zaraz oddaje this.events.push({ type: 'hit', pos: r.pos.clone() });
      if (this.fight.him >= 3) { this.fight = null; r.state = 'flee'; r.t = 45; this.stats.wins++; this.api.say(r, 'Miauuu!', 1.5); this.api.toast('Smoluch zwiewa. To teraz twoje podwórko'); this.events.push({ type: 'win' }); }
    }
    // syk: przy ostrzeganiu rywal czasem odpuszcza, w walce na chwilę się waha
    if (this.hissNow && d < 3.5) {
      if (r.state === 'warn') { if (Math.random() < 0.45) { r.state = 'backoff'; r.t = 10; this.api.say(r, '…', 1.2); this.api.toast('Smoluch spuścił z tonu'); this.stats.stared = (this.stats.stared || 0) + 1; } else r.t = 0; }
      else if (r.state === 'fight') { r.cool = Math.max(r.cool, 0.9); r.wind = 0; }
    }
    switch (r.state) {
      case 'backoff': { const ax = r.pos.x - c.pos.x, az = r.pos.z - c.pos.z, al = Math.hypot(ax, az) || 1; if (d < 4) r.goto(this._t.set(r.pos.x + ax / al * 2, 0, r.pos.z + az / al * 2), dt, 1.6, 0.2); else r.halt(dt); if (r.t <= 0) { r.state = 'roam'; r.t = 0; } break; }
      case 'roam':
        if (r.t <= 0) { const a = rnd(0, 6.28), q = rnd(0.5, r.terrR - 0.8); r.dest.set(r.terr.x + Math.cos(a) * q, 0, r.terr.z + Math.sin(a) * q); r.t = rnd(9, 22); }
        r.goto(r.dest, dt, 1.1, 0.25);
        if (inTerr && d < 5) { r.state = 'warn'; r.t = 2.6; this.api.say(r, 'Fffff!', 1.6); this.events.push({ type: 'hiss' }); }
        break;
      case 'warn':
        r.halt(dt); r.face(c.pos, dt);
        if (!inTerr || d > 6.5) { r.state = 'roam'; r.t = 2; }
        else if (r.t <= 0 || d < 1.2) { r.state = 'fight'; this.fight = this.fight || { me: 0, him: 0 }; r.wind = 0; r.cool = 0.6; this.api.say(r, 'Mrrrauuu!', 1.4); this.events.push({ type: 'yowl' }); }
        break;
      case 'fight': {
        if (r.stagger > 0) { r.stagger -= dt; r.goto(this._t.set(r.pos.x - Math.sin(s.yaw), 0, r.pos.z - Math.cos(s.yaw)), dt, 0, 9); r.pos.x -= Math.sin(s.yaw) * 1.6 * dt; r.pos.z -= Math.cos(s.yaw) * 1.6 * dt; break; }
        if (d > 0.6) r.goto(c.pos, dt, 3.2, 0.55); else { r.halt(dt); r.face(c.pos, dt, 12); }
        r.cool -= dt;
        if (r.wind > 0) { // zamach: widać uniesioną łapę, jest chwila na odskok
          r.wind -= dt;
          if (r.wind <= 0) {
            r.swat(); r.cool = rnd(0.7, 1.2);
            if (d < 0.75 && Math.abs(c.pos.y - r.pos.y) < 0.35 && !c.busy) {
              this.fight.me++; this.events.push({ type: 'ouch' });
              if (this.fight.me >= 3) { this.fight = null; this.npcs.shove(r.pos, 6, 4.2); r.state = 'win'; r.t = 6; this.stats.losses++; this.api.toast('Dostałeś lanie od Smolucha'); }
              else this.npcs.shove(r.pos, 2.6, 2.2);
            }
          }
        } else if (r.cool <= 0 && d < 0.85) r.wind = 0.38;
        if (d > 8 || (!inTerr && d > 4)) { r.state = 'roam'; r.t = 1; this.fight = null; this.api.toast('Smoluch odpuścił'); }
        break;
      }
      case 'flee': {
        const ax = r.pos.x - c.pos.x, az = r.pos.z - c.pos.z, al = Math.hypot(ax, az) || 1;
        if (d < 9) r.goto(this._t.set(THREE.MathUtils.clamp(r.pos.x + ax / al * 4, -28, 28), 0, THREE.MathUtils.clamp(r.pos.z + az / al * 4, -28, 28)), dt, 6.2, 0.3); else r.halt(dt);
        if (r.t <= 0) { r.state = 'roam'; r.t = 0; }
        break;
      }
      case 'win': r.halt(dt); if (r.t <= 0) { r.state = 'roam'; r.t = 0; } break;
    }
  }

  updateBuddy(dt, meow) {
    const b = this.buddy, c = this.cat, d = b.dist(c.pos); b.t -= dt;
    b.look = d < 5 ? this._t.set(c.pos.x, c.pos.y + 0.2, c.pos.z) : null;
    if (this.hissNow && d < 3 && (b.state === 'greet' || b.state === 'follow')) { b.state = 'rest'; b.t = 20; b.greeted = false; this.api.say(b, 'Miau?', 1.4); }
    switch (b.state) {
      case 'roam':
        if (b.dist(b.home) > 0.4) b.goto(b.home, dt, 1.2, 0.3); else b.halt(dt);
        if ((d < 3 && c.speedH < 3 && c.pos.y < 0.5) || (meow && d < 9)) { b.state = 'greet'; b.t = 8; }
        break;
      case 'greet':
        if (d > 0.42) b.goto(c.pos, dt, 2.4, 0.38); else { b.halt(dt); b.face(c.pos, dt); if (!b.greeted) { b.greeted = true; this.stats.greets++; this.api.say(b, 'Mrrau', 1.6); this.events.push({ type: 'purr' }); b.state = 'follow'; b.t = 16; } }
        if (b.t <= 0) { b.state = 'roam'; b.greeted = false; }
        break;
      case 'follow':
        if (d > 1.3) b.goto(c.pos, dt, Math.min(5.5, 1.5 + d), 1.1); else b.halt(dt);
        if (b.t <= 0 || d > 16 || this.fight) { b.state = 'rest'; b.t = 25; b.greeted = false; }
        break;
      case 'rest':
        if (b.dist(b.home) > 0.4) b.goto(b.home, dt, 1.4, 0.3); else b.halt(dt);
        if (b.t <= 0) b.state = 'roam';
        break;
    }
  }

  render(dt) { for (const k of this.list) k.render(dt); }
}
