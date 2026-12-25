// Warning shot at the postern. The front plate uses the original door's
// dimensions at four art pixels per world unit. No image resampling.
import { writeFileSync } from 'node:fs';
import { hash, pixels } from './lib/melee-pixels.mjs';
import { ink, tools } from './lib/melee-listeners.mjs';
import { lettingGo } from './lib/melee-yeon-at-door.mjs';

const file='assets/melee/prologue/yeon-at-door';
const wood=[ink,'241b26','39212a','55302b','794533','a5613a','d28b4d','fbc371'];
const iron=[ink,'121626','1d2639','334356','516472','7b9092','a6b9aa','e2e3c0'];
const brass=[ink,'311e27','55312a','804128','aa6031','d78d45','feb966','ffe59b'];
const ember=[ink,'36192a','5f1e2a','902638','b53838','e4533a','fc8c4c','ffdc82'];
const stone=[ink,'111525','182032','253145','394454','55616a','75807d','9c9782'];
const water=[ink,'141f30','203447','325061','437388','739294','9dc2bf','e4dfbd'];

function nail(p,x,y,r=4) {
  const {disc,dot,line}=p;
  disc(x+1,y+2,r+1,ink);
  disc(x,y,r,iron[2]);disc(x-1,y-1,r-1,iron[3]);
  line(x-r+1,y-1,x-1,y-r+1,iron[5],2);
  dot(x-1,y-r+1,iron[7]);dot(x+1,y+2,iron[4]);
}
function ironBand(p,x,y,w,d=17) {
  const {plate,fill,line,dot}=p;
  plate([[x,y+2],[x+4,y],[x+w-3,y],[x+w,y+2],[x+w,y+d],[x,y+d]],iron[1]);
  fill([[x+1,y+3],[x+5,y+1],[x+w-4,y+1],[x+w-1,y+4],[x+w-3,y+d-4],[x+1,y+d-4]],iron[3]);
  line(x+2,y+3,x+w-4,y+1,iron[4]);
  line(x+8,y+1,x+w-5,y+1,iron[5]);
  line(x+1,y+3,x+1,y+d-3,iron[6]);line(x+4,y+d-3,x+w-2,y+d-3,iron[2]);
  for(let i=0;i<w;i++){
    const a=x+3+Math.floor(hash(i,9)*(w-9)*.01),b=y+3+hash(i,13)%(d-5);
    line(a,b,a+hash(i,17)%4,b,iron[hash(i,19)<34?4:2]);
    if(i%6===0)dot(a,y+1,iron[7]);
  }
  if(w>=32)for(let i=12;i<w-6;i+=37)nail(p,x+i,y+Math.floor(d*.43),Math.min(4,Math.floor(d*.3)));
}

function plank(p,x,y,w,h,l=1) {
  const {plate,path,rect,line,dot}=p;
  plate([[x,y+2],[x+2,y],[x+w-2,y],[x+w,y+3],[x+w-1,y+h-2],[x+2,y+h],[x,y+h-6]],wood[l]);
  rect(x+2,y+3,w-6,h-6,wood[l+1]);
  line(x+1,y+4,x+1,y+h-9,wood[l+3]);line(x+2,y+11,x+2,y+h-6,wood[l+2]);
  line(x+w-4,y+2,x+w-5,y+h-1,wood[l]);
  for(let i=0;i<w*2;i++) {
    const u=x+3+hash(i,x)%(w-8),v=y+hash(i,x+3)%(h-9);
    const k=hash(i,x+10);
    const n=Math.max(2,Math.min(y+h-v-2,Math.round(h/6)+k%24));
    path([[u,v],[u+k%3-1,v+n*.4],[u-(i%2),v+n*.55],[u,v+n]],wood[l+i%3]);
    if(i%3===1)line(u+1,v+3,u+1,v+6,wood[l+3]);
    dot(u,v+2,wood[l]);
  }
  path([[x+4,y+2],[x+w-6,y+2],[x+w-3,y+5]],wood[l+3],2);
  for(let i=9;i<h;i+=37){
    const u=x+w*.46+(hash(i,x)%5);
    path([[u,y+i],[u+2,y+i+5],[u+1,y+i+11],[u+3,y+i+14]],wood[l-1]);
    line(u-1,y+i+1,u+1,y+i+6,wood[l+3]);
  }
}

function front(g) {
  const {width}=g;
  const p=tools(g,150,130);
  const {path,rect,plate,line,dot,fill}=p;
  // Rain-dark masonry at both sides, rising into a ribbed arch.
  for(let j=0;j<13;j++)for(let i=0;i<6;i++){
    const x=i*107-221-(j%2)*41,y=j*34-137;
    const grade=hash(i,j)%2+1;
    rect(x,y,107,34,stone[1]);
    plate([[x+2,y+4],[x+7,y],[x+102,y+1],[x+105,y+5],[x+105,y+28],[x+100,y+32],[x+9,y+33],[x+2,y+29]],stone[grade+1]);
    line(x+5,y+3,x+88,y+1,stone[grade+2]);line(x+5,y+6,x+6,y+27,stone[grade+1]);
    for(let k=0;k<83;k++){
      const a=x+5+hash(k,y)%88,b=y+5+hash(k,x)%24;
      line(a,b,a+hash(k,i)%7,b-(k%2),stone[grade+k%3]);
    }
  }
  for(const x of [-46,189]){
    rect(x,-33,44,312,stone[1]);
    for(let i=0;i<8;i++) {
      const y=-48+i*47;
      plate([[x+1,y+7],[x+5,y+2],[x+32,y],[x+40,y+6],[x+38,y+41],[x+6,y+46],[x+1,y+39]],stone[3]);
      path([[x+2,y+34],[x+5,y+5],[x+22,y+2]],stone[5],2);
      for(let k=0;k<40;k++)dot(x+5+hash(k,i)%27,y+6+hash(k+8,x)%32,stone[2+k%3]);
    }
  }
  const woodcut=[[ -5,11],[-5,-34],[16,-55],[56,-78],[86,-86],[103,-86],[130,-77],[168,-54],[188,-35],[188,11]];
  fill(woodcut,wood[2]);
  for(let i=0;i<10;i++) {
    const x=-4+i*19,y=Math.round(-76+Math.abs(4.5-i)*9);
    plank(p,x,y,19,11-y,i<4?2:1);
  }
  path(woodcut.slice(1,9),ink,19);path(woodcut.slice(1,9),iron[3],13);
  path(woodcut.slice(1,9),iron[2],8);path(woodcut.slice(2,8),iron[4],3);
  for(const [x,y] of woodcut.slice(2,-2))nail(p,x,y,5);
  for(const x of [-4,160])plank(p,x,-13,28,327,x<10?2:1);
  for(let i=0;i<7;i++)plank(p,-4+i*28,140,28,174,1+(i%3===1));
  // Iron bars are four pixels wide in the original projection per unit.
  for(const x of [44,136]){
    rect(x-1,-3,10,143,ink);
    rect(x,-3,6,143,iron[2]);rect(x+1,0,3,141,iron[4]);
    line(x,13,x,120,iron[5]);line(x+1,26,x+1,40,iron[6]);
    for(let n=0;n<48;n++){
      const y=hash(n,12)%94+22;
      dot(x+hash(n,56)%5,y,iron[n%2?3:5]);
    }
    for(const y of [12,97,129])ironBand(p,x-4,y,15,7);
  }
  for(const y of [-19,139,207,261])ironBand(p,-5,y,193,18);
  // Keep the aperture transparent all the way down to the sill.
  for(let y=1;y<139;y++)for(let x=24;x<160;x++){
    if((x>=40&&x<=55)||(x>=132&&x<=147))continue;
    g.data.writeUInt32BE(0,((130+y)*width+150+x)*4);
  }
  // Negative space between each bar and its couplings.
  for(const x of [44,136])for(let y=1;y<139;y++)for(let i=-4;i<=11;i++){
    if(i>=-1&&i<=8||[12,97,129].some(top=>y>=top&&y<=top+7))continue;
    g.data.writeUInt32BE(0,((130+y)*width+150+x+i)*4);
  }
  // Over the retaining block only. The arrow does not enter the room.
  plank(p,128,76,24,28,2);
  nail(p,147,81,3);nail(p,146,98,3);
  for(const [x,y] of [[33,159],[111,165],[99,201],[173,66],[7,114]])nail(p,x,y,5);
  for(const [x,y] of [[164,41],[9,94],[49,22],[137,109],[163,61],[105,-14],[33,157]]) {
    line(x,y,x,y+12,water[4]);line(x,y+5,x,y+10,water[6]);
    line(x,y+13,x+1,y+15,water[5],2);dot(x+1,y+14,water[7]);
  }
}

function arrow(g,n) {
  const {line,path,fill,dot}=g;
  const angle=[-.215,-.145,-.247,-.181,-.225,-.201,-.213,-.21][n];
  // Aim and flex about the same tip, never translate the iron on impact.
  const p=(x,y)=>[6+x,45+Math.round(x*angle+y)];
  line(...p(13,0),...p(162,0),ink,7);
  line(...p(20,0),...p(156,0),wood[2],5);
  line(...p(20,-1),...p(160,-1),wood[4],3);
  line(...p(38,-2),...p(86,-2),wood[5]);
  line(...p(38,1),...p(141,1),wood[3]);
  for (const side of [-1,1]){
    for(let i=0;i<12;i++) {
      const u=104+4*i;
      const h=3+Math.min(11,i*2,27-i);
      const feather=[p(u,2*side),p(u+6,side*h),p(u+12,side*(h+1)),p(u+5,2*side)];
      fill(feather,ember[side<0?4:3]);
      path(feather,ember[1]);
      line(...p(u+3,4*side),...p(u+8,side*(h-1)),ember[side<0?5:2]);
      if(side<0&&i%2===0)line(...p(u+7,-h),...p(u+10,-h),ember[6]);
    }
    line(...p(107,side),...p(152,side),wood[5]);
  }
  for(const i of [103,151])for(let j=0;j<4;j++)line(...p(i+j,3),...p(i+j+2,-3),brass[2+j]);
  const points=[p(0,0),p(37,-11),p(31,-3),p(39,0),p(31,4),p(34,11)];
  fill(points,iron[2]);
  fill([p(0,0),p(37,-11),p(26,-2),p(34,0)],iron[4]);
  path([p(28,-2),p(6,0),p(31,1)],iron[6]);
  path([...points,points[0]],ink);
  line(...p(4,-1),...p(35,-10),iron[6]);
  line(...p(12,-4),...p(21,-6),iron[7]);
  line(...p(10,3),...p(27,7),iron[3]);
  path([p(23,-2),p(28,-5),p(26,-2)],iron[1]);
  for(let k=0;k<7;k++)line(...p(30+k,4),...p(32+k,-4),brass[2+(k%3)]);
  dot(...p(32,-4),brass[7]);
}

function splinters(g,n) {
  const {path,line,dot,fill}=g;
  const t=[0,.07,.16,.27,.4,.56,.73,.92][n];
  const p=(x,y)=>[30+x,44+y];
  // A nick in the block. The dark split remains when the chips have fallen.
  path([p(-3,-7),p(-2,-4),p(1,-1),p(0,4),p(5,8)],wood[1],2);
  line(...p(-1,-3),...p(2,-1),wood[6]);
  line(...p(0,4),...p(3,7),wood[4]);
  for(let i=0;i<14;i++) {
    const r=hash(i,5);
    const x=(r-10)*t*1.17, y=295*t*t-(hash(i,31)+34)*t*1.37;
    const w=1+r%6;
    const a=t*23+i*3;
    const d=Math.round(Math.cos(a)*w),e=Math.round(Math.sin(a)*w);
    const q=p(x,y);
    if(y>59)continue;
    const b=p(x+d,y+e), c=p(x+d*.4-e*.44,y+e*.4+d*.44);
    fill([q,b,c],wood[1]);
    line(...q,...b,wood[i%2?4:5],2);line(...c,...b,wood[3]);
    dot(...q,wood[i%3?6:7]);
    if(i%4===0&&t<.43)line(...p(x-5,y+1),...p(x-4,y+2),water[6]);
  }
}

const sheet=pixels(1444,654);
const frames={};
function plate(id,x,y,w,h,count,draw){
  if(x+(w+2)*count-2>sheet.width || y+h>sheet.height) throw Error(id+' outside');
  frames[id]=[x,y,w,h,count];
  for(let n=0;n<count;n++) {
    const g=pixels(w,h);
    draw(g,n);
    const cols=new Set();
    for(let j=0;j<g.data.length;j+=4)if(g.data[j+3])cols.add(g.data.readUInt32BE(j));
    if(cols.size>48)throw Error(id+' palette overflow');
    for(let i=0;i<h;i++)g.data.copy(sheet.data,((y+i)*sheet.width+x+(w+2)*n)*4,i*w*4,(i+1)*w*4);
  }
}
plate('door',1,1,500,408,1,front);
plate('hand',503,1,48,58,8,lettingGo);
plate('chips',503,61,112,106,8,splinters);
// Yeon herself is painted: run docs/melee/pixel-redraw/faces/yeon_bust.py after this script.
frames.yeon=[1,411,158,168,8];
plate('arrow',1,581,178,72,8,arrow);
writeFileSync(file+'.png',sheet.png());
writeFileSync(file+'.json',JSON.stringify({width:sheet.width,height:sheet.height,frames,
  centre:[96,73],impact:[132,88],tip:[6,45],shards:[30,44],door:[-150,-130],hand:[21,76],
},null,2)+'\n');
