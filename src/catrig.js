// Rudy kot z brył + animacja proceduralna:
// stopy stawiane na ziemi (IK), chód/kłus/galop, kręgosłup wyginany w zakręcie,
// głowa śledząca cel, ogon na sprężynach, uszy, mruganie, amortyzacja lądowania,
// siad po chwili bezruchu, wspinaczka po pionowej ścianie.
import * as THREE from 'three';
import { Loft, furTexture, tailTexture, legTexture, headTexture } from './loft.js';
import { groundY } from './physics.js';

const V = () => new THREE.Vector3();
const UP = new THREE.Vector3(0, 1, 0);
const lerp = THREE.MathUtils.lerp, clamp = THREE.MathUtils.clamp;
const damp = (cur, target, rate, dt) => cur + (target - cur) * (1 - Math.exp(-rate * dt));
function angDiff(a, b) { let d = (b - a) % (Math.PI * 2); if (d > Math.PI) d -= Math.PI * 2; if (d < -Math.PI) d += Math.PI * 2; return d; }

const BASE = { orange: 0xdd7a26, dark: 0xb9581a, cream: 0xf7e2bd, pink: 0xe9959c, eye: 0x9bdc4e, black: 0x15110e };

// wymiary (metry)
const L = 0.15;            // pół długości tułowia
const STAND = 0.225;       // wysokość stawów biodro/bark
const F_UP = 0.097, F_LO = 0.102;              // przednia: ramię, przedramię
const H_UP = 0.105, H_LO = 0.112, H_MT = 0.072; // tylna: udo, podudzie, śródstopie
const TAIL_N = 7, TAIL_SEG = 0.046;

// kolejność nóg: 0 PL, 1 PP, 2 TL, 3 TP
const GAITS = {
  walk: { off: [0.25, 0.75, 0.0, 0.5], duty: 0.62 },
  trot: { off: [0.0, 0.5, 0.5, 0.0], duty: 0.46 },
  gallop: { off: [0.5, 0.6, 0.1, 0.0], duty: 0.3 }, // galop rotacyjny: tylna P, tylna L, lot, przednia L, przednia P, lot
};
const CLIMB_OFF = [0, 0.5, 0.5, 0];

const _a = V(), _b = V(), _c = V(), _d = V(), _x = V(), _m4 = new THREE.Matrix4();

function ik2(A, T, l1, l2, pole, outK, outE) {
  const tx = T.x - A.x, ty = T.y - A.y, tz = T.z - A.z;
  let d = Math.hypot(tx, ty, tz);
  const maxD = l1 + l2 - 0.002, minD = Math.abs(l1 - l2) + 0.002;
  let dx = 0, dy = -1, dz = 0;
  if (d > 1e-5) { dx = tx / d; dy = ty / d; dz = tz / d; }
  const dd = clamp(d, minD, maxD);
  const x = (l1 * l1 - l2 * l2 + dd * dd) / (2 * dd);
  const h = Math.sqrt(Math.max(0, l1 * l1 - x * x));
  const pd = pole.x * dx + pole.y * dy + pole.z * dz;
  let px = pole.x - dx * pd, py = pole.y - dy * pd, pz = pole.z - dz * pd, pl = Math.hypot(px, py, pz);
  if (pl < 1e-4) { px = 0; py = 0; pz = 1; pl = 1; }
  outK.set(A.x + dx * x + px / pl * h, A.y + dy * x + py / pl * h, A.z + dz * x + pz / pl * h);
  outE.set(A.x + dx * dd, A.y + dy * dd, A.z + dz * dd);
}

export class CatRig {
  /** pal: własne kolory (inne koty), np. { orange, dark, cream, eye } */
  constructor(scene, pal = {}) {
    const C = { ...BASE, ...pal };
    this.group = new THREE.Group();
    scene.add(this.group);
    const mk = (c, extra) => new THREE.MeshStandardMaterial({ color: c, roughness: 0.82, ...extra });
    const m = this.mats = { orange: mk(C.orange), dark: mk(C.dark), cream: mk(C.cream), pink: mk(C.pink), eye: mk(C.eye, { roughness: 0.25, emissive: 0x2a4a10 }), black: mk(C.black, { roughness: 0.3 }) };
    const sph = new THREE.SphereGeometry(1, 18, 12);
    const add = (mesh, parent = this.group) => { mesh.castShadow = true; mesh.receiveShadow = false; parent.add(mesh); return mesh; };
    const ball = (r, mat, parent) => { const s = add(new THREE.Mesh(sph, mat), parent); s.scale.setScalar(r); return s; };
    const seg = (rA, rB, mat) => add(new THREE.Mesh(new THREE.CylinderGeometry(rB, rA, 1, 12, 1), mat)); // A=start, B=koniec

    // tułów z szyją: jedna gładka skóra rozpięta na kręgosłupie, z futrem namalowanym na teksturze
    const pattern = pal.pattern || 'tabby';
    this.skin = new Loft(26, 16, new THREE.MeshStandardMaterial({ map: furTexture(C, pattern), roughness: 0.85 })); this.group.add(this.skin.mesh);
    this.skinPts = Array.from({ length: 8 }, () => V()); this.skinRx = new Float32Array(8); this.skinRy = new Float32Array(8); this.midP = V(); this.br = 1;

    // głowa
    const h = this.head = new THREE.Group(); this.group.add(h);
    const skull = ball(0.06, new THREE.MeshStandardMaterial({ map: headTexture(C, pal.pattern || 'tabby'), roughness: 0.85 }), h); skull.scale.set(0.063, 0.055, 0.06);
    const muz = ball(0.03, m.cream, h); muz.scale.set(0.036, 0.024, 0.03); muz.position.set(0, -0.018, 0.043);
    const chin = ball(0.02, m.cream, h); chin.scale.set(0.028, 0.018, 0.022); chin.position.set(0, -0.034, 0.03);
    const nose = ball(0.008, m.pink, h); nose.scale.set(0.01, 0.007, 0.007); nose.position.set(0, -0.006, 0.072);
    this.tongue = ball(0.008, m.pink, h); this.tongue.scale.set(0.009, 0.003, 0.014); this.tongue.position.set(0, -0.027, 0.066); this.tongue.visible = false; this.tongue.castShadow = false;
    this.eyes = []; this.pupils = [];
    for (const sx of [-1, 1]) {
      const e = ball(0.015, m.eye, h); e.position.set(sx * 0.027, 0.012, 0.045); e.castShadow = false; this.eyes.push(e);
      const p = ball(0.009, m.black, h); p.position.set(sx * 0.029, 0.012, 0.056); p.castShadow = false; this.pupils.push(p);
    }
    this.ears = [];
    for (const sx of [-1, 1]) {
      const pivot = new THREE.Group(); pivot.position.set(sx * 0.036, 0.04, -0.004); h.add(pivot);
      const ear = add(new THREE.Mesh(new THREE.ConeGeometry(0.028, 0.058, 4), m.orange), pivot); ear.position.y = 0.026; ear.rotation.y = Math.PI / 4; ear.scale.z = 0.55;
      const inner = add(new THREE.Mesh(new THREE.ConeGeometry(0.018, 0.042, 4), m.pink), pivot); inner.position.set(0, 0.022, 0.008); inner.rotation.y = Math.PI / 4; inner.scale.z = 0.4; inner.castShadow = false;
      pivot.userData.sx = sx; this.ears.push(pivot);
    }
    const wp = [];
    for (const sx of [-1, 1]) for (const dy of [-0.012, 0, 0.012]) wp.push(sx * 0.03, -0.018, 0.058, sx * 0.095, -0.018 + dy * 1.6, 0.05);
    const wg = new THREE.BufferGeometry(); wg.setAttribute('position', new THREE.Float32BufferAttribute(wp, 3));
    h.add(new THREE.LineSegments(wg, new THREE.LineBasicMaterial({ color: 0xffffff, transparent: true, opacity: 0.8 })));

    // nogi: gładkie, zwężające się rury od tułowia do łapy
    const legMat = new THREE.MeshStandardMaterial({ map: legTexture(C, pal.pattern || 'tabby'), roughness: 0.85 });
    this.legs = [];
    for (let i = 0; i < 4; i++) {
      const front = i < 2, side = i % 2 === 0 ? 1 : -1;
      const leg = {
        front, side,
        pos: V(), from: V(), swing: false, settleT: 0,
        joint: V(), knee: V(), end: V(), hock: V(),
        skin: new Loft(20, 10, legMat), pts: Array.from({ length: 6 }, () => V()),
        rx: new Float32Array(front ? [0.018, 0.027, 0.025, 0.02, 0.016, 0.013] : [0.022, 0.033, 0.031, 0.023, 0.016, 0.013]), // na boki; zaokrąglony początek schowany w tułowiu
        ry: new Float32Array(front ? [0.022, 0.035, 0.031, 0.022, 0.017, 0.014] : [0.03, 0.05, 0.045, 0.029, 0.018, 0.014]), // przód-tył: udo szerokie
        paw: ball(0.022, m.cream),
      };
      this.group.add(leg.skin.mesh);
      this.legs.push(leg);
    }

    // ogon
    this.tail = [];
    for (let i = 0; i <= TAIL_N; i++) this.tail.push({ p: V() });
    this.tailSkin = new Loft(TAIL_N * 2 + 2, 10, new THREE.MeshStandardMaterial({ map: tailTexture(C, pattern), roughness: 0.85 })); this.group.add(this.tailSkin.mesh);
    this.tailPts = Array.from({ length: TAIL_N + 2 }, () => V()); this.tailR = new Float32Array(TAIL_N + 2);

    // stan
    this.phase = 0; this.off = GAITS.walk.off.slice(); this.duty = GAITS.walk.duty;
    this.hipYaw = 0; this.crouch = 0; this.squash = 0; this.pitch = 0; this.air = 0; this.gal = 0;
    this.eatK = 0; this.arch = 0; this.archT = 0; this.sit = 0; this.idleT = 0; this.lie = 0; this.sleep = 0; this.idlePlan = null; this.idleAct = 'none'; this.climb = 0; this.climbPhase = 0;
    this.headYaw = 0; this.headPitch = 0; this.glance = { yaw: 0, pitch: 0, t: 1 };
    this.blink = { t: 2, v: 0 }; this.earTwitch = [0, 0]; this.earNext = 1.5; this.earFlat = 0;
    this.hunt = 0; this.pawAnim = 1; this.pawLeg = 0; this.time = 0; this.inited = false; this.landSnap = false;
    this.headPos = V(); this.mouthPos = V();
    this.F = V(); this.S = V(); this.Fh = V(); this.Sh = V(); this.Ps = V(); this.Ph = V(); this.B = V();
    this.fwF = V(); this.fwH = V(); this.dn = V();
    this.trail = new THREE.Mesh(new THREE.RingGeometry(0.1, 0.155, 16, 1, 0.3, 1.9), new THREE.MeshBasicMaterial({ color: 0xffffff, transparent: true, opacity: 0, side: THREE.DoubleSide, depthWrite: false }));
    this.trail.visible = false; scene.add(this.trail); this._tm = new THREE.Matrix4();
    // dodatkowe pozy i odruchy (cele ustawia sterowanie: puffT, lashT, cowerT, tailUpT, buntT, boxT, bowT, rollT, spinT, kickT)
    this.hu = V(); this.rollAng = 0; this.rollK = 0; this.hit = 0; this.puff = 0; this.lash = 0; this.cower = 0; this.tailUp = 0;
    this.bunt = 0; this.box = 0; this.bow = 0; this.fwd = 0; this.yawn = 0; this.spinT = 0;
  }

  /** Wzdrygnięcie po ciosie. */
  flinch(k = 1) { this.hit = Math.max(this.hit, k); }

  place(mesh, a, b) {
    _d.subVectors(b, a); const len = Math.max(1e-4, _d.length());
    mesh.position.copy(a).addScaledVector(_d, 0.5);
    mesh.quaternion.setFromUnitVectors(UP, _d.divideScalar(len));
    mesh.scale.set(1, len, 1);
  }

  neutralFoot(i, out) {
    const leg = this.legs[i], s = Math.max(this.sit, this.eatK * 0.8), g = this.gal;
    if (leg.front) out.copy(this.Ps).addScaledVector(this.S, leg.side * (0.058 - 0.012 * s - 0.018 * this.lie) * (1 - 0.7 * (this.beam || 0))).addScaledVector(this.F, 0.012 - 0.02 * s - 0.03 * this.lie + 0.03 * g + 0.1 * this.bow);
    else out.copy(this.Ph).addScaledVector(this.Sh, leg.side * (0.064 + 0.03 * s) * (1 - 0.7 * (this.beam || 0))).addScaledVector(this.Fh, -0.025 + 0.12 * s + 0.045 * g);
    return out;
  }

  ground(world, p, baseY, exclude) { return groundY(world, p.x, baseY + 0.3, p.z, 0.75, exclude); }

  /**
   * @param cat  kontroler (stan symulacji)
   * @param pos  pozycja stóp do narysowania (interpolowana)
   * @param yaw  kierunek do narysowania (interpolowany)
   * @param look punkt, na który patrzy kot (albo null)
   */
  update(dt, cat, pos, yaw, look, world) {
    dt = Math.min(dt, 0.05);
    this.time += dt;
    const t = this.time, speed = cat.speedH;
    const climbing = cat.mode === 'climb';
    const air = !cat.grounded && cat.mode !== 'charge' && !climbing;
    const charging = cat.mode === 'charge', mantling = cat.mode === 'mantle';

    for (const ev of cat.events) {
      if (ev.type === 'land' && !ev._seen) { ev._seen = true; this.squash = clamp(ev.impact / 13, 0.12, 0.7); this.landSnap = true; }
      if (ev.type === 'slap' && !ev._seen) { ev._seen = true; this.pawAnim = 0; this.pawLeg = (this.pawLeg + 1) % 2; this.slapHold = 0.3; }
      if (ev.type === 'paw' && !ev._seen) { ev._seen = true; this.pawAnim = 0; this.pawLeg = cat.pawSide > 0 ? 0 : 1; }
    }

    // cios łapą: jak mocno ciało idzie za łapą w tej klatce
    const pu = this.pawAnim < 1 ? this.pawAnim : -1, pk = pu < 0 ? 0 : Math.sin(Math.PI * clamp((pu - 0.08) / 0.72, 0, 1)), pside = this.legs[this.pawLeg].side;
    // ----- parametry postawy -----
    this.squash = damp(this.squash, 0, 9, dt);
    const crouchT = charging ? 0.55 + 0.25 * cat.charge : cat.busy === 'eat' ? 0.35 : cat.busy === 'kill' ? 0.5 : cat.stalk ? 0.5 : 0;
    this.crouch = damp(this.crouch, Math.max(crouchT, this.cowerT ? 0.65 : 0, 0.35 * this.hit), 12, dt);
    this.air = damp(this.air, air || mantling ? 1 : 0, air ? 22 : 16, dt);
    this.climb = damp(this.climb, climbing ? 1 : 0, 14, dt);
    this.hunt = damp(this.hunt, (cat.stalk || charging || cat.pouncing) ? 1 : 0, 6, dt);
    this.arch = damp(this.arch, (this.archT || cat.hissT > 0) && cat.grounded ? 1 : 0, 9, dt);
    this.pet = damp(this.pet || 0, this.petted ? 1 : 0, 5, dt); // koci grzbiet: obrona przed psem
    this.eatK = damp(this.eatK, cat.busy === 'eat' || cat.busy === 'drink' ? 1 : 0, 7, dt);
    this.rear = damp(this.rear || 0, cat.busy === 'scratch' ? 1 : this.boxT ? 0.5 : 0, 9, dt); this.beam = damp(this.beam || 0, cat.onBeam ? 1 : 0, 8, dt);
    this.earFlat = damp(this.earFlat, Math.max(this.arch, (cat.sprinting || cat.pouncing) ? 1 : charging ? 0.5 : 0), 8, dt);
    const restful = cat.grounded && cat.mode === 'ground' && speed < 0.05 && !cat.stalk && this.pawAnim >= 1 && !cat.busy && !this.noRest && !this.boxT && !this.rollT && !this.spinT && !this.bowT && !this.cowerT && !this.puffT && !this.buntT;
    this.idleT = restful ? this.idleT + dt : 0;
    // co kot robi z nudów: siada, myje łapę i pyszczek, liże bok, kładzie się w „bochenek", zasypia zwinięty
    const it = this.idleT;
    if (it === 0) this.idlePlan = null;
    else if (!this.idlePlan) { // siada, ziewa, myje się (losowy zestaw), kładzie się, zasypia; po drzemce przeciąga się i tarza
      const dur = { pawL: 4.4, pawR: 4, flank: 4.6, ear: 2.8 }, pool = Object.keys(dur).sort(() => Math.random() - 0.5).slice(0, 3);
      const acts = [{ a: 'yawn', s: 3.3, d: 1.3 }]; let q = 5 + Math.random() * 1.5;
      for (const a of pool) { acts.push({ a, s: q, d: dur[a] }); q += dur[a] + 0.5; }
      this.idlePlan = { acts, lie: q + 1.6, sleep: q + 13 + Math.random() * 5 }; this.idlePlan.wake = this.idlePlan.sleep + 16 + Math.random() * 8;
    }
    let act = 'none', au = 0;
    const plan = this.idlePlan;
    if (plan) {
      if (it > plan.wake + 11) { this.idleT = plan.lie + 0.01; plan.sleep = plan.lie + 9; plan.wake = plan.sleep + 20 + Math.random() * 8; }
      for (const q of plan.acts) if (it >= q.s && it < q.s + q.d) { act = q.a; au = (it - q.s) / q.d; }
      if (it >= plan.wake + 0.6 && it < plan.wake + 3.2) { act = 'stretch'; au = (it - plan.wake - 0.6) / 2.6; }
      else if (it >= plan.wake + 3.6 && it < plan.wake + 10.4) { act = 'sun'; au = (it - plan.wake - 3.6) / 6.8; }
    }
    const upAct = act === 'stretch' || act === 'sun';
    this.sit = damp(this.sit, this.idleT > 2.5 && !upAct ? 1 : 0, this.idleT > 2.5 ? 4 : 12, dt);
    this.bow = damp(this.bow, this.bowT || (act === 'stretch' && au < 0.55) ? 1 : 0, 6, dt);
    this.fwd = damp(this.fwd, act === 'stretch' && au >= 0.6 ? 1 : 0, 5, dt);
    const onBack = !!this.rollT || act === 'sun';
    if (this.spinT) this.rollAng += this.spinT * dt;
    else { this.rollAng = Math.atan2(Math.sin(this.rollAng), Math.cos(this.rollAng)); this.rollAng = damp(this.rollAng, onBack ? 2.75 + 0.3 * Math.sin(t * 1.3) : 0, 6, dt); }
    this.rollK = damp(this.rollK, onBack || this.spinT ? 1 : 0, 8, dt);
    this.puff = damp(this.puff, this.puffT ? 1 : 0, 6, dt); this.lash = damp(this.lash, this.lashT ? 1 : 0, 6, dt);
    this.cower = damp(this.cower, this.cowerT ? 1 : 0, 6, dt); this.tailUp = damp(this.tailUp, this.tailUpT ? 1 : 0, 5, dt);
    this.bunt = damp(this.bunt, this.buntT ? 1 : 0, 6, dt); this.box = damp(this.box, this.boxT ? 1 : 0, 9, dt);
    this.hit = damp(this.hit, 0, 5, dt); this.yawn = damp(this.yawn, act === 'yawn' ? Math.sin(Math.PI * au) : 0, 10, dt);
    this.earFlat = Math.max(this.earFlat, this.cower, this.hit, this.puff * 0.9);
    const earSide = this.legs[2].side;
    this.idleAct = act;
    const lap = cat.busy === 'lap';
    this.lie = damp(this.lie, lap || (plan && it > plan.lie && it < plan.wake) ? 1 : 0, lap ? 5 : plan ? 2.2 : 12, dt); if (lap) this.sit = damp(this.sit, 1, 6, dt);
    this.sleep = damp(this.sleep, plan && it > plan.sleep && it < plan.wake ? 1 : 0, plan ? 1.2 : 12, dt);
    const sitE = this.sit * (1 - this.lie);
    const killU = cat.busy === 'kill' ? cat.busyU : -1, eating = cat.busy === 'eat' || cat.busy === 'drink', scratching = cat.busy === 'scratch';
    this.slapHold = Math.max(0, (this.slapHold || 0) - dt);
    const hold = (eating && !!this.pinning) || (killU >= 0 && !!this.pinning && this.slapHold <= 0); // łapy przyciskają zdobycz
    if (!this.inited) this.hipYaw = yaw;
    const hd = angDiff(this.hipYaw, yaw);
    this.hipYaw += hd * (1 - Math.exp(-(speed > 4 || climbing ? 14 : 9) * dt));
    if (Math.abs(angDiff(this.hipYaw, yaw)) > 0.75) this.hipYaw = yaw - Math.sign(angDiff(this.hipYaw, yaw)) * 0.75;

    // ----- chód: wybór i faza -----
    // Chód kota: nogi z jednej strony idą prawie razem (tylna, zaraz po niej przednia), potem druga strona.
    // Im szybciej, tym bardziej „razem". Galop dopiero w pełnym biegu.
    const isGallop = !cat.stalk && speed > 3.0;
    const ip = cat.stalk ? 0.27 : lerp(0.27, 0.09, clamp(speed / 2.3, 0, 1));
    const gait = isGallop ? GAITS.gallop : { off: [ip, 0.5 + ip, 0, 0.5], duty: lerp(0.66, 0.5, clamp(speed / 2.3, 0, 1)) };
    const k = 1 - Math.exp(-7 * dt);
    for (let i = 0; i < 4; i++) { let d = gait.off[i] - this.off[i]; if (d > 0.5) d -= 1; if (d < -0.5) d += 1; this.off[i] = (this.off[i] + d * k + 1) % 1; }
    const dutyT = cat.stalk ? 0.72 : isGallop ? lerp(0.3, 0.18, clamp((speed - 3) / 4.5, 0, 1)) : gait.duty;
    this.duty += (dutyT - this.duty) * k;
    const stride = cat.stalk ? 0.3 : isGallop ? 0.55 + 0.145 * speed : 0.27 + 0.14 * speed;
    const moving = speed > 0.12 && !air && !mantling && !climbing;
    if (moving) this.phase = (this.phase + speed / stride * dt) % 1;
    this.gal = damp(this.gal, isGallop && moving ? 1 : 0, 8, dt);
    const gal = this.gal;

    // ----- rama ciała -----
    const F = this.F.set(Math.sin(yaw), 0, Math.cos(yaw)), S = this.S.set(Math.cos(yaw), 0, -Math.sin(yaw));
    const hy = this.hipYaw + 0.8 * this.sleep + 0.45 * this.arch; // zwinięcie w kłębek
    const Fh = this.Fh.set(Math.sin(hy), 0, Math.cos(hy)), Sh = this.Sh.set(Math.cos(hy), 0, -Math.sin(hy));
    const Ps = this.Ps, Ph = this.Ph;
    const fwF = this.fwF, fwH = this.fwH, dn = this.dn; // przód ciała (bark, biodro) i grzbiet
    const breathe = Math.sin(t * (2.2 - 1.0 * this.sleep)) * 0.003 * (1 + 1.6 * this.sleep);
    const first = !this.inited;

    if (climbing) {
      // ciało pionowo, brzuchem do ściany
      fwF.copy(UP); fwH.copy(UP); dn.copy(F).multiplyScalar(-1);
      this.climbPhase = (this.climbPhase + (Math.abs(cat.climbV) + Math.abs(cat.climbSide)) / 0.34 * dt) % 1;
      const sway = Math.sin(this.climbPhase * Math.PI * 2) * 0.012;
      this.B.copy(pos); this.B.y += 0.2; this.B.addScaledVector(F, 0.035);
      Ps.copy(this.B).addScaledVector(UP, L).addScaledVector(S, sway);
      Ph.copy(this.B).addScaledVector(UP, -L).addScaledVector(S, -sway).addScaledVector(F, -0.02);
      this.pitch = damp(this.pitch, 0, 14, dt);
    } else {
      fwF.copy(F); fwH.copy(Fh); dn.copy(UP);
      if (this.rollK > 0.01 || Math.abs(this.rollAng) > 0.01) dn.set(0, 0, 0).addScaledVector(UP, Math.cos(this.rollAng)).addScaledVector(S, Math.sin(this.rollAng));
      const bobAmp = moving ? (isGallop ? 0.009 : 0.007) : 0;
      const bob = Math.sin(this.phase * Math.PI * (isGallop ? 2 : 4)) * bobAmp * (isGallop ? 1 : 0.6);
      let hgt = STAND * (1 - 0.4 * this.crouch) * (1 - 0.5 * this.squash) + bob + (moving ? 0 : breathe * 0.5);
      hgt -= 0.018 * gal; hgt += 0.03 * this.arch + 0.012 * this.pet * (0.6 + 0.4 * Math.sin(t * 5)); // pod ręką kot wypycha grzbiet
      hgt = lerp(hgt, 0.168, sitE); hgt = lerp(hgt, 0.088, this.lie); hgt = lerp(hgt, 0.135, this.eatK); hgt = lerp(hgt, 0.085, this.rollK);
      this.B.copy(pos); this.B.y += hgt;
      const swayK = moving && !isGallop ? clamp(speed / 1.5, 0, 1) : 0;
      this.B.addScaledVector(S, Math.cos(this.phase * Math.PI * 2 + 0.6) * 0.011 * swayK);
      let pitchT = 0;
      if (air) pitchT = clamp(cat.vel.y * 0.055, -0.55, 0.5);
      else if (mantling) pitchT = 0.6;
      else if (charging) pitchT = -0.16 - 0.1 * cat.charge;
      else {
        const gf = this.ground(world, _a.copy(pos).addScaledVector(F, L), pos.y, cat.collider), gh = this.ground(world, _b.copy(pos).addScaledVector(Fh, -L), pos.y, cat.collider);
        if (gf !== null && gh !== null) pitchT = clamp(Math.atan2(gf - gh, 2 * L), -0.6, 0.6);
        pitchT += gal * Math.sin(this.phase * Math.PI * 2 + 0.6) * 0.045;
        pitchT = lerp(pitchT, 0.58, sitE); pitchT = lerp(pitchT, 0.12, this.eatK); pitchT = lerp(pitchT, 1.05, this.rear); pitchT = lerp(pitchT, -0.42, this.bow); pitchT *= 1 - this.rollK; pitchT += 0.15 * pk * (1 - this.rear);
      }
      this.pitch = damp(this.pitch, pitchT, air ? 10 : 14, dt);
      this.B.y += 0.07 * this.rear; this.B.addScaledVector(F, 0.11 * this.rear + 0.055 * this.fwd - 0.035 * this.hit - 0.03 * this.bow + 0.06 * pk);
      // galop: mało podskoków, za to kręgosłup mocno pracuje (wyciągnięcie w locie, zebranie przed lądowaniem tylnych łap)
      const gph = Math.sin((this.phase - 0.1) * Math.PI * 2);
      const flex = gal * gph * 0.045; this.backArch = gal * Math.max(0, -gph) * 0.035 + this.arch * 0.06 + this.puff * 0.03 - this.fwd * 0.025;
      const sp = Math.sin(this.pitch) * L, len = (L + flex - 0.02 * this.sleep) * Math.cos(this.pitch);
      Ps.copy(this.B).addScaledVector(F, len); Ps.y += sp - 0.012 * this.crouch; Ps.addScaledVector(S, -pside * 0.022 * pk);
      Ph.copy(this.B).addScaledVector(Fh, -len); Ph.y -= sp; Ph.y += 0.02 * this.crouch * (charging ? 1.6 : 0.4);
      if (charging) Ph.addScaledVector(Sh, Math.sin(t * 34) * (0.006 + 0.012 * cat.charge)); // kręcenie zadkiem
    }

    // ----- stopy -----
    let stepping = -1;
    for (let i = 0; i < 4; i++) if (this.legs[i].settleT > 0) stepping = i;
    const lead = this.duty * stride * 0.5;
    const vdx = speed > 0.05 ? cat.vel.x / Math.max(speed, 0.05) : 0, vdz = speed > 0.05 ? cat.vel.z / Math.max(speed, 0.05) : 0;
    for (let i = 0; i < 4; i++) {
      const leg = this.legs[i];
      if (leg.front) leg.joint.copy(Ps).addScaledVector(S, leg.side * 0.05).addScaledVector(dn, -0.015);
      else leg.joint.copy(Ph).addScaledVector(Sh, leg.side * 0.055).addScaledVector(dn, -0.012);

      if (climbing) {
        // łapy wczepione w ścianę, na przemian po przekątnej
        const ph = (this.climbPhase + CLIMB_OFF[i]) % 1, sw = Math.sin(ph * Math.PI * 2);
        const act = clamp((Math.abs(cat.climbV) + Math.abs(cat.climbSide)) / 0.6, 0, 1);
        const tgt = _b.copy(leg.joint).addScaledVector(F, leg.front ? 0.125 : 0.115)
          .addScaledVector(UP, (leg.front ? 0.085 : -0.035) + sw * 0.055 * act)
          .addScaledVector(S, leg.side * (leg.front ? 0.025 : 0.04))
          .addScaledVector(F, -Math.max(0, Math.cos(ph * Math.PI * 2)) * 0.03 * act);
        leg.pos.lerp(tgt, first ? 1 : 1 - Math.exp(-30 * dt)); leg.swing = false; leg.settleT = 0;
        continue;
      }
      if (leg.front && hold) { // obie przednie łapy na zdobyczy
        const tgt = _b.copy(pos).addScaledVector(F, 0.2).addScaledVector(S, leg.side * 0.028); tgt.y += 0.03 + (eating ? Math.max(0, Math.sin(t * 6.5 + leg.side)) * 0.008 : 0);
        leg.pos.lerp(tgt, 1 - Math.exp(-22 * dt)); leg.swing = false; leg.settleT = 0; continue;
      }
      if (leg.front && scratching) { // drapanie: przednie łapy na zmianę ciągną w dół po pniu
        const k = Math.sin(t * 8 + (leg.side > 0 ? 0 : Math.PI));
        const tgt = _b.copy(Ps).addScaledVector(F, 0.1).addScaledVector(S, leg.side * 0.04).addScaledVector(UP, 0.07 + k * 0.05).addScaledVector(F, k > 0 ? -0.02 : 0);
        leg.pos.lerp(tgt, 1 - Math.exp(-26 * dt)); leg.swing = false; leg.settleT = 0; continue;
      }
      if ((act === 'pawL' && i === 0) || (act === 'pawR' && i === 1)) { // mycie: lizanie łapy, potem przecieranie pyszczka
        const tgt = _b;
        if (au < 0.45) tgt.copy(this.mouthPos).addScaledVector(F, 0.012).addScaledVector(UP, -0.012 + Math.sin(t * 14) * 0.006);
        else { const a = (au - 0.45) / 0.55 * Math.PI * 6; tgt.copy(this.headPos).addScaledVector(S, leg.side * (0.05 + 0.012 * Math.sin(a))).addScaledVector(UP, 0.005 + 0.035 * Math.sin(a)).addScaledVector(F, 0.04 + 0.022 * Math.cos(a)); }
        leg.pos.lerp(tgt, 1 - Math.exp(-12 * dt)); leg.swing = false; leg.settleT = 0; continue;
      }
      if (leg.front && this.box > 0.4 && !(this.pawAnim < 1 && this.pawLeg === i)) { // garda: na tylnych łapach, przednie uniesione
        const tgt = _b.copy(Ps).addScaledVector(F, 0.085).addScaledVector(S, leg.side * 0.045).addScaledVector(UP, -0.05 + Math.sin(t * 7 + leg.side * 1.5) * 0.02);
        leg.pos.lerp(tgt, 1 - Math.exp(-22 * dt)); leg.swing = false; leg.settleT = 0; continue;
      }
      if (act === 'ear' && i === 2) { // tylna łapa drapie za uchem
        const tgt = _b.copy(this.headPos).addScaledVector(S, leg.side * 0.05).addScaledVector(F, -0.015).addScaledVector(UP, -0.012 + Math.sin(t * 28) * 0.013);
        leg.pos.lerp(tgt, 1 - Math.exp(-16 * dt)); leg.swing = false; leg.settleT = 0; continue;
      }
      if (this.rollK > 0.35) { // na grzbiecie: łapy w powietrzu; w kotłowaninie tylne kopią
        const kick = this.kickT ? Math.sin(t * 30 + i * 1.7) * 0.05 : Math.sin(t * 2.2 + i * 1.3) * 0.015;
        const tgt = _b.copy(leg.joint).addScaledVector(dn, -(leg.front ? 0.1 : 0.12) - (leg.front ? kick * 0.3 : kick)).addScaledVector(leg.front ? fwF : fwH, leg.front ? 0.05 + kick * 0.4 : 0.03);
        leg.pos.lerp(tgt, 1 - Math.exp(-20 * dt)); leg.swing = false; leg.settleT = 0; continue;
      }
      const n = this.neutralFoot(i, _a);
      if (first || this.landSnap) {
        const gy = this.ground(world, n, pos.y, cat.collider);
        leg.pos.set(n.x, gy ?? pos.y, n.z); leg.swing = false; leg.settleT = 0;
      }
      if (this.air > 0.5) {
        // poza w locie: w górę wyciągnięty, w dół łapy szukają ziemi
        const a = clamp(cat.vel.y / 7, -1, 1), up = (a + 1) / 2;
        const tgt = _b;
        if (mantling) {
          if (leg.front) tgt.copy(Ps).addScaledVector(S, leg.side * 0.05).addScaledVector(F, 0.13);
          else tgt.copy(Ph).addScaledVector(Sh, leg.side * 0.05).addScaledVector(Fh, -0.04).addScaledVector(UP, -0.21);
        } else if (leg.front) tgt.copy(Ps).addScaledVector(S, leg.side * 0.045).addScaledVector(F, lerp(0.1, 0.17, up)).addScaledVector(UP, lerp(-0.2, -0.07, up));
        else tgt.copy(Ph).addScaledVector(Sh, leg.side * 0.05).addScaledVector(Fh, lerp(0.06, -0.17, up)).addScaledVector(UP, lerp(-0.14, -0.13, up));
        leg.pos.lerp(tgt, 1 - Math.exp(-24 * dt)); leg.swing = false; leg.settleT = 0;
      } else if (moving) {
        const p = (this.phase + this.off[i]) % 1;
        if (p < this.duty) {
          if (leg.swing) { // przyziemienie
            leg.swing = false;
            const gy = this.ground(world, leg.pos, pos.y, cat.collider);
            if (gy !== null) leg.pos.y = gy;
          }
        } else {
          if (!leg.swing) { leg.swing = true; leg.from.copy(leg.pos); }
          const u = (p - this.duty) / (1 - this.duty);
          const tx = n.x + vdx * lead, tz = n.z + vdz * lead;
          const gy = this.ground(world, _c.set(tx, 0, tz), pos.y, cat.collider) ?? pos.y;
          const e = u * u * (3 - 2 * u);
          const lift = (isGallop ? 0.075 : cat.stalk ? 0.035 : 0.045) * Math.sin(Math.PI * u);
          leg.pos.set(lerp(leg.from.x, tx, e), lerp(leg.from.y, gy, e) + lift, lerp(leg.from.z, tz, e));
        }
        leg.settleT = 0;
      } else {
        // postój: poprawianie stóp po jednej
        leg.swing = false;
        if (leg.settleT > 0) {
          leg.settleT = Math.max(0, leg.settleT - dt / 0.13);
          const u = 1 - leg.settleT, e = u * u * (3 - 2 * u);
          const gy = this.ground(world, n, pos.y, cat.collider) ?? pos.y;
          leg.pos.set(lerp(leg.from.x, n.x, e), lerp(leg.from.y, gy, e) + 0.03 * Math.sin(Math.PI * u), lerp(leg.from.z, n.z, e));
        } else if (stepping < 0) {
          const dx = leg.pos.x - n.x, dz = leg.pos.z - n.z;
          if (dx * dx + dz * dz > 0.045 * 0.045 || Math.abs(leg.pos.y - pos.y) > 0.3) { leg.settleT = 1; leg.from.copy(leg.pos); stepping = i; }
        }
      }
      // za daleko od stawu: dociągnij (np. po teleportacji)
      const maxR = leg.front ? F_UP + F_LO + 0.04 : H_UP + H_LO + H_MT;
      _b.subVectors(leg.pos, leg.joint);
      if (_b.length() > maxR * 1.25) leg.pos.copy(leg.joint).addScaledVector(_b.normalize(), maxR);
    }
    this.landSnap = false;

    // cios łapą: zamach przy policzku, szybki cios po łuku, chwila docisku, powrót na ziemię
    this.trail.visible = false;
    if (this.pawAnim < 1 && !climbing) {
      this.pawAnim = Math.min(1, this.pawAnim + dt / 0.3);
      const u = this.pawAnim, leg = this.legs[this.pawLeg], sd = leg.side, high = this.box > 0.3 || this.pawHigh;
      const W = _a.copy(Ps).addScaledVector(F, 0.06).addScaledVector(S, sd * 0.085).addScaledVector(UP, high ? 0.03 : -0.03); // zamach
      const T = _c.copy(Ps).addScaledVector(F, high ? 0.215 : 0.17).addScaledVector(S, sd * -0.012).addScaledVector(UP, high ? -0.035 : -0.15); // cel
      if (u < 0.28) { const e = u / 0.28; leg.pos.lerp(W, 0.35 + 0.65 * e * e); }
      else if (u < 0.52) { const e = 1 - Math.pow(1 - (u - 0.28) / 0.24, 3), hook = Math.sin(Math.PI * e); leg.pos.lerpVectors(W, T, e).addScaledVector(S, sd * 0.04 * hook).addScaledVector(UP, 0.025 * hook); }
      else if (u < 0.66) leg.pos.copy(T).addScaledVector(F, 0.015 * Math.sin((u - 0.52) / 0.14 * Math.PI));
      else { const e = (u - 0.66) / 0.34, e2 = e * e * (3 - 2 * e); const n = this.neutralFoot(this.pawLeg, _b); n.y = pos.y; leg.pos.lerpVectors(T, n, e2); leg.pos.y += 0.03 * Math.sin(Math.PI * e); }
      leg.swing = false; leg.settleT = 0;
      if (u > 0.3 && u < 0.72) { // biały ślad pazurów
        const k = (u - 0.3) / 0.42; this.trail.visible = true; this.trail.material.opacity = 0.75 * (1 - k) * (1 - k);
        _d.copy(S).multiplyScalar(-sd); _x.crossVectors(_d, F).normalize(); this._tm.makeBasis(_d, F, _x); this.trail.quaternion.setFromRotationMatrix(this._tm);
        this.trail.position.copy(Ps).addScaledVector(F, 0.1).addScaledVector(S, sd * 0.02).addScaledVector(UP, high ? -0.03 : -0.13); this.trail.scale.setScalar(0.9 + 0.5 * k);
      }
    }

    // ----- IK i ustawienie brył -----
    const slide = climbing ? 0 : clamp(speed / 2, 0, 1) * (1 - this.air);
    for (let i = 0; i < 4; i++) {
      const leg = this.legs[i]; (leg.root || (leg.root = V())).copy(leg.joint); // root: anatomiczne miejsce stawu, zanim łopatka „pojedzie” za stopą
      if (slide > 0) { // łopatka i biodro „jadą" za stopą: dłuższy krok bez prostowania nóg na sztywno
        const fw = leg.front ? fwF : fwH; _a.subVectors(leg.pos, leg.joint);
        const d = clamp(_a.dot(fw), -0.075, 0.075) * slide; leg.joint.addScaledVector(fw, d * 0.85); leg.joint.y -= Math.abs(d) * 0.25;
      }
      if (leg.front) {
        _a.copy(leg.pos).addScaledVector(dn, 0.028);
        _x.copy(fwF).multiplyScalar(-1).addScaledVector(S, leg.side * 0.25);
        ik2(leg.joint, _a, F_UP, F_LO, _x, leg.knee, leg.end);
        leg.paw.position.copy(leg.end).addScaledVector(dn, -0.012); _b.copy(leg.paw.position);
      } else {
        leg.hock.copy(leg.pos).addScaledVector(fwH, -0.04 - 0.02 * this.crouch + 0.03 * this.sit).addScaledVector(dn, H_MT * (0.92 - 0.5 * this.sit - 0.3 * this.lie));
        _x.copy(fwH).addScaledVector(Sh, leg.side * 0.3).addScaledVector(dn, 0.2);
        ik2(leg.joint, leg.hock, H_UP, H_LO, _x, leg.knee, leg.end);
        _a.subVectors(leg.pos, leg.hock); if (_a.lengthSq() < 1e-6) _a.copy(dn).multiplyScalar(-1);
        _a.normalize(); _b.copy(leg.end).addScaledVector(_a, H_MT);
        leg.paw.position.copy(_b).addScaledVector(dn, 0.006);
      }
      // korzeń nogi wchodzi w tułów z boku, jak prawdziwa kończyna
      { const P = leg.pts; const sd = leg.front ? S : Sh; P[0].copy(leg.joint).addScaledVector(dn, 0.03).addScaledVector(sd, -leg.side * 0.016); P[1].copy(leg.joint); P[2].lerpVectors(leg.joint, leg.knee, 0.5); P[3].copy(leg.knee); P[4].copy(leg.end); P[5].copy(_b);
        leg.skin.blendDir = (leg.out || (leg.out = V())).copy(sd).multiplyScalar(leg.side); leg.skin.blendUpto = 0.3;
        leg.skin.fromControls(P, leg.rx, leg.ry); leg.skin.build(leg.front ? fwF : fwH); }
      leg.paw.scale.set(0.021, climbing ? 0.021 : 0.015, 0.027); leg.paw.rotation.set(0, yaw, 0);
    }

    // tułów
    const mid = _a.addVectors(Ps, Ph).multiplyScalar(0.5).addScaledVector(dn, -0.006 + this.squash * 0.01 + (climbing ? 0 : this.backArch || 0));
    const br = (1 + breathe * 3) * (1 + 0.07 * this.puff);
    this.midP.copy(mid); this.br = br;

    // ----- głowa -----
    const hu = this.hu.copy(dn).multiplyScalar(1 - this.rollK).addScaledVector(UP, 0.35 * this.rollK);
    const hp = this.headPos.copy(Ps).addScaledVector(fwF, 0.088 + 0.035 * this.crouch + 0.02 * this.earFlat - 0.03 * this.sit)
      .addScaledVector(hu, 0.092 - 0.1 * this.crouch - 0.03 * this.earFlat + 0.02 * sitE - 0.03 * this.lie - 0.055 * this.sleep + (moving ? Math.sin(this.phase * Math.PI * 4 + 1) * 0.004 : 0))
      .addScaledVector(S, 0.05 * this.sleep).addScaledVector(fwF, -0.035 * this.sleep + 0.03 * this.eatK).addScaledVector(hu, -0.055 * this.eatK - 0.02 * this.arch);
    if (act === 'ear') hp.addScaledVector(hu, -0.045).addScaledVector(S, earSide * 0.03).addScaledVector(fwF, -0.02);
    hp.addScaledVector(fwF, 0.035 * this.bunt * (0.5 + 0.5 * Math.sin(t * 3.2))).addScaledVector(hu, -0.035 * this.cower - 0.02 * this.bunt + 0.012 * this.yawn);
    let ty = 0, tp = 0;
    let shake = 0, licking = false, tilt = 0;
    if (climbing) { ty = clamp(cat.climbSide * 0.5, -0.6, 0.6); tp = 0.75; }
    else if (killU >= 0) { // ugryzienie w kark, potem potrząsanie
      if (hold) { ty = 0; tp = -0.8; } else { tp = -0.2; shake = Math.sin(t * 40) * 0.7 * Math.min(1, (1 - killU) * 3); }
    } else if (eating && this.pinning) { ty = Math.sin(t * 3.1) * 0.18; tp = -0.9 + 0.5 * Math.pow(Math.max(0, Math.sin(t * 6.5)), 3); tilt = Math.sin(t * 2.3) * 0.4; } // szarpanie w górę, żucie bokiem pyska
    else if (act === 'yawn') { tp = 0.55 * this.yawn; }
    else if (act === 'ear') { ty = earSide * 0.45; tp = -0.2; tilt = earSide * 0.5 + Math.sin(t * 28) * 0.04; }
    else if (act === 'sun') { ty = Math.sin(t * 0.7) * 0.5; tp = 0.15; }
    else if (this.bunt > 0.3) { tp = -0.25; tilt = Math.sin(t * 3.2) * 0.55; if (look) { _b.subVectors(look, hp); ty = angDiff(yaw, Math.atan2(_b.x, _b.z)) * 0.6; } }
    else if (scratching) { ty = 0; tp = 0.5; }
    else if (eating) { ty = Math.sin(t * 1.7) * 0.1; tp = -0.85 + Math.abs(Math.sin(t * 7)) * 0.07 + (Math.sin(t * 0.9) > 0.93 ? 0.5 : 0); tilt = Math.sin(t * 2.1) * 0.3; } // z miski: drobne kęsy, czasem rozgląda się
    else if (this.arch > 0.3 && look) { _b.subVectors(look, hp); ty = angDiff(yaw, Math.atan2(_b.x, _b.z)); tp = 0.1; }
    else if (act === 'pawL' || act === 'pawR') {
      const sd = act === 'pawL' ? 1 : -1;
      if (au < 0.45) { ty = sd * 0.3; tp = -0.5 + Math.sin(t * 14) * 0.05; licking = true; } else { ty = sd * 0.35; tp = -0.15 + Math.sin(t * 9) * 0.06; }
    } else if (act === 'flank') { ty = 1.25; tp = -0.45 + Math.sin(t * 12) * 0.06; licking = true; }
    else if (this.sleep > 0.3) { ty = 1.15; tp = -0.6; }
    else if (look) {
      _b.subVectors(look, hp);
      ty = angDiff(yaw, Math.atan2(_b.x, _b.z)); tp = Math.atan2(_b.y, Math.hypot(_b.x, _b.z));
    } else {
      this.glance.t -= dt;
      if (this.glance.t <= 0) { this.glance.t = 1.5 + Math.random() * 3.5; const idle = speed < 0.2; this.glance.yaw = idle ? (Math.random() - 0.5) * 1.6 : 0; this.glance.pitch = idle ? (Math.random() - 0.4) * 0.4 : 0; }
      if (speed > 0.5) { this.glance.yaw = 0; this.glance.pitch = 0; }
      ty = this.glance.yaw + clamp(cat.turnRate * 0.05, -0.5, 0.5); tp = this.glance.pitch + (air ? clamp(cat.vel.y * 0.03, -0.4, 0.2) : 0);
    }
    this.headYaw = damp(this.headYaw, clamp(ty, -1.25, 1.25), 9, dt);
    tp += 0.35 * this.pet - 0.18 * pk;
    this.headPitch = damp(this.headPitch, clamp(tp, -0.7, 0.8), 9, dt);
    this.head.position.copy(hp);
    this.headTilt = damp(this.headTilt || 0, tilt, 8, dt);
    this.head.rotation.set(-this.headPitch - this.pitch * 0.3 * (1 - gal), yaw + this.headYaw + shake, shake * 0.4 + this.headTilt + this.rollAng * 0.85, 'YXZ');
    this.tongue.visible = licking || eating || cat.hissT > 0 || this.yawn > 0.3; if (this.tongue.visible) this.tongue.position.z = 0.064 + Math.max(0, Math.sin(t * 14)) * 0.012;
    _b.copy(Ps).addScaledVector(fwF, 0.03).addScaledVector(dn, 0.03);
    _c.copy(hp).addScaledVector(fwF, -0.02).addScaledVector(dn, -0.01);
    { // skóra: zad → biodra → środek → łopatki → pierś → szyja → głowa
      const P = this.skinPts, rx = this.skinRx, ry = this.skinRy, br = this.br, sq = 1 + this.squash * 0.12;
      const ax = _d.subVectors(Ps, Ph).normalize();
      P[0].copy(Ph).addScaledVector(ax, -0.082).addScaledVector(dn, 0.004); rx[0] = 0.002; ry[0] = 0.002;
      P[1].copy(Ph).addScaledVector(ax, -0.05); rx[1] = 0.056; ry[1] = 0.058;
      P[2].copy(Ph); rx[2] = 0.07 * sq; ry[2] = 0.074;
      P[3].copy(this.midP); rx[3] = 0.071 * br * sq; ry[3] = 0.074 * br;
      P[4].copy(Ps); rx[4] = 0.069 * br; ry[4] = 0.078 * br;
      P[5].copy(_b).addScaledVector(fwF, 0.03).addScaledVector(dn, -0.012); rx[5] = 0.054; ry[5] = 0.06;
      P[6].lerpVectors(P[5], _c, 0.6); rx[6] = 0.043; ry[6] = 0.045;
      P[7].copy(hp).addScaledVector(fwF, -0.004); rx[7] = 0.036; ry[7] = 0.036;
      this.skin.fromControls(P, rx, ry); this.skin.build(dn);
    }
    this.mouthPos.set(0, -0.03, 0.07).applyQuaternion(this.head.quaternion).add(hp);

    // uszy, oczy
    this.earNext -= dt;
    if (this.earNext <= 0) { this.earNext = 0.8 + Math.random() * 3; this.earTwitch[Math.random() < 0.5 ? 0 : 1] = 1; }
    for (let i = 0; i < 2; i++) {
      this.earTwitch[i] = Math.max(0, this.earTwitch[i] - dt * 7);
      const e = this.ears[i], sx = e.userData.sx;
      e.rotation.set(-0.15 - this.earFlat * 0.95, 0, -sx * (0.22 + this.earFlat * 0.35) + sx * Math.sin(this.earTwitch[i] * Math.PI) * 0.35);
    }
    this.blink.t -= dt;
    if (this.blink.t <= 0) { this.blink.t = 2.5 + Math.random() * 4; this.blink.v = 1; }
    this.blink.v = Math.max(0, this.blink.v - dt * 8);
    const open = (1 - Math.sin(Math.min(1, this.blink.v) * Math.PI) * 0.92) * (1 - 0.35 * this.sit * (0.5 + 0.5 * Math.sin(t * 0.4))) * (1 - 0.3 * this.lie) * (1 - 0.93 * this.sleep) * (licking ? 0.55 : 1) * (1 - 0.6 * this.pet) * (1 - 0.9 * this.yawn) * (1 - 0.7 * this.hit) * (1 - 0.5 * this.bunt) * (act === 'ear' || act === 'sun' ? 0.45 : 1);
    for (let i = 0; i < 2; i++) {
      this.eyes[i].scale.set(0.015, 0.015 * open, 0.012);
      this.pupils[i].scale.set(lerp(0.0035, 0.009, Math.max(this.hunt, this.puff, this.cower)), 0.0105 * open, 0.005);
    }

    // ----- ogon -----
    const base = _a.copy(Ph).addScaledVector(fwH, -0.065).addScaledVector(dn, 0.028);
    const tl = this.tail;
    // ogon jedzie razem z kotem; tylko część ruchu ciała daje „ciągnięcie"
    if (!first) { _c.subVectors(base, tl[0].p); if (_c.lengthSq() < 4) for (let i = 1; i <= TAIL_N; i++) tl[i].p.addScaledVector(_c, 0.88); }
    tl[0].p.copy(base);
    const sway = Math.sin(t * (this.hunt > 0.5 ? 7 : 1.7)) * (this.hunt > 0.5 ? 0.25 : 0.35);
    let prev = tl[0].p;
    const rest = _b.copy(base);
    for (let i = 1; i <= TAIL_N; i++) {
      const u = i / TAIL_N;
      // kąt uniesienia odcinka: w górę „znak zapytania", nisko przy skradaniu, prosto w biegu
      const happy = lerp(0.9, 2.3, u), low = lerp(-0.25, 0.25, u), run = lerp(0.25, -0.1, u), fly = lerp(0.5, 1.0, u);
      let el = lerp(happy, low, this.hunt);
      el = lerp(el, run, clamp((speed - 3.2) / 3, 0, 1));
      el = lerp(el, fly, this.air);
      el = lerp(el, lerp(0.15, -0.05, u), Math.max(this.sit, this.lie));
      el = lerp(el, lerp(0.35, 1.1, u), this.climb);
      el = lerp(el, lerp(0.0, 0.1, u), this.eatK); el = lerp(el, lerp(1.2, 1.7, u), this.arch); el = lerp(el, lerp(1.35, 1.62, u), this.tailUp * (1 - this.arch)); el = lerp(el, lerp(-0.5, -1.1, u), this.cower);
      let lat = (this.beam || 0) * Math.sin(t * 5) * 0.5 * u + sway * u * u * (this.hunt > 0.5 ? (u > 0.6 ? 1 : 0.1) : 1) - clamp(cat.turnRate * 0.06, -0.6, 0.6) * u + this.sit * (0.5 * u + 2.5 * u * u) + this.sleep * u * 0.9 + (this.lie > 0.5 && u > 0.7 ? Math.sin(t * 1.3) * Math.max(0, Math.sin(t * 0.37)) * 0.5 : 0);
      lat += this.lash * Math.sin(t * 10) * 0.9 * u + this.tailUp * Math.sin(t * 26) * 0.07 * u;
      const ce = Math.cos(el), se = Math.sin(el);
      rest.addScaledVector(fwH, -ce * TAIL_SEG * Math.cos(lat)).addScaledVector(Sh, Math.sin(lat) * TAIL_SEG * (Math.abs(ce) + 0.5)).addScaledVector(dn, se * TAIL_SEG);
      const p = tl[i].p;
      if (first) p.copy(rest);
      p.lerp(rest, 1 - Math.exp(-lerp(26, 9, u) * dt));
      if (!climbing && p.y < pos.y + 0.015) p.y = pos.y + 0.015; // ogon nie wchodzi w ziemię
      _c.subVectors(p, prev); const len = _c.length() || 1e-5; p.copy(prev).addScaledVector(_c, TAIL_SEG / len);
      prev = p;
    }
    { // ogon: gładka rura przez punkty łańcucha, grubsza gdy sierść stoi dęba
      const puff = 1 + 1.1 * Math.max(this.arch, this.puff), P = this.tailPts, R = this.tailR;
      for (let i = 0; i <= TAIL_N; i++) { P[i].copy(this.tail[i].p); R[i] = lerp(0.022, 0.014, i / TAIL_N) * (i === 0 ? 1 : puff); }
      P[TAIL_N + 1].copy(this.tail[TAIL_N].p).addScaledVector(_c.subVectors(this.tail[TAIL_N].p, this.tail[TAIL_N - 1].p).normalize(), 0.014); R[TAIL_N + 1] = 0.003;
      this.tailSkin.fromControls(P, R, R); this.tailSkin.build(dn);
    }
    this.inited = true;
  }
}
