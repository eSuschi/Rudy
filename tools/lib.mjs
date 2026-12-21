import puppeteer from 'puppeteer-core';
import { serve } from './serve.mjs';
export async function boot({ width = 1280, height = 720, touch = false, query = '?test=1' } = {}) {
  const srv = await serve(0);
  const port = srv.address().port;
  const browser = await puppeteer.launch({ executablePath: '/usr/bin/google-chrome', headless: 'new',
    args: ['--no-sandbox', '--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist', '--mute-audio', `--window-size=${width},${height}`] });
  const page = await browser.newPage();
  await page.setViewport({ width, height, hasTouch: touch, isMobile: touch, deviceScaleFactor: 1 });
  const errors = [];
  page.on('pageerror', (e) => errors.push('pageerror: ' + e.message));
  page.on('console', (m) => { if (m.type() === 'error' && !/fonts.googleapis|ERR_|Failed to load resource/.test(m.text())) errors.push('console: ' + m.text()); });
  await page.setRequestInterception(true);
  page.on('request', (r) => { if (r.url().startsWith('http://localhost')) r.continue(); else r.abort(); });
  await page.goto(`http://localhost:${port}/index.html${query}`, { waitUntil: 'load' });
  await page.waitForFunction('window.__rudy || !document.getElementById("fatal").classList.contains("hidden")', { timeout: 60000 });
  const fatal = await page.evaluate(() => document.getElementById('fatal').classList.contains('hidden') ? null : document.getElementById('fatal-text').textContent);
  if (fatal) errors.push('FATAL: ' + fatal);
  return { page, browser, srv, errors, close: async () => { await browser.close(); srv.close(); } };
}
