// Replay every saved conversation through the nested journal, including
// replies that only surface one return later. No combat or dialogue unlocks.
import { previewStoragePrefix } from '../src/melee/storage-scope.js';
import { FIRES } from '../src/melee/campaign/fire-stories.js';
import { mkdir } from 'node:fs/promises';
import { pathToFileURL } from 'node:url';
import assert from 'node:assert/strict';

const { chromium } = await import(process.env.PLAYWRIGHT_MODULE ? pathToFileURL(process.env.PLAYWRIGHT_MODULE).href : 'playwright');
const base = new URL('melee.html',process.env.BASE_URL || 'http://127.0.0.1:4176/');
const prefix = previewStoragePrefix(base.pathname);
const out = process.env.QA_OUT || '/tmp/melee-fire-voices';
await mkdir(out,{recursive:true});
const browser = await chromium.launch({ executablePath:process.env.CHROMIUM_PATH, args:['--enable-unsafe-swiftshader'] });
const issues = [];
async function archive(fighter, width, height, pick) {
  const page = await browser.newPage({ viewport:{width,height}, isMobile:true, hasTouch:true, reducedMotion:'reduce' });
  page.on('pageerror', e=>issues.push(e.message));
  page.on('response', r=>{ if(r.status()>=400 && !r.url().endsWith('favicon.ico')) issues.push(r.url()); });
  const book = prefix + 'melee:hearth:v1:' + fighter;
  const scenes = FIRES[fighter];
  const talks = scenes.map(({ id },i)=>({ id, at:i+1, pick }));
  const save = JSON.stringify({returns:talks.length+1,kept:['shelter'],last:null,talks});
  try {
    await page.addInitScript(({book,save})=>localStorage.setItem(book,save),{book,save});
    await page.goto(base.href+'?run=new&seed=83&fighter='+fighter+'&ego='+Number(fighter==='hero'));
    await page.getByRole('button',{name:/이 덱으로/}).first().tap();
    await page.locator('.hearth .return-link').tap();
    const reader = page.locator('.return-reader');
    await reader.locator('.return-library').waitFor();
    await page.evaluate(()=>document.fonts.ready);
    const before = await page.evaluate(k=>localStorage.getItem(k),book);
    const inspect = async (scene,beat,expected) => {
      const result = await reader.evaluate(async (d,{expected,beat,note})=>{
        await document.fonts.ready;
        const a=d.querySelector('.return-prose');
        const failures=[];
        if(!a.textContent.includes(expected)) failures.push('text');
        const v=a.querySelector('.story-voice');
        if((beat===0 && note)!==(v?.dataset.tone==='letter') || !!v!==(beat<2)) failures.push('speaker');
        const frame=a.getBoundingClientRect();
        const foot=d.querySelector('footer').getBoundingClientRect();
        if(frame.bottom>foot.top+1 || a.scrollWidth>a.clientWidth+1) failures.push('layout');
        if(v) {
          const b=v.getBoundingClientRect();
          const top=d.querySelector('header').getBoundingClientRect().bottom;
          if (b.x<0 || b.right>innerWidth+1 || b.y<top-1 || b.bottom>foot.top+1) failures.push('voice');
          if (b.bottom>frame.bottom+1 && b.top>=frame.top) failures.push('cut');
          if (b.top<frame.top) {
            if (b.bottom>innerHeight*.244) failures.push('face');
            if (beat===0 && b.right<innerWidth*.88 || beat===1 && b.left>innerWidth*.12) failures.push('side');
          }
        }
        return { failures, scroll:a.scrollHeight-a.clientHeight };
      },{ expected,beat,note:scene.voice!=='연' });
      if(result.failures.length) issues.push([fighter,scene.id,width,pick,beat,result.failures]);
      if((scene===scenes[0] && beat<2) || (scene.id==='kiln' && !beat) || result.failures.length && issues.length<6) {
        await page.screenshot({path:out+'/'+fighter+'-'+width+'-'+pick+'-'+scene.id+'-'+beat+'.png'});
      }
      if (beat===1 && result.scroll>1) issues.push([fighter,scene.id,width,pick,'reply overflow',result.scroll]);
      return result.scroll>1;
    };
    let scrolls=0;
    for (const [i,scene] of scenes.entries()) {
      await reader.getByRole('button',{name:(i+1)+'회 '+scene.title,exact:true}).evaluate(el=>el.click());
      const answer = scene.answers[pick];
      for (const [beat,text] of [scene.question,answer.line,answer.later].entries()) {
        if (beat) await reader.locator('.return-continue').evaluate(el=>el.click());
        if (await inspect(scene,beat,text)) {
          scrolls++;
          console.log('overflow',fighter,scene.id,width,pick,beat);
        }
      }
      await reader.getByRole('button',{name:'목차',exact:true}).evaluate(el=>el.click());
    }
    assert.equal(await page.evaluate(k=>localStorage.getItem(k),book),before);
    console.log(fighter,width,height,pick,scenes.length+' conversations, scrollable pages',scrolls);
  } finally { await page.close(); }
}
try {
  for (const [width,height] of [[320,568],[568,320],[390,844]]) {
    for (const fighter of ['hero','liv']) for (const pick of [0,1]) await archive(fighter,width,height,pick);
  }
  assert.deepEqual(issues,[]);
} finally { await browser.close(); }
