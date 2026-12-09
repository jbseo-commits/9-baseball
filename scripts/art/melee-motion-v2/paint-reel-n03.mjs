import {exportPose, groundLayers, line, pivot, plane, solidPoint, sources, transfer} from './motion-pixels.mjs';

const ink=0x231c25, iron=0x514954, olive=0x57574a, dark=0x322329;
const wood=0x694d3a, brass=0x936a49, bronze=0xba8c5e, pale=0xc2ae96;
const spine=[86,112], pin=[91,101], strap=[89,110];
const hull=[[57,112],[62,105],[72,101],[80,98],[87,96],[98,98],[106,101],[111,107],
  [112,115],[108,120],[102,123],[94,125],[88,126],[82,124],[76,125],[70,121],[63,121],[58,118]];
const back=[[80,80],[87,79],[95,79],[102,82],[108,87],[112,93],[114,100],[113,105],
  [107,109],[101,108],[97,104],[95,100],[89,96],[86,91],[81,86]];
const straps=[[84,108],[89,107],[94,108],[97,111],[96,118],[95,124],[94,129],[91,133],[88,132],[88,126],[86,120],[85,114]];
const frontShell=[[44,133],[46,127],[49,122],[53,118],[56,118],[59,121],[56,126],[52,129],[50,135],
  [46,140],[44,138]];
const centerShell=[[64,137],[67,130],[69,125],[74,120],[79,121],[80,124],[76,128],
  [73,131],[71,136],[69,141],[67,143],[64,143]];
const behindShell=[[100,120],[104,123],[104,129],[105,135],[105,138],[101,139],[99,135],[98,131],[98,125]];
const rearShell=[[103,118],[107,116],[111,120],[115,125],[118,131],[120,137],[120,141],[117,139],[115,134],[112,129],[108,126],[104,123]];
const magnet=[[25,97],[32,95],[40,97],[44,99],[49,100],[51,103],[49,107],[43,110],[37,112],
  [33,116],[30,117],[28,115],[29,112],[34,109],[39,106],[43,103],[38,101],[34,102],[29,104],[24,103],[23,100]];
const blocker=[[45,109],[48,104],[52,101],[55,99],[61,100],[63,103],[61,107],[57,110],[53,114],[50,115],[47,114]];
const plans={
  recoil:{body:[4,-2,.12],step:[0,1,2,3],feeder:[94,99],upper:[78,86],knuckle:[65,97],jaw:[56,104],
    angle:.28,rag:-.26,open:true,cue:'the-upper-hinge-bends-back-after-the-low-release'},
  'reload-draw':{body:[-2,4,-.11],step:[-2,0,2,1],feeder:[91,103],upper:[77,91],knuckle:[59,104],jaw:[53,115],
    angle:-.14,rag:.27,cue:'the-claw-scoops-up-the-returned-magnet-under-the-front-link'},
  'reload-latch':{body:[0,1,.05],step:[-1,1,0,1],feeder:[92,102],upper:[73,92],knuckle:[61,105],jaw:[55,113],
    angle:.13,rag:-.12,cue:'the-short-lock-spans-both-links-when-the-magnet-seats'},
  'retreat-cant':{body:[8,-3,.15],step:[4,4,8,9],feeder:[102,98],upper:[86,89],knuckle:[79,103],jaw:[72,110],
    angle:.39,rag:-.22,lift:true,cue:'the-light-front-foot-lifts-before-the-rear-legs-set'},
  'retreat-set':{body:[8,2,-.06],step:[9,7,8,9],feeder:[100,104],upper:[85,94],knuckle:[74,106],jaw:[66,113],
    angle:.21,rag:.19,cue:'the-hull-drops-and-the-four-feet-widen-under-the-folded-arm'},
  'crown-recoil':{body:[3,0,.09],step:[0,1,1,2],feeder:[95,99],upper:[77,83],knuckle:[68,101],jaw:[60,108],
    angle:-.22,rag:.20,hit:[99,83],cue:'the-spool-housing-tilts-and-the-high-link-tucks-below-it'},
  'frame-recoil':{body:[-4,6,-.19],step:[-3,-1,0,3],feeder:[88,108],upper:[72,94],knuckle:[61,110],jaw:[52,118],
    angle:-.23,rag:.27,hit:[86,111],cue:'the-ribbed-hull-folds-and-the-low-link-hangs-below-the-rim'},
  'axle-recoil':{body:[0,4,.11],step:[-7,-4,0,4],feeder:[92,106],upper:[78,92],knuckle:[68,106],jaw:[60,117],
    angle:.18,rag:-.24,hit:[64,125],cue:'the-front-legs-splay-as-the-weapon-drops'},
  'stagger-rock':{body:[-4,8,-.23],step:[-4,-2,3,5],feeder:[87,112],upper:[74,101],knuckle:[56,111],jaw:[48,122],
    angle:-.31,rag:.29,hit:[75,116],cue:'the-front-hinge-dips-while-the-back-pair-still-supports-the-spool'},
};

function strut(layer,a,b,w,fill,metal) {
  line(layer,a,b,ink,w);
  line(layer,a,b,fill,w-2);
  line(layer,[a[0]-1,a[1]-1],[b[0]-1,b[1]-1],metal,1);
}

function rivet(layer,[x,y],size) {
  layer.ellipse(x,y,size,size,ink);
  layer.ellipse(x,y,size-1,size-1,wood);
  line(layer,[x-2,y-1],[x+1,y-2],brass,1);
  layer.put(x-1,y-1,pale);
  layer.put(x,y,iron);
}

function follow(root,to,angle) {
  const [x,y]=to(root);
  return pivot(root,[x-root[0],y-root[1],angle]);
}

const feet=[
  {hip:[79,114],knee:[56,121],toe:[46,138],plate:frontShell,front:true},
  {hip:[88,116],knee:[76,124],toe:[66,143],plate:centerShell,front:true},
  {hip:[94,114],knee:[100,123],toe:[103,137],plate:behindShell,front:false},
  {hip:[104,111],knee:[110,122],toe:[119,141],plate:rearShell,front:false},
];

function leg(body,f,shift,pose,i) {
  const hip=shift.to(f.hip),[x,y]=shift.to(f.knee),d=pose.step[i],knee=[x+Math.round(d/3),y+(pose.lift&&i===0?-5:0)];
  const step=pivot(f.toe,[d,pose.lift&&i===0?-5:0,(f.front?.016:-.018)*d]),toe=step.to(f.toe);
  strut(body,hip,knee,f.front?10:8,f.front?wood:dark,brass);
  strut(body,knee,toe,6,wood,brass);
  transfer(body,sources.idle,f.plate,step);
  rivet(body,knee,3);
  if(i===1) line(body,step.to([64,143]),step.to([68,143]),ink,1);
}

const reach=[[53,93],[58,91],[65,88],[71,82],[74,78],[77,78],[78,82],[73,86],[68,90],[62,94],[56,97],[52,97]];
const axle=[[75,78],[79,78],[82,81],[84,84],[87,88],[92,90],[94,94],[92,97],[87,97],[82,92],
  [79,87],[76,84]];
const joint=[[51,91],[55,90],[59,93],[59,98],[56,101],[52,101],[49,98],[49,94]];

function fit([a,b],[c,d]) {
  const sx=b[0]-a[0],sy=b[1]-a[1],dx=d[0]-c[0],dy=d[1]-c[1],sl=Math.hypot(sx,sy),dl=Math.hypot(dx,dy);
  return {from(x,y) {
    const u=x-c[0],v=y-c[1],t=(u*dx+v*dy)/(dl*dl),w=(-u*dy+v*dx)/dl;
    return [Math.round(a[0]+sx*t-sy*w/sl),Math.round(a[1]+sy*t+sx*w/sl)];
  }};
}

function machine(weapon,p) {
  const {feeder,upper,knuckle,jaw}=p;
  const stop=[feeder[0]-4,feeder[1]+1], pin=[knuckle[0]+2,knuckle[1]+1];
  strut(weapon,stop,pin,4,dark,iron);
  strut(weapon,feeder,upper,7,dark,iron);
  strut(weapon,upper,knuckle,7,wood,brass);
  strut(weapon,knuckle,jaw,7,iron,bronze);
  transfer(weapon,sources.release,axle,fit([[88,93],[77,80]],[feeder,upper]));
  transfer(weapon,sources.release,reach,fit([[76,81],[54,96]],[upper,knuckle]));
  for(const [d,at] of [[upper,[76,81]],[knuckle,[54,96]]]) {
    const [x,y]=d;
    rivet(weapon,d,3);
    if(d===knuckle) transfer(weapon,sources.release,joint,pivot(at,[x-at[0],y-at[1],.17]));
  }
  if(p.open) {
    const move=pivot([45,103],[jaw[0]-45,jaw[1]-103,p.angle]);
    transfer(weapon,sources.release,magnet,move);
    strut(weapon,jaw,move.to([40,102]),6,iron,bronze);
  } else {
    const move=pivot([57,103],[jaw[0]-57,jaw[1]-103,p.angle]);
    transfer(weapon,sources.idle,blocker,move);
    strut(weapon,jaw,move.to([52,109]),6,iron,bronze);
  }
  rivet(weapon,feeder,4);
  return solidPoint(weapon,[jaw[0]-(p.open?16:6),jaw[1]+2],12);
}

function paint(name,p) {
  const body=plane(),weapon=plane(),rag=plane(),composed=plane();
  const shift=pivot(spine,p.body), scarf=follow(strap,shift.to,p.rag);
  for(const i of [2,0,3,1]) leg(body,feet[i],shift,p,i);
  strut(body,shift.to([71,115]),shift.to([101,113]),17,iron,bronze);
  transfer(body,sources.idle,hull,shift);
  strut(body,shift.to([93,103]),shift.to([98,93]),14,dark,iron);
  transfer(body,sources.idle,back,shift);
  strut(body,shift.to(pin),p.feeder,8,wood,bronze);
  rivet(body,p.feeder,4);
  const anchor=scarf.to(strap);
  strut(body,shift.to([85,109]),anchor,7,olive,iron);
  transfer(rag,sources.idle,straps,scarf);
  strut(rag,anchor,scarf.to([90,116]),6,olive,iron);
  const tip=machine(weapon,p);
  groundLayers([body,rag,weapon]);
  for(const layer of [body,rag,weapon]) transfer(composed,layer.albedo);
  return exportPose(name,{body,weapon,rag,composed},{grip:p.feeder,tip,hit:p.hit,orientation:p.cue,
    weapon_order:'front',loose_layers:{rag:{layer:'front',anchor,tip:solidPoint(rag,scarf.to([92,131]),7)}}});
}

process.stdout.write(JSON.stringify(Object.entries(plans).map(([id,p])=>paint(id,p))));
