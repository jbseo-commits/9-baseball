// The plate doors, wagon and lantern for the first act. All drawings live
// on their final pixel grid. No reference bitmap, font or vector rasterizer.
import { writeFileSync } from 'node:fs';
import { encodePNG } from './lib/png.mjs';

const atlas = { width: 384, height: 364, data: Buffer.alloc(384 * 364 * 4) };
const frames = {};
const ink = '1a1218';
const iron = ['111422','192032','293040','3b4854','59717b','879994','c5c6ad','ffe7b2'];
const oak = ['1a141d','291b21','392329','51302b','653c2f','85513c','ae704c','db9560'];
const brass = [ink,'372029','5b3028','844931','af713f','d39854','f6c77a','fff4c0'];
const wool = [ink,'34192b','5f2030','873133','ab4941','d66a4d','f3995e'];
const stone = ['0e1520','18222e','212f3d','2d3d4b','3e5360','526e79','79969a','a6b9aa'];
const sky = ['19111b','3a2632','5d3533','874734','b56239','ed8c49','ffd877','fff6c8'];
const clamp = (n, a, b) => Math.min(b, Math.max(a, n));
const noise = (x, y) => {
  const k = Math.imul(x + y * 743 + 6287, 0x45d9f3b);
  return (Math.imul(k ^ (k >>> 15), 0x5bd1e995) >>> 16) % 100;
};

function part(id, left, top, w, h, draw) {
  frames[id] = [left, top, w, h];
  const dot = (x,y,c) => {
    if (x < 0 || x >= w || y < 0 || y >= h) return;
    atlas.data.writeUInt32BE(Number('0x' + c + 'ff'), ((y + top) * atlas.width + x + left) * 4);
  };
  const rect = (x,y,b,d,c) => {
    for (let j = y; j < y + d; j++) for (let i = x; i < x + b; i++) dot(i,j,c);
  };
  const line = (x,y,xx,yy,c) => {
    const count = Math.max(1,Math.abs(xx-x),Math.abs(yy-y));
    for (let j=0;j<=count;j++) dot(x+Math.round((xx-x)*j/count),y+Math.round((yy-y)*j/count),c);
  };
  const disc = (cx,cy,r,c) => {
    for (let j=-r;j<=r;j++) {
      const l=Math.round(Math.sqrt(r*r-j*j));
      rect(cx-l,cy+j,l*2+1,1,c);
    }
  };
  const rivet = (x,y,p=brass) => {
    rect(x-2,y-1,5,4,ink); rect(x-1,y-2,3,6,ink);
    rect(x-1,y-1,3,3,p[3]); rect(x-1,y-1,3,1,p[6]); dot(x-1,y-1,p[7]); dot(x+1,y+1,p[1]);
  };
  draw({dot,rect,line,disc,rivet,w,h});
}

part('leaf',0,0,84,158,({dot,rect,line,disc,rivet,w,h})=>{
  // Split planks. The long fibres change in runs, short chips sit on top.
  rect(0,0,w,h,ink);
  for (let n=0;n<7;n++) {
    const x=n*12;
    for (let j=0;j<h-3;j++) for (let i=1;i<11;i++) {
      const band = noise(x+i,Math.floor((j+i*3)/18));
      let tone = 3 + (noise(x,4)>65?1:0) + (band>79?1:band<15?-1:0);
      if (i===1) tone=band>42?5:4;
      if (i>=10 || noise(x+i,j)>97) tone--;
      if (j>126) tone--;
      if (j<18 || j>145) tone--;
      dot(x+i,j,oak[clamp(tone,0,6)]);
    }
    for (let j=9+n*2;j<159;j+=23) {
      const k=x+3+noise(x,j)%5;
      const depth=2+noise(x,j-1)%12;
      line(k,j,k-1,j+depth,oak[2]); line(k+1,j,k,j+depth-1,oak[5]);
    }
  }
  for(const x of [0,74]) {
    rect(x,0,10,h,iron[0]); rect(x+1,0,8,h-2,iron[2]); rect(x+1,0,2,h-2,iron[4]);
    rect(x+6,0,1,h-4,iron[1]);
    for(let j=10;j<152;j+=19) rivet(x+4,j,iron);
  }
  // The straps terminate in two forged swan necks around the mouth of a bell.
  for (const y of [17,74,127]) {
    rect(0,y-6,w,15,ink); rect(0,y-5,w,11,iron[1]); rect(0,y-4,w,8,iron[3]); rect(0,y-5,w,1,iron[5]);
    rect(0,y+2,w,1,iron[2]); rect(0,y+4,w,1,iron[3]);
    for (let x=0;x<w;x++) {
      if(noise(x,y)<22) rect(x,y-5,1,2,iron[3]);
      if(noise(x,y)>94) rect(x,y+2,2,1,iron[4]);
    }
    for (const x of [6,22,41,60,77]) rivet(x,y);
    for(const side of [-1,1]) for(let i=0;i<9;i++) {
      const x=41+side*i;
      const d=10-i;
      rect(x,y-d,1,d*2+1,iron[0]); dot(x,y-d,brass[5]); rect(x,y-d+2,1,d*2-3,iron[2]);
    }
    rivet(41,y);
  }
  for (let i=-23;i<=23;i++) {
    const x=41+i, d=Math.abs(i), a=29+Math.floor(d*.67);
    rect(x,a,1,66-a,oak[1]); rect(x,a+2,1,63-a,oak[2]);
    dot(x,a,brass[3]); dot(x,a+2,brass[1]); dot(x,a+3,brass[4]); dot(x,64,brass[3]);
    if(d>18) rect(x,a+2,1,63-a,d===21?brass[4]:oak[0]);
  }
  for(const x of [24,58]) { line(x,38,x,59,brass[3]); line(x-1,40,x-1,56,brass[2]); }
  for(let i=0;i<22;i++){
    const r=Math.min(12,Math.round(7 - Math.max(0,6-i)**2/8 + Math.max(0,i-14)**2/8));
    const y=37+i;
    rect(41-r,y,2*r+1,1,ink);
    rect(42-r,y,2*r-1,1,brass[3]);
    rect(43-r,y,Math.max(1,r-1),1,brass[4]);
    rect(44-r,y,2,1,brass[5]);dot(40+r,y,brass[2]);
  }
  for (const [y,r] of [[36,3],[42,9],[55,11],[59,13]]) {
    rect(41-r,y,2*r,3,ink); rect(41-r,y,2*r,1,brass[5]); rect(43-r,y,5,1,brass[7]);
  }
  disc(41,62,2,brass[3]);dot(40,61,brass[5]);
  for (let i=0;i<63;i++) {
    const x=11+noise(i,71)%62,y=86+noise(i,20)%32;
    rect(x,y,1,noise(x,y)%4+1,oak[2]);
  }
  for(let x=0;x<w;x++) {
    const band=noise(x,31);
    rect(x,h-11+band%3,1,8,iron[1]);rect(x,h-10+band%3,1,1,iron[4]);
    if(band<30) rect(x,h-6,1,3,iron[2]);
  }
});

part('stone',84,0,39,158,({dot,rect,rivet,w,h})=>{
  rect(0,0,w,h,stone[0]);
  for(let y=0;y<h;y+=17){
    const k=1+noise(y,1)%3;
    rect(2,y,33,15,stone[2]);
    rect(4,y,25,14,stone[3]); rect(4,y+1,23,1,stone[4]);rect(3,y+2,2,12,stone[4]);
    rect(7,y+2,4,11,stone[4]);rect(21,y+1,1,12,stone[1]);rect(24,y+2,4,10,stone[2]);
    rect(22,y+1,2,13,stone[4]);rect(26,y+1,1,9,stone[3]);
    rect(1,y,31,1,stone[1]);rect(2,y,1,15,stone[1]);
    for(let i=0;i<30;i++) {
      const x=3+noise(y,i)%28,j=y+noise(i,y)%14;
      rect(x,j,k,1,stone[1+noise(x,j)%4]);
    }
    dot(3,y+1,stone[6]); dot(22,y+1,stone[6]);
    rect(34,y+1,1,13,oak[4]);
  }
  for (const y of [18,100,137,149]) {
    rect(0,y,w,9,stone[0]);rect(1,y+1,w-3,6,stone[3]);rect(1,y+1,30,2,stone[5]);
    rect(1,y+4,35,2,stone[2]);rect(4,y+1,6,1,stone[7]);
    rivet(19,y+4,iron);
  }
});

// A low handcart with wool blankets, a patched awning and the loop used to tow it.
part('wagon',123,0,114,99,({dot,rect,line,rivet})=>{
  for (const x of [28,93]){
    rect(x-2,18,7,68,ink);rect(x,18,3,64,oak[4]);line(x,18,x,79,oak[6]);
  }
  for (let x=17;x<=104;x++) {
    const top=7+Math.round((x-60)**2/160);
    const end=30+Math.round(1.4*Math.sin(x*.35))+(x%13===0?2:0);
    rect(x,top,1,end-top+2,ink);
    for(let y=top+1;y<=end;y++) {
      let t=3+Math.round(Math.sin(x*.35))-(y>20?1:0);
      if (y<top+3 || y===end-2) t+=2;
      if (x%17===1 || x%17===2) t--;
      dot(x,y,wool[clamp(t,1,6)]);
    }
  }
  for (let k=0;k<4;k++) {
    const top=46+k*6;
    const c=[wool,stone,oak,wool][k];
    rect(31-k,top,57,8,ink);rect(29-k,top+2,62,5,c[3]);rect(31-k,top,56,2,c[5]);
    for(const x of [36,39,76,79])rect(x,top,1,6,c[6]);
    rect(56,top,5,6,c[2]);rect(56,top,1,6,c[4]);
  }
  for(const x of [26,95]){
    line(x,28,x-7,73,ink);line(x+1,28,x-6,73,brass[4]);
  }
  rect(0,74,114,9,ink); rect(1,75,112,5,oak[4]); rect(1,75,112,1,oak[7]);
  for(let y=66;y<88;y+=11){
    rect(15,y,94,12,ink);rect(16,y,92,9,oak[4]);rect(16,y,92,2,oak[6]);
    rect(21,y+8,67,1,oak[3]);rect(81,y+4,24,1,oak[2]);
  }
  for(const x of [21,38,88,101]){
    rect(x,64,6,27,iron[0]); rect(x+1,65,3,24,iron[3]);rect(x+1,65,1,24,iron[5]);rivet(x+2,70);
  }
  rect(30,86,58,7,ink);rect(33,87,53,4,oak[3]);
  line(0,76,0,85,brass[4]);
});

for(let frame=0;frame<6;frame++) {
  part('wheel'+frame,frame<4?123+frame*56:238+(frame-4)*56, frame<4?101:0,56,56,({dot,rect,line,disc,rivet})=>{
    const c=28;
    for (let spoke=0;spoke<8;spoke++){
      const a=spoke*Math.PI/4+frame*Math.PI/24;
      const x=Math.round(c+23*Math.cos(a)), y=Math.round(c+23*Math.sin(a));
      for(let i=-2;i<=2;i++){
        line(c+i,c,c+i+Math.round(23*Math.cos(a)),y,ink);
        line(c,c+i,x,y+i,ink);
      }
      line(c,c,x,y,oak[5]);line(c,c-1,x,y-1,oak[6]);line(c+1,c,x+1,y,oak[3]);
    }
    for (let y=0;y<55;y++) for (let x=0;x<55;x++) {
      const d=Math.round(Math.hypot(x-c,y-c));
      const light=(x+y<46?1:x+y>70?-1:0);
      if(d>=20 && d<=27){
        const p=d>24?iron:oak;
        dot(x,y,p[clamp([0,6,4,4,2,5,3,0][d-20]+light,0,7)]);
      }
    }
    disc(c,c,8,ink);disc(c,c,7,brass[5]);disc(c+1,c+1,6,iron[2]);rivet(c,c,brass);
    for(let i=0;i<8;i++){
      const a=(i+.5)*Math.PI/4+frame*Math.PI/24;
      const x=c+Math.round(23*Math.cos(a)), y=c+Math.round(23*Math.sin(a));
      rect(x-1,y-1,2,2,iron[1]);dot(x-1,y-1,brass[6]);
    }
  });
}

// The traveller leans out from under the awning. Her second pose lifts the
// same hand from the rail, with the shoulder and sleeve following the elbow.
for (let salute=0;salute<2;salute++) {
  part(salute?'wave':'traveller',238+salute*54,57,54,43,({dot,rect,line,disc})=>{
    const skin=['311c24','703730','a0553b','c98156','efa674','ffdf98'];
    const hair=['251e29','484050','72606a','aa8e7d','cbb693','ffe6b5'];
    const mantle=['201724','302337','43324b','624359','956064','bc8877'];
    disc(38,10,6,ink);disc(38,10,5,hair[1]);disc(37,9,4,hair[3]);disc(39,11,3,hair[2]);
    disc(29,12,10,ink);disc(29,12,9,hair[2]);disc(27,10,7,hair[4]);
    rect(21,10,10,12,skin[2]);rect(21,11,7,9,skin[3]);rect(20,12,3,5,skin[4]);
    rect(19,15,3,2,skin[4]);dot(19,15,skin[5]);rect(21,13,4,1,skin[0]);dot(21,14,skin[5]);
    rect(21,18,3,1,skin[1]);rect(22,20,5,2,skin[4]);line(22,10,30,6,hair[4]);
    line(19,10,25,4,hair[5]);line(27,5,33,9,hair[3]);line(28,6,31,12,hair[4]);
    line(25,11,28,14,skin[1]);rect(29,12,3,4,skin[3]);dot(29,13,skin[5]);dot(30,16,brass[7]);
    line(32,13,34,18,hair[1]);line(33,9,38,14,hair[1]);
    for(let y=20;y<43;y++){
      const l=Math.max(14,24-Math.floor((y-20)*.75));
      const r=33+Math.min(11,Math.round(Math.sqrt((y-20)*8)));
      rect(l,y,r-l,1,mantle[1]); rect(l+1,y,r-l-6,1,mantle[2]);
      rect(l+1,y,4,1,mantle[4]); rect(l+7,y,7,1,mantle[y>29?3:2]);
      dot(l,y,brass[5]);dot(r-3,y,mantle[3]);
    }
    for(let i=0;i<4;i++)line(22,22+i,35,19+i,i===0?hair[5]:hair[4-i]);
    for(let i=0;i<7;i++)line(30,26+i,16,37+i,mantle[i<2?4:2]);
    if(salute){
      for(let i=0;i<8;i++)line(13+i,39,7+i,23,mantle[i<2?4:2]);
      rect(7,22,8,4,brass[3]);rect(7,22,8,1,brass[6]);
      rect(8,16,5,6,skin[3]);line(11,21,15,17,skin[4]);line(7,18,6,13,skin[4]);
      for(let i=0;i<3;i++)rect(8+i*2,11+i,1,7,skin[4]);
    }else{
      rect(7,38,14,5,mantle[3]);rect(6,38,5,5,brass[5]);
      rect(2,38,6,3,skin[3]);rect(1,39,3,3,skin[4]);line(2,38,7,37,skin[5]);
    }
  });
}
// The passenger's grown grandchild leans into the handle. Eight drawings,
// one complete left-right cycle over 32 world pixels. The back foot lifts
// only after the other boot has found support. Both wrists stay on the rail.
for (let pose=0;pose<8;pose++) {
  part('push'+pose,pose%4*82,158+Math.floor(pose/4)*103,82,102,({dot,rect,line,disc,rivet})=>{
    const cloak=[ink,'18212a','273737','384841','526250','838762','b1a06d','f5cd83'];
    const boot=[ink,'241c24','39232a','53312e','794534','a46c48','d29d69'];
    const hide=[ink,'35212a','5a3131','8d4c39','b9714b','ea9d62','fac687','ffe6af'];
    const b=[0,1,0,-1][pose%4];
    const mantle=(x,y,v)=>dot(x,y,cloak[clamp(v,0,7)]);
    const stroke=(a,b,c,d,t,colors,level)=>{
      let r=Math.ceil(Math.hypot(c-a,d-b));
      for(let s=0;s<r;s++){
        const x=Math.round(a+(c-a)*s/r),y=Math.round(b+(d-b)*s/r);
        disc(x,y,t,ink);
      }
      for(let s=0;s<r;s++){
        const x=Math.round(a+(c-a)*s/r),y=Math.round(b+(d-b)*s/r);
        disc(x,y,t-1,colors[level-1]); disc(x-1,y-1,t-2,colors[level]); dot(x-2,y-2,colors[level+1]);
      }
    };
    function leg(phase,near) {
      const dx=[-9,-5,-1,3,7,10,3,-5][phase];
      const lift=[0,0,0,0,0,3,6,3][phase];
      const x=48+dx,y=95-lift,knee=39+Math.round(dx*.57)-lift;
      const brightness=near?4:2;
      stroke(47,58+b,knee,77-lift,7,iron,brightness);
      stroke(knee,77-lift,x,y-1,5,boot,brightness);
      rect(knee-5,75-lift,10,4,boot[brightness]);
      rect(knee-5,75-lift,9,1,boot[brightness+1]);
      rect(knee-4,78-lift,7,1,boot[2]);
      rect(x-5,y-3,9,6,boot[brightness-1]);rect(x-9,y,13,5,ink);rect(x-11,y+2,14,3,ink);
      rect(x-9,y+1,10,2,boot[brightness]);line(x-10,y+2,x-6,y,boot[brightness+1]);
      rect(x-2,y-3,3,2,boot[brightness]); dot(x-3,y-3,brass[brightness+1]);
    }
    leg((pose+4)%8,false);
    leg(pose,true);
    // Tunic underneath the loose cloak and the belt at the hip.
    stroke(35,33+b,48,59+b,12,iron,3);
    for(let i=0;i<15;i++){
      const x=37-(i>>2), y=54+i+b;
      rect(x,y,22+(i>>1),1,ink);rect(x+1,y,19+(i>>1),1,iron[i>12?2:3]);
      rect(x+2,y,3,1,iron[5]);rect(x+8,y,3,1,iron[2]);
    }
    line(37,56+b,55,52+b,boot[5]);line(37,57+b,55,53+b,boot[2]);
    rect(40,55+b,5,4,brass[4]);rect(41,56+b,3,2,boot[2]);
    // Far arm disappears under the near sleeve. The small gap at the elbow
    // is transparent, with the wheel handle emerging in front of the hand.
    stroke(29,35+b,21,45+b,5,cloak,3);
    stroke(21,45+b,7,51,4,boot,3);
    for(let j=0;j<45;j++){
      const y=25+j+b, x=31+Math.floor(j*.61);
      const w=Math.max(2,Math.floor(2+Math.sqrt(j)*4-j*.18));
      for(let i=0;i<w;i++){
        const edge=i===0||i===w-1||j>42;
        const fall=Math.floor((j+i)/12);
        const v=5-Math.floor(i*3/w)-Math.floor(j/26)+(i===5||i===6?1:0)-(i===12?1:0);
        mantle(x+i,y-(i>6?Math.round((i-5)*.4):0)-(fall>4?2:0),edge?0:v);
      }
    }
    // Brown hood folds across the back of the neck, lit from upper left.
    const hood=[7,10,12,13,14,15,16,16,17,16,15,15,14,13,13,13,12,12,11,10,10,10,9,9,8];
    for(let j=0;j<hood.length;j++){
      const x=25+Math.round(j*.31), y=7+j+b, w=hood[j];
      rect(x-w,y,2*w+1,1,ink);rect(x-w+1,y,2*w-2,1,boot[3]);
      if(j<18)rect(x-w+2,y,Math.max(2,Math.round(w*(1-j/23))),1,boot[4]);
      if(j<8)rect(x-w+3,y,Math.max(2,w-4),1,boot[5]);
      if(j<5) rect(x-w+4,y,6,1,boot[6]);
      if(j>8) line(x+w-3,y,x+w-1,y,boot[2]);
    }
    // Shadow under the peak, cheek, nose and single eye in profile.
    for(let j=0;j<16;j++){
      const x=15+Math.floor(j/2), y=16+j+b,w=j>12?4:8;
      rect(x-1,y,w+4,1,ink);rect(x,y,w,1,hide[j<4?2:4]);
      if(j>=4&&j<11)rect(x,y,4,1,hide[5]);
    }
    rect(17,20+b,5,2,ink);dot(18,20+b,hide[6]);
    line(19,21+b,16,24+b,hide[6]);line(16,25+b,19,25+b,hide[3]);
    line(19,27+b,22,27+b,hide[2]);line(21,29+b,24,29+b,hide[6]);
    line(12,18+b,20,13+b,boot[6]);line(13,19+b,22,14+b,boot[1]);
    line(22,14+b,33,20+b,boot[4]);line(30,25+b,39,20+b,boot[5]);
    stroke(29,31+b,43,27+b,5,cloak,5);
    stroke(35,35+b,27,49+b,7,cloak,4);
    stroke(26,49+b,13,56,5,boot,4);
    line(29,40+b,23,47+b,cloak[6]);line(34,32+b,39,34+b,cloak[6]);
    line(17,51,20,57,boot[1]);line(18,51,21,57,boot[5]);rivet(34,34+b);
    // Handle and fingers. Local (5,57) is glued to the cart.
    rect(0,55,16,6,ink);rect(0,56,15,4,oak[4]);rect(0,56,14,1,oak[6]);
    rect(4,53,8,6,ink);rect(4,54,7,4,hide[4]);
    for(let j=0;j<3;j++)rect(5+j*2,54+(j%2),1,4,hide[6]);
    line(10,54,13,54,hide[5]);line(10,57,13,56,hide[3]);
    // A heel stays down on the two passing poses, where the body is tallest.
  });
}
part('lamp',354,2,22,40,({dot,rect,line,disc})=>{
  for(let r=4;r>=1;r--) disc(10,6,r,[ink,ink,ink,brass[5],ink][r]);
  for(let i=0;i<=7;i++){
    rect(7-i,9+i,7+i*2,1,i===7?brass[6]:brass[2]);
    dot(7-i,9+i,brass[5]);dot(8-i,9+i,brass[6]);
  }
  rect(2,17,17,18,ink);rect(4,17,13,15,sky[4]);
  rect(5,18,11,13,sky[5]);rect(6,19,8,11,sky[6]);rect(8,21,4,8,sky[7]);
  for(const x of [3,10,16]){
    line(x,17,x,33,brass[1]);line(x+1,17,x+1,33,brass[4]);
  }
  for(let y=32;y<39;y+=3){
    const r=39-y;rect(6-r/2|0,y,r+8,3,ink);rect(6-r/2|0,y,r+8,1,brass[4]);rect(6-r/2|0,y,4,1,brass[6]);
  }
});
const dest='assets/melee/prologue/gate-passage';
writeFileSync(dest+'.png',encodePNG(atlas));
writeFileSync(dest+'.json',JSON.stringify(frames,null,2)+'\n');
