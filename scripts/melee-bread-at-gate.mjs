// The things at the gate: the loaf, the watchpost and the step. The hands, the hooded
// figure and the bell come from docs/melee/pixel-redraw/faces/hands.py and stay as they are.
// node scripts/melee-bread-at-gate.mjs
import { readFileSync, writeFileSync } from 'node:fs';
import { decodePNG } from './lib/png.mjs';
import { hash, pixels } from './lib/melee-pixels.mjs';

const root = 'assets/melee/prologue/bread-at-gate';
const atlas = pixels(768,768);
const frames = {};
const ink = '1a1218';
const night = '0f1120';
const iron = [ink,'181928','292a3a','404054','586071','81929a','a5b3af','e1d7b7','fff0bd'];
const gold = [ink,'34202a','603931','935935','bf7c40','e3a854','faca77','fff1bb'];
const hide = [ink,'2a1c25','49303a','664340','986042','c68a5c','efb670'];
const flour = [ink,'56242b','8a3b2e','b26030','df8a37','fbb54e','ffdb83','fff4c6'];
let cx=0,cy=0,row=0;
function frame(name,w,h,paint) {
  if(cx+w > atlas.width){ cx=0; cy+=row+1; row=0; }
  if(cy+h>atlas.height || frames[name]) throw Error(name);
  const cell=pixels(w,h);
  paint(cell);
  for(let i=0;i<h;i++) cell.data.copy(atlas.data, ((cy+i)*atlas.width+cx)*4, i*w*4, (i+1)*w*4);
  frames[name]=[cx,cy,w,h]; cx+=w+1; row=Math.max(h,row);
}

function stitch(g,a,b,c,d,shade,n) {
  for(let i=0;i<n;i++){
    const t=(i+.5)/n;
    const x=a+(c-a)*t, y=b+(d-b)*t;
    g.line(x-1,y,x+1,y+1,ink);
    g.line(x,y-1,x+1,y,shade);
  }
}
function rivet(g,x,y,c=gold) {
  g.disc(x,y,2,ink);g.disc(x,y,1,c[3]);
  g.rect(x-1,y-1,2,1,c[6]);g.dot(x,y-1,c[7]);
}

// The same loaf fits between the hands and in the sling on market day.
frame('loaf',54,32,g=>{
  const {fill,path,line,dot,disc}=g;
  const c=flour;
  for(let y=0;y<32;y++)for(let x=0;x<54;x++){
    const dx=(x-26)/26, dy=(y-17+Math.max(0,4-dx*dx*8))/15;
    const q=dx*dx+(dy<0 ? dy*dy*1.18 : dy*dy*.95);
    if(q>1)continue;
    const r=hash(x,y);
    let a=q>.91 ? 0 : dy>.69||dx>.88 ? 1 : dy>.49||dx>.76 ? 2 : dy>.03||dx>.42 ? 3 : dy>-.26 ? 4 : 5;
    if(a>1 && r>90)a--;else if(a>=3 && r<16)a++;
    dot(x,y,c[a]);
  }
  for(let j=0;j<3;j++){
    const a=9+j*12, b=j===1?4:7;
    const live=[[a,b+10],[a+2,b+4],[a+7,b+1],[a+12,b]];
    path(live,c[6],4);path(live,c[2],2);
    path([[a-1,b+11],[a+2,b+6],[a+7,b+2]],c[4]);
    line(a+4,b+1,a+9,b-1,c[7]);
  }
  path([[4,16],[9,9],[16,5],[23,2]],c[6]);
  line(4,16,8,12,c[7]);
  for(let i=0;i<16;i++) {
    const x=6+hash(i,8)%40,y=13+hash(3,i)%9;
    dot(x,y,c[6]);dot(x+1,y+1,c[2]);
  }
  fill([[11,25],[25,27],[40,24],[35,27],[22,29]],c[1]);
  disc(10,11,1,c[7]);
});
// Watchpost beneath the tethered bowman. An iron staple fixes his rope.
frame('wall',180,72,g=>{
 const {rect,line,dot,disc,path,fill}=g;
 const rock=['131320','1e1c28','292536','3b3040','54444c','715555','9e7662','dba16e'];
 for(let y=0;y<4;y++) {
   let x=y%2?-14:0;
   while(x<180){
     const w=25+hash(x,y)%28;
     const j=y*18;
     const a=(hash(x,j)%2)+1;
     rect(x,j,w,18,night);
     rect(x+1,j+1,w-2,15,rock[a]);
     rect(x+2,j+2,w-4,8,rock[a+1]);
     rect(x+2,j+2,w-5,2,rock[a+2]);
     if(y===0) {
       rect(x+1,j,w-2,6,rock[4]);
       line(x+1,j,x+w-2,j,rock[6]);
       line(x+1,j+6,x+w-3,j+6,rock[5]);
       line(x+3,j+6,x+7,j+6,rock[7]);
     }
     for(let i=0;i<22;i++) {
       const u=x+3+hash(i,j+x)%(w-7);
       const v=j+2+(hash(i,x-3*j)%13);
       rect(u,v,2,1,rock[hash(i+118,x+j)%(v<6?7:a+3)]);
     }
     path([[x+6,j+4],[x+13,j+8],[x+11,j+14]],rock[1]);
     x+=w;
   }
 }
 fill([[0,7],[14,7],[23,29],[25,71],[5,71]],ink);
 fill([[2,7],[13,7],[20,29],[21,71],[8,71]],'562638');
 fill([[5,8],[12,8],[14,22],[12,70],[9,70]],'833345');
 path([[6,9],[7,20],[11,28],[13,71]],'ae4e45');
 for (const x of [87,148]){
   rect(x-4,0,12,47,night);rect(x-3,0,9,45,iron[2]);rect(x-2,0,2,45,iron[3]);
   line(x-3,5,x+5,5,gold[4]);line(x-3,0,x+5,0,gold[6]);
   rivet(g,x+1,10);rivet(g,x+1,39,iron);
 }
 disc(3,10,1,gold[6]);
});

frame('step',90,10,({rect,line})=>{
  rect(0,0,90,10,iron[1]);
  rect(0,1,90,4,iron[3]);
  for(let i=0;i<90;i+=3){
    const j=hash(i,90);
    rect(i,0,3,1,j>31?iron[5]:iron[3]);
    rect(i,1+j%4,j%6,1,j>25?iron[2]:iron[4]);
    rect(i,6+j%4,j%4,1,iron[2]);
  }
  line(72,0,68,5,night,2);line(69,6,70,8,night);
});

function exportAtlas() {
  const sheet=decodePNG(readFileSync(root+'.png')), at=JSON.parse(readFileSync(root+'.json','utf8'));
  for(const [name,[x,y,w,h]] of Object.entries(frames)) {
    const [u,v]=at[name];
    for(let i=0;i<h;i++) for(let j=0;j<w*4;j++) sheet.data[((v+i)*sheet.width+u)*4+j]=atlas.data[((y+i)*atlas.width+x)*4+j];
  }
  const out=pixels(sheet.width,sheet.height);
  Buffer.from(sheet.data).copy(out.data);
  writeFileSync(root+'.png',out.png());
}
exportAtlas();
