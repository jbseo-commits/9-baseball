import { exportPose, line, pivot, plane, solidPoint, sources, transfer } from './motion-pixels.mjs';

const ink=0x231c25, leather=0x432d2d, charcoal=0x47383b, rough=0x645152, purple=0x756160;
const wood=0x554038, bronze=0x936a49, worn=0x79583e, brass=0xba8c5e, edge=0xe0b47e;
const shade=0x373932, olive=0x57574a, taupe=0x9b827a, flax=0xc2ae96, linen=0xd9c5a6;
const waist=[84,99], harness=[85,63], hood=[70,68], satchel=[98,80], tether=[65,91], tent=[83,58];
const canopy=[[41,46],[47,39],[54,31],[65,26],[78,22],[93,23],[108,27],[119,34],
  [127,44],[127,58],[119,61],[110,58],[105,56],[99,56],[91,61],[87,60],[85,58],[80,59],
  [76,58],[72,55],[67,56],[62,59],[56,56],[53,57],[45,55],[42,53]];
const cowl=[[62,67],[64,62],[69,58],[74,59],[79,64],[79,68],[76,73],[73,75],[66,74],[63,71]];
const coat=[[65,75],[75,71],[83,72],[90,75],[95,80],[96,89],[94,97],[88,103],[80,106],
  [73,102],[69,96],[65,94],[63,87]];
const bags=[[85,61],[94,63],[104,66],[111,71],[113,81],[110,95],[108,100],[102,106],[97,106],
  [92,101],[92,95],[89,89],[86,82],[85,75]];
const waistCloth=[[82,94],[89,93],[97,96],[101,103],[103,111],[100,113],[95,109],[90,106],[91,111],
  [88,114],[85,108],[80,106],[79,102]];
const greave=[[67,100],[74,99],[80,104],[80,109],[77,114],[71,117],[66,113],[65,108]];

const poses={
  recoil:{body:[1,3,0.065],cap:[2,-2,0.08],head:[-1,0,-0.075],bag:0.10,rag:0.12,
    hand:[67,94],winch:[65,99],knees:[[70,109,73,125],[87,112,88,126]],cord:3,cue:'the-shackle-drops-and-the-pack-compresses-under-its-weight'},
  'reload-draw':{body:[-2,4,-0.15],cap:[-3,-3,-0.12],head:[-3,2,-0.16],bag:0.10,rag:-0.18,
    hand:[67,99],winch:[67,102],knees:[[68,109,69,123],[85,113,86,128]],cord:-3,cue:'the-carrier-reaches-below-the-hip-to-wind-the-hook-back'},
  'reload-latch':{body:[0,2,0.055],cap:[0,-1,0.06],head:[-2,0,-0.045],bag:-0.08,rag:0.15,
    hand:[66,85],winch:[65,88],knees:[[70,106,72,122],[85,112,86,126]],cord:0,cue:'the-shackle-latches-at-the-front-loop'},
  'retreat-cant':{body:[6,-2,0.16],cap:[7,-4,0.17],head:[-1,-1,0.08],bag:0.16,rag:-0.28,
    hand:[73,79],winch:[72,82],knees:[[81,102,86,114],[92,106,100,123]],cord:-7,cue:'a-heavy-pack-leads-the-body-under-the-backward-canopy-bank'},
  'retreat-set':{body:[7,2,-0.08],cap:[5,0,-0.13],head:[-1,1,-0.06],bag:-0.13,rag:-0.17,
    hand:[75,83],winch:[75,86],knees:[[80,109,81,126],[94,108,101,126]],cord:3,cue:'a-loaded-leg-unfurls-and-the-suspension-slackens'},
  'crown-recoil':{body:[3,4,0.14],cap:[6,1,0.28],head:[5,0,0.28],bag:-0.09,rag:0.15,
    hand:[70,86],winch:[68,89],knees:[[76,112,79,126],[88,113,92,130]],cord:4,hit:[74,64],cue:'the-hood-recoils-and-the-near-rim-drops'},
  'frame-recoil':{body:[2,8,-0.18],cap:[-4,4,-0.19],head:[-5,2,-0.17],bag:0.23,rag:-0.21,
    hand:[63,97],winch:[63,101],knees:[[69,115,69,130],[90,117,94,132]],cord:-4,hit:[78,86],cue:'the-carrying-harness-twists-while-the-pack-holds-its-line'},
  'axle-recoil':{body:[1,4,0.055],cap:[0,2,0.06],head:[0,1,0.03],bag:-0.07,rag:0.3,
    hand:[67,88],winch:[66,91],knees:[[66,115,62,132],[92,110,96,124]],cord:3,hit:[65,116],cue:'the-lower-knee-slips-while-the-other-leg-braces'},
  'stagger-rock':{body:[-3,7,-0.24],cap:[2,5,0.27],head:[-2,5,-0.15],bag:0.26,rag:-0.28,
    hand:[58,101],winch:[57,104],knees:[[62,115,62,130],[90,117,93,135]],cord:-5,hit:[79,90],cue:'the-heavy-pack-and-the-domed-sail-roll-in-opposite-directions'},
  'latch-break':{body:[1,8,0.09],cap:[0,9,0.23],head:[-2,1,-0.06],bag:0.18,rag:0.11,broken:true,
    hand:[64,97],winch:[62,100],knees:[[69,116,68,132],[90,118,93,135]],cord:4,hit:[105,66],cue:'the-outboard-rib-breaks-and-the-rim-hangs-from-the-last-line'},
  'broken-rest':{body:[2,5,0.04],cap:[0,5,0.18],head:[-2,0,-0.04],bag:0.12,rag:-0.13,broken:true,
    hand:[67,94],winch:[66,96],knees:[[72,114,72,130],[91,115,92,133]],cord:3,cue:'the-slack-panel-stays-caught-on-the-harness'},
};

function strap(image,a,b,width,base=leather,highlight=worn) {
  line(image,a,b,ink,width);
  line(image,a,b,base,width-2);
  line(image,[a[0]-1,a[1]-1],[b[0]-1,b[1]-1],highlight,1);
}

function buckle(image,[x,y],size=4) {
  image.ellipse(x,y,size,size,ink);
  image.ellipse(x-1,y-1,size-1,size-1,wood);
  image.put(x-1,y-2,brass);
  image.put(x-2,y-1,bronze);
}

function follows(p,body,angle) {
  const [x,y]=body.to(p);
  return pivot(p,[x-p[0],y-p[1],angle]);
}

function paddedLeg(body,from,leg,near) {
  const [x,y,tx,ty]=leg, kneecap=[x,y],boot=[tx,ty];
  strap(body,from,kneecap,near?17:15,charcoal,purple);
  strap(body,kneecap,boot,8,leather,rough);
  line(body,[tx-3,ty+1],[tx+3,ty-1],ink,5);
  line(body,[tx-3,ty],[tx+2,ty-1],wood,3);
  body.put(tx-2,ty-2,bronze);
}

function strapCell(body,cloth,shift,angle) {
  const base=[88,99], transform=follows(base,shift,angle), anchor=transform.to(base);
  transfer(cloth,sources.idle,waistCloth,transform);
  line(cloth,anchor,solidPoint(cloth,transform.to([91,101]),6),shade,5);
  strap(body,shift.to([83,96]),anchor,5);
  return {anchor,tip:solidPoint(cloth,transform.to([97,107]),6),layer:'back'};
}

function fly(body,sail,shift,pose) {
  const turn=pivot(tent,pose.cap), a=turn.to(tent), h=shift.to(harness);
  const rip=pose.broken?[[108,25],[130,34],[132,60],[121,62],[114,59],[111,53],[106,49]]:null;
  transfer(sail,sources.idle,canopy,turn,rip);
  const roots=[turn.to([45,52]),turn.to([122,55])];
  if (pose.broken) {
    const [x,y]=turn.to([109,48]);
    const hang=[[x-3,y],[x,y-5],[x+5,y-1],[x+8,y+5],[x+10,y+12],[x+7,y+17],[x+4,y+9],
      [x+1,y+12],[x-1,y+7],[x-5,y+6]];
    sail.poly(hang,ink);
    sail.poly([[x-2,y],[x,y-3],[x+4,y],[x+7,y+8],[x+7,y+13],[x+4,y+7],[x+1,y+8]],taupe);
    line(sail,[x,y-2],[x+5,y+5],flax,2);
    roots[1]=[x+7,y+12];
  }
  strap(body,h,[a[0],a[1]+1],7,wood,bronze);
  strap(body,h,shift.to([93,74]),7,leather,worn);
  line(sail,a,solidPoint(sail,turn.to([82,54]),7),shade,4);
  const join=shift.to([84,64]);
  buckle(body,join,3);
  for (const root of roots) {
    const rim=solidPoint(sail,root,8);
    const drapeY=Math.max(root[1]+10,join[1]+3);
    const rib=[[rim[0],rim[1]], [Math.round((3*rim[0]+join[0])/4),drapeY-3],
      [Math.round((rim[0]+join[0])/2)+pose.cord,drapeY],
      [Math.round((rim[0]+3*join[0])/4),drapeY-2], join];
    for (let i=1;i<rib.length;i++) {
      line(sail,rib[i-1],rib[i],ink,2);
      line(sail,rib[i-1],rib[i],i<=2?wood:bronze,1);
    }
    sail.put(...rib[2],worn);
  }
  return {anchor:a,tip:solidPoint(sail,turn.to([51,41]),9),layer:'back'};
}

function beltLine(body,rope,shift,wind) {
  const anchor=shift.to([76,89]);
  const [x,y]=anchor, knee=[x-3,y+10], tip=[x-5+wind,y+19];
  strap(body,shift.to([78,85]),anchor,5);
  line(rope,anchor,knee,ink,3);
  line(rope,knee,tip,ink,3);
  line(rope,anchor,knee,wood,1);
  line(rope,knee,tip,bronze,1);
  rope.put(tip[0],tip[1]-1,worn);
  return {anchor,tip,layer:'back'};
}

function weight(weapon,grip,a,open) {
  strap(weapon,grip,a,5,wood,bronze);
  const [x,y]=a;
  const seated=[[x-2,y-5],[x+2,y-5],[x+4,y-1],[x+3,y+5],[x-2,y+6],[x-5,y+2],[x-5,y-2]];
  weapon.poly(seated,ink);
  weapon.poly([[x-2,y-3],[x+1,y-3],[x+2,y],[x+2,y+4],[x-2,y+4],[x-4,y+1]],charcoal);
  line(weapon,[x-3,y-1],[x-1,y-3],edge,2);
  line(weapon,[x-2,y+4],[x+2,y+3],worn,1);
  if (open) {
    const tip=[x+2,y+9];
    strap(weapon,[x+1,y+3],tip,3,wood,bronze);
    return tip;
  }
  return [x-4,y+1];
}

function compose(name,pose) {
  const body=plane(),weapon=plane(),sail=plane(),ropes=plane(),hem=plane(),composed=plane();
  const shift=pivot(waist,pose.body);
  paddedLeg(body,shift.to([86,100]),pose.knees[1],false);
  paddedLeg(body,shift.to([75,100]),pose.knees[0],true);
  const [kx,ky]=pose.knees[0];
  transfer(body,sources.idle,greave,pivot([73,108],[kx-73,ky-108,pose.body[2]]));
  const flight=fly(body,sail,shift,pose), rag=strapCell(body,hem,shift,pose.rag);
  const cord=beltLine(body,ropes,shift,pose.cord);
  transfer(body,sources.idle,bags,follows(satchel,shift,pose.bag));
  strap(body,shift.to([78,80]),pose.hand,10,charcoal,rough);
  transfer(body,sources.idle,coat,shift);
  strap(body,shift.to([74,77]),shift.to(hood),9,charcoal,rough);
  const neck=shift.to(hood);
  transfer(body,sources.idle,cowl,pivot(hood,[neck[0]-hood[0]+pose.head[0],neck[1]-hood[1]+pose.head[1],pose.head[2]]));
  strap(body,pose.hand,pose.winch,7,charcoal,purple);
  buckle(body,pose.winch,3);
  buckle(body,shift.to(tether));
  const grip=pose.winch;
  const bucklePosition=name==='recoil'?[grip[0]-2,grip[1]+7]:[grip[0]-5,grip[1]+3];
  const tip=weight(weapon,grip,bucklePosition,name==='reload-draw'||name==='recoil');
  for (const pane of [sail,ropes,hem,body,weapon]) transfer(composed,pane.albedo);
  return exportPose(name,{body,weapon,sail,ropes,hem,composed},{grip,tip,hit:pose.hit,orientation:pose.cue,
    weapon_order:'front',loose_layers:{sail:flight,ropes:cord,hem:rag}});
}

process.stdout.write(JSON.stringify(Object.entries(poses).map(([name,pose])=>compose(name,pose))));
