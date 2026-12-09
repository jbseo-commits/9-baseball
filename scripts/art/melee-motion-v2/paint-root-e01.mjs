import { exportPose, groundLayers, line, pivot, plane, solidPoint, sources, transfer } from './motion-pixels.mjs';

const ink=0x231c25, crease=0x322329, heart=0x432d2d, bark=0x554038, mid=0x79583e;
const grain=0x936a49, sap=0xba8c5e, shale=0x47383b, flax=0xc2ae96;
const root=[71,91], brow=[67,48], binding=[76,66];
const leaf=[[52,39],[58,36],[64,35],[69,32],[75,35],[80,40],[82,45],[80,50],
  [81,55],[78,59],[72,58],[67,56],[60,56],[58,53],[56,47],[52,45]];
const torso=[[59,57],[65,57],[74,57],[81,59],[84,65],[85,73],[84,82],
  [82,91],[86,101],[81,110],[73,111],[68,106],[61,102],[54,100],[56,91],[59,81],[57,74],[57,64]];
const shoulder=[[53,61],[57,59],[63,59],[69,61],[73,66],[70,72],[65,77],[59,75],[54,73]];
const caseOutline=[[80,58],[83,52],[83,45],[88,43],[89,40],[95,40],[97,45],
  [93,49],[91,53],[93,57],[91,60],[92,66],[88,69],[84,65]];

const keys={
  recoil:{tr:[3,1,0.10],head:[0,-2,0.08],feet:[[50,143],[90,143]],knees:[[67,113],[84,113]],
    g:[44,65],el:[55,78],free:[89,67],fan:[6,-4],lean:0.08, cue:'the-open-thorn-kicks-up-as-the-mantle-lags-behind'},
  'reload-draw':{tr:[-2,5,-0.16],head:[-1,1,-0.15],feet:[[48,143],[88,143]],knees:[[61,115],[83,117]],
    g:[43,91],el:[49,83],free:[79,51],fan:[-4,-1],lean:-0.06,cue:'the-thorn-turns-down-and-the-free-hand-reaches-behind-the-neck'},
  'reload-latch':{tr:[1,1,0.03],head:[0,0,-0.08],feet:[[48,143],[84,143]],knees:[[58,112],[78,113]],
    g:[38,72],el:[48,75],free:[50,70],fan:[0,1],lean:-0.03,cue:'the-second-hand-pinches-the-thorn-collar-before-it-settles'},
  'retreat-cant':{tr:[12,-3,0.23],head:[-2,0,-0.17],feet:[[65,134],[96,143]],knees:[[72,104],[90,114]],
    g:[55,64],el:[64,75],free:[100,78],fan:[-35,-19],lean:0.12,cue:'the-back-heel-takes-the-weight-as-the-root-train-streams-left'},
  'retreat-set':{tr:[12,3,-0.06],head:[-1,0,-0.05],feet:[[55,143],[97,143]],knees:[[66,116],[93,114]],
    g:[49,77],el:[62,83],free:[94,67],fan:[-15,-7],lean:0.07,cue:'the-front-foot-lands-while-the-mantle-folds-under-the-hips'},
  'crown-recoil':{tr:[3,2,0.14],head:[4,-2,0.24],feet:[[47,143],[84,143]],knees:[[61,113],[79,114]],
    g:[53,75],el:[64,79],free:[94,58],fan:[5,-8],lean:-0.06,hit:[72,43],cue:'the-leaf-cowl-tips-back-from-the-head-hit'},
  'frame-recoil':{tr:[-2,6,-0.22],head:[-2,1,0.02],feet:[[47,143],[87,143]],knees:[[58,113],[86,120]],
    g:[48,96],el:[52,91],free:[64,84],fan:[6,1],lean:-0.18,hit:[66,77],cue:'both-arms-fold-toward-the-bark-chest'},
  'axle-recoil':{tr:[-2,6,0.11],head:[-1,0,-0.10],feet:[[37,143],[94,143]],knees:[[57,123],[77,120]],
    g:[37,76],el:[43,83],free:[87,91],fan:[-3,-3],lean:0.02,hit:[54,119],cue:'the-front-root-shin-slides-as-the-other-heel-anchors'},
  'stagger-rock':{tr:[-4,8,-0.24],head:[-2,4,-0.20],feet:[[43,143],[96,143]],knees:[[54,116],[89,122]],
    g:[31,99],el:[42,94],free:[87,62],fan:[0,-13],lean:0.22,hit:[59,79],cue:'the-low-branch-and-high-free-hand-counterbalance-a-stumble'},
  'latch-break':{tr:[4,7,0.17],head:[-1,-1,0.05],feet:[[49,143],[91,143]],knees:[[65,116],[85,115]],
    g:[43,89],el:[56,88],free:[88,77],fan:[11,-11],lean:0.14,cracked:true,hit:[82,73],
    cue:'a-split-in-the-long-fiber-shortens-its-tip-without-unseating-the-belt'},
  'broken-rest':{tr:[3,4,0.02],head:[-1,1,-0.10],feet:[[47,143],[86,143]],knees:[[59,112],[83,117]],
    g:[40,83],el:[49,84],free:[82,69],fan:[0,-1],lean:-0.10,cracked:true,
    cue:'the-two-remaining-fibers-hang-from-the-same-belt-knot'},
};

function wood(image,spine,widths,base=mid,rim=grain) {
  for (let i=1;i<spine.length;i++) {
    const a=spine[i-1],b=spine[i],w=widths[i-1];
    line(image,a,b,ink,w);
  }
  for (let i=1;i<spine.length;i++) {
    const a=spine[i-1],b=spine[i],w=widths[i-1];
    if(w<3) continue;
    line(image,a,b,base,w-2);
    if(w>4) line(image,[a[0]-1,a[1]-1],[b[0]-1,b[1]-1],rim,1);
  }
}

function leg(body,seat,knee,sole,front) {
  const heel=[sole[0]+2,sole[1]-4], toe=[sole[0]-6,sole[1]];
  wood(body,[seat,knee,[knee[0]-2,knee[1]+8],heel,sole,toe],[7,6,5,4,3],front?bark:heart,front?grain:mid);
  line(body,[heel[0]-1,heel[1]],[sole[0]-3,sole[1]-1],mid,1);
  line(body,[knee[0]-2,knee[1]+1],[knee[0],knee[1]+4],flax,1);
}

function barkTexture(body,from,to,donorFrom,donorTo) {
  const pairs = (a,b) => {
    const run=b[0]-a[0], rise=b[1]-a[1], length=Math.hypot(run,rise);
    return {a,run,rise,length,nx:-rise/length,ny:run/length};
  };
  const here=pairs(from,to), donor=pairs(donorFrom,donorTo);
  for(let y=Math.min(from[1],to[1])-4;y<=Math.max(from[1],to[1])+4;y++) {
    for(let x=Math.min(from[0],to[0])-4;x<=Math.max(from[0],to[0])+4;x++) {
      if(!body.has(x,y)) continue;
      const u=x-here.a[0],v=y-here.a[1];
      const t=(u*here.run+v*here.rise)/(here.length*here.length), off=u*here.nx+v*here.ny;
      if(t<0||t>1||Math.abs(off)>2.7) continue;
      const sx=Math.round(donor.a[0]+donor.run*t+donor.nx*off);
      const sy=Math.round(donor.a[1]+donor.rise*t+donor.ny*off);
      const i=(sy*160+sx)*4,rgba=sources.release;
      if(rgba[i+3]) body.put(x,y,(rgba[i]<<16)|(rgba[i+1]<<8)|rgba[i+2]);
    }
  }
}

function hand(image,at,light) {
  const [x,y]=at;
  image.poly([[x-4,y-2],[x-1,y-4],[x+3,y-3],[x+4,y],[x+1,y+3],[x-2,y+3]],ink);
  line(image,[x-2,y-1],[x+2,y-2],light,2);
  line(image,[x-2,y+1],[x+1,y+1],grain,1);
}

function jacket(shift,pose,mantle) {
  const a=shift.to(binding), [drag,bend]=pose.fan;
  const point=([u,v])=>[a[0]+u+Math.round(drag*v/55),a[1]+v+Math.round(bend*v/55)];
  const main=pose.cracked?[[0,0],[3,14],[8,28],[13,39],[19,47],[20,52]]:
    [[0,0],[4,15],[10,31],[15,44],[23,58],[34,68],[48,70],[53,72]];
  const strands=[
    [main,[9,7,6,4,3,2,1],mid,grain],
    [[[2,8],[12,22],[18,29],[30,37],[33,45]],[5,5,3,2],heart,mid],
    [[[5,22],[9,37],[11,51],[14,62],[20,70]],[6,4,3,2],bark,sap],
    [[[9,32],[22,44],[29,51],[37,55],[42,62]],[5,4,3,1],heart,grain],
    [[[2,13],[-3,24],[-8,37],[-7,48],[-3,55]],[6,5,3,2],bark,grain],
    [[[14,43],[18,54],[25,62],[33,69]],[4,4,2],mid,grain],
  ];
  for (const [strand,widths,base,edge] of strands)
    wood(mantle,strand.map(point),widths,base,edge);
  for(const [a,b,color] of [
    [[1,6],[4,16],sap],[[7,25],[9,31],flax],[[10,36],[14,44],grain],
    [[-4,27],[-7,34],mid],[[13,25],[17,29],grain],[[12,47],[14,55],mid],
    [[23,46],[28,50],sap],[[19,55],[22,60],grain],
  ]) line(mantle,point(a),point(b),color,1);
  if(pose.cracked) {
    const tip=point(main.at(-1));
    line(mantle,point([17,45]),tip,sap,2);
    line(mantle,point([16,44]),point([24,48]),bark,2);
  }
  groundLayers([mantle]);
  const far=pose.cracked?[42,62]:[53,72];
  const tip=point(far);
  return {anchor:a,tip:solidPoint(mantle,[tip[0],Math.min(143,tip[1])],9),layer:'back'};
}

function drawThorn(weapon,pose) {
  const grip=pose.g, angle=pose.lean+(pose.g[1]>85?-0.54:0), tr=pivot([37,71],[grip[0]-37,grip[1]-71,angle]);
  const upper=tr.to([35,56]);
  wood(weapon,[[36,84],[38,73],[36,65],[35,60],[35,56]].map(tr.to),[3,4,3,2],mid,grain);
  wood(weapon,[[35,61],[31,59],[29,55],[30,52]].map(tr.to),[3,2,1],bark,grain);
  wood(weapon,[[35,63],[39,59],[40,55]].map(tr.to),[3,2],bark,grain);
  weapon.put(...upper,sap);
  return {grip,tip:solidPoint(weapon,tr.to([30,52]),3)};
}

function compose(name,pose) {
  const body=plane(),weapon=plane(),mantle=plane(),composed=plane();
  const shift=pivot(root,pose.tr), [u,v]=shift.to(brow);
  const head=pivot(brow,[u-brow[0]+pose.head[0],v-brow[1]+pose.head[1],pose.tr[2]+pose.head[2]]);
  const loose=jacket(shift,pose,mantle), rig=drawThorn(weapon,pose);
  const farElbow=shift.to([82,75]);
  wood(body,[shift.to([76,62]),farElbow,pose.free],[10,7],heart,mid);
  line(body,[farElbow[0]-2,farElbow[1]-1],[pose.free[0]-1,pose.free[1]-1],bark,2);
  hand(body,pose.free,mid);
  leg(body,shift.to([76,99]),pose.knees[1],pose.feet[1],false);
  leg(body,shift.to([64,98]),pose.knees[0],pose.feet[0],true);
  const [a,b]=shift.to([70,93]);
  body.poly([[a-11,b-13],[a+6,b-16],[a+10,b-5],[a+7,b+9],[a+2,b+15],
    [a-6,b+14],[a-11,b+8]],ink);
  wood(body,[shift.to([70,70]),shift.to([70,86]),shift.to([69,103])],[17,14],bark,grain);
  transfer(body,sources.idle,caseOutline,shift);
  transfer(body,sources.idle,torso,shift);
  const mount=loose.anchor;
  wood(body,[shift.to([66,72]),mount],[6],bark,grain);
  wood(body,[shift.to([60,67]),pose.el,pose.g],[10,8],bark,grain);
  line(body,[pose.el[0]-2,pose.el[1]-1],[pose.g[0]+1,pose.g[1]-1],shale,2);
  barkTexture(body,pose.el,shift.to([60,67]),[49,69],[63,61]);
  barkTexture(body,pose.g,pose.el,[35,64],[48,70]);
  transfer(body,sources.idle,shoulder,shift);
  hand(body,pose.g,sap);
  wood(body,[shift.to([68,66]),head.to([66,53])],[9],heart,grain);
  transfer(body,sources.idle,leaf,head);
  groundLayers([body,weapon,mantle]);
  for(const image of [mantle,body,weapon]) transfer(composed,image.albedo);
  return exportPose(name,{body,weapon,mantle,composed},{...rig,hit:pose.hit,
    orientation:pose.cue,weapon_order:'front',loose_layers:{mantle:loose}});
}

process.stdout.write(JSON.stringify(Object.entries(keys).map(([key,pose])=>compose(key,pose))));
