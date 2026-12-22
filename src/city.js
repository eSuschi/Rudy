// Dzielnica za furtką: ulice, sklep rybny, blok z klatką schodową, parking, garaże, kiosk i park ze stawem.
// Bryły stałe idą do kilku wspólnych siatek (instancje z kolorem), żeby miasto nie kosztowało setek wywołań rysowania.
import * as THREE from 'three';
import { RAPIER, G_WORLD, cg } from './physics.js';
import { Human } from './npc.js';

const WG = cg(G_WORLD, 0xffff);
const rnd = (a, b) => a + Math.random() * (b - a);
const pick = (a) => a[(Math.random() * a.length) | 0];
const V = (x, y, z) => new THREE.Vector3(x, y, z);
function angDiff(a, b) { let d = (b - a) % (Math.PI * 2); if (d > Math.PI) d -= Math.PI * 2; if (d < -Math.PI) d += Math.PI * 2; return d; }

const C = {
  asphalt: 0x4b4d52, walk: 0xbdb8ae, line: 0xe9e6dc, grass: 0x93b07d, sand: 0xd9c9a0, hedge: 0x4d8050,
  shop: 0xe7dcc6, roof: 0x9a5b4a, red: 0xc9463c, glass: 0x7fa6c4, wood: 0xb08a5a, ice: 0xcfe6f2, tile: 0xd8d4cc,
  blockA: 0xd9cfbd, blockB: 0xc7d2cf, stair: 0xa9a59c, win: 0x4a6687, door: 0x6b4a32, metal: 0x8a8f95, dark: 0x2a2a2e,
  garage: 0xbab3a6, gdoor: 0x5f7a8c, bin: 0x3f7a55, kiosk: 0x4f8f6a, trunk: 0x7a5a3c, leaf: 0x5f9d55, leaf2: 0x4f8f4c, bowl: 0x3f6fb5, mat: 0x7a4a2c,
};
const POND = { x: 80, z: 21, rx: 9, rz: 6 };

/** Statyczna część miasta. h: narzędzia z level.js. Zwraca punkty dla zwierzyny i dla mieszkańców. */
export function buildCity(h) {
  const { world, group, climbable } = h;
  const boxes = [], cyls = [], blobs = [];
  const _e = new THREE.Euler(), _q = new THREE.Quaternion();
  /** Bryła: x,z środek, y0 spód. Kolizja jak w sbox, rysowanie w jednej wspólnej siatce. */
  const B = (x, y0, z, w, hh, d, color, o = {}) => {
    if (o.collide !== false) h.sbox(x, y0, z, w, hh, d, null, { ...o, visible: false });
    boxes.push([x, y0 + hh / 2, z, w, hh, d, color, o.rx || 0, o.ry || 0, o.rz || 0]);
  };
  const flat = (x, z, w, d, color, y = 0.014) => B(x, 0, z, w, y, d, color, { collide: false });
  const Cy = (x, y0, z, r, hh, color, o = {}) => {
    if (o.collide !== false) { const col = world.createCollider(RAPIER.ColliderDesc.cylinder(hh / 2, r).setTranslation(x, y0 + hh / 2, z).setCollisionGroups(WG)); if (o.climb) climbable.add(col.handle); }
    cyls.push([x, y0 + hh / 2, z, r, hh, r, color]);
  };
  const perches = [], birdSpots = [], mousePaths = [], flutterSpots = [];
  const tree = (x, z, s = 1) => {
    Cy(x, 0, z, 0.22 * s, 3.4 * s, C.trunk, { climb: true });
    for (const [dx, y, dz, w, d] of [[0.95, 1.6, 0, 1.9, 0.3], [0, 2.45, -0.9, 0.3, 1.9], [-0.9, 3.2, 0.4, 1.9, 0.3]]) B(x + dx * s, y * s, z + dz * s, w * s, 0.16, d * s, C.trunk, { climb: true });
    for (const [dx, y, dz, cr] of [[0, 4.1, 0, 1.7], [1.1, 3.5, -0.6, 1.2], [-1.1, 3.7, 0.6, 1.25]]) blobs.push([x + dx * s, y * s, z + dz * s, cr * s, cr * 0.85 * s, cr * s, Math.random() < 0.5 ? C.leaf : C.leaf2]);
    perches.push(V(x + 1.6 * s, 1.6 * s + 0.16, z), V(x, 2.45 * s + 0.16, z - 1.5 * s), V(x - 1.6 * s, 3.2 * s + 0.16, z + 0.4 * s));
  };
  const bush = (x, z, r) => blobs.push([x, r * 0.55, z, r, r * 0.7, r, C.hedge]);
  const bench = (x, z) => { B(x, 0.42, z, 1.6, 0.06, 0.45, C.wood); B(x, 0.48, z - 0.21, 1.6, 0.42, 0.05, C.wood); for (const dx of [-0.7, 0.7]) B(x + dx, 0, z, 0.06, 0.42, 0.4, C.metal, { collide: false }); };
  const lamp = (x, z) => { Cy(x, 0, z, 0.06, 4.2, C.metal); B(x, 4.2, z + 0.25, 0.22, 0.1, 0.7, C.dark, { collide: false }); };
  const car = (x, z, color) => {
    B(x, 0.28, z, 1.7, 0.62, 4.1, color); B(x, 0.9, z - 0.2, 1.5, 0.5, 2.1, 0x3a4a5a);
    for (const [dx, dz] of [[-0.8, 1.3], [0.8, 1.3], [-0.8, -1.3], [0.8, -1.3]]) B(x + dx, 0, z + dz, 0.2, 0.6, 0.6, C.dark, { collide: false });
  };
  const sign = (text, x, y, z, w, hh, bg) => {
    const c = document.createElement('canvas'); c.width = 512; c.height = 128; const g = c.getContext('2d');
    g.fillStyle = bg; g.fillRect(0, 0, 512, 128); g.fillStyle = '#fff'; g.font = 'bold 76px sans-serif'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText(text, 256, 68);
    const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace;
    const m = new THREE.Mesh(new THREE.PlaneGeometry(w, hh), new THREE.MeshBasicMaterial({ map: t })); m.position.set(x, y, z); group.add(m);
  };

  // ----- podłoże i granice -----
  const base = new THREE.Mesh(new THREE.PlaneGeometry(80, 70), new THREE.MeshStandardMaterial({ color: C.grass, roughness: 1 }));
  base.rotation.x = -Math.PI / 2; base.position.set(75, 0, 0); base.receiveShadow = true; group.add(base);
  world.createCollider(RAPIER.ColliderDesc.cuboid(40, 0.5, 35).setTranslation(75, -0.5, 0).setCollisionGroups(WG).setFriction(1));
  for (const [x, z, w, d] of [[73.5, -31, 75, 0.8], [73.5, 31, 75, 0.8], [111, 0, 0.8, 62]]) { h.sbox(x, 0, z, w, 14, d, null, { visible: false }); }
  for (const [x, z, w, d] of [[33.7, -31, 4.6, 0.8], [78.5, -31, 65, 0.8], [33.7, 31, 4.6, 0.8], [78.5, 31, 65, 0.8], [111, 0, 0.8, 62]]) B(x, 0, z, w, 0.7, d, C.hedge, { collide: false });
  // furtka z podwórka
  for (const z of [-3.2, 3.2]) B(31, 0, z, 0.5, 1.6, 0.5, C.shop);
  flat(33.5, 0, 5, 2.4, C.walk, 0.016);

  // ----- ulice -----
  flat(41, 0, 6, 62, C.asphalt, 0.010); flat(37, 0, 2, 62, C.walk, 0.016); flat(45, 0, 2, 62, C.walk, 0.016);
  flat(77.5, 6, 67, 6, C.asphalt, 0.011); flat(78.5, 2, 65, 2, C.walk, 0.017); flat(78.5, 10, 65, 2, C.walk, 0.017);
  for (let i = 0; i < 5; i++) flat(38.7 + i * 1.15, 0, 0.6, 2.2, C.line, 0.013); // przejście przy furtce
  for (let z = -27; z <= 27; z += 6) if (Math.abs(z) > 3) flat(41, z, 0.14, 2.4, C.line, 0.013);
  for (let x = 50; x <= 108; x += 6) flat(x, 6, 2.4, 0.14, C.line, 0.014);
  for (const z of [-31, 31]) { // wiadukt: auto znika pod nim
    B(36.4, 0, z, 1, 3.2, 2.4, C.blockB); B(45.6, 0, z, 1, 3.2, 2.4, C.blockB); B(41, 3.2, z, 10.2, 3, 2.6, C.blockB);
    B(41, 0, z + Math.sign(z) * 1.5, 8.2, 3.2, 0.2, 0x111114, { collide: false });
  }
  for (const [x, z] of [[47, 1.2], [63, 1.2], [79, 1.2], [95, 1.2], [36.2, -16], [36.2, 16]]) lamp(x, z);

  // ----- sklep rybny (x 48..58, z -8..0) -----
  B(53, 0, -8, 10.2, 3, 0.2, C.shop); B(48, 0, -4, 0.2, 3, 8, C.shop); B(58, 0, -4, 0.2, 3, 8, C.shop);
  B(50.25, 0, 0, 4.5, 0.9, 0.2, C.shop); B(50.25, 2.2, 0, 4.5, 0.8, 0.2, C.shop); B(50.25, 0.9, 0, 4.5, 1.3, 0.06, C.glass);
  B(55.75, 0, 0, 4.5, 3, 0.2, C.shop); B(53, 2.1, 0, 1, 0.9, 0.2, C.shop);
  B(53, 3, -4, 10.6, 0.15, 8.6, C.roof); B(53, 2.55, 0.75, 6, 0.06, 1.3, C.red, { rx: 0.22, collide: false });
  flat(53, -4, 9.8, 7.8, C.tile, 0.014);
  B(52.5, 0, -5.6, 6, 0.9, 0.7, C.wood); B(52.5, 0.9, -5.6, 5.6, 0.05, 0.6, C.ice, { collide: false });
  B(50.2, 0, -1.2, 0.9, 0.35, 0.6, C.ice); B(56, 0, -1.2, 0.9, 0.35, 0.6, C.ice);
  B(53, 1.7, -7.75, 8, 0.05, 0.3, C.wood, { collide: false });
  sign('RYBY U HEŃKA', 53, 3.55, 0.12, 5.2, 0.8, '#2f5f8f');
  const shopLight = new THREE.PointLight(0xfff1d6, 7, 10, 1.6); shopLight.position.set(53, 2.5, -4); group.add(shopLight);
  const fishSpots = [V(50.6, 0.98, -5.6), V(52.5, 0.98, -5.6), V(54.4, 0.98, -5.6), V(50.2, 0.38, -1.2), V(56, 0.38, -1.2)];

  // ----- podwórko między sklepem a blokiem: trzepak, ławka, piaskownica -----
  Cy(58, 0, -11, 0.04, 2.0, C.metal, { climb: true }); Cy(60.2, 0, -11, 0.04, 2.0, C.metal, { climb: true });
  B(59.1, 1.96, -11, 2.3, 0.07, 0.07, C.metal, { climb: true }); B(59.1, 1.2, -11, 2.2, 0.06, 0.06, C.metal, { climb: true });
  bench(51, -12.6);
  for (const [dx, dz, w, d] of [[0, -1.2, 2.6, 0.2], [0, 1.2, 2.6, 0.2], [-1.2, 0, 0.2, 2.2], [1.2, 0, 0.2, 2.2]]) B(54.6 + dx, 0, -10.6 + dz, w, 0.22, d, C.wood);
  flat(54.6, -10.6, 2.2, 2.2, C.sand, 0.02); bush(63.4, -9.2, 0.9);

  // ----- blok A z klatką schodową (x 48..62, z -28..-14) -----
  const HB = 11;
  B(50.75, 0, -21, 5.5, HB, 14, C.blockA); B(59.25, 0, -21, 5.5, HB, 14, C.blockA); B(55, 0, -24.5, 3, HB, 7, C.blockA); B(55, 5.6, -17.5, 3, HB - 5.6, 7, C.blockA);
  B(54.05, 0, -14, 1.1, 5.6, 0.2, C.blockA); B(56.05, 0, -14, 0.9, 5.6, 0.2, C.blockA); B(55.1, 2.1, -14, 1, 3.5, 0.2, C.blockA);
  flat(55, -17.5, 3, 7, C.tile, 0.014);
  for (let i = 0; i < 15; i++) B(54.3, 0, -15.25 - i * 0.3, 1.5, (i + 1) * 2.75 / 15, 0.3, C.stair, { collide: false }); // stopnie tylko rysowane
  { const th = Math.atan2(2.75, 4.5); h.sbox(54.3, 1.375 - Math.cos(th) * 0.05, -17.35 - Math.sin(th) * 0.05, 1.5, 0.1, Math.hypot(4.5, 2.75), null, { rx: th, center: true, visible: false }); } // kolizja: gładka pochylnia, kot wchodzi płynnie
  B(54.3, 0, -17.6, 1.5, 0.02, 4, C.stair, { collide: false });
  B(55, 2.6, -20.3, 3, 0.15, 1.4, C.stair);
  B(56.42, 1.0, -17, 0.12, 0.6, 1.6, C.metal, { collide: false }); // skrzynki na listy
  B(55.9, 2.75, -20.7, 0.7, 0.02, 0.4, C.mat, { collide: false }); B(55.9, 2.75, -20.97, 0.9, 2, 0.05, C.door, { collide: false });
  Cy(54.2, 2.75, -20.6, 0.1, 0.05, C.bowl);
  B(56.2, 2.75, -19.95, 0.3, 0.5, 0.3, C.wood);
  h.dcyl(56.2, 3.26, -19.95, 0.07, 0.12, h.mat.pot, { density: 300 }); h.dbox(55.3, 2.76, -20.75, 0.1, 0.07, 0.26, h.mat.dark, { density: 250 }); h.dbox(55.5, 2.76, -20.7, 0.1, 0.07, 0.26, h.mat.dark, { density: 250 });
  const stairLight = new THREE.PointLight(0xffe2b8, 6, 9, 1.6); stairLight.position.set(55, 4.6, -17.5); group.add(stairLight);
  mousePaths.push({ a: V(56.15, 0, -14.7), b: V(56.15, 0, -20.6) });
  const balconies = (cx, zf, color) => { for (const y of [2.75, 5.5, 8.25]) { B(cx, y, zf + 0.6, 3, 0.12, 1.2, C.stair); B(cx, y + 0.12, zf + 1.17, 3, 0.9, 0.06, color); } };
  const windows = (x0, x1, zf, skip) => { for (let y = 1.2; y < 10; y += 2.75) for (let x = x0; x <= x1; x += 2.2) if (!skip || !skip(x)) B(x, y, zf + 0.02, 1.1, 1.2, 0.06, C.win, { collide: false }); };
  balconies(50.75, -14, 0x8fa3c9); balconies(59.25, -14, 0x8fa3c9);
  windows(49, 61.5, -28.06); for (let y = 1.2; y < 10; y += 2.75) for (let z = -26; z <= -16; z += 2.5) { B(47.98, y, z, 0.06, 1.2, 1.1, C.win, { collide: false }); B(62.02, y, z, 0.06, 1.2, 1.1, C.win, { collide: false }); }
  Cy(62.14, 0, -14.4, 0.07, HB + 0.1, C.metal, { climb: true }); // rynna: droga na dach
  B(55, HB, -21, 14.4, 0.25, 14.4, C.dark); B(52, HB + 0.25, -24, 0.08, 2.2, 0.08, C.metal, { collide: false });
  perches.push(V(50, HB + 0.25, -15), V(58, HB + 0.25, -26), V(61, HB + 0.25, -18));

  // ----- parking i blok B -----
  flat(73, -6, 18, 9, C.asphalt, 0.012);
  car(66.5, -6.5, 0xb5483c); car(70, -6.5, 0x4a78b5); car(73.5, -6.5, 0xe0d8c4); car(77, -6.5, 0x5a8a5f);
  B(74, 0, -21, 16, HB, 14, C.blockB); B(74, HB, -21, 16.4, 0.25, 14.4, C.dark);
  balconies(70, -14, 0xc9a878); balconies(78, -14, 0xc9a878); B(74, 0, -13.97, 1, 2.1, 0.06, C.door, { collide: false });
  windows(67.5, 81, -28.06);
  birdSpots.push({ x: 72, z: -1.5, r: 2.2, kind: 'pigeon', n: 3 });

  // ----- garaże, śmietnik, kiosk, skwer -----
  for (let i = 0; i < 5; i++) { const cx = 88 + i * 4; B(cx, 0, -25.5, 3.9, 2.4, 5, C.garage); B(cx, 0, -22.98, 3, 2.1, 0.05, C.gdoor, { collide: false }); }
  B(85.2, 0, -24.2, 1, 1, 1, C.wood); B(85.2, 0, -25.5, 0.9, 0.6, 0.9, C.wood);
  mousePaths.push({ a: V(86.5, 0, -22.75), b: V(105.5, 0, -22.75) });
  perches.push(V(90, 2.4, -25), V(98, 2.4, -26), V(104, 2.4, -24.5));
  B(90, 0, -14.3, 5.6, 1.6, 0.15, C.garage); for (const x of [88.4, 90, 91.6]) B(x, 0, -13.3, 1.3, 1.1, 0.9, C.bin);
  h.dbox(92.8, 0, -13, 0.4, 0.3, 0.4, h.mat.card, { density: 60 }); h.dbox(87.3, 0, -12.8, 0.35, 0.25, 0.3, h.mat.card, { density: 60 }); h.dcyl(89.2, 0, -12.4, 0.035, 0.11, h.mat.red, { density: 200 }); h.dcyl(90.8, 0, -12.3, 0.035, 0.11, h.mat.cup, { density: 200 });
  mousePaths.push({ a: V(87.4, 0, -12.6), b: V(92.6, 0, -12.6) });
  B(86, 0, -3.2, 2.6, 2.3, 2.2, C.kiosk); B(86, 2.3, -3.2, 3.0, 0.12, 2.7, C.dark); B(86, 0.95, -1.95, 2.2, 0.05, 0.4, C.wood);
  sign('KIOSK', 86, 2.05, -2.08, 1.8, 0.4, '#2f6f4f');
  for (const dx of [-0.6, 0, 0.6]) h.dbox(86 + dx, 1.0, -1.95, 0.25, 0.03, 0.32, h.mat.cup, { density: 150 });
  tree(100, -8); tree(106, -16, 1.15); bench(98, -3); bush(84.6, -13.4, 0.8); bush(103, -4, 1.0);
  flutterSpots.push({ x: 103, z: -5 }); birdSpots.push({ x: 101, z: -12, r: 2.5 });

  // ----- park ze stawem (z 11..31) -----
  flat(78.5, 12.4, 65, 1.5, C.sand, 0.015); flat(62, 21, 1.5, 17, C.sand, 0.015); flat(98, 21, 1.5, 17, C.sand, 0.015); flat(80, 29.2, 37.5, 1.5, C.sand, 0.016);
  const rim = new THREE.Mesh(new THREE.CircleGeometry(1, 40), new THREE.MeshStandardMaterial({ color: C.sand, roughness: 1 }));
  rim.rotation.x = -Math.PI / 2; rim.scale.set(POND.rx + 0.6, POND.rz + 0.6, 1); rim.position.set(POND.x, 0.012, POND.z); rim.receiveShadow = true; group.add(rim);
  const water = new THREE.Mesh(new THREE.CircleGeometry(1, 40), new THREE.MeshStandardMaterial({ color: 0x4f8fb5, roughness: 0.12, metalness: 0.1, transparent: true, opacity: 0.92 }));
  water.rotation.x = -Math.PI / 2; water.scale.set(POND.rx, POND.rz, 1); water.position.set(POND.x, 0.03, POND.z); group.add(water);
  B(80, 0, 16.6, 1.2, 0.28, 4.6, C.wood); for (const dz of [-1.8, 0, 1.9]) for (const dx of [-0.5, 0.5]) Cy(80 + dx, 0, 16.6 + dz, 0.05, 0.5, C.trunk, { collide: false });
  for (const [x, z, s] of [[50, 27, 1.1], [58, 15, 1], [70, 27.5, 1.2], [93, 26.5, 1], [104, 16, 1.15], [108, 27, 1], [88, 13.8, 0.9]]) tree(x, z, s);
  bench(64, 13.8); bench(92, 13.8); bench(72, 30.3); bush(47.6, 14.5, 1.0); bush(69.5, 14.2, 0.8); bush(95, 30, 1.0); bush(106, 21, 0.9);
  // plac zabaw
  B(52, 0, 19.2, 1, 0.7, 0.8, C.wood); B(52, 0, 20.2, 1.2, 1.4, 1.2, C.red); B(52, 0.72, 22.25, 0.8, 0.08, 3.2, C.metal, { rx: 0.44, center: true });
  for (const [dx, dz, w, d] of [[0, -1.3, 2.8, 0.2], [0, 1.3, 2.8, 0.2], [-1.3, 0, 0.2, 2.4], [1.3, 0, 0.2, 2.4]]) B(56.5 + dx, 0, 24.5 + dz, w, 0.22, d, C.wood);
  flat(56.5, 24.5, 2.4, 2.4, C.sand, 0.02);
  for (const dx of [-1.1, 1.1]) Cy(56.5 + dx, 0, 18.2, 0.05, 2.1, C.metal); B(56.5, 2.1, 18.2, 2.4, 0.07, 0.07, C.metal); B(56.5, 0.5, 18.2, 0.5, 0.04, 0.2, C.wood, { collide: false });
  birdSpots.push({ x: 65.4, z: 16.2, r: 2.2, kind: 'pigeon', n: 5 }, { x: 56, z: 28, r: 2.5 }, { x: 100, z: 22, r: 3 });
  flutterSpots.push({ x: 60, z: 26.5 }, { x: 96, z: 16.5 });

  // ----- wspólne siatki -----
  const mk = (geo, list, isBox) => {
    const mesh = new THREE.InstancedMesh(geo, new THREE.MeshStandardMaterial({ roughness: 0.9 }), list.length); const m = new THREE.Matrix4(), col = new THREE.Color(), p = new THREE.Vector3(), s = new THREE.Vector3();
    list.forEach((b, i) => { p.set(b[0], b[1], b[2]); s.set(b[3], b[4], b[5]); if (isBox) { _e.set(b[7], b[8], b[9]); _q.setFromEuler(_e); } else _q.identity(); m.compose(p, _q, s); mesh.setMatrixAt(i, m); mesh.setColorAt(i, col.setHex(b[6])); });
    mesh.instanceMatrix.needsUpdate = true; mesh.instanceColor.needsUpdate = true; mesh.castShadow = true; mesh.receiveShadow = true; mesh.computeBoundingSphere(); group.add(mesh); return mesh;
  };
  mk(new THREE.BoxGeometry(1, 1, 1), boxes, true); mk(new THREE.CylinderGeometry(1, 1, 1, 12), cyls, false); mk(new THREE.IcosahedronGeometry(1, 1), blobs, false);

  return { perches, birdSpots, mousePaths, flutterSpots, fishSpots, pond: POND, pierEnd: V(80, 0.28, 18.6), ripple: V(80, 0.035, 19.7), bowl: V(54.2, 2.82, -20.6),
    henio: V(52.5, 0, -6.9), krysia: V(64, 0, 13.85), counts: { boxes: boxes.length, cyls: cyls.length, blobs: blobs.length } };
}

const LINES = ['O, kotek', 'Kici, kici', 'Jaki rudy!', 'A ty czyj jesteś?', 'Cześć, mały', 'Ale wąsy'];

/** Żywa część miasta: sprzedawca ryb, babcia od gołębi, przechodnie, auto, staw. */
export class City {
  /** g: { scene, world, cat, hunt, npcs, prey, data, api: { say, toast }, ruckus(v) } */
  constructor(g) {
    Object.assign(this, g); const d = this.data; this.events = []; this.stats = { fish: 0, pondFish: 0, splashes: 0, bowls: 0, honks: 0 }; this._t = V(0, 0, 0);
    const H = (x, z, name, colors) => { const a = new Human(g.world, g.scene, x, z, name, colors); this.npcs.humans.push(a); this.npcs.agents.push(a); return a; };
    this.henio = H(d.henio.x, d.henio.z, 'Henio', { shirt: 0xf1efe8, pants: 0x35506b, hair: 0x3a2a20 }); this.henio.homeYaw = 0; this.henio.state = 'stand';
    this.krysia = H(d.krysia.x, d.krysia.z, 'Babcia Krysia', { shirt: 0x8a5a8f, pants: 0x4a4038, hair: 0xe6e2dc }); this.krysia.treatCd = 0; this.krysia.scold = 0;
    const cols = [{ shirt: 0xd9a441, pants: 0x3a4a6a, hair: 0x2a2018 }, { shirt: 0x5f9d8f, pants: 0x6a5a48, hair: 0x8a5a3a }, { shirt: 0xb5553c, pants: 0x2f2f35, hair: 0xd9b24a }, { shirt: 0x6a7fb5, pants: 0x4a4038, hair: 0x555555 }];
    const routes = [
      [V(37, 0, -27), V(37, 0, 27)],
      [V(45, 0, -27), V(45, 0, 2), V(108, 0, 2), V(45, 0, 2)],
      [V(48, 0, 12.4), V(62, 0, 12.4), V(62, 0, 29.2), V(98, 0, 29.2), V(98, 0, 12.4), V(62, 0, 12.4)],
      [V(108, 0, 10), V(63, 0, 10), V(63, 0, 2), V(63, 0, -11.5), V(83.5, 0, -11.5), V(83.5, 0, 2), V(108, 0, 2)],
    ];
    this.walkers = routes.map((r, i) => { const w = H(r[0].x, r[0].z, ['Sąsiadka', 'Listonosz', 'Spacerowicz', 'Pan z teczką'][i], cols[i]); w.route = r; w.ri = 1; w.state = 'walk'; w.sayCd = rnd(2, 8); return w; });
    this.people = [this.henio, this.krysia, ...this.walkers];
    // ryby w sklepie, miska na klatce
    this.fish = d.fishSpots.map((p) => ({ p, it: null, cd: 0 })); this.bowl = { it: null, cd: 0 };
    // auto na ulicy
    const cg2 = new THREE.Group(), cm = (c) => new THREE.MeshStandardMaterial({ color: c, roughness: 0.7 }), bx = new THREE.BoxGeometry(1, 1, 1);
    const add = (m, sx, sy, sz, x, y, z) => { const q = new THREE.Mesh(bx, m); q.scale.set(sx, sy, sz); q.position.set(x, y, z); q.castShadow = true; cg2.add(q); };
    add(cm(0xe0b23a), 1.7, 0.62, 4.1, 0, 0.59, 0); add(cm(0x3a4a5a), 1.5, 0.5, 2.1, 0, 1.15, -0.2); for (const [dx, dz] of [[-0.8, 1.3], [0.8, 1.3], [-0.8, -1.3], [0.8, -1.3]]) add(cm(0x1c1c20), 0.2, 0.6, 0.6, dx, 0.3, dz);
    g.scene.add(cg2);
    this.car = { mesh: cg2, x: 42.4, z: -38, v: 7, honk: 0, body: g.world.createRigidBody(RAPIER.RigidBodyDesc.kinematicPositionBased().setTranslation(42.4, 0.75, -38)) };
    g.world.createCollider(RAPIER.ColliderDesc.cuboid(0.85, 0.65, 2.05).setCollisionGroups(WG), this.car.body);
    // kaczki i kręgi na wodzie
    this.ducks = [];
    for (let i = 0; i < 3; i++) { const gd = new THREE.Group(), m = new THREE.MeshStandardMaterial({ color: i ? 0x8a6a4a : 0xf1efe8, roughness: 0.8 }), s = new THREE.SphereGeometry(1, 10, 8);
      const b = new THREE.Mesh(s, m); b.scale.set(0.11, 0.08, 0.17); b.position.y = 0.06; const hd = new THREE.Mesh(s, new THREE.MeshStandardMaterial({ color: i ? 0x2f6f4f : 0xf1efe8 })); hd.scale.setScalar(0.055); hd.position.set(0, 0.17, 0.12);
      const bk = new THREE.Mesh(s, new THREE.MeshStandardMaterial({ color: 0xe0a030 })); bk.scale.set(0.02, 0.012, 0.04); bk.position.set(0, 0.16, 0.18); gd.add(b, hd, bk); g.scene.add(gd); this.ducks.push({ g: gd, a: i * 2.1, r: 0.45 + i * 0.12, flee: 0 }); }
    this.ring = new THREE.Mesh(new THREE.RingGeometry(0.16, 0.2, 24), new THREE.MeshBasicMaterial({ color: 0xffffff, transparent: true, opacity: 0.8, side: THREE.DoubleSide }));
    this.ring.rotation.x = -Math.PI / 2; this.ring.position.copy(d.ripple); this.ring.visible = false; g.scene.add(this.ring); this.rip = { t: rnd(4, 8), on: 0 };
    this.splashCd = 0; this.preyWas = 0; this.time = 0;
  }
  say(a, t, sec = 2) { this.api.say(a, t, sec); }
  inPond(p) { const q = this.data.pond; return ((p.x - q.x) / q.rx) ** 2 + ((p.z - q.z) / q.rz) ** 2 < 0.94; }

  update(dt) {
    const c = this.cat, hunt = this.hunt; this.time += dt;
    let meow = false, hiss = false, paw = false;
    for (const ev of c.events) { if (ev._city) continue; ev._city = true; if (ev.type === 'meow') meow = true; if (ev.type === 'hiss') hiss = true; if (ev.type === 'paw') paw = true; }
    const far = c.pos.x < 20; // kot na podwórku: miasto żyje na pół gwizdka
    this.updateShop(dt, far); this.updateKrysia(dt, meow); for (const w of this.walkers) this.updateWalker(w, dt, meow, hiss);
    this.updateCar(dt); this.updatePond(dt, paw);
    // miska na klatce schodowej
    const b = this.bowl; b.cd -= dt;
    if (b.it && !hunt.items.includes(b.it)) { b.it = null; b.cd = 90; this.stats.bowls++; this.api.toast('Ktoś wystawia tu miskę dla kotów. Dobrzy ludzie'); }
    if (!b.it && b.cd <= 0 && c.pos.distanceTo(this.data.bowl) > 10) b.it = hunt.addFood(this.data.bowl, { name: 'Karma', color: 0x8a5a3a });
    for (const a of this.people) a.mesh.visible = a.dist(c.pos) < 85;
  }

  updateShop(dt, far) {
    const h = this.henio, c = this.cat, hunt = this.hunt, d = h.dist(c.pos); h.t -= dt; h.sayCd -= dt;
    let stolen = false;
    for (const f of this.fish) {
      f.cd -= dt;
      if (f.it && f.it.state !== 'ground' && !f.gone) { f.gone = true; stolen = true; }
      if (f.it && (f.gone || !hunt.items.includes(f.it))) { if (!hunt.items.includes(f.it) || f.it.state === 'ground' && f.it.pos.distanceTo(f.p) > 1) { f.it = null; f.cd = 70; f.gone = false; } }
      if (!f.it && f.cd <= 0 && h.state === 'stand' && c.pos.distanceTo(f.p) > 8) { f.it = hunt.addFood(f.p, { name: 'Ryba', color: 0x9fb4c4, fish: true }); f.gone = false; }
    }
    const inShop = c.pos.x > 48 && c.pos.x < 58 && c.pos.z > -8 && c.pos.z < 0;
    h.lookAt = d < 7 ? c.pos : null;
    switch (h.state) {
      case 'stand':
        h.halt(dt); h.pos.lerp(this.data.henio, Math.min(1, dt * 4)); h.yaw += angDiff(h.yaw, 0) * Math.min(1, dt * 4);
        if (stolen) { h.state = 'chase'; h.t = 8; h.broom.visible = true; h.path = [V(56.9, 0, -6.9), V(56.9, 0, -3)]; this.stats.fish++; this.say(h, pick(['Ej! Moja flądra!', 'Złodziej! Oddawaj rybę!', 'A to łobuz rudy!']), 2.2); this.ruckus(0.4); this.events.push({ type: 'yell' }); }
        else if (inShop && h.sayCd <= 0) { this.say(h, c.pos.y > 0.8 ? 'Zjeżdżaj mi z lady!' : pick(['Tylko patrzeć, nie ruszać', 'Kici, kici… rybki chcesz, co?', 'Świeży dorsz, ale nie dla ciebie']), 2.2); h.sayCd = c.pos.y > 0.8 ? 2.5 : 9; if (c.pos.y > 0.8) this.ruckus(0.05); }
        break;
      case 'chase':
        if (h.path.length && h.dist(this.data.henio) < 6 && c.pos.distanceTo(h.pos) > 2) { if (h.goto(h.path[0], dt, 3.6, 0.2) < 0.4) h.path.shift(); }
        else if (c.pos.y > 1.3) { h.halt(dt); h.face(c.pos, dt); if (h.sayCd <= 0) { this.say(h, 'Złaź stamtąd, bandyto!', 2); h.sayCd = 3; } }
        else if (d > 0.95) { h.path.length = 0; this.nav.go(h, c.pos, dt, 4.1, 0.9); }
        else { h.halt(dt); h.face(c.pos, dt); if (h.swing <= 0) { h.swing = 1; this.npcs.shove(h.pos, 5, 4); this.say(h, 'A masz!', 1.2); this.events.push({ type: 'broom' }); h.t = Math.min(h.t, 2); } }
        if (h.t <= 0 || d > 18) { h.state = 'back'; h.broom.visible = false; h.path = []; this.say(h, 'Żebym cię tu więcej nie widział', 2.2); }
        break;
      case 'back':
        if (this.nav.go(h, this.data.henio, dt, 1.7, 0.3) < 0.5) h.state = 'stand';
        if (h.t < -40) { h.pos.copy(this.data.henio); h.state = 'stand'; } // zaklinował się po drodze: wraca za ladę
        break;
    }
  }

  updateKrysia(dt, meow) {
    const k = this.krysia, c = this.cat, d = k.dist(c.pos); k.sayCd -= dt; k.treatCd -= dt; k.scold -= dt;
    k.sitT = 1; k.speed = 0; k.pos.copy(this.data.krysia); k.yaw = 0; k.lookAt = d < 6 ? c.pos : null;
    const caught = this.prey.caught; const hunted = caught > this.preyWas; this.preyWas = caught;
    if ((hunted || c.pouncing) && d < 7 && k.scold <= 0) { k.scold = 6; this.say(k, pick(['A sio! Zostaw gołąbki!', 'Ty zbóju! To moje ptaszki!']), 2.4); this.ruckus(hunted ? 0.2 : 0.08); this.events.push({ type: 'yell' }); }
    else if (meow && d < 3.5 && k.treatCd <= 0 && k.scold <= 0) { k.treatCd = 70; this.say(k, 'No masz, masz, biedaku', 2.2); this.hunt.addFood(this._t.set(k.pos.x + 0.3, 0.03, k.pos.z + 0.75), { name: 'Smakołyk', color: 0xc98a5a }); this.events.push({ type: 'treat' }); }
    else if (d < 3 && k.sayCd <= 0 && k.scold <= 0) { this.say(k, pick(['Kici, kici', 'Jaki ładny kotek', 'Głodny jesteś? Zamiaucz ładnie']), 2); k.sayCd = 12; }
  }

  updateWalker(w, dt, meow, hiss) {
    const c = this.cat, d = w.dist(c.pos); w.t -= dt; w.sayCd -= dt; w.lookAt = d < 4 ? c.pos : null;
    if (w.state === 'walk') {
      if (d < 0.75 && c.pos.y < 1) w.halt(dt);
      else if (w.goto(w.route[w.ri], dt, 1.3, 0.4) < 0.6) w.ri = (w.ri + 1) % w.route.length;
      if (d < 2.2 && w.sayCd <= 0) { this.say(w, this.hunt.held ? 'Fuj, co ty tam niesiesz?' : pick(LINES), 1.8); w.sayCd = 16; }
      if (meow && d < 4) { w.state = 'stop'; w.t = 2.4; this.say(w, pick(['No co tam, kotku?', 'Nie mam nic dla ciebie', 'Głodny?']), 1.8); w.sayCd = 10; }
      if (hiss && d < 3) { w.state = 'stop'; w.t = 1.2; this.say(w, pick(['Oho, zły dzień?', 'Dobra, dobra']), 1.6); w.sayCd = 10; }
    } else { w.halt(dt); w.face(c.pos, dt); if (w.t <= 0) w.state = 'walk'; }
  }

  updateCar(dt) {
    const k = this.car, c = this.cat, ahead = c.pos.z - k.z;
    const block = Math.abs(c.pos.x - k.x) < 1.7 && ahead > -2.4 && ahead < 9 && c.pos.y < 1.2;
    k.v += ((block ? 0 : 7) - k.v) * Math.min(1, dt * (block ? 6 : 1.2)); k.z += k.v * dt; if (k.z > 38) k.z = -38;
    k.honk -= dt; if (block && k.v < 1 && k.honk <= 0) { k.honk = 1.6; this.stats.honks++; this.ruckus(0.04); this.events.push({ type: 'honk' }); if (!this.toldCar) { this.toldCar = true; this.api.toast('Kierowca trąbi. Koty i tak chodzą, jak chcą'); } }
    k.body.setNextKinematicTranslation({ x: k.x, y: 0.75, z: k.z }); k.mesh.position.set(k.x, 0, k.z);
  }

  updatePond(dt, paw) {
    const c = this.cat, q = this.data.pond; this.splashCd -= dt;
    if (this.inPond(c.pos) && c.pos.y < 0.12 && c.grounded && this.splashCd <= 0) { // koty nie lubią wody
      this.splashCd = 1.2; this.stats.splashes++; this._t.set(q.x + (q.x - c.pos.x) * 0.2, 0, q.z + (q.z - c.pos.z) * 0.2); this.npcs.shove(this._t, 4.6, 4.4); this.events.push({ type: 'splash', pos: c.pos.clone() });
      if (this.stats.splashes === 1) this.api.toast('Brr, mokro! Koty nie pływają');
    }
    // ryba podpływa do pomostu: pacnij w odpowiedniej chwili
    const r = this.rip; r.t -= dt; const onPier = c.pos.distanceTo(this.data.pierEnd) < 1.0 && c.pos.y > 0.2;
    if (r.on > 0) {
      r.on -= dt; const u = 1 - r.on / 1.8; this.ring.visible = true; this.ring.scale.setScalar(1 + u * 2.2); this.ring.material.opacity = 0.85 * (1 - u);
      if (paw && onPier) { r.on = 0; r.t = rnd(5, 9); this.stats.pondFish++; const p = this.data.pierEnd; this.hunt.addFood(this._t.set(p.x + rnd(-0.2, 0.2), p.y + 0.05, p.z - 0.6), { name: 'Rybka ze stawu', color: 0xc9a23a, fish: true }); this.events.push({ type: 'fished', pos: this.data.ripple.clone() }); this.api.toast(this.stats.pondFish === 1 ? 'Złowiłeś rybę łapą!' : 'Kolejna rybka'); }
      if (r.on <= 0) { this.ring.visible = false; r.t = rnd(4, 9); }
    } else if (r.t <= 0) { r.on = 1.8; r.t = 99; if (onPier && !this.toldFish) { this.toldFish = true; this.api.toast('Coś pluska przy pomoście. Pacnij łapą, kiedy widać kręgi'); } }
    // kaczki pływają w kółko i odpływają od kota
    const near = Math.hypot(c.pos.x - q.x, c.pos.z - q.z) < q.rx + 2;
    this.ducks.forEach((dk, i) => { dk.a += dt * 0.25 * (i % 2 ? 1 : -1) * (near ? 2.4 : 1); const x = q.x + Math.cos(dk.a) * q.rx * dk.r, z = q.z + 1 + Math.sin(dk.a) * q.rz * dk.r; dk.g.position.set(x, 0.03 + Math.sin(this.time * 2 + i) * 0.008, z); dk.g.rotation.y = -dk.a + (i % 2 ? 0 : Math.PI); });
  }
}
