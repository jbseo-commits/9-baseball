// Renderer regression, not expedition UI footage. Run with Node 22+, local Playwright + Chrome:
// node enemy-stage.cjs <checkout> <output-directory> [enemy-id]
// Set CHROME_CHANNEL=chromium to use Playwright's installed headless browser.
const fs=require('node:fs'), path=require('node:path'),{pathToFileURL}=require('node:url');
const {chromium}=require('playwright');
const root=path.resolve(process.argv[2]||'.'),output=path.resolve(process.argv[3]||'enemy-stage');
const selected=[
 ['KITE-B01',5,1,'상승풍 쌍침',[[1,62,62],[2,55,96]]],
 ['SCRIPT-B01',11,1,'접지 낙점',[[1,33,37],[2,20,106]]],
 ['TIDE-B01',3,1,'조수의 포말',[[1,25,59],[2,25,116]]],
 ['NAIL-E01',1,2,'못줄 관통',[[3,27,67],[4,80,104],[4,80,104]]],
 ['NAIL-E03',1,2,'망치와 쐐기',[[2,111,139],[1,42,139],[1,42,139]]],
 ['NAIL-B01',5,1,'첫째 침목',[[1,69,39],[2,60,91]]],
].filter(([id])=>!process.argv[4]||id===process.argv[4]).map(([id,seed,turn,move,expect])=>({id,seed,turn,move,expect}));
if(!selected.length)throw Error('Unknown enemy ID');
const errors=[];
async function playback({id,seed,turn}){
 const [{MeleeStage},{FIGHTER_ART},{loadEncounter},{REGIONS},{createBattle,commitTurn,emptyPlan},{compileTurn}]=await Promise.all([
  import('/src/melee/stage/stage.js'),import('/src/melee/art/fighters.js'),import('/src/melee/art/encounter-assets.js'),import('/src/melee/campaign/route.js'),import('/src/melee/engine/index.js'),import('/src/melee/stage/timeline.js')]);
 const assets=await loadEncounter(id,REGIONS.find(r=>id.startsWith(r.id+'-')).backdrop);
 const heroArt=FIGHTER_ART.hero;
 let state=createBattle(seed,{encounter:assets.encounter});
 for(let i=1;i<turn;i++)state=commitTurn(state,emptyPlan()).state;
 const stage=new MeleeStage(document.getElementById('stage'),{encounterAssets:assets,heroArt});
 await stage.init();stage.app.stop();stage.showState(state);
 const {events}=commitTurn(state,emptyPlan());
 const script=compileTurn(events,{defenseFlow:true,liveDefense:heroArt.liveDefense,exchangeMoves:heroArt.exchangeMoves,doctrineArt:!!heroArt.doctrineUrl,masteryMotion:heroArt.masteryMotion,drawnParry:true});
 const logs=[],frames=[];const play=stage.play(script);
 for(let i=0;i<Math.ceil(script.duration*30)+3||stage.script;i++){
   if(i>Math.ceil(script.duration*120))throw Error('Playback exceeded four times expected duration');
   stage.tick(1/30);
   const {row,i:index}=stage.archer.cur,key=row+':'+index;
   if(stage.archer.sprite.texture!==stage.archer.textures.get(key))throw Error(id+' incorrect frame '+key);
   const saved=i%2===0;
   logs.push({key,t:(i+1)/30,saved});
   if(saved){stage.app.render();frames.push(stage.app.canvas.toDataURL('image/png').split(',')[1]);}
 }
 await play;stage.destroy();
 return {id,seed,turn,move:state.intent.label,
   shots:events.filter(e=>e.type==='shot').map(e=>({pose:e.visual.pattern.release,target:e.zone+1,origin:e.visual.socket.point,flight:e.visual.pattern.flightMs,damage:e.playerDamage})),
   cues:script.cues.filter(c=>c.actor==='archer'&&c.type==='pose').map(c=>[Math.round(c.t*1000),c.pose]),
   duration:script.duration,logs,frames};
}
(async()=>{
 const {createServer}=await import(pathToFileURL(path.resolve(root,'node_modules/vite/dist/node/index.js')).href);
 const server=await createServer({root,configFile:false,cacheDir:path.resolve(__dirname,'.vite-stage'),server:{host:'127.0.0.1',port:5698,watch:null},
 optimizeDeps:{noDiscovery:true,include:['pixi.js']},logLevel:'error',plugins:[{name:'audit-host',configureServer(s){s.middlewares.use('/__stage',(_req,res)=>{res.setHeader('Content-Type','text/html; charset=utf-8');res.end('<!doctype html><meta charset="utf-8"><style>*{margin:0}body{background:black}#stage{width:800px;height:432px}</style><main id="stage"></main>')})}}]});
 let browser;
 try{
  await server.listen();
  browser=await chromium.launch({channel:process.env.CHROME_CHANNEL||'chrome',args:['--use-angle=swiftshader']});
  const page=await browser.newPage({viewport:{width:800,height:432}});
  page.on('pageerror',e=>errors.push(String(e)));page.on('console',m=>{if(m.type()==='error')console.error(m.text().slice(0,220))});
  for(const item of selected){
   await page.goto(server.resolvedUrls.local[0]+'__stage');
   const {frames,...report}=await page.evaluate(playback,item);
   const folder=path.join(output,item.id);
   fs.mkdirSync(folder,{recursive:true});
   frames.forEach((data,i)=>fs.writeFileSync(path.join(folder,i+'.png'),Buffer.from(data,'base64')));
   const keys=new Set(report.logs.filter(e=>e.saved).map(e=>e.key));
   if(report.move!==item.move||report.shots.length!==item.expect.length)throw Error('Unexpected intent for '+item.id);
   const expectedRows=item.expect.flatMap(([n])=>['tell','release','recover'].map(k=>k+(n===1?'':n)));
   if(expectedRows.join()!==report.cues.map(c=>c[1]).filter(k=>!k.startsWith('archer-')).join())throw Error('Missing pose in '+item.id);
   report.expected=expectedRows.flatMap(row=>[row+':0',row+':1']);
   report.unseen=report.expected.filter(key=>!keys.has(key));
   report.registrationError=report.shots.filter((v,i)=>String(v.origin)!==String(item.expect[i].slice(1)));
   fs.writeFileSync(path.join(folder,'capture.json'),JSON.stringify(report,null,2));
   console.log(item.id,item.move,frames.length,'frames','missing',report.unseen,'origins',report.registrationError.length);
   if(report.unseen.length||report.registrationError.length)process.exitCode=1;
  }
  if(errors.length)throw Error(errors.join('\n'));
 }finally{await browser?.close();await server.close()}
})().catch(e=>{console.error(e);process.exitCode=1});
