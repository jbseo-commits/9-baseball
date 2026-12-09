import { exportPose, groundLayers, line, pivot, plane, solidPoint, sources, transfer } from './motion-pixels.mjs';

const ink=0x211a23, soot=0x2a2028, seam=0x312229, coat=0x3f3036, fold=0x4b3a3e;
const gloss=0x645055, dim=0x49352f, leather=0x584137, wood=0x6b4d40, edge=0x926e59;
const oxide=0x763f43, red=0x9d5858, cloth=0x552e33, brass=0xb89679, linen=0xe1d0b7;
const core=[74,91], neck=[71,45], tie=[80,49], mantle=[84,60];
const cap=[[59,26],[64,24],[71,24],[76,23],[82,25],[87,27],[88,30],[86,34],[82,37],
  [81,41],[79,43],[76,46],[70,48],[67,44],[64,43],[61,39],[61,35],[60,32],[55,31],[55,28]];
const chest=[[62,47],[68,43],[74,43],[81,44],[87,47],[89,58],[89,69],[87,79],[83,91],[86,100],
  [80,110],[74,108],[71,106],[67,110],[62,105],[60,99],[62,91],[62,81],[59,74],[58,61]];
const shoulderLap=[[69,47],[74,45],[79,46],[83,49],[86,53],[84,59],[80,63],[75,62],[71,58],[68,55]];
const capeShape=[[82,55],[86,55],[88,60],[94,63],[96,69],[104,72],[115,74],[116,82],[111,83],[104,79],
  [102,81],[103,85],[111,90],[118,94],[116,101],[111,99],[109,103],[111,113],[106,114],[101,110],
  [97,103],[96,110],[92,109],[88,103],[86,92],[85,79],[82,68]];
const scarfShape=[[76,45],[80,44],[83,46],[86,46],[91,44],[94,45],[95,48],[91,49],
  [87,50],[86,54],[85,58],[81,60],[79,56],[79,52],[76,51]];
const splint=[[69,84],[73,83],[78,88],[79,92],[77,101],[74,107],[69,106],[67,99],[66,91]];
const rearFoot=[[74,105],[80,106],[83,112],[84,121],[85,131],[84,140],[81,144],
  [69,144],[67,141],[72,138],[77,136],[76,126],[74,116]];
const foreFoot=[[66,106],[72,107],[73,114],[72,123],[70,129],[70,137],[66,141],[65,144],
  [54,144],[53,140],[58,138],[62,131],[62,122],[61,115],[63,110]];

const poses={
  recoil:{body:[7,-1,0.15],head:[-1,1,-0.03],feet:[0,3],knees:[[59,109],[88,109]],g:[43,62],el:[56,72],rear:[99,75],
    wick:[-21,-6],silk:-0.14,cape:-0.18,cue:'the-extinguished-wick-kicks-above-the-arm-line'},
  'reload-draw':{body:[-2,7,-0.23],head:[-4,2,-0.08],feet:[-1,1],knees:[[53,114],[83,116]],g:[51,95],el:[53,80],rear:[56,84],
    wick:[-17,-12],silk:0.17,cape:0.22,cue:'the-torch-dips-and-the-free-hand-checks-the-spent-wick'},
  'reload-latch':{body:[1,2,-0.04],head:[0,0,-0.04],feet:[0,0],knees:[[63,110],[81,111]],g:[56,76],el:[64,81],rear:[66,65],
    wick:[-12,-17],silk:0.08,cape:0.09,cue:'fingers-release-the-wick-as-the-torch-returns-to-a-canted-read'},
  'retreat-cant':{body:[12,-2,0.18],head:[-4,0,-0.16],feet:[5,13],knees:[[73,103],[91,111]],g:[64,67],el:[67,77],rear:[104,80],
    wick:[-11,-18],silk:0.44,cape:0.58,lift:true,cue:'the-front-boot-lifts-as-the-short-cloak-turns-against-the-step'},
  'retreat-set':{body:[10,4,-0.09],head:[-1,1,-0.05],feet:[5,11],knees:[[62,112],[91,114]],g:[60,79],el:[67,84],rear:[103,88],
    wick:[-17,-12],silk:0.20,cape:0.27,cue:'the-heel-replants-and-the-wick-stays-clear-of-the-cloak'},
  'crown-recoil':{body:[5,0,0.16],head:[6,-2,0.24],feet:[-1,3],knees:[[65,112],[90,111]],g:[56,76],el:[66,83],rear:[106,66],
    wick:[-16,-15],silk:0.03,cape:-0.21,hit:[85,30],cue:'the-capped-head-leans-back-beyond-the-scarf-knot'},
  'frame-recoil':{body:[-3,8,-0.26],head:[-2,2,-0.13],feet:[-2,4],knees:[[55,114],[92,116]],g:[46,91],el:[56,89],rear:[61,80],
    wick:[-20,-8],silk:0.37,cape:0.30,hit:[68,71],cue:'the-two-elbows-fold-in-under-the-short-cloak'},
  'axle-recoil':{body:[2,6,0.08],head:[1,0,-0.09],feet:[-10,7],knees:[[48,116],[83,118]],g:[51,80],el:[61,85],rear:[93,93],
    wick:[-17,-14],silk:-0.13,cape:-0.08,hit:[47,119],cue:'the-lower-leg-slips-but-the-wick-stays-up'},
  'stagger-rock':{body:[-4,9,-0.30],head:[-3,5,-0.17],feet:[-5,9],knees:[[53,117],[95,121]],g:[37,100],el:[49,95],rear:[101,75],
    wick:[-19,-9],silk:-0.18,cape:0.19,hit:[64,79],cue:'the-empty-wick-and-the-open-left-hand-counterbalance-a-stumble'},
  'latch-break':{body:[5,7,0.12],head:[-1,1,-0.04],feet:[-2,3],knees:[[63,115],[94,118]],g:[53,92],el:[65,92],rear:[96,80],
    wick:[-19,-11],silk:-0.08,cape:-0.23,crack:true,hit:[49,85],cue:'the-top-brace-of-the-wick-splits-above-the-hand'},
  'broken-rest':{body:[3,3,-0.06],head:[0,0,-0.04],feet:[-1,2],knees:[[63,112],[83,115]],g:[55,84],el:[64,85],rear:[91,82],
    wick:[-14,-15],silk:0.13,cape:0.10,crack:true,cue:'the-damaged-wick-hangs-below-the-original-grip'},
};

function follow(point,shift,angle) {
  const [x,y]=shift.to(point);
  return pivot(point,[x-point[0],y-point[1],angle]);
}

function seamLine(image,a,b,width,mid=coat,bright=gloss) {
  line(image,a,b,ink,width);
  line(image,a,b,mid,width-2);
  line(image,[a[0]-1,a[1]-1],[b[0]-1,b[1]-1],bright,1);
}

function knuckles(image,[x,y],lit) {
  image.poly([[x-4,y-1],[x-1,y-4],[x+3,y-3],[x+4,y],[x+2,y+3],[x-2,y+3]],ink);
  line(image,[x-2,y-2],[x+2,y-3],lit,1);
  line(image,[x-3,y],[x+1,y-1],brass,2);
  line(image,[x-2,y+2],[x+2,y+1],edge,1);
}

function foldTexture(image,a,b,width,donorA,donorB) {
  const span=(p,q)=> {
    const dx=q[0]-p[0],dy=q[1]-p[1],len=Math.hypot(dx,dy);
    return {p,dx,dy,len,nx:-dy/len,ny:dx/len};
  };
  const axis=span(a,b), donor=span(donorA,donorB);
  const sample=sources.release;
  for(let y=Math.min(a[1],b[1])-width;y<=Math.max(a[1],b[1])+width;y++) {
    for(let x=Math.min(a[0],b[0])-width;x<=Math.max(a[0],b[0])+width;x++) {
      if(!image.has(x,y)) continue;
      const u=x-a[0],v=y-a[1],t=(u*axis.dx+v*axis.dy)/(axis.len*axis.len),off=u*axis.nx+v*axis.ny;
      if(t<0||t>1||Math.abs(off)>width) continue;
      const sx=Math.round(donor.p[0]+t*donor.dx+off*donor.nx);
      const sy=Math.round(donor.p[1]+t*donor.dy+off*donor.ny), at=(sy*160+sx)*4;
      if(sample[at+3]) image.put(x,y,(sample[at]<<16)|(sample[at+1]<<8)|sample[at+2]);
    }
  }
}

function leg(body,hip,knee,[dx,n],fore) {
  const heel=fore?[63,141]:[80,141], tr=pivot(heel,[dx,n,dx*0.018]);
  const low=tr.to(fore?[66,126]:[80,127]);
  seamLine(body,hip,knee,10,fold,gloss);
  seamLine(body,knee,low,8,coat,edge);
  foldTexture(body,hip,knee,3,fore?[57,105]:[94,106],fore?[48,118]:[103,119]);
  transfer(body,sources.idle,fore?foreFoot:rearFoot,tr);
  const outsole=[heel[0]+dx-1,143+n], ankle=tr.to([heel[0]+1,134]);
  seamLine(body,low,ankle,7,coat,edge);
  seamLine(body,ankle,outsole,6,dim,edge);
  line(body,[outsole[0]-5,outsole[1]],[outsole[0]+4,outsole[1]],ink,2);
  line(body,[outsole[0]-4,outsole[1]-1],[outsole[0]+1,outsole[1]-2],brass,1);
}

function looseLayer(body,part,pose,shift,point,shape,mid,highlight,tip,hart) {
  const tr=follow(point,shift,pose);
  transfer(part,sources.idle,shape,tr);
  const a=tr.to(point), b=solidPoint(part,tr.to(hart),6);
  seamLine(part,a,b,4,mid,highlight);
  const tiePoint=tr.to(mid===cloth?[88,47]:[103,74]);
  seamLine(part,b,tiePoint,3,mid,highlight);
  if(mid===coat) line(part,b,tr.to([93,63]),fold,2);
  return {anchor:a,tip:solidPoint(part,tr.to(tip),9),layer:'back'};
}

function torch(weapon,pose) {
  const grip=pose.g, [u,v]=pose.wick;
  const p=(n,m=0)=>[Math.round(grip[0]+u*n-v*m),Math.round(grip[1]+v*n+u*m)];
  const tip=p(1);
  seamLine(weapon,p(-0.33),tip,5,leather,edge);
  line(weapon,p(-0.3,0.045),p(0.93,0.045),dim,1);
  for(const t of [0.1,0.3,0.72]) {
    line(weapon,p(t,-0.09),p(t,0.09),ink,2);
    line(weapon,p(t,-0.07),p(t+0.04,0.065),brass,1);
  }
  if(pose.crack) {
    seamLine(weapon,p(0.78),p(1.05,-0.19),3,wood,edge);
    line(weapon,p(0.89,-0.07),p(1.15,0.11),edge,1);
    weapon.put(...p(0.93,0.02),soot);
  } else {
    weapon.ellipse(...tip,3,3,ink);
    weapon.ellipse(...p(1.02,-0.01),2,2,wood);
    line(weapon,p(0.97,0.06),p(1.08,-0.04),brass,1);
  }
  return {grip,tip:solidPoint(weapon,tip,5)};
}

function compose(name,pose) {
  const body=plane(),weapon=plane(),scarf=plane(),cape=plane(),composed=plane();
  const shift=pivot(core,pose.body), [x,y]=shift.to(neck);
  const head=pivot(neck,[x-neck[0]+pose.head[0],y-neck[1]+pose.head[1],pose.body[2]+pose.head[2]]);
  leg(body,shift.to([80,102]),pose.knees[1],[pose.feet[1],0],false);
  leg(body,shift.to([67,101]),pose.knees[0],[pose.feet[0],pose.lift?-9:0],true);
  const strands=looseLayer(body,scarf,pose.silk,shift,tie,scarfShape,cloth,red,[91,47],[84,48]);
  const hanging=looseLayer(body,cape,pose.cape,shift,mantle,capeShape,coat,fold,[108,103],[87,64]);
  const offElbow=shift.to([87,72]);
  seamLine(body,shift.to([78,53]),offElbow,11,fold,gloss);
  seamLine(body,offElbow,pose.rear,8,coat,gloss);
  foldTexture(body,shift.to([78,53]),offElbow,3,[94,66],[103,75]);
  foldTexture(body,offElbow,pose.rear,2,[103,75],[117,84]);
  knuckles(body,pose.rear,brass);
  seamLine(body,shift.to([73,57]),shift.to([73,102]),19,coat,gloss);
  transfer(body,sources.idle,chest,shift);
  transfer(body,sources.idle,splint,shift);
  seamLine(body,shift.to([77,51]),hanging.anchor,6,fold,gloss);
  seamLine(body,shift.to([73,49]),strands.anchor,5,cloth,red);
  const start=shift.to([68,56]), e=pose.el, g=pose.g;
  seamLine(body,start,e,10,fold,gloss);
  seamLine(body,e,g,8,coat,brass);
  foldTexture(body,start,e,3,[60,62],[48,64]);
  foldTexture(body,e,g,2,[48,64],[38,64]);
  transfer(body,sources.idle,shoulderLap,shift);
  knuckles(body,g,linen);
  seamLine(body,shift.to([73,53]),head.to([71,42]),6,leather,edge);
  transfer(body,sources.idle,cap,head);
  const held=torch(weapon,pose);
  groundLayers([body,weapon,scarf,cape]);
  for(const image of [cape,scarf,body,weapon]) transfer(composed,image.albedo);
  return exportPose(name,{body,weapon,scarf,cape,composed},{...held,hit:pose.hit,
    orientation:pose.cue,weapon_order:'front',loose_layers:{cape:hanging,scarf:strands}});
}

process.stdout.write(JSON.stringify(Object.entries(poses).map(([name,pose])=>compose(name,pose))));
