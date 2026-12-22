// Kamera orbitalna zza kota: obrót, zoom, kolizje ze światem, powrót za kota, asysta celu.
import * as THREE from 'three';
import { RAPIER, QF } from './physics.js';

const clamp = THREE.MathUtils.clamp;
function angDiff(a, b) { let d = (b - a) % (Math.PI * 2); if (d > Math.PI) d -= Math.PI * 2; if (d < -Math.PI) d += Math.PI * 2; return d; }

export const CAM = { minDist: 0.9, maxDist: 11, minPitch: -0.3, maxPitch: 1.35, radius: 0.16 };

export class CameraRig {
  constructor(camera, world) {
    this.camera = camera; this.world = world;
    this.yaw = 0; this.pitch = 0.27; this.dist = 2.3; this.curDist = 2.3;
    this.pivot = new THREE.Vector3(); this.pivotY = 0; this.inited = false;
    this.idle = 10;          // czas od ostatniego ruchu kamerą przez gracza
    this.lookAmount = 0;     // ile gracz obrócił kamerę w tej klatce (rad)
    this.fov = 58;
    this.ball = null;
  }

  snapBehind(catYaw) { this.yaw = catYaw + Math.PI; this.inited = false; }

  /**
   * look: {x,y} w radianach, zoom: krotność (dodatnia = dalej), opts: ustawienia
   */
  update(dt, look, zoom, catPos, cat, opts = {}) {
    if (!this.ball) this.ball = new RAPIER.Ball(CAM.radius);
    const lx = look.x, ly = look.y * (opts.invertY ? -1 : 1);
    this.lookAmount = Math.abs(lx) + Math.abs(ly);
    if (this.lookAmount > 1e-5) this.idle = 0; else this.idle += dt;
    this.yaw -= lx; this.pitch = clamp(this.pitch + ly, CAM.minPitch, CAM.maxPitch);
    if (zoom) this.dist = clamp(this.dist * Math.exp(zoom), CAM.minDist, CAM.maxDist);

    if (opts.menu) {
      this.yaw += dt * 0.12; this.pitch += (0.2 - this.pitch) * Math.min(1, dt * 2);
    } else {
      // kamera sama wraca za kota, gdy gracz jej nie rusza
      if (opts.autoFollow && cat.speedH > 1.2 && this.idle > 1.1 && cat.grounded) {
        const d = angDiff(this.yaw, cat.yaw + Math.PI);
        if (Math.abs(d) < 2.6) this.yaw += d * Math.min(1, dt * 1.4);
      }
      // asysta: trzymaj namierzony cel w kadrze
      if (opts.assistTarget && this.idle > 0.7) {
        const t = opts.assistTarget;
        const want = Math.atan2(catPos.x - t.x, catPos.z - t.z);
        const d = angDiff(this.yaw, want);
        if (Math.abs(d) > 0.45) this.yaw += (d - Math.sign(d) * 0.45) * Math.min(1, dt * 2.5);
      }
    }

    // punkt, wokół którego krąży kamera (wygładzony w pionie, żeby skoki nie szarpały)
    const targetY = catPos.y + 0.3;
    if (!this.inited) { this.pivotY = targetY; this.curDist = this.dist; this.inited = true; }
    this.pivotY += (targetY - this.pivotY) * (1 - Math.exp(-14 * dt));
    this.pivot.set(catPos.x, this.pivotY, catPos.z);

    const want = opts.menu ? 2.4 : this.dist, dir = { x: 0, y: 0, z: 0 };
    const probe = (pitch) => { // ile miejsca ma kamera w tym kierunku
      const cp = Math.cos(pitch), sp = Math.sin(pitch); dir.x = Math.sin(this.yaw) * cp; dir.y = sp; dir.z = Math.cos(this.yaw) * cp;
      const hit = this.world.castShape(this.pivot, { x: 0, y: 0, z: 0, w: 1 }, dir, this.ball, 0, want, true, QF.NO_DYNAMIC | QF.NO_KINEMATIC | QF.NO_SENSORS);
      return hit ? Math.max(0.3, hit.time_of_impact - 0.02) : want;
    };
    // ciasno (ściana tuż za kotem): zamiast wchodzić w kota i w ścianę, kamera unosi się i patrzy z góry
    let liftT = 0; const a0 = probe(this.pitch);
    if (a0 < Math.min(0.85, want) && !opts.menu) {
      const p1 = Math.min(1.45, this.pitch + 0.5), p2 = Math.min(1.45, this.pitch + 1.0), a1 = probe(p1), a2 = probe(p2);
      if (a1 > a0 + 0.25) liftT = p1 - this.pitch; if (a2 > Math.max(a1, a0) + 0.25) liftT = p2 - this.pitch;
    }
    this.lift = (this.lift || 0) + (liftT - (this.lift || 0)) * (1 - Math.exp(-(liftT > (this.lift || 0) ? 9 : 2.5) * dt));
    const allowed = probe(this.pitch + this.lift);
    if (allowed < this.curDist) this.curDist += (allowed - this.curDist) * (1 - Math.exp(-40 * dt));
    else this.curDist += (allowed - this.curDist) * (1 - Math.exp(-5 * dt));

    this.camera.position.set(this.pivot.x + dir.x * this.curDist, this.pivot.y + dir.y * this.curDist, this.pivot.z + dir.z * this.curDist);
    this.camera.lookAt(this.pivot.x, this.pivot.y + 0.06, this.pivot.z);
    if (this.shake > 0.01) { const k = 0.035 * this.shake; this.camera.position.x += (Math.random() - 0.5) * k; this.camera.position.y += (Math.random() - 0.5) * k; this.camera.position.z += (Math.random() - 0.5) * k; this.shake *= Math.exp(-11 * dt); }
    const fovT = 58 + (cat.sprinting ? 7 : 0) + (cat.pouncing ? 5 : 0);
    this.fov += (fovT - this.fov) * (1 - Math.exp(-5 * dt));
    if (Math.abs(this.camera.fov - this.fov) > 0.05) { this.camera.fov = this.fov; this.camera.updateProjectionMatrix(); }
  }
}
