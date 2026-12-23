// A fresh browser context for the two paths in the six-scene reel.
// Run against build:review. See docs/melee/SCENE-ACTING.ko.md.
import { mkdir } from 'node:fs/promises';
import { pathToFileURL } from 'node:url';
import assert from 'node:assert/strict';
import { runTreeOffers } from '../src/melee/campaign/tech-trees.js';
import { previewStoragePrefix } from '../src/melee/storage-scope.js';

const { chromium } = await import(process.env.PLAYWRIGHT_MODULE ? pathToFileURL(process.env.PLAYWRIGHT_MODULE).href : 'playwright');
const base = new URL('melee.html', process.env.BASE_URL || 'http://127.0.0.1:4176/');
const prefix = previewStoragePrefix(base.pathname);
const out = process.env.QA_OUT || '/tmp/melee-acting';
await mkdir(out, { recursive:true });
const browser = await chromium.launch({ executablePath:process.env.CHROMIUM_PATH, args:['--enable-unsafe-swiftshader'] });
const page = await browser.newPage({ isMobile:true, hasTouch:true, viewport:{ width:390, height:702 } });
const errors = [];
page.on('pageerror', e => errors.push(e.message));
page.on('response', r => { if (r.status() >= 400 && !r.url().endsWith('favicon.ico')) errors.push(r.url()); });

const first = selector => page.locator(selector).first();
const tap = selector => first(selector).tap();
const resize = (width,height) => page.setViewportSize({ width,height });
const choose = () => page.getByRole('button',{ name:/이 덱으로/ }).first().tap();
const read = key => page.evaluate(key => JSON.parse(localStorage.getItem(key)), prefix+key);
const store = (key,value) => page.evaluate(([key,value]) => localStorage.setItem(key,JSON.stringify(value)),[prefix+key,value]);

async function check(id,root) {
  await page.evaluate(() => document.fonts.ready);
  await page.waitForTimeout(100);
  const bad = await first(root).evaluate(root => {
    const problems = [];
    for (const node of root.querySelectorAll('article, .world-cut-text, .passage-beat')) {
      if (node.scrollHeight > node.clientHeight+2)
        problems.push(['vertical',node.className,node.scrollHeight,node.clientHeight]);
    }
    for (const node of root.querySelectorAll('button,article,section,.voice-ink')) {
      const r = node.getBoundingClientRect();
      if (!r.width || node.closest('details:not([open])') || getComputedStyle(node).visibility==='hidden') continue;
      const ink = node.matches('.voice-ink');
      if (ink) {
        // The tail of a bubble extends beyond its box by design. Measure only the text.
        const range = document.createRange();
        range.selectNodeContents(node);
        const text = range.getBoundingClientRect();
        if (text.left<r.left-1 || text.right>r.right+1) problems.push(['text',text.toJSON()]);
      }
      const clipped = r.left < -1 || r.right > innerWidth+1 || (!ink && node.scrollWidth > node.clientWidth+2);
      const target = node.matches('button') && (r.top < -1 || r.bottom > innerHeight+1 || r.height<43.8);
      if (clipped || target) problems.push([node.tagName,node.className,node.textContent.slice(0,12),r.toJSON()]);
    }
    return problems;
  });
  await page.screenshot({ path:out+'/'+id+'.png' });
  if (bad.length) errors.push([id,bad]);
  console.log(id,JSON.stringify(bad));
}

const hearth = 'melee:hearth:v1:liv';
async function fare() {
  // Both choices start before this test profile has picked a deck.
  await page.evaluate(key => localStorage.removeItem(key),prefix+'melee:deck-run:v1:liv');
  await store(hearth,{ returns:4,last:null,kept:['shelter'] });
  await store('melee:deck-meta:v1:liv',{ acts:3,clears:4 });
  await page.goto(base.href+'?fighter=liv&ego=0&run=new&seed=83');
  await choose();
  await tap('.hearth .return-link');
  await tap('.return-library button:not([data-volume])');
}

try {
  await page.goto(base.href+'?fighter=hero&ego=1');
  await page.getByRole('button',{ name:'게임 시작',exact:true }).tap();
  await tap('.clash-story');
  await tap('.world-cut-next');
  await first('.world-cut-text [data-waiting]').waitFor({ state:'attached' });
  assert.equal(await page.locator('.world-cut-text [data-waiting]').count(),2);
  await tap('.world-cut-text');
  assert.equal(await page.locator('.world-intro [data-voicing]').count(),0);
  assert.equal(await first('.world-intro').getAttribute('data-location'),'bell');
  await page.emulateMedia({ reducedMotion:'reduce' });
  for (const [w,h] of [[320,568],[568,320],[658,320],[1280,720]]) {
    await resize(w,h);
    await check('bread'+w,'.world-intro');
  }
  await tap('.world-cut-next');
  await tap('.world-cut-next');
  await resize(658,320);
  await check('sentry','.world-intro');

  await store('melee:ego-prologue:v1:hero',{ response:'knock',echo:'heard' });
  await page.goto(base.href+'?fighter=hero&ego=1&run=new&seed=83');
  await choose();
  await first('.gate-passage').waitFor();
  for (const [w,h] of [[658,320],[390,702],[1280,720]]) {
    await resize(w,h);
    await check('gate'+w,'.gate-passage');
  }
  await tap('.memory-invite');
  await tap('.memory-next');
  await first('.tower-duel[data-phase=warning]').waitFor();
  for (const [w,h] of [[1280,720],[658,320],[360,760],[320,568]]) {
    await resize(w,h);
    await check('memory'+w,'.gate-memory');
  }
  await tap('.gate-memory header button');
  assert.equal(await page.evaluate(() => document.activeElement.matches('.memory-invite')),true);

  const slot = 'melee:deck-run:v1:hero:ego';
  const run = { ...await read(slot),index:3,tree:[],regions:['BELL','KILN','ASH'] };
  for (let step; (step=runTreeOffers(run)[0]);) run.tree.push(step.id);
  await store(slot,run);
  await page.evaluate(key => localStorage.removeItem(key),prefix+'melee:lore-seen:v1');
  await page.emulateMedia({ reducedMotion:'no-preference' });
  await page.goto(base.href+'?fighter=hero&ego=1&run=1&seed=83');
  await first('.boss-entrance[data-told=true]').waitFor();
  await page.waitForTimeout(3580);
  assert.equal(await first('.boss-entrance-text').evaluate(e => getComputedStyle(e).opacity),'1');
  await tap('.world-cut-speech');
  await check('boss320','.world-stop-cut');
  await resize(658,320);
  await check('boss658','.world-stop-cut');

  // First tap reads the question and must never write a permanent answer.
  await resize(390,702);
  await fare();
  const old = await read(hearth);
  await first('.hear-first').waitFor();
  assert.equal(await first('.fire-answers button').isVisible(),false);
  await tap('.hear-first');
  assert.deepEqual(await read(hearth),old);
  await first('.fire-answers button').waitFor();
  await check('answers390','.return-reader');
  await resize(320,568);
  await check('answers320','.return-reader');
  await tap('.fire-answers button:nth-child(2)');
  const saved = await read(hearth);
  assert.equal(saved.talks.at(-1).pick,1);
  assert.equal(saved.talks.at(-1).id,'fare');
  await first('.fare-stage canvas[data-phase=receive]').waitFor();
  await tap('.return-prose .voice-ink');
  await check('alternate320','.return-reader');
  await resize(658,320);
  await check('alternate658','.return-reader');
  await page.reload();
  assert.deepEqual((await read(hearth)).talks,saved.talks);

  await page.emulateMedia({ reducedMotion:'reduce' });
  await fare();
  assert.equal(await first('.fire-answers button').isVisible(),true);
  await check('answers658','.return-reader');
  await tap('.fire-answers button:first-child');
  assert.equal((await read(hearth)).talks.at(-1).pick,0);
  for (const [w,h] of [[658,320],[568,320],[320,568],[360,640],[390,702],[1280,720]]) {
    await resize(w,h);
    await check('answer'+w,'.return-reader');
  }
  await tap('.return-continue');
  assert.equal(await page.locator('dialog.return-reader').count(),0);
  assert.deepEqual(errors,[]);
  console.log('Both replies, skip, persistence, orientation, focus and reduced motion passed.');
} finally { await browser.close(); }
