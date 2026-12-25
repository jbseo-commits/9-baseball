import { previewStoragePrefix } from '../src/melee/storage-scope.js';
// Desktop and touch layouts, through the real nested journal. Fixture
// milestones gate the archive. Replaying scenes must not alter any progress.
import { mkdir } from 'node:fs/promises';
import { pathToFileURL } from 'node:url';
import assert from 'node:assert/strict';
const { chromium } = await import(process.env.PLAYWRIGHT_MODULE ? pathToFileURL(process.env.PLAYWRIGHT_MODULE).href : 'playwright');
const out = process.env.QA_OUT || '/tmp/melee-homeward';
const browser = await chromium.launch({ executablePath:process.env.CHROMIUM_PATH, args:['--enable-unsafe-swiftshader'] });
const base = new URL('melee.html',process.env.BASE_URL || 'http://127.0.0.1:4176/');
const prefix = previewStoragePrefix(new URL(base).pathname);
const sizes = [[658,320],[390,844],[568,320],[320,568],[844,390],[768,1024],[1280,720]];
const issues = [];
await mkdir(out,{recursive:true});
async function archive(fighter, ego) {
  const page = await browser.newPage({viewport:{width:658,height:320}, hasTouch:true,isMobile:true,reducedMotion:'reduce'});
  page.on('pageerror', e=>issues.push(e.message));
  page.on('response',r=>{ if(r.status()>=400 && !r.url().endsWith('favicon.ico')) issues.push(r.url()); });
  const slot = prefix + 'melee:deck-run:v1:'+fighter+(ego?':ego':'');
  const book = prefix + 'melee:hearth:v1:'+fighter;
  const meta = prefix + 'melee:deck-meta:v1:'+fighter;
  const read = () => page.evaluate(keys=>keys.map(key=>localStorage.getItem(key)),[slot,book,meta]);
  const url = base.href+'?run=new&seed=83&fighter='+fighter+'&ego='+Number(ego);
  try {
    await page.goto(url);
    await page.evaluate(({book,meta})=>{
      localStorage.setItem(book,JSON.stringify({returns:4,last:null,kept:['shelter']}));
      localStorage.setItem(meta,JSON.stringify({acts:3,clears:4}));
    },{book,meta});
    await page.reload();
    await page.getByRole('button',{name:/이 덱으로/}).first().tap();
    const hearth = page.locator('dialog.hearth');
    const open = hearth.getByRole('button',{name:'귀환록',exact:true});
    await open.tap();
    const dialog = page.locator('.return-reader');
    const click = name=>dialog.getByRole('button',{name,exact:true}).tap();
    const before = await read();
    await page.evaluate(()=>document.fonts.ready);
    const volumes=dialog.locator('button[data-volume]');
    assert.equal(await volumes.count(),4);
    for(const [index,ids] of [
      ['bridge','name','wake'],['bridge','knock','wake'],
      ['advance','reply',fighter==='hero'?'hand':'landing','bread','together',...(fighter==='liv'?['forget']:[])],['distant','map'],
    ].entries()){
      await volumes.nth(index).tap();
      const cut = dialog.locator('.journey-cut');
      for(const [i,id] of ids.entries()) {
        await cut.waitFor();
        assert.equal(await cut.getAttribute('data-shot'),id);
        if (['reply','hand','landing','bread','together'].includes(id)) {
          await cut.locator('canvas[data-touch="'+id+'"][data-phase="held"]').waitFor();
        }
        for (const [width,height] of sizes) {
          await page.setViewportSize({width,height});
          await page.waitForTimeout(90);
          const bad=await dialog.evaluate(d=>{
            const rows=[];
            for (const el of d.querySelectorAll('button, .journey-cut, .cut-lines, .story-voice, nav')) {
              const a=el.getBoundingClientRect();
              if(a.left< -1||a.top< -1||a.right>innerWidth+1||a.bottom>innerHeight+1||el.scrollWidth>el.clientWidth+1||
                el.scrollHeight>el.clientHeight+1||el.tagName==='BUTTON'&&Math.min(a.width,a.height)<43.9) {
                rows.push([el.className||el.innerText.slice(0,10),Math.round(a.width),Math.round(a.height),el.scrollWidth-el.clientWidth,el.scrollHeight-el.clientHeight,Math.round(a.bottom-innerHeight)]);
              }
            }
            return rows;
          });
          if(bad.length)issues.push([fighter,index,id,width,bad]);
          if(width===658 || width===390 || process.env.QA_FULL || bad.length) {
            await page.screenshot({path:out+'/'+fighter+'-'+index+'-'+id+'-'+width+'.png'});
          }
        }
        if(i<ids.length-1)await click('다음 장면');
      }
      await click('처음부터');
      assert.equal(await cut.getAttribute('data-shot'),ids[0]);
      await click('목차');
      assert.ok(await volumes.nth(index).evaluate(s=>document.activeElement===s));
      assert.deepEqual(await read(),before);
      console.log(fighter,index+1,ids.join(' '),'replayed, saves unchanged');
    }
    await page.keyboard.press('Escape');
    await dialog.waitFor({state:'hidden'});
    assert.ok(await hearth.isVisible());
    await page.waitForFunction(()=>document.activeElement?.matches('dialog.hearth .return-link'));
    assert.deepEqual(await read(),before);
  } catch(error) {
    console.error(issues);
    await page.screenshot({path:out+'/'+fighter+'-error.png'});
    throw error;
  } finally { await page.close(); }
}
try {
  if(!process.env.QA_ONLY||process.env.QA_ONLY==='hero') await archive('hero',false);
  if(!process.env.QA_ONLY||process.env.QA_ONLY==='liv') await archive('liv',true);
  console.log('Layout and browser findings',JSON.stringify(issues));
  assert.deepEqual(issues,[]);
} finally { await browser.close(); }
