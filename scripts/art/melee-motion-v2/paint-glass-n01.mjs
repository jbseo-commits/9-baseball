import {exportPose, groundLayers, line, pivot, plane, solidPoint, sources, transfer} from './motion-pixels.mjs';
import {attach, fit, parchment as p, seam} from './script-normal-motion.mjs';

const hips=[86,110], hoodRoot=[83,76], apronRoot=[81,105], cordRoot=[95,100];
const wool=0x57574a, weave=0x686756, bronze=0x79583e, rim=0xcc9d6b;
const hood=[[69,64],[74,56],[80,53],[85,51],[92,53],[96,57],[99,63],[100,69],[99,77],[94,83],
  [88,85],[81,84],[77,82],[73,78],[70,72]];
const chest=[[75,81],[79,74],[88,74],[95,78],[104,81],[109,87],[109,93],[106,99],[105,105],
  [107,110],[101,116],[95,118],[86,118],[80,116],[75,113],[73,109],[75,103],[73,95],[74,87]];
const near=[[65,117],[71,113],[77,116],[83,119],[82,125],[78,132],[76,138],[74,143],[68,143],
  [56,143],[53,141],[57,138],[61,136],[63,131],[64,123]];
const far=[[88,117],[95,114],[101,116],[105,122],[104,128],[106,135],[111,141],[110,143],[102,143],
  [97,142],[93,139],[93,133],[91,129],[89,125]];
const apron=[[77,104],[81,103],[86,104],[90,109],[88,114],[85,118],[81,120],[78,118],[74,116],
  [72,111],[74,108]];
const cord=[[91,99],[96,98],[100,101],[103,105],[103,111],[100,116],[95,118],[90,117],[88,114],
  [88,110],[90,106]];
const loaded=[[46,69],[50,65],[55,64],[60,60],[65,59],[70,61],[74,67],[77,73],[78,79],
  [76,85],[72,87],[68,90],[62,88],[56,86],[50,86],[46,83],[45,79]];
const spent=[[42,45],[46,42],[52,43],[57,46],[61,47],[65,46],[71,47],[76,49],[82,56],[86,62],[87,68],
  [82,73],[74,74],[67,72],[61,69],[56,65],[51,65],[45,64],[42,59],[42,53]];
const fore=[[85,92],[91,91],[98,91],[105,89],[109,91],[110,95],[106,100],[99,103],[92,104],[86,103],[82,99],[82,95]];
const brace=[[58,89],[63,89],[66,91],[68,95],[66,99],[61,100],[58,98],[56,94]];
const plans={
  recoil:{body:[4,-2,.17],face:[1,-1,.17],feet:[0,5],grip:[76,83],elbow:[89,94],free:[90,100],
    bank:-.19,swings:[.21,-.13],empty:true,cue:'the-empty-shutter-cants-back-over-the-shoulder'},
  'reload-draw':{body:[-3,4,-.21],face:[-3,2,-.17],feet:[-2,1],grip:[67,105],elbow:[83,103],free:[78,103],
    bank:.37,swings:[-.23,.19],empty:true,cue:'the-hollow-prism-lowers-to-meet-the-spare-shard'},
  'reload-latch':{body:[0,1,.02],face:[-1,0,-.05],feet:[0,1],grip:[66,96],elbow:[79,92],free:[82,101],
    bank:.09,swings:[.12,-.11],cue:'the-plate-shuts-over-the-loaded-shard-at-the-chest'},
  'retreat-cant':{body:[7,-3,.25],face:[0,-1,.17],feet:[4,9],grip:[76,96],elbow:[88,92],free:[89,104],
    bank:-.24,swings:[-.24,-.29],lift:true,cue:'the-prism-folds-in-and-the-front-boot-lifts'},
  'retreat-set':{body:[8,2,-.09],face:[-1,0,-.10],feet:[7,11],grip:[76,101],elbow:[88,98],free:[89,108],
    bank:.18,swings:[.16,.19],cue:'the-boot-anchors-as-the-shutter-returns-to-the-line'},
  'crown-recoil':{body:[3,2,.13],face:[4,-5,.29],feet:[0,3],grip:[70,97],elbow:[85,93],free:[89,103],
    bank:.13,swings:[.24,-.14],hit:[87,64],cue:'the-hood-rises-before-the-shoulder-prism-follows'},
  'frame-recoil':{body:[-3,6,-.25],face:[-3,2,-.17],feet:[-3,2],grip:[64,105],elbow:[78,100],free:[80,109],
    bank:.28,swings:[.23,-.28],hit:[83,95],cue:'the-prism-dips-across-the-ribs-as-the-body-folds'},
  'axle-recoil':{body:[1,5,.09],face:[0,1,-.06],feet:[-6,4],grip:[68,101],elbow:[81,98],free:[86,105],
    bank:.13,swings:[-.18,.24],hit:[67,129],cue:'the-front-knee-buckles-under-the-weight-of-the-prism'},
  'stagger-rock':{body:[-5,8,-.27],face:[-2,3,-.20],feet:[-5,5],grip:[60,112],elbow:[78,108],free:[76,116],
    bank:.39,swings:[.29,.26],hit:[79,106],cue:'the-used-shutter-pitches-down-and-the-harness-takes-the-load'},
};

function piece(layer,body,shift,{root,shape,angle,tip,back}) {
  const t=attach(root,shift,[0,0,angle]),anchor=t.to(root);
  transfer(layer,sources.idle,shape,t);
  seam(layer,anchor,t.to([root[0]+1,root[1]+5]),5,p,back?bronze:wool,back?p.gold:weave);
  seam(body,shift.to([root[0]-3,root[1]-2]),anchor,6,p);
  return {anchor,tip:solidPoint(layer,t.to(tip),7),layer:back?'back':'front'};
}

function prism(weapon,k) {
  const g=k.grip,a=k.empty?[76,66]:[67,84],m=pivot(a,[g[0]-a[0],g[1]-a[1],k.bank]);
  transfer(weapon,k.empty?sources.release:sources.idle,k.empty?spent:loaded,m);
  seam(weapon,g,m.to(k.empty?[73,65]:[64,83]),6,p,p.wood,rim);
  return {grip:g,tip:solidPoint(weapon,m.to(k.empty?[45,59]:[48,75]),9)};
}

function paint(name,k) {
  const body=plane(),weapon=plane(),flap=plane(),cordLayer=plane(),composed=plane(),shift=pivot(hips,k.body),
    face=attach(hoodRoot,shift,k.face);
  const [l,r]=k.feet,f=pivot([67,143],[l,k.lift?-5:0,l*.015]),b=pivot([101,143],[r,0,-r*.013]);
  seam(body,shift.to([78,111]),f.to([72,124]),13,p,p.fold,p.raised);
  seam(body,shift.to([93,112]),b.to([98,124]),13,p,p.wood,p.raised);
  transfer(body,sources.idle,far,b); transfer(body,sources.idle,near,f);
  line(body,b.to([96,143]),b.to([110,143]),p.ink,1);
  if(!k.lift) line(body,f.to([55,143]),f.to([72,143]),p.ink,1);
  const hem=piece(flap,body,shift,{root:apronRoot,shape:apron,angle:k.swings[1],tip:[81,117],back:false});
  const rope=piece(cordLayer,body,shift,{root:cordRoot,shape:cord,angle:k.swings[0],tip:[96,116],back:true});
  seam(body,shift.to([86,82]),shift.to([88,113]),16,p);
  transfer(body,sources.idle,chest,shift);
  const shoulder=shift.to([94,85]);
  seam(body,shoulder,k.elbow,10,p,wool,weave);
  seam(body,k.elbow,k.grip,9,p,p.wood,p.gold);
  transfer(body,sources.idle,fore,fit([[105,92],[85,99]],[k.elbow,k.grip]));
  seam(body,shift.to([81,85]),k.free,9,p,p.wood,p.tan);
  transfer(body,sources.idle,brace,pivot([62,95],[k.free[0]-62,k.free[1]-95,k.body[2]]));
  seam(body,k.grip,[k.grip[0]+1,k.grip[1]+2],6,p,p.wood,p.gold);
  seam(body,shift.to([90,86]),face.to([86,81]),8,p);
  transfer(body,sources.idle,hood,face);
  const rig=prism(weapon,k);
  groundLayers([body,weapon,flap,cordLayer]);
  for(const part of [cordLayer,body,flap,weapon]) transfer(composed,part.albedo);
  return exportPose(name,{body,weapon,hem:flap,cord:cordLayer,composed},{...rig,hit:k.hit,orientation:k.cue,
    weapon_order:'front',loose_layers:{hem,cord:rope}});
}

process.stdout.write(JSON.stringify(Object.entries(plans).map(([name,k])=>paint(name,k))));
