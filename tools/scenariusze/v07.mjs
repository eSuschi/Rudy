// Wersja 0.7: inne koty, drapanie, picie, płot, potrzeby i zapis
export default async ({ ev, shot }) => {
  const S = (o) => console.log(JSON.stringify(o));
  S(await ev(() => { const r = __rudy, c = r.cat, V = r.THREE.Vector3, k = r.cats, rv = k.rival; r.startGame(); r.settings.v.hints = false;
    // podejdź do rywala i czekaj na syk
    c.teleport(new V(rv.pos.x + 3.2, 0, rv.pos.z), -Math.PI / 2); r.camRig.yaw = Math.PI / 2 + 0.5; r.camRig.dist = 2.6; r.camRig.pitch = 0.2; let t = 0;
    while (t < 400 && rv.state !== 'fight') { r.advance(1, false); t++; c.yaw = Math.atan2(rv.pos.x - c.pos.x, rv.pos.z - c.pos.z); }
    r.advance(25); return { t, state: rv.state, arch: +r.rig.arch.toFixed(2), d: +rv.dist(c.pos).toFixed(2), fight: !!k.fight }; }));
  await shot('c_fight');
  S(await ev(() => { const r = __rudy, c = r.cat, k = r.cats, rv = k.rival; let t = 0, paws = 0;
    // pojedynek: stój i pacaj co 20 kroków
    while (t < 900 && k.fight) { c.yaw = Math.atan2(rv.pos.x - c.pos.x, rv.pos.z - c.pos.z); if (t % 20 === 0 && rv.dist(c.pos) < 0.7 && c.grounded) { c.pawT = 1; c.paw(); paws++; } r.advance(1, false); t++; }
    return { t, paws, wins: k.stats.wins, losses: k.stats.losses, rival: rv.state }; }));
  S(await ev(() => { const r = __rudy, c = r.cat, k = r.cats, rv = k.rival, V = r.THREE.Vector3; // przegrana: nic nie rób
    rv.state = 'roam'; rv.t = 0; rv.pos.copy(rv.terr); k.fight = null; c.teleport(new V(rv.pos.x + 1.5, 0, rv.pos.z), -Math.PI / 2); let t = 0; const l0 = k.stats.losses;
    while (t < 1500 && k.stats.losses === l0) { if (c.grounded && rv.dist(c.pos) > 1 && rv.state !== 'roam') { /* stoi */ } r.advance(1, false); t++; if (c.grounded && rv.dist(c.pos) > 3.5 && t % 60 === 0) c.teleport(new V(rv.pos.x + 0.6, 0, rv.pos.z), -Math.PI / 2); }
    return { t, losses: k.stats.losses, rival: rv.state }; }));
  // kumpelka
  S(await ev(() => { const r = __rudy, c = r.cat, k = r.cats, b = k.buddy, V = r.THREE.Vector3; c.teleport(new V(b.pos.x - 2, 0, b.pos.z), Math.PI / 2); r.camRig.yaw = 0.3; r.camRig.dist = 2; let t = 0;
    while (t < 500 && b.state !== 'follow') { r.advance(1, false); t++; } r.advance(20); return { t, state: b.state, greets: k.stats.greets, d: +b.dist(c.pos).toFixed(2) }; }));
  await shot('c_buddy');
  // drapanie
  S(await ev(() => { const r = __rudy, c = r.cat, V = r.THREE.Vector3; c.teleport(new V(5, 0, 13.6), Math.PI); r.advance(15, false); r.camRig.yaw = Math.PI / 2; r.camRig.dist = 1.5; r.camRig.pitch = 0.15;
    r.input.press('interact'); r.advance(1, false); r.input.release('interact'); const b = c.busy; r.advance(40); return { busy: b, rear: +r.rig.rear.toFixed(2) }; }));
  await shot('c_scratch', { x: 290, y: 60, width: 700, height: 560 });
  // picie
  S(await ev(() => { const r = __rudy, c = r.cat, n = r.npcs, V = r.THREE.Vector3; r.advance(120, false); c.teleport(new V(n.waterPos.x - 0.35, 0, n.waterPos.z), Math.PI / 2); r.advance(15, false); r.input.press('interact'); r.advance(1, false); r.input.release('interact'); const b = c.busy; r.advance(200, false); return { busy: b, after: c.busy }; }));
  // płot 0,07 m: wejdź i przejdź 6 m
  S(await ev(() => { const r = __rudy, c = r.cat, V = r.THREE.Vector3, inp = r.input; c.teleport(new V(9.01, 1.22, -11.5), 0); r.camRig.yaw = Math.PI; r.advance(10, false); const y0 = c.pos.y, beam0 = c.onBeam;
    inp.touchMove.y = 1; inp.touchMove.x = 0.12; let minY = 9, t = 0; while (t < 190) { r.advance(1, false); t++; minY = Math.min(minY, c.pos.y); } inp.touchMove.x = 0; inp.touchMove.y = 0; r.camRig.yaw = Math.PI / 2 + 0.3; r.camRig.dist = 1.8; r.advance(5);
    return { y0: +y0.toFixed(2), beam0, minY: +minY.toFixed(2), end: c.pos.toArray().map(v => +v.toFixed(2)), onBeam: c.onBeam }; }));
  await shot('c_fence');
  // potrzeby i zapis
  S(await ev(() => { const r = __rudy; const v0 = { ...r.needs.v }; r.pause(); const sv = JSON.parse(localStorage.getItem('rudy.save.v1') || 'null'); return { v0, saved: !!sv, keys: sv && Object.keys(sv) }; }));
  await ev(() => { const r = __rudy, c = r.cat, V = r.THREE.Vector3; r.startGame(); c.teleport(new V(-3, 0, 12), Math.PI); r.camRig.yaw = 0.4; r.camRig.pitch = 0.3; r.camRig.dist = 4.5; r.advance(30); });
  await shot('c_world');
};
