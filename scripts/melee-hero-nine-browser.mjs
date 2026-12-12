#!/usr/bin/env node
// Real-browser proof for the author's approved nine-zone animation.
// The renderer must be the connected Vite/Pixi game, not an independent GIF player.
import { chromium } from 'playwright';
import fs from 'node:fs';
import path from 'node:path';

const BASE = process.env.NINE_QA_URL || 'http://127.0.0.1:5199';
const OUT = process.env.NINE_QA_OUT || 'artifacts/nine-zone-real-play';
fs.mkdirSync(OUT, { recursive: true });
const started = Date.now();
const failures = [];
const scenarios = [];
const check = (condition, message) => {
  if (!condition) { failures.push(message); console.error('FAIL', message); }
  else console.log('PASS', message);
};

const browser = await chromium.launch({ headless: true,
  ...(process.env.CHROMIUM_PATH ? { executablePath: process.env.CHROMIUM_PATH } : {}),
  args: ['--disable-dev-shm-usage', '--enable-webgl', '--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader'] });
const resultFor = (name, viewport, reducedMotion = 'no-preference') => ({
  name, viewport, reducedMotion, errors: [], frames: [], files: [],
  seenGame: false, deckSetup: null, completed: false,
});

async function openFight(test, { mode = 'complete', recordVideo = false } = {}) {
  const ctx = await browser.newContext({
    viewport: test.viewport,
    reducedMotion: test.reducedMotion,
    recordVideo: recordVideo ? { dir: OUT, size: { width: 1280, height: 720 } } : undefined,
    deviceScaleFactor: 1,
  });
  const page = await ctx.newPage();
  page.on('pageerror', (err) => test.errors.push(err.message));
  const url = `${BASE}/melee.html?exchange=9&fighter=hero`;
  await page.goto(url, { waitUntil: 'domcontentloaded', timeout: 45000 });
  await page.getByRole('button', { name: '싸운다' }).waitFor({ state: 'visible', timeout: 45000 });
  await page.waitForFunction(() => { const b = [...document.querySelectorAll('button')].find(x => x.textContent?.trim() === '싸운다'); return b && !b.disabled; }, null, { timeout: 60000 });
  if (mode === 'basic') await page.getByRole('button', { name: /기본 덱/ }).click();
  await page.screenshot({ path: path.join(OUT, `${test.name}-menu.png`) });
  await page.getByRole('button', { name: '싸운다' }).click();
  await page.locator('.melee-root[data-fighter="hero"] .melee-hand .melee-card').first().waitFor({ timeout: 45000 });
  await page.locator('.melee-root .melee-loading').waitFor({ state: 'hidden', timeout: 45000 });
  test.seenGame = await page.locator('.melee-root.is-nine-review canvas.melee-canvas').count() === 1;
  check(test.seenGame, `${test.name}: real Pixi canvas and nine-zone battle mounted`);
  return { ctx, page };
}

async function placeRows(page, count) {
  const wide = page.locator('.melee-hand .melee-card.k-wide');
  check((await wide.count()) >= count, `At least ${count} real wide guard cards in hand`);
  for (let i = 0; i < count; i++) {
    await wide.nth(i).focus();
    await page.keyboard.press('Enter');
    await page.waitForTimeout(90);
    await page.keyboard.press(String([2, 5, 8][i])); // keyboard 1..9 -> actual zone 0..8
    await page.waitForTimeout(90);
  }
  await page.locator('.melee-go').first().waitFor({ state: 'visible' });
  const go = page.locator('.melee-plan .melee-go');
  await go.waitFor({ timeout: 15000 });
  check(await go.isEnabled(), `${count} legal real cards form an executable plan`);
}

async function installObserver(page) {
  await page.evaluate(() => {
    window.__nineQa = { frames: [], events: [], first: performance.now(), lastFrame: undefined };
    new MutationObserver(() => {
      const data = window.__nineQa;
      if (!data) return;
      const root = document.querySelector('.melee-root');
      if (root) data.currentPlaying = root.classList.contains('is-playing');
      const el = document.querySelector('[data-testid="melee-approved-nine-cinematic"]');
      if (el) {
        const frame = Number(el.dataset.frame), contactCount = Number(el.dataset.contactCount);
        if (frame !== data.lastFrame) {
          data.frames.push({ frame, contactCount, tMs: Math.round(performance.now() - data.first) });
          data.lastFrame = frame;
        }
      } else data.lastFrame = undefined;
    }).observe(document.documentElement, { childList: true, subtree: true, attributes: true,
      attributeFilter: ['data-frame', 'data-contact-count', 'class'] });
  });
}

async function runSuccess() {
  const test = resultFor('success-desktop', { width: 1440, height: 900 });
  scenarios.push(test);
  const { ctx, page } = await openFight(test, { recordVideo: true });
  await installObserver(page);
  await placeRows(page, 3);
  await page.screenshot({ path: path.join(OUT, 'success-planning.png') });
  test.deckSetup = await page.locator('.melee-energy').getAttribute('aria-label');
  await page.locator('.melee-plan .melee-go').click();
  await page.locator('.melee-root.is-playing').waitFor({ timeout: 10000 });
  try {
    await page.waitForFunction(() => (window.__nineQa?.frames ?? []).some((x) => x.frame === 8), null, { timeout: 70000 });
    await page.screenshot({ path: path.join(OUT, 'success-combat-frame08.png') });
  } catch (err) { failures.push('Success: cinematic did not reach frame 08'); console.error(err.message); }
  try { await page.waitForFunction(() => (window.__nineQa?.frames ?? []).some((x) => x.frame === 15), null, { timeout: 70000 }); }
  catch (err) { failures.push('Success: cinematic did not reach final frame 15'); console.error(err.message); }
  await page.locator('.melee-root.is-playing').waitFor({ state: 'hidden', timeout: 70000 });
  await page.screenshot({ path: path.join(OUT, 'success-after.png') });
  const result = await page.evaluate(() => ({
    frames: window.__nineQa?.frames || [],
    finalText: document.querySelector('.melee-hp:not(.s-enemy)')?.textContent || '',
    overlayVisible: !!document.querySelector('[data-testid="melee-approved-nine-cinematic"]'),
  }));
  test.frames = result.frames;
  test.completed = true;
  const frameSet = new Set(test.frames.map(x => x.frame));
  check([...Array(16).keys()].every(i => frameSet.has(i)), `Success: all 16 approved original frames visible in actual game (${[...frameSet].sort((a,b)=>a-b).join(',')})`);
  check(test.frames.filter(x => x.frame >= 2 && x.frame <= 10).every(x => x.contactCount === x.frame - 1), 'Success: frames 2..10 match engine contacts 1..9');
  check(!result.overlayVisible, 'Success: overlay removed at end of actual turn');
  check(test.errors.length === 0, `Success: browser page errors (${test.errors.join('; ')})`);
  await page.close(); await ctx.close();
  return test;
}

async function runFailure() {
  const test = resultFor('missing-card', { width: 1280, height: 720 });
  scenarios.push(test);
  const { ctx, page } = await openFight(test, { recordVideo: true });
  await installObserver(page);
  await placeRows(page, 2);
  test.deckSetup = await page.locator('.melee-energy').getAttribute('aria-label');
  await page.screenshot({ path: path.join(OUT, 'missing-card-planning.png') });
  await page.locator('.melee-plan .melee-go').click();
  await page.locator('.melee-root.is-playing').waitFor({ timeout: 10000 });
  await page.locator('.melee-root.is-playing').waitFor({ state: 'hidden', timeout: 70000 });
  test.frames = await page.evaluate(() => window.__nineQa?.frames || []);
  await page.screenshot({ path: path.join(OUT, 'missing-card-after.png') });
  check(test.frames.length === 0, 'Missing-card failure: no approved success cinematic shown');
  check(test.errors.length === 0, `Missing-card: browser errors (${test.errors.join('; ')})`);
  test.completed = true;
  await page.close(); await ctx.close();
}

async function runSkip() {
  const test = resultFor('skip-mode', { width: 844, height: 390 });
  scenarios.push(test);
  const { ctx, page } = await openFight(test);
  await installObserver(page);
  await placeRows(page, 3);
  await page.locator('.melee-plan .melee-go').click();
  await page.locator('.melee-root.is-playing').waitFor({ timeout: 10000 });
  await page.getByRole('button', { name: '넘기기' }).click();
  await page.locator('.melee-root.is-playing').waitFor({ state: 'hidden', timeout: 15000 });
  const visible = await page.locator('[data-testid="melee-approved-nine-cinematic"]').count();
  check(visible === 0, 'Skip: cinematic fully disposed on skip');
  await page.screenshot({ path: path.join(OUT, 'skip-after.png') });
  test.completed = true;
  await page.close(); await ctx.close();
}

async function runReduced() {
  const test = resultFor('reduced-motion', { width: 568, height: 320 }, 'reduce');
  scenarios.push(test);
  const { ctx, page } = await openFight(test);
  await installObserver(page);
  await placeRows(page, 3);
  await page.locator('.melee-plan .melee-go').click();
  await page.locator('.melee-root.is-playing').waitFor({ timeout: 10000 });
  await page.getByRole('button', { name: '넘기기' }).click();
  await page.locator('.melee-root.is-playing').waitFor({ state: 'hidden', timeout: 15000 });
  const frames = await page.evaluate(() => window.__nineQa?.frames || []);
  check(frames.length === 0, 'Reduced motion: animated approved cinematic suppressed');
  await page.screenshot({ path: path.join(OUT, 'reduced-motion-after.png') });
  test.completed = true;
  await page.close(); await ctx.close();
}

try {
  await runSuccess();
  await runFailure();
  await runSkip();
  await runReduced();
} catch (error) {
  failures.push(`QA aborted: ${error.stack || error}`);
  console.error(error);
} finally {
  await browser.close();
  fs.writeFileSync(path.join(OUT, 'report.json'), JSON.stringify({ base: BASE, headless: true,
    scenarios, failures, elapsedMs: Date.now() - started,
    disclaimer: 'Automated browser evidence only, NOT human aesthetic approval or verified physical phone',
  }, null, 2));
}
console.log(`REAL NINE-ZONE BROWSER QA: ${failures.length ? 'FAIL' : 'PASS'}; ${scenarios.length} scenarios, ${failures.length} failures`);
process.exit(failures.length ? 1 : 0);