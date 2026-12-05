// A deterministic presentation prototype. These numbers are mockup values,
// not the balance/configuration of the inaccessible 7d39c7e6 working copy.
export const WIDTH=1440, HEIGHT=810, DURATION=12.6;
export const battleClock=t=>t<6.45?Math.min(t,3.44):t-3;
export const CLASS={id:'slugger-v1',name:'슬러거',tag:'좁게 · 크게',preparedPointBonus:6};
// Source IDs, shapes and energy costs checked in the existing project's
// eeb4db69 cards.js / hitter-classes.js / hitter-builds.js. Fantasy names,
// parry behavior and base counter damage remain adaptation proposals.
export const CARDS=[
 {id:'setup',original:'타이밍 맞추기',name:'자세 잡기',cost:0,shape:null,at:.70},
 {id:'place',original:'정타 노림',name:'정밀 받기',cost:1,shape:'point',at:1.65,aim:4,role:'main'},
 {id:'defend',original:'커트 스윙',name:'커트 가드',cost:2,shape:'cross',at:3.25,aim:1,role:'support'},
 {id:'slug',original:'당겨 넘기기',name:'강반격',cost:2,shape:'point',at:null},
];
export function coverageAt(shape,zone){if(!Number.isInteger(zone)||zone<0||zone>8)return[];if(shape==='point')return[zone];if(shape==='cross')return Array.from({length:9},(_,i)=>i).filter(i=>Math.abs(i%3-zone%3)+Math.abs(Math.floor(i/3)-Math.floor(zone/3))<=1);return[];}
export function buildPlan(placements,prepared=false){const combat=placements.filter(c=>c.shape),main=combat.find(c=>c.role==='main'),support=combat.filter(c=>c.role==='support');const centers=[main,...support].filter(Boolean).map(c=>c.aim);let connect=0;for(let i=1;i<centers.length;i++)if(Math.abs(centers[i]%3-centers[i-1]%3)+Math.abs(Math.floor(centers[i]/3)-Math.floor(centers[i-1]/3))===1)connect++;
 const indices=[...new Set(combat.flatMap(c=>coverageAt(c.shape,c.aim)))];return{energy:3,cost:placements.reduce((n,c)=>n+c.cost,0),connect,covered:PARTS.filter(p=>indices.includes(p.grid)).map(p=>p.id),precise:main?PARTS.filter(p=>coverageAt(main.shape,main.aim).includes(p.grid)&&main.shape==='point').map(p=>p.id):[],baseParry:.35,connectBonus:.15,prepared,mainKind:main?.id};}
export const PARTS=[
 {id:'shoulderL',name:'왼 어깨',grid:0,point:[153,112],radius:[25,20]},
 {id:'head',name:'머리',grid:1,point:[205,69],radius:[28,31]},
 {id:'shoulderR',name:'오른 어깨',grid:2,point:[233,114],radius:[25,20]},
 {id:'armL',name:'왼 팔',grid:3,point:[148,157],radius:[21,27]},
 {id:'chest',name:'가슴',grid:4,point:[194,136],radius:[28,29]},
 {id:'armR',name:'오른 팔',grid:5,point:[222,162],radius:[25,24]},
 {id:'legL',name:'왼 다리',grid:6,point:[125,271],radius:[31,49]},
 {id:'abdomen',name:'복부',grid:7,point:[190,196],radius:[27,27]},
 {id:'legR',name:'오른 다리',grid:8,point:[287,281],radius:[30,48]},
];
export const PLAN=buildPlan(CARDS.slice(0,3),true);
export const SHOTS=[
 {id:1,label:'상단 압박',flight:{id:'rush'},launch:3.66,contact:4.04,finish:4.55,weights:{shoulderL:1/3,head:1/3,shoulderR:1/3},damage:6,counter:12},
 {id:2,label:'몸통 휘감기',flight:{id:'sweep',amplitude:-420},launch:4.52,contact:4.87,returnStart:4.98,returnEnd:5.18,finish:5.40,weights:{armL:.25,chest:.5,armR:.25},damage:6,counter:12},
 {id:3,label:'하단 낙하',flight:{id:'float-drop',amplitude:330},launch:5.39,contact:5.75,finish:6.35,weights:{legL:.4,abdomen:.2,legR:.4},damage:6,counter:12},
];
export function rng(seed){return()=>{seed|=0;seed=seed+0x6D2B79F5|0;let t=Math.imul(seed^seed>>>15,1|seed);t=t+Math.imul(t^t>>>7,61|t)^t;return((t^t>>>14)>>>0)/4294967296;};}
function pick(weights,r){let n=r();for(const [part,w]of Object.entries(weights)){n-=w;if(n<0)return part;}return Object.keys(weights).at(-1);}
export function prediction(shot,plan=PLAN){let guard=0,parry=0;for(const [part,w]of Object.entries(shot.weights)){if(plan.covered.includes(part)){guard+=w;parry+=w*(plan.precise.includes(part)?1:Math.min(1,plan.baseParry+plan.connect*plan.connectBonus));}}return{guard,parry};}
export function resolve(seed,plan=PLAN){const r=rng(seed);const events=SHOTS.map(shot=>{const part=pick(shot.weights,r),covered=plan.covered.includes(part);const chance=covered?(plan.precise.includes(part)?1:Math.min(1,plan.baseParry+plan.connect*plan.connectBonus)):0;const parried=covered&&(chance===1||r()<chance);const classBonus=parried&&plan.prepared&&plan.precise.includes(part)?CLASS.preparedPointBonus:0;return{...shot,part,kind:parried?'parry':covered?'guard':'hit',classBonus,playerDamage:covered?0:shot.damage,enemyDamage:parried?shot.counter+classBonus:0};});return{seed,energy:plan.energy-plan.cost,events,playerHP:72-events.reduce((v,e)=>v+e.playerDamage,0),enemyHP:90-events.reduce((v,e)=>v+e.enemyDamage,0)};}
// Pick a reproducible valid roll to illustrate all three outcomes. No per-event
// damage or target is overwritten by the animator.
export function example(){for(let seed=1;seed<100000;seed++){const r=resolve(seed);if(r.events[0].part==='head'&&r.events[0].kind==='guard'&&r.events[1].part==='chest'&&r.events[1].kind==='parry'&&r.events[2].part==='legL'&&r.events[2].kind==='hit')return r;}throw Error('No illustrative roll');}
export const DEMO=example();
export function visibleState(t){const bt=battleClock(t);let playerHP=72,enemyHP=90;if(t>=6.45)for(const e of DEMO.events){if(bt>=e.contact)playerHP-=e.playerDamage;if(bt>=(e.returnEnd??e.contact))enemyHP-=e.enemyDamage;}return{playerHP,enemyHP,energy:t>=6.45?0:3};}
export function plannedAt(t){return buildPlan(CARDS.filter(c=>c.at!==null&&t>=c.at),t>=.70);}
export function previewShotAt(t){return t<4.1?0:t<4.85?1:t<5.6?2:Math.min(2,Math.floor((t-5.6)/.27)%3);}
// Public cues can inspect weights and selected cards. Reading the accepted
// destination is deferred to the committed lock point, as in the source game.
export function intentAt(t,getAccepted=i=>DEMO.events[i].part){
 if(t<6.45)return{index:previewShotAt(t),stage:'public',target:null};
 const bt=battleClock(t);if(bt>=SHOTS.at(-1).finish)return{index:0,stage:'next',target:null};let index=SHOTS.findLastIndex(s=>bt>=s.launch-.16);if(index<0)index=0;
 const s=SHOTS[index];return bt<s.launch-.16?{index,stage:'scan',target:null}:{index,stage:bt<s.contact?'locked':'impact',target:getAccepted(index)};
}
// Adapted from the existing pitch-personality sampler: public profile, common
// release/arrival, q-depth interpolation, exact endpoint, no new random draw.
export function flightPoint(q,R,C,profile={id:'rush'}){q=Math.max(0,Math.min(1,q));const w=profile.id==='rush'?.35*q+.65*q*q*q:q,depth=2-w,u=w/depth,offset=(profile.amplitude||0)*q*q*(1-q);const dx=C[0]-R[0],dy=C[1]-R[1],len=Math.hypot(dx,dy)||1;return[R[0]+dx*u+(profile.id==='sweep'?-dy/len*offset:0),R[1]+dy*u+(profile.id==='sweep'?dx/len*offset:0)-(profile.id==='float-drop'?offset:0)];}
