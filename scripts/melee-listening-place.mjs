// One light per story: a door cracked open in the rain, an empty boat at dusk.
// node scripts/melee-listening-place.mjs
import { writeFileSync } from 'node:fs';
import { pixels, hash } from './lib/melee-pixels.mjs';
import { ink, gilt, iron, red, listener } from './lib/melee-listeners.mjs';

const file='assets/melee/prologue/listening-place';
const dark='0c0f18';
const blue=[dark,'131927','1e2735','2a3849','435469','657888','90a1a1','cfcdac'];
const oak=[ink,'221922','33212a','462a30','673a35','935337','ca7a43','ffb854'];
const stone=[dark,'171726','292534','443746','63505a','8f685d','c18760','f9b66c'];
const lake=[dark,'101c2d','1c2f41','2d4758','476679','6d8691','98a5a0','d1ba90'];
const dusk=[dark,'191829','31233a','543246','844548','b2624f','e4865b','ffbd71'];
const light=[ink,'561e23','8b3325','cb5228','ed7f38','ffa84e','ffd377','fff9c3'];

function pin(g,x,y,r,p=gilt) {
  const {dot,disc,line}=g;
  disc(x,y,r,ink);
  disc(x,y,r-1,p[2]);
  disc(x-1,y-1,r-2,p[4]);
  line(x-r+2,y-1,x-1,y-r+2,p[5]);
  dot(x-1,y-r+2,p[7]);
  dot(x+1,y+1,p[3]);
}

function wicket(g) {
  const {width:w,height:h,dot,line,fill,path,rect,curve}=g;
  rect(0,0,w,h,dark);
  // Curved lines of the receding, rain-soaked wall.
  for(let j=0;j<24;j++) {
    const y=j*21-12;
    for(let i=-1;i<=7;i++){
      const x=i*43+(j%2)*21;
      const d=hash(i,j)%4, p=blue;
      fill([[x,y+d],[x+39,y+1],[x+42,y+6],[x+41,y+18],[x+3,y+20],[x,y+15]],p[1+d%2]);
      line(x+4,y+d,x+37,y+1,p[2]);
      for(let k=0;k<9;k++){
        const u=x+4+hash(k,j+7*i)%30,v=y+4+hash(k+j,i)%14;
        line(u,v,u+hash(u,v)%8,v-1,p[1+(k%3===0?2:1)]);
      }
    }
  }
  // Stone jamb, its outer edge catching the last cold sky.
  for (const x of [97,123,145,163]) {
    rect(x,0,19,h,dark);
    rect(x+1,0,16,h,blue[2]);
    rect(x+3,0,6,h,blue[3]);
    rect(x+7,0,5,h,blue[4]);
    for(let y=0;y<h;y++){
      const q=hash(x,y);
      if(q<60)rect(x+8,y,3,1,blue[5]);
      if(q<16)rect(x+8,y,q%4+2,1,blue[6]);
      if(q%8===0)rect(x+4,y,2,q%27,blue[2]);
      if(y%41===10)rect(x-2,y,22,2,dark);
    }
  }
  // The door is tall even at the widest crop. The joint falls at x=325.
  for (let j=0;j<10;j++) {
    const x=177+49*j+(j>2?3:0);
    const warm=j===2||j===3;
    const p=warm?oak:stone;
    rect(x-2,0,52,h,ink);
    rect(x,0,46,h,p[warm?3:2]);
    rect(x,0,3,h,p[warm?5:3]);
    rect(x+4,0,4,h,p[2]);
    rect(x+43,0,3,h,p[1]);
    for (let i=0;i<70;i++){
      const u=x+1+hash(i,j+1)%40,v=hash(i,31+j)*4,d=3+hash(j+12,i)%39;
      const k=hash(u,v);
      path([[u,v],[u,v+d],[u+2,v+d+4],[u+2,v+d+11]],p[k<28?(warm?4:3):k<60?1:2]);
      if (i%3===0)line(u+1,v+3,u+1,v+8,p[warm?5:4]);
      if (k%9===0)dot(u-1,v,p[5]);
    }
    for(let i=0;i<5;i++) {
      const u=x+11+hash(i,j)%21,v=18+79*i+hash(j,i)%24;
      path([[u,v-12],[u-3,v-7],[u-3,v],[u,v+12],[u+4,v+18]],p[1]);
      path([[u+2,v-19],[u+4,v-4],[u+2,v+3],[u+1,v+9]],p[1]);
      dot(u,v,p[5]);
      line(u+1,v-1,u,v-6,p[2]);
    }
  }
  // Direct lamplight through the slit and broken specular reflections.
  for(let y=0;y<h;y++) {
    const k=hash(1,y>>2), lit=y>90&&y<260;
    rect(320,y,9,1,oak[4]);
    rect(322,y,6,1,light[lit?4:2]);
    rect(323,y,3+k%3,1,light[lit?6:4]);
    rect(325,y,1+k%2,1,light[lit?7:6]);
    dot(319-k%3,y,oak[5]);
    if(k%5===0)rect(330,y,2,1,gilt[4]);
  }
  for(const [x,y,r] of [[163,100,157],[165,279,154],[331,164,247],[330,332,200]]) {
    fill([[x,y],[x+r-22,y+1],[x+r,y+15],[x+r-20,y+31],[x,y+32]],ink);
    fill([[x+1,y+2],[x+r-24,y+3],[x+r-5,y+15],[x+r-23,y+27],[x+1,y+28]],iron[2]);
    line(x+1,y+2,x+r-24,y+2,iron[4]);
    line(x+3,y+5,x+r-20,y+5,iron[3]);
    for(let i=1;i<r-21;i+=38)pin(g,x+i+11,y+14,6,i===115?gilt:iron);
    for(let i=1;i<r-28;i+=3){
      const f=hash(i,y);
      if(f<32)rect(x+i,y+2,3+f%6,1,iron[5]);
      if(f<53)line(x+i,y+6,x+i-3,y+10,iron[1]);
      if(f%5===1)dot(x+i,y+11+f%9,oak[4]);
    }
  }
  // Lock and plate. Keep the long shadows on the timber.
  const x=286,y=194;
  for (const [d,c] of [[0,ink],[2,gilt[2]],[4,gilt[4]],[5,iron[1]],[7,iron[2]]]) {
    fill([[x-29+d,y-10],[x,y-39+d],[x+30-d,y-10],[x+26-d,y+14],[x,y+41-d],[x-28+d,y+14]],c);
  }
  path([[x-26,y-10],[x,y-36],[x+18,y-20]],gilt[5]);
  path([[x-22,y-10],[x,y-31],[x+9,y-22]],iron[4]);
  path([[309,210],[286,233],[276,223]],gilt[3]);
  for(const [u,v] of [[269,191],[302,191],[286,170],[286,219]]) pin(g,u,v,4);
  // Mottled iron gathered around the bolt.
  for(let i=0;i<32;i++) {
    const u=270+hash(8,i)%33,v=181+hash(5,i)%30;
    dot(u,v,iron[i%4===0?4:1]);
  }
  // Broken sequence of nail heads around the frame.
  for(let y=9;y<h;y+=47) {
    pin(g,201,y,4,iron);
    dot(198,y-2,blue[6]);
    line(202,y+6,202,y+17,ink);
  }
  for(let j=0;j<7;j++){
    const u=376+j*39;
    path(curve([u,230+j*11],[u+10,278+j*9],[u+17,281+j*7]),iron[1],6);
    path(curve([u-1,231+j*11],[u+8,276+j*9],[u+17,281+j*7]),iron[3],2);
  }
}

function ring(g,n) {
  const {path,line,rect,curve,fill}=g;
  const d=[0,1,3,2,0,-1][n];
  const arc=curve([14+d,35],[21,5],[51,17])
    .concat(curve([51,17],[75+d,30],[53+d,58]))
    .concat(curve([53+d,58],[13+d,74],[14+d,35]));
  path(arc.map(([x,y])=>[x-5,y+6]),ink,14);
  path(arc,ink,14);
  path(arc,gilt[1],10);
  path(arc.slice(1,29),gilt[4],7);
  path(arc.slice(23,51),gilt[3],5);
  path(arc.slice(47,72),gilt[4],5);
  path(arc.slice(2,20),gilt[5],4);
  path(arc.slice(4,16),gilt[6],2);
  path(arc.slice(11,15),gilt[7]);
  path(arc.slice(22,37).map(([x,y])=>[x+2,y-2]),gilt[5],2);
  path(arc.slice(30,37).map(([x,y])=>[x+3,y]),gilt[7]);
  path(arc.slice(48,67),gilt[5],3);
  path(arc.slice(57,63),gilt[6]);
  path(arc.slice(64,70).map(([x,y])=>[x+1,y-2]),gilt[2]);
  rect(28,1,19,26,ink);
  rect(30,2,15,22,iron[2]);
  rect(30,2,4,21,iron[4]);
  line(31,2,43,2,iron[6]);
  line(31,4,31,13,iron[5]);
  pin(g,37,12,6);
  // A drop breaks loose from the lower edge. The ring passes through
  // the rest angle again before the cloth has finished swinging.
  const drip=[56,57,59,63,71,87][n];
  line(46+d,drip,46+d,drip+2,blue[5]);
  g.dot(46+d,drip+2,blue[7]);
  const tail=d*2+[0,-3,-4,0,3,2][n];
  // A scrap of red cloth follows the brass, not the gauntlet.
  fill([[24+d,55],[35+d,56],[28+d,77],[13+tail,93],[15+tail,86],[8+tail,90]],ink);
  fill([[25+d,57],[33+d,57],[27+d,75],[17+tail,88],[22+d,76],[11+tail,87]],red[3]);
  path([[28+d,57],[26+d,70],[14+tail,83]],red[5],2);
  path([[30+d,57],[27+d,71],[15+tail,86]],red[4]);
  line(22+d,53,19+d,65,ink,6);
  line(23+d,53,20+d,64,red[3],5);
  line(23+d,53,20+d,62,red[6]);
}

// Off-hand bracer from the elbow. The fingers pull back while the wrist
// hinges about a fixed point at (25,148), on the edge of the frame.
function knuckles(g,n) {
  const {path,fill,curve,line,dot}=g;
  const dx=[-9,-3,0,-1,-4,-8][n],dy=[-6,-4,0,2,1,-2][n];
  const x=105+dx,y=12+dy;
  fill([[0,149],[0,112],[x+4,y+26],[x+32,y+48],[74,135],[52,157],[0,159]],ink);
  fill([[0,146],[2,120],[x+7,y+31],[x+28,y+43],[69,134],[30,156]],iron[2]);
  for(let i=3;i>=0;i--){
    const a=Math.round(43+16*i+dx*(.25+.18*i)),b=99-i*15+Math.round(dy*(.25+.18*i));
    fill([[a-22,b+3],[a+2,b-13],[a+13,b-12],[a+37,b+13],[a+20,b+39],[a-9,b+35],[a-27,b+15]],ink);
    fill([[a-20,b+5],[a+2,b-11],[a+12,b-10],[a+34,b+13],[a+19,b+35],[a-8,b+33],[a-24,b+15]],iron[2]);
    fill([[a-10,b-1],[a+6,b-10],[a+14,b-7],[a+18,b+9],[a+11,b+22],[a-4,b+17]],iron[3]);
    fill([[a-20,b+6],[a+2,b-10],[a+8,b-10],[a+7,b-5],[a-12,b+7]],iron[4]);
    path([[a-21,b+6],[a+1,b-11],[a+12,b-10],[a+34,b+14]],iron[5],2);
    path([[a-16,b+2],[a+1,b-11],[a+6,b-11]],iron[7]);
    path([[a+18,b-3],[a+31,b+10],[a+31,b+15]],gilt[5]);
    path([[a-18,b+10],[a-10,b+5],[a-3,b+5]],iron[3]);
    path([[a-21,b+13],[a-7,b+3],[a+4,b+5]],iron[4]);
    line(a-8,b+4,a+2,b,iron[6]);
    pin(g,a+19,b+13,4);
  }
  // The reflected red of the scarf catches on the cuff.
  const cuff=curve([x-29,y+42],[x+1,y+31],[x+28,y+65]);
  path(cuff,ink,14);
  path(cuff,red[2],10);
  path(cuff.slice(2,22),red[4],6);
  path(cuff.slice(3,14),red[6],2);
  path(cuff.slice(16,22),red[5],2);
  path(cuff.slice(10,22).map(([u,v])=>[u+3,v-3]),gilt[5]);
  // Curl before touching the door.
  fill([[x-17,y+34],[x-8,y+10],[x+11,y],[x+38,y+8],[x+40,y+36],[x+17,y+53],[x+9,y+52]],ink);
  fill([[x-15,y+34],[x-5,y+11],[x+11,y+1],[x+32,y+9],[x+36,y+33],[x+14,y+51]],oak[2]);
  path([[x-14,y+28],[x-4,y+8],[x+12,y+1],[x+21,y+5]],oak[4],3);
  for(let i=3;i>=0;i--) {
    const a=x+18+i*2-Math.max(i-1,0)*7,b=y+i*10-3;
    const p=oak;
    fill([[a-9,b+3],[a+5,b-1],[a+20,b+3],[a+24,b+9],[a+20,b+16],[a-7,b+17],[a-12,b+10]],ink);
    fill([[a-8,b+4],[a+5,b+1],[a+19,b+4],[a+22,b+9],[a+18,b+15],[a-5,b+14],[a-10,b+10]],p[3]);
    fill([[a+1,b+3],[a+8,b+2],[a+19,b+4],[a+22,b+9],[a+6,b+8]],p[4]);
    path([[a+3,b+1],[a+12,b+2],[a+20,b+5],[a+23,b+9]],p[6]);
    line(a+19,b+4,a+22,b+8,p[7]);
    path([[a+13,b+3],[a+15,b+8],[a+14,b+10],[a+14,b+14]],ink);
    line(a+16,b+5,a+17,b+7,p[5]);
    // Articulated steel covers end before the leather pads.
    fill([[a-4,b],[a+8,b+1],[a+12,b+5],[a+10,b+13],[a-1,b+15],[a-6,b+8]],iron[1]);
    fill([[a-3,b+1],[a+7,b+2],[a+10,b+4],[a+9,b+8],[a,b+11],[a-4,b+7]],iron[3]);
    path([[a-3,b+2],[a+5,b+1],[a+10,b+4],[a+10,b+6]],iron[5]);
    line(a+3,b+1,a+7,b+2,iron[7]);
    line(a+1,b+4,a+6,b+4,iron[4]);
    dot(a+7,b+8,iron[5]);
  }
  // Back of the hand and raised thumb, hinged below the index finger.
  fill([[x-15,y+21],[x,y+6],[x+12,y+9],[x+22,y+33],[x+6,y+44],[x-17,y+36]],ink);
  fill([[x-14,y+22],[x,y+8],[x+11,y+11],[x+20,y+32],[x+6,y+42],[x-15,y+35]],iron[3]);
  fill([[x-14,y+22],[x,y+8],[x+10,y+11],[x+11,y+15],[x-13,y+30]],iron[4]);
  fill([[x-12,y+34],[x+4,y+26],[x+10,y+15],[x+19,y+31],[x+7,y+41]],iron[2]);
  path([[x-13,y+22],[x,y+8],[x+11,y+11],[x+14,y+18]],iron[6]);
  path([[x-7,y+16],[x,y+8],[x+6,y+10]],iron[7]);
  path([[x-10,y+32],[x+5,y+24],[x+11,y+16]],gilt[3],2);
  path([[x-7,y+30],[x+5,y+23],[x+10,y+17]],gilt[5]);
  pin(g,x+5,y+23,5);
  line(x-8,y+22,x-5,y+19,iron[6]);
}

function shore(g) {
  const {width:w,height:h,path,rect,fill,line,dot,curve,disc}=g;
  // Dusk at the old aqueduct. One disk, one reflection, one empty bench.
  const levels=[0,32,78,112,145,166,181,194,220];
  for (let y=0;y<220;y++) {
    const j=levels.findIndex(v=>v>y)-1;
    rect(0,y,w,1,dusk[j]);
    for(let x=0;x<w;x+=5) {
      const d=levels[j+1]-y;
      const f=hash(x,y);
      if(j<7 && d<9 && f<65-7*d) rect(x,y,2+f%9,1,dusk[j+1]);
      if(j>1 && y-levels[j]<6 && f<42)rect(x,y,3+f%14,1,dusk[j-1]);
      if(j<4 && f===0 && x%17===0)dot(x,y,stone[6]);
    }
  }
  for (let j=0;j<30;j++) {
    const x=(hash(j,8)%86)*7,y=51+(hash(j,11)%67)*2;
    const k=Math.max(1,levels.findIndex(v=>v>y)-2);
    const len=18+hash(j+3,9);
    const points=[[x,y],[x+9,y-3],[x+18,y-3],[x+25,y-6],[x+34,y-6],
      [x+42,y-3],[x+len,y-1],[x+len+19,y+4],[x+34,y+2],[x-13,y+3]];
    fill(points,dusk[k]);
    path([[x-10,y+3],[x+15,y+2],[x+34,y+2],[x+len,y+4]],dusk[k+1]);
    if(y>118)line(x+39,y+4,x+69,y+4,dusk[k+2]);
    rect(x-16,y+5,len%41,1,dusk[k]);
  }
  // Pale aureole kept in broken clusters, not a smoothed halo.
  for(let r=42;r>18;r--)for(let x=-r;x<=r;x++) {
    const y=Math.floor(Math.sqrt(r*r-x*x));
    for(const s of [-1,1])if(hash(x+300,188+s*y)<90-(r-18)*4)dot(308+x,188+s*y,dusk[r>30?6:7]);
  }
  disc(308,188,21,light[6]);
  disc(308,188,18,light[7]);
  line(261,186,302,186,dusk[7]);
  rect(283,187,11,1,light[6]);
  line(317,178,362,178,light[6]);
  line(319,179,355,179,dusk[7]);
  line(270,201,323,201,dusk[7]);
  line(244,205,293,205,dusk[6]);
  for(const [x,y] of [[260,167],[248,171],[263,158],[358,158],[349,165]]) {
    path([[x-4,y-1],[x-2,y-1],[x,y+1],[x+2,y-2],[x+5,y-3]],stone[2]);
    dot(x-1,y,stone[2]);
  }
  for(const [j,y] of [179,187,197].entries()) {
    const crest=[];
    for(let x=-9;x<w+30;x+=8) {
      const v=Math.min(1,Math.abs(x-306)/98);
      const d=Math.min(1,Math.abs(x-306)/210);
      const brim=y+15+j*2-Math.abs(22*Math.sin(x*.028+2*j))*d;
      crest.push([x,Math.round(210+j*3-v*(210+j*3-brim)+v*(hash(x,j)%9-4))]);
    }
    fill(crest.concat([[w,221],[0,221]]),dusk[5-j]);
    path(crest,dusk[6-j]);
  }
  const tower=(x,y,b,p,level=1)=>{
    rect(x,y,b,218-y,p[level]);
    rect(x+1,y,Math.round(b*.3),218-y,p[level+1]);
    rect(x-2,y-3,b+5,4,p[level]);
    for(let i=0;i<b;i+=4)rect(x+i-1,y-6,2,5,p[level]);
    fill([[x,y-4],[x+b/2,y-8-b],[x+b,y-4]],p[level]);
    line(x+b/2,y-b-16,x+b/2,y-4,p[level]);
    line(x,y-4,x+b/2,y-b-7,p[level+2]);
    for(let j=y+5;j<215;j+=8) {
      const u=x+Math.floor(b*.52);
      rect(u,j,2,4,dark);
      if(hash(j,x)%3===0)line(u,j+1,u,j+3,light[5]);
      dot(x,j+4,stone[5]);
    }
  };
  for (const [x,y,b] of [[142,174,7],[172,158,10],[204,171,9],[225,186,6],[236,187,5],[388,177,7],[443,149,10],[478,152,10],[529,170,12]])
    tower(x,y,b,dusk,2);
  for(let i=0;i<4;i++) {
    const x=332+i*41,y=187-i*6;
    path(curve([x,220],[x+9,y-22],[x+39,214]),stone[2],7);
    path(curve([x,217],[x+8,y-26],[x+39,211]),stone[3]);
    line(x-2,y,x+40,y-6,stone[2],6);
    line(x,y-4,x+40,y-10,stone[4]);
    rect(x+34,y-8,9,43,stone[2]);
    rect(x+33,y-8,2,38,stone[3]);
    for(let u=x;u<x+37;u+=5)dot(u,y-Math.round((u-x)*.16)-6,stone[5]);
  }
  for(const s of [-1,1]) {
    const x=311;
    const bank=[[x+43*s,218],[x+83*s,212],[x+96*s,204],[x+120*s,202],[x+167*s,183],
      [x+190*s,172],[x+243*s,168],[x+360*s,111],[x+360*s,225],[x+40*s,223]];
    fill(bank,stone[1]);
    for(let i=0;i<80;i++){
      const u=50+hash(i,27)*3;
      const h=3+hash(i,19)%14;
      const v=218-h-Math.max(0,u-124)*.21;
      rect(x+u*s,v,3+i%7,221-v,stone[1]);
      if(i%3===0)line(x+u*s,v-5,x+u*s,v+2,stone[1]);
      if(i%6===1)rect(x+u*s+1,v+1,2,2,light[4]);
    }
  }
  tower(429,142,18,stone,1);
  tower(451,151,13,stone,1);
  tower(204,157,10,stone,1);
  // Ripple spans break as they approach the viewer.
  rect(0,218,w,h-218,lake[2]);
  for(let y=218;y<h;y++) {
    const r=y-218;
    const width=10+Math.floor(r*.38);
    for(let x=0;x<w;x+=4+r/24) {
      const f=hash(Math.round(x),y);
      const l=2+f%Math.min(42,5+Math.floor(r/4));
      const level=(x>155 && x<410 && r<14)?3:2;
      const k=r>105?level-1:level;
      rect(x,y,l,1,lake[f<36?k-1:f>67?k+1:k]);
      if(Math.abs(x-308)<width*2 && f%3!==0) rect(x,y,l,1,dusk[r<30?5:3]);
      if(Math.abs(x-308)<width+f%9 && f%4!==3) {
        rect(x,y,l,1,dusk[5+f%3]);
        if (f<38)rect(x,y,l*.6,1,light[5+f%3]);
      }
    }
    if(y%4===0)rect(302-width/3,y,width*.6,1,light[6]);
  }
  // The ruined towers on the farther bank leave a crooked trail of lights.
  for(const x of [203,398,421,434,457])for(let i=0;i<58;i++){
    const y=220+i*2,u=x+(hash(i,x)%17)-9;
    rect(u,y,5+hash(x,i)%14,1,lake[1]);
    if(i%4===1)rect(u+2,y,3+i%6,1,dusk[4]);
  }
}

function boat(g,n) {
  const {dot,line,path,fill,rect,curve}=g;
  const lift=[0,1,2,2,1,0][n], lean=[0,1,1,0,-1,-1][n];
  const y=17+lift;
  for(let i=0;i<76;i++) {
    const x=27+hash(i,61)*1.16,z=54+lift+hash(i,9)%33;
    rect(x+n,z,5+hash(i,8)%18,1,[dark,blue[1],lake[1],dusk[3]][i%4]);
    if(i%3===0)rect(x+n,z,3+i%14,1,lake[4]);
    if(i%6===0)rect(122+i%12+lean,z,3+i%6,1,light[3+i%4]);
  }
  const hull=curve([12,y+5+lean],[81,y+32],[159,y+lean]);
  const keel=curve([37,y+36],[79,y+43],[135,y+32]);
  const near=curve([13,y+7+lean],[86,y+43],[157,y+3+lean]);
  fill([...hull,[148,y+26],...keel.slice().reverse(),[23,y+26]],ink);
  path(hull,oak[4],4);
  path(hull,oak[6]);
  path(hull.slice(1,8),gilt[7]);
  fill([[14,y+6],[30,y+17],[43,y+22],[31,y+27]],oak[2]);
  for(const x of [45,83,115]){
    const z=y+14-Math.round(Math.abs(x-83)/10);
    fill([[x,z],[x+10,z],[x+17,z+11],[x+4,z+10]],oak[3]);
    line(x,z,x+10,z,oak[6]);
    line(x+2,z+2,x+12,z+2,oak[4]);
  }
  fill([...near,[147,y+25],...keel.slice().reverse(),[23,y+28]],dark);
  for(let i=1;i<4;i++) {
    const q=near.slice(i+1,24-i).map(([u,v])=>[u,v+i*3]);
    path(q,oak[4-i],3);
    path(q.map(([u,v])=>[u,v-1]),oak[5-i]);
  }
  path(keel,blue[1],3);
  path(near,ink,5);
  path(near.slice(0,22),oak[5],3);
  path(near.slice(1,21).map(([u,v])=>[u,v-1]),oak[6]);
  path(near.slice(1,11).map(([u,v])=>[u,v-1]),gilt[7]);
  for(let i=5;i<21;i+=3)dot(near[i][0],near[i][1]+5,oak[5]);
  line(12,y+3,20,y+17,ink,5);
  line(11,y+1,17,y+12,gilt[6]);
  line(156,y-1,150,y+15,ink,6);
  line(154,y-2,148,y+10,oak[5]);
  // A lone lantern and the oar resting in a fork.
  line(132,y+16,134,y-11,ink,4);
  path([[135,y-9],[126+lean,y-11],[126+lean,y-6]],ink,2);
  rect(121+lean,y-6,10,13,ink);
  rect(122+lean,y-4,8,9,light[3]);
  rect(123+lean,y-4,5,8,light[5]);
  rect(124+lean,y-2,3,5,light[7]);
  line(121+lean,y+5,129+lean,y+5,oak[4]);
  const x=40+lean*3;
  line(96,y+10,x,y+47,ink,6);
  line(96,y+10,x,y+47,oak[4],3);
  line(95,y+8,x,y+45,gilt[6]);
  fill([[x+10,y+37],[x+15,y+43],[x-5,y+57],[x-13,y+53]],ink);
  fill([[x+10,y+39],[x+13,y+42],[x-6,y+55],[x-10,y+53]],oak[4]);
  line(x+10,y+39,x-11,y+53,gilt[6]);
  line(x-13,y+53,x+8,y+53,light[6]);
  line(x-9,y+55,x,y+55,light[7]);
  path([[68,y+27],[69,y+33],[74,y+33],[76,y+26]],ink,2);
  line(68,y+28,69,y+31,oak[6]);
}

// A wet post in the extreme foreground, plus a rope line that winds toward
// the viewer. Kept separate so the silhouette survives a tall crop.
function landing(g) {
  const {rect,path,fill,line,dot,curve}=g;
  path(curve([175,34],[126,81],[0,59]),ink,9);
  path(curve([175,34],[126,81],[0,59]),stone[2],6);
  path(curve([175,32],[126,79],[0,57]),oak[5]);
  for(let i=0;i<96;i++) {
    const x=2*i;
    const y=65-.0018*(x-36)*(x-36);
    line(x,y-2,x+2,y,oak[3]);
  }
  fill([[113,12],[119,5],[147,3],[158,11],[160,170],[111,170]],dark);
  rect(116,14,21,148,stone[1]);
  fill([[116,12],[121,6],[145,5],[155,11],[147,16],[123,16]],oak[3]);
  path([[116,11],[120,6],[146,4],[155,10]],gilt[5]);
  path([[123,11],[128,8],[143,8],[149,11],[138,14],[127,13]],oak[5]);
  path([[120,16],[122,44],[125,49],[125,74]],stone[3]);
  for(let y=23;y<57;y+=8) {
    const c=curve([108,y],[132,y+9],[164,y-1]);
    path(c,ink,10);
    path(c,stone[2],7);
    path(c,oak[4],3);
    path(c.slice(0,11),oak[6]);
    for(let i=1;i<24;i+=3) {
      const [u,v]=c[i];
      line(u-1,v-3,u+1,v+2,stone[1]);
      dot(u+1,v-2,gilt[5]);
    }
  }
}

const atlas=pixels(1288,1336), frames={};
let left=1, top=1, row=0;
function add(name,w,h,draw,count=6) {
  const span=(w+2)*count;
  if(left+span>atlas.width){ top+=row+2;left=1;row=0; }
  if(frames[name] || left+span>atlas.width || top+h>atlas.height) throw Error(name+' row at '+top);
  frames[name]=[left,top,w,h,count];
  for(let i=0;i<count;i++) {
    const g=pixels(w,h);
    draw(g,i);
    const colors=new Set();
    for(let j=0;j<g.data.length;j+=4)if(g.data[j+3])colors.add(g.data.readUInt32BE(j));
    if(colors.size>48)throw Error(name+' palette '+colors.size);
    for(let y=0;y<h;y++)g.data.copy(atlas.data,((top+y)*atlas.width+left+i*(w+2))*4,y*w*4,(y+1)*w*4);
  }
  row=Math.max(row,h);
  left+=span;
}
add('wall',640,420,wicket,1);
add('water',640,420,shore,1);
add('hero',164,220,(g,n)=>listener(g,false,n));
add('liv',164,220,(g,n)=>listener(g,true,n));
add('hand',156,160,knuckles);
add('empty',174,100,boat);
add('jetty',180,164,landing,1);
add('ring',86,96,ring);
const output=pixels(atlas.width,top+row+1);
atlas.data.copy(output.data);
writeFileSync(file+'.png',output.png());
writeFileSync(file+'.json',JSON.stringify({width:output.width,height:output.height,frames},null,2)+'\n');
console.log(output.width,'x',output.height);
