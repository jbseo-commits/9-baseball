import { exportPose, groundLayers, line, pivot, plane, solidPoint, sources, transfer } from './motion-pixels.mjs';

const ink=0x231c25, crease=0x322329, shadow=0x432d2d, wood=0x554038, cocoa=0x694d3a;
const shell=0x79583e, edge=0x936a49, wheat=0xa67c52, gold=0xba8c5e, grain=0x756160;
const steel=0x47383b, moss=0x555a35, leafGreen=0x7a8250, bone=0xd9c5a6;
const hip=[81,114], frontPivot=[68,76], root=[113,58];
const closed=[[23,76],[27,68],[33,60],[43,54],[55,52],[72,51],[90,53],[102,59],
  [110,68],[112,76],[108,84],[101,92],[88,98],[69,99],[50,97],[39,94],[31,89],[26,82]];
const open=[[16,75],[19,66],[23,58],[30,53],[51,51],[70,51],[92,55],[103,61],[110,70],
  [112,77],[108,86],[100,94],[85,99],[68,99],[48,97],[31,92],[21,87],[17,81]];
const inner=[[55,48],[59,43],[67,40],[76,40],[84,43],[91,49],[94,56],[94,69],[95,84],[104,93],
  [106,103],[103,112],[97,121],[89,125],[79,125],[72,118],[63,114],[57,107],[54,96],[50,84],[51,71]];
const foliage=[[95,38],[101,38],[106,40],[113,44],[121,49],[122,55],[127,59],[124,64],[129,70],
  [138,78],[138,87],[132,87],[128,84],[126,93],[132,104],[138,111],[137,123],[130,117],[126,112],
  [124,120],[125,129],[118,137],[114,130],[109,123],[108,114],[104,106],[111,93],[112,83],
  [109,75],[107,69],[109,61],[102,54],[94,49]];
const foreBoot=[[49,105],[56,108],[59,114],[58,122],[52,127],[52,134],[49,140],
  [46,143],[37,143],[35,139],[41,135],[44,128],[44,119],[46,112]];
const rearBoot=[[93,110],[101,110],[109,114],[113,123],[113,130],[118,135],[122,141],
  [121,144],[106,144],[100,140],[97,135],[96,129],[92,124],[90,118]];

const poses={
  recoil:{body:[5,1,0.15],pod:[5,-5,0.15],feet:[-1,3],leaf:-0.16,gate:'spent',
    cue:'the-empty-front-gates-tilt-back-under-the-seed-burst'},
  'reload-draw':{body:[0,4,-0.05],pod:[-1,9,0.21],feet:[0,3],leaf:0.19,gate:'reseat',
    cue:'both-arms-drop-the-pod-and-the-upper-leaf-folds-over-the-rim'},
  'reload-latch':{body:[0,1,0],pod:[0,3,-0.05],feet:[-1,0],leaf:0.05,gate:'closed',
    cue:'the-front-grille-closes-as-the-load-comes-back-to-chest-height'},
  'retreat-cant':{body:[11,-3,0.19],pod:[3,-2,-0.14],feet:[6,13],leaf:0.22,gate:'closed',lift:true,
    cue:'the-back-leg-carries-the-shield-while-the-leading-knee-lifts'},
  'retreat-set':{body:[11,3,-0.10],pod:[2,3,-0.04],feet:[7,11],leaf:0.14,gate:'closed',
    cue:'the-front-heel-plants-and-the-pod-levels-out'},
  'crown-recoil':{body:[5,0,0.18],pod:[5,-6,0.20],feet:[0,1],leaf:0.27,gate:'closed',hit:[60,55],
    cue:'the-crown-leaves-fold-back-as-the-pod-pitches-up'},
  'frame-recoil':{body:[-4,7,-0.20],pod:[-2,6,-0.23],feet:[-3,5],leaf:-0.14,gate:'closed',hit:[51,79],
    cue:'the-arms-compress-under-the-grilles-and-the-shell-dips'},
  'axle-recoil':{body:[2,6,0.02],pod:[-2,4,-0.07],feet:[-9,6],leaf:0.16,gate:'closed',hit:[44,122],
    cue:'the-leading-knee-buckles-under-a-nearly-level-pod'},
  'stagger-rock':{body:[-2,7,-0.24],pod:[0,7,-0.16],feet:[-6,8],leaf:0.23,gate:'spent',hit:[58,88],
    cue:'the-heavy-front-rim-drops-and-the-leaves-roll-back'},
  'latch-break':{body:[4,6,0.05],pod:[2,5,0.16],feet:[-2,4],leaf:-0.24,gate:'cracked',hit:[79,71],
    cue:'the-left-grille-splinters-with-the-crossbar-still-supported'},
  'broken-rest':{body:[3,4,-0.04],pod:[1,6,0.025],feet:[-1,4],leaf:-0.10,gate:'cracked',
    cue:'the-damaged-opening-drops-to-a-rest-on-the-same-two-hands'},
};

function timber(image,a,b,w,mid=shell,bright=edge) {
  line(image,a,b,ink,w);
  line(image,a,b,mid,w-2);
  line(image,[a[0]-1,a[1]-1],[b[0]-1,b[1]-1],bright,1);
}

function follow(point,shift,[dx,dy,angle]) {
  const [x,y]=shift.to(point);
  return pivot(point,[x-point[0]+dx,y-point[1]+dy,angle]);
}

function drawBoot(body,shift,dx,isFront,lift) {
  const base=isFront?[45,141]:[113,141], knee=isFront?[54,114]:[104,116];
  const motion=pivot(base,[dx,lift?-9:0,isFront?dx*0.011:dx*-0.008]);
  const k=motion.to(knee),seat=shift.to(isFront?[72,109]:[93,109]);
  timber(body,seat,k,15,isFront?steel:shadow,grain);
  const shin=motion.to(isFront?[48,131]:[110,132]), heel=motion.to(isFront?[44,139]:[114,140]);
  timber(body,k,shin,10,isFront?steel:shadow,grain);
  timber(body,shin,heel,8,isFront?steel:shadow,grain);
  transfer(body,sources.idle,isFront?foreBoot:rearBoot,motion);
  if(!lift) line(body,[base[0]+dx-6,143],[base[0]+dx+5,143],ink,2);
}

function hood(body,shift) {
  const p=([x,y])=>shift.to([x,y]);
  body.poly([[54,48],[66,41],[77,43],[88,50],[95,64],[98,79],[103,99],[99,113],
    [88,122],[72,118],[63,110],[56,98],[54,84],[51,75]].map(p),ink);
  body.poly([[60,53],[65,46],[77,45],[86,49],[93,65],[91,78],[96,91],[89,105],
    [77,109],[68,105],[59,95],[58,80],[55,69]].map(p),wood);
  for(const [a,b] of [[[63,54],[57,68]],[[69,49],[75,51]],[[83,53],[88,60]],[[90,75],[95,92]],
    [[67,93],[81,96]],[[65,104],[83,108]]]) timber(body,p(a),p(b),4,cocoa,edge);
  for(const grain of [
    [[57,58],[59,52],[63,50]],[[55,74],[60,67],[62,54]],[[59,82],[65,71],[66,54]],
    [[61,91],[68,84],[69,69],[72,60],[73,49]],[[65,99],[73,94],[74,80],[76,74],[75,53]],
    [[70,102],[80,97],[81,86],[84,77],[84,62],[82,52]],[[75,104],[86,103],[91,95],[89,84]],
    [[90,61],[93,71],[95,84],[99,92]],
  ]) {
    for(let i=1;i<grain.length;i++) timber(body,p(grain[i-1]),p(grain[i]),5,cocoa,edge);
  }
  for (const [x,y] of [[59,63],[64,71],[68,77],[72,62],[75,82],[77,88],[79,58],[90,69],[93,88],[87,99]])
    body.put(...p([x,y]), wheat);
  transfer(body,sources.idle,inner,shift,closed);
}

function vines(body,loose,shift,tilt) {
  const swing=follow(root,shift,[0,0,tilt]),anchor=swing.to(root);
  transfer(loose,sources.idle,foliage,swing);
  timber(loose,anchor,swing.to([116,71]),5,moss,leafGreen);
  timber(body,shift.to([87,66]),anchor,8,shadow,cocoa);
  return {anchor,tip:solidPoint(loose,swing.to([130,112]),10),layer:'back'};
}

function emptyGate(image,[x,y],radius) {
  image.ellipse(x,y,radius,radius-1,ink);
  image.ellipse(x+1,y+1,radius-2,radius-3,crease);
  line(image,[x-radius+1,y+2],[x-radius+3,y+5],steel,1);
  line(image,[x-radius+4,y+6],[x-1,y+7],grain,1);
}

function shield(body,weapon,shift,pose) {
  const tr=follow(frontPivot,shift,pose.pod), p=tr.to;
  const openGate=pose.gate!=='closed';
  transfer(weapon,openGate?sources.release:sources.idle,openGate?open:closed,tr);
  const grip=p([46,95]), support=p([94,100]);
  const wire=p([69,93]);
  timber(weapon,grip,wire,6,wood,wheat);
  timber(weapon,wire,support,6,wood,wheat);
  const armSockets=[[53,80],[105,87]];
  for(const [i,at] of [grip,support].entries()) {
    const elbow=shift.to(i?[107,101]:[52,100]);
    timber(body,shift.to(armSockets[i]),elbow,13,steel,grain);
    timber(body,elbow,at,10,shadow,grain);
    body.ellipse(...at,4,4,ink);
    line(body,[at[0]-2,at[1]-2],[at[0]+1,at[1]-3],bone,1);
  }
  if(pose.gate==='spent' || pose.gate==='cracked') {
    for(const x of [59,83]) emptyGate(weapon,p([x,75]),9);
  }
  if(pose.gate==='cracked') {
    const a=p([20,70]), b=p([25,79]), c=p([22,85]), d=p([28,89]);
    line(weapon,a,b,ink,3); line(weapon,b,c,ink,2); line(weapon,c,d,ink,2);
    line(weapon,p([25,76]),p([33,83]),gold,1);
    line(weapon,p([23,78]),p([27,83]),shell,1);
  }
  return {grip,tip:solidPoint(weapon,p(openGate?[22,71]:[29,75]),8),
    hands:[grip,support],shaft:[grip,wire,support]};
}

function compose(name,pose) {
  const body=plane(),weapon=plane(),vinesLayer=plane(),composed=plane();
  const shift=pivot(hip,pose.body);
  drawBoot(body,shift,pose.feet[1],false,false);
  drawBoot(body,shift,pose.feet[0],true,pose.lift);
  const mantle=vines(body,vinesLayer,shift,pose.leaf);
  hood(body,shift);
  const held=shield(body,weapon,shift,pose);
  groundLayers([body,weapon,vinesLayer]);
  for(const image of [vinesLayer,body,weapon]) transfer(composed,image.albedo);
  return exportPose(name,{body,weapon,vines:vinesLayer,composed},{...held,hit:pose.hit,
    orientation:pose.cue,weapon_order:'front',loose_layers:{vines:mantle}});
}

process.stdout.write(JSON.stringify(Object.entries(poses).map(([name,pose])=>compose(name,pose))));
