// Same built preview and Playwright environment as qa-melee-lessons.mjs.
import assert from 'node:assert/strict';
import { mkdir } from 'node:fs/promises';
import { pathToFileURL } from 'node:url';

const { chromium } = await import(process.env.PLAYWRIGHT_MODULE ? pathToFileURL(process.env.PLAYWRIGHT_MODULE).href : 'playwright');
const out = process.env.QA_OUT || '/tmp/melee-lessons';
await mkdir(out, { recursive: true });
const base = new URL('melee.html', process.env.BASE_URL || 'http://127.0.0.1:4176/');
const browser = await chromium.launch({ executablePath: process.env.CHROMIUM_PATH, args: ['--enable-unsafe-swiftshader'] });
try {
  for (const fighter of ['liv', 'hero']) {
    const page = await browser.newPage({ viewport: { width: fighter === 'liv' ? 658 : 568, height: 320 }, isMobile: true, hasTouch: true, reducedMotion: 'reduce' });
    page.setDefaultTimeout(90000);
    const errors = [];
    page.on('pageerror', e => errors.push(e.message));
    page.on('response', r => { if (r.status() >= 400 && !r.url().endsWith('favicon.ico')) errors.push(r.url()); });
    const shot = label => page.screenshot({ path: out + '/gate-' + fighter + '-' + label + '.png' });
    const control = selector => page.locator(selector).first();
    const guide = control('.gate-next-action');
    const submit = () => control('.melee-go').tap();
    const deck = page.getByRole('button', { name: /이 덱으로/ }).first();
    async function reach(i) {
      const hand = control('[data-gate-practice="' + i + '"] .melee-hand button');
      const next = control('.gate-world-actions button:enabled');
      for (let step = 0; step < 14; step++) {
        await hand.or(next).or(deck).first().waitFor();
        if (await hand.isVisible() || await deck.isVisible()) return;
        await next.tap();
        await page.waitForTimeout(250);
      }
      assert.fail('scene ' + i);
    }
    try {
      await page.goto(base.href + '?learn=1&ego=0&fighter=' + fighter);
      const cards = fighter === 'hero'
        ? [['wide'], ['precise', 'advance'], ['precise', 'assist', 'advance'], ['precise', 'finisher']]
        : [['shaftGuard'], ['precise', 'advance'], ['precise', 'assist', 'advance'], ['shaftGuard', 'precise', 'hookReap']];
      for (const [index, turn] of cards.entries()) {
        const i = index + 1;
        await reach(i);
        if (i === 2) await control('.gate-precise-lesson button').tap();
        await guide.waitFor();
        await shot('step' + i);
        if (fighter === 'hero' && i === 2) {
          await control('.k-precise').tap();
          await submit();
          await control('.gate-missed').waitFor();
          assert.match(await control('.gate-missed').innerText(), /피해 없이 방어.*돌파 예약/);
          await shot('retry');
          const retry = page.getByRole('button', { name: '이 장면 다시' });
          const contrast = await retry.evaluate(button => {
            const style = getComputedStyle(button);
            const luminance = color => color.match(/\d+/g).slice(0, 3).map(Number).reduce((sum, channel, i) => {
              const c = channel / 255;
              return sum + [0.2126, 0.7152, 0.0722][i] * (c <= 0.04045 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4);
            }, 0);
            const a = luminance(style.color), b = luminance(style.backgroundColor);
            return (Math.max(a, b) + 0.05) / (Math.min(a, b) + 0.05);
          });
          assert.ok(contrast >= 4.5, 'readable retry text');
          await retry.tap();
          await guide.waitFor();
        }
        for (const kind of turn) {
          const card = control('.gate-planner .k-' + kind);
          assert.equal(await card.getAttribute('aria-describedby'), 'gate-step', kind);
          if (i === 4 && kind === 'precise') {
            await control('.gate-guide-details summary').tap();
            assert.ok(await guide.isVisible());
          }
          await card.tap();
          assert.equal(await control('.gate-guide-details').getAttribute('open'), null);
          if (await guide.getAttribute('data-step') === 'adjust') {
            // Liv's last exercise combines two cards on the chest. Tap the body at
            // the first card's real position, not a keyboard shortcut or a fixed pixel.
            assert.equal(kind, 'precise');
            assert.match(await guide.innerText(), /가슴/);
            await shot('adjust');
            const marker = await control('.melee-marker[aria-label^="가슴의 자루"]').boundingBox();
            await page.touchscreen.tap(marker.x + marker.width / 2, marker.y + marker.height / 2);
          }
        }
        assert.equal(await guide.getAttribute('data-step'), 'ready', await guide.innerText());
        if (i === 3) {
          assert.ok(await control('.gate-guide').evaluate(panel => panel.scrollHeight <= panel.clientHeight + 1),
            'the two-arrow exercise must leave the help controls visible');
        }
        await shot('ready' + i);
        await submit();
        const receipt = control('.gate-world-chapter strong');
        await receipt.waitFor();
        console.log(fighter, i, await receipt.innerText());
        if (i === 1) assert.match(await receipt.innerText(), fighter === 'hero' ? /1발/ : /3발/);
        if (i === 2) await shot('receipt');
      }
      await reach(5);
      assert.match(await control('.deck-mode-note').innerText(), /직접 배치/);
      await shot('deck');
      await deck.tap();
      await page.getByRole('button', { name: '들어간다' }).waitFor();
      assert.deepEqual(errors, []);
    } catch (error) {
      await shot('error');
      console.log(errors, (await page.locator('body').innerText()).slice(-290));
      throw error;
    } finally { await page.close(); }
  }
} finally { await browser.close(); }
