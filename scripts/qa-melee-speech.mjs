// Production build with mobile touch input and a controlled animation clock.
// BASE_URL=... CHROMIUM_PATH=... PLAYWRIGHT_MODULE=... node scripts/qa-melee-speech.mjs
import assert from 'node:assert/strict';
import { pathToFileURL } from 'node:url';
import { mkdir } from 'node:fs/promises';
import { gatePassage } from '../src/melee/campaign/gate-passage.js';

const { chromium } = await import(process.env.PLAYWRIGHT_MODULE ? pathToFileURL(process.env.PLAYWRIGHT_MODULE).href : 'playwright');
const base = new URL('melee.html', process.env.BASE_URL || 'http://127.0.0.1:4176/');
const out = process.env.QA_OUT || '/tmp/melee-speech';
const browser = await chromium.launch({ executablePath: process.env.CHROMIUM_PATH, args: ['--enable-unsafe-swiftshader'] });
await mkdir(out, { recursive:true });

async function exercise(fighter, fallback = false) {
  const page = await browser.newPage({ viewport:{ width:390, height:702 }, isMobile:true, hasTouch:true, reducedMotion:'no-preference' });
  const errors = [];
  page.on('pageerror', e => errors.push(e.message));
  const lines = page.locator('.gate-passage .passage-line [data-speech]');
  const states = () => lines.evaluateAll(nodes => nodes.map(el => {
    const hidden = [...(CSS.highlights.get('melee-unsaid') ?? [])].find(r => el.contains(r.startContainer));
    const box = el.closest('.voice-ink');
    return {
      text:el.textContent, children:el.childElementCount, size:[box.offsetWidth, box.offsetHeight],
      color:getComputedStyle(el).getPropertyValue('--voice-light').trim(), waiting:el.hasAttribute('data-waiting'),
      at:hidden?.startOffset ?? el.textContent.length, opacity:getComputedStyle(box).opacity,
    };
  }));
  const click = selector => page.locator(selector).evaluate(el => el.click());
  const keys = () => page.evaluate(() => [...CSS.highlights.keys()].filter(k => k.startsWith('melee-')));
  try {
    if (fallback) await page.addInitScript(() => { window.Highlight = undefined; });
    await page.clock.install({ time:new Date(100000) });
    await page.clock.pauseAt(new Date(110000));
    await page.goto(base.href + '?run=new&seed=83&fighter=' + fighter + '&ego=' + Number(fighter === 'hero'));
    await page.getByRole('button',{name:/이 덱으로/}).first().evaluate(el=>el.click());
    await lines.first().waitFor({state:'attached'});
    await page.evaluate(() => document.fonts.ready);
    const expected = gatePassage({ fighter })[0].lines.map(l => l[1]);
    assert.deepEqual(await lines.allTextContents(), expected);
    if (fallback) {
      assert.deepEqual(await keys(), []);
      assert.equal(await page.locator('[data-voicing]').count(),0);
      console.log('No Highlight support — original copy present, no hidden ranges');
      return;
    }
    await page.clock.runFor(760);
    const first = await states();
    assert.ok(first[0].at > 0 && first[0].at < expected[0].length);
    assert.equal(first[1].at, 0);
    assert.equal(first[1].waiting, true);
    assert.equal(first[1].color, fighter === 'hero' ? '#ff9775' : '#d9f893');
    assert.ok(first.every(line=>line.children===0));
    await page.screenshot({path:out+'/'+fighter+'-first.png'});
    await page.clock.runFor(910);
    const second = await states();
    assert.ok(second[0].at > first[0].at);
    assert.deepEqual(second.map(l=>l.size),first.map(l=>l.size));
    const box = await lines.first().boundingBox();
    await page.touchscreen.tap(box.x+9,box.y+6);
    assert.deepEqual(await keys(), []);
    assert.deepEqual(await lines.allTextContents(), expected);
    assert.ok((await states()).every(l=>!l.waiting && l.opacity === '1'));
    await click('.passage-next');
    await page.clock.runFor(470);
    assert.notEqual((await states())[0].text, expected[0]);
    await page.setViewportSize({width:658,height:320});
    const before = (await states())[0].at;
    await page.clock.runFor(550);
    assert.ok(before>0 && (await states())[0].at > before);
    if (fighter === 'hero') {
      await click('.memory-invite');
      await click('.memory-next');
      assert.deepEqual(await page.locator('.gate-memory [data-speech]').evaluateAll(nodes=>nodes.map(el=>el.dataset.speech)),
        ['망루의 사수','검은 검사','망루의 사수']);
      await page.clock.runFor(380);
      await page.screenshot({path:out+'/memory.png'});
    }
    await page.emulateMedia({reducedMotion:'reduce'});
    await page.clock.runFor(100);
    await page.waitForFunction(()=>!document.querySelector('[data-voicing]'), null, {polling:50,timeout:3000});
    assert.deepEqual(await keys(), []);
    await click(fighter === 'hero' ? '.memory-next' : '.passage-next');
    assert.equal(await page.locator('[data-voicing]').count(), 0);
    console.log(fighter, 'intact copy, stagger, stable wrapping, tap, rotation, skip, reduced motion and cleanup OK');
  } finally {
    await page.close();
    assert.deepEqual(errors, []);
  }
}

// Inspect the first rendered frame, including the short-lived 2x refusal.
async function refusal(fast) {
  const page = await browser.newPage({ viewport:{ width:658,height:320 }, isMobile:true, hasTouch:true });
  const errors = [];
  page.on('pageerror', e => errors.push(e.message));
  try {
    await page.goto(base.href+'?ego=1&fight=BELL-B01&fighter=hero&seed=2');
    const order = page.getByRole('button',{name:'몸부터 지켜',exact:true});
    await order.waitFor();
    const speed = page.locator('button[title="전투 속도 전환"]').first();
    if (fast) await speed.evaluate(el => el.click()); // 에고도 ×1로 시작한다
    assert.equal(await speed.getAttribute('aria-pressed'),String(fast));
    await page.evaluate(() => {
      const watcher = new MutationObserver(() => {
        const el = document.querySelector('.ego-rupture [data-speech]');
        if (!el) return;
        const hidden = [...(CSS.highlights.get('melee-unsaid') ?? [])].some(r=>el.contains(r.startContainer));
        window.firstRebuff = [el.textContent,el.dataset.voicing,hidden,getComputedStyle(el).pointerEvents];
        watcher.disconnect();
      });
      watcher.observe(document.body,{childList:true,subtree:true});
    });
    await order.tap();
    await page.waitForFunction(()=>window.firstRebuff);
    assert.deepEqual(await page.evaluate(()=>window.firstRebuff), ['손 치워.', fast ? 'live' : 'voice', !fast, 'none']);
    await page.locator('.ego-rupture').waitFor({state:'detached'});
    assert.equal(await page.evaluate(()=>[...CSS.highlights.values()].flatMap(h=>[...h]).some(r=>!r.startContainer.isConnected)),false);
    console.log(fast?'2x':'1x', 'refusal, readability, input passthrough and cleanup OK');
  } finally {
    await page.close();
    assert.deepEqual(errors, []);
  }
}

try {
  await exercise('hero');
  await exercise('liv');
  await exercise('hero',true);
  await refusal(true);
  await refusal(false);
} finally { await browser.close(); }
