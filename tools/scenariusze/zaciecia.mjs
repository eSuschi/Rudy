export default async ({ ev }) => {
  const out = await ev(() => {
    const r = __rudy, c = r.cat, inp = r.input, V = r.THREE.Vector3; r.startGame(); const res = {};
    let stalls = 0, air = 0, ticks = 0, drift = 0;
    for (const [x, z, yaw, sprint] of [[22, 25, Math.PI, 0], [25, 25, Math.PI, 1], [-25, 25, Math.PI / 2, 1], [-20, 24, 1.87, 0]]) {
      c.teleport(new V(x, 0.05, z), yaw); r.camRig.yaw = yaw + Math.PI; inp.touchMove.y = 0; r.advance(30, false);
      inp.touchMove.y = 1; if (sprint) inp.press('sprint'); r.advance(30, false);
      const top = sprint ? 7.5 : 3.2;
      for (let i = 0; i < 330; i++) { r.advance(1, false); ticks++; if (c.speedH < top - 0.2) stalls++; if (!c.grounded) air++; }
      if (yaw === Math.PI) drift = Math.max(drift, Math.abs(c.pos.x - x));
      inp.touchMove.y = 0; inp.release('sprint');
    }
    res.flat = { stalls, air, ticks, drift };
    // rampa w górę i w dół (x=-15, z 7 -> 10.7, platforma 1.5)
    c.teleport(new V(-15, 0, 5.5), 0); r.camRig.yaw = Math.PI; r.advance(20, false);
    inp.touchMove.y = 1; let maxY = 0, airUp = 0; for (let i = 0; i < 150; i++) { r.advance(1, false); maxY = Math.max(maxY, c.pos.y); if (!c.grounded) airUp++; if (c.pos.z > 11.5) break; }
    res.rampUp = { y: +c.pos.y.toFixed(2), z: +c.pos.z.toFixed(2), airUp };
    inp.touchMove.y = -1; let airDown = 0; for (let i = 0; i < 150; i++) { r.advance(1, false); if (!c.grounded) airDown++; if (c.pos.z < 6.5) break; }
    res.rampDown = { y: +c.pos.y.toFixed(2), z: +c.pos.z.toFixed(2), airDown };
    inp.touchMove.y = 0;
    // stroma zjeżdżalnia: nie da się wejść
    c.teleport(new V(-15, 0, 15.5), Math.PI); r.camRig.yaw = 0; r.advance(20, false);
    inp.touchMove.y = 1; r.advance(120, false); inp.touchMove.y = 0;
    res.steep = { y: +c.pos.y.toFixed(2), z: +c.pos.z.toFixed(2) };
    return res;
  });
  console.log(JSON.stringify(out));
};
