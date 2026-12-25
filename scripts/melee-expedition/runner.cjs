const {pathToFileURL}=require('node:url'),path=require('node:path'),fs=require('node:fs'),assert=require('node:assert/strict');
// All turns, awards, roads and growth go through the game engine.
// The solver never sees a future roll. Only a presentation search ranks completed recordings.
module.exports=async()=>{
const {createServer}=await import(pathToFileURL(path.resolve('node_modules/vite/dist/node/index.js')));
const vite=await createServer({configFile:false,cacheDir:path.join(__dirname,".deps-"+process.pid),server:{ws:false,middlewareMode:true,hmr:false,watch:null},appType:'custom',optimizeDeps:{noDiscovery:true}});
try{
const load=name=>vite.ssrLoadModule('/src/melee/'+name+'.js');
const {trySignature}=await load('campaign/first-exchange');
const {loadEncounter}=await load('art/encounter-assets');
const {createBattle,analysePlan,commitTurn}=await load('engine/index');
const {cardDefOf}=await load('engine/plan'),{scorePlan,candidatePlans}=await load('engine/bots');
const {expeditionBattles,routeSlot}=await load('campaign/expedition');
const R=await load('campaign/deck-run'),{runTreeOffers,techTreeFor}=await load('campaign/tech-trees');
const {doctrinesFor}=await load('campaign/deck-doctrines');
const {deckEntryKind,CARD_DEFS}=await load('engine/content');
// REWARD_POLICY=depth (가안 2026-12-16): take an offered 덱빌딩 깊이 card while the deck is under 14, to measure those cards.
const depthPolicy=process.env.REWARD_POLICY==='depth';
// REWARD_POLICY=thick: the same deck size as depth (to 14) but only cards that are not depth cards, to separate deck size from card power.
const thickPolicy=process.env.REWARD_POLICY==='thick';
const cache={};
const memo=new Map();
const {createHash}=require('node:crypto');
const {all}=require('./workers.cjs');
const legacy=require(path.resolve('scripts/melee-expedition/routes/proof.json')).rows;
const wanted=new Map(legacy.map(row=>[row.key,row.cards.map(c=>c.id).sort().join('+')]));
function decide(state,key,policy){
  const red=state.intent.shots.map(s=>s.red).filter(z=>z!=null);
  const show=policy==='show';
  let hash;
  if(!show){
    // Memoize choices when two policies have the identical turn. No future roll or outcome in scoring.
    hash=createHash('sha256').update(JSON.stringify({...state,log:undefined})).digest('hex');
    if(memo.has(hash))return memo.get(hash)[policy];
  }
  const top={};
  function consider(id,p,score){
    if(!top[id]||score>top[id].score)top[id]={score,plan:p};
  }
  const candidates=candidatePlans(state,{allowPrecise:true,allowFocus:state.pilot?.charge===2});
  for(const {a,plan} of candidates){
    if(plan.mastery&&plan.followup!==state.pilot?.technique)continue;
    if(plan.evade&&state.pilot?.echo?.dodge)continue;
    const precise=a.preciseZone!=null;
    let score=scorePlan(state,a,{risk:1.4,finisherValue:1.3});
    if(show){
      // Prefer good footage of mastery without drowning the underlying positioning decisions.
      const n=plan.covers.length+plan.mods.length;
      const pending=state.pilot?.tech?.capstone&&!state.pilot.masterySpent;
      const reserve=plan.focus?(pending&&!plan.mastery?-4:2):0;
      score+=reserve-(precise&&!red.includes(a.preciseZone)?3.6:0);
      if(plan.mastery&&a.followup?.possible){
        const deck=[...a.covers,...a.mods].map(c=>c.kind).sort().join('+');
        const live=a.shots.slice(0,a.liveCount??a.shots.length);
        const coverage=live.reduce((p,s)=>p*(s.ground?s.evade:s.mitigated?1:s.guard),1);
        const padded=live.some(s=>s.mitigated);
        // Stay alive to attempt another cast if a miss is certain; prefer covering every shot.
        score+=coverage>.015?70+coverage*55:-36;
        score+=n>=2&&n<=3?30:-26;
        score+=n*2+(a.connect??0)*.8;
        if(!precise&&coverage>.015)score+=padded?17:42;
        if(padded)score-=22;
        if(plan.focus)score+=4;
        if(deck===wanted.get(key))score+=2;
        if(n>3)score-=70;
      }
      consider('show',plan,score);
    }else{
      // A single shared scan gives exactly the same maximization over each legal subset.
      if(!plan.focus)consider('plain',plan,score);
      consider('focus',plan,score);
      if(!precise||red.includes(a.preciseZone))consider('redOnly',plan,score);
    }
  }
  const picks=Object.fromEntries(Object.entries(top).map(([id,x])=>[id,x.plan]));
  if(!picks[policy])throw Error('no legal plans');
  if(!show) {
    if(memo.size>=3200)memo.clear();
    memo.set(hash,picks);
  }
  return picks[policy];
}
// TOUCH=0.7: 타이밍 패링을 이 비율로 맞추는 사람. 없으면 자동 패링(확률)
function touch(seed,turn){
 if(!process.env.TOUCH)return null;
 let r=(seed^Math.imul(turn+1,2654435761))>>>0;
 const roll=()=>{r=(Math.imul(r,1664525)+1013904223)>>>0;return r/4294967296};
 roll();
 return {marks:Array.from({length:16},()=>roll()<Number(process.env.TOUCH)?'hit':'miss')};
}
async function runOne(key,seed,policy='show'){
 const [fighter,num]=key.split('-'), branch=Math.floor(num/2),lane=num%2===1?'right':'left';
 const doctrine=doctrinesFor(fighter)[branch].id;
 let run=R.createRun(fighter,seed,null,doctrine);
 let schedule=expeditionBattles(run.seed,{fighter,doctrine});
 const route={fighter,branch,doctrine,seed,lane,battles:[],masteries:[],total:0};
 const grow=b=>{
  while (runTreeOffers(run).length) {
   const offers=runTreeOffers(run); const node=offers.find(n=>n.id.startsWith(lane))??offers[0];
   const previous=run;
   run=R.chooseRunTree(run,run.index,node.id);
   assert.ok(previous!==run);
   b.growth.push({node:node.id,title:node.title,which:offers.indexOf(node)});
  }
 };
 for(let ix=0;ix<schedule.length;ix++){
  const stop=schedule[ix]
  const b={index:ix,enemy:stop.enemy,seed:stop.seed,turns:[],growth:[]};route.battles.push(b);
  assert.equal(run.index,ix);
  const mods=R.runBattleMods(run,stop);
  const encounter=stop.enemy?(cache[stop.enemy]??=(await loadEncounter(stop.enemy,stop.region.backdrop)).encounter):undefined;
  let state=createBattle(stop.seed,{fighter,expeditionDeck:run.deck,startDistance:stop.distance??'far',run:mods,playerHp:run.hp,encounter});
  Object.assign(b,{hp:state.player.hp,deck:run.deck,tree:run.tree,equipped:state.pilot?.technique,mastery:mods.tech?.capstone?.name});
  while(state.phase==='plan' && state.turn<38){
   const chosen=decide(state,key,policy);
   const {events,state:next,analysis}=commitTurn(state,chosen,touch(stop.seed,state.turn));
   const fired=events.find(e=>e.type==='followup'&&e.mastery);
   if(fired)assert.equal(fired.art?.key,fired.kind+'-'+fired.mastery.mode,'incorrect art '+key);
   if(chosen.focus) {assert.equal(state.pilot.charge,2);assert.ok(analysis.focus);assert.equal(next.log.at(-1).plan.focus,true);}
   const t={red:state.intent.shots.some(s=>s.red!=null),precise:analysis.preciseZone!=null,redCatch:analysis.preciseZone!=null&&state.intent.shots.some(s=>s.red===analysis.preciseZone),art:fired?.art?.key,chargeBefore:state.pilot.charge,charge:next.pilot.charge,turn:state.turn,hand:state.hand.map(uid=>[uid,cardDefOf(state,uid).kind]),plan:chosen,tech:state.pilot?.technique,shots:events.filter(e=>e.type==='shot').map(e=>[e.zone,e.kind]),hp:next.player.hp,enemy:next.enemy.hp,phase:next.phase,mastery:fired?.mastery.name,pose:fired?.art?.key,dist:state.distance};
   const padded=events.filter(e=>e.type==='shot').flatMap((e,i)=>e.pierceGuard?[i]:[]);
   if(padded.length)t.pierceGuards=padded;
   if(fired)route.masteries.push([ix,state.turn,t.mastery,t.pose]);
   if(policy!=='show' && ix<4) {
     const skill=state.pilot?.technique;
     const pick=skill && trySignature(state);
     t.signature = !skill ? 'unequipped'
       : chosen.followup===skill ? (events.some(e=>e.type==='followup')?'fired':'missed')
       : pick ? (pick.hurt>0?'risky':'passed') : 'noSuggestion';
   }
   b.turns.push(t);route.total++;
   state=next;
  }
  if(state.phase!=='won'){route.failed=ix;break}
  run=R.finishRunStop(run,ix,schedule,state);
  grow(b);
  if(run.relicPending){
    const offers=R.relicOptions(run);
    // 가벼운 짐 does nothing above 10 cards; the bot (which never trims to reach it) skips it then.
    const live=offers.filter(r=>r.id!=='light-pack'||run.deck.length<=10);
    const relic=live.find(r=>r.id==='bandage')??live[0]??offers[0];
    b.relic={which:offers.indexOf(relic),id:relic.id,name:relic.name};
    run=R.chooseRunRelic(run,ix,relic.id);
  }
  if(run.pending){
    const roads=R.routeOptions(run);
    if (roads.length){
     const old=roads.includes(schedule[ix+1].enemy)?schedule[ix+1].enemy:roads[(seed+ix)%roads.length];
     // Ines' evasive mastery needs a ground attack. The left road offers it.
     const enemy=policy==='show'&&fighter==='ines'&&ix>=6?roads[0]:old;
     const previous=run;
     run=R.chooseRunRoute(run,ix,enemy);
     assert.notEqual(run,previous);
     schedule=expeditionBattles(run.seed,run);
     assert.equal(schedule[ix+1].enemy,enemy);
    }
    const paths=R.rewardPaths(run,stop);
    b.kind=R.rewardStopKind(run,stop);
    const held=run.deck.map(deckEntryKind);
    const kinds=['heavy','stance','precise','assist','wide','cut'];
    let choice=null;
    if(b.kind==='camp'){
      if(paths.includes('rest'))choice={rest:true};
      else if(paths.includes('remove')){
        const trim=kinds.find(k=>held.indexOf(k)!==held.lastIndexOf(k))??kinds.find(k=>k!=='precise'&&held.includes(k));
        if(trim)choice={remove:held.lastIndexOf(trim)};
      }
      if(choice)b.reward=choice;
    }else if(paths.includes('card')){
      const choices=R.rewardOptions(run,stop);
      const sig=techTreeFor(fighter,doctrine).technique;
      const signature=choices.find(x=>x.kind===sig);
      const swap=['heavy','stance','assist','wide','cut'].map(k=>run.deck.indexOf(k)).find(i=>i>=0&&run.deck[i]!== (choices[0].entry??choices[0].kind));
      if(ix===1&&swap!=null&&!choices[0].from)choice={...choices[0],replace:swap};
      else if(signature&&!held.includes(sig)&&run.deck.length<R.DECK_LIMIT)choice=signature;
      else if(depthPolicy&&run.deck.length<14&&choices.some(c=>CARD_DEFS[c.kind]?.depth))choice=choices.find(c=>CARD_DEFS[c.kind]?.depth);
      else if(thickPolicy&&run.deck.length<14&&choices.some(c=>!CARD_DEFS[c.kind]?.depth))choice=choices.find(c=>!CARD_DEFS[c.kind]?.depth);
      else if(run.deck.length<11)choice=choices.find(c=>c.from)??choices[0];
      if(choice)b.reward={kind:choice.kind,which:choices.findIndex(x=>x.kind===choice.kind),replace:choice.replace,from:choice.from};
    }
    const prev=run;run=R.chooseRunReward(run,ix,stop,choice);
    if(prev===run)throw Error('reward '+ix+' '+JSON.stringify({paths,choice}).slice(0,250));
  }
  grow(b);
 }
 route.finished=!!run.finished;
 route.focus=route.battles.flatMap(b=>b.turns).filter(t=>t.plan.focus).length;
 return route;
}
return {runOne,close:()=>vite.close()};
}catch(e){await vite.close();throw e;}
};
