import {readFileSync} from 'node:fs';
import {resolve} from 'node:path';
import {pathToFileURL} from 'node:url';

const {PixelBuf} = await import(pathToFileURL(resolve(process.argv[2], 'assets/engine/gfx/pixelbuf.js')));
const source = Object.fromEntries(Object.entries(JSON.parse(readFileSync(0, 'utf8')))
  .map(([name, rgba]) => [name, Buffer.from(rgba, 'base64')]));
const size = 160;
const ink=0x150e16, shade=0x23141d, leather=0x36232c, plate=0x48333c, facet=0x61464f;
const trim=0xa37168, copper=0xc68470, steel=0xd3aba2, pale=0xfbead6, bright=0xf5caac;
const fabric=0x3b3243, gleam=0xce9a8a, steelShadow=0x67515a;

function plane() {
  const p = new PixelBuf(size,size);
  p.brush({occ:255,ztest:false});
  return p;
}

function stamp(target, image, offset=[0,0], contour) {
  const mask = plane();
  if (contour) mask.poly(contour,ink);
  for(let y=0;y<size;y++) for(let x=0;x<size;x++) {
    const i=(y*size+x)*4;
    if (!image[i+3] || (contour && !mask.has(x,y))) continue;
    target.put(x+offset[0],y+offset[1],(image[i]<<16)|(image[i+1]<<8)|image[i+2]);
  }
}

function arm(body,[shoulder,elbow,grip],front) {
  body.line(...shoulder,...elbow,ink,front?16:13);
  body.line(...shoulder,...elbow,plate,front?13:10);
  body.line(shoulder[0]-3,shoulder[1]-2,elbow[0]-2,elbow[1]-1,facet,6);
  body.ellipse(shoulder[0],shoulder[1]-2,8,6,ink);
  body.ellipse(shoulder[0]-1,shoulder[1]-3,7,5,plate);
  body.line(shoulder[0]-5,shoulder[1]-5,shoulder[0]+3,shoulder[1]-6,trim,2);
  body.line(shoulder[0]-4,shoulder[1]-5,shoulder[0]-1,shoulder[1]-6,steel);
  body.line(shoulder[0]-4,shoulder[1],shoulder[0]+6,shoulder[1]-2,shade,2);
  body.line(shoulder[0]-2,shoulder[1]+2,shoulder[0]+5,shoulder[1],steelShadow,2);
  const elbowBand = (t,n) => [Math.round(shoulder[0]+(elbow[0]-shoulder[0])*t)+n,
    Math.round(shoulder[1]+(elbow[1]-shoulder[1])*t)-Math.round(n/3)];
  body.line(...elbowBand(.43,-4),...elbowBand(.45,4),shade,2);
  body.line(...elbowBand(.49,-3),...elbowBand(.5,3),trim,2);
  body.put(...elbowBand(.48,-3),steel);
  body.line(...elbowBand(.69,-3),...elbowBand(.71,4),ink,2);
  body.line(...elbowBand(.74,-3),...elbowBand(.76,3),steelShadow,2);
  body.line(...elbow,...grip,ink,11);
  body.line(...elbow,...grip,leather,8);
  body.line(elbow[0]-2,elbow[1]-1,grip[0]-2,grip[1]-1,facet,5);
  body.line(elbow[0]-3,elbow[1]-1,grip[0]-3,grip[1]-1,trim,2);
  body.ellipse(...grip,5,4,ink);
  body.ellipse(grip[0]-1,grip[1]-1,4,3,0xae837d);
  body.line(grip[0]-2,grip[1]-2,grip[0]+2,grip[1]-2,bright,2);
  body.put(grip[0]-2,grip[1]-3,pale);
}

function coat(body, [x,y], lean) {
  const p=([a,b]) => [x+a+Math.round((14-b)*lean),y+b];
  const draw=(c,points)=>body.poly(points.map(p),c);
  draw(ink,[[-12,-9],[-6,-13],[6,-13],[14,-7],[15,0],[11,9],[9,21],[4,27],[-6,27],[-13,21],[-13,12],[-15,2]]);
  draw(leather,[[-11,-8],[-6,-11],[6,-11],[13,-6],[13,0],[10,8],[8,20],[3,25],[-6,25],[-11,20],[-12,11],[-14,2]]);
  draw(plate,[[-11,-6],[-5,-9],[5,-9],[10,-5],[9,2],[4,7],[-5,7],[-10,2],[-12,1]]);
  draw(facet,[[-9,-5],[-4,-7],[3,-7],[7,-4],[5,-1],[0,0],[-6,0],[-9,1]]);
  draw(trim,[[-9,-5],[-4,-7],[0,-6],[-3,-5],[-7,-3],[-9,-2]]);
  draw(steelShadow,[[4,-8],[8,-7],[10,-3],[10,1],[8,3],[6,1],[7,-3]]);
  draw(steel,[[7,-6],[9,-4],[8,-2],[7,-4]]);
  draw(facet,[[5,2],[8,2],[9,4],[7,6],[4,6]]);
  draw(0x8f5b55,[[-8,0],[-3,-1],[1,-1],[0,1],[-5,2],[-9,2]]);
  draw(shade,[[-10,4],[-5,7],[1,8],[8,3],[8,7],[3,11],[-4,12],[-9,10]]);
  draw(plate,[[-10,11],[-5,13],[1,12],[7,9],[7,12],[3,15],[-4,17],[-9,15]]);
  draw(facet,[[-8,15],[-3,17],[4,15],[7,14],[5,18],[1,20],[-4,21],[-8,19]]);
  draw(steelShadow,[[-8,12],[-5,13],[-2,13],[-2,15],[-5,16],[-8,14]]);
  draw(trim,[[-8,12],[-5,13],[-4,14],[-6,14]]);
  draw(0x8f5b55,[[0,16],[3,15],[5,15],[3,17],[0,18]]);
  draw(ink,[[-12,19],[-6,22],[3,21],[8,18],[8,22],[4,25],[-5,27],[-10,24]]);
  draw(0x8f5b55,[[-10,20],[-5,23],[2,22],[7,20],[6,22],[1,24],[-4,25],[-9,23]]);
  draw(copper,[[-3,22],[1,21],[3,22],[2,24],[-2,25],[-3,24]]);
  draw(shade,[[-1,22],[1,22],[2,23],[-1,24]]);
}

function coatBack(body, [x,y], [hx,hy], showProfile) {
  const draw=(c,q)=>body.poly(q.map(([a,b])=>[x+a,y+b]),c);
  draw(ink,[[-15,-6],[-9,-13],[0,-15],[10,-12],[16,-7],[16,1],[12,12],[10,20],[4,25],[-6,25],[-12,20],[-14,7]]);
  draw(plate,[[-13,-6],[-8,-11],[0,-13],[9,-10],[14,-6],[14,0],[10,12],[8,18],[3,23],[-5,23],[-10,19],[-12,6]]);
  draw(facet,[[-11,-7],[-6,-10],[1,-11],[8,-9],[12,-5],[7,-2],[1,-3],[-6,-2],[-10,0]]);
  draw(steelShadow,[[-10,-6],[-5,-9],[1,-9],[8,-7],[10,-5],[6,-5],[0,-7],[-6,-5],[-10,-3]]);
  draw(trim,[[-10,-7],[-6,-9],[-3,-8],[-6,-7],[-9,-5]]);
  draw(shade,[[-12,2],[-7,3],[-1,2],[5,3],[11,0],[10,5],[6,8],[0,7],[-5,8],[-10,6]]);
  draw(steelShadow,[[-9,7],[-5,8],[0,7],[5,9],[9,7],[7,10],[3,12],[-2,11],[-6,12],[-9,10]]);
  draw(leather,[[-9,12],[-4,14],[1,13],[6,14],[9,11],[8,16],[3,19],[-3,18],[-8,18]]);
  draw(facet,[[-7,15],[-3,17],[1,16],[6,16],[5,18],[0,20],[-5,19],[-8,18]]);
  draw(shade,[[-9,18],[-3,19],[2,19],[8,17],[7,21],[3,24],[-5,24],[-8,22]]);
  draw(0x8f5b55,[[-8,20],[-3,21],[3,20],[7,19],[5,22],[1,23],[-5,23],[-8,22]]);
  draw(trim,[[4,19],[7,18],[7,20],[5,21]]);
  const hair=(c,q)=>body.poly(q.map(([a,b])=>[hx+a,hy+b]),c);
  hair(ink,[[-12,-3],[-10,-8],[-5,-12],[3,-12],[9,-9],[12,-5],[14,3],[14,8],[11,11],
    [8,9],[5,12],[1,10],[-3,12],[-7,9],[-10,9],[-11,5],[-14,3]]);
  hair(0xae837d,[[-11,-3],[-9,-7],[-5,-10],[3,-11],[8,-8],[11,-4],[13,3],[12,8],[10,9],
    [8,6],[5,10],[1,8],[-3,10],[-7,7],[-9,7],[-10,3],[-12,2]]);
  hair(steel,[[-10,-4],[-8,-7],[-4,-9],[2,-10],[7,-7],[10,-3],[10,1],[8,1],[5,-4],[1,-5],
    [-3,-5],[-7,-3],[-10,0]]);
  hair(pale,[[-9,-5],[-7,-7],[-4,-8],[0,-9],[4,-8],[5,-7],[0,-7],[-5,-6],[-8,-4]]);
  hair(0x825956,[[5,-3],[8,-3],[9,0],[11,5],[10,7],[8,4],[6,2]]);
  hair(trim,[[-6,-2],[-3,-4],[0,-3],[-1,0],[-4,2],[-5,6],[-8,5],[-8,2]]);
  hair(0x825956,[[-1,-1],[2,-4],[4,-2],[5,2],[4,7],[2,9],[0,8],[1,3]]);
  hair(steel,[[2,-5],[4,-4],[6,-2],[7,2],[6,4],[4,-2],[2,-2]]);
  if (showProfile) {
    hair(ink,[[-11,-3],[-7,-2],[-7,3],[-7,7],[-10,7],[-12,5],[-15,3],[-12,1]]);
    hair(gleam,[[-10,-2],[-8,-1],[-8,2],[-9,5],[-10,6],[-12,4],[-14,3],[-11,1]]);
    hair(bright,[[-11,0],[-9,0],[-10,2],[-13,3],[-11,3],[-10,5],[-11,5],[-12,4]]);
    body.put(hx-10,hy,ink);
  }
}

function paintSword(weapon, grip, angle) {
  const s=Math.sin(angle),c=Math.cos(angle);
  const p=(x,y)=>[Math.round(grip[0]+x*c-y*s),Math.round(grip[1]+x*s+y*c)];
  const draw=(pigment, points)=>weapon.poly(points.map(([x,y])=>p(x,y)),pigment);
  weapon.line(...p(-7,0),...p(11,0),ink,6);
  weapon.line(...p(-5,0),...p(11,0),0x7e4947,3);
  weapon.line(...p(6,-5),...p(6,5),ink,4);
  weapon.line(...p(6,-4),...p(6,4),copper,2);
  draw(ink,[[8,-4],[28,-4],[36,-1],[34,2],[25,4],[8,4]]);
  draw(steelShadow,[[9,-3],[28,-3],[34,-1],[32,2],[25,3],[9,3]]);
  draw(steel,[[9,-3],[27,-3],[34,-1],[26,0],[11,0]]);
  draw(pale,[[12,-2],[26,-2],[31,-1],[13,-1]]);
  return p(34,-1);
}

function paintShield(shield,[x0,y0], angle, rear) {
  const s=Math.sin(angle),c=Math.cos(angle);
  const p=(x,y)=>[Math.round(x0+x*c-y*s),Math.round(y0+x*s+y*c)];
  const draw=(pigment,points)=>shield.poly(points.map(([x,y])=>p(x,y)),pigment);
  draw(ink,[[-3,-25],[3,-25],[9,-20],[14,-13],[16,-4],[16,8],[12,19],[8,28],[3,30],[-4,25],
    [-11,16],[-15,6],[-15,-4],[-13,-13],[-9,-19]]);
  draw(trim,[[-3,-23],[3,-23],[8,-19],[12,-12],[14,-4],[14,8],[10,18],[7,26],[3,28],[-2,24],
    [-9,15],[-13,6],[-13,-4],[-11,-12],[-8,-18]]);
  draw(facet,[[-3,-21],[3,-21],[7,-17],[11,-11],[12,-4],[12,7],[9,17],[6,24],[3,26],[-1,23],
    [-8,14],[-11,5],[-11,-4],[-9,-11],[-6,-17]]);
  draw(fabric,[[-2,-19],[3,-19],[6,-15],[9,-10],[10,-3],[10,9],[7,17],[4,24],[1,22],[-5,16],
    [-9,8],[-9,-2],[-7,-10],[-5,-16]]);
  draw(plate,[[1,-19],[7,-14],[10,-6],[11,4],[8,13],[7,18],[4,21],[4,8],[1,2],[-1,-3]]);
  draw(shade,[[3,-16],[6,-12],[8,-6],[8,-2],[4,-4],[2,-8],[-1,-11]]);
  const mark=(a,b,pigment)=>shield.line(...p(...a),...p(...b),pigment);
  mark([-10,-12],[-3,-23],gleam);
  mark([-12,-7],[-12,3],0x8f5b55);
  mark([-7,17],[1,25],copper);
  mark([13,6],[10,17],0xa16256);
  for(const [a,b] of [[[-4,-6],[1,-12]],[[1,-12],[7,-7]],[[-5,-2],[0,-5]],[[0,-5],[4,-1]],
    [[-5,3],[-4,12]],[[-4,12],[2,16]],[[2,16],[6,10]],[[1,-2],[2,6]],[[5,2],[7,6]]]) mark(a,b,trim);
  shield.put(...p(-10,-9),bright);
  shield.put(...p(10,-9),copper);
  shield.put(...p(10,9),steelShadow);
  shield.put(...p(-7,10),steelShadow);
  if (rear) {
    draw(leather,[[-9,-11],[0,-18],[7,-12],[10,-3],[9,10],[4,20],[-4,16],[-8,8]]);
    mark([-7,-5],[7,-2],ink);
    mark([-7,-7],[7,-4],0x8f5b55);
    mark([-7,7],[8,8],ink);
    mark([-7,5],[8,6],trim);
    mark([-1,-8],[2,12],shade);
    mark([-1,-6],[1,9],0x7e4947);
    for (const point of [[-6,-6],[6,-4],[-6,6],[6,7]]) shield.put(...p(...point),steel);
  } else {
    for(let y=75;y<106;y++) for(let x=91;x<109;x++) {
      const i=(y*size+x)*4;
      const pt=p(x-97,y-90);
      if (source.idle[i+3] && shield.has(...pt)) {
        const rgb=(source.idle[i]<<16)|(source.idle[i+1]<<8)|source.idle[i+2];
        if(rgb!==pale && rgb!==bright) shield.put(...pt,rgb);
      }
    }
  }
  return {tip:p(8,-17),kind:'shield',layer:'front'};
}

function paintHem(hem, [x,y,swing]) {
  const p=([u,v])=>[x+u+Math.round(v*swing),y+v];
  const draw=(c,points)=>hem.poly(points.map(p),c);
  draw(ink,[[-6,-3],[7,-4],[9,4],[6,15],[7,25],[1,28],[-3,24],[-8,30],[-11,27],[-10,16],[-8,6]]);
  draw(trim,[[-5,-2],[6,-3],[8,4],[5,15],[5,24],[1,26],[-3,22],[-8,28],[-10,26],[-9,16],[-7,6]]);
  draw(fabric,[[-4,-1],[5,-2],[6,4],[4,14],[4,22],[1,24],[-3,21],[-7,25],[-8,24],[-7,16],[-6,6]]);
  draw(steelShadow,[[-4,1],[-1,0],[-2,8],[-4,13],[-5,20],[-6,17],[-5,10]]);
  draw(shade,[[3,4],[5,4],[4,13],[4,20],[2,20],[2,14]]);
  hem.put(...p([-8,24]),gleam);
  return {anchor:p([0,1]),tip:p([-8,26]),layer:'front'};
}

const head=[[58,46],[63,43],[73,43],[80,46],[84,52],[83,59],[79,65],[77,69],[69,69],[62,64],[57,59],[56,53]];
const standing=[[47,105],[59,99],[75,99],[85,104],[86,115],[97,120],[105,121],[106,129],[111,143],[118,145],[31,146],[30,140],[38,122]];
const low=[[53,112],[60,106],[77,103],[83,108],[80,122],[76,126],[78,135],[73,142],[37,145],[36,138],[43,126],[53,121]];
const reach=[[36,114],[54,105],[65,99],[84,100],[101,109],[106,119],[112,132],[116,144],[16,146],[17,139],[28,123]];
const wide=[[48,105],[63,101],[79,100],[93,103],[100,112],[106,127],[111,143],[118,145],[31,146],[29,138],[37,123]];
const pauldron=[[48,70],[51,65],[55,63],[60,63],[65,65],[67,69],[65,73],[61,75],[56,77],[51,77],[48,74]];

function lowerArmor(body, kneel) {
  if (kneel) {
    body.poly([[80,112],[91,110],[100,111],[107,117],[108,126],[111,133],[117,139],[117,143],
      [105,144],[98,139],[95,131],[91,128],[83,134],[77,135],[78,124]],ink);
    body.poly([[81,114],[91,112],[99,113],[105,118],[105,127],[109,135],[115,139],[115,142],
      [105,142],[100,137],[97,130],[92,125],[83,132],[79,132],[80,124]],plate);
    body.poly([[88,115],[94,114],[100,115],[104,119],[102,125],[97,126],[95,122],[90,120]],facet);
    body.poly([[90,116],[94,115],[99,116],[102,119],[100,120],[96,118],[92,118]],trim);
    body.line(103,127,106,134,steelShadow,3);
    body.line(105,137,113,139,trim,2);
  } else {
    body.poly([[83,104],[89,105],[96,112],[103,120],[103,127],[96,128],[90,121],[83,120],[80,114]],ink);
    body.poly([[83,106],[89,107],[95,112],[101,119],[101,125],[96,126],[91,119],[84,118],[81,113]],plate);
    body.poly([[85,107],[89,108],[94,112],[94,115],[90,113],[87,113],[83,111]],facet);
    body.line(94,118,100,124,steelShadow,3);
    body.line(97,121,100,124,trim,2);
  }
}

const poses={
  'back-brace': {
    lower:'idle', contour:standing, chest:[69,75], lean:-0.27, head:[-2,4],
    front:[[58,70],[52,87],[47,102]], back:[[80,69],[85,82],[91,91]], sword:0.17,
    shield:[91,89,-0.18], hem:[73,107,0.10], feet:[[43,143],[101,143]], orientation:'shielded-back-step',
  },
  'chest-brace': {
    lower:'idle', contour:standing, chest:[72,84], lean:0.24, head:[9,13],
    front:[[58,78],[59,97],[54,111]], back:[[82,79],[87,86],[94,98]], sword:0.61,
    shield:[94,96,0.19], hem:[75,113,0.02], feet:[[43,143],[101,143]], impact:[79,98], orientation:'fold-behind-shield',
  },
  'knee-brace': {
    lower:'down', contour:low, chest:[78,94], lean:0.26, head:[13,24],
    front:[[66,86],[67,105],[70,118]], back:[[87,88],[96,103],[99,114]], sword:0.32,
    shield:[100,110,0.08], hem:[78,115,-0.11], feet:[[109,143]], knee:[52,143], impact:[106,121], orientation:'kneel-under-shield',
  },
  'rim-high': {
    lower:'idle', contour:standing, chest:[73,72], lean:0.17, head:[3,1],
    front:[[59,68],[55,84],[57,99]], back:[[81,66],[91,62],[104,53]], sword:0.27,
    shield:[104,52,-0.84], hem:[74,105,-0.04], feet:[[43,143],[101,143]], impact:[114,39], shieldHit:true, orientation:'overhead-rim-deflection',
  },
  'rim-center': {
    lower:'wide', contour:wide, chest:[71,78], lean:0.22, head:[4,7],
    front:[[58,73],[56,89],[54,104]], back:[[82,72],[88,83],[104,87]], sword:0.09,
    shield:[103,87,0.43], hem:[73,109,-0.23], feet:[[36,143],[106,143]], impact:[117,86], shieldHit:true, orientation:'cross-body-rim-catch',
  },
  'rim-low': {
    lower:'wide', contour:wide, chest:[70,83], lean:-0.06, head:[5,9],
    front:[[57,77],[61,88],[70,100]], back:[[81,78],[84,92],[64,108]], sword:0.10,
    shield:[63,108,0.32], hem:[71,110,0.17], feet:[[36,143],[106,143]], impact:[54,128], shieldHit:true, orientation:'crossed-low-deflection',
  },
  'weight-cut': {
    lower:'reach', contour:reach, chest:[77,79], lean:0.33, head:[13,11],
    front:[[66,72],[76,84],[92,101]], back:[[87,75],[99,83],[109,86]], sword:0.33,
    shield:[109,85,-0.35], hem:[74,108,-0.29], feet:[[27,143],[102,143]], orientation:'shield-led-heavy-cleave',
  },
  'braced-riposte': {
    lower:'reach', contour:reach, chest:[77,78], lean:0.36, head:[12,7],
    front:[[64,71],[85,86],[113,93]], back:[[86,71],[92,80],[101,85]], sword:0.04,
    shield:[101,85,0.27], hem:[74,108,-0.25], feet:[[27,143],[102,143]], orientation:'shield-chamber-thrust',
  },
  'shield-cut': {
    lower:'wide', contour:wide, chest:[75,81], lean:0.20, head:[8,7],
    front:[[61,74],[73,92],[97,104]], back:[[87,75],[95,77],[91,91]], sword:0.27,
    shield:[91,91,-0.42], hem:[74,109,-0.17], feet:[[36,143],[106,143]], orientation:'rim-parry-into-short-cleave',
  },
  'step-point': {
    lower:'reach', contour:reach, chest:[79,75], lean:0.33, head:[14,4],
    front:[[61,69],[82,82],[105,85]], back:[[89,67],[105,74],[115,80]], sword:-0.45,
    shield:[115,80,-0.28], hem:[73,107,-0.38], feet:[[27,143],[102,143]], orientation:'step-shield-and-raise-point',
  },
  'pivot-profile': {
    lower:'wide', contour:wide, chest:[76,78], lean:0, reverse:'profile', head:[75,58],
    front:[[86,72],[82,85],[66,88]], back:[[65,71],[61,76],[53,82]], sword:-2.52,
    shield:[53,82,0.40], hem:[73,106,0.19], feet:[[36,143],[106,143]], orientation:'shield-pivot-left-profile',
  },
  'pivot-cut': {
    lower:'wide', contour:wide, chest:[75,81], lean:0.27, head:[8,8],
    front:[[60,73],[77,89],[102,100]], back:[[87,75],[88,81],[93,89]], sword:0.18,
    shield:[93,88,0.56], hem:[74,109,-0.42], feet:[[36,143],[106,143]], orientation:'short-waist-height-pivot-cut',
  },
  'raise-from-brace': {
    lower:'wide', contour:wide, chest:[73,83], lean:-0.13, head:[4,12],
    front:[[59,78],[59,96],[54,110]], back:[[83,75],[89,89],[104,105]], sword:0.28,
    shield:[104,105,0.16], hem:[73,113,-0.08], feet:[[36,143],[106,143]], orientation:'lift-from-braced-shield',
  },
  'chain-bump': {
    lower:'reach', contour:reach, chest:[78,80], lean:0.37, head:[12,9],
    front:[[64,73],[62,92],[58,104]], back:[[87,74],[102,81],[117,92]], sword:0.30,
    shield:[117,91,0.49], hem:[75,110,-0.35], feet:[[27,143],[102,143]], impact:[130,95], shieldHit:true, orientation:'first-beat-shield-bump',
  },
  'chain-elevate': {
    lower:'idle', contour:standing, chest:[73,73], lean:0.31, head:[7,0],
    front:[[59,67],[79,78],[102,79]], back:[[86,71],[92,88],[101,101]], sword:-0.85,
    shield:[101,100,-0.34], hem:[74,108,-0.14], feet:[[43,143],[101,143]], orientation:'second-beat-rising-blade',
  },
  'chain-drive': {
    lower:'reach', contour:reach, chest:[81,80], lean:0.42, head:[16,9],
    front:[[65,71],[86,88],[114,94]], back:[[92,72],[103,83],[113,88]], sword:0.06,
    shield:[113,87,0.52], hem:[75,111,-0.39], feet:[[27,143],[102,143]], orientation:'third-beat-shielded-thrust',
  },
  'spin-tuck': {
    lower:'wide', contour:wide, chest:[73,83], lean:-0.09, head:[5,10],
    front:[[59,76],[55,89],[51,104]], back:[[86,75],[87,87],[86,101]], sword:-2.97,
    shield:[86,101,0.54], hem:[72,111,0.31], feet:[[36,143],[106,143]], orientation:'low-shield-tuck',
  },
  'spin-back': {
    lower:'wide', contour:wide, chest:[74,86], lean:0, reverse:'back', head:[74,66],
    front:[[87,78],[78,88],[64,100]], back:[[62,79],[59,91],[54,105]], sword:2.49,
    shield:[54,104,0.18], hem:[73,113,-0.42], feet:[[36,143],[106,143]], orientation:'rear-low-shield-turn',
  },
  'spin-ground-cut': {
    lower:'reach', contour:reach, chest:[79,85], lean:0.42, head:[12,14],
    front:[[65,77],[79,95],[103,108]], back:[[88,80],[93,88],[99,100]], sword:0.22,
    shield:[98,100,0.71], hem:[73,114,-0.55], feet:[[27,143],[102,143]], orientation:'weighted-low-shield-sweep',
  },
  'rise-scoop': {
    lower:'idle', contour:standing, chest:[76,70], lean:0.25, head:[8,-2],
    front:[[61,65],[88,75],[106,70]], back:[[86,67],[98,83],[114,99]], sword:-1.11,
    shield:[114,98,0.20], hem:[74,106,-0.19], feet:[[43,143],[101,143]], orientation:'underhand-guarded-uppercut',
  },
  'gate-cleave': {
    lower:'reach', contour:reach, chest:[84,85], lean:0.49, head:[17,14],
    front:[[64,77],[84,94],[107,108]], back:[[93,79],[103,86],[119,88]], sword:0.55,
    shield:[119,87,-0.50], hem:[75,113,-0.47], feet:[[27,143],[102,143]], orientation:'full-weight-gate-cleave',
  },
};

function paint(name,spec) {
  const body=plane(),hem=plane(),weapon=plane(),offhand=plane(),composed=plane();
  stamp(body,source[spec.lower],[0,0],spec.contour);
  lowerArmor(body,spec.lower==='down');
  if (spec.chest[1]<=70) {
    body.poly([[66,89],[81,88],[85,99],[83,107],[69,110],[61,102]],ink);
    body.poly([[67,90],[80,90],[83,99],[81,106],[69,108],[63,102]],plate);
    body.poly([[66,97],[81,97],[82,100],[78,103],[68,106],[64,103]],facet);
    body.line(65,102,80,99,trim,2);
  }
  arm(body,spec.back,false);
  if (spec.reverse) coatBack(body,spec.chest,spec.head,spec.reverse==='profile');
  else coat(body,spec.chest,spec.lean);
  arm(body,spec.front,true);
  stamp(body,source.idle,[spec.front[0][0]-56, spec.front[0][1]-69],pauldron);
  if (!spec.reverse) stamp(body,source.idle,spec.head,head);
  const grip=spec.front[2];
  const tip=paintSword(weapon,grip,spec.sword);
  const shield={...paintShield(offhand,spec.shield,spec.shield[2],spec.reverse),grip:spec.back[2]};
  const hemRig=paintHem(hem,spec.hem);
  for(const layer of [weapon,body,hem,offhand]) stamp(composed,layer.albedo);
  return {
    name,pixels:Object.fromEntries(Object.entries({body,hem,weapon,offhand,composed})
      .map(([part,buf])=>[part,Buffer.from(buf.albedo).toString('base64')])),
    rig:{orientation:spec.orientation,support_feet:spec.feet,support_knee:spec.knee,
      hit:spec.impact ?? tip,shield_face:spec.shieldHit ? spec.impact : undefined,
      grip,tip,offhand:shield,weapon_order:'back',loose_layers:{hem:hemRig}},
  };
}

process.stdout.write(JSON.stringify(Object.entries(poses).map(([name,spec])=>paint(name,spec))));
