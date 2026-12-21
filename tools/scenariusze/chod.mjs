const clip = { x: 340, y: 210, width: 600, height: 300 };
export default async ({ ev, shot }) => {
  await ev(() => { const r = __rudy, c = r.cat, V = r.THREE.Vector3; r.startGame(); r.settings.v.hints = false; c.teleport(new V(-27, 0, 26), Math.PI / 2); r.camRig.dist = 1.4; r.camRig.pitch = 0.1; r.camRig.yaw = 0; r.advance(20, false); r.input.keys.add('KeyD'); r.advance(60, false); });
  const ph = [];
  for (let i = 0; i < 6; i++) { ph.push(await ev(() => { const r = __rudy; r.advance(3); return [+r.rig.phase.toFixed(2), +r.cat.speedH.toFixed(1), r.rig.legs.map(l => l.swing ? 'up' : 'dn').join(',')]; })); await shot('w' + i, clip); }
  console.log(JSON.stringify(ph));
  // widok z góry: ślady stóp
  await ev(() => { const r = __rudy; r.camRig.pitch = 1.3; r.camRig.dist = 1.6; r.advance(4); }); await shot('w6', clip);
  await ev(() => { const r = __rudy; r.advance(4); }); await shot('w7', clip);
  await ev(() => { const r = __rudy; r.camRig.pitch = 0.1; r.camRig.dist = 1.5; r.input.press('sprint'); r.advance(41); }); await shot('w8', clip);
};
