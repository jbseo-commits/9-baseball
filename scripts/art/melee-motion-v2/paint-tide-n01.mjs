import {exportPose, groundLayers, line, pivot, plane, solidPoint, sources, transfer} from './motion-pixels.mjs';
import {attach, parchment as p, seam} from './script-normal-motion.mjs';

const c=[84,122], wool=0x57574a, edge=0x686756, hide=0x756160, stone=0x87716d;
const sack=[[50,115],[51,104],[53,95],[57,85],[64,80],[72,76],[78,73],[82,70],[88,71],[96,75],
  [104,80],[110,87],[114,95],[116,104],[115,113],[111,122],[104,130],[93,135],[82,135],[73,132],
  [65,128],[58,124],[53,119]];
const lining=[[64,92],[69,88],[74,87],[80,88],[84,93],[87,99],[88,106],[87,114],
  [84,121],[78,125],[71,123],[65,118],[62,111],[63,104]];
const knot=[[70,70],[68,65],[70,63],[76,63],[81,65],[86,65],[93,63],[99,63],[100,66],[98,71],
  [94,76],[88,80],[80,79],[74,75]];
const cloth=[[80,78],[88,75],[99,77],[106,81],[113,84],[119,88],[124,92],[125,96],[120,96],
  [119,102],[123,108],[121,114],[126,119],[124,124],[122,127],[117,125],[112,120],[109,114],
  [106,108],[102,103],[93,99],[88,94],[82,89],[77,84]];
const front=[[51,126],[55,122],[61,121],[67,124],[68,130],[65,136],[62,141],[57,143],[48,143],[45,141],[46,138],[48,134]];
const rear=[[103,124],[109,120],[114,122],[118,125],[121,132],[124,137],[127,139],[125,143],[116,143],
  [110,142],[108,138],[108,133],[105,129]];
const nozzle=[[36,107],[39,103],[43,100],[50,97],[55,94],[61,94],[66,98],[67,103],[64,110],[59,112],
  [54,111],[48,110],[44,112],[42,116],[40,119],[36,119],[35,115]];
const spent=[[30,112],[33,108],[39,105],[45,103],[51,102],[55,103],[59,106],[61,110],[58,114],[53,115],
  [47,114],[42,114],[38,115],[35,119],[31,121],[28,119]];
const keys={
  recoil:{body:[4,2,.11],squash:[1.12,.73],feet:[0,3],g:[54,114],neck:.12,wind:.23,empty:true,
    cue:'the-bag-deflates-and-the-toes-widen-after-the-bubble-leaves'},
  'reload-draw':{body:[-3,4,-.17],squash:[1.09,.83],feet:[-3,2],g:[54,111],neck:.22,wind:-.23,empty:true,
    cue:'the-tucked-nozzle-drops-to-draw-air-and-the-back-boot-anchors'},
  'reload-latch':{body:[0,1,-.04],squash:[.99,.98],feet:[0,1],g:[59,105],neck:-.10,wind:.12,
    cue:'the-bag-swells-back-and-the-opening-stands-at-belly-height'},
  'retreat-cant':{body:[8,-2,.21],squash:[.94,1.03],feet:[4,9],g:[66,102],neck:-.21,wind:-.26,lift:true,
    cue:'the-sack-rolls-over-the-back-foot-as-the-front-toe-lifts'},
  'retreat-set':{body:[8,2,-.085],squash:[1.04,.94],feet:[7,10],g:[65,109],neck:.13,wind:.21,
    cue:'the-front-toe-plants-and-the-neck-settles-forward'},
  'crown-recoil':{body:[3,0,.14],squash:[.96,1.02],feet:[0,3],g:[62,104],neck:-.15,wind:.26,
    hit:[87,75],cue:'the-tied-lip-pitches-back-while-the-nozzle-remains-aligned'},
  'frame-recoil':{body:[-4,5,-.24],squash:[1.10,.89],feet:[-3,3],g:[53,114],neck:.19,wind:-.24,
    hit:[74,105],cue:'the-belly-folds-across-the-belt-under-the-low-opening'},
  'axle-recoil':{body:[1,5,.06],squash:[1.07,.92],feet:[-6,4],g:[59,112],neck:.12,wind:.26,
    hit:[53,133],cue:'one-boot-splays-as-the-heavy-bag-sinks'},
  'stagger-rock':{body:[-4,7,-.25],squash:[1.13,.85],feet:[-5,5],g:[47,118],neck:.23,wind:.28,empty:true,
    hit:[74,119],cue:'the-bottom-folds-spread-before-the-emptied-nozzle-is-raised'},
};

function deform(plan) {
  const t=pivot(c,plan.body),[sx,sy]=plan.squash;
  return {to([x,y]) {return t.to([c[0]+(x-c[0])*sx,c[1]+(y-c[1])*sy]);},
    from(x,y) {const [u,v]=t.from(x,y);return [Math.round(c[0]+(u-c[0])/sx),Math.round(c[1]+(v-c[1])/sy)];}};
}

function paint(name,k) {
  const body=plane(),weapon=plane(),mantle=plane(),composed=plane(),shift=deform(k);
  const [dx,dy]=k.feet,f=pivot([55,142],[dx,k.lift?-5:0,dx*.016]),b=pivot([118,142],[dy,0,-dy*.014]);
  seam(body,shift.to([65,122]),f.to([59,132]),12,p,p.wood,p.tan);
  seam(body,shift.to([102,121]),b.to([115,132]),13,p,p.wood,p.tan);
  transfer(body,sources.idle,rear,b);transfer(body,sources.idle,front,f);
  line(body,b.to([113,143]),b.to([124,143]),p.ink,1);
  if(!k.lift) line(body,f.to([46,143]),f.to([58,143]),p.ink,1);
  const belly=[[52,112],[57,97],[65,86],[76,78],[91,76],[103,83],[112,95],[115,107],[111,119],[104,128],[92,132],[78,133],[64,128]];
  body.poly(belly.map(shift.to),p.fold);
  const liningWarp={from(x,y) {
    const [u,v]=shift.from(x,y);
    return [u-22,v+2];
  }};
  transfer(body,sources.idle,lining,liningWarp);
  const edgeFold=[[89,79],[99,85],[109,94],[113,104],[111,115],[105,123],[95,129]].map(shift.to);
  for(let i=1;i<edgeFold.length;i++) line(body,edgeFold[i-1],edgeFold[i],p.wood,3);
  line(body,shift.to([69,122]),shift.to([90,128]),hide,3);
  transfer(body,sources.idle,sack,shift,cloth);
  const collar=attach([86,74],shift,[0,0,k.body[2]*.65]);
  seam(body,shift.to([86,83]),collar.to([86,74]),10,p,p.wood,stone);
  transfer(body,sources.idle,knot,collar);
  const d=attach([84,79],shift,[0,0,k.wind]),anchor=d.to([84,79]);
  transfer(mantle,sources.idle,cloth,d);
  seam(mantle,anchor,d.to([93,83]),5,p,wool,edge);
  seam(body,shift.to([87,83]),anchor,6,p,wool,edge);
  const g=k.g,a=k.empty?[55,110]:[60,105],m=pivot(a,[g[0]-a[0],g[1]-a[1],k.neck]);
  seam(body,shift.to([64,106]),g,9,p,p.wood,p.tan);
  transfer(weapon,k.empty?sources.release:sources.idle,k.empty?spent:nozzle,m);
  seam(weapon,g,m.to(k.empty?[51,109]:[56,104]),5,p,p.wood,p.tan);
  groundLayers([body,weapon,mantle]);
  for(const l of [body,mantle,weapon]) transfer(composed,l.albedo);
  return exportPose(name,{body,weapon,mantle,composed},{
    grip:g,tip:solidPoint(weapon,m.to(k.empty?[31,117]:[37,115]),8),hit:k.hit,
    orientation:k.cue,weapon_order:'front',loose_layers:{mantle:{anchor,tip:solidPoint(mantle,d.to([123,121]),8),layer:'front'}},
  });
}

process.stdout.write(JSON.stringify(Object.entries(keys).map(([id,k])=>paint(id,k))));
