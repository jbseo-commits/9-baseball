import { previewStoragePrefix } from '../src/melee/storage-scope.js';
// Run against a review build in a clean browser profile. Never writes to a user's storage.
import { mkdir } from 'node:fs/promises';
import { pathToFileURL } from 'node:url';
import assert from 'node:assert/strict';
const { chromium } = await import(process.env.PLAYWRIGHT_MODULE ? pathToFileURL(process.env.PLAYWRIGHT_MODULE).href : 'playwright');
const out = process.env.QA_OUT || 'qa-modes';
await mkdir(out, { recursive: true });
const base = new URL('melee.html', process.env.BASE_URL || 'http://127.0.0.1:4176/');
const prefix = previewStoragePrefix(new URL(base).pathname);
const browser = await chromium.launch({ executablePath: process.env.CHROMIUM_PATH, args: ['--enable-unsafe-swiftshader'] });
try {
  const context = await browser.newContext({ viewport: { width: 658, height: 320 }, isMobile: true, hasTouch: true, reducedMotion: 'reduce' });
  const page = await context.newPage();
  page.setDefaultTimeout(50000);
  const errors = [];
  page.on('pageerror', error => errors.push(error.message));
  page.on('response', r => { if (r.status() >= 400 && !r.url().endsWith('/favicon.ico')) errors.push(r.url()); });
  const button = name => page.getByRole('button', { name, exact: true });
  const go = query => page.goto(base.href + query);
  const slot = prefix + 'melee:deck-run:v1:hero';
  const read = key => page.evaluate(k => localStorage.getItem(k), key);
  async function shot(name) {
    await page.evaluate(() => document.fonts.ready);
    await page.waitForTimeout(220);
    await page.screenshot({ path: out + '/mode-' + name + '.png' });
    const bounds = await page.evaluate(() => {
      const els = [...document.querySelectorAll('.premiere-modes button, .premiere-continues button, .premiere-title-actions button')];
      return els.map(el => {
        const b = el.getBoundingClientRect();
        return [el.textContent, b.top, b.height, b.bottom, b.right];
      }).filter(([, top, h, end, right]) => top < -1 || h < 43.9 || end > innerHeight + 1 || right > innerWidth + 1);
    });
    assert.deepEqual(bounds, [], name + ' ' + JSON.stringify(bounds));
  }
  await go('');
  await button('해 본 적 있어요').tap(); // 처음 켠 사람의 화면은 qa-melee-welcome이 본다
  await button('게임 시작').waitFor();
  assert.equal(await button('덱빌딩 모드').getAttribute('aria-pressed'), 'true');
  await shot('first');
  await button('에고 모드').tap();
  await page.reload();
  assert.equal(await button('에고 모드').getAttribute('aria-pressed'), 'true');
  await shot('ego');
  for (const ego of [0, 1]) {
    await go('?run=new&fighter=hero&seed=' + (18 + ego) + '&ego=' + ego);
    await page.getByRole('button', { name: /이 덱으로/ }).first().tap();
    await button('들어간다').tap();
    await button('싸운다').waitFor();
    const key = slot + (ego ? ':ego' : '');
    const run = JSON.parse(await read(key));
    assert.equal(run.seed, 18 + ego);
    if (!ego) await page.evaluate(k => {
      const r = JSON.parse(localStorage.getItem(k));
      localStorage.setItem(k, JSON.stringify({ ...r, hp: 57 }));
    }, key);
  }
  const before = [await read(slot), await read(slot + ':ego')];
  await go('?ego=1');
  const resume = page.getByRole('button', { name: /검은 검사 이어하기/ });
  assert.match(await resume.innerText(), /체력 100/);
  await button('덱빌딩 모드').tap();
  assert.match(await resume.innerText(), /체력 57/);
  await resume.tap();
  await button('싸운다').tap();
  await button('결정').waitFor();
  assert.equal(await button('몸부터 지켜').count(), 0);
  await go('?ego=0');
  await button('에고 모드').tap();
  await resume.tap();
  await button('싸운다').tap();
  await button('몸부터 지켜').waitFor();
  assert.equal(await button('결정').count(), 0);
  await go('');
  assert.deepEqual([await read(slot), await read(slot + ':ego')], before);
  // Choose Liv from an active Hero expedition. Another tab checkpoints
  // Liv before we confirm. Recovery must not return to the old Hero URL.
  await go('?run=1&fighter=hero&ego=1');
  await button('나가기').tap();
  await button('리브').tap();
  await button('바로 원정').tap();
  const start = button('이 덱으로 새 원정 시작');
  await start.waitFor();
  assert.equal(new URL(page.url()).searchParams.get('fighter'), 'liv');
  assert.equal(new URL(page.url()).searchParams.get('run'), 'new');
  const other = await page.context().newPage();
  await other.goto(base.href + '?run=new&fighter=liv&seed=13&ego=1');
  await other.getByRole('button', { name: '이 덱으로 새 원정 시작' }).tap();
  await other.getByRole('button', { name: '들어간다' }).tap();
  await other.close();
  const livSlot = prefix + 'melee:deck-run:v1:liv:ego';
  const savedLiv = await read(livSlot);
  assert.equal(JSON.parse(savedLiv).seed, 13);
  await start.tap();
  await Promise.all([page.waitForEvent('load'), button('최신 기록 불러오기').tap()]);
  await page.locator('.deck-run[data-fighter="liv"]').getByRole('button', { name: '나가기', exact: true }).waitFor();
  assert.equal(new URL(page.url()).searchParams.get('run'), '1');
  assert.equal(new URL(page.url()).searchParams.get('ego'), '1');
  assert.equal(await read(livSlot), savedLiv);
  assert.deepEqual([await read(slot), await read(slot + ':ego')], before);
  await go('?run=new&fighter=liv&seed=11');
  await page.getByRole('button', { name: /이 덱으로/ }).first().tap();
  await button('들어간다').tap();
  await button('싸운다').waitFor();
  await go('?ego=0');
  await page.getByRole('button', { name: /리브 이어하기/ }).waitFor();
  for (const [width, height] of [[568, 320], [658, 320], [844, 390], [390, 844], [1280, 720]]) {
    await page.setViewportSize({ width, height });
    await shot('both-' + width);
  }
  // Another tab writes a newer checkpoint during an actual loss. As above,
  // the two HP values are fixtures. The gate fight and reload are real.
  const livManual = prefix + 'melee:deck-run:v1:liv';
  const book = prefix + 'melee:hearth:v1:liv';
  const initialBook = await read(book);
  await page.evaluate(k => localStorage.setItem(k, JSON.stringify({ ...JSON.parse(localStorage.getItem(k)), hp: 1 })), livManual);
  await page.setViewportSize({ width:658, height:320 });
  await go('?run=1&fighter=liv&ego=0');
  await button('싸운다').tap();
  await button('결정').waitFor();
  const otherManual = await page.context().newPage();
  await otherManual.goto(base.href + '?ego=0');
  const newer = await otherManual.evaluate(k => {
    const data = JSON.stringify({ ...JSON.parse(localStorage.getItem(k)), hp: 81 });
    localStorage.setItem(k, data);
    return data;
  }, livManual);
  await otherManual.close();
  await button('결정').tap();
  await button('넘기기').tap();
  await button('원정 결과 보기').tap();
  await page.locator('.expedition-conflict').waitFor();
  assert.equal(await button('싸운다').count(),0);
  assert.equal(await read(book),initialBook);
  assert.equal(await read(livManual),newer);
  for(const [width,height] of [[658,320],[320,568]]) {
    await page.setViewportSize({ width,height });
    await shot('conflict-'+width);
    const box=await button('최신 기록 불러오기').boundingBox();
    assert.ok(box.y>=0 && box.y+box.height<=height && box.height>=44);
    const card = await page.locator('.expedition-conflict .deck-save-warning').boundingBox();
    assert.ok(card.x >= 0 && card.x + card.width <= width && Math.abs(width - 2 * card.x - card.width) < 2);
  }
  await Promise.all([page.waitForEvent('load'),button('최신 기록 불러오기').tap()]);
  await button('싸운다').waitFor();
  assert.equal(await read(livManual),newer);
  assert.equal(await read(livSlot),savedLiv);
  assert.deepEqual([await read(slot),await read(slot+':ego')],before);
  assert.deepEqual(errors, []);
  console.log('Two-tab post-defeat recovery with newer HP and no extra memory OK');
  console.log('Mode selection, refresh, two slot namespaces, hero manual/ego battles, Liv resume and five viewports OK');
} finally { await browser.close(); }
