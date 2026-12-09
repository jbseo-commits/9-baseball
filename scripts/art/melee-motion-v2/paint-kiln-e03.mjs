import { exportPose, groundLayers, line, pivot, plane, solidPoint, sources, transfer } from './motion-pixels.mjs';

const ink=0x231c25, heat=0x4e3130, clay=0x76473d, red=0x895342, peat=0x694d3a;
const amber=0xba8c5e, orange=0xc8865a, warm=0xcc9d6b, gold=0xe0b47e, cream=0xf6d39d;
const base=[82,139], throat=[48,120], spire=[103,109], hinge=[95,117], fringe=[112,134];
const shellOutline=[[44,101],[44,90],[50,80],[57,74],[67,67],[78,62],[91,60],[104,63],[116,69],
  [123,77],[129,88],[133,101],[133,113],[128,124],[123,131],[115,135],[106,130],[100,122],
  [93,119],[89,112],[84,107],[74,105],[63,103],[55,109],[47,110]];
const footOutline=[[31,123],[46,121],[62,123],[77,127],[96,126],[112,128],[126,129],[135,133],
  [141,141],[138,144],[33,144],[30,140],[34,136],[41,132],[39,129]];
const sole=[[35,141],[47,138],[55,137],[66,139],[84,140],[103,140],[119,138],[120,143],
  [110,144],[49,144],[35,144]];
const saddleTexture=[[42,110],[46,106],[55,101],[65,100],[75,101],[84,105],[87,110],[83,115],
  [77,116],[72,119],[66,124],[61,125],[55,121],[48,116]];
const neckCompact=[[18,104],[21,99],[25,100],[29,103],[31,108],[33,107],[32,103],[34,100],[37,99],
  [42,99],[45,102],[46,108],[45,112],[51,116],[57,119],[64,122],[70,126],[74,133],[71,139],
  [61,142],[48,141],[36,137],[33,134],[36,129],[30,125],[27,122],[26,115],[22,112],[18,108]];
const neckRaised=[[12,74],[18,70],[25,72],[30,77],[35,82],[35,76],[34,73],[35,68],[39,65],
  [45,65],[51,70],[53,76],[51,80],[56,86],[62,94],[66,104],[69,117],[74,126],[73,135],
  [64,141],[51,139],[39,136],[33,138],[29,131],[37,126],[40,120],[37,109],[33,101],[27,95],
  [29,90],[34,87],[26,82],[21,83],[15,81],[12,78]];
const blankGutter=[[65,113],[72,109],[83,108],[94,109],[103,115],[110,121],[112,130],[109,137],
  [104,141],[95,141],[85,138],[75,132],[68,128],[64,121]];
const openGutter=[[80,75],[86,75],[95,79],[103,88],[108,97],[112,108],[114,117],[112,125],[109,134],
  [102,138],[92,139],[83,137],[78,132],[74,125],[73,116],[76,105],[79,97],[81,87]];
const trailing=[[111,130],[121,129],[128,132],[134,135],[140,139],[142,143],[137,144],[131,143],
  [125,142],[117,141],[110,139],[109,135]];

const poses={
  recoil:{head:[-1,-2,-0.06],shell:[5,-1,0.075],gate:[5,1,0.16],tail:-0.11,raised:true,open:true,cue:'the-empty-bore-rolls-up-before-the-soft-body-catches-it'},
  'reload-draw':{head:[-3,3,-0.12],shell:[0,-3,-0.13],gate:[2,4,-0.13],tail:0.16,open:true,cue:'the-open-lip-sags-back-to-the-hollow-of-the-shell'},
  'reload-latch':{head:[0,1,-0.04],shell:[1,1,0.04],gate:[0,1,0.03],tail:-0.09,cue:'the-ceramic-flap-seats-low-over-the-round-weight'},
  'retreat-cant':{head:[9,2,0.17],shell:[10,-3,0.14],gate:[9,-1,0.085],tail:-0.19,cue:'the-front-foot-shrinks-while-the-heavy-shell-rocks-back'},
  'retreat-set':{head:[8,2,-0.08],shell:[8,0,-0.075],gate:[7,1,-0.03],tail:0.17,cue:'the-foot-spreads-low-as-the-spiral-settles-back'},
  'crown-recoil':{head:[5,-6,0.19],shell:[0,2,-0.05],gate:[0,1,0.04],tail:0.14,raised:true,hit:[45,81],cue:'the-eyestalks-pull-away-before-the-ceramic-seat-moves'},
  'frame-recoil':{head:[-3,3,-0.14],shell:[-3,-1,-0.18],gate:[-3,4,0.14],tail:-0.14,hit:[80,111],cue:'the-saddle-folds-and-the-heavy-spiral-lags'},
  'axle-recoil':{head:[-8,5,-0.06],shell:[0,2,0.02],gate:[1,3,0.08],tail:0.26,hit:[35,133],cue:'the-front-foot-flattens-while-the-bore-stays-aligned'},
  'stagger-rock':{head:[1,5,-0.16],shell:[5,-3,0.18],gate:[3,3,0.09],tail:-0.17,raised:true,hit:[82,121],cue:'the-spiral-and-the-raised-neck-roll-in-opposite-directions'},
  'latch-break':{head:[2,4,0.065],shell:[3,0,0.115],gate:[1,3,0.20],tail:-0.20,broken:true,hit:[126,98],cue:'one-spiral-segment-shears-off-but-the-shell-stays-over-the-foot'},
  'broken-rest':{head:[1,3,0.04],shell:[2,1,0.085],gate:[2,2,0.11],tail:0.15,broken:true,cue:'the-fractured-spiral-is-still-cradled-in-the-soft-saddle'},
};

function ridge(image,a,b,width,inner=peat,edge=orange) {
  line(image,a,b,ink,width);
  line(image,a,b,inner,width-2);
  line(image,[a[0]-1,a[1]-1],[b[0]-1,b[1]-1],edge,1);
}

function collar(image,[x,y],r) {
  image.ellipse(x,y,r,r,ink);
  image.ellipse(x-1,y-1,r-1,r-2,heat);
  image.put(x-2,y-2,amber);
  image.put(x-3,y-2,warm);
}

function shellSegment(body,armor,pose) {
  const motion=pivot(spire,pose.shell), hub=motion.to([100,115]);
  const slit=pose.broken?[[120,76],[132,81],[136,106],[133,117],[127,120],[124,115],[126,107],
    [120,105],[124,97],[118,96],[123,89]]:null;
  transfer(armor,sources.idle,shellOutline,motion,slit);
  const upper=[[48,108],[59,101],[73,99],[87,101],[101,107],[112,119]].map(motion.to);
  body.poly([[42,132],[43,120],...upper,[122,132],[113,139],[99,139],[82,133],[66,131],[54,136]],ink);
  const volume=upper.map(([x,y])=>[x,y+2]);
  body.poly([[44,131],[45,120],...volume,[120,131],[112,137],[99,136],
    [81,131],[67,129],[54,134]],heat);
  body.poly([[47,126],[52,118],volume[1],volume[2],volume[3],[99,116],[109,127],[98,132],
    [85,126],[70,125],[58,130]],clay);
  line(body,volume[1],[volume[2][0],volume[2][1]+2],red,3);
  line(body,[56,123],[71,119],orange,2);
  const [sx,sy,bank]=pose.shell;
  const pad=pivot([65,116],[Math.round(sx*0.7),sy,bank*0.48]);
  transfer(body,sources.idle,saddleTexture,pad);
  ridge(body,[93,129],hub,11,clay,amber);
  collar(body,hub,6);
  if (pose.broken) {
    const notch=[[120,84],[122,89],[119,95],[124,98],[121,106],[126,111],[124,117]].map(motion.to);
    for (let i=1;i<notch.length;i++) ridge(armor,notch[i-1],notch[i],4,red,orange);
    armor.put(...notch[2],cream);
  }
  line(armor,hub,solidPoint(armor,motion.to([107,109]),6),heat,6);
  return {grip:hub,tip:solidPoint(armor,motion.to([102,80]),8),kind:'snail-shell',layer:'front',before_weapon:true};
}

function tongue(body,weapon,pose) {
  const turn=pivot(hinge,pose.gate), root=turn.to(pose.open?[110,123]:[98,121]);
  transfer(weapon,pose.open?sources.release:sources.idle,pose.open?openGutter:blankGutter,turn);
  ridge(body,[94,132],root,10,clay,warm);
  collar(body,root,5);
  if (!weapon.has(...root)) line(weapon,root,solidPoint(weapon,root,6),heat,4);
  return {grip:root,tip:solidPoint(weapon,turn.to(pose.open?[82,82]:[74,117]),10)};
}

function fringePart(body,tail,lean) {
  const swing=pivot(fringe,[0,0,lean]);
  transfer(tail,sources.idle,trailing,swing);
  ridge(body,[108,137],fringe,5,clay,warm);
  line(tail,fringe,solidPoint(tail,swing.to([119,136]),8),heat,5);
  return {anchor:fringe,tip:solidPoint(tail,swing.to([136,140]),6),layer:'back'};
}

function compose(name,pose) {
  const body=plane(),weapon=plane(),offhand=plane(),tail=plane(),composed=plane();
  transfer(body,sources.idle,footOutline,undefined,trailing);
  body.poly([[43,135],[42,125],[52,116],[67,110],[82,109],[101,113],[119,122],[127,133],
    [122,141],[93,143],[63,141]],heat);
  body.poly([[49,131],[53,122],[63,117],[75,114],[87,116],[106,123],[119,131],
    [115,136],[103,137],[88,132],[70,131],[53,137]],clay);
  line(body,[51,127],[68,121],amber,3);
  line(body,[66,135],[118,138],peat,3);
  const rag=fringePart(body,tail,pose.tail), shell=shellSegment(body,offhand,pose);
  const raised=pose.raised, neck=pivot(throat,pose.head);
  ridge(body,[63,133],neck.to([48,131]),13,peat,warm);
  transfer(body,raised?sources.release:sources.idle,raised?neckRaised:neckCompact,neck);
  if (name==='crown-recoil') for (const point of [[64,73],[65,71],[65,72]]) body.erase(...point);
  if (name==='stagger-rock') for (const point of [[46,81],[45,83]]) body.erase(...point);
  transfer(body,sources.idle,sole);
  line(body,[base[0]-13,143],[base[0]+33,143],ink,2);
  const gear=tongue(body,weapon,pose);
  groundLayers([body,weapon,offhand,tail]);
  for (const pane of [tail,body,offhand,weapon]) transfer(composed,pane.albedo);
  return exportPose(name,{body,weapon,offhand,tail,composed},{...gear,offhand:shell,hit:pose.hit,
    orientation:pose.cue,weapon_order:'front',loose_layers:{tail:rag}});
}

process.stdout.write(JSON.stringify(Object.entries(poses).map(([name,pose])=>compose(name,pose))));
