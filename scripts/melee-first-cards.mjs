// Eight distinct 64x48 paintings. The same file name is used by the hand,
// the draft, the first-encounter guide and the deck reader.
import { mkdirSync, writeFileSync } from 'node:fs';
import { hash, pixels } from './lib/melee-pixels.mjs';
const dir = 'assets/melee/first-cards';
mkdirSync(dir,{recursive:true});
const index={};
const ink='1a1218';
const slate=['0c0d16','12121e','1b1926','282433','353043','51404a','67525a'];
const steel=[ink,'302532','474052','696074','95929b','c3c3bf','f2ddbc','fff2ce'];
const brass=[ink,'422124','6a392a','a36137','dd9150','f3c177','ffe2a0','fff5d3'];
const glove=[ink,'251a24','3a2630','57323a','774538','a56845','d69464','ffce87'];
const crimson=['251421','481a29','781d2b','a82b2e','d24130','ff7645','ffb758','fff5d3'];
const ice=['121b30','21304a','2d4a71','396a96','5492c4','89c6eb','cdf1ff','fff9dc'];
const briar=['171b23','273027','3a512c','577834','83a947','bad76a','ebef9b','fff8cf'];
const ambers=['24181d','3e2425','653526','975132','cb7341','fcaa51','ffde88','fff9ce'];
const moss=[ink,'1e2424','323933','4e5041','696945','8b8658','bab477','e4ce84'];

function panel(fighter,kind,accent,focus,draw) {
  const paper=pixels(64,48);
  const {dot,rect,line,disc,fill,path,curve}=paper;
  const [fx,fy]=focus;
  const p=accent;
  // Empty streets or the blind face of the gate behind the blades.
  for(let y=0;y<48;y++)for(let x=0;x<64;x++){
    const e=Math.hypot((x-fx)*.96,(y-fy)*1.15);
    const n=hash(x>>1,y>>1);
    const band=e>31?0:e>23?1:e>13?2:e>7?3:4;
    const dim=(y>35?1:0)+(y>42?1:0)+(n<12?1:0);
    dot(x,y,slate[Math.max(0,band-dim)]);
  }
  for(let i=0;i<24;i++){
    const x=hash(18+i,10)%64,y=hash(30,i)%40;
    const k=Math.abs(x-fx)<19?3:2;
    line(x,y,x+hash(i,90)%7+2,y-1,slate[k]);
  }
  for(let i=0;i<5;i++){
    const x=i*16+hash(i,4)%7-5, y=hash(i,8)%13+24;
    rect(x,y,8,34,slate[1]);rect(x,y,2,34,slate[2]);rect(x-1,y-2,11,3,slate[2]);
    rect(x,y-2,5,1,slate[3]);rect(x+3,y-6,2,4,slate[2]);
    rect(x+2,y+6,1,9,slate[0]);
  }
  // A chisel edge interrupts a long highlight with one-pixel bites.
  function etch(a,b,pigment,step=3) {
    const count=Math.max(Math.abs(a[0]-b[0]),Math.abs(a[1]-b[1]));
    for(let i=0;i<count;i+=step) {
      const t=i/count;
      if(hash(i,a[0])>35) dot(a[0]+(b[0]-a[0])*t,a[1]+(b[1]-a[1])*t,pigment);
    }
  }
  function ray(x,y,xx,yy,sw=p) {
    line(x,y,xx,yy,sw[3]);line(x,y,x+.65*(xx-x),y+.65*(yy-y),sw[5]);
    line(x,y,x+.22*(xx-x),y+.22*(yy-y),sw[7]);
    dot(xx,yy,sw[4]);
  }
  function fire(x,y,directions,sw=p) {
    for(const [dx,dy] of directions) {
      ray(x,y,x+dx,y+dy,sw);
      const q=x+dx*1.3,r=y+dy*1.3;
      dot(q,r,sw[4]);dot(q+1,r-1,sw[2]);
    }
    disc(x,y,3,sw[5]);line(x-4,y,x+4,y,sw[6]);line(x,y-4,x,y+4,sw[6]);
    disc(x,y,1.8,sw[7]);dot(x-2,y-1,sw[7]);
  }
  function halo(x,y,r,sw=p) {
    for(let j=-r;j<=r;j++)for(let i=-r;i<=r;i++){
      const edge=Math.abs(Math.hypot(i,j)-r+.6);
      if(edge>.68)continue;
      const light=i+j<-r*.7?6:Math.abs(i+j)<r*.6?4:2;
      dot(x+i,y+j,sw[light]);
    }
  }
  function streak(a,b,c,sw=p,w=4) {
    const band=curve(a,b,c);
    path(band,sw[2],w);
    path(band.slice(1,22),sw[4],Math.max(2,w-2));
    path(band.slice(4,21),sw[6]);
    path(band.slice(9,15),sw[7]);
  }
  function pin(x,y) {
    disc(x,y,2,ink);rect(x-1,y-1,3,3,brass[3]);line(x-1,y-1,x+1,y-1,brass[6]);dot(x-1,y,brass[4]);
  }
  function shaft(x,y,xx,yy,d=7) {
    line(x,y,xx,yy,ink,d);
    line(x,y,xx,yy,glove[3],d-2);
    const h=Math.abs(xx-x)>Math.abs(yy-y);
    const side=(o,c)=>line(x+(h?0:o),y+(h?o:0),xx+(h?0:o),yy+(h?o:0),c);
    side(-2,glove[5]);side(-1,glove[4]);side(1,glove[1]);
    etch([x-(h?0:2),y-(h?2:0)],[xx-(h?0:2),yy-(h?2:0)],brass[5]);
  }
  function fletching(x,y,xx,yy) {
    line(x,y,xx,yy,ink,4);
    line(x,y,xx,yy,glove[5]);line(x,y-1,xx,yy-1,brass[5]);
    const dx=xx-x,dy=yy-y, d=Math.hypot(dx,dy);
    const point=(k,n)=>[x+(dx*k-dy*n)/d,y+(dy*k+dx*n)/d].map(Math.round);
    fill([[x,y],point(10,-3),point(8,0),point(10,3)],ink);
    fill([[x,y],point(8,-2),point(7,0),point(9,2)],steel[3]);
    line(x,y,...point(7,-2),steel[6]);line(x,y,...point(6,0),steel[5]);
    line(...point(9,-1),...point(9,1),brass[3]);
  }
  function silk(a,b,c) {
    const edge=curve(a,b,c);
    path(edge,ink,7);path(edge,crimson[2],5);
    path(edge.slice(2,20),crimson[3],3);
    path(edge.slice(0,16).map(([x,y])=>[x,y-2]),crimson[4]);
    path(edge.slice(7,12).map(([x,y])=>[x,y-2]),crimson[5]);
  }
  // Close glove with curled fingers over a weapon grip, viewed from its little-finger side.
  function fist(x,y,tilt,hide=glove) {
    for(let j=3;j>=0;j--) {
      const u=x+tilt*j,v=y+j*3;
      rect(u-1,v-1,11-j,5,ink);rect(u,v,8-j,3,hide[2]);rect(u,v,6-j,2,hide[4]);
      line(u+1,v,u+4-j,v,hide[6]);dot(u,v+1,hide[5]);rect(u+6-j,v,2,2,hide[3]);
    }
    const right=x+8;
    fill([[x-2,y-1],[x+1,y-4],[right-1,y-3],[right+2,y+1],[right,y+6],[right-4,y+3],[x+3,y]],ink);
    path([[x,y-1],[x+2,y-3],[right-1,y-2],[right,y+1],[right,y+4]],hide[3],2);
    line(x+2,y-3,x+6,y-2,hide[6]);line(right-1,y,right,y+2,hide[5]);
  }
  function plate(a,b,c,d,pal=steel) {
    fill([a,b,c,d],ink);
    const mid=(u,v,f=.5)=>[0,1].map(i=>Math.round(u[i]+(v[i]-u[i])*f));
    fill([mid(a,d,.12),mid(b,c,.12),mid(b,c,.7),mid(a,d,.76)],pal[2]);
    fill([mid(a,d,.2),mid(b,c,.2),mid(b,c,.42),mid(a,d,.54)],pal[3]);
    line(...a,...b,pal[6]);line(...a,...d,pal[4]);etch(a,b,pal[7]);
    const left=mid(a,d,.25),right=mid(b,c,.25);
    line(...left,...mid(left,right,.55),pal[5]);
  }
  draw({...paper,etch,fire,ray,halo,streak,pin,shaft,fletching,silk,fist,plate,p});
  const slug=fighter+'-'+kind;
  writeFileSync(dir+'/'+slug+'.png',paper.png());
  index[kind]={fighter,file:slug+'.png',focus};
}

// 검은 검사 / 사선 비켜받기 / CARD
panel('hero','redFlank',crimson,[39,18],({path,curve,fill,line,dot,plate,pin,fist,fletching,silk,fire,streak,p})=>{
  silk([-4,4],[11,17],[8,29]);
  silk([-5,10],[19,8],[11,33]);
  fill([[-1,12],[4,14],[8,23],[18,29],[13,46],[-1,48]],ink);
  plate([-2,21],[9,19],[15,27],[0,32]);plate([-3,29],[11,24],[17,30],[3,41]);
  pin(7,28);
  path(curve([5,35],[18,8],[41,6]),p[3],2);
  path(curve([16,18],[27,6],[34,6]),p[5]);
  streak([22,35],[33,9],[48,1],p,4);
  // Broad face of the upward sabre, not an emitted beam.
  fill([[16,31],[27,24],[40,13],[58,0],[52,10],[34,28],[21,36]],ink);
  fill([[17,31],[33,21],[54,4],[49,13],[34,26],[21,35]],steel[3]);
  fill([[18,31],[33,22],[54,4],[44,16],[29,29]],steel[5]);
  path([[18,31],[29,24],[40,15],[53,5]],steel[7]);
  path([[21,34],[36,23],[48,12]],steel[2]);
  line(34,23,43,15,steel[6]);line(24,28,26,31,steel[4]);
  line(19,30,5,44,ink,6);line(17,33,6,44,glove[3],3);
  // The brass lip rises over the knuckles.
  path([[13,23],[16,29],[24,35],[29,36]],ink,5);
  path([[13,23],[17,29],[24,35],[29,36]],brass[3],3);
  path([[13,22],[17,28],[25,34],[30,35]],brass[6]);
  pin(20,31);
  fist(11,33,-2);
  fletching(39,18,69,24);
  line(56,19,65,21,p[4]);line(56,26,67,27,p[3]);
  fire(39,18,[[-10,-7],[-4,-13],[4,-9],[8,-4],[16,1],[9,8],[-1,10],[-8,3]]);
  dot(50,2,p[7]);dot(31,9,p[6]);
});

// 검은 검사 / 핏길 추격 / CARD
panel('hero','redPursuit',crimson,[38,16],({path,line,fill,curve,dot,pin,plate,fist,fire,ray,silk,streak,p})=>{
  for(const [x,y] of [[0,3],[-8,10],[-2,21],[44,3],[55,30]])line(x,y,x+17,y-2,p[2]);
  silk([25,17],[11,17],[-5,6]);silk([19,12],[8,25],[-7,22]);
  // A low rushing shoulder in the foreground, a knot at the wing of the guard.
  fill([[0,30],[13,17],[21,15],[36,30],[26,49],[-1,47]],ink);
  plate([-5,35],[13,20],[21,25],[3,40]);
  plate([7,41],[20,22],[27,30],[14,44]);pin(18,28);
  plate([13,46],[28,30],[32,33],[24,47]);
  streak([-5,33],[37,32],[61,5],p,6);
  path(curve([1,36],[43,33],[64,8]),p[4]);line(48,19,59,12,p[6]);
  fill([[28,25],[39,14],[57,15],[65,10],[55,19],[38,21]],ink);
  fill([[28,24],[39,15],[57,16],[63,12],[54,18],[36,21]],steel[4]);
  path([[30,23],[41,15],[56,16],[62,13]],steel[6]);line(44,17,56,17,steel[2]);
  // Broken fletch spins off the pursuit line.
  path([[29,2],[34,9],[33,10]],glove[2],3);line(29,2,34,9,brass[5]);
  line(43,23,49,33,glove[2],3);line(42,22,50,34,brass[4]);line(43,22,50,32,steel[5]);
  fill([[26,26],[30,16],[34,24],[42,26],[40,30],[33,28],[29,33]],ink);
  path([[30,15],[33,24],[40,27]],brass[3],3);
  path([[30,14],[32,23],[41,26]],brass[6]);pin(34,24);
  line(32,24,19,37,ink,5);line(31,24,20,36,glove[4],2);
  fist(24,24,-1);
  fire(38,16,[[-7,-11],[4,-7],[14,-9],[21,-3],[10,4],[4,12],[-2,4]]);
  ray(37,16,7,27);line(52,8,58,6,p[4]);
  dot(51,26,p[6]);dot(14,6,p[5]);
});

// 검은 검사 / 철침점 새기기 / CARD
panel('hero','ironMark',ice,[35,15],({line,path,rect,dot,fill,disc,halo,fire,plate,pin,p})=>{
  // The target plate carries the single remembered notch; it has no crosshair.
  fill([[21,-1],[39,-2],[58,4],[63,16],[58,30],[43,35],[27,29],[20,16]],ink);
  for(const [r,c] of [[18,steel[1]],[16,steel[3]],[15,steel[1]],[13,p[2]],[11,p[1]],[8,steel[1]]])disc(39,14,r,c);
  halo(39,14,16,steel);halo(39,14,12,p);halo(39,14,8,p);
  path([[28,1],[32,4],[32,8],[36,12]],steel[5]);path([[35,16],[45,19],[49,26]],steel[0]);
  pin(51,8);pin(47,25);pin(33,26);
  // Fingerless gauntlet carrying a pointed steel stylus between thumb and forefinger.
  fill([[-1,24],[12,19],[21,20],[34,31],[26,47],[0,49]],ink);
  plate([-1,19],[12,17],[19,25],[3,32]);plate([-3,28],[14,23],[22,30],[5,43]);pin(5,27);
  path([[18,24],[24,26],[29,34]],glove[2],7);path([[19,25],[24,27],[28,32]],glove[5],3);
  path([[13,23],[16,17],[22,14],[28,17]],ink,6);
  path([[13,23],[16,17],[22,14],[28,17]],glove[3],4);
  path([[12,22],[15,16],[22,13],[27,15]],glove[6]);
  line(7,39,32,18,ink,6);line(10,36,33,17,steel[3],4);
  line(10,34,33,16,steel[6]);line(14,33,32,18,p[3]);
  fill([[22,21],[35,15],[29,24]],steel[4]);line(23,21,35,15,steel[7]);line(25,23,34,16,p[5]);
  line(22,20,29,26,ink,3);line(22,20,29,26,brass[5]);
  line(13,30,20,24,ink,6);line(13,30,20,24,glove[4],4);
  line(13,28,18,23,glove[6]);line(18,24,21,24,glove[5]);
  fire(35,15,[[-4,-9],[3,-14],[8,-6],[9,2],[1,11],[-4,1]]);
  for(const [x,y] of [[23,6],[43,4],[51,19],[35,29],[25,10]]){dot(x,y,p[6]);rect(x-1,y+1,2,1,p[3]);}
});

// 검은 검사 / 같은 자리를 꿰다 / CARD
panel('hero','ironSting',ice,[45,18],({line,fill,path,dot,disc,halo,fire,pin,plate,fist,silk,p})=>{
  // The ring of the previous illustration, now edge-on and breaking apart.
  for(const [x,y,v] of [[47,7,3],[40,29,1],[53,22,2],[50,28,4],[51,5,2],[57,13,3],[48,14,2]]){
    fill([[x,y],[x+v+1,y-3],[x+v,y+1],[x+1,y+4]],p[2]);
    line(x,y,x+v+1,y-3,p[6]);line(x,y+1,x+1,y+3,p[4]);
  }
  path([[43,3],[39,8],[37,14],[38,22],[40,27],[45,32]],p[2],4);
  path([[43,3],[40,9],[39,16],[40,25],[45,30]],p[5]);
  path([[46,2],[50,8],[51,12]],p[3],3);line(47,2,50,7,p[6]);
  for(let i=0;i<7;i++)line(-5,5+i*5,20+i*2,5+i*5-i%2,i%2?p[2]:p[3]);
  silk([-4,24],[8,23],[20,35]);
  plate([-2,15],[12,15],[15,27],[-2,34]);pin(5,20);
  // The brass shell guard seen in profile.
  line(5,19,21,19,ink,7);line(5,19,21,19,glove[3],4);
  fist(9,15,0);
  fill([[18,11],[21,8],[26,14],[27,23],[19,32],[21,23],[21,15]],ink);
  path([[21,10],[25,16],[24,24],[20,29]],brass[3],4);
  path([[20,9],[24,16],[23,24],[19,29]],brass[6]);pin(21,19);
  fill([[25,14],[41,16],[61,18],[38,22],[25,23]],ink);
  fill([[26,15],[43,17],[61,18],[40,21],[26,22]],steel[4]);
  line(26,15,59,18,steel[7]);line(27,18,57,18,steel[2]);line(27,21,47,19,p[5]);
  line(31,15,37,16,p[5]);line(37,16,39,16,p[7]);
  fire(45,18,[[-6,-12],[1,-14],[7,-9],[17,-5],[16,0],[10,7],[4,13],[-7,10],[-13,7]]);
  disc(46,18,1.8,p[7]);line(15,9,36,14,p[4]);line(28,24,39,22,p[5]);
  dot(53,31,p[6]);dot(55,30,p[3]);
});

// 리브 / 뿌리 내린 자루 / CARD
panel('liv','rootCross',briar,[33,14],({fill,line,path,dot,shaft,fist,pin,plate,fire,fletching,streak,p})=>{
  // Split coat, cold upper plate and leather cuff against the planted staff.
  fill([[-1,10],[7,11],[14,19],[19,29],[28,47],[-1,48]],ink);
  plate([-2,10],[8,13],[13,23],[-1,18],moss);plate([-1,18],[11,21],[15,28],[2,26],moss);
  line(1,15,5,17,brass[4]);pin(7,17);
  line(1,33,26,23,ink,11);line(1,32,24,24,glove[3],8);
  plate([5,27],[18,21],[22,31],[9,36]);pin(12,28);
  // Two different heights meet two different parts of the pole.
  streak([25,44],[6,19],[32,4],p,3);
  path([[1,37],[15,40],[26,40],[40,43],[49,44]],p[2],3);
  for(const [x,y] of [[25,39],[33,37],[38,40]]){
    path([[29,36],[x,y],[x+7,y-3],[x+18,y-2]],p[2],2);
    line(x+3,y-2,x+8,y-3,p[4]);
  }
  shaft(25,50,34,-4,9);
  for(const [x,y] of [[32,8],[29,20],[27,34],[26,40]]){
    line(x-4,y,x+4,y+1,ink,4);line(x-4,y-1,x+4,y,brass[4],2);
    line(x-3,y-1,x,y-1,brass[6]);
  }
  fist(23,22,-1);
  fletching(33,14,66,8);fletching(29,31,65,34);
  fire(33,14,[[-7,-5],[1,-9],[7,-9],[16,-1],[12,6],[4,9]]);
  fire(29,31,[[6,-5],[12,-3],[8,3]]);
  path([[32,28],[39,24],[41,19],[43,26],[53,25]],p[4]);
  line(34,27,39,24,p[6]);dot(50,19,p[5]);dot(54,22,p[4]);
});

// 리브 / 뿌리째 쓸기 / CARD
panel('liv','lowReap',briar,[49,27],({fill,line,path,curve,dot,shaft,fist,plate,pin,fire,streak,p})=>{
  // One long arc close to the ground and a spray of snapped thorns.
  for (const [x,y,d] of [[41,25,7],[54,29,12],[25,23,5],[31,31,8],[14,28,7]]){
    path([[x-3,38],[x-1,y+2],[x+2,y],[x+3,y-d]],p[2],3);
    line(x+1,y+1,x+3,y-d,p[4]);
    fill([[x,y],[x-3,y-5],[x+4,y-1]],p[3]);dot(x-3,y-5,p[5]);
  }
  path(curve([-2,21],[9,46],[49,27]),p[4],2);
  streak([-5,19],[16,44],[58,24],p,7);
  path(curve([6,27],[30,41],[57,24]),p[5]);line(20,33,28,34,p[7]);
  // Blade fixed to a single shaft, outer hook illuminated as it exits the cut.
  plate([-1,3],[8,6],[8,16],[-2,15],moss);
  shaft(-5,4,45,21);
  fist(7,7,-2);
  for (const x of [25,30,34,36]){
    const y=Math.round(6+x*.34);
    line(x+1,y-4,x-2,y+4,ink,3);line(x+1,y-4,x-2,y+3,brass[4]);line(x,y-3,x-1,y,brass[6]);
  }
  fill([[34,18],[43,17],[51,9],[54,3],[56,15],[55,22],[50,28],[40,31],[30,28],[42,24],[43,21]],ink);
  fill([[36,18],[44,18],[51,12],[54,6],[54,19],[49,26],[42,29],[34,28],[45,24],[45,20]],steel[4]);
  fill([[40,18],[46,18],[52,12],[50,20],[45,23],[45,20]],steel[2]);
  path([[36,18],[43,18],[50,13],[54,5]],steel[6]);
  path([[53,13],[53,20],[49,25],[44,28],[38,28]],steel[7]);
  line(50,22,45,26,steel[5]);pin(44,19);
  fire(49,27,[[-8,2],[1,-5],[8,-11],[11,-4],[8,3]]);
  fill([[49,10],[45,7],[48,4]],p[4]);line(45,7,48,4,p[6]);
  fill([[36,11],[32,6],[38,9]],p[3]);dot(34,7,p[6]);
  path([[55,24],[61,16],[60,11]],p[5]);line(20,21,35,25,p[2]);
});

// 리브 / 축심 받기 / CARD
panel('liv','latchCenter',ambers,[35,16],({fill,line,path,curve,disc,dot,shaft,plate,fist,pin,halo,fletching,fire,p})=>{
  // Seen past the left bracer. A hooked edge rolls the arrow into its socket.
  path(curve([14,35],[10,7],[38,3]),p[2],4);
  path(curve([15,34],[9,10],[30,5]),p[5]);
  path(curve([28,39],[54,37],[55,17]),p[4]);
  fill([[-1,21],[4,20],[9,25],[22,32],[24,49],[-2,49]],ink);
  plate([-3,23],[9,21],[17,31],[0,33],moss);
  plate([0,32],[16,28],[22,36],[3,44],steel);pin(11,33);
  shaft(8,48,34,19,9);
  for(const x of [19,24]) {
    const y=56-x;
    line(x-4,y-3,x+3,y+3,ink,4);line(x-4,y-3,x+3,y+3,brass[4],2);line(x-4,y-3,x,y-1,brass[6]);
  }
  fist(17,28,-1);
  fill([[19,7],[24,3],[36,3],[44,5],[49,10],[51,19],[50,24],[42,30],[32,27],[27,23],[27,18],[25,14],[32,16],[39,21],[44,19],[42,12],[35,9],[30,7]],ink);
  fill([[21,6],[27,4],[37,4],[45,7],[49,13],[50,21],[47,25],[40,28],[31,25],[29,20],[27,16],[34,19],[38,23],[44,21],[46,17],[41,10],[31,7]],steel[3]);
  path([[20,6],[28,4],[38,4],[45,7],[49,13],[50,20]],steel[7]);
  path([[25,6],[36,6],[44,9],[47,14],[47,20],[43,25],[40,26]],steel[5]);
  line(29,18,37,23,steel[6]);line(45,9,48,15,steel[4]);
  disc(32,22,6,ink);disc(32,22,5,brass[4]);disc(32,22,4,brass[2]);halo(32,22,5,brass);pin(32,22);
  fletching(35,16,61,-3);
  fire(35,16,[[-10,-4],[-3,-7],[0,-11],[9,-1],[5,5],[-3,4]]);
  line(47,10,58,3,p[4]);dot(57,27,p[6]);dot(20,12,p[5]);
});

// 리브 / 걸쇠 가로막기 / CARD
panel('liv','hingeRing',ambers,[32,20],({fill,line,path,dot,rect,disc,shaft,fist,plate,pin,fire,p})=>{
  // A broad steel quarrel driven into two bronze collars over the crossbar.
  fill([[18,-2],[29,-3],[38,12],[42,11],[35,21],[17,9],[23,9]],ink);
  fill([[20,-2],[28,-2],[35,12],[40,12],[33,19],[21,10],[26,10]],steel[3]);
  fill([[22,10],[29,11],[33,18]],steel[6]);line(21,0,31,12,steel[5]);
  line(28,0,35,11,steel[2]);line(24,3,28,2,steel[7]);
  line(15,2,22,10,p[3]);line(6,3,18,14,p[2]);
  plate([-4,36],[9,32],[16,46],[4,49],moss);
  plate([48,39],[65,31],[65,44],[53,47],moss);
  line(6,42,16,29,ink,11);line(6,42,16,29,glove[3],8);
  line(58,42,48,29,ink,11);line(58,42,48,29,glove[3],8);
  shaft(-3,25,65,25,10);
  for(const x of [21,27,35,41]){
    rect(x-2,17,6,16,ink);rect(x-1,18,4,14,brass[3]);rect(x,19,3,5,brass[5]);rect(x,28,3,3,brass[2]);
    line(x,18,x+2,18,brass[7]);line(x,24,x,29,brass[6]);dot(x+1,25,ink);
  }
  line(22,24,40,24,ink,5);line(21,22,42,22,brass[4],2);line(22,22,40,22,brass[6]);
  pin(23,24);pin(40,24);
  fist(9,21,-1);fist(47,21,1);
  fire(32,20,[[-20,-4],[-14,-9],[-3,-15],[5,-12],[15,-12],[24,-3],[12,2],[-5,1]]);
  line(3,20,15,19,p[5]);line(52,18,64,18,p[5]);dot(45,4,p[6]);
});
writeFileSync(dir+'/manifest.json',JSON.stringify({size:[64,48],cards:index},null,2)+'\n');
