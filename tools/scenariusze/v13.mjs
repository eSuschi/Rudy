// Wersja 0.13: szukanie drogi, wskok na kolana, ogon w siadzie, zapis statystyk
export default async ({ ev, shot }) => {
  const S = (o) => console.log(JSON.stringify(o));
  S(await ev(() => { const r = __rudy, n = r.nav; r.startGame(); r.settings.v.hints = false; const iso = n.adj.map((a, i) => a.length ? null : n.nodes[i].toArray()).filter(Boolean);
    const V = r.THREE.Vector3, len = (p) => p.reduce((s, q, i) => s + (i ? q.distanceTo(p[i - 1]) : 0), 0);
    const r1 = n.route(new V(0, 0, 6), new V(55.8, 0, -18)), r2 = n.route(new V(56.9, 0, -6.9), new V(80, 0, 13)), r3 = n.route(new V(-7, 0, 3.5), new V(98, 0, 29));
    return { nodes: n.nodes.length, edges: n.adj.reduce((s, a) => s + a.length, 0) / 2, iso, r1: r1.length, r2: r2.length, r3: [r3.length, +len(r3).toFixed(0)] }; }));
  // hycel w mieście: kot stoi na klatce schodowej bloku
  S(await ev(() => { const r = __rudy, c = r.cat, k = r.ruckus, h = k.h, V = r.THREE.Vector3; c.teleport(new V(55.8, 0, -18), 0); r.advance(5, false); k.level = 1; const seen = []; let last = '', t = 0, minD = 99;
    while (t < 3600 && h.state !== 'netted') { if (h.state !== last) { last = h.state; seen.push(last + '@' + (t / 60).toFixed(0) + ':' + h.pos.x.toFixed(0) + ',' + h.pos.z.toFixed(0)); } r.advance(1, false); t++; if (h.mesh.visible) minD = Math.min(minD, h.dist(c.pos)); if (h.state === 'off' && t > 600) break; }
    const res = { seen, state: h.state, minD: +minD.toFixed(1) }; k.net = null; h.state = 'off'; h.mesh.visible = false; h.pos.set(60, 0, 60); c.busyT = 0; k.level = 0; k.dome.visible = false; r.advance(5, false); return res; }));
  // Henio: kradzież i ucieczka za blok
  S(await ev(() => { const r = __rudy, c = r.cat, k = r.city, V = r.THREE.Vector3; c.teleport(new V(50.2, 0, -0.72), Math.PI); r.advance(20, false); r.input.press('interact'); r.advance(2, false); r.input.release('interact'); r.advance(20, false);
    c.teleport(new V(47, 0, -11), 0); let t = 0, minD = 99; const log = [];
    while (t < 1500 && k.henio.state !== 'stand') { r.advance(1, false); t++; minD = Math.min(minD, k.henio.dist(c.pos)); if (t % 120 === 0) log.push(k.henio.state[0] + k.henio.pos.x.toFixed(0) + ',' + k.henio.pos.z.toFixed(0)); }
    return { fish: k.stats.fish, t, minD: +minD.toFixed(1), log, home: +k.henio.dist(k.data.henio).toFixed(1) }; }));
  // wskok na kolana w locie + ogon w siadzie
  await ev(() => { const r = __rudy, c = r.cat, n = r.npcs, b = n.basia, V = r.THREE.Vector3; if (r.hunt.carrying) r.hunt.toss(); b.inside = true; b.pos.copy(n.chair); b.state = 'idle'; b.planT = 500; c.teleport(new V(25, 0, 25), 0); r.advance(120, false); c.teleport(new V(12.4, 0, 5.6), Math.PI); r.advance(4, false);
    n.hopOnLap(); r.camRig.yaw = Math.PI + 0.9; r.camRig.pitch = 0.3; r.camRig.dist = 2; r.advance(12); });
  await shot('k_hop', { x: 340, y: 110, width: 600, height: 450 });
  S(await ev(() => { const r = __rudy, c = r.cat; r.advance(40, false); const y = +c.pos.y.toFixed(2), lap = r.npcs.lap, g = c.grounded; r.input.press('jump'); r.advance(2, false); r.input.release('jump'); r.advance(60, false);
    c.teleport(new r.THREE.Vector3(-4, 0, 6), 0.5); r.camRig.yaw = 0.5 - 0.9; r.camRig.pitch = 0.5; r.camRig.dist = 1.5; r.advance(260, false); r.camRig.yaw = 0.5 - 0.9; r.camRig.pitch = 0.5; r.advance(2); return { y, lap, g, sit: +r.rig.sit.toFixed(2) }; }));
  await shot('k_sit', { x: 340, y: 110, width: 600, height: 450 });
  S(await ev(() => { const r = __rudy; r.city.stats.fish = 4; const ok = r.saveGame(); const sv = JSON.parse(localStorage.getItem('rudy.save.v1')); return { ok, keys: Object.keys(sv.st || {}), fish: sv.st && sv.st.city.fish }; }));
};
