// Wersja 0.12: miasto za furtką
export default async ({ ev, shot }) => {
  const S = (o) => console.log(JSON.stringify(o));
  const view = async (name, x, y, z, yaw, pitch, dist) => { await ev(`(() => { const r = __rudy, V = r.THREE.Vector3; r.cat.teleport(new V(${x}, ${y}, ${z}), 0); r.camRig.yaw = ${yaw}; r.camRig.pitch = ${pitch}; r.camRig.dist = ${dist}; r.advance(12, false); r.camRig.yaw = ${yaw}; r.camRig.pitch = ${pitch}; r.advance(2); })()`); await shot(name); };
  S(await ev(() => { const r = __rudy, c = r.cat, V = r.THREE.Vector3; r.startGame(); r.settings.v.hints = false; c.teleport(new V(28, 0, 0), Math.PI / 2); r.camRig.yaw = -Math.PI / 2; r.advance(5, false);
    r.input.keys.add('KeyW'); r.input.keys.add('ShiftLeft'); r.advance(150, false); r.input.keys.clear(); r.advance(20, false);
    return { x: +c.pos.x.toFixed(1), z: +c.pos.z.toFixed(1), city: r.flags.city, counts: r.level.city.counts, prey: r.prey.list.length, humans: r.npcs.humans.length }; }));
  await view('c_street', 38, 0, 9, 2.4, 0.2, 3);
  await view('c_shop', 53, 0, 4.5, 0, 0.12, 3.2);
  await view('c_shopin', 53, 0, -2.2, 0, 0.3, 1.6);
  await view('c_stairs', 55.8, 0, -15.2, 0.25, 0.1, 1.4);
  await view('c_block', 55, 0, -9, 0, -0.25, 3.5);
  await view('c_park', 72, 0, 13, Math.PI, 0.3, 3.5);
  await view('c_pier', 80, 0.3, 17.5, Math.PI, 0.35, 2.6);
  await view('c_garage', 92, 0, -17, 0, 0.15, 3.5);
  // kradzież ryby
  S(await ev(() => { const r = __rudy, c = r.cat, k = r.city, V = r.THREE.Vector3; c.teleport(new V(50.2, 0, -0.72), Math.PI); r.advance(20, false);
    const pr = r.hunt.prompt(); r.input.press('interact'); r.advance(2, false); r.input.release('interact'); r.advance(30, false);
    const st1 = k.henio.state, fish = k.stats.fish; r.camRig.yaw = Math.PI; r.input.keys.add('KeyW'); r.input.keys.add('ShiftLeft'); let t = 0; const log = [];
    while (t < 900 && k.henio.state !== 'stand') { r.advance(1, false); t++; if (t % 150 === 0) log.push(k.henio.state + '@' + k.henio.pos.x.toFixed(0) + ',' + k.henio.pos.z.toFixed(0)); }
    r.input.keys.clear(); return { pr, st1, fish, held: !!r.hunt.held || r.hunt.carrying, t, log, level: +r.ruckus.level.toFixed(2) }; }));
  // klatka schodowa: po schodach na półpiętro, miska
  S(await ev(() => { const r = __rudy, c = r.cat, k = r.city, V = r.THREE.Vector3; if (r.hunt.carrying) r.hunt.toss(); r.ruckus.level = 0; c.teleport(new V(54.3, 0, -14.6), Math.PI); r.camRig.yaw = 0; r.advance(10, false);
    r.input.keys.add('KeyW'); let t = 0; while (t < 600 && c.pos.z > -19.9) { r.advance(1, false); t++; } r.input.keys.clear(); r.advance(20, false);
    const top = { t, y: +c.pos.y.toFixed(2), z: +c.pos.z.toFixed(2) };
    c.teleport(new V(54.5, 2.75, -20.3), Math.PI); r.advance(20, false); const pr = r.hunt.prompt(); r.input.press('interact'); r.advance(2, false); r.input.release('interact'); r.advance(30, false);
    const pr2 = r.hunt.prompt(); r.input.press('interact'); r.advance(2, false); r.input.release('interact'); let n = 0; while (n < 600 && k.stats.bowls < 1) { r.advance(1, false); n++; }
    return { top, pr, pr2, bowls: k.stats.bowls, busy: c.busy }; }));
  // staw: kąpiel i łowienie
  S(await ev(() => { const r = __rudy, c = r.cat, k = r.city, V = r.THREE.Vector3; c.teleport(new V(80, 0, 23), 0); r.advance(40, false); const sp = k.stats.splashes, after = c.pos.toArray().map(v => +v.toFixed(1));
    r.advance(200, false); const out = !k.inPond(c.pos) || c.pos.y > 0.2;
    c.teleport(new V(80, 0.28, 18.3), 0); r.advance(10, false); let t = 0; while (t < 1500 && k.rip.on <= 0) { r.advance(1, false); t++; } r.advance(15, false); c.paw(); r.advance(30, false);
    return { sp, after, out, y: +c.pos.y.toFixed(2), waited: t, pondFish: k.stats.pondFish }; }));
  // auto
  S(await ev(() => { const r = __rudy, c = r.cat, k = r.city, V = r.THREE.Vector3; c.teleport(new V(42.4, 0, 12), 0); let t = 0, minD = 99; while (t < 900) { r.advance(1, false); t++; const d = c.pos.z - k.car.z; if (d > 0) minD = Math.min(minD, d); }
    const stopped = +k.car.v.toFixed(2), honks = k.stats.honks; c.teleport(new V(37, 0, 12), 0); r.advance(240, false);
    return { stopped, minD: +minD.toFixed(2), honks, vAfter: +k.car.v.toFixed(1), catY: +c.pos.y.toFixed(2) }; }));
  // rynna na dach
  S(await ev(() => { const r = __rudy, c = r.cat, V = r.THREE.Vector3, inp = r.input; c.teleport(new V(63.6, 0, -14.4), -Math.PI / 2); r.advance(20, false);
    const target = new V(62.2, 0.9, -14.4); inp.press('jump'); r.advance(3, false); const orig = c.update.bind(c); c.update = (dt, s, yaw) => { if (c.mode === 'charge') s.aim = target; orig(dt, s, yaw); };
    r.advance(30, false); inp.release('jump'); let n = 0; do { r.advance(1, false); n++; } while (!(c.grounded || c.mode === 'climb') && n < 300); c.update = orig; const m0 = c.mode;
    inp.touchMove.y = 1; n = 0; while (n < 1500 && c.mode === 'climb') { r.advance(1, false); n++; } r.advance(60, false); inp.touchMove.y = 0; r.advance(30, false);
    return { m0, n, y: +c.pos.y.toFixed(2), mode: c.mode, grounded: c.grounded, pos: c.pos.toArray().map(v => +v.toFixed(1)), roof: r.flags.cityRoof }; }));
  // przechodnie po minucie
  S(await ev(() => { const r = __rudy, k = r.city; const p0 = k.walkers.map(w => w.pos.clone()); r.cat.teleport(new r.THREE.Vector3(0, 0, 6), 0); r.advance(3600, false);
    return k.walkers.map((w, i) => [+w.pos.x.toFixed(0), +w.pos.z.toFixed(0), w.ri]); }));
};
