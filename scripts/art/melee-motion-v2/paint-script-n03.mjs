import {exportPose, groundLayers, line, pivot, plane, solidPoint, sources, transfer} from './motion-pixels.mjs';
import {attach, fit, leather as p, seam} from './script-normal-motion.mjs';

const hips=[86,112], headRoot=[74,85], hemRoot=[74,112], coatRoot=[101,116];
const hood=[[50,82],[54,77],[58,72],[63,68],[70,65],[78,65],[84,63],[89,66],[91,70],[90,75],
  [85,80],[83,86],[81,92],[77,96],[72,96],[68,91],[64,89],[61,86],[56,87],[51,86]];
const torso=[[73,87],[82,84],[91,85],[97,89],[102,95],[102,103],[101,110],[105,116],
  [102,123],[95,128],[87,126],[81,123],[75,126],[69,123],[67,117],[69,111],[70,103],[71,96]];
const pack=[[84,75],[91,71],[99,71],[105,74],[111,76],[112,82],[108,88],[111,93],[116,96],
  [118,101],[115,106],[109,108],[105,105],[101,101],[94,97],[91,90],[89,84]];
const near=[[56,121],[64,116],[72,117],[77,122],[74,127],[71,133],[70,139],[67,143],[62,143],
  [50,143],[47,142],[49,139],[53,136],[58,132],[57,128]];
const far=[[86,121],[94,117],[99,119],[103,124],[102,130],[104,135],[108,139],[110,141],[107,143],
  [99,143],[96,141],[96,136],[93,132],[90,129],[87,125]];
const seal=[[71,109],[76,109],[80,112],[80,117],[78,121],[78,127],[75,130],[73,127],[70,125],[69,119],[70,114]];
const rearRag=[[99,110],[104,110],[109,114],[112,121],[115,126],[115,129],[111,131],[108,129],[105,128],[102,126],[99,122]];
const sleeve=[[81,90],[84,87],[90,86],[97,88],[104,91],[107,96],[107,103],[103,111],
  [97,116],[89,116],[83,113],[78,108],[76,102],[77,96]];
const collapsed=[[31,120],[35,115],[41,111],[48,107],[55,105],[60,105],[67,109],[68,115],
  [65,119],[60,121],[56,123],[53,128],[51,133],[46,137],[42,135],[40,130],[37,126],[34,124]];
const openRim=[[29,75],[34,75],[40,78],[46,85],[50,92],[51,100],[50,106],[45,112],[40,115],[35,116],
  [31,114],[35,111],[40,108],[43,103],[44,96],[43,89],[40,83],[34,78],[29,77]];
const closedRim=[[81,90],[85,87],[91,86],[97,87],[104,92],[107,97],[108,103],[106,110],[100,115],
  [94,118],[88,118],[83,115],[79,110],[76,105],[77,100],[78,96]];
const paleHand=[[45,105],[50,107],[53,108],[55,112],[54,115],[51,117],[47,117],[43,115],[42,112],[43,109]];
const plans={
  recoil:{body:[4,1,.11],head:[2,-1,.14],feet:[0,3],grip:[57,99],palm:[77,104],cuff:-.12,
    flags:[.24,.14],open:true,cue:'the-empty-sleeve-mouth-tilts-up-while-the-cloth-collapses'},
  'reload-draw':{body:[-2,5,-.19],head:[-3,2,-.15],feet:[-3,1],grip:[65,115],palm:[71,110],cuff:.31,
    flags:[-.19,.19],folded:true,cue:'the-sleeve-folds-down-as-the-free-hand-draws-the-mouth-back'},
  'reload-latch':{body:[0,1,-.04],head:[-1,0,-.04],feet:[0,1],grip:[87,104],palm:[69,109],cuff:.11,
    flags:[.10,-.14],cue:'the-collar-is-seated-at-the-side-and-the-paper-tag-hangs-again'},
  'retreat-cant':{body:[7,-2,.19],head:[1,-1,.11],feet:[4,8],grip:[90,100],palm:[72,103],cuff:-.20,
    flags:[-.24,-.30],lift:true,cue:'the-front-boot-lifts-with-the-cuff-tucked-under-the-papers'},
  'retreat-set':{body:[8,1,-.08],head:[-1,1,-.10],feet:[6,10],grip:[92,106],palm:[73,112],cuff:.11,
    flags:[.18,.18],cue:'the-front-boot-sets-down-and-the-covered-mouth-stays-forward'},
  'crown-recoil':{body:[2,1,.11],head:[5,-5,.27],feet:[0,2],grip:[88,103],palm:[69,112],cuff:-.12,
    flags:[.26,.19],hit:[75,71],cue:'the-hood-tips-back-before-the-box-and-sleeve-turn'},
  'frame-recoil':{body:[-3,5,-.22],head:[-3,2,-.16],feet:[-3,2],grip:[83,109],palm:[60,111],cuff:.19,
    flags:[.22,-.27],hit:[78,99],cue:'the-ribs-fold-and-the-cuff-tips-down-across-the-waist'},
  'axle-recoil':{body:[1,5,.08],head:[0,1,-.10],feet:[-6,4],grip:[87,110],palm:[65,117],cuff:.22,
    flags:[-.12,.25],hit:[63,127],cue:'the-front-leg-sinks-as-the-braced-sleeve-remains-aligned'},
  'stagger-rock':{body:[-4,7,-.24],head:[-2,3,-.20],feet:[-5,5],grip:[64,119],palm:[57,116],cuff:.39,
    flags:[.31,.26],folded:true,hit:[79,108],cue:'the-empty-sleeve-drops-and-the-free-hand-steadies-the-lowered-body'},
};

function cloth(out,body,shift,root,shape,tip,angle,side) {
  const m=attach(root,shift,[0,0,angle]),anchor=m.to(root);
  transfer(out,sources.idle,shape,m);
  seam(out,anchor,m.to([root[0],root[1]+5]),4,p,p.wood,p.gold);
  if (side==="back") line(out,m.to([108,124]),m.to([110,129]),p.fold,3);
  seam(body,shift.to([root[0]-3,root[1]-2]),anchor,6,p);
  return {anchor,tip:solidPoint(out,m.to(tip),8),layer:side};
}

function sleeveMouth(body,weapon,shift,k) {
  const {grip:g}=k, shoulder=shift.to([86,87]), source=k.open?[45,97]:k.folded?[53,121]:[90,100];
  const m=pivot(source,[g[0]-source[0],g[1]-source[1],k.cuff]);
  seam(body,shoulder,g,k.open?17:14,p,p.fold,p.raised);
  if(k.open) transfer(body,sources.release,[[45,85],[55,87],[64,89],[72,93],[73,104],[65,109],[55,112],[45,109],[48,101]],m);
  else if(k.folded) transfer(body,sources.recover,collapsed,m);
  else transfer(body,sources.idle,sleeve,m);
  if(k.open) {
    transfer(weapon,sources.release,openRim,m);
    seam(weapon,g,m.to([47,97]),4,p,p.wood,p.pale);
    return {grip:g,tip:solidPoint(weapon,m.to([36,77]),8)};
  }
  if(k.folded) {
    const fold=[[44,130],[48,125],[52,119],[57,115],[59,116],[56,121],[53,127],[49,134],[45,136]];
    transfer(weapon,sources.recover,fold,m);
    seam(weapon,g,m.to([52,123]),4,p,p.wood,p.gold);
    return {grip:g,tip:solidPoint(weapon,m.to([47,132]),9)};
  }
  transfer(weapon,sources.idle,closedRim,m);
  seam(weapon,g,m.to([82,100]),5,p,p.fold,p.raised);
  return {grip:g,tip:solidPoint(weapon,m.to([79,104]),8)};
}

function paint(name,k) {
  const body=plane(),weapon=plane(),tag=plane(),coat=plane(),composed=plane(), shift=pivot(hips,k.body),
    face=attach(headRoot,shift,k.head);
  const [l,r]=k.feet,f=pivot([60,143],[l,k.lift?-6:0,l*.015]),b=pivot([102,143],[r,0,-r*.014]);
  seam(body,shift.to([78,114]),f.to([65,123]),13,p);
  seam(body,shift.to([91,116]),b.to([96,126]),13,p,p.wood,p.raised);
  transfer(body,sources.idle,far,b);transfer(body,sources.idle,near,f);
  line(body,b.to([97,143]),b.to([107,143]),p.ink,1);
  if(!k.lift) line(body,f.to([48,143]),f.to([64,143]),p.ink,1);
  const fringe=cloth(coat,body,shift,coatRoot,rearRag,[112,127],k.flags[1],'back');
  const strip=cloth(tag,body,shift,hemRoot,seal,[75,127],k.flags[0],'front');
  seam(body,shift.to([83,93]),shift.to([83,111]),17,p);
  const baseCoat=[[72,91],[80,85],[91,85],[100,91],[103,101],[102,110],[103,116],
    [98,122],[91,123],[86,121],[79,125],[72,123],[68,118],[69,109],[70,100]];
  body.poly(baseCoat.map(shift.to),p.ink);
  body.poly([[73,92],[82,88],[91,88],[98,93],[101,101],[99,110],[100,116],[95,119],
    [90,121],[85,119],[79,123],[73,121],[70,117],[71,106]].map(shift.to),p.fold);
  line(body,shift.to([84,98]),shift.to([90,113]),p.raised,2);
  line(body,shift.to([91,105]),shift.to([97,117]),p.shade,2);
  transfer(body,sources.idle,torso,shift,closedRim);
  transfer(body,sources.idle,pack,shift);
  const rig=sleeveMouth(body,weapon,shift,k);
  const base=shift.to([74,91]),elbow=shift.to([68,103]);
  seam(body,base,elbow,9,p,p.fold,p.raised);
  seam(body,elbow,k.palm,7,p,p.wood,p.gold);
  transfer(body,sources.idle,[[49,103],[55,97],[59,94],[62,96],[60,102],[57,106],[54,109],[50,109]],
    fit([[57,98],[51,107]],[elbow,k.palm]));
  transfer(body,sources.idle,paleHand,pivot([49,112],[k.palm[0]-49,k.palm[1]-112,k.body[2]]));
  seam(body,shift.to([80,94]),face.to([76,90]),9,p);
  transfer(body,sources.idle,hood,face);
  groundLayers([body,weapon,tag,coat]);
  for(const l of [coat,body,tag,weapon]) transfer(composed,l.albedo);
  return exportPose(name,{body,weapon,tag,coat,composed},{...rig,hit:k.hit,orientation:k.cue,
    weapon_order:'front',loose_layers:{tag:strip,coat:fringe}});
}

process.stdout.write(JSON.stringify(Object.entries(plans).map(([id,k])=>paint(id,k))));
