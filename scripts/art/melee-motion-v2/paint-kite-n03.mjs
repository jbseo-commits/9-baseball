import {exportPose,groundLayers,line,pivot,plane,solidPoint,sources,transfer} from './motion-pixels.mjs';
import {follow,kite as p,material,seam} from './kite-normal-motion.mjs';

const core=[85,106], brow=[84,75], scarfRoot=[94,71];
const hood=[[72,72],[74,66],[79,62],[84,60],[90,60],[96,62],[99,68],[101,73],[99,78],[96,83],
  [90,88],[83,88],[78,84],[73,81],[71,76]];
const shirt=[[76,84],[84,82],[94,86],[101,94],[101,101],[101,111],[97,119],[91,126],[82,124],
  [76,120],[70,119],[66,112],[69,103],[68,96],[71,89]];
const leftFabric=[[46,113],[51,108],[56,104],[62,102],[67,103],[70,108],[69,116],[65,123],
  [60,128],[53,130],[48,128],[45,124]];
const leftSpread=[[47,83],[52,79],[59,77],[64,78],[68,81],[73,83],[78,88],[79,94],[76,101],[69,105],
  [62,109],[56,108],[51,104],[48,101],[47,94]];
const rightFabric=[[104,101],[111,101],[116,104],[121,111],[124,118],[126,125],[124,132],
  [118,135],[113,132],[109,128],[105,123],[102,114]];
const scarf=[[94,65],[101,66],[106,68],[110,72],[111,76],[109,80],[106,78],[105,75],
  [100,74],[97,75],[94,73],[92,69]];
const nearBoot=[[60,116],[67,117],[70,122],[68,130],[70,137],[66,143],[57,144],[54,141],
  [58,137],[59,130],[59,124]];
const farBoot=[[96,118],[103,117],[111,122],[112,129],[110,135],[113,140],[109,144],[101,144],
  [97,142],[99,137],[98,131],[94,124]];
const launcher=[[45,82],[49,79],[54,80],[57,82],[58,87],[55,90],[51,89],[48,91],[44,88]];
const poses={
  recoil:{body:[3,-1,.09],head:[1,-2,.10],feet:[0,3],left:[59,90],right:[112,112],el:[71,92],tilt:[.19,-.10],scarf:-.13,spread:true,
    cue:'the-left-cuff-tips-as-the-long-ribbon-leaves'},
  'reload-draw':{body:[-1,5,-.17],head:[-2,2,-.14],feet:[-2,2],left:[68,107],right:[102,110],el:[72,103],tilt:[-.21,.22],scarf:.22,spread:true,
    cue:'the-two-sleeves-close-around-the-empty-launch-knot'},
  'reload-latch':{body:[1,2,-.04],head:[-1,1,-.06],feet:[0,1],left:[63,110],right:[107,112],el:[71,106],tilt:[-.03,.08],scarf:.07,
    cue:'the-short-knot-closes-with-both-wings-draped'},
  'retreat-cant':{body:[9,-2,.17],head:[-3,0,-.14],feet:[5,8],left:[69,104],right:[120,109],el:[77,103],tilt:[.13,.35],scarf:.33,lift:true,
    cue:'the-leading-claw-lifts-with-the-far-sleeve-still-down'},
  'retreat-set':{body:[8,3,-.07],head:[-2,1,-.08],feet:[5,7],left:[68,112],right:[115,116],el:[77,110],tilt:[.18,.19],scarf:.15,
    cue:'the-front-foot-lands-and-the-far-sleeve-settles'},
  'crown-recoil':{body:[4,0,.15],head:[4,-3,.23],feet:[-1,3],left:[65,109],right:[121,107],el:[76,103],tilt:[.05,-.19],scarf:-.17,hit:[88,67],
    cue:'the-hood-rolls-back-ahead-of-the-folded-fabric'},
  'frame-recoil':{body:[-2,7,-.22],head:[-3,3,-.12],feet:[-3,3],left:[59,115],right:[100,119],el:[67,111],tilt:[.27,.09],scarf:.23,hit:[76,97],
    cue:'the-forearm-fabric-falls-inward-as-the-chest-folds'},
  'axle-recoil':{body:[1,6,.07],head:[-1,1,-.08],feet:[-8,5],left:[64,110],right:[108,118],el:[73,108],tilt:[.16,-.09],scarf:.12,hit:[58,129],
    cue:'the-front-shin-slips-and-the-rear-fabric-steadies-the-silhouette'},
  'stagger-rock':{body:[-3,8,-.25],head:[-3,4,-.14],feet:[-4,6],left:[55,116],right:[111,104],el:[63,112],tilt:[-.22,.10],scarf:.26,spread:true,hit:[71,105],
    cue:'one-wing-spills-low-as-the-opposite-arm-balances'},
};

function foot(body,shift,pose,left) {
  const sole=left?[63,142]:[105,142],knee=left?[65,125]:[105,126],dx=pose.feet[left?0:1],lift=left&&pose.lift;
  const t=pivot(sole,[dx,lift?-7:0,dx*.015]),k=t.to(knee),a=shift.to(left?[73,112]:[95,113]);
  seam(body,a,k,13,p.steel,p.silver);
  material(body,sources.idle,a,k,left?[72,118]:[97,119],knee,4);
  seam(body,k,t.to([sole[0]+1,136]),8,p.bark,p.ridge);
  transfer(body,sources.idle,left?nearBoot:farBoot,t);
  if(!lift) line(body,[sole[0]+dx-5,143],[sole[0]+dx+4,143],p.ink,2);
}

function arm(body,a,b,c) {
  seam(body,a,b,11,p.steel,p.silver);
  material(body,sources.release,a,b,[87,96],[75,91],3);
  seam(body,b,c,8,p.bark,p.ridge);
  body.ellipse(...c,4,4,p.ink);
  line(body,[c[0]-2,c[1]-1],[c[0]+2,c[1]-2],p.pale,1);
}

function cloth(layer,source,shape,from,to,angle,fiber,edge,side) {
  const movement=pivot(from,[to[0]-from[0],to[1]-from[1],angle]);
  transfer(layer,source,shape,movement);
  seam(layer,to,movement.to(fiber),6,p.olive,p.flax);
  return {anchor:to,tip:solidPoint(layer,movement.to(edge),8),layer:side};
}

function compose(name,pose) {
  const body=plane(),weapon=plane(),left=plane(),right=plane(),streamer=plane(),composed=plane();
  const shift=pivot(core,pose.body),head=follow(brow,shift,pose.head),knot=follow(scarfRoot,shift,[0,0,pose.scarf]);
  foot(body,shift,pose,false);
  foot(body,shift,pose,true);
  seam(body,shift.to([85,90]),shift.to([85,117]),21,p.steel,p.silver);
  transfer(body,sources.idle,shirt,shift);
  arm(body,shift.to([77,92]),pose.el,pose.left);
  arm(body,shift.to([94,91]),shift.to([105,102]),pose.right);
  const a=cloth(left,pose.spread?sources.release:sources.idle,pose.spread?leftSpread:leftFabric,
    pose.spread?[65,86]:[63,107],pose.left,pose.tilt[0],pose.spread?[56,85]:[55,114],
    pose.spread?[53,100]:[51,124],'front');
  const b=cloth(right,sources.idle,rightFabric,[108,109],pose.right,pose.tilt[1],[116,118],[122,130],'back');
  const c=knot.to(scarfRoot),t=knot.to([110,75]);
  transfer(streamer,sources.idle,scarf,knot);
  seam(streamer,c,knot.to([101,69]),5,p.steel,p.red);
  seam(body,shift.to([89,80]),head.to([86,79]),10,p.bark,p.ridge);
  transfer(body,sources.idle,hood,head);
  seam(body,head.to([89,73]),c,5,p.steel,p.red);
  const [x,y]=pose.left,tr=pivot([52,85],[x-52,y-85,pose.tilt[0]]);
  transfer(weapon,sources.release,launcher,tr);
  seam(weapon,pose.left,tr.to([48,84]),5,p.bark,p.tan);
  groundLayers([body,weapon,left,right,streamer]);
  for(const l of [right,streamer,body,left,weapon]) transfer(composed,l.albedo);
  return exportPose(name,{body,weapon,leftWing:left,rightWing:right,streamer,composed},{
    grip:pose.left,tip:solidPoint(weapon,tr.to([47,86]),6),hit:pose.hit,orientation:pose.cue,weapon_order:'front',
    loose_layers:{leftWing:a,rightWing:b,streamer:{anchor:c,tip:solidPoint(streamer,t,7),layer:'back'}},
  });
}

process.stdout.write(JSON.stringify(Object.entries(poses).map(([id,pose])=>compose(id,pose))));
