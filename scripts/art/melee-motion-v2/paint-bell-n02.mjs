import {exportPose,groundLayers,line,pivot,plane,solidPoint,sources,transfer} from './motion-pixels.mjs';
import {beam,brass as p,follow,texture} from './bell-motion.mjs';

const waist=[82,112], crown=[68,92], g0=[48,117], leash=[73,91], livery=[84,89];
const snout=[[49,102],[53,95],[58,88],[61,81],[66,77],[71,77],[77,79],[82,84],
  [85,91],[82,100],[78,105],[70,107],[63,106],[57,105],[50,106]];
const chassis=[[61,104],[72,98],[83,97],[96,100],[105,104],[115,105],[126,110],[134,114],[137,119],
  [132,123],[123,125],[114,125],[104,122],[95,122],[84,122],[76,120],[67,120],[61,117],[58,112]];
const bib=[[80,84],[87,85],[93,90],[100,95],[106,103],[109,108],[107,112],[103,108],[99,106],
  [98,110],[94,109],[91,103],[88,99],[85,101],[82,96],[80,91]];
const fork=[[23,125],[28,123],[33,119],[39,116],[43,113],[49,111],[54,112],[54,117],
  [49,121],[44,124],[40,126],[34,129],[29,131],[25,131],[23,130]];
const lowerFeet=[
  [[45,123],[49,125],[48,132],[49,138],[46,143],[35,144],[34,142],[37,139],[40,136],[41,130]],
  [[62,122],[67,123],[69,127],[68,134],[70,140],[65,144],[57,144],[56,141],[60,137],[60,130]],
  [[101,119],[106,122],[108,127],[109,133],[113,140],[112,144],[102,144],[100,142],[103,138],[101,131],[99,126]],
  [[112,119],[116,124],[118,131],[120,138],[125,141],[124,144],[113,144],[111,141],[112,136],[110,130],[109,124]],
];
const root=[[52,110],[67,110],[100,110],[109,111]], knee=[[46,125],[65,127],[105,124],[115,125]], stop=[[43,141],[63,141],[107,141],[119,141]];
const keys={
  recoil:{body:[3,0,.07],head:[1,-3,.09],rail:[2,-4,-.19],feet:[0,1,3,2],sash:-.11,droop:3,
    cue:'the-empty-low-slide-rings-up-on-the-front-joint'},
  'reload-draw':{body:[0,4,-.13],head:[-1,2,-.12],rail:[2,7,-.15],feet:[-1,1,2,3],sash:.19,droop:8,
    cue:'the-foreshaft-folds-under-the-visor-to-catch-the-next-chip'},
  'reload-latch':{body:[1,2,-.07],head:[0,0,-.07],rail:[1,1,-.05],feet:[0,0,1,1],sash:.09,droop:6,
    cue:'the-slide-catches-level-and-the-neck-line-sags'},
  'retreat-cant':{body:[8,-3,.15],head:[-2,0,-.20],rail:[1,1,.11],feet:[5,6,8,6],lift:[0,2],sash:.37,droop:2,
    cue:'opposite-feet-lift-as-the-rail-clears-the-ground'},
  'retreat-set':{body:[8,3,-.08],head:[-2,0,-.05],rail:[0,1,-.07],feet:[6,8,8,7],lift:[1,3],sash:.22,droop:5,
    cue:'the-other-diagonal-takes-weight-at-the-end-of-the-backstep'},
  'crown-recoil':{body:[4,0,.11],head:[5,-2,.20],rail:[0,0,-.04],feet:[0,1,2,3],sash:-.19,droop:4,hit:[70,84],
    cue:'the-visor-kicks-back-higher-than-the-low-slide'},
  'frame-recoil':{body:[-2,7,-.18],head:[-2,3,-.15],rail:[-1,0,-.18],feet:[-3,0,3,4],sash:.26,droop:6,hit:[83,111],
    cue:'the-low-gears-fold-and-the-collar-drops'},
  'axle-recoil':{body:[1,5,.02],head:[-1,1,-.09],rail:[0,2,.04],feet:[-7,-5,4,4],sash:.11,droop:7,hit:[43,134],
    cue:'the-front-shoes-slip-below-the-level-coachwork'},
  'stagger-rock':{body:[-2,7,-.21],head:[-3,3,-.12],rail:[-2,1,-.14],feet:[-4,1,3,5],sash:.28,droop:3,hit:[61,117],
    cue:'the-empty-guide-dips-before-the-back-joints-check-the-fall'},
};

function foot(body,shift,pose,i) {
  const step=pose.feet[i], raised=pose.lift?.includes(i), t=pivot(stop[i],[step,raised?-7:0,step*.010]);
  const a=shift.to(root[i]),b=t.to(knee[i]),heel=t.to([stop[i][0]+1,136]);
  beam(body,a,b,12,i%2?p.hide:p.slate,p.ridge);
  texture(body,sources.idle,a,b,root[i],knee[i],4);
  beam(body,b,heel,8,p.umber,p.bright);
  transfer(body,sources.idle,lowerFeet[i],t);
  if(!raised) line(body,[stop[i][0]+step-5,143],[stop[i][0]+step+4,143],p.ink,2);
}

function track(body,weapon,shift,pose) {
  const t=follow(g0,shift,pose.rail),grip=t.to(g0);
  transfer(weapon,sources.idle,fork,t);
  beam(weapon,grip,t.to([27,127]),7,p.hide,p.bright);
  line(weapon,t.to([26,126]),t.to([42,117]),p.bronze,1);
  for(const a of [[30,124],[35,121],[42,118]]) weapon.put(...t.to(a),p.edge);
  const pin=shift.to([57,113]);
  beam(body,pin,grip,12,p.hide,p.ridge);
  texture(body,sources.idle,pin,grip,[59,111],[50,115],4);
  body.ellipse(...pin,4,4,p.ink);
  body.ellipse(pin[0],pin[1],3,3,p.umber);
  line(body,[pin[0]-2,pin[1]-2],[pin[0]+1,pin[1]-2],p.warm,1);
  groundLayers([weapon]);
  const [u,v]=t.to([26,127]);
  return {grip,tip:solidPoint(weapon,[u,Math.min(v,143)],7),guide:t.to([49,115])};
}

function compose(name,pose) {
  const body=plane(),weapon=plane(),scarf=plane(),cord=plane(),composed=plane();
  const shift=pivot(waist,pose.body), head=follow(crown,shift,pose.head), silk=follow(livery,shift,[0,0,pose.sash]);
  for(const i of [3,1,2,0]) foot(body,shift,pose,i);
  beam(body,shift.to([68,111]),shift.to([116,113]),18,p.slate,p.ridge);
  transfer(body,sources.idle,chassis,shift);
  const rail=track(body,weapon,shift,pose), knot=head.to(leash);
  const a=silk.to(livery), lower=[knot[0]+2,knot[1]+20+pose.droop];
  transfer(scarf,sources.idle,bib,silk);
  beam(scarf,a,silk.to([93,93]),5,p.ox,p.red);
  beam(body,shift.to([76,100]),a,7,p.hide,p.ridge);
  beam(body,shift.to([72,107]),head.to([73,93]),13,p.hide,p.ridge);
  transfer(body,sources.idle,snout,head);
  beam(cord,knot,lower,4,p.bronze,p.bright);
  beam(cord,lower,rail.guide,3,p.umber,p.warm);
  groundLayers([body,weapon,cord,scarf]);
  for(const l of [scarf,body,cord,weapon]) transfer(composed,l.albedo);
  return exportPose(name,{body,weapon,scarf,cord,composed},{grip:rail.grip,tip:rail.tip,hit:pose.hit,orientation:pose.cue,
    weapon_order:'front',loose_layers:{
      scarf:{anchor:a,tip:solidPoint(scarf,silk.to([105,106]),7),layer:'back'},
      cord:{anchor:knot,tip:solidPoint(cord,lower,5),layer:'front'}
    }});
}

process.stdout.write(JSON.stringify(Object.entries(keys).map(([id,pose])=>compose(id,pose))));
