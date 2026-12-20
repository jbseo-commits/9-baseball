// Mobile Chromium, a new local profile per fighter. Real cards and rewards, no injected checkpoint.
// BASE_URL=http://127.0.0.1:4176/ CHROMIUM_PATH=/usr/bin/chromium node scripts/qa-melee-accord.mjs
import { mkdir } from 'node:fs/promises';
import { pathToFileURL } from 'node:url';
import assert from 'node:assert/strict';

const { chromium } = await import(process.env.PLAYWRIGHT_MODULE ? pathToFileURL(process.env.PLAYWRIGHT_MODULE).href : 'playwright');
const out = process.env.QA_OUT || '/tmp/melee-accord';
const base = new URL('melee.html', process.env.BASE_URL || 'http://127.0.0.1:4176/');
const browser = await chromium.launch({ executablePath: process.env.CHROMIUM_PATH, args: ['--enable-unsafe-swiftshader'] });
await mkdir(out, { recursive: true });

async function gate(fighter, width, height) {
  const page = await browser.newPage({ isMobile: true, hasTouch: true, reducedMotion: 'reduce', viewport: { width, height } });
  const errors = [];
  page.on('pageerror', e => errors.push(e.message));
  page.on('response', r => { if (r.status() >= 400 && !r.url().endsWith('favicon.ico')) errors.push(r.url()); });
  const shot = async label => {
    await page.evaluate(() => document.fonts.ready);
    await page.waitForTimeout(550);
    await page.screenshot({ path: out + '/' + fighter + '-' + label + '.png' });
  };
  const tap = name => page.getByRole('button', { name, exact: true }).tap();
  const observe = async selector => page.locator(selector).waitFor({ state: 'visible', timeout: 60000 });
  const book = page.locator('.gate-memory');
  const url = run => base.href + '?run=' + run + '&fighter=' + fighter + '&seed=11';
  try {
    await page.goto(url('new'));
    const mode = page.locator('.accord-mode');
    await observe('.accord-mode');
    assert.equal(await mode.getAttribute('aria-pressed'), 'false');
    await mode.tap();
    await page.getByRole('button', { name: /이 덱으로/ }).first().tap();
    await page.locator('.memory-invite').tap();
    await book.locator('h2').tap();
    await shot('opening');
    assert.equal(await page.locator('dialog[open]').count(), 2);
    for (const step of ['다음', '다음', fighter === 'hero' ? '검집을 살핀다' : '흙을 걷어 낸다', '다음', '돌아간다']) {
      await book.getByRole('button', { name: step, exact: true }).tap();
    }
    await tap('들어간다');
    await tap('싸운다');
    await observe('.ego-dock');
    await page.locator('.ego-orders button').last().tap();
    await shot('order');
    const controls = await page.locator('.ego-rack button').evaluateAll(buttons => buttons.map(button => {
      const r = button.getBoundingClientRect();
      return r.height >= 44 && r.left >= 0 && r.top >= 0 && r.bottom <= innerHeight && r.right <= innerWidth;
    }));
    assert.deepEqual(controls, [true, true, true, true, true]);
    await page.locator('.melee-menu').tap();
    await tap('수동 전투로 전환');
    await observe('.melee-hand');
    await page.locator('.melee-menu').tap();
    await tap('에고 전투로 전환');
    await page.setViewportSize({ width: height, height: width });
    await observe('.ego-send');
    await page.setViewportSize({ width, height });
    await tap(fighter === 'hero' ? '버텨' : '몰아쳐');
    await page.locator('.ego-repeat').tap();
    await tap('시작');
    const outcome = page.getByRole('button', { name: '경로 계속', exact: true });
    await outcome.waitFor({ timeout: 240000 });
    await shot('win');
    await outcome.tap();
    await observe('.deck-run-rewards');
    await shot('rewards');
    const read = async () => {
      await page.locator('.memory-seal').tap();
      const title = await book.locator('h2').innerText();
      assert.match(title, fighter === 'hero' ? /기사단/ : /이송 기록/);
      await shot('after');
      await book.getByRole('button', { name: '돌아간다' }).tap();
      return title;
    };
    const journal = () => page.evaluate(() => JSON.stringify(Object.entries(localStorage).sort()));
    const saved = await journal();
    const end = await read();
    assert.equal(await journal(), saved);
    await page.goto(url('1'));
    await observe('.deck-run-rewards');
    assert.equal(await read(), end);
    await page.locator('#growth-options button').first().tap();
    await tap('성장 확정');
    await page.locator('.deck-reward-list button').first().tap();
    await shot('card');
    await tap('덱에 추가');
    await page.locator('.deck-reward-list').waitFor({ state: 'detached' });
    assert.notEqual(await journal(), saved);
    assert.deepEqual(errors, []);
    console.log(fighter, width, height, 'gate, orders, rotation, victory, rewards, replay and reload OK');
  } catch (error) {
    await shot('error');
    console.error(errors, (await page.locator('body').innerText()).slice(0, 450));
    throw error;
  } finally { await page.close(); }
}

try {
  await gate('hero', 568, 320);
  await gate('liv', 844, 390);
} finally { await browser.close(); }
