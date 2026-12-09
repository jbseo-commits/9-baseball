import {exportPose, groundLayers, line, pivot, plane, solidPoint, sources, transfer} from './motion-pixels.mjs';
import {attach, fit, parchment as p, seam} from './script-normal-motion.mjs';

const pivotPoint=[82,113], hoodRoot=[71,85], apronRoot=[92,111], foldRoot=[98,106], poleRoot=[59,96];
const head=[[55,82],[57,77],[62,72],[68,69],[75,67],[80,68],[83,72],[82,77],[84,81],
  [81,87],[77,92],[72,93],[66,92],[61,88],[58,86]];
const chest=[[66,90],[72,84],[82,78],[91,79],[99,85],[103,91],[102,98],[101,107],[100,116],
  [93,121],[84,120],[77,121],[69,116],[64,112],[65,105],[66,99]];
const apron=[[88,107],[92,108],[96,112],[98,117],[100,121],[99,127],[96,130],[91,130],[90,127],[88,125],[86,120]];
const trailing=[[96,102],[102,104],[105,110],[108,116],[110,121],[111,128],[109,131],[105,130],[102,126],
  [99,126],[98,122],[98,116],[95,110]];
const front=[[62,120],[69,117],[74,118],[77,124],[75,130],[73,135],[72,142],[68,143],[63,143],
  [59,144],[57,141],[61,138],[62,133],[60,129]];
const rear=[[88,122],[94,119],[100,121],[102,126],[101,132],[103,138],[106,141],[104,143],[98,143],
  [94,143],[90,141],[90,136],[89,131],[87,128]];
const stamp=[[69,120],[72,117],[75,117],[80,118],[85,121],[88,125],[87,128],[83,129],[79,128],
  [73,126],[68,124],[68,121]];
const contactStamp=[[43,136],[48,135],[58,135],[62,136],[61,141],[57,143],[46,143],[41,142],[41,137]];
const pole=[[39,59],[42,56],[46,56],[49,59],[51,61],[55,66],[54,72],[56,80],[58,89],[62,97],
  [62,106],[60,116],[58,115],[58,107],[57,99],[56,93],[52,82],[50,73],[50,66],[48,64],[43,62]];
const lantern=[[37,68],[40,65],[43,65],[46,69],[47,73],[50,75],[51,83],[49,87],[46,89],[41,90],[36,87],
  [34,84],[34,77],[36,73],[36,70]];
const sleeve=[[78,93],[84,91],[89,94],[91,99],[90,104],[86,109],[82,112],[78,111],[76,108],[77,102]];
const guideHand=[[55,94],[58,92],[62,94],[64,97],[63,101],[59,103],[55,101],[54,97]];
const ridgeHead=[[74,103],[78,101],[82,102],[84,106],[83,111],[80,113],[76,111],[74,108]];
const plans={
  recoil:{body:[1,5,-.15],face:[-2,2,-.14],feet:[-2,2],g:[54,125],lamp:[59,102],tool:[50,140,.06],
    pole:.08,cloth:[.20,-.14],ground:true,cue:'the-stamp-stays-down-as-the-shoulder-settles-over-the-imprint'},
  'reload-draw':{body:[-2,3,-.19],face:[-2,0,-.14],feet:[-2,1],g:[65,113],lamp:[59,96],tool:[63,127,.11],
    pole:.10,cloth:[-.18,.22],cue:'the-hand-lifts-the-square-head-from-the-mark'},
  'reload-latch':{body:[0,1,.025],face:[-1,0,-.05],feet:[0,1],g:[78,106],lamp:[60,97],tool:[76,122,-.16],
    pole:.02,cloth:[.12,-.13],cue:'the-hammer-turns-in-beneath-the-folded-elbow'},
  'retreat-cant':{body:[7,-2,.21],face:[1,-1,.15],feet:[3,8],g:[83,105],lamp:[68,93],tool:[81,118,-.32],
    pole:-.24,cloth:[-.19,-.27],lift:true,cue:'the-front-toe-lifts-as-the-pole-tilts-back-with-the-body'},
  'retreat-set':{body:[8,2,-.07],face:[-1,1,-.12],feet:[6,10],g:[84,109],lamp:[68,100],tool:[82,124,-.13],
    pole:.12,cloth:[.15,.20],cue:'the-boot-lands-and-the-lantern-returns-over-the-leading-hand'},
  'crown-recoil':{body:[3,2,.13],face:[5,-4,.26],feet:[0,3],g:[81,106],lamp:[64,96],tool:[80,121,-.21],
    pole:-.16,cloth:[.29,.10],hit:[72,75],cue:'the-wrapped-head-rears-before-the-robe-settles'},
  'frame-recoil':{body:[-2,6,-.22],face:[-3,3,-.14],feet:[-3,2],g:[65,115],lamp:[55,101],tool:[61,133,.22],
    pole:.27,cloth:[.24,-.26],hit:[80,101],cue:'the-robe-folds-over-the-stamp-as-the-back-foot-braces'},
  'axle-recoil':{body:[1,5,.07],face:[-1,1,-.05],feet:[-6,4],g:[76,114],lamp:[60,101],tool:[73,131,.13],
    pole:-.11,cloth:[-.13,.26],hit:[64,129],cue:'the-front-knee-gives-while-the-staff-keeps-the-alignment'},
  'stagger-rock':{body:[-4,7,-.25],face:[-2,4,-.22],feet:[-5,5],g:[58,122],lamp:[54,104],tool:[56,139,.10],
    pole:.27,cloth:[.25,.26],ground:true,hit:[81,113],cue:'the-front-shoulder-dips-and-the-square-base-catches-the-weight'},
};

function cloth(body,layer,shift,root,shape,tip,angle,side) {
  const move=attach(root,shift,[0,0,angle]),anchor=move.to(root);
  transfer(layer,sources.idle,shape,move);
  seam(layer,anchor,move.to([root[0]+1,root[1]+5]),4,p,p.fold,p.tan);
  seam(body,shift.to([root[0]-3,root[1]-2]),anchor,6,p);
  return {anchor,tip:solidPoint(layer,move.to(tip),7),layer:side};
}

function lamp(offhand,grip,angle) {
  const [x,y]=grip, mov=pivot(poleRoot,[x-poleRoot[0],y-poleRoot[1],angle]);
  transfer(offhand,sources.idle,pole,mov);
  transfer(offhand,sources.idle,lantern,mov);
  seam(offhand,grip,mov.to([57,92]),5,p,p.wood,p.tan);
  seam(offhand,mov.to([40,60]),mov.to([41,68]),4,p,p.wood,p.gold);
  return {grip,tip:solidPoint(offhand,mov.to([41,59]),8),kind:'lantern-staff',layer:'front',before_weapon:true};
}

function impression(weapon,k) {
  const a=k.g, [x,y,r]=k.tool, root=k.ground?[51,139]:[78,122], move=pivot(root,[x-root[0],y-root[1],r]);
  const neck=move.to(k.ground?[52,137]:[76,121]);
  seam(weapon,a,neck,7,p,p.wood,p.gold);
  transfer(weapon,k.ground?sources.release:sources.idle,k.ground?contactStamp:stamp,move);
  return {grip:a,tip:solidPoint(weapon,move.to(k.ground?[46,141]:[72,123]),7)};
}

function paint(name,k) {
  const body=plane(),weapon=plane(),offhand=plane(),hem=plane(),over=plane(),composed=plane(),
    shift=pivot(pivotPoint,k.body),hood=attach(hoodRoot,shift,k.face);
  const [l,r]=k.feet,f=pivot([65,143],[l,k.lift?-6:0,l*.016]),g=pivot([100,143],[r,0,r*.014]);
  seam(body,shift.to([77,113]),f.to([69,128]),14,p);
  seam(body,shift.to([88,115]),g.to([95,129]),14,p,p.wood,p.raised);
  transfer(body,sources.idle,rear,g);
  transfer(body,sources.idle,front,f);
  line(body,g.to([96,143]),g.to([105,143]),p.ink,1);
  if(!k.lift) line(body,f.to([56,143]),f.to([66,143]),p.ink,1);
  const fold=cloth(body,over,shift,foldRoot,trailing,[106,128],k.cloth[0],'back');
  const panel=cloth(body,hem,shift,apronRoot,apron,[95,128],k.cloth[1],'front');
  seam(body,shift.to([80,95]),shift.to([81,114]),20,p);
  transfer(body,sources.idle,chest,shift);
  const s=shift.to([84,91]),el=shift.to([80,104]);
  seam(body,s,el,12,p,p.fold,p.tan);
  seam(body,el,k.g,9,p,p.wood,p.gold);
  transfer(body,sources.idle,sleeve,fit([[86,95],[80,108]],[s,k.g]));
  transfer(body,sources.idle,ridgeHead,pivot([79,108],[k.g[0]-79,k.g[1]-108,k.body[2]]));
  seam(body,shift.to([70,94]),k.lamp,9,p,p.wood,p.tan);
  transfer(body,sources.idle,guideHand,pivot(poleRoot,[k.lamp[0]-59,k.lamp[1]-96,k.body[2]]));
  seam(body,k.lamp,[k.lamp[0]+2,k.lamp[1]+1],5,p,p.wood,p.gold);
  seam(body,k.g,[k.g[0]+2,k.g[1]+1],5,p,p.wood,p.gold);
  seam(body,shift.to([77,94]),hood.to([73,87]),9,p);
  transfer(body,sources.idle,head,hood);
  const rig=impression(weapon,k), off=lamp(offhand,k.lamp,k.pole);
  groundLayers([body,weapon,offhand,hem,over]);
  for(const layer of [over,body,hem,offhand,weapon]) transfer(composed,layer.albedo);
  return exportPose(name,{body,weapon,offhand,over,hem,composed},{...rig,offhand:off,hit:k.hit,orientation:k.cue,
    weapon_order:'front',loose_layers:{over:fold,hem:panel}});
}

process.stdout.write(JSON.stringify(Object.entries(plans).map(([name,k])=>paint(name,k))));
