import { exportPose, groundLayers, line, pivot, plane, solidPoint, sources, transfer } from './motion-pixels.mjs';

const ink=0x231c25, hide=0x432d2d, plate=0x47383b, timber=0x554038, gray=0x645152;
const satin=0x936a49, brass=0xba8c5e, bone=0xd9c5a6, pale=0xd5ded2, olive=0x57574a;
const hip=[74,109], hood=[65,51], pack=[103,63], screen=[89,86], loop=[115,78], sash=[102,106];
const chest=[[43,66],[51,62],[58,60],[66,59],[75,58],[85,59],[92,67],[94,78],[97,90],
  [94,99],[90,108],[81,115],[70,116],[63,111],[54,106],[47,96],[42,86],[39,77]];
const head=[[51,42],[54,37],[62,35],[69,34],[75,36],[80,40],[82,45],[81,50],[77,54],
  [73,59],[65,61],[61,58],[56,55],[52,51]];
const collarWrap=[[46,59],[51,56],[57,57],[61,59],[67,58],[72,55],[79,53],[85,53],[87,57],
  [83,60],[77,64],[72,69],[66,72],[59,72],[54,70],[49,67],[46,63]];
const packOutline=[[85,36],[92,32],[95,28],[96,24],[103,25],[110,30],[115,35],[112,39],
  [108,36],[105,42],[103,47],[105,50],[112,51],[118,55],[124,59],[125,66],[122,72],[119,78],
  [111,78],[106,74],[100,74],[96,68],[92,61],[88,55],[87,50],[82,45]];
const layeredShield=[[73,70],[80,64],[88,61],[96,61],[102,64],[105,69],[107,75],[104,81],
  [108,86],[110,92],[112,98],[109,104],[100,106],[91,108],[83,108],[76,105],[74,100],
  [77,94],[76,90],[72,85],[69,80]];
const loopShape=[[112,70],[117,70],[122,72],[127,77],[129,85],[129,92],[127,98],[121,102],
  [115,100],[111,96],[110,91],[112,88],[116,92],[119,96],[123,95],[125,91],[124,83],
  [122,79],[118,76],[114,76]];
const drape=[[93,101],[99,100],[104,103],[111,106],[118,111],[122,115],[121,121],
  [115,118],[115,125],[111,127],[106,122],[102,119],[101,124],[97,124],[94,121],[90,113]];
const gauntlet=[[42,83],[46,80],[52,81],[58,84],[64,88],[66,92],[63,97],[58,100],[52,99],
  [47,96],[43,92],[40,88]];
const frontBoot=[[46,103],[54,102],[61,107],[62,114],[60,121],[59,127],[59,136],[56,143],
  [50,144],[34,144],[32,141],[34,139],[39,136],[42,132],[42,125],[40,119],[41,111]];
const rearBoot=[[89,106],[97,102],[104,104],[109,110],[110,120],[111,130],[115,138],
  [117,142],[114,144],[100,144],[95,141],[94,136],[95,131],[94,125],[89,119]];
const gateClosed=[[55,84],[61,82],[66,83],[73,85],[77,89],[77,95],[74,101],[68,106],
  [63,105],[59,101],[57,97],[55,93]];
const gateOpen=[[28,96],[33,87],[37,83],[45,82],[51,84],[57,84],[64,83],[71,84],[79,86],
  [81,91],[78,95],[71,97],[69,101],[56,102],[49,104],[44,106],[37,107],[33,104],
  [30,100],[35,100],[40,97],[40,94],[36,92],[31,94]];

const poses={
  recoil:{body:[3,1,0.105],head:[1,-2,0.12],feet:[0,3],screen:[2,0,0.16],tail:-0.13,rope:0.16,
    hands:[[58,92],[89,86]],gate:[-2,-1,-0.09],open:true,cue:'the-empty-jaws-kick-back-under-the-overlapping-panes'},
  'reload-draw':{body:[-3,5,-0.15],head:[-2,2,-0.17],feet:[-2,0],screen:[-1,3,-0.19],tail:0.22,rope:-0.18,
    hands:[[54,96],[83,92]],gate:[-3,3,-0.125],open:true,cue:'the-sleeve-drops-the-empty-jaws-below-the-front-rim'},
  'reload-latch':{body:[0,2,0.045],head:[-1,0,-0.055],feet:[0,0],screen:[-1,0,0.08],tail:-0.14,rope:0.17,
    hands:[[59,94],[88,90]],gate:[0,0,-0.08],cue:'both-pane-grooves-close-over-the-reseated-glass'},
  'retreat-cant':{body:[7,-3,0.17],head:[2,-1,0.12],feet:[4,10],screen:[2,-2,0.22],tail:-0.32,rope:-0.35,
    hands:[[63,88],[96,84]],gate:[2,-2,0.12],lift:true,cue:'the-rear-leg-takes-the-shield-load-as-the-front-boot-lifts'},
  'retreat-set':{body:[7,2,-0.075],head:[-1,1,-0.055],feet:[6,10],screen:[0,0,-0.145],tail:-0.21,rope:-0.17,
    hands:[[63,94],[95,88]],gate:[1,0,-0.06],cue:'the-panes-settle-forward-as-the-last-heel-plants'},
  'crown-recoil':{body:[4,3,0.145],head:[4,-1,0.24],feet:[0,3],screen:[1,-1,0.16],tail:0.18,rope:-0.10,
    hands:[[60,93],[91,89]],gate:[0,1,0.07],hit:[67,46],cue:'the-cap-and-the-upper-pane-cant-back-but-the-brace-is-planted'},
  'frame-recoil':{body:[-3,7,-0.19],head:[-3,3,-0.16],feet:[-3,3],screen:[-3,2,-0.22],tail:-0.26,rope:0.23,
    hands:[[53,100],[83,96]],gate:[-3,4,-0.23],hit:[78,83],cue:'the-midline-impact-folds-the-arms-behind-the-frame'},
  'axle-recoil':{body:[1,5,0.065],head:[0,1,-0.07],feet:[-10,5],screen:[1,0,0.03],tail:0.22,rope:0.11,
    hands:[[57,96],[89,91]],gate:[-1,2,-0.07],hit:[47,122],cue:'the-front-knee-folds-and-the-shield-tilts-only-slightly'},
  'stagger-rock':{body:[-4,8,-0.26],head:[-3,3,-0.175],feet:[-5,8],screen:[0,5,-0.31],tail:-0.24,rope:0.24,
    hands:[[51,103],[81,99]],gate:[-4,5,-0.22],hit:[69,95],cue:'the-top-pane-and-the-carrying-coil-roll-in-opposing-arcs'},
  'latch-break':{body:[2,6,0.09],head:[-2,1,0.07],feet:[-2,5],screen:[1,5,0.24],tail:0.16,rope:-0.21,
    hands:[[58,99],[90,96]],gate:[0,4,0.13],broken:true,hit:[94,76],cue:'the-outer-corner-chips-with-the-lower-pane-still-latched'},
  'broken-rest':{body:[3,4,0.045],head:[-1,0,-0.055],feet:[-1,3],screen:[1,4,0.19],tail:-0.13,rope:0.15,
    hands:[[61,95],[91,92]],gate:[1,2,0.11],broken:true,cue:'the-lower-pane-supports-the-cracked-upper-frame'},
};

function stud(image,[x,y],r) {
  image.ellipse(x,y,r,r,ink);
  image.ellipse(x-1,y-1,r-1,r-1,timber);
  image.put(x-1,y-2,brass);
}

function plank(image,a,b,width,base=timber,highlight=satin) {
  line(image,a,b,ink,width);
  line(image,a,b,base,width-2);
  line(image,[a[0]-1,a[1]-1],[b[0]-1,b[1]-1],highlight,1);
}

function follow(point,shift,[dx,dy,angle]) {
  const [x,y]=shift.to(point);
  return pivot(point,[x-point[0]+dx,y-point[1]+dy,angle]);
}

function boot(body,shift,dx,near,lift) {
  const point=near?[49,142]:[107,142], k=near?[54,116]:[101,114];
  const tr=pivot(point,[dx,lift?-4:0,dx*0.009]);
  plank(body,shift.to(near?[65,106]:[87,108]),tr.to(k),15,plate,gray);
  transfer(body,sources.idle,near?frontBoot:rearBoot,tr);
  if (!lift) line(body,tr.to([point[0]-7,143]),tr.to([point[0]+5,143]),ink,1);
}

function weave(body,image,shape,root,far,shift,lean) {
  const tr=follow(root,shift,[0,0,lean]), a=tr.to(root);
  transfer(image,sources.idle,shape,tr);
  plank(body,shift.to([root[0]-5,root[1]+1]),a,5,hide,satin);
  line(image,a,solidPoint(image,a,7),olive,4);
  return {anchor:a,tip:solidPoint(image,tr.to(far),7),layer:'back'};
}

function pane(body,offhand,shift,pose) {
  const tr=follow(screen,shift,pose.screen), grip=pose.hands[1];
  const crack=pose.broken?[[92,58],[104,58],[107,64],[107,74],[101,75],[98,71],[95,68],[90,68]]:null;
  transfer(offhand,sources.idle,layeredShield,tr,crack);
  if (pose.broken) {
    const [x,y]=tr.to([98,70]);
    line(offhand,[x-4,y-4],[x+1,y+2],ink,2);
    line(offhand,[x-3,y-2],[x+3,y+3],pale,1);
  }
  plank(body,shift.to([86,71]),grip,12,plate,gray);
  plank(offhand,grip,tr.to(screen),6,timber,brass);
  stud(body,grip,4);
  return {grip,tip:solidPoint(offhand,tr.to([102,98]),9),kind:'polar-shield',layer:'front',before_weapon:true};
}

function prongs(body,weapon,shift,pose) {
  const grip=pose.hands[0], tr=follow([64,93],shift,pose.gate);
  transfer(weapon,pose.open?sources.release:sources.idle,pose.open?gateOpen:gateClosed,tr);
  const point=tr.to([64,93]);
  plank(body,shift.to([49,76]),grip,13,plate,gray);
  plank(weapon,grip,point,6,timber,satin);
  stud(body,grip,4);
  return {grip,tip:solidPoint(weapon,tr.to(pose.open?[35,89]:[59,91]),8)};
}

function scarf(body,shift,cap,angle) {
  const [x,y]=cap.to([67,56]), [u,v]=shift.to([68,67]);
  body.poly([[x-5,y],[x+5,y-1],[u+8,v-4],[u+10,v+3],[u+2,v+7],[u-9,v+4],[u-12,v-1]],ink);
  body.poly([[x-3,y+1],[x+4,y+1],[u+7,v-3],[u+8,v+2],[u+2,v+5],[u-7,v+2],[u-10,v-1]],olive);
  const midpoint=[Math.round((x+u)/2),Math.round((y+v)/2)+1];
  const donor=pivot([65,62],[midpoint[0]-65,midpoint[1]-62,angle]);
  transfer(body,sources.idle,collarWrap,donor);
  line(body,[u-6,v+1],[u+2,v+2],gray,1);
}

function compose(name,pose) {
  const body=plane(),weapon=plane(),offhand=plane(),rope=plane(),hem=plane(),composed=plane();
  const shift=pivot(hip,pose.body), cap=follow(hood,shift,pose.head),[a,b]=pose.feet;
  boot(body,shift,b,false,false);
  boot(body,shift,a,true,pose.lift);
  const coil=weave(body,rope,loopShape,loop,[122,96],shift,pose.rope);
  const lap=weave(body,hem,drape,sash,[115,119],shift,pose.tail);
  const load=follow(pack,shift,[0,0,pose.body[2]*0.9]);
  plank(body,shift.to([87,69]),load.to([98,59]),11,hide,gray);
  plank(body,shift.to([91,95]),load.to([107,74]),10,hide,satin);
  transfer(body,sources.idle,packOutline,load);
  transfer(body,sources.idle,chest,shift);
  const rig=pane(body,offhand,shift,pose);
  const bare=prongs(body,weapon,shift,pose),g=bare.grip;
  transfer(body,sources.idle,gauntlet,pivot([58,91],[g[0]-58,g[1]-91,pose.body[2]]));
  stud(body,g,3);
  scarf(body,shift,cap,pose.body[2]+pose.head[2]*0.35);
  transfer(body,sources.idle,head,cap);
  groundLayers([body,weapon,offhand,rope,hem]);
  for (const layer of [rope,hem,body,offhand,weapon]) transfer(composed,layer.albedo);
  return exportPose(name,{body,weapon,offhand,rope,hem,composed},{...bare,offhand:rig,hit:pose.hit,
    orientation:pose.cue,weapon_order:'front',loose_layers:{rope:coil,hem:lap}});
}

process.stdout.write(JSON.stringify(Object.entries(poses).map(([name,pose])=>compose(name,pose))));
