// BASE_URL=... CHROMIUM_PATH=... PLAYWRIGHT_MODULE=... node scripts/qa-melee-alpha.mjs
// Each route uses a disposable profile. Do not write to a player's save.
import { mkdir, readFile } from 'node:fs/promises';
import { pathToFileURL } from 'node:url';
import assert from 'node:assert/strict';
import { previewStoragePrefix } from '../src/melee/storage-scope.js';
const { chromium } = await import(process.env.PLAYWRIGHT_MODULE ? pathToFileURL(process.env.PLAYWRIGHT_MODULE).href : 'playwright');
const base = new URL('melee.html', process.env.BASE_URL || 'http://127.0.0.1:4176/');
const key = previewStoragePrefix(base.pathname) + 'melee:alpha:1';
const out = process.env.QA_OUT || '/tmp/melee-alpha';
await mkdir(out,{recursive:true});
const browser = await chromium.launch({ executablePath: process.env.CHROMIUM_PATH, args:['--enable-unsafe-swiftshader'] });
const errors = [];

async function mobile(width,height) {
  const page = await browser.newPage({ viewport:{ width,height }, isMobile:true, hasTouch:true });
  page.setDefaultTimeout(60000);
  page.on('pageerror', e => errors.push(e.message));
  page.on('response', r => { if (r.status() >= 400 && !r.url().endsWith('favicon.ico')) errors.push(r.url()); });
  return page;
}
async function targets(page, selector) {
  const broken = await page.locator(selector).evaluateAll(buttons => buttons.flatMap(el => {
    const { x,y,width,height } = el.getBoundingClientRect();
    const hit = document.elementFromPoint(x + width / 2, y + height / 2);
    if (width >= 43.9 && height >= 43.9 && el.contains(hit) && x >= -1 && y >= -1
        && x + width <= innerWidth + 1 && y + height <= innerHeight + 1) return [];
    return [[el.innerText,x,y,width,height]];
  }));
  assert.deepEqual(broken,[]);
}
const button = (page,name) => page.getByRole('button',{ name,exact:true });
async function opening(fighter,ego,width,height) {
  const page = await mobile(width,height);
  const id = fighter + (ego ? '-ego' : '-deck');
  try {
    await page.goto(base + '?fighter=' + fighter + '&ego=' + Number(ego));
    await page.locator('.premiere-title[data-phase=rest]').waitFor();
    await button(page,'제작 출처').tap();
    await page.locator('.alpha-panel summary').tap();
    await button(page,'동의하고 기기에 기록').tap();
    await page.locator('.premiere-sound-credits header button').tap();
    await button(page,'게임 시작').tap();
    const liv = fighter === 'liv';
    const first = button(page,ego ? liv ? '괜찮아, 쳐' : '몸부터 지켜' : '정밀 받기');
    const point = await first.boundingBox();
    await first.tap();
    // The story shortcut used to grow under the player's thumb between arrows.
    assert.equal(await page.locator('.clash-story').isEnabled(),false);
    await page.touchscreen.tap(point.x + point.width / 2,point.y + point.height / 2);
    const reply = page.locator('.first-clash[data-phase=answer]');
    await reply.waitFor();
    assert.equal(await page.locator('.clash-next').innerText(), '다음 조준 · ' + (liv ? '어깨' : '발목'));
    if (ego) {
      const speech = await page.locator('.clash-call').boundingBox();
      const aim = await page.locator('.clash-next').boundingBox();
      assert.ok(aim.y + aim.height <= speech.y || speech.x + speech.width <= aim.x);
    }
    await targets(page,'.clash-acts button');
    await page.screenshot({path:out + '/' + id + '-answer.png'});
    await button(page,ego ? '몸부터 지켜' : '넓은 가드').tap();
    await button(page,'쪽문으로 간다').waitFor();
    if (ego) assert.match(await page.locator('.clash-where').innerText(),/바꿀 때까지 유지/);
    await targets(page,'.clash-acts button');
    const data = await page.evaluate(k => JSON.parse(localStorage.getItem(k)),key);
    const m = data[ego ? 'ego' : 'deck'];
    assert.equal(m.first,1);
    assert.equal(m.second,1);
    console.log(id,'second choice',m.seconds,'s');
    await button(page,'쪽문으로 간다').tap();
    await page.locator('.gate-world[data-gate-scene=door]').waitFor();
    await page.screenshot({path:out + '/' + id + '-door.png'});
    if (fighter === 'liv' && ego) {
      await page.goto(base + '?ego=1');
      await page.locator('.premiere-title[data-phase=rest]').waitFor();
      await button(page,'제작 출처').tap();
      await page.locator('.alpha-panel summary').tap();
      const download = page.waitForEvent('download');
      await button(page,'두 모드 결과 저장').tap();
      const file = out + '/voluntary-report.json';
      await (await download).saveAs(file);
      const result = JSON.parse(await readFile(file,'utf8'));
      assert.equal(result.ego.seconds,m.seconds);
      assert.equal(result.ego.d1,null);
      assert.equal('began' in result.ego,false);
      await button(page,'검수 기록 삭제 및 중지').tap();
      assert.equal(await page.evaluate(k => localStorage.getItem(k),key),null);
      console.log('opt in, export and delete');
    }
  } catch (e) {
    await page.screenshot({path:out + '/' + id + '-fail.png'});
    throw e;
  } finally { await page.close(); }
}

async function interruption() {
  const page = await mobile(390,844);
  try {
    await page.goto(base + '?duel=1&fighter=liv&seed=315');
    await page.locator('.melee-plan .melee-go').tap();
    const pause = page.locator('.pause-battle');
    const rect = await pause.boundingBox();
    await page.touchscreen.tap(rect.x + rect.width / 2, rect.y + rect.height / 2);
    const dialog = page.locator('.pause-sheet[open]');
    await dialog.waitFor({timeout:5000});
    const state = await page.locator('.melee-top').innerText();
    await page.waitForTimeout(1300);
    assert.equal(await page.locator('.melee-top').innerText(),state);
    await page.setViewportSize({width:658,height:320});
    await targets(page,'.pause-sheet button');
    await page.screenshot({path:out + '/pause.png'});
    await button(page,'계속 싸우기').tap();
    await page.locator('.melee-plan .melee-go').waitFor();
    await page.locator('.melee-plan .melee-go').tap();
    await page.locator('.pause-battle').waitFor();
    await targets(page,'.melee-tools button');
    // Simulate the lifecycle signal, not the OS lock screen.
    await page.evaluate(() => window.dispatchEvent(new Event('pagehide')));
    await dialog.waitFor({timeout:5000});
    await button(page,'이번 턴 넘기기').tap();
    await page.locator('.melee-plan .melee-go,.melee-result').first().waitFor();
    assert.equal(await page.locator('.melee-stage canvas').count(),1);
    console.log('pause, rotation, resume, pagehide, skip');
  } catch (e) {
    await page.screenshot({path:out + '/pause-fail.png'});
    throw e;
  } finally { await page.close(); }
}
try {
  for (const args of [['hero',false,658,320],['liv',true,390,844],['hero',true,568,320],['liv',false,360,780]]) await opening(...args);
  await interruption();
  assert.deepEqual(errors,[]);
} finally { await browser.close(); }
