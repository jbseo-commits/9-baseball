// Serve the release and a branch build on the same local Pages mirror.
// BASE_URL ends in /previews/<branch>/. Always use a fresh browser profile.
import assert from 'node:assert/strict';
import { pathToFileURL } from 'node:url';
import { mkdir } from 'node:fs/promises';
import { previewStoragePrefix } from '../src/melee/storage-scope.js';

const preview = new URL('melee.html', process.env.BASE_URL);
const prefix = previewStoragePrefix(preview.pathname);
assert.ok(prefix, 'Provide the preview URL including /previews/<branch>/');
const release = new URL('../../melee.html', preview);
const out = process.env.QA_OUT || 'qa-mobile-preview';
await mkdir(out, { recursive: true });
const { chromium } = await import(process.env.PLAYWRIGHT_MODULE ? pathToFileURL(process.env.PLAYWRIGHT_MODULE).href : 'playwright');
const browser = await chromium.launch({ executablePath: process.env.CHROMIUM_PATH, args: ['--enable-unsafe-swiftshader'] });
try {
  const page = await browser.newPage({ viewport: { width: 640, height: 300 }, isMobile: true, hasTouch: true, reducedMotion: 'reduce' });
  page.setDefaultTimeout(60000);
  const errors = [];
  page.on('pageerror', err => errors.push(err.message));
  page.on('response', res => { if (res.status() >= 400 && !res.url().endsWith('/favicon.ico')) errors.push(res.url()); });
  const button = name => page.getByRole('button', { name, exact: typeof name === 'string' }).first();
  const read = key => page.evaluate(k => localStorage.getItem(k), key);
  const shot = name => page.screenshot({ path: out + '/' + name + '.png', scale: 'css' });
  const start = async (url, seed) => {
    await page.goto(url.href + '?run=new&fighter=hero&ego=0&seed=' + seed);
    await button(/이 덱으로/).tap();
    await button('들어간다').tap();
    await button('싸운다').waitFor();
  };
  const key = 'melee:deck-run:v1:hero';
  await start(release, 17);
  const original = await read(key);
  assert.equal(JSON.parse(original).seed, 17);
  await start(preview, 19);
  assert.equal(JSON.parse(await read(prefix + key)).seed, 19);
  assert.equal(await read(key), original);
  await button('싸운다').tap();
  await button('결정').waitFor();
  await page.locator('.melee-hand .k-precise,.melee-hand .k-assist,.melee-hand .k-wide,.melee-hand .k-cut').first().tap();
  await button('전투 정보').waitFor();
  for (const [width, height] of [[640, 300], [320, 568], [844, 390], [390, 844]]) {
    await page.setViewportSize({ width, height });
    await page.evaluate(() => document.fonts.ready);
    await page.waitForTimeout(400);
    await shot('guard-' + width);
    // Include the transparent part of the target, excluding any portion
    // actually intercepted by its neighbours.
    for (const control of [button(/덱 .*카드 보기/), button(/전투 메뉴/), button('전투 정보'), button('결정'), button('되돌리기')]) {
      const hit = await control.evaluate(e => {
        const r = e.getBoundingClientRect();
        const x = Math.floor(r.x + r.width / 2), y = Math.floor(r.y + r.height / 2);
        const owns = (x, y) => e.contains(document.elementFromPoint(x, y));
        if (!owns(x, y)) return [0, 0];
        let left = x, right = x, top = y, bottom = y;
        while (left > 0 && owns(left - 1, y)) left--;
        while (right + 1 < innerWidth && owns(right + 1, y)) right++;
        while (top > 0 && owns(x, top - 1)) top--;
        while (bottom + 1 < innerHeight && owns(x, bottom + 1)) bottom++;
        return [right - left + 1, bottom - top + 1];
      });
      const label = await control.getAttribute('aria-label') || await control.innerText();
      console.log(width, label, hit);
      assert.ok(Math.min(...hit) >= 44, width + ' ' + label + ' ' + hit);
    }
    await button(/덱 .*카드 보기/).tap();
    await page.getByRole('dialog', { name: '덱 살펴보기' }).getByRole('button', { name: '닫기' }).tap();
  }
  await button('결정').tap();
  await button('넘기기').tap();
  await button('결정').waitFor();
  await page.goto(preview.href + '?run=new&fighter=liv&ego=1&seed=19');
  await button(/이 덱으로/).tap();
  await button('들어간다').tap();
  await button('싸운다').tap();
  const press = button('괜찮아, 쳐');
  await page.locator('.melee-loading').waitFor({ state: 'hidden' });
  await page.locator('.ego-orders button[data-cue]').waitFor();
  assert.equal(await press.getAttribute('data-cue'), 'true');
  await shot('liv-signal');
  await press.tap();
  assert.equal(await press.getAttribute('aria-pressed'), 'true');
  await page.locator('.ego-picks header strong').filter({ hasText: '1턴 · 괜찮아, 쳐' }).waitFor();
  assert.equal(await press.getAttribute('aria-pressed'), 'true');
  await page.goto(release.href + '?ego=0');
  await button(/검은 검사 이어하기/).waitFor();
  assert.equal(await read(key), original);
  assert.deepEqual(errors, []);
  console.log('Main save preserved, four touch sizes and first Liv order passed.');
} finally { await browser.close(); }
