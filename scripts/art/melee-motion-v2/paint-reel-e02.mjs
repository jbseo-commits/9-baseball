import { exportPose, groundLayers, line, pivot, plane, solidPoint, sources, transfer } from './motion-pixels.mjs';

const ink=0x231c25, ash=0x47383b, leather=0x432d2d, wood=0x554038;
const dull=0x645152, light=0xab9787, brass=0xba8c5e, bronze=0x936a49, flax=0xc2ae96;
const hub=[102,105], head=[79,61], crank=[56,78], ring=[120,94];
const jaw=[[71,58],[74,55],[80,54],[85,55],[89,58],[88,64],[85,70],[79,72],[74,69],[73,65],[70,65]];
const torso=[[89,62],[96,60],[103,63],[108,67],[111,75],[114,81],[117,92],[116,101],
  [111,111],[104,120],[93,126],[85,121],[83,115],[82,104],[83,92],[87,82]];
const sleeve=[[86,78],[91,76],[100,75],[103,79],[102,84],[98,89],[95,94],[89,98],[85,96],[81,92],[82,85]];
const arm=[[73,92],[81,89],[89,93],[91,99],[87,103],[81,107],[76,109],[70,107],[69,104],[70,99]];
const palm=[[48,74],[54,71],[59,72],[62,75],[61,80],[60,83],[54,85],[50,81]];
const thumbLever=[[50,72],[55,72],[57,74],[56,76],[54,76],[53,80],[52,81],[51,79],[51,74]];
const controlSleeve=[[57,68],[67,68],[73,65],[78,63],[81,65],[83,70],[81,75],[77,77],
  [72,80],[66,81],[60,79],[58,76]];
const frontLeg=[[96,114],[101,112],[107,115],[110,121],[109,127],[112,132],[111,142],[104,144],
  [96,144],[94,141],[96,136],[96,132],[92,126],[92,120]];
const backLeg=[[111,114],[120,111],[128,117],[131,126],[133,134],[136,140],[136,144],[124,144],
  [120,140],[119,133],[115,128],[111,125]];
const coat=[[107,96],[115,96],[121,102],[121,107],[123,113],[120,117],[118,117],[113,114],[108,111],[103,106]];
const looping=[[117,92],[123,91],[128,95],[131,99],[132,106],[135,112],[132,115],[128,115],
  [123,111],[121,107],[118,102],[116,98]];
const chassis=[[23,113],[30,110],[42,109],[58,109],[69,108],[71,114],[65,119],[59,121],
  [56,126],[51,127],[46,124],[39,125],[35,121],[24,121]];
const barrelEmpty=[[23,105],[29,105],[36,108],[46,108],[57,109],[66,108],[71,113],[73,118],
  [68,122],[62,123],[57,124],[49,123],[40,121],[33,123],[25,122],[22,118],[22,112]];
const trestle=[[45,119],[54,118],[62,120],[70,124],[77,132],[84,138],[88,143],[77,144],[71,138],
  [62,130],[56,129],[48,137],[47,142],[39,144],[29,144],[29,140],[35,136],[39,128]];
const hook=[[12,113],[17,109],[24,104],[30,104],[29,109],[24,113],[33,114],[33,118],[24,119],
  [27,122],[31,126],[28,128],[23,124],[17,121],[12,118]];

const poses={
  recoil:{body:[3,-1,0.12],head:[2,-3,0.16],feet:[0,3],control:[52,75],hold:[75,107],gun:[2,-2,0.06],rope:0.15,coat:-0.12,empty:true,cue:'the-empty-housing-returns-into-its-wooden-seat'},
  'reload-draw':{body:[-3,5,-0.18],head:[-3,2,-0.18],feet:[-1,1],control:[59,97],hold:[71,110],gun:[0,1,0.02],rope:-0.18,coat:0.15,empty:true,cue:'the-left-hand-brings-the-returned-anchor-up-to-the-guide'},
  'reload-latch':{body:[-1,3,-0.08],head:[-2,1,-0.08],feet:[0,0],control:[57,89],hold:[73,108],gun:[0,0,0],rope:0.14,coat:0.08,cue:'a-short-push-seats-the-anchor-under-the-braced-forearm'},
  'retreat-cant':{body:[7,-2,0.17],head:[3,-1,0.10],feet:[3,9],control:[60,79],hold:[80,101],gun:[5,-3,-0.13],rope:-0.41,coat:-0.31,lift:true,cue:'the-rear-leg-pulls-the-heavy-sled-out-of-the-lane'},
  'retreat-set':{body:[8,2,0.04],head:[0,1,-0.03],feet:[6,10],control:[59,78],hold:[80,110],gun:[9,-1,0.04],rope:-0.22,coat:-0.21,cue:'the-sled-and-rear-boot-set-down-before-the-front-knee'},
  'crown-recoil':{body:[3,3,0.15],head:[6,-4,0.29],feet:[0,3],control:[54,78],hold:[75,108],gun:[0,0,0],rope:0.34,coat:0.16,hit:[85,59],cue:'the-neck-rolls-back-over-the-vest-and-the-sled-stays-planted'},
  'frame-recoil':{body:[-1,7,-0.16],head:[-4,3,-0.17],feet:[-2,3],control:[59,89],hold:[70,111],gun:[0,1,0.02],rope:-0.22,coat:-0.20,hit:[91,92],cue:'the-midsection-folds-into-the-braced-launcher'},
  'axle-recoil':{body:[2,4,0.09],head:[0,-1,-0.05],feet:[-8,6],control:[54,82],hold:[74,107],gun:[0,0,0],rope:0.24,coat:0.21,hit:[101,126],cue:'the-front-greave-falls-low-as-the-back-boot-braces'},
  'stagger-rock':{body:[-3,8,-0.22],head:[-3,2,-0.12],feet:[-4,7],control:[57,91],hold:[70,109],gun:[-1,2,-0.04],rope:0.33,coat:-0.12,hit:[88,106],cue:'the-wide-body-leans-across-the-sled-with-the-stirrup-load'},
  'latch-break':{body:[2,6,0.12],head:[-2,2,0.07],feet:[0,6],control:[53,88],hold:[75,112],gun:[2,4,0.15],rope:-0.22,coat:0.12,broken:true,hit:[61,117],cue:'the-front-brace-fails-and-the-tube-drops-onto-the-runner'},
  'broken-rest':{body:[3,4,0.065],head:[-1,1,-0.07],feet:[1,4],control:[56,85],hold:[77,112],gun:[3,3,0.11],rope:0.18,coat:0.18,broken:true,cue:'the-loose-tube-stays-cradled-and-the-hook-is-out-of-battery'},
};

function edgeLine(p,a,b,width,body=wood,edge=bronze) {
  line(p,a,b,ink,width);
  line(p,a,b,body,width-2);
  line(p,[a[0]-1,a[1]-1],[b[0]-1,b[1]-1],edge,1);
}

function joint(point,shift,turn) {
  const [x,y]=shift.to(point);
  return pivot(point,[x-point[0],y-point[1],turn]);
}

function controlArm(body, shoulder, hand) {
  const [sx,sy]=shoulder,[hx,hy]=hand;
  const sourceBase=[76,71], sourceEnd=[56,73];
  const ux=hx-sx,uy=hy-sy,dstLength=Math.hypot(ux,uy);
  const vx=sourceEnd[0]-sourceBase[0],vy=sourceEnd[1]-sourceBase[1],srcLength=Math.hypot(vx,vy);
  edgeLine(body,shoulder,hand,11,ash,dull);
  transfer(body,sources.open,controlSleeve,{
    from(x,y) {
      const along=((x-sx)*ux+(y-sy)*uy)/(dstLength*dstLength);
      const across=(-(x-sx)*uy+(y-sy)*ux)/dstLength;
      return [Math.round(sourceBase[0]+along*vx-across*vy/srcLength),
        Math.round(sourceBase[1]+along*vy+across*vx/srcLength)];
    },
  });
}

function beltGear(body,rope,hem,shift,pose) {
  const swing=joint(ring,shift,pose.rope);
  const fold=joint([108,99],shift,pose.coat);
  transfer(rope,sources.closed,looping,swing);
  transfer(hem,sources.closed,coat,fold);
  const coilAnchor=swing.to(ring), hemAnchor=fold.to([108,99]);
  edgeLine(body,shift.to([111,91]),coilAnchor,6,leather,brass);
  edgeLine(body,shift.to([104,97]),hemAnchor,6,leather,bronze);
  line(rope,coilAnchor,solidPoint(rope,swing.to([123,97]),5),wood,4);
  line(hem,hemAnchor,solidPoint(hem,fold.to([111,102]),6),ash,4);
  return {rope:{anchor:coilAnchor,tip:solidPoint(rope,swing.to([128,108]),6),layer:'back'},
    hem:{anchor:hemAnchor,tip:solidPoint(hem,fold.to([116,111]),6),layer:'back'}};
}

function bracedWeapon(weapon,pose) {
  const a=pivot([58,118],pose.gun), stand=pivot([58,143],[pose.gun[0],0,0]);
  const grip=pose.hold, loaded=!pose.empty&&!pose.broken;
  transfer(weapon,sources.closed,trestle,stand);
  const collar=a.to([59,119]), baseGrip=stand.to([59,126]);
  edgeLine(weapon,baseGrip,collar,10,ash,dull);
  transfer(weapon,loaded?sources.closed:sources.open,loaded?chassis:barrelEmpty,a);
  if (loaded) transfer(weapon,sources.closed,hook,a);
  if (pose.broken) {
    const p=a.to([32,113]);
    line(weapon,p,[p[0]+3,p[1]+7],ink,2);
    line(weapon,[p[0]+2,p[1]],[p[0]+4,p[1]+5],dull,1);
  }
  edgeLine(weapon,collar,grip,6,wood,bronze);
  const plug=pivot(crank,[pose.control[0]-crank[0],pose.control[1]-crank[1],pose.gun[2]]);
  const terminal=plug.to([54,81]);
  const mid=[terminal[0]-5,Math.round((terminal[1]+collar[1])/2)];
  edgeLine(weapon,terminal,mid,3,wood,dull);
  edgeLine(weapon,mid,collar,3,wood,dull);
  transfer(weapon,sources.closed,thumbLever,plug);
  line(weapon,plug.to([53,77]),terminal,wood,2);
  return {grip,tip:solidPoint(weapon,a.to(loaded?[14,114]:[25,113]),6)};
}

function compose(name,pose) {
  const body=plane(),weapon=plane(),rope=plane(),hem=plane(),composed=plane();
  const shift=pivot(hub,pose.body);
  const [f,r]=pose.feet;
  const bootBase=[103+f,140], backBase=[128+r,140];
  edgeLine(body,shift.to([107,110]),bootBase,15,leather,dull);
  edgeLine(body,shift.to([120,110]),backBase,14,leather,dull);
  transfer(body,sources.closed,frontLeg,pivot([102,141],[f,pose.lift?-4:0,f*0.006]));
  transfer(body,sources.closed,backLeg,pivot([128,142],[r,0,r*0.008]));
  line(body,[124+r,143],[132+r,143],ink,1);
  const parts=beltGear(body,rope,hem,shift,pose);
  transfer(body,sources.closed,torso,shift);
  const wrist=[pose.hold[0]+5,pose.hold[1]-3], sleeveAt=joint([94,82],shift,pose.body[2]);
  edgeLine(body,shift.to([96,79]),wrist,18,ash,dull);
  transfer(body,sources.closed,sleeve,sleeveAt);
  transfer(body,sources.closed,arm,pivot([76,103],[wrist[0]-76,wrist[1]-103,pose.body[2]-0.03]));
  controlArm(body,shift.to([80,77]),pose.control);
  transfer(body,sources.closed,palm,pivot(crank,[pose.control[0]-crank[0],pose.control[1]-crank[1],0]));
  body.ellipse(...pose.hold,4,4,ink);
  body.ellipse(pose.hold[0]-1,pose.hold[1]-1,3,3,bronze);
  body.put(pose.hold[0]-2,pose.hold[1]-2,flax);
  const n=shift.to(head);
  edgeLine(body,shift.to([92,73]),[n[0]+4,n[1]+3],12,leather,dull);
  transfer(body,sources.closed,jaw,pivot(head,[n[0]-head[0]+pose.head[0],n[1]-head[1]+pose.head[1],pose.head[2]]));
  const {grip,tip}=bracedWeapon(weapon,pose);
  groundLayers([body,weapon,rope,hem]);
  for (const part of [rope,hem,body,weapon]) transfer(composed,part.albedo);
  return exportPose(name,{body,weapon,rope,hem,composed},{grip,tip,hit:pose.hit,orientation:pose.cue,
    weapon_order:'front',loose_layers:parts});
}

process.stdout.write(JSON.stringify(Object.entries(poses).map(([name,pose])=>compose(name,pose))));
