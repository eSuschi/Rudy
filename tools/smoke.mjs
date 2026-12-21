import { boot } from './lib.mjs';
const t = await boot();
console.log('errors:', t.errors);
if (!t.errors.length) {
  const info = await t.page.evaluate(() => { const r = window.__rudy; r.advance(30); return { state: r.state, pos: r.cat.pos.toArray().map(v=>+v.toFixed(3)), grounded: r.cat.grounded, calls: r.renderer.info.render.calls, tris: r.renderer.info.render.triangles }; });
  console.log(info);
  await t.page.screenshot({ path: '/tmp/menu.png' });
}
await t.close();
