import {exportPose,groundLayers,line,pivot,plane,solidPoint,sources,transfer} from './motion-pixels.mjs';
import {follow,kite as p,material,seam} from './kite-normal-motion.mjs';

const core=[80,106], collar=[80,81], wingRoot=[91,93], sashRoot=[83,107];
const hood=[[66,81],[67,75],[70,70],[76,67],[82,66],[87,67],[89,70],[89,76],[87,82],[84,87],
  [79,88],[74,86],[70,83],[67,83]];
const vest=[[72,85],[79,82],[86,84],[91,88],[92,96],[89,104],[90,112],[87,119],[81,120],[77,117],
  [72,120],[68,115],[67,109],[69,102],[68,97],[69,91]];
const wing=[[88,84],[91,80],[96,78],[99,77],[100,83],[98,89],[98,96],[96,101],[93,108],[90,112],
  [87,109],[88,104],[87,99],[87,91]];
const trailing=[[80,106],[85,106],[89,109],[91,115],[90,120],[94,125],[93,130],[88,128],[86,124],
  [84,127],[81,125],[79,121],[77,118]];
const collarLap=[[75,83],[80,81],[86,83],[89,87],[87,91],[82,94],[77,92],[73,89]];
const leftBoot=[[69,118],[74,118],[77,122],[75,130],[74,137],[74,142],[69,144],[64,143],[63,141],
  [67,138],[68,133],[67,128]];
const rightBoot=[[79,117],[83,117],[87,122],[86,129],[86,133],[88,140],[86,144],[81,144],
  [78,142],[80,139],[80,133],[79,126]];
const lock=[[66,102],[68,99],[73,98],[77,99],[79,103],[77,106],[73,107],[69,105],[66,105]];
const poses={
  recoil:{tr:[3,-1,.13],head:[1,-2,.10],feet:[-2,3],g:[59,98],el:[71,103],free:[92,98],wing:-.21,sash:.08,
    cue:'the-empty-launch-knot-pitches-over-the-front-hand'},
  'reload-draw':{tr:[-1,5,-.18],head:[-2,2,-.12],feet:[-1,2],g:[68,111],el:[73,106],free:[70,102],wing:.28,sash:.18,
    cue:'both-hands-wrap-the-closed-knot-below-the-small-hood'},
  'reload-latch':{tr:[1,2,-.04],head:[0,0,-.06],feet:[0,1],g:[67,104],el:[75,105],free:[77,103],wing:.09,sash:-.08,
    cue:'the-knot-seats-and-the-offhand-comes-clear'},
  'retreat-cant':{tr:[9,-2,.18],head:[-3,0,-.15],feet:[5,9],g:[75,97],el:[82,103],free:[101,99],wing:.32,sash:.30,lift:true,
    cue:'the-forefoot-lifts-while-the-lopsided-wing-drops-into-the-backstep'},
  'retreat-set':{tr:[8,4,-.09],head:[0,1,-.07],feet:[4,8],g:[74,108],el:[80,108],free:[92,104],wing:.17,sash:.14,
    cue:'the-heel-replants-and-the-shoulder-wing-stays-folded'},
  'crown-recoil':{tr:[4,0,.16],head:[4,-3,.24],feet:[-1,2],g:[67,106],el:[76,105],free:[92,99],wing:-.19,sash:.12,hit:[85,74],
    cue:'the-hood-tips-back-before-the-wing-can-catch-up'},
  'frame-recoil':{tr:[-2,7,-.23],head:[-3,2,-.12],feet:[-3,3],g:[62,113],el:[69,111],free:[76,108],wing:.21,sash:.24,hit:[74,97],
    cue:'the-torso-folds-around-the-closed-knot'},
  'axle-recoil':{tr:[1,6,.06],head:[-1,0,-.09],feet:[-8,5],g:[67,107],el:[76,108],free:[87,109],wing:.12,sash:-.09,hit:[63,132],
    cue:'the-front-shin-slips-while-the-knot-stays-at-the-waist'},
  'stagger-rock':{tr:[-3,8,-.27],head:[-3,3,-.15],feet:[-5,7],g:[58,116],el:[68,112],free:[89,101],wing:.33,sash:.25,hit:[73,107],
    cue:'the-offhand-counterbalances-a-deeper-knee-bend'},
};

function leg(body,shift,pose,front) {
  const sole=front?[70,142]:[84,142],knee=front?[72,126]:[84,125],dx=pose.feet[front?0:1],lift=front&&pose.lift;
  const t=pivot(sole,[dx,lift?-6:0,dx*.021]),k=t.to(knee),a=shift.to(front?[75,116]:[84,115]);
  seam(body,a,k,8,p.steel,p.silver);
  material(body,sources.idle,a,k,front?[72,118]:[83,118],knee,2.6);
  seam(body,k,t.to([sole[0]+1,138]),6,p.bark,p.ridge);
  transfer(body,sources.idle,front?leftBoot:rightBoot,t);
  if(!lift) line(body,[sole[0]+dx-4,143],[sole[0]+dx+4,143],p.ink,2);
}

function arm(body,a,b,c) {
  seam(body,a,b,8,p.steel,p.silver);
  material(body,sources.release,a,b,[74,87],[68,93],2.8);
  seam(body,b,c,7,p.bark,p.ridge);
  material(body,sources.release,b,c,[63,93],[51,88],2.3);
  const [x,y]=c;
  body.ellipse(x,y,3,3,p.ink);
  line(body,[x-2,y-1],[x+1,y-1],p.pale,1);
}

function compose(name,pose) {
  const body=plane(),weapon=plane(),sail=plane(),tail=plane(),composed=plane();
  const s=pivot(core,pose.tr),head=follow(collar,s,pose.head);
  for(const front of [false,true]) leg(body,s,pose,front);
  seam(body,s.to([79,91]),s.to([80,115]),15,p.steel,p.silver);
  transfer(body,sources.idle,vest,s);
  const wingMotion=follow(wingRoot,s,[0,0,pose.wing]),w=wingMotion.to(wingRoot);
  transfer(sail,sources.idle,wing,wingMotion);
  seam(sail,w,wingMotion.to([96,87]),5,p.moss,p.light);
  seam(body,s.to([84,89]),w,7,p.bark,p.ridge);
  const hem=follow(sashRoot,s,[0,0,pose.sash]),a=hem.to(sashRoot);
  transfer(tail,sources.idle,trailing,hem);
  seam(tail,a,hem.to([87,116]),4,p.steel,p.silver);
  seam(body,s.to([80,104]),a,6,p.bark,p.ridge);
  arm(body,s.to([84,92]),s.to([89,100]),pose.free);
  arm(body,s.to([76,91]),pose.el,pose.g);
  const [x,y]=pose.g,clip=pivot([73,102],[x-73,y-102,pose.tr[2]]);
  transfer(weapon,sources.idle,lock,clip);
  seam(weapon,pose.g,clip.to([69,103]),5,p.umber,p.tan);
  transfer(body,sources.idle,collarLap,s);
  seam(body,s.to([82,90]),head.to([80,83]),7,p.bark,p.ridge);
  transfer(body,sources.idle,hood,head);
  groundLayers([body,weapon,sail,tail]);
  for(const l of [sail,tail,body,weapon]) transfer(composed,l.albedo);
  return exportPose(name,{body,weapon,sail,tail,composed},{
    grip:pose.g,tip:solidPoint(weapon,clip.to([69,103]),5),hit:pose.hit,orientation:pose.cue,weapon_order:'front',
    loose_layers:{sail:{anchor:w,tip:solidPoint(sail,wingMotion.to([98,80]),7),layer:'back'},
      tail:{anchor:a,tip:solidPoint(tail,hem.to([91,125]),7),layer:'back'}},
  });
}

process.stdout.write(JSON.stringify(Object.entries(poses).map(([name,pose])=>compose(name,pose))));
