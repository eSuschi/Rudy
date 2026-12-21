export default async ({ ev, shot }) => {
  const a = await ev(() => { const r = __rudy, c = r.cat, inp = r.input, V = r.THREE.Vector3; r.startGame(); r.settings.v.hints = false;
    c.teleport(new V(22, 0, 20), Math.PI); r.camRig.yaw = 0; r.advance(20, false); inp.press('jump'); const out = [];
    for (const p of [0.6, 0.4, 0.27, 0.18, 0.12, 0.08, 0.04]) { r.camRig.pitch = p; r.advance(12, false); out.push([p, +Math.hypot(c.aim.x - c.pos.x, c.aim.z - c.pos.z).toFixed(2)]); }
    inp.release('jump'); r.advance(60, false);
    // przy bloku: patrz na parapet
    c.teleport(new V(-5, 0, -12.8), Math.PI); r.camRig.yaw = 0; r.camRig.pitch = 0.02; r.camRig.dist = 2.6; r.advance(20, false); inp.press('jump'); r.advance(20);
    return { out, aim: c.aim.toArray().map(v => +v.toFixed(2)) }; });
  console.log(JSON.stringify(a));
  await shot('aim');
  console.log(JSON.stringify(await ev(() => { const r = __rudy, c = r.cat; r.input.release('jump'); let n = 0; do { r.advance(1, false); n++; } while (!c.grounded && n < 300); r.advance(20, false); return c.pos.toArray().map(v => +v.toFixed(2)); })));
};
