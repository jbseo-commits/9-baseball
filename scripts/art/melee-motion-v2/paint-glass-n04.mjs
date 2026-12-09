import {exportPose, groundLayers, line, pivot, plane, solidPoint, sources, transfer} from './motion-pixels.mjs';
import {attach, fit, parchment as p, seam} from './script-normal-motion.mjs';

const hips=[85,119], muzzle=[52,117], looseRoot=[112,117], fur=0x564447, grain=0x756160;
const back=[[55,104],[60,95],[68,87],[75,83],[81,80],[88,78],[99,80],[108,84],[117,91],[121,99],
  [126,107],[129,116],[130,124],[127,132],[119,136],[113,134],[106,135],[98,136],[92,137],[83,134],
  [76,134],[70,130],[63,126],[58,119]];
const face=[[42,112],[48,106],[54,103],[61,102],[67,104],[71,111],[73,118],[70,124],[65,128],[62,133],
  [56,134],[52,131],[48,127],[45,124],[41,119]];
const brow=[[48,106],[50,100],[56,94],[62,91],[69,91],[76,95],[82,100],[86,106],[84,112],[79,115],
  [73,113],[67,108],[60,108],[55,110],[49,110]];
const frontNose=[[31,114],[34,111],[39,108],[45,107],[51,109],[55,113],[54,121],[50,125],[44,126],
  [38,125],[34,123],[31,121],[30,118]];
const openNose=[[23,126],[26,121],[32,118],[38,118],[44,120],[48,123],[47,128],
  [44,134],[40,137],[33,136],[28,133],[24,130]];
const tie=[[110,115],[115,114],[119,117],[121,120],[119,126],[117,129],[114,129],[112,124],[109,121]];
const feet=[
  {hip:[51,122],knee:[44,132],toe:[37,141],front:true,shape:[[43,127],[48,126],[51,128],[48,133],[45,137],
    [43,141],[39,143],[35,143],[31,141],[30,139],[33,136],[40,135]]},
  {hip:[65,123],knee:[62,130],toe:[57,141],shape:[[57,124],[64,123],[69,125],[67,131],[64,135],
    [61,140],[56,142],[54,140],[54,135]]},
  {hip:[93,119],knee:[91,131],toe:[85,142],front:true,shape:[[90,122],[96,123],[98,129],[97,135],[94,139],
    [90,143],[86,143],[80,142],[79,139],[81,136],[85,133],[88,128]]},
  {hip:[116,120],knee:[119,131],toe:[122,142],shape:[[115,122],[121,122],[124,125],[124,132],[127,136],
    [129,140],[128,142],[123,143],[119,142],[116,139],[117,136],[115,130]]},
];
const keys={
  recoil:{body:[4,-2,.13],face:[0,-3,-.16],feet:[0,0,2,4],socket:[48,117],turn:-.19,rag:.20,empty:true,
    cue:'the-empty-nose-turns-up-from-the-low-shot-as-the-paws-hold'},
  'reload-draw':{body:[-2,4,-.16],face:[-3,3,-.13],feet:[-3,-2,0,2],socket:[44,127],turn:.24,rag:-.24,empty:true,
    cue:'the-head-bows-to-reset-the-hollow-ending-in-the-prism'},
  'reload-latch':{body:[0,1,.01],face:[-1,0,-.03],feet:[0,0,0,2],socket:[48,122],turn:.05,rag:.13,
    cue:'the-solid-crystal-face-turns-left-again-as-the-forepaws-set'},
  'retreat-cant':{body:[6,-3,.19],face:[1,-1,-.12],feet:[4,4,7,9],socket:[56,117],turn:-.17,rag:-.22,lift:true,
    cue:'the-wide-forepaw-lifts-and-the-heavy-hide-rolls-over-the-back-pair'},
  'retreat-set':{body:[8,2,-.10],face:[-2,1,.12],feet:[6,7,9,10],socket:[55,124],turn:.17,rag:.23,
    cue:'the-near-paw-lands-and-the-crystal-nose-aligns-low-again'},
  'crown-recoil':{body:[2,0,.09],face:[1,-5,-.27],feet:[0,1,1,2],socket:[49,116],turn:-.20,rag:.23,
    hit:[60,105],cue:'the-brow-lifts-over-the-prism-before-the-barrel-of-the-body-rolls'},
  'frame-recoil':{body:[-3,5,-.22],face:[-2,2,.14],feet:[-4,-2,1,3],socket:[43,128],turn:.28,rag:-.20,
    hit:[81,114],cue:'the-heavy-shoulder-falls-forward-and-the-rear-pair-takes-the-load'},
  'axle-recoil':{body:[0,4,.08],face:[-2,2,.09],feet:[-6,-4,1,4],socket:[48,128],turn:.21,rag:.24,
    hit:[43,133],cue:'the-front-paw-spreads-while-the-nose-remains-mounted'},
  'stagger-rock':{body:[-5,6,-.25],face:[-2,4,.20],feet:[-5,-3,2,4],socket:[42,132],turn:.31,rag:-.25,empty:true,
    hit:[78,122],cue:'the-heavy-front-drops-and-the-empty-face-nears-the-ground'},
};

function foot(body,shift,f,k,i) {
  const dx=k.feet[i],lift=k.lift&&i===0?-5:0, to=pivot(f.toe,[dx,lift,dx*.013]),
    toe=to.to(f.toe),[x,y]=shift.to(f.knee),knee=[x+Math.round(dx/3),y+lift];
  seam(body,shift.to(f.hip),knee,f.front?15:12,p,f.front?fur:p.shade,f.front?grain:p.fold);
  seam(body,knee,toe,f.front?12:8,p,f.front?fur:p.fold,f.front?p.raised:fur);
  transfer(body,sources.idle,f.shape,fit([f.knee,f.toe],[knee,toe]));
  if (i===1) {
    const end=[toe[0]+3,toe[1]+1];
    seam(body,knee,end,7,p,p.fold,fur);
    line(body,[end[0]-2,end[1]],[end[0]+1,end[1]-1],grain,2);
  }
  if(i===2||i===0&&!k.lift) line(body,[toe[0]-3,143],[toe[0]+3,143],p.ink,1);
}

function paint(name,k) {
  const body=plane(),weapon=plane(),tether=plane(),composed=plane(), shift=pivot(hips,k.body),
    head=attach(muzzle,shift,k.face);
  for(const i of [1,3,2,0]) foot(body,shift,feet[i],k,i);
  seam(body,shift.to([60,120]),shift.to([117,121]),24,p,fur,grain);
  transfer(body,sources.idle,back,shift);
  const s=attach(looseRoot,shift,[0,0,k.rag]),anchor=s.to(looseRoot);
  seam(body,shift.to([108,115]),anchor,8,p,fur,grain);
  transfer(tether,sources.idle,tie,s);
  seam(tether,anchor,s.to([116,123]),5,p,p.wood,p.tan);
  seam(body,shift.to([68,119]),head.to([55,120]),17,p,fur,grain);
  const jaw=[[46,109],[55,105],[63,104],[70,110],[72,117],[67,124],[62,130],[55,132],
    [51,128],[48,125],[44,120],[43,115]];
  body.poly(jaw.map(head.to),p.ink);
  body.poly([[47,110],[56,107],[62,107],[68,112],[70,117],[65,124],[61,128],[54,130],
    [51,126],[48,124],[45,120],[45,115]].map(head.to),fur);
  line(body,head.to([48,113]),head.to([54,110]),grain,2);
  transfer(body,sources.idle,face,head,frontNose);
  transfer(body,sources.idle,brow,head,frontNose);
  const grip=k.socket, at=k.empty?[43,128]:[49,118],
    clamp=pivot(at,[grip[0]-at[0],grip[1]-at[1],k.turn]);
  seam(body,head.to([55,121]),grip,9,p,fur,p.raised);
  transfer(weapon,k.empty?sources.release:sources.idle,k.empty?openNose:frontNose,clamp);
  seam(weapon,grip,clamp.to(k.empty?[41,127]:[45,118]),6,p,p.wood,p.tan);
  groundLayers([body,weapon,tether]);
  for(const part of [tether,body,weapon]) transfer(composed,part.albedo);
  return exportPose(name,{body,weapon,tether,composed},{grip,tip:solidPoint(weapon,clamp.to(k.empty?[24,129]:[31,119]),10),
    hit:k.hit,orientation:k.cue,weapon_order:'front',
    loose_layers:{tether:{anchor,tip:solidPoint(tether,s.to([118,125]),7),layer:'back'}}});
}

process.stdout.write(JSON.stringify(Object.entries(keys).map(([id,k])=>paint(id,k))));
