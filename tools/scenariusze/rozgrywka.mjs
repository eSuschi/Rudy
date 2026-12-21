export default async ({ ev, shot }) => {
  const a = await ev(() => {
    const r = __rudy, c = r.cat, inp = r.input, V = r.THREE.Vector3, out = {};
    r.startGame(); r.settings.v.hints = false;
    const face = (yaw) => { c.yaw = yaw; r.camRig.yaw = yaw + Math.PI; };
    // łuk na parapet bloku (parapet x=-5, top 1.1, z -16..-15.55)
    c.teleport(new V(-5, 0, -13.6), Math.PI); face(Math.PI); r.camRig.dist = 3.4; r.camRig.pitch = 0.3; r.camRig.yaw += 0.5; r.advance(20, false);
    inp.press('jump'); r.advance(24);
    return { mode: c.mode, charge: +c.charge.toFixed(2) };
  });
  console.log('charge', JSON.stringify(a));
  await shot('g_arc');
  const b = await ev(() => {
    const r = __rudy, c = r.cat, inp = r.input; inp.release('jump'); let n = 0;
    do { r.advance(1, false); n++; } while (!(c.grounded && c.mode === 'ground') && n < 300);
    r.advance(30);
    return { pos: c.pos.toArray().map(v => +v.toFixed(2)), mantles: c.stats.mantles };
  });
  console.log('on ledge?', JSON.stringify(b));
  await shot('g_ledge');
  // polowanie
  const h = await ev(() => {
    const r = __rudy, c = r.cat, inp = r.input, V = r.THREE.Vector3;
    const bird = r.prey.list.find(p => p.kind === 'sparrow' && p.targetable);
    // podejdź od tyłu ptaka na 7 m
    const back = new V(-Math.sin(bird.yaw), 0, -Math.cos(bird.yaw));
    const start = bird.pos.clone().addScaledVector(back, 7); start.y = 0;
    const yaw = Math.atan2(bird.pos.x - start.x, bird.pos.z - start.z);
    c.teleport(start, yaw); r.camRig.yaw = yaw + Math.PI; r.camRig.dist = 2.6; r.camRig.pitch = 0.3; r.advance(10, false);
    inp.press('lock'); r.advance(1, false); inp.release('lock');
    inp.press('stalk'); r.advance(1, false); inp.release('stalk');
    inp.keys.add('KeyW');
    const log = []; let n = 0;
    while (n < 900 && r.focus.locked && !r.focus.inRange) {
      // idź w stronę ptaka
      const t = r.focus.locked; r.camRig.yaw = Math.atan2(t.pos.x - c.pos.x, t.pos.z - c.pos.z) + Math.PI;
      r.advance(1, false); n++; if (n % 60 === 0) log.push([+t.pos.distanceTo(c.pos).toFixed(1), +t.awareness.toFixed(2), t.state]);
    }
    r.advance(1);
    return { locked: !!r.focus.locked, inRange: r.focus.inRange, n, log, aw: r.focus.locked && +r.focus.locked.awareness.toFixed(2), stalk: c.stalk };
  });
  console.log('hunt', JSON.stringify(h));
  await shot('g_lock');
  const p = await ev(() => {
    const r = __rudy, c = r.cat, inp = r.input; inp.keys.clear();
    inp.press('paw'); r.advance(1, false); inp.release('paw');
    const pounced = c.pouncing; r.advance(8);
    return { pounced, caught: r.prey.caught };
  });
  await shot('g_pounce');
  const p2 = await ev(() => { const r = __rudy; r.advance(40); return { caught: r.prey.caught, toast: document.getElementById('toast').textContent, grounded: r.cat.grounded }; });
  console.log('pounce', JSON.stringify(p), JSON.stringify(p2));
  // domek
  const hs = await ev(() => {
    const r = __rudy, c = r.cat, inp = r.input, V = r.THREE.Vector3;
    c.teleport(new V(8, 0, 5), Math.PI / 2); r.camRig.yaw = Math.PI / 2 + Math.PI; r.camRig.dist = 5; r.camRig.pitch = 0.45; r.advance(10, false);
    inp.keys.add('KeyW'); r.advance(110, false); inp.keys.clear(); r.advance(40);
    return { pos: c.pos.toArray().map(v => +v.toFixed(2)), camDist: +r.camRig.curDist.toFixed(2), want: r.camRig.dist };
  });
  console.log('house', JSON.stringify(hs));
  await shot('g_house');
  // łapa na stole
  const pw = await ev(() => {
    const r = __rudy, c = r.cat, inp = r.input, V = r.THREE.Vector3;
    c.teleport(new V(-7.45, 0.74, 3.1), -Math.PI / 2 + Math.PI); r.advance(15, false);
    const cup = r.level.dynamic.map(d => d.body).filter(b => { const t = b.translation(); return Math.hypot(t.x + 7, t.z - 3) < 0.6 && t.y > 0.6; });
    const before = cup.map(b => b.translation().y);
    c.yaw = Math.PI / 2; r.camRig.yaw = c.yaw + Math.PI + 0.8; r.camRig.dist = 1.8; r.camRig.pitch = 0.35;
    for (let i = 0; i < 4; i++) { inp.press('paw'); r.advance(1, false); inp.release('paw'); r.advance(i === 0 ? 6 : 25, i === 0); if (i === 0) window.__mid = 1; }
    r.advance(60);
    return { onTable: +c.pos.y.toFixed(2), cups: cup.length, fell: cup.filter(b => b.translation().y < 0.3).length, paws: c.stats.paws };
  });
  console.log('paw', JSON.stringify(pw));
  await shot('g_paw');
};
