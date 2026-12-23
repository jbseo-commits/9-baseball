import { previewStoragePrefix } from '../src/melee/storage-scope.js';
// Production build. Checkpoints put each traveller at the beginning of
// a road or at its boss. These are staging tests, never counted as wins.
import { runTreeOffers } from '../src/melee/campaign/tech-trees.js';
import { mkdir } from 'node:fs/promises';
import { pathToFileURL } from 'node:url';
import assert from 'node:assert/strict';

const { chromium } = await import(process.env.PLAYWRIGHT_MODULE ? pathToFileURL(process.env.PLAYWRIGHT_MODULE).href : 'playwright');
const out = process.env.QA_OUT || '/tmp/melee-lanterns';
const base = new URL('melee.html', process.env.BASE_URL || 'http://127.0.0.1:4176/');
const prefix = previewStoragePrefix(new URL(base).pathname);
const browser = await chromium.launch({ executablePath: process.env.CHROMIUM_PATH, args: ['--enable-unsafe-swiftshader'] });
const sizes = [[568,320],[658,320],[320,568],[390,844],[844,390],[768,1024],[1280,720]];
const regions = [
  ...['KILN','REEL','KITE','SCRIPT','GLASS'].map(id => [4,id]),
  ...['ASH','ROOT','TIDE','NAIL'].map(id => [7,id]),
  [3,'BELL-B01'], [6,'KILN-B01'], [9,'ASH-B01'],
];
await mkdir(out, { recursive:true });

async function exercise(fighter, ego) {
  const errors = [];
  const page = await browser.newPage({ isMobile:true, hasTouch:true, viewport:{ width:658, height:320 } });
  page.on('pageerror', e => errors.push(e.message));
  page.on('response', r => { if (r.status()>=400 && !r.url().endsWith('favicon.ico')) errors.push(r.url()); });
  await page.addInitScript(() => {
    window.phases = [];
    new MutationObserver(records => {
      for (const r of records) {
        const el = r.target;
        if (el.matches('.world-stop-cut canvas') && !window.phases.includes(el.dataset.phase)) window.phases.push(el.dataset.phase);
      }
    }).observe(document,{subtree:true, attributes:true, attributeFilter:['data-phase']});
  });
  const url = run => base.href+'?run='+run+'&fighter='+fighter+'&ego='+Number(ego)+'&seed=83';
  const slot = prefix + 'melee:deck-run:v1:'+fighter+(ego?':ego':'');
  const book = prefix + 'melee:hearth:v1:'+fighter;
  const read = key => page.evaluate(k=>localStorage.getItem(k),key);
  try {
    await page.goto(url('new'));
    await page.getByRole('button',{name:/이 덱으로/}).tap();
    await page.locator('.gate-passage').waitFor();
    const first = JSON.parse(await read(slot));
    for(const [index,id] of regions){
      const boss = id.includes('-B01');
      const animate = ego && (boss || id==='KILN' || id==='ASH');
      const plan = {
        ...first, index, tree: [],
        regions: ['BELL', index===4?id:'KILN', index===7?id:'ASH'],
      };
      for(let step; (step=runTreeOffers(plan)[0]);) plan.tree.push(step.id);
      await page.evaluate(({slot,book,plan,ego,prefix})=>{
        localStorage.setItem(slot,JSON.stringify(plan));
        if (!ego) localStorage.setItem(book,JSON.stringify({returns:1,kept:['passage'],last:null}));
        localStorage.removeItem(prefix + 'melee:lore-seen:v1');
      },{ slot, book, plan, ego, prefix });
      await page.emulateMedia({reducedMotion:animate?'no-preference':'reduce'});
      await page.goto(url('1'));
      const cut=page.locator('dialog.world-stop-cut');
      await cut.waitFor();
      await cut.locator('canvas[data-phase]').waitFor();
      const before = [await read(slot),await read(book)];
      const shot = fighter+'-'+id;
      await page.evaluate(()=>document.fonts.ready);
      if (animate) {
        await page.waitForFunction(() => window.phases.length >= 1);
        if (boss) await page.waitForFunction(() => window.phases.includes('hold'), null, { timeout: 9000 });
        else await page.waitForTimeout(1600);
        const phases = await page.evaluate(()=>window.phases);
        assert.deepEqual(phases,boss?['dark','pull','hold']:index===7?['empty','coal','gold']:['empty'],shot);
      }
      if (boss) assert.equal(await cut.getAttribute('data-enemy'),id);
      else assert.equal(await cut.getAttribute('data-lamp'),index===4?'empty':'lit');
      for(const [width,height] of sizes) {
        await page.setViewportSize({width,height});
        await page.waitForTimeout(120);
        const bad = await cut.evaluate(dialog => {
          const copy = dialog.querySelector('.world-cut-text');
          const failed = [];
          for (const el of [copy,...dialog.querySelectorAll('button, .world-cut-line, .story-voice, .world-at-stake, canvas')]) {
            const b=el.getBoundingClientRect();
            if (b.x < -1 || b.y < -1 || b.right>innerWidth+1 || b.bottom>innerHeight+1 ||
                el.scrollHeight>el.clientHeight+1 || el.scrollWidth>el.clientWidth+1 ||
                (el.tagName==='BUTTON' && Math.min(b.height,b.width)<43.9) ||
                (el.tagName==='CANVAS' && (b.height<66 || b.width<66))) failed.push([el.className, b.toJSON()]);
          }
          return failed;
        });
        assert.deepEqual(bad,[],shot+' '+width);
        if (width===658 || width===390 || process.env.QA_FULL) await page.screenshot({path:out+'/'+shot+'-'+width+'.png'});
      }
      if (!boss) {
        const toggle = cut.locator('.road-book');
        await page.setViewportSize({width:568,height:320});
        await toggle.tap();
        const margin = cut.locator('.road-margins');
        assert.match(await margin.innerText(),index===4 ? /가마 어미/ : /바다 성/);
        if (!ego) assert.match(await margin.innerText(),index===4 ? /뱃전/ : /빈 배/);
        await margin.locator('p').last().tap();
        assert.equal(await cut.getAttribute('data-reading'),'true');
        await page.setViewportSize({width:320,height:568});
        await page.screenshot({path:out+'/'+shot+'-note.png'});
        await page.keyboard.press('Escape');
        await cut.locator('.road-dialogue').waitFor();
        assert.ok(await toggle.evaluate(el=>document.activeElement===el));
      }
      await cut.locator('.world-cut-next').tap();
      await cut.waitFor({state:'detached'});
      assert.deepEqual([await read(slot),await read(book)],before,shot+' changed the saves');
      console.log(shot,sizes.length,'screens, action, memory and slot OK');
    }
    assert.deepEqual(errors,[]);
  } catch (error) {
    console.error(errors);
    await page.screenshot({path:out+'/'+fighter+'-error.png'});
    throw error;
  } finally { await page.close(); }
}
try {
  if (!process.env.QA_ONLY || process.env.QA_ONLY==='hero') await exercise('hero',true);
  if (!process.env.QA_ONLY || process.env.QA_ONLY==='liv') await exercise('liv',false);
} finally { await browser.close(); }
