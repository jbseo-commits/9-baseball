import { exportPose, groundLayers, line, pivot, plane, solidPoint, sources, transfer } from './motion-pixels.mjs';

const ink=0x231c25, seam=0x322329, skin=0x432d2d, wood=0x554038, wale=0x694d3a;
const umber=0x79583e, grain=0x936a49, ash=0x87716d, whet=0xa67c52;
const sand=0xba8c5e, darkLeaf=0x343825, sap=0x68713e, pale=0xc2ae96;
const waist=[79,105], anchor=[94,88], throat=[69,69], cover=[69,105];
const mask=[[50,59],[54,54],[62,51],[66,54],[72,49],[74,53],[79,50],[83,54],
  [87,55],[89,60],[84,64],[82,70],[78,75],[71,78],[66,76],[60,78],[55,75],[52,70],[50,66]];
const rib=[[66,69],[75,61],[84,62],[94,68],[100,76],[102,84],[103,97],
  [99,108],[92,115],[82,115],[77,112],[72,114],[66,108],[60,106],[58,97],[59,90],[62,79]];
const barkShoulder=[[76,68],[82,63],[90,63],[96,67],[101,72],[105,77],[103,85],[98,89],
  [89,88],[80,84],[77,79],[73,77]];
const downFlap=[[64,99],[69,97],[75,97],[80,101],[81,108],[77,115],[76,122],
  [70,127],[67,120],[66,112],[63,106]];
const farBoot=[[88,104],[97,107],[106,109],[110,117],[111,125],[113,133],[116,138],
  [114,143],[95,143],[91,141],[94,136],[94,132],[88,126],[85,119],[86,111]];
const frontBoot=[[46,107],[52,108],[58,113],[58,119],[56,125],[58,131],[57,140],[53,143],
  [33,143],[30,140],[35,135],[41,130],[42,123],[41,117],[43,110]];
const cradle=[[27,89],[31,84],[34,81],[39,82],[40,77],[45,79],[48,78],[53,82],
  [58,86],[61,91],[61,98],[58,103],[53,107],[49,109],[43,107],[37,108],[31,102],[28,97]];
const shapes={
  recoil:{body:[4,0,0.13],head:[0,0,0.08],feet:[-1,4],hand:[46,103],cup:-0.16,flap:0.15,
    coil:[[7,6],[21,-3],[34,-16],[36,-36],[28,-54],[12,-60],[-7,-57],[-25,-52],[-39,-44]],
    cue:'the-empty-root-tip-climbs-after-the-seed-has-left'},
  'reload-draw':{body:[-4,6,-0.09],head:[-2,4,-0.18],feet:[-1,3],hand:[48,112],cup:-0.22,flap:-0.04,
    coil:[[6,8],[20,0],[28,-15],[23,-28],[14,-38],[2,-42],[-8,-34],[-10,-20],[-8,-12]],
    cue:'the-root-tucks-down-as-the-cradle-is-lowered-to-reseat'},
  'reload-latch':{body:[1,3,-0.02],head:[-1,0,-0.03],feet:[0,1],hand:[43,101],cup:0.03,flap:-0.01,
    coil:[[9,3],[19,-9],[21,-25],[18,-39],[6,-49],[-9,-48],[-19,-35],[-20,-20],[-14,-12]],
    cue:'the-inner-turn-closes-and-the-cradle-returns-to-the-front-hand'},
  'retreat-cant':{body:[12,-2,0.20],head:[-2,0,-0.17],feet:[5,11],hand:[51,88],cup:0.16,flap:0.25,lift:true,
    coil:[[5,6],[16,-4],[23,-20],[20,-37],[10,-50],[-5,-54],[-20,-48],[-28,-36],[-26,-28]],
    cue:'the-front-heel-lifts-while-the-coil-hangs-over-the-back-foot'},
  'retreat-set':{body:[10,4,-0.06],head:[0,1,-0.09],feet:[7,12],hand:[54,102],cup:-0.03,flap:-0.12,
    coil:[[5,7],[15,1],[22,-12],[23,-25],[17,-39],[5,-47],[-8,-42],[-13,-33],[-13,-26]],
    cue:'the-back-knee-bends-and-the-outer-turn-settles-behind-the-shoulder'},
  'crown-recoil':{body:[5,1,0.12],head:[5,-4,0.20],feet:[0,3],hand:[53,96],cup:0.15,flap:0.09,hit:[73,53],
    coil:[[9,4],[22,-4],[28,-20],[25,-36],[15,-45],[1,-48],[-14,-41],[-24,-29],[-24,-23]],
    cue:'the-bark-mask-tips-back-faster-than-the-weapon-coil'},
  'frame-recoil':{body:[-3,8,-0.20],head:[-3,2,-0.06],feet:[-2,4],hand:[40,107],cup:-0.18,flap:-0.09,hit:[76,85],
    coil:[[5,10],[18,6],[30,-7],[35,-26],[29,-41],[16,-46],[1,-47],[-12,-40],[-13,-30]],
    cue:'the-chest-folds-over-the-lowered-seed-cradle'},
  'axle-recoil':{body:[0,6,0.06],head:[0,0,-0.08],feet:[-8,6],hand:[46,101],cup:0.06,flap:0.21,hit:[52,122],
    coil:[[9,5],[22,-1],[27,-15],[25,-30],[18,-43],[5,-48],[-8,-44],[-14,-35],[-15,-23]],
    cue:'the-leg-opens-and-the-seed-rest-remains-at-the-front'},
  'stagger-rock':{body:[-4,7,-0.25],head:[-2,4,-0.11],feet:[-5,5],hand:[37,115],cup:-0.29,flap:0.20,hit:[69,92],
    coil:[[4,11],[19,10],[34,-2],[40,-18],[35,-31],[24,-40],[9,-41],[-6,-38],[-21,-32]],
    cue:'the-low-receiver-and-high-root-balance-the-stumble'},
  'latch-break':{body:[4,7,0.13],head:[0,2,0.05],feet:[-2,4],hand:[46,106],cup:0.20,flap:-0.18,hit:[107,65],
    coil:[[4,7],[17,1],[31,-12],[31,-28],[22,-39],[9,-43],[-3,-41]],
    split:true,cue:'the-terminal-hook-splits-but-the-base-remains-on-the-rear-grip'},
  'broken-rest':{body:[3,4,0.01],head:[-1,1,-0.08],feet:[-1,3],hand:[45,104],cup:0.06,flap:-0.08,
    coil:[[8,4],[19,-3],[24,-15],[21,-28],[12,-37],[3,-40],[-9,-36]],
    split:true,cue:'the-shortened-coil-rests-at-the-same-anchor'},
};

function timber(image,points,widths,base,light) {
  for(let i=1;i<points.length;i++) line(image,points[i-1],points[i],ink,widths[i-1]);
  for(let i=1;i<points.length;i++) {
    const a=points[i-1],b=points[i],w=widths[i-1];
    if(w<=2) continue;
    line(image,a,b,base,w-2);
    if(w>4) line(image,[a[0]-1,a[1]-1],[b[0]-1,b[1]-1],light,1);
  }
}

function follow(point,shift,[dx,dy,angle]) {
  const [x,y]=shift.to(point);
  return pivot(point,[x-point[0]+dx,y-point[1]+dy,angle]);
}

function foot(body,shift,dx,front,lift) {
  const pivotPoint=front?[48,141]:[106,141], knee=front?[51,117]:[99,119];
  const tr=pivot(pivotPoint,[dx,lift?-8:0,(front?1:-1)*dx*0.012]);
  const seat=shift.to(front?[66,104]:[87,106]), k=tr.to(knee);
  timber(body,[seat,k,tr.to([knee[0],129])],[15,12],front?wood:skin,ash);
  transfer(body,sources.idle,front?frontBoot:farBoot,tr);
  if(!lift) line(body,[pivotPoint[0]+dx-6,143],[pivotPoint[0]+dx+5,143],ink,2);
}

const releaseGrain=[[111,93],[124,81],[132,64],[128,47],[115,35],
  [100,29],[83,31],[64,35],[44,43],[23,55]];
const releaseWidths=[18,18,17,16,14,12,10,7,4];

function textureRoot(weapon,path,widths) {
  const segment=(a,b)=> {
    const x=b[0]-a[0],y=b[1]-a[1],length=Math.hypot(x,y);
    return {a,x,y,length,nx:y/length,ny:-x/length};
  };
  const segments=path.slice(1).map((end,i)=>segment(path[i],end));
  const donor=releaseGrain.slice(1).map((end,i)=>segment(releaseGrain[i],end));
  const left=Math.min(...path.map(p=>p[0]))-12, right=Math.max(...path.map(p=>p[0]))+12;
  const top=Math.min(...path.map(p=>p[1]))-12, bottom=Math.max(...path.map(p=>p[1]))+12;
  for(let y=top;y<=bottom;y++) for(let x=left;x<=right;x++) {
    if(!weapon.has(x,y)) continue;
    let best=Infinity,u,v;
    for(const [i,s] of segments.entries()) {
      const dx=x-s.a[0],dy=y-s.a[1],q=(dx*s.x+dy*s.y)/(s.length*s.length);
      const t=Math.max(0,Math.min(1,q)), offset=dx*s.nx+dy*s.ny;
      const d=Math.hypot(dx-t*s.x,dy-t*s.y)/widths[i];
      if(d>=best) continue;
      const source=donor[i], scale=releaseWidths[i]/widths[i];
      best=d;
      u=Math.round(source.a[0]+source.x*t+source.nx*offset*scale);
      v=Math.round(source.a[1]+source.y*t+source.ny*offset*scale);
    }
    const i=(v*160+u)*4;
    if(sources.release[i+3]) weapon.put(x,y,
      (sources.release[i]<<16)|(sources.release[i+1]<<8)|sources.release[i+2]);
  }
}

function rootWeapon(weapon,body,shift,pose) {
  const grip=shift.to(anchor), path=[grip,...pose.coil.map(([x,y])=>[grip[0]+x,grip[1]+y])];
  const widths=pose.split?[18,18,17,15,13,9,7]:[18,18,17,16,15,13,10,8,5];
  timber(weapon,path,widths,wood,wale);
  for(let i=1;i<path.length;i++) {
    const [x,y]=path[i-1],[u,v]=path[i], w=widths[i-1];
    const px=(v-y)/Math.hypot(u-x,v-y), py=(x-u)/Math.hypot(u-x,v-y);
    const point=(t,n)=>[Math.round(x+(u-x)*t+px*n),Math.round(y+(v-y)*t+py*n)];
    line(weapon,point(0.02,w*0.32),point(0.82,w*0.22),umber,2);
    line(weapon,point(0.16,-w*0.31),point(0.88,-w*0.2),seam,2);
    line(weapon,point(0.24,w*0.2),point(0.52,w*0.21),grain,1);
    if(w>12) {
      line(weapon,point(0.55,-w*0.16),point(0.94,-w*0.17),wale,1);
      line(weapon,point(0.37,w*0.26),point(0.58,w*0.28),whet,1);
    }
  }
  textureRoot(weapon,path,widths);
  if(pose.split) {
    const [x,y]=path.at(-1);
    timber(weapon,[[x+3,y+2],[x-2,y-2],[x-6,y-4]],[5,3],umber,whet);
    timber(weapon,[[x+3,y+1],[x-2,y+2],[x-4,y+5]],[4,2],wale,grain);
  }
  const shoulder=shift.to([89,78]), elbow=shift.to([104,91]);
  timber(body,[shoulder,elbow,grip],[13,11],skin,ash);
  body.ellipse(...grip,5,5,ink);
  line(body,[grip[0]-3,grip[1]-1],[grip[0]+1,grip[1]-3],umber,2);
  return {grip,tip:solidPoint(weapon,path.at(-1),6)};
}

function barkPlate(image,a,b,width) {
  const dx=b[0]-a[0],dy=b[1]-a[1],length=Math.hypot(dx,dy);
  const point=(t,n)=>[Math.round(a[0]+dx*t-dy/length*n),Math.round(a[1]+dy*t+dx/length*n)];
  const shape=coords=>coords.map(([t,n])=>point(t,n*width));
  image.poly(shape([[0,-0.24],[0.21,-0.52],[0.56,-0.49],[1,-0.31],[0.84,0.15],[0.55,0.5],[0.16,0.36]]),ink);
  image.poly(shape([[0.08,-0.21],[0.28,-0.39],[0.55,-0.35],[0.85,-0.24],[0.76,0.10],[0.52,0.34],[0.23,0.26]]),wale);
  image.poly(shape([[0.09,-0.21],[0.31,-0.39],[0.57,-0.32],[0.73,-0.22],[0.5,-0.05],[0.15,0.07]]),umber);
  line(image,point(0.19,-width*0.22),point(0.49,-width*0.32),grain,1);
  line(image,point(0.39,width*0.12),point(0.64,-width*0.06),wood,1);
  line(image,point(0.52,width*0.2),point(0.73,width*0.06),seam,1);
  image.put(...point(0.24,-width*0.14),whet);
}

function trunk(body,shift) {
  const p=shift.to;
  timber(body,[p([78,76]),p([82,91]),p([83,107]),p([81,111])],[28,25,19],wood,grain);
  for(const [a,b,w] of [
    [[68,75],[72,89],9],[[76,70],[78,86],10],[[85,74],[89,88],8],
    [[67,88],[73,100],10],[[77,86],[80,99],10],[[85,88],[92,100],8],
    [[71,99],[76,111],9],[[79,98],[82,113],9],[[87,99],[88,111],8],
  ]) barkPlate(body,p(a),p(b),w);
  transfer(body,sources.idle,rib,shift,downFlap);
}

function receiver(body,offhand,shift,pose) {
  const grip=pose.hand, swing=pivot([44,94],[grip[0]-44,grip[1]-94,pose.cup]);
  transfer(offhand,sources.idle,cradle,swing);
  const elbow=shift.to([58,98]), shoulder=shift.to([67,75]);
  timber(body,[shoulder,elbow,grip],[11,8],wood,ash);
  const arm=[Math.round((shoulder[0]+elbow[0])/2),Math.round((shoulder[1]+elbow[1])/2)];
  barkPlate(body,shoulder,arm,12);
  barkPlate(body,arm,elbow,10);
  barkPlate(body,elbow,grip,9);
  timber(offhand,[grip,swing.to([53,95])],[6],wood,sand);
  body.ellipse(...grip,4,4,ink);
  line(body,[grip[0]-2,grip[1]-1],[grip[0]+2,grip[1]-2],pale,2);
  return {grip,tip:solidPoint(offhand,swing.to([30,94]),5),kind:'seed-cradle',layer:'front'};
}

function belt(body,hem,shift,pose) {
  const move=follow(cover,shift,[0,0,pose.flap]), a=move.to(cover);
  transfer(hem,sources.idle,downFlap,move);
  timber(body,[shift.to([75,96]),a],[7],skin,umber);
  timber(hem,[a,move.to([72,113])],[6],darkLeaf,sap);
  return {anchor:a,tip:solidPoint(hem,move.to([71,124]),7),layer:'front'};
}

function compose(name,pose) {
  const body=plane(),weapon=plane(),offhand=plane(),hem=plane(),composed=plane();
  const shift=pivot(waist,pose.body), head=follow(throat,shift,pose.head);
  foot(body,shift,pose.feet[1],false,false);
  foot(body,shift,pose.feet[0],true,pose.lift);
  const root=rootWeapon(weapon,body,shift,pose);
  const sash=belt(body,hem,shift,pose);
  trunk(body,shift);
  const seed=receiver(body,offhand,shift,pose);
  transfer(body,sources.idle,barkShoulder,shift);
  timber(body,[shift.to([73,78]),head.to([69,70])],[11],wood,grain);
  transfer(body,sources.idle,mask,head);
  groundLayers([body,weapon,offhand,hem]);
  for(const image of [weapon,body,hem,offhand]) transfer(composed,image.albedo);
  return exportPose(name,{body,weapon,offhand,hem,composed},{...root,hit:pose.hit,offhand:seed,
    orientation:pose.cue,weapon_order:'back',loose_layers:{hem:sash}});
}

process.stdout.write(JSON.stringify(Object.entries(shapes).map(([name,pose])=>compose(name,pose))));
