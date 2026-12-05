import assert from 'node:assert/strict';
import {createRequire} from 'node:module';
import {fileURLToPath} from 'node:url';
import path from 'node:path';
import {PARTS,CLASS,PLAN,SHOTS,DEMO,DURATION,prediction,resolve,visibleState,coverageAt,plannedAt,intentAt,flightPoint,battleClock} from './model.mjs';
import {CENTERS} from './body-zones.mjs';
import {hoverAt} from './tactical-interface.mjs';
import {createScene} from './scene.mjs';
const require=createRequire(import.meta.url),{loadImage,createCanvas}=require('@napi-rs/canvas');
assert.equal(new Set(PARTS.map(p=>p.id)).size,9);
assert.deepEqual(PARTS.map(p=>p.grid).sort(),[0,1,2,3,4,5,6,7,8]);
for(const s of SHOTS){assert.ok(Math.abs(Object.values(s.weights).reduce((a,b)=>a+b,0)-1)<1e-12);for(const part of Object.keys(s.weights))assert.ok(PARTS.some(x=>x.id===part));}
// Actual clipped coverage, not the nominal shape size.
assert.deepEqual(coverageAt('cross',1),[0,1,2,4]);
assert.deepEqual(coverageAt('cross',6),[3,6,7]);
assert.equal(coverageAt('cross',4).length,5);
assert.deepEqual(coverageAt('point',4),[4]);
assert.equal(hoverAt(2.45).zone,6);assert.equal(hoverAt(3.05).zone,1);
assert.deepEqual(plannedAt(1.4).covered,[]);
assert.deepEqual(plannedAt(2.45).covered,['chest']);
assert.deepEqual(plannedAt(3.05).covered,['chest']);
assert.deepEqual(plannedAt(3.5).covered,['shoulderL','head','shoulderR','chest']);
assert.equal(PLAN.cost,3);assert.equal(PLAN.connect,1);assert.equal(PLAN.mainKind,'place');
assert.deepEqual(SHOTS.map(s=>prediction(s)),[{guard:1,parry:.5},{guard:.5,parry:.5},{guard:0,parry:0}]);
assert.ok(prediction(SHOTS[0],PLAN).parry>prediction(SHOTS[0],{...PLAN,connect:0}).parry);
// Selection must never read the accepted/random destination.
const publicSnapshot=JSON.stringify(SHOTS.map(s=>s.weights));let calls=0;
for(let t=0;t<6.45;t+=1/60){const cue=intentAt(t,()=>{calls++;throw Error('Hidden destination accessed during selection');});assert.equal(cue.target,null);}
assert.equal(calls,0);
assert.equal(intentAt(6.46,()=>{throw Error('Premature lock');}).stage,'scan');
for(let i=0;i<3;i++){const cue=intentAt(SHOTS[i].launch+3,j=>{assert.equal(j,i);return DEMO.events[j].part;});assert.equal(cue.target,DEMO.events[i].part);}
assert.equal(JSON.stringify(SHOTS.map(s=>s.weights)),publicSnapshot);
assert.deepEqual(DEMO.events.map(e=>[e.part,e.kind]),[['head','guard'],['chest','parry'],['legL','hit']]);
for(let seed=1;seed<=1000;seed++)for(const e of resolve(seed).events){
 if(PLAN.covered.includes(e.part))assert.equal(e.playerDamage,0);
 assert.equal(e.enemyDamage>0,e.kind==='parry');
 assert.equal(e.classBonus,e.kind==='parry'&&PLAN.precise.includes(e.part)?CLASS.preparedPointBonus:0);
}
const unprepared=resolve(DEMO.seed,{...PLAN,prepared:false});
assert.equal(DEMO.enemyHP,unprepared.enemyHP-6);
assert.equal(DEMO.events[0].enemyDamage,0);assert.equal(DEMO.events[2].enemyDamage,0);
assert.deepEqual(visibleState(6),{playerHP:72,enemyHP:90,energy:3});
assert.deepEqual(visibleState(7.1),{playerHP:72,enemyHP:90,energy:0});
assert.deepEqual(visibleState(8.19),{playerHP:72,enemyHP:72,energy:0});
const final={playerHP:66,enemyHP:72,energy:0};assert.deepEqual(visibleState(DURATION),final);
for(const speed of[1,2]){for(let t=0;t<DURATION;t+=speed/60)visibleState(t);assert.deepEqual(visibleState(DURATION),final);}
// Profile curvature changes, authoritative endpoints do not.
const R=[1000,320],C=[380,480];
for(const s of SHOTS){assert.deepEqual(flightPoint(0,R,C,s.flight),R);assert.deepEqual(flightPoint(1,R,C,s.flight),C);}
const middle=SHOTS.map(s=>flightPoint(.5,R,C,s.flight));
for(let i=0;i<middle.length;i++)for(let j=i+1;j<middle.length;j++)assert.ok(Math.hypot(middle[i][0]-middle[j][0],middle[i][1]-middle[j][1])>20);
const root=path.dirname(fileURLToPath(import.meta.url));
const [background,hero,archer]=await Promise.all(['ruined-gate.png','hero-poses.png','archer-poses-v2.png'].map(f=>loadImage(path.join(root,'assets',f))));
const canvas=createCanvas(1440,810),scene=createScene(canvas.getContext('2d'),{background,hero,archer},createCanvas);
const pose=scene.heroPose(battleClock(.55));
for(const part of PARTS){const world=scene.toWorld(pose,CENTERS[pose.f][part.grid]);assert.equal(scene.hitTest(...world,.55),part.grid,`${part.id} body input region`);}
assert.equal(scene.hitTest(1400,30,.55),null);
const cv=createCanvas(hero.width,hero.height),c=cv.getContext('2d');c.drawImage(hero,0,0);
for(const[f,x,y]of[[2,313,104],[5,222,130],[9,123,282]]){
 const data=c.getImageData(f%4*362+x-3,Math.floor(f/4)*362+y-3,7,7).data;
 assert.ok(Array.from({length:49},(_,i)=>data[i*4+3]).some(v=>v>200),'Impact socket outside authored sprite');
}
console.log(JSON.stringify({status:'passed',seed:DEMO.seed,regions:9,bodyHitTests:9,seedChecks:1000,publicDestinationLeaks:calls,profiles:SHOTS.map(s=>s.flight.id),final,socketChecks:3},null,2));
