// Low foregrounds under the gate wheels, the kiln's feet and the lantern
// procession. The common paving angles are from one side-view camera.
// The actor pivot is [96,144] on the composite. The floor begins at 127.
import { readFileSync, writeFileSync } from 'node:fs';
import { pixels, hash } from './lib/melee-pixels.mjs';

const root = 'assets/melee/prologue/thresholds';
const ground = pixels(192,108);
const poses = {};
const colors = [
  ['0c101c','131b27','1b2938','263c4b','355367','546f7d','82979d','c7c6ab'],
  ['150f1a','231622','34202b','51302f','6c4033','99593a','d2854f','f0a966'],
  ['10111e','1d1a27','292736','403949','625061','8a6a61','bd9263','ffc575'],
];
const clamp = (n,lo,hi) => Math.max(lo,Math.min(hi,n));

for (const [act,enemy] of ['BELL-B01','KILN-B01','ASH-B01'].entries()) {
  const manifest=JSON.parse(readFileSync('docs/melee/enemy-roster/production/'+enemy+'/manifest.json','utf8'));
  // Only pre-release frames. Cutscenes never simulate a hit or borrow
  // damage timing. No second download is needed to play the entrance.
  const frames=['idle','tell'].flatMap(name=>manifest.animations[name]);
  if (frames.length!==4 || frames.some(f=>f.foot.join()!=='80,144' || f.rect.slice(2).join()!=='160,160')) throw Error(enemy);
  poses[enemy]={ floor:act, pose:frames.map(f=>f.rect.slice(0,2)) };
  const g=pixels(192,36);
  const C=colors[act];
  let top=2;
  for(const [r,h] of [4,5,7,8,10].entries()){
    const stride=23+r*7;
    const start=-stride+((r%2)*16)+hash(r,9)%9;
    for(let x=start;x<191;x+=stride) {
      const skew=Math.round((x+stride/2-96)*.07);
      const w=stride-1, y=top+(hash(x,3)%2);
      g.fill([[x,y+1],[x+2,y],[x+w-1,y],[x+w+skew,y+h-2],[x+skew,y+h-2]],C[1]);
      for(let j=1;j<h-1;j++) {
        for(let i=0;i<w-1;i++) {
          const a=x+i+Math.round(skew*j/h);
          const shine=hash(x,top)%3;
          const vein=hash(a>>2,y+j);
          let level=(j===1?4:2)+(shine===2?1:0)+(vein<18?-1:vein>92?1:0);
          if(i<2 || j>h-3)level-=1;
          g.dot(a,y+j,C[clamp(level,1,6)]);
        }
      }
      g.line(x+3,y,x+w-3,y,C[4]);
      g.line(x+2,y,x+5+hash(x,r)%10,y,C[6]);
      g.path([[x+w-1,y],[x+w+skew,y+h-3],[x+w+skew-1,y+h-2]],C[0]);
      g.line(x+skew,y+h-1,x+w+skew,y+h-1,C[0]);
      if(r>1&&hash(x,r)%3===0)g.path([[x+14,y],[x+10,y+2],[x+11,y+3],[x+6,y+h-2]],C[1]);
    }
    top+=h;
  }
  for(let j=0;j<60;j++) {
    const x=hash(j,6)*2,y=hash(j,2)%26+4;
    const n=hash(j,3)%4+1;
    if(act===0)g.line(x-n,y,x+n,y,C[y>19?6:4]); // rain
    else if(act===1){
      g.path([[x-n,y],[x-1,y-2],[x+n,y+1]],C[0],2);
      g.line(x-n,y-1,x-1,y-3,C[5]);
      g.dot(x,y-2,C[6]);
    } else {
      g.line(x,y,x+n,y-1,C[2]);g.dot(x+1,y,C[6]); // ash
    }
  }
  for(let y=0;y<36;y++)for(let x=0;x<192;x++) {
    const index=(y*192+x)*4;
    const offset=index+act*192*36*4;
    // The original tile edge is broken into stone-sized clusters, then
    // allowed to fall away into the dark foreground of the actual place.
    const d=Math.hypot((x-96)/103,(y-17)/18)+hash(x>>2,y>>1)*.001;
    if(d>=1.05)continue;
    const falloff=clamp(1.68-1.66*d,.08,1);
    for(let i=0;i<3;i++)ground.data[offset+i]=g.data[index+i];
    ground.data[offset+3]=g.data[index+3] ? Math.round(255*falloff) : Math.round(228*falloff);
  }
}
writeFileSync(root+'.png',ground.png());
writeFileSync(root+'.json',JSON.stringify(poses,null,2)+'\n');
