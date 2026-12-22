// Plac testowy z szarych brył: wszystko, na czym sprawdzamy ruch kota.
import * as THREE from 'three';
import { RAPIER, G_WORLD, G_PROP, cg } from './physics.js';
import { buildCity } from './city.js';

const WORLD_GROUPS = cg(G_WORLD, 0xffff);
const PROP_GROUPS = cg(G_PROP, 0xffff);

function gridTexture(base, line, cells = 1) {
  const c = document.createElement('canvas');
  c.width = c.height = 128;
  const g = c.getContext('2d');
  g.fillStyle = base; g.fillRect(0, 0, 128, 128);
  g.strokeStyle = line; g.lineWidth = 2;
  const step = 128 / cells;
  for (let i = 0; i <= cells; i++) {
    g.beginPath(); g.moveTo(i * step, 0); g.lineTo(i * step, 128); g.stroke();
    g.beginPath(); g.moveTo(0, i * step); g.lineTo(128, i * step); g.stroke();
  }
  const t = new THREE.CanvasTexture(c);
  t.wrapS = t.wrapT = THREE.RepeatWrapping;
  t.colorSpace = THREE.SRGBColorSpace;
  t.anisotropy = 4;
  return t;
}

export function buildLevel(scene, world) {
  const dynamic = [];      // { body, mesh }
  const climbable = new Set(); // uchwyty brył, po których kot się wspina
  const group = new THREE.Group();
  scene.add(group);

  const M = (color, extra = {}) => new THREE.MeshStandardMaterial({ color, roughness: 0.9, metalness: 0, ...extra });
  const mat = {
    wall: M(0xcfc8bb), wall2: M(0xb9b3a8), plat: M(0xaab4bf), dark: M(0x6f6a64),
    wood: M(0xb08a5a), roof: M(0x9a5b4a), glass: M(0x7fa6c4, { roughness: 0.3 }),
    card: M(0xc49a62), bin: M(0x4f7d5a), cup: M(0xf4f1ea), red: M(0xd8493f),
    pink: M(0xe58fb0), pot: M(0xb5643c), leaf: M(0x5f9d55), trunk: M(0x7a5a3c),
    hedge: M(0x4d8050), book: M(0x4a6fa5), bed: M(0x8fa3c9), bowl: M(0x3f6fb5), food: M(0x8a5a3a),
  };

  const boxGeo = new THREE.BoxGeometry(1, 1, 1);
  const cylGeo = new THREE.CylinderGeometry(1, 1, 1, 20);
  const sphGeo = new THREE.SphereGeometry(1, 20, 14);
  const _q = new THREE.Quaternion(), _e = new THREE.Euler();

  function addMesh(geo, m, x, y, z, sx, sy, sz, q, shadow = true) {
    const mesh = new THREE.Mesh(geo, m);
    mesh.position.set(x, y, z); mesh.scale.set(sx, sy, sz);
    if (q) mesh.quaternion.copy(q);
    mesh.castShadow = shadow; mesh.receiveShadow = true;
    group.add(mesh);
    return mesh;
  }

  /** Stała bryła. x,z: środek; y0: spód; w,h,d: rozmiar. */
  function sbox(x, y0, z, w, h, d, m = mat.wall, o = {}) {
    let q = null;
    if (o.rx || o.ry || o.rz) { _e.set(o.rx || 0, o.ry || 0, o.rz || 0); q = _q.setFromEuler(_e).clone(); }
    const cy = o.center ? y0 : y0 + h / 2;
    if (o.visible !== false) addMesh(boxGeo, m, x, cy, z, w, h, d, q);
    if (o.collide !== false) {
      const desc = RAPIER.ColliderDesc.cuboid(w / 2, h / 2, d / 2).setTranslation(x, cy, z)
        .setCollisionGroups(WORLD_GROUPS).setFriction(0.9);
      if (q) desc.setRotation({ x: q.x, y: q.y, z: q.z, w: q.w });
      const col = world.createCollider(desc);
      if (o.climb) climbable.add(col.handle);
    }
  }
  function scyl(x, y0, z, r, h, m, climb = false) {
    addMesh(cylGeo, m, x, y0 + h / 2, z, r, h, r);
    const col = world.createCollider(RAPIER.ColliderDesc.cylinder(h / 2, r).setTranslation(x, y0 + h / 2, z).setCollisionGroups(WORLD_GROUPS));
    if (climb) climbable.add(col.handle);
  }

  function dyn(desc, mesh, x, y, z, o = {}) {
    const body = world.createRigidBody(RAPIER.RigidBodyDesc.dynamic().setTranslation(x, y, z)
      .setLinearDamping(o.linDamp ?? 0.05).setAngularDamping(o.angDamp ?? 0.3).setCanSleep(true));
    desc.setCollisionGroups(PROP_GROUPS).setDensity(o.density ?? 200)
      .setFriction(o.friction ?? 0.7).setRestitution(o.restitution ?? 0.1);
    world.createCollider(desc, body);
    dynamic.push({ body, mesh });
    return body;
  }
  function dbox(x, y0, z, w, h, d, m, o) {
    const mesh = addMesh(boxGeo, m, x, y0 + h / 2, z, w, h, d);
    return dyn(RAPIER.ColliderDesc.cuboid(w / 2, h / 2, d / 2), mesh, x, y0 + h / 2, z, o);
  }
  function dcyl(x, y0, z, r, h, m, o) {
    const mesh = addMesh(cylGeo, m, x, y0 + h / 2, z, r, h, r);
    return dyn(RAPIER.ColliderDesc.cylinder(h / 2, r), mesh, x, y0 + h / 2, z, o);
  }
  function dball(x, y0, z, r, m, o) {
    const mesh = addMesh(sphGeo, m, x, y0 + r, z, r, r, r);
    return dyn(RAPIER.ColliderDesc.ball(r), mesh, x, y0 + r, z, o);
  }

  // ---------- podłoże ----------
  const SIZE = 70;
  const gtex = gridTexture('#93b07d', '#86a472');
  gtex.repeat.set(SIZE, SIZE);
  const ground = new THREE.Mesh(new THREE.PlaneGeometry(SIZE, SIZE), new THREE.MeshStandardMaterial({ map: gtex, roughness: 1 }));
  ground.rotation.x = -Math.PI / 2; ground.receiveShadow = true; group.add(ground);
  world.createCollider(RAPIER.ColliderDesc.cuboid(SIZE / 2, 0.5, SIZE / 2).setTranslation(0, -0.5, 0).setCollisionGroups(WORLD_GROUPS).setFriction(1));
  // utwardzony placyk na środku
  const ptex = gridTexture('#c9c4ba', '#b8b3a9'); ptex.repeat.set(20, 16);
  const pave = new THREE.Mesh(new THREE.PlaneGeometry(20, 16), new THREE.MeshStandardMaterial({ map: ptex, roughness: 1 }));
  pave.rotation.x = -Math.PI / 2; pave.position.set(0, 0.005, -2); pave.receiveShadow = true; group.add(pave);

  // granice: żywopłot + niewidzialna ściana
  const B = 31;
  for (const [x, z, w, d] of [[0, -B, 2 * B, 0.8], [0, B, 2 * B, 0.8], [-B, 0, 0.8, 2 * B], [B, -17, 0.8, 28], [B, 17, 0.8, 28]]) { // we wschodnim żywopłocie jest furtka do miasta
    sbox(x, 0, z, w, 0.7, d, mat.hedge, { collide: false });
    sbox(x, 0, z, w, 14, d, mat.hedge, { visible: false });
  }

  // ---------- schodki do kalibracji skoku ----------
  for (let i = 0; i < 6; i++) sbox(-13 + i * 1.4, 0, -5, 1.2, 0.3 * (i + 1), 1.2, i % 2 ? mat.plat : mat.wall2);

  // ---------- murek i wąski płot ----------
  sbox(1, 0, -10, 10, 1.0, 0.25, mat.wall);
  sbox(9, 0, -8, 0.07, 1.2, 8, mat.wood, { climb: true });
  for (let i = 0; i <= 4; i++) sbox(9, 0, -12 + i * 2, 0.12, 1.25, 0.12, mat.wood, { climb: true });
  // wysoki drewniany parkan do wspinaczki
  sbox(-20, 0, -8, 0.1, 2.6, 7, mat.wood, { climb: true });

  // ---------- kosze, kartony ----------
  for (const [x, z] of [[3, -11.2], [3.8, -11.3], [4.7, -11.1]]) dcyl(x, 0, z, 0.27, 0.85, mat.bin, { density: 28, friction: 0.8 });
  dbox(-6, 0, -12, 0.5, 0.45, 0.5, mat.card, { density: 14 });
  dbox(-5.4, 0, -12.1, 0.45, 0.4, 0.45, mat.card, { density: 14 });
  dbox(-5.7, 0.46, -12, 0.42, 0.4, 0.42, mat.card, { density: 14 });
  dbox(-6.6, 0, -11.6, 0.6, 0.3, 0.4, mat.card, { density: 14 });

  // ---------- blok z parapetami do wspinaczki ----------
  const BZ = -16; // lico ściany
  sbox(0, 0, BZ - 3, 16, 6.2, 6, mat.wall);
  const ledges = [[-5, 1.1], [-3.4, 2.4], [-1.8, 3.7], [-0.2, 5.0], [3, 1.1], [5, 1.1]];
  for (const [x, top] of ledges) {
    sbox(x, top - 0.1, BZ + 0.225, 1.4, 0.1, 0.45, mat.plat);
    sbox(x, top + 0.1, BZ + 0.02, 1.1, 0.9, 0.04, mat.glass, { collide: false });
  }
  // balkon i klimatyzator
  sbox(4, 2.3, BZ + 0.6, 2.6, 0.12, 1.2, mat.plat);
  sbox(4, 2.42, BZ + 1.17, 2.6, 0.5, 0.05, mat.dark);
  sbox(1.2, 1.7, BZ + 0.25, 0.8, 0.5, 0.5, mat.dark);
  // komin i antena na dachu
  sbox(-4, 6.2, BZ - 3, 0.8, 0.9, 0.8, mat.roof);
  sbox(5, 6.2, BZ - 4, 0.08, 1.6, 0.08, mat.dark);
  // doniczki na parapetach
  dcyl(3.3, 1.1, BZ + 0.25, 0.07, 0.12, mat.pot, { density: 300 });
  dcyl(5.2, 1.1, BZ + 0.28, 0.07, 0.12, mat.pot, { density: 300 });

  // ---------- domek z wnętrzem ----------
  const hx0 = 10, hx1 = 16, hz0 = 2.5, hz1 = 7.5, H = 2.6, T = 0.2;
  // ściana zachodnia z drzwiami (środek z=5, szer. 0.9)
  sbox(hx0, 0, (hz0 + 4.55) / 2, T, H, 4.55 - hz0, mat.wall);
  sbox(hx0, 0, (5.45 + hz1) / 2, T, H, hz1 - 5.45, mat.wall);
  sbox(hx0, 2.0, 5, T, H - 2.0, 0.9, mat.wall);
  // wschodnia, południowa
  sbox(hx1, 0, 5, T, H, hz1 - hz0 + T, mat.wall);
  sbox(13, 0, hz1, hx1 - hx0 + T, H, T, mat.wall);
  // północna z oknem (x 12.4..13.6, y 1.0..2.0)
  sbox((hx0 + 12.4) / 2, 0, hz0, 12.4 - hx0 + T, H, T, mat.wall);
  sbox((13.6 + hx1) / 2, 0, hz0, hx1 - 13.6 + T, H, T, mat.wall);
  sbox(13, 0, hz0, 1.2, 1.0, T, mat.wall);
  sbox(13, 2.0, hz0, 1.2, H - 2.0, T, mat.wall);
  sbox(13, 0.94, hz0 - 0.2, 1.4, 0.06, 0.35, mat.plat); // parapet zewn.
  // dach
  sbox(13, H, 5, hx1 - hx0 + 0.8, 0.15, hz1 - hz0 + 0.8, mat.roof);
  // podłoga (wizualnie)
  const ftex = gridTexture('#c9a878', '#b89868'); ftex.repeat.set(6, 5);
  const floor = new THREE.Mesh(new THREE.PlaneGeometry(5.8, 4.8), new THREE.MeshStandardMaterial({ map: ftex, roughness: 1 }));
  floor.rotation.x = -Math.PI / 2; floor.position.set(13, 0.006, 5); floor.receiveShadow = true; group.add(floor);
  const lamp = new THREE.PointLight(0xffd9a8, 6, 9, 1.6); lamp.position.set(13, 2.2, 5); group.add(lamp);
  // stół z kubkami
  sbox(14.6, 0.7, 3.9, 1.2, 0.05, 0.7, mat.wood);
  for (const [dx, dz] of [[-0.52, -0.28], [0.52, -0.28], [-0.52, 0.28], [0.52, 0.28]]) sbox(14.6 + dx, 0, 3.9 + dz, 0.06, 0.7, 0.06, mat.wood);
  dcyl(14.3, 0.75, 3.8, 0.035, 0.09, mat.cup, { density: 380 });
  dcyl(14.7, 0.75, 4.05, 0.035, 0.09, mat.cup, { density: 380 });
  dcyl(15.0, 0.75, 3.75, 0.05, 0.2, mat.red, { density: 250 });
  // krzesło
  sbox(13.7, 0.42, 3.9, 0.4, 0.04, 0.4, mat.wood);
  sbox(13.52, 0.46, 3.9, 0.04, 0.45, 0.4, mat.wood);
  for (const [dx, dz] of [[-0.17, -0.17], [0.17, -0.17], [-0.17, 0.17], [0.17, 0.17]]) sbox(13.7 + dx, 0, 3.9 + dz, 0.04, 0.42, 0.04, mat.wood);
  // półka z książkami
  sbox(15.76, 1.25, 6.2, 0.28, 0.04, 1.8, mat.wood);
  dbox(15.76, 1.29, 5.6, 0.16, 0.22, 0.05, mat.book, { density: 300 });
  dbox(15.76, 1.29, 5.9, 0.16, 0.2, 0.06, mat.red, { density: 300 });
  dcyl(15.76, 1.29, 6.4, 0.06, 0.1, mat.pot, { density: 300 });
  dcyl(15.76, 1.29, 6.8, 0.04, 0.16, mat.cup, { density: 300 });
  // łóżko i miska
  sbox(11.2, 0, 6.8, 1.9, 0.42, 0.9, mat.bed);
  sbox(10.5, 0.42, 6.8, 0.45, 0.1, 0.7, mat.cup);
  scyl(11.0, 0, 3.2, 0.11, 0.05, mat.bowl);
  addMesh(cylGeo, mat.food, 11.0, 0.05, 3.2, 0.085, 0.012, 0.085, null, false);
  // doniczka na parapecie
  dcyl(13.3, 1.0, hz0 - 0.22, 0.07, 0.12, mat.pot, { density: 300 });

  // ---------- stolik kawiarniany ----------
  sbox(-7, 0.68, 3, 0.9, 0.05, 0.9, mat.wood);
  scyl(-7, 0, 3, 0.05, 0.68, mat.dark);
  dcyl(-7.2, 0.73, 3.1, 0.035, 0.09, mat.cup, { density: 380 });
  dcyl(-6.85, 0.73, 2.8, 0.035, 0.09, mat.cup, { density: 380 });
  dcyl(-6.9, 0.73, 3.25, 0.03, 0.22, mat.bin, { density: 220 });
  dcyl(-7.15, 0.73, 2.75, 0.09, 0.015, mat.cup, { density: 400 });
  for (const sx of [-1, 1]) {
    sbox(-7 + sx * 0.85, 0.42, 3, 0.4, 0.04, 0.4, mat.plat);
    sbox(-7 + sx * 1.03, 0.46, 3, 0.04, 0.42, 0.4, mat.plat);
    for (const [dx, dz] of [[-0.17, -0.17], [0.17, -0.17], [-0.17, 0.17], [0.17, 0.17]]) sbox(-7 + sx * 0.85 + dx, 0, 3 + dz, 0.04, 0.42, 0.04, mat.dark);
  }

  // ---------- piłka i kłębek ----------
  dball(3, 0, 8, 0.1, mat.red, { density: 60, restitution: 0.75, friction: 0.5, angDamp: 0.4 });
  dball(-2, 0, 7, 0.07, mat.pink, { density: 40, restitution: 0.4, angDamp: 0.6 });

  // ---------- rampa, platforma, stroma zjeżdżalnia ----------
  const a = Math.asin(1.5 / 4);
  sbox(-15, 0.75 - 0.1 * Math.cos(a), 7 + 2 * Math.cos(a), 1.6, 0.2, 4, mat.plat, { rx: -a, center: true });
  sbox(-15, 0, 7 + 4 * Math.cos(a) + 1, 2, 1.5, 2, mat.wall2);
  const s = THREE.MathUtils.degToRad(58), sl = 1.5 / Math.sin(s);
  sbox(-15, 0.75 - 0.1 * Math.cos(s), 7 + 4 * Math.cos(a) + 2 + (sl / 2) * Math.cos(s), 1.6, 0.2, sl, mat.dark, { rx: s, center: true });

  // ---------- drzewa (pień i konary do wspinaczki) ----------
  function tree(x, z, h, r, limbs, crowns) {
    scyl(x, 0, z, r, h, mat.trunk, true);
    for (const [dx, y, dz, w, d] of limbs) sbox(x + dx, y, z + dz, w, 0.16, d, mat.trunk, { climb: true });
    for (const [dx, y, dz, cr] of crowns) addMesh(new THREE.IcosahedronGeometry(1, 1), mat.leaf, x + dx, y, z + dz, cr, cr * 0.85, cr);
  }
  tree(5, 13, 3.4, 0.22, [[0.95, 1.6, 0, 1.9, 0.3], [0, 2.45, -0.9, 0.3, 1.9], [-0.9, 3.2, 0.4, 1.9, 0.3]],
    [[0, 4.1, 0, 1.7], [1.1, 3.5, -0.6, 1.2], [-1.1, 3.7, 0.6, 1.25]]);
  tree(-13, 21, 5.2, 0.3, [[1.2, 2.2, 0, 2.4, 0.34], [0, 3.3, 1.2, 0.34, 2.4], [-1.2, 4.3, 0, 2.4, 0.34], [0, 5.0, -1.0, 0.34, 2.0]],
    [[0, 6.1, 0, 2.3], [1.6, 5.2, 0.8, 1.6], [-1.5, 5.6, -0.7, 1.7]]);
  // krzaki (bez kolizji: kot się w nich chowa)
  for (const [x, z, r] of [[-10, 14, 0.9], [-11.2, 14.6, 0.7], [12, 16, 1.0], [-3, 20, 0.8]]) {
    addMesh(new THREE.IcosahedronGeometry(1, 1), mat.hedge, x, r * 0.55, z, r, r * 0.7, r);
  }

  // ---------- trawa (jedno wywołanie rysowania, bez kolizji) ----------
  {
    const N = 16000, blade = new THREE.ConeGeometry(0.022, 0.1, 3, 1); blade.translate(0, 0.05, 0);
    const grass = new THREE.InstancedMesh(blade, new THREE.MeshStandardMaterial({ roughness: 1 }), N);
    const m4 = new THREE.Matrix4(), q = new THREE.Quaternion(), e = new THREE.Euler(), sc = new THREE.Vector3(), ps = new THREE.Vector3(), col = new THREE.Color();
    let n = 0, guard = 0;
    while (n < N && guard++ < N * 4) {
      const x = (Math.random() - 0.5) * 60, z = (Math.random() - 0.5) * 60;
      if (Math.abs(x) < 10.3 && z > -10.3 && z < 6.3) continue;                 // placyk
      if (x > 9.6 && x < 16.4 && z > 2.1 && z < 7.9) continue;                  // domek
      if (Math.abs(x) < 8.2 && z < -15.8 && z > -22.2) continue;                // blok
      e.set((Math.random() - 0.5) * 0.5, Math.random() * 6.28, (Math.random() - 0.5) * 0.5); q.setFromEuler(e);
      const h = 0.5 + Math.random() * 0.9; sc.set(1, h, 1); ps.set(x, 0, z); m4.compose(ps, q, sc); grass.setMatrixAt(n, m4);
      col.setHSL(0.26 + Math.random() * 0.06, 0.38 + Math.random() * 0.15, 0.3 + Math.random() * 0.14); grass.setColorAt(n, col); n++;
    }
    grass.count = n; grass.receiveShadow = true; grass.frustumCulled = false; group.add(grass);
    // stokrotki
    const fl = new THREE.InstancedMesh(new THREE.SphereGeometry(0.022, 6, 4), new THREE.MeshStandardMaterial({ roughness: 0.8 }), 260);
    for (let i = 0; i < 260; i++) { const x = (Math.random() - 0.5) * 58, z = 9 + Math.random() * 20; m4.makeTranslation(x, 0.12 + Math.random() * 0.05, z); fl.setMatrixAt(i, m4); fl.setColorAt(i, col.set(Math.random() < 0.7 ? 0xffffff : 0xf2c43d)); }
    group.add(fl);
  }

  // ---------- dane dla zwierzyny ----------
  const perches = [
    new THREE.Vector3(6.6, 1.76, 13), new THREE.Vector3(5, 2.61, 11.5), new THREE.Vector3(3.4, 3.36, 13.4),
    new THREE.Vector3(-6, 6.2, BZ - 0.4), new THREE.Vector3(2, 6.2, BZ - 0.3), new THREE.Vector3(6.5, 6.2, BZ - 0.5),
    new THREE.Vector3(12, 2.75, 3), new THREE.Vector3(14.5, 2.75, 7), new THREE.Vector3(9, 1.25, -6),
    new THREE.Vector3(-11.4, 2.36, 21), new THREE.Vector3(-13, 3.46, 22.6), new THREE.Vector3(-14.6, 4.46, 21),
  ];
  const birdSpots = [
    { x: 2, z: 17, r: 3 }, { x: 8, z: 19, r: 2.5 }, { x: -8, z: 17, r: 3 }, { x: -3, z: 12, r: 2 }, { x: -1, z: -1, r: 2.5 }, { x: -9, z: 8, r: 2 },
  ];
  const flutterSpots = [{ x: -10.5, z: 14.2 }, { x: 12, z: 16 }, { x: -3, z: 20 }, { x: 1, z: 9 }];
  const mousePaths = [
    { a: new THREE.Vector3(-3.6, 0, -9.7), b: new THREE.Vector3(5.6, 0, -9.7) },
    { a: new THREE.Vector3(-7.4, 0, BZ + 0.25), b: new THREE.Vector3(7.4, 0, BZ + 0.25) },
  ];
  // ---------- miasto za furtką ----------
  const city = buildCity({ world, group, climbable, sbox, dbox, dcyl, mat });
  perches.push(...city.perches); birdSpots.push(...city.birdSpots); mousePaths.push(...city.mousePaths); flutterSpots.push(...city.flutterSpots);

  // nory (ciemne plamki przy ścianie)
  for (const p of mousePaths) for (const h of [p.a, p.b]) {
    addMesh(sphGeo, mat.dark, h.x, 0.02, h.z, 0.09, 0.07, 0.05, null, false).material = new THREE.MeshBasicMaterial({ color: 0x1a1512 });
  }

  function sync() {
    for (const d of dynamic) {
      if (d.body.isSleeping()) continue;
      const t = d.body.translation(), r = d.body.rotation();
      d.mesh.position.set(t.x, t.y, t.z);
      d.mesh.quaternion.set(r.x, r.y, r.z, r.w);
      // co spadnie poza świat, wraca na plac
      if (t.y < -5) { d.body.setTranslation({ x: 0, y: 2, z: 0 }, true); d.body.setLinvel({ x: 0, y: 0, z: 0 }, true); }
    }
  }

  return { group, dynamic, sync, spawn: new THREE.Vector3(0, 0, 6), spawnYaw: Math.PI, city, perches, birdSpots, mousePaths, flutterSpots, climbable };
}
