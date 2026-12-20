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
    page.setDefaultTimeout(100000);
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
    assert.match(await dialog.innerText(), /셋 중 하나만/);
    await tap(order);
    const bar = page.locator('.ego-bar');
    await bar.getByText('자동 1/2').waitFor();
    assert.equal(await bar.getByRole('button', { name: order }).getAttribute('aria-pressed'), 'true');
    await bar.getByText('자동 2/2').waitFor();
    await page.screenshot({ path: out + '/lesson-' + fighter + '-automatic.png' });
    await shot('finish');
    assert.equal(await page.locator('.melee-turn, .melee-hand, .ego-stir, .ego-orders').count(), 0);
    const reports = dialog.locator('.order-report');
    assert.equal(await reports.count(), 2);
    assert.ok((await reports.first().innerText()).includes(result));
    assert.ok((await reports.nth(1).innerText()).includes(order));
    assert.match(await dialog.innerText(), /귀환록/);
    assert.match(await reports.first().innerText(), fighter === 'hero' ? /[+]5%p/ : /[+]20%p/);
    await page.setViewportSize({ width: 390, height: 844 });
    await shot('finish-portrait');
    await tap('다시 연습');
    await dialog.getByText(/셋 중 하나만/).waitFor();
    assert.ok((await dialog.locator('.order-compare').innerText()).includes(order));
    for (const [w, h] of [[390, 844], [1280, 720]]) {
      await page.setViewportSize({ width: w, height: h });
      await shot('repeat-' + w);
    }
    await page.setViewportSize({ width, height: 320 });
    await tap('맡긴다');
    await shot('compare');
    assert.match(await dialog.locator('.order-compare').innerText(), /이번.*맡긴다 0%/);
    await tap('캐릭터 선택');
    await page.getByRole('button', { name: /에고 지시 연습/ }).tap();
    await dialog.waitFor();
    assert.equal(await dialog.locator('.order-compare').count(), 0);
    await tap(order);
    // Issue the second instruction while the first exchange is playing.
    // The buttons must not move when the tell goes away.
    const free = bar.getByRole('button', { name: '맡긴다' });
    const beforePlay = await free.boundingBox();
    await page.locator('.melee-root.is-playing .ego-orders').waitFor();
    const duringPlay = await free.boundingBox();
    assert.ok(Math.abs(beforePlay.y - duringPlay.y) < 1, 'stable buttons while the tell disappears');
    await free.tap();
    await shot('changed');
    assert.ok((await reports.first().innerText()).includes(order));
    assert.match(await reports.nth(1).innerText(), /맡긴다/);
    await tap('원정 덱 선택');
    await page.locator('.deck-mode-note').filter({ hasText: /맡긴다/ }).waitFor();
    await page.screenshot({ path: out + '/lesson-' + fighter + '-deck.png' });
    await page.getByRole('button', { name: /이 덱으로/ }).first().tap();
    await page.getByRole('button', { name: '들어간다' }).waitFor();
    assert.ok(!new URL(page.url()).searchParams.has('learn'));
    const key = 'melee:deck-run:v1:' + fighter;
    const snapshot = () => page.evaluate(k => [k, k + ':ego', 'melee:gate-prologue:v1:' + k.split(':').at(-1)].map(s => localStorage.getItem(s)), key);
    const before = await snapshot();
    assert.ok(!before[0] && before[1] && !before[2]);
    await page.goto(base.href + '?learn=1&ego=1&fighter=' + fighter);
    await page.setViewportSize({ width: 390, height: 844 });
    await tap('맡긴다');
    await shot('free');
    assert.equal(await reports.count(), 2);
    assert.match(await dialog.innerText(), /일치율이 오르지/);
    await tap('원정 이어하기');
    await page.getByRole('button', { name: '들어간다' }).waitFor();
    assert.deepEqual(await snapshot(), before);
    assert.deepEqual(errors, []);
    console.log(fighter, 'one choice, two exchanges, order change, free, retry, roster, choose deck, resume unchanged');
    await page.close();
  }
} finally { await browser.close(); }
