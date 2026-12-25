// The third answer. Work on a 256 × 180 crop. The first loaf falls
// in opening-story.js. Here the sentry takes the weight before she lets go.
import atlas from '../../../assets/melee/prologue/first-touch.json';
import bakery from '../../../assets/melee/prologue/bread-at-gate.json';
import answer from '../../../assets/melee/prologue/bell-answer.json';
import walk from '../../../assets/melee/prologue/yeon-exit.json';
import { WALK_FRAMES } from '../stage/prologue/yeon-motion.js';

const smooth = n => (1-Math.cos(Math.PI*Math.max(0,Math.min(1,n))))/2;
const round = Math.round;
const mix = (a,b,t) => round(a+(b-a)*t);

// Two knocks, a rest, and one. The same marks as the shared knock cue.
export const KNOCKS = [0, 220, 850];

export const touchTimings = {
  // The knock itself is cued by the page turn. A still picture shows the last touch.
  reply: { end:3000, contact:850, poster:850, sounds:[] },
  together: { end:3100, contact:1710, sounds:[[490,'cloth'],[1020,'wood'],[1710,'cloth'],[2300,'breath']] },
  hand: { end:2440, contact:1080, sounds:[[1080,'breath']] },
  landing: { end:2860, contact:1440, sounds:[[840,'wood'],[1440,'cloth']] },
  bread: { end:2760, contact:1230, sounds:[[1230,'cloth'],[1910,'breath']] },
};

// Shift the reaching hand, never the hull or the instant of contact.
function reachTime(ms, contact, gesture) {
  if (!gesture || ms >= contact) return ms;
  const p = ms / contact;
  if (gesture === 'rift' || gesture === 'hurt') {
    const u = p < .4 ? p * 1.45 : p < .64 ? .58 - (p - .4) : .34 + (p - .64) * (.66 / .36);
    return u * contact;
  }
  if (gesture === 'wait') return contact * Math.max(0, (p - .32) / .68);
  if (gesture === 'change') return contact * p ** 1.4;
  if (['lead','insist','together'].includes(gesture)) return contact * (1 - (1 - p) ** 1.8);
  return ms;
}

// Where the two of them stand in the 256 × 180 frame at the instant their hands meet.
export const quay = { liv:[-2,44], guest:[127,47] };
const LOW_WATER = 16;
export const oath = { hero:[66,76], yeon:[112,77] };
// The fighter waits for Yeon on her own feet, drawn at Yeon's scale. The swordswoman has put her sword away.
const welcome = { cell:[0,160,160,160], x:60, pivot:[80,144] };

// How far the pommel has drawn back along its own line, and which swing the bell is in.
export function knockAt(ms) {
  const [, second, third] = KNOCKS;
  let back = 0;
  if (ms < second) back = 7*Math.sin(Math.PI*ms/second);
  else if (ms < third) back = 13*Math.sin(Math.PI*(ms-second)/(third-second));
  else back = 18*smooth((ms-third-60)/520);
  const last = KNOCKS.filter(at => at <= ms).at(-1);
  const since = ms - last;
  // The early taps only stir it. The third sets it swinging away and back.
  const swing = last === third ? [1,1,2,2,3,3,4,4] : [3,4];
  const step = since < 40 ? -1 : Math.floor((since-40)/110);
  return { back:round(back), bell:step < 0 ? 0 : swing[step] ?? 0, since, last };
}

export function touchAt(shot,ms,gesture) {
  if (shot==='reply') return { held:ms >= KNOCKS[2], ...knockAt(ms) };
  const {contact} = touchTimings[shot];
  const held=ms>=contact;
  if (shot==='together') {
    const step=Math.max(0,ms-300);
    const walkFrame=step === 0 ? 'upright' : WALK_FRAMES[Math.floor(step/176)%4];
    return {
      held, actor:held ? (ms < 1970 ? 'stop':'empty-hand') : walkFrame,
      foot:mix(237,132,Math.min(1,step/(contact-300))),
    };
  }
  if (shot==='landing') {
    const sail=smooth(ms/contact);
    const x=mix(-48,0,sail);
    const y=round((1-sail)*Math.sin(ms/139)*3);
    const reach=held?4:Math.min(3,Math.floor(4*smooth((reachTime(ms,contact,gesture)-370)/(contact-370))));
    return { held, x, y, pose:held ? 2 : reach > 1 ? 1 : 0, received:held ? 4 : Math.min(3,reach+1) };
  }
  if (shot==='bread') {
    const reach=smooth(ms/contact);
    const give=smooth((ms-contact)/880);
    const lift=round(3*(1-reach)+5*Math.sin(Math.PI*give));
    const hand=mix(187,93,reach)+round(give*23);
    return {
      held, baker:[mix(-97,-46,reach)-round(give*49),49+round(give*24)],
      sentry:[hand,54+lift], bread:[mix(21,79,reach)+round(give*68),62+lift],
      pose:round(reach*2), grip:round(reach*3-give*3),
    };
  }
  // On one knee she is as tall as the child. The hand comes up slowly and trembles once it is taken.
  const reach=smooth(reachTime(ms,contact,gesture)/contact);
  const other=gesture === 'together' ? reach : smooth(ms/contact);
  const tremor=ms>1080&&ms<1900 ? round(Math.sin(ms/32)*.6) : 0;
  return {
    held, hero:[oath.hero[0],oath.hero[1]+tremor], yeon:[oath.yeon[0]+round(26*(1-other)),oath.yeon[1]+tremor],
    pose:held ? 3 : Math.min(2,Math.floor(reach*3)), stance:held ? 2 : other<.35 ? 0 : other<.7 ? 1 : 2,
  };
}

function glint(g,x,y,w,color) {
  g.fillStyle=color;
  g.fillRect(round(x),round(y),w,1);
}

function river(g,stamp,state,t) {
  const {x,y,pose,received}=state;
  // Leave the sky above them and the left edge free: Naru's first words sit there.
  g.save(); g.translate(12,LOW_WATER);
  g.fillStyle='#111533'; g.fillRect(-12,126,256,54);
  for (let i=0;i<98;i++) {
    const tx=(i*31)%252;
    glint(g,tx+Math.cos(t/400+i)*4,126+(i*19)%54,2+i%14,i%5?'#1c2246':'#2f375d');
  }
  for(let i=0;i<27;i++) {
    const spread=3+i*.72;
    glint(g,26+Math.sin(i*7+t/510)*spread,126+i*2,4+(i*19)%11,i%3?'#8489b1':'#efe7c6');
  }
  // The long oar rests in the hull. The silhouette of the wrist has to
  // read against water, clear of the bow and the post.
  stamp('pier',156,32);
  stamp('guest'+received,...quay.guest);
  stamp('liv'+pose,quay.liv[0]+x,quay.liv[1]+y);
  stamp('keel',-32+x,105+y);
  stamp('oar',-17+x,100+y+round(1.5*Math.cos(t/400)));
  for(let i=0;i<38;i++){
    const s=48*(i%3)+i%14;
    const tx=(s+(i*19)%42+t*(i%2?.008:-.014))%143+6;
    glint(g,tx+x*.4,153+y+(i*13)%11,3+i%9,i%3?'#394872':'#7182a2');
  }
  for(let i=0;i<8;i++){
    const age=(i*.133+t/1210)%1;
    glint(g,213+Math.sin(i+4*age)*7,72-age*17,1,age<.45?'#ffeeb0':'#e2844c');
  }
  g.restore();
}

// Broken pixel rings, wide and pale, when the first bell answers.
function echo(g,x,y,age,color) {
  const span=1250;
  if (age<0 || age>span) return;
  const u=age/span, r=58+104*Math.sin(u*Math.PI/2), n=Math.ceil(r*2.6);
  for (let i=0;i<n;i++) {
    if (i%5===4 || (i*7)%13 < u*14) continue;
    const a=i/n*Math.PI*2;
    g.fillStyle=color;
    g.fillRect(round(x+Math.cos(a)*r),round(y+Math.sin(a)*r*.86),2,2);
  }
}

// Short dashes thrown off the bronze where the pommel lands.
function tap(g,x,y,age,strong) {
  if (age<0 || age>200) return;
  const near=3+age*.075, far=near+(strong?9:6)*(1-age/230);
  for (let i=0;i<(strong?9:6);i++) {
    const a=Math.PI*(.62+i/(strong?8:5)*.92);
    for (let d=near;d<far;d++) glint(g,x+Math.cos(a)*d,y+Math.sin(a)*d,d-near<2?2:1,d-near<3?'#fff6d2':age<90?'#ffd27a':'#d08a3c');
  }
}

function belfry(g,stamp,state,fighter,t) {
  const left=96, [fx,fy]=answer.flank, [tx,ty]=answer.tip;
  const x=left+fx, y=fy;
  for (const [delay,color] of [[120,'#e8d9b8'],[430,'#a9bdf0'],[800,'#6f83c8']]) echo(g,left+82,104,t-KNOCKS[2]-delay,color);
  stamp('bell'+state.bell,left,0);
  stamp(fighter,x-tx+3-state.back,y-ty-round(state.back*.72));
  for (const at of KNOCKS) tap(g,x+1,y,t-at,at===KNOCKS[2]);
}

function warm(g,t,hand) {
  for(let i=0;i<19;i++){
    const age=((t+127*i)%2190)/2190;
    glint(g,(193*i)%253+Math.sin(i+age*5)*7,176-age*162,1+i%2,age<.36?'#ffdd8b':'#c86a32');
  }
  if(!hand) return;
  // Steam curls over the broken crust, always pinned to the loaf.
  for (let j=0;j<3;j++) for(let i=0;i<9;i++){
    const age=((t+38*i+400*j)%1300)/1300;
    if (age>.81 || age<.06) continue;
    glint(g,hand[0]+17+j*9+Math.sin(j+age*7)*4,hand[1]+6-age*34,2,age<.32?'#fff4ce':'#f5d7a2');
  }
}

function crossing(g,image,companion,state,fighter,t) {
  // The old boundary goes behind the feet. Chalk dust only scatters once
  // Yeon crosses, then the forearm comes up in the same empty-hand pose
  // as at the side gate.
  for(let i=0;i<48;i++) {
    const x=174+Math.floor(i*.42);
    glint(g,x,132+i,4+Math.floor(i/12),'#f2d5a9');
    if(i%3)glint(g,x-1,132+i,2,'#fff1c8');
    if(i%5===2)glint(g,x+10,131+i,2,'#c79e79');
  }
  const { actor, foot }=state;
  const [u,v,w,h]=walk.frames[actor].frame;
  const [px,py]=walk.pivot;
  for(let j=0;j<5;j++)glint(g,foot-17-j,153+j,32+j*2,'#251b20');
  g.save();
  g.translate(foot,155);
  g.scale(-1,1);
  g.drawImage(image,u,v,w,h,-px,-py,w,h);
  g.restore();
  const kick=Math.max(0,Math.min(1,(t-870)/550));
  if(kick>0 && kick<1)for(let j=0;j<13;j++){
    glint(g,181+(j-7)*kick*3,154-Math.sin(kick*Math.PI)*(j%4+1)*2,j%2+1,'#ffe2a0');
  }
  if(companion){
    for(let j=0;j<5;j++)glint(g,welcome.x-38-j,153+j,70+j*2,'#251b20');
    g.drawImage(companion,...(fighter==='liv'?welcome.cell:atlas.sheathed),welcome.x-welcome.pivot[0],155-welcome.pivot[1],160,160);
  }
}

export function paintTouch(g,image,plate,shot,t,detail,fighter,gesture) {
  const boat=shot==='landing', bread=shot==='bread', bell=shot==='reply';
  const state=touchAt(shot,t,gesture);
  const stamp=(name,x,y)=>{
    const [u,v,w,h]=(bell?answer:bread?bakery:atlas)[name];
    g.drawImage(image,u,v,w,h,x,y,w,h);
  };
  g.imageSmoothingEnabled=false;
  g.fillStyle=boat||bell?'#141831':'#362433';
  g.fillRect(0,0,256,180);
  if(plate) {
    if(bell) g.drawImage(plate,40,20,256,180,0,0,256,180);
    else if(boat) g.drawImage(plate,12,0,343,200,0,0,256,126+LOW_WATER);
    else if(shot==='together') g.drawImage(plate,224,77,256,180,0,0,256,180);
    else g.drawImage(plate,bread?101:45,22,256,180,0,0,256,180);
  }
  if(bell) belfry(g,stamp,state,fighter,t);
  else if(boat) river(g,stamp,state,t);
  else if(shot==='together') crossing(g,image,detail,state,fighter,t);
  else if(bread) {
    stamp('baker'+state.pose,...state.baker);
    stamp('sentry'+state.grip,...state.sentry);
    stamp('loaf',...state.bread);
    warm(g,t,state.bread);
  } else {
    for(let j=0;j<4;j++)glint(g,state.hero[0]+14+j*2,oath.hero[1]+91+j,78-j*4,'#1c1420b0');
    for(let j=0;j<4;j++)glint(g,state.yeon[0]+44+j*2,oath.hero[1]+91+j,40-j*4,'#1c1420b0');
    // Her glove rests on the open palm.
    stamp('yeon'+state.stance,...state.yeon);
    stamp('hero'+state.pose,...state.hero);
    warm(g,t);
  }
  return state.held?'held':'reach';
}
