// At arm's reach after the third crossing. 1 unit = 1 final pixel.
// node scripts/melee-first-touch.mjs
import { writeFileSync } from 'node:fs';
import { pixels, hash } from './lib/melee-pixels.mjs';

const root='assets/melee/prologue/first-touch';
const atlas=pixels(768,900);
const frames={};
let x=0,y=0,row=0;
function frame(name,w,h,paint) {
  if(x+w>atlas.width) { x=0; y+=row+1; row=0; }
  if(y+h>atlas.height || frames[name]) throw Error(name);
  const art=pixels(w,h);
  paint(art);
  frames[name]=[x,y,w,h];
  for(let i=0;i<h;i++) art.data.copy(atlas.data,((y+i)*atlas.width+x)*4,i*w*4,(i+1)*w*4);
  x+=w+1;
  row=Math.max(h,row);
}
const ink='1a1218', blue='101127';
const iron=[ink,'191928','292a3a','404054','586071','81929a','c2bdb0','ffe1ac'];
const gold=[ink,'34202a','603931','935935','bf7c40','e3a854','faca77','fff1bb'];
const hide=[ink,'2a1c25','49303a','664340','986042','c68a5c','efb670'];
const cloth=[ink,'321b2b','561b2c','862332','b33436','da4639','ff9357'];
const palm=[ink,'452430','753b37','a65b43','cc8155','e9a369','ffce88','ffe3ac'];
const flax=[ink,'242330','3d3540','625149','947453','b68e62','dab581','ffe3ac'];

// Left hand of the swordswoman. The thumb and the finger tips move
// around the other palm, never along the line of the vambrace.
function gauntlet(g,k) {
  const {path,fill,curve,dot,line,rect,disc}=g;
  const a=[0,3,7,10][k];
  const b=[0,2,4,7][k];
  const seam=(u,v,w,z,pal,light=4)=>{
    path(curve(u,v,w),pal[0],z+3);
    path(curve(u,v,w),pal[2],z);
    const upper=curve(u,v,w).map(([i,j])=>[i,j-Math.floor(z/2)+1]);
    path(upper,pal[light],2);
    path(upper.slice(4,14),pal[light+1]);
  };
  // Four fingers; bend the second joint first. The thumb is behind them.
  seam([84,54],[87,37],[111+a,16+b],9,hide);
  path([[92,32],[98,26],[104,32],[98,36]],ink);
  path([[93,31],[98,26],[101,28]],iron[5]);
  for(let j=0;j<4;j++) {
    const y0=[41,47,52,58][j], tip=[159,165,158,145][j]-a;
    const mid=130-j, y1=[31,39,49,58][j]-a;
    const size=9-Math.floor(j/2);
    seam([100-j*3,y0],[mid-10,y0+3],[mid,y0-2],size,hide,3);
    seam([mid-4,y0-1],[mid+11,y0+1-a],[tip,y1],size,hide);
    line(tip-9,y1-3,tip-3,y1-3,hide[6]);
    line(mid+6,y0-6-b,mid+8,y0-2-b,hide[1]);
    dot(mid+5,y0-5-b,hide[5]);
  }
  fill([[50,65],[70,48],[89,32],[100,36],[110,37],[125,43],[132,55],[121,70],[99,79],[86,82],[73,87]],ink);
  fill([[60,63],[83,40],[90,35],[108,40],[121,42],[129,56],[119,68],[91,79],[73,85]],hide[2]);
  fill([[74,56],[88,38],[101,40],[114,45],[97,57],[116,64],[103,69],[90,69]],hide[3]);
  path([[89,35],[103,39],[113,38],[122,40]],hide[5]);
  path([[95,46],[100,51],[119,55]],hide[1]);
  path([[91,51],[96,55],[112,59]],hide[4]);
  path([[89,73],[113,64],[120,63]],hide[1]);
  path([[98,72],[115,68]],hide[4]);
  // Three steel bands, their broken highlights cross the wrist.
  fill([[0,64],[28,59],[69,45],[82,47],[92,62],[95,83],[85,87],[50,111],[0,126]],ink);
  fill([[0,66],[46,56],[67,47],[83,68],[84,84],[47,108],[0,124]],iron[2]);
  fill([[0,66],[43,56],[66,47],[72,57],[35,70],[0,83]],iron[4]);
  fill([[0,69],[45,55],[63,49],[42,59],[14,70]],iron[6]);
  fill([[1,92],[45,72],[70,73],[52,81],[0,117]],iron[3]);
  path([[0,65],[29,59],[61,49]],iron[7]);
  path([[0,83],[27,72],[48,66]],iron[5]);
  for(let n=0;n<3;n++) {
    const i=48+n*10,j=50-n*4;
    const band=[[i,j],[i+10,j-4],[i+18,j+8],[i+25,j+26],[i+26,j+40],[i+14,j+47],[i+11,j+24]];
    fill(band,ink);
    fill([[i+2,j+1],[i+10,j-2],[i+17,j+11],[i+22,j+26],[i+24,j+39],[i+16,j+43],[i+13,j+23]],iron[3]);
    fill([[i+2,j+1],[i+9,j-3],[i+18,j+16],[i+11,j+17]],iron[5]);
    path([[i+1,j],[i+9,j-3],[i+13,j+4]],iron[7]);
    line(i+13,j+11,i+16,j+17,iron[6]);
    line(i+21,j+23,i+23,j+38,iron[4]);
    disc(i+15,j+20,2,ink);rect(i+14,j+19,3,2,gold[4]);dot(i+14,j+19,gold[7]);
  }
  // The same crimson cloth that binds her hilt.
  fill([[0,61],[28,56],[41,49],[46,56],[49,67],[42,70],[25,86],[0,92]],ink);
  fill([[0,63],[26,58],[40,51],[47,66],[42,68],[23,84],[0,90]],cloth[3]);
  fill([[0,64],[29,57],[40,52],[36,58],[12,66],[0,78]],cloth[5]);
  path([[2,65],[27,58],[38,53]],cloth[6]);
  fill([[0,87],[29,68],[40,58],[37,70],[26,80]],cloth[2]);
  path([[9,87],[27,78],[37,67]],cloth[4]);
}

// A trade-worn, unarmoured hand, fingers curling down, at the far gate.
// Draw the thumb separately so the two hands can close around one another.
function reaching(g,k,front) {
  const {path,fill,line,disc,dot,rect,curve}=g;
  const a=[0,1,6,12][k], b=[0,2,4,6][k];
  if(front) {
    const p=curve([70,58],[54-a,74],[19+b,80-a]);
    path(p,ink,12); path(p,palm[3],10);path(p.map(([i,j])=>[i,j-2]),palm[5],6);
    path(p.map(([i,j])=>[i,j-5]).slice(4,21),palm[6]);
    fill([[24+b,76-a],[33+b,76-a],[29+b,80-a],[22+b,80-a]],palm[6]);
    line(34+b,78-a,38+b,80-a,palm[2]);
    return;
  }
  for(let j=3;j>=0;j--) {
    const x0=[8,13,20,29][j]+a, y0=[65,73,77,80][j]+b-j;
    const p=curve([59+j*3,46+j*4],[25,51+j*5],[x0,y0]);
    path(p,ink,11);path(p,palm[3],9);path(p.map(([i,j])=>[i,j-2]),palm[4],5);
    path(p.map(([i,j])=>[i,j-4]),palm[6]);
    line(x0+5,y0-6,x0+8,y0-3,palm[2]);
    line(x0+6,y0-7,x0+9,y0-4,palm[5]);
    line(x0+1,y0-3,x0+3,y0-2,palm[6],2);
  }
  fill([[27,51],[39,44],[52,41],[82,33],[99,48],[83,67],[55,76],[40,67]],palm[2]);
  fill([[27,51],[42,44],[58,40],[84,32],[94,47],[74,65],[51,69],[38,60]],palm[4]);
  fill([[29,51],[43,43],[67,38],[85,34],[77,44],[46,58]],palm[5]);
  path([[27,50],[39,43],[55,40],[73,36]],ink,2);
  path([[32,49],[41,45],[55,42],[71,38]],palm[7]);
  for(let j=0;j<3;j++){
    path([[38+j*4,51+j*4],[46+j*4,48+j*3],[53+j*4,46+j*2]],palm[6-j]);
  }
  // Indented linen sleeve. Six blanket stitches in the cuff.
  fill([[71,32],[83,26],[92,25],[114,14],[146,13],[161,3],[176,0],[176,60],[150,69],[119,69],[97,80],[78,65]],ink);
  fill([[74,33],[83,28],[93,27],[114,16],[148,15],[175,1],[175,58],[148,67],[116,68],[98,77],[80,64]],flax[3]);
  fill([[80,30],[109,18],[145,15],[175,1],[175,19],[131,27],[117,43],[121,29],[98,50]],flax[5]);
  fill([[95,50],[131,25],[124,39],[110,50],[144,43],[137,52],[101,65]],flax[4]);
  fill([[102,70],[149,49],[172,40],[175,50],[162,52],[152,62],[128,63]],flax[2]);
  path([[82,30],[112,17],[147,15],[175,2]],flax[7],2);
  path([[134,29],[149,21],[164,19]],flax[6]);
  path([[113,51],[118,50],[126,47]],flax[6]);
  fill([[66,31],[80,25],[93,42],[101,67],[98,84],[82,80],[76,53]],ink);
  fill([[68,32],[80,28],[91,43],[99,68],[96,81],[83,79],[77,52]],flax[4]);
  fill([[69,32],[79,28],[91,44],[87,53],[77,55]],flax[6]);
  path([[70,32],[78,29],[85,36]],flax[7]);
  for(let i=0;i<8;i++) {
    const ix=76+Math.round(15*Math.sin(i*.23)),iy=34+6*i;
    line(ix,iy,ix+4,iy-1,ink,2);line(ix,iy,ix+3,iy-1,flax[7]);
  }
  disc(141,34,2,ink); rect(140,33,2,2,gold[5]); dot(140,33,gold[7]);
}
for(let i=0;i<4;i++){
  frame('palm'+i,172,130,g=>gauntlet(g,i));
  frame('linen'+i,177,100,g=>reaching(g,i,false));
  frame('thumb'+i,86,100,g=>reaching(g,i,true));
}

// The boat and the landing have different water lines. The black
// foreground timbers hide the bow only after the mooring post.
const hull=[ink,'211b2b','37253a','58333a','874639','b8683b','e4a158','ffdd8c'];
const plank=[blue,'181731','282641','41334a','694051','98574a','cc875d','f9bd72'];
const olive=[ink,'201f2b','363539','4c4737','716438','968041','d29e56','ffe28e'];
const hair=[ink,'452438','774238','9f5c39','c88142','e6a953','ffd980','fff2be'];
function pin(g,x,y,p=gold) {
  g.disc(x,y,2,ink);g.disc(x,y,1,p[3]);g.line(x-1,y-1,x,y-1,p[6]);g.dot(x-1,y-1,p[7]);
}
function rope(g,path,dim=false) {
  const c=dim?plank:flax;
  g.path(path,ink,4);g.path(path,c[3],2);
  path.forEach(([x,y],i)=>{
    g.line(x,y-1,x+1,y,i%2?c[2]:c[6]);
    g.dot(x,y-1,i%2?c[4]:c[7]);
  });
}
frame('keel',190,54,g=>{
  const {fill,path,curve,dot,line,rect}=g;
  fill([[0,10],[44,15],[108,17],[134,14],[162,6],[178,0],[189,2],[187,11],[176,19],[164,38],[147,49],[128,52],[39,52],[6,39]],blue);
  fill([[0,13],[44,18],[108,19],[140,15],[167,9],[181,3],[185,6],[174,18],[160,38],[141,47],[95,51],[49,50],[11,37]],hull[2]);
  for(let i=0;i<4;i++) {
    const z=9*i;
    const strake=curve([0,10+z],[110,33+z],[178-i*5,3+z]);
    const pal=[5,3,4,2][i];
    path(strake,hull[0],8);
    path(strake,hull[pal],6);
    path(strake.map(([x,y])=>[x,y-2]),hull[pal+1]);
    for(let j=0;j<26;j++) {
      const [x,y]=strake[hash(i+j,1)%24];
      const l=hash(j,i)%8+1;
      line(x,y,x+l,y-(x>139?1:0),hull[Math.max(1,pal-(j%2))]);
    }
  }
  // The hooked bow is cut from one piece of oak.
  fill([[125,51],[141,45],[157,33],[174,9],[171,6],[176,1],[187,0],[189,5],[179,20],[167,40],[154,49]],ink);
  fill([[134,49],[155,38],[178,8],[174,6],[177,3],[186,2],[186,6],[172,28],[164,40],[151,48]],hull[4]);
  fill([[144,47],[155,42],[172,23],[183,7],[184,10],[168,39],[151,47]],hull[2]);
  path([[143,45],[159,34],[178,8],[175,6],[177,3],[186,2]],gold[6]);
  line(174,15,181,19,blue,4);line(173,14,181,18,iron[5],2);line(174,13,177,14,iron[7]);
  path(curve([0,6],[105,28],[175,0]),hull[6],2);
  path(curve([12,8],[100,25],[145,8]),hull[7]);
  for(let i=27;i<158;i+=28) {
    const y=10+Math.round(7*Math.sin(i*.018));
    line(i,y+4,i+3,y+28,ink,5);line(i-1,y+3,i+2,y+28,iron[3],2);
    pin(g,i,y+4);pin(g,i+2,y+21,plank);
  }
  rope(g,curve([95,15],[127,50],[161,7]));
  for(let i=0;i<10;i++){
    const x=22+i*13;
    rect(x,48+hash(3,x)%5,hash(x,i)%7+1,1,plank[4]);
  }
});
frame('oar',109,62,g=>{
  const {line,fill,path}=g;
  line(4,57,104,3,ink,7);line(4,57,104,3,hull[3],5);
  line(3,55,103,1,hull[6]);line(4,55,103,2,hull[5]);
  fill([[0,53],[17,40],[39,33],[43,39],[27,53],[6,61],[1,60]],ink);
  fill([[2,54],[17,42],[39,35],[41,39],[27,51],[5,59]],hull[3]);
  path([[2,54],[17,42],[39,35]],hull[6]);line(6,55,40,37,hull[4],2);
  for(let i=41;i<49;i+=3) line(i,33-(i-41)/2,i+3,38-(i-41)/2,flax[6]);
});
frame('pier',100,148,g=>{
  const {line,fill,path,rect,curve,dot,disc}=g;
  rect(14,62,86,86,blue);
  for(let i=0;i<3;i++) {
    const x=18+i*29;
    rect(x,63,21,85,plank[2]);
    rect(x,63,7,85,plank[3]);line(x+2,106,x+2,141,plank[4]);
    for(let j=0;j<14;j++){
      const u=x+hash(i,j)%18,y=94+hash(j,i)%40;
      line(u,y,u+1,y+j%11,j%2?plank[1]:plank[3]);
    }
  }
  fill([[2,81],[42,57],[99,57],[99,98],[4,98]],ink);
  for(let k=0;k<4;k++){
    const x=5+10*k, y=81-6*k;
    fill([[x,y],[x+9,y-5],[99,y-5],[99,y]],plank[4]);
    line(x,y,99,y,plank[6]);
    for(let j=0;j<9;j++){
      const u=x+hash(k,j)%(100-x);
      line(u,y-j%4,u+6,y-j%4,j%2?plank[3]:plank[5]);
    }
  }
  rect(5,83,95,12,plank[2]);line(4,84,99,84,plank[5]);
  for(let j=0;j<5;j++)pin(g,10+20*j,89,iron);
  rect(0,50,22,98,blue);rect(2,52,18,92,plank[2]);rect(3,53,6,90,plank[4]);
  line(5,54,5,133,plank[5]);
  rect(0,48,22,6,ink);rect(1,49,19,3,flax[5]);
  line(2,48,17,48,flax[6]);
  for(let i=0;i<3;i++) rope(g,curve([0,58+4*i],[8,62+4*i],[20,57+4*i]));
  rope(g,curve([17,62],[36,115],[80,54]),true);
  // Gold lamp and the ferry's two square nails.
  rect(77,1,13,84,ink);rect(79,2,8,78,plank[3]);rect(79,1,2,76,plank[5]);
  line(83,32,64,13,ink,6);line(83,32,64,13,plank[4],3);
  rect(49,9,51,7,ink);rect(51,10,49,4,plank[4]);line(51,9,94,9,plank[6]);
  pin(g,83,12);pin(g,82,70);
  line(57,15,57,24,ink,2);
  path([[57,22],[48,28],[49,44],[57,47],[64,43],[66,28],[57,22]],ink,3);
  fill([[57,23],[49,29],[50,42],[57,45],[63,42],[65,29]],gold[3]);
  rect(50,29,14,13,gold[5]);rect(52,31,10,10,gold[6]);rect(54,32,6,8,gold[7]);
  line(51,29,63,29,gold[1]);line(52,29,53,42,gold[2]);line(61,29,60,42,gold[2]);
  disc(57,38,2,'fff8db');dot(64,26,gold[7]);
  rope(g,curve([77,56],[86,60],[92,56]));
});


// Five poses at the side of the boat. Only the rear foot and the near
// knee stay fixed as the weight comes up from the oar into the reach.
function pilot(g,k) {
  const {fill,path,rect,line,dot,disc,curve}=g;
  const r=[0,2,5,9,11][k], c=[0,-2,-3,0,2][k];
  const h=56+r,t=16+c;
  // Coat tails, knee and boots behind the gunwale.
  fill([[15,72],[29,56],[38,44],[52,45],[63,49],[77,48],[82,50],[84,74],[68,75],[69,62],[44,74],[34,81],[4,82]],ink);
  fill([[9,76],[39,44],[52,46],[67,54],[44,62],[29,74]],olive[3]);
  fill([[13,73],[37,49],[49,47],[29,68]],olive[4]);
  path([[10,74],[28,59],[38,46],[53,46]],gold[6]);
  path([[15,74],[34,66],[46,55],[54,53]],gold[4]);
  fill([[41,51],[66,49],[78,49],[69,56],[53,59]],hide[2]);
  path([[54,50],[72,48],[78,50]],hide[5]);
  path([[68,55],[73,49],[80,49],[82,54],[79,62]],iron[3],3);
  line(74,48,80,50,gold[6]);line(73,52,81,54,iron[5]);
  rect(71,60,10,13,hide[2]);line(73,62,79,64,gold[5]);
  // Upper body. A leather belt, scale fringe and bare far arm.
  const p=curve([43+r,30+c],[38+r,42+c],[23,56]);
  path(p,ink,8);path(p,palm[3],5);path(p.slice(7),hide[2],6);
  fill([[28,49],[32+r,29+c],[42+r,22+c],[50+r,19+c],[57+r,25+c],[63+r,34+c],[56+r,40+c],[52,51],[37,53]],ink);
  fill([[31,48],[34+r,30+c],[48+r,22+c],[56+r,26+c],[60+r,35+c],[53+r,41+c],[49,49]],olive[3]);
  fill([[38+r,25+c],[49+r,22+c],[58+r,28+c],[54+r,42+c],[47,48],[43,46]],iron[2]);
  path([[51+r,21+c],[58+r,29+c],[58+r,36+c],[48,49]],olive[6]);
  path([[43+r,30+c],[53+r,32+c],[48+r,33+c]],olive[4]);
  line(32,45,56,53,ink,7);line(33,44,55,51,hide[3],4);line(34,43,56,50,gold[5]);
  pin(g,49,49);
  // Hair is a weighted plait. The tip hangs lower as the boat slows.
  const braid=curve([h-6,t],[35+r,13+c],[11+r,31+k]);
  path(braid,ink,11);path(braid,hair[2],8);
  for(let j=22;j>1;j-=3) {
    const [x,y]=braid[j];
    fill([[x-5,y-3],[x,y-6],[x+4,y-3],[x+2,y+3],[x-2,y+4]],hair[2]);
    fill([[x-4,y-2],[x-1,y-5],[x+4,y-2],[x,y+2]],hair[4]);
    path([[x-4,y-3],[x-1,y-5],[x+2,y-4]],hair[7]);
    path([[x-2,y+1],[x+2,y+3],[x+4,y+2]],hair[5]);
    dot(x,y-3,hair[6]);dot(x-1,y-1,hair[6]);
  }
  path([[14+r,28+k],[9+r,31+k],[6+r,37+k],[7+r,42+k],[10+r,37+k],[15+r,35+k]],ink,3);
  path([[14+r,28+k],[9+r,32+k],[7+r,39+k]],hair[5],2);
  line(11+r,25+k,16+r,33+k,gold[3],2);line(11+r,25+k,14+r,29+k,gold[7]);
  // Profile; the chin lifts after the first call.
  disc(h,t,9,ink);disc(h,t-1,8,hair[3]);
  fill([[h+2,t-5],[h+8,t-2],[h+9,t+2],[h+11,t+4],[h+9,t+5],[h+8,t+10],[h+3,t+9],[h,t+6]],ink);
  fill([[h+2,t-4],[h+7,t-2],[h+8,t+2],[h+9,t+4],[h+7,t+5],[h+7,t+8],[h+3,t+7],[h,t+3]],palm[5]);
  fill([[h+1,t+1],[h+4,t+4],[h+6,t+7],[h+2,t+6]],palm[3]);
  line(h+4,t+1,h+7,t,ink);dot(h+6,t+2,ink);dot(h+7,t+2,hair[7]);dot(h+7,t+6,palm[2]);
  fill([[h-8,t-4],[h-5,t-8],[h+2,t-8],[h+8,t-4],[h+9,t-1],[h+4,t-3],[h,t-1],[h-2,t+4],[h-6,t+2]],hair[5]);
  path([[h-7,t-4],[h-4,t-8],[h+2,t-8],[h+7,t-5]],hair[7]);
  path([[h-5,t],[h+2,t-6],[h+8,t-3],[h+11,t+1]],hair[6]);
  path([[h-4,t+6],[h-1,t+2],[h-1,t-1],[h+2,t-5]],hair[3]);
  line(h-6,t-5,h-4,t-4,hair[4]);dot(h-4,t+3,gold[7]);
  // Reach. The hand is 7 px across; the other traveller closes over it.
  const shoulder=[49+r,30+c], elbow=[[53,46],[58,44],[64,42],[71,42],[76,39]][k];
  const end=[[42,55],[57,55],[76,51],[87,44],[95,39]][k];
  line(...shoulder,...elbow,ink,10);line(...shoulder,...elbow,palm[4],7);
  line(shoulder[0]+3,shoulder[1],elbow[0]+1,elbow[1]-1,palm[6],2);
  line(...elbow,...end,ink,8);line(...elbow,...end,hide[2],6);
  line(elbow[0],elbow[1]-2,end[0],end[1]-2,hide[5]);
  for(const v of [.25,.48,.63]) {
    const x=Math.round(elbow[0]+(end[0]-elbow[0])*v),y=Math.round(elbow[1]+(end[1]-elbow[1])*v);
    line(x-1,y-2,x+1,y+2,hide[4]);dot(x-1,y-3,gold[6]);
  }
  const [u,v]=end;
  disc(u,v,4,ink);disc(u,v,3,hide[3]);
  line(u-1,v-2,u+3,v-3,hide[5]);line(u+1,v,u+4,v,hide[4]);
  const [a,b]=shoulder;
  disc(a,b,8,ink);disc(a,b,6,iron[2]);
  for(let i=0;i<3;i++){
    const y=b-6+4*i;
    path([[a-6,y+3],[a-2,y],[a+3,y],[a+7,y+3]],ink,4);
    path([[a-6,y+2],[a-2,y],[a+3,y],[a+7,y+3]],iron[4-i],2);
    line(a-4,y+1,a-2,y,iron[6-i]);line(a+4,y+1,a+6,y+2,gold[5]);
  }
  pin(g,a-3,b);
}


function greeter(g,k) {
  const {fill,path,rect,line,dot,disc}=g;
  const i=43-[0,1,3,5,8][k], j=16+[0,-1,-1,1,2][k];
  fill([[38,66],[43,60],[42,43],[50,35],[63,43],[64,61],[76,67],[77,72],[55,72],[42,75],[29,74],[28,70]],ink);
  fill([[35,71],[46,64],[43,46],[49,41],[54,52],[50,67],[43,70]],hide[2]);
  path([[31,70],[45,63],[45,56]],hide[4],2);
  fill([[51,44],[58,40],[63,52],[59,61],[74,68],[56,68],[51,61]],flax[2]);
  line(54,58,60,50,flax[4]);
  line(i+8,j+18,65,63,ink,8);line(i+8,j+18,65,63,flax[3],5);
  fill([[i-6,j+5],[i+10,j-4],[i+22,j+14],[69,45],[71,58],[48,55],[41,61],[39,42],[i-7,j+17]],ink);
  fill([[i-3,j+5],[i+9,j],[i+16,j+14],[68,46],[68,54],[53,51],[43,57],[42,41],[i-6,j+15]],flax[3]);
  fill([[i+4,j+6],[i+13,j+7],[i+21,j+26],[63,50],[50,42]],flax[4]);
  path([[i+11,j+2],[i+17,j+10],[67,43]],flax[6],2);
  path([[i+7,j+9],[i+13,j+15],[55,42],[57,48]],flax[2]);
  path([[41,44],[51,47],[57,47]],ink,3);
  line(47,46,58,47,hide[4]);
  // Hood and a warm glint on one cheek. No identity underneath the hood.
  disc(i,j,11,ink);
  fill([[i-10,j-4],[i-5,j-10],[i+3,j-10],[i+9,j-6],[i+12,j+2],[i+14,j+12],[i,j+16],[i-6,j+7]],flax[3]);
  fill([[i-9,j-4],[i-4,j-9],[i+4,j-8],[i+9,j-3],[i+1,j-5]],flax[5]);
  path([[i-9,j-4],[i-4,j-9],[i+3,j-10],[i+9,j-5],[i+13,j+7]],flax[7]);
  fill([[i-11,j+2],[i-10,j-2],[i-6,j-3],[i-1,j],[i+3,j+7],[i-3,j+8],[i-8,j+7]],ink);
  fill([[i-8,j+3],[i-3,j+2],[i-3,j+7],[i-7,j+8]],palm[3]);
  line(i-8,j+3,i-9,j+4,palm[6]);dot(i-6,j+2,palm[6]);
  path([[i-7,j-3],[i-1,j],[i+1,j+4],[i+7,j+7]],flax[5]);
  path([[i-6,j+9],[i-2,j+13],[i+12,j+12]],flax[1],3);
  const shoulder=[i+3,j+16], elbow=[[39,45],[33,45],[29,40],[25,39],[20,35]][k];
  const end=[[34,59],[26,53],[21,51],[13,44],[7,39]][k];
  path([shoulder,elbow,end],ink,11);path([shoulder,elbow,end],flax[3],8);
  path([shoulder,elbow,end].map(([x,y])=>[x-1,y-3]),flax[5],2);
  line(end[0]+4,end[1]-5,end[0]+7,end[1]+4,ink,3);
  line(end[0]+3,end[1]-5,end[0]+6,end[1]+4,flax[6]);
  const [u,v]=end;
  disc(u,v,4,ink);disc(u,v,3,palm[4]);line(u-3,v-1,u+1,v-2,palm[6]);
  if(k===4) {
    line(u-3,v,u-4,v+1,palm[3]);dot(u,v+2,palm[6]);
  }
}
for(let i=0;i<5;i++) {
  frame('liv'+i,102,84,g=>pilot(g,i));
  frame('guest'+i,80,78,g=>greeter(g,i));
}
function saveSheet(){
  const sheet=pixels(atlas.width,y+row);
  atlas.data.copy(sheet.data);
  writeFileSync(root+'.png',sheet.png());
  writeFileSync(root+'.json',JSON.stringify(frames,null,2)+'\n');
}



// A reverse angle. Only the listener's back is in the foreground. The
// red scarf or the pale braid gives a point of view without showing a face.
function shoulder(g,liv) {
  const {fill,path,line,rect,dot,curve}=g;
  const coat=liv?olive:iron;
  const locks=liv?hair:['100f1c','161221','23182a','352338','573348','86525a','db926b','ffc585'];
  const mantle=liv?olive:cloth;
  fill([[0,0],[51,0],[49,27],[44,38],[34,49],[38,64],[55,84],[78,95],[87,120],[88,150],[83,179],[0,179]],ink);
  fill([[0,99],[58,100],[84,130],[81,179],[0,179]],coat[1]);
  fill([[29,164],[77,138],[80,148],[58,151],[32,176]],coat[2]);
  fill([[65,154],[84,137],[84,144],[79,150],[62,159],[45,164]],coat[3]);
  path([[52,174],[65,167],[83,161],[82,173]],coat[4],2);
  for(let i=0;i<3;i++){
    const x=63+9*i,y=86+13*i;
    fill([[8,y+7],[46,y-10],[x,y-4],[x+7,y+6],[x+9,y+20],[58,y+14],[24,y+20],[15,y+24]],ink);
    fill([[17,y+7],[45,y-8],[x-2,y-4],[x+5,y+7],[x+7,y+17],[56,y+12],[23,y+18]],coat[2]);
    fill([[30,y+3],[50,y-6],[x-2,y-3],[x+6,y+13],[72,y+11],[57,y+5]],coat[3]);
    path([[29,y+15],[53,y+10],[x+6,y+16]],coat[5]);
    path([[x-4,y-4],[x+3,y+4],[x+7,y+16]],gold[6-i]);
    path([[48,y-7],[x-3,y-4],[x+2,y+3]],coat[6]);
    line(x-1,y-3,x+3,y+5,gold[7]);
    pin(g,x-3,y+11);
  }
  fill([[0,51],[34,50],[59,58],[70,77],[68,84],[56,83],[44,88],[58,91],[37,105],[0,122]],ink);
  fill([[0,55],[34,52],[58,60],[68,77],[65,82],[53,81],[38,89],[54,91],[24,104],[0,119]],mantle[2]);
  fill([[0,64],[24,53],[56,60],[65,74],[43,68],[20,72],[9,83]],mantle[4]);
  fill([[0,85],[17,86],[42,78],[58,80],[26,95],[0,101]],mantle[3]);
  path([[29,52],[56,59],[65,71],[68,80]],mantle[6],2);
  path([[20,73],[37,63],[52,65],[64,72]],mantle[5],2);
  path([[7,100],[30,90],[53,82]],mantle[5]);
  fill([[0,0],[49,0],[44,23],[32,41],[33,47],[21,54],[4,74],[0,76]],locks[1]);
  for(let n=0;n<7;n++) {
    const x=45-n*7, y=n*3;
    const p=curve([x,-1],[x+3,12+y],[x-18,42+y]);
    path(p,locks[1],8);path(p,locks[liv?4:3],5);
    path(p.slice(4,18),locks[liv?5:4],2);
    path(p.slice(2,9),locks[liv?6:5]);
    path(p.slice(13,19).map(([x,y])=>[x+2,y]),locks[liv?7:4]);
  }
  path([[50,0],[49,16],[45,27],[39,35],[33,48]],locks[6]);
  if(liv){
    for(let i=6;i>=0;i--) {
      const x=21+Math.round(Math.sin(.74*i)*9),y=39+18*i;
      fill([[x-20,y-5],[x+1,y-15],[x+21,y-11],[x+22,y+6],[x+4,y+18],[x-16,y+13]],ink);
      fill([[x-18,y-5],[x+2,y-13],[x+19,y-9],[x+20,y+6],[x+1,y+15],[x-13,y+10]],hair[2]);
      fill([[x-14,y-3],[x-3,y-11],[x+9,y+5],[x-2,y+11]],hair[4]);
      fill([[x-4,y+9],[x+7,y-6],[x+18,y-8],[x+16,y+1],[x+2,y+13]],hair[4]);
      path([[x+1,y+8],[x+10,y-4],[x+19,y-7]],hair[6],2);
      path([[x+16,y-9],[x+20,y-6],[x+20,y+1],[x+15,y+6]],hair[7]);
      path([[x-9,y-8],[x-1,y-1],[x+2,y+5]],hair[5]);
      line(x+4,y+9,x+16,y-3,hair[5]);
    }
  } else {
    path(curve([36,21],[7,60],[15,96]),locks[0],6);
    path(curve([35,21],[8,54],[12,81]),locks[4],2);
    path(curve([29,39],[57,2],[64,5]),locks[0],2);
    path(curve([62,5],[59,40],[45,42]),locks[5]);
    path(curve([44,29],[28,62],[12,66]),locks[2],3);
    dot(43,31,locks[7]);rect(48,3,1,6,locks[7]);
  }
}
frame('listener',92,180,g=>shoulder(g,false));
frame('braid',92,180,g=>shoulder(g,true));
saveSheet();
