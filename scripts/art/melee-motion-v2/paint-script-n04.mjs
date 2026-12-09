import {exportPose, groundLayers, line, pivot, plane, solidPoint, sources, transfer} from './motion-pixels.mjs';
import {attach, fit, leather as p, seam} from './script-normal-motion.mjs';

const hips=[83,125], headRoot=[65,125], bookmark=[69,108], rootTail=[100,132], saddle=[88,120], red=0x89494b;
const fur=0x775954, light=0xa8846b;
const face=[[46,127],[50,122],[55,120],[57,115],[63,113],[67,116],[72,114],[76,118],[79,123],
  [77,130],[73,134],[66,137],[58,135],[51,135],[46,132]];
const bodyShape=[[63,120],[68,116],[77,114],[87,113],[96,116],[102,120],[104,126],[103,133],
  [98,138],[89,138],[82,136],[73,139],[67,137],[62,133]];
const books=[[64,103],[70,99],[75,99],[82,98],[92,99],[100,102],[103,106],[104,113],
  [103,119],[98,123],[90,123],[85,125],[78,122],[72,119],[67,116],[64,111]];
const clasp=[[84,117],[89,117],[93,119],[94,122],[93,126],[89,129],[85,128],[82,125],[82,121]];
const tied=[[36,97],[40,94],[45,91],[48,91],[51,92],[54,89],[59,87],[64,87],[69,88],[73,91],[75,96],
  [74,101],[69,105],[66,109],[67,112],[71,114],[71,117],[67,116],[63,114],[61,109],[63,104],[68,100],
  [70,97],[70,93],[66,91],[60,91],[56,93],[50,96],[45,98],[41,100],[36,100]];
const slack=[[32,94],[37,94],[44,96],[48,92],[53,90],[59,89],[64,90],[69,93],[72,97],[72,102],[69,108],
  [71,113],[75,115],[74,118],[69,117],[66,115],[64,111],[64,107],[66,102],[67,97],[65,95],[61,94],[55,94],
  [50,96],[46,99],[43,102],[38,103],[40,100],[35,98]];
const tail=[[98,128],[104,129],[109,132],[115,135],[121,135],[125,137],[127,140],[124,139],
  [118,138],[113,139],[107,137],[101,135],[98,133]];
const paws=[
  {hip:[67,128],knee:[63,133],tip:[58,139],patch:[[58,135],[62,132],[65,133],[64,136],[62,139],[57,140],[56,138]]},
  {hip:[73,128],knee:[70,136],tip:[67,143],patch:[[67,134],[72,131],[75,134],[73,138],[70,142],[66,143],[63,143],[62,141]]},
  {hip:[91,128],knee:[90,134],tip:[92,139],patch:[[87,127],[92,126],[95,131],[95,137],[93,140],[89,140],[87,136]]},
  {hip:[98,126],knee:[100,135],tip:[101,142],patch:[[96,123],[101,122],[104,125],[105,130],[105,135],[107,138],
    [106,141],[102,143],[96,143],[93,141],[96,138],[97,133]]},
];
const poses={
  recoil:{body:[4,-2,.13],face:[1,-1,.19],feet:[0,1,2,3],book:.08,tail:-.18,ribbon:.23,empty:true,
    cue:'the-unweighted-ribbon-flicks-back-as-the-book-settles-on-the-ribs'},
  'reload-draw':{body:[-3,4,-.17],face:[-3,1,-.15],feet:[-2,-2,1,1],book:-.19,tail:.25,ribbon:-.26,empty:true,
    cue:'the-side-of-the-book-dips-as-the-ribbon-draws-back-to-the-binding'},
  'reload-latch':{body:[0,1,.02],face:[-1,0,-.05],feet:[0,0,0,1],book:.05,tail:-.11,ribbon:.08,
    cue:'the-tip-rests-again-in-the-cloth-end-and-the-cover-sits-level'},
  'retreat-cant':{body:[7,-3,.22],face:[1,-1,.12],feet:[4,4,7,9],book:.14,tail:-.32,ribbon:-.24,lift:true,
    cue:'the-front-paw-lifts-with-the-book-banked-over-the-rear-pair'},
  'retreat-set':{body:[8,1,-.09],face:[-1,1,-.10],feet:[6,7,8,10],book:-.11,tail:.24,ribbon:.18,
    cue:'the-front-paw-replants-and-the-cloth-tucks-over-the-front-cover'},
  'crown-recoil':{body:[2,1,.08],face:[3,-4,.27],feet:[1,1,1,2],book:-.09,tail:.19,ribbon:.23,
    hit:[61,119],cue:'the-face-pulls-back-from-the-marked-line-before-the-book-sways'},
  'frame-recoil':{body:[-3,4,-.20],face:[-2,2,-.17],feet:[-2,-1,0,3],book:.12,tail:-.18,ribbon:-.19,
    hit:[77,119],cue:'the-book-rocks-forward-as-the-ribs-fold'},
  'axle-recoil':{body:[1,3,.08],face:[-1,1,-.09],feet:[-5,-5,2,4],book:-.06,tail:.28,ribbon:.21,
    hit:[67,133],cue:'the-leading-paws-splay-before-the-rear-pair-bends'},
  'stagger-rock':{body:[-5,5,-.23],face:[-3,3,-.21],feet:[-4,-4,3,5],book:.16,tail:.22,ribbon:-.29,empty:true,
    hit:[74,129],cue:'the-binding-tips-over-the-forelegs-as-the-loose-ribbon-slackens'},
};

function foot(body,shift,f,k,i) {
  const dx=k.feet[i], lift=k.lift&&i===1?-5:0, t=pivot(f.tip,[dx,lift,dx*.016]),tip=t.to(f.tip),[x,y]=shift.to(f.knee);
  const knee=[x+Math.round(dx/3),y+lift];
  seam(body,shift.to(f.hip),knee,10,p,i%2===0?p.shade:fur,i%2===0?p.fold:light);
  seam(body,knee,tip,7,p,fur,light);
  transfer(body,sources.idle,f.patch,fit([f.knee,f.tip],[knee,tip]));
  if(i===3||i===1&&!k.lift) line(body,[tip[0]-2,143],[tip[0]+2,143],p.ink,1);
}

function paint(name,k) {
  const body=plane(),weapon=plane(),ribbon=plane(),tailLayer=plane(),composed=plane(),
    shift=pivot(hips,k.body),head=attach(headRoot,shift,k.face),book=attach([84,113],shift,[0,-1,k.book]);
  for(const i of [0,2,3,1]) foot(body,shift,paws[i],k,i);
  seam(body,shift.to([69,126]),shift.to([97,128]),15,p,fur,light);
  transfer(body,sources.idle,bodyShape,shift);
  seam(body,shift.to([72,124]),head.to([65,126]),12,p,fur,light);
  transfer(body,sources.idle,face,head);
  const d=attach(rootTail,shift,[0,0,k.tail]),tailPin=d.to(rootTail);
  seam(body,shift.to([96,129]),tailPin,7,p,fur,light);
  transfer(tailLayer,sources.idle,tail,d);
  seam(tailLayer,tailPin,d.to([106,133]),4,p,fur,light);
  transfer(body,sources.idle,books,book);
  const a=k.empty?[70,113]:bookmark, m=attach(a,book,[0,0,k.ribbon]),
    anchor=m.to(a);
  seam(body,book.to([74,112]),anchor,6,p,p.fold,p.raised);
  transfer(ribbon,k.empty?sources.recover:sources.idle,k.empty?slack:tied,m);
  seam(ribbon,anchor,m.to(k.empty?[67,111]:[65,109]),4,p,red,0x9d5858);
  const g=book.to(saddle);
  seam(body,shift.to([87,125]),g,7,p,p.wood,p.gold);
  transfer(weapon,sources.idle,clasp,book);
  seam(weapon,g,book.to([88,123]),5,p,p.wood,p.gold);
  if (name==="stagger-rock") line(body,[42,140],[46,140],p.shade,1);
  groundLayers([body,weapon,ribbon,tailLayer]);
  for(const l of [tailLayer,body,ribbon,weapon]) transfer(composed,l.albedo);
  return exportPose(name,{body,weapon,ribbon,tail:tailLayer,composed},{grip:g,tip:solidPoint(weapon,book.to([88,126]),7),
    hit:k.hit,orientation:k.cue,weapon_order:'front',loose_layers:{
      tail:{anchor:tailPin,tip:solidPoint(tailLayer,d.to([122,137]),8),layer:'back'},
      ribbon:{anchor,tip:solidPoint(ribbon,m.to(k.empty?[38,98]:[39,96]),10),layer:'front'},
    }});
}

process.stdout.write(JSON.stringify(Object.entries(poses).map(([name,k])=>paint(name,k))));
