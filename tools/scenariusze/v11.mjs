// Wersja 0.11: zamieszanie i hycel
export default async ({ ev, shot }) => {
  const S = (o) => console.log(JSON.stringify(o));
  S(await ev(() => { const r = __rudy, c = r.cat, k = r.ruckus, h = k.h, V = r.THREE.Vector3; r.startGame(); r.settings.v.hints = false; c.teleport(new V(-2, 0, 4), 0); r.advance(10, false);
    k.add(0.5); const half = k.level; k.level = 1; const seen = []; let last = '', t = 0;
    while (t < 2400 && h.state !== 'netted') { if (h.state !== last) { last = h.state; seen.push(last + '@' + (t / 60).toFixed(1)); } r.advance(1, false); t++; }
    r.camRig.yaw = Math.atan2(h.pos.x - c.pos.x, h.pos.z - c.pos.z) + 2.2; r.camRig.pitch = 0.35; r.camRig.dist = 2.6; r.advance(20);
    return { half, seen, state: h.state, busy: c.busy, d: +h.dist(c.pos).toFixed(2), status: k.status() }; }));
  await shot('h_net', { x: 240, y: 110, width: 800, height: 560 });
  S(await ev(() => { const r = __rudy, c = r.cat, k = r.ruckus, h = k.h; let t = 0; while (t < 600 && h.state === 'netted') { r.advance(1, false); t++; } r.advance(5, false);
    return { t, state: h.state, taken: k.stats.taken, level: k.level, busy: c.busy, visible: h.mesh.visible }; }));
  // drugi raz: wyrwanie się i ucieczka na dach
  S(await ev(() => { const r = __rudy, c = r.cat, k = r.ruckus, h = k.h, V = r.THREE.Vector3; c.teleport(new V(-2, 0, 4), 0); r.advance(10, false); k.level = 1; let t = 0;
    while (t < 2400 && h.state !== 'netted') { r.advance(1, false); t++; }
    let m = 0; while (t < 4000 && h.state === 'netted') { if (t % 9 === 0) { k.mash(); m++; } r.advance(1, false); t++; }
    const afterFree = { state: h.state, netEsc: k.stats.netEscapes, busy: c.busy, m };
    r.advance(60, false);
    c.teleport(new V(-13, 0, 19.6), 0); r.advance(20, false); r.camRig.yaw = Math.atan2(h.pos.x - c.pos.x, h.pos.z - c.pos.z) + Math.PI; r.advance(1);
    return afterFree; }));
  S(await ev(() => { const r = __rudy, c = r.cat, k = r.ruckus, h = k.h, V = r.THREE.Vector3; // wysoko: kot na dachu bloku
    c.teleport(new V(0, 6.3, -18), 0); const seen = []; let last = '', t = 0;
    while (t < 5000 && h.state !== 'off') { if (h.state !== last) { last = h.state; seen.push(last + '@' + (t / 60).toFixed(1)); } r.advance(1, false); t++; }
    return { seen, escapes: k.stats.escapes, level: +k.level.toFixed(2), catY: +c.pos.y.toFixed(1), done: [...r.questDone] }; }));
  // pogoń w kadrze
  await ev(() => { const r = __rudy, c = r.cat, k = r.ruckus, h = k.h, V = r.THREE.Vector3; c.teleport(new V(-2, 0, 4), 0); r.advance(5, false); k.level = 1; let t = 0;
    while (t < 2400 && !(h.state === 'chase' && h.dist(c.pos) < 3.2)) { r.advance(1, false); t++; }
    r.camRig.yaw = Math.atan2(h.pos.x - c.pos.x, h.pos.z - c.pos.z) + 2.4; r.camRig.pitch = 0.3; r.camRig.dist = 3.2; r.advance(2); });
  await shot('h_chase', { x: 240, y: 110, width: 800, height: 560 });
};
