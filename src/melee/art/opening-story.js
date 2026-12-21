// All coordinates here are in the small insert's pixel grid. The stage
// changes its crop at rotation, never its clock or the frame of contact.
import stills from '../../../assets/melee/prologue/bread-at-gate.png';
import atlas from '../../../assets/melee/prologue/bread-at-gate.json';
import { ARCHER_ART, CELL, PIVOT } from './assets.js';

export const openingSheet = stills;
export const sentrySheet = ARCHER_ART.url;
const ink = '#1a1218';
const clamp = n => Math.max(0,Math.min(1,n));
const smooth = x => (1-Math.cos(Math.PI*clamp(x)))/2;
const round = Math.round;
// The bell cuts off “한 입이라도…” and the sentry looses on “없어!”.
// Hold the reach and the draw, preserving the fall, flight and recoil speeds.
export const openingVoiceDelay = 230;
const bell = 2350;
const floor = bell+580;
const loose = 1860;
export const openingSounds = {
  bell: [[bell,'firstToll'],[floor,'wood']],
  kiln: [[80,'rope'],[1450,'glass']],
  road: [[140,'draw'],[loose,'loose']],
  gate: [[120,'breath'],[850,'firstToll'],[1480,'cloth']],
};
export const posterTime = { bell: floor+436, kiln: 1280, road: 1050, gate: 1840 };

export function openingGrid(art,w,h) {
  const ratio = w/Math.max(1,h);
  const width = art==='bell' ? Math.min(344,Math.max(211,round(155*ratio)))
    : art==='gate' ? Math.min(670,Math.max(218,round(175*ratio)))
    : Math.min(580,Math.max(232,round(172*ratio)));
  return [width, Math.max(86,Math.min(440,round(width/ratio)))];
}

function paint(g, img, name, x, y, scale=1) {
  if(!img) return;
  const [u,v,w,h] = atlas[name];
  g.drawImage(img,u,v,w,h,round(x),round(y),round(w*scale),round(h*scale));
}
function size(g, x,y,w,h,c){
  g.fillStyle=c;
  g.fillRect(round(x), round(y), round(w), round(h));
}

export function handoffAt(ms,w,h) {
  const mid = Math.floor(w/2);
  const lean = smooth(ms/bell);
  const age = ms-bell;
  const fall = clamp(age/(floor-bell));
  const bounce = clamp((ms-floor)/400);
  const grip = Math.min(h*.56,h-47);
  const holdY = grip + (1-lean)*9;
  // The loaf starts on the palm. By the time the bodies stop, its
  // centre has just passed the fingertips. Its momentum carries it on.
  const x = mid-58-(1-lean)*40+smooth((age+195)/328)*52;
  const end = h-16;
  return {
    phase: ms<bell?'reach':ms<floor?'frozen':'fallen',
    baker: [round(mid-201-(1-lean)*40),round(holdY-42)],
    sentry: [round(mid+16+(1-lean)*54),round(holdY-35)],
    frame:round(lean*3),
    bread:[round(x+fall*9+bounce*12), round(holdY-11+fall*fall*(end-holdY+11)-7*Math.sin(bounce*Math.PI))],
    chime: clamp(age/730),
  };
}

function toll(g, mid, y, height, w, age) {
  if (age < 0 || age > 900) return;
  const t=age/900;
  const radius=12+round(t*(w*.64+24));
  for(const [r,d] of [[radius,0],[radius-6,1]]) {
    for(let x=-r; x<=r; x++){
      const h=round(Math.sqrt(Math.max(0,r*r-x*x))*.62);
      if ((x*31+17023)%19 < t*14+d*3) continue;
      for(const s of [-1,1]) {
        const yy=round(y+h*s);
        if(yy<=-1 || yy>=height) continue;
        size(g,mid+x,yy,1,1,d?'#d7935d88':t<.55?'#fff1b2':'#fdd88977');
      }
    }
  }
}

function handoff(g,img,t,w,h) {
  const state=handoffAt(t,w,h);
  const mid=Math.floor(w/2);
  const scale=Math.min(.94,Math.max(.27,h/320));
  const head=Math.max(-6,round(h*.32-scale*95)-Math.max(0,round((135-h)*.16)));
  const glow=head+scale*88;
  if(head>0) {
    size(g,mid-5,0,10,head+1,ink);
    size(g,mid-3,0,3,head,'#987259');
    for(let i=0;i<head;i+=6)size(g,mid-2,i,3,2,'#422c30');
  }
  paint(g,img,'bronze',mid-52*scale,head,scale);
  toll(g, mid, glow,h,w,t-bell);
  // Leave a strip of stone visible under the loaf even on a short phone.
  for (let x=0; x<w; x+=90) paint(g,img,'step',x,h-9);
  if (t>=floor-145) size(g,state.bread[0]-20,h-6,40,4,'#100e18de');
  paint(g,img,'baker'+state.frame,...state.baker);
  paint(g,img,'sentry'+state.frame,...state.sentry);
  paint(g,img,'loaf',state.bread[0]-26,state.bread[1]-15);
  // The hands stop; wind, crumbs and steam still move.
  for(let i=0;i<14;i++){
    if (t<floor) {
      const a=((t+159*i)%970)/970;
      const x=state.bread[0]+(i*23%32)-17+Math.sin(a*6+i)*2;
      size(g,x,state.bread[1]-13-16*a,1,2,i%3?'#f8cf8e57':'#ffe7cd88');
    } else {
      const a=clamp((t-floor)/(270+30*i));
      const x=mid+(a*(19+i*3))*(i%2?1:-1);
      size(g,x,h-4-Math.sin(Math.PI*a)*(i+1),i%2+1,1,i%3?'#c77635':'#ffdb86');
    }
  }
  return state.phase;
}

function market(g, img, t,w,h) {
  const travel=smooth((t-200)/2760);
  const y=round(h*.30);
  for(const near of [false,true]) {
    const sag=x=> round(y+(near?(x/w-.5):(.5-x/w))*Math.min(63,h*.4)+14*Math.sin(x*Math.PI/w)+(near?5:-14));
    for(let x=0; x<w;x++){
      const v=sag(x);
      size(g,x,v,1,3,ink);size(g,x,v,1,1,x%4===1?'#65442e':'#c4995b');
    }
    const x=round(w*(near ? .14 + .68*travel : .86 - .68*travel));
    const v=sag(x);
    size(g,x-6,v-6,13,13,ink);
    size(g,x-4,v-5,9,10,'#865039');
    size(g,x-4,v-5,9,2,'#fab956');
    size(g,x-2,v-2,5,5,ink);
    size(g,x-1,v-1,3,3,'#d99955');
    size(g,x-1,v+6,3,18,ink);
    size(g,x,v+6,1,17,'#e6af61');
    if(!near){
      const str=['  *..*..*  ','  *cgog*   ','   *gg*    ','   *tt*    ','  *gog.*   ',' *ggogg.*  ','*ggoooo.** ','*tgoooo..* ','*ggogo...* ',' *o.....*  ','  ******   '];
      const shade=[ink,'#46212f','#8c3a36','#bc633d','#f5c263','#ffc985'];
      str.forEach((row,j)=>[...row].forEach((k,i)=>{
        if(k!==' ')size(g,x+(i-5)*2,v+20+j*2,2,2,shade['*.ogtc'.indexOf(k)]);
      }));
      size(g,x-1,v+31,5,5,'#ffc457');
      continue;
    }
    paint(g,img,'loaf',x-27,v+23);
    for(let i=-27;i<=27;i++){
      const len=round(9*Math.sqrt(1-(i/27)**2));
      size(g,x+i,v+44,1,len+2,ink);
      size(g,x+i,v+44,1,len,i%8===0?'#e7a86b':'#874230');
      size(g,x+i,v+44,1,1,i%3===0?'#bb7044':'#ffc56a');
    }
    for(let i=0;i<=25;i++)for(const s of [-1,1]){
      size(g,x+s*i,v+18+i,2,4,ink);
      size(g,x+s*i,v+18+i,1,2,i%3?'#f4c477':'#a05b3b');
    }
  }
  return travel>.5?'exchanged':'sent';
}

function watchpost(g, img, archer,t,w,h) {
  const [px,py]=PIVOT;
  const scale = Math.min(1.24, h/153);
  const sole = Math.round(h*.86);
  const pos = Math.round(w-(w>340?114:94)*scale);
  const [pose, start] = t < 340 ? ['archer-nock', 0] : t < loose ? ['archer-draw-mid', 340]
    : t < loose+500 ? ['archer-loose', loose] : ['archer-idle', loose+500];
  const frame = ARCHER_ART.frameAt(ARCHER_ART.clip(pose), (t-start)/1000);
  const x = round(pos-px*scale), y=round(sole-py*scale);
  paint(g,img,'wall',pos-58*scale,sole-1,scale);
  // A buttress catches the outer stones as the camera widens.
  size(g,pos-57*scale,sole+68*scale,w-pos+60*scale,h,'#191620');
  size(g,pos-49*scale,sole-2,95*scale,4,'#171120d0');
  if(archer) g.drawImage(archer,frame.x,frame.y,CELL,CELL,x,y,round(CELL*scale),round(CELL*scale));
  const slack = 10 - 9*Math.max(0,1-Math.abs(t-loose)/410);
  const ankle = pos+22*scale, bottom = sole-10*scale;
  const post = w-20*scale;
  size(g,post-5,sole-47*scale,10,47*scale,ink);
  size(g,post-3,sole-45*scale,5,45*scale,'#554049');
  size(g,post-4,sole-48*scale,7,2,'#d39760');
  for(let i=0;i<3;i++)size(g,post-7,sole-(21+i*3)*scale,15,2,'#a86d38');
  for(let i=0;i<=post-ankle;i++){
    const f=i/(post-ankle);
    const yy=bottom+(slack*Math.sin(f*Math.PI)-12*f)*scale;
    size(g,ankle+i,yy,1,4,ink);
    size(g,ankle+i,yy+1,1,2,i%5?'#bc7539':'#fed383');
  }
  size(g,ankle-4,bottom-2,11,6,ink);size(g,ankle-4,bottom,11,2,'#efb454');
  if(t>=loose && t<loose+590 && archer) {
    const port=ARCHER_ART.pointsAt('attack',ARCHER_ART.data.events.attack).release;
    const head=x+port.x*scale-(t-loose)*1.33, at=y+port.y*scale;
    size(g,head+1,at-1,74*scale,3,ink);
    size(g,head,at,74*scale,1,'#f9c77e');
    size(g,head+3,at-2,5,5,'#fff0bd');
    size(g,head+63*scale,at-2,11,5,'#c96938');
  }
  return t<loose?'aim':'loose';
}

export function awakenAt(t,ego) {
  if (t<850) return 0;
  if (ego) return [0,0,1,3,5,6,6][Math.min(6,Math.floor((t-850)/136))];
  return [0,1,3,4,5,6,6,5,4,3,1,0][Math.min(11,Math.floor((t-850)/107))];
}

function awaken(g, img, t,w,h,ego) {
  const frame=awakenAt(t,ego);
  const k=Math.min(w/208,h/172);
  const x=w*.444-81*k;
  const y=h-151*k+(1-smooth(t/840))*55+frame*1.2;
  toll(g,round(w/2),round(h*.25),h,w,t-850);
  paint(g,img,'wake'+frame,x,y,k);
  for(let i=0;i<13;i++){
    const life=((t+i*169)%1100)/1100;
    const dripX=54+(i*17)%51;
    size(g,x+(dripX-life*2)*k,y+(82+life*55)*k,1,life>.4?3:1,'#b4d8e0ae');
  }
  return t<850?'quiet':frame>0?'curl':ego?'quiet':'open';
}

export function paintOpening(g, art, img, archer, t, ego) {
  const { width:w, height:h }=g.canvas;
  g.clearRect(0,0,w,h);
  g.imageSmoothingEnabled=false;
  if(art==='bell') return handoff(g,img,t,w,h);
  if(art==='kiln') return market(g,img,t,w,h);
  if(art==='road') return watchpost(g,img,archer,t,w,h);
  if(art==='gate') return awaken(g,img,t,w,h,ego);
}
