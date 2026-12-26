// Check the whole opening and both choices in clean profiles on the production build.
// BASE_URL=... CHROMIUM_PATH=... PLAYWRIGHT_MODULE=... node scripts/qa-melee-opening.mjs
import { mkdir } from 'node:fs/promises';
import { pathToFileURL } from 'node:url';
import assert from 'node:assert/strict';
import { fighterFor } from '../src/melee/engine/fighters.js';

const { chromium } = await import(process.env.PLAYWRIGHT_MODULE ? pathToFileURL(process.env.PLAYWRIGHT_MODULE).href : 'playwright');
const out = process.env.QA_OUT || '/tmp/melee-opening';
const base = new URL('melee.html', process.env.BASE_URL || 'http://127.0.0.1:4176/');
const browser = await chromium.launch({ executablePath: process.env.CHROMIUM_PATH, args: ['--enable-unsafe-swiftshader'] });
await mkdir(out, { recursive: true });

async function see(width, height, ego) {
  const page = await browser.newPage({ viewport: { width, height }, isMobile: true, hasTouch: true, reducedMotion: 'reduce' });
  const issues = [];
  page.setDefaultTimeout(35000);
  page.on('pageerror', e => issues.push(e.message));
  page.on('response', r => { if (r.status() >= 400 && !r.url().endsWith('favicon.ico')) issues.push(r.url()); });
  const tap = name => page.getByRole('button', { name, exact: true }).tap();
  const check = async label => {
    await page.evaluate(() => document.fonts.ready);
    await page.waitForTimeout(230);
    const problems = await page.evaluate(() => {
      const failures = [];
      for (const el of document.querySelectorAll('main button:enabled, .world-cut-text, .world-cut-line, .story-voice, .premiere-vow, .premiere-deck summary, .premiere-actor-caption h2, main h1')) {
        const b = el.getBoundingClientRect();
        if (!b.height || !b.width) continue;
        const button = el.matches('button,summary');
        const hit = document.elementFromPoint(b.x + b.width / 2, b.y + b.height / 2);
        const badHit = button && (b.height < 43.9 || b.width < 43.9 || !el.contains(hit));
        const outside = b.x < -1 || b.top < -1 || b.bottom > innerHeight + 1 || b.right > innerWidth + 1;
        const scrolls = /auto|scroll|hidden|clip/.test(getComputedStyle(el).overflow);
        if (badHit || outside || (!button && scrolls && (el.scrollWidth > el.clientWidth + 1 || el.scrollHeight > el.clientHeight + 1))) {
          failures.push([el.className, el.textContent.slice(0, 20), b.x, b.y, b.width, b.height, hit?.className]);
        }
      }
      return failures;
    });
    if (problems.length) issues.push([label, ...problems]);
    await page.screenshot({ path: out + '/' + width + '-' + label + '.png' });
  };
  try {
    await page.goto(base.href + '?ego=' + Number(ego));
    await page.locator('.premiere-title[data-phase=rest]').waitFor();
    await check('title');
    await tap('게임 시작');
    await page.locator('.first-clash').waitFor();
    await check('clash');
    await page.locator('.clash-story').tap();
    for (const [index, phase] of [null, 'fallen', 'sent', 'aim', ego ? 'curl' : 'open'].entries()) {
      const marker = index ? '.intro-stage[data-phase=' + phase + ']' : '.world-intro[data-slide="0"]';
      await page.locator(marker).waitFor();
      await check('intro' + index);
      await page.locator('.world-cut-next').tap();
    }
    for (const id of ['hero','liv']) {
      await page.locator('.premiere-options button[data-fighter=' + id + ']').tap();
      await page.locator('.premiere-portrait img').evaluate(img => img.decode());
      assert.equal(await page.locator('.premiere-vow').innerText(), fighterFor(id).hook);
      await check('roster-' + id);
      await tap('큰 그림 보기');
      await page.locator('.premiere-deck summary').tap();
      await check('deck-' + id);
      const visible = await page.locator('.premiere-deck li').first().evaluate(card => {
        const box = card.getBoundingClientRect();
        return Math.min(box.bottom, card.closest('details').getBoundingClientRect().bottom) - box.top;
      });
      assert.ok(visible >= 36, 'First card hidden, visible height ' + visible + ' at ' + width);
      const last = page.locator('.premiere-deck li').last();
      await last.scrollIntoViewIfNeeded();
      await page.locator('.premiere-deck summary').tap();
      await tap('전신 보기');
    }
    await tap('타이틀');
    await tap(ego ? '덱빌딩 모드' : '에고 모드');
    await tap('게임 시작');
    await page.locator('.first-clash').waitFor();
    await check('other-clash');
    await tap(ego ? '넓은 가드' : '네가 정해');
    await page.locator('.first-clash[data-phase=answer]').waitFor();
    await check('other-answer');
    await page.locator('.clash-story').tap();
    await page.locator('.intro-stage[data-phase=' + (ego ? 'open' : 'curl') + ']').waitFor();
    await check('other-hand');
    if (ego) {
      await tap('처음부터 보기');
      await page.locator('.world-intro[data-slide="0"]').waitFor();
      await tap('건너뛰기');
    } else {
      await tap('인물 선택');
    }
    await tap('타이틀');
    await tap('게임 시작');
    await page.locator('.premiere-options').waitFor();
    assert.deepEqual(issues, []);
    console.log(width, height, ego ? 'ego' : 'manual', 'opening, roster, deck and touches OK');
  } finally { await page.close(); }
}

try {
  for (const args of [[658,320,true], [390,720,false], [568,320,false], [320,568,true], [844,390,false], [768,1024,true], [1280,720,false]]) {
    if (!process.env.QA_WIDTH || args[0] === Number(process.env.QA_WIDTH)) await see(...args);
  }
} finally { await browser.close(); }
