// RUDY: start, stany gry (menu / gra / pauza), pętla symulacji i rysowania.
import * as THREE from 'three';
import { createPhysics, SIM_DT, RAPIER, QF } from './physics.js';
import { buildLevel } from './level.js';
import { Cat, TUNE } from './cat.js';
import { CatRig } from './catrig.js';
import { CameraRig } from './camera.js';
import { Input } from './input.js';
import { TouchControls } from './touch.js';
import { PreyManager } from './prey.js';
import { Focus } from './focus.js';
import { Hunt } from './hunt.js';
import { Npcs } from './npc.js';
import { Cats } from './cats.js';
import { Needs } from './needs.js';
import { makeQuests, rankOf } from './quests.js';
import { Ruckus } from './ruckus.js';
import { City } from './city.js';
import { Nav } from './nav.js';
import { Sound } from './audio.js';
import { Settings } from './settings.js';
import { UI } from './ui.js';

const $ = (id) => document.getElementById(id);
const TEST = new URLSearchParams(location.search).has('test');

function fatal(msg) {
  $('fatal-text').textContent = String(msg);
  $('fatal').classList.remove('hidden'); $('loading').classList.add('out');
}
addEventListener('error', (e) => fatal((e.error && e.error.stack) || e.message));
addEventListener('unhandledrejection', (e) => fatal((e.reason && e.reason.stack) || e.reason));

function angDiff(a, b) { let d = (b - a) % (Math.PI * 2); if (d > Math.PI) d -= Math.PI * 2; if (d < -Math.PI) d += Math.PI * 2; return d; }

async function start(saved = {}) {
  const canvas = $('game');
  const settings = new Settings();
  let renderer;
  try { renderer = new THREE.WebGLRenderer({ canvas, antialias: true, powerPreference: 'high-performance' }); }
  catch (e) { fatal('Ta przeglądarka nie uruchomiła grafiki 3D (WebGL).\n' + e.message); return; }
  renderer.shadowMap.enabled = true; renderer.shadowMap.type = THREE.PCFSoftShadowMap;
  renderer.toneMapping = THREE.ACESFilmicToneMapping; renderer.toneMappingExposure = 1.05;

  const scene = new THREE.Scene();
  scene.background = new THREE.Color(0xbfe1f5);
  { // niebo: gradient od horyzontu do zenitu + tarcza słońca
    const g = new THREE.SphereGeometry(180, 24, 12), col = [], top = new THREE.Color(0x4f9be0), mid = new THREE.Color(0xa9d6f5), low = new THREE.Color(0xe9f3f7), cc = new THREE.Color();
    const pa = g.attributes.position; for (let i = 0; i < pa.count; i++) { const h = Math.max(0, pa.getY(i) / 180); cc.copy(low).lerp(mid, Math.min(1, h * 5)).lerp(top, Math.pow(h, 0.7)); col.push(cc.r, cc.g, cc.b); }
    g.setAttribute('color', new THREE.Float32BufferAttribute(col, 3));
    const sky = new THREE.Mesh(g, new THREE.MeshBasicMaterial({ vertexColors: true, side: THREE.BackSide, fog: false, depthWrite: false })); sky.renderOrder = -10; scene.add(sky);
    const sd = new THREE.Mesh(new THREE.CircleGeometry(7, 24), new THREE.MeshBasicMaterial({ color: 0xfff6d8, fog: false })); sd.position.set(9, 16, 7).normalize().multiplyScalar(170); sd.lookAt(0, 0, 0); scene.add(sd);
    for (let i = 0; i < 9; i++) { // chmury
      const cl = new THREE.Group(), cm = new THREE.MeshBasicMaterial({ color: 0xffffff, fog: false, transparent: true, opacity: 0.92 });
      for (let k = 0; k < 4; k++) { const b = new THREE.Mesh(new THREE.SphereGeometry(1, 8, 6), cm); b.scale.set(9 + Math.random() * 8, 3 + Math.random() * 2, 6 + Math.random() * 5); b.position.set(k * 9 - 14, Math.random() * 2, Math.random() * 6); cl.add(b); }
      const a = i / 9 * 6.28; cl.position.set(Math.cos(a) * 130, 45 + Math.random() * 25, Math.sin(a) * 130); cl.rotation.y = -a; scene.add(cl);
    }
  }
  scene.fog = new THREE.Fog(0xcbe6f5, 40, 110);
  const camera = new THREE.PerspectiveCamera(58, 1, 0.05, 220);
  scene.add(new THREE.HemisphereLight(0xdcefff, 0x8a9a6a, 1.25));
  const sun = new THREE.DirectionalLight(0xfff1d6, 2.6);
  sun.castShadow = true; sun.shadow.bias = -0.0004; sun.shadow.normalBias = 0.025;
  const sc = sun.shadow.camera; sc.left = -14; sc.right = 14; sc.top = 14; sc.bottom = -14; sc.near = 1; sc.far = 60;
  scene.add(sun, sun.target);

  const world = await createPhysics();
  const level = buildLevel(scene, world);
  const cat = new Cat(world, level.spawn, level.spawnYaw, level.climbable);
  const rig = new CatRig(scene);
  const camRig = new CameraRig(camera, world); camRig.snapBehind(cat.yaw);
  const input = new Input(canvas);
  const touch = new TouchControls($('touch'), input);
  const prey = new PreyManager(scene, level);
  const focus = new Focus(camera, { soft: $('t-soft'), lock: $('t-lock') });
  const sound = new Sound();
  const hunt = new Hunt(scene, world, cat, rig, prey);
  // dymki nad głowami mieszkańców
  const bubbles = new Map();
  function npcSay(agent, text, sec) {
    let b = bubbles.get(agent);
    if (!b) { const el = document.createElement('div'); el.className = 'npc-bubble'; $('hud').appendChild(el); b = { el, t: 0 }; bubbles.set(agent, b); }
    b.el.textContent = text; b.t = sec; b.el.classList.add('on');
  }
  const npcs = new Npcs(scene, world, cat, hunt, { say: npcSay, toast: (t) => ui.toast(t) });
  const cats = new Cats(scene, world, cat, npcs, { say: npcSay, toast: (t) => ui.toast(t) });
  const needs = new Needs();
  // miejsce do drapania: pień albo drewniany płot tuż przed nosem
  function scratchSpot() { if (cat.busy || !cat.grounded || cat.mode !== 'ground') return false; const f = cat.forward; return !!cat.probeWall(cat.pos.x, cat.pos.y, cat.pos.z, f.x, f.z, 0.42); }
  let scratches = 0;
  function worldPrompt() { return npcs.prompt() || (!hunt.held && !hunt.nearby() && scratchSpot() ? 'scratch' : null); }
  function worldInteract() {
    const p = worldPrompt();
    if (p === 'lap') return npcs.hopOnLap();
    if (p === 'bowl') return npcs.eatBowl();
    if (p === 'drink') return npcs.drink();
    if (p === 'scratch') { cat.startBusy('scratch', 2.2); scratches++; needs.add('fun', 0.1); sound.scratch(); return true; }
    return false;
  }
  world.step(); // pierwsze ułożenie świata

  if (saved && typeof saved.x === 'number') { cat.teleport(new THREE.Vector3(saved.x, saved.y, saved.z), saved.yaw); prey.caught = saved.caught | 0; camRig.snapBehind(cat.yaw); }

  // ----- podgląd łuku skoku -----
  const arcPts = [];
  const ARC_N = 40;
  const arc = new THREE.InstancedMesh(new THREE.SphereGeometry(0.028, 8, 6), new THREE.MeshBasicMaterial({ color: 0xfff3dc, transparent: true, opacity: 0.9, depthTest: false }), ARC_N);
  arc.frustumCulled = false; arc.visible = false; arc.renderOrder = 5; scene.add(arc);
  const ring = new THREE.Mesh(new THREE.RingGeometry(0.11, 0.15, 28), new THREE.MeshBasicMaterial({ color: 0xf08a24, side: THREE.DoubleSide, transparent: true, opacity: 0.95, depthTest: false }));
  ring.visible = false; ring.renderOrder = 6; scene.add(ring);
  const _m4 = new THREE.Matrix4(), _zAxis = new THREE.Vector3(0, 0, 1), _v = new THREE.Vector3();

  // ----- stany -----
  let state = 'menu', lockLostAt = 0;
  const ui = new UI(settings, {
    play: () => startGame(),
    resume: () => startGame(),
    pause: () => pause(),
    quit: () => { state = 'menu'; input.enabled = false; input.clear(); ui.setHud(false); ui.show('menu'); touch.setVisible(false); cat.teleport(level.spawn, level.spawnYaw); focus.locked = null; },
    reset: () => { cat.teleport(level.spawn, level.spawnYaw); camRig.snapBehind(cat.yaw); startGame(); },
  });
  ui.setCaught(prey.caught);

  function wantTouch() { const c = settings.get('controls'); return c === 'touch' || (c === 'auto' && input.device === 'touch'); }
  function refreshDevice() {
    const t = wantTouch() && state === 'playing';
    touch.setVisible(t);
    $('touch').classList.toggle('force', settings.get('controls') === 'touch');
    input.wantLock = !wantTouch();
    document.documentElement.style.setProperty('--ts', settings.get('touchScale'));
  }
  input.onDevice = () => { refreshDevice(); applyQuality(); };
  input.onLockLost = () => { lockLostAt = performance.now(); if (state === 'playing') pause(); };
  input.onTap = (x, y) => { if (state === 'playing') focus.tap(x, y, prey.targets(), cat); };

  function startGame() {
    state = 'playing'; ui.show(null); ui.setHud(true);
    input.enabled = true; input.clear(); input.pressed.clear();
    refreshDevice(); sound.ensure();
    try { canvas.focus({ preventScroll: true }); } catch { /* nic */ }
    if (!wantTouch()) input.requestLock();
    else { try { const p = screen.orientation?.lock?.('landscape'); if (p && p.catch) p.catch(() => {}); } catch { /* nic */ } }
  }
  function pause() {
    if (state !== 'playing') return;
    saveGame();
    state = 'paused'; input.enabled = false; input.clear(); input.exitLock();
    touch.setVisible(false); ui.show('pause');
  }
  document.addEventListener('visibilitychange', () => { if (document.hidden) pause(); });
  // gra tylko w poziomie: w pionie pokazujemy prośbę o obrót i pauzujemy
  const portrait = matchMedia('(orientation: portrait) and (pointer: coarse)');
  portrait.addEventListener?.('change', () => { if (portrait.matches) pause(); });

  // ----- jakość grafiki -----
  function applyQuality() {
    let q = settings.get('quality');
    if (q === 'auto') q = input.device === 'touch' ? 'medium' : 'high';
    const cap = q === 'low' ? 1 : q === 'medium' ? 1.5 : 2;
    renderer.setPixelRatio(Math.min(devicePixelRatio || 1, cap) * settings.get('resScale'));
    const shadows = settings.get('shadows') && q !== 'low';
    sun.castShadow = shadows;
    const size = q === 'high' ? 2048 : 1024;
    if (sun.shadow.mapSize.x !== size) { sun.shadow.mapSize.set(size, size); if (sun.shadow.map) { sun.shadow.map.dispose(); sun.shadow.map = null; } }
    resize();
  }
  function resize() {
    const w = innerWidth, h = innerHeight;
    renderer.setSize(w, h, false); camera.aspect = w / h; camera.updateProjectionMatrix();
  }
  addEventListener('resize', resize);
  settings.onChange((k) => {
    if (k === 'volume') sound.setVolume(settings.get('volume'));
    if (k === 'controls' || k === 'touchScale') refreshDevice();
    if (k === 'quality' || k === 'shadows' || k === 'resScale') applyQuality();
    if (k === 'fps') $('fps').classList.toggle('hidden', !settings.get('fps'));
  });
  sound.setVolume(settings.get('volume'));
  $('fps').classList.toggle('hidden', !settings.get('fps'));
  applyQuality(); refreshDevice();

  // ----- podpowiedzi -----
  const K = (s) => `<kbd>${s}</kbd>`;
  let tipI = 0, tipDone = 0, startPos = cat.pos.clone();
  const tips = [
    { pc: `Ruszaj się: ${K('W')}${K('A')}${K('S')}${K('D')}. Mysz obraca kamerę, kółko przybliża.`, tc: 'Lewy kciuk: ruch, mocne wychylenie to sprint. Prawy: obrót kamery. Dwa palce: zoom.', done: () => cat.pos.distanceTo(startPos) > 4 },
    { pc: `${K('Spacja')} w biegu: skok. Trzymaj dłużej, żeby skoczyć wyżej. ${K('Shift')}: sprint.`, tc: '<b>Skok</b> w biegu: zwykły skok. Joystick do oporu: sprint.', done: () => cat.stats.jumps >= 1 },
    { pc: `Stań i przytrzymaj ${K('Spację')}. Patrz myszą tam, gdzie chcesz wylądować. Puść. Na zwierzę kot naprowadzi się sam.`, tc: 'Stań i przytrzymaj <b>Skok</b>. Przesuwaj tym palcem, żeby wskazać miejsce lądowania. Puść.', done: () => cat.stats.leaps >= 1 },
    { pc: 'Skocz na pień drzewa albo drewniany płot. Kot się wczepi: w górę, w dół, na boki. Spacja odbija.', tc: 'Skocz na pień drzewa albo drewniany płot. Kot się wczepi: joystickiem w górę i w dół. <b>Skok</b> odbija.', done: () => cat.stats.climbs >= 1 },
    { pc: `Widzisz ptaka? ${K('Q')} namierza. ${K('C')} włącza skradanie.`, tc: 'Dotknij ptaka, żeby go namierzyć. <b>Skradaj</b> wycisza kroki.', done: () => focus.lockedCount >= 1 },
    { pc: `Podejdź po cichu, najlepiej od tyłu. Gdy znacznik zrobi się zielony: ${K('lewy przycisk')}.`, tc: 'Podejdź po cichu, najlepiej od tyłu. Gdy znacznik zrobi się zielony: <b>Skok!</b>', done: () => prey.caught >= 1 },
    { pc: `Kot trzyma zdobycz w pysku. ${K('E')}: zjedz. ${K('lewy przycisk')}: podrzuć, potem pacaj łapą.`, tc: 'Kot trzyma zdobycz w pysku. <b>Jedz</b> albo <b>Rzuć</b> i pacaj łapą.', done: () => hunt.eaten >= 1 || hunt.items.some((i) => i.state !== 'mouth' && i.state !== 'pinned') },
    { pc: `Bez celu ${K('lewy przycisk')} to pacnięcie łapą. Zrzuć coś ze stołu. ${K('F')}: miau.`, tc: '<b>Łapa</b> zrzuca rzeczy. Wskocz na stół i sprawdź. <b>Miau</b> też działa.', done: () => cat.stats.paws >= 2 },
    { pc: `Pani Basia przy domku kocha koty. Podejdź powoli albo zamiaucz (${K('F')}). Pogłaszcze i nasypie do miski.`, tc: 'Pani Basia przy domku kocha koty. Podejdź powoli albo użyj <b>Miau</b>. Pogłaszcze i nasypie do miski.', done: () => npcs.stats.pets >= 1 },
    { pc: 'Pan Zenek pilnuje kiełbasy na stoliku. Burek śpi przy budzie: stań do niego przodem i pacnij go w nos.', tc: 'Pan Zenek pilnuje kiełbasy na stoliku. Burek śpi przy budzie: stań do niego przodem i pacnij go w nos.', done: () => npcs.stats.shooed + npcs.stats.bitten + npcs.stats.dogSlaps + npcs.stats.stolen >= 1 },
    { pc: `Przytrzymaj ${K('F')}, żeby syknąć. Syk odstrasza: psa, obce koty, natrętów.`, tc: 'Przytrzymaj <b>Głos</b>, żeby syknąć. Syk odstrasza: psa, obce koty, natrętów.', done: () => (cat.stats.hisses || 0) >= 1 },
    { pc: `W głębi podwórka po lewej (patrząc od startu) rządzi czarny Smoluch. Wejdź na jego teren. Bij (${K('lewy przycisk')}), gdy sam podnosi łapę, a gdy bije, rób unik (${K('Spacja')}) i oddawaj.`, tc: 'W głębi podwórka po lewej (patrząc od startu) rządzi czarny Smoluch. Wejdź na jego teren. Bij (<b>Łapa</b>), gdy sam podnosi łapę, a gdy bije, rób unik (<b>Skok</b>) i oddawaj.', done: () => cats.stats.wins + cats.stats.losses >= 1 || (tipDone += 1 / 60) > 40 },
    { pc: `Stań przodem do pnia drzewa i naciśnij ${K('E')}: kot podrapie pazurami. Po płocie da się chodzić.`, tc: 'Stań przodem do pnia drzewa i naciśnij <b>Drap</b>. Po płocie da się chodzić.', done: () => scratches >= 1 },
    { pc: `Zamiaucz pod drzwiami domku (${K('F')}). Pani Basia otworzy. W środku siada na krześle: wskocz jej na kolana.`, tc: 'Zamiaucz pod drzwiami domku (<b>Głos</b>). Pani Basia otworzy. W środku siada na krześle: wskocz jej na kolana.', done: () => flags.door || (npcs.stats.laps || 0) >= 1 },
    { pc: 'We wschodnim żywopłocie jest furtka. Za nią zaczyna się miasto: sklep rybny, bloki, park ze stawem.', tc: 'We wschodnim żywopłocie jest furtka. Za nią zaczyna się miasto: sklep rybny, bloki, park ze stawem.', done: () => flags.city },
    { pc: `Reszta psot jest na kociej liście: klawisz ${K('I')}.`, tc: 'Reszta psot jest na kociej liście: łapka w lewym górnym rogu.', done: () => ui.current === 'stats' || (tipDone += 1 / 60) > 10 },
    { pc: 'To wszystko. Zostaw kota w spokoju, a sam się umyje i położy. Plac jest twój.', tc: 'To wszystko. Zostaw kota w spokoju, a sam się umyje i położy. Plac jest twój.', done: () => (tipDone += 1 / 60) > 8 },
  ];
  function updateTips() {
    if (!settings.get('hints') || state !== 'playing' || tipI >= tips.length || cats.fight || ruckus.net || ruckus.active) { ui.tip('', ''); return; } // w pojedynku i przy hyclu samouczek nie zasłania ekranu
    const t = tips[tipI];
    ui.tip(tipI < tips.length - 1 ? `Krok ${tipI + 1} z ${tips.length - 1}` : 'Gotowe', wantTouch() ? t.tc : t.pc);
    if (t.done()) { tipI++; if (tipI < tips.length) sound.blip(880, 0.08, 'triangle', 0.06, 1.3); }
  }

  // ----- celowanie skoku: kot ląduje tam, gdzie patrzy kamera -----
  const aimPt = new THREE.Vector3(), aimDir = new THREE.Vector3(), _o = new THREE.Vector3(), _w = new THREE.Vector3();
  let aimTarget = null;
  function computeAim() {
    camera.getWorldDirection(aimDir);
    const s = Math.max(0, camRig.curDist - 0.25);
    _o.copy(camera.position).addScaledVector(aimDir, s);
    const hit = world.castRay(new RAPIER.Ray(_o, aimDir), 18, true, QF.NO_DYNAMIC | QF.NO_SENSORS, undefined, cat.collider);
    if (hit) aimPt.copy(_o).addScaledVector(aimDir, hit.timeOfImpact);
    else { const h = Math.hypot(aimDir.x, aimDir.z) || 1; aimPt.set(cat.pos.x + aimDir.x / h * TUNE.leapRange, cat.pos.y, cat.pos.z + aimDir.z / h * TUNE.leapRange); }
    // koty nie pudłują o kilka centymetrów: celownik przyciąga do zwierzęcia w pobliżu
    aimTarget = null;
    const reach = TUNE.leapRange + 0.4;
    const lk = focus.locked;
    if (lk && (lk.targetable || lk.catchable) && lk.pos.distanceTo(cat.pos) < reach) aimTarget = lk;
    else {
      let bd = 1.0;
      for (const p of prey.targets()) {
        if (!(p.targetable || p.catchable) || p.pos.distanceTo(cat.pos) > reach) continue;
        // odległość od punktu celowania albo od samej linii wzroku (dla latających)
        _w.subVectors(p.pos, _o); const along = _w.dot(aimDir);
        const dRay = along > 0 ? _w.addScaledVector(aimDir, -along).length() * 1.6 : 9;
        const d = Math.min(p.pos.distanceTo(aimPt), dRay);
        if (d < bd) { bd = d; aimTarget = p; }
      }
    }
    if (aimTarget) aimPt.copy(aimTarget.pos);
    return aimPt;
  }

  // kocia lista
  const flags = { inFlight: false, knocks: 0, roof: false, tree: false, beam: 0, door: false, bed: false, broomEscape: false };
  const nav = new Nav(world); npcs.nav = nav;
  const city = new City({ nav, scene, world, cat, hunt, npcs, prey, data: level.city, api: { say: npcSay, toast: (t) => ui.toast(t) }, ruckus: (v) => ruckus.add(v) });
  const ruckus = new Ruckus({ nav, scene, world, cat, npcs, cats, prey, flags, api: { say: npcSay, toast: (t) => ui.toast(t) } });
  const quests = makeQuests({ prey, hunt, npcs, cats, cat, flags, ruckus, city, scratches: () => scratches });
  const questDone = new Set(); let questT = 0;
  function checkQuests(dt) {
    const p = cat.pos;
    if (p.y > 6.1 && p.z < -16 && Math.abs(p.x) < 8) flags.roof = true;
    if (p.y > 4.9 && Math.hypot(p.x + 13, p.z - 21) < 2.2) flags.tree = true;
    if (cat.onBeam && cat.grounded) flags.beam += cat.speedH * dt; else if (cat.grounded && !cat.onBeam) flags.beam = Math.min(flags.beam, flags.beam >= 6 ? 6 : 0);
    const inHouse = p.x > 10.1 && p.x < 15.9 && p.z > 2.6 && p.z < 7.4;
    if (npcs.doorAsked && inHouse) { flags.door = true; } if (npcs.door.target === 0 && !inHouse) npcs.doorAsked = npcs.doorAsked && npcs.door.t > -30;
    if (rig.sleep > 0.8 && inHouse && p.y > 0.3) flags.bed = true;
    if (p.x > 47 && p.y > 10.8) flags.cityRoof = true; if (p.x > 85 && p.z < -22.5 && p.y > 2.3 && cat.grounded) flags.garage = true; if (p.x > 34) flags.city = true;
    if (npcs.zenek.state === 'chase' && p.y > 1.0) flags.broomEscape = true;
    questT -= dt; if (questT > 0) return; questT = 0.5;
    for (const q of quests) if (!questDone.has(q.id) && q.test()) {
      questDone.add(q.id); needs.add('fun', 0.2); sound.caught();
      const before = rankOf(questDone.size - 1), now = rankOf(questDone.size);
      ui.toast(`Kocia lista ✓ ${q.text}` + (before !== now ? `  ·  Nowy tytuł: ${now}` : ''), 3.6);
    }
  }
  let napSaved = false, voiceT = -1; let takenT = 0;
  const stat = { dist: 0, time: 0 };
  function saveGame() { return Needs.save({ needs: needs.v, caught: prey.caught, eaten: hunt.eaten, pos: cat.grounded && cat.busy !== 'lap' ? cat.pos.toArray() : null, yaw: cat.yaw, tipI, wins: cats.stats.wins, quests: [...questDone], st: { npcs: npcs.stats, cats: cats.stats, city: city.stats, ruckus: ruckus.stats, cat: cat.stats, flags, scratches, dist: stat.dist, time: stat.time } }); }
  function newGame() { Needs.clear(); needs.v = { hunger: 0.6, energy: 0.7, fun: 0.5 }; prey.caught = 0; hunt.eaten = 0; ui.setCaught(0); tipI = 0; questDone.clear(); for (const o of [npcs.stats, cats.stats, city.stats, ruckus.stats, cat.stats, flags, stat]) for (const k in o) o[k] = typeof o[k] === 'boolean' ? false : 0; scratches = 0; cat.teleport(level.spawn, level.spawnYaw); camRig.snapBehind(cat.yaw); }
  { const sv = Needs.load(); if (sv) { Object.assign(needs.v, sv.needs || {}); prey.caught = sv.caught | 0; hunt.eaten = sv.eaten | 0; ui.setCaught(prey.caught); tipI = Math.min(tips.length, sv.tipI | 0); for (const q of sv.quests || []) questDone.add(q); if (sv.st) { Object.assign(npcs.stats, sv.st.npcs); Object.assign(cats.stats, sv.st.cats); Object.assign(city.stats, sv.st.city); Object.assign(ruckus.stats, sv.st.ruckus); Object.assign(cat.stats, sv.st.cat); Object.assign(flags, sv.st.flags); scratches = sv.st.scratches | 0; stat.dist = sv.st.dist || 0; stat.time = sv.st.time || 0; } if (sv.pos) { cat.teleport(new THREE.Vector3().fromArray(sv.pos), sv.yaw); camRig.snapBehind(cat.yaw); } $('m-new').classList.remove('hidden'); $('m-play').textContent = 'Kontynuuj'; } }
  $('m-new').onclick = () => { newGame(); startGame(); };

  // ----- krok symulacji -----
  const EMPTY = () => ({ mx: 0, my: 0, held: new Set(), pressed: new Set(), released: new Set(), aim: null });
  let hitStop = 0, dodgeHeld = false; const fxList = [];
  const slashTex = (() => { const c = document.createElement('canvas'); c.width = c.height = 64; const g = c.getContext('2d'); g.strokeStyle = '#fff'; g.lineCap = 'round'; for (let i = 0; i < 3; i++) { g.lineWidth = 5 - i; g.beginPath(); g.moveTo(10 + i * 14, 8); g.quadraticCurveTo(26 + i * 14, 30, 16 + i * 14, 56); g.stroke(); } return new THREE.CanvasTexture(c); })();
  function slash(pos, big) { const m = new THREE.Mesh(new THREE.PlaneGeometry(1, 1), new THREE.MeshBasicMaterial({ map: slashTex, transparent: true, depthWrite: false, depthTest: false })); m.position.copy(pos); m.scale.setScalar(big ? 0.34 : 0.24); m.rotation.z = Math.random() * 6; scene.add(m); fxList.push({ m, t: 0, rot: m.rotation.z }); }
  function tick() {
    if (hitStop > 0) { hitStop--; return; } // krótkie zatrzymanie klatki przy trafieniu
    const s = state === 'playing' ? input.snapshot() : EMPTY();
    s.aim = state === 'playing' && cat.mode === 'charge' ? computeAim() : null;
    s.aimTarget = s.aim ? aimTarget : null;
    if (state === 'playing') {
      if (s.pressed.has('lock')) focus.toggleLock(prey.targets(), cat);
      if (s.pressed.has('next')) focus.next(prey.targets(), cat);
      // głos: krótko = miau, przytrzymanie = syk (jeden przycisk)
      if (s.pressed.has('meow')) voiceT = 0;
      if (voiceT >= 0) {
        voiceT += SIM_DT;
        if (!s.held.has('meow')) { if (voiceT < 0.34) cat.meow(1); voiceT = -1; }
        else if (voiceT >= 0.34) { cat.hiss(); voiceT = -1; }
      }
      stat.dist += cat.speedH * SIM_DT; stat.time += SIM_DT;
      if (s.pressed.has('interact')) { if (!worldInteract()) hunt.interact(); }
      // pojedynek: kot sam trzyma się przodem do rywala, Skok robi unik
      if (cats.fight && !cats.clinch && !cat.busy && cat.grounded) {
        const R = cats.rival, dR = R.dist(cat.pos);
        if (dR < 2.4) {
          const want = Math.atan2(R.pos.x - cat.pos.x, R.pos.z - cat.pos.z); let df = (want - cat.yaw) % (Math.PI * 2); if (df > Math.PI) df -= Math.PI * 2; if (df < -Math.PI) df += Math.PI * 2;
          if (s.pressed.has('paw')) cat.yaw = want; else if (cat.speedH < 1.2) cat.yaw += df * Math.min(1, SIM_DT * 7);
          if (s.pressed.has('jump') && cats.dodge()) { s.pressed.delete('jump'); dodgeHeld = true; }
        }
      }
      if (dodgeHeld) { if (s.held.has('jump')) s.held.delete('jump'); else dodgeHeld = false; s.released.delete('jump'); }
      if (s.pressed.has('paw') && ruckus.net) ruckus.mash();
      else if (s.pressed.has('paw') && cats.clinch) cats.mash();
      else if (s.pressed.has('paw') && hunt.struggle) hunt.slam();
      else if (s.pressed.has('paw') && cat.mode !== 'charge' && !cat.busy) {
        if (hunt.carrying) hunt.toss();
        const t = focus.locked;
        if (t && t.targetable && cat.canPounce(t.pos)) { prey.reactToPounce(t); cat.pounce(t); }
        else cat.paw();
      }
    }
    cat.update(SIM_DT, s, camRig.yaw);
    for (const ev of cat.events) if (ev.type === 'pounce' && ev.aimed && !ev._r) { ev._r = true; if (cat.pounceTarget) prey.reactToPounce(cat.pounceTarget); }
    prey.update(SIM_DT, cat);
    for (const ev of prey.events) if (ev.type === 'caught' && !ev._h) { ev._h = true; hunt.onCatch(ev.prey, ev.inFlight); }
    hunt.update(SIM_DT);
    npcs.update(SIM_DT);
    city.update(SIM_DT);
    cats.update(SIM_DT);
    ruckus.update(SIM_DT);
    if (takenT > 0) { takenT -= SIM_DT; if (takenT <= 0) { cat.teleport(level.spawn, level.spawnYaw); camRig.snapBehind(cat.yaw); needs.add('hunger', -0.3); needs.add('energy', -0.25); $('fade').classList.remove('on'); ui.toast('Wróciłeś na swoje podwórko. Trochę ci zeszło', 3.5); } }
    if (state === 'playing') { const w = needs.update(SIM_DT, cat, rig); if (w) ui.toast(w, 2.6); checkQuests(SIM_DT); if (cat.busy === 'lap') { needs.add('energy', SIM_DT / 30); needs.add('fun', SIM_DT / 60); } }
    world.step();
    level.sync();
  }

  // ----- rysowanie -----
  const rpos = new THREE.Vector3(), lookAt = new THREE.Vector3(), bxy = { x: 0, y: 0 };
  let fpsAcc = 0, fpsN = 0;
  function render(dt, alpha, draw = true) {
    rpos.lerpVectors(cat.prevPos, cat.pos, alpha);
    const ryaw = cat.prevYaw + angDiff(cat.prevYaw, cat.yaw) * alpha;
    const playing = state === 'playing';

    const cd = playing ? input.cameraDelta(dt, settings.get('sens') * (cat.mode === 'charge' ? 0.55 : 1)) : { x: 0, y: 0, zoom: 0 };
    const af = settings.get('autoFollow');
    camRig.update(dt, cd, cd.zoom, rpos, cat, {
      menu: state === 'menu', invertY: settings.get('invertY'),
      autoFollow: af === 'on' || (af === 'auto' && wantTouch()),
      assistTarget: settings.get('aimAssist') && focus.locked ? focus.locked.pos : null,
    });

    const tgt = focus.locked || focus.soft;
    let look = null;
    if (tgt && playing) look = lookAt.set(tgt.pos.x, tgt.pos.y + 0.04, tgt.pos.z);
    if (playing && cat.mode === 'charge' && cat.hasAim) look = lookAt.copy(cat.aim);
    rig.pinning = !!(hunt.held && (hunt.held.state === 'pinned' || hunt.held.state === 'eating')); rig.noRest = !!hunt.held || !!npcs.threat || !!cats.threat;
    const thr = cats.threat || npcs.threat;
    rig.group.visible = camRig.curDist > 0.45; // kamera przyciśnięta do kota: nie pokazuj go od środka
    rig.petted = !!npcs.petting; rig.pawHigh = !!cats.threat; rig.boxT = !!cats.fight && !cats.clinch && cats.rival.dist(cat.pos) < 1.25 && cat.pawT < 0.65 && cat.speedH < 1.2 && cat.grounded;
    rig.puffT = !!thr && !cat.busy || !!cats.clinch; rig.lashT = !!cats.threat || !!cats.fight; rig.spinT = cats.clinch ? 10 : 0; rig.kickT = !!cats.clinch || !!ruckus.net; rig.cowerT = !!ruckus.net; if (ruckus.net) rig.puffT = true;
    rig.archT = !!thr && cat.speedH < 2.2 && !cat.busy; if (thr && playing && !cat.busy) look = lookAt.set(thr.pos.x, thr === cats.threat ? 0.22 : 0.45, thr.pos.z);
    if (cat.busy && hunt.held) look = null;
    rig.update(dt, cat, rpos, ryaw, look, world);
    for (let i = fxList.length - 1; i >= 0; i--) { const f = fxList[i]; f.t += dt; f.m.quaternion.copy(camera.quaternion); f.m.rotateZ(f.rot); f.m.material.opacity = 1 - f.t / 0.22; f.m.scale.multiplyScalar(1 + dt * 3); if (f.t > 0.22) { scene.remove(f.m); f.m.geometry.dispose(); f.m.material.dispose(); fxList.splice(i, 1); } }
    { const hp = cats.hp(), el = $('duel'); const key = hp ? hp.join() : ''; if (el._k !== key) { el._k = key; el.classList.toggle('on', !!hp); if (hp) { const bar = (n) => '<i class="on"></i>'.repeat(Math.max(0, n)) + '<i></i>'.repeat(5 - Math.max(0, n)); el.innerHTML = `<b>Rudy</b><span>${bar(hp[0])}</span><em>vs</em><span class="r">${bar(hp[1])}</span><b>Smoluch</b>`; } } }
    prey.render(dt); hunt.render(dt, performance.now() / 1000); npcs.render(dt, performance.now() / 1000); cats.render(dt); ruckus.render(dt);
    for (const [a, b] of bubbles) {
      if (b.t <= 0) continue;
      b.t -= dt; if (b.t <= 0) { b.el.classList.remove('on'); continue; }
      _v.set(a.pos.x, a.pos.y + (a.bubbleY ?? a.h + 0.25), a.pos.z).project(camera);
      const vis = _v.z < 1 && playing;
      b.el.style.display = vis ? 'block' : 'none';
      if (vis) b.el.style.transform = `translate(calc(${(_v.x * 0.5 + 0.5) * innerWidth}px - 50%), calc(${(-_v.y * 0.5 + 0.5) * innerHeight}px - 100%))`;
    }

    // zdarzenia -> dźwięk i komunikaty
    for (const ev of cat.events) {
      if (ev.type === 'jump' || ev.type === 'leap' || ev.type === 'pounce') sound.jump();
      else if (ev.type === 'land') { if (ev.impact > 3) sound.land(ev.impact); }
      else if (ev.type === 'paw') sound.paw();
      else if (ev.type === 'meow') { sound.meow(ev.strength); ui.say(0.9, 'Miau!'); }
      else if (ev.type === 'climb') { needs.add('fun', 0.04); sound.blip(420, 0.06, 'triangle', 0.07, 1.4); }
      else if (ev.type === 'busyEnd' && ev.done && ev.what === 'drink') { needs.add('hunger', 0.08); ui.toast('Napił się'); }
      else if (ev.type === 'paw' && ev.hits > 0) { needs.add('fun', 0.03); flags.knocks += ev.hits; }
      else if (ev.type === 'shoved') { sound.hiss(); rig.flinch(1); }
      else if (ev.type === 'hiss') { sound.hiss(); ui.say(0.8, 'Ffff!'); }
    }
    cat.events.length = 0;
    for (const ev of prey.events) {
      if (ev.type === 'caught') { if (ev.inFlight) flags.inFlight = true; needs.add('fun', 0.22); sound.caught(); ui.setCaught(prey.caught); ui.toast(ev.inFlight ? 'Złapany w locie!' : ev.prey.kind === 'butterfly' ? 'Motyl złapany!' : ev.prey.kind === 'mouse' ? 'Mysz złapana!' : ev.prey.kind === 'pigeon' ? 'Gołąb złapany!' : 'Wróbel złapany!'); if (focus.locked === ev.prey) focus.locked = null; }
      else if (ev.type === 'flee') { sound.flee(); if (ev.dodged) ui.toast('Uciekł! Był zbyt czujny'); }
    }
    prey.events.length = 0;
    for (const ev of hunt.events) {
      if (ev.type === 'bite') sound.blip(180, 0.07, 'square', 0.07, 0.6);
      else if (ev.type === 'shake') sound.blip(320, 0.04, 'triangle', 0.04, 0.7);
      else if (ev.type === 'tear') sound.blip(240, 0.06, 'sawtooth', 0.04, 0.5);
      else if (ev.type === 'toss' || ev.type === 'take') { sound.paw(); needs.add('fun', 0.05); }
      else if (ev.type === 'eaten') { needs.add('hunger', 0.42); sound.blip(520, 0.12, 'triangle', 0.1, 1.3); ui.toast('Zjedzone'); }
      else if (ev.type === 'struggle') { sound.flee(); ui.toast('Wyrywa się! Dociśnij łapą', 1.6); }
      else if (ev.type === 'slam') { sound.paw(); cat.events.push({ type: 'slap' }); }
      else if (ev.type === 'escaped') { sound.flee(); ui.setCaught(prey.caught); ui.toast(ev.kind === 'mouse' ? 'Mysz się wyrwała!' : 'Wyrwał się i odleciał!'); }
    }
    hunt.events.length = 0;
    for (const ev of npcs.events) {
      if (ev.type === 'purr') { sound.purr(); needs.add('fun', 0.15); }
      else if (ev.type === 'bark') sound.bark();
      else if (ev.type === 'hiss') sound.hiss();
      else if (ev.type === 'yelp') sound.blip(900, 0.25, 'triangle', 0.12, 0.5);
      else if (ev.type === 'broom') sound.blip(140, 0.12, 'square', 0.1, 0.5);
    }
    npcs.events.length = 0;
    for (const ev of cats.events) {
      if (ev.type === 'hiss') sound.hiss();
      else if (ev.type === 'yowl') sound.meow(1.4, 0.62);
      else if (ev.type === 'hit') { sound.blip(ev.big ? 180 : 240, 0.09, 'square', 0.14, 0.35); sound.paw(); prey.puff(ev.pos, 0x2a2623, ev.big ? 9 : 5); slash(ev.pos, ev.big); hitStop = ev.big ? 5 : 3; camRig.shake = ev.big ? 1.6 : 1; needs.add('fun', 0.06); }
      else if (ev.type === 'counter') ui.toast('Kontra!', 1.2);
      else if (ev.type === 'parry') { sound.blip(900, 0.05, 'square', 0.08, 0.8); prey.puff(ev.pos, 0xffffff, 3); camRig.shake = 0.5; }
      else if (ev.type === 'dodge') sound.blip(520, 0.07, 'sine', 0.06, 1.6);
      else if (ev.type === 'dodged') { sound.blip(700, 0.1, 'triangle', 0.08, 1.5); ui.toast('Unik! Smoluch się odsłonił', 1.4); }
      else if (ev.type === 'ouch') { sound.blip(150, 0.1, 'square', 0.14, 0.4); sound.hiss(); rig.flinch(1); prey.puff(cat.pos, 0xe07a2a, 6); slash(lookAt.set(cat.pos.x, cat.pos.y + 0.2, cat.pos.z), false); hitStop = 3; camRig.shake = 1.3; }
      else if (ev.type === 'growl') sound.meow(1.1 + 0.5 * ev.k, 0.5 + 0.14 * ev.k);
      else if (ev.type === 'fur') { prey.puff(ev.pos, ev.color, 4); if (Math.random() < 0.4) sound.hiss(); }
      else if (ev.type === 'mash') sound.paw();
      else if (ev.type === 'play') { sound.blip(880, 0.08, 'sine', 0.08, 1.4); needs.add('fun', 0.12); }
      else if (ev.type === 'win') { sound.caught(); needs.add('fun', 0.4); }
      else if (ev.type === 'purr') sound.purr();
    }
    cats.events.length = 0;
    for (const ev of ruckus.events) {
      if (ev.type === 'called') sound.blip(520, 0.5, 'square', 0.05, 1.5);
      else if (ev.type === 'swish') sound.blip(300, 0.14, 'sawtooth', 0.06, 0.3);
      else if (ev.type === 'netted') { sound.hiss(); rig.flinch(1); }
      else if (ev.type === 'mash') sound.paw();
      else if (ev.type === 'free') { sound.meow(1.2, 1.3); needs.add('fun', 0.3); }
      else if (ev.type === 'escaped') { sound.caught(); needs.add('fun', 0.3); }
      else if (ev.type === 'taken') { // wywózka: ciemno, a potem powrót na podwórko, głodny i zmęczony
        $('fade').classList.add('on'); ui.toast('Hycel wywiózł cię za miasto…', 3); takenT = 1.4;
      }
    }
    ruckus.events.length = 0;
    for (const ev of city.events) {
      if (ev.type === 'honk') sound.blip(430, 0.35, 'square', 0.07, 1);
      else if (ev.type === 'splash') { sound.blip(260, 0.3, 'sine', 0.12, 0.3); prey.puff(ev.pos, 0x9fd0ee, 10); rig.flinch(1); needs.add('fun', -0.05); }
      else if (ev.type === 'fished') { sound.caught(); prey.puff(ev.pos, 0x9fd0ee, 8); needs.add('fun', 0.3); }
      else if (ev.type === 'yell') sound.blip(300, 0.2, 'sawtooth', 0.05, 0.7);
      else if (ev.type === 'broom') sound.blip(140, 0.12, 'square', 0.1, 0.5);
      else if (ev.type === 'treat') sound.purr();
    }
    city.events.length = 0;
    { const rb = $('n-ruckus'), w = Math.round(ruckus.level * 100); if (rb._w !== w) { rb._w = w; rb.style.width = (ruckus.active ? 100 : w) + '%'; rb.parentNode.classList.toggle('off', w < 4 && !ruckus.active); } }
    // podpowiedź, co zrobić ze zdobyczą
    const st = hunt.struggle;
    const pr = !playing ? null : ruckus.net ? 'net' : st ? 'hold' : cats.fight ? 'fight' : worldPrompt() || hunt.prompt();
    ui.prompt(pr === 'hold' ? `Wyrywa się! ${wantTouch() ? 'Trzymaj!' : 'Lewy przycisk'}  ${'■'.repeat(Math.round(st.esc * 8)).padEnd(8, '□')}` : pr === 'net' ? ruckus.status() : pr === 'fight' ? cats.status() : pr === 'bowl' ? (wantTouch() ? '' : 'E: jedz z miski') : pr === 'drink' ? (wantTouch() ? '' : 'E: pij') : pr === 'scratch' ? (wantTouch() ? '' : 'E: drap pazurami') : pr === 'lap' ? (wantTouch() ? '' : 'E: wskocz na kolana') : cat.busy === 'lap' ? (wantTouch() ? 'Skok: zeskocz' : 'Spacja: zeskocz') : pr === 'eat' ? (wantTouch() ? '' : 'E: zjedz · lewy przycisk: podrzuć') : pr === 'take' ? (wantTouch() ? '' : 'E: weź w pysk · lewy przycisk: pacnij') : cat.busy === 'eat' && !wantTouch() ? 'Spacja: zostaw' : '');
    const eb = $('tb-eat'); const showEat = wantTouch() && !!pr && pr !== 'hold' && pr !== 'fight' && pr !== 'net';
    if (eb.classList.contains('hidden') === showEat) eb.classList.toggle('hidden', !showEat);
    if (showEat) { const tx = pr === 'eat' || pr === 'bowl' ? 'Jedz' : pr === 'drink' ? 'Pij' : pr === 'scratch' ? 'Drap' : pr === 'lap' ? 'Kolana' : 'Weź'; const lb = eb.lastElementChild; if (lb.textContent !== tx) lb.textContent = tx; }

    focus.update(prey.targets(), cat, playing, wantTouch() ? 'Skok!' : 'Skacz: lewy przycisk');

    // łuk skoku ładowanego
    const showArc = playing && cat.mode === 'charge' && cat.chargeT >= TUNE.chargeMin;
    arc.visible = showArc; ring.visible = false;
    if (showArc) {
      const hit = cat.leapArc(arcPts);
      const n = Math.min(ARC_N, arcPts.length);
      for (let i = 0; i < ARC_N; i++) {
        if (i < n && i > 0) { _m4.makeTranslation(arcPts[i].x, arcPts[i].y + 0.1, arcPts[i].z); } else _m4.makeScale(0, 0, 0);
        arc.setMatrixAt(i, _m4);
      }
      arc.instanceMatrix.needsUpdate = true;
      if (hit) { ring.visible = true; ring.material.color.set(aimTarget ? 0x74c365 : hit.kind === 'wall' ? 0xe5533d : hit.kind === 'ledge' || hit.kind === 'climb' ? 0x74c365 : 0xf08a24); ring.position.copy(hit.point).addScaledVector(hit.normal, 0.02); ring.quaternion.setFromUnitVectors(_zAxis, hit.normal); const s = 1 + Math.sin(performance.now() * 0.01) * 0.08; ring.scale.setScalar(s); }
    }

    // przyciski dotykowe: stan
    if (wantTouch() && playing) {
      const pawRoot = $('tb-paw'), pawBtn = pawRoot.lastElementChild; const go = focus.inRange && !hunt.carrying;
      const ptx = hunt.struggle ? 'Trzymaj!' : go ? 'Skok!' : hunt.carrying ? 'Rzuć' : 'Łapa'; pawRoot.classList.toggle('go', go || !!hunt.struggle); if (pawBtn.textContent !== ptx) pawBtn.textContent = ptx;
      touch.setLatched('stalk', cat.stalk);
    }

    // słońce idzie za kotem (cień zawsze ostry w okolicy)
    sun.target.position.copy(rpos); sun.position.set(rpos.x + 9, rpos.y + 16, rpos.z + 7);

    _v.copy(rig.headPos); _v.y += 0.08; _v.project(camera);
    bxy.x = (_v.x * 0.5 + 0.5) * innerWidth; bxy.y = (-_v.y * 0.5 + 0.5) * innerHeight;
    ui.update(dt, bxy);
    ui.needs(needs.v, needs.inForm);
    if (cat.busy === 'drink' && Math.sin(performance.now() * 0.02) > 0.95) sound.lap();
    // zapis: przy drzemce i co pół minuty
    if (playing) {
      needs.saveT -= dt;
      const napping = rig.sleep > 0.9;
      if ((napping && !napSaved) || needs.saveT <= 0) { needs.saveT = 30; if (saveGame() && napping && !napSaved) ui.toast('Drzemka. Gra zapisana', 2.4); }
      napSaved = napping;
    }
    updateTips();

    if (draw) renderer.render(scene, camera);

    if (settings.get('fps')) {
      fpsAcc += dt; fpsN++;
      if (fpsAcc >= 0.5) { $('fps').textContent = `${Math.round(fpsN / fpsAcc)} kl./s\n${renderer.info.render.calls} rys. · ${(cat.speedH).toFixed(1)} m/s`; fpsAcc = 0; fpsN = 0; }
    }
  }

  // ----- karta kota: potrzeby i statystyki pod jednym przyciskiem -----
  function openStats() {
    if (state === 'playing') pause();
    const pct = (x) => Math.round(x * 100) + '%', by = prey.caughtBy, n = npcs.stats, k = cats.stats;
    const mm = Math.floor(stat.time / 60), row = (a, b) => `<dt>${a}</dt><dd>${b}</dd>`;
    const ql = quests.map((q) => `<li class="${questDone.has(q.id) ? 'ok' : ''}">${q.text}</li>`).join('');
    $('stats-title').textContent = `Rudy · ${rankOf(questDone.size)}`;
    $('stats-body').innerHTML = `
      <section class="wide"><h3>Kocia lista ${questDone.size}/${quests.length}</h3><ul class="ql">${ql}</ul></section>
      <section><h3>Samopoczucie</h3><dl class="kv">${row('Głód', pct(needs.v.hunger))}${row('Energia', pct(needs.v.energy))}${row('Zabawa', pct(needs.v.fun))}${row('Forma', needs.inForm ? 'świetna (+8% prędkości)' : 'zwykła')}</dl>
      <h3>Łowy</h3><dl class="kv">${row('Złapane', prey.caught)}${row('Wróble', by['Wróbel'] || 0)}${row('Gołębie', by['Gołąb'] || 0)}${row('Myszy', by['Mysz'] || 0)}${row('Motyle', by['Motyl'] || 0)}${row('Zjedzone', hunt.eaten)}${row('Uciekło z łap', hunt.escapes)}</dl></section>
      <section><h3>Sąsiedzi</h3><dl class="kv">${row('Głaskania', n.pets)}${row('Miski od Pani Basi', n.fed)}${row('Drzemki na kolanach', n.laps || 0)}${row('Zamieszanie', Math.round(ruckus.level * 100) + '%')}${row('Wezwania hycla', ruckus.stats.calls)}${row('Ucieczki przed hyclem', ruckus.stats.escapes)}${row('Wywózki', ruckus.stats.taken)}${row('Ryby ze sklepu', city.stats.fish)}${row('Ryby ze stawu', city.stats.pondFish)}${row('Kąpiele w stawie', city.stats.splashes)}${row('Skradzione kiełbasy', n.stolen)}${row('Pogonie z miotłą', n.shooed)}${row('Burek pacnięty w nos', n.dogSlaps)}${row('Burek przesyczany', n.hissWins || 0)}${row('Capnięcia od Burka', n.bitten)}${row('Wygrane ze Smoluchem', k.wins)}${row('Przegrane ze Smoluchem', k.losses)}</dl>
      <h3>Kocie sprawy</h3><dl class="kv">${row('Przebyta droga', stat.dist < 1000 ? Math.round(stat.dist) + ' m' : (stat.dist / 1000).toFixed(2).replace('.', ',') + ' km')}${row('Czas gry', mm + ' min')}${row('Skoki', cat.stats.jumps + cat.stats.leaps)}${row('Wspinaczki', cat.stats.climbs)}${row('Drapania', scratches)}${row('Miauknięcia', cat.stats.meows)}${row('Syknięcia', cat.stats.hisses || 0)}</dl></section>`;
    ui.open('stats');
  }
  $('btn-cat').onclick = openStats; $('p-stats').onclick = openStats;

  // ----- pętla -----
  let last = performance.now(), acc = 0;
  function handleMenuKeys() {
    if (input.pressed.has('pause')) {
      input.pressed.delete('pause');
      if (ui.closeSub()) { /* zamknięto podmenu */ }
      else if (state === 'playing') pause();
      else if (state === 'paused' && performance.now() - lockLostAt > 400) startGame();
    }
    if (input.pressed.has('stats')) { input.pressed.delete('stats'); if (state === 'playing') openStats(); else if (ui.current === 'stats') ui.closeSub(); }
    if (input.pressed.has('help')) { input.pressed.delete('help'); if (state === 'playing') { pause(); ui.open('help'); } }
  }
  function frame(now) {
    requestAnimationFrame(frame);
    const dt = Math.min(0.1, (now - last) / 1000); last = now;
    handleMenuKeys();
    if (state !== 'paused') {
      acc += dt; let n = 0;
      while (acc >= SIM_DT && n < 5) { tick(); acc -= SIM_DT; n++; }
      if (n === 5) acc = 0;
    }
    render(dt, state === 'paused' ? 1 : acc / SIM_DT);
  }

  // stan do odtworzenia po odświeżeniu strony
  window.claude?.hot?.snapshot?.(() => ({ x: cat.pos.x, y: cat.pos.y, z: cat.pos.z, yaw: cat.yaw, caught: prey.caught }));

  // narzędzia do testów automatycznych
  window.__rudy = {
    THREE, cat, rig, camRig, input, focus, prey, hunt, npcs, cats, needs, flags, quests, questDone, ruckus, city, nav, saveGame, level, world, settings, ui, TUNE, renderer, scene, camera,
    get state() { return state; }, startGame, pause,
    /** Wykonaj n kroków symulacji; rysuj tylko ostatnią klatkę. */
    advance(n, draw = true) { for (let i = 0; i < n; i++) { handleMenuKeys(); tick(); render(SIM_DT, 1, draw && i === n - 1); } },
  };

  ui.show('menu');
  $('loading').classList.add('out');
  if (TEST) { tick(); render(SIM_DT, 1); } else requestAnimationFrame(frame);
}

const hot = window.claude?.hot;
if (hot?.ready) hot.ready((d) => start(d || {}).catch(fatal)); else start(hot?.data ?? {}).catch(fatal);
