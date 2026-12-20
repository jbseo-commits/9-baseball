// The image carried by the player's voice. The pommel must end at (77,19)
// for the third answer to the bell. All six drawings use that registration.
// node scripts/melee-voice-grip.mjs
import { writeFileSync } from 'node:fs';
import { pixels } from './lib/melee-pixels.mjs';

const ink='1a1218';
const bronze=[ink,'391f23','5b332c','995432','c67841','eda851','ffd576','fff2b4'];
const hide=[ink,'291922','492731','6d3934','9b5543','ce7851','e7a369','ffe29f'];
const steel=[ink,'212031','383244','575065','79748b','9c9ca5','d4cfc2','fff0ca'];
const field=[ink,'1f2224','333433','514b39','756a40','9a854e','cfb670','fce4a3'];
const oath=[ink,'361725','621c25','8c2231','bb3235','dd5143','ff9257','ffd896'];
const moss=[ink,'1c1b20','2d3325','485033','687440','91a45c','babe76','f5e5ae'];

function grip(g,liv,n) {
  const {dot,line,fill,path,disc,rect}=g;
  const metal=liv?field:steel, trim=liv?moss:oath;
  const rivet=(x,y,r=2)=>{
    disc(x,y,r,ink);
    disc(x,y,r-1,bronze[2]);
    dot(x-1,y-1,bronze[6]);
    dot(x,y,bronze[4]);
  };
  // Vambrace on the oblique line of the forearm.
  fill([[0,27],[14,24],[25,18],[33,11],[44,9],[59,17],[52,31],[28,42],[10,50],[0,50]],ink);
  fill([[15,30],[39,13],[50,20],[48,29],[22,41],[7,45]],hide[2]);
  path([[17,33],[32,25],[39,26],[50,21]],hide[3]);
  path([[19,34],[23,35],[30,32]],hide[4]);
  for(let i=2;i>=0;i--) {
    const x=i*10,y=25-i*4;
    const p=i===2?trim:metal;
    fill([[x-5,y+3],[x+7,y-2],[x+9,y+12],[x+15,y+19],[x-4,y+29]],ink);
    fill([[x-4,y+4],[x+6,y],[x+7,y+11],[x+13,y+19],[x-3,y+26]],p[2]);
    fill([[x-3,y+4],[x+6,y],[x+5,y+8],[x+1,y+15]],p[3]);
    path([[x-2,y+5],[x+5,y+2],[x+6,y+11],[x+10,y+17]],p[4]);
    path([[x-3,y+6],[x+1,y+4],[x+1,y+9]],p[5]);
    line(x+2,y+5,x+4,y+4,p[6]);
    line(x+4,y+12,x+6,y+15,p[3]);
    line(x+6,y+11,x+7,y+14,p[5]);
    if(i!==2) rivet(x+3,y+16);
    if(liv)path([[x-2,y+14],[x+1,y+12],[x+3,y+12],[x+2,y+8]],field[4]);
  }
  // Leather-wrapped shaft, rolled upper highlight and a sector cut out
  // under the first finger while the grip closes.
  rect(0,13,76,12,ink);
  rect(0,14,73,9,hide[2]);
  rect(0,14,73,4,hide[4]);
  line(0,15,70,15,hide[6]);
  rect(0,20,69,3,hide[1]);
  for(let x=4;x<69;x+=6) {
    path([[x,14],[x-1,18],[x-4,22]],hide[1]);
    path([[x+1,14],[x,17],[x-3,22]],hide[3]);
    line(x+2,14,x+4,14,hide[5]);
    dot(x+3,16,hide[5]);
  }
  if(!liv) {
    // A straight bronze guard and the last bit of the grey blade.
    rect(0,11,15,14,ink);
    rect(0,12,13,12,steel[2]);
    rect(0,12,12,4,steel[5]);
    line(0,12,12,12,steel[7]);
    line(0,13,5,13,steel[6]);
    line(0,16,12,16,steel[3]);
    path([[0,22],[8,21],[10,22]],steel[4]);
    fill([[9,2],[15,0],[17,4],[18,13],[20,17],[18,23],[16,30],[17,35],[13,37],[10,33],[12,25],[10,20],[12,10]],ink);
    fill([[11,3],[14,1],[16,4],[15,12],[18,17],[15,29],[15,34],[13,35],[12,33],[14,22],[12,20],[13,8]],bronze[3]);
    path([[11,3],[14,2],[13,8],[14,14],[12,18]],bronze[5]);
    path([[14,20],[15,21],[13,29],[13,34]],bronze[5]);
    line(12,3,14,2,bronze[7]);
    line(13,7,13,11,bronze[6]);
    line(13,25,13,29,bronze[7]);
    rivet(15,18,3);
    dot(14,17,oath[5]);
  } else {
    for(let j=0;j<3;j++){
      const x=11+4*j;
      line(x,13,x-2,24,ink,4);
      line(x,14,x-2,23,field[3],2);
      line(x,14,x-1,18,field[5]);
      dot(x,15,field[7]);
    }
    // Coiled cord and one frayed end.
    path([[12,22],[15,29],[29,39],[35,38]],ink,4);
    path([[12,22],[15,29],[29,39],[35,38]],trim[4],2);
    line(17,30,24,35,trim[7]);
    line(18,33,19,31,trim[2]);
    line(27,39,28,37,trim[2]);
    line(34,38,37,36,trim[6]);
  }
  // The inset stone shares the colour of the wrist binding.
  fill([[64,11],[71,10],[77,15],[77,22],[73,27],[65,26],[63,24]],ink);
  fill([[65,12],[70,11],[76,16],[76,22],[72,25],[66,25],[65,23]],bronze[2]);
  fill([[65,12],[70,11],[75,15],[68,16],[66,23]],bronze[4]);
  line(65,12,70,11,bronze[7]);
  line(66,13,71,13,bronze[5]);
  path([[75,16],[75,22],[72,24]],bronze[4]);
  line(66,15,66,23,bronze[5]);
  line(69,24,71,24,bronze[3]);
  fill([[68,16],[70,14],[73,16],[73,21],[70,23],[68,21]],ink);
  rect(69,16,4,5,trim[3]);
  rect(69,16,3,3,trim[5]);
  dot(70,15,trim[6]); dot(69,17,trim[7]);
  dot(72,20,trim[6]);
  line(61,14,60,23,bronze[3]);
  line(62,14,62,17,bronze[5]);
  // Fingers take the tension one after the other. The grip itself stays put.
  for(let i=3;i>=0;i--) {
    const curl=Math.max(0,Math.min(3,n-i));
    const x=26+i*8, y=[5,3,4,7][i]+Math.floor(curl/2), tip=y+14+curl-i%2;
    fill([[x,y+3],[x+3,y],[x+8,y],[x+11,y+5],[x+10,tip-1],[x+6,tip+3],[x+2,tip+2],[x,tip-2]],ink);
    fill([[x+1,y+3],[x+4,y+1],[x+7,y+1],[x+9,y+4],[x+8,tip],[x+4,tip+1],[x+2,tip-1]],hide[2]);
    fill([[x+2,y+6],[x+8,y+7],[x+7,tip-3],[x+3,tip-4]],hide[3]);
    path([[x+2,tip-4],[x+4,tip-2],[x+8,tip-3]],hide[1]);
    line(x+3,tip-1,x+5,tip-1,hide[5]);
    line(x+3,y+9,x+3,tip-5,hide[5]);
    fill([[x+1,y+4],[x+3,y+1],[x+7,y+1],[x+9,y+4],[x+9,y+7],[x+5,y+9],[x+1,y+7]],metal[1]);
    fill([[x+1,y+4],[x+3,y+1],[x+7,y+1],[x+8,y+4],[x+7,y+6],[x+2,y+6]],metal[3]);
    path([[x+1,y+4],[x+3,y+1],[x+7,y+1],[x+8,y+3]],metal[5]);
    line(x+3,y+2,x+5,y+2,metal[7]);
    line(x+3,y+3,x+6,y+3,metal[4]);
    dot(x+2,y+5,metal[5]);
    dot(x+7,y+5,metal[2]);
    if(liv)dot(x+5,y+7,field[6]);
  }
  // Across the palm, the thumb covers the last joint of the third digit.
  const tx=[0,2,3,4,4,4][n], ty=[0,0,1,1,2,3][n];
  const u=48+tx,v=22-ty;
  fill([[28,33],[33,25],[41,23],[u,v],[u+5,v+1],[u+7,v+6],[u+4,v+9],[42,33],[36,35],[31,38]],ink);
  fill([[30,33],[34,26],[u+1,v+1],[u+4,v+2],[u+5,v+6],[40,32],[32,35]],hide[2]);
  path([[33,29],[35,26],[u,v+1],[u+4,v+2]],hide[5]);
  line(36,28,u,v+3,hide[3],2);
  line(38,28,u-2,v+3,hide[4]);
  line(u-4,v+3,u-1,v+8,ink);
  line(u,v+2,u+2,v+2,hide[6]);
  dot(u+3,v+3,hide[4]);
  fill([[27,31],[31,25],[36,24],[42,29],[40,35],[32,38],[28,36]],ink);
  fill([[29,31],[32,26],[36,25],[40,29],[38,34],[31,36]],metal[2]);
  fill([[30,31],[32,27],[36,26],[39,29],[33,32]],metal[4]);
  line(31,28,36,25,metal[6]);
  rivet(35,30);
  // Cold rain runs down the side of the index guard.
  const dy=[9,11,13,16,22,30][n];
  dot(27,dy,steel[4]);dot(27,dy+1,steel[7]);
  if(n<4)dot(57,11+n,steel[6]);
}
const atlas=pixels(480,96);
for (let j=0;j<2;j++) for(let n=0;n<6;n++) {
  const g=pixels(80,48);
  grip(g,j===1,n);
  for(let y=0;y<48;y++)g.data.copy(atlas.data,((48*j+y)*480+n*80)*4,320*y,320*(y+1));
}
writeFileSync('assets/melee/prologue/voice-grip.png',atlas.png());
