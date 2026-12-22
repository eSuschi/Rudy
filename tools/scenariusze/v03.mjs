// Wersja 0.3: przyciąganie celownika, chwyt i potrząsanie, jedzenie, zachowania w bezruchu
const clip = { x: 290, y: 110, width: 700, height: 500 };
export default async ({ ev, shot }) => {
  const r1 = await ev(() => {
    const r = __rudy, c = r.cat, inp = r.input, V = r.THREE.Vector3; r.startGame(); r.settings.v.hints = false;
    const results = [];
    // 6 prób: stań 3–5 m od ptaka, celuj kamerą OBOK ptaka (0,5 m w bok), skocz
    for (let k = 0; k < 6; k++) {
      const b = r.prey.list.find(p => (p.kind === 'sparrow' || p.kind === 'pigeon') && p.targetable && p.state !== 'alert'); if (!b) { results.push('brak'); continue; }
      b.awareness = 0; const d = 3 + k * 0.4, back = new V(-Math.sin(b.yaw), 0, -Math.cos(b.yaw));
      const start = b.pos.clone().addScaledVector(back, d); start.y = 0;
      const yaw = Math.atan2(b.pos.x - start.x, b.pos.z - start.z);
      c.teleport(start, yaw); r.hunt.held && r.hunt.drop(); c.busy = null; r.advance(8, false); b.awareness = 0;
      // kamera: patrz na punkt 0,5 m obok ptaka
      const side = new V(Math.cos(yaw), 0, -Math.sin(yaw)); const tgt = b.pos.clone().addScaledVector(side, (k % 2 ? 0.5 : -0.5));
      const pv = new V(c.pos.x, c.pos.y + 0.3, c.pos.z); const dir = tgt.clone().sub(pv); const hd = Math.hypot(dir.x, dir.z);
      r.camRig.yaw = Math.atan2(-dir.x, -dir.z); r.camRig.pitch = Math.atan2(0.3 - 0.0, hd) ; r.camRig.dist = 2.3;
      const before = r.prey.caught;
      inp.press('jump'); r.advance(22, false); const snapped = !!c.pounceTarget || true; const aimErr = +c.aim.distanceTo(b.pos).toFixed(2);
      inp.release('jump'); let n = 0; do { r.advance(1, false); n++; } while (!c.grounded && n < 200);
      r.advance(5, false);
      results.push({ d: +d.toFixed(1), aimErr, caught: r.prey.caught > before, busy: c.busy, held: r.hunt.held && r.hunt.held.state });
      r.advance(100, false);
    }
    return results;
  });
  console.log(JSON.stringify(r1));
  // sekwencja chwytu: zrzuty
  const seq = await ev(() => {
    const r = __rudy, c = r.cat, inp = r.input, V = r.THREE.Vector3;
    r.hunt.held && r.hunt.drop(); c.busy = null; r.advance(30, false);
    const b = r.prey.list.find(p => p.kind === 'pigeon' && p.targetable) || r.prey.list.find(p => p.kind === 'sparrow' && p.targetable);
    b.awareness = 0; const start = b.pos.clone(); start.x += 2.5; start.y = 0; c.teleport(start, -Math.PI / 2); r.advance(6, false); b.awareness = 0;
    r.focus.locked = b; r.advance(1, false); inp.press('paw'); r.advance(1, false); inp.release('paw');
    let n = 0; while (!c.busy && n < 120) { r.advance(1, false); n++; }
    r.camRig.yaw = c.yaw - Math.PI / 2; r.camRig.pitch = 0.2; r.camRig.dist = 1.25; r.advance(8);
    return { busy: c.busy, u: +c.busyU.toFixed(2), held: r.hunt.held && r.hunt.held.state, n };
  });
  console.log('kill', JSON.stringify(seq));
  await shot('k_pin', clip);
  await ev(() => __rudy.advance(32)); await shot('k_shake', clip);
  console.log('after', JSON.stringify(await ev(() => { const r = __rudy; r.advance(50); return { busy: r.cat.busy, held: r.hunt.held && r.hunt.held.state, prompt: r.hunt.prompt() }; })));
  await ev(() => { const r = __rudy; r.input.keys.add('KeyD'); r.advance(40); }); await shot('k_carry', clip);
  await ev(() => { const r = __rudy; r.input.keys.clear(); r.advance(20, false); r.input.press('interact'); r.advance(1, false); r.input.release('interact'); r.advance(70); });
  await shot('k_eat', clip);
  console.log('eat', JSON.stringify(await ev(() => { const r = __rudy; const b = r.cat.busy; r.advance(260, false); return { during: b, eaten: r.hunt.eaten, items: r.hunt.items.length }; })));
  // bezruch: mycie, bochenek, sen
  const idle = async (sec, name) => { await ev((s) => { const r = __rudy; r.rig.idlePlan && 0; r.advance(Math.round(s * 60), false); r.advance(1); return 0; }, sec); await shot(name, clip); };
  await ev(() => { const r = __rudy, c = r.cat, V = r.THREE.Vector3; c.teleport(new V(0, 0, 6), Math.PI); r.focus.locked = null; r.camRig.yaw = Math.PI / 2 + 0.5; r.camRig.pitch = 0.18; r.camRig.dist = 1.25; r.advance(30, false); r.rig.idlePlan = { acts: [{ a: 'pawL', s: 5, d: 4.4 }, { a: 'flank', s: 10, d: 4.6 }], lie: 22, sleep: 30, wake: 70 }; r.rig.idleT = 0.01; });
  await idle(6.0, 'i_lick'); await idle(2.6, 'i_wipe'); await idle(6.5, 'i_flank'); await idle(10, 'i_loaf'); await idle(12, 'i_sleep');
  console.log('idle', JSON.stringify(await ev(() => ({ t: +__rudy.rig.idleT.toFixed(1), lie: +__rudy.rig.lie.toFixed(2), sleep: +__rudy.rig.sleep.toFixed(2) }))));
  // wstaje od razu po ruchu
  console.log('wake', JSON.stringify(await ev(() => { const r = __rudy; r.input.keys.add('KeyW'); r.advance(30, false); r.input.keys.clear(); return { speed: +r.cat.speedH.toFixed(1), lie: +r.rig.lie.toFixed(2) }; })));
};
