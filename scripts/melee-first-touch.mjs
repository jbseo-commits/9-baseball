// At arm's reach after the third crossing. 1 unit = 1 final pixel.
// The boat, the oar and the quay. The people are painted afterwards:
// node scripts/melee-first-touch.mjs, then quay.py and oath.py in docs/melee/pixel-redraw/faces.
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
function saveSheet(){
  const sheet=pixels(atlas.width,y+row);
  atlas.data.copy(sheet.data);
  writeFileSync(root+'.png',sheet.png());
  writeFileSync(root+'.json',JSON.stringify(frames,null,2)+'\n');
}
saveSheet();
