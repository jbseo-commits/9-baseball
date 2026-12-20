// Original gate hardware. Each object has a local point where the cord ends.
// The stage owns the travel of the rope, clapper and falling end.
import { writeFileSync } from 'node:fs';
import { pixels, hash } from './lib/melee-pixels.mjs';

const out = 'assets/melee/prologue/gate-iron';
const sheet = pixels(148, 156);
const frames = {};
const coal = '120f19';
const wood = [coal, '26222b', '422e2c', '634137','835a42','a67b4b','d8a357'];
const bronze = [coal,'2d2026','50302d','73412f','9f5a36','ca8145','e9b85e','ffe19a'];
const iron = [coal,'151c29','2c3441','435363','667781','90a19b','bad1bb','fff2c1'];
const tape = [coal,'391925','782733','a63b35','d4663f','f19d56'];
const glass = [coal,'13303a','214e57','377278','629998','97d7be','e3f2cb'];

function draw(name, x, y, w, h, pivot, brush) {
  const cel = pixels(w,h);
  brush(cel);
  for (let j=0;j<h;j++) cel.data.copy(sheet.data, ((y+j)*sheet.width+x)*4, j*w*4, (j+1)*w*4);
  frames[name] = { frame:[x,y,w,h], pivot };
}

function eye(g,x,y,p) {
  g.disc(x,y,4,p[0]);
  g.disc(x,y,3,p[3]);
  g.disc(x,y,2,p[0]);
  g.path([[x-3,y],[x-3,y-2],[x-1,y-3],[x+1,y-3]],p[5]);
  g.line(x-2,y-3,x-1,y-3,p[7]);
  g.line(x-1,y+2,x+1,y+2,p[4]);
}

draw('cuff',1,1,21,13,[13,6],g=>{
  const {rect,fill,path,dot,line}=g;
  fill([[6,3],[10,1],[18,2],[19,4],[19,9],[15,11],[7,10],[6,9]],coal);
  rect(8,3,10,7,iron[2]);
  rect(9,4,5,5,iron[3]);
  path([[7,4],[9,3],[15,3],[18,4]],iron[5]);
  line(9,3,12,3,iron[7]);dot(8,4,iron[6]);
  rect(8,8,10,1,iron[1]);rect(9,9,6,1,iron[4]);dot(12,9,iron[5]);
  rect(14,3,3,7,bronze[1]);
  rect(14,3,1,6,bronze[5]);rect(15,4,1,4,bronze[3]);dot(14,3,bronze[7]);
  dot(15,6,bronze[6]);dot(18,6,iron[4]);dot(9,6,bronze[6]);
  eye(g,5,7,bronze);
  line(5,7,10,6,iron[0],3);line(5,6,10,5,iron[5]);dot(5,6,iron[7]);
  line(4,8,6,8,tape[3]);dot(4,8,tape[5]);
});

draw('post',24,1,25,43,[12,11],g=>{
  const {dot,line,rect,fill,path}=g;
  fill([[4,7],[8,3],[16,4],[20,8],[20,39],[16,41],[4,40]],coal);
  fill([[6,8],[10,4],[17,5],[15,39],[6,39]],wood[3]);
  rect(15,7,4,32,wood[2]);
  for(let i=0;i<30;i++) {
    const x=6+hash(i,1)%9, y=9+hash(38,i)%28;
    line(x,y,x,y+hash(i,8)%4,wood[(i%3)+2]);
  }
  path([[6,36],[6,9],[9,5],[15,5]],wood[5]);
  for (const y of [7,28,35]) {
    rect(4,y,16,5,coal);rect(5,y+1,14,3,iron[2]);
    rect(6,y+1,9,2,iron[3]);line(5,y+1,14,y+1,iron[5]);
    line(5,y+1,8,y+1,iron[6]); dot(17,y+1,iron[4]);
    for(const x of [6,13,17]){dot(x,y+2,bronze[6]);dot(x,y+3,bronze[1]);}
  }
  path([[9,15],[8,19],[11,23],[11,27]],wood[1]);line(10,20,12,23,wood[4]);
  eye(g,12,11,iron);
  // A tie marker remains visible as the cord slackens.
  path([[7,15],[11,16],[17,15],[21,19],[23,24]],tape[1],3);
  path([[7,15],[12,16],[17,15],[22,20]],tape[3],2);
  line(7,15,11,15,tape[4]);dot(7,15,tape[5]);
});

draw('bell',51,1,33,31,[15,27],g=>{
  const {fill,path,rect,line,dot}=g;
  rect(14,0,4,9,iron[1]);line(14,1,14,5,iron[4]);
  eye(g,16,6,bronze);
  const body=[[4,24],[5,21],[8,18],[9,12],[11,8],[15,7],[20,8],[23,12],
    [24,17],[27,21],[29,22],[29,24],[24,26],[8,26]];
  fill(body,bronze[3]);
  fill([[7,22],[9,17],[10,12],[13,9],[17,8],[19,21]],bronze[4]);
  fill([[8,20],[11,12],[14,9],[16,9],[12,20]],bronze[5]);
  fill([[23,13],[24,18],[28,22],[23,21]],bronze[2]);
  path([...body,body[0]],bronze[0],2);
  for (const y of [11,18,21]) {
    const r=y===11?5:y===18?7:10;
    line(16-r,y+1,16+r,y+1,bronze[2]);
    line(16-r,y,16+r,y,bronze[5]);line(16-r,y,12,y,bronze[6]);
    dot(14,y,bronze[7]);
  }
  path([[11,12],[10,15],[9,17]],bronze[6]);
  line(11,12,11,14,bronze[7]);
  path([[19,12],[21,14],[20,16],[24,21]],bronze[1]);
  line(19,16,21,19,bronze[4]);
  rect(7,23,20,2,bronze[0]);rect(10,25,12,1,bronze[3]);
  line(6,23,9,23,bronze[6]);dot(7,23,bronze[7]);
  path([[15,24],[19,25],[21,27],[26,27]],tape[1],3);
  path([[15,24],[19,25],[22,27],[26,27]],tape[3]);
  line(16,24,19,24,tape[4]);dot(17,24,tape[5]);
});

draw('clapper',1,16,8,8,[4,4],g=>{
  g.disc(4,4,3,coal);g.disc(4,4,2,bronze[3]);
  g.rect(3,1,2,4,bronze[3]);g.rect(3,2,1,3,bronze[5]);g.dot(3,3,bronze[7]);
});

draw('wrap',10,15,12,11,[6,5],g=>{
  for (let j=0;j<3;j++) {
    g.line(2,j*3+1,10,j*3+2,wood[1],3);
    g.line(2,j*3,9,j*3+1,wood[5]);
    g.line(2,j*3,4,j*3,bronze[7]);
  }
  g.path([[7,1],[6,6],[10,9]],tape[2],2);
  g.line(7,1,6,5,tape[4]);
});

draw('water',1,29,15,18,[7,17],g=>{
  const {rect,path,line,dot,fill}=g;
  rect(5,0,5,6,coal);rect(6,1,3,2,wood[4]);line(6,1,8,1,wood[6]);
  fill([[6,3],[9,3],[10,5],[13,8],[12,15],[10,17],[4,17],[2,15],[1,8],[5,5]],coal);
  fill([[6,4],[8,4],[9,6],[11,8],[11,14],[9,16],[4,15],[3,11],[4,7]],glass[2]);
  rect(4,9,7,5,glass[3]);line(4,10,10,9,glass[4]);rect(5,14,4,1,glass[5]);
  line(5,7,4,10,glass[5]);rect(4,8,2,2,glass[6]);
  rect(4,3,7,2,bronze[3]);line(5,3,7,3,bronze[6]);
  path([[3,13],[9,7],[10,6]],wood[1],2);
  line(4,13,9,8,wood[5]);dot(4,13,wood[6]);
  path([[10,4],[12,3],[14,6],[13,10]],tape[2]);dot(12,3,tape[4]);
});

draw('arrow',51,34,41,13,[40,2],g=>{
  const {line,fill,dot}=g;
  line(3,10,36,3,coal,3);
  line(2,10,36,3,wood[4]);line(15,7,27,5,wood[6]);
  for(let i=0;i<4;i++) {
    const x=3+i*2, y=10-Math.floor(i/2);
    line(x-1,y-3,x+2,y-1,tape[1],2);
    line(x-1,y-3,x+1,y-2,tape[3]);
    line(x,y+2,x+3,y+1,tape[2]);dot(x,y-3,tape[5]);
  }
  fill([[33,1],[40,2],[33,6],[35,4]],coal);
  fill([[34,2],[39,2],[34,5]],iron[4]);
  line(34,2,39,2,iron[6]);dot(37,2,iron[7]);
  for (const x of [28,30,32])line(x,3,x,5,iron[4]);
});

draw('yoke',94,1,51,43,[25,27],g=>{
  const {line,rect,dot,path}=g;
  for (const side of [-1,1]) {
    const x=25+side*17;
    for (let n=0;n<7;n++){
      const y=n*6;
      if(n%2===0){
        const link=[[x-2,y+2],[x-2,y-1],[x,y-3],[x+2,y-1],[x+2,y+3],[x,y+4],[x-2,y+2]];
        path(link,coal,3);path(link,iron[2]);
        line(x-2,y-1,x-2,y+1,iron[4]);dot(x-1,y-2,iron[5]);
      }else{
        line(x,y-3,x,y+4,coal,3);line(x,y-3,x,y+3,iron[3]);line(x,y-3,x,y-1,iron[5]);
      }
    }
    line(x+side*2,34,x-side*8,28,coal,3);line(x+side*2,34,x-side*8,28,iron[4]);
  }
  rect(1,35,49,6,coal);rect(2,36,47,3,wood[2]);line(2,36,46,36,wood[4]);line(4,36,16,36,wood[5]);
  for (const x of [8,25,42]) {
    rect(x-2,34,5,8,iron[1]);rect(x-1,35,3,5,iron[2]);line(x-1,35,x+1,35,iron[4]);
    dot(x,37,bronze[5]);dot(x-1,37,bronze[6]);line(x-2,35,x-2,39,iron[3]);
  }
});

draw('door',1,50,48,97,[0,0],g=>{
  const {dot,line,rect,fill,path}=g;
  // An iron grille, thick planks, a worn lintel. The aperture stays clear
  // between the bars for Yeon's head, shoulders and raised fingers.
  function plank(x,y,w,h) {
    rect(x,y,w,h,coal);
    rect(x+1,y+1,w-1,h-2,wood[2]);
    rect(x+1,y+1,w-3,h-3,wood[3]);
    for(let n=0;n<h/2;n++){
      const u=x+1+hash(x,n)%(w-2),v=y+1+hash(n,x)%(h-4);
      line(u,v,u,Math.min(v+hash(n,x+1)%6,y+h-2),wood[1+hash(x+1,n)%4]);
    }
    line(x+1,y+2,x+1,y+h-4,wood[4]);
    line(x+1,y+h*.19,x+1,y+h*.4,wood[x%3?3:5]);
    if (x%3) path([[x+4,y+h-2],[x+4,y+h-6],[x+3,y+h-8],[x+3,y+h-11]],wood[1]);
    dot(x+2,y+h-5,wood[5]);
  }
  for(const x of [0,41])plank(x,17,7,79);
  for(let i=0;i<7;i++)plank(i*7,56,i===6?6:7,41);
  for (const x of [12,35]) {
    rect(x,19,2,38,iron[1]);line(x,22,x,54,iron[2]);
    for(const y of [24,45,53]){rect(x-1,y,4,2,iron[1]);rect(x-1,y,3,1,iron[3]);dot(x,y,iron[4]);}
    line(x,28,x,34,iron[3]);
  }
  // The warning shot catches the retaining block rather than crossing the open slot.
  rect(33,40,6,7,coal);rect(34,41,4,5,wood[3]);line(34,41,37,41,wood[5]);
  dot(37,44,bronze[5]);dot(35,42,wood[4]);
  const top=[[0,19],[0,13],[6,9],[17,3],[23,0],[27,1],[40,8],[47,13],[47,19]];
  fill(top,wood[1]);
  for(let x=1;x<47;x+=4){
    const start=3+Math.abs(x-23)*.52;
    line(x,start,x,18,wood[2],2);line(x,start+1,x,15,wood[3]);
  }
  for (const side of [-1,1]) {
    const pt=(u,v)=>[23+side*u,v];
    const rib=[pt(0,3),pt(9,6),pt(16,10),pt(21,14),pt(22,19)];
    path(rib,coal,4);path(rib,iron[3],2);path([pt(5,4),pt(15,9),pt(19,13)],iron[4]);
    path([pt(0,8),pt(8,10),pt(16,15),pt(19,18)],wood[3],2);
    line(...pt(11,13),...pt(15,16),wood[5]);
    path([pt(7,21),pt(8,24),pt(11,21)],iron[1],2);
    path([pt(7,21),pt(8,23),pt(10,21)],iron[3]);
    dot(...pt(8,23),iron[5]);
  }
  eye(g,23,11,bronze);dot(21,9,iron[6]);
  function bar(y,mid) {
    rect(0,y,48,5,iron[1]);rect(1,y+1,46,2,iron[2]);line(1,y+1,45,y+1,iron[4]);
    rect(4,y+1,8,1,iron[5]);line(17,y+1,32,y+1,iron[3]);
    for(const x of [3,10,22,36,44]) {
      if(x===22 && !mid)continue;
      rect(x-1,y+1,3,3,iron[1]);dot(x,y+2,bronze[5]);dot(x,y+1,bronze[6]);dot(x+1,y+2,bronze[3]);
    }
    rect(0,y-1,4,7,iron[1]);rect(1,y-1,2,6,iron[3]);line(1,y-1,1,y+2,iron[5]);
  }
  for (const y of [17,55,83]) bar(y,y===17);
  rect(40,43,7,10,bronze[1]);
  rect(41,44,5,7,bronze[2]);line(41,44,44,44,bronze[4]);
  rect(43,45,2,4,iron[0]);line(43,45,43,47,bronze[6]);
  eye(g,43,51,bronze);
  path([[45,52],[45,56],[47,58]],tape[2],2);
  line(45,52,46,56,tape[4]);dot(45,52,tape[5]);
  // Hinge tangs. Leave the right jamb distinct from the brass loop.
  for (const y of [63,78]) {
    fill([[0,y],[13,y+1],[17,y+2],[14,y+4],[0,y+5]],iron[1]);
    line(1,y+1,12,y+2,iron[4]);line(1,y+2,9,y+3,iron[2]);
    dot(3,y+2,bronze[6]);dot(10,y+2,bronze[5]);
  }
});

draw('brace',52,50,43,7,[0,0],g=>{
  const {rect,line,dot}=g;
  rect(0,1,43,5,coal);rect(1,2,41,3,wood[3]);
  line(2,2,40,2,wood[5]);line(1,2,11,2,wood[6]);line(23,4,34,4,wood[2]);
  for(const x of [4,35]) {
    rect(x,0,4,7,iron[1]);rect(x+1,1,2,5,iron[3]);line(x+1,1,x+1,4,iron[4]);
    dot(x+1,1,iron[6]);dot(x+1,4,bronze[6]);
  }
});

draw('stone',98,47,47,108,[0,0],g=>{
  const {rect,line,dot,path}=g;
  const p=iron;
  for(let n=0;n<8;n++){
    const y=5+13*n,off=n%2?13:29;
    for (const [x,w] of [[1,off],[off+1,46-off]]) {
      const lift=hash(n,x)%2;
      rect(x,y,w,13,p[1]);rect(x+1,y+lift,w-2,12-lift,p[2]);rect(x+2,y+2,w-4,8,p[3]);
      line(x+2,y+lift,x+w-5,y+lift,p[4]);line(x+2,y+1,x+3,y+1,p[5]);
      for(let i=0;i<w;i++) {
        const u=x+1+hash(i,x)%(w-3), v=y+1+hash(i,y)%10;
        line(u,v,u+hash(u,v)%2,v,p[hash(v,y)%5===0?4:hash(u,i)%2+2]);
      }
      if(n%3!==0)path([[x+4,y+1],[x+7,y+3],[x+4,y+6],[x+5,y+10]],p[2]);
    }
  }
  for (const y of [1,101]){
    rect(0,y,47,5,p[1]);rect(0,y,47,3,p[3]);line(1,y,46,y,p[4]);line(5,y,17,y,p[5]);
    for (let i=0;i<8;i++)dot(hash(i,y)%38,y+1,p[2]);
  }
  for (const [x,y] of [[8,23],[28,18],[13,41],[23,37],[35,32]]) {
    path([[x-2,y+3],[x,y],[x+1,y-2],[x+4,y-3]],p[2],2);
    line(x-1,y,x+2,y+1,p[1],2);line(x-3,y+4,x,y+1,p[1]);
    line(x-1,y+3,x+1,y+2,p[5]);dot(x-4,y+1,p[4]);
  }
  for(let x=6;x<=44;x++){
    const y=58+(x%18===0?1:0);
    dot(x,y,p[5]);if(hash(x,80)<85)dot(x,y-1,p[6]);
    if(hash(x,34)<42)dot(x,y+1,p[4]);
  }
  for(const [x,y] of [[9,74],[21,70],[31,77],[13,90],[26,94]]) {
    rect(x-2,y,4,4,wood[1]);rect(x-1,y+1,3,3,wood[2]);
    for (let i=-2;i<2;i++)line(x+i,y-2,x+i,y-5+Math.abs(i),wood[1]);
    line(x-4,y-1,x-3,y+1,wood[2]);dot(x-1,y+3,wood[3]);
  }
});

writeFileSync(out+'.png',sheet.png());
writeFileSync(out+'.json',JSON.stringify({width:sheet.width,height:sheet.height,frames},null,2)+'\n');
