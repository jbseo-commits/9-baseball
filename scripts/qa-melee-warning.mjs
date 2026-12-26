import { afterFight, leaveFight, meetYeon, playGateFights } from './qa-melee-order-story.mjs';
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
const noPlate = !!process.env.QA_LOST_ART;
const delayed = !!process.env.QA_SLOW_ART;
const clipOnly = delayed || noPlate || !!process.env.QA_RECALL;
try {
  for (const [fighter, reply, order, memory] of [
    ['hero', '화살은 내가 볼게.', '몸부터 지켜', '그 박자, 어떻게 알았어?'],
    ['liv', '화살은 내가 볼게.', '괜찮아, 쳐', '나루가 누구야?'],
  ]) {
    if (process.env.QA_ONLY && process.env.QA_ONLY !== fighter) continue;
    const page = await browser.newPage({ viewport: { width: 390, height: 844 }, isMobile: true, hasTouch: true,
      reducedMotion: motion ? 'no-preference' : 'reduce' });
    const errors = [];
    let blocked = 0;
    let allow;
    if (delayed) {
      const ready = new Promise(resolve => { allow = resolve; });
      await page.route(/(?:listening-door|last-boat)[^/]*\.png$/, async route => { await ready; await route.continue(); });
    }
    if (noPlate) await page.route(/(?:listening-door|last-boat)[^/]*\.png$/, route => { blocked++; return route.abort(); });
    page.setDefaultTimeout(60000);
    page.on('pageerror', e => errors.push(e.message));
    page.on('response', r => { if (r.status() >= 400 && !r.url().endsWith('favicon.ico')) errors.push(r.url()); });
    const dialog = page.locator('dialog.order-lesson[open]');
    const tap = name => dialog.getByRole('button', { name, exact: true }).tap();
    const folder = out + '/' + fighter;
    if (motion) await mkdir(folder, { recursive: true });
    let frame = 0;
    const sample = async (scene, sight) => {
      const positions = new Set(), grasps = new Set(), contacts = [], faces = new Set();
      for (let i = 0; i < (sight === 'skiff' ? 66 : sight === 'answer' ? 30 : 20); i++) {
        const [picture, grip, face] = await dialog.evaluate((el, t) => {
          for (const a of el.getAnimations({ subtree: true })) {
            a.pause();
            a.currentTime = t;
          }
          const position = sel => {
            const target = el.querySelector(sel);
            return target ? getComputedStyle(target).backgroundPositionX : null;
          };
          const cel = sel => {
            const target = el.querySelector(sel);
            return target && getComputedStyle(target).getPropertyValue('--cel').trim();
          };
          return [
            position('.order-sight') ?? cel('.boat-tide, .recall-ring'),
            position('.order-grip'), cel('.boat-tear'),
          ];
        }, i * 80);
        if (face != null) faces.add(face);
        positions.add(picture);
        grasps.add(grip);
        if (sight === 'answer' && picture === '1' && contacts.at(-1) !== i - 1) contacts.push(i);
        else if (sight === 'answer' && picture === '1') contacts[contacts.length - 1] = i;
        await page.screenshot({ path: folder + '/' + String(frame++).padStart(3, '0') + '.png' });
      }
      if (scene === 'warning') assert.equal(grasps.size, 6);
      if (scene === 'memory' && sight === 'skiff') assert.equal(faces.size, 6);
      // The ring jumps at 0, 220 and 850 ms. Each jump covers two samples.
      if (sight === 'answer') assert.deepEqual(contacts, [1, 4, 12]);
      assert.equal(positions.size, scene !== 'memory' ? 6 : sight === 'skiff' ? 8 : 5);
    };
    const seen = async (scene, sight) => {
      await page.locator('.order-lesson[open][data-scene="' + scene + '"]').waitFor();
      const art = dialog.locator('[data-sight]');
      assert.equal(await art.getAttribute('data-sight'), sight);
      assert.equal(await art.getAttribute('aria-hidden'), 'true');
      await page.evaluate(() => document.fonts.ready);
      const clips = [];
      if (clipOnly && scene !== 'memory') return;
      if (scene === 'memory' && delayed) {
        await dialog.locator('.order-recall .order-sight').waitFor();
        await page.waitForTimeout(4000);
        assert.equal(await dialog.locator('.recall-stage').count(), 0);
        assert.ok(await dialog.getByRole('button', { name: '대화로 돌아가기' }).isVisible());
        await page.screenshot({ path: out + '/' + fighter + '-slow.png' });
        allow();
      }
      if (scene === 'memory' && noPlate) {
        await dialog.locator('.order-recall .order-sight').waitFor();
        assert.ok(blocked > 0);
      } else if (scene === 'memory') {
        await dialog.locator('.recall-stage').waitFor();
        await dialog.locator('.order-recall img').evaluate(img => img.decode());
      }
      if (motion && ['warning', 'heard', 'memory'].includes(scene)) await sample(scene, sight);
      const targets = motion ? [[658, 320]] : noPlate ? [...sizes, [568, 260], [510, 320]] : sizes;
      for (const [width, height] of targets) {
        const label = [fighter, scene, width, height].join('-');
        await page.setViewportSize({ width, height });
        await page.waitForTimeout(120);
        const info = await dialog.evaluate(d => {
          const b = e => e.getBoundingClientRect();
          const art = b(d.querySelector('[data-sight]'));
          const point = (sel, x, y) => {
            const el = d.querySelector(sel);
            const box = b(el), zoom = box.width / el.offsetWidth;
            const u = box.left + x * zoom, v = box.top + y * zoom;
            return { left: u - 8, right: u + 8, top: v - 7, bottom: v + 7 };
          };
          // In the recall the painted sky continues behind the header.
          // Test the eye, mouth, handle and bench, not the sky.
          const targets = d.querySelector('.recall-door') ? [
            point('.recall-hero', 176, 95), point('.recall-hero', 190, 128), point('.recall-ring', 45, 62),
          ] : d.querySelector('.boat-place') ? [
            point('.boat-liv', 160, 64), point('.boat-liv', 196, 76), point('.boat-place', 345, 350),
          ] : [art];
          const overlap = r => targets.some(a => a.top < r.bottom && a.bottom > r.top && a.right > r.left && a.left < r.right);
          // The small warm-brown hint is only legible on the gilded primary.
          const gold = d.querySelector('.order-warning, .order-back');
          return {
            invisible: d.dataset.scene === 'memory' && (art.width < 1 || art.height < 1),
            wrongInk: !!gold && getComputedStyle(gold).color !== 'rgb(51, 26, 17)',
            overlap: [...d.querySelectorAll('header > *, .order-sheet')].some(e => overlap(b(e))),
            cropped: d.scrollHeight > d.clientHeight || d.scrollWidth > d.clientWidth ||
              targets.some(t => t.left < 0 || t.top < 0 || t.right > innerWidth || t.bottom > innerHeight),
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
    await meetYeon(page, fighter === 'liv' ? 'water' : 'knock');
    await seen('warning', 'draw');
    await tap('왼 어깨, 조심해!');
    await seen('heard', fighter === 'liv' ? 'line' : 'door');
    await tap(reply);
    await seen('choose', fighter === 'liv' ? 'line' : 'door');
    await tap(order);
    await afterFight(page, 0);
    await leaveFight(page, dialog, 0);
    await playGateFights(page, { from: 1, stop: true });
    await seen('after', fighter === 'liv' ? 'line' : 'door');
    await tap(memory);
    await seen('memory', fighter === 'liv' ? 'skiff' : 'answer');
    await tap('대화로 돌아가기');
    await dialog.getByRole('button', { name: memory, exact: true }).waitFor();
    await page.close();
    assert.deepEqual(errors, []);
  }
} finally {
  await browser.close();
}
