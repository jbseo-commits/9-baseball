import { previewStoragePrefix } from '../src/melee/storage-scope.js';
// Run against build:review with a fresh profile. A low-HP checkpoint makes
// the first loss deterministic. The stage, damage, settlement and retry are real.
import { runTreeOffers } from '../src/melee/campaign/tech-trees.js';
import { mkdir } from 'node:fs/promises';
import { pathToFileURL } from 'node:url';
import assert from 'node:assert/strict';
const { chromium } = await import(process.env.PLAYWRIGHT_MODULE ? pathToFileURL(process.env.PLAYWRIGHT_MODULE).href : 'playwright');
const out = process.env.QA_OUT || 'qa-returns';
await mkdir(out, { recursive: true });
const browser = await chromium.launch({ executablePath: process.env.CHROMIUM_PATH, args: ['--enable-unsafe-swiftshader'] });
const base = new URL('melee.html', process.env.BASE_URL || 'http://127.0.0.1:4176/');
const prefix = previewStoragePrefix(new URL(base).pathname);

async function check(fighter, width, height, guard) {
  const page = await browser.newPage({ isMobile: true, hasTouch: true, viewport: { width, height },
    reducedMotion: fighter === 'liv' ? 'reduce' : 'no-preference' });
  page.setDefaultTimeout(65000);
  const errors = [];
  page.on('pageerror', e => errors.push(e.message));
  page.on('response', r => { if (r.status() >= 400 && !r.url().endsWith('favicon.ico')) errors.push(r.url()); });
  const button = (name, root = page) => root.getByRole('button', { name, exact: true });
  const tap = (name, root) => button(name, root).tap();
  const runUrl = mode => base.href + '?run=' + mode + '&fighter=' + fighter + '&seed=18';
  const snapshot = async id => {
    await page.evaluate(() => document.fonts.ready);
    await page.waitForTimeout(480);
    await page.screenshot({ path: out + '/' + fighter + '-' + id + '.png' });
    assert.ok(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth + 1));
  };
  const runKey = prefix + 'melee:deck-run:v1:' + fighter;
  const memKey = prefix + 'melee:hearth:v1:' + fighter;
  const read = k => page.evaluate(k => JSON.parse(localStorage.getItem(k)), k);
  try {
    await page.goto(runUrl('new'));
    await page.getByRole('button', { name: /이 덱으로/ }).first().tap();
    await tap('들어간다');
    await page.evaluate(k => {
      const run = JSON.parse(localStorage.getItem(k));
      localStorage.setItem(k, JSON.stringify({ ...run, hp: 1 }));
    }, runKey);
    await page.goto(runUrl('1'));
    await tap('싸운다');
    await tap('결정');
    await tap('넘기기');
    await tap('원정 결과 보기');
    assert.equal(await read(runKey), null);
    let memory = await read(memKey);
    assert.equal(memory.returns, 1);
    assert.equal(memory.traces[0].falls, 1);
    const cut = page.locator('.journey-cut');
    await cut.scrollIntoViewIfNeeded();
    assert.equal(await cut.getAttribute('data-shot'), 'fall');
    await snapshot('fall');
    await tap('다음 장면', cut);
    await page.locator('.journey-cut[data-shot=wake]').waitFor();
    await page.waitForTimeout(750);
    await snapshot('wake');
    await tap('처음부터', cut);
    await tap('모닥불로', cut);
    assert.ok(await page.locator('.homecoming:focus').count());
    assert.deepEqual(await read(memKey), memory);
    const chat = page.locator('.return-reader');
    await tap('연과 대화');
    await snapshot('offer');
    await page.keyboard.press('Escape');
    await chat.waitFor({ state: 'hidden' });
    assert.deepEqual(await read(memKey), memory);
    await tap('연과 대화');
    await chat.locator('.fire-answers button').nth(fighter === 'hero' ? 0 : 1).tap();
    await button('돌아가기', chat).waitFor();
    await snapshot('answer');
    await tap('돌아가기', chat);
    memory = await read(memKey);
    assert.equal(memory.talks.length, 1);
    assert.equal(memory.talks[0].id, fighter === 'hero' ? 'chalk' : 'fare');
    await tap('기억 펼치기');
    const book = page.locator('.return-reader');
    await snapshot('memory');
    await tap('다음', book);
    await snapshot('speak');
    await page.setViewportSize({ width: 390, height: 844 });
    await tap('다음', book);
    await snapshot('portrait');
    const panel = await book.locator('article').boundingBox();
    assert.ok(panel.y < 844 * .65, 'portrait text should follow the illustration');
    await tap('목차', book);
    await snapshot('shelf');
    await book.locator('.return-ledger button').first().tap();
    await tap('다음', book);
    await tap('다음', book);
    await book.getByText(/미완의 매듭/).waitFor();
    await snapshot('knot');
    await tap('귀환록 닫기');
    assert.deepEqual(await read(memKey), memory);
    await page.setViewportSize({ width, height });
    await tap('다시 일어선다');
    await snapshot('hearth');
    await tap(guard.name);
    // Cancel the nested book, never the outer promise.
    await tap('귀환록', page.locator('dialog.hearth'));
    await book.waitFor();
    await page.keyboard.press('Escape');
    await book.waitFor({ state: 'hidden' });
    assert.equal(await button(guard.name).getAttribute('aria-pressed'), 'true');
    assert.ok(!(await read(runKey)).gatePromise);
    await tap('그냥 들어간다');
    assert.equal((await read(runKey)).gatePromise.opening, guard.id);
    await page.reload();
    await button('싸운다').waitFor();
    await snapshot('again');
    await tap('싸운다');
    await page.locator('.melee-hand .k-' + guard.id).first().waitFor();
    await snapshot('hand');
    // Preserve the chosen guard and the actual enemy. Only lower the test
    // checkpoint's HP so that the next loss and its callback can be observed.
    await page.evaluate(k => {
      const run = JSON.parse(localStorage.getItem(k));
      localStorage.setItem(k, JSON.stringify({ ...run, hp: 1 }));
    }, runKey);
    await page.goto(runUrl('1'));
    await tap('싸운다');
    await tap('결정');
    await tap('넘기기');
    await tap('원정 결과 보기');
    assert.equal(await page.locator('.fire-echo').count(), 0);
    await tap('모닥불로', cut);
    assert.match(await page.locator('.fire-echo').innerText(), fighter === 'hero' ? /빗자루/ : /방석/);
    await snapshot('later');
    await tap('연과 대화');
    assert.equal(await chat.locator('h2').innerText(), fighter === 'hero' ? '빗자루 검술' : '맨 앞자리');
    await page.setViewportSize({ width: 390, height: 844 });
    await snapshot('second');
    await tap('목차', chat);
    await chat.locator('.return-library button').filter({ hasText: fighter === 'hero' ? '검사의 키' : '첫 손님' }).tap();
    await tap('다음', chat);
    await tap('다음', chat);
    assert.equal((await read(memKey)).talks.length, 1);
    await snapshot('replay');
    assert.deepEqual(errors, []);
    console.log(fighter, width, height, guard.id, 'defeat, reading, rotation, retry, save, reload and actual hand OK');
  } catch (e) {
    console.error(errors, (await page.locator('body').innerText()).slice(0, 300));
    await page.screenshot({ path: out + '/' + fighter + '-error.png' });
    throw e;
  } finally { await page.close(); }
}

// Simulate pre-book saves with a known loss but no ledger. Verify the
// crossover and an autonomous rematch with no combat overrides.
async function legacy() {
  const page = await browser.newPage({ isMobile: true, hasTouch: true, viewport: { width: 780, height: 360 } });
  page.setDefaultTimeout(60000);
  const errors = [];
  page.on('pageerror', e => errors.push(e.message));
  page.on('response', r => { if (r.status() >= 400 && !r.url().endsWith('favicon.ico')) errors.push(r.url()); });
  const tap = (name, root = page) => root.getByRole('button', { name, exact: true }).tap();
  const shot = async label => {
    await page.waitForTimeout(600);
    await page.screenshot({ path: out + '/linked-' + label + '.png' });
  };
  try {
    await page.goto(base.href);
    await page.evaluate(prefix => {
      for (const id of ['hero', 'liv']) localStorage.setItem(prefix + 'melee:hearth:v1:' + id, JSON.stringify({
        returns: 3, kept: [], last: { enemy: null, index: 0, won: false, wound: 3, parries: 2 },
      }));
    }, prefix);
    await page.goto(base.href + '?run=new&fighter=hero&ego=1&seed=11');
    await tap('귀환록');
    const book = page.locator('.return-reader');
    await tap('손이 닿는 높이', book);
    await shot('gate');
    await tap('다음', book);
    await shot('fire');
    await tap('다음', book);
    await tap('돌아가기', book);
    await page.getByRole('button', { name: /이 덱으로/ }).first().tap();
    await tap('그냥 들어간다', page.locator('dialog.hearth'));
    await page.getByText(/다시 만난 상대/).waitFor();
    await tap('싸운다');
    await tap('몸부터 지켜');
    const outcome = page.getByRole('button', { name: '경로 계속', exact: true });
    await outcome.waitFor({ timeout: 240000 });
    await outcome.tap();
    const mem = () => page.evaluate(k => JSON.parse(localStorage.getItem(k)), prefix + 'melee:hearth:v1:hero');
    const won = await mem();
    assert.equal(won.returns, 3);
    assert.equal(won.traces[0].falls, 1);
    assert.ok(won.traces[0].answered);
    await page.reload();
    await page.locator('.bell-log > summary').tap();
    await tap('귀환록');
    await book.locator('.return-ledger button').first().tap();
    await tap('다음', book);
    await tap('다음', book);
    await book.getByText(/풀린 매듭/).waitFor();
    await shot('resolved');
    assert.deepEqual(await mem(), won);
    assert.deepEqual(errors, []);
    console.log('legacy v1, crossing, ego rematch win, resolved ending after reload OK');
  } catch (error) {
    console.error(errors, (await page.locator('body').innerText()).slice(0, 300));
    await shot('error');
    throw error;
  } finally { await page.close(); }
}

// Start at a seeded post-boss return, answer in the real book, then jump
// to the same boss after one unrelated defeat. These are not full clears.
async function callbacks(fighter) {
  const page = await browser.newPage({ isMobile: true, hasTouch: true, viewport: { width: 658, height: 320 } });
  const errors = [];
  page.on('pageerror', error => errors.push(error.message));
  page.on('response', r => { if (r.status() >= 400 && !r.url().endsWith('favicon.ico')) errors.push(r.url()); });
  const url = mode => base.href + '?run=' + mode + '&fighter=' + fighter + '&seed=11';
  const memKey = prefix + 'melee:hearth:v1:' + fighter;
  const runKey = prefix + 'melee:deck-run:v1:' + fighter;
  const cases = [
    [3, 'BELL-B01', 'twin', /듣고 있어/, /같이 흔들리면/],
    [6, 'KILN-B01', 'kiln', /흘러나온 것만/, /내 몫도 지으려고/],
    [9, 'ASH-B01', 'ash', /답을 보낸 게 너였군/, /내가 불러야 한다/],
  ];
  try {
    await page.goto(url('new'));
    await page.getByRole('button', { name: /이 덱으로/ }).first().tap();
    await page.getByRole('button', { name: '들어간다' }).tap();
    const run = await page.evaluate(k => JSON.parse(localStorage.getItem(k)), runKey);
    for (const [index, enemy, id, hero, liv] of cases) {
      await page.evaluate(({ memKey, runKey, run, index, enemy }) => {
        localStorage.setItem(memKey, JSON.stringify({ returns: 1, kept: [], last: { index, enemy, won: false } }));
        localStorage.setItem(runKey, JSON.stringify(run));
      }, { memKey, runKey, run, index, enemy });
      await page.goto(url('1'));
      await page.locator('dialog.hearth').getByRole('button', { name: '귀환록', exact: true }).tap();
      await page.getByRole('button', { name: /새 대화/ }).tap();
      const pick = fighter === 'hero' ? 0 : 1;
      await page.locator('.fire-answers button').nth(pick).tap();
      const memory = await page.evaluate(k => JSON.parse(localStorage.getItem(k)), memKey);
      assert.deepEqual(memory.talks, [{ id, pick, at: 1 }]);
      const ready = { ...run, index, tree: [] };
      for (let step; (step = runTreeOffers(ready)[0]);) ready.tree.push(step.id);
      await page.evaluate(({ memKey, runKey, ready, memory }) => {
        localStorage.setItem(memKey, JSON.stringify({ ...memory, returns: 2,
          last: { index: 0, enemy: null, won: false },
          traces: [{ enemy: null, at: 2, falls: 1 }, ...memory.traces] }));
        localStorage.setItem(runKey, JSON.stringify(ready));
      }, { memKey, runKey, ready, memory });
      await page.goto(url('1'));
      const speech = page.locator('.world-cut-speech');
      assert.match(await speech.innerText(), pick ? liv : hero);
      await page.evaluate(() => document.fonts.ready);
      await page.waitForTimeout(1700);
      await page.screenshot({ path: out + '/' + fighter + '-reunion-' + id + '.png' });
      await page.getByRole('button', { name: '맞선다', exact: true }).tap();
      await page.getByRole('button', { name: '싸운다', exact: true }).waitFor();
    }
    assert.deepEqual(errors, []);
    console.log(fighter, 'all three boss callbacks after an intervening loss OK');
  } catch (e) {
    console.error(errors, (await page.locator('body').innerText()).slice(0, 300));
    await page.screenshot({ path: out + '/' + fighter + '-callback-error.png' });
    throw e;
  } finally { await page.close(); }
}

try {
  if (!process.env.QA_ONLY || process.env.QA_ONLY === 'callbacks') {
    await callbacks('hero');
    await callbacks('liv');
  }
  if (!process.env.QA_ONLY || process.env.QA_ONLY === 'legacy') await legacy();
  if (!process.env.QA_ONLY || process.env.QA_ONLY === 'hero') await check('hero', 658, 320, { id: 'wide', name: '넓은 가드' });
  if (!process.env.QA_ONLY || process.env.QA_ONLY === 'liv') await check('liv', 844, 390, { id: 'cut', name: '커트 가드' });
} finally { await browser.close(); }
