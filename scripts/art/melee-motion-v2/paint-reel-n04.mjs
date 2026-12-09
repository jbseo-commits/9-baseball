import {exportPose, groundLayers, line, pivot, plane, solidPoint, sources, transfer} from './motion-pixels.mjs';

const ink=0x231c25, soot=0x322329, linen=0x645152, dark=0x432d2d, ochre=0x79583e, moss=0x57574a;
const brass=0x936a49, bone=0xc2ae96, edge=0xba8c5e;
const hips=[84,112], crown=[79,76];
const cap=[[63,70],[66,66],[70,62],[77,60],[84,59],[89,62],[88,66],[87,70],[90,75],[94,77],
  [89,79],[87,83],[81,86],[75,84],[71,81],[68,78],[65,77],[63,73]];
const chest=[[74,85],[80,81],[86,80],[92,84],[96,90],[96,99],[94,105],[93,111],
  [89,116],[83,116],[78,113],[75,109],[74,101],[72,93]];
const spool=[[91,82],[96,81],[102,82],[106,85],[108,90],[107,94],[104,97],[99,97],
  [95,94],[93,90]];
const forward=[[66,111],[71,108],[76,109],[81,114],[79,119],[75,122],[75,127],[73,132],[74,139],
  [72,143],[67,143],[64,141],[67,137],[68,131],[68,127],[66,121]];
const rear=[[85,116],[92,112],[96,115],[98,121],[96,127],[97,132],[97,137],[99,142],[94,143],
  [89,141],[90,137],[90,132],[87,126],[85,123]];
const green=[[89,92],[94,91],[98,95],[99,100],[101,105],[104,109],[103,113],[99,113],[95,110],[94,106],
  [91,104],[90,99],[88,97]];
const ochreHem=[[90,112],[95,113],[99,117],[104,120],[108,125],[108,129],[103,130],[101,134],
  [98,130],[95,130],[92,125],[89,123],[87,117]];
const wrappedHands=[[65,93],[70,91],[77,91],[81,94],[80,99],[77,101],[70,101],[67,99],[65,97]];
const laden=[[48,93],[51,88],[54,86],[60,86],[65,88],[69,91],[74,93],[76,96],[73,101],
  [68,104],[64,105],[60,108],[54,107],[50,104],[49,100],[47,96]];
const jaw=[[34,69],[39,68],[45,69],[50,72],[54,75],[59,76],[65,76],[69,79],[72,82],[72,85],
  [65,87],[61,86],[56,86],[51,88],[47,90],[40,91],[35,88],[35,85],[39,86],[43,87],[48,86],[52,83],
  [55,81],[53,79],[49,77],[46,75],[42,73],[38,73],[35,74]];
const plans={
  recoil:{torso:[4,-1,.16],face:[1,-1,.10],legs:[0,3],g:[68,91],el:[79,93],brace:[76,99],device:-.16,
    fabric:[.25,-.18],open:true,cue:'both-empty-prongs-tilt-up-after-the-wooden-hoop-clears'},
  'reload-draw':{torso:[-3,5,-.17],face:[-2,2,-.12],legs:[-2,1],g:[64,109],el:[78,100],brace:[73,111],device:.25,
    fabric:[-.18,.24],cue:'the-low-hand-catches-the-returned-hoop-between-the-prongs'},
  'reload-latch':{torso:[0,2,-.03],face:[-1,0,-.02],legs:[0,1],g:[72,100],el:[83,95],brace:[77,103],device:-.08,
    fabric:[.13,-.13],cue:'both-hands-twist-in-as-the-jaw-latches-at-chest-height'},
  'retreat-cant':{torso:[7,-2,.21],face:[0,-1,.10],legs:[4,8],g:[77,97],el:[87,92],brace:[85,100],device:-.30,
    fabric:[-.24,-.31],lift:true,cue:'the-near-boot-lifts-and-the-jaw-shifts-in-close-to-the-body'},
  'retreat-set':{torso:[8,1,-.07],face:[-2,0,-.08],legs:[6,11],g:[81,105],el:[89,99],brace:[87,107],device:.15,
    fabric:[.15,.20],cue:'the-far-boot-anchors-and-the-coat-falls-behind-the-loaded-jaw'},
  'crown-recoil':{torso:[3,1,.10],face:[4,-4,.29],legs:[1,2],g:[76,102],el:[86,93],brace:[82,105],device:.17,
    fabric:[.27,-.10],hit:[76,64],cue:'the-cap-rears-back-with-the-jaw-held-steady-at-the-waist'},
  'frame-recoil':{torso:[-3,6,-.22],face:[-3,2,-.12],legs:[-3,3],g:[65,109],el:[83,102],brace:[74,111],device:.28,
    fabric:[.20,-.27],hit:[84,97],cue:'the-shoulders-fold-and-the-hoop-is-cradled-against-the-hips'},
  'axle-recoil':{torso:[1,5,.06],face:[0,0,-.08],legs:[-5,4],g:[71,109],el:[86,105],brace:[80,111],device:.21,
    fabric:[-.08,.29],hit:[72,125],cue:'the-front-knee-sinks-before-the-weapon-is-raised-again'},
  'stagger-rock':{torso:[-5,7,-.26],face:[-2,3,-.19],legs:[-5,5],g:[57,112],el:[74,103],brace:[72,112],device:.32,
    fabric:[.28,.26],hit:[81,105],cue:'the-low-jaw-extends-as-the-back-pair-of-cloth-panels-lags'},
};

function seam(layer,a,b,w,color,highlight) {
  line(layer,a,b,ink,w);
  line(layer,a,b,color,w-2);
  if(w>=4) line(layer,[a[0]-1,a[1]-1],[b[0]-1,b[1]-1],highlight,1);
}

function attach(root,shift,[x,y,angle]) {
  const [u,v]=shift.to(root);
  return pivot(root,[u-root[0]+x,v-root[1]+y,angle]);
}

function cloth(plane,body,shift,{root,tip,base,shape,angle,side,color}) {
  const t=attach(root,shift,[0,0,angle]),anchor=t.to(root);
  transfer(plane,sources.idle,shape,t);
  seam(plane,anchor,t.to(base),5,color,linen);
  seam(body,shift.to([root[0]-3,root[1]-3]),anchor,7,dark,linen);
  return {anchor,tip:solidPoint(plane,t.to(tip),6),layer:side};
}

function launcher(weapon,p) {
  const [x,y]=p.g, root=p.open?[67,83]:[71,96], to=pivot(root,[x-root[0],y-root[1],p.device]);
  transfer(weapon,p.open?sources.release:sources.idle,p.open?jaw:laden,to);
  seam(weapon,p.g,to.to(p.open?[61,82]:[68,95]),6,ochre,edge);
  if(p.open) {
    seam(weapon,to.to([55,80]),to.to([48,86]),4,ochre,brass);
    seam(weapon,to.to([58,78]),to.to([48,75]),4,ochre,brass);
  }
  return solidPoint(weapon,to.to(p.open?[37,71]:[51,97]),8);
}

function paint(name,p) {
  const body=plane(),weapon=plane(),scarf=plane(),hem=plane(),composed=plane();
  const shift=pivot(hips,p.torso),head=attach(crown,shift,p.face);
  const [left,right]=p.legs, near=pivot([70,142],[left,p.lift?-5:0,left*.014]),
    far=pivot([93,142],[right,0,-right*.015]);
  seam(body,shift.to([81,112]),near.to([74,120]),10,soot,linen);
  seam(body,shift.to([90,112]),far.to([93,120]),11,dark,linen);
  transfer(body,sources.idle,rear,far);
  transfer(body,sources.idle,forward,near);
  line(body,far.to([90,143]),far.to([98,143]),ink,1);
  if(!p.lift) line(body,near.to([65,143]),near.to([72,143]),ink,1);
  const hemRig=cloth(hem,body,shift,{root:[92,115],tip:[102,130],base:[96,120],shape:ochreHem,
    angle:p.fabric[1],side:'back',color:ochre});
  const scarfRig=cloth(scarf,body,shift,{root:[93,94],tip:[101,109],base:[95,99],shape:green,
    angle:p.fabric[0],side:'back',color:moss});
  seam(body,shift.to([83,89]),shift.to([86,112]),14,soot,linen);
  transfer(body,sources.idle,chest,shift);
  seam(body,shift.to([90,88]),shift.to([98,89]),10,dark,brass);
  transfer(body,sources.idle,spool,shift);
  seam(body,shift.to([83,88]),p.el,9,ochre,bone);
  seam(body,p.el,p.g,7,brass,bone);
  seam(body,shift.to([87,90]),p.brace,8,dark,brass);
  transfer(body,sources.idle,wrappedHands,pivot([73,96],[p.g[0]-73,p.g[1]-96,p.torso[2]]));
  body.ellipse(...p.g,3,3,ink);
  line(body,[p.g[0]-2,p.g[1]-1],[p.g[0]+1,p.g[1]-1],edge,1);
  seam(body,shift.to([84,89]),head.to([81,81]),8,dark,ochre);
  transfer(body,sources.idle,cap,head);
  const tip=launcher(weapon,p);
  groundLayers([body,weapon,hem,scarf]);
  for(const layer of [hem,scarf,body,weapon]) transfer(composed,layer.albedo);
  return exportPose(name,{body,weapon,scarf,hem,composed},{grip:p.g,tip,hit:p.hit,orientation:p.cue,
    weapon_order:'front',loose_layers:{scarf:scarfRig,hem:hemRig}});
}

process.stdout.write(JSON.stringify(Object.entries(plans).map(([id,p])=>paint(id,p))));
