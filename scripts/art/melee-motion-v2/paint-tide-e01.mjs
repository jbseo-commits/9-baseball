import {exportPose,groundLayers,line,pivot,plane,solidPoint,sources,transfer} from './motion-pixels.mjs';

const ink=0x231c25, soot=0x322329, strap=0x554038, earth=0x694d3a, bark=0x79583e;
const sand=0x936a49, tan=0xa67c52, chalk=0xd9c5a6, flint=0xc2ae96, slate=0x47383b;
const moss=0x57574a, olive=0x686756, drab=0x645152, warm=0x87716d;
const pivotBody=[80,110], back=[95,82], yard=[95,42], jawPivot=[63,89];
const shell=[[46,76],[52,69],[59,67],[63,63],[69,64],[71,61],[77,62],[83,61],[89,63],[96,65],
  [102,69],[109,74],[112,82],[111,90],[107,94],[103,93],[98,89],[88,85],[79,83],[69,81],[57,81],[47,82]];
const head=[[40,84],[45,78],[53,76],[62,77],[68,80],[72,86],[70,96],[63,106],[58,110],[47,106],
  [41,101],[37,95],[37,89]];
const hull=[[67,80],[80,80],[94,83],[104,87],[108,97],[109,108],[104,123],[98,132],[85,130],
  [81,128],[76,126],[69,126],[61,122],[61,112],[61,102],[64,92]];
const sleeve=[[68,103],[73,100],[79,101],[84,104],[86,109],[83,115],[79,118],[73,117],[67,113]];
const sailShape=[[96,41],[99,44],[106,47],[112,50],[119,53],[121,56],[121,60],[124,65],[124,70],
  [122,68],[121,74],[122,80],[120,84],[118,80],[117,75],[114,78],[112,72],[108,70],[105,66],[100,64],[99,58],[97,53]];
const foreFoot=[[43,118],[43,117],[49,119],[52,124],[49,130],[46,133],[46,136],[44,142],
  [36,143],[32,143],[32,140],[36,138],[39,134],[41,127]];
const rearFoot=[[95,119],[100,117],[106,119],[109,125],[110,134],[114,139],[113,143],
  [100,144],[96,141],[96,137],[99,133],[96,127]];
const upperClosed=[[48,90],[55,86],[65,86],[72,88],[77,92],[75,96],[69,101],[62,103],[54,102],[48,99],[43,96]];
const upperOpen=[[36,57],[41,56],[47,57],[51,59],[56,64],[60,72],[63,78],[69,80],[69,86],[62,85],[56,82],
  [53,76],[50,66],[45,63],[39,61],[35,61]];
const lowerOpen=[[26,80],[31,82],[37,87],[45,89],[51,89],[58,86],[63,85],[67,86],[69,91],[63,97],[56,99],
  [47,100],[40,99],[33,94],[28,89]];
const motions={
  recoil:{body:[4,0,.14],tail:-.12,knees:[[48,118],[101,122]],feet:[0,3],hinge:[0,0,.13],jaw:'open',hand:[77,110],
    cue:'the-open-salt-jaw-kicks-up-after-the-long-shot'},
  'reload-draw':{body:[-2,5,-.14],tail:.14,knees:[[48,120],[98,123]],feet:[-2,1],hinge:[1,3,-.23],jaw:'open',hand:[72,114],
    cue:'the-lower-pincer-cups-toward-the-chest-for-loading'},
  'reload-latch':{body:[1,4,-.04],tail:-.06,knees:[[47,119],[102,123]],feet:[-1,1],hinge:[0,0,-.05],jaw:'shut',hand:[75,110],
    cue:'two-plates-meet-while-the-salt-cap-settles'},
  'retreat-cant':{body:[10,-2,.17],tail:.33,knees:[[57,113],[112,122]],feet:[5,9],hinge:[-1,-1,.05],jaw:'shut',hand:[88,108],lift:true,
    cue:'rear-foot-load-tilts-the-shell-and-the-sail-lags'},
  'retreat-set':{body:[10,4,-.07],tail:.22,knees:[[56,123],[107,122]],feet:[6,10],hinge:[1,0,-.03],jaw:'shut',hand:[82,116],
    cue:'the-fore-heel-plants-under-the-closed-front-shell'},
  'crown-recoil':{body:[5,0,.16],tail:-.15,knees:[[49,120],[104,122]],feet:[0,2],hinge:[-2,0,-.02],jaw:'shut',hand:[79,109],hit:[75,64],
    cue:'the-hood-crest-tips-back-over-the-closed-shell'},
  'frame-recoil':{body:[-4,7,-.21],tail:.18,knees:[[44,121],[102,125]],feet:[-3,3],hinge:[-1,6,-.18],jaw:'shut',hand:[71,118],hit:[80,89],
    cue:'the-head-and-closed-jaw-tuck-under-the-bright-cap'},
  'axle-recoil':{body:[1,6,.03],tail:-.08,knees:[[42,126],[99,124]],feet:[-8,4],hinge:[0,2,.05],jaw:'shut',hand:[75,114],hit:[44,130],
    cue:'one-knee-folds-and-the-crest-stays-level'},
  'stagger-rock':{body:[-3,7,-.22],tail:.25,knees:[[49,121],[105,125]],feet:[-4,6],hinge:[-4,4,-.16],jaw:'open',hand:[66,118],hit:[63,96],
    cue:'the-empty-shell-opens-low-while-the-pole-rolls-back'},
  'latch-break':{body:[2,6,.09],tail:-.15,knees:[[47,122],[103,125]],feet:[0,4],hinge:[1,4,-.01],jaw:'crack',hand:[78,115],hit:[54,91],
    cue:'the-upper-front-edge-chips-with-the-hinge-still-attached'},
  'broken-rest':{body:[3,4,-.05],tail:.13,knees:[[51,123],[104,125]],feet:[0,3],hinge:[0,3,-.09],jaw:'crack',hand:[79,114],
    cue:'the-chipped-upper-rim-settles-against-the-closed-lower-jaw'},
  'low-recoil':{body:[4,6,-.07],tail:.18,knees:[[50,128],[105,127]],feet:[0,4],hinge:[-3,16,-.05],jaw:'open',hand:[73,120],
    cue:'both-knees-stay-low-after-the-waist-height-shot'},
  'low-draw':{body:[1,8,-.21],tail:-.17,knees:[[42,128],[108,129]],feet:[-3,4],hinge:[3,14,.12],jaw:'open',hand:[71,124],
    cue:'the-lower-rim-folds-up-before-the-knees-straighten'},
  'low-latch':{body:[4,4,-.04],tail:.10,knees:[[50,123],[104,125]],feet:[0,3],hinge:[3,6,.01],jaw:'shut',hand:[81,116],
    cue:'closed-plates-return-to-the-front-as-the-pole-stands-up'},
};

function beam(image,a,b,width,base,edge) {
  line(image,a,b,ink,width);
  line(image,a,b,base,width-2);
  line(image,[a[0]-1,a[1]-1],[b[0]-1,b[1]-1],edge,1);
}

function follow(point,shift,[dx,dy,angle]) {
  const [x,y]=shift.to(point);
  return pivot(point,[x-point[0]+dx,y-point[1]+dy,angle]);
}

function applyGrain(image,a,b,donorA,donorB,width) {
  const axis=(p,q)=> {
    const dx=q[0]-p[0],dy=q[1]-p[1],len=Math.hypot(dx,dy);
    return {p,dx,dy,len,nx:-dy/len,ny:dx/len};
  };
  const h=axis(a,b),s=axis(donorA,donorB),raw=sources.release;
  for(let y=Math.min(a[1],b[1])-width;y<=Math.max(a[1],b[1])+width;y++) {
    for(let x=Math.min(a[0],b[0])-width;x<=Math.max(a[0],b[0])+width;x++) {
      if(!image.has(x,y)) continue;
      const u=x-a[0],v=y-a[1],t=(u*h.dx+v*h.dy)/(h.len*h.len),off=u*h.nx+v*h.ny;
      if(t<0||t>1||Math.abs(off)>width) continue;
      const sx=Math.round(s.p[0]+s.dx*t+s.nx*off),sy=Math.round(s.p[1]+s.dy*t+s.ny*off);
      const i=(sy*160+sx)*4;
      if(raw[i+3]) image.put(x,y,(raw[i]<<16)|(raw[i+1]<<8)|raw[i+2]);
    }
  }
}

function ankle(body,shift,knee,dx,front,lift) {
  const sole=front?[42,141]:[106,141], tr=pivot(sole,[dx,lift?-8:0,dx*(front?.008:-.009)]);
  const thigh=shift.to(front?[65,112]:[93,109]), heel=tr.to([sole[0]+1,135]);
  beam(body,thigh,knee,17,moss,olive);
  beam(body,knee,heel,13,slate,warm);
  applyGrain(body,thigh,knee,front?[68,105]:[91,109],front?[52,121]:[105,126],6);
  applyGrain(body,knee,heel,front?[50,116]:[105,126],front?[42,136]:[105,139],4);
  for(const [u,v] of [[0,1],[3,5],[4,8]]) {
    line(body,[knee[0]-5,knee[1]+u],[knee[0]+3,knee[1]+v],soot,2);
    line(body,[knee[0]-5,knee[1]+u-1],[knee[0]+1,knee[1]+v-1],tan,1);
  }
  transfer(body,sources.idle,front?foreFoot:rearFoot,tr);
  if(!lift) line(body,[sole[0]+dx-6,143],[sole[0]+dx+5,143],ink,2);
}

function sail(body,canvas,shift,state) {
  const lean=state.body[2], pole=follow(yard,shift,[0,0,lean]), loose=follow(yard,shift,[0,0,lean+state.tail]);
  const a=pole.to(yard);
  beam(body,shift.to(back),a,5,earth,tan);
  beam(body,a,pole.to([101,47]),4,bark,tan);
  beam(body,shift.to([89,86]),shift.to([102,101]),5,strap,sand);
  transfer(canvas,sources.idle,sailShape,loose);
  beam(canvas,a,loose.to([107,47]),4,strap,warm);
  return {anchor:a,tip:solidPoint(canvas,loose.to([120,79]),7),layer:'back'};
}

function jaw(weapon,body,shift,state) {
  const tr=follow(jawPivot,shift,state.hinge), p=tr.to;
  const g=p(jawPivot),isOpen=state.jaw==='open';
  if(isOpen) {
    transfer(weapon,sources.release,upperOpen,tr);
    transfer(weapon,sources.release,lowerOpen,tr);
    beam(weapon,g,p([62,81]),10,earth,tan);
    beam(weapon,g,p([62,94]),9,bark,tan);
  } else {
    weapon.poly([[61,86],[69,85],[75,88],[77,92],[74,98],[67,102],[58,102],[50,99],[45,96],[49,91]].map(p),ink);
    weapon.poly([[61,88],[68,86],[73,89],[74,92],[70,96],[64,99],[56,99],[49,97],[48,95],[52,91]].map(p),earth);
    transfer(weapon,sources.idle,upperClosed,tr);
    line(weapon,p([53,94]),p([70,90]),tan,2);
    for(const [u,v] of [[55,91],[60,89],[65,89],[70,87]]) weapon.put(...p([u,v]),chalk);
    if(state.jaw==='crack') {
      weapon.poly([[48,90],[54,88],[58,88],[57,93],[53,94],[51,92]].map(p),ink);
      line(weapon,p([54,93]),p([59,89]),flint,1);
    }
  }
  const joint=shift.to([74,89]);
  beam(body,joint,g,12,moss,tan);
  applyGrain(body,joint,g,[75,92],[64,87],4);
  body.ellipse(...g,4,4,ink);
  body.ellipse(g[0],g[1],3,3,earth);
  line(body,[g[0]-1,g[1]-2],[g[0]+1,g[1]-2],flint,1);
  return {grip:g,tip:solidPoint(weapon,p(isOpen?[36,83]:[49,94]),8)};
}

function compose(name,state) {
  const body=plane(),weapon=plane(),flag=plane(),composed=plane();
  const shift=pivot(pivotBody,state.body);
  ankle(body,shift,state.knees[1],state.feet[1],false,false);
  ankle(body,shift,state.knees[0],state.feet[0],true,state.lift);
  const cloth=sail(body,flag,shift,state);
  beam(body,shift.to([83,84]),shift.to([84,117]),27,moss,drab);
  transfer(body,sources.idle,hull,shift);
  transfer(body,sources.idle,head,shift);
  const held=jaw(weapon,body,shift,state);
  const elbow=shift.to([81,103]);
  beam(body,shift.to([92,92]),elbow,14,slate,warm);
  beam(body,elbow,state.hand,11,strap,sand);
  transfer(body,sources.idle,sleeve,follow([78,108],shift,[0,0,state.body[2]]));
  body.ellipse(...state.hand,4,4,ink);
  line(body,[state.hand[0]-3,state.hand[1]-1],[state.hand[0]+1,state.hand[1]-2],flint,2);
  transfer(body,sources.idle,shell,shift);
  groundLayers([body,weapon,flag]);
  for(const l of [flag,body,weapon]) transfer(composed,l.albedo);
  return exportPose(name,{body,weapon,sail:flag,composed},{...held,hit:state.hit,
    orientation:state.cue,weapon_order:'front',loose_layers:{sail:cloth}});
}

process.stdout.write(JSON.stringify(Object.entries(motions).map(([id,pose])=>compose(id,pose))));
