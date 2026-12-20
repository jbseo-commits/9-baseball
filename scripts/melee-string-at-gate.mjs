// The warning at the rain gate. A continuous drawing on a 240 x 76 grid.
// node scripts/melee-string-at-gate.mjs
import { writeFileSync } from 'node:fs';
import { pixels, hash } from './lib/melee-pixels.mjs';

const base='assets/melee/prologue/string-at-gate';
const width=240, height=76, count=6;
const ink='1a1218', night='090d16';
const rain=[night,'0c1621','142737','203c4d','345668','587a84','95b6b0','e7efcf'];
const iron=[ink,'161621','252534','3b4050','595d69','7f8588','b1b3ab','f5e8c8'];
const wood=[ink,'271b21','41282c','614038','87533c','aa7149','d3995f','ffd996'];
const red=[ink,'361b29','5b222b','8d3034','bf4236','ec7044','ffac54','ffe19a'];
const brass=[ink,'392027','5b352a','87502e','b87534','e89d45','ffcc71','fff1b1'];
const mist=[night,'171d2c','263241','424954','726765','a57e61','d99e66','fce39e'];

function stud({disc,dot,rect},x,y,r,p=brass) {
  disc(x,y,r,ink);
  disc(x,y,r-1,p[2]);
  disc(x-1,y-1,r-2,p[4]);
  rect(x-r+2,y-1,2,1,p[6]);
  dot(x-1,y-r+2,p[7]);
  dot(x+1,y+1,p[3]);
}

function rainOn(g,n,warm=false) {
  for(let i=0;i<54;i++) {
    const x=hash(i,0)*2.4-2*n, y=(hash(i,1)+9*n)%87-7;
    if (x>62 && x<184 && i%3) continue;
    const c=warm?mist:rain;
    g.line(x,y,x-1,y+2+i%6,c[2+i%3]);
    if(i%7===2)g.dot(x-1,y+4,c[5]);
  }
}

function moat(g) {
  const {rect,line,fill,path,dot}=g;
  rect(0,0,width,height,rain[1]);
  fill([[67,0],[154,0],[221,76],[5,76]],rain[2]);
  fill([[81,0],[120,0],[180,76],[61,76]],rain[3]);
  for(const [j,h] of [[16,9],[57,22],[59,29],[183,14],[195,4],[216,-7]]) {
    rect(j-10,h,21,60,rain[1]);
    rect(j-12,h,25,5,night);
    for(let i=0;i<4;i++)rect(j-12+7*i,h-5,4,6,rain[1]);
    path([[j-12,h-6],[j-8,h-6],[j-8,h-2],[j-6,h-2],[j-6,h-6],[j-3,h-6]],rain[3]);
    line(j+10,h+6,j+10,h+66,night);
    for(let y=h+8;y<62;y+=10) {
      const k=hash(j,y)%6;
      rect(j+2,y,2,k,rain[2]);
      if(k===2)dot(j+2,y,brass[4]);
    }
  }
  // Far wall, roofs, arrow slits and arch.
  path(g.curve([50,63],[102,14],[151,64]),rain[2],7);
  path(g.curve([50,60],[102,10],[151,61]),rain[4]);
  fill([[114,67],[116,42],[122,39],[125,24],[126,19],[130,34],[138,44],[143,60]],rain[1]);
  rect(124,42,2,7,brass[4]);
  for(let i=0;i<104;i++) {
    const x=hash(i,8)*2.4, y=hash(i,9)*.78;
    if(x>68 && x<117 && y<31)dot(x,y,rain[4]);
    if(y>47)rect(x,y,1+i%8,1,rain[1+i%3]);
  }
}

// One left-facing missile throughout. Only the draw length changes.
// The nock stays under the curled fingers and never leaves the string.
function draw(g,n) {
  const {fill,dot,rect,path,line,curve}=g;
  moat(g);
  const pull=[0,8,16,22,25,25][n], a=136+pull, tip=a-116;
  const limb=[[78,-3],[66,22],[66,33],[70,61],[79,81]];
  path(limb,ink,17);
  path(limb,wood[2],14);
  path(limb.map(([x,y])=>[x-4,y]),wood[4],5);
  path(limb.map(([x,y])=>[x-6,y]),wood[6]);
  path(limb.map(([x,y])=>[x+5,y]),wood[3]);
  for (const [x,y,s] of [[71,13,1],[69,19,1],[67,26,1],[68,48,-1],[70,56,-1],[73,63,-1]]) {
    line(x-7,y-2*s,x+7,y+2*s,ink,6);
    line(x-7,y-2*s,x+7,y+2*s,brass[3],3);
    line(x-7,y-2*s-1,x+5,y+s-1,brass[5]);
    line(x-6,y-2*s-1,x-3,y-s-1,brass[7]);
    dot(x+6,y+2*s,brass[4]);
  }
  // The thumb of the bow hand braces the rest from below.
  fill([[79,60],[128,78],[66,77],[51,57],[55,46],[70,43],[82,48]],ink);
  fill([[66,61],[74,58],[117,77],[78,76]],iron[2]);
  path([[80,60],[98,65],[107,72]],iron[4]);
  path([[95,66],[83,69],[80,76]],brass[4],3);
  for (let j=2;j>=0;j--) {
    const x=52+4*j,y=44+10*j;
    fill([[x-2,y+7],[x+1,y+1],[x+13,y-1],[x+20,y+1],[x+21,y+9],[x+8,y+13],[x,y+10]],ink);
    fill([[x,y+6],[x+3,y+2],[x+12,y],[x+18,y+2],[x+20,y+7],[x+7,y+10],[x+2,y+9]],wood[2]);
    path([[x,y+6],[x+3,y+2],[x+10,y]],wood[4]);
    path([[x+7,y+4],[x+13,y+2],[x+17,y+3]],wood[3],2);
    path([[x+5,y+3],[x+8,y+7],[x+7,y+10]],ink);
    line(x+2,y+3,x+5,y+2,iron[5]);
    line(x+15,y+3,x+18,y+4,wood[5]);
  }
  // Rear wrist, archer's blackened rings and the edge of his hood.
  fill([[a,34],[a+26,21],[246,0],[246,84],[a+16,72],[a+2,61]],ink);
  fill([[a+10,52],[a+34,30],[240,8],[240,69],[a+26,63],[a+10,56]],iron[1]);
  for(let j=0;j<4;j++) {
    const x=a+29+j*10, y=20-j*4;
    fill([[x,y],[x+10,y-3],[x+24,y+39],[x+12,y+43]],ink);
    fill([[x+1,y+1],[x+9,y-2],[x+17,y+18],[x+19,y+30],[x+13,y+38]],iron[2]);
    path([[x+1,y],[x+9,y-3],[x+13,y+7]],iron[4]);
    line(x+6,y,x+10,y+9,iron[3],3);
    line(x+1,y,x+4,y-1,iron[6]);
  }
  const string=[[a-33,-3],[a,38],[a-33,79]];
  path(string,ink,4);
  path(string,wood[6]);
  path([[a-28,3],[a-16,18]],brass[7]);
  path([[a-22,66],[a-29,75]],iron[5]);
  // Water sheets behind the arrow, not across its fine bevel.
  rainOn(g,n);
  // Goose-feather flights.
  for(const s of [-1,1]) {
    fill([[a-51,38],[a-34,38+s*8],[a-13,38+s*8],[a-8,38]],ink);
    fill([[a-46,38],[a-33,38+s*7],[a-15,38+s*7],[a-10,38]],s===-1?iron[5]:iron[3]);
    for(let j=0;j<7;j++) {
      const x=a-16-j*3;
      line(x-4,38,x,38+s*(6-(j===2?3:0)),j%3===2?iron[2]:iron[4]);
      if(s<0)dot(x,31,iron[7]);
    }
    line(a-23,38+s*6,a-19,38+s*6,red[4]);
  }
  rect(tip+18,35,100,7,ink);
  rect(tip+21,36,95,4,wood[2]);
  line(tip+21,36,a-1,36,wood[6]);
  line(tip+30,37,tip+57,37,wood[4]);
  line(tip+39,39,tip+78,39,wood[3]);
  for(let j=0;j<5;j++)line(tip+26+j*2,36,tip+27+j*2,40,j===0?brass[5]:wood[4]);
  // Broadhead with a split bevel. Tension passes down the shaft.
  fill([[tip-2,38],[tip+30,26],[tip+23,36],[tip+29,47]],ink);
  fill([[tip,38],[tip+27,28],[tip+20,38],[tip+26,45]],iron[3]);
  fill([[tip+1,38],[tip+27,28],[tip+18,37]],iron[5]);
  line(tip+1,38,tip+27,28,iron[7]);
  line(tip+6,38,tip+22,37,iron[6]);
  line(tip+6,39,tip+25,45,iron[4]);
  line(tip+24,32,tip+25,32,iron[1]);
  // Three independently curled fingers, just above and below the nock.
  for(const [x,y,w,k] of [[a+5,54,18,2],[a-1,42,22,0],[a-4,23,24,2]]) {
    fill([[x-4,y+5],[x+1,y],[x+w-3,y-4],[x+w+9,y+1],[x+w+5,y+11],[x+6,y+15],[x-3,y+12]],ink);
    fill([[x-2,y+6],[x+1,y+1],[x+w-3,y-2],[x+w+6,y+1],[x+w+4,y+7],[x+4,y+12],[x-2,y+11]],wood[2]);
    fill([[x,y+6],[x+1,y+1],[x+w-3,y-2],[x+w+5,y+1],[x+6,y+6],[x+1,y+10]],wood[3]);
    path([[x-2,y+6],[x+1,y+1],[x+w-4,y-3]],wood[5]);
    line(x+1,y+1,x+6,y,wood[6]);
    path([[x+8,y],[x+9,y+5],[x+8,y+8],[x+9,y+11]],ink);
    line(x+11,y,x+12,y+5,wood[4]);
    const r=x+w-6;
    fill([[r,y-3],[r+9,y-4],[r+13,y],[r+12,y+8],[r+4,y+11],[r,y+8]],iron[1]);
    fill([[r+1,y-2],[r+8,y-3],[r+11,y],[r+10,y+5],[r+5,y+7]],iron[3]);
    path([[r+1,y-2],[r+7,y-3],[r+11,y]],iron[5]);
    line(r+2,y-1,r+5,y-2,iron[7-k]);
    dot(r+4,y+1,iron[5]);
    dot(r+8,y+4,iron[4]);
  }
  // A droplet runs down the black horn as the limbs settle.
  const dy=6+n*5;
  path(curve([60,9],[56,28],[60,38]).slice(0,n*3),rain[5]);
  dot(63-n,dy,rain[6]);
  if(n===4) {
    line(tip-3,38,tip+6,38,brass[7]);
    line(tip+1,35,tip+1,40,iron[7]);
  }
}

// The damp wicket is still barred. A second light source beyond the wood
// is mostly hidden. We never see who casts the shadow.
function door(g,n,knock) {
  const {fill,rect,line,path,disc,dot,curve}=g;
  rect(0,0,width,height,wood[1]);
  for (const [j,x] of [9,53,97,141,185,229].entries()) {
    const p=j===3?wood:iron;
    rect(x,0,42,height,p[2]);
    rect(x+1,0,2,height,p[3]);
    rect(x+38,0,4,height,p[1]);
    for (let i=0;i<35;i++) {
      const u=x+1+hash(j,i)%37,v=hash(i,j+3)%93-9,d=hash(i+2,j)%16;
      path([[u,v],[u,v+d],[u+1,v+d+2],[u+1,v+2*d]],p[i%4===0?3:1]);
      if(d>10)dot(u-1,v,p[4]);
    }
    path([[x+19,76],[x+16,57],[x+18,44],[x+15,40],[x+17,35]],p[1]);
    line(x+42,0,x+42,75,ink,2);
  }
  const pulse=[0,1,0,0,1,0][n], shadow=[46,41,33,33,37,50][n];
  for(let y=0;y<76;y++) {
    const len=hash(y>>2,12)%3, lit=y<shadow-18 || y>shadow;
    const c=lit?brass:red;
    rect(136-len,y,3+len,1,c[lit?2+pulse:1]);
    rect(138,y,2,1,c[4+pulse]);
    rect(140,y,1+pulse,1,c[lit?7:3]);
    if(lit)dot(142+(hash(5,y)%7===1?1:0),y,wood[4]);
    if(y%6===0)dot(137,y,c[5]);
  }
  for (const [x,y,u] of [[0,54,118],[150,8,241]]) {
    fill([[x,y],[u-12,y],[u,y+8],[u-12,y+18],[x,y+18]],ink);
    fill([[x+2,y+1],[u-14,y+1],[u-3,y+8],[u-14,y+14],[x+2,y+14]],iron[2]);
    line(x+2,y+1,u-12,y+1,iron[4]);
    line(x+2,y+2,u-13,y+2,iron[3]);
    for(let v=x+9;v<u-10;v+=26) stud(g,v,y+8,4,iron);
    for(let i=x+10;i<u-14;i+=5) {
      if(hash(i,y)<42)rect(i,y+1,3,1,iron[6]);
      dot(i-4,y+9,wood[3]);
    }
  }
  const x=95, y=27;
  // Black iron backplate with a beaten brass ring suspended on a pin.
  for (const [d,c] of [[0,ink],[2,brass[3]],[3,iron[1]],[5,iron[3]],[6,iron[2]]]) {
    fill([[x-25+d,y-9],[x,y-25+d],[x+25-d,y-9],[x+23-d,y+14],[x,y+27-d],[x-23+d,y+14]],c);
  }
  path([[72,19],[95,4],[111,14]],brass[5]);
  path([[76,20],[95,9],[99,11]],iron[5]);
  for(const [u,v] of [[78,26],[112,26],[95,13],[95,44]])stud(g,u,v,3);
  const k=knock?0:[-1,0,1,1,0,0][n];
  // Rear arc is in the shadow of the central hinge.
  const arc=curve([x-19+k,40],[x-13,11],[x+15+k,29])
    .concat(curve([x+15+k,29],[x+30+k,53],[x+3+k,60]))
    .concat(curve([x+3+k,60],[x-20+k,60],[x-19+k,40]));
  path(arc,ink,10);
  path(arc,brass[2],7);
  path(arc.slice(0,29),brass[4],5);
  path(arc.slice(25,43),brass[3],3);
  path(arc.slice(45,66),brass[4],3);
  path(arc.slice(2,16),brass[6],2);
  path(arc.slice(4,8),brass[7]);
  path(arc.slice(47,52),brass[6]);
  path(arc.slice(57,63),brass[5]);
  for(let i=0;i<72;i+=7)dot(arc[i][0],arc[i][1]+2,brass[5]);
  rect(88,17,15,19,ink);
  rect(90,18,11,16,iron[3]);
  rect(91,19,3,13,iron[4]);
  line(91,18,98,18,iron[6]);
  stud(g,95,25,4);
  // Frayed cloth records the slight movement of the ring.
  fill([[82+k,55],[90+k,53],[88,66],[79+3*k,77],[76+3*k,71]],ink);
  fill([[83+k,54],[88+k,55],[86,65],[79+3*k,75],[78+3*k,70]],red[3]);
  path([[84+k,55],[83,64],[78+3*k,72]],red[5]);
  line(84+k,52,82+k,59,red[2],4);
  line(84+k,52,82+k,57,red[5]);
  for(let i=0;i<12;i++) {
    const a=121+hash(i,4)%34,b=(hash(i,5)+72-3*n)%76;
    dot(a,b,brass[2+i%4]);
  }
  if(knock) gauntlet(g,n);
  rainOn(g,n);
}

// Her off hand answers without reaching for the latch. Each curled finger
// catches the light a moment after the knuckle of the index finger.
function gauntlet(g,n) {
  const {fill,path,line,dot}=g;
  const k=[0,4,1,0,4,2][n], x=163-k*2, y=32+Math.floor(k/2);
  fill([[x,y+8],[x+9,y-8],[x+36,y-9],[x+69,y+4],[245,50],[245,82],[x+17,y+46],[x-1,y+21]],ink);
  fill([[x+16,y+10],[x+30,y-5],[x+64,y+7],[242,49],[242,81],[x+19,y+41],[x+9,y+18]],wood[2]);
  fill([[x+29,y-6],[x+63,y+6],[x+53,y+21],[x+24,y+17]],wood[4]);
  path([[x+25,y+22],[x+42,y+21],[x+53,y+27]],ink);
  for(let i=3;i>=0;i--) {
    const u=x+i*i,v=y+9*i+(i===0?-5:0);
    fill([[u-4,v+1],[u+1,v-4],[u+21,v-6],[u+31,v+2],[u+28,v+11],[u+14,v+14],[u,v+13],[u-3,v+9]],ink);
    fill([[u-2,v+2],[u+3,v-3],[u+20,v-4],[u+28,v+3],[u+25,v+9],[u+9,v+11],[u+1,v+10]],wood[3]);
    path([[u+5,v-3],[u+3,v+3],[u+7,v+10]],wood[1]);
    path([[u-3,v+3],[u+2,v-3],[u+7,v-4]],wood[6]);
    for(let j=0;j<2;j++) {
      const m=u+7+j*11;
      fill([[m,v-4],[m+8,v-6],[m+12,v-1],[m+11,v+8],[m+3,v+10],[m-1,v+6]],ink);
      fill([[m+1,v-3],[m+8,v-4],[m+10,v-1],[m+10,v+5],[m+2,v+7]],iron[2+j]);
      fill([[m+1,v-3],[m+8,v-4],[m+10,v-1],[m+3,v+1]],iron[4]);
      line(m+2,v-3,m+7,v-4,iron[6]);
      line(m+1,v-2,m+1,v+4,wood[5]);
      dot(m+3,v-3,brass[7]);
      dot(m+8,v+4,iron[5]);
    }
  }
  fill([[x+29,y+5],[x+42,y+2],[x+55,y+10],[x+43,y+30],[x+29,y+27],[x+22,y+15]],ink);
  fill([[x+31,y+6],[x+41,y+4],[x+53,y+11],[x+42,y+26],[x+29,y+25],[x+24,y+15]],iron[2]);
  fill([[x+31,y+6],[x+41,y+4],[x+50,y+10],[x+29,y+16],[x+24,y+15]],iron[4]);
  path([[x+25,y+15],[x+32,y+6],[x+42,y+4]],iron[6]);
  path([[x+31,y+18],[x+49,y+12],[x+43,y+19]],iron[3]);
  stud(g,x+36,y+12,3);
  fill([[x+48,y-1],[248,48],[248,78],[x+38,y+48],[x+34,y+38],[x+45,y+15]],ink);
  fill([[x+50,y],[247,50],[247,77],[x+38,y+46],[x+36,y+39],[x+46,y+16]],red[2]);
  path([[x+50,y+2],[x+48,y+14],[x+37,y+39]],red[4],3);
  path([[x+51,y+2],[x+70,y+9],[x+52,y+7],[x+50,y+16],[x+40,y+37]],red[5]);
  line(x+52,y+2,x+59,y+4,red[6]);
  line(x+48,y+13,x+42,y+23,red[6]);
}

// The line in the belfry. The bell stays vertical, the last bit of slack
// goes out of the rope. Nobody has caught it or rung the bell yet.
function bell(g,n) {
  const {rect,line,fill,path,curve,disc,dot}=g;
  moat(g);
  for (const u of [29,193]) {
    rect(u,-1,21,78,night);
    rect(u+1,-1,3,78,rain[2]);
    rect(u+6,-1,3,78,rain[1]);
    for(let i=0;i<3;i++) {
      rect(u-2,11+i*30,25,8,ink);
      line(u-2,11+i*30,u+22,11+i*30,iron[3]);
      stud(g,u+10,15+i*30,3,iron);
    }
  }
  line(180,-8,237,64,night,14);
  line(181,4,229,65,rain[2]);
  // Crown above the frame. Flared lip, turned bronze in the key light.
  const body=[[76,-2],[145,-2],[147,6],[151,7],[151,11],[148,13],[153,28],[164,36],[165,42],[158,48],[134,52],[105,53],[75,50],[54,45],[51,40],[53,35],[64,28],[71,12],[69,8],[74,5]];
  fill(body,brass[1]);
  fill([[77,-2],[141,-2],[145,12],[151,28],[161,37],[129,35],[98,33],[56,37],[67,27],[73,11]],brass[2]);
  fill([[79,-2],[114,-2],[114,12],[118,25],[139,33],[57,37],[68,28],[75,9]],brass[3]);
  fill([[81,-2],[96,-2],[94,17],[90,23],[88,30],[98,32],[68,34],[76,22]],brass[4]);
  fill([[83,1],[88,1],[85,13],[78,25]],brass[5]);
  path([...body,body[0]],ink,2);
  for(const [x0,x1,y] of [[71,150,8],[67,153,28],[55,162,36]]) {
    path(curve([x0,y+1],[107,y-5],[x1,y+1]),ink,4);
    path(curve([x0,y+1],[107,y-5],[x1,y+1]),brass[3],2);
    path(curve([x0,y],[107,y-5],[x1,y]),brass[4]);
    path(curve([x0,y],[107,y-5],[x1,y],.04,.36),brass[6]);
    path(curve([x0,y],[107,y-5],[x1,y],.19,.28),brass[7]);
  }
  // Recessed chased leaves and tarnish.
  for(let i=0;i<5;i++) {
    const x=81+i*15,y=i===0||i===4?18:16;
    path([[x-7,y-4],[x-3,y+4],[x,y+6],[x+5,y-3],[x+7,y-4]],brass[1]);
    path([[x-6,y-5],[x-3,y+1],[x,y+5],[x+2,y+2]],brass[i<2?5:3]);
    fill([[x-2,y-2],[x,y-5],[x+2,y-2],[x,y+2]],brass[i<2?2:1]);
    dot(x-1,y-2,brass[5]);
  }
  for(let i=0;i<44;i++) {
    const x=78+hash(0,i)%63,y=hash(4,i)%29;
    if(x>112 || i%5===1)line(x,y,x-1,y+2,hash(i,2)<60?rain[2]:wood[2]);
  }
  fill([[55,40],[71,37],[111,35],[148,37],[161,40],[156,46],[128,51],[90,50],[64,46]],ink);
  fill([[70,42],[74,39],[108,37],[144,39],[155,42],[139,46],[113,49],[79,46]],night);
  path(curve([56,42],[100,22],[161,41]),brass[2]);
  path(curve([54,39],[103,29],[161,39]),brass[4]);
  path(curve([55,39],[103,29],[161,39],0,.35),brass[7]);
  path(curve([57,43],[106,57],[159,43]),brass[3]);
  rect(101,37,10,7,iron[1]);
  line(102,39,102,47,iron[4]);
  disc(106,49,10,ink);
  disc(106,49,8,iron[2]);
  disc(104,46,5,iron[3]);
  line(100,46,103,43,iron[6]);
  stud(g,106,52,5);
  const slack=[28,23,14,7,3,0][n];
  const hemp=curve([110,53],[140-slack,64+slack*.55],[179,81]);
  path(hemp,ink,14);
  path(hemp,wood[2],11);
  path(hemp,wood[4],8);
  for (let i=0;i<hemp.length-2;i+=2) {
    const [x,y]=hemp[i];
    const [u,v]=hemp[i+1];
    path([[x-3,y-2],[u+1,v-2],[u+4,v-1],[u+4,v+1]],wood[1],3);
    path([[x-3,y-3],[u+1,v-3],[u+4,v-1]],wood[6],2);
    line(x-2,y-4,u+1,v-4,wood[7]);
    line(u+1,v+4,u+2,v+3,wood[3]);
  }
  for(const [m,r] of [[1,3],[3,4],[4,2]]) {
    const [x,y]=hemp[m];
    line(x-r,y+5,x+4,y-7,ink,6);
    line(x-r,y+4,x+4,y-7,wood[4],4);
    line(x-r,y+3,x+4,y-7,wood[6]);
    line(x+2,y-5,x+4,y-7,wood[7]);
  }
  const [tx,ty]=hemp[5];
  path([[tx+2,ty-4],[tx+12,ty-7],[tx+20,ty-7-n]],wood[5]);
  path([[tx+2,ty-4],[tx+12,ty-7],[tx+15,ty-5]],brass[6]);
  for(const [u,v] of [[132,50],[81,50],[58,43],[149,47]]) {
    const t=(hash(u,v)+n*4)%22;
    if(t<14)line(u,v,u,v+2,rain[5]);
    dot(u,v+3+(t>13?(t-14)**2:0),rain[7]);
  }
  rainOn(g,n);
}

// The seat behind Liv still bears a worn mark. No one is there to count.
function skiff(g,n) {
  const {rect,line,fill,curve,path,disc,dot}=g;
  rect(0,0,width,height,mist[3]);
  for (let y=0;y<42;y++) {
    const v=y<6?3:y<14?4:y<27?5:6;
    rect(0,y,width,1,mist[v]);
    for(let x=0;x<width;x+=4)if(hash(x,y)%9===2)rect(x,y,3+hash(x+6,y)%9,1,mist[v-1]);
  }
  for(const [x,y,w,h] of [[63,5,73,2],[67,11,51,2],[17,13,42,2],[98,21,22,3],[139,16,45,1],[118,4,88,2]]) {
    fill([[x,y],[x+8,y-1],[x+15,y-4],[x+22,y-2],[x+w,y],[x+6,y+h]],mist[3]);
    line(x+4,y+1,x+w-9,y+1,mist[4]);
  }
  disc(79,23,9,brass[7]);
  rect(61,23,18,1,mist[6]);
  rect(79,17,19,1,wood[7]);
  rect(70,28,11,1,mist[6]);
  fill([[0,34],[22,14],[47,24],[60,27],[81,36],[95,31],[101,32],[127,15],[139,20],[151,13],[179,18],[213,1],[248,29],[248,40],[0,40]],mist[4]);
  fill([[0,35],[27,18],[47,29],[71,36],[90,36],[102,31],[126,29],[154,15],[163,19],[190,11],[220,3],[246,20],[246,40],[0,40]],mist[3]);
  // Distant viaduct, arches left open.
  for(let i=0;i<8;i++) {
    const x=107+i*16,y=28-i;
    rect(x,y,6,16,mist[2]);
    path(curve([x+3,y+9],[x+9,y-4],[x+18,y+7]),mist[2],4);
    rect(x,y,16,3,mist[2]);
    line(x,y-1,x+14,y-1,mist[5]);
  }
  for (const [x,y,w] of [[123,16,7],[154,12,8],[177,6,10],[187,9,8],[217,2,10]]) {
    rect(x,y,w,33-y,mist[2]);
    fill([[x-1,y],[x+w/2,y-w],[x+w+1,y]],mist[2]);
    line(x-1,y,x+w/2,y-w,mist[5]);
    dot(x+2,y+3,brass[5]);
  }
  for(let i=0;i<40;i++){
    const x=hash(i,4)%70;
    rect(x,30+hash(i,5)%7,4,10,mist[2]);
    line(x,32,x+1,22+hash(i,2)%12,mist[2]);
    dot(x+1,34,wood[5]);
  }
  rect(0,39,width,37,rain[2]);
  for(let i=0;i<330;i++) {
    const x=hash(i,9)*2.45, y=39+hash(i,8)%37;
    const c=hash(i,4)%4;
    rect(x-n*(1+i%2),y,2+hash(i,5)%21,1,Math.abs(x-80)<20?mist[c+2]:rain[c+1]);
  }
  for(let i=0;i<33;i++) {
    const y=39+hash(i,11)%36, length=3+hash(i,2)%13;
    const x=70+hash(i+n,5)%18;
    rect(x-length/2,y,length,1,brass[4+hash(i,0)%4]);
  }
  const y=[0,1,1,0,-1,0][n], tilt=[0,1,1,1,0,-1][n];
  // Narrow rowboat with a single loose oar in one thole.
  fill([[63,38+y],[81,44+y],[126,45+y],[164,41+y],[191,31+y+tilt],[181,53+y],[169,60+y],[93,59+y],[75,55+y]],night);
  path([[65,38+y],[82,44+y],[143,44+y],[164,41+y],[190,31+y+tilt]],wood[5]);
  path([[70,41+y],[90,46+y],[140,46+y],[167,42+y]],wood[2]);
  fill([[100,44+y],[113,44+y],[122,50+y],[107,50+y]],wood[4]);
  line(102,45+y,110,45+y,wood[6]);
  fill([[75,47+y],[89,49+y],[130,50+y],[173,46+y],[187,38+y],[178,54+y],[167,57+y],[88,56+y]],wood[2]);
  path([[72,46+y],[95,50+y],[128,51+y],[171,47+y],[185,40+y]],wood[4],2);
  path([[68,42+y],[89,48+y],[129,50+y],[170,46+y],[186,38+y]],brass[5]);
  path([[73,44+y],[89,48+y],[110,49+y]],brass[7]);
  path([[85,54+y],[131,55+y],[165,52+y],[178,48+y]],ink);
  for(let i=96;i<167;i+=18)dot(i,52+y,wood[4]);
  line(171,44+y,174,29+y,ink,3);
  line(171,43+y,173,29+y,brass[3]);
  path([[168,28+y],[175,28+y],[177,31+y],[174,32+y]],ink,2);
  rect(166,30+y,7,9,ink);
  rect(167,32+y,5,5,red[5]);
  rect(168,32+y,3,4,brass[6]);
  line(168,33+y,168,35+y,brass[7]);
  dot(169,29+y,brass[5]);
  for(let i=0;i<55;i++) {
    const x=82+hash(i,13)%90,z=59+y+hash(i,14)%14;
    rect(x+n%2,z,hash(x,z)%16,1,i%3?night:wood[1]);
    if(i%6===0)rect(x,z,8,1,rain[4]);
    if(i%5===0)rect(168+i%4,z,6,1,brass[4]);
  }
  const end=85+3*tilt;
  line(146,39+y,end,66+y,night,5);
  line(146,39+y,end,66+y,wood[4],2);
  line(146,38+y,end,65+y,wood[6]);
  fill([[end+8,59+y],[end+13,65+y],[end-10,71+y],[end-11,69+y]],ink);
  fill([[end+8,60+y],[end+9,63+y],[end-9,69+y]],wood[4]);
  line(end+7,60+y,end-9,68+y,wood[7]);
  line(end-17,68+y,end+4,68+y,brass[5]);
  line(end-12,69+y,end-4,69+y,brass[7]);
  for(let i=0;i<9;i++) {
    const x=12+i*6;
    path(curve([x,76],[x-5,64],[x-13+i%9,38+hash(i,3)%30]),night,2);
    path(curve([x,76],[x+1,64],[x+11+i%7,53+hash(i,5)%19]),rain[1],2);
  }
}

const rows={draw,door:(g,n)=>door(g,n,false),line:bell,answer:(g,n)=>door(g,n,true),skiff};
const sheet=pixels(width*count,height*Object.keys(rows).length);
const frames={};
for (const [j,[name,paint]] of Object.entries(rows).entries()) {
  frames[name]=[];
  for(let i=0;i<count;i++) {
    const art=pixels(width,height);
    paint(art,i);
    // The top and bottom are edged in short, broken streaks of light.
    // The two ends disintegrate into the rain. All edge pixels are solid.
    for(let y=0;y<height;y++) for(let x=0;x<width;x++) {
      const distance=Math.min(y,height-1-y);
      const edge=name==='draw' && y>=26 && y<=48 && x>=18 && x<=46
        ? 26 : Math.min(x-(height-y)*.27,width-1-x-y*.28);
      const h=hash(x>>2,y);
      if (edge<0 || edge<25 && h>4*edge || distance===0 && h<50) continue;
      const from=(width*y+x)*4, to=(sheet.width*(height*j+y)+width*i+x)*4;
      if(distance===0 || distance===1 && hash(x>>3,y)%6===0)
        art.dot(x,y,(y===0?brass:iron)[2+h%4]);
      art.data.copy(sheet.data,to,from,from+4);
    }
    frames[name].push([i*width,j*height,width,height]);
  }
}
const pigments=new Set();
for(let i=0;i<sheet.data.length;i+=4) if(sheet.data[i+3]) pigments.add(sheet.data.readUInt32BE(i));
if(pigments.size>48)throw Error('Ink overflow '+pigments.size);
writeFileSync(base+'.png',sheet.png());
writeFileSync(base+'.json',JSON.stringify({width:sheet.width,height:sheet.height,frames},null,2)+'\n');
console.log(pigments.size,'opaque pigments in',sheet.width,'×',sheet.height);
