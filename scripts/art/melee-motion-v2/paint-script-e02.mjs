import { exportPose, groundLayers, line, pivot, plane, solidPoint, sources, transfer } from './motion-pixels.mjs';

const ink=0x211a23, cloth=0x4b3a3e, dark=0x3f3036, gray=0x645055, hide=0x49352f;
const brown=0x584137, brass=0x926e59, beige=0xb19f98, paper=0xe1d0b7, pale=0xf9dfb9;
const hip=[83,103], hood=[85,38], neck=[86,52], braid=[92,57], edge=[80,91], belt=[88,81];
const face=[[73,35],[75,29],[79,25],[84,22],[90,22],[95,26],[99,30],[102,36],[100,43],[96,47],
  [91,49],[87,47],[83,45],[78,43],[75,39]];
const tunic=[[79,48],[85,45],[92,46],[96,50],[97,61],[95,70],[91,79],[93,89],[96,103],[91,111],
  [83,113],[76,109],[71,108],[69,103],[71,93],[75,85],[76,73],[76,63]];
const sleeve=[[80,50],[88,48],[91,50],[94,55],[91,62],[88,69],[83,72],[75,70],[72,66],[74,61],[78,57]];
const nearBoot=[[68,108],[74,107],[80,114],[80,121],[80,129],[79,137],[80,141],[76,144],[64,144],
  [62,142],[67,140],[70,138],[72,131],[72,125],[70,120],[68,116]];
const farBoot=[[84,108],[92,106],[99,113],[99,125],[98,130],[100,136],[103,141],[101,144],[88,144],
  [87,141],[92,138],[93,133],[91,128],[88,122],[86,117]];
const closure=[[51,40],[55,38],[61,36],[65,39],[67,45],[68,51],[71,54],[68,60],[62,61],[59,58],
  [55,55],[53,47],[51,44]];
const opened=[[35,48],[39,44],[45,43],[51,45],[56,43],[62,43],[67,46],[72,52],[73,57],[68,60],
  [62,61],[56,58],[51,58],[47,57],[41,53],[37,52]];
const tie=[[91,56],[94,57],[95,61],[96,64],[97,65],[97,71],[95,72],[95,76],[98,77],
  [100,81],[98,83],[96,79],[93,78],[92,72],[93,68],[92,65],[89,62]];
const hem=[[80,88],[86,89],[91,94],[94,99],[99,107],[103,114],[106,120],[103,123],[99,118],[94,114],
  [89,109],[89,115],[89,122],[85,124],[79,119],[76,114],[77,108],[76,101],[77,94]];
const lights=[[83,79],[87,77],[92,77],[94,80],[96,85],[96,89],[93,91],[90,89],[87,91],[83,88],[82,84]];

const poses={
  recoil:{body:[4,0,0.105],head:[2,-3,0.15],feet:[0,3],hands:[[70,55],[74,60]],folio:[-1,-2,0.19],tail:0.15,hem:-0.13,candles:-0.18,open:true,cue:'the-open-pages-kick-in-toward-the-chest-and-the-hood-rolls-back'},
  'reload-draw':{body:[-2,3,-0.15],head:[-2,2,-0.16],feet:[-2,0],hands:[[69,66],[73,70]],folio:[0,0,-0.12],tail:-0.15,hem:0.21,candles:0.25,open:true,cue:'the-reading-hand-slips-beneath-the-leaf-and-raises-the-next-page'},
  'reload-latch':{body:[0,2,0.055],head:[0,1,-0.045],feet:[0,0],hands:[[68,60],[72,65]],folio:[-1,0,0.08],tail:0.14,hem:-0.12,candles:-0.10,cue:'the-small-book-returns-to-the-upright-reading-line'},
  'retreat-cant':{body:[7,-3,0.18],head:[2,-1,0.12],feet:[6,10],hands:[[75,57],[79,64]],folio:[-2,-1,0.20],tail:-0.31,hem:-0.28,candles:-0.24,lift:true,cue:'the-narrow-front-boot-lifts-under-the-trailing-robe'},
  'retreat-set':{body:[7,2,-0.065],head:[-1,1,-0.05],feet:[7,10],hands:[[75,65],[82,67]],folio:[-2,0,-0.12],tail:-0.17,hem:-0.24,candles:-0.13,cue:'the-rear-heel-settles-and-the-folio-comes-back-to-the-midline'},
  'crown-recoil':{body:[4,4,0.115],head:[6,-4,0.32],feet:[0,2],hands:[[70,63],[76,68]],folio:[0,2,0.09],tail:0.23,hem:0.16,candles:-0.14,hit:[91,35],cue:'the-hood-whips-back-above-a-steady-book'},
  'frame-recoil':{body:[-2,7,-0.22],head:[-4,3,-0.13],feet:[-3,3],hands:[[60,69],[66,75]],folio:[0,3,-0.22],tail:-0.24,hem:-0.15,candles:0.23,open:true,hit:[82,65],cue:'the-forearms-fold-the-book-down-over-the-ribs'},
  'axle-recoil':{body:[1,5,0.045],head:[0,0,-0.08],feet:[-9,4],hands:[[68,64],[75,68]],folio:[0,1,0.08],tail:0.16,hem:0.26,candles:0.13,hit:[64,124],cue:'the-front-knee-drops-and-the-reading-level-stays-high'},
  'stagger-rock':{body:[-4,8,-0.275],head:[-4,3,-0.19],feet:[-5,7],hands:[[59,75],[65,80]],folio:[-2,1,-0.33],tail:0.24,hem:-0.24,candles:0.26,open:true,hit:[76,81],cue:'the-candle-clasps-and-book-roll-in-opposite-arcs'},
  'latch-break':{body:[3,6,0.095],head:[-1,1,-0.06],feet:[-2,4],hands:[[66,68],[73,73]],folio:[-1,0,0.28],tail:-0.20,hem:0.18,candles:-0.31,open:true,broken:true,hit:[60,61],cue:'the-folio-corner-tears-away-but-the-spine-stays-in-hand'},
  'broken-rest':{body:[2,3,0.04],head:[-1,0,-0.025],feet:[-1,3],hands:[[67,64],[72,70]],folio:[0,2,0.17],tail:0.13,hem:-0.12,candles:0.15,open:true,broken:true,cue:'the-damaged-folio-closes-partway-over-the-remaining-leaf'},
};

function stitch(image,a,b,width,base=hide,accent=brass) {
  line(image,a,b,ink,width);
  line(image,a,b,base,width-2);
  line(image,[a[0]-1,a[1]-1],[b[0]-1,b[1]-1],accent,1);
}

function follow(point,shift,[dx,dy,angle]) {
  const [u,v]=shift.to(point);
  return pivot(point,[u-point[0]+dx,v-point[1]+dy,angle]);
}

function lowerLeg(body,shift,dx,front,lift) {
  const anchor=front?[73,142]:[96,142];
  const motion=pivot(anchor,[dx,lift?-5:0,dx*0.014]);
  stitch(body,shift.to(front?[77,104]:[88,106]),motion.to(front?[74,116]:[93,117]),11,cloth,gray);
  transfer(body,sources.idle,front?nearBoot:farBoot,motion);
  if (!lift) line(body,motion.to([anchor[0]-5,143]),motion.to([anchor[0]+2,143]),ink,1);
}

function bendLayer(body,layer,area,base,tip,shift,lean,front) {
  const swing=follow(base,shift,[0,0,lean]), anchor=swing.to(base);
  transfer(layer,sources.idle,area,swing);
  stitch(body,shift.to([base[0]-3,base[1]-4]),anchor,5,cloth,gray);
  if (base===braid) {
    const turn=swing.to([94,62]);
    const hem=swing.to([95,69]);
    line(layer,anchor,turn,brown,2);
    line(layer,turn,hem,dark,2);
    line(layer,hem,swing.to(tip),brown,2);
  } else line(layer,anchor,solidPoint(layer,anchor,7),brown,3);
  return {anchor,tip:solidPoint(layer,swing.to(tip),7),layer:front?'front':'back'};
}

function folio(weapon,body,pose) {
  const [leading,grip]=pose.hands, [x,y,angle]=pose.folio;
  const base=pose.open?[65,56]:[65,54];
  const turn=pivot(base,[grip[0]-base[0]+x,grip[1]-base[1]+y,angle]);
  const rip=pose.broken?[[33,41],[43,39],[48,42],[46,48],[42,48],[41,54],[38,53],[36,51]]:null;
  transfer(weapon,pose.open?sources.release:sources.idle,pose.open?opened:closure,turn,rip);
  stitch(weapon,grip,turn.to(base),5,brown,brass);
  if (pose.broken) {
    const [x,y]=turn.to([46,48]);
    line(weapon,[x,y-3],[x+2,y+3],paper,2);
    line(weapon,[x+2,y+1],[x+4,y+4],ink,1);
  }
  for (const [x,y] of [leading,grip]) {
    body.ellipse(x,y,3,3,ink);
    body.ellipse(x-1,y-1,2,2,beige);
    body.put(x-2,y-2,pale);
  }
  return {grip,tip:solidPoint(weapon,turn.to(pose.open?[43,48]:[55,42]),9)};
}

function compose(name,pose) {
  const body=plane(),weapon=plane(),cord=plane(),robe=plane(),candles=plane(),composed=plane();
  const shift=pivot(hip,pose.body), head=follow(hood,shift,pose.head), [f,r]=pose.feet;
  lowerLeg(body,shift,r,false,false);
  lowerLeg(body,shift,f,true,pose.lift);
  const hoodTie=bendLayer(body,cord,tie,braid,[98,79],shift,pose.tail,false);
  const skirt=bendLayer(body,robe,hem,edge,[91,113],shift,pose.hem,true);
  const lamp=bendLayer(body,candles,lights,belt,[93,86],shift,pose.candles,true);
  transfer(body,sources.idle,tunic,shift);
  const [support,hold]=pose.hands;
  stitch(body,shift.to([84,54]),support,8,cloth,gray);
  stitch(body,shift.to([92,57]),hold,10,cloth,gray);
  transfer(body,sources.idle,sleeve,follow([82,58],shift,[0,0,pose.body[2]-0.1]));
  stitch(body,shift.to([88,56]),head.to(neck),7,cloth,gray);
  transfer(body,sources.idle,face,head);
  if (name==='crown-recoil') {
    for (const point of [[102,70],[102,71],[102,72],[103,69],[103,70],[103,71],[103,72],[103,73]]) body.erase(...point);
  }
  const {grip,tip}=folio(weapon,body,pose);
  groundLayers([body,weapon,cord,robe,candles]);
  for (const layer of [cord,body,robe,candles,weapon]) transfer(composed,layer.albedo);
  return exportPose(name,{body,weapon,cord,robe,candles,composed},{grip,tip,hit:pose.hit,
    orientation:pose.cue,weapon_order:'front',loose_layers:{cord:hoodTie,robe:skirt,candles:lamp}});
}

process.stdout.write(JSON.stringify(Object.entries(poses).map(([name,pose])=>compose(name,pose))));
