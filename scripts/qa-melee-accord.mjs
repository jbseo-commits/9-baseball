// Mobile Chromium, a new local profile per fighter. Real cards and rewards, no injected checkpoint.
// BASE_URL=http://127.0.0.1:4176/ CHROMIUM_PATH=/usr/bin/chromium node scripts/qa-melee-accord.mjs
import { mkdir } from 'node:fs/promises';
import { pathToFileURL } from 'node:url';
import assert from 'node:assert/strict';

const { chromium } = await import(process.env.PLAYWRIGHT_MODULE ? pathToFileURL(process.env.PLAYWRIGHT_MODULE).href : 'playwright');
const out = process.env.QA_OUT || '/tmp/melee-accord';
const base = new URL('melee.html', process.env.BASE_URL || 'http://127.0.0.1:4176/');
const browser = await chromium.launch({ executablePath: process.env.CHROMIUM_PATH, args: ['--enable-unsafe-swiftshader'] });
await mkdir(out, { recursive: true });

async function gate(fighter, width, height) {
  const page = await browser.newPage({ isMobile: true, hasTouch: true, reducedMotion: 'reduce', viewport: { width, height } });
  const errors = [];
  page.on('pageerror', e => errors.push(e.message));
  page.on('response', r => { if (r.status() >= 400 && !r.url().endsWith('favicon.ico')) errors.push(r.url()); });
  const shot = async label => {
    await page.evaluate(() => document.fonts.ready);
    await page.waitForTimeout(550);
    await page.screenshot({ path: out + '/' + fighter + '-' + label + '.png' });
  };
  const tap = name => page.getByRole('button', { name, exact: true }).tap();
  const observe = async selector => page.locator(selector).waitFor({ state: 'visible', timeout: 60000 });
  const book = page.locator('.gate-memory');
  const url = run => base.href + '?run=' + run + '&fighter=' + fighter + '&seed=11&ego=1';
  try {
    await page.goto(url('new'));
    await page.getByRole('button', { name: /이 덱으로/ }).first().tap();
    const passage = page.locator('.gate-passage');
    await observe('.gate-passage[data-shot=approach]');
    await shot('passage-approach');
    await tap('문틈을 들여다본다');
    await observe('.gate-passage[data-shot=wheel]');
    await shot('passage-wheel');
    await tap('속으로 연을 불러 본다');
    await observe('.gate-passage[data-shot=pact]');
    await shot('passage-pact');
    await page.locator('.memory-invite').tap();
    await observe('.gate-memory');
    await page.keyboard.press('Escape');
    await book.waitFor({ state: 'detached' });
    assert.equal(await passage.getAttribute('data-shot'), 'pact');
    await page.locator('.memory-invite').tap();
    await book.locator('h2').tap();
    await shot('opening');
    assert.equal(await page.locator('dialog[open]').count(), 2);
    for (const step of ['다음', '다음', fighter === 'hero' ? '검집을 살핀다' : '흙을 걷어 낸다', '다음', '돌아간다']) {
      await book.getByRole('button', { name: step, exact: true }).tap();
    }
    await tap('들어간다');
    await tap('싸운다');
    await observe('.ego-orders');
    const orders = page.getByRole('group', { name: '지시', exact: true });
    assert.equal(await orders.getByRole('button', { name: '네가 정해', exact: true }).getAttribute('aria-pressed'), 'true');
    await tap(fighter === 'hero' ? '몸부터 지켜' : '괜찮아, 쳐');
    const outcome = page.getByRole('button', { name: '경로 계속', exact: true });
    await outcome.waitFor({ timeout: 240000 });
    await shot('win');
    await outcome.tap();
    await observe('.deck-run-rewards');
    await shot('rewards');
    const read = async () => {
      await page.locator('.memory-seal').tap();
      const title = await book.locator('h2').innerText();
      assert.match(title, fighter === 'hero' ? /기사단/ : /이송 기록/);
      await shot('after');
      await book.getByRole('button', { name: '돌아간다' }).tap();
      return title;
    };
    const journal = () => page.evaluate(() => JSON.stringify(Object.entries(localStorage).sort()));
    const saved = await journal();
    const end = await read();
    assert.equal(await journal(), saved);
    await page.goto(url('1'));
    await observe('.deck-run-rewards');
    assert.equal(await read(), end);
    await page.locator('#growth-options button').first().tap();
    await tap('성장 확정');
    await page.locator('.deck-reward-list button').first().tap();
    await shot('card');
    await tap('덱에 추가');
    await page.locator('.deck-reward-list').waitFor({ state: 'detached' });
    assert.notEqual(await journal(), saved);
    assert.deepEqual(errors, []);
    console.log(fighter, width, height, 'gate, orders, victory, rewards, replay and reload OK');
  } catch (error) {
    await shot('error');
    console.error(errors, (await page.locator('body').innerText()).slice(0, 450));
    throw error;
  } finally { await page.close(); }
}

// Public fight URL, no stubbed stage, game clock or saved state. The only input
// for the first two turns is a single tap. Record even short-lived DOM cues.
async function boss(fighter, width, height) {
  const page = await browser.newPage({ isMobile: true, hasTouch: true, viewport: { width, height } });
  const errors = [];
  page.on('pageerror', e => errors.push(e.message));
  page.on('response', r => { if (r.status() >= 400 && !r.url().endsWith('favicon.ico')) errors.push(r.url()); });
  await page.addInitScript(() => {
    const log = window.egoLog = { lines: [], ruptures: [], slaps: 0, cards: [], chosen: [], turns: 0, conflicts: [], checked: [] };
    const checkLayout = el => {
      if (!el.isConnected || !document.querySelector('.ego-note')) return;
      const rect = sel => document.querySelector(sel)?.getBoundingClientRect();
      const overlaps = (a, b) => a && b && a.right > b.left && b.right > a.left && a.bottom > b.top && b.bottom > a.top;
      for (const [a, b] of [['.ego-note', '.ego-bubble'], ['.ego-bar', '.melee-intent-brief'],
        ['.ego-orders', '.melee-hand'], ['.ego-orders', '.melee-overhead'], ['.ego-orders', '.s-enemy']]) {
        if (overlaps(rect(a), rect(b))) log.conflicts.push([a, b]);
      }
      log.checked.push(el.textContent);
    };
    let prev, prevCut, slapping, card, playing;
    new MutationObserver(() => {
      const el = document.querySelector('.ego-bubble');
      const slap = !!document.querySelector('.ego-orders button[data-ego-slapped]');
      const pick = document.querySelector('.melee-hand [data-ego-look]');
      const play = !!document.querySelector('.melee-root.is-playing');
      const cut = document.querySelector('.ego-rupture');
      if (cut && cut !== prevCut) {
        log.ruptures.push(cut.dataset.face);
        const surface = cut.querySelector('canvas');
        if (getComputedStyle(cut).pointerEvents !== 'none' || !surface) log.conflicts.push('refusal stage');
        // A URL or a mounted canvas alone does not prove the face was visible.
        // Sample inside the tear, independent of whether she has a line left.
        else setTimeout(() => {
          const pixels = surface.getContext('2d').getImageData(140, 60, 130, 60).data;
          if (!cut.isConnected || !pixels.some((v, i) => i % 4 === 0 && v > 150)) {
            log.conflicts.push(['empty portrait', cut.dataset.face]);
          }
        }, 240);
      }
      prevCut = cut;
      if (el && prev !== el) {
        log.lines.push(el.textContent);
        // Check while the bubble is live, even if capturing a GPU frame takes longer.
        setTimeout(() => checkLayout(el), 240);
      }
      if (slap && !slapping) log.slaps++;
      if (pick && pick !== card) log.cards.push(pick.dataset.source);
      if (play && !playing) {
        log.turns++;
        const strip = document.querySelector('.ego-picks');
        if (strip) {
          log.chosen.push([...strip.querySelectorAll('li')].map(n => n.dataset.source));
          const r = strip.getBoundingClientRect();
          const controls = document.querySelector('.ego-bar').getBoundingClientRect();
          if (!r.height || r.left < -1 || (innerHeight > innerWidth ? r.bottom > controls.top : r.right > controls.left) ||
              strip.scrollWidth > r.width + 1 || strip.scrollHeight > r.height + 1) {
            log.conflicts.push(['chosen card bounds', r.toJSON(), strip.scrollWidth, strip.scrollHeight]);
          }
          if (strip.querySelector('[data-impact]')) log.conflicts.push('impact before flight');
        }
      }
      prev = el; slapping = slap; card = pick; playing = play;
    }).observe(document, { subtree: true, childList: true, attributes: true,
      attributeFilter: ['data-ego-slapped', 'data-ego-look', 'class'] });
  });
  try {
    await page.goto(base.href + '?ego=1&fight=BELL-B01&fighter=' + fighter + '&seed=2');
    const hero = fighter === 'hero';
    const buttons = page.locator('.ego-orders button');
    await buttons.first().waitFor({ timeout: 60000 });
    if (hero) await page.getByRole('button', { name: '몸부터 지켜', exact: true }).tap();
    const lines = hero ? ['손 치워.', '맞고 물러서는 법은, 이 손이 모른다.'] : ['기다리는 건 익숙해.'];
    for (const [i, line] of lines.entries()) {
      await page.waitForFunction(line => window.egoLog.lines.includes(line), line, { timeout: 90000 });
      await page.screenshot({ path: out + '/' + fighter + '-' + width + '-' + (i + 1) + '.png' });
    }
    if (width < height) {
      await page.waitForFunction(() => window.egoLog.chosen.length > 0);
      await page.screenshot({ path: out + '/' + fighter + '-' + width + '-chosen.png' });
    }
    await page.waitForFunction(n => window.egoLog.turns >= n, lines.length, { timeout: 90000 });
    const log = await page.evaluate(() => window.egoLog);
    assert.deepEqual(log.conflicts, []);
    assert.deepEqual(log.ruptures, hero ? ['hero-scorn', 'hero-pride'] : []);
    for (const line of lines) assert.ok(log.checked.includes(line), 'missed layout check: ' + line);
    assert.ok(log.chosen.length >= lines.length);
    assert.equal(await buttons.count(), 3);
    assert.equal(await page.locator('.ego-send, .ego-repeat, .ego-forecast').count(), 0);
    const fits = await buttons.evaluateAll(list => list.every(b => {
      const r = b.getBoundingClientRect();
      return r.top >= 0 && r.left >= 0 && r.right <= innerWidth && r.bottom <= innerHeight && r.height >= 44;
    }));
    assert.ok(fits);
    if (hero) {
      assert.equal(log.slaps, 2);
      assert.ok(log.lines.indexOf(lines[0]) < log.lines.indexOf(lines[1]));
      assert.ok(log.cards.includes('c10') && log.cards.includes('c2'));
      assert.ok(log.chosen[0].includes('c10') && !log.chosen[0].includes('c1'));
      assert.ok(log.chosen[1].includes('c2') && !log.chosen[1].includes('c7'));
    }
    assert.deepEqual(errors, []);
    console.log(fighter, width, height, log);
  } catch (error) {
    await page.screenshot({ path: out + '/' + fighter + '-error.png' });
    console.error(errors, await page.evaluate(() => window.egoLog), (await page.locator('body').innerText()).slice(0, 450));
    throw error;
  } finally { await page.close(); }
}

try {
  if (process.env.QA_ONLY !== 'gate') {
    await boss('hero', 658, 320);
    await boss('liv', 844, 390);
    await boss('hero', 390, 844);
    await boss('liv', 320, 568);
  }
  if (process.env.QA_ONLY !== 'boss') {
    await gate('hero', 568, 320);
    await gate('liv', 844, 390);
  }
} finally { await browser.close(); }
