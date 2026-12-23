// The third answer. Work on a 256 × 180 crop. The first loaf falls
// in opening-story.js. Here the sentry takes the weight before she lets go.
import atlas from '../../../assets/melee/prologue/first-touch.json';
import bakery from '../../../assets/melee/prologue/bread-at-gate.json';
import walk from '../../../assets/melee/prologue/yeon-exit.json';
import { WALK_FRAMES } from '../stage/prologue/yeon-motion.js';

const smooth = n => (1-Math.cos(Math.PI*Math.max(0,Math.min(1,n))))/2;
const round = Math.round;
const mix = (a,b,t) => round(a+(b-a)*t);

export const touchTimings = {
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

export function touchAt(shot,ms,gesture) {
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
    const pose=held?4:Math.min(3,Math.floor(4*smooth((reachTime(ms,contact,gesture)-370)/(contact-370))));
    return { held, x, y, pose, received:held ? 4 : Math.min(3,pose+1) };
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
  const reach=smooth(reachTime(ms,contact,gesture)/contact);
  const other=gesture === 'together' ? reach : smooth(ms/contact);
  const close=smooth((ms-contact)/670);
  const tremor=ms>1080&&ms<1900 ? round(Math.sin(ms/32)) : 0;
  return {
    held, glove:[mix(-48,-18,reach)+round(close*18),mix(58,44,reach)+tremor],
    linen:[mix(158,108,other)-round(close*25),mix(8,18,other)+tremor],
    pose:round(close*3),
  };
}

function glint(g,x,y,w,color) {
  g.fillStyle=color;
  g.fillRect(round(x),round(y),w,1);
}

function river(g,stamp,state,t) {
  const {x,y,pose,received}=state;
  g.fillStyle='#111533'; g.fillRect(0,126,256,54);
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
  stamp('liv'+pose,40+x,44+y);
  stamp('keel',-32+x,105+y);
  stamp('oar',-17+x,100+y+round(1.5*Math.cos(t/400)));
  for(let i=0;i<38;i++){
    const s=48*(i%3)+i%14;
    const tx=(s+(i*19)%42+t*(i%2?.008:-.014))%143+6;
    glint(g,tx+x*.4,153+y+(i*13)%11,3+i%9,i%3?'#394872':'#7182a2');
  }
  stamp('pier',156,32);
  stamp('guest'+received,128,44);
  for(let i=0;i<8;i++){
    const age=(i*.133+t/1210)%1;
    glint(g,213+Math.sin(i+4*age)*7,72-age*17,1,age<.45?'#ffeeb0':'#e2844c');
  }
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

function crossing(g,image,shoulder,state,fighter,t) {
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
  if(shoulder){
    const cell=atlas[fighter==='liv'?'braid':'listener'];
    g.drawImage(shoulder,...cell,0,0,cell[2],cell[3]);
  }
}

export function paintTouch(g,image,plate,shot,t,detail,fighter,gesture) {
  const boat=shot==='landing', bread=shot==='bread';
  const state=touchAt(shot,t,gesture);
  const stamp=(name,x,y)=>{
    const [u,v,w,h]=(bread?bakery:atlas)[name];
    g.drawImage(image,u,v,w,h,x,y,w,h);
  };
  g.imageSmoothingEnabled=false;
  g.fillStyle=boat?'#141831':'#362433';
  g.fillRect(0,0,256,180);
  if(plate) {
    if(boat) g.drawImage(plate,12,0,384,200,0,0,256,134);
    else if(shot==='together') g.drawImage(plate,224,77,256,180,0,0,256,180);
    else g.drawImage(plate,bread?101:45,22,256,180,0,0,256,180);
  }
  if(boat) river(g,stamp,state,t);
  else if(shot==='together') crossing(g,image,detail,state,fighter,t);
  else if(bread) {
    stamp('baker'+state.pose,...state.baker);
    stamp('sentry'+state.grip,...state.sentry);
    stamp('loaf',...state.bread);
    warm(g,t,state.bread);
  } else {
    stamp('linen'+state.pose,...state.linen);
    stamp('palm'+state.pose,...state.glove);
    stamp('thumb'+state.pose,...state.linen);
    warm(g,t);
  }
  return state.held?'held':'reach';
}
