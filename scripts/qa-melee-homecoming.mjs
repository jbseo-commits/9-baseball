import { previewStoragePrefix } from '../src/melee/storage-scope.js';
import assert from 'node:assert/strict';
// Start at 1 HP, lose at the gate, visit the fire, then actually restart.
// QA_MOTION=1 records a deterministic sample of the six frames of each gesture.
import { mkdir } from 'node:fs/promises';
import { pathToFileURL } from 'node:url';
const {chromium} = await import(process.env.PLAYWRIGHT_MODULE ? pathToFileURL(process.env.PLAYWRIGHT_MODULE).href : 'playwright');
const out = process.env.QA_OUT || '/tmp/melee-homecoming';
const base = new URL('melee.html', process.env.BASE_URL || 'http://127.0.0.1:4176/').href+'?';
const prefix = previewStoragePrefix(new URL(base).pathname);
await mkdir(out,{recursive:true});
const b=await chromium.launch({executablePath:process.env.CHROMIUM_PATH,args:['--enable-unsafe-swiftshader']});
const errors=[];
try{
for(const fighter of (process.env.QA_ONLY||'hero,liv').split(',')){
 const ego=process.env.QA_EGO==='1';
 const page=await b.newPage({viewport:{width:658,height:320},isMobile:true,hasTouch:true,reducedMotion:'reduce'});
 page.setDefaultTimeout(60000);
 const key=prefix + 'melee:deck-run:v1:'+fighter+(ego?':ego':'');
 const memory=()=>page.evaluate(k=>localStorage.getItem(k),prefix + 'melee:hearth:v1:'+fighter);
 const url=run=>base+'run='+run+'&fighter='+fighter+'&seed=18&ego='+Number(ego);
 page.on('pageerror', e=>errors.push(e.message));
 page.on('response',r=>{if(r.status()>=400&&!r.url().endsWith('favicon.ico'))errors.push(r.url())});
 const tap=name=>page.getByRole('button',{name,exact:true}).tap();
 await page.goto(url('new'));
 await page.getByRole('button',{name:/이 덱으로/}).first().tap();
 await tap('들어간다');
 await page.evaluate(({key,fighter,acts,prefix})=>{
   const d=JSON.parse(localStorage.getItem(key));localStorage.setItem(key,JSON.stringify({...d,hp:1}));
   if(acts) localStorage.setItem(prefix + 'melee:deck-meta:v1:'+fighter,JSON.stringify({fighter,version:1,acts,clears:0}));
 },{key,fighter,prefix,acts:Number(process.env.ACTS)||0});
 await page.goto(url('1'));
 await tap('싸운다');
 if(!ego){await tap('결정');await tap('넘기기')}
 try {await tap('원정 결과 보기');}catch(e){console.log((await page.locator('body').innerText()).slice(-700));throw e}
 await page.locator('.journey-cut').waitFor();
 await page.evaluate(()=>document.fonts.ready);
 assert.equal(await page.evaluate(k=>localStorage.getItem(k),key),null);
 const kept=await memory();
 assert.equal(JSON.parse(kept).returns,1);
 const shot=async (width,kind)=>{
  await page.waitForTimeout(140);
  await page.screenshot({path:out+'/'+fighter+'-'+width+'-'+kind+'.png'});
 };
 for(const [width,height] of [[658,320],[390,844],[568,320],[320,568],[844,390],[1280,720],[768,1024]]){
  if (await page.locator('.next-replay').count())await tap('귀환 장면 다시 보기');
  await page.setViewportSize({width,height});
  await page.evaluate(()=>{const main=document.querySelector('main.bell-run');main.scrollTop=0;main.scrollIntoView({block:'start'});});
  await shot(width,'start');
  await tap('다음 장면');
  await shot(width,'wake');
  const record = process.env.QA_MOTION && width===658;
  if (record) await page.emulateMedia({reducedMotion:'no-preference'});
  await tap('모닥불로');
  const fire=page.locator('.homecoming');
  await fire.locator('.fire-keeper').waitFor();
  await page.evaluate(()=>document.fonts.ready);
  if (record) {
    await mkdir(out+'/'+fighter,{recursive:true});
    const seen = new Set();
    for (let frame=0;frame<34;frame++) {
      const x=await fire.evaluate((el,t)=>{
        for (const a of el.getAnimations({subtree:true})) { a.pause(); a.currentTime=t; }
        return getComputedStyle(el.querySelector('.fire-keeper')).backgroundPositionX;
      },frame*80);
      seen.add(x);
      await page.screenshot({path:out+'/'+fighter+'/'+String(frame).padStart(3,'0')+'.png'});
    }
    assert.deepEqual([...seen],['0%','20%','40%','60%','80%','100%']);
    await page.emulateMedia({reducedMotion:'reduce'});
  }
  assert.equal(await fire.locator('.fire-keeper').evaluate(el=>getComputedStyle(el).backgroundPositionX),'100%');
  await shot(width,'camp');
  assert.equal(await memory(),kept);
  const bounds=await fire.evaluate(element=>{
    const a=element.querySelector('.fire-keeper').getBoundingClientRect();
    const b=element.querySelector('.return-body').getBoundingClientRect();
    const caption=element.querySelector('.homecoming-ink').getBoundingClientRect();
    const r=element.getBoundingClientRect();
    return {
      feet:Math.abs((a.top+a.height*92/96)-(b.top+b.height*144/160)),
      right:a.left+a.width*104/112-r.right,
      inside:a.top>r.top && a.top + a.height*93/96<=r.bottom,
      clear:innerHeight>innerWidth ? a.top+a.height*93/96<=caption.top : b.left+b.width*25/160>=caption.right-2,
    };
  });
  if (bounds.feet>1||bounds.right>1||!bounds.inside||!bounds.clear) errors.push([fighter,width,bounds]);
  const start=page.getByRole('button',{name:'다시 일어선다'});
  await start.scrollIntoViewIfNeeded();
  await shot(width,'retry');
  const report=await page.locator('main.bell-run').evaluate(el=>{
    const found={};
    for (const t of el.querySelectorAll('.journey-cut,.homecoming,.next-launch,.deck-run-actions,.world-cut-text,.route-map,button')){
      if(!t.offsetHeight)continue;
      const r=t.getBoundingClientRect();
      const alert=t.scrollHeight>t.clientHeight+1||t.scrollWidth>t.clientWidth+1||r.left< -1||r.right>innerWidth+1||t.tagName==='BUTTON'&&r.height<43.9;
      if(alert||t.matches('.journey-cut,.homecoming,.next-launch'))found[t.className+' '+t.innerText.slice(0,8)]=[Math.round(r.width),Math.round(r.height),Math.round(r.y),t.scrollWidth-t.clientWidth,t.scrollHeight-t.clientHeight,alert];
    }
    return found;
  });
  if (Object.values(report).some(r=>r.at(-1))) errors.push([fighter,width,report]);
  console.log(fighter,width,await fire.locator('[data-care]').getAttribute('data-care'),JSON.stringify(report));
 }
 await tap('다시 일어선다');
 await page.locator('dialog.hearth').waitFor();
 const again=await page.evaluate(k=>JSON.parse(localStorage.getItem(k)),key);
 assert.equal(again.index,0);
 assert.equal(again.hp,100);
 assert.equal(again.tree.length,0);
 console.log(fighter,again.doctrine,'restarted',again.hp);
 await page.close();
}
assert.deepEqual(errors,[]);
}finally{await b.close()}
