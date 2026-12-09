import {readFileSync} from 'node:fs';
import {resolve} from 'node:path';
import {pathToFileURL} from 'node:url';

const {PixelBuf} = await import(pathToFileURL(resolve(process.argv[2], 'assets/engine/gfx/pixelbuf.js')));
const source = Object.fromEntries(Object.entries(JSON.parse(readFileSync(0, 'utf8')))
  .map(([name, rgba]) => [name, Buffer.from(rgba, 'base64')]));
const size=160;
const ink=0x231c25, dark=0x322329, oak=0x432d2d, leather=0x694d3a, gold=0x936a49;
const bronze=0xba8c5e, shine=0xe0b47e, rim=0xeac491, metal=0x615969, steel=0x9d9292;
const cloth=0x834644, clothDark=0x523139, clothLight=0xa25d58;

function plane() {
  const p=new PixelBuf(size,size);
  p.brush({occ:255,ztest:false});
  return p;
}

function transfer(target, rgba, contour, pivot=[80,144], angle=0, offset=[0,0]) {
  const mask=plane();
  if (contour) mask.poly(contour,ink);
  const c=Math.cos(angle),s=Math.sin(angle);
  for(let y=0;y<size;y++) for(let x=0;x<size;x++) {
    const dx=x-pivot[0]-offset[0],dy=y-pivot[1]-offset[1];
    const u=Math.round(pivot[0]+c*dx+s*dy),v=Math.round(pivot[1]-s*dx+c*dy);
    if (u<0 || v<0 || u>=size || v>=size || (contour && !mask.has(u,v))) continue;
    const i=(v*size+u)*4;
    if (rgba[i+3]) target.put(x,y,(rgba[i]<<16)|(rgba[i+1]<<8)|rgba[i+2]);
  }
}

const sealed={
  upper:[[39,46],[53,40],[62,40],[67,48],[67,58],[67,73],[70,87],[68,95],
    [57,99],[38,97],[26,93],[26,87],[31,69]],
  rear:[[63,27],[73,31],[89,35],[110,43],[123,50],[132,63],[134,78],[138,92],
    [139,109],[132,126],[92,127],[88,117],[83,108],[80,95],[70,95],[68,78]],
  roof:[[47,33],[58,25],[67,24],[86,35],[102,39],[109,43],[95,43],[80,39],[67,36],[53,40],[44,43]],
};
const opened={
  upper:[[18,54],[29,46],[38,43],[45,41],[57,42],[63,50],[66,66],[64,79],[58,87],
    [46,88],[30,78],[16,67],[12,58]],
  rear:[[64,26],[73,30],[94,37],[116,47],[125,52],[133,63],[135,79],[138,94],
    [146,110],[144,116],[133,121],[98,127],[88,118],[84,108],[80,95],[71,95],[66,72]],
  roof:[[43,35],[56,25],[67,24],[84,31],[104,40],[109,45],[97,46],[79,40],[67,37],[50,40],[43,43]],
  lower:[[20,110],[27,104],[36,105],[41,113],[43,121],[47,128],[47,136],[36,141],[18,141],[7,138],[6,130],[13,121]],
};

function drawWheel(body,[x,y],r,angle, flattened) {
  const yc=r-flattened;
  body.ellipse(x,y,r+1,yc+1,ink);
  body.ellipse(x,y,r,yc,0x514954);
  body.ellipse(x-1,y-1,r-1,yc-1,0x756160);
  body.ellipse(x,y,r-3,yc-3,oak);
  body.ellipse(x+1,y+1,r-5,yc-4,dark);
  const p=(a,d)=>[Math.round(x+Math.cos(a)*d),Math.round(y+Math.sin(a)*d*yc/r)];
  for(let n=0;n<6;n++) {
    const a=angle+n*Math.PI/3;
    body.line(...p(a,3),...p(a,r-3),leather,3);
    body.line(...p(a-0.06,4),...p(a-0.05,r-4),gold,1);
    body.put(...p(a,r-2),0x87716d);
  }
  body.ellipse(x,y,4,4,ink);
  body.ellipse(x-1,y-1,3,3,gold);
  body.put(x-1,y-2,shine);
  body.put(x+1,y,bronze);
  for(let a=3.35;a<4.77;a+=0.26) body.put(...p(a,r-0.5),0x9b827a);
  const reference=r===13 ? [58,129,15] : [110,130,12];
  const [sx,sy,span]=reference;
  const c=Math.cos(angle),s=Math.sin(angle);
  for(let v=-yc;v<=yc;v++) for(let u=-r;u<=r;u++) {
    if (u*u/(r*r)+v*v/(yc*yc)>0.91) continue;
    const a=u/r,b=v/yc;
    const ix=Math.round(sx+(a*c+b*s)*span),iy=Math.round(sy+(-a*s+b*c)*span);
    const k=(iy*size+ix)*4;
    if(source.open[k+3]) body.put(x+u,y+v,(source.open[k]<<16)|(source.open[k+1]<<8)|source.open[k+2]);
  }
  if(flattened) {
    body.line(x-r+2,y+yc-2,x+4,y+yc-1,dark,2);
    body.line(x-r+3,y+yc-3,x+2,y+yc-2,0x87716d,2);
  }
}

function drawBracket(body,[x,y],arm,loose) {
  body.line(x,y,x,119,ink,10);
  body.line(x-1,y,x-1,117,oak,7);
  body.line(x-3,y+3,x-3,116,gold,2);
  body.line(x-2,y+4,x-2,114,bronze);
  body.ellipse(x,y+6,4,4,ink);
  body.ellipse(x-1,y+5,3,3,bronze);
  body.put(x-2,y+4,shine);
  body.line(x-1,111,...arm,ink,6);
  body.line(x-2,110,...arm,leather,4);
  body.line(x-2,109,arm[0]+1,arm[1]-1,gold,2);
  body.poly([[x-8,102],[x-4,98],[x+1,98],[x+4,103],[x+4,111],[x-1,114],[x-6,111]],ink);
  body.poly([[x-7,102],[x-3,99],[x+1,100],[x+3,104],[x+3,109],[x-1,112],[x-5,110]],leather);
  body.line(x-6,102,x-2,100,bronze,2);
  body.put(x-3,103,shine);
  if (loose) {
    body.poly([[x+11,83],[x+20,85],[x+19,94],[x+15,98],[x+10,93]],ink);
    body.poly([[x+12,84],[x+18,86],[x+16,93],[x+13,95],[x+12,91]],gold);
    body.line(x+12,86,x+18,88,shine,2);
    body.line(x+19,95,x+26,105,0x514954,4);
    body.line(x+20,97,x+25,103,steel,1);
    body.line(x+17,91,x+23,100,oak,3);
  }
}

function brokenShutter(body, loft, phase) {
  const dy=phase===2 ? 4 : 0;
  const p=(points)=>points.map(([x,y])=>[x,y+dy+loft]);
  body.poly(p([[103,91],[116,93],[130,99],[137,108],[138,120],[127,117],[119,112],[111,111],[102,105]]),ink);
  body.poly(p([[109,96],[115,96],[123,99],[137,111],[147,116],[145,120],[148,123],
    [141,127],[133,125],[128,121],[125,123],[117,116],[109,109],[105,102]]),ink);
  body.poly(p([[109,97],[115,97],[123,100],[136,112],[145,116],[143,120],[145,123],
    [141,125],[133,123],[128,119],[125,121],[117,114],[110,108],[106,102]]),0x514954);
  body.poly(p([[109,99],[115,98],[123,102],[133,111],[143,117],[140,119],[134,117],
    [126,112],[119,110],[113,106]]),0x756d77);
  body.poly(p([[112,101],[116,100],[125,105],[132,113],[136,115],[133,116],[126,112],[121,109],[117,107]]),0x87716d);
  body.line(...p([[109,98]])[0],...p([[124,106]])[0],bronze,2);
  body.line(...p([[130,115]])[0],...p([[142,123]])[0],gold,2);
  body.ellipse(110,101+dy+loft,3,3,ink);
  body.ellipse(109,100+dy+loft,2,2,gold);
  body.put(109,99+dy+loft,shine);
}

function drawHammer(weapon, grip, head, bend) {
  const dx=head[0]-grip[0],dy=head[1]-grip[1],d=Math.hypot(dx,dy);
  const p=(u,v)=>[Math.round(head[0]+(dx*u-dy*v)/d),Math.round(head[1]+(dy*u+dx*v)/d)];
  const face=(color,points)=>weapon.poly(points.map(([x,y])=>p(x,y)),color);
  const elbow=[Math.round((grip[0]+head[0])/2+bend[0]),Math.round((grip[1]+head[1])/2+bend[1])];
  weapon.line(...grip,...elbow,ink,8);weapon.line(...elbow,...head,ink,8);
  weapon.line(...grip,...elbow,oak,5);weapon.line(...elbow,...head,leather,5);
  weapon.line(grip[0]-1,grip[1]-2,elbow[0]-1,elbow[1]-1,gold,2);
  weapon.line(elbow[0]-1,elbow[1]-1,head[0]-1,head[1]-1,bronze,1);
  weapon.ellipse(...elbow,4,4,ink);weapon.ellipse(elbow[0]-1,elbow[1]-1,3,3,gold);
  weapon.put(elbow[0]-2,elbow[1]-2,rim);
  face(ink,[[-8,-7],[-5,-11],[7,-11],[11,-8],[12,6],[8,10],[-6,10],[-9,6]]);
  face(0x514954,[[-7,-7],[-4,-10],[6,-10],[9,-7],[10,6],[7,8],[-5,8],[-7,5]]);
  face(metal,[[-6,-7],[-3,-9],[5,-9],[8,-6],[8,2],[5,4],[-5,3]]);
  face(0x87716d,[[-6,-6],[-3,-8],[4,-8],[7,-5],[5,-3],[-4,-4]]);
  face(steel,[[-5,-6],[-3,-7],[4,-7],[3,-6],[-2,-5]]);
  face(0x372c31,[[-5,4],[6,5],[8,3],[8,6],[6,8],[-4,8]]);
  weapon.put(...p(2,-5),0xb6aaa3);
  return p(8,-5);
}

function drawBanner(banner, [x,y], swing) {
  const p=([a,b])=>[x+a+Math.round(b*swing),y+b];
  const face=(color,points)=>banner.poly(points.map(p),color);
  face(ink,[[-5,-2],[4,-4],[6,1],[6,9],[8,18],[9,29],[6,37],[1,35],[-2,39],[-5,35],[-4,24],[-6,13]]);
  face(clothDark,[[-4,-1],[3,-3],[5,1],[5,10],[7,18],[8,29],[5,35],[1,33],[-2,37],[-4,35],[-3,24],[-5,13]]);
  face(cloth,[[-4,0],[-1,-1],[2,2],[2,12],[4,19],[3,27],[1,34],[-1,34],[-1,25],[-1,18],[-3,11]]);
  face(clothLight,[[-4,0],[-1,1],[0,5],[-1,13],[-2,11],[-3,5]]);
  face(0x66363c,[[3,10],[5,11],[6,17],[7,26],[4,32],[4,26],[5,20]]);
  face(0x79583e,[[-4,-1],[2,0],[2,2],[-4,2]]);
  return {anchor:p([-1,1]),tip:p([-2,36]),layer:'front'};
}

const poses={
  'reload-draw': {bell:-0.24, body:0.02, crown:0, brace:[69,74], grip:[56,108], head:[32,86], bend:[-5,8], wheel:[0.15,0], flag:-0.12,
    orientation:'striker-folds-into-loading-cradle'},
  'reload-latch': {bell:-0.06, body:0, crown:0, brace:[70,76], grip:[58,108], head:[40,119], bend:[-1,-8], wheel:[0.16,0.03], flag:0.03,
    orientation:'loading-latch-closes-and-bell-centers'},
  'retreat-cant': {bell:0.14, body:0.075, crown:1, brace:[70,77], grip:[59,109], head:[32,116], bend:[-1,-4], wheel:[0.78,0.55], flag:-0.27,
    orientation:'carriage-reverses-with-front-weight-raised'},
  'retreat-set': {bell:0.04, body:-0.045, crown:0, brace:[70,78], grip:[56,108], head:[26,115], bend:[-4,-3], wheel:[1.35,1.12], flag:0.01,
    orientation:'rear-roll-settles-on-both-wheels'},
  'crown-recoil': {bell:-0.29, body:0.02, crown:1, brace:[71,74], grip:[57,109], head:[27,107], bend:[-4,-6], wheel:[0.02,0], flag:-0.1,
    hit:[51,48], orientation:'upper-bell-swings-under-roof'},
  'frame-recoil': {bell:0.12, body:0.082, crown:3, brace:[71,81], grip:[55,114], head:[39,108], bend:[-2,-7], wheel:[-0.19,-0.04], flag:-0.19,
    hit:[75,92], orientation:'central-strut-folds-into-carriage'},
  'axle-recoil': {bell:0.07, body:-0.09, crown:3, brace:[68,83], grip:[54,113], head:[24,119], bend:[-7,-6], wheel:[0.24,-0.05], flag:0.15,
    flat:3, hit:[54,130], orientation:'front-axle-compresses-on-impact'},
  'stagger-rock': {bell:-0.26, body:0.126, crown:4, brace:[73,84], grip:[59,116], head:[28,112], bend:[-5,-10], wheel:[-0.35,0.43], flag:-0.28,
    flat:2, hit:[70,118], orientation:'carriage-shifts-its-weight-across-axles'},
  'latch-break': {bell:0.1, body:-0.095, crown:4, brace:[67,85], grip:[55,116], head:[25,120], bend:[-2,-8], wheel:[-0.18,0.38], flag:0.23,
    flat:1, broken:true, hit:[82,92], orientation:'lower-shutter-latch-shears-at-the-hinge'},
  'broken-rest': {bell:0.035, body:-0.02, crown:1, brace:[69,79], grip:[57,113], head:[29,122], bend:[-3,-6], wheel:[0.03,0.33], flag:0.1,
    broken:true, orientation:'sheared-latch-remains-out-of-seat'},
};

function pose(name,spec,phase) {
  const body=plane(),weapon=plane(),banner=plane(),composed=plane();
  const stage=phase===2 ? opened : sealed;
  const sprite=phase===2 ? source.open : source.sealed;
  body.poly([[15,118],[36,112],[69,112],[93,113],[119,113],[129,120],[129,128],[117,132],[36,130],[19,129]],ink);
  body.poly([[16,118],[36,114],[70,114],[92,115],[118,114],[127,121],[127,127],[117,130],[36,128],[19,128]],leather);
  body.line(19,119,124,120,gold,3);
  body.line(18,122,122,124,oak,3);
  body.poly([[13,116],[16,110],[22,110],[25,114],[26,120],[23,124],[16,124],[13,121]],ink);
  body.poly([[14,116],[17,112],[22,112],[24,116],[24,120],[22,122],[16,122],[14,120]],gold);
  body.poly([[16,113],[21,113],[22,116],[20,118],[16,117]],bronze);
  body.line(18,114,20,114,shine);
  body.poly([[24,116],[32,110],[45,110],[48,114],[38,117],[32,122],[24,121]],oak);
  body.poly([[25,116],[32,111],[42,111],[44,113],[36,115],[30,119],[25,119]],leather);
  body.line(27,115,43,112,gold,2);
  body.line(31,123,46,121,bronze,2);
  body.put(26,121,shine);
  for (const x of [24,42,76,99,119]) {body.put(x,120,shine);body.put(x+1,122,bronze);}
  transfer(body,sprite,stage.rear,[82,109],spec.body,[0,spec.crown]);
  transfer(body,sprite,stage.roof,[64,43],spec.body,[0,spec.crown]);
  if (spec.broken) brokenShutter(body,spec.crown,phase);
  if (phase===2) {
    const lift=spec.crown;
    body.line(43,42+lift,52,39+lift,ink,5);
    body.line(51,39+lift,64,39+lift,ink,6);
    body.line(43,41+lift,52,39+lift,gold,3);
    body.line(52,38+lift,64,39+lift,leather,3);
    body.line(45,40+lift,54,38+lift,bronze);
    body.line(61,48+lift,70,52+lift,ink,8);
    body.line(62,48+lift,69,52+lift,oak,5);
    body.put(65,48+lift,bronze);
  }
  drawBracket(body,spec.brace,spec.grip,spec.broken);
  transfer(body,sprite,stage.upper,[62,47],spec.bell,[phase===2 ? 0 : 1,spec.crown]);
  if (stage.lower) transfer(body,sprite,stage.lower,[36,116],-spec.bell*0.52,[0,0]);
  const front=[54+(spec.flat?1:0),130+(spec.flat||0)];
  drawWheel(body,front,13,spec.wheel[0],spec.flat||0);
  drawWheel(body,[111,132],11,spec.wheel[1],0);
  const tip=drawHammer(weapon,spec.grip,spec.head,spec.bend);
  const flag=drawBanner(banner,[83,96+Math.min(spec.crown,4)],spec.flag);
  for (const layer of [body,banner,weapon]) transfer(composed,layer.albedo);
  return {name,pixels:Object.fromEntries(Object.entries({body,banner,weapon,composed})
    .map(([layer,buf])=>[layer,Buffer.from(buf.albedo).toString('base64')])),
  rig:{orientation:spec.orientation,phase,support_feet:[[front[0],143],[111,143]],hit:spec.hit,grip:spec.grip,
    tip,weapon_order:'front',loose_layers:{banner:flag}}};
}

process.stdout.write(JSON.stringify(Object.entries(poses).flatMap(([name,spec]) =>
  [pose(name,spec,1),pose(`phase2-${name}`,spec,2)])));
