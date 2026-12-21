// Wersja 0.10: nowe pozy kota, walka ze Smoluchem (grożenie, krążenie, boks, kotłowanina), zabawa z Łatką
export default async ({ ev, shot }) => {
  const S = (o) => console.log(JSON.stringify(o));
  const clip = { x: 340, y: 160, width: 600, height: 450 };
  await ev(() => { const r = __rudy, V = r.THREE.Vector3; r.startGame(); r.settings.v.hints = false; r.cat.teleport(new V(-6, 0, 6), 0.6); r.camRig.yaw = 2.2; r.camRig.pitch = 0.22; r.camRig.dist = 1.25; r.advance(30); });
  const pose = async (name, js) => { await ev(js); await shot('p_' + name, clip); };
  const idle = (a, u) => `(() => { const r = __rudy, g = r.rig; r.advance(200, false); const q = g.idlePlan.acts.find(x => x.a === '${a}') || g.idlePlan.acts[1]; q.a = '${a}'; g.idleT = q.s + q.d * ${u} - 1; r.camRig.yaw = r.cat.yaw + (('${a}' === 'ear') ? -1.6 : 1.6); r.advance(60); })()`;
  await pose('yawn', idle('yawn', 0.5));
  await pose('ear', idle('ear', 0.9));
  await pose('stretch1', `(() => { const r = __rudy, g = r.rig; g.idleT = g.idlePlan.wake + 0.9; r.advance(50); })()`);
  await pose('stretch2', `(() => { const r = __rudy; r.advance(75); })()`);
  await pose('sun', `(() => { const r = __rudy; r.advance(170); })()`);
  await ev(() => { const r = __rudy; r.input.keys.add('KeyW'); r.advance(8, false); r.input.keys.clear(); r.advance(40, false); r.rig.noRestX = 1; });
  const flag = (f) => `(() => { const r = __rudy, g = r.rig; r.__f = '${f}'; for (const k of ['puffT','lashT','archT','boxT','bowT','tailUpT','cowerT','buntT']) g[k] = false; r.camRig.yaw = r.cat.yaw + 1.6; for (let i = 0; i < 50; i++) { r.camRig.yaw = r.cat.yaw + 1.6; for (const k of r.__f.split(',')) g[k] = true; g.idleT = 0; r.advance(1, i === 49); } })()`;
  await pose('puff', flag('puffT,lashT,archT'));
  await pose('box', flag('boxT,puffT'));
  await pose('bow', flag('bowT,tailUpT'));
  await pose('cower', flag('cowerT'));
  await pose('bunt', flag('buntT,tailUpT'));
  // --- walka: gracz bije ---
  S(await ev(() => { const r = __rudy, c = r.cat, k = r.cats, R = k.rival, V = r.THREE.Vector3; c.teleport(new V(R.pos.x + 2.5, 0, R.pos.z), -Math.PI / 2); const seen = new Set(); let t = 0, mash = 0, clinchT = 0;
    while (t < 3600 && R.state !== 'flee' && R.state !== 'chase') { // odwracaj się do rywala, pacaj gdy blisko, w kotłowaninie klep
      c.yaw = Math.atan2(R.pos.x - c.pos.x, R.pos.z - c.pos.z); seen.add(R.state + (R.state === 'fight' ? ':' + R.move : ''));
      if (k.clinch) { clinchT++; if (t % 6 === 0) { k.mash(); mash++; } } else if (R.dist(c.pos) < 0.68 && t % 14 === 0 && !c.busy) c.paw();
      r.advance(1, false); t++; }
    return { t, end: R.state, seen: [...seen], wins: k.stats.wins, losses: k.stats.losses, clinchT, mash, clinchWins: k.stats.clinchWins || 0, busy: c.busy }; }));
  // --- kadry: krążenie i kotłowanina ---
  await ev(() => { const r = __rudy, c = r.cat, k = r.cats, R = k.rival, V = r.THREE.Vector3; R.state = 'roam'; R.t = 5; R.pos.set(R.terr.x, 0, R.terr.z); k.fight = null; c.teleport(new V(R.pos.x + 2.2, 0, R.pos.z + 0.3), -Math.PI / 2); r.camRig.yaw = 0.2; r.camRig.pitch = 0.85; r.camRig.dist = 2.4;
    let t = 0; while (t < 600 && !(R.state === 'circle' && R.t < 2.6)) { r.advance(1, false); t++; } r.advance(1); });
  await shot('f_circle', { x: 240, y: 110, width: 800, height: 560 });
  S(await ev(() => { const r = __rudy, c = r.cat, k = r.cats, R = k.rival; let t = 0; k.fight = { me: 1, him: 1 }; R.state = 'fight'; R.move = 'close'; while (t < 900 && !k.clinch) { r.advance(1, false); t++; } r.advance(28); return { t, clinch: !!k.clinch, status: k.status(), busy: c.busy }; }));
  await shot('f_clinch', { x: 340, y: 160, width: 600, height: 450 });
  // bez klepania: przegrana kotłowanina
  S(await ev(() => { const r = __rudy, c = r.cat, k = r.cats; let t = 0; while (t < 400 && k.clinch) { r.advance(1, false); t++; } r.advance(90, false); return { t, fight: k.fight, busy: c.busy, y: +c.pos.y.toFixed(2), mode: c.mode }; }));
  // boks
  await ev(() => { const r = __rudy, c = r.cat, k = r.cats, R = k.rival, V = r.THREE.Vector3; k.fight = { me: 0, him: 0, clinched: true }; R.state = 'fight'; R.airT = false; R.pos.set(R.terr.x, 0, R.terr.z); c.teleport(new V(R.pos.x + 0.6, 0, R.pos.z), -Math.PI / 2); R.s.yaw = Math.PI / 2; R.move = 'box'; R.mt = 1.25; R.n = 2; r.camRig.yaw = 1.5; r.camRig.pitch = 0.6; r.camRig.dist = 1.7; r.advance(26); });
  await shot('f_box', { x: 340, y: 160, width: 600, height: 450 });
  // --- Łatka ---
  S(await ev(() => { const r = __rudy, c = r.cat, k = r.cats, B = k.buddy, V = r.THREE.Vector3; k.fight = null; k.rival.state = 'roam'; c.teleport(new V(B.pos.x + 1.5, 0, B.pos.z), -Math.PI / 2); const seen = []; let t = 0, last = '';
    while (t < 2400 && (k.stats.plays || 0) < 1) { if (B.state !== last) { last = B.state; seen.push(last + '@' + (t / 60).toFixed(1)); }
      r.input.keys.clear(); if (B.state === 'wait' || B.state === 'dart') { r.camRig.yaw = Math.atan2(B.pos.x - c.pos.x, B.pos.z - c.pos.z) + Math.PI; r.input.keys.add('KeyW'); }
      r.advance(1, false); t++; }
    r.input.keys.clear(); return { t, seen, plays: k.stats.plays || 0 }; }));
  await ev(() => { const r = __rudy, c = r.cat, B = r.cats.buddy; B.state = 'bunt'; B.t = 3; B.airT = false; B.pos.set(c.pos.x + 0.42, 0, c.pos.z); r.camRig.yaw = -0.6; r.camRig.pitch = 0.6; r.camRig.dist = 1.6; r.advance(50); });
  await shot('b_bunt', clip);
  await ev(() => { const r = __rudy, B = r.cats.buddy; B.state = 'roll'; B.t = 5; r.advance(60); });
  await shot('b_roll', clip);
  await ev(() => { const r = __rudy, c = r.cat, B = r.cats.buddy; B.state = 'bow'; B.t = 5; B.pos.set(c.pos.x + 0.9, 0, c.pos.z); r.advance(45); });
  await shot('b_bow', clip);
};
