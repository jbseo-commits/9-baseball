// One travelling lamp between the kiln and the bridge. Real art pixels,
// with separate panes, flames, outer ribs and keepsakes. Rebuild from root
// with node scripts/melee-road-lamp.mjs.
import { writeFileSync } from 'node:fs';
import { pixels, hash } from './lib/melee-pixels.mjs';

const root = 'assets/melee/prologue/road-lamp';
const atlas = pixels(416, 238);
const frames = {};
const ink = '1a1218';
const black = '0e101b';
const brass = [ink,'37202a','603232','8b5038','b77543','dca25e','ffcf80','fff5cb'];
const steel = [black,'17182a','282b3d','404555','5a6873','7e908e','b8c5ad','ffeed0'];
const glass = [black,'17182a','232d42','2f4659','3d596c','627d88','a0b7af','e8e3c3'];
const heat = [ink,'45192a','73252a','a43623','d15926','fc8c32','ffbd4a','ffda6e','ffed98','fff8c0'];
const red = [ink,'3f1929','6c1f2e','992d30','c74b36','e77b4f'];
const flax = [ink,'39242a','654036','986043','d9a85e','ffe398'];

function frame(id, x,y,w,h, paint) {
  const g=pixels(w,h);
  paint(g);
  frames[id]=[x,y,w,h];
  for(let i=0;i<h;i++)g.data.copy(atlas.data,((i+y)*atlas.width+x)*4,i*w*4,(i+1)*w*4);
}

function stud(g,x,y,light=1) {
  g.disc(x,y,2,ink);
  g.disc(x,y,1,brass[2+light]);
  g.line(x-1,y-1,x,y-1,brass[5+light]);g.dot(x-1,y,brass[4+light]);
}

// Six faces. Leave the sides of the bell house in blue when it catches.
function panes(g,level) {
  const { fill,path,line,rect,dot }=g;
  const rim = level ? heat : glass;
  fill([[19,52],[85,52],[76,111],[30,111]],black);
  fill([[20,53],[34,59],[38,109],[30,105]],glass[3]);
  fill([[68,59],[83,53],[75,105],[65,110]],glass[2]);
  fill([[23,57],[32,62],[35,102],[30,100]],level?heat[3]:glass[4]);
  fill([[71,62],[81,58],[74,100],[67,103]],level?heat[2]:glass[1]);
  for(let y=60;y<110;y++) {
    const inset=Math.floor((y-59)/11);
    for(let x=34+inset;x<=69-inset;x++) {
      const grain = hash(x>>1,y)>>5;
      const d=Math.floor(Math.hypot(x-51,.63*(y-92))+.4*grain);
      const tier=level === 0 ? (y<70 || x>=65 ? 2 : y<78 || y>100 ? 3 : 4) :
        level===1 ? (d<5?5:d<11?3:d<15?2:1) : d<7?7:d<11?6:d<15?5:d<19?4:d<22?3:2;
      dot(x,y,rim[tier]);
    }
  }
  if(level===0) {
    fill([[36,71],[64,70],[38,91]],glass[3]);
    fill([[41,91],[49,84],[58,88],[67,79],[66,106],[38,105]],glass[2]);
    path([[40,95],[44,91],[47,92],[55,88],[57,89],[61,86],[65,87]],glass[4]);
    path([[25,67],[26,70],[26,73],[27,77],[27,79]],glass[6]);
    path([[29,88],[30,94],[30,97]],glass[5]);
    path([[78,65],[74,88],[73,89]],glass[4]);
    line(38,73,44,68,glass[6],2);line(37,79,46,71,glass[5]);
    line(39,85,41,83,glass[6]);dot(42,82,glass[7]);
    line(59,68,63,68,glass[5]);
    line(63,91,60,95,glass[4]);
  } else {
    // A little flame reflected in each side window.
    fill([[30,91],[29,79],[31,83],[32,89],[32,94]],heat[level+3]);
    fill([[71,92],[73,81],[73,88],[74,84],[73,93]],heat[level+2]);
    path([[24,65],[27,82],[27,87]],brass[5]);
    line(38,72,44,67,brass[6],2);
    line(39,79,43,75,brass[5]);
    line(38,85,40,83,brass[4]);
    path([[65,77],[66,82],[65,90]],heat[3]);
  }
  // Oil cup, not a floating flame.
  fill([[35,104],[42,103],[45,97],[57,97],[61,103],[68,104],[68,112],[34,112]],ink);
  rect(42,101,18,7,brass[2]); rect(45,99,12,3,brass[3]);
  line(40,104,49,104,brass[5]);line(45,99,53,99,brass[6]);
  rect(48,94,7,5,ink);rect(49,95,4,2,level?heat[6]:brass[4]);
  line(51,94,50,91,ink,2);
  if(level)rect(50,91,3,2,heat[level+4]);
}
for(let i=0;i<3;i++)frame(['empty','coal','gold'][i],104*i,0,104,148,g=>panes(g,i));

function band(g,points,metal,depth) {
  const {path,line}=g;
  for(let i=depth+1;i>=-1;i--){
    const y=i===depth+1||i<0;
    const p=points.map(([x,v])=>[x,v+i]);
    path(p,y?ink:metal[i===0?5:i===1?3:i===depth?1:2]);
    if(y)continue;
    const [a,b,c,d]=p;
    line(...a,...b,metal[i===0?6:i===1?5:i===depth?2:3]);
    line(...b,...c,metal[i===0?5:i===1?3:i===depth?1:2]);
    line(...c,...d,metal[i===0?3:i===1?2:1]);
    if(i===0)line(b[0],b[1],b[0]+9,b[1],metal[7]);
  }
}

frame('cage',312,0,104,148,g=>{
  const {path,line,fill,rect,dot,disc}=g;
  const b=brass, s=steel;
  // Swing handle and the last oval link of the chain.
  const loop=[[24,49],[24,38],[30,27],[46,15],[58,15],[75,27],[80,38],[80,49]];
  path(loop,black,7);path(loop,s[2],4);path(loop,s[4],2);
  path([[22,40],[22,37],[28,26],[42,16]],s[6]);
  path([[29,26],[40,18]],s[7]);path([[64,21],[74,28],[78,37]],s[3]);
  for(const x of [27,75]){disc(x,31,4,ink);disc(x,31,3,b[3]);rect(x-2,29,3,1,b[6]);dot(x-1,30,b[5]);}
  path([[48,5],[50,2],[54,2],[56,5],[56,17],[54,20],[50,20],[48,17],[48,5]],black,6);
  path([[48,5],[50,2],[54,2],[56,5],[56,16],[54,19],[50,19],[48,16],[48,5]],b[3],3);
  line(47,5,47,14,b[6]);line(48,4,51,1,b[7]);line(55,6,55,13,b[5]);line(49,20,54,20,b[5]);
  line(52,0,52,8,ink,5);line(52,0,52,7,s[4],2);line(51,1,51,6,s[6]);
  // Ribbed hood. Rivets sit on the side planes; the vents are cut through the front.
  fill([[17,53],[34,38],[41,34],[42,29],[61,29],[62,35],[71,39],[87,53],[68,63],[33,63]],black);
  fill([[19,52],[35,39],[43,35],[58,35],[40,53],[34,58]],b[3]);
  fill([[41,37],[62,37],[72,58],[32,58]],s[3]);
  fill([[63,36],[70,40],[85,52],[72,57]],s[2]);
  fill([[32,49],[43,38],[50,37],[43,52]],s[4]);
  fill([[56,39],[61,38],[67,53],[60,52]],s[2]);
  path([[21,51],[35,39],[42,35]],b[6],2);
  line(22,51,35,40,b[7]);path([[28,52],[35,44],[39,42]],b[5]);
  path([[31,56],[40,39],[45,36]],ink,4);line(31,54,40,38,b[5],2);line(31,53,38,40,b[7]);
  line(62,37,72,56,ink,4);line(61,38,70,55,b[3],2);
  path([[52,38],[49,42],[47,46],[46,53],[57,53],[56,46],[53,39]],ink);
  for(let i=0;i<5;i++) {
    const x=39+6*i, y=46+Math.abs(i-2);
    line(x,y,x+1,y+5,black,4);line(x+2,y+1,x+3,y+5,s[5]);dot(x,y-2,s[5]);
  }
  band(g,[[37,31],[43,33],[60,33],[66,31]],b,3);
  fill([[43,30],[45,26],[58,26],[61,30]],s[3]);
  line(44,28,54,28,s[6]);rect(48,24,8,3,ink);rect(49,24,3,2,b[5]);
  // Bottom weight and the oil reservoir, one plane for each face.
  fill([[26,105],[76,105],[73,118],[61,123],[41,123],[31,117]],black);
  fill([[30,109],[71,109],[68,118],[60,122],[41,122],[33,117]],s[3]);
  for(let k=0;k<5;k++){rect(39+6*k,114,3,6,s[1]);rect(39+6*k,114,1,4,s[k>2?4:5]);}
  band(g,[[34,117],[41,120],[61,120],[69,117]],b,3);
  disc(51,126,5,ink);disc(51,126,3,b[3]);line(48,125,51,124,b[6],2);
  // The pillars follow the perspective of the glass.
  for(const [i,[x,y,dx,dy]] of [[20,55,28,107],[33,61,37,110],[70,61,65,110],[84,55,75,107]].entries()) {
    const lit=i<2;
    line(x,y,dx,dy,black,6);
    line(x,y,dx,dy,s[lit?3:2],4);
    line(x-1,y,dx-1,dy,s[lit?5:4]);
    line(x+1,y,dx+1,dy,s[lit?2:1]);
    for(const t of [.12,.84]) {
      const x0=Math.round(x+(dx-x)*t),y0=Math.round(y+(dy-y)*t);
      rect(x0-3,y0-2,7,5,ink);rect(x0-3,y0-1,7,2,b[lit?4:2]);rect(x0-2,y0-1,3,1,b[lit?6:4]);
    }
  }
  for(const flip of [0,1]) {
    const side=flip?-1:1, center=flip?67:36;
    const curl=[[center,79],[center+side*3,72],[center+side*5,71],[center+side*7,72],[center+side*7,75],[center+side*5,75],[center+side*5,74]];
    const foot=[[center,91],[center+side*6,98],[center+side*8,100],[center+side*8,104],[center+side*5,104],[center+side*5,102]];
    for (const points of [curl,foot]){
      path(points,ink,4);path(points,b[flip?3:5],2);
      dot(...points[2],b[flip?5:7]);
    }
  }
  band(g,[[15,51],[33,56],[70,56],[88,51]],b,5);
  band(g,[[24,104],[37,108],[65,108],[78,104]],b,5);
  for(const [x,y] of [[20,55],[33,59],[70,59],[82,55],[29,108],[38,111],[64,111],[73,108]])stud(g,x,y,x<52?1:0);
  fill([[43,57],[52,50],[61,57],[56,63],[52,69],[47,63]],ink);
  fill([[45,57],[52,52],[59,57],[52,66]],b[4]);
  path([[45,57],[52,52],[57,56]],b[6]);line(47,56,51,53,b[7]);
  fill([[48,57],[52,54],[56,57],[52,63]],s[1]);rect(51,56,2,4,b[5]);dot(51,56,b[7]);
  for (const [x,y] of [[40,57],[62,57],[47,109],[61,109]])line(x,y,x+3,y,b[6]);
  // Salt deposits and tiny highlights on worn metal.
  for (let j=0;j<24;j++) {
    const x=34+hash(j,4)%35,y=57+hash(j,7)%4;
    if(x<45||x>59)dot(x,y,b[hash(j,8)%3+2]);
  }
});

const flames=[
  [[8,29],[4,24],[4,20],[7,21],[10,17],[9,14],[11,10],[10,6],[14,11],[16,17],[14,20],[16,22],[19,18],[18,25],[15,29]],
  [[9,29],[4,24],[4,17],[6,21],[9,18],[10,14],[13,10],[13,5],[16,2],[15,9],[17,14],[14,17],[14,21],[16,21],[18,16],[19,23],[15,29]],
  [[9,29],[5,24],[5,20],[8,16],[8,21],[10,19],[10,12],[14,8],[15,5],[16,9],[14,14],[16,18],[15,21],[17,22],[18,18],[18,25],[15,29]],
  [[8,29],[4,24],[5,19],[8,22],[7,17],[9,12],[8,8],[12,11],[14,16],[13,20],[16,19],[17,16],[19,20],[18,26],[15,29]],
];
for(let i=0;i<4;i++)frame('flame'+i,24*i,148,24,32,({fill,dot,line})=>{
  fill(flames[i],heat[7]);
  const n=[1,-1,1,0][i];
  fill([[9,28],[6,24],[8,25],[10,21],[11+n,15],[14,20],[14,25],[16,23],[15,27],[13,29]],heat[8]);
  fill([[10,28],[9,25],[12+n,21],[14,26],[12,28]],heat[9]);
  line(10,29,14,29,heat[5]);
  dot(7+i*2,5-i,heat[8]);
});
frame('hero',96,148,38,70,({fill,path,line,dot})=>{
  // A strip of scarf, tied at the hinge.
  const r=red;
  path([[27,9],[18,15],[11,13],[6,9],[7,4],[20,6],[29,10],[35,7]],ink,5);
  path([[26,8],[14,6],[8,7],[12,11],[20,12],[27,8]],r[3],3);
  line(9,5,18,5,r[5]);line(14,6,22,7,r[4]);
  fill([[29,8],[28,17],[21,36],[16,42],[10,61],[8,55],[4,59],[6,43],[16,28],[17,17],[24,9]],ink);
  fill([[26,12],[20,16],[18,28],[8,44],[6,54],[11,50],[15,41],[19,37],[23,24]],r[3]);
  fill([[25,13],[23,23],[20,27],[17,39],[12,47],[11,57],[18,42],[23,35],[27,16]],r[2]);
  path([[23,12],[19,16],[18,27],[15,33],[8,44]],r[5]);
  path([[24,15],[21,20],[21,25],[19,28]],r[4],2);
  path([[12,43],[11,49],[10,50]],r[4]);
  fill([[17,10],[21,3],[27,2],[32,7],[31,14],[27,18],[21,16]],ink);
  fill([[19,10],[21,5],[26,4],[30,8],[28,14],[24,16]],r[3]);
  path([[19,9],[25,5],[28,7]],r[5]);line(22,12,26,9,r[4],2);
  dot(23,7,r[5]);
});
frame('liv',134,148,38,76,({line,path,disc,rect,fill,dot})=>{
  const p=flax;
  const turns=[[22,13],[14,5],[9,6],[8,10],[12,14],[24,11],[29,7],[34,8]];
  for(const [d,c] of [[6,ink],[4,p[2]],[2,p[4]]])path(turns,c,d);
  path([[10,5],[14,5],[18,9]],p[5]);
  for(const [x,y] of [[12,12],[14,7],[10,8],[16,12]])line(x,y,x+1,y+2,p[1]);
  for(const [a,b] of [[21,16],[26,23]]) {
    line(a,9,b,54,ink,6);line(a,8,b,54,p[2],4);line(a-1,10,b-1,54,p[4]);
    for(let i=17;i<55;i+=4) {
      const x=Math.round(a+(b-a)*(i-9)/45);
      line(x-2,i,x,i+1,p[5]);line(x-2,i+1,x+1,i+2,p[1]);
    }
  }
  // Sailor's stopper knot.
  for(const y of [10,15,20,47,51]) {
    const x=y<30?23:19;
    line(x-4,y+1,x+4,y-1,ink,7);line(x-4,y+1,x+4,y-1,p[3],4);
    line(x-5,y,x,y-2,p[5]);line(x+1,y-2,x+4,y-3,p[4]);
  }
  for (const [x,y] of [[15,56],[23,57]]) {
    disc(x,y,5,ink);disc(x,y,4,steel[3]);rect(x-2,y-2,3,1,steel[6]);dot(x-3,y,steel[5]);
    fill([[x-2,y+4],[x+2,y+4],[x+3,y+12],[x-3,y+11]],p[1]);
    line(x-1,y+5,x-2,y+10,p[4]);line(x,y+5,x,y+12,p[3]);
  }
});
writeFileSync(root+'.png',atlas.png());
writeFileSync(root+'.json',JSON.stringify(frames,null,2)+'\n');
