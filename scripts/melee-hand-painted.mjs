// Rebuild from the repository root with node scripts/melee-hand-painted.mjs.
// Shared hands have no character-specific jewellery, faces or scarves.
// A caption in the manifest identifies each image without burning words into it.
import { mkdirSync,writeFileSync } from 'node:fs';
import { CARD_DEFS } from '../src/melee/engine/content.js';
import { techTreeFor } from '../src/melee/campaign/tech-trees.js';
import { doctrinesFor } from '../src/melee/campaign/deck-doctrines.js';
import { canvas,tools,palm,wisp,braid,boot,gaze,thorn,night,blond,ink,stone,steel,bronze,hide,moss,red,leaf,swatches,sun,hot } from './lib/melee-card-workshop.mjs';
const dir='assets/melee/hand-painted';
const names={ hero:'검은 검사',liv:'리브',shared:'공용' };
const cards={};
const finales={};
for(const owner of ['hero','liv']) for(const {id} of doctrinesFor(owner)){
  for (const {effects} of techTreeFor(owner,id).nodes){
    const cap=effects?.capstone;
    if(cap) finales[cap.key]={name:cap.name,owner};
  }
}
mkdirSync(dir,{recursive:true});

function card(owner,kind,pigment,stage,focus,draw) {
  const def=CARD_DEFS[kind]??finales[kind];
  if(!def || (def.owner??'shared')!==owner || cards[kind])throw Error(kind);
  const scene=tools(canvas(pigment,stage,[...kind].reduce((n,c)=>n+c.charCodeAt(0),0)));
  draw(scene);
  const palette=new Set();
  for(let i=0;i<scene.data.length;i+=4)palette.add(scene.data.readUInt32BE(i));
  if (palette.size>48)throw Error(kind+' exceeds 48 colours');
  const file=owner+'-'+kind+'.png';
  cards[kind]={ owner, file, focus, caption:names[owner]+' / '+def.name+' / CARD', palette:palette.size };
  writeFileSync(dir+'/'+file,scene.png());
}
const shared=(...args)=>card('shared',...args);
const hero=(...args)=>card('hero',...args);
const liv=(...args)=>card('liv',...args);

// 검은 검사 / 맹세의 날 / CARD
hero('oathEdge','oath','belfry',[34,17],({ blade, strand, flash, eyelet, arc })=>{
  strand([[-4,1],[8,4],[13,9],[22,10],[30,18],[37,18]],red,7);
  arc([5,30],[31,10],[48,-4],3);
  blade(22,30,-42,56,1.12);
  strand([[1,21],[13,23],[21,19],[27,14],[33,15],[36,20]],red,4);
  strand([[30,13],[34,20],[40,20]],red,3);
  eyelet(32,17);flash(34,17,5,swatches.spark,-10);
});

// 리브 / 자루 가로막기 / CARD
liv('shaftGuard','sap','wild',[33,20],({ at, cuff, haft, fist, bolt, flash, spray, feather })=>{
  const a=at(15,30,-26,.91),b=at(48,14,-26,.83);
  feather(21,13,-85,leaf,.8);
  cuff(a,moss);cuff(b,moss);haft(a,-40,73);
  fist(a,moss,bronze);fist(b,moss,bronze);
  bolt(33,20,-81);spray(33,20,[[-7,-9],[-17,-3],[13,0],[9,7],[4,5]]);
  flash(33,20,6,swatches.sap,12);feather(49,29,27,leaf,.42);
});

// 공용 / 전열 짚기 / CARD
shared('laneProbe','spark','stair',[35,20],({ blade, bolt, flash, spray, arc })=>{
  arc([-4,6],[36,4],[35,22],3);
  blade(28,35,-69,47,1.04);
  bolt(35,20,-18);spray(35,20,[[6,-16],[-10,-15],[-14,-4],[21,3],[7,8]]);
  flash(35,20,5,swatches.spark,-16);
});

// 공용 / 짧은 베기 / CARD
shared('quickCut','bone','wind',[43,20],({ blade, arc, line, chips, flash, p })=>{
  arc([5,29],[41,37],[61,2],5);
  line(6,8,25,10,p[3]);line(0,10,20,12,p[2]);
  blade(14,15,8,43,1.04,steel,0);
  chips(40,22,10,19);flash(43,20,4,p,-24);
});

// 공용 / 빈틈 좁히기 / CARD
shared('advanceWedge','spark','vault',[36,20],({ at, line, path, fill, blade, flash, chips, p })=>{
  for(let i=0;i<3;i++){
    const x=40+i*8;
    fill([[x,-2],[x+7,-2],[x+4,18],[x+2,21],[x-3,17]],ink);
    path([[x+2,-1],[x,13],[x-2,17],[x+1,19]],steel[2],2);
    line(x,3,x-2,16,steel[3]);line(x-1,13,x-2,17,bronze[4]);
    line(x-2,27,x+3,26,bronze[2]);
    const t=at(45+i*8,35,11,.8);
    t.fill([[-5,9],[-5,-5],[-2,-9],[3,-7],[5,10]],ink);
    t.line(-4,-5,-3,8,steel[3]);t.line(-3,-6,1,-8,bronze[4]);
  }
  for(const y of [13,16,24,28])line(-3,y,23,y-1,p[3]);
  blade(4,22,-2,58,1.06,steel,0);chips(41,21,1,17,swatches.spark);
  flash(36,20,4,p,0);
});

// 공용 / 되감는 가로막기 / CARD
shared('foldedRow','tide','river',[32,17],({ at, edge, haft, cuff, fist, arc, guard, bolt, spray, p, flash, dot })=>{
  arc([31,10],[-7,7],[5,26],4);arc([5,26],[21,42],[63,22],3);
  const t=at(8,20,-6);
  cuff(t);haft(t,-12,12,false);edge(t,12,57,4,1);guard(t);fist(t);
  bolt(32,17,-75,20);bolt(49,13,-64,21);
  spray(32,17,[[-8,-9],[10,-8],[13,7],[-10,10]]);
  flash(32,17,5,p,-5);dot(51,14,sun);
  arc([17,38],[60,32],[64,19],2);
});

// 공용 / 이음 받기 / CARD
shared('pivotStep','tide','court',[40,16],({ at, cuff, fist, haft, bolt, arc, flash, spray, eyelet, fill, line, disc, p })=>{
  const t=at(25,24,-38,1.38);
  cuff(t);haft(t,-30,7,true);fist(t);
  for(let k=0;k<6;k++) {
    const a=at(32-5*k,17-3*k,31,.8);
    a.disc(0,0,4,ink);a.line(-3,-2,3,-2,steel[4]);a.line(-2,1,3,1,steel[2]);
    a.line(-2,-2,1,-2,steel[5]);a.dot(3,0,p[5]);
  }
  fill([[30,15],[39,7],[45,6],[42,10],[34,19]],ink);
  line(32,16,42,8,steel[4],3);line(34,14,42,7,steel[5]);
  eyelet(35,14);bolt(40,16,-4);spray(40,16,[[0,-10],[9,-7],[8,8],[-1,9]]);
  arc([61,34],[47,36],[40,16],3);disc(32,18,1,bronze[3]);flash(40,16,4,p,-37);
});

// 공용 / 묶음 버티기 / CARD
shared('overlapBrace','iron','vault',[32,20],({ at, cuff, fist, haft, bolt, flash, strand, eyelet, spray, p })=>{
  const a=at(22,27,-34), b=at(43,28,35);
  cuff(a);haft(a,-22,36);fist(a);
  cuff(b);haft(b,-36,25);fist(b);
  strand([[23,15],[34,23],[39,14]],bronze,3);
  strand([[24,20],[28,13],[39,21]],bronze,3);
  eyelet(32,19);
  bolt(22,13,-111,34);bolt(41,13,-70,31);
  spray(32,19,[[-10,0],[8,0],[0,8],[0,-10]]);
  flash(32,20,4,p,0);
});

// 공용 / 틈새 받아내기 / CARD
shared('sleeveSeal','hook','wind',[32,19],({ at, cuff, fist, bolt, line, fill, path, flash, spray, eyelet, arc })=>{
  arc([0,29],[31,37],[61,21],2,swatches.blood);
  const t=at(11,20,-83,1.45);
  cuff(t,steel,4,40);fist(t);
  for(let i=0;i<3;i++) {
    const x=25+i*11;
    fill([[x,6],[x+5,6],[x+11,17],[x+6,31],[x,32],[x+4,17]],ink);
    fill([[x+1,7],[x+4,7],[x+9,17],[x+5,29],[x+1,31],[x+6,17]],steel[3]);
    path([[x+2,7],[x+7,17],[x+3,29]],steel[5]);line(x+5,9,x+8,15,steel[4]);
    eyelet(x+5,24);
  }
  bolt(32,19,-34,42,red);spray(32,19,[[-9,-10],[6,8],[0,-14],[-13,4]],swatches.blood);
  flash(32,19,5,swatches.spark,-51);
});

// 공용 / 엇물린 반격 / CARD
shared('crossCut','spark','belfry',[35,18],({ at, blade, edge, flash, arc, chips, spray })=>{
  edge(at(0,-6,36),-4,61,5,0);
  arc([13,43],[54,33],[61,2],5);
  blade(18,34,-41,58,1.16);
  chips(38,21,24);spray(35,18,[[8,12],[11,-1],[-12,-1],[0,-14]]);
  flash(35,18,6,swatches.spark,-16);
});

// 공용 / 칼길 열기 / CARD
shared('slashRelay','bone','court',[37,18],({ at, blade, line, fill, path, flash, arc, chips, p })=>{
  for(let j=0;j<6;j++) {
    const t=at(31-j*1.7,2+j*6,j*14-36);
    t.disc(0,0,4,ink);t.disc(0,0,3,steel[2]);t.disc(0,0,1,ink);
    t.path([[-3,1],[-3,-1],[-1,-3],[1,-3]],steel[4]);
    t.dot(1,2,bronze[4]);
  }
  for(let j=0;j<3;j++) {
    const x=40+j*6,y=7-j*2;
    fill([[x,y-10],[x+4,y-5],[x-4,y+7],[x-3,y+3]],steel[2]);
    line(x+1,y-7,x-4,y+5,steel[4]);
  }
  arc([1,16],[31,4],[61,17],3,swatches.blood);
  blade(8,29,-20,51,1.02);
  chips(36,17,26,21,p,14);
  flash(37,18,4,swatches.spark,-22);
});

// 공용 / 되받는 십자 / CARD
shared('crossCurrent','tide','wind',[43,20],({ blade, bolt, arc, flash, spray, path, p })=>{
  arc([0,14],[36,24],[62,20],6);
  arc([24,39],[29,11],[38,0],3);
  bolt(43,20,-38,30);
  blade(18,30,-32,51,1);
  path([[34,25],[37,20],[39,12]],p[5]);
  spray(43,20,[[0,-9],[12,1],[-6,-10],[5,9]]);
  flash(43,20,5,p,-4);
});

// 공용 / 맞받을 채비 / CARD
shared('lastWord','iron','stair',[29,23],({ at, cuff, haft, fist, knot, fill, line, guard, flash, p })=>{
  // A hand just off the scabbard. One cold seam of exposed steel.
  const t=at(18,24,-8,1.24);
  cuff(t,steel);haft(t,-17,12,false);knot(t,-17,0,3);fist(t);
  t.fill([[10,-3],[40,-3],[40,3],[10,3]],ink);
  t.line(10,0,41,0,steel[2],3);t.line(10,-1,38,-1,steel[5]);
  t.fill([[19,-5],[45,-5],[45,4],[19,5]],ink);
  t.fill([[20,-4],[45,-4],[45,3],[20,4]],hide[2]);
  t.line(19,-4,44,-4,hide[5]);t.line(20,-2,44,-2,hide[3]);
  for(const x of [19,22,35]){
    t.line(x,-4,x,4,bronze[3],2);t.line(x,-4,x,1,bronze[5]);
  }
  guard(t);flash(36,21,5,p,-6);line(33,21,29,23,sun);
});

// 공용 / 숨 고르기 / CARD
shared('readyBreath','tide','river',[32,18],g=>{
  const { arc, feather, dot, disc, p, curve, path }=g;
  arc([6,22],[1,6],[41,11],3);
  path(curve([7,28],[9,18],[43,15]),p[3]);
  palm(g,29,32,4,1.21);
  feather(31,18,-16,p,.77);
  path([[19,17],[24,19],[29,19],[34,17]],p[4]);
  dot(32,18,sun);
  disc(16,13,1,p[4]);dot(17,13,hot);dot(25,24,p[5]);dot(42,7,p[4]);
});

// 공용 / 기력 비축 / CARD
shared('storeStrength','spark','belfry',[36,12],g=>{
  const { at, cuff, haft, fist, knot, line, disc, path, dot, p }=g;
  const t=at(32,25,-72,1.13);
  cuff(t);haft(t,-22,16);fist(t);
  for(const x of [9,12,15]){
    t.line(x,-4,x,4,ink,3);t.line(x,-4,x,3,bronze[3]);
    t.line(x,-3,x,0,bronze[5]);t.dot(x,-3,hot);
  }
  knot(t,17,0,5);
  t.dot(17,-1,p[5]);t.dot(16,1,hot);
  for(let k=0;k<2;k++){
    const u=15+k*4;
    const loop=Array.from({length:39},(_,i)=>{
      const r=i*Math.PI/19;
      return [33+Math.cos(r)*u,17+Math.sin(r)*6-Math.cos(r)*7];
    });
    path(loop.slice(13,34),p[2],2);path(loop.slice(32),p[4]);path(loop.slice(0,13),p[4]);
    path(loop.slice(2,6),p[5]);
  }
  line(17,14,19,7,p[3]);dot(16,18,p[5]);dot(36,12,sun);
  disc(53,18,1,p[4]);dot(53,17,sun);dot(45,21,p[5]);
});

// 공용 / 피의 값 / CARD
shared('bloodPrice','blood','vault',[36,27],g=>{
  const { at, edge, bead, line, dot, cuff, fist, path, p }=g;
  const t=at(21,17,21,1.23);
  cuff(t);
  edge(t,-20,38,5,1);
  t.path([[-9,2],[4,4],[13,2],[19,3],[28,0]],p[3],2);
  t.line(3,4,13,3,p[4]);fist(t);
  path([[30,22],[34,24],[36,22],[36,25]],p[3],3);
  line(35,23,36,27,p[5]);
  bead(36,30,5);dot(36,27,sun);bead(44,32,2);
  line(40,27,48,27,steel[4]);dot(41,27,hot);
});

// 공용 / 상처 읽기 / CARD
shared('scarReading','blood','court',[33,19],g=>{
  const { at, cuff, fist, path, line, dot, fill, eyelet, strand, p }=g;
  const t=at(12,31,-126,1.24);
  cuff(t,hide,4,42);fist(t);
  t.fill([[-8,18],[-7,37],[9,42],[10,19]],hide[2]);
  t.path([[-6,37],[-7,19],[1,16]],hide[4],2);
  t.line(-7,24,1,19,hide[5]);t.line(8,19,7,37,hide[1]);
  for(let k=0;k<3;k++) {
    const x=25+7*k,y=17-k*4;
    path([[x,y],[x+2,y+5],[x+7,y+8],[x+10,y+14]],ink,3);
    path([[x,y],[x+2,y+5],[x+7,y+8],[x+9,y+13]],p[4]);
    line(x+3,y+5,x+6,y+8,p[5]);
  }
  strand([[45,2],[50,5],[56,14],[62,11],[67,12]],steel,4);
  dot(33,19,sun);eyelet(22,29);
});

// 공용 / 결 모으기 / CARD
shared('gatherEdge','frost','court',[39,17],g=>{
  const { at, cuff, edge, fist, haft, guard, line, path, flash, dot, p }=g;
  const t=at(11,28,-19,1.1);
  cuff(t);haft(t,-13,13);edge(t,13,44,4,1);guard(t);fist(t);
  for(let i=0;i<4;i++){
    const x=26+6*i,y=23-2*i;
    path([[x-3,y-14],[x-2,y-11],[x+1,y-8],[x+3,y-5]],p[3]);
    line(x+1,y-8,x+3,y-6,p[5]);line(x+2,y+9,x+5,y+3,p[3]);
    dot(x+3,y+6,p[5]);
  }
  flash(39,17,5,p,-19);
  path([[40,16],[50,13],[55,12]],hot);
});

// 공용 / 상처 베기 / CARD
shared('woundCut','blood','wind',[24,23],g=>{
  const { at, edge, line, arc, path, bead, chips, p, guard, fist, haft, cuff }=g;
  arc([0,27],[28,36],[55,-4],8);arc([16,33],[39,27],[63,-2],3);
  const t=at(56,31,-166,1.03);
  cuff(t);haft(t,-22,12);edge(t,13,52,5,2);guard(t);fist(t);
  path([[14,17],[17,18],[21,18],[25,24],[30,22],[37,25]],p[3],2);
  line(19,21,24,23,sun);chips(19,21,-159,12,p,7);
  bead(16,26,3);bead(36,31,3);
});

// 공용 / 축 터뜨리기 / CARD
shared('edgeBurst','frost','wind',[32,20],({ at, edge, flash, fill, spray, line, dot, path, p })=>{
  for(let j=0;j<12;j++){
    const t=at(32,20,30*j-14);
    const x=11+j%4,k=j%2===0?6:10;
    t.fill([[x,-2],[x+k,-5],[x+k+5,1],[x+3,2]],ink);
    t.fill([[x,-2],[x+k,-4],[x+k+2,0],[x+4,1]],p[3]);
    t.line(x,-2,x+k,-4,p[4]);t.line(x,0,x+4,1,p[5]);
    t.dot(x+k+4,-4,p[4]);
  }
  edge(at(-4,39,-28),-7,45,6,0);
  fill([[26,17],[30,11],[37,12],[41,20],[34,27],[26,24]],p[3]);
  path([[26,17],[30,11],[37,12],[32,20],[34,27]],p[5]);
  spray(32,20,[[5,-14],[18,-7],[21,5],[1,11],[-9,-11],[-6,9],[-18,-4]]);
  flash(32,20,9,p,-22);
});

// 공용 / 마지막 숨 / CARD
shared('lastBreath','tide','vault',[32,21],g=>{
  const { line, fill, dot, path, disc, p }=g;
  palm(g,27,33,2,1.32,hide,bronze);
  fill([[21,20],[44,21],[40,25],[38,28],[28,29],[25,27]],ink);
  fill([[23,22],[42,22],[37,26],[29,27]],bronze[3]);
  line(22,21,43,21,bronze[5]);line(26,23,31,23,bronze[4]);
  path([[36,21],[34,24],[38,24],[37,26]],bronze[1]);
  wisp(g,31,21,p,.77,10);
  disc(32,21,1.5,hot);dot(21,15,p[5]);dot(39,4,p[4]);
});

// 공용 / 강철 신경 / CARD
shared('ironNerve','iron','court',[28,15],({ at, bolt, line, cuff, haft, fist, flash, spray, path, p })=>{
  const t=at(32,18,-15,1.84);
  cuff(t);haft(t,-22,29,false);fist(t,steel,steel);
  for(let i=0;i<3;i++){
    const x=21+i*8,y=17-i*2;
    path([[x,y],[x+3,y+5],[x+1,y+10],[x+4,y+14]],p[4]);
    line(x,y,x+3,y+5,p[5]);
  }
  bolt(28,15,-100,24);
  spray(28,15,[[13,-7],[-17,-2],[-12,-7],[7,6]]);
  flash(28,15,5,p,-20);
});

// 공용 / 일도양단 / CARD
shared('cleave','spark','belfry',[32,20],({ at, edge, line, path, fill, dot, spray, flash, chips, p })=>{
  for(const side of [-1,1]) {
    const mark=ps=>ps.map(([u,v])=>[32+side*(u+(v-20)*.12),v]);
    fill(mark([[2,6],[13,8],[20,13],[21,22],[27,29],[27,33],[4,36]]),ink);
    fill(mark([[3,7],[12,9],[18,13],[20,24],[25,29],[4,31]]),bronze[2]);
    fill(mark([[5,8],[10,10],[11,21],[17,28],[5,30]]),bronze[3]);
    path(mark([[3,7],[12,9],[18,13],[19,17]]),bronze[5]);
    path(mark([[4,30],[25,30],[25,32],[4,33]]),bronze[4]);
    path(mark([[2,7],[3,14],[2,24],[4,35]]),p[5]);
    path(mark([[6,14],[17,15],[18,19],[6,18]]),bronze[1]);
    path(mark([[7,14],[15,15]]),bronze[5]);
    path(mark([[5,24],[8,21],[10,24],[14,24]]),bronze[4]);
  }
  edge(at(32,-4,90),-6,32,3,0);
  chips(28,20,-168,21);chips(36,20,-10,17);
  spray(32,20,[[-15,-9],[-14,6],[14,4],[15,-12],[0,17]]);
  flash(32,20,7,p,90);line(32,26,32,40,p[5]);dot(32,35,sun);
});

// 공용 / 흐름 뒤집기 / CARD
shared('tideTurn','frost','river',[28,18],g=>{
  const { arc, bead, chips, dot, path, line, flash, p }=g;
  arc([17,37],[56,30],[57,18],5);arc([57,18],[63,-5],[19,9],6);
  palm(g,33,22,-17,1.13,hide,steel);
  path([[19,11],[18,6],[11,10],[12,19],[17,23]],p[3],2);
  arc([4,6],[5,36],[43,29],4,swatches.tide);
  bead(19,15,4);bead(13,22,2);bead(31,33,2);
  line(20,17,26,20,red[3]);dot(20,24,red[5]);
  flash(28,18,4,swatches.tide,-17);chips(40,16,-23,11,p,6);
});

// 검은 검사 / 철야 찌르기 / CARD
hero('ironPoint','iron','court',[41,24],({ at, edge, fill, line, flash, path, disc, dot, p })=>{
  // The strands, circlet, wet eye and blade all catch the same reflection.
  const t=at(29,14,6,1.13);
  gaze(t,red,night);
  fill([[0,0],[34,0],[27,6],[18,10],[12,15],[21,23],[11,20],[14,31],[9,29],[0,29]],night[1]);
  fill([[2,0],[25,0],[15,6],[10,15],[8,12],[6,13],[0,15]],night[3]);
  path([[0,12],[8,4],[16,1]],night[4],2);line(5,6,10,3,night[5]);
  path([[9,1],[8,9],[13,16],[16,19]],night[3]);
  fill([[25,0],[39,0],[38,7],[35,11],[34,4]],night[2]);
  path([[34,0],[37,5],[35,10]],night[4]);
  for(const [x,y] of [[3,15],[2,11],[4,7],[7,4],[11,1]]){
    disc(x,y,2,ink);disc(x,y,1.4,bronze[3]);dot(x-1,y-1,bronze[5]);
  }
  path([[0,36],[11,28],[20,33],[30,32]],red[2],7);
  path([[2,34],[12,28],[20,32]],red[4],2);
  dot(28,15,red[4]);dot(27,14,hot);
  edge(at(0,30,-8),-8,61,4,1);
  line(8,25,27,23,steel[5]);flash(41,24,7,p,-8);
  line(45,23,57,21,hot);
});

// 리브 / 갈고리 고정 / CARD
liv('hookBind','hook','wild',[48,23],({ at, crescent, haft, fill, line, path, flash, dot, disc, eyelet, p })=>{
  // The hooked head catches a link in front of Liv. No second weapon.
  const t=at(37,14,0,1.18);
  gaze(t,leaf,blond);
  braid(at(22,1,119,1.05),6);
  fill([[12,0],[41,0],[36,5],[28,8],[18,19],[8,15]],blond[2]);
  fill([[14,0],[38,0],[32,5],[24,8],[17,14],[10,14]],blond[4]);
  path([[8,15],[21,7],[30,6],[37,0]],blond[5],2);
  path([[4,17],[12,9],[20,8],[31,3],[33,0]],blond[3]);
  path([[13,4],[22,3],[28,1]],blond[5]);
  fill([[42,-2],[52,-2],[48,5],[54,12],[49,11],[43,5]],blond[3]);
  path([[45,-1],[46,6],[52,12]],blond[5]);eyelet(20,18);
  for(let i=0;i<4;i++){
    const x=48+5*i,y=23-4*i;
    disc(x,y,4,ink);disc(x,y,3,steel[2]);disc(x,y,1.8,ink);line(x-2,y-1,x-1,y-3,steel[4]);
  }
  const head=at(19,48,-31);
  haft(head,-30,29);crescent(head,29);
  flash(48,23,4,p,-31);dot(35,14,hot);line(37,15,36,16,leaf[5]);
});

// 검은 검사 / 붉은 파문 / CARD
hero('scarfBreak','oath','river',[39,18],({ arc, blade, flash, strand, path, p, chips })=>{
  // A ripple expands outwards from the edge and returns through the scarf.
  for(const r of [17,26]){
    const ring=Array.from({length:45},(_,i)=>[38+Math.cos(i*Math.PI/22)*r,19+Math.sin(i*Math.PI/22)*r*.53]);
    path(ring,p[3]);path(ring.slice(2,18),p[5]);path(ring.slice(22,30),p[4],2);
  }
  strand([[-6,30],[4,29],[9,23],[21,24],[31,16],[37,16]],red,6);
  blade(16,10,20,50,.94,steel,4);
  arc([6,30],[18,38],[47,25],3);
  chips(39,18,22,20,p,8);flash(39,18,7,p,17);
});

// 리브 / 가시 휩쓸기 / CARD
liv('hookReap','sap','river',[44,27],({ at, hook, arc, chips, flash, feather, line, p })=>{
  arc([62,9],[62,37],[4,32],7);
  const t=at(5,32,-10,1.05);
  for(const [x,y] of [[4,0],[13,1],[24,0],[32,0]])thorn(t,x,y);
  hook(15,13,17,27,1.05,1);
  chips(39,28,158,27,swatches.spark,9);
  line(13,32,39,29,p[5]);flash(44,27,6,p,-15);
  feather(48,8,-16,leaf,.6);feather(20,32,-155,leaf,.46);
});

// 검은 검사 / 추격의 박자 / CARD
hero('pursuitBeat','oath','stair',[46,16],g=>{
  const { at, edge, line, flash, strand, chips, bolt, arc }=g;
  strand([[-4,31],[15,20],[18,12],[34,6],[37,-6]],red,4);
  for(let y=10;y<26;y+=5)line(-2,y,19,y-6,red[3]);
  edge(at(3,10,8),-12,49,3,2);
  bolt(46,16,-18,32);
  palm(g,27,28,8,1.08);
  arc([8,37],[41,40],[64,12],2);
  chips(46,19,47,12,swatches.spark,5);flash(46,16,5,swatches.spark,-24);
});

// 리브 / 지렛대 받기 / CARD
liv('leverGuard','hook','stair',[32,21],g=>{
  const { at, haft, cuff, fist, bolt, spray, arc, flash, fill, path, line, eyelet, p }=g;
  fill([[10,47],[27,21],[33,18],[42,27],[50,47]],ink);
  fill([[15,47],[29,22],[33,20],[39,27],[45,47]],stone[3]);
  path([[17,44],[29,22],[34,20],[40,29]],steel[3]);
  line(28,26,25,35,stone[4]);line(34,26,35,34,stone[2]);
  const t=at(18,25,-19);
  cuff(t,moss);haft(t,-25,60);fist(t,moss,bronze);eyelet(32,21);
  bolt(45,13,-60,21);arc([60,25],[53,26],[43,10],3);
  spray(32,21,[[-4,-11],[5,8],[12,3]]);flash(32,21,5,p,38);
});

// 검은 검사 / 철야의 벼림 / CARD
hero('midnightSteel','iron','vault',[33,22],g=>{
  const { at, edge, cuff, fist, path, fill, spray, flash, line, p }=g;
  const t=at(30,11,162,1.23);
  cuff(t);fist(t);
  fill([[16,17],[41,8],[49,17],[20,28]],ink);
  fill([[18,17],[40,10],[46,15],[19,25]],steel[2]);
  path([[19,17],[40,10],[45,14]],steel[4]);
  line(24,17,40,12,steel[3]);line(20,23,36,18,steel[3]);
  edge(at(-3,15,16),0,73,5,2);
  line(26,20,40,24,hot);
  spray(33,22,[[-14,7],[-12,1],[17,10],[20,5],[5,-4]]);
  flash(33,22,6,p,14);
});

// 리브 / 갈고리 거두기 / CARD
liv('resetHook','sap','river',[30,21],g=>{
  const { at, haft, crescent, arc, p, feather, path, curve, flash }=g;
  arc([54,0],[61,24],[30,27],5);
  const t=at(3,3,29,1.07);
  haft(t,-7,26);crescent(t,26,-1);
  path(curve([18,34],[40,41],[57,22]),p[4],2);
  for(const [x,y,angle] of [[49,7,185],[48,23,-40],[24,28,143]])feather(x,y,angle,leaf,.52);
  flash(30,21,3,swatches.spark,21);
});

// 검은 검사 / 핏실 좁히기 / CARD
hero('redLine','oath','wind',[34,17],g=>{
  const { at, edge, bolt, line, flash, curve, path, dot, eyelet, p }=g;
  edge(at(26,42,-75),-15,52,5,1);
  for(const [x,y,v] of [[3,0,11],[0,30,29],[56,0,10],[63,33,30]]){
    path(curve([x,y],[(x+32)*.5,v],[34,17]),p[4]);
    line(x,y,x<32?x+7:x-6,y<17?y+3:y-2,p[5]);
  }
  bolt(35,17,0);eyelet(30,24);
  path([[20,27],[32,25],[35,20],[27,18],[30,13],[41,15]],p[4],2);
  flash(34,17,5,swatches.spark,-15);dot(14,6,sun);
});

// 리브 / 가시뿌리 가드 / CARD
liv('reapRoot','sap','wild',[28,22],g=>{
  const { at, haft, cuff, fist, path, bolt, flash, spray, p }=g;
  const t=at(29,10,97,.98);
  cuff(t,moss);haft(t,-20,44);fist(t,moss,bronze);
  for(const s of [-1,1]){
    const pts=[[28,31],[28+7*s,25],[28+16*s,22],[28+21*s,15],[28+29*s,17]];
    path(pts,ink,6);path(pts,p[3],4);path(pts.map(([u,v])=>[u-1,v-1]),p[4]);
    thorn(at(28+14*s,22,30*s),0,0);thorn(at(28+18*s,19,26*s,.8),0,0,-1);
    path([[28,28],[32+8*s,33],[30+16*s,36],[32+22*s,34]],p[2],3);
  }
  bolt(43,20,-57);bolt(14,19,-123);
  spray(28,22,[[15,-2],[-15,-4],[-5,10],[3,-8]]);flash(28,22,6,p,0);
});

// 검은 검사 / 발굽 가드 / CARD
hero('stepGuard','oath','river',[32,24],g=>{
  const { at, edge, arc, flash, bolt, line, strand, p }=g;
  strand([[-6,9],[6,11],[15,3],[37,5],[58,-4]],red,6);
  boot(g,27,18,-20,1.21);arc([3,15],[10,39],[55,22],6);
  edge(at(0,29,-8),-9,63,3,1);
  bolt(32,24,-35,36);bolt(49,21,-36,31);
  line(6,28,41,23,sun);flash(32,24,4,p,-7);
});

// 리브 / 자루 반동 / CARD
liv('reapBack','sap','wind',[43,16],g=>{
  const { at, cuff, fist, haft, knot, spray, arc, flash, p, feather, line }=g;
  arc([10,9],[27,23],[47,11],4);
  const t=at(20,23,-17,1.3);
  cuff(t,moss);haft(t,-34,18);knot(t,18,0,5);fist(t,moss,bronze);
  t.line(12,-2,12,2,bronze[4]);t.line(15,-3,16,-4,bronze[5]);
  spray(43,16,[[16,-8],[5,-10],[15,3],[8,14]]);
  flash(43,16,5,p,-18);
  feather(44,31,15,leaf,.75);line(10,12,27,10,p[3]);
});

// 검은 검사 / 철침의 초점 / CARD
hero('ironSet','iron','belfry',[38,17],g=>{
  const { at, line, path, dot, fill, edge, flash, p }=g;
  // A reflection runs through the needle's eye.
  const t=at(40,17,12,1.2);
  t.fill([[-4,-1],[-4,-10],[-2,-14],[1,-14],[4,-10],[4,0],[1,9],[0,27],[-1,22]],ink);
  t.fill([[-3,-1],[-3,-10],[-1,-13],[2,-12],[3,-8],[3,0],[0,19]],steel[3]);
  t.path([[-2,0],[-2,-10],[0,-13],[2,-11]],steel[5]);
  t.line(1,7,0,22,steel[5]);
  t.fill([[-1,-10],[1,-10],[1,-2],[0,0],[-1,-2]],ink);
  edge(at(-6,29,-13),-6,45,5,1);
  line(38,17,63,12,p[5]);flash(38,17,5,p,-13);
  for(const x of [16,20,24])dot(x,18,p[5]);
});

// 리브 / 축 세우기 / CARD
liv('bindShaft','hook','belfry',[30,20],g=>{
  const { at, haft, fist, cuff, knot, arc, bolt, path, flash, p }=g;
  arc([3,28],[14,12],[33,12],4);arc([35,7],[61,9],[63,25],3);
  const t=at(28,31,-83,1.17);
  cuff(t,moss);haft(t,-22,44,true);fist(t,moss,bronze);
  t.line(10,-3,10,3,bronze[5]);t.line(19,-3,19,3,bronze[3]);
  t.line(21,-3,21,3,bronze[5]);knot(t,11,0,3);
  bolt(30,20,1,39);
  path([[7,20],[20,19],[30,20]],p[4]);flash(30,20,6,p,3);
});

// 검은 검사 / 칼등 교차 / CARD
hero('knifeBridge','iron','vault',[30,18],g=>{
  const { at, blade, line, flash, spray, knot, bolt, p }=g;
  const t=at(34,20,42);
  t.fill([[-45,-4],[26,-5],[26,5],[-41,4]],ink);
  t.fill([[-39,-3],[24,-3],[24,4],[-39,2]],hide[3]);
  t.line(-44,-3,18,-3,hide[5]);t.line(-43,2,22,3,hide[1]);
  for(const x of [-19,-17,13,15,21]){
    t.line(x,-4,x,4,bronze[2],2);t.line(x,-4,x,2,bronze[4]);t.dot(x,-3,bronze[5]);
  }
  knot(t,17,0,3);
  blade(17,30,-38,48,.86,steel,0);
  bolt(32,17,-84,23);spray(30,18,[[-10,1],[12,1],[0,13]]);
  flash(30,18,5,p,0);
});

// 리브 / 갈고리 걸쇠 / CARD
liv('bindLatch','hook','vault',[38,21],g=>{
  const { at, haft, crescent, path, line, flash, disc, dot, p }=g;
  const t=at(8,35,-26,1.23);
  haft(t,-14,24);crescent(t,24);
  for(let i=0;i<4;i++){
    const x=39+i*7,y=21-i*6;
    disc(x,y,6,ink);disc(x,y,5,bronze[3]);disc(x,y,3.2,ink);
    path([[x-5,y],[x-3,y-4],[x+1,y-5],[x+4,y-2]],bronze[5]);
    line(x-6,y+4,x-1,y-1,ink,4);line(x-6,y+4,x-1,y-1,bronze[3],2);
    line(x-6,y+4,x-3,y,bronze[5]);dot(x+3,y+3,bronze[4]);
  }
  flash(38,21,5,p,-36);
});

// 검은 검사 / 칼자국 새기기 / CARD
hero('heroNotch','oath','vault',[33,20],g=>{
  const { at, edge, flash, spray, line, bolt, p }=g;
  const t=at(27,20,-14);
  edge(t,-41,47,8,2);
  for(const x of [-12,-4,4]) {
    t.fill([[x-1,-8],[x+5,-7],[x-1,4]],ink);
    t.line(x,-7,x-1,2,red[4]);t.line(x+3,-7,x-1,3,red[5]);
    t.dot(x,1,sun);
  }
  bolt(33,20,-57,28);
  spray(33,20,[[8,-9],[14,3],[3,9],[-7,-7]]);
  flash(33,20,5,p,-12);
});

// 리브 / 가시 심기 / CARD
liv('livBarb','sap','wild',[36,22],g=>{
  const { at, haft, path, flash, feather, eyelet, p }=g;
  const t=at(29,21,75,1.16);
  haft(t,-36,39);thorn(t,3,0,-1);thorn(t,-10,0,1);
  path([[18,7],[28,12],[30,20],[37,23],[37,32],[32,37]],ink,6);
  path([[18,7],[28,12],[30,20],[37,23],[37,32],[32,37]],p[3],3);
  path([[17,6],[27,11],[30,19],[37,22]],p[5]);
  feather(25,13,-155,leaf,.78);feather(36,23,-26,leaf,1.12);
  eyelet(31,28);
  flash(36,22,4,swatches.spark,-24);
});

// 검은 검사 / 파고드는 베기 / CARD
hero('heroLunge','oath','court',[46,20],g=>{
  const { at, line, fill, path, flash, strand, arc, chips, cuff, guard, fist, haft, edge, p }=g;
  strand([[-6,14],[10,7],[23,13],[42,3],[61,0]],red,5);
  // Shield rim and the narrow opening under it.
  fill([[24,-3],[64,0],[64,10],[51,14],[37,12]],ink);
  path([[27,1],[39,10],[51,12],[65,8]],steel[3],2);
  path([[29,2],[40,9],[51,10],[65,6]],steel[4]);
  fill([[42,27],[57,22],[68,24],[66,45],[52,44]],ink);
  path([[44,28],[57,24],[64,25]],steel[3],3);
  line(43,27,56,23,steel[5]);
  const t=at(18,29,-19);
  cuff(t);haft(t,-23,13);edge(t,13,52,4,0);guard(t);fist(t);
  arc([3,33],[23,34],[61,12],3);
  chips(47,17,32,17,p,11);flash(46,20,6,p,-18);
});

// 검은 검사 / 칼 돌려막기 / CARD
hero('heroWhirl','oath','court',[47,17],g=>{
  const { at, edge, guard, fist, cuff, haft, arc, chips, spray, flash, bolt, path, p }=g;
  path([[8,31],[4,21],[9,10],[21,4],[36,4]],p[3],4);
  path([[9,30],[6,21],[11,11],[22,6],[36,5]],p[5]);
  arc([14,38],[2,15],[38,2],3);arc([50,36],[62,20],[44,5],3);
  arc([20,33],[13,14],[34,9],2);
  bolt(55,12,-150,20);
  const t=at(28,25,-24);
  cuff(t);haft(t,-19,11);edge(t,11,42,5,0);guard(t);fist(t);
  chips(47,17,-34,17,swatches.spark,9);
  spray(47,17,[[7,-9],[13,2],[4,10],[-4,-9]]);flash(47,17,6,swatches.spark,18);
});

// 검은 검사 / 칼 돌려 거두기 / CARD
hero('heroSheathe','iron','wind',[24,18],g=>{
  const { at, edge, guard, fist, cuff, haft, arc, line, flash, strand, dot, p }=g;
  strand([[-5,10],[9,14],[20,8],[37,12],[50,5],[66,9]],red,5);
  arc([57,30],[40,3],[12,10],4);
  arc([60,37],[47,14],[25,12],2);
  const t=at(43,29,205,1.02);
  cuff(t);haft(t,-15,10,false);edge(t,10,45,4,0);guard(t);fist(t);
  line(8,13,20,18,p[5]);dot(24,17,hot);
  flash(24,18,4,p,25);
});

// 리브 / 낫 돌려막기 / CARD
liv('livWhirl','sap','court',[45,16],g=>{
  const { at, haft, crescent, fist, cuff, arc, path, chips, spray, flash, feather, bolt, p }=g;
  path([[1,24],[7,12],[22,5],[41,5],[57,13]],p[3],4);
  path([[2,23],[9,12],[23,6],[41,6],[56,13]],p[5]);
  arc([4,30],[31,41],[62,25],4);
  const t=at(30,24,-31,1.02);
  haft(t,-39,27);crescent(t,25);
  cuff(t,moss);fist(t,moss,bronze);
  bolt(56,9,-145,19);bolt(10,37,-28,15);
  chips(45,16,-48,18,swatches.spark,8);
  spray(45,16,[[8,-8],[13,4],[-6,-9]]);flash(45,16,6,swatches.spark,-20);
  feather(12,17,-105,leaf,.6);
});

// 리브 / 낫 돌려 거두기 / CARD
liv('livFurl','hook','wild',[39,13],g=>{
  const { at, haft, crescent, fist, cuff, arc, line, feather, eyelet, flash, p }=g;
  arc([8,34],[4,8],[34,4],4);arc([13,38],[13,14],[36,9],2);
  const t=at(35,30,-82,1.05);
  haft(t,-21,20);crescent(t,18,-1);
  cuff(t,moss);fist(t,moss,bronze);
  feather(17,25,-140,leaf,.95);feather(51,28,-30,leaf,.8);feather(22,34,160,leaf,.6);
  eyelet(39,14);line(41,11,44,7,p[5]);flash(39,13,4,swatches.spark,8);
});

// 리브 / 낮게 쓸기 / CARD
liv('livSweep','sap','stair',[36,28],g=>{
  const { at, haft, crescent, line, flash, chips, arc, path, feather, p }=g;
  boot(g,46,9,15,.83,moss);boot(g,9,13,-17,.75,moss);
  arc([63,18],[44,39],[7,27],5);
  const t=at(3,27,-5,.93);
  haft(t,-17,29);crescent(t,29);
  chips(33,28,-21,24,swatches.spark,8);line(14,31,47,27,p[5]);
  path([[0,34],[21,35],[40,32],[59,26]],p[3]);flash(36,28,5,swatches.spark,-7);
  feather(53,13,-55,leaf,.57);
});

// 검은 검사 / 검 끝 고르기 / CARD
hero('heroFocus','iron','river',[38,21],g=>{
  const { at, edge, path, line, dot, flash, curve, p }=g;
  edge(at(0,9,18),-12,40,4,0);
  palm(g,24,33,-6,1.01);
  path(curve([10,28],[27,23],[40,26]),p[3]);
  path(curve([26,24],[46,31],[58,24]),p[3]);line(38,6,38,15,p[4]);
  line(38,16,38,21,p[5]);dot(38,9,sun);flash(38,21,4,p,15);
});

// 리브 / 감아쥐기 / CARD
liv('livCoil','hook','river',[29,15],g=>{
  const { at, haft, fist, cuff, strand, line, dot, eyelet }=g;
  braid(at(12,-6,74,.96),6);
  const t=at(35,20,-46,1.63);
  cuff(t,moss);haft(t,-26,34);
  strand([[13,37],[30,22],[43,20],[53,6]],moss,4);
  fist(t,moss,bronze);
  strand([[9,14],[15,15],[19,20],[26,20],[30,14],[34,13],[42,5],[51,4]],bronze,3);
  eyelet(31,14);line(27,17,29,15,sun);dot(30,14,hot);
});

// 검은 검사 / 피로 새긴 맹세 / CARD
hero('heroScar','blood','belfry',[29,19],g=>{
  const { at, cuff, fist, haft, bead, strand, path, line, eyelet, dot, p }=g;
  const t=at(27,16,34,1.28);
  cuff(t);haft(t,-41,37,false);fist(t);
  strand([[-8,21],[10,15],[17,9],[30,20],[36,21],[46,13],[65,16]],red,5);
  strand([[30,19],[38,24],[48,22],[59,28],[69,25]],red,3);
  eyelet(29,20);dot(29,19,sun);
  path([[27,20],[30,24],[29,30]],p[4],2);
  bead(29,31,4);bead(36,28,2);line(23,22,26,23,red[5]);
});

// 리브 / 피 묻은 가시 / CARD
liv('livBleed','blood','wild',[35,21],g=>{
  const { at, haft, bead, feather, line, path, dot, p }=g;
  const t=at(33,24,22,1.35);
  haft(t,-38,29);
  for(const x of [-13,0,9])thorn(t,x,0);
  feather(26,20,-161,leaf,.9);feather(37,28,23,leaf,1.1);
  path([[41,13],[38,19],[35,20],[35,26]],p[4],2);
  bead(35,27,5);bead(24,27,3);bead(48,32,2);
  line(35,21,38,18,sun);dot(39,16,p[5]);
});

// 검은 검사 / 검흔 베기 / CARD
hero('heroRelease','oath','wind',[38,18],({ at, edge, line, arc, flash, chips, spray, p })=>{
  for(let i=0;i<3;i++){
    arc([5-i*5,19+i*6],[32,26+i*5],[58+i*3,i*4],3+i);
  }
  const t=at(-5,43,-29);
  edge(t,-12,70,5,0);
  for(const x of [28,34,40]){
    t.fill([[x,-5],[x+3,-5],[x-3,5]],ink);
    t.line(x+2,-4,x-1,3,red[4]);t.dot(x,-1,sun);
  }
  spray(38,18,[[-8,-15],[-14,-8],[8,12],[17,6]],p);
  chips(38,19,15,14,p,7);flash(38,18,7,p,-30);
});

// 리브 / 가시 거두기 / CARD
liv('livReap','sap','wild',[33,24],g=>{
  const { at, haft, crescent, spray, flash, arc, path, feather, chips, p }=g;
  path([[0,19],[21,18],[40,25],[65,24]],p[3],4);
  for(let i=0;i<5;i++)thorn(at(3+i*12,19+i,20,.92),0,0);
  const t=at(53,1,134,1.09);
  haft(t,-24,29);crescent(t,29);
  arc([2,6],[10,31],[52,30],4);spray(33,24,[[2,-12],[14,-8],[11,8],[-9,9]]);
  feather(22,13,194,leaf,.57);
  chips(29,23,-120,14,p,7);flash(33,24,6,swatches.spark,-12);
});

// 검은 검사 / 맹세의 일격 / CARD
hero('heroOath','oath','belfry',[31,21],g=>{
  const { at, haft, fist, edge, guard, cuff, arc, chips, strand, spray, flash, line, p }=g;
  strand([[-6,25],[10,19],[18,5],[28,2],[38,9],[63,1]],red,8);
  const t=at(41,5,123,1.03);
  cuff(t);haft(t,-26,13);guard(t);edge(t,12,64,5,3);fist(t);
  for(let i=0;i<3;i++) {
    t.line(20+i*5,-5,16+i*5,3,p[4],2);
    t.line(19+i*5,-3,17+i*5,1,sun);
  }
  arc([16,39],[52,29],[62,4],6);
  arc([-3,14],[19,9],[35,22],3,swatches.spark);
  chips(30,24,32,22,p,12);spray(31,21,[[-14,-9],[17,-3],[10,10],[-3,15]]);
  flash(31,21,7,swatches.spark,31);line(32,19,27,25,hot);
});

// 리브 / 수확의 낫질 / CARD
liv('livHarvest','sap','court',[39,21],g=>{
  const { at, hook, spray, flash, chips, feather, arc, path, p }=g;
  for(const i of [3,15,26,45,57]) {
    path([[i,35],[i-2,27],[i+3,17],[i,4]],ink,4);
    path([[i,35],[i-2,27],[i+3,17],[i,4]],p[3],2);
    thorn(at(i+2,15,-38,.7),0,0);
  }
  arc([1,16],[16,-6],[57,4],3);
  hook(12,27,-18,24,1.25,-1);
  arc([63,0],[52,36],[8,31],6);
  arc([63,14],[53,35],[22,37],2,swatches.hook);
  feather(18,8,26,leaf,.78);feather(50,13,-51,leaf,.8);
  chips(40,23,66,15,swatches.spark,8);
  spray(39,21,[[-10,4],[-9,-7],[17,-3],[12,8]]);
  flash(39,21,5,swatches.spark,-30);
});

// 검은 검사 / 붉은 쐐기 / CARD
hero('scarfBreak-breach','oath','stair',[49,19],g=>{
  const { at, edge, path, fill, flash, chips, p }=g;
  for(const s of [-1,1]){
    const wedge=ps=>ps.map(([x,y])=>[x,19+y*s]);
    fill(wedge([[-4,18],[20,12],[40,1],[54,2],[29,11],[4,26]]),p[3]);
    path(wedge([[-1,17],[19,11],[40,1],[57,0]]),p[5],2);
    path(wedge([[3,14],[24,9],[48,0]]),sun);
  }
  edge(at(0,19,0),-6,61,5,0);
  for(let i=0;i<2;i++) {
    const t=at(18+i*10,19);
    t.path([[-6,-7],[1,0],[-6,7]],bronze[3],3);t.path([[-5,-7],[2,0],[-5,7]],bronze[5]);
  }
  chips(48,20,-27,14,p,7);flash(49,19,7,swatches.spark,0);
});

// 리브 / 가시밭 쓸기 / CARD
liv('hookReap-crush','sap','wild',[29,26],g=>{
  const { at, haft, crescent, line, path, flash, spray, chips, arc, p }=g;
  const t=at(25,30,0);
  for (let x=-21;x<=34;x+=8) {
    thorn(t,x,-1);
    path([[25+x,28],[26+x,32],[30+x,35]],p[2],3);
    if(x<22)thorn(at(30+x,32,-11,.7),0,-2);
  }
  arc([3,29],[27,19],[61,28],5);
  const head=at(58,0,132,1.27);
  haft(head,-22,27);crescent(head,27);
  line(3,26,62,26,p[5]);line(10,27,54,27,bronze[5]);
  for(const a of [-148,-42])chips(29,26,a,20,p,8);
  spray(29,26,[[-17,-14],[-4,-18],[9,-16],[-10,9],[13,10]],swatches.spark);
  flash(29,26,7,swatches.spark,0);
});

// 검은 검사 / 무혈의 두 걸음 / CARD
hero('scarfBreak-tempo','oath','river',[38,27],g=>{
  const { at, edge, flash, line, path, strand, chips, p }=g;
  boot(g,9,13,23,.69);
  boot(g,42,21,6,1.1);
  strand([[2,1],[22,10],[29,9],[42,2],[61,-5]],red,4);
  for(const [x,y,w] of [[9,21,13],[40,30,20]]) {
    const ring=Array.from({length:39},(_,i)=>[x+w*Math.cos(i*Math.PI/19),y+5*Math.sin(i*Math.PI/19)]);
    path(ring,p[4]);path(ring.slice(2,15),p[5]);
    line(x-11,y+1,x+7,y+1,steel[4]);line(x-5,y+1,x+3,y+1,hot);
  }
  edge(at(14,-4,15),0,61,2,0);
  flash(38,27,5,swatches.spark,-12);chips(42,25,-40,13,p,6);
});

// 리브 / 회전의 날끝 / CARD
liv('hookReap-rip','sap','wind',[44,15],g=>{
  const { hook, arc, feather, flash, path, p }=g;
  arc([32,-1],[8,2],[6,18],4);arc([6,18],[6,39],[41,36],4);
  arc([10,18],[11,40],[53,28],3,swatches.hook);
  hook(26,30,-39,20,1,1);
  arc([40,37],[65,18],[39,6],5);
  feather(4,10,-23,leaf,.6);feather(44,35,-38,leaf,.6);
  path([[46,4],[51,11],[54,20]],p[5]);flash(44,15,6,swatches.spark,39);
});

// 검은 검사 / 칠흑의 관통 / CARD
hero('ironPoint-rip','iron','wind',[42,20],g=>{
  const { line, path, fill, flash, spray, chips, p }=g;
  for(const r of [20,15,10]){
    const circ=Array.from({length:57},(_,i)=>[44+r*.54*Math.cos(i*Math.PI/28)+Math.sin(i*Math.PI/28)*3,20+r*Math.sin(i*Math.PI/28)]);
    fill(circ,p[1]);path(circ,p[3]);path(circ.slice(13,28),p[4]);path(circ.slice(34,44),p[5]);
  }
  fill([[-4,6],[12,10],[25,14],[42,19],[63,20],[23,25],[-4,30]],ink);
  fill([[-3,8],[38,18],[53,20],[14,23],[-5,24]],p[1]);
  path([[-6,6],[22,13],[42,19],[64,20]],p[5]);
  line(-2,18,43,20,p[3]);line(1,28,49,20,steel[4]);
  line(4,27,61,20,steel[5]);line(7,16,40,19,p[4]);
  chips(42,20,0,15,p);spray(42,20,[[12,-9],[10,9],[-2,12],[-5,-15]]);
  flash(42,20,7,p,4);
});

// 리브 / 굳은 축의 매듭 / CARD
liv('hookBind-guard','hook','belfry',[31,17],g=>{
  const { at, haft, eyelet, line, strand, knot, cuff, fist, flash, feather, p }=g;
  const t=at(32,30,-90,1.08);
  cuff(t,moss);haft(t,-20,34);fist(t,moss,bronze);
  for(const s of [-1,1]){
    const bend=ps=>ps.map(([x,y])=>[32+s*x,y]);
    strand(bend([[31,21],[19,16],[9,8],[3,12],[9,20],[16,25],[22,20],[18,14],[7,12],[0,18]]),bronze,5);
    strand(bend([[0,18],[10,22],[16,33]]),moss,3);
  }
  feather(15,22,-119,leaf,.77);feather(51,23,-17,leaf,.66);
  eyelet(26,16);eyelet(38,16);knot(t,12,0,5);
  line(31,14,31,20,bronze[4]);flash(31,17,5,p,-40);
});

// 검은 검사 / 철야 봉쇄 / CARD
hero('ironPoint-crush','iron','belfry',[33,19],g=>{
  const { at, edge, haft, guard, path, line, bolt, flash, spray, p }=g;
  for(let k=0;k<2;k++) {
    const x=k?45:18;
    bolt(x,17,k?-66:-119,33);
    path([[x-3,17],[x-1,22],[x+4,22],[x+6,18]],p[4]);
  }
  const t=at(33,34,-90,1.46);
  haft(t,-23,12);edge(t,11,43,4,0);guard(t);
  t.line(10,-18,10,18,steel[3],3);
  t.line(10,-17,10,17,steel[5]);
  for(const s of [-1,1]) {
    const u=at(33+s*13,19);
    u.path([[-3,-2],[0,-6],[3,-2],[3,2],[0,9],[-3,2],[-3,-2]],bronze[4]);
    u.line(0,-4,0,6,bronze[5]);
  }
  spray(33,19,[[0,-15],[-19,0],[21,0],[0,15]]);
  flash(33,19,6,p,0);
});

// 리브 / 끊긴 걸쇠 / CARD
liv('hookBind-retreat','hook','vault',[33,19],g=>{
  const { at, haft, crescent, line, disc, path, spray, flash, chips, arc, p }=g;
  for(let j=0;j<3;j++){
    const x=47+8*j,y=17+j*3;
    disc(x,y,6,ink);disc(x,y,5,bronze[3]);disc(x,y,3.1,ink);
    path([[x-5,y],[x-4,y-3],[x-1,y-5],[x+3,y-4]],bronze[5]);
    line(x-6,y,x-2,y,bronze[3],2);
  }
  path([[39,12],[43,14],[41,20],[36,23]],ink,4);
  path([[39,12],[43,14],[41,20],[36,23]],bronze[4],2);
  const t=at(0,31,-22,1.12);haft(t,-12,20);crescent(t,20,-1);
  arc([29,1],[46,20],[20,37],3);
  chips(35,19,22,20,p,8);chips(30,19,-117,14,p,6);
  spray(33,19,[[-6,-9],[16,-12],[7,15],[-13,7]]);flash(33,19,6,p,-31);
});

writeFileSync(dir+'/manifest.json',JSON.stringify({size:[64,48],origin:'top-left',cards},null,2)+'\n');

// The gallery is also the per-file provenance register. Keep its labels
// derived from the shipped names and its paths relative for offline use.
const gallery = [
  '# 보상부터 전투까지 이어지는 그림',
  '',
  '공용 22장, 검은 검사와 리브의 전용 카드 각 17장, 네 덱의 완성기 각 2장이다. 공용 카드에서는 얼굴과 고유 장비를 드러내지 않는다. 모든 이름은 실제 카드 정의와 성장 경로에서 읽는다. 이름과 숫자, 범위는 그림에 굽지 않는다.',
  '',
  '아래 각 PNG의 원본은 이 프로젝트의 [구도와 동작](../../../scripts/melee-hand-painted.mjs), [손·무기·옷감](../../../scripts/lib/melee-card-workshop.mjs), [격자](../../../scripts/lib/melee-pixels.mjs)다. 외부 이미지나 코드를 편입하지 않았다. 별도 외부 라이선스나 표기 요건은 없다.',
  '',
  '저장소 루트에서 `node scripts/melee-hand-painted.mjs`를 실행하면 64×48 원본과 [목록](manifest.json), 이 문서가 재현된다. 좌표는 왼쪽 위를 (0, 0)으로 둔다. `focus`는 시선이 머무르는 충격이나 빛의 위치다. 전투의 충돌 판정에는 쓰지 않는다.',
  '',
  '시작 덱의 선행 카드와 연계 카드는 [별도 여덟 장](../first-cards/README.md)을 쓴다. 보상 그림과 완성기 예고는 카드 한 장의 순간을 보여 주고, 전용기 시연은 기존 연속 동작으로 재생한다.',
];
for (const owner of ['hero','liv','shared']) {
  const plates = Object.values(cards).filter(c => c.owner === owner);
  gallery.push('', '## ' + names[owner], '');
  for (let i=0; i<plates.length; i+=4) {
    const group = plates.slice(i, i+4);
    const row = cells => '| ' + cells.join(' | ') + ' |';
    gallery.push(
      row(group.map(c => c.caption)), row(group.map(() => '---')),
      row(group.map(c => '![' + c.file + '](' + c.file + ')')), ''
    );
  }
}
writeFileSync(dir + '/README.md', gallery.join('\n'));
