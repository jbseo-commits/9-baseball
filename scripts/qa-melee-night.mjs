// 2장 모닥불을 실제로 눌러 끝까지 간다. 장면마다 넘침과 가려진 단추를 재고, 마지막에 큰 문 앞 장면까지 본다.
import assert from 'node:assert/strict';
import { mkdir } from 'node:fs/promises';
const pw = await import(process.env.PLAYWRIGHT_MODULE ?? 'playwright');
const { chromium } = pw.default ?? pw;
const base = new URL(process.env.BASE_URL ?? 'http://127.0.0.1:4176/'), out = process.env.QA_OUT ?? 'test-results/night';
await mkdir(out, { recursive: true });
const RUNS = [['hero', 0, 390, 844], ['liv', 1, 844, 390], ['liv', 0, 568, 320], ['hero', 1, 320, 568]]
  .filter(([f, ego]) => !process.env.QA_ONLY || process.env.QA_ONLY === f + ego);
const browser = await chromium.launch();

async function walk([fighter, ego, width, height]) {
  const id = `${fighter}-${ego ? 'ego' : 'deck'}-${width}`, errors = [], page = await browser.newPage({ viewport: { width, height }, hasTouch: true, isMobile: true });
  page.on('pageerror', e => errors.push(e.message));
  page.setDefaultTimeout(30000);
  const night = page.locator('.camp-night'), shot = name => page.screenshot({ path: `${out}/night-${id}-${name}.png` });
  const at = scene => page.locator(`.camp-night[data-scene=${scene}]`).waitFor();
  const check = async name => {
    await page.waitForTimeout(900);
    await shot(name);
    const bad = await night.evaluate(el => {
      const list = [], sheet = el.querySelector('section');
      if (el.scrollWidth > innerWidth + 1) list.push('가로 넘침');
      if (sheet.scrollHeight > sheet.clientHeight + 2 && sheet.scrollHeight > sheet.clientHeight * 1.25) list.push(`안에서 스크롤 ${sheet.scrollHeight}/${sheet.clientHeight}`);
      for (const b of el.querySelectorAll(innerHeight <= 360 ? 'button:not(.night-deck button)' : 'button')) { const r = b.getBoundingClientRect(); if (r.width && (r.height < 43 || r.right > innerWidth + 1 || r.left < -1 || r.bottom > innerHeight + 1)) list.push(b.innerText.slice(0, 20) + ' ' + [r.x, r.y, r.width, r.height].map(Math.round)); }
      return list;
    });
    if (bad.length) problems.push([id, name, ...bad]);
  };
  const main = () => page.locator('.night-actions .is-primary');
  await page.goto(`${base.href}melee.html?learn=2&fighter=${fighter}&ego=${ego}&seed=11`);
  await at('pile'); await check('1-pile');
  for (let i = 0; i < 6 && !/눈을 뜨길/.test(await main().innerText()); i++) await main().tap();
  await check('1-pile-tired'); await main().tap();
  await at('deck'); await page.locator('.night-decks button').nth(1).tap(); await check('2-deck'); await main().tap();
  for (const scene of ['range', 'break']) {
    await at(scene); await check('3-' + scene); await main().tap();
    const rounds = scene === 'range' ? 3 : 4;
    for (let n = 0; n < rounds; n++) {
      await page.locator('.range-hint:not([data-playing])').waitFor({ timeout: 60000 });
      const told = page.locator('.range-hint small'); await page.waitForFunction(n => document.querySelector('.range-hint:not([data-playing]) small')?.textContent.startsWith(n + '/'), n + 1, { timeout: 60000 });
      assert.ok(await told.count());
      await page.waitForTimeout(ego ? 700 : 900); await shot(`3-${scene}-${n + 1}`);
      if (!ego) {
        if (scene === 'range' && n === 1) await page.locator('.melee-reserve').tap();
        for (const c of ['.k-wide', '.k-precise', '.k-cut', '.k-assist', '.k-evade', '.k-quickCut']) for (let i = 0; i < await page.locator('.melee-card' + c).count(); i++) { const card = page.locator('.melee-card' + c).nth(i); if (await card.isEnabled()) await card.tap(); }
        await page.locator('.melee-go').tap(); await page.waitForTimeout(500);
        const skip = page.getByRole('button', { name: '넘기기', exact: true }); if (n && await skip.count()) await skip.tap().catch(() => {});
      }
    }
  }
  await at('trade'); await page.locator('.deck-choice-card').nth(1).tap(); await check('4-trade'); const learned = await page.locator('.deck-choice-card[aria-pressed=true] strong').innerText(); await main().tap();
  await at('promise'); await check('5-promise'); await page.locator('.night-options button').first().tap();
  await at('rest'); await check('6-rest'); await page.locator('.night-options button').nth(1).tap(); await page.locator('.night-deck button').nth(1).tap(); await check('6-rest-upgrade'); await main().tap();
  await at('leave'); await check('7-leave'); await main().tap();
  await page.locator('.gate-passage').waitFor(); await page.waitForTimeout(700); await shot('8-gate');
  const run = await page.evaluate(() => JSON.parse(localStorage.getItem(Object.keys(localStorage).find(k => k.includes('deck-run:v1')))));
  assert.equal(run.night, 'upgrade'); assert.equal(run.deck.length, 10); assert.ok(run.gatePromise?.id); assert.equal(run.camps[2].when, 'early');
  await page.reload(); await page.waitForTimeout(1500); assert.equal(await page.locator('.camp-night').count(), 0);
  if (await page.locator('.gate-passage').count()) await page.locator('.passage-skip').tap();
  await page.waitForTimeout(900); assert.equal(await page.locator('.hearth').count(), 0, '약속을 두 번 묻는다'); await shot('9-ready');
  assert.deepEqual(errors, []);
  console.log(id, 'ok', learned, run.deck.join());
  await page.close();
}
// 저장된 원정이 있으면 다시 보기만 한다. 과녁은 말로만 듣고 끝까지 가도 저장은 한 글자도 바뀌지 않는다.
async function replay() {
  const page = await browser.newPage({ viewport: { width: 390, height: 844 }, hasTouch: true, isMobile: true });
  page.setDefaultTimeout(30000);
  const save = () => page.evaluate(() => Object.fromEntries(Object.entries(localStorage).filter(([k]) => /deck-run|trust|hearth/.test(k))));
  await page.goto(`${base.href}melee.html?learn=2&fighter=hero&ego=0&seed=11`);
  await page.getByRole('button', { name: '건너뛰고 덱 고르기' }).tap(); await page.getByRole('button', { name: /이 덱으로/ }).tap();
  await page.locator('.gate-passage').waitFor(); const before = await save(); assert.ok(Object.keys(before).length);
  await page.goto(`${base.href}melee.html?learn=2&fighter=hero&ego=0&seed=12`);
  const main = page.locator('.night-actions .is-primary');
  for (let i = 0; i < 6 && !/눈을 뜨길/.test(await main.innerText()); i++) await main.tap();
  await main.tap(); await main.tap();
  for (const scene of ['range', 'break']) { await page.locator(`.camp-night[data-scene=${scene}]`).waitFor(); await page.getByRole('button', { name: '말로만 듣는다' }).tap(); }
  await main.tap(); await page.locator('.night-options button').first().tap(); await main.tap();
  await page.getByRole('button', { name: '돌아간다' }).tap(); await page.waitForTimeout(800);
  assert.deepEqual(await save(), before);
  console.log('다시 보기 ok'); await page.close();
}
const problems = [], failed = [];
const queue = [...RUNS];
await Promise.all([0, 1].map(async () => { for (let r; (r = queue.shift());) await walk(r).catch(e => failed.push([r.join(), e.message.slice(0, 400)])); }));
if (!process.env.QA_ONLY) await replay().catch(e => failed.push(['다시 보기', e.message.slice(0, 400)]));
await browser.close();
for (const p of problems) console.log('화면', JSON.stringify(p));
for (const f of failed) console.log('실패', ...f);
process.exit(problems.length || failed.length ? 1 : 0);
