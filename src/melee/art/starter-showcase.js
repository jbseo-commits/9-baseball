import { techniqueDrawings, skillPicture } from './repertoire.js';
import { DOCTRINE_MOTION } from '../stage/technique-motion.js';

// One short exchange, then a hold on the illustrated technique. Timings for
// the preliminary arrows and camera belong to this menu, not to the battle.
const blocking = {
  scarfBreak: { fighter: 'hero', contacts: [[2, .30]], step: 23, palette: ['#65192e','#c23a34','#ff7546','#ffce83','#fff9e3'] },
  ironPoint: { fighter: 'hero', contacts: [[4, .28]], step: 18, palette: ['#183357','#437aad','#8fb4d8','#c1e8ff','#ffffee'] },
  hookReap: { fighter: 'liv', contacts: [[1, .24],[4, .54]], step: 10, palette: ['#21372c','#437431','#86ae43','#e2f684','#fffadd'] },
  hookBind: { fighter: 'liv', contacts: [[4, .32]], step: 0, palette: ['#472326','#92532c','#d88540','#ffcc78','#fff6d2'] },
};

const clamp = n => Math.max(0, Math.min(1,n));
const pointAt = (image, dx, [x,y]) => [dx+x, 132+y-image.sole[1]];

export function starterReel(fighter, kind) {
  const scene = blocking[kind];
  if (scene?.fighter !== fighter) return null;
  const cast = techniqueDrawings(fighter,kind);
  const poster = skillPicture(fighter,kind);
  const motion = DOCTRINE_MOTION[kind];
  const base = 39-scene.step;
  const guards = scene.contacts.map(([zone,t]) => {
    const pose = cast.guards[zone];
    return { pose, t, zone, hit: pointAt(pose,base,pose.contact) };
  });
  const begin = guards.at(-1).t+.19;
  const strike = begin+motion.strike;
  const end = cast.frames.find(f => f.x===poster.x && f.y===poster.y);
  const last = motion.frames.findIndex(([i]) => cast.frames[i] === end);
  const frames = motion.frames.slice(0,last+1).map(([i,t]) => ({
    t:begin+t, pose:cast.frames[i],
  }));
  const impact = frames.find(frame => frame.t === strike).pose;
  const tip = pointAt(impact,39,impact.edge);
  return { ...scene, fighter,kind, url:cast.url, rest:cast.rest, guards, base, frames, begin, strike, tip, duration:strike+.6, end };
}

export function sampleReel(reel,t) {
  const { rest, base, guards, begin, step, strike, frames } = reel;
  let pose = rest;
  for (const guard of guards) {
    if (t >= guard.t-.092) pose = guard.pose;
  }
  if (t>=begin) {
    for (const frame of frames) if (t>=frame.t) pose = frame.pose;
  }
  const move = clamp((t-strike+.11)/.11);
  const x = base+Math.round(step*move*move);
  const y = 132-pose.sole[1];
  return { pose,x,y,edge:[x+pose.edge[0],y+pose.edge[1]],transit:guards.map(({hit,t:at})=>{
    const age=t-at, [hx,hy]=hit;
    const x = hx+Math.round(Math.abs(age)*(age<0?506:320));
    const y = hy+Math.round(age*(age<0?58:-281));
    return { x,y,age,hit };
  }) };
}

// Hand-built terraced edges on the same grid as the actors. Halos are
// nested pixel plates, and particles have integer destinations.
export function paintReel(g, sheet, reel, t, poster=false) {
  const { kind, strike, tip, palette: pal } = reel;
  const { pose,x,y,edge,transit } = sampleReel(reel,t);
  g.clearRect(0,0,248,144);
  g.imageSmoothingEnabled = false;
  const box = (x,y,w,h,c) => {
    g.fillStyle=c;
    g.fillRect(Math.round(x),Math.round(y),Math.round(w),Math.round(h));
  };
  const trail=(a,b,color,width=1) => {
    const dx=b[0]-a[0], dy=b[1]-a[1];
    const steps=Math.ceil(Math.max(Math.abs(dx),Math.abs(dy),1));
    const reach=(width-1)*.5;
    for(let i=0;i<=steps;i++){
      box(a[0]+dx*i/steps-reach,a[1]+dy*i/steps-reach,width,width,color);
    }
  };
  const pool=(x,y,r,shade,flat=1)=>{
    for (let j=-r;j<=r;j++){
      const a=Math.floor(Math.sqrt(r*r-j*j)*flat);
      box(x-a,y+j,2*a+1,1,shade);
    }
  };
  const ring=(x,y,r,level,low=0,high=1,slant=1)=>{
    for(let i=Math.round(96*low);i<=96*high;i++){
      const a=i*Math.PI/48;
      const d=r+Math.sin(a*4)*1.2;
      box(x+Math.cos(a)*d*slant,y+Math.sin(a)*d,2,2,pal[level]);
    }
  };
  const flash=([x,y],time,radius)=>{
    if(time<0 || time>.28)return;
    const k=time/.28;
    const r=Math.round(radius*(1-k));
    pool(x,y,r,pal[1]+'55');pool(x,y,Math.floor(.53*r),pal[2]+'6d');
    for(let i=0;i<11;i++){
      const a=(i*2.4)+.21;
      const distance=radius*(.38+(i*29%7)/20+k);
      const dx=Math.cos(a)*distance,dy=Math.sin(a)*distance;
      const p=[x+dx,y+dy];
      trail([x+dx*k,y+dy*k],p,pal[k>.6?1:2],k>.46?1:2);
      if(i%3!==0)trail([x+dx*(.1+k*.9),y+dy*(.1+k*.9)],p,pal[k>.5?2:4]);
    }
    if(k<.58){
      box(x-r,y-1,r*2,3,pal[3]);box(x-1,y-r,3,r*2,pal[3]);
      pool(x,y,Math.ceil(r*.22),pal[4]);
    }
  };
  const age=t-strike;
  const u = poster ? .055 : age;
  const fx=clamp(u/.42);
  const floor=x+82;
  pool(floor,133,5,'#0c0916a1',10);
  if(u>=0 && u<.32){
    const k=(1-u/.32);
    for(let i=0;i<3;i++)pool(floor+24,132,5-i,pal[1]+'31',(4+i)*k);
    for(let j=0;j<16;j++){
      const ax=floor+21+Math.sin(j*17)*(39+fx*45);
      const ay=132-((j*13)%9)*Math.sin(fx*Math.PI)*1.6;
      box(ax,ay,k*4+1,1+j%2,pal[j%3]);
    }
  }
  if(u>=0 && u<.42)pool(tip[0],tip[1],Math.round(38*(1-fx)),pal[1]+'45');
  g.drawImage(sheet,pose.x,pose.y,160,160,x,y,160,160);
  if(!poster)for (const {x:ax,y:ay,hit,age:a} of transit){
    if(a<-.23||a>.21)continue;
    if(a<0){
      trail([ax,ay],[ax+39,ay-5],'#211520',5);
      trail([ax,ay],[ax+39,ay-5],'#e2aa66',2);
      trail([ax,ay],[ax+9,ay-3],'#fff6d5',2);
      trail([ax,ay],[ax+10,ay+1],'#fff6d5',2);
    } else {
      trail([ax,ay],[ax+19,ay-16],pal[3],3);
      trail([ax,ay],[ax+9,ay-10],pal[4]);
      flash(hit,a,15);
    }
  }
  if(u<0||u>.42)return;
  // Every shape begins at the real contact. For the red finish the
  // trailing edge travels up with the blade on the fourth drawing.
  const [ex,ey] = (kind === 'scarfBreak' && u > .1) || poster ? edge : tip;
  const strength=1-fx;
  const band=(a,b,c,w)=>{
    const samples = Array.from({ length: 96 }, (_,j) => {
      const k = j/95;
      const point = axis => (1-k)**2*a[axis]+2*k*(1-k)*b[axis]+k*k*c[axis];
      return { x:point(0), y:point(1), r:Math.round(Math.sin(Math.PI*k)*strength*w) };
    });
    for (let layer=1;layer<=4;layer++) {
      for (const {x,y,r} of samples) {
        if (r<layer) continue;
        if (layer===4) box(x,y,2,2,pal[4]);
        else pool(x,y,r+1-layer,pal[layer]);
      }
    }
  };
  switch(kind){
    case 'scarfBreak':
      band([ex-87,125],[ex+13,126],[ex,ey],6);
      band([ex-68,131],[ex+20,126],[ex+1,ey+3],3);
      break;
    case 'ironPoint':
      band([ex-72,ey],[ex-5,ey],[ex+51*fx+22,ey],5);
      ring(ex+fx*22,ey,13+fx*35,2,.08,.86,.36);
      trail([ex-26,ey],[ex+26+25*fx,ey],pal[3]);
      break;
    case 'hookReap':
      band([ex-108,117],[ex+4,143],[ex,ey],6);
      band([ex-120,111],[ex+6,155],[ex+6,ey-5],3);
      for(let j=0;j<5;j++){
        const x=ex-61+j*15,y=118-j*j*1.6;
        trail([x,y],[x+6,y-strength*(17+j)],[pal[1],pal[2],pal[3]][j%3],2);
      }
      break;
    case 'hookBind':
      ring(ex,ey,15+fx*21,2,-.3,.56);
      ring(ex,ey,11+fx*21,3,.35,.93);
      trail([ex-67,ey+1],[ex,ey],pal[2],2);
      for(let i=0;i<5;i++){
        const cx=ex-i*12;
        trail([cx-5,ey+6],[cx+1,ey-5],pal[i%2?2:3],3);
      }
      break;
  }
  flash([ex,ey],u,21);
}
