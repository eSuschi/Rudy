// Wersja 0.9: drzwi na miau, Pani Basia w domku, kolana, kocia lista
export default async ({ ev, shot }) => {
  const S = (o) => console.log(JSON.stringify(o));
  S(await ev(() => { const r = __rudy, c = r.cat, n = r.npcs, V = r.THREE.Vector3; r.startGame(); r.settings.v.hints = false;
    // drzwi zamknięte: kot nie przejdzie
    c.teleport(new V(8.6, 0, 5), Math.PI / 2); r.camRig.yaw = -Math.PI / 2; r.advance(10, false); r.input.keys.add('KeyW'); r.advance(90, false); const blockedX = +c.pos.x.toFixed(2);
    r.input.keys.clear(); c.meowT = 2; c.meow(1); let t = 0; while (t < 900 && n.door.ang < 1.5) { r.advance(1, false); t++; }
    const opened = +n.door.ang.toFixed(2); r.camRig.dist = 3; r.advance(5); return { blockedX, t, opened, basia: n.basia.state }; }));
  await shot('d_door');
  S(await ev(() => { const r = __rudy, c = r.cat, n = r.npcs; r.input.keys.add('KeyW'); r.advance(120, false); r.input.keys.clear(); r.advance(40, false);
    return { catX: +c.pos.x.toFixed(2), doorFlag: r.flags.door, done: [...r.questDone] }; }));
  // Basia wchodzi do domu i siada
  S(await ev(() => { const r = __rudy, c = r.cat, n = r.npcs, b = n.basia, V = r.THREE.Vector3; c.teleport(new V(14.8, 0, 6.6), Math.PI); r.advance(5, false); b.planT = 0; b.state = 'idle'; let t = 0; const log = [];
    while (t < 2400 && !(b.inside && b.sit > 0.9)) { r.advance(1, false); t++; if (t % 200 === 0) log.push(b.state + '@' + b.pos.x.toFixed(1) + ',' + b.pos.z.toFixed(1)); }
    return { t, inside: b.inside, sit: +b.sit.toFixed(2), log, door: +n.door.ang.toFixed(2) }; }));
  S(await ev(() => { const r = __rudy, c = r.cat, n = r.npcs, V = r.THREE.Vector3; c.teleport(new V(14.3, 0, 4.9), Math.PI); r.advance(20, false); const pr = n.prompt();
    r.input.press('interact'); r.advance(1, false); r.input.release('interact'); r.camRig.yaw = Math.PI / 2 + 2.2; r.camRig.pitch = 0.3; r.camRig.dist = 2.2; r.advance(90);
    return { pr, busy: c.busy, y: +c.pos.y.toFixed(2), lie: +r.rig.lie.toFixed(2), laps: n.stats.laps }; }));
  await shot('d_lap');
  S(await ev(() => { const r = __rudy, c = r.cat; r.input.press('jump'); r.advance(2, false); r.input.release('jump'); r.advance(60, false); return { busy: c.busy, y: +c.pos.y.toFixed(2), grounded: c.grounded, lap: r.npcs.lap, done: [...r.questDone] }; }));
  await ev(() => { const r = __rudy; r.advance(40, false); document.getElementById('btn-cat').click(); r.advance(2); });
  await shot('d_card');
};
