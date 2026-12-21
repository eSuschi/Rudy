export const opts = { width: 844, height: 390, touch: true };
export default async ({ ev, shot, page }) => {
  await ev(() => { __rudy.settings.v.hints = true; });
  await page.touchscreen.tap(160, 205);   // "Graj"
  await ev(() => __rudy.advance(5));
  const s0 = await ev(() => ({ state: __rudy.state, device: __rudy.input.device, touchOn: document.getElementById('touch').classList.contains('on'), z: __rudy.cat.pos.z }));
  console.log('start', JSON.stringify(s0));
  // joystick: palec w dół po lewej, przesunięcie w górę
  const t1 = await page.touchscreen.touchStart(150, 280);
  await t1.move(150, 230); await t1.move(150, 200);
  await ev(() => __rudy.advance(60));
  await shot('touch_move');
  const s1 = await ev(() => ({ move: { ...__rudy.input.touchMove }, z: __rudy.cat.pos.z, speed: __rudy.cat.speedH, stick: document.getElementById('stick').classList.contains('on') }));
  console.log('joy', JSON.stringify(s1));
  // skok przyciskiem w biegu (drugi palec)
  const jb = await page.$('#tb-jump'); const bb = await jb.boundingBox();
  const t2 = await page.touchscreen.touchStart(bb.x + bb.width / 2, bb.y + bb.height / 2);
  await ev(() => __rudy.advance(12));
  const s2 = await ev(() => ({ y: __rudy.cat.pos.y, jumps: __rudy.cat.stats.jumps, held: [...__rudy.input.held] }));
  await t2.end(); await ev(() => __rudy.advance(40));
  console.log('jump', JSON.stringify(s2));
  // kamera: przeciągnięcie po prawej
  const yaw0 = await ev(() => __rudy.camRig.yaw);
  const t3 = await page.touchscreen.touchStart(520, 150); await t3.move(560, 150); await t3.move(620, 160);
  await ev(() => __rudy.advance(3)); await t3.end();
  const yaw1 = await ev(() => __rudy.camRig.yaw);
  console.log('camera yaw delta', +(yaw1 - yaw0).toFixed(3));
  await t1.end(); await ev(() => __rudy.advance(30));
  // skok ładowany: stoi, trzyma Skok
  const t4 = await page.touchscreen.touchStart(bb.x + bb.width / 2, bb.y + bb.height / 2);
  await ev(() => __rudy.advance(40));
  await shot('touch_charge');
  const s4 = await ev(() => ({ mode: __rudy.cat.mode, charge: +__rudy.cat.charge.toFixed(2) }));
  await t4.end(); await ev(() => __rudy.advance(60));
  console.log('charge', JSON.stringify(s4), await ev(() => __rudy.cat.stats.leaps));
  // namierzanie dotknięciem ptaka
  const pt = await ev(() => { const r = __rudy; const b = r.prey.list.find(p => p.targetable && p.kind !== 'mouse'); const c = r.cat;
    const start = b.pos.clone(); start.x += 3; start.y = 0; c.teleport(start, -Math.PI / 2); r.camRig.yaw = Math.PI / 2; r.camRig.pitch = 0.3; r.advance(10);
    const s = {}; r.focus.screen(b, s); return s; });
  await page.touchscreen.tap(pt.x + 4, pt.y + 3);
  await ev(() => __rudy.advance(3));
  const s5 = await ev(() => ({ locked: !!__rudy.focus.locked, inRange: __rudy.focus.inRange, paw: document.getElementById('tb-paw').textContent }));
  console.log('tap-lock', JSON.stringify(pt), JSON.stringify(s5));
  await shot('touch_lock');
  // pauza przyciskiem
  await page.touchscreen.tap(844 - 34, 32); await ev(() => __rudy.advance(2));
  console.log('pause', await ev(() => __rudy.state));
  await shot('touch_pause');
  await page.touchscreen.tap(422, 195 - 30); // gdzieś w karcie
};
