import {exportPose, groundLayers, line, pivot, plane, solidPoint, sources, transfer} from './motion-pixels.mjs';
import {attach, fit, parchment as p, seam} from './script-normal-motion.mjs';

const core=[81,109], neck=[74,87], leaves=[[68,75],[76,73]], backRoot=[80,94];
const moss=0x444829, spring=0x68713e, outer=0x694d3a, pale=0xcc9d6b;
const snout=[[56,84],[59,80],[64,77],[68,76],[71,72],[75,73],[79,77],[80,82],[77,86],[73,88],
  [69,88],[65,90],[59,89],[56,87]];
const rib=[[67,89],[73,86],[80,88],[85,92],[87,98],[88,105],[91,110],[87,115],[81,117],[76,114],
  [74,110],[71,107],[72,101],[68,97]];
const leftLeaf=[[64,75],[65,67],[68,62],[72,58],[76,55],[78,55],[77,62],[75,68],[72,72],[69,76]];
const rightLeaf=[[73,72],[78,66],[84,63],[89,60],[94,58],[100,57],[103,57],[101,62],[98,66],[93,70],
  [88,73],[82,75],[77,76],[73,75]];
const branch=[[79,91],[85,92],[92,94],[95,97],[92,100],[87,99],[90,102],[94,104],[95,108],[91,109],
  [87,107],[83,104],[81,99]];
const seedseat=[[83,101],[86,99],[89,100],[93,103],[94,106],[91,109],[87,108],[84,107],[82,104]];
const nearLeg=[[87,110],[95,109],[99,105],[103,105],[105,110],[106,116],[108,121],[109,127],[110,134],
  [111,140],[111,143],[106,143],[105,141],[105,137],[103,131],[102,125],[101,119],[98,114],[93,114],[89,117]];
const farLeg=[[75,109],[80,109],[84,113],[84,119],[82,125],[81,130],[80,134],[80,138],[80,141],[77,143],
  [71,143],[69,141],[72,139],[75,135],[74,131],[75,126],[77,121],[75,115]];
const frontClaw=[[57,118],[60,115],[64,116],[66,118],[64,123],[62,128],[58,130],[57,127],[58,123],[56,120]];
const poses={
  recoil:{body:[3,1,.10],head:[1,1,-.08],g:[89,108],arm:[[65,108],[82,109]],knees:[[82,124],[103,121]],
    toes:[[79,142],[112,143]],leaf:[.17,-.22],twig:.18,cue:'the-rear-root-lands-first-as-the-empty-seed-cradle-settles'},
  'reload-draw':{body:[-2,6,-.22],head:[-3,2,-.15],g:[86,112],arm:[[59,117],[77,112]],knees:[[75,120],[99,121]],
    toes:[[71,143],[112,143]],leaf:[.27,.22],twig:-.19,cue:'both-legs-fold-as-the-cradle-returns-under-the-leaves'},
  'reload-latch':{body:[0,2,-.035],head:[-1,0,-.04],g:[87,105],arm:[[63,111],[79,106]],knees:[[81,124],[101,117]],
    toes:[[76,143],[109,143]],leaf:[.08,.11],twig:.10,cue:'the-leaves-rise-and-the-far-foot-finishes-settling'},
  'retreat-cant':{body:[7,-3,.22],head:[1,-1,.14],g:[97,105],arm:[[70,105],[87,104]],knees:[[88,119],[112,121]],
    toes:[[84,136],[118,143]],leaf:[-.19,-.31],twig:-.22,cue:'the-front-foot-lifts-and-the-outer-root-bears-weight'},
  'retreat-set':{body:[8,2,-.09],head:[-1,1,-.12],g:[96,110],arm:[[68,114],[85,111]],knees:[[91,126],[111,124]],
    toes:[[86,143],[118,143]],leaf:[.13,.21],twig:.23,cue:'the-foot-replants-with-the-cradle-tucked-in'},
  'crown-recoil':{body:[1,0,.09],head:[4,-4,.28],g:[88,105],arm:[[63,110],[80,106]],knees:[[83,122],[102,118]],
    toes:[[76,143],[111,143]],leaf:[.27,.18],twig:.09,hit:[72,80],cue:'the-snout-lifts-and-the-two-leaves-bend-separately'},
  'frame-recoil':{body:[-3,6,-.23],head:[-4,2,-.17],g:[88,113],arm:[[57,118],[75,113]],knees:[[76,123],[99,123]],
    toes:[[72,143],[112,143]],leaf:[.19,.29],twig:-.24,hit:[78,104],cue:'the-narrow-bark-ribs-fold-into-the-hindquarters'},
  'axle-recoil':{body:[1,5,.08],head:[-1,1,-.10],g:[89,110],arm:[[62,115],[79,112]],knees:[[77,126],[104,121]],
    toes:[[69,143],[115,143]],leaf:[-.14,.25],twig:.26,hit:[77,126],cue:'the-near-knee-splays-sideways-before-the-head-follows'},
  'stagger-rock':{body:[-4,8,-.28],head:[-3,4,-.21],g:[87,118],arm:[[55,126],[73,119]],knees:[[75,128],[99,127]],
    toes:[[67,143],[114,143]],leaf:[.31,.26],twig:.22,hit:[78,115],cue:'the-front-half-dips-and-the-thin-hind-legs-spread-to-catch-it'},
};

function blade(layer,body,base,root,shape,tip,angle,material) {
  const t=attach(root,base,[0,0,angle]),anchor=t.to(root);
  transfer(layer,sources.idle,shape,t);
  const pick=t.to(tip),join=solidPoint(layer,anchor,8);
  line(layer,anchor,join,material,3);
  seam(body,base.to([root[0]+1,root[1]+5]),anchor,5,p,p.wood,p.tan);
  return {anchor,tip:solidPoint(layer,pick,8),layer:'back'};
}

function limb(body,shift,k,i) {
  const hip=shift.to(i?[89,109]:[79,110]),knee=k.knees[i],toe=k.toes[i],a=i?[101,112]:[80,120],b=i?[109,140]:[76,141];
  seam(body,hip,knee,i?10:8,p,i?outer:p.shade,i?p.gold:p.tan);
  seam(body,knee,toe,i?6:5,p,i?p.wood:p.shade,i?p.tan:p.raised);
  transfer(body,sources.idle,i?nearLeg:farLeg,fit([a,b],[knee,toe]));
  line(body,[toe[0]-3,toe[1]],[toe[0]+1,toe[1]],p.ink,1);
  line(body,[toe[0]-2,toe[1]-1],[toe[0],toe[1]-1],p.tan,1);
}

function paint(name,k) {
  const body=plane(),weapon=plane(),leafA=plane(),leafB=plane(),sprig=plane(),composed=plane(),
    shift=pivot(core,k.body),head=attach(neck,shift,k.head);
  limb(body,shift,k,0);limb(body,shift,k,1);
  seam(body,shift.to([73,92]),shift.to([82,110]),9,p,outer,p.tan);
  transfer(body,sources.idle,rib,shift);
  const left=blade(leafA,body,head,leaves[0],leftLeaf,[77,57],k.leaf[0],moss);
  const right=blade(leafB,body,head,leaves[1],rightLeaf,[99,59],k.leaf[1],spring);
  const tail=blade(sprig,body,shift,backRoot,branch,[94,104],k.twig,moss);
  seam(body,shift.to([75,92]),head.to([73,84]),7,p,outer,p.tan);
  transfer(body,sources.idle,snout,head);
  for(const [i,claw] of k.arm.entries()) {
    const shoulder=shift.to(i?[79,97]:[71,96]),e=[Math.round((shoulder[0]+claw[0])/2)+1,claw[1]-5];
    seam(body,shoulder,e,i?6:5,p,i?outer:p.shade,i?p.gold:p.tan);
    seam(body,e,claw,5,p,p.wood,p.tan);
    transfer(body,sources.idle,frontClaw,pivot([62,118],[claw[0]-62,claw[1]-118,k.body[2]]));
  }
  seam(body,shift.to([84,103]),k.g,6,p,outer,p.tan);
  const wp=pivot([87,104],[k.g[0]-87,k.g[1]-104,k.body[2]]);
  transfer(weapon,sources.idle,seedseat,wp);
  seam(weapon,k.g,wp.to([92,105]),5,p,outer,pale);
  const tip=solidPoint(weapon,wp.to([92,105]),7);
  if (name==="stagger-rock") body.put(91,133,outer);
  groundLayers([body,weapon,leafA,leafB,sprig]);
  for(const l of [sprig,leafB,leafA,body,weapon]) transfer(composed,l.albedo);
  return exportPose(name,{body,weapon,leafA,leafB,sprig,composed},{grip:k.g,tip,hit:k.hit,
    orientation:k.cue,weapon_order:'front',loose_layers:{sprig:tail,leafB:right,leafA:left}});
}

process.stdout.write(JSON.stringify(Object.entries(poses).map(([name,k])=>paint(name,k))));
