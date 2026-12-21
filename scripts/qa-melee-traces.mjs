import { readGateLines } from './qa-melee-order-story.mjs';
// Built preview only. Exercise both inspection orders, native dialog focus,
// short-screen framing and the ordinary-stage fallback without engine hooks.
import assert from 'node:assert/strict';
import { mkdir } from 'node:fs/promises';
import { pathToFileURL } from 'node:url';
import { decodePNG } from './lib/png.mjs';

const { chromium } = await import(process.env.PLAYWRIGHT_MODULE ? pathToFileURL(process.env.PLAYWRIGHT_MODULE).href : 'playwright');
const out = process.env.QA_OUT || '/tmp/melee-traces';
await mkdir(out, { recursive: true });
const base = new URL('melee.html', process.env.BASE_URL || 'http://127.0.0.1:4176/');
const browser = await chromium.launch({ executablePath: process.env.CHROMIUM_PATH, args: ['--enable-unsafe-swiftshader'] });
const absent = !!process.env.QA_MISSING;
assert.ok(!absent || !process.env.QA_DOOR_REENTRY, 'Test failed and pending image requests separately');
const errors = [];
const matrix = (process.env.QA_DIMENSIONS || '320x568 568x320 390x844 658x320 844x390 1280x720')
  .split(' ').map(pair => pair.split('x').map(Number));
try {
  for (const fighter of ['hero', 'liv']) {
    if (process.env.QA_ONLY && process.env.QA_ONLY !== fighter) continue;
    const page = await browser.newPage({ viewport: { width: matrix[0][0], height: matrix[0][1] },
      isMobile: true, hasTouch: true, reducedMotion: 'reduce' });
    page.setDefaultTimeout(60000);
    page.on('pageerror', error => errors.push(error.message));
    page.on('response', response => {
      if (response.status() >= 400 && !response.url().endsWith('favicon.ico')) errors.push(response.url());
    });
    if (absent) await page.route(/(?:gate-traces|yeon-at-door).*\.png/, route => route.abort());
    const picture = page.locator('.gate-world-view');
    const dialog = page.locator('.gate-world-dialogue');
    const enabled = page.locator('.gate-world-actions button:enabled').first();
    if (process.env.QA_DOOR_REENTRY) {
      // Re-enter while Pixi is waiting for the optional insert from the
      // first visit. Loading the same image again must not invalidate it.
      await page.clock.install();
      const door = /yeon-at-door.*\.png/;
      let resume;
      const hold = new Promise(resolve => { resume = resolve; });
      let requests = 0;
      await page.route(door, async route => {
        requests++;
        await hold;
        await route.continue();
      });
      try {
        await page.goto(base.href + '?map=1&ego=0&fighter=' + fighter);
        const enter = page.getByRole('button', { name: /프롤로그$/ });
        await enter.tap();
        await enabled.waitFor();
        assert.equal(requests, 1);
        await page.getByRole('button', { name: '지도', exact: true }).tap();
        await enter.tap();
        await enabled.waitFor();
        const loaded = page.waitForResponse(door);
        resume();
        assert.equal((await loaded).ok(), true);
        assert.equal(requests, 1);
      } finally { resume(); }
    } else {
      await page.goto(base.href + '?learn=1&ego=0&fighter=' + fighter);
    }
    const snap = label => page.screenshot({ path: out + '/' + fighter + '-' + label + '.png' });
    const click = selector => page.locator(selector).first().evaluate(button => button.click());
    const inspect = async (id, w, h) => {
      await page.setViewportSize({ width: w, height: h });
      await page.evaluate(async () => {
        await document.fonts.ready;
        await new Promise(resolve => requestAnimationFrame(() => requestAnimationFrame(resolve)));
      });
      const issues = await dialog.evaluate(node => {
        const result = [];
        const $ = s => document.querySelector(s);
        const rect = s => $(s).getBoundingClientRect();
        const view = rect('.gate-world-view');
        const h = rect('.gate-world-header');
        const d = node.getBoundingClientRect();
        const poster = $('.gate-inspection-frame');
        if (poster) {
          const p = poster.getBoundingClientRect();
          if (p.right + 1 < view.right || p.bottom + 1 < view.bottom || p.top > view.top + 1 || p.left > view.left + 1) result.push('picture edge');
        }
        if (node.scrollWidth-node.clientWidth > 1) result.push('dialogue too wide');
        if (node.scrollHeight-node.clientHeight > 1) result.push('dialogue scrolls ' + (node.scrollHeight-node.clientHeight));
        if (view.height < 110 || view.width < 188) result.push('picture too small');
        if (h.bottom > view.top+1 || (view.bottom > d.top+1 && view.right > d.left+1)) result.push('picture obstructed');
        // Replaying from the map keeps its canvas inside a hidden parent.
        const stages = [...document.querySelectorAll('canvas')].filter(c => c.getClientRects().length);
        if (stages.length !== 1 || !stages[0].closest('.gate-world-host')) result.push('stage count');
        for (const b of document.querySelectorAll('.gate-world-header button, .gate-world-actions button')) {
          const r = b.getBoundingClientRect();
          if (r.width < 44 || r.height < 44 || r.x < 0 || r.right > innerWidth+1 || r.y < 0 || r.bottom > innerHeight+1)
            result.push('bad button ' + b.innerText);
        }
        return result;
      });
      if (issues.length || process.env.QA_GALLERY || ['arrows','marks','door'].includes(id)) await snap(w + 'x' + h + '-' + id);
      if (issues.length) errors.push([fighter,id,w,h,issues]);
      console.log(fighter, id, w, h, ...issues);
    };
    try {
      for (let step = 0; step < 9; step++) {
        await enabled.waitFor();
        await readGateLines(page.locator('.gate-world'));
        const id = await page.locator('.gate-world').getAttribute('data-gate-scene');
        const object = ['arrows', 'marks'].includes(id);
        if (object) {
          assert.equal(await page.locator('.gate-object-action').count(), 0);
          if (absent) {
            assert.ok(await picture.isVisible());
            assert.equal(await page.locator('.gate-inspection-frame').count(), 0);
          } else {
            await page.locator('[data-art="' + id + '"] .gate-trace-hand').waitFor();
            assert.equal(await page.locator('.gate-trace-hand').getAttribute('data-object'), fighter + '-' + id);
          }
        }
        if (step === 0 || object || process.env.QA_GALLERY) {
          for (const [w,h] of matrix) await inspect(id, w, h);
        } else await inspect(id, matrix[0][0], matrix[0][1]);
        if (object && step === 4) {
          assert.equal(await page.locator('.gate-world-actions button').count(), 1);
          const button = page.getByRole('button', { name: '기억 2', exact: true });
          await button.tap();
          const memory = page.getByRole('dialog', { name: '내가 직접 본 것' });
          await memory.waitFor();
          assert.equal(await memory.locator('li').count(), 2);
          assert.ok(await memory.evaluate(d => d.matches(':modal') && d.contains(document.activeElement)));
          await snap('journal');
          await page.keyboard.press('Escape');
          await memory.waitFor({ state: 'hidden' });
          assert.ok(await button.evaluate(b => document.activeElement === b));
        }
        if (id === 'exchange-0') break;
        const next = id === 'courtyard' ? (fighter === 'hero' ? 3 : 2) :
          (object && step === 3) || (id === 'door' && fighter === 'liv') ? 2 : 1;
        // Exercise changes both under a fully opaque inspection and
        // during the following shot. The latter should settle immediately.
        const changeMotion = process.env.QA_SWITCH_MOTION && object;
        const closeUp = process.env.QA_DOOR_REENTRY && id === 'answer';
        if (changeMotion || closeUp) await page.emulateMedia({ reducedMotion: 'no-preference' });
        if (closeUp) await page.clock.pauseAt(new Date(await page.evaluate(() => Date.now() + 1000)));
        await click('.gate-world-actions button:nth-child(' + next + ')');
        await page.waitForFunction(current => document.querySelector('.gate-world')?.dataset.gateScene !== current, id);
        if (closeUp) {
          // A silent fallback can pass a pageerror check. Look for the actual
          // cheek highlights in a browser capture at contact, then skip.
          try {
            for (const ms of [32, 700, 700, 700, 610]) await page.clock.fastForward(ms);
            const { data } = decodePNG(await snap('door-after-reentry'));
            let lit = 0;
            for (let i = 0; i < data.length; i += 4)
              if (data[i] === 243 && data[i+1] === 170 && data[i+2] === 111) lit++;
            assert.ok(lit > 200, 'missing door close-up on the second visit');
            await click('.gate-world-dialogue footer button');
          } finally {
            await page.clock.resume();
            await page.emulateMedia({ reducedMotion: 'reduce' });
          }
        }
        if (changeMotion) {
          await page.waitForTimeout(180);
          assert.equal(await dialog.getAttribute('aria-busy'), 'true');
          await page.emulateMedia({ reducedMotion: 'reduce' });
          await page.waitForFunction(() => document.querySelector('.gate-world-dialogue')?.getAttribute('aria-busy') === 'false', undefined, { timeout: 750 });
        }
      }
      assert.equal(await page.locator('.gate-world').getAttribute('data-gate-scene'), 'exchange-0');
    } catch (e) {
      await snap('error');
      throw e;
    } finally { await page.close(); }
  }
  assert.deepEqual(errors, []);
} finally { await browser.close(); }
