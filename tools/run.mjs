// node tools/run.mjs <plik-scenariusza.mjs>  — scenariusz eksportuje default async ({page, shot, ev}) => {}
import { boot } from './lib.mjs';
import path from 'node:path';
const mod = await import(path.resolve(process.argv[2]));
const t = await boot(mod.opts || {});
if (t.errors.length) { console.log('BOOT ERRORS', t.errors); await t.close(); process.exit(1); }
const shot = (name, clip) => t.page.screenshot({ path: `/tmp/${name}.png`, ...(clip ? { clip } : {}) });
const ev = (fn, ...a) => t.page.evaluate(fn, ...a);
try { await mod.default({ page: t.page, shot, ev }); } catch (e) { console.log('SCENARIO ERROR', e.message); }
if (t.errors.length) console.log('ERRORS', t.errors);
await t.close();
