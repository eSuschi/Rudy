// Wersja 0.4: mieszkańcy, pies, szarpanina z ofiarą
export default async ({ ev, shot }) => {
  const S = (o) => console.log(JSON.stringify(o));
  // --- Basia: miau -> głaskanie -> miska -> jedzenie
  S(await ev(() => { const r = __rudy, c = r.cat, V = r.THREE.Vector3, n = r.npcs; r.startGame(); r.settings.v.hints = false;
    c.teleport(new V(6.6, 0, 6.2), Math.PI / 2); r.camRig.yaw = -Math.PI / 2 + 0.6; r.camRig.pitch = 0.25; r.camRig.dist = 3.2; r.advance(20, false);
    c.meow(1); const log = []; let t = 0;
    while (t < 1500 && !n.bowlFull) { r.advance(1, false); t++; if (t % 120 === 0) log.push(n.basia.state); if (n.basia.state === 'pet' && !window.__petShot) { window.__petShot = 1; r.advance(40); break; } }
    return { t, state: n.basia.state, pets: n.stats.pets, log }; }));
  await shot('n_pet');
  S(await ev(() => { const r = __rudy, c = r.cat, n = r.npcs, V = r.THREE.Vector3; let t = 0; const log = [];
    while (t < 1500 && !n.bowlFull) { r.advance(1, false); t++; if (t % 120 === 0) log.push(n.basia.state + '@' + n.basia.pos.x.toFixed(1) + ',' + n.basia.pos.z.toFixed(1)); }
    c.teleport(new V(n.bowlPos.x - 0.35, 0, n.bowlPos.z - 0.2), 1); r.advance(15, false);
    const pr = n.prompt(); r.input.press('interact'); r.advance(1, false); r.input.release('interact'); const busy = c.busy; r.advance(60); 
    return { t, bowlFull: n.bowlFull, log, pr, busy }; }));
  await shot('n_bowl');
  S(await ev(() => { const r = __rudy; r.advance(160, false); return { fed: r.npcs.stats.fed, bowlFull: r.npcs.bowlFull }; }));
  // --- Zenek: kradzież kiełbasy
  S(await ev(() => { const r = __rudy, c = r.cat, n = r.npcs, V = r.THREE.Vector3;
    c.teleport(new V(-7.0, 0.74, 2.95), 0); r.camRig.yaw = 0.9; r.camRig.dist = 3.5; r.advance(12, false);
    const near = !!r.hunt.nearby(); r.input.press('interact'); r.advance(1, false); r.input.release('interact'); r.advance(30, false);
    const st1 = n.zenek.state, held = r.hunt.held && r.hunt.held.kind; r.advance(25);
    return { near, st1, held, onTable: +c.pos.y.toFixed(2) }; }));
  await shot('n_zenek');
  S(await ev(() => { const r = __rudy, c = r.cat, n = r.npcs; let t = 0, shoved = 0; const y0 = c.pos.y;
    while (t < 700 && n.zenek.state === 'chase') { r.advance(1, false); t++; if (c.vel.y > 3 && !c.grounded) shoved++; }
    r.advance(600, false);
    return { t, shooed: n.stats.shooed, shovedTicks: shoved, zenek: n.zenek.state, zpos: [+n.zenek.pos.x.toFixed(1), +n.zenek.pos.z.toFixed(1)], stolen: n.stats.stolen, cat: c.pos.toArray().map(v => +v.toFixed(1)) }; }));
  // --- Burek
  S(await ev(() => { const r = __rudy, c = r.cat, n = r.npcs, V = r.THREE.Vector3, g = n.dog;
    c.teleport(new V(14, 0, -10), Math.PI / 2); r.camRig.yaw = -Math.PI / 2; r.camRig.dist = 4; r.advance(10, false);
    r.input.keys.add('KeyW'); let t = 0; const log = [];
    while (t < 400 && n.stats.bitten === 0) { r.advance(1, false); t++; if (t % 30 === 0) log.push(g.state + ':' + g.dist(c.pos).toFixed(1)); if (g.state === 'chase' && !window.__dShot) { window.__dShot = 1; r.advance(6); break; } }
    return { t, log, state: g.state }; }));
  await shot('n_dog');
  S(await ev(() => { const r = __rudy, c = r.cat, n = r.npcs, g = n.dog, V = r.THREE.Vector3; let t = 0;
    r.input.keys.clear();
    while (t < 400 && n.stats.bitten === 0) { r.advance(1, false); t++; }
    const bitten = n.stats.bitten;
    // ucieczka sprintem poza łańcuch
    c.teleport(new V(12.5, 0, -10), -Math.PI / 2); r.camRig.yaw = Math.PI / 2; g.state = 'chase'; g.t = 8; g.lostT = 0; r.input.keys.add('KeyW'); r.input.press('sprint'); r.advance(120, false); r.input.keys.clear(); r.input.release('sprint');
    const away = { catX: +c.pos.x.toFixed(1), dogFromPost: +Math.hypot(g.pos.x - g.post.x, g.pos.z - g.post.z).toFixed(1), bitten2: n.stats.bitten };
    r.advance(500, false); const after = g.state;
    // pac w nos
    g.state = 'guard'; g.t = 5; c.teleport(new V(g.pos.x - 0.55, 0, g.pos.z), Math.PI / 2); r.advance(6, false); c.yaw = Math.atan2(g.pos.x - c.pos.x, g.pos.z - c.pos.z); c.paw(); r.advance(3, false);
    return { bitten, away, after, slap: n.stats.dogSlaps, dog: g.state }; }));
  // --- szarpanina
  S(await ev(() => { const r = __rudy, c = r.cat, V = r.THREE.Vector3, h = r.hunt, out = {};
    const tryCatch = () => { const b = r.prey.list.find(p => p.kind === 'sparrow' && p.targetable); b.awareness = 0; const s = b.pos.clone(); s.x += 2.2; s.y = 0; c.teleport(s, -Math.PI / 2); c.busy = null; r.advance(6, false); b.awareness = 0; r.focus.locked = b; r.advance(1, false); r.input.press('paw'); r.advance(1, false); r.input.release('paw'); let n = 0; while (!c.busy && n < 120) { r.advance(1, false); n++; } };
    h.forceStruggle = true; if (h.held) h.drop(); r.advance(30, false);
    tryCatch(); out.s1 = !!h.struggle; const c0 = r.prey.caught;
    r.advance(20, false); r.input.press('paw'); r.advance(1, false); r.input.release('paw'); r.advance(15, false); r.input.press('paw'); r.advance(1, false); r.input.release('paw'); r.advance(5, false);
    out.afterSlams = { struggle: !!h.struggle, held: h.held && h.held.state }; r.advance(80, false); out.carry = h.carrying; h.drop(); r.advance(40, false);
    tryCatch(); out.s2 = !!h.struggle; const c1 = r.prey.caught; let n = 0; while (h.struggle && n < 400) { r.advance(1, false); n++; }
    out.escape = { ticks: n, held: !!h.held, busy: c.busy, caughtDelta: r.prey.caught - c1, escapes: h.escapes };
    h.forceStruggle = false; return out; }));
  // --- przechodzień nie utyka
  S(await ev(() => { const r = __rudy, m = r.npcs.marek, c = r.cat, V = r.THREE.Vector3; c.teleport(new V(25, 0, 25), 0); const pts = []; let dist = 0, px = m.pos.x, pz = m.pos.z;
    for (let i = 0; i < 3600; i++) { r.advance(1, false); if (i % 600 === 0) pts.push([+m.pos.x.toFixed(1), +m.pos.z.toFixed(1)]); dist += Math.hypot(m.pos.x - px, m.pos.z - pz); px = m.pos.x; pz = m.pos.z; }
    return { pts, dist: +dist.toFixed(0), basia: r.npcs.basia.state, zenek: r.npcs.zenek.state, dog: r.npcs.dog.state }; }));
};
