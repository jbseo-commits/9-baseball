import {exportPose, groundLayers, line, pivot, plane, solidPoint, sources, transfer} from './motion-pixels.mjs';
import {attach, fit, leather as p, seam} from './script-normal-motion.mjs';

const waist=[80,111], neck=[79,83], mantleRoot=[95,87];
const pale=0xe1d0b7, grain=0xa8846b;
const hood=[[48,71],[51,66],[58,61],[63,58],[75,55],[86,57],[93,61],[97,66],[89,77],
  [86,82],[82,87],[75,89],[69,87],[62,85],[58,81],[55,75]];
const collar=[[61,82],[67,84],[73,85],[78,86],[83,84],[91,81],[97,83],
  [100,86],[97,90],[91,93],[84,96],[78,99],[71,98],[65,95],[60,91]];
const jacket=[[59,105],[60,96],[67,91],[74,89],[81,84],[89,82],[97,84],[103,89],[108,97],
  [108,106],[106,115],[102,124],[98,128],[91,130],[82,129],[74,128],[65,124],[59,119]];
const pouch=[[58,109],[64,109],[73,111],[82,112],[90,111],[93,116],[91,123],[83,127],
  [74,126],[67,122],[60,119],[58,115]];
const ring=[[83,104],[86,103],[90,104],[93,106],[93,110],[90,114],[86,114],[84,111]];
const cloth=[[92,85],[101,86],[108,90],[115,91],[118,96],[118,101],[121,104],[123,112],
  [120,115],[123,120],[121,125],[116,126],[112,122],[108,115],[107,108],[109,103],[104,95],[97,92]];
const front=[[49,123],[55,120],[62,121],[66,124],[67,129],[64,136],[63,142],[57,144],[44,144],
  [43,140],[48,137],[50,131],[48,128]];
const rear=[[85,125],[94,122],[102,123],[106,128],[105,133],[109,140],[108,144],[101,144],
  [94,143],[92,139],[92,133],[88,130]];
const sleeve=[[79,87],[88,84],[97,88],[103,94],[104,99],[102,103],[98,105],[93,104],
  [91,99],[91,96],[87,94],[83,95],[80,92]];
const fists=[[43,104],[46,101],[52,100],[57,101],[60,104],[60,108],[57,112],[53,114],
  [48,114],[45,110]];
const opening=[[37,95],[42,94],[46,96],[48,94],[51,95],[52,97],[58,97],[60,100],
  [60,103],[56,106],[53,107],[51,110],[46,110],[44,108],[43,105],[39,103]];
const plans={
  recoil:{torso:[4,-1,.18],hood:[0,-1,.16],hips:[0,3],throw:[50,99,.17],grasp:[99,116,.1],cloth:.22,open:true,
    cue:'the-palm-opens-and-the-weight-rolls-onto-the-rear-boot'},
  'reload-draw':{torso:[-2,6,-.24],hood:[-2,3,-.19],hips:[-2,2],throw:[70,118,-.6],grasp:[94,111,-.22],cloth:-.20,
    cue:'the-throwing-hand-sinks-into-the-waist-pouch'},
  'reload-latch':{torso:[0,2,-.05],hood:[0,1,-.06],hips:[0,1],throw:[61,107,.06],grasp:[98,112,.10],cloth:.12,
    cue:'the-thumb-closes-over-the-next-nail-at-belly-height'},
  'retreat-cant':{torso:[7,-2,.23],hood:[1,-1,.14],hips:[4,9],throw:[63,104,.21],grasp:[103,116,.15],cloth:-.25,lift:true,
    cue:'the-near-boot-leaves-the-floor-as-both-hands-protect-the-pouch'},
  'retreat-set':{torso:[8,3,-.08],hood:[-1,0,-.13],hips:[6,11],throw:[64,110,-.18],grasp:[104,118,.04],cloth:.18,
    cue:'the-front-heel-lands-and-the-throwing-hand-resets-by-the-pouch'},
  'crown-recoil':{torso:[3,-1,.12],hood:[4,-5,.25],hips:[0,3],throw:[56,107,.19],grasp:[102,121,.15],cloth:.23,
    hit:[78,66],cue:'the-hood-folds-back-and-the-hands-keep-the-pouch-under-the-ribs'},
  'frame-recoil':{torso:[-4,6,-.25],hood:[-2,1,-.23],hips:[-3,3],throw:[54,117,-.28],grasp:[97,121,-.24],cloth:-.23,
    hit:[76,108],cue:'the-shoulder-folds-over-the-pouch-and-the-thumb-tightens'},
  'axle-recoil':{torso:[1,6,.07],hood:[0,1,-.09],hips:[-7,5],throw:[55,109,.18],grasp:[101,121,.17],cloth:.29,
    hit:[54,136],cue:'the-front-knee-sinks-and-the-back-boot-stops-the-drop'},
  'stagger-rock':{torso:[-6,8,-.28],hood:[-1,2,-.25],hips:[-6,6],throw:[50,117,-.25],grasp:[96,124,-.22],cloth:.27,open:true,
    hit:[77,126],cue:'the-pouch-falls-as-the-open-hand-rolls-below-the-shoulder'},
};

function paintHand(body,shoulder,[x,y,angle],open) {
  const source=open?sources.release:sources.idle,from=open?[54,101]:[53,107];
  const m=pivot(from,[x-from[0],y-from[1],angle]),wrist=m.to(open?[57,101]:[58,105]);
  seam(body,shoulder,wrist,10,p,p.wood,p.tan);
  transfer(body,sources.idle,sleeve,fit([[89,90],[99,101]],[shoulder,wrist]));
  transfer(body,source,open?opening:fists,m);
  seam(body,wrist,m.to(open?[55,101]:[56,105]),6,p,p.wood,grain);
}

function paint(name,k) {
  const body=plane(),weapon=plane(),mantle=plane(),composed=plane(),shift=pivot(waist,k.torso),head=attach(neck,shift,k.hood);
  const [l,r]=k.hips,f=pivot([54,142],[l,k.lift?-6:0,l*.012]),b=pivot([98,142],[r,0,-r*.013]);
  seam(body,shift.to([68,119]),f.to([59,128]),17,p,p.wood,p.tan);
  seam(body,shift.to([94,119]),b.to([97,129]),17,p);
  transfer(body,sources.idle,rear,b);transfer(body,sources.idle,front,f);
  line(body,b.to([94,143]),b.to([106,143]),p.ink,1);
  if(!k.lift) line(body,f.to([46,143]),f.to([61,143]),p.ink,1);
  const d=attach(mantleRoot,shift,[0,0,k.cloth]),anchor=d.to(mantleRoot);
  transfer(mantle,sources.idle,cloth,d);
  seam(mantle,anchor,d.to([101,90]),6,p,p.wood,p.raised);
  seam(body,shift.to([89,85]),anchor,9,p,p.fold,p.raised);
  transfer(body,sources.idle,jacket,shift,ring);
  transfer(body,sources.idle,pouch,shift);
  const g=shift.to([88,111]);
  seam(body,shift.to([85,113]),g,8,p,p.wood,p.tan);
  const grow=shift.to([89,106]);
  transfer(weapon,sources.idle,ring,shift);
  seam(weapon,g,grow,5,p,p.wood,grain);
  line(weapon,shift.to([85,106]),shift.to([87,106]),pale,1);
  if(k.open) paintHand(body,shift.to([68,92]),k.throw,true);
  else paintHand(body,shift.to([67,93]),k.throw,false);
  paintHand(body,shift.to([99,96]),k.grasp,false);
  const collarBase=shift.to([79,96]),collarTop=head.to([78,85]);
  seam(body,collarBase,collarTop,13,p,p.fold,p.raised);
  transfer(body,sources.idle,collar,fit([[79,96],[78,85]],[collarBase,collarTop]));
  transfer(body,sources.idle,hood,head);
  groundLayers([body,weapon,mantle]);
  for(const l of [mantle,body,weapon]) transfer(composed,l.albedo);
  return exportPose(name,{body,weapon,mantle,composed},{grip:g,tip:solidPoint(weapon,grow,5),hit:k.hit,
    orientation:k.cue,weapon_order:'front',loose_layers:{mantle:{anchor,tip:solidPoint(mantle,d.to([120,121]),8),layer:'back'}}});
}

process.stdout.write(JSON.stringify(Object.entries(plans).map(([id,k])=>paint(id,k))));
