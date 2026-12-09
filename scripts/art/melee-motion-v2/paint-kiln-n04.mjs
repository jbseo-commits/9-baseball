import {exportPose, groundLayers, line, pivot, plane, solidPoint, sources, transfer} from './motion-pixels.mjs';
import {clay as p, fit, follow, seam} from './kiln-normal-motion.mjs';

const core=[85,110], headRoot=[75,89], apronRoot=[80,116], tieRoot=[96,103];
const face=[[58,86],[63,83],[67,80],[69,75],[72,73],[77,74],[80,78],[83,81],[85,80],[89,82],
  [88,86],[86,91],[85,94],[82,95],[80,99],[74,97],[71,94],[66,94],[63,92],[58,90]];
const ear=[[72,81],[72,74],[69,71],[69,68],[73,66],[77,68],[79,71],[79,75],[77,79]];
const jacket=[[73,93],[78,90],[85,90],[90,94],[93,99],[94,104],[93,110],[98,114],[96,119],
  [91,122],[85,123],[80,123],[76,121],[72,117],[72,111],[69,107],[70,102]];
const pot=[[81,72],[87,68],[94,68],[101,71],[106,75],[109,81],[112,87],[112,94],[109,99],
  [104,104],[99,106],[93,104],[90,99],[87,93],[83,87],[80,82]];
const front=[[59,127],[61,121],[65,117],[72,117],[76,120],[76,124],[72,128],[71,132],[69,137],
  [68,142],[63,143],[55,143],[53,141],[57,138],[58,133]];
const back=[[88,121],[93,115],[101,117],[103,123],[101,130],[104,136],[108,139],[108,142],[103,143],
  [99,143],[96,140],[95,134],[92,130],[89,127]];
const cloth=[[74,117],[78,114],[82,114],[87,116],[89,120],[87,124],[84,130],[82,132],[79,129],
  [76,131],[73,128],[73,122]];
const tie=[[95,101],[99,101],[103,105],[105,109],[104,114],[101,117],[98,115],[96,111],[94,108]];
const fore=[[67,95],[74,94],[81,94],[87,94],[88,97],[84,100],[78,101],[72,103],[65,104],[58,104],
  [56,102],[56,99],[60,98],[64,97]];
const free=[[67,106],[72,106],[76,108],[76,112],[73,115],[68,115],[66,112],[66,109]];
const tool=[[50,104],[50,99],[54,95],[58,93],[62,93],[68,95],[74,98],[78,101],[78,105],
  [73,108],[67,110],[65,114],[60,116],[54,114],[51,110]];
const empty=[[43,91],[43,86],[46,82],[49,80],[53,80],[58,81],[64,84],[67,88],[68,92],[64,97],
  [58,98],[54,100],[49,98],[45,96]];
const keys={
  recoil:{body:[4,-2,.17],head:[1,-1,.16],feet:[0,4],grip:[72,97],brace:[78,103],elbow:[83,99],
    cup:-.27,swings:[-.21,.19],empty:true,cue:'the-empty-pot-rises-off-the-line-as-both-arms-catch-the-recoil'},
  'reload-draw':{body:[-3,5,-.18],head:[-2,2,-.12],feet:[-3,1],grip:[66,112],brace:[72,114],elbow:[78,106],
    cup:.29,swings:[.22,-.24],empty:true,cue:'the-open-rim-lowers-and-the-thumb-reaches-for-the-clay-piece'},
  'reload-latch':{body:[1,2,-.03],head:[-1,0,-.05],feet:[0,1],grip:[71,107],brace:[77,109],elbow:[81,102],
    cup:.04,swings:[-.13,.12],cue:'the-loaded-jar-seats-at-the-waist-before-it-tilts-forward'},
  'retreat-cant':{body:[7,-3,.22],head:[1,-1,.10],feet:[4,9],grip:[79,106],brace:[84,110],elbow:[91,100],
    cup:-.38,swings:[-.25,-.28],lift:true,cue:'the-front-foot-lifts-as-the-jar-is-pulled-under-the-shoulder'},
  'retreat-set':{body:[8,2,-.09],head:[-1,1,-.12],feet:[7,12],grip:[80,110],brace:[85,112],elbow:[92,104],
    cup:.20,swings:[.22,.14],cue:'the-front-foot-lands-and-the-vessel-reaches-out-again'},
  'crown-recoil':{body:[3,1,.12],head:[3,-5,.30],feet:[0,2],grip:[75,108],brace:[81,111],elbow:[86,103],
    cup:.13,swings:[.12,.27],hit:[76,77],cue:'the-pot-ears-cant-back-as-the-rear-vessel-holds-its-strap'},
  'frame-recoil':{body:[-3,5,-.21],head:[-3,2,-.14],feet:[-2,3],grip:[67,112],brace:[75,112],elbow:[81,109],
    cup:.22,swings:[.30,-.22],hit:[83,102],cue:'the-belly-folds-and-the-jar-tilts-across-the-front-knee'},
  'axle-recoil':{body:[0,5,.08],head:[0,2,-.12],feet:[-6,4],grip:[72,114],brace:[80,116],elbow:[84,109],
    cup:.20,swings:[-.18,.27],hit:[64,129],cue:'the-leading-knee-folds-under-the-full-weight-of-the-vessels'},
  'stagger-rock':{body:[-4,7,-.25],head:[-3,3,-.20],feet:[-5,5],grip:[61,115],brace:[69,119],elbow:[78,109],
    cup:.37,swings:[.31,.24],hit:[79,110],cue:'the-front-vessel-drops-and-the-back-pot-lags-the-shoulders'},
};

function flap(layer,body,shift,{origin,angle,tip,shape,side}) {
  const pose=follow(origin,shift,[0,0,angle]),anchor=pose.to(origin);
  transfer(layer,sources.idle,shape,pose);
  seam(layer,anchor,pose.to([origin[0]-1,origin[1]+4]),5,p.leather,p.ochre);
  seam(body,shift.to([origin[0]-3,origin[1]-3]),anchor,7,p.shadow,p.tan);
  return {anchor,tip:solidPoint(layer,pose.to(tip),7),layer:side};
}

function jar(weapon,k) {
  const g=k.grip, root=k.empty?[62,92]:[72,104], [x,y]=g;
  const move=pivot(root,[x-root[0],y-root[1],k.cup]);
  transfer(weapon,k.empty?sources.release:sources.idle,k.empty?empty:tool,move);
  seam(weapon,g,move.to(k.empty?[57,92]:[66,105]),7,p.burnt,p.ochre);
  return {grip:g,tip:solidPoint(weapon,move.to(k.empty?[45,90]:[51,105]),8)};
}

function paint(name,k) {
  const body=plane(),weapon=plane(),apron=plane(),strap=plane(),composed=plane(), shift=pivot(core,k.body),
    head=follow(headRoot,shift,k.head);
  const [left,right]=k.feet, planted=pivot([62,143],[left,k.lift?-6:0,left*.015]),
    heel=pivot([103,143],[right,0,right*.015]);
  seam(body,shift.to([79,116]),planted.to([68,124]),13,p.shadow,p.tan);
  seam(body,shift.to([89,117]),heel.to([97,126]),13,p.burnt,p.fired);
  transfer(body,sources.idle,back,heel);
  transfer(body,sources.idle,front,planted);
  line(body,heel.to([99,143]),heel.to([107,143]),p.ink,1);
  if(!k.lift) line(body,planted.to([54,143]),planted.to([66,143]),p.ink,1);
  const strapRig=flap(strap,body,shift,{origin:tieRoot,angle:k.swings[0],tip:[101,115],shape:tie,side:'back'});
  const apronRig=flap(apron,body,shift,{origin:apronRoot,angle:k.swings[1],tip:[82,130],shape:cloth,side:'front'});
  seam(body,shift.to([84,94]),shift.to([84,115]),18,p.shadow,p.fired);
  transfer(body,sources.idle,jacket,shift);
  const heavy=follow([94,85],shift,[1,0,k.body[2]*.5]);
  seam(body,shift.to([87,104]),heavy.to([96,94]),11,p.burnt,p.ochre);
  transfer(body,sources.idle,pot,heavy);
  seam(body,shift.to([80,97]),head.to([78,91]),9,p.outer,p.ochre);
  transfer(body,sources.idle,ear,head);
  transfer(body,sources.idle,face,head);
  const shoulder=shift.to([87,96]);
  seam(body,shoulder,k.elbow,9,p.outer,p.ochre);
  seam(body,k.elbow,k.grip,8,p.tan,p.bone);
  transfer(body,sources.release,fore,fit([[86,97],[59,101]],[shoulder,k.grip]));
  seam(body,shift.to([76,98]),k.brace,7,p.outer,p.ochre);
  transfer(body,sources.idle,free,pivot([71,111],[k.brace[0]-71,k.brace[1]-111,k.body[2]]));
  body.ellipse(...k.grip,3,3,p.ink);
  line(body,[k.grip[0]-2,k.grip[1]-1],[k.grip[0]+2,k.grip[1]-1],p.bone,1);
  const rig=jar(weapon,k);
  groundLayers([body,weapon,apron,strap]);
  for(const pane of [strap,body,apron,weapon]) transfer(composed,pane.albedo);
  return exportPose(name,{body,weapon,apron,strap,composed},{...rig,hit:k.hit,orientation:k.cue,
    weapon_order:'front',loose_layers:{apron:apronRig,strap:strapRig}});
}

process.stdout.write(JSON.stringify(Object.entries(keys).map(([id,k])=>paint(id,k))));
