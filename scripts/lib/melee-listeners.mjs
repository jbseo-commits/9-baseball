// Close profiles for the two optional memories. At rest the eye is (109,55).
// Reference within this game: portraits/{hero,liv}-face.webp.
// Drawn directly on the final grid. Never sampled from the portraits.
export const ink='1a1218';
export const gilt=[ink,'3b212a','70372b','9e542d','d38541','f5ae57','ffdc87','fff3c5'];
export const red=[ink,'39152b','61182a','902033','b9323a','e34b37','ff8c54','ffce85'];
export const iron=[ink,'1e1d2c','363148','56435b','78637a','a29499','d6bfa5','fff0ba'];
export const olive=[ink,'1d1d22','2c302b','484632','717044','918850','c3b66d','ffdb91'];
const black=[ink,'14101c','24192d','3b263e','573249','7e4b55','bd7468','fbbc83'];
const ash=[ink,'2b192a','61363b','91604d','bd8558','eab670','ffdc96','fff1c5'];
const skin=[ink,'562331','8c3a3b','b95342','da7954','f39c6a','ffc388','ffdeaa'];
const lake=[ink,'152531','284338','40675b','6a9266','b1c27b','dae19f','ffedb0'];

export function tools(g,dx=0,dy=0) {
  const at=([x,y])=>[x+dx,y+dy];
  return {
    fill:(v,c)=>g.fill(v.map(at),c),
    path:(v,c,d)=>g.path(v.map(at),c,d),
    plate:(v,c,b=ink)=>{g.fill(v.map(at),c);g.path([...v,v[0]].map(at),b);},
    line:(x,y,u,v,c,d)=>g.line(x+dx,y+dy,u+dx,v+dy,c,d),
    rect:(x,y,w,h,c)=>g.rect(x+dx,y+dy,w,h,c),
    dot:(x,y,c)=>g.dot(x+dx,y+dy,c),
    disc:(x,y,r,c)=>g.disc(x+dx,y+dy,r,c),
    curve:g.curve,
  };
}

function bead(p,x,y,r,pal=gilt) {
  const {disc,dot,line}=p;
  disc(x,y,r,ink);
  disc(x,y,r-1,pal[2]);
  disc(x,y-1,r-2,pal[4]);
  if(r>=4)disc(x-1,y-1,r-3,pal[5]);
  line(x-1,y-r+2,x+1,y-r+2,pal[6]);
  dot(x-1,y-r+2,pal[7]);
  dot(x+1,y+1,pal[3]);
}

// One curved lock with a clipped key highlight and an independent tip.
// Separate curves on the two sides keep the clumps tapered.
function lock(p,a,spine,edge,tip,pal,lit=4) {
  const {plate,fill,path,curve,dot}=p;
  const middle=[(spine[0]+edge[0])/2,(spine[1]+edge[1])/2];
  const ridge=curve(a,spine,tip), bottom=curve(a,edge,tip), center=curve(a,middle,tip);
  plate(ridge.concat(bottom.slice().reverse()),pal[Math.max(1,lit-2)],pal[1]);
  fill(ridge.slice(4,21).concat(center.slice(4,21).reverse()),pal[lit-1]);
  path(ridge.slice(1,19),pal[lit]);
  path(ridge.slice(7,14),pal[lit+1]);
  path(center.slice(9,16),pal[lit-1]);
  if(lit>=4) {
    path(ridge.slice(10,12),pal[lit+2]);
    dot(center[12][0],center[12][1],pal[lit]);
  }
}

function tail(p,n) {
  const {plate,fill,path,curve}=p;
  const d=[0,-2,-4,-3,-1,0][n];
  plate([[0,25],[19,23],[30,13],[51,12],[73,27],[78,72],[59,108],[0,164]],black[1]);
  fill([[29,45],[55,39],[62,57],[49,78],[35,68]],black[2]);
  for(let i=4;i>=0;i--) {
    const x=37+i*4, y=17+i*11;
    lock(p,[x+14,y+2],[x-10,y-22],[x-11,y+19],[-6,y+14+d],black,3+i%2);
    lock(p,[x+7,y+6],[x-26,y-2],[x-13,y+24],[0,y+24+d],black,3);
    path(curve([x-6,y+6],[x-23,y+7],[-5,y+20+d]).slice(0,18),black[4]);
  }
  lock(p,[46,25],[3,-6],[23,32],[9,7+d],black,4);
  lock(p,[59,22],[30,-13],[49,21],[16,18+d],black,4);
  lock(p,[51,18],[20,44],[16,22],[-2,20+d],black,3);
  path(curve([45,17],[6,32],[1,9+d]).slice(4,18),black[5]);
}

function plait(p,n) {
  const {plate,fill,line,path,curve}=p;
  const d=[0,1,3,2,1,0][n];
  plate([[31,31],[69,25],[65,79],[44,109],[28,142],[6,206],[-1,218],[-1,54]],ash[1]);
  for(let i=8;i>=0;i--){
    const x=50-6*i+Math.floor(i*d/10), y=34+i*17;
    const a=x+5*(i%2);
    const upper=curve([a-14,y-9],[a+30,y-7],[a+1,y+17]);
    const inner=curve([a-14,y-9],[a-9,y+18],[a+1,y+17]);
    plate(upper.concat(inner.reverse()),ash[2]);
    fill(upper.slice(2,20).concat(curve([a+8,y+9],[a-1,y-4],[a-12,y-4])),ash[4]);
    path(curve([a-10,y-7],[a+11,y-7],[a+7,y+10]),ash[5],3);
    path(curve([a-9,y-8],[a+6,y-7],[a+9,y+1]).slice(3,21),ash[6],2);
    line(a+1,y-6,a+5,y-4,ash[7]);
    path(curve([a-5,y-2],[a+2,y+1],[a+3,y+10]),ash[3]);
    lock(p,[x+3,y-1],[x-25,y-6],[x+8,y+14],[x-12,y+21],ash,i>4?4:5);
    lock(p,[x-11,y-8],[x-34,y-4],[x-10,y+1],[x-20,y+16],ash,4);
  }
}

// A scarf in two planes, anchored at the back knot.
function scarf(p,n) {
  const {plate,path,fill,line,curve}=p;
  const k=[0,-1,-2,-4,-2,0][n];
  plate([[-3,69+k],[9,65+k],[23,70+k],[48,91],[52,103],[36,117],[4,129+k],[-3,134]],red[1]);
  fill([[-1,70+k],[9,67+k],[21,72+k],[45,93],[30,89],[9,76+k],[-2,78+k]],red[4]);
  fill([[0,89+k],[14,88+k],[25,92],[35,98],[23,99],[9,94+k],[0,97+k]],red[3]);
  path([[-1,70+k],[8,67+k],[15,69+k],[22,73+k],[29,81]],red[6],2);
  path([[-1,99+k],[8,97+k],[29,101],[10,109],[2,114+k]],red[4]);
  plate([[19,91],[34,83],[51,84],[83,89],[108,99],[117,97],[123,102],[122,110],[133,115],[136,123],[122,140],[110,142],[85,132],[58,125],[20,116],[0,122]],red[2]);
  fill([[33,87],[51,85],[79,90],[102,99],[118,99],[113,105],[96,109],[82,104],[58,95],[45,96]],red[4]);
  fill([[19,99],[34,94],[49,96],[34,100],[0,117],[3,108]],red[3]);
  fill([[28,102],[46,98],[61,99],[87,112],[102,116],[85,115],[67,109],[40,109],[30,116],[12,115]],red[3]);
  fill([[54,106],[73,108],[112,121],[122,115],[129,117],[111,129],[99,130],[79,118]],red[4]);
  fill([[95,135],[114,131],[130,120],[131,126],[121,137],[108,139]],red[3]);
  path(curve([48,86],[76,87],[106,101]),red[5],2);
  path([[93,100],[108,102],[117,98],[121,101],[119,105],[103,113],[95,114]],red[5],2);
  path([[112,100],[117,98],[120,100],[120,104]],red[7]);
  path([[69,108],[96,119],[107,119],[119,115],[123,111],[130,115]],red[5]);
  path([[127,115],[132,116],[135,121],[131,127]],red[6]);
  path(curve([72,120],[103,137],[117,130]),red[1],3);
  path(curve([9,101],[27,88],[48,94]),red[4],3);
  path(curve([24,94],[34,89],[48,94]),red[6]);
  line(67,91,71,92,red[6]);
}

function armour(p) {
  const {plate,fill,path,curve,rect,line,dot}=p;
  plate([[-5,118],[46,108],[95,122],[125,124],[142,136],[149,162],[139,223],[-1,223]],iron[1]);
  fill([[60,134],[86,127],[128,130],[139,139],[147,157],[136,189],[94,193]],iron[2]);
  path(curve([83,128],[135,119],[144,155]),gilt[4],4);
  path(curve([88,129],[135,121],[143,154]),gilt[6],2);
  path(curve([99,123],[126,126],[135,138]),gilt[7]);
  path(curve([101,139],[126,135],[138,147]),iron[3],4);
  path(curve([94,171],[131,144],[138,154]),iron[3],2);
  path([[102,175],[128,167],[136,161]],iron[4]);
  path([[105,131],[99,145],[96,171],[101,203]],ink,5);
  path(curve([112,125],[134,131],[144,158]),iron[4],3);
  path(curve([146,155],[146,184],[116,198]),iron[4],2);
  path(curve([145,147],[160,161],[138,183]),iron[3],2);
  for(let j=3;j>=0;j--) {
    const x=58-j*5,y=109+j*20;
    const edge=curve([x-43,y+29],[x-33,y-15],[x+14,y+3]);
    const low=curve([x+38,y+31],[x+12,y+9],[x-45,y+43]);
    plate(edge.concat([[x+31,y+16],[x+39,y+30]],low),iron[2]);
    fill(edge.slice(4,19).concat([[x+19,y+9],[x+28,y+18],[x+12,y+17],[x-8,y+20],[x-24,y+27]]),iron[3]);
    path(edge.slice(1,22),gilt[3],5);
    path(edge.slice(4,21),gilt[6],2);
    path(edge.slice(12,18),gilt[7]);
    path(curve([x-29,y+19],[x-14,y+1],[x+1,y+7]),iron[5],2);
    path(curve([x-27,y+19],[x-4,y+5],[x+7,y+9]),iron[4]);
    path(low,gilt[3],5);
    path(low.slice(3,21),gilt[6],2);
    path(low.slice(10,15),gilt[7]);
    path([[x+14,y+4],[x+30,y+17],[x+37,y+30]],gilt[4],3);
    path([[x+15,y+5],[x+31,y+19],[x+36,y+30]],gilt[6]);
    path([[x+2,y+22],[x+5,y+16],[x+10,y+15],[x+12,y+9],[x+14,y+15],[x+20,y+14],[x+22,y+20],[x+27,y+22]],gilt[4],2);
    line(x+7,y+15,x+10,y+14,gilt[6]);
    line(x+12,y+10,x+14,y+15,gilt[7]);
    path([[x-29,y+27],[x-24,y+24],[x-25,y+27],[x-21,y+31]],gilt[5]);
    bead(p,x+29,y+24,3);
    dot(x-15,y+14,iron[6]);
    if(j===0) {
      line(x-5,y+5,x-5,y+15,iron[7]);
      rect(x-10,y+10,11,1,iron[7]);
      rect(x-6,y+9,3,3,gilt[7]);
    }
  }
}

function coat(p) {
  const {plate,path,fill,curve,dot,line}=p;
  // High dark collar cut around the near shoulder. The screen crop meets
  // the coat at the clavicle, never at the neck.
  plate([[3,111],[20,94],[37,84],[60,79],[89,84],[105,98],[120,106],[133,134],[145,179],[142,223],[0,223]],olive[1]);
  fill([[26,107],[50,90],[85,94],[107,116],[127,154],[101,172],[74,161],[45,135]],olive[2]);
  fill([[17,104],[41,92],[66,99],[81,114],[79,138],[73,147],[33,147],[18,140]],skin[3]);
  fill([[26,110],[44,96],[63,101],[76,111],[78,125],[70,130],[63,140],[32,136]],skin[4]);
  fill([[46,102],[59,101],[72,109],[77,119],[76,126],[68,117],[51,115],[42,111]],skin[5]);
  path(curve([45,102],[63,93],[77,114]),skin[6],2);
  line(60,103,66,105,skin[7]);
  dot(69,107,skin[6]);
  path(curve([87,108],[86,147],[69,171]),olive[3],7);
  path(curve([93,110],[90,143],[77,163]),olive[5],2);
  path([[83,107],[80,134],[66,160]],ink,3);
  path(curve([92,99],[108,112],[123,155]),olive[3],4);
  path(curve([121,116],[134,149],[130,175]),olive[4],3);
  for(let i=0;i<3;i++) {
    const y=85+i*6;
    path(curve([43,y],[66,y-12],[106,y+12]),ink,6);
    path(curve([43,y],[66,y-12],[106,y+12]),gilt[3],4);
    path(curve([43,y-1],[66,y-13],[106,y+11]),gilt[5]);
    path(curve([70,y-6],[90,y-2],[104,y+9],.36,.73),gilt[6]);
  }
  for(const [x,y,k] of [[65,83,1],[76,92,-1],[87,95,1],[97,102,-1],[111,116,1]]) {
    const thorn=[[x-7,y-4],[x+1,y],[x+2,y-9],[x+5,y+3],[x+13,y+9],[x+4,y+6],[x+1,y+13],[x-1,y+3]];
    plate(thorn,gilt[4]);
    path([[x+2,y-6],[x+3,y+1],[x+10,y+7]],gilt[6]);
    line(x-3,y-1,x+5,y+6,gilt[5]);
    dot(x+k,y+1,gilt[7]);
  }
  path([[15,169],[45,147],[74,146],[112,175],[141,177]],ink,5);
  path([[7,193],[34,170],[71,160],[93,169]],olive[3],7);
  path([[28,203],[45,182],[86,184],[110,202]],olive[4],2);
  for(let i=0;i<2;i++) {
    const x=58-i*4,y=141+i*17;
    plate([[x-35,y],[x-14,y-13],[x+11,y-12],[x+26,y-6],[x+35,y+10],[x+32,y+18],[x-31,y+27]],olive[2]);
    path(curve([x-32,y],[x,y-25],[x+28,y-3]),olive[4],4);
    path(curve([x-29,y],[x,y-25],[x+21,y-8]),gilt[5],2);
    path(curve([x-25,y+15],[x-5,y-1],[x+32,y+9]),olive[5]);
    for(let k=0;k<4;k++) bead(p,x-15+k*13,y+2+(k===0?4:k===3?1:0),3);
  }
}

function face(p,liv,n) {
  const {plate,path,fill,line,rect,disc,dot,curve}=p;
  const hair=liv?ash:black, iris=liv?lake:red;
  const blink=(liv?[0,0,1,3,3,2]:[0,0,1,2,1,0])[n];
  // Lower the jaw ever so slightly as the eyes close.
  const down=(n===3?1:0)-(liv?2:0);
  const nose=liv?124:126;
  plate([[69,36],[99,20],[110,24],[119,43],[118,54],[119,59],[nose,66],[nose-1,68],
    [121,69],[121,72],[123,74],[121,76],[122,78],[120,80],[liv?116:118,86+down],[liv?111:115,89+down],
    [110,89+down],[99,86],[92,96],[88,105],[69,91],[59,86],[68,68],[58,58]],skin[2]);
  fill([[75,59],[81,73],[99,84],[92,97],[87,101],[70,87]],skin[3]);
  fill([[82,76],[98,85],[93,90],[85,84]],skin[1]);
  fill([[69,78],[75,70],[85,84],[88,97],[79,93],[70,86]],skin[4]);
  path([[92,97],[94,91],[99,86]],skin[5]);
  fill([[77,39],[102,23],[111,28],[117,44],[117,54],[119,60],[nose-1,66],[120,68],
    [118,73],[119,79],[116,86+down],[113,88+down],[94,82],[78,70],[73,57]],skin[4]);
  fill([[85,40],[104,27],[113,36],[116,44],[116,52],[112,58],[121,68],[116,72],[117,82],
    [114,87],[103,84],[87,75],[83,64]],skin[5]);
  fill([[109,29],[113,36],[118,44],[117,52],[115,54],[114,46],[107,36]],skin[6]);
  fill([[94,56],[103,57],[113,60],[116,65],[108,68],[97,65]],skin[6]);
  path([[96,60],[101,60],[108,62]],skin[7]);
  fill([[92,72],[105,77],[115,77],[116,85],[111,86],[102,81]],skin[6]);
  path([[115,55],[118,59],[nose-2,66],[121,67]],skin[7],2);
  path([[119,59],[nose-1,65],[nose-1,67],[122,69]],skin[3]);
  path([[123,68],[121,68],[119,67]],skin[2]);
  line(121,69,119,70,skin[6]);
  line(120,62,nose-3,64,skin[6]);
  line(121,64,nose-3,65,skin[7]);
  // Nose, mouth and reflected light under the lower lid.
  const m=liv?1:0;
  fill([[108,74-m],[116,72],[118,73],[121,72],[122,74],[119,76],[114,75]],skin[2]);
  path([[108,74-m],[115,74],[120,75],[121,74]],ink);
  line(116,76,120,77,skin[3]);
  path([[113,76],[116,78],[119,78]],skin[4]);
  line(116,77,119,77,skin[6]);
  line(116,79,119,79,skin[3]);
  path([[120,80],[117,86+down],[115,88+down]],skin[7]);
  path([[86,77],[103,85+down],[113,88+down]],skin[3]);
  line(111,88+down,115,88+down,skin[5]);
  // Compact eye. Preserve the downward lash line, even half closed.
  const lift=liv?2:0;
  fill([[87,39],[98,39],[113,47],[117,54],[112,57],[97,53],[91,47]],skin[3]);
  fill([[89,43],[101,46],[115,52],[114,56],[94,52]],liv?skin[4]:skin[2]);
  path(liv?[[88,42],[94,39],[99,38],[108,40],[114,44]]:[[88,39-lift],[95,39-lift],[101,41-lift],[112,47],[114,49]],hair[1],2);
  path(liv?[[91,40],[99,37],[110,40]]:[[91,37-lift],[100,39-lift],[109,44]],hair[3]);
  path([[104,45],[113,49]],skin[4]);
  path([[92,55],[104,58],[111,58]],skin[4]);
  if(liv && blink<3) {
    const k=n>2?2:0;
    fill([[95,48+blink],[101,47+blink],[108,49+blink],[114,54],[112,56],[102,55],[96,52]],skin[7]);
    fill([[101,48+blink],[109,49+blink],[110,54],[108,55],[103,54]],iris[2]);
    rect(103,50+blink,5,5-blink,iris[4]);
    rect(105-k,50+blink,3,4-blink,ink);
    dot(104-k,54,iris[6]);
    path([[95,52],[102,55],[112,56]],skin[2]);
    path([[89,44+blink],[95,47+blink],[101,47+blink],[109,50+blink],[114,54]],ink,2);
    line(94,45+blink,101,47+blink,ink);
    line(91,48+blink,95,48+blink,ink);
    dot(104-k,50+blink,gilt[7]);
    path([[98,58],[106,59],[111,58]],skin[5]);
  } else if(blink<3) {
    fill([[95,49+blink],[104,50+blink],[113,55],[112,57],[104,56],[100,54]],skin[7]);
    fill([[104,50+blink],[110,52+blink],[111,56],[107,56],[104,55]],iris[2]);
    rect(106,52+blink,4,Math.max(1,4-blink),iris[4]);
    line(108,52+blink,108,55,ink,2);
    dot(106,55,iris[6]);
    path([[96,52],[104,56],[112,57]],skin[1]);
    path([[92,47+blink],[101,48+blink],[112,53+blink],[115,56]],ink,2);
    dot(106,52+blink,gilt[7]);
    path([[89,45+blink],[96,50+blink],[102,50+blink]],ink,2);
    line(89,49+blink,96,50+blink,ink);
    line(93,45+blink,98,49+blink,ink);
  } else {
    fill([[94,49],[107,50],[112,56],[104,56],[94,53]],skin[4]);
    path([[90,51],[97,54],[104,56],[113,56]],ink,2);
    path([[91,55],[98,55],[102,56]],ink);
    line(93,57,99,55,ink);
    line(99,51,107,53,skin[5]);
  }
  // Ear and wire. The swordswoman wears beads, the boatwoman a single hoop.
  plate([[76,53],[69,49],[63,50],[60,55],[62,62],[69,68],[73,69],[77,66]],skin[4],skin[1]);
  path([[63,56],[65,52],[70,52],[74,56]],skin[6],2);
  path([[65,60],[67,55],[71,56],[73,61],[70,60],[70,64]],skin[2],2);
  line(64,62,69,67,skin[6]);
  if(liv) {
    const ring=curve([72,65],[84,80],[69,83]).concat(curve([69,83],[57,80],[68,67]));
    path(ring,ink,6); path(ring,gilt[3],4);
    path(ring.slice(8,28),gilt[5],2);
    path(ring.slice(32,45),gilt[6],2);
    path(ring.slice(22,28),gilt[7]);
    bead(p,71,66,4);
  } else {
    for(const [x,y,r] of [[59,78,2],[60,74,2],[62,71,2],[65,69,3],[70,67,3]])bead(p,x,y,r);
  }
}

function crown(p,liv,n) {
  const {plate,fill,path,dot,line,curve,disc}=p;
  const h=liv?ash:black;
  const shift=[0,1,3,4,3,1][n];
  plate([[31,64],[29,28],[39,11],[68,3],[88,5],[98,17],[109,12],
    [118,19],[130,32],[121,44],[108,25],[104,22],[91,26],[79,47],[73,53],
    [67,50],[62,53],[62,65],[68,70],[58,87],[46,85]],h[2]);
  fill([[43,64],[31,46],[40,23],[52,11],[74,6],[88,11],[95,17],[88,26],[68,31],[58,56],[53,69]],h[3]);
  lock(p,[55,45],[61,-12],[76,18],[98,17],h,4);
  lock(p,[40,41],[31,-14],[51,28],[76,7],h,4);
  lock(p,[37,40],[57,-4],[52,22],[93,15],h,5);
  lock(p,[74,27],[76,2],[91,24],[100,16],h,4);
  lock(p,[74,12],[44,5],[67,16],[49,42],h,4);
  if(liv) {
    lock(p,[91,15],[60,9],[83,25],[66,34],h,5);
    lock(p,[104,19],[75,7],[87,41],[48,36],h,5);
    lock(p,[105,23],[79,18],[97,34],[49,49],h,5);
    lock(p,[87,33],[69,34],[80,50],[53,58],h,5);
    lock(p,[78,39],[70,55],[79,50],[83+shift,61],h,4);
    path(curve([83+shift,60],[86+shift,69],[77,68]),h[3],2);
    path(curve([83+shift,60],[87+shift,67],[79,69]),h[6]);
    lock(p,[105,22],[119,-1],[116,29],[140,36],h,5);
    lock(p,[112,17],[135,13],[136,47],[149,43+shift],h,4);
    lock(p,[120,30],[150,26],[134,40],[138+shift,65],h,4);
    lock(p,[136,40],[129,69],[143,66],[153+shift,57],h,5);
    path(curve([154+shift,56],[163+shift,46],[149,42]),h[3],2);
    // A thorn pin on her braid, half buried by the loose hair.
    path([[32,24],[43,28],[50,27],[63,31],[49,25],[51,15],[45,24],[36,17],[39,24],[33,33],[42,27]],ink,5);
    path([[32,24],[43,28],[50,27],[63,31],[49,25],[51,15],[45,24],[36,17],[39,24],[33,33],[42,27]],gilt[4],3);
    path([[33,23],[43,26],[50,25],[58,28]],gilt[7]);
    line(46,24,50,16,gilt[6]);
    line(36,17,42,24,gilt[6]);
    bead(p,44,25,3);
  } else {
    lock(p,[110,22],[103,5],[128,28],[131,47],h,4);
    lock(p,[115,24],[153,41],[118,47],[129+shift,64],h,3);
    lock(p,[99,19],[106,4],[112,34],[118,53],h,5);
    lock(p,[98,19],[75,6],[89,28],[51,45],h,4);
    lock(p,[99,20],[89,36],[92,20],[75,45],h,4);
    lock(p,[101,22],[64,37],[76,60],[95,61+shift],h,4);
    lock(p,[82,36],[63,54],[77,59],[83+shift,78],h,3);
    path(curve([79,47],[94+shift,64],[84+shift,85]),h[1],2);
    path(curve([80,49],[94+shift,64],[85+shift,78]),h[4]);
    lock(p,[110,19],[127,53],[120,27],[113,57],h,4);
    path(curve([121,70],[133+shift,102],[145+shift,94]),h[2],3);
    path(curve([121,70],[133+shift,102],[145+shift,94]),h[4]);
    // The same doubled brass beads as the accepted portrait.
    for(let i=0;i<11;i++) {
      const a=Math.PI*(1.02+.5*i/10);
      const x=Math.round(78+32*Math.cos(a)),y=Math.round(56+46*Math.sin(a));
      bead(p,x,y, i%2===0?4:3);
      if(i>=5)bead(p,x-1,y-5,3,skin);
    }
  }
  for(let i=0;i<3;i++) {
    const x=40+i*5;
    lock(p,[x-4,38+i*7],[x-8,67+i*4],[x+2,58+i*4],[60+i*4,73+i*2],h,liv?4:3);
  }
  if(liv) {
    lock(p,[78,30],[63,34],[69,44],[50,46],h,4);
    lock(p,[55,42],[27,46],[33,59],[37,69],h,5);
    path(curve([54,43],[36,50],[47,73]),h[6]);
    lock(p,[109,21],[151,8],[119,34],[143,65+shift],h,5);
    path(curve([133,37],[150,57],[147,68]),h[6]);
  } else {
    lock(p,[33,36],[12,64],[32,82],[-1,62+shift],black,4);
    lock(p,[29,33],[17,51],[20,23],[-1,36+shift],black,4);
    path(curve([49,50],[26,81],[9,65]),black[4],2);
    path(curve([47,51],[24,77],[2,59]),black[3]);
    path(curve([104,21],[75,25],[77,50]),black[5]);
    path(curve([118,24],[143,34],[135,54+shift]),black[4],2);
    path(curve([126,28],[146,45],[124+shift,60]),black[5]);
  }
  if(n<=1) {
    const x=liv?100:97;
    dot(x,17,gilt[7]);dot(x+1,17,gilt[7]);
  }
}

function back(p,liv,n) {
  const h=liv?ash:black;
  const f=[0,-1,-2,-3,-2,0][n];
  const {plate,path,curve}=p;
  plate([[34,35],[52,16],[92,12],[113,20],[123,35],[124,54],
    [117,74],[108,95],[49,103],[17,75]],h[1]);
  lock(p,[110,28],[158,59],[99,65],[133+f,86],h,liv?4:3);
  lock(p,[125,48],[137,73],[117,73],[120+f,91],h,4);
  path(curve([123+f,79],[110+f,94],[134+f,102]),h[2],4);
  path(curve([123+f,79],[110+f,94],[134+f,102]),h[4]);
}

export function listener(g,liv,n) {
  const k=liv?[0,0,1,2,2,1][n]:[0,1,2,3,2,1][n];
  const p=tools(g);
  const head=tools(g,liv?-k:k,k);
  if(!liv)tail(p,n);
  back(head,liv,n);
  if(liv)coat(p);
  else armour(p);
  face(head,liv,n);
  if(liv)plait(p,n);
  else scarf(p,n);
  crown(head,liv,n);
}
