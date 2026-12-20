// Seed two clears and nine stops. The last boss, order, settlement,
// restart benefits and the departure use production code.
// Use QA_DEFEAT=1 for one starting HP. No seed here is a balance estimate.
import { mkdir } from 'node:fs/promises';
import assert from 'node:assert/strict';
import {pathToFileURL} from 'node:url';
import { createServer } from 'vite';
const loader=await createServer({server:{middlewareMode:true,hmr:false,watch:null},configFile:false,optimizeDeps:{noDiscovery:true,include:[]},logLevel:'error'});
const campaign = f=>loader.ssrLoadModule('/src/melee/campaign/'+f+'.js');
const {relicOptions,chooseRunTree,chooseRunRelic,finishRunStop,chooseAutoReward,chooseRunRoute,routeOptions}=await campaign('deck-run');
const {runTreeOffers}=await campaign('tech-trees');
const {expeditionBattles}=await campaign('expedition');
async function stopBefore(run,target) {
  for(let i=0;i<80;i++){
    const {index,fighter,doctrine,regions,route}=run;
    const schedule=expeditionBattles(run.seed,{fighter,doctrine,route,regions});
    const choices=runTreeOffers(run);
    if(choices.length){
      run=chooseRunTree(run,index,choices[0].id,run.deck.findIndex((_,j)=>j!==run.techniqueIndex));
    } else if(run.pending){
      const relic=relicOptions(run)[0];
      const path=routeOptions(run)[0];
      if(relic)run=chooseRunRelic(run,index,relic.id);
      else if(path)run=chooseRunRoute(run,index,typeof path==='string'?path:path.id);
      else run=chooseAutoReward(run,index,schedule[index]);
    } else if(index===target) {
      assert.equal(run.failed||run.finished||run.pending,false);
      return run;
    } else {
      run=finishRunStop(run,index,schedule,{player:{hp:Math.max(40,run.hp-7)},log:[]});
    }
  }
  throw Error('checkpoint construction stalled at '+JSON.stringify([run.index,target,run.pending,run.tree,routeOptions(run)]));
}

const {chromium}=await import(process.env.PLAYWRIGHT_MODULE ? pathToFileURL(process.env.PLAYWRIGHT_MODULE).href : 'playwright');
const out = process.env.QA_OUT || '/tmp/melee-last-crossing';
const base = new URL('melee.html',process.env.BASE_URL || 'http://127.0.0.1:4176/').href+'?run=';
const b=await chromium.launch({executablePath:process.env.CHROMIUM_PATH,args:['--enable-unsafe-swiftshader']});
const errors=[];
await mkdir(out,{recursive:true});
try {
for (const f of (process.env.QA_ONLY||'hero,liv').split(',')) {
  const page=await b.newPage({isMobile:true,hasTouch:true,viewport:{width:658,height:320},reducedMotion:'reduce'});
  const key='melee:deck-run:v1:'+f+':ego', mem='melee:hearth:v1:'+f,meta='melee:deck-meta:v1:'+f;
  const read=k=>page.evaluate(k=>JSON.parse(localStorage.getItem(k)),k);
  const tap=n=>page.getByRole('button',{name:n,exact:true}).tap();
  const seed=83,hp=process.env.QA_DEFEAT?1:100;
  const screen=async name=>{await page.waitForTimeout(280);await page.screenshot({path:out+'/'+f+'-'+name+'.png'})};
  try{
  page.on('pageerror',e=>errors.push(e.message));
  page.on('response',r=>{if(r.status()>=400&&!r.url().endsWith('favicon.ico'))errors.push(r.url())});
  const path='&fighter='+f+'&ego=1&seed='+seed;
  page.setDefaultTimeout(55000);
  await page.goto(base+'new'+path);
  await page.getByRole('button',{name:/이 덱으로/}).first().tap();
  await page.locator('dialog.gate-passage').waitFor();
  const original=await read(key);
  const step=await stopBefore({...original,regions:['BELL','KILN','ASH']},9);
  step.hp=hp;
  await page.evaluate(({step,key,meta,mem})=>{
      localStorage.setItem(key,JSON.stringify(step));
      localStorage.setItem(mem,JSON.stringify({returns:3,kept:['passage'],last:null}));
      localStorage.setItem(meta,JSON.stringify({acts:3,clears:2}));
  },{step,key,meta,mem});
  await page.goto(base+'1'+path);
  await page.locator('.world-cut-next').tap();
  await screen('before');
  await tap('싸운다');
  await page.locator('.ego-orders').waitFor();
  console.log('start',f,hp,seed,step.deck.length,step.tree.length,step.relics);
  const cmd=(f==='hero'?'버텨':'몰아쳐');
  await tap(cmd);
  await screen('chosen');
  for(let i=0;i<450;i++) {
      if(await page.locator('.melee-result').isVisible())break;
      const skip=page.getByRole('button',{name:'넘기기',exact:true});
      if(await skip.isVisible()) await skip.click({timeout:1400}).catch(()=>{});
      await page.waitForTimeout(480);
  }
  await page.locator('.melee-result').waitFor();
  const won=await page.locator('.melee-result.r-won').isVisible();
  assert.equal(won,!process.env.QA_DEFEAT);
  console.log('fight',won,f,await read(meta),JSON.stringify(await read(mem)).slice(0,160),errors);
  await screen('won-'+won);
  assert.equal((await read(meta)).clears,won?3:2);
  assert.equal((await read(mem)).returns,4);
  assert.equal(await read(key),null);
  await tap(won?'경로 계속':'원정 결과 보기');
  const cut=page.locator('main .journey-cut');
  await cut.waitFor();
  for(let i=0;i<8;i++){
      const shot=await cut.getAttribute('data-shot');
      const nav=await cut.locator('nav').evaluate(el=>{const r=el.getBoundingClientRect();return [Math.round(r.y),Math.round(r.bottom),innerHeight]});
      console.log(f,i,shot,nav,(await cut.locator('.cut-lines').innerText()).split('\n').join(' '));
      assert.ok(nav[0]>=0 && nav[1]<=nav[2]);
      if(shot==='wake')assert.match(await cut.locator('.wake-line').innerText(),
        f==='hero' ? /버텨/ : /네 말 들었어.*겁이 났어/);
      await screen(shot);
      if(shot==='wake'||shot==='together')break;
      await tap('다음 장면');
  }
  assert.equal(await cut.getAttribute('data-shot'),won?'together':'wake');
  await tap('모닥불로');
  await screen('fire');
  await tap(won?'다시 관문에서':'다시 일어선다');
  await page.locator('dialog.hearth').waitFor();
  assert.equal((await read(key)).index,0);
  assert.equal((await read(key)).hp,100);
  console.log(f,'rewarded',JSON.stringify((await read(key)).relics));
  }catch(e){ console.error((await page.locator('body').innerText()).slice(-550));await screen('error');throw e}
  finally{await page.close()}
}
assert.deepEqual(errors,[]);
}finally{await b.close(); await loader.close()}
