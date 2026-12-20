// A second use of the hand extended at the postern. Yeon's bob, woollen hood,
// ochre shoulders and satchel follow prologue/yeon-exit, drawn here at 1:1.
// From the repository root: node scripts/melee-yeon-by-fire.mjs
import { writeFileSync } from 'node:fs';
import { pixels } from './lib/melee-pixels.mjs';

const output = 'assets/melee/prologue/yeon-by-fire';
const ink = '1a1218';
const hose = [ink,'221d29','302c38','44424c','636066','898078','bd9d76'];
const skin = [ink,'512534','90463a','ba6247','df8559','f6ac71','ffd897','ffebbb'];
const hood = [ink,'35222b','59372c','845034','ae6632','d58c3b','f3b756','ffe599'];
const linen = [ink,'342533','5e4140','8f6856','bf956c','e1be8a','ffe2af','fff1cd'];
const leather = [ink,'291b24','442934','603731','94513a','bc7545','eaac64'];
const hair = [ink,'201622','39212a','542d2a','7a4130','a85d36','d89749','ffcb74'];
const water = [ink,'273348','39526a','608289','a2b8a5','dfe8c6'];
const W = 112, H = 96, frames = 6;
const actions = ['brow','cloth','palm','wick','route'];
const atlas = pixels(W * frames, H * actions.length);

// Paint with integer plate offsets. Keep feet, kneecap and bag planted
// while shoulder, elbow, wrist and the angle of the head change separately.
function plates(g, dx = 0, dy = 0) {
  const at = ([x,y]) => [x+dx,y+dy];
  return {
    dot:(x,y,c) => g.dot(x+dx,y+dy,c),
    rect:(x,y,w,h,c) => g.rect(x+dx,y+dy,w,h,c),
    line:(x,y,a,b,c,d) => g.line(x+dx,y+dy,a+dx,b+dy,c,d),
    path:(pts,c,d) => g.path(pts.map(at),c,d),
    fill:(pts,c) => g.fill(pts.map(at),c),
    plate:(pts,c) => {g.fill(pts.map(at),c);g.path([...pts,pts[0]].map(at),ink);},
  };
}

function ground(g) {
  const {plate,fill,path,line,dot,rect}=plates(g);
  const b=leather,p=hose;
  // Folded trailing boot, the heel is visible beyond the planted knee.
  plate([[72,74],[93,72],[94,78],[99,84],[99,91],[94,93],[67,91]],b[1]);
  fill([[85,76],[92,75],[91,81],[96,87],[88,89],[83,87]],b[3]);
  path([[91,78],[90,83],[92,86],[87,86]],b[4]);
  line(90,83,89,87,b[5]);line(94,86,97,89,b[2]);
  plate([[57,52],[74,51],[88,55],[89,69],[81,80],[74,87],[64,89],[55,85],[51,70]],p[2]);
  fill([[57,57],[68,55],[78,66],[73,73],[75,78],[68,85],[60,83],[55,74]],p[3]);
  fill([[62,66],[69,73],[68,81],[60,79],[56,73],[57,66]],p[4]);
  path([[69,59],[62,64],[61,67],[68,65]],p[1]);
  path([[55,75],[59,83],[65,86],[72,85]],p[5]);
  line(74,75,82,68,p[1]);line(80,73,81,73,p[4]);
  // Near boot. Low scuffed toe in the firelight.
  plate([[40,64],[56,65],[54,79],[57,83],[55,92],[48,92],[45,91],[42,93],[28,93],
    [25,91],[25,88],[29,85],[36,83],[40,77]],b[2]);
  fill([[42,69],[51,71],[49,77],[45,79],[42,84],[36,85],[40,80]],b[4]);
  fill([[28,88],[38,85],[43,86],[42,89],[28,90]],b[4]);
  fill([[38,85],[43,83],[48,84],[47,87],[43,87]],b[3]);
  path([[27,89],[30,87],[34,86],[39,86]],b[6]);dot(30,88,hood[7]);
  path([[45,91],[46,89],[53,88],[54,85]],ink);
  line(37,84,41,86,b[5]);line(42,78,49,78,b[2]);
  for(let j=0;j<3;j++){
    line(41-j,75+3*j,50-j,77+3*j,b[1]);line(41-j,74+3*j,46-j,75+3*j,b[5]);
    dot(47-j,75+3*j,hood[6]);
  }
  plate([[38,65],[51,66],[57,65],[55,73],[42,74],[38,72]],b[3]);
  path([[39,67],[40,70],[47,71],[54,70]],b[4]);
  line(39,68,41,68,b[6]);rect(45,69,3,1,b[5]);
  plate([[36,51],[39,46],[48,45],[53,48],[64,57],[60,65],[57,68],[51,69],[39,68],[36,62]],p[2]);
  fill([[39,50],[46,47],[53,52],[52,55],[58,61],[53,65],[41,65],[37,60]],p[3]);
  fill([[38,54],[40,50],[45,49],[49,53],[48,63],[44,60],[42,62],[38,59]],p[4]);
  path([[37,56],[39,51],[44,48],[48,48]],p[6]);
  path([[41,54],[43,57],[48,59]],p[5]);
  path([[48,50],[50,53],[51,61],[57,65]],p[2]);
  line(42,66,51,65,p[1]);line(42,64,46,64,p[5]);
}

function mantle(g,dx,dy,k) {
  const {plate,fill,line,path,rect,dot}=plates(g,dx,dy);
  const m=hood,w=linen;
  const tip=[0,0,1,3,2,1][k];
  plate([[56,25],[73,25],[88,33],[94,47],[95,56],[103-dx,64-dy],[102-dx,71-dy],
    [96-dx,72-dy],[91-dx,77-dy],[80,74],[72,60],[61,56],[54,47],[52,38]],m[2]);
  fill([[83,39],[92,47],[92,58],[101-dx,66-dy],[94,70],[88,64]],m[4]);
  path([[85,43],[90,51],[95,62],[101-dx,68-dy],[96,70]],m[5]);
  path([[89,56],[95,68],[95,71]],m[1]);
  fill([[57,34],[73,30],[81,48],[75,58],[66,54],[57,45]],hose[2]);
  path([[59,37],[59,44],[65,50]],leather[5],2);
  path([[63,35],[66,43],[71,49]],leather[3],2);
  // A loose tail of the wool scarf catches up after she bends.
  plate([[73,25],[82,26],[94,39],[101+tip,56],[97+tip,54],[95+tip,56],[89,45],[77,38]],w[3]);
  fill([[79,28],[84,31],[92,41],[98+tip,53],[92,48],[83,36]],w[4]);
  path([[82,29],[90,37],[98+tip,50]],w[5]);
  line(95+tip,51,97+tip,54,w[2]);
  // Ochre capelet and two rows of top stitching.
  plate([[68,30],[77,28],[84,31],[91,42],[93,48],[91,52],[84,46],[76,49],[69,47],[65,41]],m[3]);
  fill([[68,33],[78,30],[84,34],[88,42],[80,44],[73,45],[68,40]],m[4]);
  fill([[69,34],[74,31],[79,33],[83,40],[77,39],[75,42],[70,40]],m[5]);
  path([[68,38],[70,42],[75,45],[82,44],[88,45],[91,48]],m[2]);
  line(73,34,79,38,m[6]);line(74,35,76,35,m[7]);
  line(83,38,86,43,m[3]);line(81,43,85,43,m[5]);
  for (let j=0;j<3;j++) rect(72+4*j,46+(j===1?1:0),2,1,m[5]);
  // Bone hood folded around her throat, front knot pinned with brass.
  plate([[50,29],[64,20],[74,20],[81,26],[73,34],[65,38],[56,38],[50,36]],w[3]);
  fill([[51,31],[63,28],[71,22],[76,22],[76,26],[64,35],[58,35]],w[5]);
  path([[54,29],[57,32],[63,32],[71,26],[75,25]],w[2]);
  path([[53,32],[57,35],[61,35],[68,32],[72,28]],w[6]);
  line(51,32,55,34,w[7]);line(69,30,74,26,w[5]);dot(74,27,w[7]);
  line(59,37,64,37,w[4]);line(67,35,70,33,w[4]);
  rect(56,36,5,4,ink);rect(57,37,3,2,m[4]);line(57,37,58,37,m[7]);
}

function pouch(g) {
  const {plate,fill,line,path,dot,rect}=plates(g);
  const b=leather;
  plate([[74,48],[90,47],[94,53],[97,66],[93,71],[80,74],[77,69],[76,56]],b[2]);
  fill([[78,54],[90,52],[94,66],[90,69],[81,71]],b[3]);
  path([[79,59],[82,67],[90,67]],b[4]);
  line(81,65,90,64,b[2]);line(82,71,88,70,b[5]);
  plate([[75,51],[85,48],[92,49],[94,56],[90,61],[80,63],[76,59]],b[3]);
  fill([[76,52],[90,50],[93,55],[86,57],[79,58]],b[4]);
  path([[78,58],[81,60],[89,58],[91,56]],b[5]);
  for(let x=80;x<=89;x+=3)dot(x,52-Math.floor((x-80)/4),b[6]);
  rect(83,56,5,8,b[1]);rect(84,57,3,5,b[4]);line(84,60,86,60,hood[6]);dot(84,59,hood[7]);
}

function restingArm(g,dx,dy,k) {
  const {plate,fill,path,line,dot}=plates(g);
  const b=leather,p=hose,h=skin;
  const x=[0,0,-1,-2,-1,0][k];
  plate([[76+dx,49+dy],[83+dx,46+dy],[89+dx,49+dy],[85+dx,55+dy],[75,59],[68+x,63],[64+x,57]],p[2]);
  fill([[80+dx,50+dy],[85+dx,49+dy],[82+dx,53+dy],[71+x,59],[68+x,56]],p[4]);
  path([[79+dx,49+dy],[77+dx,53+dy],[78+dx,56+dy]],p[1]);
  line(76+dx,50+dy,72+x,55,p[5]);
  plate([[70+x,52],[74+x,52],[78+x,58],[73+x,61],[67+x,55]],b[3]);
  line(70+x,53,74+x,58,b[5]);dot(71+x,54,hood[7]);
  plate([[61+x,55],[68+x,53],[73+x,59],[67+x,62],[64+x,65],[59+x,65],[56+x,63],[57+x,59]],h[3]);
  fill([[58+x,59],[65+x,55],[69+x,56],[66+x,61],[60+x,63],[57+x,62]],h[5]);
  path([[58+x,58],[61+x,57],[63+x,55],[66+x,55]],h[6]);
  for(let j=0;j<3;j++)line(60+x+j*2,61+j%2,59+x+j*2,64,h[2]);
  line(61+x,62,61+x,63,h[5]);line(59+x,59,63+x,58,h[7]);
}


function face(g,dx,dy,k) {
  const {plate,fill,path,line,dot,rect}=plates(g,dx,dy);
  const h=hair,s=skin;
  // Dark bob behind the ear. One caught lock against the lighter hood.
  plate([[44,15],[47,10],[55,6],[63,6],[70,9],[73,13],[76,14],[75,20],
    [73,24],[71,25],[72,29],[67,26],[64,27],[58,30],[49,28],[44,24],[45,20],[42,22]],h[2]);
  fill([[64,14],[73,13],[74,19],[71,20],[67,25],[61,25]],h[3]);
  line(68,15,74,16,h[4]);line(71,22,74,19,h[4]);
  plate([[47,17],[53,11],[61,14],[67,20],[65,25],[62,27],[61,30],[56,31],[51,28],[48,26],[45,24],[47,22]],s[3]);
  fill([[48,16],[52,14],[58,16],[61,21],[59,25],[54,29],[51,28],[48,25],[46,24],[48,21]],s[5]);
  fill([[47,18],[50,15],[54,17],[51,20],[50,24],[47,24]],s[6]);
  line(47,24,49,23,s[7]);line(52,28,55,29,s[6]);
  rect(51,24,4,1,s[4]);line(50,26,52,26,s[2]);dot(51,27,s[6]);
  path([[51,18],[54,18],[57,19]],h[2]);
  if(k!==4) {
    line(50,21,55,21,ink);dot(51,22,h[1]);dot(52,22,h[2]);
    dot(53,22,s[7]);dot(54,22,s[6]);dot(55,20,ink);
  }else path([[50,22],[52,23],[55,22]],ink);
  path([[60,22],[62,20],[64,21],[64,23],[62,25]],s[5]);dot(62,23,s[2]);dot(62,25,hood[7]);
  // High-contrast strands, part and flyaways. Light is from the fire at left.
  plate([[43,17],[45,12],[50,9],[52,6],[59,5],[64,6],[67,6],[72,11],[74,14],
    [71,14],[70,17],[66,16],[70,20],[64,20],[61,18],[61,21],[56,18],[51,14],[48,17],[46,23],[43,24]],h[2]);
  fill([[44,17],[48,12],[54,8],[63,7],[69,10],[71,13],[65,12],[69,15],[62,15],
    [64,18],[58,16],[51,12],[48,15],[45,20]],h[3]);
  path([[45,15],[50,10],[55,9],[60,11],[65,12]],h[5]);
  path([[48,11],[52,8],[60,7],[65,8],[67,9]],h[4]);
  path([[44,17],[46,16],[48,13],[51,12]],h[6]);
  rect(46,13,2,1,h[7]);rect(52,9,2,1,h[6]);dot(50,10,h[7]);
  path([[52,11],[57,14],[62,15]],h[4]);
  path([[55,11],[58,13],[61,13]],h[5]);line(60,11,63,11,h[6]);
  path([[65,15],[71,17],[75,15]],h[4]);
  path([[55,15],[59,19],[59,23],[57,24]],h[2]);
  line(57,18,58,20,h[5]);dot(43,20,h[4]);dot(46,20,h[6]);
  line(45,10,49,9,h[3]);dot(44,11,h[7]);
}

function sleeve(g,dx,dy,wx,wy) {
  const {fill,plate,path,line,dot}=plates(g);
  const x=47+dx,y=Math.max(44+dy, Math.round((wy+39)/2)+2);
  const p=hose,m=hood;
  // The cuff pivots at the same point as her thumb.
  plate([[54+dx,32+dy],[59+dx,41+dy],[x+3,y+4],[wx+1,wy+5],[wx-2,wy],
    [wx+2,wy-5],[x-2,y-5]],p[2]);
  fill([[x,y-4],[x+1,y],[wx+4,wy+2],[wx+3,wy-4]],p[4]);
  path([[wx+1,wy-4],[x-2,y-4],[x+2,y-7]],p[5]);
  path([[x-3,y-4],[x-1,y],[x-3,y+2]],p[2]);
  line(x-5,y-4,x-6,y-1,p[3]);dot(x-5,y,p[5]);
  line(wx+2,wy-4,wx+3,wy+4,leather[3],2);line(wx+2,wy-4,wx+2,wy+1,leather[5]);
  dot(wx+3,wy-3,m[7]);
  plate([[52+dx,28+dy],[61+dx,36+dy],[57+dx,45+dy],[53+dx,49+dy],[x-4,y-5],[x-4,41+dy]],m[3]);
  fill([[52+dx,31+dy],[58+dx,36+dy],[54+dx,44+dy],[x-2,y-6],[47+dx,39+dy]],m[4]);
  path([[52+dx,32+dy],[47+dx,39+dy],[x-3,y-6],[x+4,44+dy]],m[5]);
  line(46+dx,39+dy,49+dx,36+dy,m[7]);dot(51+dx,37+dy,m[6]);
}


const wrists = {
  brow:  [[40,49],[36,43],[31,38],[28,36],[27,37],[29,39]],
  cloth: [[40,49],[36,51],[33,57],[30,64],[29,68],[30,67]],
  palm:  [[40,47],[39,44],[35,45],[32,49],[30,51],[30,50]],
  wick:  [[40,49],[38,48],[36,44],[35,40],[34,36],[34,37]],
  route: [[40,49],[36,46],[33,49],[31,53],[31,55],[32,55]],
};

function reach(g,action,k,wx,wy) {
  const {plate,fill,path,line,dot,rect}=plates(g,wx,wy);
  const p=skin;
  if(action==='brow') {
    const tilt=[3,0,-2,0,1,1][k];
    plate([[1,-3],[2,2],[-4,3],[-7,5+tilt],[-8,4+tilt],[-7,2+tilt],[-12,2+tilt],
      [-13,tilt],[-10,-2+tilt],[-7,-2+tilt],[-5,-4],[-2,-4]],p[3]);
    fill([[-11,tilt],[-6,-1+tilt],[-4,-3],[0,-2],[0,1],[-6,1+tilt]],p[5]);
    line(-11,-1+tilt,-7,-1+tilt,p[6]);line(-6,-2,-4,-3,p[7]);
    line(-8,1+tilt,-6,1+tilt,p[2]);dot(-9,tilt,p[7]);
    if(k===4||k===5){
      for(const [x,y] of k===4?[[-14,3],[-12,6],[-9,8]]:[[-17,7],[-13,12]])dot(x,y,linen[4]);
    }
    return;
  }
  if(action==='cloth') {
    const l=water;
    const drift=[1,3,4,2,1,0][k], end=[14,16,18,20,23,23][k];
    plate([[-12,0],[-4,-2],[-2,3],[-3+drift,10],[-6+drift,end],[-11+drift,end-2],
      [-15,19],[-14,10],[-16,6]],l[2]);
    fill([[-12,1],[-5,1],[-6+drift,12],[-10+drift,end-3],[-12,12],[-14,14]],l[3]);
    path([[-15,6],[-12,1],[-10,1],[-11,7],[-13,10],[-14,15]],l[4]);
    line(-15,5,-12,1,l[5]);path([[-9,6],[-8,10],[-11,14]],l[2]);
    path([[-13,16],[-10+drift,end-4],[-7+drift,end-2]],l[5]);
  }
  if(action==='route') {
    const edge=[0,2,6,12,15,16][k];
    const x=-9-edge,y=1+Math.floor(k/2);
    plate([[-3,-1],[x,y-3],[x-2,y+6],[x+2,y+11],[-6,13],[-3,10]],linen[3]);
    fill([[-5,0],[x+1,y-2],[x,y+6],[x+4,y+9],[-5,11]],linen[5]);
    path([[x+3,y-1],[x+4,y+3],[x+6,y+9]],linen[4]);
    line(x+2,y-2,-5,-1,linen[7]);
    if(edge>=6){
      path([[x+2,y+6],[x+7,y+4],[x+10,6],[-6,4]],leather[3]);
      line(x+6,y+2,x+8,y+2,skin[2]);dot(x+7,y+1,skin[2]);
      dot(x+9,y+7,water[2]);line(x+8,y+5,x+8,y+7,water[3]);
    }
  }
  if(action==='wick') {
    const m=hood;
    path([[-10,6],[-12,4],[-12,0],[-9,-3],[-6,-3]],ink,3);
    path([[-10,6],[-12,4],[-12,0],[-9,-3],[-6,-3]],m[5]);
    plate([[-10,4],[-8,3],[-6,3],[-4,5],[-1,8],[-3,9],[-4,18],[-1,20],[-3,22],
      [-13,22],[-15,20],[-13,18],[-14,10],[-15,8]],m[2]);
    rect(-12,9,8,9,m[5]);rect(-11,10,5,6,m[6]);
    path([[-10,16],[-10,13],[-8,10+k%3],[-8,14],[-6,15]],linen[7],2);
    path([[-13,10],[-8,13],[-3,10]],m[3]);line(-9,9,-9,17,m[3]);
    line(-13,8,-3,8,m[5]);line(-12,18,-4,18,m[4]);line(-10,19,-7,19,m[6]);
    rect(-9,5,2,1,m[6]);line(-13,20,-10,20,m[5]);
  }
  if(action==='palm') {
    plate([[1,-2],[2,2],[-6,5],[-11,4],[-15,2],[-15,0],[-11,1],
      [-8,0],[-11,-2],[-10,-3],[-6,-2],[-4,-3]],p[3]);
    fill([[-13,1],[-8,1],[-6,-1],[0,-2],[0,1],[-6,3],[-9,3]],p[5]);
    path([[-13,1],[-9,2],[-5,-1],[-3,-1]],p[7]);dot(-8,-1,p[6]);
  } else {
    plate([[1,-3],[1,2],[-3,3],[-6,4],[-8,2],[-9,-1],[-7,-3],[-4,-4]],p[3]);
    fill([[-8,-1],[-6,-2],[-3,-3],[0,-2],[0,0],[-6,2]],p[5]);
    line(-7,-2,-4,-3,p[6]);dot(-6,-2,p[7]);
    line(-6,0,-6,2,p[2]);line(-4,0,-3,2,p[3]);
  }
}


for(const [row,action] of actions.entries()) {
  for(let k=0;k<frames;k++){
    const dx=[1,0,-2,-4,-5,-4][k],dy=[0,0,1,2,3,2][k];
    const [wx,wy]=wrists[action][k];
    const g=pixels(W,H);
    ground(g);
    mantle(g,dx,dy,k);
    sleeve(g,dx,dy,wx,wy);
    pouch(g);
    restingArm(g,dx,dy,k);
    const lift=action==='wick'&&k>=3 ? -1 : action==='cloth'&&k>=2 ? 2 : 0;
    face(g,dx+[1,1,0,-1,-1,-1][k],dy+lift,k);
    reach(g,action,k,wx,wy);
    for(let y=0;y<H;y++) {
      g.data.copy(atlas.data, ((y+row*H)*atlas.width+k*W)*4,y*W*4,(y+1)*W*4);
    }
  }
}
writeFileSync(output+'.png',atlas.png());
writeFileSync(output+'.json',JSON.stringify({
  cell:[W,H],frames,actions,pivot:[42,92],facing:'left',
  wrists,hold:5,
},null,2)+'\n');
