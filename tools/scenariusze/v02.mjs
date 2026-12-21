// Wersja 0.2: celowany skok, wspinaczka, łapanie w locie
export default async ({ ev, shot }) => {
  const res = await ev(() => {
    const r = __rudy, c = r.cat, inp = r.input, V = r.THREE.Vector3, out = {};
    r.startGame(); r.settings.v.hints = false;
    const settle = (n = 20) => r.advance(n, false);
    const leapTo = (target, hold = 30) => { // patrz kamerą na punkt: ustawiamy kamerę tak, by promień trafił w cel
      inp.press('jump'); r.advance(3, false);
      // wymuś punkt celowania bez kamery: podmieniamy wynik
      const orig = c.update.bind(c);
      c.update = (dt, s, yaw) => { if (c.mode === 'charge') s.aim = target; orig(dt, s, yaw); };
      r.advance(hold, false);
      const pts = []; const hit = c.leapArc(pts);
      inp.release('jump'); let n = 0, apex = -9;
      do { r.advance(1, false); n++; apex = Math.max(apex, c.pos.y); } while (!(c.grounded || c.mode === 'climb') && n < 300);
      r.advance(25, false); c.update = orig;
      return { land: c.pos.toArray().map(v => +v.toFixed(2)), err: +Math.hypot(c.pos.x - target.x, c.pos.z - target.z).toFixed(2), pred: hit && hit.kind, predErr: hit ? +hit.point.distanceTo(c.pos).toFixed(2) : null, mode: c.mode, apex: +apex.toFixed(2) };
    };
    // 1. skoki na różne odległości po płaskim
    out.flat = [];
    for (const d of [1, 2, 3.5, 5, 6]) { c.teleport(new V(22, 0, 20), Math.PI); settle(); out.flat.push([d, leapTo(new V(22, 0, 20 - d)).err]); }
    // 2. na parapet bloku (x=-5, top 1.1, z -16..-15.55)
    c.teleport(new V(-5, 0, -13.2), Math.PI); settle(); out.ledge = leapTo(new V(-5, 1.1, -15.78));
    // 3. z parapetu na wyższy (x=-3.4, top 2.4)
    out.ledge2 = leapTo(new V(-3.4, 2.4, -15.78));
    // 4. na stół kawiarniany (top 0.73)
    c.teleport(new V(-7, 0, 5.5), Math.PI); settle(); out.table = leapTo(new V(-7, 0.73, 3));
    // 5. w pień drzewa -> wspinaczka
    c.teleport(new V(5, 0, 15.2), Math.PI); settle(); out.trunk = leapTo(new V(5, 1.0, 13.22));
    if (c.mode === 'climb') {
      inp.touchMove.y = 1; let n = 0; const y0 = c.pos.y; const log = [];
      while (n < 400 && c.mode === 'climb') { r.advance(1, false); n++; if (n % 40 === 0) log.push(+c.pos.y.toFixed(2)); }
      out.climbUp = { from: +y0.toFixed(2), y: +c.pos.y.toFixed(2), mode: c.mode, n, log };
      r.advance(40, false); inp.touchMove.y = 0; r.advance(20, false);
      out.afterClimb = { pos: c.pos.toArray().map(v => +v.toFixed(2)), mode: c.mode, mantles: c.stats.mantles };
    }
    return out;
  });
  console.log(JSON.stringify(res, null, 0));
  // wspinaczka: obrazek
  await ev(() => { const r = __rudy, c = r.cat, V = r.THREE.Vector3, inp = r.input;
    c.teleport(new V(-13, 0, 23.2), Math.PI); r.camRig.yaw = 0; r.advance(20, false);
    inp.touchMove.y = 1; r.advance(8, false); inp.press('jump'); r.advance(30, false); inp.release('jump');
    r.advance(50, false); r.camRig.yaw = 0.9; r.camRig.pitch = 0.1; r.camRig.dist = 1.5; r.advance(10); window.__c1 = { mode: c.mode, y: c.pos.y }; });
  console.log('big tree', JSON.stringify(await ev(() => window.__c1)));
  await shot('climb', { x: 290, y: 60, width: 700, height: 600 });
  // odbicie od pnia
  const off = await ev(() => { const r = __rudy, c = r.cat, inp = r.input; inp.touchMove.y = 0; r.advance(5, false); const y = c.pos.y; inp.press('jump'); r.advance(2, false); inp.release('jump'); const m1 = c.mode; let n = 0; while (!c.grounded && n < 200) { r.advance(1, false); n++; } return { m1, y: +y.toFixed(2), land: c.pos.toArray().map(v => +v.toFixed(2)) }; });
  console.log('jump off', JSON.stringify(off));
  // płot: wejście i stanie na szczycie
  const fence = await ev(() => { const r = __rudy, c = r.cat, V = r.THREE.Vector3, inp = r.input;
    c.teleport(new V(-18.6, 0, -8), -Math.PI / 2); r.camRig.yaw = Math.PI / 2; r.advance(20, false);
    inp.touchMove.y = 1; r.advance(6, false); inp.press('jump'); r.advance(20, false); inp.release('jump'); const m1 = c.mode;
    let n = 0; while (n < 300 && (c.mode === 'climb' || c.mode === 'mantle' || !c.grounded)) { r.advance(1, false); n++; }
    inp.touchMove.y = 0; r.advance(30, false);
    return { m1, pos: c.pos.toArray().map(v => +v.toFixed(2)), mode: c.mode }; });
  console.log('fence', JSON.stringify(fence));
  // motyl: namierz i skocz
  const bf = await ev(() => { const r = __rudy, c = r.cat, V = r.THREE.Vector3, inp = r.input;
    const b = r.prey.list.find(p => p.kind === 'butterfly'); let got = 0, tries = 0;
    for (let k = 0; k < 6 && !got; k++) {
      const p = new V(b.pos.x + 2.2, 0, b.pos.z); c.teleport(p, -Math.PI / 2); r.advance(15, false);
      r.focus.locked = b; r.advance(1, false);
      if (!c.canPounce(b.pos)) continue; tries++;
      const before = r.prey.caught; inp.press('paw'); r.advance(1, false); inp.release('paw'); r.advance(50, false);
      if (r.prey.caught > before) got = 1;
    }
    return { got, tries, caught: r.prey.caught }; });
  console.log('butterfly', JSON.stringify(bf));
  // ptak w locie: spłosz i sprawdź, że jest "catchable"
  const fl = await ev(() => { const r = __rudy, c = r.cat, V = r.THREE.Vector3;
    const b = r.prey.list.find(p => p.kind === 'pigeon' && p.targetable); c.teleport(new V(b.pos.x + 1.2, 0, b.pos.z), -Math.PI / 2); r.advance(10, false);
    c.meow(1); let n = 0, seen = 0; while (n < 120) { r.advance(1, false); n++; if (b.catchable) seen++; }
    return { state: b.state, catchableTicks: seen }; });
  console.log('flying', JSON.stringify(fl));
  // siad
  await ev(() => { const r = __rudy, c = r.cat, V = r.THREE.Vector3; c.teleport(new V(0, 0, 6), Math.PI); r.focus.locked = null; r.camRig.yaw = Math.PI / 2 + 0.4; r.camRig.pitch = 0.15; r.camRig.dist = 1.3; r.advance(420, false); r.advance(2); });
  await shot('sit', { x: 290, y: 110, width: 700, height: 500 });
  console.log('sit', await ev(() => +__rudy.rig.sit.toFixed(2)));
};
