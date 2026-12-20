// Run against a review build in a clean browser profile. Never writes to a user's storage.
import { mkdir } from 'node:fs/promises';
import { pathToFileURL } from 'node:url';
import assert from 'node:assert/strict';
const { chromium } = await import(process.env.PLAYWRIGHT_MODULE ? pathToFileURL(process.env.PLAYWRIGHT_MODULE).href : 'playwright');
const out = process.env.QA_OUT || 'qa-modes';
await mkdir(out, { recursive: true });
const base = new URL('melee.html', process.env.BASE_URL || 'http://127.0.0.1:4176/');
const browser = await chromium.launch({ executablePath: process.env.CHROMIUM_PATH, args: ['--enable-unsafe-swiftshader'] });
try {
  const page = await browser.newPage({ viewport: { width: 658, height: 320 }, isMobile: true, hasTouch: true, reducedMotion: 'reduce' });
  page.setDefaultTimeout(50000);
  const errors = [];
  page.on('pageerror', error => errors.push(error.message));
  page.on('response', r => { if (r.status() >= 400 && !r.url().endsWith('/favicon.ico')) errors.push(r.url()); });
  const button = name => page.getByRole('button', { name, exact: true });
  const go = query => page.goto(base.href + query);
  const slot = 'melee:deck-run:v1:hero';
  const read = key => page.evaluate(k => localStorage.getItem(k), key);
  async function shot(name) {
    await page.evaluate(() => document.fonts.ready);
    await page.waitForTimeout(220);
    await page.screenshot({ path: out + '/mode-' + name + '.png' });
    const bounds = await page.evaluate(() => {
      const els = [...document.querySelectorAll('.premiere-modes button, .premiere-continues button, .premiere-title-actions button')];
      return els.map(el => {
        const b = el.getBoundingClientRect();
        return [el.textContent, b.top, b.height, b.bottom, b.right];
      }).filter(([, top, h, end, right]) => top < -1 || h < 43.9 || end > innerHeight + 1 || right > innerWidth + 1);
    });
    assert.deepEqual(bounds, [], name + ' ' + JSON.stringify(bounds));
  }
  await go('');
  await button('게임 시작').waitFor();
  assert.equal(await button('덱빌딩 모드').getAttribute('aria-pressed'), 'true');
  await shot('first');
  await button('에고 모드').tap();
  await page.reload();
  assert.equal(await button('에고 모드').getAttribute('aria-pressed'), 'true');
  await shot('ego');
  for (const ego of [0, 1]) {
    await go('?run=new&fighter=hero&seed=' + (18 + ego) + '&ego=' + ego);
    await page.getByRole('button', { name: /이 덱으로/ }).first().tap();
    await button('들어간다').tap();
    await button('싸운다').waitFor();
    const key = slot + (ego ? ':ego' : '');
    const run = JSON.parse(await read(key));
    assert.equal(run.seed, 18 + ego);
    if (!ego) await page.evaluate(k => {
      const r = JSON.parse(localStorage.getItem(k));
      localStorage.setItem(k, JSON.stringify({ ...r, hp: 57 }));
    }, key);
  }
  const before = [await read(slot), await read(slot + ':ego')];
  await go('?ego=1');
  const resume = page.getByRole('button', { name: /검은 검사 이어하기/ });
  assert.match(await resume.innerText(), /체력 100/);
  await button('덱빌딩 모드').tap();
  assert.match(await resume.innerText(), /체력 57/);
  await resume.tap();
  await button('싸운다').tap();
  await button('결정').waitFor();
  assert.equal(await button('버텨').count(), 0);
  await go('?ego=0');
  await button('에고 모드').tap();
  await resume.tap();
  await button('싸운다').tap();
  await button('버텨').waitFor();
  assert.equal(await button('결정').count(), 0);
  await go('');
  assert.deepEqual([await read(slot), await read(slot + ':ego')], before);
  await go('?run=new&fighter=liv&seed=11');
  await page.getByRole('button', { name: /이 덱으로/ }).first().tap();
  await button('들어간다').tap();
  await button('싸운다').waitFor();
  await go('?ego=0');
  await page.getByRole('button', { name: /리브 이어하기/ }).waitFor();
  for (const [width, height] of [[568, 320], [658, 320], [844, 390], [390, 844], [1280, 720]]) {
    await page.setViewportSize({ width, height });
    await shot('both-' + width);
  }
  assert.deepEqual(errors, []);
  console.log('Mode selection, refresh, two slot namespaces, hero manual/ego battles, Liv resume and five viewports OK');
} finally { await browser.close(); }
