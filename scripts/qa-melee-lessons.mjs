// Mobile smoke against the built preview. Run with the same environment as qa-melee-modes.mjs.
import { mkdir } from 'node:fs/promises';
import { pathToFileURL } from 'node:url';
import assert from 'node:assert/strict';
const { chromium } = await import(process.env.PLAYWRIGHT_MODULE ? pathToFileURL(process.env.PLAYWRIGHT_MODULE).href : 'playwright');
const out = process.env.QA_OUT || '/tmp/melee-lessons';
await mkdir(out, { recursive: true });
const base = new URL('melee.html', process.env.BASE_URL || 'http://127.0.0.1:4176/');
const browser = await chromium.launch({ executablePath: process.env.CHROMIUM_PATH, args: ['--enable-unsafe-swiftshader'] });
try {
  for (const [fighter, order, result, width] of [['hero', '굳혀', '거부 · 오만', 568], ['liv', '몰아쳐', '따름 · 머뭇거림 억제', 658]]) {
    const page = await browser.newPage({ viewport: { width, height: 320 }, isMobile: true, hasTouch: true, reducedMotion: 'reduce' });
    page.setDefaultTimeout(50000);
    const errors = [];
    page.on('pageerror', e => errors.push(e.message));
    page.on('response', r => { if (r.status() >= 400 && !r.url().endsWith('favicon.ico')) errors.push(r.url()); });
    const dialog = page.locator('dialog.order-lesson[open]');
    const tap = name => dialog.getByRole('button', { name, exact: true }).tap();
    const shot = async label => {
      await dialog.waitFor();
      await page.evaluate(() => document.fonts.ready);
      await page.waitForTimeout(250);
      await page.screenshot({ path: out + '/lesson-' + fighter + '-' + label + '.png' });
      assert.ok(await dialog.evaluate(d => d.scrollHeight <= d.clientHeight && d.scrollWidth <= d.clientWidth &&
        [...d.querySelectorAll('button')].every(button => {
          const b = button.getBoundingClientRect();
          return b.height >= 44 && b.right <= innerWidth && b.left >= 0 && b.bottom <= innerHeight && b.top >= 0;
        })), label);
    };
    await page.goto(base.href + '?learn=1&ego=1&fighter=' + fighter);
    await shot('start');
    await page.waitForTimeout(4300);
    assert.match(await dialog.innerText(), /1 \/ 2/);
    await tap(order);
    await shot('answer');
    assert.ok((await dialog.innerText()).includes(result));
    await tap('맡긴다');
    await shot('finish');
    assert.match(await dialog.innerText(), /스스로 판단/);
    await tap('다시 연습');
    await dialog.getByText(/1 \/ 2/).waitFor();
    for (const [w, h] of [[390, 844], [1280, 720]]) {
      await page.setViewportSize({ width: w, height: h });
      await shot('repeat-' + w);
    }
    await page.setViewportSize({ width, height: 320 });
    await tap('캐릭터 선택');
    await page.getByRole('button', { name: /에고 지시 연습/ }).tap();
    await dialog.waitFor();
    await tap(order);
    await tap(order);
    await tap('원정 덱 선택');
    await page.getByRole('button', { name: /이 덱으로/ }).first().tap();
    await page.getByRole('button', { name: '들어간다' }).waitFor();
    assert.ok(!new URL(page.url()).searchParams.has('learn'));
    const key = 'melee:deck-run:v1:' + fighter;
    const snapshot = () => page.evaluate(k => [k, k + ':ego', 'melee:gate-prologue:v1:' + k.split(':').at(-1)].map(s => localStorage.getItem(s)), key);
    const before = await snapshot();
    assert.ok(!before[0] && before[1] && !before[2]);
    await page.goto(base.href + '?learn=1&ego=1&fighter=' + fighter);
    await tap('맡긴다');
    await tap('맡긴다');
    await tap('원정 이어하기');
    await page.getByRole('button', { name: '들어간다' }).waitFor();
    assert.deepEqual(await snapshot(), before);
    assert.deepEqual(errors, []);
    console.log(fighter, 'two orders, retry, roster, choose deck, resume unchanged');
    await page.close();
  }
} finally { await browser.close(); }
