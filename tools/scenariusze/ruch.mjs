export default async ({ ev, shot }) => {
  const res = await ev(() => {
    const r = __rudy, c = r.cat, inp = r.input, V = r.THREE.Vector3, out = {};
    r.startGame(); r.settings.v.hints = false;
    const settle = () => r.advance(20, false);
    const face = (yaw) => { c.yaw = yaw; r.camRig.yaw = yaw + Math.PI; };
    c.teleport(new V(20, 0, 25), Math.PI); face(Math.PI); settle();
    inp.keys.add('KeyW'); inp.press('sprint'); r.advance(50, false);
    out.sprintSpeed = c.speedH; out.y = c.pos.y;
    inp.press('jump'); const x1 = c.pos.clone(); let n = 0, apex = 0; const sp = [];
    do { r.advance(1, false); n++; apex = Math.max(apex, c.pos.y); if (n % 8 === 0) sp.push(+c.speedH.toFixed(2)); } while (!c.grounded && n < 200);
    out.sprintJump = { dist: +c.pos.distanceTo(x1).toFixed(2), n, apex: +apex.toFixed(2), sp };
    inp.release('jump'); inp.release('sprint'); inp.keys.clear(); r.advance(30, false);
    // leap landing precision
    c.teleport(new V(20, 0, 20), Math.PI); face(Math.PI); settle();
    inp.press('jump'); r.advance(45, false);
    const pts = []; const hit = c.leapArc(pts); inp.release('jump'); n = 0;
    do { r.advance(1, false); n++; } while (!c.grounded && n < 300);
    r.advance(30, false);
    out.leapStop = { err: +hit.point.distanceTo(c.pos).toFixed(3) };
    // stairs
    c.teleport(new V(-15.5, 0, -5), Math.PI / 2); face(Math.PI / 2); settle();
    inp.keys.add('KeyW'); let maxY = 0; const log = [];
    for (let i = 0; i < 900; i++) {
      if (c.grounded && !inp.held.has('jump') && c.speedH < 0.5 && i > 20) inp.press('jump');
      else if (c.grounded && inp.held.has('jump')) inp.release('jump');
      r.advance(1, false); maxY = Math.max(maxY, c.pos.y);
      if (i % 60 === 0) log.push([+c.pos.x.toFixed(2), +c.pos.y.toFixed(2), c.mode]);
      if (c.pos.x > -5.5) break;
    }
    inp.release('jump'); inp.keys.clear();
    out.stairs = { maxY: +maxY.toFixed(2), x: +c.pos.x.toFixed(2), mantles: c.stats.mantles, log };
    return out;
  });
  console.log(JSON.stringify(res));
};
