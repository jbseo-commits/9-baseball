// Run with node path/to/verify.cjs from the game checkout. Reads routes in ./best.
// Replays the exact supplied clicks through the real campaign and turn functions.
// Card or combat state is never edited. All rewards and growth must be offered.
const path = require('node:path');
const fs = require('node:fs');
const { pathToFileURL } = require('node:url');
const assert = require('node:assert/strict');
(async () => {
  const { createServer } = await import(pathToFileURL(path.resolve('node_modules/vite/dist/node/index.js')));
  const vite = await createServer({configFile:false,cacheDir:path.join(__dirname,".deps"),server:{middlewareMode:true,hmr:false,watch:null,ws:false},appType:'custom',optimizeDeps:{noDiscovery:true}});
  const load=name=>vite.ssrLoadModule('/src/melee/'+name+'.js');
  try {
    const { compileTurn } = await load('stage/timeline');
    const { FIGHTER_ART } = await load('art/fighters');
    const { loadEncounter } = await load('art/encounter-assets');
    const { createBattle, analysePlan, commitTurn } = await load('engine/index');
    const { cardDefOf: def } = await load('engine/plan');
    const { ZONES } = await load('engine/zones');
    const { fighterFor } = await load('engine/fighters');
    const { expeditionBattles } = await load('campaign/expedition');
    const R = await load('campaign/deck-run');
    const { runTreeOffers } = await load('campaign/tech-trees');
    const { doctrinesFor } = await load('campaign/deck-doctrines');
    const folder=path.join(require('./workers.cjs').routes,'best');let roadCount=0;
    const rows=[];
    let turns=0, fights=0, triggers=0;
    let focusUses=0, preciseTurns=0, redCatch=0, noRedTurns=0, ordinaryPrecise=0;
    const byKey={},rewards={camp:0,card:0,rest:0,remove:0,skip:0,trade:0,relic:0};
    const inputTypes = new Set();
    for (const fighter of ['hero','liv','karna','sera','ines']) for (let n=0;n<4;n++) {
      const key=fighter+'-'+n;
      const route=JSON.parse(fs.readFileSync(path.join(folder,key+'.json')));
      const { seed, doctrine, bestCast, battles }=route;
      const deck=doctrinesFor(fighter)[n>>1];
      assert.equal(route.fighter,fighter);
      assert.equal(doctrine,deck.id);
      assert.equal(route.lane,n%2?'right':'left');
      let run=R.createRun(fighter,seed,null,doctrine);
      let schedule=expeditionBattles(run.seed,{fighter,doctrine});
      assert.equal(schedule.length,10);
      assert.equal(battles.length,schedule.length);
      let played=0, fired=[], focused=0, catches=0;
      for(let ix=0;ix<schedule.length;ix++) {
        const stop=schedule[ix];
        const recorded=battles[ix];
        assert.equal(ix,recorded.index);
        assert.equal(run.index,ix);
        assert.equal(stop.enemy,recorded.enemy);
        assert.equal(stop.seed,recorded.seed);
        assert.equal(run.hp,recorded.hp);
        assert.deepEqual(run.deck,recorded.deck);
        assert.deepEqual(run.tree,recorded.tree);
        const encounter=stop.enemy?(await loadEncounter(stop.enemy,stop.region.backdrop)).encounter:undefined;
        const mods=R.runBattleMods(run,stop);
        let state=createBattle(stop.seed,{fighter,expeditionDeck:run.deck,startDistance:stop.distance??'far',run:mods,playerHp:run.hp,encounter});
        for(const {turn,hand,plan,tech,dist,phase,hp,enemy,shots,mastery,art,chargeBefore,charge,precise,pierceGuards=[]} of recorded.turns){
          const info=[key,ix+1,turn].join('/');
          assert.equal(state.phase,'plan',info);
          assert.equal(turn,state.turn,info);
          assert.equal(state.distance,dist,info);
          assert.deepEqual(state.hand.map(uid=>[uid,def(state,uid).kind]),hand,info);
          assert.equal(state.pilot?.technique,tech,info);
          if (plan.mastery) assert.equal(plan.followup,tech,info);
          const a=analysePlan(state,plan);
          assert.ok(a.valid,info+' '+a.errors.join(' '));
          const result=commitTurn(state,plan);
          const artSet=FIGHTER_ART[fighter];
          const {cues}=compileTurn(result.events, { doctrineArt:true, liveDefense:artSet.liveDefense,
            masteryMotion:artSet.masteryMotion, exchangeMoves:artSet.exchangeMoves, tech:state.pilot.tech });
          const launches=cues.filter(c=>c.type==='ordnance'&&!c.back&&!c.visual.returning&&!c.ground&&!c.visual.pattern.ground);
          const tells=cues.filter(c=>c.type==='releaseTell');
          assert.deepEqual(tells.map(c=>[c.zone,Math.round((c.t+c.span)*1000)]),
            launches.map(c=>[c.zone,Math.round(c.t*1000)]),info+' launch tells');
          if(cues.some(c=>c.pose==='archer-down')) {
            const pose=cues.filter(c=>c.actor==='hero'&&c.pose).at(-2);
            assert.notEqual(pose?.pose,'hero-ready',info+' victory hold');
          }
          const actual=result.events.filter(e=>e.type==='shot');
          assert.deepEqual(actual.flatMap((e,i)=>e.pierceGuard?[i]:[]),pierceGuards,info);
          const fin=result.events.find(e=>e.type==='followup'&&e.mastery);
          const next=result.state;
          assert.equal(next.phase,phase,info);
          assert.equal(state.pilot.charge,chargeBefore,info);
          assert.equal(next.pilot.charge,charge,info);
          assert.equal(!!plan.focus,!!a.focus,info);
          assert.equal(!!plan.focus,!!next.log.at(-1).plan.focus,info);
          if(plan.focus){assert.equal(chargeBefore,2);assert.equal(charge,fin?.art?.refill??0);focused++;focusUses++}
          if(fin){
            assert.equal(fin.art?.key,fin.kind+'-'+fin.mastery.mode,info);
            assert.equal(fin.art.key,art,info);
          } else assert.equal(art,undefined,info);
          const red=state.intent.shots.filter(s=>s.red!=null);
          if(!red.length) noRedTurns++;
          assert.equal(precise,a.preciseZone!=null,info);
          if(precise){
            preciseTurns++;catches++;
            if(red.some(s=>s.red===a.preciseZone)) redCatch++;
            if(!red.length)ordinaryPrecise++;
          }
          assert.equal(next.player.hp,hp,info);
          assert.equal(next.enemy.hp,enemy,info);
          assert.deepEqual(actual.map(e=>[e.zone,e.kind]),shots,info);
          assert.equal(fin?.mastery.name,mastery,info);
          const input=({source,zone})=>{
            const card=def(state,source);
            return {id:card.kind,name:card.name,zone:zone==null?null:zone+1,location:ZONES[zone]?.short,slot:state.hand.indexOf(source)+1};
          };
          const cards=[...plan.covers.map(input),...plan.mods.map(source=>input({source}))];
          inputTypes.add(JSON.stringify([cards.map(c=>[c.id,c.zone]),plan.move,plan.finisher,plan.evade,plan.followup&&def(state,plan.followup).kind,plan.mastery,!!plan.focus]));
          if (fin) {
            const pose=fin.kind+'-'+fin.mastery.mode;
            fired.push([ix,turn,mastery,pose]);
            triggers++;
            if (ix+1===bestCast[0]&&turn===bestCast[1]){
              assert.ok(actual.every(e=>e.kind!=='hit'||(e.pierceGuard&&e.covered&&e.red)),info);
              assert.ok(cards.length>=2&&cards.length<=3,info);
              assert.ok(cards.every(c=>c.slot>0),info);
              rows.push({key,focus:!!plan.focus,reserve:[chargeBefore,charge],art,precise,fighter:fighterFor(fighter).name,seed,deck:deck.name,doctrine,lane:route.lane,mastery,pose,
                fight:ix+1,enemy:stop.enemy,turn,distance:dist,cards,technique:def(state,tech).name,connect:a.connect,cost:a.cost,energy:a.energy,
                contacts:actual.map(e=>({target:e.ground?'바닥':ZONES[e.zone]?.short,kind:e.kind,precise:e.precise||false,
                  ...(e.pierceGuard?{pierceGuard:true,damage:e.playerDamage,zone:e.zone}:{} )})),
                hp:[state.player.hp,hp],foeHp:[state.enemy.hp,enemy],phase});
            }
          }
          played++;
          state=next;
        }
        assert.equal(state.phase,'won');
        fights++;
        run=R.finishRunStop(run,ix,schedule,state);
        for (const pick of recorded.growth) {
          const offers=runTreeOffers(run);
          assert.equal(offers[pick.which].id,pick.node);
          assert.equal(offers[pick.which].title,pick.title);
          run=R.chooseRunTree(run,run.index,pick.node);
        }
        assert.equal(!!run.relicPending,!!recorded.relic,key+' relic '+ix);
        if (run.relicPending) {
          rewards.relic++;
          const {which,id}=recorded.relic;
          assert.equal(R.relicOptions(run)[which].id,id);
          run=R.chooseRunRelic(run,ix,id);
        }
        if (run.pending) {
          const roads=R.routeOptions(run)
          const enemy=battles[ix+1].enemy
          if(roads.length){
            assert.ok(roads.includes(enemy),key+' '+ix+' invalid path '+enemy+' vs '+roads.join())
            run=R.chooseRunRoute(run,ix,enemy)
            roadCount++
            assert.equal(run.route[ix+1],enemy)
            schedule=expeditionBattles(run.seed,run)
          }
          assert.equal(schedule[ix+1].enemy,enemy)
          assert.equal(R.rewardStopKind(run,stop),recorded.kind,key+' payout '+ix);
          const paths=R.rewardPaths(run,stop);
          rewards[recorded.kind]++;
          let pick=recorded.reward;
          if(!pick)rewards.skip++;
          else if(pick.rest){
            assert.equal(recorded.kind,'camp');
            assert.ok(paths.includes('rest'));
            rewards.rest++;
          }else if(pick.remove!=null){
            assert.equal(recorded.kind,'camp');
            assert.ok(paths.includes('remove'));
            assert.ok(Number.isInteger(pick.remove)&&run.deck[pick.remove]);
            rewards.remove++;
          }else{
            assert.equal(recorded.kind,'card');
            assert.ok(paths.includes('card'));
            if(pick.replace!=null)rewards.trade++;
            const choice=R.rewardOptions(run,stop)[pick.which];
            assert.equal(choice.kind,pick.kind);
            assert.equal(choice.from,pick.from);
            pick={...choice,...(pick.replace==null?{}:{replace:pick.replace})};
          }
          const old=run;
          run=R.chooseRunReward(run,ix,stop,pick??null);
          assert.notEqual(old,run);
        }
      }
      assert.equal(run.finished,true,key);
      assert.equal(played,route.total,key);
      assert.equal(focused,route.focus,key);
      assert.ok(focused>0,key+' no reserve activated');
      byKey[key]={turns:played,focusUses:focused,preciseTurns:catches,masteries:fired.length};
      assert.deepEqual(fired,route.masteries,key);
      turns+=played;
    }
    assert.equal(rows.length,20);
    for(const val of [x=>x.seed,x=>x.mastery,x=>x.pose,x=>x.cards.map(c=>c.id).sort().join('+')])
      assert.equal(new Set(rows.map(val)).size,20);
    assert.equal(rewards.camp,rows.length*3);
    assert.equal(rewards.card,rows.length*6);
    const summary={runs:rows.length,fights,turns,roadCount,triggers,rewards,distinctInputPatterns:inputTypes.size,
      observedMitigated:rows.filter(r=>r.contacts.some(c=>c.pierceGuard)).length,
      focusUses,preciseTurns,redCatch,noRedTurns,ordinaryPrecise,observedReserve:rows.filter(r=>r.focus).length,
      observedWithoutPrecise:rows.filter(r=>!r.precise).length};
    const report={summary,rows,byKey};
    fs.writeFileSync(path.resolve(folder,'../proof.json'),JSON.stringify(report,null,2));
    console.log(summary);
    for (const r of rows) console.log(r.key, r.seed, r.fight+'-'+r.turn, r.cards.map(c=>c.name+(c.location?'('+c.location+')':'')).join(' + '), '→', r.mastery);
  } finally {
    await vite.close();
  }
})().catch(e=>{console.error(e);process.exitCode=1});
