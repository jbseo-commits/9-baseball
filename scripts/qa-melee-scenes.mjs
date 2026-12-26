// Run against build:review. Use a new profile per actor so no real saves change.
import { mkdir } from 'node:fs/promises';
import { pathToFileURL } from 'node:url';
import assert from 'node:assert/strict';
const { chromium } = await import(process.env.PLAYWRIGHT_MODULE ? pathToFileURL(process.env.PLAYWRIGHT_MODULE).href : 'playwright');
const out = process.env.QA_OUT || '/tmp/melee-scenes';
await mkdir(out, { recursive: true });
const base = new URL('melee.html', process.env.BASE_URL || 'http://127.0.0.1:4176/');
const browser = await chromium.launch({ executablePath: process.env.CHROMIUM_PATH, args: ['--enable-unsafe-swiftshader'] });

async function check(kind) {
  const intro = kind === 'intro';
  const page = await browser.newPage({ viewport: { width: 658, height: 320 }, isMobile: true, hasTouch: true,
    reducedMotion: intro ? 'no-preference' : 'reduce' });
  page.setDefaultTimeout(100000);
  const errors = [];
  page.on('pageerror', error => errors.push(error.message));
  page.on('response', res => { if (res.status() >= 400 && !res.url().endsWith('favicon.ico')) errors.push(res.url()); });
  const shot = name => page.screenshot({ path: out + '/scene-' + kind + '-' + name + '.png' });
  const one = selector => page.locator(selector).first();
  const tap = name => page.getByRole('button', { name, exact: true }).tap();
  const painted = selector => page.waitForFunction(sel => {
    const canvas = document.querySelector(sel);
    return canvas && canvas.getContext('2d').getImageData(0, 0, canvas.width, canvas.height).data.some(x => x);
  }, selector);
  const chooseDeck = page.getByRole('button', { name: /이 덱으로/ }).first();
  async function next(index) {
    const hand = '[data-gate-practice="' + index + '"] .melee-hand button';
    const story = '.gate-world-actions button:enabled, .gate-world-dialogue footer button';
    for (let i = 0; i < 42; i++) {
      await one(story + ', ' + hand + ', .gate-world-failure, .gate-practice-result').or(chooseDeck).first().waitFor();
      if (index === 5 ? await chooseDeck.isVisible() : await one(hand).isVisible()) return;
      if (await one(story).isVisible()) await one(story).evaluate(el => el.click());
      await page.waitForTimeout(230);
    }
    throw Error('Gate practice did not reach ' + index);
  }
  try {
    if (intro) {
      await page.goto(base.href + '?ego=0');
      await tap('세계 이야기');
      await tap('다음');
      await tap('다음');
      await painted('[data-beat=kiln]');
      await page.waitForTimeout(2100);
      await shot('market');
      await tap('다음');
      await painted('[data-beat=road]');
      await page.waitForTimeout(950);
      await shot('sentry');
      await tap('다음');
      await painted('.gate-rain canvas');
      await tap('이전 장면');
      await painted('[data-beat=road]');
      await tap('건너뛰기');
      await page.getByRole('button', { name: '세계 이야기', exact: true }).waitFor();
    } else {
      await page.goto(base.href + '?learn=1&ego=0&fighter=' + kind);
      const hero = kind === 'hero';
      const targets = hero ? ['가슴', '오른 어깨', '복부'] : ['복부', '복부', '가슴'];
      const turns = hero ? [
        [['wide', 1]], [['precise', 4], ['advance']],
        [['precise', 2], ['assist', 5], ['advance']], [['precise', 7], ['finisher']],
      ] : [
        [['shaftGuard', 4]], [['precise', 7], ['advance']],
        [['precise', 7], ['assist', 8], ['advance']], [['shaftGuard', 4], ['precise', 4], ['hookReap']],
      ];
      for (let index = 1; index <= turns.length; index++) {
        await next(index);
        if (index > 1) {
          if (index > 2) await one('.gate-precise-again').tap();
          await painted('.parry-reel canvas');
          assert.equal(await one('.parry-reel b').innerText(), targets[index - 2]);
          await shot('parry-' + index);
          if (index === 2) {
            await page.keyboard.press('Escape');
            await one('.gate-precise-again').tap();
          }
          await tap('알겠다');
        }
        for (const [card, zone] of turns[index - 1]) {
          await one('.melee-hand .k-' + card + ', .melee-technique.k-' + card).tap();
          if (zone !== undefined) await page.keyboard.press(String(zone + 1));
        }
        assert.match(await one('.gate-next-action').innerText(), /결정/);
        await one('button.melee-go').tap();
        await one('[data-gate-practice="' + index + '"]').waitFor({ state: 'detached' });
      }
      await next(5);
      await chooseDeck.tap();
      await page.getByRole('button', { name: '들어간다' }).waitFor();
    }
    assert.deepEqual(errors, []);
    console.log(kind, 'OK');
  } catch (e) {
    await shot('error');
    console.error(errors, (await page.locator('body').innerText()).slice(-380));
    throw e;
  } finally { await page.close(); }
}

try {
  for (const part of ['intro', 'hero', 'liv']) {
    if (!process.env.QA_ONLY || process.env.QA_ONLY === part) await check(part);
  }
} finally { await browser.close(); }
