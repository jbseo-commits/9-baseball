// A real first warning, not a screenshot fixture. Run against a built site.
import { mkdir } from 'node:fs/promises';
import { pathToFileURL } from 'node:url';
import assert from 'node:assert/strict';

const { chromium } = await import(process.env.PLAYWRIGHT_MODULE ? pathToFileURL(process.env.PLAYWRIGHT_MODULE).href : 'playwright');
const out = process.env.QA_OUT || '/tmp/melee-warning';
await mkdir(out, { recursive: true });
const base = new URL('melee.html', process.env.BASE_URL || 'http://127.0.0.1:4176/');
const browser = await chromium.launch({ executablePath: process.env.CHROMIUM_PATH, args: ['--enable-unsafe-swiftshader'] });
const sizes = [[390, 844], [568, 320], [658, 320], [320, 568], [1280, 720], [844, 390], [768, 1024], [915, 412]];
const motion = !!process.env.QA_MOTION;
try {
  for (const [fighter, reply, order, memory] of [
    ['hero', '사수는 내가 볼게.', '굳혀', '누가 두드리는 거지?'],
    ['liv', '내가 활을 볼게.', '몰아쳐', '누가 박자를 세어 줬어?'],
  ]) {
    const page = await browser.newPage({ viewport: { width: 390, height: 844 }, isMobile: true, hasTouch: true,
      reducedMotion: motion ? 'no-preference' : 'reduce' });
    const errors = [];
    page.setDefaultTimeout(60000);
    page.on('pageerror', e => errors.push(e.message));
    page.on('response', r => { if (r.status() >= 400 && !r.url().endsWith('favicon.ico')) errors.push(r.url()); });
    const dialog = page.locator('dialog.order-lesson[open]');
    const tap = name => dialog.getByRole('button', { name, exact: true }).tap();
    const folder = out + '/' + fighter;
    if (motion) await mkdir(folder, { recursive: true });
    let frame = 0;
    const sample = async (scene, sight) => {
      const positions = new Set(), grasps = new Set(), contacts = [];
      for (let i = 0; i < (sight === 'skiff' ? 26 : 20); i++) {
        const [picture, grip] = await dialog.evaluate((el, t) => {
          for (const a of el.getAnimations({ subtree: true })) {
            a.pause();
            a.currentTime = t;
          }
          const position = sel => {
            const target = el.querySelector(sel);
            return target ? getComputedStyle(target).backgroundPositionX : null;
          };
          return [position('.order-sight'), position('.order-grip')];
        }, i * 80);
        positions.add(picture);
        grasps.add(grip);
        if (sight === 'answer' && ['20%', '80%'].includes(picture)) contacts.push(i);
        await page.screenshot({ path: folder + '/' + String(frame++).padStart(3, '0') + '.png' });
      }
      if (scene === 'warning') assert.equal(grasps.size, 6);
      if (sight === 'answer') assert.deepEqual(contacts, [0, 1, 3, 11]);
      else assert.equal(positions.size, 6);
    };
    const seen = async (scene, sight) => {
      await page.locator('.order-lesson[open][data-scene="' + scene + '"]').waitFor();
      const art = dialog.locator('[data-sight]');
      assert.equal(await art.getAttribute('data-sight'), sight);
      assert.equal(await art.getAttribute('aria-hidden'), 'true');
      await page.evaluate(() => document.fonts.ready);
      const clips = [];
      if (motion && ['warning', 'heard', 'memory'].includes(scene)) await sample(scene, sight);
      const targets = motion ? [[658, 320]] : sizes;
      for (const [width, height] of targets) {
        const label = [fighter, scene, width, height].join('-');
        await page.setViewportSize({ width, height });
        await page.waitForTimeout(120);
        const info = await dialog.evaluate(d => {
          const b = e => e.getBoundingClientRect();
          const a = b(d.querySelector('[data-sight]'));
          const overlap = r => a.top < r.bottom && a.bottom > r.top && a.right > r.left && a.left < r.right;
          // The small warm-brown hint is only legible on the gilded primary.
          const gold = d.querySelector('.order-warning, .order-back');
          return {
            wrongInk: !!gold && getComputedStyle(gold).color !== 'rgb(51, 26, 17)',
            overlap: [...d.querySelectorAll('header > *, .order-sheet')].some(e => overlap(b(e))),
            cropped: d.scrollHeight > d.clientHeight || d.scrollWidth > d.clientWidth,
            small: [...d.querySelectorAll('button')].some(e => b(e).height < 44 || b(e).left < 0 || b(e).right > innerWidth),
          };
        });
        if (!motion) await page.screenshot({ path: out + '/' + label + '.png' });
        if (Object.values(info).some(Boolean)) clips.push({label, ...info});
      }
      console.log(fighter, scene, clips.length ? clips : targets.length);
      errors.push(...clips);
    };
    if (motion) await page.setViewportSize({ width: 658, height: 320 });
    await page.goto(base.href + '?learn=1&ego=1&fighter=' + fighter);
    await seen('warning', 'draw');
    await tap('왼 어깨, 조심해!');
    await seen('heard', fighter === 'liv' ? 'line' : 'door');
    await tap(reply);
    await seen('choose', fighter === 'liv' ? 'line' : 'door');
    await tap(order);
    await seen('after', fighter === 'liv' ? 'line' : 'door');
    await tap(memory);
    await seen('memory', fighter === 'liv' ? 'skiff' : 'answer');
    await page.close();
    assert.deepEqual(errors, []);
  }
} finally {
  await browser.close();
}
