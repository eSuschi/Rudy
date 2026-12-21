// Kontroler ruchu kota: chodzenie, skoki, celowany skok, wciąganie na krawędź,
// wspinaczka, skok łowiecki, pacnięcie łapą. Czysta symulacja (bez rysowania).
import * as THREE from 'three';
import { RAPIER, G_WORLD, G_PROP, G_CAT, cg, QF, SIM_DT } from './physics.js';

export const TUNE = {
  walk: 1.0, trot: 2.3, sprint: 7.5, stalk: 0.75,
  accel: 26, decel: 34, airAccel: 9,
  gravity: 22, maxFall: 26,
  jumpV: 7.55, jumpCutV: 3.0, coyote: 0.1, buffer: 0.12,
  chargeMin: 0.16,
  leapMaxVy: 9.6, leapMaxVh: 7.2, leapRange: 6,
  turn: 14, turnSprint: 9,
  pounceRange: 4.2, pounceSpeed: 8.5,
  mantleTime: 0.2,
  pawCooldown: 0.32,
  climb: 1.5, climbFast: 2.5, climbSide: 1.1,
};

const HALF_H = 0.05, RADIUS = 0.13, SKIN = 0.02;
export const CAT_FEET = HALF_H + RADIUS + SKIN; // środek kapsuły nad stopami
const CAT_GROUPS = cg(G_CAT, G_WORLD | G_PROP);
const WALL_GAP = RADIUS + SKIN + 0.012;

function groundBelow(world, p, exclude) {
  const hit = world.castRay(new RAPIER.Ray({ x: p.x, y: p.y + 0.12, z: p.z }, { x: 0, y: -1, z: 0 }), 0.3, true, QF.NO_DYNAMIC | QF.NO_SENSORS, undefined, exclude);
  return hit ? p.y + 0.12 - hit.timeOfImpact : null;
}
const NONE = new Set();
function angDiff(a, b) { let d = (b - a) % (Math.PI * 2); if (d > Math.PI) d -= Math.PI * 2; if (d < -Math.PI) d += Math.PI * 2; return d; }

export class Cat {
  /** climbable: Set uchwytów brył, po których kot się wspina (drzewa, płoty). */
  constructor(world, spawn, yaw = 0, climbable = new Set()) {
    this.world = world; this.climbable = climbable;
    this.pos = spawn.clone();        // pozycja stóp
    this.prevPos = spawn.clone();
    this.vel = new THREE.Vector3();
    this.yaw = yaw; this.prevYaw = yaw;
    this.mode = 'air';               // ground | air | charge | mantle | climb
    this.grounded = false;
    this.stalk = false; this.sprinting = false;
    this.charge = 0; this.chargeT = 0;
    this.aim = new THREE.Vector3(); this.hasAim = false;
    this.ballistic = false; this.pouncing = false; this.pounceTarget = null; this.pounceT = 0;
    this.sinceGround = 1; this.jumpBuffer = 0; this.jumpHeld = false;
    this.speedH = 0; this.turnRate = 0;
    this.wallN = new THREE.Vector3(0, 0, 1); this.climbV = 0; this.climbSide = 0; this.climbLock = 0;
    this.pawT = 1; this.pawSide = 1;
    this.busy = null; this.busyT = 0; this.busyDur = 1; // zajęty: 'kill' (chwyt i potrząsanie), 'eat'
    this.meowT = 1;
    this.noiseSpike = 0;
    this.events = [];
    this.stats = { jumps: 0, leaps: 0, mantles: 0, paws: 0, meows: 0, climbs: 0 };
    this.mantle = { t: 0, from: new THREE.Vector3(), to: new THREE.Vector3() };

    this.body = world.createRigidBody(RAPIER.RigidBodyDesc.kinematicPositionBased()
      .setTranslation(spawn.x, spawn.y + CAT_FEET, spawn.z));
    this.collider = world.createCollider(RAPIER.ColliderDesc.capsule(HALF_H, RADIUS).setCollisionGroups(CAT_GROUPS), this.body);
    const cc = world.createCharacterController(SKIN);
    cc.setUp({ x: 0, y: 1, z: 0 });
    cc.enableAutostep(0.22, 0.08, false);
    cc.enableSnapToGround(0.2);
    cc.setMaxSlopeClimbAngle(THREE.MathUtils.degToRad(50));
    cc.setMinSlopeSlideAngle(THREE.MathUtils.degToRad(54));
    cc.setApplyImpulsesToDynamicBodies(true);
    cc.setCharacterMass(4);
    this.cc = cc;
  }

  get forward() { return new THREE.Vector3(Math.sin(this.yaw), 0, Math.cos(this.yaw)); }
  /** Głośność kota 0..1+ (dla zwierzyny). */
  get noise() {
    const base = !this.grounded ? 0.25 : this.stalk ? Math.min(0.06, this.speedH * 0.1) : this.speedH / TUNE.sprint;
    return base + this.noiseSpike;
  }
  /** Jak bardzo kot rzuca się w oczy 0..1+. */
  get visibility() {
    if (this.mode === 'charge') return 0.1;
    if (!this.grounded) return 0.3;
    if (this.stalk) return 0.06 + this.speedH * 0.12;
    return (this.speedH < 0.05 ? 0.1 : 0.18) + this.speedH / 2.6;
  }

  teleport(p, yaw) {
    this.pos.copy(p); this.prevPos.copy(p); this.vel.set(0, 0, 0);
    if (yaw !== undefined) { this.yaw = yaw; this.prevYaw = yaw; }
    this.mode = 'air'; this.ballistic = false; this.pouncing = false; this.charge = 0;
    this.body.setTranslation({ x: p.x, y: p.y + CAT_FEET, z: p.z }, true);
    this.body.setNextKinematicTranslation({ x: p.x, y: p.y + CAT_FEET, z: p.z });
  }

  /** Prędkość startowa celowanego skoku: tak, żeby wylądować w punkcie celowania. */
  leapVelocity(out = new THREE.Vector3()) {
    const g = TUNE.gravity;
    let dx, dz, dy;
    if (this.hasAim) { dx = this.aim.x - this.pos.x; dz = this.aim.z - this.pos.z; dy = this.aim.y - this.pos.y; }
    else { dx = Math.sin(this.yaw) * 2.2; dz = Math.cos(this.yaw) * 2.2; dy = 0; }
    let d = Math.hypot(dx, dz);
    if (d < 0.5) { dx = Math.sin(this.yaw) * 0.5; dz = Math.cos(this.yaw) * 0.5; d = 0.5; }
    if (d > TUNE.leapRange) { dx *= TUNE.leapRange / d; dz *= TUNE.leapRange / d; d = TUNE.leapRange; }
    dy = Math.max(-6, dy);
    let T = THREE.MathUtils.clamp(0.32 + 0.085 * d + 0.16 * Math.max(0, dy), 0.3, 0.95);
    let vy = (dy + 0.5 * g * T * T) / T;
    if (vy > TUNE.leapMaxVy) { // cel za wysoko na łagodny łuk: skacz najmocniej, jak się da
      vy = TUNE.leapMaxVy;
      const disc = vy * vy - 2 * g * dy;
      T = disc >= 0 ? (vy + Math.sqrt(disc)) / g : vy / g;
    }
    const vh = Math.min(d / T, TUNE.leapMaxVh);
    return out.set(dx / d * vh, vy, dz / d * vh);
  }

  /** Punkty łuku celowanego skoku (ta sama całka co w symulacji) + miejsce lądowania. */
  leapArc(points, maxSteps = 120) {
    const v = this.leapVelocity(), p = this.pos.clone();
    points.length = 0; points.push(p.clone());
    if (!this._cap) this._cap = new RAPIER.Capsule(HALF_H, RADIUS);
    const ID = { x: 0, y: 0, z: 0, w: 1 };
    const vh = Math.hypot(v.x, v.z) || 1, fx = v.x / vh, fz = v.z / vh;
    let landed = null;
    for (let i = 0; i < maxSteps && !landed; i++) {
      v.y = Math.max(v.y - TUNE.gravity * SIM_DT, -TUNE.maxFall);
      p.x += v.x * SIM_DT; p.y += v.y * SIM_DT; p.z += v.z * SIM_DT;
      if (i % 3 !== 2) continue;
      const last = points[points.length - 1];
      const dx = p.x - last.x, dy = p.y - last.y, dz = p.z - last.z, len = Math.hypot(dx, dy, dz);
      if (len < 1e-5) continue;
      const hit = i > 3 && this.world.castShape({ x: last.x, y: last.y + CAT_FEET, z: last.z }, ID, { x: dx / len, y: dy / len, z: dz / len },
        this._cap, 0, len, true, QF.NO_DYNAMIC | QF.NO_SENSORS, undefined, this.collider);
      if (!hit) { points.push(p.clone()); continue; }
      const t = hit.time_of_impact / len;
      const at = new THREE.Vector3(last.x + dx * t, last.y + dy * t, last.z + dz * t);
      const gy = groundBelow(this.world, at, this.collider);
      const ledge = new THREE.Vector3();
      if (gy !== null) landed = { point: at.setY(gy), normal: new THREE.Vector3(0, 1, 0), kind: 'floor' };
      else if (this.findLedge(at.x, at.y, at.z, fx, fz, ledge)) { points.push(at.clone()); landed = { point: ledge, normal: new THREE.Vector3(0, 1, 0), kind: 'ledge' }; }
      else {
        const wall = this.probeWall(at.x, at.y, at.z, fx, fz);
        landed = { point: at.clone().add(new THREE.Vector3(fx * 0.14, 0.15, fz * 0.14)), normal: new THREE.Vector3(-fx, 0, -fz), kind: wall ? 'climb' : 'wall' };
      }
      points.push(landed.point.clone());
    }
    return landed;
  }

  canPounce(target) {
    if (!this.grounded || this.mode !== 'ground') return false;
    const dx = target.x - this.pos.x, dz = target.z - this.pos.z, dy = target.y - this.pos.y;
    const d = Math.hypot(dx, dz);
    return d <= TUNE.pounceRange && d > 0.25 && dy < 1.9 && dy > -3;
  }

  pounce(targetRef) {
    const t = targetRef.pos;
    if (!this.canPounce(t)) return false;
    this.pounceTarget = targetRef;
    const dx = t.x - this.pos.x, dz = t.z - this.pos.z, dy = t.y - this.pos.y;
    const d = Math.hypot(dx, dz);
    const T = THREE.MathUtils.clamp(d / TUNE.pounceSpeed + Math.max(0, dy) * 0.12, 0.24, 0.6);
    this.pounceT = T;
    this.vel.set(dx / T, (dy + 0.5 * TUNE.gravity * T * T) / T, dz / T);
    this.yaw = Math.atan2(dx, dz);
    this.mode = 'air'; this.grounded = false; this.ballistic = true; this.pouncing = true;
    this.stalk = false; this.sinceGround = 1;
    this.events.push({ type: 'pounce' });
    return true;
  }

  paw() {
    if (this.pawT < TUNE.pawCooldown || this.mode === 'mantle' || this.mode === 'climb') return false;
    this.pawT = 0; this.pawSide = -this.pawSide; this.stats.paws++;
    const f = this.forward;
    const c = { x: this.pos.x + f.x * 0.3, y: this.pos.y + 0.16, z: this.pos.z + f.z * 0.3 };
    const side = this.pawSide;
    const hit = [];
    this.world.intersectionsWithShape(c, { x: 0, y: 0, z: 0, w: 1 }, new RAPIER.Ball(0.26), (col) => { hit.push(col); return true; }, QF.ONLY_DYNAMIC | QF.NO_SENSORS);
    for (const col of hit) {
      const b = col.parent(); if (!b) continue;
      const m = Math.min(b.mass(), 2.5);
      const k = (this.stalk ? 1.1 : 3.0) * m; // w skradaniu kot tylko delikatnie trąca
      const dir = new THREE.Vector3(f.x * 0.8 + f.z * 0.45 * side, 0.35, f.z * 0.8 - f.x * 0.45 * side).normalize();
      b.applyImpulse({ x: dir.x * k, y: dir.y * k, z: dir.z * k }, true);
      b.applyTorqueImpulse({ x: (Math.random() - 0.5) * 0.02 * m, y: side * 0.03 * m, z: (Math.random() - 0.5) * 0.02 * m }, true);
    }
    this.events.push({ type: 'paw', hits: hit.length, center: c });
    return true;
  }

  /** Kot zajęty czynnością, której nie przerywa ruch (chwyt zdobyczy, jedzenie). */
  startBusy(type, dur) { this.busy = type; this.busyT = dur; this.busyDur = dur; this.stalk = false; if (this.mode === 'charge') this.mode = 'ground'; }
  get busyU() { return this.busy ? 1 - this.busyT / this.busyDur : 0; }

  /** Syk: odstrasza. Ten sam klawisz co miau, tylko przytrzymany. */
  hiss() {
    if (this.meowT < 0.9 || this.busy) return false;
    this.meowT = 0; this.stats.hisses = (this.stats.hisses || 0) + 1; this.hissT = 0.75;
    this.events.push({ type: 'hiss' });
    return true;
  }

  meow(strength = 1) {
    if (this.meowT < 0.45) return false;
    this.meowT = 0; this.stats.meows++;
    this.events.push({ type: 'meow', strength });
    return true;
  }

  /**
   * Jeden krok symulacji.
   * inp: { mx, my, held:Set, pressed:Set, released:Set, aim:Vector3|null }
   */
  update(dt, inp, camYaw) {
    this.prevPos.copy(this.pos); this.prevYaw = this.yaw;
    this.pawT += dt; this.meowT += dt; this.climbLock -= dt; this.hissT = Math.max(0, (this.hissT || 0) - dt);
    this.noiseSpike = Math.max(0, this.noiseSpike - dt * 2.5);

    let mx = inp.mx, my = inp.my, m = Math.hypot(mx, my);
    if (m > 1) { mx /= m; my /= m; m = 1; }
    if (m < 0.08) { mx = my = m = 0; }
    if (this.busy) {
      this.busyT -= dt;
      // jedzenie można przerwać skokiem; chwytu nie
      if (this.busyT <= 0 || ((this.busy === 'eat' || this.busy === 'lap') && inp.pressed.has('jump') && (this.busyU > 0.15 || this.busy === 'lap'))) { this.events.push({ type: 'busyEnd', what: this.busy, done: this.busyT <= 0 }); this.busy = null; }
      else { mx = my = m = 0; inp = { ...inp, mx: 0, my: 0, held: NONE, pressed: NONE, released: NONE, aim: null }; }
    }
    const fx = -Math.sin(camYaw), fz = -Math.cos(camYaw), rx = Math.cos(camYaw), rz = -Math.sin(camYaw);
    const dx = fx * my + rx * mx, dz = fz * my + rz * mx; // kierunek * siła

    if (inp.pressed.has('stalk')) this.stalk = !this.stalk;
    if (inp.pressed.has('jump')) this.jumpBuffer = TUNE.buffer; else this.jumpBuffer -= dt;
    this.jumpHeld = inp.held.has('jump');
    this.sprinting = inp.held.has('sprint') && m > 0.1 && this.mode !== 'charge';
    if (this.sprinting) this.stalk = false;
    this.hasAim = !!inp.aim; if (inp.aim) this.aim.copy(inp.aim);

    // ----- wciąganie na krawędź -----
    if (this.mode === 'mantle') {
      const mt = this.mantle; mt.t += dt / TUNE.mantleTime;
      const u = THREE.MathUtils.clamp(mt.t, 0, 1);
      const up = 1 - (1 - u) * (1 - u), fw = u * u;
      this.pos.set(
        THREE.MathUtils.lerp(mt.from.x, mt.to.x, fw),
        THREE.MathUtils.lerp(mt.from.y, mt.to.y, up),
        THREE.MathUtils.lerp(mt.from.z, mt.to.z, fw));
      this.body.setNextKinematicTranslation({ x: this.pos.x, y: this.pos.y + CAT_FEET, z: this.pos.z });
      this.speedH = 1.5; this.turnRate = 0;
      if (u >= 1) { this.mode = 'ground'; this.grounded = true; this.vel.set(Math.sin(this.yaw) * 1.2, 0, Math.cos(this.yaw) * 1.2); this.sinceGround = 0; this.events.push({ type: 'land', impact: 1.5 }); }
      return;
    }

    // ----- wspinaczka -----
    if (this.mode === 'climb') { this.updateClimb(dt, mx, my, inp); return; }

    const wasGrounded = this.grounded;
    let targetYaw = null, turn = this.sprinting ? TUNE.turnSprint : TUNE.turn;

    // ----- celowanie skoku -----
    if (this.mode === 'charge') {
      if (this.jumpHeld) { this.chargeT += dt; this.charge = THREE.MathUtils.clamp((this.chargeT - TUNE.chargeMin) / 0.5, 0, 1); }
      if (this.hasAim) { const ax = this.aim.x - this.pos.x, az = this.aim.z - this.pos.z; if (ax * ax + az * az > 0.04) targetYaw = Math.atan2(ax, az); }
      else if (m > 0.3) targetYaw = Math.atan2(dx, dz);
      turn = 12;
      this.vel.x *= Math.max(0, 1 - 14 * dt); this.vel.z *= Math.max(0, 1 - 14 * dt);
      if (!this.grounded) { this.mode = 'air'; this.charge = 0; }
      else if (inp.pressed.has('paw') || inp.pressed.has('stalk')) { this.mode = 'ground'; this.charge = 0; }
      else if (!this.jumpHeld) {
        if (this.chargeT < TUNE.chargeMin) { this.vel.y = TUNE.jumpV; this.stats.jumps++; this.events.push({ type: 'jump' }); }
        else {
          this.leapVelocity(this.vel); this.ballistic = true; this.stats.leaps++;
          if (inp.aimTarget) { // celowany skok w zwierzę: kot naprowadza się jak przy skoku łowieckim
            const vh0 = Math.hypot(this.vel.x, this.vel.z) || 1;
            this.pouncing = true; this.pounceTarget = inp.aimTarget; this.pounceT = Math.hypot(this.aim.x - this.pos.x, this.aim.z - this.pos.z) / vh0;
            this.events.push({ type: 'pounce', aimed: true });
          }
          if (Math.hypot(this.vel.x, this.vel.z) > 0.1) { this.yaw = Math.atan2(this.vel.x, this.vel.z); targetYaw = null; }
          this.events.push({ type: 'leap' });
        }
        this.mode = 'air'; this.grounded = false; this.sinceGround = 1; this.charge = 0; this.stalk = false;
      }
    } else {
      // ----- zwykły ruch -----
      const spd = (this.sprinting ? TUNE.sprint : this.stalk ? TUNE.stalk : TUNE.trot) * (this.buff || 1) * (this.onBeam && !this.sprinting ? 0.8 : 1);
      // analog: do połowy wychylenia spacer, dalej płynnie do kłusu
      let scale = m;
      if (!this.sprinting && !this.stalk) scale = m < 0.5 ? (m / 0.5) * (TUNE.walk / TUNE.trot) : THREE.MathUtils.lerp(TUNE.walk / TUNE.trot, 1, (m - 0.5) / 0.5);
      const nx = m > 0 ? dx / m : 0, nz = m > 0 ? dz / m : 0;
      const tvx = nx * spd * scale, tvz = nz * spd * scale;
      if (this.grounded) {
        const rate = (m > 0 ? TUNE.accel : TUNE.decel) * dt;
        const ex = tvx - this.vel.x, ez = tvz - this.vel.z, el = Math.hypot(ex, ez);
        if (el <= rate) { this.vel.x = tvx; this.vel.z = tvz; } else { this.vel.x += ex / el * rate; this.vel.z += ez / el * rate; }
      } else if (!this.ballistic && m > 0) {
        const rate = TUNE.airAccel * dt;
        const cur = Math.hypot(this.vel.x, this.vel.z), cap = Math.max(cur, TUNE.trot);
        this.vel.x += nx * rate; this.vel.z += nz * rate;
        const now = Math.hypot(this.vel.x, this.vel.z);
        if (now > cap) { this.vel.x *= cap / now; this.vel.z *= cap / now; }
      }
      if (m > 0 && !this.ballistic) targetYaw = Math.atan2(dx, dz);

      // skok
      const canJump = this.grounded || this.sinceGround < TUNE.coyote;
      if (this.jumpBuffer > 0 && canJump) {
        this.jumpBuffer = 0;
        const still = m === 0 && Math.hypot(this.vel.x, this.vel.z) < 1.0;
        if (still && this.grounded) { this.mode = 'charge'; this.chargeT = 0; this.charge = 0; }
        else {
          this.vel.y = TUNE.jumpV; this.mode = 'air'; this.grounded = false; this.sinceGround = 1;
          this.stalk = false; this.stats.jumps++; this.events.push({ type: 'jump' });
        }
      }
      // krótszy skok przy szybkim puszczeniu
      if (!this.grounded && !this.ballistic && !this.jumpHeld && this.vel.y > TUNE.jumpCutV) this.vel.y = TUNE.jumpCutV;
    }

    // skok łowiecki: lekkie naprowadzanie (także w pionie, gdy ofiara się podrywa)
    if (this.pouncing && this.pounceTarget) {
      this.pounceT -= dt;
      const t = this.pounceTarget.pos;
      if (this.pounceT > 0.05 && (this.pounceTarget.targetable || this.pounceTarget.catchable)) {
        const hx = (t.x - this.pos.x) / this.pounceT, hz = (t.z - this.pos.z) / this.pounceT;
        const k = Math.min(1, 6 * dt);
        this.vel.x += (hx - this.vel.x) * k; this.vel.z += (hz - this.vel.z) * k;
        const sp = Math.hypot(this.vel.x, this.vel.z);
        if (sp > 11) { this.vel.x *= 11 / sp; this.vel.z *= 11 / sp; }
      }
    }

    // obrót
    if (targetYaw !== null) {
      const d = angDiff(this.yaw, targetYaw), step = turn * dt;
      const applied = Math.abs(d) <= step ? d : Math.sign(d) * step;
      this.yaw += applied; this.turnRate = applied / dt;
    } else this.turnRate = 0;

    // grawitacja
    // Na ziemi nie dociskamy kota w dół: docisk powodował losowe zacięcia kontrolera.
    // Kontakt przy schodzeniu trzyma przyciąganie do podłoża (snap).
    if (this.grounded && this.vel.y <= 0) this.vel.y = 0;
    else this.vel.y = Math.max(this.vel.y - TUNE.gravity * dt, -TUNE.maxFall);

    // ruch z kolizjami
    const want = { x: this.vel.x * dt, y: this.vel.y * dt, z: this.vel.z * dt };
    if (wasGrounded && this.vel.y <= 0) this.cc.enableSnapToGround(0.2); else this.cc.disableSnapToGround();
    this.cc.computeColliderMovement(this.collider, want, QF.NO_SENSORS, CAT_GROUPS);
    const mv = this.cc.computedMovement();
    const vyBefore = this.vel.y;
    this.pos.x += mv.x; this.pos.y += mv.y; this.pos.z += mv.z;
    // Rapier uznaje za „stanie" także zahaczenie zaokrąglonym spodem o krawędź.
    // Sprawdzamy, czy pod środkiem kota jest podłoże; jeśli nie, kot wisi na krawędzi.
    const rg = this.cc.computedGrounded() && this.vel.y <= 0.01;
    let floor = rg && this.hasFloor(), perched = false;
    if (rg && !floor) {
      perched = true; this.edgeT = (this.edgeT || 0) + dt;
      if (this.edgeT > 0.12) floor = true; else this.vel.y = Math.max(this.vel.y, -3);
    } else this.edgeT = 0;
    this.grounded = floor;
    this.body.setNextKinematicTranslation({ x: this.pos.x, y: this.pos.y + CAT_FEET, z: this.pos.z });

    const wantH = Math.hypot(want.x, want.z), gotH = Math.hypot(mv.x, mv.z);
    const blocked = wantH > 1e-4 && gotH < wantH * 0.6;
    if (this.vel.y > 0 && mv.y < want.y * 0.5) this.vel.y = 0; // sufit
    const wasBallistic = this.ballistic;
    if (blocked && (this.grounded || this.ballistic)) { this.vel.x = mv.x / dt; this.vel.z = mv.z / dt; }
    this.speedH = gotH / dt;

    if (this.grounded) {
      if (!wasGrounded) {
        const impact = -vyBefore;
        this.events.push({ type: 'land', impact });
        this.noiseSpike = Math.min(0.8, impact / 14);
        // precyzyjne lądowanie po celowanym skoku: kot „przykleja się" zamiast ślizgać
        if (this.ballistic) { const k = m > 0 && !this.pouncing ? 0.5 : 0.15; this.vel.x *= k; this.vel.z *= k; }
        this.ballistic = false; this.pouncing = false; this.pounceTarget = null;
      }
      this.sinceGround = 0;
      if (this.mode === 'air') this.mode = 'ground';
      this.beamAssist(dt);
    } else {
      this.onBeam = false;
      this.sinceGround += dt;
      if (this.mode === 'ground') this.mode = 'air';
      // przeszkoda w locie: najpierw krawędź (wciągnięcie), potem wspinaczka
      if ((blocked || perched) && this.vel.y > -14 && !this.pouncing) {
        let ddx, ddz;
        if (wasBallistic || m === 0) { ddx = Math.sin(this.yaw); ddz = Math.cos(this.yaw); }
        else { ddx = dx / m; ddz = dz / m; }
        if (wasBallistic || m > 0.2) { if (!this.tryMantle(ddx, ddz)) this.tryClimb(ddx, ddz); }
      }
    }
    if (this.pos.y < -20) this.teleport(new THREE.Vector3(0, 0.5, 6));
  }

  /** Wąska powierzchnia (płot, poręcz): kot trzyma się środka, żeby nie spaść przy byle ruchu. */
  beamAssist(dt) {
    const sp = Math.hypot(this.vel.x, this.vel.z);
    const fx = sp > 0.2 ? this.vel.x / sp : Math.sin(this.yaw), fz = sp > 0.2 ? this.vel.z / sp : Math.cos(this.yaw);
    const lx = fz, lz = -fx, y = this.pos.y + 0.12, w = 0.06;
    const down = (ox, oz) => !!this.world.castRay(new RAPIER.Ray({ x: this.pos.x + ox, y, z: this.pos.z + oz }, { x: 0, y: -1, z: 0 }), 0.3, true, QF.NO_DYNAMIC | QF.NO_SENSORS, undefined, this.collider);
    const L = down(lx * w, lz * w), R = down(-lx * w, -lz * w);
    this.onBeam = !L || !R;
    if (L === R) return;
    if (down(lx * (L ? 0.3 : -0.3), lz * (L ? 0.3 : -0.3))) { this.onBeam = false; return; } // zwykła krawędź szerokiej powierzchni
    const k = (L ? 1 : -1) * 0.9 * dt; // przesuń w stronę, gdzie jest oparcie
    this.pos.x += lx * k; this.pos.z += lz * k;
    this.body.setNextKinematicTranslation({ x: this.pos.x, y: this.pos.y + CAT_FEET, z: this.pos.z });
  }

  /** Czy pod środkiem kota naprawdę jest podłoże (a nie sama krawędź, o którą zahaczył bokiem). */
  hasFloor() {
    if (!this._probe) this._probe = new RAPIER.Ball(RADIUS * 0.6);
    const hit = this.world.castShape({ x: this.pos.x, y: this.pos.y + CAT_FEET, z: this.pos.z }, { x: 0, y: 0, z: 0, w: 1 },
      { x: 0, y: -1, z: 0 }, this._probe, 0, 0.24, true, QF.NO_SENSORS, CAT_GROUPS, this.collider);
    return !!hit;
  }

  /** Szuka krawędzi przed kotem. Zwraca punkt na krawędzi albo null. */
  findLedge(px, py, pz, dx, dz, out) {
    const top = 0.95;
    for (const reach of [0.2, 0.32]) {
      const ox = px + dx * reach, oz = pz + dz * reach, oy = py + top;
      const ray = new RAPIER.Ray({ x: ox, y: oy, z: oz }, { x: 0, y: -1, z: 0 });
      const hit = this.world.castRayAndGetNormal(ray, top - 0.01, true, QF.NO_DYNAMIC | QF.NO_SENSORS, undefined, this.collider);
      if (!hit) continue;
      const t = hit.timeOfImpact;
      if (t < 0.38 || hit.normal.y < 0.7) continue; // za mało miejsca nad krawędzią albo skos
      return out.set(ox, oy - t + 0.01, oz);
    }
    return null;
  }

  /** Płaska powierzchnia tuż nad głową wspinającego się kota (konar, daszek). */
  findOverhang(dx, dz, out) {
    const top = 1.5;
    for (const reach of [0.0, 0.14, -0.12]) {
      const ox = this.pos.x + dx * reach, oz = this.pos.z + dz * reach, oy = this.pos.y + top;
      const hit = this.world.castRayAndGetNormal(new RAPIER.Ray({ x: ox, y: oy, z: oz }, { x: 0, y: -1, z: 0 }), 1.1, true, QF.NO_DYNAMIC | QF.NO_SENSORS, undefined, this.collider);
      if (!hit || hit.timeOfImpact < 0.38 || hit.normal.y < 0.7) continue;
      return out.set(ox, oy - hit.timeOfImpact + 0.01, oz);
    }
    return null;
  }

  tryMantle(dx, dz) {
    if (!this.findLedge(this.pos.x, this.pos.y, this.pos.z, dx, dz, this.mantle.to)) return false;
    this.mantle.t = 0; this.mantle.from.copy(this.pos);
    this.mode = 'mantle'; this.ballistic = false; this.pouncing = false; this.vel.set(0, 0, 0);
    this.yaw = Math.atan2(dx, dz);
    this.stats.mantles++; this.events.push({ type: 'mantle' });
    return true;
  }

  /** Ściana do wspinaczki przed punktem (na wysokości klatki). Zwraca {x,z,nx,nz} albo null. */
  probeWall(px, py, pz, dx, dz, len = 0.5) {
    const oy = py + CAT_FEET;
    const hit = this.world.castRayAndGetNormal(new RAPIER.Ray({ x: px, y: oy, z: pz }, { x: dx, y: 0, z: dz }), len, true,
      QF.NO_DYNAMIC | QF.NO_SENSORS, undefined, this.collider);
    if (!hit || !this.climbable.has(hit.collider.handle) || Math.abs(hit.normal.y) > 0.35) return null;
    const nl = Math.hypot(hit.normal.x, hit.normal.z) || 1;
    const t = hit.timeOfImpact;
    return { x: px + dx * t, z: pz + dz * t, nx: hit.normal.x / nl, nz: hit.normal.z / nl };
  }

  tryClimb(dx, dz) {
    if (this.climbLock > 0) return false;
    const w = this.probeWall(this.pos.x, this.pos.y, this.pos.z, dx, dz);
    if (!w) return false;
    this.attach(w);
    this.mode = 'climb'; this.ballistic = false; this.pouncing = false; this.vel.set(0, 0, 0); this.grounded = false;
    this.stats.climbs++; this.events.push({ type: 'climb' });
    return true;
  }

  attach(w) {
    this.wallN.set(w.nx, 0, w.nz);
    this.pos.x = w.x + w.nx * WALL_GAP; this.pos.z = w.z + w.nz * WALL_GAP;
    this.yaw = Math.atan2(-w.nx, -w.nz);
  }

  updateClimb(dt, mx, my, inp) {
    const n = this.wallN;
    this.turnRate = 0; this.sinceGround = 1; this.grounded = false;
    // odbicie od ściany
    if (inp.pressed.has('jump')) {
      this.jumpBuffer = 0;
      if (my > 0.4) this.vel.set(n.x * 0.5, 7.4, n.z * 0.5);                       // w górę, żeby złapać się wyżej
      else { this.vel.set(n.x * 3.4 + n.z * mx * 2, 5.6, n.z * 3.4 - n.x * mx * 2); this.yaw = Math.atan2(this.vel.x, this.vel.z); }
      this.mode = 'air'; this.climbLock = my > 0.4 ? 0.22 : 0.4; this.stats.jumps++; this.events.push({ type: 'jump' });
      return;
    }
    const sp = (inp.held.has('sprint') ? TUNE.climbFast : TUNE.climb);
    const tx = n.z, tz = -n.x; // w prawo patrząc na ścianę
    const want = { x: (tx * mx * TUNE.climbSide - n.x * 0.3) * dt, y: my * sp * dt, z: (tz * mx * TUNE.climbSide - n.z * 0.3) * dt };
    this.cc.disableSnapToGround();
    this.cc.computeColliderMovement(this.collider, want, QF.NO_SENSORS, CAT_GROUPS);
    const mv = this.cc.computedMovement();
    this.pos.x += mv.x; this.pos.y += mv.y; this.pos.z += mv.z;
    this.climbV = mv.y / dt; this.climbSide = (mv.x * tx + mv.z * tz) / dt; this.speedH = Math.abs(this.climbSide);

    // konar albo gzyms nad głową blokuje drogę w górę: kot podciąga się na niego
    if (my > 0.3 && mv.y < want.y * 0.3 && this.findOverhang(-n.x, -n.z, this.mantle.to)) {
      this.mantle.t = -0.5; this.mantle.from.copy(this.pos); this.mode = 'mantle'; this.stats.mantles++; this.events.push({ type: 'mantle' });
      this.body.setNextKinematicTranslation({ x: this.pos.x, y: this.pos.y + CAT_FEET, z: this.pos.z });
      return;
    }
    const w = this.probeWall(this.pos.x, this.pos.y, this.pos.z, -n.x, -n.z);
    if (w) this.attach(w);
    else if (my > 0 && this.findLedge(this.pos.x, this.pos.y, this.pos.z, -n.x, -n.z, this.mantle.to)) {
      this.mantle.t = 0; this.mantle.from.copy(this.pos); this.mode = 'mantle'; this.stats.mantles++; this.events.push({ type: 'mantle' });
    } else {
      // koniec ściany: wyskok do przodu (góra) albo puszczenie
      if (my > 0) this.vel.set(-n.x * 1.6, 4.2, -n.z * 1.6); else this.vel.set(0, 0, 0);
      this.mode = 'air'; this.climbLock = 0.25;
    }
    if (this.mode === 'climb' && my < 0 && this.cc.computedGrounded() && this.hasFloor()) {
      this.mode = 'ground'; this.grounded = true; this.sinceGround = 0; this.vel.set(0, 0, 0); this.climbLock = 0.3;
    }
    this.body.setNextKinematicTranslation({ x: this.pos.x, y: this.pos.y + CAT_FEET, z: this.pos.z });
  }
}
