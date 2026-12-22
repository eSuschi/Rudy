// Inne koty: czarny rywal pilnujący terytorium (syczenie, pojedynek na łapy) i łaciata kumpelka.
import * as THREE from 'three';
import { RAPIER, QF } from './physics.js';
import { CatRig } from './catrig.js';

const rnd = (a, b) => a + Math.random() * (b - a);
const HP = 5; // ile ciosów wytrzymuje każdy kot w pojedynku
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
  /** Odskok: krótki lot po paraboli. */
  hop(vy, vx = 0, vz = 0) { this.airT = true; this.vy = vy; this.hx = vx; this.hz = vz; }
  phys(dt) {
    if (!this.airT) return;
    this.vy -= 22 * dt; this.pos.y += this.vy * dt; this.pos.x += this.hx * dt; this.pos.z += this.hz * dt; this.s.vel.y = this.vy; this.s.grounded = false;
    if (this.pos.y <= 0) { this.pos.y = 0; this.airT = false; this.s.grounded = true; this.s.vel.y = 0; this.s.events.push({ type: 'land', impact: 4 }); }
  }
  /** Poza i nastrój na tę klatkę. */
  fx(o = {}) { const r = this.rig; r.puffT = !!o.puff; r.lashT = !!o.lash; r.cowerT = !!o.cower; r.tailUpT = !!o.tailUp; r.buntT = !!o.bunt; r.boxT = !!o.box; r.bowT = !!o.bow; r.rollT = !!o.roll; r.spinT = o.spin || 0; r.kickT = !!o.kick; r.archT = !!o.arch; }
  /** Krąż wokół punktu, bokiem do niego. */
  orbit(c, R, dir, speed, dt) { const a = Math.atan2(this.pos.z - c.z, this.pos.x - c.x) + dir * 0.7; this.goto(_o.set(c.x + Math.cos(a) * R, 0, c.z + Math.sin(a) * R), dt, speed, 0.05); }
  render(dt) { this.rig.update(dt, this.s, this.pos, this.s.yaw, this.look, this.world); this.s.events.length = 0; }
}
const _o = new THREE.Vector3();

export class Cats {
  /** api: { say(agent,text,sec), toast(text) } */
  constructor(scene, world, cat, npcs, api) {
    this.cat = cat; this.npcs = npcs; this.api = api; this.events = []; this.threat = null;
    this.stats = { wins: 0, losses: 0, greets: 0 };
    this.rival = new CatNpc(scene, world, -20, -17, 'Smoluch', { orange: 0x2a2623, dark: 0x171514, cream: 0x34302c, locket: 0xe9e4da, eye: 0xf2c43d, pattern: 'solid' });
    this.rival.terr = new THREE.Vector3(-20, 0, -17); this.rival.terrR = 5; // otwarty róg podwórka: walkę dobrze widać
    this.buddy = new CatNpc(scene, world, 7.2, 8.6, 'Łatka', { orange: 0xe9e4da, dark: 0x8a8580, cream: 0xffffff, eye: 0x6fb7e9, pattern: 'patch' });
    this.list = [this.rival, this.buddy];
    this.fight = null; // { me, him }
    this._t = new THREE.Vector3();
  }

  /** Tekst stanu pojedynku do podpowiedzi. */
  status() {
    const f = this.fight; if (!f) return '';
    if (this.clinch) return `Kotłowanina! Klep łapą!  ${'■'.repeat(Math.round(Math.max(0, this.clinch.m) * 8)).padEnd(8, '□')}`;
    return this.fights < 3 ? 'Bij, gdy podnosi łapę albo po uniku (Skok)' : '';
  }
  /** Gracz klepie łapą w kotłowaninie. */
  /** Siły do paska pojedynku: [Rudy, Smoluch] albo null. */
  hp() { const f = this.fight; return f ? [HP - f.me, HP - f.him] : null; }
  /** Unik: odskok w tył, przez chwilę ciosy rywala nie dochodzą. */
  dodge() {
    const c = this.cat, r = this.rival; if (!this.fight || this.clinch || !c.grounded || c.busy) return false;
    const [vx, vz] = this.away({ pos: c.pos }, r.pos, 2.5);
    c.mode = 'air'; c.grounded = false; c.ballistic = false; c.pouncing = false; c.sinceGround = 1; c.stalk = false; c.vel.set(vx, 2.7, vz);
    this.dodgeT = 0.5; this.events.push({ type: 'dodge' }); return true;
  }
  mash() { if (this.clinch) { this.clinch.m += 0.085; this.events.push({ type: 'mash' }); } }

  update(dt) {
    const c = this.cat; let paw = null, meow = false; this.hissNow = false;
    this.dodgeT = Math.max(0, (this.dodgeT || 0) - dt);
    let hitNow = false; if (this.pawWait > 0) { this.pawWait -= dt; if (this.pawWait <= 0) hitNow = true; } // cios dochodzi chwilę po naciśnięciu, razem z łapą
    for (const ev of c.events) { if (ev._cats) continue; ev._cats = true; if (ev.type === 'paw') { paw = ev; this.pawWait = 0.13; } if (ev.type === 'meow') meow = true; if (ev.type === 'hiss') this.hissNow = true; }
    for (const k of this.list) k.phys(dt);
    this.updateRival(dt, hitNow); this.updateBuddy(dt, meow, paw);
    // koty nie wchodzą w siebie
    if (!this.clinch) for (const k of this.list) { const d = k.dist(c.pos), min = k === this.rival && this.fight ? 0.7 : 0.3; if (d < min && d > 1e-3 && Math.abs(c.pos.y - k.pos.y) < 0.3) { k.pos.x += (k.pos.x - c.pos.x) / d * (min - d); k.pos.z += (k.pos.z - c.pos.z) / d * (min - d); } }
  }

  /** Punkt dla jednej ze stron. Zwraca true, gdy to koniec pojedynku. */
  point(who, n = 1) {
    const f = this.fight, r = this.rival; if (!f) return false; f[who] += n;
    if (f.him >= HP) { this.fight = null; r.state = 'flee'; r.t = 45; this.stats.wins++; this.api.say(r, 'Miauuu!', 1.5); this.api.toast('Smoluch zwiewa. To teraz twoje podwórko'); this.events.push({ type: 'win' }); return true; }
    if (f.me >= HP) { this.fight = null; this.npcs.shove(r.pos, 6, 4.2); r.state = 'chase'; r.t = 2.2; this.stats.losses++; this.api.toast('Dostałeś lanie od Smolucha'); return true; }
    return false;
  }
  away(k, from, v) { const ax = k.pos.x - from.x, az = k.pos.z - from.z, al = Math.hypot(ax, az) || 1; return [ax / al * v, az / al * v]; }

  startClinch() {
    const r = this.rival, c = this.cat;
    this.clinch = { t: 0, m: 0.5, x: c.pos.x, z: c.pos.z, y: c.pos.y, a: Math.atan2(r.pos.z - c.pos.z, r.pos.x - c.pos.x), fur: 0 };
    this.fight.clinched = true; this.pawWait = 0; c.startBusy('clinch', 6); this.api.say(r, 'MRRRAAAU!', 1.6); this.events.push({ type: 'yowl' });
  }
  updateClinch(dt) {
    const k = this.clinch, r = this.rival, c = this.cat;
    k.t += dt; k.a += 7.5 * dt; k.m -= 0.19 * dt; k.fur -= dt;
    // kłębek: Rudy w środku, Smoluch owinięty wokół niego, oba koty się turlają i kopią tylnymi łapami
    c.pos.set(k.x, k.y, k.z); c.vel.set(0, 0, 0); c.grounded = true; c.mode = 'ground'; c.yaw = k.a + Math.PI / 2; c.busyT = 2;
    c.body.setNextKinematicTranslation({ x: k.x, y: k.y + 0.2, z: k.z });
    r.pos.set(k.x + Math.cos(k.a) * 0.15, k.y, k.z + Math.sin(k.a) * 0.15); r.s.yaw = k.a - Math.PI / 2; r.s.speedH = 0; r.s.vel.set(0, 0, 0);
    r.fx({ spin: 10, kick: true, puff: true });
    if (k.fur <= 0) { k.fur = 0.2; this.events.push({ type: 'fur', pos: new THREE.Vector3(k.x, k.y + 0.15, k.z), color: Math.random() < 0.5 ? 0x2a2623 : 0xe07a2a }); }
    if (k.m >= 1 || k.m <= 0 || k.t > 4.5) {
      const won = k.m > 0.5; this.clinch = null; c.busyT = 0; r.pos.y = 0;
      const [vx, vz] = this.away(r, c.pos, 2.6);
      if (won) { this.stats.clinchWins = (this.stats.clinchWins || 0) + 1; this.events.push({ type: 'hit', pos: r.pos.clone() }); r.rig.flinch(1); r.hop(3.2, vx, vz); r.inv = 0.8; r.move = 'hop'; r.mt = 0.6; r.stun = 0; r.combo = 0; this.point('him', 2); }
      else { this.events.push({ type: 'ouch' }); if (!this.point('me', 2)) { this.npcs.shove(r.pos, 3.4, 2.8); r.move = 'orbit'; r.mt = 1.2; r.dir = 1; } }
    }
  }

  updateRival(dt, paw) {
    const r = this.rival, c = this.cat, s = r.s, d = r.dist(c.pos); r.t -= dt;
    r.bubbleY = 0.5; this.buddy.bubbleY = 0.5;
    if (this.clinch) { this.threat = r; r.look = null; this.updateClinch(dt); return; }
    const inTerr = Math.hypot(c.pos.x - r.terr.x, c.pos.z - r.terr.z) < r.terrR + 1 && c.pos.y < 0.8;
    r.look = d < 6 ? this._t.set(c.pos.x, c.pos.y + 0.2, c.pos.z) : null;
    const hostile = r.state === 'stare' || r.state === 'circle' || r.state === 'fight';
    this.threat = hostile && d < 3.5 ? r : null;
    const begin = () => { if (!this.fight) this.fights = (this.fights || 0) + 1; r.state = 'fight'; r.stun = 0; r.combo = 0; this.fight = this.fight || { me: 0, him: 0 }; r.move = 'close'; r.mt = 0; this.api.say(r, 'Mrrrauuu!', 1.4); this.events.push({ type: 'yowl' }); };
    // moja łapa trafia rywala. Pierwszy cios go zatrzymuje (jest czas na drugi), drugi z rzędu odrzuca.
    r.inv = Math.max(0, (r.inv || 0) - dt); r.comboT = (r.comboT || 0) - dt; if (r.comboT <= 0) r.combo = 0;
    if (paw && d < 1.0 && r.inv <= 0 && hostile && !r.airT && Math.abs(c.pos.y - r.pos.y) < 0.4 && Math.abs(angDiff(c.yaw, Math.atan2(r.pos.x - c.pos.x, r.pos.z - c.pos.z))) < 1.2) {
      if (!this.fight) { this.fight = { me: 0, him: 0 }; this.fights = (this.fights || 0) + 1; }
      const counter = r.state === 'fight' && (r.move === 'swat' || r.move === 'box'); // trafiony w trakcie zamachu
      // gdy Smoluch jest czujny, zbija cios łapą i od razu oddaje. Otwiera się przy zamachu, po chybieniu i gdy jest trafiony.
      const easy = (this.fights || 0) < 3; // pierwsze dwa pojedynki są łagodniejsze: nauka
      if (r.state === 'fight' && !counter && !(r.stun > 0) && Math.random() < (easy ? 0.55 : r.move === 'guard' ? 1 : 0.8)) {
        r.swat(); c.pawT = easy ? -0.15 : -0.3; r.move = 'swat'; r.mt = easy ? 0.5 : 0.3; if ((this.stats.parried || 0) < 3) this.api.toast('Zbił cios! Poczekaj, aż sam podniesie łapę, albo zrób unik'); r.stun = 0; this.stats.parried = (this.stats.parried || 0) + 1;
        this.events.push({ type: 'parry', pos: new THREE.Vector3((r.pos.x + c.pos.x) / 2, c.pos.y + 0.2, (r.pos.z + c.pos.z) / 2) }); return this.updateRivalTail(dt);
      }
      r.state = 'fight'; r.rig.flinch(1); r.combo = (r.combo || 0) + 1; r.comboT = 1.0;
      this.events.push({ type: 'hit', pos: new THREE.Vector3((r.pos.x + c.pos.x) / 2, c.pos.y + 0.2, (r.pos.z + c.pos.z) / 2), big: r.combo >= 2 || counter });
      if (counter) { this.stats.counters = (this.stats.counters || 0) + 1; this.events.push({ type: 'counter' }); }
      if (r.combo >= 2) { const [vx, vz] = this.away(r, c.pos, 2.8); r.hop(2.8, vx, vz); r.move = 'hop'; r.mt = 0.7; r.stun = 0; r.inv = 0.7; r.combo = 0; }
      else { r.stun = counter ? 0.85 : 0.6; r.inv = 0.15; r.move = 'close'; }
      if (this.point('him')) return;
    }
    // syk: przy grożeniu rywal czasem odpuszcza, w walce na chwilę się waha
    if (this.hissNow && d < 3.5) {
      if (r.state === 'stare' || r.state === 'circle') { if (Math.random() < 0.45) { r.state = 'backoff'; r.t = 10; this.api.say(r, '…', 1.2); this.api.toast('Smoluch spuścił z tonu'); this.stats.stared = (this.stats.stared || 0) + 1; } else begin(); }
      else if (r.state === 'fight' && (r.move === 'close' || r.move === 'orbit')) { r.move = 'orbit'; r.mt = 1.1; r.dir = r.dir || 1; }
    }
    switch (r.state) {
      case 'backoff': { r.fx({ lash: true }); const [vx, vz] = this.away(r, c.pos, 2); if (d < 4) r.goto(this._t.set(r.pos.x + vx, 0, r.pos.z + vz), dt, 1.6, 0.2); else r.halt(dt); if (r.t <= 0) { r.state = 'roam'; r.t = 0; } break; }
      case 'roam':
        r.fx(); r.rig.pawHigh = false;
        if (r.t <= 0) { const a = rnd(0, 6.28), q = rnd(0.5, r.terrR - 0.8); r.dest.set(r.terr.x + Math.cos(a) * q, 0, r.terr.z + Math.sin(a) * q); r.t = rnd(9, 22); }
        r.goto(r.dest, dt, 1.1, 0.25);
        if (inTerr && d < 5) { r.state = 'stare'; r.t = 1.5; this.api.say(r, 'Fffff!', 1.6); this.events.push({ type: 'hiss' }); }
        break;
      case 'stare': // sztywno, na wprost, wbity wzrok, ogon bije na boki
        r.fx({ puff: true, lash: true }); r.halt(dt); r.face(c.pos, dt);
        if (!inTerr || d > 6.5) { r.state = 'roam'; r.t = 2; }
        else if (d < 0.95) begin();
        else if (r.t <= 0) { r.state = 'circle'; r.t = rnd(3.2, 4.4); r.dir = Math.random() < 0.5 ? 1 : -1; r.yowlT = 0.2; }
        break;
      case 'circle': // bokiem, koci grzbiet, nastroszony: obchodzi intruza i zawodzi coraz głośniej
        r.fx({ puff: true, lash: true, arch: true });
        if (d > 1.7) r.goto(c.pos, dt, 1.3, 1.4); else r.orbit(c.pos, 1.35, r.dir, 0.9, dt);
        r.yowlT -= dt; if (r.yowlT <= 0) { r.yowlT = 1.7; this.api.say(r, r.t > 2 ? 'Mrrrrr…' : 'Mrrrrauuuu…', 1.4); this.events.push({ type: 'growl', k: r.t > 2 ? 0 : 1 }); }
        if (!inTerr || d > 6.5) { r.state = 'roam'; r.t = 2; }
        else if (r.t <= 0 || d < 0.95) begin();
        break;
      case 'fight': {
        r.rig.pawHigh = true;
        if (!this.fight) this.fight = { me: 0, him: 0 };
        if (r.stun > 0) { // trafiony: zatacza się w tył, skulony, nie atakuje
          r.stun -= dt; r.fx({ puff: true, cower: true }); r.halt(dt); r.face(c.pos, dt, 6);
          const [vx, vz] = this.away(r, c.pos, 0.5); if (d < 0.95) { r.pos.x += vx * dt; r.pos.z += vz * dt; }
          break;
        }
        r.fx({ puff: true, lash: true, box: r.move === 'box' || r.move === 'feint' || r.move === 'swat', arch: r.move === 'orbit' });
        r.mt -= dt;
        const strike = () => { // cios dochodzi, jeśli Rudy nie odskoczył
          r.swat();
          if (this.dodgeT > 0) { this.stats.dodges = (this.stats.dodges || 0) + 1; this.events.push({ type: 'dodged' }); r.stun = 1.15; r.move = 'close'; return false; }
          if (d < 1.0 && Math.abs(c.pos.y - r.pos.y) < 0.35 && !c.busy) { this.events.push({ type: 'ouch' }); if (this.point('me')) return true; this.npcs.shove(r.pos, 1.9, 1.7); }
          return false;
        };
        if (r.move === 'close') {
          if (d > 0.86) r.goto(c.pos, dt, 3.4, 0.8);
          else {
            r.halt(dt); const q = Math.random();
            if (this.fight.me + this.fight.him >= 3 && !this.fight.clinched && c.grounded && !c.busy && c.pos.y < 0.3 && q < 0.6) { this.startClinch(); break; }
            r.move = 'guard'; r.mt = rnd(0.25, 0.6); // najpierw czujnie stoi z uniesioną łapą
          }
        } else if (r.move === 'guard') {
          r.halt(dt); r.face(c.pos, dt, 12); if (d > 1.3) r.move = 'close';
          else if (r.mt <= 0) { const q = Math.random(); if (q < 0.2) { r.move = 'feint'; r.mt = 0.32; } else if (q < 0.55) { r.move = 'box'; r.mt = 1.2; r.n = 2; } else { r.move = 'swat'; r.mt = 0.42; } }
        } else if (r.move === 'feint') { // markuje cios i odskakuje w bok
          r.halt(dt); r.face(c.pos, dt, 12); if (r.mt <= 0) { r.move = 'orbit'; r.mt = rnd(0.5, 0.9); r.dir = Math.random() < 0.5 ? 1 : -1; }
        } else if (r.move === 'swat') { // zamach: widać uniesioną łapę, jest chwila na unik albo kontrę
          r.halt(dt); r.face(c.pos, dt, 12);
          if (r.mt <= 0) { if (strike()) break; if (r.stun <= 0) { r.move = 'hop'; r.mt = 0.45; const [vx, vz] = this.away(r, c.pos, 2.0); r.hop(2.1, vx, vz); } }
        } else if (r.move === 'box') { // staje na tylnych łapach i wali dwa razy
          r.halt(dt); r.face(c.pos, dt, 12);
          if ((r.n === 2 && r.mt <= 0.7) || (r.n === 1 && r.mt <= 0.32)) { r.n--; if (strike()) break; if (r.stun > 0) break; }
          if (r.mt <= 0) { r.move = 'hop'; r.mt = 0.45; const [vx, vz] = this.away(r, c.pos, 2.0); r.hop(2.1, vx, vz); }
        } else if (r.move === 'hop') {
          if (!r.airT) { r.halt(dt); r.face(c.pos, dt, 12); if (r.mt <= 0) { r.move = 'orbit'; r.mt = rnd(0.6, 1.3); r.dir = Math.random() < 0.5 ? 1 : -1; } }
        } else { // orbit: krąży bokiem i szuka okazji
          if (d > 1.6) r.goto(c.pos, dt, 2.2, 1.3); else r.orbit(c.pos, 1.15, r.dir, 1.5, dt);
          if (r.mt <= 0) r.move = 'close';
        }
        if (this.fight && r.state === 'fight' && (d > 8 || (!inTerr && d > 4))) { r.state = 'roam'; r.t = 1; this.fight = null; this.api.toast('Smoluch odpuścił'); }
        break;
      }
      case 'flee': { // przegrany: ucieka, a potem trzyma się z daleka, skulony, uszy płasko
        const [vx, vz] = this.away(r, c.pos, 4);
        if (d < 9) { r.fx({ cower: d > 5 }); r.goto(this._t.set(THREE.MathUtils.clamp(r.pos.x + vx, -28, 28), 0, THREE.MathUtils.clamp(r.pos.z + vz, -28, 28)), dt, d < 5 ? 6.2 : 2.2, 0.3); }
        else { r.fx({ cower: d < 13 }); r.halt(dt); r.face(c.pos, dt, 4); }
        if (r.t <= 0) { r.state = 'roam'; r.t = 0; }
        break;
      }
      case 'chase': // zwycięzca przegania przegranego
        r.fx({ puff: true }); if (d > 1.1) r.goto(c.pos, dt, 5.2, 1); else r.halt(dt);
        if (r.t <= 0 || !inTerr) { r.state = 'win'; r.t = 5; }
        break;
      case 'win': r.fx({ tailUp: true }); r.halt(dt); if (r.t <= 0) { r.state = 'roam'; r.t = 0; } break;
    }
  }

  updateRivalTail() {}

  updateBuddy(dt, meow, paw) {
    const b = this.buddy, c = this.cat, d = b.dist(c.pos); b.t -= dt;
    b.look = d < 5 ? this._t.set(c.pos.x, c.pos.y + 0.2, c.pos.z) : null;
    const busy = !!this.fight || !!this.clinch;
    if (this.hissNow && d < 3 && b.state !== 'roam' && b.state !== 'rest') { b.state = 'rest'; b.t = 20; b.greeted = false; this.api.say(b, 'Miau?', 1.4); }
    // pacnięcie: leżąca na grzbiecie kopie łapami, inaczej bierze to za zaczepkę do gonitwy
    if (paw && d < 0.6 && !b.airT && Math.abs(angDiff(c.yaw, Math.atan2(b.pos.x - c.pos.x, b.pos.z - c.pos.z))) < 1.1) {
      if (b.state === 'roll') { b.kick = 0.9; this.events.push({ type: 'play' }); }
      else if (b.state === 'follow' || b.state === 'wait' || b.state === 'bunt' || b.state === 'bow') { const [vx, vz] = this.away(b, c.pos, 1.6); b.hop(2.4, vx, vz); b.state = 'bow'; b.t = 0.7; this.events.push({ type: 'play' }); }
    }
    switch (b.state) {
      case 'roam':
        b.fx();
        if (b.dist(b.home) > 0.4) b.goto(b.home, dt, 1.2, 0.3); else b.halt(dt);
        if ((d < 3 && c.speedH < 3 && c.pos.y < 0.5) || (meow && d < 9)) { b.state = 'greet'; b.t = 8; }
        break;
      case 'greet': // idzie z ogonem do góry
        b.fx({ tailUp: true });
        if (d > 0.42) b.goto(c.pos, dt, 2.4, 0.38); else { b.halt(dt); b.state = 'bunt'; b.t = 2.4; this.stats.greets++; this.api.say(b, 'Mrrau', 1.6); this.events.push({ type: 'purr' }); }
        if (b.t <= 0) b.state = 'roam';
        break;
      case 'bunt': // ociera się łbem
        b.fx({ bunt: true, tailUp: true }); if (d > 0.5) b.goto(c.pos, dt, 1.2, 0.4); else { b.halt(dt); b.face(c.pos, dt, 6); }
        if (b.t <= 0) { b.state = 'follow'; b.t = 40; b.playT = rnd(3, 5); }
        break;
      case 'follow':
        b.fx({ tailUp: d < 3 });
        if (d > 1.3) b.goto(c.pos, dt, Math.min(5.5, 1.5 + d), 1.1); else { b.halt(dt); b.face(c.pos, dt, 5); }
        b.playT -= dt;
        if (b.playT <= 0 && d < 2.2 && c.speedH < 2.5 && !busy && c.pos.y < 0.4) {
          if (c.speedH < 0.05 && Math.random() < 0.5) { b.state = 'roll'; b.t = 5.5; b.kick = 0; this.api.say(b, 'Mrrr', 1.4); }
          else { b.state = 'bow'; b.t = 0.9; }
        }
        if (b.t <= 0 || d > 16 || busy) { b.state = 'rest'; b.t = 25; }
        break;
      case 'bow': // przód nisko, zad w górze, ogon lata: zaproszenie do zabawy
        b.fx({ bow: true, tailUp: true, lash: true }); if (!b.airT) { b.halt(dt); b.face(c.pos, dt, 10); }
        if (b.t <= 0 && !b.airT) {
          let dir = Math.atan2(b.pos.x - c.pos.x, b.pos.z - c.pos.z); for (const o of [0, 0.9, -0.9, 1.8, -1.8, 3.1]) if (b.clear(dir + o, 3.6)) { dir += o; break; }
          b.dest.set(THREE.MathUtils.clamp(b.pos.x + Math.sin(dir) * 3.5, -27, 27), 0, THREE.MathUtils.clamp(b.pos.z + Math.cos(dir) * 3.5, -27, 27));
          b.state = 'dart'; b.t = 1.6; this.api.say(b, 'Miau!', 1.2); if (!this.toldPlay) { this.toldPlay = true; this.api.toast('Łatka chce się ganiać. Dogoń ją'); }
        }
        break;
      case 'dart':
        b.fx({ tailUp: true }); if (b.goto(b.dest, dt, 5.6, 0.3) < 0.4 || b.t <= 0) { b.state = 'wait'; b.t = 4.5; }
        break;
      case 'wait': // czeka przyczajona, aż ją dogonisz
        b.fx({ bow: Math.sin(b.t * 5) > 0.2, lash: true }); b.halt(dt); b.face(c.pos, dt, 8);
        if (d < 1.0 && !busy) { this.stats.plays = (this.stats.plays || 0) + 1; this.events.push({ type: 'play' }); b.hop(2.8); b.state = 'follow'; b.t = 40; b.playT = rnd(1.5, 3); }
        else if (b.t <= 0) { b.state = 'follow'; b.t = 30; b.playT = rnd(6, 10); }
        break;
      case 'roll': // wywala się na grzbiet
        b.kick = Math.max(0, (b.kick || 0) - dt); b.fx({ roll: true, kick: b.kick > 0 }); b.halt(dt);
        if (b.t <= 0 || d > 3 || busy) { b.state = 'follow'; b.t = 30; b.playT = rnd(5, 9); }
        break;
      case 'rest':
        b.fx();
        if (b.dist(b.home) > 0.4) b.goto(b.home, dt, 1.4, 0.3); else b.halt(dt);
        if (b.t <= 0) b.state = 'roam';
        break;
    }
  }

  render(dt) { for (const k of this.list) { const near = k.dist(this.cat.pos) < 75; k.rig.group.visible = near; if (near) k.render(dt); else k.s.events.length = 0; } } // daleko: nie rysuj i nie animuj
}
