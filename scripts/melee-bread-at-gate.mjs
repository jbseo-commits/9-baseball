// A quiet exchange at the gate. Pixels are painted at the final scale.
// node scripts/melee-bread-at-gate.mjs
import { writeFileSync } from 'node:fs';
import { hash, pixels } from './lib/melee-pixels.mjs';

const root = 'assets/melee/prologue/bread-at-gate';
const atlas = pixels(768,768);
const frames = {};
const ink = '1a1218';
const night = '0f1120';
const iron = [ink,'181928','292a3a','404054','586071','81929a','a5b3af','e1d7b7','fff0bd'];
const gold = [ink,'34202a','603931','935935','bf7c40','e3a854','faca77','fff1bb'];
const hide = [ink,'2a1c25','49303a','664340','986042','c68a5c','efb670'];
const palm = [ink,'452430','753b37','a65b43','cc8155','e9a369','ffce88','ffe3ac'];
const wool = [ink,'291d2c','482531','743537','9a4a36','ba673f','d28d4c','ffc572'];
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

// Bakery sleeve at the left of frame. The four fingers separate as the
// loaf tips. The thumb stays behind it, pointing up from the far side.
function mother(g,t) {
  const {fill,path,line,rect,dot}=g;
  const P=palm, W=wool;
  const thumb= -Math.round(7*t);
  path([[85,50],[110,42],[119,30],[128,28+thumb]],ink,11);
  path([[85,50],[111,42],[119,30],[128,28+thumb]],P[3],8);
  path([[111,39],[118,28],[127,25+thumb]],P[5],4);
  line(119,27,126,24+thumb,P[7]);
  // Far fingers in shadow come forward out of the palm.
  for(const [x,y,d,k] of [[165,34,-4,7],[171,40,0,8],[166,48,4,8],[154,54,6,7]]){
    const p=[[117,y+10],[140,y+8],[x-8,y+4+d*t],[x,y+d*t]];
    path(p,ink,k+2);path(p,P[2],k);path(p.map(([u,v])=>[u,v-1]),P[x===171?5:4],k-3);
    line(x-6,y+1+d*t,x,y-2+d*t,P[6]);
    line(x-13,y+3+d*t,x-11,y+5+d*t,P[1]);
    dot(x-11,y+2+d*t,P[5]);
  }
  fill([[65,53],[98,38],[111,38],[125,41],[141,39],[153,47],[146,57],[131,64],[109,65],[80,78]],ink);
  fill([[67,53],[99,40],[108,39],[129,43],[141,41],[149,48],[144,55],[127,62],[109,62],[79,74]],P[3]);
  fill([[80,55],[101,40],[109,40],[125,43],[140,41],[143,46],[126,52],[112,52],[95,60]],P[5]);
  fill([[111,52],[123,54],[138,49],[133,54],[120,58],[105,58]],P[4]);
  path([[101,47],[111,46],[121,50]],P[3]);
  path([[108,44],[121,45],[129,42]],P[6]);
  path([[138,45],[147,43],[155,39]],P[5],3);
  path([[142,44],[146,42],[151,42]],P[7]);
  path([[130,54],[142,51],[149,46]],P[2]);
  path([[120,60],[130,60],[143,55]],P[2]);
  line(127,47,135,42,P[3]);line(118,56,124,55,P[3]);
  for(let i=0;i<3;i++)line(91+i*5,49-i,97+i*5,57-i,P[3]);
  fill([[0,53],[24,45],[43,44],[60,35],[70,36],[87,34],[104,50],[112,69],[85,84],[68,93],[39,100],[0,100]],ink);
  fill([[0,56],[26,47],[45,45],[65,37],[82,40],[97,56],[100,69],[73,83],[67,91],[29,99],[0,99]],W[2]);
  fill([[0,56],[31,47],[49,45],[60,37],[72,38],[84,51],[55,51],[45,63],[9,77],[0,77]],W[4]);
  fill([[1,57],[32,47],[50,44],[40,50],[51,49],[35,55],[17,56],[0,66]],W[6]);
  fill([[31,53],[68,42],[64,47],[39,63],[50,51]],W[5]);
  fill([[0,84],[59,57],[65,62],[24,83],[4,86],[16,79]],W[3]);
  fill([[36,99],[65,70],[82,67],[54,83],[67,79],[56,90]],W[3]);
  path([[0,55],[26,47],[43,45],[60,36],[68,37]],W[7]);
  path([[47,46],[35,53],[29,59]],W[2]);
  path([[43,65],[63,55],[57,62]],W[6]);
  fill([[5,68],[29,60],[36,74],[13,85]],W[2]);
  fill([[7,70],[28,62],[34,73],[14,82]],W[5]);
  stitch(g,9,70,28,63,W[7],4);stitch(g,13,81,33,73,W[6],5);
  // Warm brass turn-back, a mended hem and two tiny ears of wheat.
  fill([[57,36],[71,31],[80,32],[94,41],[108,61],[109,72],[90,84],[85,72],[72,52]],ink);
  fill([[60,37],[72,33],[80,34],[93,43],[106,63],[107,70],[92,80],[85,65],[72,47]],W[3]);
  fill([[61,37],[72,33],[79,34],[91,42],[88,44],[75,38]],W[5]);
  path([[61,37],[73,34],[80,35],[87,40]],gold[6]);
  path([[72,47],[86,65],[92,80]],gold[4]);
  path([[87,41],[97,55],[101,62],[104,72]],gold[4],3);
  path([[87,40],[96,54],[99,60]],gold[6]);
  stitch(g,77,42,95,70,gold[5],7);
  for(const [x,y] of [[74,42],[84,55],[94,69]]) {
    path([[x-2,y+1],[x+1,y],[x+3,y+1]],gold[5]);
    line(x+1,y,x+1,y-3,gold[6]);
  }
  rect(80,35,2,2,gold[7]);
}
for(let i=0;i<4;i++)frame('baker'+i,180,100,g=>mother(g,i/3));

// The sentry is still on duty. The plates run over the knuckles of the
// reaching hand. The palm and the undersides of the fingers are leather.
function sentryHand(g,t) {
  const {fill,path,line,disc,dot}=g;
  const S=iron;
  for(const [x,y,dy] of [[32,52,8],[21,51,4],[12,46,2],[14,35,-2]]){
    const u=Math.round(dy*t), a=18-Math.round(t*4);
    const bones=[[83,y+17],[46,y+3+u],[x+a,y+u],[x+5,y-6+u],[x,y-7+u]];
    path(bones,ink,13);path(bones,hide[2],10);path(bones.map(([u,v])=>[u,v+2]),S[2],6);
    path([[x,y-9+u],[x+6,y-9+u],[x+a,y-3+u],[46,y+u],[80,y+12]],hide[5]);
    fill([[x,y-7+u],[x+4,y-3+u],[x+13,y+2+u],[x+9,y+4+u],[x+1,y+u],[x-3,y-5+u]],S[3]);
    line(x-2,y-6+u,x+4,y+u,S[6]);
    line(x+9,y-7+u,x+4,y-1+u,ink);
    path([[x+a,y+4+u],[x+a+2,y+u],[x+a+9,y+1+u]],S[5]);
    line(x+a+1,y+u,x+a+6,y+1+u,S[7]);
    line(x+a-2,y+4+u,x+a,y-1+u,S[1]);
  }
  fill([[45,34],[67,31],[78,35],[102,41],[116,60],[106,81],[81,76],[60,75],[31,63],[24,52]],ink);
  fill([[45,36],[67,33],[82,38],[100,43],[106,63],[101,76],[61,73],[35,63],[27,54]],hide[2]);
  fill([[45,36],[67,33],[82,38],[94,45],[71,54],[57,50],[47,52],[30,45]],hide[3]);
  path([[34,39],[49,35],[64,34],[72,37]],hide[5]);
  path([[41,46],[59,44],[68,48]],hide[4]);
  path([[40,53],[55,61],[66,62]],ink);
  line(40,55,61,64,hide[4]);
  fill([[60,70],[86,58],[107,59],[110,74],[93,78],[74,77]],S[1]);
  path([[60,71],[86,58],[106,60]],S[4]);line(66,70,74,66,S[7]);
  const tip=24-Math.round(t*7);
  path([[83,52],[62,40],[52,29],[36,tip]],ink,18);
  path([[84,52],[62,40],[51,29],[36,tip]],hide[3],14);
  fill([[29,tip],[29,tip-5],[35,tip-9],[51,19],[60,26],[54,32],[39,tip+5]],ink);
  fill([[30,tip],[30,tip-4],[35,tip-7],[49,20],[57,26],[51,30],[39,tip+3]],S[3]);
  fill([[30,tip],[33,tip-5],[38,tip-6],[47,20],[43,23],[36,tip-1]],S[5]);
  path([[31,tip-3],[35,tip-6],[40,tip-5],[46,19]],S[7]);
  line(50,20,46,27,S[1]);
  fill([[57,22],[68,30],[81,33],[87,46],[66,47],[50,32]],ink);
  fill([[58,25],[67,32],[80,35],[84,43],[68,46],[52,32]],S[3]);
  path([[54,33],[58,26],[66,32],[78,35]],S[6]);
  line(57,27,60,28,S[8]);rivet(g,64,37);
  // Vambrace, stepped flexible lames and an incised brass spine.
  fill([[81,33],[113,26],[137,24],[151,28],[179,30],[179,99],[142,99],[118,85],[96,84],[76,79],[83,62]],ink);
  fill([[83,35],[117,28],[142,26],[179,32],[179,99],[148,99],[119,82],[80,77],[85,61]],S[2]);
  for(let j=0;j<3;j++){
    const x=80+j*12, y=35-j*3;
    fill([[x,y],[x+12,y-3],[x+18,53],[x+10,74+j*3],[x-4,78+j],[x+5,54]],ink);
    fill([[x+2,y+1],[x+11,y],[x+16,54],[x+9,72+j*3],[x-1,75+j],[x+7,54]],S[3]);
    fill([[x+3,y+1],[x+10,y+1],[x+14,45],[x+8,48]],S[5]);
    line(x+3,y+2,x+9,y,S[7]);line(x+1,y,x+5,48,S[6]);
    line(x+6,55,x+2,68,S[5]);line(x+8,60,x+7,65,S[2]);
    rivet(g,x+11,50);
  }
  fill([[109,26],[122,21],[153,17],[179,20],[179,98],[152,95],[121,79],[125,55]],ink);
  fill([[111,27],[123,23],[154,19],[179,22],[179,92],[149,87],[124,78],[127,53]],S[2]);
  fill([[112,27],[126,24],[155,19],[179,22],[179,43],[150,46],[129,55]],S[4]);
  fill([[117,26],[151,21],[179,24],[179,28],[143,29],[122,40]],S[6]);
  fill([[128,59],[161,46],[179,44],[179,62],[147,62],[133,70]],S[3]);
  path([[112,26],[152,19],[179,22]],gold[5]);
  path([[121,26],[144,23],[141,26],[157,24]],S[7]);
  path([[127,55],[151,45],[179,42]],ink,3);
  path([[127,54],[150,44],[179,41]],gold[4]);
  path([[113,27],[126,54],[123,79]],gold[4],4);
  path([[112,26],[125,53],[122,76]],gold[6]);
  line(111,26,118,40,gold[7]);
  rivet(g,125,55);rivet(g,163,45);
  for(const [x,y,z] of [[136,30,6],[150,25,5],[157,32,4],[133,38,5],[173,49,3]]){
    line(x,y,x+4,y-4,S[z]);line(x+2,y,x+4,y-2,S[z-2]);
  }
  dot(139,24,S[8]);disc(171,24,1,S[8]);
}
for(let i=0;i<4;i++)frame('sentry'+i,180,100,g=>sentryHand(g,i/3));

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
// Bronze gate bell seen from below. Interrupted rays in the casting and a
// chisel mark on the lip connect this bell to the ridges on the loaf.
frame('bronze',104,112,g=>{
  const {rect,line,dot,path,fill,disc}=g;
  const c=[ink,'211b26','382632','51383a','7d5242','a46e48','d2975a','eec584','ffe4a6'];
  const w=y=>y<13 ? 11 : y<20 ? 12+Math.round(15*Math.sqrt(1-((y-19)/7)**2))
    : y<26 ? 28 : y<32 ? 26 : y<79 ? 25+Math.round(12*((y-32)/47)**2)
    : y<84 ? 38 : y<90 ? 37+(y-84)*2 : 49;
  for(let y=0;y<98;y++){
    const radius=w(y);
    for(let x=-radius;x<=radius;x++){
      const q=x/radius, u=hash(x,y);
      let a=q<-.89?3:q<-.80?6:q<-.57?5:q<-.44?6:q<-.36?5:q<-.10?4:q<.18?3:q<.65?2:q<.90?1:3;
      const h=y-Math.round((1-q*q)*5);
      if([5,15,18,26,34,62,65,72,84,88].includes(h))a-=2;
      if([4,16,19,25,33,61,64,71,82,83,87].includes(h))a+=2;
      if(h>35&&h<60&&(((x+55+Math.floor(h/2))%14===0)||((x-55-Math.floor(h/2))%14===0)))a+=1;
      if(h>66 && h<71 && (x%8===0||x%8===2))a+=1;
      if(u>94) a+=1; else if(u<10) a-=1;
      dot(x+52,y,Math.abs(x)>=radius-1 ? ink : c[Math.max(1,Math.min(8,a))]);
    }
  }
  for(const [x,y] of [[51,56],[30,53],[74,53]]){
    const light=x===30;
    const lo=light?3:1;
    const points=[[x,y-14],[x+8,y],[x,y+10],[x-8,y],[x,y-14]];
    path(points,c[lo-1],3);path(points,c[lo+2]);
    path([[x-6,y-2],[x,y-13],[x+4,y-6]],c[lo+4]);
    line(x,y-6,x,y+4,c[lo+1],2);disc(x,y,2,c[lo+3]);dot(x-1,y-1,c[lo+5]);
  }
  for(let x=-49;x<=49;x++){
    const d=Math.round(Math.sqrt(Math.max(0,1-(x/49)**2))*8);
    rect(x+52,95-d,1,d*2+1,c[0]);
    if(d>1)rect(x+52,96-d,1,d*2-2,c[2]);
    if(d>2)rect(x+52,96-d,1,d*2-4,c[1]);
    dot(x+52,94-d,c[x<0?7:5]);
    if(x<-5)dot(x+52,93-d,c[x<-28?8:5]);
  }
  rect(49,91,6,12,c[0]);disc(52,103,7,c[0]);disc(52,103,5,c[3]);disc(50,101,3,c[5]);
  line(48,101,51,99,c[7]);
  fill([[75,85],[81,79],[91,86],[84,84],[81,89],[84,92],[79,92]],c[2]);
  path([[78,82],[82,84],[79,87],[80,91]],ink,2);
  path([[83,84],[81,88],[82,92]],c[6]);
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

// First person. Each entry describes the two finger joints and the tip,
// from the little finger to the index. Curling happens from the outside in.
// No weapon, face or heraldry before a fighter has been chosen.
const phalanges=[
  [[35,62,28,46,21,34],[37,58,31,43,25,32],[41,57,38,43,36,39],[43,58,46,51,48,54],[45,58,50,62,52,70],[46,62,51,70,53,76],[47,64,52,72,53,77]],
  [[56,46,52,27,49,14],[58,47,56,27,53,14],[59,45,58,26,57,12],[61,42,61,29,61,25],[62,42,64,40,64,52],[64,46,66,54,67,66],[64,51,66,61,68,72]],
  [[78,39,77,19,76,7],[79,40,79,20,78,6],[80,40,82,19,83,6],[81,40,84,22,85,12],[82,40,85,27,86,25],[83,40,86,40,85,53],[84,46,85,57,84,71]],
  [[102,45,107,27,111,16],[102,47,109,29,113,19],[105,44,111,26,117,17],[105,41,111,24,115,15],[106,40,111,26,114,23],[106,40,110,34,106,44],[106,45,104,54,101,67]],
];
function wake(g,k) {
  const {line,fill,path,disc,dot}=g;
  const le=[ink,'1b1a28','302934','4e3c41','755457','946c5d','bf8d69','e5b68b'];
  const rain=['192334','2a394b','465870','6e8596','99b9bf','e4e7ce'];
  fill([[53,108],[101,101],[123,153],[48,153]],ink);
  fill([[56,105],[98,101],[114,153],[51,153]],le[2]);
  fill([[35,77],[47,64],[64,60],[77,50],[102,55],[117,69],[122,103],[102,127],[73,133],[53,124]],ink);
  fill([[37,78],[48,66],[62,65],[80,54],[101,57],[112,69],[118,101],[97,123],[72,130],[55,122]],le[3]);
  fill([[39,76],[54,68],[68,72],[95,68],[105,79],[91,82],[70,95],[57,90]],le[4]);
  fill([[37,77],[60,90],[65,104],[80,124],[59,119]],le[2]);
  path([[45,82],[65,91],[88,86],[99,72]],le[1],2);
  path([[47,82],[61,87],[78,85]],le[5]);
  path([[52,101],[59,98],[68,99],[82,92]],le[1]);
  path([[55,106],[63,101],[71,101]],le[4]);
  path([[69,116],[77,103],[85,99],[94,86]],le[2],2);
  path([[77,114],[82,104],[96,99]],le[4]);
  line(40,89,50,111,rain[2]);line(42,93,48,103,rain[4]);
  const base=[[46,80],[62,68],[80,65],[99,68]];
  const size=[13,16,17,16];
  for(let j=0;j<4;j++){
    const [x,y,r,s,u,v]=phalanges[j][k];
    const [a,b]=base[j];
    const d=size[j];
    const folded=v>=y-1;
    const chain=[[a,b],[x,y],[r,s],[u,v]];
    path(chain,ink,d+2);path(chain,le[2],d-1);
    path(chain.map(([i,h])=>[i-2,h-1]),le[3],d-6);
    path([[a-5,b-2],[x-d/2+2,y-2],[r-d/2+2,s],[u-d/2+2,v]],rain[2],2);
    line(x-d/2+1,y+2,x-d/2+2,y-3,rain[4]);
    path([[x-6,y],[x,y+2],[x+5,y+1]],le[1]);
    if(!folded) {
      path([[r-5,s],[r,s+1],[r+4,s-1]],le[1]);
      line(r-4,s-2,r+2,s-2,le[5]);
      line(x-4,y-2,x+1,y-1,le[5]);
      disc(u-1,v+1,3,le[4]);disc(u-2,v,2,le[5]);
      path([[u-6,v],[u-5,v-3],[u-2,v-6],[u+2,v-6]],rain[3]);
      line(u-3,v-5,u,v-6,rain[5]);
      line(x-4,y+6,a-4,b-5,le[4]);
      if(j===1)stitch(g,x+3,y+6,a+4,b-3,le[5],3);
    } else {
      const h=Math.min(y,s);
      path([[x-6,h-1],[x-4,h-6],[x+3,h-6],[x+6,h-2]],rain[3],2);
      line(x-3,h-6,x+2,h-6,rain[5]);
      path([[r-6,s],[u-6,v],[u-3,v+5],[u+4,v+5],[u+7,v-1]],ink);
      path([[u-4,v-4],[u-4,v+1],[u+1,v+2],[u+4,v-2]],le[4]);
      line(u-3,v-5,u+2,v-5,le[5]);
      line(u-5,v-3,u-5,v,le[6]);
    }
    line(x-4,y-4,x-1,y-5,rain[4]);
    dot(x-4,y-4,rain[5]);dot(x-3,y+7,rain[3]);
  }
  // Finger roots meet in one padded piece of hide. At full grip the
  // knuckles are in front of the palm, so cover the seams only when open.
  if(k < 3) {
    fill([[39,75],[47,67],[58,68],[66,61],[78,61],[85,59],[90,63],[100,61],[104,74],[82,80],[62,85],[48,83]],le[3]);
    fill([[40,76],[48,70],[60,72],[70,67],[91,68],[98,65],[92,72],[66,82],[51,81]],le[4]);
    path([[46,72],[54,74],[64,71],[70,69],[78,70],[91,66]],le[5]);
    path([[42,78],[57,83],[67,82]],le[5]);
    path([[57,67],[66,68],[70,65]],le[2]);
    path([[78,63],[86,66],[91,62]],le[2]);
    path([[45,83],[66,91],[88,86],[99,74]],le[2],2);
    line(63,90,82,86,le[1]);
    line(49,77,54,79,le[6]);
    stitch(g,54,84,69,87,le[6],4);
  }
  // Thumb moves last, locking across the folded fingers.
  const [x,y,u,v]=[[128,82,145,59],[129,80,144,58],[128,78,143,55],[127,76,141,52],[125,77,134,52],[119,76,114,56],[103,79,81,69]][k];
  path([[98,104],[x,y],[u,v]],ink,23);
  path([[98,104],[x,y],[u,v]],le[3],20);
  path([[98,103],[x-4,y-1],[u-2,v-2]],le[4],11);
  path([[94,108],[x+4,y+3],[u+6,v+2]],le[2],6);
  path([[87,102],[x-10,y-3],[u-8,v-4]],rain[2],2);
  path([[u-8,v-4],[u-3,v-9],[u+3,v-9]],rain[4],2);
  line(u-4,v-9,u,v-9,rain[5]);
  line(x-7,y-2,x-1,y+4,le[2]);
  line(x+2,y+5,x+7,y+5,le[4]);
  fill([[76,118],[88,96],[102,87],[114,94],[103,116],[97,122],[83,124]],le[3]);
  path([[78,118],[92,102],[103,99]],le[4],3);
  path([[92,108],[102,105],[115,93]],le[2],2);
  // Wet cloth binding and cuff.
  fill([[43,119],[56,116],[79,123],[112,112],[125,143],[129,153],[39,153]],ink);
  fill([[47,122],[56,119],[81,126],[110,115],[123,151],[44,151]],rain[1]);
  fill([[47,123],[58,120],[73,126],[55,133],[44,147]],rain[2]);
  path([[44,137],[80,128],[112,114]],ink,4);
  path([[45,136],[80,127],[111,114]],rain[3],2);
  path([[47,122],[57,118],[72,123]],rain[4],2);
  path([[46,143],[88,135],[114,124]],rain[0],4);
  path([[49,142],[88,133],[112,124]],rain[2],2);
  path([[49,142],[65,139]],rain[4]);
  path([[73,145],[100,137],[119,129]],rain[3],2);
  path([[47,126],[67,132],[77,150]],ink,9);
  path([[47,126],[67,132],[77,150]],le[2],6);
  path([[47,124],[69,131],[78,149]],le[5]);
  stitch(g,48,126,67,133,le[6],5);
  rivet(g,67,133);
  line(73,134,75,141,le[5]);
  for(let i=0;i<4;i++) {
    const a=58+hash(i,5)%39,b=93+hash(i,23)%23;
    line(a,b,a-1,b+3,rain[3]);dot(a,b+3,rain[5]);dot(a-1,b+4,le[1]);
  }
}
for(let k=0;k<7;k++) frame('wake'+k,164,152,g=>wake(g,k));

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
  const height=cy+row;
  const out=pixels(atlas.width,height);
  atlas.data.copy(out.data);
  writeFileSync(root+'.png',out.png());
  writeFileSync(root+'.json',JSON.stringify(frames,null,2)+'\n');
}
exportAtlas();
