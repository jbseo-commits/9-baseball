import {WIDTH as W,HEIGHT as H,DURATION,PARTS,DEMO,PLAN,CARDS,CLASS,SHOTS,prediction,visibleState,battleClock,coverageAt,plannedAt,intentAt,flightPoint} from './model.mjs';
import {createTacticalInterface} from './tactical-interface.mjs';
const IVORY='#f6ead1',GOLD='#e5bd76',TEAL='#a5efe6',RED='#ed817d',STEEL='#b9d1da';
const clamp=(v,a=0,b=1)=>Math.max(a,Math.min(b,v));
const progress=(t,a,b)=>clamp((t-a)/(b-a));
const smooth=v=>{v=clamp(v);return v*v*(3-2*v);};
const out=v=>1-(1-clamp(v))**3;
const lerp=(a,b,t)=>a+(b-a)*t;
const hash=i=>{let v=Math.sin(i*71.31+12.99)*42715.12;return v-Math.floor(v);};
const pulse=(t,a,b,d,e)=>smooth(progress(t,a,b))*(1-smooth(progress(t,d,e)));
const FEET=[346,346,345,344,347,347,346,347,346,344,345,346];
const SCALE=1.67,BASEX=372,BASEY=689;
// Pose-specific sockets in the atlas cell, not screen-fixed impact positions.
const SOCKETS={headGuard:{frame:2,point:[313,104]},chestParry:{frame:5,point:[222,130]},legHit:{frame:9,point:[123,282]}};

export function createScene(c,assets,makeCanvas){
 const {background:bg,hero,archer}=assets;
 const ECW=archer.width/3,ECH=archer.height/3,ES=.65,EFEET=[405,405,405,401,401,403,396,396,396];
 const material=makeCanvas(362,362),mc=material.getContext('2d');
 const spriteCache=[];
 for(let i=0;i<12;i++){const cv=makeCanvas(362,362);cv.getContext('2d').drawImage(hero,i%4*362,Math.floor(i/4)*362,362,362,0,0,362,362);spriteCache.push(cv);}
 function line(x,y,xx,yy,color,width=1){c.strokeStyle=color;c.lineWidth=width;c.beginPath();c.moveTo(x,y);c.lineTo(xx,yy);c.stroke();}
 function text(s,x,y,size=18,color=IVORY,align='left',font='GameSans'){c.fillStyle=color;c.font=`${size}px ${font}, sans-serif`;c.textAlign=align;c.textBaseline='middle';c.fillText(s,x,y);}
 function grad(x,y,w,h,stops){const g=c.createLinearGradient(x,y,x,y+h);for(const[a,col]of stops)g.addColorStop(a,col);c.fillStyle=g;c.fillRect(x,y,w,h);}
 function poly(points){c.beginPath();points.forEach(([x,y],i)=>i?c.lineTo(x,y):c.moveTo(x,y));c.closePath();}
 function frame(x,y,w,h,fill,stroke,cut=7){poly([[x+cut,y],[x+w-cut,y],[x+w,y+cut],[x+w,y+h-cut],[x+w-cut,y+h],[x+cut,y+h],[x,y+h-cut],[x,y+cut]]);if(fill){c.fillStyle=fill;c.fill();}if(stroke){c.strokeStyle=stroke;c.lineWidth=1;c.stroke();}}
 function glow(points,color,width=2,blur=15){c.save();c.lineCap='round';c.lineJoin='round';c.shadowColor=color;c.shadowBlur=blur;c.strokeStyle=color;c.lineWidth=width;c.beginPath();points.forEach(([x,y],i)=>i?c.lineTo(x,y):c.moveTo(x,y));c.stroke();c.restore();}
 function shadow(x,y,w,a){c.save();c.translate(x,y);c.scale(1,.15);const g=c.createRadialGradient(0,0,0,0,0,w);g.addColorStop(0,`rgba(1,8,13,${a})`);g.addColorStop(1,'#0000');c.fillStyle=g;c.fillRect(-w,-w,w*2,w*2);c.restore();}
 function freezeTime(t){for(const[a,b]of[[4.04,4.09],[4.87,4.99],[5.75,5.78]])if(t>=a&&t<b)return a;return t;}
 function heroPose(t){
  let f=0,x=BASEX,y=BASEY,rot=0;
  if(t>=3.80&&t<3.94)f=1;
  if(t>=3.94&&t<4.10)f=2;
  if(t>=4.10&&t<4.29)f=3;
  if(t>=4.29&&t<4.49)f=4;
  if(t>=4.49&&t<5.00)f=5;
  if(t>=5.00&&t<5.12)f=6;
  if(t>=5.12&&t<5.24)f=7;
  if(t>=5.24&&t<5.75)f=8;
  if(t>=5.75&&t<5.94)f=9;
  if(t>=5.94&&t<6.12)f=10;
  if(t>=6.12&&t<6.44)f=11;
  // Guard has weight; the parry is a short angular return. The leg hit bends
  // the knee in authored poses, rather than shaking the whole image red.
  x-=21*pulse(t,4.04,4.14,4.28,4.48);
  x+=11*pulse(t,4.87,5.07,5.24,5.45);
  x-=15*pulse(t,5.75,5.91,6.12,6.46);
  y+=3*pulse(t,4.04,4.14,4.28,4.48)+4*pulse(t,5.75,5.90,6.15,6.46);
  if(t<3.75||t>=6.46)y+=Math.sin(t*2.8)*1.1;
  return{f,x,y,rot};
 }
 function toWorld(pose,pt){return[pose.x+(pt[0]-181)*SCALE,pose.y+(pt[1]-FEET[pose.f])*SCALE];}
 function contact(kind){const socket=SOCKETS[kind],time={headGuard:4.04,chestParry:4.87,legHit:5.75}[kind];return toWorld(heroPose(time),socket.point);}
 const CONTACTS=[contact('headGuard'),contact('chestParry'),contact('legHit')];
 function enemyPose(t){let f=0,x=1110,y=536,rot=0;
  if(t>=.48&&t<.86)f=3;if(t>=.86&&t<1.22)f=6;
  if(t>=3.66&&t<3.86)f=1;if(t>=3.86&&t<4.23)f=2;
  if(t>=4.23&&t<4.52)f=3;if(t>=4.52&&t<4.74)f=4;
  if(t>=4.74&&t<5.18)f=3;
  if(t>=5.18&&t<5.34){f=5;x+=13*pulse(t,5.18,5.24,5.29,5.34);}
  if(t>=5.34&&t<5.39)f=6;if(t>=5.39&&t<5.57)f=7;
  if(t>=5.57&&t<6.1)f=6;if(t>=6.1)f=8;
  return{f,x,y,rot};}
 function enemyPoint(t,point){const p=enemyPose(t);return[p.x+(point[0]-ECW/2)*ES,p.y+(point[1]-EFEET[p.f])*ES];}
 function drawEnemy(t){const p=enemyPose(t);shadow(p.x+8,536,84,.55);c.save();c.imageSmoothingEnabled=false;c.drawImage(archer,p.f%3*ECW,Math.floor(p.f/3)*ECH,ECW,ECH,p.x-ECW/2*ES,p.y-EFEET[p.f]*ES,ECW*ES,ECH*ES);c.restore();}
 function drawHero(t){const p=heroPose(t);shadow(p.x+4,BASEY+2,200,.7);c.save();c.imageSmoothingEnabled=false;c.drawImage(spriteCache[p.f],p.x-181*SCALE,p.y-FEET[p.f]*SCALE,362*SCALE,362*SCALE);c.restore();}
 function shaft(t,start,end,a,b,col,reflected=false,profile=null){
  if(t<start||t>=end)return;const q=progress(t,start,end),u=q*.65+q*q*.35;
  const pt=profile?flightPoint(q,a,b,profile):[lerp(a[0],b[0],u),lerp(a[1],b[1],u)],prev=profile?flightPoint(Math.max(0,q-.015),a,b,profile):a;
  const[x,y]=pt,ang=Math.atan2(y-prev[1],x-prev[0]);
  if(profile){const tail=Array.from({length:10},(_,i)=>flightPoint(Math.max(0,q-.28+i*.028),a,b,profile));c.save();c.globalAlpha=.28;glow(tail,col,2,7);c.restore();}
  c.save();c.translate(x,y);c.rotate(ang);c.shadowColor=col;c.shadowBlur=reflected?16:3;
  const g=c.createLinearGradient(-130,0,0,0);g.addColorStop(0,'#ffffff00');g.addColorStop(1,col);line(-130,0,0,0,g,reflected?3:1.5);
  line(-53,0,0,0,'#c0a47b',2.2);line(-50,-1,-7,-1,'#fff2cc',.9);poly([[0,0],[-10,-4],[-7,0],[-10,4]]);c.fillStyle=col;c.fill();
  for(const yy of[-1,1]){line(-44,0,-54,yy*4,'#b9c2be',1.7);line(-40,0,-50,yy*4,'#b9c2be',1.5);}c.restore();
 }
 function debris(point,start,t,color,count,force=270,spread=6.28,axis=0){
  const d=t-start;if(d<0||d>.65)return;c.save();c.lineCap='round';
  for(let i=0;i<count;i++){const a=axis+(hash(i+71)-.5)*spread,v=40+hash(i+7)*force,life=.15+hash(i+56)*.43,k=clamp(1-d/life);if(!k)continue;
   const x=point[0]+Math.cos(a)*v*d,y=point[1]+Math.sin(a)*v*d+180*d*d;
   c.globalAlpha=k;c.strokeStyle=i%3?color:IVORY;c.lineWidth=i%7?1.7:3;c.shadowColor=color;c.shadowBlur=i%4?0:6;line(x,y,x-Math.cos(a)*(4+14*k),y-Math.sin(a)*(4+14*k),c.strokeStyle,c.lineWidth);
  }c.restore();
 }
 function localFlash(point,t,start,life,col,large=false){const d=t-start;if(d<0||d>life)return;const q=d/life,k=(1-q)**2;c.save();c.globalAlpha=k;const l=large?90:33;
  glow([[point[0]-l,point[1]+l*.32],[point[0]+l,point[1]-l*.32]],col,large?4:2,large?25:9);
  glow([[point[0]-l*.18,point[1]-l*.47],[point[0]+l*.18,point[1]+l*.47]],IVORY,large?3:1.4,14);
  c.fillStyle=IVORY;poly([[point[0]-8,point[1]],[point[0],point[1]-16],[point[0]+8,point[1]],[point[0],point[1]+16]]);c.fill();c.restore();}
 function groundDust(start,t,x,y,large=false){const d=t-start;if(d<0||d>.48)return;c.save();for(let i=0;i<20;i++){const k=clamp(1-d/(.14+hash(i+8)*.34));c.globalAlpha=.35*k;c.fillStyle=i%4?'#b8c3bd':'#f5dfb6';c.fillRect(x+(hash(i+20)-.5)*70-d*(60+hash(i)*60),y-hash(i+18)*26*d,large?3:2,1.5);}c.restore();}
 function combat(t){
  const e=DEMO.events;
  for(let i=0;i<e.length;i++)shaft(t,e[i].launch,e[i].contact,enemyPoint(e[i].launch-.001,[[78,99],[58,128],[92,208]][i]),CONTACTS[i],GOLD,false,e[i].flight);
  // Heavy head guard, arrow deflects down and away; no reflected enemy damage.
  localFlash(CONTACTS[0],t,4.04,.15,STEEL);
  debris(CONTACTS[0],4.04,t,STEEL,22,175,3.0,-.2);
  shaft(t,4.09,4.42,CONTACTS[0],[CONTACTS[0][0]+70,520],STEEL);
  groundDust(4.08,t,230,689,true);
  // Short, precise chest parry, then reflected arrow physically reaches archer.
  localFlash(CONTACTS[1],t,4.87,.23,TEAL,true);debris(CONTACTS[1],4.87,t,TEAL,38,340,6.28,0);
  const r=progress(t,4.79,5.10);
  if(t>=4.79&&t<5.10){c.save();c.globalAlpha=Math.sin(r*Math.PI)*.78;c.strokeStyle=TEAL;c.lineWidth=4;c.shadowColor=TEAL;c.shadowBlur=16;c.beginPath();c.moveTo(CONTACTS[1][0]-85,CONTACTS[1][1]+49);c.quadraticCurveTo(CONTACTS[1][0]-2,CONTACTS[1][1]-48,CONTACTS[1][0]+91,CONTACTS[1][1]-8);c.stroke();c.restore();}
  const enemyHit=enemyPoint(5.18,[232,168]);shaft(t,4.99,5.18,CONTACTS[1],enemyHit,TEAL,true);
  debris(enemyHit,5.18,t,TEAL,23,185);localFlash(enemyHit,t,5.18,.13,IVORY);
  if(t>=5.18&&t<5.75){c.save();c.globalAlpha=1-progress(t,5.18,5.75);text('슬러거  +6',enemyHit[0]+40,enemyHit[1]-80,20,GOLD);text('−18',enemyHit[0]+38,enemyHit[1]-48,27,IVORY);c.restore();}
  // Uncovered lower leg: cloth/armor flecks at the leg, only player HP changes.
  debris(CONTACTS[2],5.75,t,RED,15,150,3.8,-2.3);localFlash(CONTACTS[2],t,5.75,.1,'#ed997d');groundDust(5.87,t,250,689);
 }
 function environment(t){
  c.drawImage(bg,0,0,W,H);grad(0,80,W,H-80,[[0,'#020a1100'],[.7,'#020a1110'],[1,'#01060b80']]);
  // Sparse rain and embers, leaving the character and contacts readable.
  c.save();for(let i=0;i<26;i++){const x=hash(i+95)*W,y=(hash(i+99)*H+t*(60+hash(i)*50))%H;c.globalAlpha=.09;line(x,y,x-3,y+12,'#b1d0d1',.7);}for(let i=0;i<18;i++){const x=650+hash(i+28)*780+Math.sin(t+i)*3,y=435-hash(i+38)*70-(t*(3+hash(i)*6))%70;c.globalAlpha=.2+hash(i)*.2;c.fillStyle=GOLD;c.fillRect(x,y,1,1);}c.restore();
  // Fire breathing in place, without moving the painted background.
  for(const[x,y]of[[785,402],[1130,408]]){c.save();c.globalCompositeOperation='screen';const a=.075+.035*Math.sin(t*8+x),g=c.createRadialGradient(x,y,2,x,y,41);g.addColorStop(0,`rgba(255,167,75,${a})`);g.addColorStop(1,'#0000');c.fillStyle=g;c.fillRect(x-45,y-45,90,90);c.restore();}
 }
 function bar(x,y,w,value,max,col){c.fillStyle='#02080dc9';c.fillRect(x,y,w,6);c.fillStyle=col;c.fillRect(x,y,w*clamp(value/max),6);line(x,y+7,x+w,y+7,'#d6cbb044',.7);}
 function camera(t){let z=1,x=0,y=0;
  z+=.028*pulse(t,4.77,4.87,4.99,5.30);
  if(t>=4.04&&t<4.25){const d=t-4.04;x+=Math.sin(d*100)*3*(1-d/.21);y+=Math.cos(d*92)*1.5*(1-d/.21);}
  if(t>=4.99&&t<5.13){const d=t-4.99;x+=Math.sin(d*130)*2.4*(1-d/.14);}
  return{z,x,y};
 }
 const tactical=createTacticalInterface(c,{text,line,frame,glow,poly,grad,heroPose,toWorld,enemyPoint,spriteCache,makeCanvas});
 function draw(t,opts={}){
  t=clamp(t,0,DURATION-1/60);const bt=battleClock(t);c.clearRect(0,0,W,H);const actionTime=freezeTime(bt),cam=camera(bt);
  c.save();c.translate(W*.43+cam.x,H*.44+cam.y);c.scale(cam.z,cam.z);c.translate(-W*.43,-H*.44);
  environment(actionTime);
  const cue=intentAt(t);const enemyTime=t<6.45?[0,.6,1][cue.index]:actionTime;
  drawEnemy(enemyTime);drawHero(actionTime);
  if(!opts.noUI){tactical.body(t,actionTime);tactical.intent(t,enemyTime);}
  if(t>=6.45)combat(bt);c.restore();
  if(!opts.noUI){tactical.hud(t);tactical.cards(t);}
  if(bt>=4.87&&bt<4.92){c.fillStyle=`rgba(234,254,246,${.10*(1-progress(bt,4.87,4.92))})`;c.fillRect(0,0,W,H);}
  const vignette=c.createRadialGradient(W/2,H/2,H*.28,W/2,H/2,W*.66);vignette.addColorStop(0,'#0000');vignette.addColorStop(1,'#00000036');c.fillStyle=vignette;c.fillRect(0,0,W,H);
 }
 return{draw,contacts:CONTACTS,heroPose,toWorld,enemyPoint,hitTest:tactical.hitTest};
}
