import { exportPose, groundLayers, line, pivot, plane, solidPoint, sources, transfer } from './motion-pixels.mjs';

const ink=0x231c25, cloth=0x47383b, raised=0x645152, dark=0x432d2d, wood=0x554038;
const bronze=0x936a49, light=0xc2ae96, brass=0xba8c5e, gold=0xe0b47e;
const hips=[83,113], cowl=[78,76], side=[91,107], knot=[85,72], pull=[72,103];
const head=[[70,74],[72,70],[77,69],[83,68],[88,62],[90,67],[87,70],[89,73],[87,78],[84,83],
  [80,85],[76,83],[73,79],[71,79]];
const vest=[[73,86],[79,81],[85,82],[90,87],[91,92],[91,101],[94,110],[90,117],[83,120],[76,116],
  [74,111],[71,106],[73,100],[74,96],[72,91]];
const gloved=[[68,97],[74,94],[77,98],[75,103],[73,107],[70,110],[67,108],[67,104]];
const spoolShape=[[83,103],[89,101],[95,102],[99,105],[100,112],[96,117],[90,118],[85,114],[82,110]];
const drape=[[95,109],[99,111],[103,117],[105,121],[101,124],[97,120],[93,117],[93,113]];
const scarf=[[83,70],[87,69],[92,72],[96,74],[99,75],[99,78],[96,77],[92,76],[89,75],[89,79],[87,77],[85,73]];
const legNear=[[68,114],[73,110],[78,111],[81,115],[80,121],[77,127],[75,132],[76,140],[73,144],
  [65,144],[64,141],[68,139],[69,135],[69,130],[67,126],[67,120]];
const legFar=[[81,115],[87,112],[93,115],[96,120],[95,126],[94,132],[98,139],[100,143],
  [93,144],[91,141],[90,137],[88,133],[86,128],[83,126]];
const bob=[[53,103],[57,101],[61,102],[64,105],[64,111],[61,114],[56,114],[52,111],[51,107]];
const openHook=[[38,96],[44,97],[50,101],[54,103],[58,104],[59,108],[55,109],[52,111],
  [47,114],[43,115],[40,115],[40,111],[44,108],[45,106],[42,101],[38,99]];

const poses={
  recoil:{body:[2,0,0.12],head:[1,-1,0.10],step:[-2,2],hands:[[72,104],[89,102]],tool:[55,107,-0.31],wheel:0.13,wrap:0.23,hem:-0.12,empty:true,cue:'the-open-guide-twists-up-as-the-weight-clears'},
  'reload-draw':{body:[-2,3,-0.15],head:[-3,1,-0.16],step:[-2,1],hands:[[66,110],[85,109]],tool:[53,116,0.18],wheel:-0.16,wrap:-0.17,hem:0.10,cue:'the-forward-hand-scoops-the-returned-weight-under-the-hip'},
  'reload-latch':{body:[0,1,0.045],head:[0,0,-0.05],step:[0,0],hands:[[71,107],[90,108]],tool:[60,109,-0.13],wheel:0.14,wrap:0.13,hem:-0.11,cue:'the-small-drum-locks-the-slack-line-and-the-weight-comes-to-rest'},
  'retreat-cant':{body:[5,-2,0.21],head:[2,-1,0.16],step:[4,8],hands:[[76,102],[95,106]],tool:[63,107,0.26],wheel:-0.23,wrap:-0.32,hem:-0.28,lift:true,cue:'a-light-first-step-tucks-the-hanging-weight-behind-the-front-boot'},
  'retreat-set':{body:[6,2,-0.065],head:[0,0,-0.05],step:[6,9],hands:[[73,109],[95,109]],tool:[62,111,-0.14],wheel:0.18,wrap:-0.24,hem:-0.23,cue:'the-drum-sets-before-the-last-step-and-the-cloth-lags-back'},
  'crown-recoil':{body:[3,2,0.12],head:[5,-4,0.29],step:[0,2],hands:[[72,104],[93,103]],tool:[57,109,0.17],wheel:-0.10,wrap:0.35,hem:0.13,hit:[80,73],cue:'the-hair-knot-whips-back-over-a-level-drum'},
  'frame-recoil':{body:[-3,6,-0.19],head:[-4,2,-0.13],step:[-3,2],hands:[[65,110],[89,113]],tool:[54,111,-0.22],wheel:0.24,wrap:-0.18,hem:-0.28,hit:[80,99],cue:'the-hip-drum-stalls-while-the-shoulders-fold-into-the-line'},
  'axle-recoil':{body:[1,5,0.08],head:[0,0,-0.08],step:[-8,4],hands:[[70,108],[92,104]],tool:[53,112,0.11],wheel:-0.13,wrap:0.12,hem:0.25,hit:[69,129],cue:'one-knee-drops-and-the-heel-loads-before-the-line-is-raised'},
  'stagger-rock':{body:[-4,7,-0.22],head:[-2,1,-0.13],step:[-5,5],hands:[[65,114],[87,112]],tool:[48,117,0.14],wheel:0.26,wrap:-0.25,hem:0.22,hit:[83,109],cue:'the-weight-and-drum-rock-in-opposite-directions-across-the-hips'},
  'latch-break':{body:[3,6,0.09],head:[-1,0,0.06],step:[-2,4],hands:[[69,109],[93,111]],tool:[54,114,-0.23],wheel:0.31,wrap:0.21,hem:-0.22,broken:true,hit:[96,107],cue:'the-lip-of-the-side-drum-shears-and-the-pin-remains-in-place'},
  'broken-rest':{body:[2,3,0.045],head:[-1,0,-0.035],step:[-2,2],hands:[[70,107],[92,109]],tool:[56,112,0.14],wheel:0.28,wrap:-0.15,hem:0.16,broken:true,cue:'the-damaged-drum-hangs-on-its-hip-axle'},
};

function binding(image,a,b,width,base=wood,highlight=bronze) {
  line(image,a,b,ink,width);
  line(image,a,b,base,width-2);
  line(image,[a[0]-1,a[1]-1],[b[0]-1,b[1]-1],highlight,1);
}

function ring(image,[x,y],size=3) {
  image.ellipse(x,y,size,size,ink);
  image.ellipse(x-1,y-1,size-1,size-1,wood);
  image.put(x-1,y-2,brass);
}

function follow(a,shift,item) {
  const [x,y]=shift.to(a),[i,j,r]=item;
  return pivot(a,[x-a[0]+i,y-a[1]+j,r]);
}

function clothing(name,id,body,ribbon,shift,pose,arm) {
  const state=follow(id,arm||shift,[0,0,pose]);
  transfer(ribbon,sources.idle,name,state);
  const anchor=state.to(id);
  const link=solidPoint(ribbon,anchor,7);
  line(ribbon,anchor,link,cloth,3);
  const tip=solidPoint(ribbon,state.to(arm?[98,76]:[101,120]),7);
  if (arm) {
    binding(body,arm.to([80,74]),anchor,4,cloth,raised);
    line(ribbon,state.to([91,74]),tip,cloth,2);
  } else binding(body,shift.to([91,111]),anchor,5,cloth,raised);
  return {anchor,tip,layer:'back'};
}

function reel(body,device,shift,pose) {
  const motion=follow(side,shift,[0,0,pose.wheel]), grip=motion.to(side);
  transfer(device,sources.idle,spoolShape,motion,pose.broken?[[94,101],[101,102],[103,107],[99,109],[94,108]]:null);
  binding(body,shift.to([85,104]),grip,8,dark,bronze);
  ring(body,grip);
  ring(device,grip);
  if (pose.broken) {
    const lip=motion.to([95,106]);
    binding(device,lip,[lip[0]+1,lip[1]+5],3,raised,light);
  }
  return {grip,tip:solidPoint(device,motion.to([95,113]),6),kind:'reel-wheel',layer:'front'};
}

function throwWeight(weapon,pose) {
  const [x,y,angle]=pose.tool, target=[x,y],grip=pose.hands[0];
  const base=pose.empty?[46,106]:[58,106];
  const motion=pivot(base,[x-base[0],y-base[1],angle]);
  transfer(weapon,pose.empty?sources.release:sources.idle,pose.empty?openHook:bob,motion);
  const stop=target;
  const slack=[Math.round((stop[0]+grip[0])/2),Math.round((stop[1]+grip[1])/2)+5];
  binding(weapon,grip,slack,3,wood,bronze);
  binding(weapon,slack,stop,3,wood,bronze);
  ring(weapon,grip,2);
  const tip=solidPoint(weapon,motion.to(pose.empty?[42,108]:[54,106]),6);
  return {grip,tip};
}

function compose(name,pose) {
  const body=plane(),weapon=plane(),offhand=plane(),wrap=plane(),hem=plane(),composed=plane();
  const shift=pivot(hips,pose.body), face=follow(cowl,shift,pose.head);
  const [lead,rear]=pose.step;
  const f=pivot([71,142],[lead,pose.lift?-5:0,lead*0.015]);
  const b=pivot([96,142],[rear,0,rear*0.016]);
  binding(body,shift.to([78,113]),f.to([74,122]),13,cloth,raised);
  binding(body,shift.to([86,113]),b.to([89,124]),13,cloth,raised);
  transfer(body,sources.idle,legFar,b);
  transfer(body,sources.idle,legNear,f);
  line(body,b.to([92,143]),b.to([99,143]),ink,1);
  if (!pose.lift) line(body,f.to([66,143]),f.to([74,143]),ink,1);
  const crown=clothing(scarf,knot,body,wrap,shift,pose.wrap,face);
  const skirt=clothing(drape,[96,113],body,hem,shift,pose.hem);
  const rig=reel(body,offhand,shift,pose);
  const [hand,brace]=pose.hands;
  binding(body,shift.to([76,89]),hand,7,bronze,light);
  binding(body,shift.to([87,88]),brace,8,cloth,bronze);
  transfer(body,sources.idle,vest,shift);
  transfer(body,sources.idle,gloved,pivot(pull,[hand[0]-pull[0],hand[1]-pull[1],pose.body[2]]));
  ring(body,brace);
  ring(body,hand);
  body.put(hand[0]-1,hand[1]-1,gold);
  binding(body,shift.to([82,88]),face.to([82,83]),7,cloth,raised);
  transfer(body,sources.idle,head,face);
  const {grip,tip}=throwWeight(weapon,pose);
  groundLayers([body,weapon,offhand,wrap,hem]);
  for (const part of [wrap,hem,body,offhand,weapon]) transfer(composed,part.albedo);
  return exportPose(name,{body,weapon,offhand,wrap,hem,composed},{grip,tip,offhand:rig,hit:pose.hit,
    orientation:pose.cue,weapon_order:'front',loose_layers:{wrap:crown,hem:skirt}});
}

process.stdout.write(JSON.stringify(Object.entries(poses).map(([name,pose])=>compose(name,pose))));
