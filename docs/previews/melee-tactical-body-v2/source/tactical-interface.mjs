import {PARTS,CARDS,CLASS,SHOTS,PLAN,DEMO,plannedAt,prediction,intentAt,coverageAt,flightPoint,visibleState,battleClock} from './model.mjs';
import {CENTERS,regionPolygon,contains} from './body-zones.mjs';
const GOLD='#edc27c',TEAL='#95f1d9',RED='#ec897d',IVORY='#f8efd8';
const clamp=v=>Math.max(0,Math.min(1,v)),p=(t,a,b)=>clamp((t-a)/(b-a)),ease=v=>v*v*(3-2*v),lerp=(a,b,t)=>a+(b-a)*t;
const FEET=[346,346,345,344,347,347,346,347,346,344,345,346],SCALE=1.67;
export function hoverAt(t){if(t>=1.03&&t<1.65)return{card:1,zone:4,q:p(t,1.03,1.65)};if(t>=2.06&&t<3.25)return{card:2,zone:t<2.82?6:1,q:p(t,2.06,3.25)};return null;}
export function createTacticalInterface(c,h){
 const {text,line,frame,glow,poly,grad,heroPose,toWorld,enemyPoint,spriteCache,makeCanvas}=h;
 const plate=makeCanvas(362,362),pc=plate.getContext('2d');
 function localPath(points){pc.beginPath();points.forEach(([x,y],i)=>i?pc.lineTo(x,y):pc.moveTo(x,y));pc.closePath();}
 function activePlan(t){return t>=9.45?plannedAt(0):t>=6.45?PLAN:plannedAt(t);}
 function body(t,bt){
  const pose=heroPose(bt),plan=activePlan(t),intent=intentAt(t),shot=SHOTS[intent.index],hover=hoverAt(t),hoverCover=hover?coverageAt(CARDS[hover.card].shape,hover.zone):[];
  const action=t>=6.45&&t<9.45;
  pc.clearRect(0,0,362,362);
  for(const part of PARTS){
   const pts=regionPolygon(part,pose.f),center=CENTERS[pose.f][part.grid],covered=plan.covered.includes(part.id),preview=hoverCover.includes(part.grid),weight=shot.weights[part.id]||0,locked=intent.target===part.id;
   const warm=weight>0,precise=plan.precise.includes(part.id);
   localPath(pts);pc.fillStyle=covered?'#2e9e9f56':preview?'#72d2c754':warm?'#bd5f2749':'#13212d38';pc.fill();
   pc.strokeStyle=locked?(covered?'#c8fff1':'#ff8171'):warm?'#ffc78be8':'#d8caa4c2';pc.lineWidth=locked?2.0:1.25;pc.stroke();
   if(covered||preview){pc.save();pc.translate(...center);pc.scale(.88,.88);pc.translate(-center[0],-center[1]);localPath(pts);pc.strokeStyle=covered?'#b3ffeb':'#84bcb5a0';pc.lineWidth=covered?1.7:1;pc.setLineDash(preview&&!covered?[3,3]:[]);pc.stroke();pc.restore();}
   if(precise){pc.beginPath();pc.moveTo(center[0],center[1]-11);pc.lineTo(center[0]+10,center[1]);pc.lineTo(center[0],center[1]+11);pc.lineTo(center[0]-10,center[1]);pc.closePath();pc.strokeStyle='#fff2c4';pc.lineWidth=1.1;pc.stroke();}
   pc.font='8px GameSans';pc.textAlign='center';pc.textBaseline='middle';pc.fillStyle=covered?'#f2fff4':warm?'#ffe0b1':'#ede7d4';
   if(!action||locked){pc.strokeStyle='#11202bea';pc.lineWidth=2.2;pc.strokeText(String(part.grid+1),center[0],center[1]-1);pc.fillText(String(part.grid+1),center[0],center[1]-1);}
   if(warm&&!action){pc.font='7px GameSans';pc.fillStyle='#ffe2b7';pc.fillText(Math.round(weight*100)+'%',center[0],center[1]+10);}
   if(covered&&!precise){pc.beginPath();pc.moveTo(center[0]-4,center[1]+16);pc.lineTo(center[0],center[1]+19);pc.lineTo(center[0]+4,center[1]+16);pc.strokeStyle=TEAL;pc.lineWidth=1.1;pc.stroke();}
  }
  pc.globalCompositeOperation='destination-in';pc.drawImage(spriteCache[pose.f],0,0);pc.globalCompositeOperation='source-over';
  c.save();c.globalAlpha=action?.55:.94;c.imageSmoothingEnabled=true;c.drawImage(plate,pose.x-181*SCALE,pose.y-FEET[pose.f]*SCALE,362*SCALE,362*SCALE);c.restore();
  // A visible main/support link joins the actual committed regions.
  if(plan.connect&&t<6.45){const a=toWorld(pose,CENTERS[pose.f][4]),b=toWorld(pose,CENTERS[pose.f][1]);c.save();c.globalAlpha=.48+.30*Math.sin(Math.min(1,p(t,3.25,3.75))*Math.PI);c.strokeStyle=GOLD;c.lineWidth=2;c.shadowColor=GOLD;c.shadowBlur=9;c.beginPath();c.moveTo(...a);c.quadraticCurveTo(a[0]-19,(a[1]+b[1])/2,...b);c.stroke();c.restore();}
  if(t<6.45){const main=toWorld(pose,CENTERS[pose.f][4]),upper=toWorld(pose,CENTERS[pose.f][1]);
   if(t>=1.65){c.save();c.globalAlpha=.9;line(main[0]+33,main[1],main[0]+83,main[1],TEAL,1);text('정밀 받기',main[0]+89,main[1]-4,13,TEAL);text('이 부위 적중 시 100%',main[0]+89,main[1]+14,10,'#d4e3de');c.restore();}
   if(t>=3.25){text('커트 가드 · 4부위',upper[0]+42,upper[1]-41,13,TEAL);}
  }
 }
 function intent(t,bt){
  const cue=intentAt(t),index=cue.index;
  frame(931,118,340,110,'#091923c7','#d1ba812f',5);
  text('공개 의도 · 3연사',942,133,10,'#bfcdc7');
  // Keep all three public intention maps visible, as in the original persistent
  // intent contract. Never paint a sampled destination into these public maps.
  for(let j=0;j<3;j++){
   const x=949+j*108,y=147,s=14,g=3,active=j===index;
   c.save();c.globalAlpha=active?1:.62;
   text(`${j+1} ${['압박','휘감기','낙하'][j]}`,x+22,y,12,active?GOLD:'#b2c4c4','center');
   for(let n=0;n<9;n++){const part=PARTS.find(p=>p.grid===n),w=SHOTS[j].weights[part.id]||0,xx=x+n%3*(s+g),yy=y+14+Math.floor(n/3)*(s+g);c.fillStyle=w?`rgba(235,169,92,${.24+w})`:'#172c35b8';c.fillRect(xx,yy,s,s);if(w){c.strokeStyle='#f3c388b0';c.strokeRect(xx+.5,yy+.5,s-1,s-1);}}
   if(active){line(x-4,y+68,x+51,y+68,GOLD,2);}c.restore();
  }
  if(t<6.45){const shot=SHOTS[index],pose=heroPose(bt),origin=enemyPoint(bt,[[78,99],[58,128],[92,208]][index]);
   for(const part of PARTS){const w=shot.weights[part.id]||0;if(!w)continue;const target=toWorld(pose,CENTERS[pose.f][part.grid]);
    const points=Array.from({length:29},(_,i)=>flightPoint(i/28,origin,target,shot.flight));c.save();c.globalAlpha=.30+w*.24;c.setLineDash([9,13]);glow(points,GOLD,1.8,2);c.restore();
    const q=(t*.35+part.grid*.03)%1,a=flightPoint(q,origin,target,shot.flight),b=flightPoint(Math.min(1,q+.01),origin,target,shot.flight),angle=Math.atan2(b[1]-a[1],b[0]-a[0]);c.save();c.translate(...a);c.rotate(angle);c.globalAlpha=.53;poly([[5,0],[-4,-2],[-4,2]]);c.fillStyle=GOLD;c.fill();c.restore();
   }
   text(`${index+1}발 · ${shot.label}`,900,447,17,GOLD,'center');
  }
 }
 function cardSmall(index,x,y,scale=1,selected=false,ghost=false){
  const card=CARDS[index],w=158,hgt=174;
  c.save();c.translate(x,y);c.scale(scale,scale);if(ghost)c.globalAlpha=.88;
  if(selected){c.shadowColor=TEAL;c.shadowBlur=12;}
  frame(0,0,w,hgt,'#091b24ee',selected?TEAL:'#a38d5e',6);c.shadowBlur=0;
  c.save();poly([[5,5],[w-5,5],[w-5,75],[5,75]]);c.clip();grad(5,5,w-10,70,[[0,index===3?'#493c27':'#234049'],[1,'#12212a']]);c.drawImage(spriteCache[[0,5,2,7][index]],100,12,250,210,-10,-2,w+20,133);grad(5,49,w-10,28,[[0,'#091b2400'],[1,'#091b24ef']]);c.restore();
  frame(8,8,25,25,'#09151de8',GOLD,4);text(String(card.cost),20.5,21,13,IVORY,'center');
  text(card.name,10,91,19,index===3?GOLD:IVORY,'left','GameSerif');text(card.original,10,112,10,'#a9b8ba');
  text(['준비 · 정밀 반격 +6','노린 한 부위 패링','노린 부위 + 인접 부위','좁게 막고 크게 반격'][index],10,134,11,index===3?GOLD:'#bbd7d2');
  line(9,147,w-9,147,'#c9c49a36');text(selected?(index===0?'준비 완료':'배치됨'):'손패',w/2,160,11,selected?TEAL:'#9caeb0','center');
  c.restore();
 }
 function cards(t){
  const plan=activePlan(t),action=t>=6.45&&t<9.45,hover=hoverAt(t),next=t>=9.45;
  const xs=[701,872,1043,1214],y=620;
  for(let i=0;i<4;i++){const selected=!next&&CARDS[i].at!==null&&t>=CARDS[i].at;c.save();c.globalAlpha=action?.6:i===3&&plan.cost===3?.65:1;cardSmall(i,xs[i],y-(selected?7:0),1,selected);c.restore();}
  if(hover){const pose=heroPose(battleClock(t)),target=toWorld(pose,CENTERS[pose.f][hover.zone]),start=[xs[hover.card]+79,y+70];
   const q=ease(Math.min(1,hover.q*2.3));let x=lerp(start[0],target[0]+40,q),yy=lerp(start[1],target[1]-29,q);
   if(hover.card===2){const low=toWorld(pose,CENTERS[pose.f][6]),high=toWorld(pose,CENTERS[pose.f][1]),from=t<2.63?start:[low[0]+40,low[1]-29],to=t<2.63?[low[0]+40,low[1]-29]:[high[0]+40,high[1]-29],u=ease(t<2.63?p(t,2.06,2.36):p(t,2.63,2.98));x=lerp(from[0],to[0],u);yy=lerp(from[1],to[1],u);}
   cardSmall(hover.card,x-42,yy-45,.53,false,true);
   text('커버 미리보기',x+5,yy+54,11,TEAL,'center');
  }
  if(!action){
   text(next?'다음 연사에 맞춰 배치':'슬러거 · 준비한 한 칸에 반격',701,530,17,GOLD,'left','GameSerif');
   text(`사용 ${next?0:plan.cost} / 3`,1372,531,14,GOLD,'right');
   const counts=[...new Set(plan.covered)].length;text(`커버 ${counts}/9  ·  CONNECT ${plan.connect}${plan.connect?'  +15%p':''}`,701,556,14,TEAL);
   const rates=SHOTS.map(s=>Math.round(prediction(s,plan).parry*100));
   text(`패링   ① ${rates[0]}%    ② ${rates[1]}%    ③ ${rates[2]}%`,701,583,14,IVORY);
   if(t>=3.25&&t<6.45){frame(1217,552,155,41,'#dabb7d','#e7d6aa',5);text('턴 확정',1294.5,573,16,'#172329','center');}
  }
 }
 function hud(t){const state=visibleState(t);grad(0,0,1440,110,[[0,'#020911c9'],[.65,'#02091150'],[1,'#0000']]);
  text('폐허 관문',38,35,25,IVORY,'left','GameSerif');text('슬러거 · 좁게 크게',39,65,15,GOLD);text('원거리 · 3연사',39,90,12,'#b1c7c6');
  text('원딜밖에 없는 세계에 근딜로 환생했다',1400,32,17,'#d4d9cd','right','GameSerif');text('의도 → 카드 배치 → 연속 공방',1400,58,11,'#9db5b7','right');
  text('관문의 사수',1110,244,15,IVORY,'center');c.fillStyle='#08151dd9';c.fillRect(1029,260,162,6);c.fillStyle='#ca8478';c.fillRect(1029,260,162*state.enemyHP/90,6);
  grad(0,698,665,112,[[0,'#0000'],[1,'#020a13d9']]);text('낯선 검객',39,738,21,IVORY,'left','GameSerif');text(`${state.playerHP} / 80`,330,738,13,state.playerHP<72?RED:'#b2ceca','right');c.fillStyle='#04121b';c.fillRect(40,760,292,6);c.fillStyle=TEAL;c.fillRect(40,760,292*state.playerHP/80,6);
  text(t<6.45?'주황: 적 노림수   청록: 카드 커버':'',40,790,12,'#afc4c5');
  if(t>=.7&&t<6.45)text('준비한 한 칸 · 패링 반격 +6',38,117,12,GOLD);
 }
 function hitTest(x,y,t=0){const pose=heroPose(battleClock(t));const localX=(x-pose.x)/SCALE+181,localY=(y-pose.y)/SCALE+FEET[pose.f];return PARTS.find(part=>contains(regionPolygon(part,pose.f),localX,localY))?.grid??null;}
 return{body,intent,cards,hud,hitTest};
}
