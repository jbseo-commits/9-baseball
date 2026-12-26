import { readGateLines } from './qa-melee-order-story.mjs';
// Same built preview and Playwright environment as qa-melee-lessons.mjs.
import assert from 'node:assert/strict';
import { mkdir } from 'node:fs/promises';
import { pathToFileURL } from 'node:url';

const { chromium } = await import(process.env.PLAYWRIGHT_MODULE ? pathToFileURL(process.env.PLAYWRIGHT_MODULE).href : 'playwright');
const out = process.env.QA_OUT || '/tmp/melee-lessons';
await mkdir(out, { recursive: true });
const base = new URL('melee.html', process.env.BASE_URL || 'http://127.0.0.1:4176/');
const browser = await chromium.launch({ executablePath: process.env.CHROMIUM_PATH, args: ['--enable-unsafe-swiftshader'] });
const portrait = !!process.env.QA_GATE_PORTRAIT;
try {
  for (const fighter of ['liv', 'hero']) {
    if (process.env.QA_ONLY && process.env.QA_ONLY !== fighter) continue;
    const viewport = portrait ? (fighter === 'liv' ? { width: 390, height: 844 } : { width: 320, height: 568 })
      : { width: fighter === 'liv' ? 658 : 568, height: 320 };
    const page = await browser.newPage({ viewport, isMobile: true, hasTouch: true, reducedMotion: 'reduce' });
    page.setDefaultTimeout(90000);
    const errors = [];
    page.on('pageerror', e => errors.push(e.message));
    page.on('response', r => { if (r.status() >= 400 && !r.url().endsWith('favicon.ico')) errors.push(r.url()); });
    const shot = label => page.screenshot({ path: out + '/gate-' + fighter + '-' + label + '.png' });
    const control = selector => page.locator(selector).first();
    const guide = control('.gate-next-action');
    const submit = () => control('.melee-go').tap();
    async function inspect(label) {
      await page.evaluate(() => document.fonts.ready);
      await shot(label);
      const issues = await page.evaluate(() => {
        const issues = [];
        const all = sel => [...document.querySelectorAll(sel)];
        const bounds = el => el.getBoundingClientRect();
        const collides = (a, b) => a.left < b.right && b.left < a.right && a.top < b.bottom && b.top < a.bottom;
        const selectors = ['.gate-volley', '.gate-guide', '.gate-planner', '.gate-proximity', '.gate-options', '.gate-watch .melee-hp'];
        const parts = all(selectors.join(','));
        const board = document.querySelector('.is-gate-practice');
        const reach = parseFloat(board.style.getPropertyValue('--gate-reach'));
        const hand = bounds(board.querySelector('.gate-planner'));
        if (innerWidth > innerHeight && !(hand.left >= reach - 1)) issues.push('hand over target · ' + hand.left + ' / ' + reach);
        for (const [i, part] of parts.entries()) {
          const a = bounds(part);
          if (a.left < -1 || a.right > innerWidth + 1 || a.top < 0 || a.bottom > innerHeight + 1) issues.push('offscreen ' + part.className);
          for (const other of parts.slice(i+1))
            if (collides(a, bounds(other))) issues.push(part.className + ' covers ' + other.className);
        }
        for (const item of all('.gate-guide button, .gate-guide summary, .gate-planner button, .gate-options')) {
          const b = bounds(item);
          if (b.height < 43.9) issues.push('small ' + item.innerText);
          if (item.closest('.gate-guide') && b.bottom > bounds(item.closest('.gate-guide')).bottom + 1)
            issues.push('clipped ' + item.innerText);
        }
        for (const card of all('.gate-planner .melee-card')) {
          const name = bounds(card.querySelector('strong'));
          for (const icon of card.querySelectorAll('.melee-cost,.melee-card-on,.melee-card-art'))
            if (collides(name, bounds(icon))) issues.push('name ' + card.dataset.source);
          if (card.scrollHeight > card.clientHeight + 1 || card.querySelector('strong').scrollWidth > card.clientWidth + 1)
            issues.push('overflow ' + card.dataset.source);
        }
        return issues;
      });
      if (issues.length) {
        console.log(fighter, label, issues);
        errors.push({ label, issues });
      }
    }
    const deck = page.getByRole('button', { name: /이 덱으로/ }).first();
    const night = page.locator('.camp-night[data-scene=pile]'); // 1장 뒤의 2장. 끝까지는 qa-melee-night이 본다
    async function reach(i) {
      const hand = control('[data-gate-practice="' + i + '"] .melee-hand button');
      const next = control('.gate-world-actions button:enabled');
      for (let step = 0; step < 14; step++) {
        await hand.or(next).or(deck).or(night).first().waitFor();
        if (await night.isVisible()) { await page.getByRole('button', { name: '건너뛰고 덱 고르기' }).tap(); await deck.waitFor(); }
        if (await hand.isVisible() || await deck.isVisible()) return;
        await readGateLines(control('.gate-world'));
        const scene = await control('.gate-world').getAttribute('data-gate-scene');
        if (process.env.QA_GATE_GALLERY) {
          await page.evaluate(() => document.fonts.ready);
          await shot('story-' + scene);
          const gap = await control('.gate-world-dialogue').evaluate(box => {
            const actions = box.querySelector('.gate-world-actions');
            return Math.round(box.getBoundingClientRect().bottom - actions.getBoundingClientRect().bottom);
          });
          console.log(fighter, scene, 'action margin', gap);
        }
        if (fighter === 'liv' && ['courtyard','arrows','door'].includes(scene))
          await page.locator('.gate-world-actions button').nth(1).tap();
        else await next.tap();
        await page.waitForTimeout(250);
      }
      assert.fail('scene ' + i);
    }
    try {
      await page.goto(base.href + '?learn=1&ego=0&fighter=' + fighter);
      const cards = fighter === 'hero'
        ? [['wide'], ['precise', 'advance'], ['precise', 'assist', 'advance'], ['precise', 'cut', 'ironPoint'], ['precise', 'finisher']]
        : [['shaftGuard'], ['precise', 'advance'], ['precise', 'wide', 'advance'], ['shaftGuard', 'precise', 'hookReap'], ['precise', 'finisher']];
      for (const [index, turn] of cards.entries()) {
        const i = index + 1;
        await reach(i);
        if (i === 2) {
          await control('.gate-precise-lesson').waitFor();
          await shot('precise');
          await control('.gate-precise-lesson button').tap();
        }
        await guide.waitFor();
        await inspect('step' + i);
        if (i === 1) {
          const volley = control('.gate-volley');
          assert.match(await volley.innerText(), fighter === 'hero' ? /1발 · 위쪽 세 칸 중 한 곳/ : /3발 · 머리 → 오른팔 → 복부/);
          assert.match(await volley.innerText(), /전체 예상 피해/);
          await control('.gate-options').tap();
          const menu = control('.gate-watch dialog[open]');
          await menu.waitFor();
          const speed = menu.getByTitle('전투 속도 전환');
          const original = await speed.innerText();
          await speed.tap();
          assert.notEqual(await speed.innerText(), original);
          await speed.tap();
          await shot('menu');
          await menu.getByRole('button', { name: '연습으로 돌아가기' }).tap();
        }
        if (fighter === 'hero' && i === 2) {
          await control('.k-precise').tap();
          await submit();
          await control('.gate-missed').waitFor();
          assert.match(await control('.gate-missed').innerText(), /피해 없이 방어/);
          assert.match(await control('#gate-remedy').innerText(), /빠진 카드는 ‘돌파’/);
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
        if (fighter === 'liv' && i === 3) {
          const hp = control('.gate-watch .melee-hp.s-hero .melee-hp-bar span');
          const health = await hp.innerText();
          await control('.k-precise').tap();
          await control('.k-advance').tap();
          await submit();
          const dialog = control('dialog.gate-practice-result[open]');
          await dialog.waitFor();
          assert.match(await dialog.innerText(), /오른다리 피격 · 피해 9/);
          assert.match(await dialog.innerText(), /넓은 가드/);
          assert.ok(await dialog.evaluate(el => el.clientHeight >= el.scrollHeight-1 &&
            el.clientWidth >= el.scrollWidth-1 && el.contains(document.activeElement)));
          await dialog.locator('img').evaluateAll(images => Promise.all(images.map(i => i.decode())));
          assert.equal(await dialog.locator('img').count(), 2);
          await shot('wounded');
          if (portrait) await page.keyboard.press('Escape');
          else await dialog.getByRole('button', { name: '이 장면 다시' }).tap();
          await guide.waitFor();
          assert.equal(await hp.innerText(), health);
          assert.equal(await control('.gate-proximity b').innerText(), '중거리');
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
          if (i === 4 && fighter === 'liv' && kind === 'precise') {
            assert.match(await guide.innerText(), /가시 휩쓸기/);
            await inspect('split');
            if (!portrait) {
              // The automatic abdominal catch and a voluntary shift onto
              // the chest should both allow the same real follow-up.
              const marker = await control('.melee-marker[aria-label^="가슴의 자루"]').boundingBox();
              await page.touchscreen.tap(marker.x + marker.width / 2, marker.y + marker.height / 2);
              await inspect('stacked');
            }
          }
        }
        assert.equal(await guide.getAttribute('data-step'), 'ready', await guide.innerText());
        if (i === 3) {
          assert.ok(await control('.gate-guide').evaluate(panel => panel.scrollHeight <= panel.clientHeight + 1),
            'the two-arrow exercise must leave the help controls visible');
        }
        await inspect('ready' + i);
        await submit();
        const receipt = control('.gate-world-chapter strong');
        await receipt.waitFor();
        console.log(fighter, i, await receipt.innerText());
        if (i === 1) assert.match(await receipt.innerText(), fighter === 'hero' ? /화살을 막았다/ : /3발을 막았다/);
        if (i === 2) await shot('receipt');
      }
      await reach(6);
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
