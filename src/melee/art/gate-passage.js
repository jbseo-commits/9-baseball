// The two sides of the same gate. One world pixel is always a whole texel,
// also on the insert of the axle. All positions below refer to a 416×192 set.
import objects from '../../../assets/melee/prologue/gate-passage.png';
import frames from '../../../assets/melee/prologue/gate-passage.json';
import detailedYeon from '../../../assets/melee/prologue/yeon-detail.webp';
import yeon from '../../../assets/melee/prologue/yeon-exit.webp';
import poses from '../../../assets/melee/prologue/yeon-exit.json';
import hero from '../../../assets/melee/travel/hero.png';
import liv from '../../../assets/melee/travel/liv.png';
import field from '../../../assets/melee/bg-gate.webp';

const bounded = n => Math.min(1, Math.max(0, n));
const step = (time, begin, duration) => bounded((time - begin) / duration);
const ease = x => x * x * (3 - 2 * x);

export function passagePose(shot, time) {
  const open = shot === 'release';
  const detail = shot === 'wheel';
  const part = open ? ease(step(time, .12, .96)) : 0;
  // The axle rocks and falls back on the closed sill. On the return shot
  // the wheel comes clear only after the doors have moved out of its path.
  const roll = open ? ease(step(time, 1.14, 1.88)) : 0;
  const rock = detail ? Math.round(8 * (step(time, .08, .42) - step(time, .61, .23))) : 0;
  const x = 351 - rock - Math.round(67 * roll);
  const lift = open ? Math.round(Math.sin(step(time, 1.36, .7) * Math.PI) * 4) : 0;
  return {
    gap: 18 + Math.round(71 * part), x, lift,
    stride: open ? Math.floor((351 - x) / 4) % 8 : 0,
    wheel: ((Math.round((x - 351) / (27 * Math.PI / 24)) % 6) + 6) % 6,
    wave: roll > .55, yeon: open ? (time < .8 ? 'rest' : 'empty-hand') : 'stand',
  };
}

export async function passageArt(fighter) {
  const load = url => new Promise((resolve, reject) => {
    const image = new Image();
    image.onload = () => resolve(image);
    image.onerror = reject;
    image.src = url;
  });
  return Promise.all([
    load(field), load(objects), load(detailedYeon).catch(() => load(yeon)), load(fighter === 'liv' ? liv : hero),
  ]);
}

function rain(g, frame) {
  for (let k = 0; k < 93; k++) {
    const x = (k * 223 + 832 - frame * 2 % 416) % 416;
    const y = (k * k * 47 + k * 53 + frame * (4 + k % 5)) % 211 - 12;
    if (x > 301 && k % 4 !== 1) continue;
    g.fillStyle = k % 3 ? '#9ed5e338' : '#c3dbe751';
    g.fillRect(x,y,1,3);
    g.fillRect(x-1,y+3,1,2+(k%3));
    if(y>149) g.fillRect(x-3,y+4,5,1);
  }
}

function chain(g,x,y,length,fall) {
  for(let i=0;i<length;i++) {
    const xx=x+i*6;
    const yy=y+Math.round(Math.sin(i/(length-1)*Math.PI)*fall);
    g.fillStyle='#1a1218';g.fillRect(xx-1,yy-1,10,7);
    g.fillStyle='#795242';g.fillRect(xx,yy,8,4);
    g.fillStyle='#201c26';g.fillRect(xx+2,yy+1,4,2);
    g.fillStyle=i%3?'#dfa568':'#f8cd87';g.fillRect(xx,yy,4,1);
    g.fillStyle='#a57956';g.fillRect(xx-2,yy+1,5,1);
  }
}

// From behind the door, not from Yeon's hand. She listens to the third
// knock, checks the traveller and points back through the opening.
export function listeningAt(time, replyAt, answer) {
  const knock = answer === 'knock';
  const jolts = knock ? [0, .22, .85] : [];
  const jolt = jolts.some(at => time >= at && time < at + .112);
  const turn = knock ? 1.19 : .34;
  const point = time >= replyAt - .24;
  return {
    jolt, turn:time >= turn && !point,
    pose: point ? 'empty-hand' : time < turn ? 'stop' :
      answer === 'water' && time < 1.6 ? 'bottle' : 'rest',
    blade: time >= replyAt + .14,
  };
}

export function paintPassage(g, art, { shot, answer, time, still, replyAt = 3 }) {
  const [scene, sheet, guest, traveller] = art;
  const frame = Math.floor(time * 12);
  const pose = passagePose(shot, time);
  const opened = shot === 'release';
  const close = shot === 'wheel';
  const listen = shot === 'approach' ? listeningAt(time, replyAt, answer) : null;
  const exit = opened && time > 1.15;
  const rect = (x,y,w,h,color) => { g.fillStyle = color; g.fillRect(x,y,w,h); };
  const prop = (id,x,y) => {
    const f = frames[id];
    g.drawImage(sheet,...f,x,y,f[2],f[3]);
  };
  const glow = (x,y,r,tint) => {
    for (let s = r; s >= 2; s -= 3) {
      g.fillStyle=tint;
      for(let k=-s;k<=s;k++){
        const reach=Math.floor(Math.sqrt(s*s-k*k));
        g.fillRect(x-reach,y+k,reach*2+1,1);
      }
    }
  };
  const actor = (image,src,x,y,pivot,flip=false) => {
    g.save();
    g.translate(x,y);
    if(flip) g.scale(-1,1);
    g.drawImage(image,...src,-pivot[0],-pivot[1],src[2],src[3]);
    g.restore();
  };
  g.save();
  // Twice the backing resolution keeps the eyes and fingers in the native
  // sheet. The gate, wheel and contact points stay on the 416x192 grid.
  g.scale(g.canvas.width / 416, g.canvas.height / 192);
  g.imageSmoothingEnabled=false;
  if(close){ g.scale(2,2);g.translate(-208,-60); }
  g.drawImage(scene,0,33,480,221,0,0,416,192);
  // The doors open onto the lit inner courtyard, not the storm outside.
  rect(294,0,122,153,'#1b1620');
  for(let r=0;r<10;r++){
    for(let i=0;i<6;i++){
      const dx=299+i*25-(r%2)*10;
      const dy=1+r*15;
      rect(dx,dy,24,14,['#312127','#392328','#231c23'][(r*2+i)%3]);
      rect(dx,dy,19,1,'#5f352c');
    }
  }
  glow(344,80,88,'#f17a3210');
  for(let j=0;j<3;j++){
    const y=135+6*j;
    rect(289,y,127,6,'#1a151b');rect(289,y,127,4,'#493333');rect(290,y,124,1,'#b47e54');
  }
  // The return shot carries the same traveller and bundles past the threshold.
  const wagon = () => {
    const x = pose.x - 58;
    const y = 32 - pose.lift;
    rect(x+19,y+113,82,5,'#110f19af');
    prop(pose.wave?'wave':'traveller', x+30,y+25);
    prop('wagon', x,y);
    if (pose.wave) {
      // The hand and cuff go in front of the rail. Keep the seated body behind it.
      const [u,v] = frames.wave;
      g.drawImage(sheet, u+6,v+11,12,20, x+36,y+36,12,20);
    }
    prop('wheel'+pose.wheel,pose.x-28,y+60);
    if (opened) {
      const [u,v,w,h] = frames['push'+pose.stride];
      const left = pose.x+49;
      const ground = 51;
      const seam = 61;
      // At the bump the shoulders rise with the axle. The waist folds over
      // the skirt while the two soles remain on their original ground plane.
      rect(left+29,149,38,4,'#100f189d');
      g.drawImage(sheet,u,v+seam,w,h-seam,left,ground+seam,w,h-seam);
      g.drawImage(sheet,u,v,w,seam+pose.lift,left,ground-pose.lift,w,seam+pose.lift);
    }
  };
  if (!exit) wagon();
  const door = 351 - pose.gap - (listen?.jolt ? 2 : 0);
  // The rails end behind the stone jamb. A sliding leaf must never
  // protrude through the masonry or cross the actors' silhouettes.
  g.save();
  g.beginPath();
  g.rect(296,0,120,152);
  g.clip();
  prop('leaf',door-84,-6); prop('leaf',351+pose.gap,-6);
  g.restore();
  if (pose.gap < 64) {
    g.save();g.translate(290,0);
    g.beginPath();g.rect(0,-1,130,166);g.clip();
    if (!opened) {
      chain(g,303-290,39,17,listen?.jolt ? 10 : 14);
      if (listen?.jolt) {
        rect(42,4,2,127,'#ffce7277');
        rect(84,4,2,127,'#ffcf829a');
      }
      chain(g,324-290,77,11,5);
      rect(55,76,12,13,'#1a1218');rect(56,77,10,10,'#573331');rect(56,77,10,2,'#c8894b');
      rect(60,80,2,5,'#191321');
    } else {
      chain(g,door-30-290,76,5,6);
    }
    g.restore();
  }
  prop('stone',264,-3);
  rect(297,0,6,151,'#120f1744');
  if (exit) wagon();
  // A hanging lamp, one pool of light and short, broken wet reflections.
  for(let i=0;i<28;i+=5) {
    rect(246,i,4,6,'#16121a'); rect(246,i,1,4,'#a28d69');rect(247,i,2,1,'#5e503e');
  }
  prop('lamp',238,25);
  glow(248,49,34+((frame*13)%5),'#ff8a2512');
  for (let i=0;i<22;i++) rect(241+(i*13+frame)%10,152+i*2,3+(i*23)%13,1,i%2?'#e9975433':'#e7944752');
  rect(330,149,43,1,'#ffb76d');rect(338,151,29,2,'#ad6648');
  for(let i=0;i<15;i++) rect(330+(i*7+frame)%16,155+i*3,5+(i*37)%18,1,'#de80434a');
  const guestX = opened ? 208 : listen ? 257 : 263;
  const stance = opened ? pose.yeon : listen ? listen.pose : close ? 'empty-hand' : 'stand';
  const playerX = listen ? 198 : 201;
  for(const [x,w] of opened ? [[guestX,24]] : [[playerX,40],[guestX,24]]) {
    rect(x-w,153,w*2,4,'#0d0b13a1'); rect(x-w+4,151,w*2-8,4,'#0d0b138c');
  }
  const frameRect = poses.frames[stance].frame;
  if (guest.naturalWidth === 1254) {
    // Source boundaries and foot from build-exit.py for the five standing poses.
    const edge = [0,314,627,940,1254];
    const col = frameRect[0] / poses.cell, row = frameRect[1] / poses.cell;
    g.save();
    g.translate(guestX,154);
    if (listen?.turn) g.scale(-1,1);
    g.imageSmoothingEnabled = true;
    g.imageSmoothingQuality = 'high';
    g.drawImage(guest, edge[col],edge[row],edge[col+1]-edge[col],edge[row+1]-edge[row],
      -56,-111,113,113);
    g.restore();
  } else {
    actor(guest,frameRect,guestX,154,poses.pivot,listen?.turn);
  }
  // The final shot is the fighter's view of the family making it across.
  if (!opened) actor(traveller,[shot==='pact'||listen?.blade?160:0,160,160,160],playerX,155,[80,144]);
  if(!still)rain(g,frame);
  g.restore();
}
