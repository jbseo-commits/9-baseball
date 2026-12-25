// Mobile game flows on a production build. Every story uses its own browser
// profile. Only the starting HP of a loss fixture is altered, not its result.
import { mkdir } from 'node:fs/promises';
import { pathToFileURL } from 'node:url';
import assert from 'node:assert/strict';
import { previewStoragePrefix } from '../src/melee/storage-scope.js';

const { chromium } = await import(process.env.PLAYWRIGHT_MODULE ? pathToFileURL(process.env.PLAYWRIGHT_MODULE).href : 'playwright');
const out = process.env.QA_OUT || '/tmp/melee-two-voices';
const base = new URL('melee.html', process.env.BASE_URL || 'http://127.0.0.1:4176/');
const prefix = previewStoragePrefix(base.pathname);
const browser = await chromium.launch({ executablePath:process.env.CHROMIUM_PATH, args:['--enable-unsafe-swiftshader'] });
await mkdir(out, { recursive:true });
async function check(fighter, route) {
  const liv = fighter === 'liv';
  const page = await browser.newPage({ isMobile:true, hasTouch:true, viewport:{ width:780, height:360 } });
  const errors = [];
  page.setDefaultTimeout(55000);
  page.on('pageerror', e => { errors.push(e.message); console.error(e.message); });
  page.on('response', r => { if (r.status() >= 400 && !r.url().endsWith('favicon.ico')) errors.push(r.url()); });
  const go = query => page.goto(base.href + '?fighter=' + fighter + '&' + query);
  const one = selector => page.locator(selector).first();
  const tap = name => page.getByRole('button', { name, exact:true }).first().tap();
  const shot = name => page.screenshot({ path:out + '/' + fighter + '-' + route + '-' + name + '.png' });
  const read = k => page.evaluate(k => JSON.parse(localStorage.getItem(k)), k);
  const runKey = prefix + 'melee:deck-run:v1:' + fighter;
  const memKey = prefix + 'melee:hearth:v1:' + fighter;
  const inspect = async () => {
    await one('.highlight-open').tap();
    const link = one('.highlight-actions a');
    await link.waitFor();
    const download = page.waitForEvent('download');
    await link.tap();
    const file = await download;
    console.log(fighter,route, file.suggestedFilename());
    await file.saveAs(out + '/' + route + '-' + file.suggestedFilename());
    await page.waitForTimeout(570);
    await shot('highlight');
    await page.locator('.highlight-card').getByRole('button', { name:'닫기' }).tap();
  };
  try {
    if (route === 'intro') {
      await go('ego=1');
      await tap('게임 시작');
      await page.setViewportSize({ width:390, height:720 });
      await one('.clash-shot > canvas').waitFor();
      await page.waitForTimeout(540);
      await shot('ready');
      await tap(liv ? '괜찮아, 쳐' : '몸부터 지켜');
      await one('.ego-rupture').waitFor();
      await page.waitForTimeout(360);
      assert.ok(await one('.ego-rupture .ego-bubble').evaluate(p => {
        const crop = p.parentElement.getBoundingClientRect();
        const text = p.getBoundingClientRect();
        return text.top >= crop.top && text.bottom <= crop.bottom && text.left >= 0 && text.right <= innerWidth;
      }), 'the entire refusal must fit inside the cut-in');
      await shot('refuse');
      await one('.first-clash[data-phase=catch]').waitFor();
      await shot('contact');
      await page.setViewportSize({ width:658, height:320 });
      await one('.first-clash[data-phase=answer]').waitFor();
      await page.waitForTimeout(1400);
      await shot('reply');
      await one('.clash-story').tap();
      await tap('건너뛰기');
      await one('.premiere-roster[data-fighter=' + fighter + ']').waitFor();
      // Try the other mode without replaying the five shared scenes.
      await go('ego=0');
      await tap('게임 시작');
      await tap(liv ? '넓은 가드' : '정밀 받기');
      await one('.first-clash[data-phase=answer]').waitFor();
      await shot('manual');
      await one('.clash-story').tap();
      await one('.world-intro[data-slide="4"]').waitFor();
      await one('.world-cut-next').tap();
      await one('.premiere-roster').waitFor();
    } else if (route === 'nine') {
      await go('finalDeck=' + fighter);
      await one('.recommended-hand li strong').waitFor({ state:'attached' });
      const cells = await page.locator('.recommended-hand li strong').allTextContents();
      assert.equal(cells.length, 3);
      await one('.final-deck-start').tap();
      await page.waitForTimeout(700);
      for (const [index, hint] of cells.entries()) {
        await page.locator('.melee-hand [data-source]').nth(index).tap();
        const digit = hint.match(/[1-9]/)?.[0];
        if (digit) await page.keyboard.press(digit);
      }
      await one('.melee-mastery').tap();
      await shot('plan');
      await tap('결정');
      await page.waitForTimeout(2600);
      await shot('combat');
      await one('.melee-result,button.melee-go:enabled').waitFor({ timeout:110000 });
      await page.waitForTimeout(1100);
      await shot('after');
      if (!(await one('.melee-result').count())) await one('[aria-label^="전투 메뉴"]').tap();
      await inspect();
    } else if (route === 'loss') {
      if (liv) await page.addInitScript(() => { window.MediaRecorder = undefined; });
      await go('run=new&seed=18');
      await page.getByRole('button', { name:/이 덱으로/ }).first().tap();
      await tap('들어간다');
      await page.evaluate(k => {
        const run = JSON.parse(localStorage.getItem(k));
        localStorage.setItem(k, JSON.stringify({ ...run, hp:1 }));
      }, runKey);
      await go('run=1&seed=18');
      await tap('싸운다');
      await tap('결정');
      await one('.melee-result').waitFor();
      await page.waitForTimeout(1000);
      await shot('loss');
      await inspect();
      await tap('원정 결과 보기');
      await tap('모닥불로');
      await one('.homecoming').waitFor();
      const memory = await read(memKey);
      assert.equal(memory.returns,1);
      await page.waitForTimeout(1150);
      await shot('hearth');
      await tap('상처 되짚기');
      await page.waitForTimeout(950);
      await shot('practice');
      await tap('기억 속에서 겨룬다');
      await tap('결정');
      await tap('넘기기');
      await tap('전투 메뉴');
      await tap('연습 마치기');
      await one('.homecoming').waitFor();
      assert.deepEqual(await read(memKey), memory);
      assert.equal(await read(runKey),null);
      await go('');
      await tap('게임 시작');
      await one('.first-clash,.premiere-roster').waitFor();
      if (await one('.first-clash').count()) await tap('건너뛰기');
      await one('.premiere-roster .highlight-shelf').tap();
      await one('.highlight-actions a').waitFor();
      await page.locator('.highlight-card').getByRole('button', { name:'닫기' }).tap();
      await shot('shelf');
    }
    assert.deepEqual(errors, []);
    console.log(fighter,route,'OK');
  } catch (e) {
    await shot('error');
    console.error((await page.locator('body').innerText()).slice(-440));
    throw e;
  } finally { await page.close(); }
}
try {
  for (const route of (process.env.CHECKS || 'intro loss nine').split(' ')) {
    for (const id of (process.env.ACTORS || 'hero liv').split(' ')) await check(id, route);
  }
} finally { await browser.close(); }
