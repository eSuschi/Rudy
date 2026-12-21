// Wersja 0.8: nowe sterowanie dotykowe, syk, karta kota, głaskanie
export const opts = { width: 844, height: 390, touch: true };
export default async ({ ev, shot, page }) => {
  const S = (o) => console.log(JSON.stringify(o));
  await page.touchscreen.tap(160, 205); await ev(() => { __rudy.settings.v.hints = false; __rudy.advance(5); });
  await shot('u_hud');
  // sprint na pierścieniu
  const t1 = await page.touchscreen.touchStart(150, 280); await t1.move(150, 240); await ev(() => __rudy.advance(40, false));
  const walk = await ev(() => ({ sp: +__rudy.cat.speedH.toFixed(1), sprint: __rudy.input.held.has('sprint') }));
  await t1.move(150, 180); await ev(() => __rudy.advance(50)); const run = await ev(() => ({ sp: +__rudy.cat.speedH.toFixed(1), sprint: __rudy.input.held.has('sprint') }));
  await shot('u_run'); await t1.end(); await ev(() => __rudy.advance(30, false));
  S({ walk, run, after: await ev(() => __rudy.input.held.has('sprint')) });
  // głos: krótko = miau, długo = syk
  const vb = await (await page.$('#tb-meow')).boundingBox(); const vx = vb.x + vb.width / 2, vy = vb.y + vb.height / 2;
  let t = await page.touchscreen.touchStart(vx, vy); await ev(() => __rudy.advance(6, false)); await t.end(); await ev(() => __rudy.advance(4, false));
  const a = await ev(() => ({ meows: __rudy.cat.stats.meows, hisses: __rudy.cat.stats.hisses || 0 }));
  await ev(() => __rudy.advance(60, false));
  t = await page.touchscreen.touchStart(vx, vy); await ev(() => __rudy.advance(30)); await shot('u_hiss'); await t.end(); await ev(() => __rudy.advance(4, false));
  S({ afterTap: a, afterHold: await ev(() => ({ meows: __rudy.cat.stats.meows, hisses: __rudy.cat.stats.hisses || 0 })) });
  // syk na psa i na rywala
  S(await ev(() => { const r = __rudy, c = r.cat, n = r.npcs, g = n.dog, V = r.THREE.Vector3; c.teleport(new V(14.5, 0, -9.7), Math.PI / 2); r.advance(5, false); c.meow(1); let k = 0; while (k < 300 && g.state !== 'standoff' && g.state !== 'chase') { r.advance(1, false); k++; }
    r.advance(20, false); c.yaw = Math.atan2(g.pos.x - c.pos.x, g.pos.z - c.pos.z); const before = g.state; c.meowT = 2; c.hiss(); r.advance(3, false);
    const rv = r.cats.rival; let res = [];
    for (let i = 0; i < 6; i++) { rv.state = 'stare'; rv.t = 2; rv.pos.copy(rv.terr); c.teleport(new V(rv.pos.x + 1.8, 0, rv.pos.z), -Math.PI / 2); r.advance(3, false); c.meowT = 2; c.hiss(); r.advance(3, false); res.push(rv.state); }
    r.cats.fight = null; rv.state = 'backoff'; rv.t = 30;
    return { dogBefore: before, dogAfter: g.state, hissWins: n.stats.hissWins, rival: res }; }));
  // głaskanie
  S(await ev(() => { const r = __rudy, c = r.cat, n = r.npcs, b = n.basia, V = r.THREE.Vector3; c.busy = null; c.teleport(new V(6.9, 0, 6.3), Math.PI / 2); r.camRig.yaw = 0.2; r.camRig.pitch = 0.2; r.camRig.dist = 2.4; r.advance(10, false); c.meowT = 2; c.meow(1); let k = 0; while (k < 500 && b.state !== 'pet') { r.advance(1, false); k++; } r.advance(70); return { k, state: b.state, d: +b.dist(c.pos).toFixed(2), pet: +r.rig.pet.toFixed(2), petting: n.petting }; }));
  await shot('u_pet');
  // karta kota
  const cb = await (await page.$('#btn-cat')).boundingBox(); await page.touchscreen.tap(cb.x + 30, cb.y + 20); await ev(() => __rudy.advance(2));
  S({ state: await ev(() => __rudy.state), screen: await ev(() => __rudy.ui.current) }); await shot('u_stats');
};
