import { afterFight, leaveFight, meetYeon, playGateFights } from './qa-melee-order-story.mjs';
// Headless smoke for stopping and re-starting one Pixi canvas in the two
// order-lesson conversations. No mock timer or synthetic campaign save.
import { mkdir } from 'node:fs/promises';
import { pathToFileURL } from 'node:url';
import assert from 'node:assert/strict';

const { chromium } = await import(process.env.PLAYWRIGHT_MODULE ? pathToFileURL(process.env.PLAYWRIGHT_MODULE).href : 'playwright');
const out = process.env.QA_OUT || '/tmp/melee-reading';
await mkdir(out, { recursive: true });
const base = new URL('melee.html', process.env.BASE_URL || 'http://127.0.0.1:4176/');
const browser = await chromium.launch({ executablePath: process.env.CHROMIUM_PATH, args: ['--enable-unsafe-swiftshader'] });
try {
  const page = await browser.newPage({ viewport: { width: 390, height: 844 }, isMobile: true, hasTouch: true, reducedMotion: 'reduce' });
  page.setDefaultTimeout(90000);
  const errors = [];
  page.on('pageerror', e => errors.push(e.message));
  await page.addInitScript(() => {
    window.renders = 0;
    // Count actual frames submitted to the same WebGL context.
    let queued = false;
    for (const proto of [WebGL2RenderingContext.prototype, WebGLRenderingContext.prototype]) {
      const draw = proto.drawElements;
      proto.drawElements = function (...args) {
        if (this.canvas.classList?.contains('melee-canvas') && !queued) {
          window.renders++;
          queued = true;
          requestAnimationFrame(() => { queued = false; });
        }
        return draw.apply(this, args);
      };
    }
  });
  await page.goto(base.href + '?learn=1&fighter=hero&ego=1');
  await meetYeon(page);
  const scene = name => page.locator('dialog.order-lesson[open][data-scene=' + name + ']').waitFor();
  const taps = s => page.getByRole('button', { name: s, exact: true }).tap();
  const count = () => page.evaluate(() => window.renders);
  const more = last => page.waitForFunction(n => window.renders > n, last);
  const still = async label => {
    await page.waitForTimeout(500);
    const before = await count();
    await page.waitForTimeout(1500);
    const frames = (await count()) - before;
    console.log(label, frames, 'more frames in 1.5 s');
    if (!process.env.QA_BASELINE && !(process.env.QA_PRE_RECALL && label === 'illustrated memory')) assert.equal(frames, 0);
  };
  await scene('warning');
  await more(0);
  await still('arrival');
  const a = await count();
  await page.setViewportSize({ width: 658, height: 320 });
  await more(a);
  await page.waitForTimeout(250);
  await page.screenshot({path: out + '/rotation.png'});
  await still('rotation');
  if (!process.env.QA_BASELINE) {
    await page.evaluate(() => new Promise((ok, fail) => {
      const canvas = document.querySelector('canvas.melee-canvas');
      const gl = canvas.getContext('webgl2') || canvas.getContext('webgl');
      const ext = gl.getExtension('WEBGL_lose_context');
      if (!ext) { fail(new Error('No context loss extension')); return; }
      canvas.addEventListener('webglcontextlost', () => setTimeout(() => ext.restoreContext(), 80), {once: true});
      canvas.addEventListener('webglcontextrestored', () => ok(), {once: true});
      ext.loseContext();
      setTimeout(() => fail(new Error('restore timeout')), 8000);
    }));
    await page.waitForTimeout(500);
    await page.screenshot({path: out + '/restored.png'});
    await still('context recovered');
    const held = await count();
    await page.emulateMedia({ reducedMotion: 'no-preference' });
    await more(held + 2);
    await page.emulateMedia({ reducedMotion: 'reduce' });
    await still('motion preference changed');
    await taps('바로 싸우기');
    await scene('choose');
    const start = await count();
    await taps('몸부터 지켜');
    await more(start);
    await scene('after');
    await still('reply');
    await page.screenshot({path: out + '/resolved.png'});
    assert.equal(await page.locator('.order-report').count(), 2);
    await leaveFight(page, page.locator('dialog.order-lesson[open]'), 0);
    await playGateFights(page, { from: 1, stop: true });
    await still('last reply');
    await taps('네 싸움 돌아보기');
    assert.equal(await page.locator('.order-report').count(), 8);
    await taps('대화로 돌아가기');
    const reply = await count();
    await page.emulateMedia({ reducedMotion: 'no-preference' });
    await more(reply + 2);
    await taps('그 박자, 어떻게 알았어?');
    await scene('memory');
    await still('illustrated memory');
    await page.setViewportSize({ width: 390, height: 844 });
    await page.emulateMedia({ reducedMotion: 'reduce' });
    await taps('대화로 돌아가기');
    await scene('after');
    await still('back from the door');
    const returned = await count();
    await page.emulateMedia({ reducedMotion: 'no-preference' });
    await more(returned + 2);
    await page.emulateMedia({ reducedMotion: 'reduce' });
    await taps('다시 연습');
    await scene('choose');
    await taps('네가 정해');
    await scene('after');
    await taps('캐릭터 선택');
    await page.getByRole('button', { name: /에고 튜토리얼/ }).waitFor();
    console.log('four fights, then a retry, returned to roster');
  }
  assert.deepEqual(errors, []);
} finally {
  await browser.close();
}
