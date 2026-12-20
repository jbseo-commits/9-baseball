// Liv reads the range with an oarswoman’s leather gloves. The sword hand
// has articulated finger plates over a red tie. Both shots share the same kit.
import { ink, gilt, iron, red, olive, tools } from './melee-listeners.mjs';
import { hash } from './melee-pixels.mjs';

const leather=[ink,'2d1924','45262b','663932','89503d','b4714b','de9c62','ffd998'];
const edge=[ink,'182035','26334c','39556c','597883','94ada6','d4d6b9','ffffdf'];

function pin(p,x,y,k=1) {
  p.disc(x,y,k+1,ink);
  p.disc(x,y,k,gilt[3]);p.line(x-k,y-1,x,y-k,gilt[6]);
  p.dot(x-k+1,y-1,gilt[7]);p.dot(x+1,y+1,gilt[2]);
}

// Affine placement of a deliberately sculpted, foreshortened vambrace.
function sleeve(g,cx,cy,sign,liv) {
  const {fill,plate,line,path}=tools(g);
  const p=liv?olive:iron;
  const point=(u,v)=>[cx+sign*(u+v*.55+Math.max(0,v-36)*.63),cy+v-u*.28];
  const pts=a=>a.map(([x,y])=>point(x,y));
  const out=(shape,c)=>plate(pts(shape),c);
  const stripe=(shape,c,d)=>path(pts(shape),c,d);
  out([[-21,-1],[-17,-12],[13,-10],[24,-4],[32,140],[-31,140]],p[1]);
  fill(pts([[-14,8],[16,-6],[24,137],[-10,137]]),p[2]);
  // The cuff flares near the elbow. Each overlapping scale shadows the next.
  const count=liv?10:7;
  for(let j=count-1;j>=0;j--) {
    const y=j*(liv?17:24)+14;
    const w=23+j;
    out([[-w,y-7],[-12,y-12],[8,y-10],[w,y-6],[w+2,y+11],[9,y+16],[-5,y+19],[-w,y+12]],p[2]);
    fill(pts([[-w+1,y-7],[-12,y-10],[-4,y-8],[-5,y+17],[-w+2,y+11]]),p[3]);
    fill(pts([[-w+3,y-7],[-16,y-10],[-10,y+13],[-18,y+11]]),p[4]);
    stripe([[-w+1,y+10],[-5,y+16],[10,y+13],[w-2,y+10]],p[4]);
    stripe([[-w+2,y+10],[-13,y+13]],p[6]);
    stripe([[-w+3,y+8],[-17,y+10],[-12,y+11]],p[2]);
    stripe([[14,y-8],[13,y+10]],p[1]);
    if(liv){
      out([[-24,y-7],[-14,y-5],[-9,y+7],[-19,y+10],[-26,y+4]],leather[2]);
      stripe([[-25,y-6],[-18,y-3],[-13,y+6]],leather[4]);
      for(const u of [-21,14])pin(tools(g),...point(u,y+2));
    } else {
      stripe([[-17,y-6],[-10,y],[4,y+6],[18,y-5]],iron[1],2);
      stripe([[-16,y-5],[-9,y+2],[4,y+8],[19,y-4]],iron[4]);
      stripe([[-13,y-1],[-7,y+3]],iron[6]);
      for(const u of [-16,17])pin(tools(g),...point(u,y+7));
    }
  }
  const tie=liv?gilt:red;
  out([[-24,-11],[-9,-8],[11,-12],[23,-13],[26,-1],[12,8],[-6,9],[-24,3]],tie[2]);
  for (let i=0;i<3;i++){
    const y=-9+i*4;
    stripe([[-22,y],[-13,y+3],[-2,y+4],[9,y+3],[22,y-2]],tie[3],2);
    stripe([[-21,y],[-14,y+2],[-4,y+3]],tie[4]);
    stripe([[-18,y+1],[-12,y+2]],tie[5]);
  }
  if(liv){
    for(let j=-3;j<=3;j++){
      stripe([[j*6-1,-5],[j*6+3,5]],leather[2],2);
      stripe([[j*6-2,-5],[j*6+2,5]],leather[5]);
    }
  }else{
    out([[12,-5],[24,-3],[38,13],[27,10],[29,31],[17,15]],red[2]);
    stripe([[18,0],[33,11]],red[5]);
    stripe([[18,3],[26,25]],red[4]);
    line(...point(-14,2),...point(-8,4),red[6]);
  }
  out([[-9,-13],[4,-15],[10,-9],[5,1],[-11,-1]],p[1]);
  stripe([[-9,-13],[4,-14],[8,-10]],p[5]);pin(tools(g),...point(-1,-7),2);
}

function arrow(g,x,y,theta,n) {
  const {plate,path,fill,line,dot}=tools(g);
  const c=Math.cos(theta),s=Math.sin(theta);
  const at=(u,v)=>[x+u*c+v*s,y-u*s+v*c];
  const pts=shape=>shape.map(([u,v])=>at(u,v));
  const ridge=(shape,k,d=1)=>path(pts(shape),k,d);
  const face=(shape,k)=>fill(pts(shape),k);
  // The same forked, red feather and three bands at the socket as gate-iron.
  line(...at(-82,0),...at(49,0),ink,7);
  line(...at(-81,0),...at(49,0),leather[2],5);
  line(...at(-80,-1),...at(37,-1),leather[4],2);
  line(...at(-70,-2),...at(32,-2),leather[6]);
  for(let i=-75;i<39;i+=7)line(...at(i,1),...at(i+hash(i,7)%7,1),leather[3]);
  for(const dir of [-1,1]){
    const h=[2,5,10,13,7,8][n]*(dir>0?.68:1);
    plate(pts([[-76,dir*2],[-80,dir*h],[-67,dir*h],[-58,dir*h*.81],[-45,dir*2]]),red[2]);
    for(let j=0;j<9;j++) {
      const u=-76+3*j, v=(h+1)*(1-j*.06);
      if(j===3||j===7)continue;
      ridge([[u,dir*2],[u-4,dir*v]],red[dir>0?2:4],2);
      ridge([[u-3,dir*v],[u-1,dir*v*.77]],red[dir>0?4:5]);
      if(j%3===2)dot(...at(u-3,dir*v),red[6]);
    }
  }
  // A shallow helical wrapping. Its glint rolls onto the tip at the reveal.
  for(const a of [-78,-49,24,28,32]) {
    line(...at(a-1,-3),...at(a+1,3),ink,4);
    line(...at(a-1,-3),...at(a+1,3),gilt[3],2);
    line(...at(a-1,-3),...at(a,-1),gilt[5]);dot(...at(a,-2),gilt[7]);
  }
  plate(pts([[35,-5],[48,-6],[53,-3],[53,5],[35,6],[34,4]]),edge[2]);
  face([[36,-3],[48,-5],[51,0],[36,2]],edge[4]);
  ridge([[36,-4],[43,-5],[46,-5]],edge[6]);ridge([[37,4],[51,3]],edge[3]);
  for (const m of [34,40,47]){
    ridge([[m,-5],[m+1,5]],edge[1],2);
    ridge([[m+1,-4],[m+2,2]],edge[5]);dot(...at(m+1,-4),edge[7]);
  }
  // Perspective changes the section of the entire steel head, not just the
  // colour of a highlight. Both barbs stay on the same socket as it turns.
  const hi=[4,7,12,17,19,17][n],lo=[5,9,16,20,17,16][n];
  const spine=[-3,-5,-6,-3,3,1][n];
  const upper=[[48,0],[53,-5],[47,-hi],[64,-hi*.76],[81,-hi*.39],[105,0]];
  const lower=[[105,0],[82,.42*lo],[65,lo*.79],[47,lo],[55,5],[50,3],[48,0]];
  plate(pts([...upper,...lower]),edge[2]);
  face([[49,0],[55,-4],[49,-hi+1],[66,-hi*.64],[105,0],[68,spine]],edge[4]);
  face([[53,0],[68,spine+2],[99,0],[74,lo*.39],[52,lo-4],[58,5]],edge[3]);
  face([[53,-hi+4],[62,-hi*.6],[80,-hi*.28],[66,spine-2],[58,spine-2]],edge[3]);
  face([[51,-hi+1],[62,-hi*.77],[83,-hi*.31],[98,-1],[66,-hi*.48]],edge[5]);
  ridge([[50,-hi+1],[64,-hi*.72],[85,-hi*.32],[104,0]],edge[6]);
  ridge([[50,lo-2],[71,lo*.56],[100,1]],edge[5]);
  ridge([[51,lo-3],[57,5],[50,3]],edge[1]);
  ridge([[48,0],[66,spine],[101,0]],edge[2],2);
  ridge([[49,-1],[65,spine-1],[92,-1]],edge[5]);
  ridge([[51,-1],[65,spine-1]],edge[6]);
  ridge([[54,-hi+3],[59,-hi*.68]],edge[7]);
  // Worn chips, the engraved face caught obliquely. The readable inscription
  // is set as live UI below the objects, never baked onto their silhouettes.
  if(n>=2){
    for(const [u,v,k] of [[64,6,3],[67,5,1],[69,5,2],[74,4,2]]){
      ridge([[u,lo*v/12],[u+k,lo*(v-1)/12]],edge[1]);
      dot(...at(u,lo*v/12+1),edge[5]);
    }
    ridge([[73,-hi*.59],[72,-hi*.4],[74,-hi*.32]],edge[2]);
    ridge([[74,-hi*.59],[73,-hi*.4]],edge[7]);
    const a=[43,51,66,78,96,61][n];
    ridge([[a-5,-hi*(105-a+4)/54],[a,-hi*(105-a)/54]],edge[7],2);
    dot(...at(a+1,-hi*(105-a-1)/54),edge[7]);
  }
  dot(...at(102,0),edge[7]);
  dot(...at(104,0),edge[6]);
}

// Folding fingertips above the arrow, then the thumb closes over the shaft.
export function turnArrow(g,n,liv) {
  const dx=liv?[0,-3,-2,0,2,1][n]:[2,1,-1,0,1,0][n];
  const dy=liv?[26,11,5,-2,-1,0][n]:[25,13,4,0,-1,0][n];
  const x=89+dx,y=78+dy;
  const a=(liv?[.54,.49,.39,.29,.21,.265]:[.16,.25,.42,.49,.39,.32])[n];
  const p=tools(g,x,y);
  const {plate,path,line,fill,dot}=p;
  const glove=liv?leather:iron;
  sleeve(g,x-37,y+37,-1,liv);
  plate([[-57,26],[-41,6],[-34,-4],[-2,-15],[18,-4],[11,17],[-6,32],[-26,45],[-41,44]],glove[1]);
  fill([[-51,29],[-30,9],[3,-2],[9,12],[-22,40],[-35,41]],leather[2]);
  for(let i=0;i<4;i++) {
    const u=-39+i*12;
    const k=[15,19,23,23][i]+[0,1,3,1,-1,0][n];
    const v=Math.round(-Math.tan(a)*u-k);
    const q=tools(g,x+u,y+v);
    // A tapered distal joint, stitching and a narrow raised plate.
    q.plate([[-7,21],[-7,10],[-5,4],[-2,0],[3,0],[7,4],[7,10],[5,26],[1,33],[-9,32]],glove[2]);
    q.fill([[-5,13],[-3,5],[0,2],[4,3],[3,12],[0,23],[-4,25]],glove[3]);
    q.path([[-5,11],[-5,6],[-2,2],[3,2],[5,4]],glove[4],2);
    q.line(-3,3,1,2,glove[6]);q.dot(-3,3,glove[7]);
    q.line(5,9,2,18,glove[1]);
    q.path([[-5,14],[0,12],[4,12]],glove[1],2);
    q.path([[-5,15],[-1,14],[3,14]],glove[4]);
    q.line(-4,16,-5,22,glove[4]);
    if(liv){
      q.line(-3,7,-3,10,leather[5]);
      q.line(1,5,2,7,leather[2]);
      q.path([[-3,15],[-2,16],[0,15]],gilt[5]);
    } else {
      q.path([[4,6],[3,7],[3,9]],iron[4]);q.line(1,4,2,6,iron[2]);
      q.line(-1,3,-3,10,iron[5]);q.line(-3,5,-4,7,iron[7]);
      q.line(-4,11,0,10,iron[3]);
      q.dot(4,11,gilt[5]);
    }
  }
  arrow(g,x,y,a,n);
  const m=[-11,-9,-7,-4,0,-2][n],v=-Math.sin(a)*(16+m);
  // Thenar pad, wrist flexor, tip on the near face. The overlap is real.
  plate([[-47,23],[-33,9],[-16,5],[-3,3],[7+m,v-4],[14+m,v-10],[21+m,v-10],[26+m,v-5],
    [26+m,v],[19+m,v+7],[10+m,12],[-8,28],[-17,33],[-21,42],[-35,42]],leather[1]);
  fill([[-44,25],[-32,13],[-14,9],[-4,7],[10+m,v-5],[18+m,v+4],[5+m,12],[-17,26],[-27,40],[-35,37]],leather[2]);
  path([[-41,27],[-32,21],[-30,16],[-24,14]],leather[4]);
  path([[-19,30],[-8,16],[8,8]],leather[3],2);
  plate([[-39,19],[-31,11],[-9,3],[0,5],[5,11],[-4,19],[-20,26],[-30,30]],glove[2]);
  fill([[-37,19],[-29,12],[-9,5],[-1,7],[-18,17],[-26,25]],glove[3]);
  path([[-36,18],[-28,12],[-8,5],[-3,6]],glove[5]);line(-32,15,-26,12,glove[6]);
  path([[-12,7],[-17,14],[-15,17],[-19,23]],glove[1]);
  line(-10,9,-13,13,glove[4]);pin(p,-28,19,2);
  const t=tools(g,x+m,y+v);
  t.plate([[4,5],[7,-3],[14,-9],[20,-9],[24,-6],[25,-1],[19,5],[11,10]],glove[2]);
  t.fill([[6,4],[11,-4],[16,-7],[20,-6],[19,-1],[14,3]],glove[4]);
  t.path([[9,-3],[14,-8],[20,-8],[24,-5]],glove[6]);t.line(13,-6,16,-8,glove[7]);
  t.line(9,-1,13,4,glove[3]);t.line(17,5,22,0,glove[1]);t.dot(16,4,glove[5]);
  t.line(4,4,9,9,ink,2);t.line(3,6,7,10,glove[5]);
  if(liv) {
    for (let i=0;i<4;i++)line(-24+i*4,20-i*2,-21+i*4,22-i*2,olive[5]);
    line(-22,32,-18,28,leather[5]);
  } else {
    line(-28,13,-16,9,iron[6]);line(-26,13,-21,11,iron[7]);
    path([[-28,25],[-25,26],[-16,21]],iron[4]);dot(-24,25,iron[6]);
  }
}

function touchFinger(g,x,y,slope,length,width,liv,lit) {
  const p=liv?leather:iron;
  const at=(u,v)=>[x+u+slope*v,y+v];
  const pts=shape=>shape.map(([u,v])=>at(u,v));
  const {path,plate,fill,line,dot}=tools(g);
  const w=width;
  const mid=Math.round(length*.36);
  const joint=Math.round(length*.69);
  plate(pts([[-w+1,length+2],[-w,mid],[-w+1,3],[-2,0],[1,0],[w-1,3],[w,mid],[w-1,length+4]]),p[1]);
  fill(pts([[-w+1,mid],[-w+2,3],[-1,1],[2,3],[2,mid-2],[0,length],[-w+1,length]]),p[lit?3:2]);
  path(pts([[-w+1,mid-2],[-w+2,4],[-1,1],[2,2]]),p[5]);
  path(pts([[-w+1,6],[-2,2],[0,1]]),p[6]);
  line(...at(0,3),...at(1,mid-3),p[3]);
  line(...at(-w+2,mid-3),...at(w-2,mid-4),p[2]);
  if(!liv) {
    line(...at(-w+3,4),...at(0,4),p[5]);
    dot(...at(2,6),p[5]);
  }
  for (const [y0,y1] of [[mid,joint],[joint,length]]) {
    const start=y0+1, stop=y1-1;
    plate(pts([[-w+1,stop],[-w,start+3],[-w+2,start],[1,start-1],[w-1,start+1],[w,stop-2],
      [w-1,stop],[1,stop-1]]),p[2]);
    fill(pts([[-w+1,start+3],[-w+2,start+1],[1,start],[2,stop-3],[-w+2,stop-2]]),p[lit?4:3]);
    line(...at(-w+1,start+3),...at(-w+2,stop-2),p[5]);
    line(...at(-w+1,start+2),...at(0,start),p[6]);
    if(lit)dot(...at(-w+2,start+1),p[7]);
    if(!liv) {
      line(...at(1,start+3),...at(1,stop-2),p[3]);
      dot(...at(w-2,start+2),gilt[4]);
    } else {
      line(...at(1,stop-4),...at(w-3,stop-5),p[2]);
      line(...at(-w+1,start+5),...at(1,start+3),p[3]);
    }
  }
}

export function touchWall(g,n,liv) {
  const x=liv?[159,149,139,132,127,126][n]:[154,142,134,129,126,127][n];
  const y=liv?[142,122,112,104,99,100][n]:[145,119,108,101,98,99][n];
  const p=tools(g,x,y);
  const {plate,path,fill,line,dot}=p;
  const m=liv?leather:iron;
  const spread=liv?[2,4,7,10,11,10][n]:[0,3,5,8,10,9][n];
  sleeve(g,x+3,y+49,1,liv);
  const fingers=[[-16,-.06,35,6],[-5,.06,39,6],[7,.05,36,6],[17,.14,31,5]];
  const bend=[9,6,3,1,0,1][n];
  for(let j=3;j>=0;j--){
    const [u,angle,h,w]=fingers[j];
    const dy=liv?[2,1,3,4][j]:[2,0,2,6][j];
    const a=u+Math.round(spread*(j-1)*.64);
    const b=h-bend-dy;
    const slope=angle+(u-a)/b;
    touchFinger(g,x+a,y-b,slope,b+9,w,liv,j<2);
  }
  const reach=spread*.63;
  // Thumb on the left edge of a right hand seen from behind.
  plate([[-15,36],[-26,25],[-38-reach,12],[-39-reach,7],[-36-reach,4],[-31-reach,6],[-17,14]],leather[2]);
  plate([[-38-reach,11],[-38-reach,7],[-34-reach,4],[-28-reach,8],[-25-reach,11],
    [-27-reach,18],[-30-reach,18]],m[3]);
  path([[-38-reach,9],[-35-reach,5],[-28-reach,9]],m[5]);
  line(-37-reach,6,-34-reach,5,m[7]);line(-33-reach,12,-31-reach,15,m[4]);
  plate([[-31-reach,19],[-27-reach,13],[-22-reach,12],[-12,16],[-14,33],[-19,34]],m[2]);
  fill([[-28-reach,17],[-24-reach,14],[-11,18],[-20,22]],m[4]);
  path([[-30-reach,18],[-26-reach,14],[-21-reach,14]],m[5]);
  // Stretched hide between the thumb root and the heel of the palm.
  plate([[-19,1],[-11,0],[11,-1],[22,5],[24,19],[20,31],[18,45],[12,49],[-12,47],[-23,28],[-21,17]],leather[1]);
  fill([[-20,10],[-13,4],[15,9],[12,42],[-12,41],[-21,24]],leather[2]);
  for (const j of [-2,-1,0,1,2]){
    const v=j*6;
    path([[v,17],[v+1,22],[v-1,34],[v+2,40]],leather[3]);
  }
  if (liv) {
    plate([[-19,4],[5,2],[20,8],[17,27],[6,40],[-12,37],[-18,27]],leather[3]);
    path([[-18,9],[-16,22],[-7,35],[7,36]],leather[4],2);
    for(let j=0;j<4;j++){
      const v=5+j*7;
      path([[-16,v],[-2,v+6],[14,v]],leather[2]);
    }
    plate([[-19,14],[-12,10],[18,31],[13,37]],olive[3]);
    plate([[-18,31],[16,9],[21,15],[-10,38]],olive[2]);
    line(-16,31,15,11,olive[5]);line(-15,31,2,20,olive[6]);line(-10,36,18,16,olive[4]);
    for(let j=0;j<7;j++)line(-12+4*j,32-3*j,-11+4*j,33-3*j,gilt[5]);
    pin(p,0,24,3);pin(p,15,14);pin(p,-12,33);
  } else {
    plate([[-19,4],[7,0],[21,6],[18,29],[9,39],[-7,41],[-21,23]],iron[2]);
    fill([[-19,10],[-2,6],[3,37],[-7,38],[-19,24]],iron[4]);
    fill([[-19,10],[-3,6],[-12,29],[-17,22]],iron[5]);
    fill([[0,9],[18,7],[12,19],[8,33],[4,36]],iron[3]);
    path([[-5,4],[-3,22],[3,38]],iron[6],2);
    path([[-19,16],[-15,23],[-6,32],[0,32],[13,22],[20,12]],ink,2);
    path([[-19,18],[-14,25],[-7,33],[0,34],[11,25],[16,20]],iron[5]);
    line(-15,23,-10,28,iron[7]);line(-17,15,-11,12,iron[6]);dot(-17,16,iron[7]);
    pin(p,-11,19,2);pin(p,10,16,2);pin(p,-1,29,1);
  }
  for (const [j,[u]] of fingers.entries()){
    const v=j===3?5:j===0?2:0;
    plate([[u-6,v],[u-3,v-4],[u+3,v-4],[u+6,v],[u+4,v+8],[u-2,v+10],[u-6,v+7]],m[2]);
    fill([[u-5,v+1],[u-3,v-3],[u+1,v-3],[u+3,v+3],[u-4,v+5]],m[4]);
    path([[u-5,v+3],[u-4,v],[u-3,v-2],[u+1,v-2]],m[5],2);
    line(u-3,v-2,u,v-2,m[6]);dot(u-3,v-2,m[7]);
    if(liv)pin(p,u,v+3);else line(u-3,v+7,u+2,v+6,m[4]);
  }
  plate([[-14,42],[-4,46],[18,41],[24,50],[4,55],[-11,52]],m[2]);
  line(-13,43,-5,46,m[5]);line(-2,47,18,42,m[4]);pin(p,5,49,2);
}
