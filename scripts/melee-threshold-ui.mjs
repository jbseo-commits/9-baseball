// Original UI sprites for the two roads through the gate.
// Rebuild with node scripts/melee-threshold-ui.mjs.
import { mkdirSync, writeFileSync } from 'node:fs';
import { pixels, hash } from './lib/melee-pixels.mjs';

const dir='assets/melee/ui-fx/gate';
mkdirSync(dir,{recursive:true});
const ink='1a1218', night='0b0f19';
const brass=[ink,'432634','704030','995d39','c48c4c','ecb863','ffdd93','fff4ce'];
const blue=[ink,'102035','263244','405472','607f8f','90b3b8','d1dcce','ffefd4'];
const sea=[ink,'13202a','164146','206462','419e89','79d0b2','a8f3d5','f5ffe5'];
const red=[ink,'3d162b','742134','b23e3c','ef7449','ffd382','fff6b7'];
const marks=pixels(240,24);
const glyphs={};
function mark(id,paint){
  const x=24*Object.keys(glyphs).length;
  const tile=pixels(24,24);
  paint(tile);
  glyphs[id]=x;
  for(let j=0;j<24;j++)tile.data.copy(marks.data,4*(x+240*j),96*j,96*(j+1));
}

mark('bell',({line,disc,rect,path,fill})=>{
  const c=brass;
  disc(12,4,4,ink);disc(12,4,3,c[5]);disc(12,4,1,c[1]);
  disc(12,20,3,ink);disc(12,20,2,c[4]);
  rect(11,19,1,2,c[7]);
  fill([[2,19],[2,16],[5,12],[6,7],[9,4],[15,4],[18,7],[19,13],[22,16],[22,20],[2,20]],ink);
  fill([[4,17],[6,13],[7,8],[10,5],[14,5],[17,8],[18,14],[20,17]],c[4]);
  fill([[12,6],[16,8],[18,15],[14,15]],c[2]);
  fill([[5,15],[8,8],[12,6],[9,12],[8,15]],c[6]);
  line(8,8,11,6,c[7]);line(3,17,20,17,c[6]);line(3,19,21,19,c[3]);
  path([[6,13],[8,12],[12,14],[16,12],[18,13]],c[1]);
  line(4,15,7,15,c[7]);rect(10,8,2,2,c[5]);
});
mark('duel',({line,disc,rect,path,fill})=>{
  const blade=(dx,c)=>{
    const x=t=>dx?23-t:t;
    const pts=a=>a.map(([u,v])=>[x(u),v]);
    line(x(2),2,x(21),21,ink,5);line(x(18),18,x(21),21,c[4],2);
    fill(pts([[1,1],[8,3],[19,14],[14,19],[3,8]]),ink);
    fill(pts([[2,2],[7,4],[18,15],[15,18],[4,7]]),blue[4]);
    fill(pts([[2,2],[7,4],[17,14],[16,16]]),blue[6]);
    line(x(3),3,x(16),16,blue[7]);line(x(12),19,x(19),12,ink,4);
    line(x(12),19,x(19),12,c[3],2);line(x(12),19,x(19),12,c[6]);
    disc(x(16),16,2,ink);rect(x(16),15,2,2,c[5]);
    disc(x(21),21,1,c[4]);
  };
  blade(false,brass);blade(true,brass);
});
mark('book',({rect,path,fill,line})=>{
  fill([[0,4],[7,4],[11,6],[17,4],[23,4],[23,19],[15,19],[12,22],[8,20],[0,19]],ink);
  for(const s of [-1,1]){
    const x=t=>s===1?t:23-t;
    const p=list=>list.map(([u,v])=>[x(u),v]);
    fill(p([[12,7],[17,4],[22,4],[22,18],[16,18],[12,20]]),brass[4]);
    fill(p([[12,7],[15,5],[21,4],[21,16],[16,16],[12,18]]),brass[6]);
    path(p([[12,8],[17,5],[20,5]]),brass[7]);
    for(let i=0;i<3;i++)line(x(14),10+i*2,x(19-i),8+i*2,brass[3]);
  }
  line(11,7,11,20,brass[2]);rect(15,4,2,8,red[3]);rect(15,4,1,4,red[4]);
});
mark('seal',({rect,disc,path,line})=>{
  disc(12,12,11,ink);disc(12,12,10,brass[4]);disc(12,12,8,night);
  path([[3,9],[6,5],[9,3],[14,3]],brass[7]);
  rect(10,6,3,3,brass[6]);line(9,11,12,11,brass[5]);rect(11,11,2,7,brass[6]);rect(9,17,6,1,brass[5]);
});
mark('fan',({path,line,fill})=>{
  for(let i=0;i<3;i++){
    const x0=1+i*5,y0=5-i;
    const edge=[[x0,y0],[x0+10,y0-2+i],[22,18],[6+2*i,21],[x0,y0]];
    fill(edge,blue[i+1]);path(edge,ink,3);path(edge,brass[5]);
  }
  path([[16,7],[19,11],[16,15],[14,11],[16,7]],brass[6]);line(16,10,16,12,brass[7]);
});
mark('lock',({rect,path,line,disc})=>{
  const U=[[6,12],[6,6],[9,3],[14,3],[17,6],[17,12]];
  path(U,ink,6);path(U,blue[4],4);path(U,blue[7]);
  rect(2,9,20,13,ink);rect(4,10,16,10,brass[4]);rect(4,10,10,5,brass[5]);
  line(5,10,17,10,brass[7]);line(5,19,18,19,brass[2]);
  disc(12,14,2,ink);rect(11,15,3,3,ink);rect(6,12,2,1,brass[6]);
});
for (const sign of ['in','out'])mark(sign,({line,path,disc,rect})=>{
  line(15,15,22,22,ink,6);line(15,15,21,21,brass[4],3);line(17,16,22,21,brass[6]);
  disc(10,10,10,ink);disc(10,10,9,brass[4]);disc(10,10,7,blue[1]);
  path([[2,9],[3,6],[7,2],[12,2]],brass[7]);
  rect(6,9,9,2,brass[6]);if(sign==='in')rect(10,6,2,9,brass[6]);
  line(6,6,8,5,blue[5]);
});

// A gloved hand holds the cards. Two concentric voices speak at the ear.
mark('hand',({fill,rect,path,line})=>{
  for(let i=0;i<3;i++){
    const u=6+i*6,v=9+i*5;
    const card=[[u-5,3+Math.abs(i-1)],[u+3,1+Math.abs(i-1)],[v+1,17],[v-7,18],[u-5,3+Math.abs(i-1)]];
    fill(card,blue[2]);path(card,ink,3);path(card,brass[5]);
    line(u-4,3+Math.abs(i-1),u,2+Math.abs(i-1),brass[7]);
  }
  path([[16,6],[20,9],[18,12],[15,9],[16,6]],red[4]);rect(17,8,1,2,brass[7]);
  fill([[1,22],[1,14],[7,10],[14,11],[14,13],[10,15],[19,14],[19,18],[14,22]],ink);
  fill([[2,22],[2,15],[7,11],[12,12],[6,16],[18,15],[17,18],[13,21]],brass[3]);
  line(2,16,8,11,brass[6]);line(8,16,16,15,brass[5]);line(7,21,12,19,brass[5]);
});
mark('voice',({fill,line,path,dot})=>{
  const face=[[7,2],[3,7],[4,10],[1,14],[4,15],[5,19],[11,19],[14,22],[15,15],[12,11],[14,6],[11,2]];
  fill(face,sea[2]);path(face,sea[4]);
  path([[2,13],[5,10],[4,7],[7,3],[9,2]],sea[7]);
  line(6,9,9,9,sea[6]);dot(6,10,sea[7]);line(5,16,8,16,sea[5]);
  for(let i=0;i<2;i++)path([[15+3*i,6-3*i],[17+4*i,9-2*i],[17+4*i,13+2*i],[15+3*i,16+3*i]],sea[6-i],2);
  dot(16,8,sea[7]);dot(21,6,sea[7]);
});
writeFileSync(dir+'/marks.png',marks.png());
writeFileSync(dir+'/marks.json',JSON.stringify(glyphs,null,2)+'\n');

// Nine-slice metalwork. All the pointed, worn corners are authored at one
// physical size. Only the plain centre and the straight rails can repeat.
function metal(name,edge,core){
  const {png,dot,line,rect,path,disc}=pixels(84,32);
  const sand=name==='gilt';
  for(let y=1;y<31;y++)for(let x=1;x<83;x++){
    const t=Math.min(x,83-x)+Math.min(y,31-y);
    const r=hash(x,y);
    if(t<6)continue;
    let level=y<6?4:y<13?3:y<19?2:y<28?1:0;
    if(r>96)level++;
    if(r<3)level--;
    dot(x,y,core[Math.max(0,level)]);
  }
  for(let i=0;i<4;i++){
    const top=i<2, left=!(i%2);
    const x=u=>left?u:83-u, y=v=>top?v:31-v;
    const P=(a,c)=>path(a.map(([u,v])=>[x(u),y(v)]),c);
    const L=(a,b,d,e,c)=>line(x(a),y(b),x(d),y(e),c);
    const metal=top||left?edge[4]:edge[2];
    P([[0,15],[0,5],[3,5],[3,3],[5,3],[5,0],[42,0]],ink);
    P([[1,16],[1,6],[4,6],[4,4],[6,4],[6,1],[42,1]],metal);
    P([[2,16],[2,7],[5,7],[5,5],[7,5],[7,2],[42,2]],edge[top ? (sand ? 6 : 4) : 1]);
    P([[3,15],[3,9],[9,3],[42,3]],edge[sand?4:2]);
    P([[4,15],[4,11],[11,4],[42,4]],edge[sand?5:1]);
    L(9,3,16,3,edge[top?7:4]);L(3,12,3,14,edge[3]);
    disc(x(7),y(7),2,edge[1]);
    disc(x(7),y(7),1,edge[4]);
    dot(x(7)-1,y(7),edge[6]);dot(x(7),y(7)-1,edge[7]);
    L(13,6,17,6,edge[sand?4:2]);L(19,6,20,6,edge[sand?4:3]);
    if(top) {
      L(26,1,32,1,edge[6]);
      dot(x(11),y(1),edge[7]);dot(x(12),y(2),edge[7]);
    }
  }
  writeFileSync(dir+'/'+name+'.png',png());
}
metal('gilt',brass,['c7904e','deb06c','eabc76','f4c981','fbd794','fee3ab']);
metal('copper',brass,['180f17','241820','2a1f23','332428','3d2d30','453638']);
metal('verdigris',sea,['091318','0c2025','10292c','123136','15373b','193f40']);
metal('steel',blue,['0b101a','101824','121c28','162030','192535','212b3a']);

// The flagstones share a vanishing point with the bell tower. Keep the
// landing at y=15 so a wide and a tall character stand on the same step.
{
  const {line,rect,path,fill,dot,png}=pixels(248,38);
  const stones=['0a0e17','101621','152230','1c3040','284352','446577','82a3ab','bed1ca'];
  const level=(x,y,k)=>stones[Math.max(0, Math.min(7,k+(hash(x,y)<12?1:0)))];
  fill([[0,24],[30,4],[211,3],[247,24],[226,31],[51,34]],stones[0]);
  const block=(x,y,w,h,slant)=>{
    const j=hash(x,7)%2;
    const top=y-h, back=x+slant, right=back+w-4;
    fill([[x,y],[back,top],[right,top],[x+w,y]],stones[1]);
    for(let i=1;i<h;i++) {
      const len=Math.floor(w-4*(1-i/h)-2);
      const start=x+Math.round(slant*(1-i/h));
      for(let u=0;u<len;u++){
        const k=hash(Math.floor(u/3),top+i);
        const pool=Math.abs(start+u-(122-(y+i)*2));
        const bright=(pool<(12+(k%19)) && k<58?2:0)+(k>83?1:0);
        dot(start+u,top+i,level(u,i+y,2+j+bright));
      }
    }
    line(back+2,top+1,right-2,top+1,stones[4+j]);
    line(back+6,top+1,back+10,top+1,stones[6-j]);
    line(x+1,y-1,x+w-1,y-1,stones[1]);
    if(y===22) {
      const d=7+hash(x,y)%4;
      rect(x,y,w,d,stones[1]);
      rect(x,y,w,2,stones[3]);
      rect(x+2,y,w-4,1,stones[5]);
      for(let a=2;a<w-2;a++){
        const k=hash(a,x);
        if(k>80)rect(x+a,y+2,1,(k%6)+1,stones[2]);
        if(k<20)dot(x+a,y,stones[4]);
      }
      path([[x+1,y+2],[x+3,y+4],[x+3,y+d-1]],stones[0]);
      line(x,y+2,x+2,y+2,stones[4]);
      if(j)path([[x+w-7,y],[x+w-9,y+3],[x+w-8,y+6],[x+w-10,y+7]],stones[0]);
    }
  };
  for(const [y,h,x,widths] of [[7,5,21,[19,23,32,26,31,27,33,20]],[13,6,11,[31,26,40,33,43,28,26]],[22,9,1,[17,36,42,33,39,45,28]]]){
    let left=x;
    for(const w of widths){
      block(left,y,w,h,Math.round((124-left)*h/74));
      left+=w+1;
    }
  }
  for(const [x,y,len] of [[68,7,7],[82,12,12],[73,16,8],[114,5,11],[170,13,9],[129,12,4],[96,14,6]]){
    line(x,y,x+len,y,stones[6]);line(x+3,y,x+5,y,stones[7]);
  }
  for(const x of [33,126,207]){
    path([[x,21],[x+2,18],[x+1,17],[x+6,13]],stones[0]);
    dot(x+3,18,stones[4]);dot(x+4,16,stones[5]);
  }
  writeFileSync(dir+'/plinth.png',png());
}
{
  const {line,path,rect,png}=pixels(34,12);
  path([[0,6],[4,2],[8,6],[4,10],[0,6]],ink,2);
  rect(3,5,3,2,brass[2]);
  rect(8,5,21,3,ink);line(8,7,23,7,brass[3]);
  for(const i of [0,1])path([[21,0+i],[30,4+i],[33,6+i],[21,11+i],[25,6+i],[21,0+i]],ink);
  line(25,6,30,6,ink,3);
  writeFileSync(dir+'/signal.png',png());
}
