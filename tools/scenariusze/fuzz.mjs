// Test na ślepo: losowe granie przez kilka minut gry w różnych miejscach, z kontrolą niezmienników.
export default async ({ ev }) => {
  for (const seed of [4, 5, 6]) {
    const res = await ev(`(() => { const r = __rudy, c = r.cat, V = r.THREE.Vector3, inp = r.input; let sd = ${seed} * 9301 + 49297; const R0 = Math.random; Math.random = () => { sd = (sd * 1664525 + 1013904223) % 4294967296; return sd / 4294967296; };
      if (${seed} === 4) { r.startGame(); r.settings.v.hints = false; }
      const spots = [[0, 0, 6], [-20, 0, -15], [18, 0, -6], [13, 0, 5], [-7, 0, 3.5], [36, 0, 0], [53, 0, -2], [55.6, 0, -15], [80, 0.3, 17], [78, 0, 14], [72, 0, -3], [90, 0, -20], [60, 0, 20], [41, 0, -10], [5, 0, 13], [0, 0, -18]];
      const bad = [], seen = {}; const note = (k, d) => { seen[k] = (seen[k] || 0) + 1; if (seen[k] === 1) bad.push(k + ' ' + d); };
      let busyT = 0, lastBusy = null, stuckT = 0, t = 0, keys = [], maxMs = 0, err = null; const acts = ['jump', 'paw', 'interact', 'meow', 'stalk', 'lock', 'next'];
      const fin = (v) => Number.isFinite(v.x) && Number.isFinite(v.y) && Number.isFinite(v.z);
      try { for (t = 0; t < 14000; t++) {
        if (t % 2600 === 1300) r.ruckus.level = 1; // hycel
        if (t % 3100 === 500) { const R = r.cats.rival; if (R.state === 'roam') { c.busy = null; c.teleport(new V(R.pos.x + 1.5, 0, R.pos.z), 0); } } // pojedynek
        if (t % 60 === 0) for (const w of r.city.walkers) { w._p = w._p || w.pos.clone(); if (w.state === 'walk' && w.dist(c.pos) > 3) { if (w.pos.distanceTo(w._p) < 0.15) { w._st = (w._st || 0) + 1; if (w._st > 25) note('przechodzień stoi ' + w.name, 't=' + t + ' ' + w.pos.x.toFixed(1) + ',' + w.pos.z.toFixed(1) + ' ri=' + w.ri); } else w._st = 0; } w._p.copy(w.pos); }
        if (t % 60 === 0) { const m = r.npcs.marek || r.npcs.walker; }
        if (t % 900 === 0) { const s = spots[(Math.random() * spots.length) | 0]; c.busy = null; c.teleport(new V(s[0], s[1], s[2]), Math.random() * 6); }
        if (t % 40 === 0) { inp.keys.clear(); for (const k of ['KeyW', 'KeyA', 'KeyS', 'KeyD', 'ShiftLeft']) if (Math.random() < 0.4) inp.keys.add(k); r.camRig.yaw += (Math.random() - 0.5) * 1.5; r.camRig.pitch = 0.1 + Math.random() * 0.5; }
        if (t % 23 === 0) { const a = acts[(Math.random() * acts.length) | 0]; inp.press(a); keys.push([a, t + 1 + ((Math.random() * 40) | 0)]); }
        keys = keys.filter(([a, at]) => { if (t >= at) { inp.release(a); return false; } return true; });
        const t0 = performance.now(); r.advance(1, false); maxMs = Math.max(maxMs, performance.now() - t0);
        if (!fin(c.pos) || !fin(c.vel)) { note('cat NaN', 't=' + t + ' mode=' + c.mode + ' busy=' + c.busy); break; }
        if (c.pos.y < -0.6) note('cat pod ziemią', 't=' + t + ' ' + c.pos.toArray().map(v => v.toFixed(1)));
        if (c.pos.y > 16) note('cat za wysoko', 't=' + t + ' ' + c.pos.toArray().map(v => v.toFixed(1)));
        if (c.pos.x < -32 || c.pos.x > 112 || Math.abs(c.pos.z) > 32) note('cat poza mapą', 't=' + t + ' ' + c.pos.toArray().map(v => v.toFixed(1)));
        if (c.busy && c.busy === lastBusy) { busyT++; if (busyT > 60 * 14 && c.busy !== 'lap') note('busy za długo: ' + c.busy, 't=' + t); } else { busyT = 0; lastBusy = c.busy; }
        if (c.mode === 'mantle' || c.mode === 'charge' && !inp.held) { stuckT++; if (stuckT > 60 * 6) note('zawieszony tryb ' + c.mode, 't=' + t); } else stuckT = 0;
        if (t % 30 === 0) {
          for (const a of r.npcs.agents) if (!fin(a.pos) || !Number.isFinite(a.yaw)) note('NPC NaN ' + a.name, 't=' + t);
          for (const k of r.cats.list) { if (!fin(k.pos) || !Number.isFinite(k.s.yaw)) note('kot NaN ' + k.name, 't=' + t + ' ' + k.state); if (k.pos.y < -0.2 || k.pos.y > 4) note('kot NPC wysokość ' + k.name, 't=' + t + ' y=' + k.pos.y.toFixed(2) + ' ' + k.state); }
          for (const it of r.hunt.items) if (!fin(it.pos)) note('przedmiot NaN ' + it.name, 't=' + t);
          for (const p of r.prey.list) if (!fin(p.pos)) note('zwierzyna NaN ' + p.name, 't=' + t);
          const h = r.ruckus.h; if (!fin(h.pos)) note('hycel NaN', 't=' + t);
          if (!Number.isFinite(r.rig.rollAng) || !fin(r.rig.headPos)) note('rig NaN', 't=' + t);
        }
      } } catch (e) { err = String(e.stack || e).slice(0, 600); }
      inp.keys.clear(); for (const [a] of keys) inp.release(a); Math.random = R0;
      return { seed: ${seed}, ticks: t, err, bad, maxMs: +maxMs.toFixed(1), caught: r.prey.caught, mode: c.mode, busy: c.busy, quests: r.questDone.size, fights: r.cats.fights || 0, hycel: r.ruckus.stats, wl: [r.cats.stats.wins, r.cats.stats.losses] }; })()`);
    console.log(JSON.stringify(res));
  }
};
