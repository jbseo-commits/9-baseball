import {exportPose, groundLayers, line, pivot, plane, solidPoint, sources, transfer} from './motion-pixels.mjs';
import {attach, fit, leather as p, seam} from './script-normal-motion.mjs';

const hips=[94,116], hoodRoot=[93,88], apronRoot=[97,116], socket=[77,97];
const hood=[[80,83],[85,77],[90,74],[95,72],[100,73],[105,76],[108,80],[109,86],[107,91],[102,97],
  [95,99],[90,96],[86,92],[83,87]];
const torso=[[83,96],[89,92],[95,93],[102,97],[105,104],[105,111],[107,116],[105,122],[99,127],
  [91,126],[86,123],[83,119],[81,113],[81,106]];
const front=[[82,121],[88,117],[94,118],[96,122],[94,129],[91,134],[89,138],[88,142],[83,143],
  [79,142],[80,139],[83,134],[83,129]];
const rear=[[96,121],[101,118],[105,120],[108,126],[108,132],[109,136],[112,140],[111,143],[104,143],
  [101,141],[101,136],[98,131],[96,126]];
const coat=[[94,113],[98,111],[102,113],[105,118],[107,124],[105,130],[103,133],[99,133],
  [96,130],[94,125],[91,123],[92,117]];
const loaded=[[38,80],[43,77],[48,76],[55,77],[60,77],[65,72],[68,68],[73,66],[76,66],[79,70],[78,76],
  [74,82],[72,89],[70,96],[66,100],[63,107],[59,109],[56,107],[58,101],[56,98],[54,102],[50,103],
  [49,100],[50,95],[47,96],[43,92],[41,87],[37,84],[33,86],[31,84]];
const empty=[[42,70],[50,68],[55,66],[61,65],[66,67],[72,69],[76,67],[81,67],[84,70],[83,75],[80,80],
  [78,86],[79,94],[75,98],[71,97],[72,91],[68,91],[64,94],[59,93],[61,87],[55,90],[51,89],[52,84],
  [46,82],[47,78],[44,76],[41,76]];
const pole=[[74,66],[75,61],[77,59],[80,60],[81,63],[79,66],[80,71],[80,79],[80,88],[80,96],[81,103],
  [82,109],[80,112],[77,112],[76,106],[76,100],[76,94],[76,87],[75,80],[74,72]];
const fore=[[88,96],[94,94],[99,96],[102,99],[101,103],[97,107],[91,107],[87,104],[85,100]];
const glove=[[78,98],[82,97],[86,99],[88,103],[87,107],[83,108],[79,106],[77,103]];
const plans={
  recoil:{body:[4,0,.15],hood:[3,-2,.16],feet:[0,4],g:[86,96],brace:[92,105],el:[100,101],
    pole:.22,flag:.28,coat:.18,empty:true,cue:'the-unweighted-cloth-folds-back-after-the-ribbon-clears'},
  'reload-draw':{body:[-3,5,-.19],hood:[-3,2,-.15],feet:[-3,2],g:[76,106],brace:[84,114],el:[94,111],
    pole:-.39,flag:-.20,coat:-.24,empty:true,cue:'both-hands-draw-the-pole-down-before-the-banner-stretches'},
  'reload-latch':{body:[0,1,-.035],hood:[-1,0,-.07],feet:[0,1],g:[78,100],brace:[84,109],el:[97,105],
    pole:-.06,flag:.11,coat:.15,cue:'the-staff-stands-up-as-the-banner-sets-on-the-binding'},
  'retreat-cant':{body:[7,-3,.22],hood:[1,-1,.13],feet:[4,9],g:[88,98],brace:[93,107],el:[104,103],
    pole:.24,flag:-.24,coat:-.25,lift:true,cue:'one-boot-lifts-as-the-banner-drifts-behind-the-upper-grip'},
  'retreat-set':{body:[8,2,-.08],hood:[-1,1,-.10],feet:[7,10],g:[86,104],brace:[93,112],el:[104,108],
    pole:-.15,flag:.22,coat:.22,cue:'the-front-boot-sets-as-the-pole-returns-in-front'},
  'crown-recoil':{body:[3,1,.13],hood:[4,-5,.26],feet:[0,3],g:[84,99],brace:[91,108],el:[99,104],
    pole:.17,flag:.23,coat:.16,hit:[96,80],cue:'the-hood-rears-and-the-flag-lags-the-raised-upper-hand'},
  'frame-recoil':{body:[-3,6,-.24],hood:[-3,2,-.18],feet:[-3,2],g:[76,108],brace:[85,115],el:[94,109],
    pole:-.34,flag:-.21,coat:-.24,hit:[92,105],cue:'the-ribs-fold-and-the-staff-dips-under-the-hood'},
  'axle-recoil':{body:[1,5,.09],hood:[0,1,-.09],feet:[-6,4],g:[83,102],brace:[89,112],el:[99,109],
    pole:.14,flag:.18,coat:.25,hit:[86,129],cue:'the-front-leg-gives-while-the-two-hands-steady-the-pole'},
  'stagger-rock':{body:[-5,7,-.26],hood:[-2,3,-.20],feet:[-5,5],g:[75,112],brace:[83,119],el:[94,114],
    pole:-.41,flag:.29,coat:.26,empty:true,hit:[91,114],cue:'the-heavy-cloth-falls-across-the-line-of-the-pole-as-the-front-boot-braces'},
};

function paint(name,k) {
  const body=plane(),weapon=plane(),flag=plane(),hem=plane(),composed=plane(),shift=pivot(hips,k.body),
    gaze=attach(hoodRoot,shift,k.hood);
  const [l,r]=k.feet,f=pivot([86,143],[l,k.lift?-6:0,l*.015]),b=pivot([107,143],[r,0,-r*.014]);
  seam(body,shift.to([89,120]),f.to([89,130]),12,p);
  seam(body,shift.to([101,119]),b.to([103,130]),12,p);
  transfer(body,sources.idle,rear,b); transfer(body,sources.idle,front,f);
  line(body,b.to([102,143]),b.to([111,143]),p.ink,1);
  if(!k.lift) line(body,f.to([79,143]),f.to([87,143]),p.ink,1);
  const flap=attach(apronRoot,shift,[0,0,k.coat]),h=flap.to(apronRoot);
  transfer(hem,sources.idle,coat,flap);
  seam(hem,h,flap.to([101,124]),5,p);
  seam(body,shift.to([94,113]),h,8,p);
  seam(body,shift.to([94,99]),shift.to([96,118]),15,p);
  transfer(body,sources.idle,torso,shift);
  const shoulder=shift.to([98,100]),other=shift.to([87,100]);
  seam(body,shoulder,k.el,10,p,p.fold,p.tan);
  seam(body,k.el,k.brace,8,p,p.wood,p.gold);
  transfer(body,sources.idle,fore,fit([[98,98],[88,103]],[k.el,k.brace]));
  seam(body,other,k.g,8,p,p.fold,p.tan);
  transfer(body,sources.idle,glove,pivot([82,102],[k.g[0]-82,k.g[1]-102,k.body[2]]));
  seam(body,k.g,[k.g[0]+1,k.g[1]+1],5,p,p.wood,p.gold);
  seam(body,shift.to([96,100]),gaze.to([95,93]),8,p);
  transfer(body,sources.idle,hood,gaze);
  const [x,y]=k.g,poleMove=pivot(socket,[x-socket[0],y-socket[1],k.pole]),poleTop=poleMove.to([77,65]);
  transfer(weapon,sources.idle,pole,poleMove);
  seam(weapon,poleMove.to([77,63]),k.g,4,p,p.wood,p.tan);
  seam(weapon,k.g,poleMove.to([79,111]),4,p,p.wood,p.tan);
  const a=k.empty?[81,72]:[75,69],
    banner=pivot(a,[poleTop[0]-a[0],poleTop[1]-a[1],k.pole+k.flag]);
  transfer(flag,k.empty?sources.release:sources.idle,k.empty?empty:loaded,banner);
  seam(flag,poleTop,banner.to(k.empty?[80,84]:[73,80]),4,p);
  groundLayers([flag,hem,body,weapon]);
  for(const l of [flag,hem,body,weapon]) transfer(composed,l.albedo);
  return exportPose(name,{body,weapon,banner:flag,coat:hem,composed},{
    grip:k.g,tip:solidPoint(weapon,poleMove.to([77,61]),7),hit:k.hit,orientation:k.cue,weapon_order:'front',
    loose_layers:{banner:{anchor:poleTop,tip:solidPoint(flag,banner.to(k.empty?[45,71]:[40,82]),9),layer:'back'},
      coat:{anchor:h,tip:solidPoint(hem,flap.to([103,130]),8),layer:'back'}},
  });
}

process.stdout.write(JSON.stringify(Object.entries(plans).map(([id,k])=>paint(id,k))));
