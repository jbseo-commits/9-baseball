import { afterFight, freePostern, leaveFight, meetYeon, playGateFights } from './qa-melee-order-story.mjs';
import { previewStoragePrefix } from '../src/melee/storage-scope.js';
// Mobile smoke against the built preview. Run with the same environment as qa-melee-modes.mjs.
import { mkdir } from 'node:fs/promises';
import { pathToFileURL } from 'node:url';
import assert from 'node:assert/strict';
const { chromium } = await import(process.env.PLAYWRIGHT_MODULE ? pathToFileURL(process.env.PLAYWRIGHT_MODULE).href : 'playwright');
const out = process.env.QA_OUT || '/tmp/melee-lessons';
await mkdir(out, { recursive: true });
const base = new URL('melee.html', process.env.BASE_URL || 'http://127.0.0.1:4176/');
const prefix = previewStoragePrefix(new URL(base).pathname);
const browser = await chromium.launch({ executablePath: process.env.CHROMIUM_PATH, args: ['--enable-unsafe-swiftshader'] });
try {
  for (const [fighter, order, result, width] of [['hero', '몸부터 지켜', '거부 · 오만', 568], ['liv', '괜찮아, 쳐', '따름', 658]]) {
    if (process.env.QA_ONLY && process.env.QA_ONLY !== fighter) continue;
    const page = await browser.newPage({ viewport: { width, height: 320 }, isMobile: true, hasTouch: true, reducedMotion: 'reduce' });
    page.setDefaultTimeout(100000);
    const errors = [];
    page.on('pageerror', e => errors.push(e.message));
    page.on('response', r => { if (r.status() >= 400 && !r.url().endsWith('favicon.ico')) errors.push(r.url()); });
    const dialog = page.locator('dialog.order-lesson[open]');
    const tap = name => dialog.getByRole('button', { name, exact: true }).tap();
    const shot = async (label, scrolls = false) => {
      await dialog.waitFor();
      await page.evaluate(() => document.fonts.ready);
      await page.waitForTimeout(250);
      await page.screenshot({ path: out + '/lesson-' + fighter + '-' + label + '.png' });
      assert.ok(await dialog.evaluate((d, scrolls) => (scrolls || d.scrollHeight <= d.clientHeight) && d.scrollWidth <= d.clientWidth &&
        [...d.querySelectorAll('button')].every(button => {
          const b = button.getBoundingClientRect();
          return b.height >= 44 && b.right <= innerWidth && b.left >= 0 && (scrolls || (b.bottom <= innerHeight && b.top >= 0));
        }), scrolls), label);
    };
    await page.goto(base.href + '?learn=1&ego=1&fighter=' + fighter);
    await meetYeon(page, fighter === 'liv' ? 'water' : 'knock');
    await shot('warning');
    assert.equal(await dialog.locator('.order-choices').count(), 0);
    await tap('왼 어깨, 조심해!');
    await shot('heard');
    assert.match(await dialog.innerText(), /머릿속/);
    assert.match(await dialog.innerText(), fighter === 'liv' ? /물병/ : /문을 두드리게/);
    await tap('나를 믿어도 되겠어?');
    await shot('start');
    await tap('도움말');
    await shot('help');
    assert.match(await dialog.innerText(), /나만 봐요.*맞는 말/s);
    await page.keyboard.press('Escape');
    await dialog.locator('.order-choices').waitFor();
    await page.waitForTimeout(4300);
    assert.match(await dialog.innerText(), /나만 보이는 화살/);
    await tap(order);
    const bar = page.locator('.ego-bar');
    await bar.getByText('1번째 싸움 1/2').waitFor();
    assert.equal(await bar.getByRole('button', { name: order }).getAttribute('aria-pressed'), 'true');
    await bar.getByText('1번째 싸움 2/2').waitFor();
    await page.screenshot({ path: out + '/lesson-' + fighter + '-automatic.png' });
    const reports = dialog.locator('.order-report');
    const sizes = [[width, 320], [390, 844], [844, 390], [320, 568]];
    const report = async fight => {
      assert.equal(await page.locator('.melee-turn, .melee-hand, .ego-stir, .ego-orders').count(), 0);
      if (fight < 3) {
        assert.equal(await reports.count(), 2);
        assert.match(await dialog.innerText(), /신뢰 \d+%/);
        assert.equal(await dialog.locator('.twin-pulse').count(), 1);
      }
      await shot('after' + (fight + 1));
      await page.setViewportSize({ width: sizes[fight][0], height: sizes[fight][1] });
      await shot('after' + (fight + 1) + '-turned');
    };
    await afterFight(page, 0, report);
    await dialog.getByText('자세히 보기').tap(); // 한 문장 아래에 접혀 있다
    assert.ok(await reports.first().isVisible());
    assert.ok((await reports.first().textContent()).includes(result));
    assert.match(await reports.first().textContent(), fighter === 'hero' ? /[+]5%p/ : /[+]15%p/);
    await leaveFight(page, dialog, 0);
    // 권한 지시를 따라 네 싸움을 끝까지: 신뢰는 이어지고, 마지막 한 합만 하나가 된다
    let united = false;
    const watch = page.locator('.ego-sync .twin-pulse[data-one]').waitFor({ timeout: 300000 }).then(() => { united = true; }, () => {});
    await playGateFights(page, { from: 1, onAfter: report, onScene: shot, stop: true });
    await watch;
    assert.ok(united, 'the last exchange joins both pulses');
    assert.match(await dialog.locator('.order-parted').innerText(), /잠깐 같이 뛰었다/);
    await page.setViewportSize({ width, height: 320 });
    await tap(fighter === 'liv' ? '나루가 누구야?' : '그 박자, 어떻게 알았어?');
    await shot('memory');
    assert.match(await dialog.innerText(), /적혀 있어요/);
    await tap('대화로 돌아가기');
    await tap('네 싸움 돌아보기');
    await shot('replay', true);
    assert.equal(await reports.count(), 8);
    assert.match(await reports.last().innerText(), /합일/);
    await page.setViewportSize({ width: 390, height: 844 });
    await shot('replay-portrait', true);
    await tap('대화로 돌아가기');
    await shot('finish-portrait');
    await tap('다시 연습');
    await dialog.getByText(/나만 보이는 화살/).waitFor();
    assert.ok((await dialog.locator('.order-compare').innerText()).includes(order));
    for (const [w, h] of [[390, 844], [1280, 720]]) {
      await page.setViewportSize({ width: w, height: h });
      await shot('repeat-' + w);
    }
    await page.setViewportSize({ width, height: 320 });
    await tap('캐릭터 선택');
    await page.getByRole('button', { name: /에고 튜토리얼/ }).tap();
    await meetYeon(page, fighter === 'liv' ? 'water' : 'knock');
    await dialog.waitFor();
    assert.equal(await dialog.locator('.order-compare').count(), 0);
    await tap('바로 싸우기');
    await tap(order);
    // Issue the second instruction while the first exchange is playing.
    // The buttons must not move when the tell goes away.
    const free = bar.getByRole('button', { name: '네가 정해' });
    const beforePlay = await free.boundingBox();
    await page.locator('.melee-root.is-playing .ego-orders').waitFor();
    const duringPlay = await free.boundingBox();
    assert.ok(Math.abs(beforePlay.y - duringPlay.y) < 1, 'stable buttons while the tell disappears');
    await free.tap();
    await afterFight(page, 0);
    assert.ok((await reports.first().textContent()).includes(order));
    assert.match(await reports.nth(1).textContent(), /네가 정해/);
    await leaveFight(page, dialog, 0);
    await playGateFights(page, { from: 1, pick: () => '네가 정해' });
    await freePostern(page);
    // 1장을 마치면 2장 모닥불이 이어진다. 새로고침해도 같은 밤이고, 건너뛰면 예전처럼 덱을 고른다 (끝까지는 qa-melee-night)
    await page.locator('.camp-night[data-scene=pile]').waitFor();
    assert.equal(new URL(page.url()).searchParams.get('learn'), '2');
    await page.reload();
    await page.locator('.camp-night[data-scene=pile]').waitFor();
    await page.getByRole('button', { name: '건너뛰고 덱 고르기' }).tap();
    await page.locator('.deck-mode-note').filter({ hasText: /에고.*덱은 내가.*카드 배치는 동료가/ }).waitFor();
    await page.screenshot({ path: out + '/lesson-' + fighter + '-deck.png' });
    await page.getByRole('button', { name: /이 덱으로/ }).first().tap();
    await page.getByRole('button', { name: '들어간다' }).waitFor();
    assert.ok(!new URL(page.url()).searchParams.has('learn'));
    const key = prefix + 'melee:deck-run:v1:' + fighter;
    const snapshot = () => page.evaluate(([k, prefix]) => [k, k + ':ego', prefix + 'melee:gate-prologue:v1:' + k.split(':').at(-1)].map(s => localStorage.getItem(s)), [key, prefix]);
    const story = () => page.evaluate(k => JSON.parse(localStorage.getItem(k)), prefix + 'melee:ego-prologue:v1:' + fighter);
    const memory = await story();
    assert.deepEqual(memory, { response: fighter === 'liv' ? 'water' : 'knock', echo: fighter === 'liv' ? 'held' : 'refused' });
    const passage = page.locator('dialog.gate-passage');
    assert.match(await passage.innerText(), fighter === 'liv' ? /물병/ : /똑/);
    await passage.locator('.passage-next').tap();
    await passage.locator('.passage-next').tap();
    assert.match(await passage.innerText(), fighter === 'liv' ? /아까 그 박자/ : /고집부릴까/);
    const before = await snapshot();
    assert.ok(!before[0] && before[1] && !before[2]);
    await page.goto(base.href + '?learn=1&ego=1&fighter=' + fighter);
    await meetYeon(page, fighter === 'liv' ? 'water' : 'knock');
    await page.setViewportSize({ width: 390, height: 844 });
    await shot('warning-portrait');
    await tap('왼 어깨, 조심해!');
    await shot('heard-portrait');
    await tap('화살은 내가 볼게.');
    await shot('agree-portrait');
    await tap('네가 정해');
    await afterFight(page, 0);
    await shot('free');
    assert.match(await dialog.textContent(), /맞는 말은/);
    await leaveFight(page, dialog, 0);
    await playGateFights(page, { from: 1, pick: () => '네가 정해' });
    await freePostern(page);
    await page.getByRole('button', { name: '들어간다' }).waitFor();
    assert.deepEqual(await snapshot(), before);
    assert.deepEqual(await story(), memory);
    assert.deepEqual(errors, []);
    console.log(fighter, 'four fights with carried trust, one united exchange, order change, free, retry, roster, choose deck, resume unchanged');
    await page.close();
  }
} finally { await browser.close(); }
