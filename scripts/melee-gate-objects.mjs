// The plate doors and lantern for the first act. The cart and its family are painted in docs/melee/pixel-redraw/cart. All drawings live
// on their final pixel grid. No reference bitmap, font or vector rasterizer.
import { writeFileSync } from 'node:fs';
import { encodePNG } from './lib/png.mjs';

const atlas = { width: 145, height: 158, data: Buffer.alloc(145 * 158 * 4) };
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
part('lamp',123,2,22,40,({dot,rect,line,disc})=>{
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
