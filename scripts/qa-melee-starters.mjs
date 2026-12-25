import { previewStoragePrefix } from '../src/melee/storage-scope.js';
// Four real starting decks. A single synthetic pending marker skips combat;
// qa-melee-accord covers reaching the same reward through the actual gate fight.
import assert from 'node:assert/strict';
import { mkdir } from 'node:fs/promises';
import { pathToFileURL } from 'node:url';

const { chromium } = await import(process.env.PLAYWRIGHT_MODULE ? pathToFileURL(process.env.PLAYWRIGHT_MODULE).href : 'playwright');
const out = process.env.QA_OUT || '/tmp/melee-starters';
await mkdir(out, { recursive: true });
const base = new URL('melee.html', process.env.BASE_URL || 'http://127.0.0.1:4176/');
const prefix = previewStoragePrefix(new URL(base).pathname);
const browser = await chromium.launch({ executablePath: process.env.CHROMIUM_PATH, args: ['--enable-unsafe-swiftshader'] });

async function check(fighter, index, width, height) {
  const id = [fighter, index, width].join('-');
  const page = await browser.newPage({ viewport: { width, height }, isMobile: true, hasTouch: true, reducedMotion: 'reduce' });
  page.setDefaultTimeout(20000);
  const errors = [];
  page.on('pageerror', error => errors.push(error.message));
  page.on('response', r => { if (r.status() >= 400 && !r.url().endsWith('/favicon.ico')) errors.push(r.url()); });
  const tap = name => page.getByRole('button', { name, exact: true }).tap();
  const shot = async name => page.screenshot({ path: out + '/' + id + '-' + name + '.png' });
  const go = run => page.goto(base.href + '?run=' + run + '&fighter=' + fighter + '&seed=11&ego=0');
  const key = prefix + 'melee:deck-run:v1:' + fighter;
  const read = () => page.evaluate(k => JSON.parse(localStorage.getItem(k)), key);

  await page.addInitScript(({f, prefix}) => {
    localStorage.setItem(prefix + 'melee:deck-meta:v1:' + f, JSON.stringify({ acts: 2, clears: 0 }));
    localStorage.setItem(prefix + 'melee:combat-settings:v1', JSON.stringify({ muted: true }));
    window.contexts = 0;
    window.AudioContext = class extends AudioContext { constructor(...args) { super(...args); window.contexts++; } };
  }, {f: fighter, prefix});
  await go('new');
  const card = page.locator('.deck-starter-list button').nth(index);
  await card.tap();
  await card.locator('canvas[data-frame="poster"]').waitFor();
  await page.evaluate(() => document.fonts.ready);
  const doctrine = await card.getAttribute('data-doctrine');
  const relic = await page.locator('.starter-companion').getAttribute('data-relic');
  assert.ok(doctrine && relic);
  assert.deepEqual(await page.locator('.deck-doctrines button').evaluateAll(nodes => nodes.filter(node => {
    const b = node.getBoundingClientRect();
    return b.height && (b.left < 0 || b.right > innerWidth || b.height < 44 || b.bottom > innerHeight || node.scrollWidth > node.clientWidth + 1);
  }).map(n => n.innerText)), [], id);
  await shot('deck');
  await tap('첫 보상');
  const offers = await page.locator('dialog[open] [data-card]').evaluateAll(nodes =>
    nodes.map(n => ({ kind: n.dataset.card, name: n.querySelector('b').innerText })));
  assert.equal(offers.length, 3);
  await shot('guide');
  await page.keyboard.press('Escape');
  await page.waitForFunction(() => document.activeElement.textContent.includes('첫 보상'));
  await tap('시작 10장');
  await page.locator('dialog[open]').getByText(offers[0].name, { exact: false }).first().waitFor();
  await page.keyboard.press('Escape');
  if (width >= 390 && width !== 1280) {
    await page.emulateMedia({ reducedMotion: 'no-preference' });
    // A locator can poll more slowly than a hit lasts. Observe the canvas
    // at paint time, including the case where the selected deck is tapped again.
    await card.evaluate(node => {
      window.samples = [];
      const observer = new MutationObserver(() => {
        const frame = node.querySelector('canvas').dataset.frame;
        if (frame !== window.samples.at(-1)) window.samples.push(frame);
        if (frame === 'held') observer.disconnect();
      });
      node.addEventListener('click', () => {
        observer.observe(node, { attributes: true, subtree: true, attributeFilter: ['data-frame'] });
      }, { capture:true, once:true });
    });
    await card.tap();
    await page.waitForFunction(() => window.samples.includes('contact'));
    await shot('contact');
    await card.locator('canvas[data-frame="held"]').waitFor();
    assert.deepEqual(await page.evaluate(() => window.samples), ['catch', 'contact', 'held']);
    assert.equal(await page.evaluate(() => window.contexts), 0);
    await page.emulateMedia({ reducedMotion: 'reduce' });
  }
  await tap('이 덱으로 새 원정 시작');
  // The two inherited boons bring a returning traveler to the hearth.
  await page.locator('dialog.hearth[open]').waitFor();
  const started = await read();
  assert.equal(started.doctrine, doctrine);
  assert.deepEqual(started.relics, [relic]);
  assert.equal(started.deck.length, 10);
  assert.ok(started.deck.includes(offers[0].kind) && started.deck.some(c => c.endsWith('+')));
  await go('new');
  await tap('이 덱으로 새 원정 시작');
  await tap('돌아가기');
  assert.deepEqual(await read(), started);

  await page.evaluate(([k, r]) => localStorage.setItem(k, JSON.stringify({ ...r, pending: true })), [key, { ...started, hp: process.env.QA_READ ? 35 : 73 }]);
  await go('1');
  await page.locator('#growth-options button').first().tap();
  await page.evaluate(() => document.fonts.ready);
  const plates = async (selector, count) => {
    const measured = await page.locator(selector + ' .deck-choice-art img[data-painting]').evaluateAll(async images => {
      await Promise.all(images.map(img => img.decode()));
      return { unique: new Set(images.map(img => img.currentSrc)).size,
        sizes: images.map(img => [img.naturalWidth, img.naturalHeight]) };
    });
    assert.equal(measured.unique, count, id + ' pictures');
    assert.deepEqual(measured.sizes, Array(count).fill([128,96]));
    const studies = await page.locator(selector + ' .offer-study').evaluateAll(async frames => {
      return Promise.all(frames.map(async frame => {
        const actor = frame.querySelector('.offer-actor');
        const plate = frame.querySelector('img');
        const {width:w, height:h} = frame.getBoundingClientRect();
        const needsActor = !!frame.closest('#growth-options') || w >= 200 || w >= 1.7*h;
        const bg = getComputedStyle(actor).backgroundImage;
        if (plate.width < 60 || plate.height < 55 || actor.offsetHeight < 55 || actor.getAnimations().length) return false;
        if (!needsActor) return bg === 'none';
        if (!bg.startsWith('url(')) return false;
        const sheet = new Image();
        sheet.src = bg.slice(5,-2);
        await sheet.decode();
        return sheet.naturalWidth === 1280 && sheet.naturalHeight % 160 === 0;
      }));
    });
    // A plate that already shows her stands alone. Every other offer keeps its bearer.
    const alone = await page.locator(selector + ' .deck-choice-art').evaluateAll(cells => cells
      .filter(cell => cell.querySelector('img[data-painting]') && !cell.querySelector('.offer-study'))
      .map(cell => cell.querySelector('img').currentSrc.split('/').at(-1)));
    for (const file of alone) assert.match(file, /^(hero-(heroFocus|heroLunge|ironPoint|ironSet|oathEdge)|liv-(livCoil|hookReap|livBleed)|(hero|liv)-\w+-scene)-/, id + ' lost its bearer');
    assert.deepEqual(studies, Array(count - alone.length).fill(true), id + ' bearer, plate and reduced-motion pose');
  };
  await plates('#growth-options', 2);
  await shot('path');
  await tap('성장 확정');
  await page.locator('.deck-reward-list button').nth(1).tap();
  const positions = () => page.locator('.deck-reward-list button,.deck-card-inspect button').evaluateAll(nodes =>
    nodes.map(n => { const b = n.getBoundingClientRect(); return [b.x,b.y,b.width,b.height]; }));
  const first = await positions();
  const collisions = await page.locator('.deck-choice-receipt').evaluate(node => {
    const banner = node.getBoundingClientRect();
    return [...document.querySelectorAll('.bell-run button, .bell-run summary, .deck-card-inspect')].filter(e => {
      const b = e.getBoundingClientRect();
      if (!b.height || !e.checkVisibility()) return false;
      // On a short phone the page scrolls under the held heading. A row behind it is not covered by the banner.
      const heading = node.closest('.deck-run-heading');
      if (scrollY && !heading.contains(e) && getComputedStyle(heading).position === 'sticky') return b.height < 44;
      return b.height < 44 || (Math.max(banner.left,b.left) < Math.min(banner.right,b.right) &&
        Math.max(banner.top,b.top) < Math.min(banner.bottom,b.bottom));
    }).map(e => e.innerText);
  });
  assert.deepEqual(collisions, [], id);
  await plates('.deck-reward-list', 3);
  await shot('award');
  await page.locator('.deck-choice-receipt').waitFor({ state: 'detached' });
  assert.deepEqual(await positions(), first, id + ' reward moved');
  // The inspect panel used to scroll into place at 20% scale. The last
  // 80% (including confirm) then unfolded below the bottom of the screen.
  const rewards = page.locator('.deck-reward-list button');
  const reachable = async label => {
    const outside = await page.locator('.deck-reward-card-layout').evaluate(async deck => {
      await Promise.all(deck.getAnimations({ subtree: true })
        .filter(anim => anim.animationName === 'pix-unfold').map(anim => anim.finished));
      const cards = Array.from(deck.querySelectorAll('.deck-choice-card'));
      const confirm = deck.querySelector('.deck-inspect-actions .deck-run-primary');
      if (!confirm || cards.length !== 3) return ['missing controls'];
      return [...cards, confirm].filter(target => {
        const box = target.getBoundingClientRect();
        const center = document.elementFromPoint(box.x + box.width / 2, box.y + box.height / 2);
        return box.top < -1 || box.bottom > innerHeight + 1 || box.height < 44 ||
          box.left < -1 || box.right > innerWidth + 1 || !target.contains(center);
      }).map(target => target.innerText);
    });
    assert.deepEqual(outside, [], id + ' ' + label);
  };
  await reachable('selected');
  if (width < 400 && height < 721) {
    // Revealing the confirm button must not push the title, health or way out off a short phone.
    for (const index of [0, 1, 2]) {
      await rewards.nth(index).tap();
      await reachable('short ' + index);
      const hidden = await page.locator('.deck-run-heading').evaluate(head => [head.querySelector('img'), head.querySelector('h1'),
        ...head.querySelectorAll('button')].filter(node => {
        const b = node.getBoundingClientRect();
        if (!b.height) return false; // inside a closed dialog
        const at = document.elementFromPoint(b.x + b.width / 2, b.y + b.height / 2);
        return b.top < 0 || !head.contains(at);
      }).map(node => node.textContent || node.tagName));
      assert.deepEqual(hidden, [], id + ' heading hidden with reward ' + index);
    }
  }
  if (process.env.QA_READ) {
    await page.locator('.mark-heart[data-stamp="wound"]').waitFor();
    for (const colorScheme of ['light','dark']) {
      await page.emulateMedia({ forcedColors:'active',colorScheme });
      const result = await page.evaluate(() => {
        const stamps = [...document.querySelectorAll('.deck-run .road-mark')].filter(n => n.offsetHeight);
        const unreadable = stamps.filter(n => {
          const css = getComputedStyle(n);
          return !n.querySelector('svg')?.getClientRects().length || css.backgroundColor === 'rgba(0, 0, 0, 0)'
            || css.backgroundColor === css.color || css.backgroundImage !== 'none';
        });
        const grid = [...document.querySelectorAll('.deck-choice-card .melee-shape')].find(n => n.offsetWidth);
        const fill = el => getComputedStyle(el).backgroundColor;
        return { count:stamps.length, missing:unreadable.map(n => n.dataset.stamp),
          invisible:grid && fill(grid.querySelector('i.on')) === fill(grid.querySelector('i:not(.on)')) };
      });
      assert.ok(result.count > 4, id);
      assert.deepEqual(result.missing,[],id);
      assert.ok(!result.invisible,id);
      await reachable(colorScheme);
      await shot('contrast-'+colorScheme);
    }
    await page.emulateMedia({ forcedColors:'none',colorScheme:'no-preference' });
    const larger = await page.addStyleTag({content:
      '.bell-run :is(.deck-card-inspect p,.deck-choice-text,.deck-choice-caption strong,.rule-icon){font-size:18px!important}'});
    assert.ok(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth+1 &&
      [...document.querySelectorAll('main,.deck-card-inspect,.deck-choice-caption,.run-utilities,.deck-run-heading')]
        .every(n => n.scrollWidth <= n.clientWidth+1)),id + ' larger type forces a horizontal scroll');
    await page.locator('.deck-card-inspect .deck-run-primary').scrollIntoViewIfNeeded();
    await shot('large-type');
    await larger.evaluate(n => n.remove());
  }
  const names = await rewards.allInnerTexts();
  assert.equal(names.length, 3);
  for (const { name } of offers.slice(1)) assert.ok(names.some(s => s.includes(name)), name);
  // Remount the panel with motion on once, then try every candidate
  // without auto-scrolling to the confirm button.
  await page.emulateMedia({ reducedMotion: 'no-preference' });
  await page.reload();
  for (const index of [0, 2, 1]) {
    await rewards.nth(index).tap();
    await reachable('motion ' + index);
    // Her own painting is the whole picture. There is no second figure to perform.
    const chosen = page.locator('.deck-reward-list [aria-pressed=true]');
    if (!await chosen.locator('.offer-study').count()) { assert.ok(await chosen.locator('img[data-painting]').isVisible()); continue; }
    const active = await chosen.locator('.offer-actor').evaluate(actor =>
      actor.getAnimations().some(a => a.animationName === 'offer-demonstration' && a.effect.getTiming().iterations === 1));
    assert.ok(active, id + ' one performance per selection');
  }
  if (width === 320 || width === 568) {
    await tap('교체하기');
    const select = page.locator('.deck-swap-field select');
    const value = await select.locator('option').evaluateAll(nodes => nodes.find(o => o.value && !o.disabled).value);
    await select.selectOption(value);
    await reachable('replacement');
    await shot('swap');
    await tap('교체 취소');
    await page.locator('.bell-compare').tap();
    await reachable('compare');
    await page.locator('.bell-compare').tap();
    await reachable('summary');
  }
  await tap('덱에 추가');
  const earned = await read();
  assert.equal(earned.deck.length, 12);
  assert.ok(earned.deck.includes(offers[1].kind));
  // Seed the third fork independently on each path. The receipt must keep
  // the selected line and show its learned form, even after comparison.
  if (process.env.QA_FORM) {
    const { techTreeFor } = await import('../src/melee/campaign/tech-trees.js');
    const tree = techTreeFor(fighter,doctrine);
    for (const lane of ['left','right']) {
      const pending = {...earned,index:3,pending:true,tree:[lane+'-fork',lane+'-form']};
      await page.evaluate(([k,r])=>localStorage.setItem(k,JSON.stringify(r)),[key,pending]);
      await page.emulateMedia({reducedMotion:'reduce'});
      await go('1');
      const choices = page.locator('#growth-options .deck-choice-card');
      await choices.nth(1).tap();
      const form = tree.nodes.find(n => n.id === pending.tree[1]).effects.form;
      const guard = {point:'assist',row:'wide',cross:'cut'}[form];
      const sources = await choices.locator('img[data-painting]').evaluateAll(async nodes =>
        Promise.all(nodes.map(async n => { await n.decode(); return n.currentSrc; })));
      assert.ok(sources[0].includes(fighter+'-'+tree.technique), sources[0]);
      assert.ok(sources[1].includes(fighter+'-'+guard+'-scene'), sources[1]);
      await shot('form-'+lane);
      await tap('효과 비교');
      await tap('효과 접기');
      await tap('성장 확정');
      assert.deepEqual((await read()).tree,[...pending.tree, lane+'-guard']);
    }
  }
  assert.deepEqual(errors, []);
  await page.close();
  console.log(id, doctrine, relic, 'pass');
}

try {
  for (const args of [['hero',0,568,320],['hero',1,658,320],['liv',0,390,720],['liv',1,844,390],['hero',0,320,568],['liv',1,1280,720],['liv',0,375,667]].filter((_, i) => !process.env.QA_CASES || process.env.QA_CASES.split(',').includes(String(i)))) {
    await check(...args);
  }
} finally { await browser.close(); }
