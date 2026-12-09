import {exportPose, groundLayers, line, pivot, plane, solidPoint, sources, transfer} from './motion-pixels.mjs';
import {attach, fit, parchment as p, seam} from './script-normal-motion.mjs';

const hips=[81,113], headRoot=[71,75], capeRoot=[87,83], hemRoot=[90,111], wool=0x57574a, green=0x45463a;
const helm=[[54,69],[59,65],[65,63],[72,63],[78,66],[81,69],[84,73],[81,76],[81,80],[77,83],
  [72,86],[66,84],[62,81],[58,78],[55,75],[53,73]];
const torso=[[67,84],[73,79],[81,79],[89,82],[93,88],[94,95],[95,104],[94,111],[91,117],[86,121],
  [80,119],[74,116],[69,112],[68,107],[67,101],[65,94]];
const front=[[59,118],[63,114],[69,112],[76,115],[79,120],[78,125],[75,128],[71,133],[69,141],[65,143],
  [55,143],[51,142],[53,139],[57,137],[59,131],[60,127],[58,122]];
const rear=[[79,117],[86,114],[91,115],[96,119],[97,125],[95,130],[95,135],[98,140],[98,143],
  [91,143],[85,142],[84,139],[86,134],[84,128],[81,123]];
const mantle=[[88,82],[92,81],[98,84],[101,89],[103,94],[105,100],[106,105],[105,110],
  [101,109],[98,104],[96,103],[94,99],[90,96],[87,91]];
const flap=[[86,109],[91,108],[96,109],[101,113],[104,118],[104,121],[99,123],[96,121],[94,123],
  [91,120],[88,119],[85,114]];
const packed=[[73,74],[76,68],[80,65],[83,62],[88,58],[92,58],[97,61],[98,68],[100,76],
  [103,84],[104,88],[99,90],[93,89],[89,86],[83,85],[77,81]];
const level=[[34,94],[40,92],[46,92],[52,93],[59,93],[66,94],[74,95],[81,97],[84,100],[82,103],
  [76,104],[69,102],[61,102],[54,101],[46,100],[39,101],[34,99]];
const faceplate=[[52,117],[55,110],[59,102],[63,98],[69,97],[76,98],[82,102],[86,107],[86,112],
  [83,118],[76,122],[67,123],[59,123],[54,122],[51,120]];
const arm=[[76,95],[81,90],[86,88],[89,89],[91,94],[88,99],[84,102],[79,104],[74,102],[73,99]];
const palm=[[52,107],[57,105],[61,106],[62,109],[60,112],[56,114],[52,114],[49,112],[50,110]];
const plans={
  recoil:{body:[4,-1,.17],head:[2,-2,.17],feet:[0,4],g:[70,100],el:[83,95],free:[62,94],
    angle:-.32,cloth:[.26,.16],form:'level',cue:'the-mirror-edge-tilts-up-after-the-belly-height-flash'},
  'reload-draw':{body:[-3,5,-.22],head:[-3,2,-.16],feet:[-3,2],g:[70,112],el:[81,104],free:[67,104],
    angle:.28,cloth:[-.22,.22],form:'wide',cue:'the-faceplate-rolls-up-and-the-left-hand-finds-the-handle'},
  'reload-latch':{body:[0,1,-.035],head:[-1,0,-.05],feet:[0,1],g:[92,78],el:[89,98],free:[65,106],
    angle:.07,cloth:[.11,-.14],form:'packed',cue:'the-triangle-seats-in-the-shoulder-harness-again'},
  'retreat-cant':{body:[6,-3,.20],head:[1,-1,.10],feet:[4,8],g:[100,76],el:[92,94],free:[73,102],
    angle:.19,cloth:[-.28,-.30],form:'packed',lift:true,cue:'the-leading-boot-lifts-and-the-stowed-mirror-banks-back'},
  'retreat-set':{body:[8,2,-.08],head:[-1,1,-.10],feet:[7,10],g:[99,84],el:[93,97],free:[72,109],
    angle:-.11,cloth:[.17,.19],form:'packed',cue:'the-boot-sets-and-the-shoulder-harness-stands-upright'},
  'crown-recoil':{body:[3,1,.12],head:[4,-5,.29],feet:[0,3],g:[96,79],el:[90,96],free:[66,110],
    angle:.23,cloth:[.24,.12],form:'packed',hit:[74,64],cue:'the-visor-pitches-back-ahead-of-the-triangle'},
  'frame-recoil':{body:[-3,6,-.24],head:[-4,2,-.18],feet:[-3,3],g:[71,112],el:[81,102],free:[65,105],
    angle:.33,cloth:[.23,-.26],form:'wide',hit:[77,98],cue:'the-spine-folds-over-the-low-mirror-and-the-free-hand-opens'},
  'axle-recoil':{body:[1,5,.08],head:[-1,1,-.10],feet:[-6,4],g:[76,108],el:[84,103],free:[69,111],
    angle:.20,cloth:[-.16,.27],form:'wide',hit:[61,130],cue:'the-near-knee-buckles-as-the-faceplate-remains-level'},
  'stagger-rock':{body:[-4,8,-.28],head:[-3,3,-.23],feet:[-5,5],g:[63,116],el:[78,107],free:[57,112],
    angle:.35,cloth:[.27,.25],form:'level',hit:[78,109],cue:'the-extended-mirror-tips-toward-the-floor-under-the-falling-shoulder'},
};

function weave(layer,body,shift,{root,shape,angle,tip,back}) {
  const t=attach(root,shift,[0,0,angle]),anchor=t.to(root);
  transfer(layer,sources.idle,shape,t);
  seam(layer,anchor,t.to([root[0]+2,root[1]+4]),5,p,green,wool);
  seam(body,shift.to([root[0]-3,root[1]-2]),anchor,6,p,p.fold,wool);
  return {anchor,tip:solidPoint(layer,t.to(tip),7),layer:back?'back':'front'};
}

const mirrored={
  packed:{root:[92,76],shape:packed,source:'idle',edge:[91,60],seat:[94,79]},
  wide:{root:[82,109],shape:faceplate,source:'recover',edge:[53,119],seat:[79,109]},
  level:{root:[78,99],shape:level,source:'release',edge:[35,96],seat:[73,98]},
};

function reflector(weapon,k) {
  const d=mirrored[k.form],g=k.g,m=pivot(d.root,[g[0]-d.root[0],g[1]-d.root[1],k.angle]);
  transfer(weapon,sources[d.source],d.shape,m);
  seam(weapon,g,m.to(d.seat),5,p,p.wood,p.tan);
  return {grip:g,tip:solidPoint(weapon,m.to(d.edge),8)};
}

function paint(name,k) {
  const body=plane(),weapon=plane(),cape=plane(),hem=plane(),composed=plane(),
    shift=pivot(hips,k.body),head=attach(headRoot,shift,k.head);
  const [l,r]=k.feet,f=pivot([62,143],[l,k.lift?-5:0,l*.016]),b=pivot([91,143],[r,0,-r*.014]);
  seam(body,shift.to([76,113]),f.to([67,123]),12,p,p.fold,p.raised);
  seam(body,shift.to([87,114]),b.to([90,124]),12,p,p.wood,p.raised);
  transfer(body,sources.idle,rear,b);transfer(body,sources.idle,front,f);
  line(body,b.to([85,143]),b.to([98,143]),p.ink,1);
  if(!k.lift) line(body,f.to([51,143]),f.to([66,143]),p.ink,1);
  const scarf=weave(cape,body,shift,{root:capeRoot,shape:mantle,angle:k.cloth[0],tip:[104,106],back:true});
  const flapRig=weave(hem,body,shift,{root:hemRoot,shape:flap,angle:k.cloth[1],tip:[99,120],back:true});
  seam(body,shift.to([78,86]),shift.to([82,114]),16,p);
  transfer(body,sources.idle,torso,shift,packed);
  const s=shift.to([86,86]), carrying=k.form==='packed', hand=carrying?shift.to([83,105]):k.g;
  seam(body,s,k.el,9,p,wool,p.raised);
  seam(body,k.el,hand,8,p,p.wood,p.tan);
  transfer(body,sources.idle,arm,fit([[89,92],[77,101]],[k.el,hand]));
  seam(body,shift.to([72,89]),k.free,8,p,p.fold,p.tan);
  transfer(body,sources.idle,palm,pivot([56,110],[k.free[0]-56,k.free[1]-110,k.body[2]]));
  seam(body,carrying?shift.to([88,91]):hand,k.g,7,p,p.wood,p.tan);
  seam(body,shift.to([78,88]),head.to([75,80]),8,p);
  transfer(body,sources.idle,helm,head);
  const rig=reflector(weapon,k);
  const trim={
    'crown-recoil':[60,116], 'frame-recoil':[56,116], 'axle-recoil':[51,116], 'stagger-rock':[53,116],
  }[name];
  if(trim) body.erase(...trim);
  groundLayers([body,weapon,cape,hem]);
  for(const l of carrying?[cape,hem,weapon,body]:[cape,hem,body,weapon]) transfer(composed,l.albedo);
  return exportPose(name,{body,weapon,cape,hem,composed},{...rig,hit:k.hit,orientation:k.cue,weapon_order:carrying?'back':'front',
    loose_layers:{cape:scarf,hem:flapRig}});
}

process.stdout.write(JSON.stringify(Object.entries(plans).map(([name,k])=>paint(name,k))));
