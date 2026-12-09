import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { pathToFileURL } from 'node:url';

const { PixelBuf } = await import(pathToFileURL(resolve(process.argv[2], 'assets/engine/gfx/pixelbuf.js')));
const sources = Object.fromEntries(Object.entries(JSON.parse(readFileSync(0,'utf8')))
  .map(([name,pixels])=>[name,Buffer.from(pixels,'base64')]));
const width=160, floor=144;
const ink=0x231c25, darkWood=0x432d2d, core=0x554038, chestnut=0x694d3a, ochre=0x936a49;
const bark=0xa67c52, grain=0xba8c5e, sap=0xe0b47e, moss=0x444829, mossTip=0x7a8250;

function plane() {
  const image=new PixelBuf(width,width);
  image.brush({occ:255,ztest:false});
  return image;
}

function pivot([x,y],[dx,dy,angle]) {
  const c=Math.cos(angle),s=Math.sin(angle);
  return {
    to([u,v]) {
      return [Math.round(x+dx+c*(u-x)-s*(v-y)),Math.round(y+dy+s*(u-x)+c*(v-y))];
    },
    from(u,v) {
      return [Math.round(x+c*(u-x-dx)+s*(v-y-dy)),Math.round(y-s*(u-x-dx)+c*(v-y-dy))];
    }
  };
}

function stamp(image,original,contour,motion,exclude) {
  const mask=plane();
  if (contour) mask.poly(contour,ink);
  const covered=exclude?plane():null;
  covered?.poly(exclude,ink);
  for (let y=0;y<floor;y++) for (let x=0;x<width;x++) {
    const [u,v]=motion?motion.from(x,y):[x,y];
    if (u<0||u>=width||v<0||v>=width||(contour&&!mask.has(u,v))||covered?.has(u,v)) continue;
    const i=(v*width+u)*4;
    if (original[i+3]) image.put(x,y,(original[i]<<16)|(original[i+1]<<8)|original[i+2]);
  }
}

const upright={
  joint:[84,93], faceRoot:[81,51], shoulder:[72,59], arm:[48,69], grip:[32,73], other:[111,63], vine:[115,67],
  body:[[58,70],[67,53],[80,42],[93,41],[105,42],[121,50],[128,60],[125,79],[122,99],[114,114],
    [105,123],[93,131],[80,128],[65,123],[55,110],[54,91]],
  head:[[64,41],[68,35],[73,29],[80,20],[88,18],[81,27],[95,21],[100,20],[91,30],[104,31],
    [114,20],[122,16],[122,25],[132,20],[132,29],[126,37],[130,41],[126,48],[112,52],
    [100,59],[83,62],[75,68],[67,61],[65,52]],
  hand:[[26,70],[30,67],[39,67],[46,64],[52,63],[63,58],[70,61],[71,68],[66,75],[56,78],
    [48,83],[41,83],[42,76],[35,77],[27,77]],
  free:[[103,58],[113,56],[119,62],[122,74],[122,87],[117,97],[110,104],[105,100],[106,92],
    [111,85],[108,76],[102,71]],
  near:[[55,100],[68,92],[78,96],[80,106],[72,121],[77,136],[82,142],[70,144],[30,144],[30,140],
    [42,133],[47,121],[50,110]],
  far:[[97,98],[110,100],[119,112],[122,124],[127,133],[137,142],[132,144],[87,144],[85,140],
    [95,135],[95,124],[91,114]],
  weapon:[[21,45],[26,35],[38,26],[43,16],[45,15],[42,27],[47,23],[49,17],[51,13],[52,17],[50,28],
    [44,35],[34,43],[31,49],[32,58],[31,64],[34,69],[34,79],[30,84],[30,93],[25,103],[27,110],
    [34,117],[43,123],[43,129],[39,132],[38,126],[28,123],[22,117],[20,108],[19,103],[24,92],
    [24,85],[26,75],[26,65],[24,59],[24,53],[20,52]],
};
const rooted={
  joint:[95,105],faceRoot:[65,79],shoulder:[90,83],arm:[103,89],grip:[110,91],other:[64,91],vine:[123,79],
  body:[[31,84],[43,64],[60,53],[79,49],[102,48],[119,59],[133,73],[141,87],[144,102],[141,124],
    [136,137],[110,138],[92,141],[73,138],[58,135],[45,124],[28,113],[26,101]],
  head:[[31,86],[36,73],[44,69],[51,59],[59,49],[64,45],[75,44],[73,55],[82,46],[91,43],
    [100,44],[101,51],[114,47],[120,47],[119,58],[112,63],[120,69],[121,78],[111,80],[94,86],
    [82,101],[72,107],[60,102],[49,94],[40,100],[33,95]],
  hand:[[118,75],[124,73],[128,78],[124,85],[118,90],[115,101],[107,104],[101,99],[100,91],
    [103,83],[109,78]],
  free:[[36,93],[46,92],[53,98],[58,109],[67,118],[67,132],[61,140],[55,143],[49,141],[52,135],
    [52,127],[49,119],[44,117],[37,114],[31,107],[31,99]],
  near:[[22,113],[28,107],[36,103],[45,108],[46,120],[42,132],[47,139],[43,144],[12,144],
    [11,140],[20,134]],
  far:[[119,105],[129,107],[137,115],[142,128],[150,138],[151,143],[144,144],[118,144],
    [111,140],[113,132],[114,119]],
  weapon:[[108,78],[113,77],[116,82],[115,96],[113,103],[113,109],[120,119],[123,127],[123,140],
    [118,143],[116,135],[116,127],[112,122],[107,113],[102,118],[96,124],[88,130],[87,136],[90,143],
    [85,144],[80,141],[80,134],[83,128],[90,121],[95,117],[100,109],[103,101],[103,89],[105,81]],
};

const poses={
  'recoil':{ trunk:[2,1,0.09],crown:[3,-1,0.03],arm:[0,1,0.05],bow:-0.10,free:[-4,0,-0.12],
    near:[0,0,0],far:[0,0,0],vine:-3,weight:0,gesture:'draw-branch-springs-back' },
  'reload-draw':{ trunk:[-2,0,-0.055],crown:[-2,0,-0.05],arm:[-1,2,-0.08],bow:-0.06,free:[-9,-9,-0.12],
    near:[0,0,0],far:[0,0,0],vine:2,weight:-2,gesture:'free-root-feeds-the-fork' },
  'reload-latch':{ trunk:[1,1,0.01],crown:[-1,1,0.08],arm:[2,2,0.18],bow:0.13,free:[-3,-5,0.16],
    near:[0,0,0],far:[0,0,0],vine:-1,weight:0,gesture:'the-prong-seats-and-the-grip-curls' },
  'retreat-cant':{ trunk:[7,-3,0.15],crown:[2,-1,0.08],arm:[5,-5,0.22],bow:0.17,free:[3,-1,-0.08],
    near:[13,-6,-0.2],far:[5,0,0],vine:-6,weight:-4,gesture:'front-roots-lift-before-replanting' },
  'retreat-set':{ trunk:[7,1,-0.06],crown:[0,1,0],arm:[4,1,0.08],bow:0.04,free:[-2,0,0.12],
    near:[10,0,0.11],far:[5,0,0],vine:4,weight:0,gesture:'roots-replant-behind-the-previous-stance' },
  'crown-recoil':{ trunk:[5,5,0.13],crown:[5,-6,0.23],arm:[2,-3,0.06],bow:0.21,free:[3,3,0.15],
    near:[0,0,0],far:[2,0,0],vine:-7,weight:0,hit:[80,40],gesture:'the-crown-shakes-ahead-of-the-trunk' },
  'frame-recoil':{ trunk:[0,9,-0.13],crown:[-3,2,-0.17],arm:[-3,3,-0.1],bow:-0.12,free:[-11,2,0.23],
    near:[-2,0,0],far:[2,0,0],vine:4,weight:0,hit:[88,79],gesture:'a-deep-fold-runs-through-the-chest-and-elbow' },
  'axle-recoil':{ trunk:[-3,8,0.075],crown:[0,-1,-0.13],arm:[-3,3,0.07],bow:-0.04,free:[-4,5,-0.13],
    near:[-9,0,-0.16],far:[2,0,-0.03],vine:4,weight:0,hit:[58,118],gesture:'the-front-root-buckles-and-spreads' },
  'stagger-rock':{ trunk:[4,7,-0.17],crown:[7,-2,-0.2],arm:[4,4,-0.19],bow:-0.21,free:[-7,4,0.28],
    near:[-5,0,0.09],far:[4,-3,0.04],vine:7,weight:0,hit:[86,102],gesture:'bow-and-crown-counterbalance-on-one-root' },
  'latch-break':{ trunk:[3,9,0.10],crown:[-3,3,0.12],arm:[0,6,0.12],bow:0.11,free:[-6,4,-0.21],
    near:[-5,0,-0.065],far:[3,0,0],vine:6,weight:0,break:true,hit:[57,76],gesture:'the-outer-fork-splits-but-holds-by-a-fiber' },
  'broken-rest':{ trunk:[1,5,0.05],crown:[-3,2,0.03],arm:[-1,3,0.08],bow:0.065,free:[-3,2,0.06],
    near:[-2,0,0],far:[2,0,0],vine:4,weight:0,break:true,gesture:'the-cracked-fork-remains-bent-at-rest' },
};

function stroke(buf,a,b,color,w) {buf.line(...a,...b,color,w);}

function grainLine(image,points,w) {
  for (let i=1;i<points.length;i++) {
    const a=points[i-1],b=points[i];
    stroke(image,a,b,ink,w);
    stroke(image,a,b,chestnut,w-2);
    stroke(image,[a[0]-2,a[1]-1],[b[0]-2,b[1]-1],ochre,w>=5?2:1);
  }
}

function removeStubble(image,base) {
  const [x,y]=base;
  const seen=new Set([y*width+x]);
  const queue=[base];
  if (!image.has(x,y)) throw new Error(`Root layer is missing its anchor ${base}`);
  while (queue.length) {
    const [u,v]=queue.pop();
    for (let dy=-1;dy<=1;dy++) for (let dx=-1;dx<=1;dx++) {
      const a=u+dx,b=v+dy,i=b*width+a;
      if (a<0||a>=width||b<0||b>=floor||seen.has(i)||!image.has(a,b)) continue;
      seen.add(i);
      queue.push([a,b]);
    }
  }
  let removed=0;
  for (let v=0;v<floor;v++) for (let u=0;u<width;u++) {
    if (image.has(u,v)&&!seen.has(v*width+u)) {image.erase(u,v);removed++;}
  }
  if (removed>18) throw new Error(`Too many disconnected pixels around root anchor ${base}: ${removed}`);
}

function roots(body,source,motion,shape,pose,low) {
  const near=low?[34,140]:[52,140],far=low?[133,140]:[112,140];
  const supportA=pivot(near,pose.near),supportB=pivot(far,pose.far);
  const front=motion.to(low?[52,110]:[69,101]),rear=motion.to(low?[123,108]:[102,105]);
  grainLine(body,[front,supportA.to([near[0]+2,near[1]-15]),supportA.to(near)],13);
  grainLine(body,[rear,supportB.to([far[0],far[1]-16]),supportB.to(far)],14);
  stamp(body,source,shape.near,supportA);
  stamp(body,source,shape.far,supportB);
  const [x]=supportB.to(far);
  stroke(body,[x-4,floor-1],[x+5,floor-1],ink,1);
}

function fork(weapon,source,shape,hand,pose,low) {
  const [x,y]=shape.grip;
  const swing=pivot(shape.grip,[hand[0]-x,hand[1]-y,pose.bow*(low?0.6:1)]);
  const clipped=pose.break&&!low ? shape.weapon.map(([u,v])=>v<29?[u-2,v+9]:[u,v]) : shape.weapon;
  if (!low) {
    const wood=[pose.break?[42,31]:[45,21],[41,30],[32,38],[25,49],[28,58],[31,73],
      [28,88],[23,100],[24,110],[33,118],[41,124]];
    grainLine(weapon,wood.map(swing.to),5);
  }
  const fingers=low?[[104,84],[114,83],[120,87],[118,95],[116,102],[104,102],[100,98],[100,91]]
    :[[25,69],[31,68],[35,69],[37,73],[36,77],[29,79],[25,77]];
  stamp(weapon,source,clipped,swing,fingers);
  if (low) {
    const heel=[hand[0]-(pose.break?20:17),floor-1+pose.weight];
    grainLine(weapon,[swing.to([111,82]),hand,[hand[0]-5,hand[1]+15],heel],9);
    if (pose.break) {
      const [a,b]=swing.to([116,116]);
      grainLine(weapon,[[a-4,b-7],[a-1,b],[a+7,b+6],[a+10,b+16]],5);
      stroke(weapon,[a-4,b-7],[a,b-4],sap,2);
    }
    return heel;
  }
  const top=swing.to(pose.break?[39,34]:[43,25]);
  const bottom=swing.to([37,122]);
  stroke(weapon,top,bottom,ink,1);
  if (pose.break) {
    const a=swing.to([40,32]),b=swing.to([46,43]);
    grainLine(weapon,[top,a,b],5);
    stroke(weapon,a,[a[0]+4,a[1]+2],sap,2);
  }
  return top;
}

function vines(loose,body,anchor,drag,low) {
  const [x,y]=anchor;
  const lengths=low?[24,31]:[24,34,43];
  let tip=anchor;
  for (const [i,length] of lengths.entries()) {
    const a=[x-3+i*3,y+2*i],b=[x+5+i*2,y+8+i*2],c=[x+9+i+drag,y+length-7];
    const end=[x+4+i+drag,y+length];
    const route=[anchor,a,b,c,end];
    for (let n=1;n<route.length;n++) {
      stroke(loose,route[n-1],route[n],ink,3);
      stroke(loose,[route[n-1][0]-1,route[n-1][1]],[route[n][0]-1,route[n][1]],i%2===0?bark:moss,1);
    }
    loose.put(end[0]-1,end[1]-1,i%2===0?grain:mossTip);
    tip=end;
  }
  grainLine(body,[[x-7,y-7],[x-5,y-3],anchor],6);
  return {anchor,tip,layer:'back'};
}

function compose(name,pose,phase) {
  const low=phase===2,shape=low?rooted:upright,source=low?sources.rooted:sources.upright;
  const body=plane(),weapon=plane(),tendrils=plane(),final=plane();
  const motion=pivot(shape.joint,pose.trunk);
  const face=motion.to(shape.faceRoot);
  const arm=motion.to(shape.arm);
  const right=motion.to(shape.other);
  const wrist=pivot(shape.arm,[arm[0]+pose.arm[0]-shape.arm[0],arm[1]+pose.arm[1]-shape.arm[1],pose.arm[2]]);
  const grip=wrist.to(shape.grip);
  const shoulder=motion.to(shape.shoulder);
  grainLine(body,[motion.to(shape.joint),shoulder,wrist.to(shape.arm),grip],12);
  const fingers=pivot(shape.other,[right[0]+pose.free[0]-shape.other[0],right[1]+pose.free[1]-shape.other[1],
    pose.free[2]+pose.trunk[2]]);
  grainLine(body,[motion.to(shape.joint),motion.to(shape.other),fingers.to(shape.other)],9);
  roots(body,source,motion,shape,pose,low);
  stamp(body,source,shape.body,motion);
  stamp(body,source,shape.head,pivot(shape.faceRoot,[face[0]+pose.crown[0]-shape.faceRoot[0],
    face[1]+pose.crown[1]-shape.faceRoot[1],pose.crown[2]+pose.trunk[2]]));
  stamp(body,source,shape.free,fingers);
  stamp(body,source,shape.hand,wrist);
  const tip=fork(weapon,source,shape,grip,pose,low);
  const strand=vines(tendrils,body,motion.to(shape.vine),pose.vine,low);
  for (const layer of [body,weapon,tendrils]) for (let y=floor;y<width;y++) for (let x=0;x<width;x++) layer.erase(x,y);
  removeStubble(body,motion.to(shape.joint));
  removeStubble(weapon,grip);
  for (const layer of [tendrils,weapon,body]) stamp(final,layer.albedo);
  const hit=pose.hit?motion.to([pose.hit[0],pose.hit[1]+(low&&pose.hit[1]<70?25:0)]):undefined;
  return {name,pixels:Object.fromEntries(Object.entries({body,weapon,tendrils,composed:final}).map(([id,p])=>
    [id,Buffer.from(p.albedo).toString('base64')])),rig:{phase,grip,tip,hit,orientation:pose.gesture,
    weapon_order:'back',loose_layers:{tendrils:strand}}};
}

process.stdout.write(JSON.stringify(Object.entries(poses).flatMap(([name,pose])=>
  [compose(name,pose,1),compose(`phase2-${name}`,pose,2)])));
