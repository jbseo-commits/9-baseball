'use strict';
// First arg: number of consecutive integer seeds from 1, default 5.
// Runs every seed on all 20 paths under 3 policies. Never skips or retries failed expeditions.
// Different HP totals can change when a rest is bought under the common reward policy.
const fs=require('node:fs'),path=require('node:path'),assert=require('node:assert/strict');
const {all,parallel}=require('./workers.cjs');
const policies=['plain','focus','redOnly'];
function data(key,policy,r) {
 const t=r.battles.flatMap(b=>b.turns), shots=t.flatMap(x=>x.shots);
 const count=f=>t.filter(f).length;
 const wins=r.battles.filter(b=>b.turns.at(-1)?.phase==='won').length;
 const result={
   key,seed:r.seed,fighter:r.fighter,doctrine:r.doctrine,lane:r.lane,policy,
   firstAct: Object.fromEntries(['unequipped','noSuggestion','risky','passed','missed','fired']
     .map(k=>[k,count(x=>x.signature===k)])),
   cleared:r.finished,firstBoss:wins>=4,wins,fights:r.battles.length,
   failedAt:r.finished?null:r.failed+1,phase:r.battles.at(-1).turns.at(-1)?.phase,
   turns:t.length,focus:r.focus,precise:count(x=>x.precise),
   redTurns:count(x=>x.red),redCatch:count(x=>x.redCatch),
   ordinaryTurns:count(x=>!x.red),ordinaryPrecise:count(x=>!x.red&&x.precise),
   guard:shots.filter(x=>x[1]==='guard').length,hit:shots.filter(x=>x[1]==='hit').length,
   parry:shots.filter(x=>x[1]==='parry').length,evade:shots.filter(x=>x[1]==='evade').length,
   masteries:r.masteries.length,reservations:count(x=>x.plan.mastery),
   ordinaryCovers:count(x=>x.plan.covers.length&&!x.precise),doubleCovers:count(x=>x.plan.covers.length>=2),
   route:r.battles.map(b=>[b.enemy,b.seed,b.turns.at(-1).hp,b.turns.length,b.reward?.kind??(b.reward?.rest?'rest':b.reward?.remove!=null?'remove:'+b.reward.remove:null)])
 };
 if(policy==='redOnly')assert.equal(result.redCatch,result.precise);
 if(policy==='plain')assert.equal(result.focus,0);
 assert.equal(result.turns,r.total);
 assert.equal(result.cleared,wins===10);
 return result;
}
async function run(engine,spec) {
 const [fighter,num]=spec.split(':');
 const seed=Number(num),rows=[];
 for(const key of all.filter(k=>k.startsWith(fighter+'-'))){
   let initial;
   for(const policy of policies){
     const route=await engine.runOne(key,seed,policy);
     const d=data(key,policy,route);
     if(initial){
       const shared=Math.min(initial.route.length,d.route.length);
       const roads=x=>x.route.slice(0,shared).map(r=>r.slice(0,2));
       assert.deepEqual(roads(d),roads(initial),'mismatched enemies/seeds '+key+':'+seed);
     }else initial=d;
     rows.push(d);
   }
 }
 console.log(spec,rows.length,'complete',policies.map(p=>p+' '+rows.filter(r=>r.policy===p&&r.cleared).length+'/4').join(', '));
 return rows;
}
const percent=(n,d)=>d?Math.round(n*10000/d)/100:null;
function summarize(rows){
 const total={runs:rows.length};
 total.firstAct=Object.fromEntries(Object.keys(rows[0]?.firstAct??{}).map(k=>[k,rows.reduce((sum,row)=>sum+row.firstAct[k],0)]));
 for (const k of ['cleared','firstBoss','wins','fights','turns','focus','precise','redTurns','redCatch','ordinaryTurns','ordinaryPrecise','guard','parry','hit','evade','masteries','reservations','ordinaryCovers','doubleCovers'])total[k]=rows.reduce((n,r)=>n+Number(r[k]),0);
 total.losses=rows.filter(r=>r.phase==='lost').length;
 total.turnLimit=rows.filter(r=>r.phase==='plan').length;
 total.precisePercent=percent(total.precise,total.turns);
 total.ordinaryPrecisePercent=percent(total.ordinaryPrecise,total.ordinaryTurns);
 total.clearPercent=percent(total.cleared,total.runs);
 total.hitPercent=percent(total.hit,total.guard+total.parry+total.hit+total.evade);
 assert.equal(total.losses+total.cleared+total.turnLimit,total.runs);
 return total;
}
function grouped(rows){
 return Object.fromEntries(policies.map(p=>[p,summarize(rows.filter(r=>r.policy===p))]));
}
async function main(){
 const n=process.argv[2]==='--worker'?1:Number(process.argv[2]||5);
 assert.ok(Number.isInteger(n)&&n>0);
 const seeds=Array.from({length:n},(_,i)=>i+Number(process.env.START_SEED||1));
 const fighters=[...new Set(all.map(key=>key.split('-')[0]))];
 const jobs=seeds.flatMap(s=>fighters.map(f=>f+':'+s));
 const runs=await parallel(__filename,jobs,run,4);
 if(!runs)return;
 const rows=runs.flat();
 assert.equal(rows.length,n*all.length*3);
 const summary=grouped(rows);
 assert.ok(summary.focus.focus>0,'No activation. Verify that bots.candidatePlans implements allowFocus.');
 const report={
   seeds,paths:all,
   protocol:{
     plain:'All legal precise targets. No reserve activation.',
     focus:'All legal precise targets. Optional reserve activation.',
     redOnly:'Precise allowed only when centered on a public red target. Optional reserve activation.',
     selection:'Public-information greedy scorePlan, risk 1.4, finisherValue 1.3, equipped mastery source. Identical scoring for each policy. No cinematic preference.',
     rewards:'Shared progression, relic, route and HP-sensitive reward policy. After elites rest if injured, otherwise thin a duplicate or utility card when legal. Card and boss stops never grant rest. Same enemy seeds up to failure.',
     stopping:'Every attempt counted, including defeats. Maximum 37 turns per encounter, unfinished attempts reported separately.',
     note:'Bot sample. The same seeds recur across lanes and fighters. This is not a player win-rate estimate.'
   },
   summary,
   byFighter:Object.fromEntries(fighters.map(f=>[f,grouped(rows.filter(r=>r.fighter===f))])),
   byPath:Object.fromEntries(all.map(k=>[k,grouped(rows.filter(r=>r.key===k))])),
   rows,
 };
 const file=path.resolve(process.env.BALANCE_OUT||path.join(__dirname,'balance.json'));
 fs.mkdirSync(path.dirname(file),{recursive:true});
 fs.writeFileSync(file,JSON.stringify(report,null,2)+'\n');
 console.log('all attempts',JSON.stringify(summary));
 for(const f of fighters)console.log(f,policies.map(p=>p+' '+report.byFighter[f][p].cleared+'/'+report.byFighter[f][p].runs).join(', '));
 console.log(file);
}
main().catch(e=>{console.error(e);process.exitCode=1});
