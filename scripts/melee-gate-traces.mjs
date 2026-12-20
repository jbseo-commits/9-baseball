// For the two pieces of evidence in the courtyard. Separate live cels for
// each pair of gloves. Every point and coverage decision uses the art grid.
import { writeFileSync } from 'node:fs';
import { pixels, hash } from './lib/melee-pixels.mjs';
import { gilt, iron, red } from './lib/melee-listeners.mjs';
import { turnArrow, touchWall } from './lib/melee-gate-hands.mjs';

const file='assets/melee/prologue/gate-traces';
const night='0c101b';
const blues=[night,'121b29','1d2a39','253949','334e5d','4c6972','7b9894','c4c7ab'];
const rock=[night,'181b26','222937','323a47','484f55','606463','868376','bca681'];
const moss=[night,'12222a','243334','36463c','485440','66705a','a19969'];
const mud=[night,'261e25','442f2b','624237','875c3d','b17a4e','cb9a6c'];

function ripple(g,x,y,w,light) {
  const {line,dot}=g;
  line(x-w,y,x+w,y,blues[1]);
  line(x-w+1,y-1,x-1,y-2,blues[light-1]);
  line(x+1,y+1,x+w-2,y,blues[light]);
  dot(x+2,y+2,blues[light-1]);
}

function paving(g) {
  const {width,height,rect,fill,path,line,dot}=g;
  rect(0,0,width,height,night);
  for(let j=-1;j<25;j++) {
    const y=j*18;
    for(let i=-1;i<17;i++){
      const x=i*41+(j%2)*21;
      const lift=Math.min(4,Math.max(1,Math.round(4.45-Math.abs(x-217)/64-Math.abs(y-134)/97)));
      const r=hash(i,j);
      const u=3+r%5;
      fill([[x+2,y+7],[x+5,y+2],[x+35,y+1],[x+40,y+2],[x+40,y+13],[x+36,y+18],[x+3,y+17]],blues[Math.max(1,lift-1)]);
      fill([[x+4,y+4],[x+10,y+2],[x+36,y+1],[x+39,y+u],[x+34,y+12],[x+u,y+15],[x+2,y+11]],blues[lift]);
      line(x+6,y+2,x+29-r%6,y+1,blues[lift+1]);
      path([[x+35,y+1],[x+39,y+2],[x+39,y+8]],blues[lift===4?4:lift-1]);
      for(let n=0;n<25;n++) {
        const a=x+5+hash(n,r)%27,b=y+3+hash(r,n+27)%10;
        line(a,b,a+hash(n,r+n)%7,b-1,blues[Math.max(1,lift+(n%4===1?1:-1))]);
      }
      if(r<35)path([[x+7,y+2],[x+12,y+5],[x+19,y+6],[x+18,y+9],[x+27,y+12]],blues[1]);
      if(r%3===0)line(x+4,y+13,x+17,y+13,blues[lift]);
    }
  }
  // Reflections of the slitted window and a little copper on the wet joints.
  for (let i=0;i<270;i++) {
    const y=hash(i,27)*2+79;
    const x=252+Math.round((y-190)*-.44)+hash(i,0)%40-14;
    const n=hash(i,8);
    if(n%3===0)line(x-3,y,x+6,y,blues[n>90?6:4]);
    if(n<57)line(578-x,y,580-x+n%6,y,iron[n<26?2:3]);
    if(n<10)line(578-x,y-1,581-x,y-1,gilt[3]);
  }
  for(let n=0;n<100;n++) {
    const x=hash(n,4)*6, y=hash(n,0)*4;
    ripple(g,x,y,6+hash(n,y)%9,3+n%3);
  }
  for(const [x,y,k] of [[263,179,6],[379,186,4],[309,142,5],[221,201,4],[349,211,5]]){
    ripple(g,x,y,13,k);ripple(g,x+2,y-1,8,k-1);
    path([[x-3,y-3],[x,y-2],[x+2,y-5]],blues[k]);dot(x+4,y-6,blues[k-1]);
  }
  // Broken fletching from an earlier shot.
  for(const [x,y,angle] of [[165,202,-.41],[394,222,.34],[279,245,-.32],[315,126,-.27]]){
    const point=(u,v)=>[Math.round(x+u),Math.round(y+u*angle+v)];
    const end=hash(x,y)%32+24;
    line(...point(1,1),...point(end,1),night,3);
    line(...point(1,0),...point(end,0),mud[3]);line(...point(7,-1),...point(18,-1),mud[4]);
    for(let n=2;n<16;n+=3){
      line(...point(n-2,-4),...point(n+1,-1),red[1],2);line(...point(n-2,-4),...point(n,-3),red[3]);
      line(...point(n-1,3),...point(n+2,1),red[2]);dot(...point(n-2,-4),red[4]);
    }
  }
}

function impact(g,x,y) {
  const {path,line,fill,dot}=g;
  path([[x-5,y+7],[x,y+2],[x+7,y+4],[x+10,y+7],[x+15,y+9]],rock[2]);
  path([[x+6,y],[x+8,y-4],[x+14,y-6],[x+14,y-9]],rock[2]);
  line(x+8,y-5,x+12,y-6,rock[6]);
  fill([[x-6,y],[x-4,y-4],[x+6,y-3],[x+7,y],[x+3,y+4],[x-1,y+4]],rock[2]);
  fill([[x-3,y-2],[x+3,y-2],[x+6,y],[x-2,y+2]],night);
  path([[x-4,y+2],[x-2,y+5],[x+2,y+4],[x+4,y+2]],rock[5],2);
  line(x-2,y+4,x+1,y+3,rock[7]);dot(x-6,y-1,rock[6]);
}

function print(g,x,y,scale,flip) {
  const at=(u,v)=>[Math.round(x+(u+v*.11)*flip*scale),Math.round(y+v*scale)];
  const printInk = (u,v,r,c) => {
    const [a,b]=at(u,v); r=Math.max(1,Math.round(r*scale));
    for(let dx=-r;dx<=r;dx++)for(let dy=-r;dy<=r;dy++){
      if(dx*dx+dy*dy>r*r+.2) continue;
      const k=hash(a+dx,b+dy);
      if(k<92)g.dot(a+dx,b+dy,mud[k>80?3:Math.min(3,c+(k<22?1:0))]);
    }
  };
  printInk(0,1,9,1);printInk(0,7,6,2);printInk(-6,5,5,2);
  for(const [i,u,len] of [[0,-7,18],[1,-2,23],[2,3,21],[3,8,16]]) {
    for(let v=6;v<len;v++) {
      const t=(v-6)/(len-6);
      const p=u+(u*.24)*t;
      if(v!==11)printInk(p,-v,i===3?1:1.5,v%7===0?2:1);
    }
    printInk(u+u*.24,-len,1.55,2);
  }
  for(let i=0;i<8;i++)printInk(-8-i,3-i*1.6,1.8,i<4?2:1);
  for(let i=0;i<13;i++) {
    const [a,b]=at(hash(i,y)%16-8,10+hash(i,x)%9);
    if(i%5===0)g.line(a,b,a,b+hash(i,b)%9,mud[2]);else g.dot(a,b,mud[3]);
  }
}

// Only above the white line. Three shafts from the same tower. Foreshorten
// the ends and pull the shadows down the wall, away from the light.
function buriedArrow(g,x,y,dx,dy,broken=false) {
  const {line,dot,fill,path}=g;
  const ink=red[0];
  const length=Math.hypot(dx,dy);
  const p=(u,v=0)=>[Math.round(x+dx*u-dy*v/length), Math.round(y+dy*u+dx*v/length)];
  const toward=(u,v)=>p(1-u/length,v);
  const shade=(u,v)=>{const [a,b]=p(u,v);return [a+Math.round(u*14),b+Math.round(u*29)];};
  line(...shade(0,0),...shade(1,0),rock[1],3);
  if(!broken)fill([shade(.72,0),shade(.92,6),shade(1,4),shade(.96,0),shade(1,-5),shade(.9,-6)],rock[2]);
  line(x,y,...p(1),ink,5);
  line(...p(.08),...p(1),mud[2],3);
  line(...p(.08,-1),...p(.96,-1),mud[4]);
  line(...p(.25,-1),...p(.43,-1),mud[6]);
  for(let i=1;i<=8;i++)line(...p(i/length,1),...p(i/length,-1),i%4===3?rock[6]:rock[2]);
  line(x,y,...p(4/length,1),night,2);
  if(broken) {
    line(...toward(5,-1),...toward(-3,-1),mud[6]);
    line(...toward(2,1),...toward(-1,1),mud[4]);
    return;
  }
  for(const side of [1,-1]){
    const edge=[toward(30,1*side),toward(17,7*side),toward(6,8*side),toward(8,2*side)];
    fill(edge,side>0?red[2]:red[3]);
    path(edge,ink);
    for(let i=11;i<=25;i+=3) {
      const h=Math.min(6,Math.ceil((30-i)*.54));
      line(...toward(i,2*side),...toward(i-3,h*side),side>0?red[1]:red[4]);
    }
    if(side<0)line(...toward(21,-4),...toward(12,-7),red[5]);
    else line(...toward(16,4),...toward(8,5),red[3]);
  }
  for(const i of [3,5,29,31])line(...toward(i,-2),...toward(i,1),mud[5]);
  dot(...toward(3,-2),mud[6]);
  dot(...toward(29,-2),rock[7]);
}

function chalk(g) {
  const {rect,dot,line,path,fill}=g;
  rect(0,0,g.width,g.height,night);
  for(let j=-1;j<12;j++){
    const y=j*43-12;
    for(let i=-1;i<7;i++){
      const x=i*96+(j%2)*48-7;
      const v=hash(i,j);
      const d=1+v%3;
      const l=Math.max(1,Math.round(4.65-Math.abs(268-x)/119-Math.abs(161-y)/121));
      fill([[x+1,y+3],[x+5,y+1],[x+91,y],[x+95,y+5],[x+94,y+36],[x+91,y+41],[x+6,y+42],[x+1,y+39]],rock[Math.max(1,l-1)]);
      const face=[[x+d,y+5],[x+7,y+2],[x+86,y+1],[x+92,y+3+d],[x+92,y+35],[x+89,y+38],[x+8,y+40],[x+3,y+36]];
      fill(face,rock[l]);path(face.slice(0,4),rock[l+1]);line(x+13,y+1,x+44,y+1,rock[l+2]);
      path(face.slice(4),rock[Math.max(1,l-1)]);
      if(v<42) {
        path([[x+6,y+2],[x+19,y+10],[x+15,y+17],[x+21,y+23],[x+19,y+27]],rock[l-1]);
        line(x+16,y+18,x+19,y+22,rock[l+1]);
      }
      for(let k=0;k<148;k++) {
        const a=x+hash(k,v)%83+4,b=y+hash(v,k+80)%35+3;
        const n=hash(a,b);
        line(a,b,a+n%5,b-n%2,n<20?moss[Math.min(5,l)]:rock[n<55?l-1:l+1]);
        if(n%9===1)line(a,b,a,b+3,rock[l-1]);
      }
    }
  }
  for(const [x,y] of [[235,154],[272,131],[310,146],[369,155],[391,115],[190,85],[482,135],[155,154]])impact(g,x,y);
  buriedArrow(g,235,154,-13,-23,true);
  buriedArrow(g,310,146,-81,-66);
  buriedArrow(g,369,155,-50,-51,true);
  buriedArrow(g,391,115,-70,-77);
  buriedArrow(g,190,85,-102,-80);
  // Chalk broken at the crevices. Its low edge is the dividing line.
  for(let x=0;x<g.width;x++){
    const y=171+Math.round(Math.sin(x*.055)*1.2+Math.sin(x*.122)*.4);
    const v=hash(x,1);
    if(v<2)continue;
    line(x,y-1,x,y+(v%3)+1,blues[6]);
    line(x,y,x,y+1,blues[7]);if(v%2)dot(x,y-1,blues[7]);
    if(v<30)line(x,y+3,x,y+4+v%7,rock[5]);
    if(v%5===0)dot(x,y-3,blues[6]);
  }
  for(const art of [[206,222,1,-1],[241,205,.74,1],[277,211,1.22,-1],[304,237,.88,1],[337,209,1.07,1],[396,229,.74,1],[420,208,1.06,-1],[381,276,1,1],[165,257,.87,1]])print(g,...art);
  for(let i=0;i<122;i++){
    const x=hash(i,44)*6, y=hash(23,i)*4;
    line(x,y,x-1,y+4,blues[3]);dot(x-1,y+4,blues[5]);
  }
}

// As the palm approaches, the hard umbra narrows to the fingertips. There
// is deliberately no hit mark or pulse when the player is only looking.
function contactShadow(g,n,wall) {
  const {width:w,height:h,data}=g;
  const dx=wall?[11,10,7,5,3,2][n]:7;
  const dy=wall?[16,12,11,7,4,3][n]:11;
  for(let v=h-1;v>=dy;v--)for(let u=w-1;u>=dx;u--){
    const target=4*(v*w+u)+3,src=target-4*(dy*w+dx);
    if(data[target]||!data[src])continue;
    const k=hash(u,v);
    const c=wall?(n<3?2:1):1;
    if(k<(wall?(n<3?71:93):70))g.dot(u,v,wall?rock[c]:blues[c]);
  }
}

const sheet=pixels(1226,1514);
const frames={};
function register(id,left,top,w,h,count,draw) {
  if(left+(w+2)*count-1>sheet.width||top+h>=sheet.height)throw Error('overflow '+id);
  frames[id]=[left,top,w,h,count];
  for(let n=0;n<count;n++) {
    const g=pixels(w,h);
    draw(g,n);
    if(count>1)contactShadow(g,n,id.endsWith('marks'));
    const swatches=new Set();
    for(let j=0;j<g.data.length;j+=4)if(g.data[j+3]!==0)swatches.add(g.data.readUInt32BE(j));
    if(swatches.size>48)throw Error(id+' palette '+swatches.size);
    for(let y=0;y<h;y++)g.data.copy(sheet.data,((top+y)*sheet.width+left+(w+2)*n)*4,y*w*4,(y+1)*w*4);
  }
}
register('paving',1,1,610,390,1,paving);
register('chalk',613,1,610,390,1,chalk);
for(const [n,who] of ['hero','liv'].entries()) {
  register(who+'-arrows',1,393+560*n,202,278,6,(g,frame)=>turnArrow(g,frame,n===1));
  register(who+'-marks',1,673+560*n,202,278,6,(g,frame)=>touchWall(g,frame,n===1));
}
writeFileSync(file+'.png',sheet.png());
writeFileSync(file+'.json',JSON.stringify({width:sheet.width,height:sheet.height,frames},null,2)+'\n');
