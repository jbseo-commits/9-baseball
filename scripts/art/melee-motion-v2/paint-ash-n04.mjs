import {exportPose, groundLayers, line, pivot, plane, solidPoint, sources, transfer} from './motion-pixels.mjs';
import {attach, fit, leather as p, seam} from './script-normal-motion.mjs';

const hips=[85,119], skull=[67,94], tailRoot=[99,119], flapRoot=[91,119];
const red=0x66363a, brick=0x89494b, fur=0x775954, light=0xcca076;
const face=[[47,93],[51,90],[55,85],[60,81],[61,76],[65,72],[69,71],[76,73],[81,77],[86,76],
  [91,78],[92,82],[90,89],[87,94],[81,97],[75,96],[71,100],[65,101],[59,99],[53,98],[48,96]];
const collar=[[61,98],[65,95],[72,94],[78,93],[83,94],[88,96],[89,101],[86,105],[81,106],
  [76,105],[72,109],[66,109],[63,105],[60,103]];
const bodyShape=[[64,105],[69,99],[76,95],[83,96],[90,101],[94,109],[96,117],[95,124],
  [90,129],[83,130],[77,130],[72,128],[68,124],[65,118],[63,112]];
const front=[[62,124],[65,120],[70,119],[75,121],[77,126],[74,130],[71,135],[66,138],[61,141],
  [56,143],[49,143],[47,141],[52,139],[57,136],[60,132]];
const rear=[[86,123],[90,120],[97,121],[102,125],[103,131],[102,136],[105,141],
  [102,143],[95,143],[90,141],[91,137],[89,133],[87,130]];
const curl=[[96,119],[101,117],[105,120],[106,125],[108,126],[110,123],[109,119],[107,115],
  [104,111],[103,106],[107,102],[113,101],[118,104],[119,109],[117,113],[113,112],[114,108],[112,105],
  [109,105],[107,108],[108,113],[111,118],[114,122],[115,126],[112,131],[108,134],[103,133],[98,131],[95,125]];
const hem=[[86,116],[91,114],[96,117],[100,121],[101,126],[99,131],[94,134],[91,131],[88,129],[87,124]];
const pan=[[86,91],[93,89],[99,86],[105,83],[109,82],[110,86],[109,91],[105,95],[100,98],
  [94,99],[90,98],[87,96]];
const bare=[[92,82],[96,80],[98,80],[100,82],[99,86],[98,92],[100,97],[102,100],[101,105],
  [97,107],[93,104],[93,100],[93,94],[92,89]];
const palm=[[58,112],[61,109],[66,108],[70,109],[70,112],[68,115],[65,117],[61,117],[58,115]];
const sleeve=[[69,101],[74,99],[80,99],[86,101],[88,105],[85,109],[81,112],[75,112],[71,109]];
const plans={
  recoil:{body:[4,-1,.14],head:[1,0,.10],feet:[0,4],g:[99,105],hands:[[52,105],[69,113]],
    mount:-.12,tail:.24,hem:.18,spent:true,cue:'the-open-hand-retracts-as-the-empty-pan-bracket-kicks-back'},
  'reload-draw':{body:[-3,5,-.19],head:[-3,2,-.16],feet:[-2,2],g:[96,107],hands:[[62,114],[81,105]],
    mount:.23,tail:-.23,hem:.20,spent:true,cue:'the-shoulder-turns-back-to-the-empty-holder-while-the-free-hand-balances'},
  'reload-latch':{body:[0,1,-.025],head:[-1,0,-.05],feet:[0,1],g:[95,101],hands:[[66,111],[84,106]],
    mount:.06,tail:.15,hem:-.14,cue:'the-small-pan-latches-to-the-back-and-the-arms-return-forward'},
  'retreat-cant':{body:[6,-3,.22],head:[1,-1,.12],feet:[4,9],g:[104,99],hands:[[71,106],[89,109]],
    mount:.19,tail:-.26,hem:-.24,lift:true,cue:'one-paw-lifts-with-the-pan-tight-to-the-shoulder'},
  'retreat-set':{body:[8,2,-.08],head:[-2,1,-.12],feet:[6,10],g:[103,107],hands:[[73,116],[91,114]],
    mount:-.13,tail:.22,hem:.19,cue:'the-front-toes-spread-as-the-pan-stays-tucked-back'},
  'crown-recoil':{body:[3,0,.10],head:[4,-3,.27],feet:[0,3],g:[100,102],hands:[[68,111],[87,111]],
    mount:.16,tail:.25,hem:.11,hit:[72,81],cue:'the-ears-pitch-back-ahead-of-the-carried-pan'},
  'frame-recoil':{body:[-3,6,-.23],head:[-3,2,-.17],feet:[-3,2],g:[91,108],hands:[[59,119],[82,115]],
    mount:.24,tail:-.21,hem:-.26,hit:[78,105],cue:'the-shoulder-folds-forward-and-the-tail-keeps-the-torso-balanced'},
  'axle-recoil':{body:[0,5,.08],head:[0,1,-.09],feet:[-6,4],g:[97,106],hands:[[63,116],[85,114]],
    mount:.12,tail:.25,hem:.28,hit:[62,134],cue:'the-near-knee-splays-whilst-the-pan-stays-seated'},
  'stagger-rock':{body:[-5,7,-.25],head:[-2,3,-.21],feet:[-5,5],g:[90,110],hands:[[54,120],[77,121]],
    mount:.28,tail:.24,hem:.27,spent:true,hit:[75,117],cue:'the-open-claws-drop-as-the-empty-bracket-tips-over-the-shoulder'},
};

function part(out,body,shift,root,shape,tip,angle) {
  const t=attach(root,shift,[0,0,angle]),a=t.to(root);
  transfer(out,sources.idle,shape,t);
  seam(out,a,t.to([root[0]+4,root[1]+3]),4,p,red,brick);
  if(shape===curl) {
    const bend=[[104,124],[108,129],[111,126],[111,120],[107,114],[106,108],[109,104],[114,104],[116,108]].map(t.to);
    for(let i=1;i<bend.length;i++) line(out,bend[i-1],bend[i],red,2);
  }
  seam(body,shift.to([root[0]-3,root[1]-2]),a,6,p,p.fold,fur);
  return {anchor:a,tip:solidPoint(out,t.to(tip),8),layer:'back'};
}

function limb(body,shift,end,i,k) {
  const shoulder=shift.to(i?[84,103]:[73,103]),el=[Math.round((shoulder[0]+end[0])/2)+2,end[1]+2];
  seam(body,shoulder,el,8,p,red,brick);
  seam(body,el,end,6,p,fur,light);
  transfer(body,sources.idle,sleeve,fit([[83,103],[74,110]],[shoulder,el]));
  transfer(body,sources.idle,palm,pivot([65,113],[end[0]-65,end[1]-113,k.body[2]]));
}

function paint(name,k) {
  const body=plane(),weapon=plane(),tail=plane(),coat=plane(),composed=plane(),shift=pivot(hips,k.body),
    head=attach(skull,shift,k.head);
  const [l,r]=k.feet,f=pivot([55,143],[l,k.lift?-6:0,l*.015]),b=pivot([99,143],[r,0,-r*.014]);
  seam(body,shift.to([75,122]),f.to([67,132]),13,p,red,fur);
  seam(body,shift.to([88,122]),b.to([97,132]),13,p,p.shade,fur);
  transfer(body,sources.idle,rear,b);transfer(body,sources.idle,front,f);
  line(body,b.to([93,143]),b.to([104,143]),p.ink,1);
  if(!k.lift) line(body,f.to([48,143]),f.to([58,143]),p.ink,1);
  const tailRig=part(tail,body,shift,tailRoot,curl,[115,103],k.tail);
  const hemRig=part(coat,body,shift,flapRoot,hem,[97,130],k.hem);
  seam(body,shift.to([79,100]),shift.to([83,120]),16,p,red,fur);
  transfer(body,sources.idle,bodyShape,shift);
  for(const [i,end] of k.hands.entries()) limb(body,shift,end,i,k);
  const shoulder=shift.to([76,104]), chin=head.to([71,97]);
  seam(body,shoulder,chin,8,p,red,fur);
  transfer(body,sources.idle,collar,fit([[77,104],[70,96]],[shoulder,chin]));
  transfer(body,sources.idle,face,head);
  const g=k.g,a=k.spent?[96,100]:[96,95],m=pivot(a,[g[0]-a[0],g[1]-a[1],k.mount]);
  seam(body,shift.to([89,107]),g,8,p,p.wood,p.tan);
  transfer(weapon,k.spent?sources.release:sources.idle,k.spent?bare:pan,m);
  seam(weapon,g,m.to(k.spent?[96,94]:[99,93]),6,p,p.wood,p.gold);
  if(name==="stagger-rock") line(body,[37,115],[40,114],fur,1);
  groundLayers([body,weapon,tail,coat]);
  for(const part of [tail,coat,body,weapon]) transfer(composed,part.albedo);
  return exportPose(name,{body,weapon,tail,coat,composed},{grip:g,tip:solidPoint(weapon,m.to(k.spent?[96,82]:[108,86]),8),
    hit:k.hit,orientation:k.cue,weapon_order:'front',loose_layers:{tail:tailRig,coat:hemRig}});
}

process.stdout.write(JSON.stringify(Object.entries(plans).map(([id,k])=>paint(id,k))));
