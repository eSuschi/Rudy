const clip = { x: 340, y: 210, width: 600, height: 300 };
export default async ({ ev, shot }) => {
  await ev(() => { const r = __rudy, c = r.cat, V = r.THREE.Vector3; r.startGame(); r.settings.v.hints = false; c.teleport(new V(-27, 0, 26), Math.PI / 2); r.camRig.dist = 1.5; r.camRig.pitch = 0.1; r.camRig.yaw = 0; r.advance(20, false); r.input.keys.add('KeyD'); r.input.press('sprint'); r.advance(50, false); });
  for (let i = 0; i < 6; i++) { await ev(() => __rudy.advance(2)); await shot('g' + i, clip); }
  await ev(() => { const r = __rudy; r.input.release('sprint'); r.advance(40, false); });
  for (let i = 6; i < 9; i++) { await ev(() => __rudy.advance(4)); await shot('g' + i, clip); }
  // jedzenie z miski
  await ev(() => { const r = __rudy, c = r.cat, n = r.npcs, V = r.THREE.Vector3; r.input.keys.clear(); n.bowlFull = true; n.bowlFood.visible = true; c.teleport(new V(n.bowlPos.x - 0.33, 0, n.bowlPos.z), Math.PI / 2); n.basia.pos.set(6, 0, 9); r.advance(15, false); n.eatBowl(); r.camRig.yaw = Math.PI; r.camRig.dist = 1.3; r.camRig.pitch = 0.15; r.advance(60); });
  await shot('g9', clip);
  // obrona przed psem
  console.log(JSON.stringify(await ev(() => { const r = __rudy, c = r.cat, n = r.npcs, g = n.dog, V = r.THREE.Vector3; c.busy = null; c.teleport(new V(14.5, 0, -9.7), Math.PI / 2); r.advance(5, false); c.meow(1); let t = 0; while (t < 300 && g.state !== 'standoff') { r.advance(1, false); t++; c.yaw = Math.atan2(g.pos.x - c.pos.x, g.pos.z - c.pos.z); }
    r.camRig.yaw = 0; r.camRig.dist = 2.2; r.camRig.pitch = 0.15; r.advance(40); const st = g.state, arch = +r.rig.arch.toFixed(2), d = +g.dist(c.pos).toFixed(2);
    return { t, st, arch, d }; })));
  await shot('g10', { x: 240, y: 160, width: 800, height: 400 });
  console.log(JSON.stringify(await ev(() => { const r = __rudy, c = r.cat, n = r.npcs, g = n.dog, V = r.THREE.Vector3; const out = [];
    for (let k = 0; k < 2; k++) { c.teleport(new V(g.pos.x - 0.7, 0, g.pos.z), Math.PI / 2); r.advance(3, false); c.yaw = Math.atan2(g.pos.x - c.pos.x, g.pos.z - c.pos.z); c.pawT = 1; c.paw(); r.advance(4, false); out.push(g.state); if (k === 0) { r.advance(150, false); out.push(g.state); } }
    r.advance(300, false); out.push(g.state, 'sulk', +g.sulk.toFixed(0)); return out; })));
};
