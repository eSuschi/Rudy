// Telefon 844x390: wygląd HUD w pojedynku, karta kota, zapis i „Kontynuuj" po przeładowaniu strony
export const opts = { width: 844, height: 390, touch: true };
export default async ({ ev, shot, page }) => {
  await page.touchscreen.tap(160, 205); await ev(() => __rudy.advance(5));
  console.log(JSON.stringify(await ev(() => { const r = __rudy, c = r.cat, k = r.cats, R = k.rival, V = r.THREE.Vector3; r.settings.v.hints = true; k.fight = { me: 1, him: 2 }; k.fights = 1; R.state = 'fight'; R.move = 'guard'; R.mt = 9; c.teleport(new V(R.pos.x + 0.9, 0, R.pos.z), -Math.PI / 2); r.ruckus.level = 0.6; r.advance(30); return { state: r.state, hp: k.hp() }; })));
  await shot('tel_fight');
  await ev(() => { const r = __rudy; r.cats.fight = null; r.cats.rival.state = 'flee'; r.cats.rival.t = 40; r.city.stats.fish = 3; r.npcs.stats.pets = 2; for (const q of ['first', 'city', 'fish']) r.questDone.add(q); r.cat.teleport(new r.THREE.Vector3(40, 0, 2), 1); r.advance(20); document.getElementById('btn-cat').click(); r.advance(2); });
  await shot('tel_card');
  const sc = await ev(() => { const b = document.getElementById('stats'); const body = b.querySelector('.card') || b; return { sh: body.scrollHeight, ch: body.clientHeight, ov: getComputedStyle(body).overflowY }; });
  console.log('card', JSON.stringify(sc));
  await ev(() => { document.getElementById('st-back').click(); const r = __rudy; r.advance(5); return r.saveGame(); });
  await page.reload({ waitUntil: 'load' }); await page.waitForFunction('window.__rudy');
  const menu = await ev(() => ({ btn: document.getElementById('m-play').textContent.trim(), newVis: getComputedStyle(document.getElementById('m-new')).display }));
  await shot('tel_menu');
  await page.touchscreen.tap(160, 205); await ev(() => __rudy.advance(10));
  console.log(JSON.stringify({ menu, after: await ev(() => { const r = __rudy; return { state: r.state, pos: r.cat.pos.toArray().map(v => +v.toFixed(1)), fish: r.city.stats.fish, pets: r.npcs.stats.pets, quests: [...r.questDone], city: r.flags.city }; }) }));
  await shot('tel_cont');
};
