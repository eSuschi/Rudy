// Wersja 0.14: pojedynek po przebudowie (kombinacje, kontry, uniki, pasek sił)
export default async ({ ev, shot }) => {
  const S = (o) => console.log(JSON.stringify(o));
  const fightRun = (style) => `(() => { const r = __rudy, c = r.cat, k = r.cats, R = k.rival, V = r.THREE.Vector3, inp = r.input; r.ruckus.level = 0; k.fight = null; k.clinch = null; R.state = 'roam'; R.t = 5; R.pos.set(R.terr.x, 0, R.terr.z); R.airT = false; c.busy = null;
    c.teleport(new V(R.pos.x + 2.4, 0, R.pos.z), -Math.PI / 2); r.advance(5, false); let t = 0, taken = 0, lastMe = 0, hits = 0, lastHim = 0, clinches = 0, wasC = false; const w0 = k.stats.wins, l0 = k.stats.losses, d0 = k.stats.dodges || 0, c0 = k.stats.counters || 0;
    while (t < 5400 && k.stats.wins === w0 && k.stats.losses === l0) {
      const f = k.fight; if (f) { if (f.me > lastMe) taken += f.me - lastMe; lastMe = f.me; if (f.him > lastHim) hits += f.him - lastHim; lastHim = f.him; } else { lastMe = 0; lastHim = 0; }
      if (k.clinch && !wasC) clinches++; wasC = !!k.clinch;
      const d = R.dist(c.pos);
      if ('${style}' !== 'passive') {
        if (k.clinch) { if (t % 8 === 0) k.mash(); }
        else if ('${style}' === 'good') {
          if (R.state === 'fight' && (R.move === 'swat' || R.move === 'box') && R.mt < 0.17 && R.mt > 0.1 && d < 1.3 && c.grounded) { inp.press('jump'); r.advance(1, false); inp.release('jump'); t++; continue; }
          if ((R.stun > 0.2 || R.state !== 'fight') && d < 0.95 && t % 3 === 0 && c.grounded && R.state !== 'roam') { inp.press('paw'); r.advance(1, false); inp.release('paw'); t++; continue; }
        }
        else if (d < 0.95 && t % 3 === 0 && c.grounded && R.state !== 'roam') { inp.press('paw'); r.advance(1, false); inp.release('paw'); t++; continue; }
        if (('${style}' === 'good' ? R.stun > 0.2 || R.state !== 'fight' : true) && d > 0.9 && d < 4 && c.grounded && R.state !== 'roam') { r.camRig.yaw = Math.atan2(R.pos.x - c.pos.x, R.pos.z - c.pos.z) + Math.PI; inp.keys.add('KeyW'); r.advance(1, false); inp.keys.clear(); t++; continue; }
        if (false) {}
        else if (d > 0.9 && d < 4 && c.grounded && R.state === 'fight') { r.camRig.yaw = Math.atan2(R.pos.x - c.pos.x, R.pos.z - c.pos.z) + Math.PI; inp.keys.add('KeyW'); r.advance(1, false); inp.keys.clear(); t++; continue; }
      }
      r.advance(1, false); t++; }
    return { style: '${style}', sec: +(t / 60).toFixed(1), won: k.stats.wins > w0, lost: k.stats.losses > l0, hits, taken, clinches, dodges: (k.stats.dodges || 0) - d0, counters: (k.stats.counters || 0) - c0 }; })()`;
  await ev(() => { const r = __rudy; r.startGame(); r.settings.v.hints = false; });
  for (const st of ['simple', 'simple', 'simple', 'good', 'good', 'good', 'good', 'passive']) S(await ev(fightRun(st)));
  // kadry z wymiany ciosów
  await ev(() => { const r = __rudy, c = r.cat, k = r.cats, R = k.rival, V = r.THREE.Vector3; r.ruckus.level = 0; k.fight = { me: 1, him: 2, clinched: true }; k.clinch = null; R.state = 'fight'; R.move = 'orbit'; R.mt = 9; R.stun = 0; R.airT = false; R.pos.set(R.terr.x, 0, R.terr.z); c.busy = null; c.teleport(new V(R.pos.x + 0.84, 0, R.pos.z), -Math.PI / 2); R.s.yaw = Math.PI / 2; R.move = 'swat'; R.mt = 9; r.advance(20, false); });
  for (let i = 0; i < 6; i++) {
    await ev(`(() => { const r = __rudy, c = r.cat, R = r.cats.rival; if (${i} === 0) { r.input.press('paw'); r.advance(1, false); r.input.release('paw'); } for (let q = 0; q < (${i} === 0 ? 3 : 4); q++) { r.camRig.yaw = 0.05; r.camRig.pitch = 0.25; r.camRig.dist = 1.5; R.mt = 9; r.advance(1, q === (${i} === 0 ? 2 : 3)); } })()`);
    await shot('fx_' + i, { x: 340, y: 150, width: 600, height: 420 });
  }
};
