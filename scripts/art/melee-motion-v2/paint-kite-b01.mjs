import {readFileSync} from 'node:fs';
import {resolve} from 'node:path';
import {pathToFileURL} from 'node:url';

const {PixelBuf} = await import(pathToFileURL(resolve(process.argv[2], 'assets/engine/gfx/pixelbuf.js')));
const source = Object.fromEntries(Object.entries(JSON.parse(readFileSync(0, 'utf8')))
  .map(([name,rgba]) => [name,Buffer.from(rgba,'base64')]));
const size=160;
const ink=0x231c25, dark=0x322329, leather=0x432d2d, armor=0x47383b, steel=0x615969;
const gold=0x936a49, bronze=0xba8c5e, shine=0xe0b47e, silver=0x9d9292;
const oliveDark=0x373932, olive=0x57574a, oliveLight=0x7d7c68, linen=0xccc9ae, pale=0xefe1c2;
const redDark=0x4c2b38, red=0x663846, redLight=0x865261, thread=0xa96e75;
const sailColors=new Set([0x272a27,oliveDark,0x45463a,olive,0x686756,oliveLight,0x92937f,0xb4b39b,linen,
  pale,0xd5c9b8,0xd9c5a6,0xc2ae96,0xb6aaa3,0xab9787,0x9b827a,0x87716d]);

function plane() {
  const p=new PixelBuf(size,size);
  p.brush({occ:255,ztest:false});
  return p;
}

function joint(anchor,offset=[0,0],angle=0,scale=[1,1]) {
  const c=Math.cos(angle),s=Math.sin(angle);
  const point=([x,y])=>{
    const a=(x-anchor[0])*scale[0],b=(y-anchor[1])*scale[1];
    return [Math.round(anchor[0]+offset[0]+a*c-b*s),Math.round(anchor[1]+offset[1]+a*s+b*c)];
  };
  const inverse=(x,y)=>{
    const a=x-offset[0]-anchor[0],b=y-offset[1]-anchor[1];
    return [Math.round(anchor[0]+(a*c+b*s)/scale[0]),Math.round(anchor[1]+(-a*s+b*c)/scale[1])];
  };
  return {point,inverse};
}

function transfer(target,image,contour,transform,recolor) {
  const mask=plane();
  if (contour) mask.poly(contour,ink);
  for(let y=0;y<size;y++) for(let x=0;x<size;x++) {
    const [u,v]=transform ? transform.inverse(x,y) : [x,y];
    if (u<0 || v<0 || u>=size || v>=size || (contour && !mask.has(u,v))) continue;
    const i=(v*size+u)*4;
    const rgb=(image[i]<<16)|(image[i+1]<<8)|image[i+2];
    if (image[i+3]) target.put(x,y,recolor ? recolor(rgb) : rgb);
  }
}

const spread={
  torso:[[55,62],[68,53],[82,52],[95,58],[105,63],[105,78],[99,90],[91,100],
    [79,107],[68,104],[58,101],[53,96],[53,85],[55,74]],
  anchor:[[73,63],[96,60]],
  left:[[17,65],[19,49],[27,36],[39,25],[52,15],[68,10],[69,13],[61,23],[60,30],[63,42],
    [69,52],[78,57],[78,64],[66,69],[56,67],[44,61],[35,61],[30,69],[28,81],[31,88],[25,87],[20,79]],
  right:[[77,16],[82,10],[98,8],[111,11],[126,19],[138,28],[146,39],[150,51],[148,64],
    [147,72],[143,81],[138,83],[139,70],[133,63],[126,66],[118,75],[106,79],[100,72],
    [95,65],[91,54],[96,44],[98,35],[95,24],[89,20]],
  rods:[[[73,63],[58,56],[44,52],[32,55],[21,67]],[[73,63],[57,47],[59,25],[66,13]],
    [[96,60],[103,50],[123,49],[142,62]],[[96,60],[103,33],[95,19],[84,13]]],
  tips:[[28,77],[142,68]],
  hips:[[64,100],[83,101]],
  aux:[[98,91],[108,92],[123,95],[118,101],[112,103],[108,109],[103,108],[100,102]],
  aux_anchor:[102,94],aux_tip:[109,106],
};
const furled={
  torso:[[59,84],[65,76],[76,73],[87,74],[100,79],[106,87],[107,101],[101,110],
    [98,116],[84,125],[68,121],[60,117],[56,109],[59,99],[58,92]],
  anchor:[[78,84],[94,83]],
  left:[[82,10],[85,9],[85,22],[83,37],[84,48],[82,58],[83,71],[79,84],
    [71,82],[67,73],[64,63],[64,48],[66,35],[70,23],[77,13]],
  right:[[87,9],[92,13],[96,21],[102,31],[107,43],[109,55],[107,68],[103,81],
    [98,85],[92,85],[85,74],[86,57],[85,48],[87,33],[86,18]],
  rods:[[[78,84],[73,69],[73,53],[76,31],[83,12]],[[78,84],[82,65],[82,49],[79,37]],
    [[94,83],[99,63],[98,44],[92,24],[88,11]],[[94,83],[88,68],[87,51],[93,40]]],
  tips:[[70,62],[103,59]],
  hips:[[67,111],[85,112]],
  aux:[[96,101],[107,102],[121,105],[115,112],[108,116],[103,119],[99,115],[97,109]],
  aux_anchor:[102,104],aux_tip:[106,115],
};

function rigidRod(body,points) {
  for(let i=1;i<points.length;i++) {
    const [a,b]=[points[i-1],points[i]];
    body.line(...a,...b,ink,2);
    body.line(...a,...b,leather);
    body.put(a[0]-1,a[1]-1,gold);
  }
  for(const [x,y] of points.slice(0,-1)) {
    body.ellipse(x,y,2,2,ink);
    body.put(x-1,y-1,bronze);
  }
}

function covered(layer,point) {
  const [x,y]=point;
  if(layer.has(x,y)) return point;
  for(let k=1;k<=6;k++) for(let dy=-k;dy<=k;dy++) for(let dx=-k;dx<=k;dx++) {
    if(dx*dx+dy*dy<=k*k && layer.has(x+dx,y+dy)) return [x+dx,y+dy];
  }
  return point;
}

function drawMembrane(body,layer,image,shape,motion,side,frayed) {
  const points=shape[side],coords=motion.point;
  transfer(layer,image,points,motion,(rgb)=>sailColors.has(rgb) ? rgb : rgb===ink ? ink : oliveDark);
  if(frayed && side==='right') {
    const outer=coords(points[7]),base=coords(points[10]);
    const torn=[[outer[0]-2,outer[1]-4],[outer[0]+4,outer[1]-1],[outer[0]+8,outer[1]+7],
      [outer[0]+7,outer[1]+9],[base[0]+6,base[1]+4],[base[0]+5,base[1]+10],[base[0]+1,base[1]+6],
      [base[0],base[1]+9],[base[0]-2,base[1]+1],[outer[0]-5,outer[1]+2]];
    layer.poly(torn,ink);
    layer.poly(torn.slice(0,-1).map(([x,y],i)=>[x+(i<3?-1:0),y+(i<4?1:-1)]),olive);
    layer.line(outer[0]-2,outer[1],outer[0]+5,outer[1]+5,oliveLight,2);
    layer.line(base[0]-1,base[1]-1,base[0]+4,base[1]+7,0x686756);
    layer.put(outer[0]+1,outer[1]+1,linen);
  }
  const rods=shape.rods.slice(side==='left'?0:2,side==='left'?2:4);
  for(const rod of rods) rigidRod(body,rod.map(coords));
  const index=side==='left'?0:1;
  const anchor=coords(shape.anchor[index]);
  const nearby=covered(layer,anchor);
  if (anchor[0]!==nearby[0] || anchor[1]!==nearby[1]) layer.line(...anchor,...nearby,oliveDark,2);
  return {anchor,tip:covered(layer,coords(shape.tips[index])),layer:'back'};
}

function leg(body,hip,knee,foot) {
  body.line(...hip,...knee,ink,12);
  body.line(...hip,...knee,armor,9);
  body.line(hip[0]-2,hip[1]-2,knee[0]-2,knee[1]-1,steel,4);
  body.ellipse(...knee,6,5,ink);
  body.ellipse(knee[0]-1,knee[1]-2,5,3,armor);
  body.line(knee[0]-5,knee[1]-2,knee[0]+2,knee[1]-3,silver,2);
  body.line(...knee,...foot,ink,8);
  body.line(...knee,...foot,armor,5);
  body.line(knee[0]-2,knee[1]+2,foot[0]-1,foot[1]-2,steel,2);
  const mx=Math.round((knee[0]+foot[0])/2),my=Math.round((knee[1]+foot[1])/2);
  body.line(mx-3,my,mx+2,my+2,dark,2);
  body.put(mx-2,my-1,bronze);
  body.line(foot[0]-3,foot[1]+1,foot[0]+2,foot[1]-1,ink,4);
  body.put(foot[0]-2,foot[1]-1,bronze);
}

function waistStreamers(streamers,[x,y],lean) {
  const p=([u,v])=>[x+u+Math.round(v*lean),y+v];
  const ribbon=(c,points)=>streamers.poly(points.map(p),c);
  ribbon(redDark,[[-6,0],[0,-2],[6,0],[10,6],[11,12],[8,14],[6,9],[3,8],[2,5],[-2,5],[-4,3]]);
  const cords=[[[0,1],[6,7],[10,13],[19,16],[25,22]],[[1,3],[7,9],[9,17],[15,23],[19,27]],
    [[-2,3],[4,11],[3,18],[7,24],[12,29]],[[0,4],[-1,12],[2,19],[1,25],[-2,27]]];
  for(const [i,cord] of cords.entries()) for(let k=1;k<cord.length;k++) {
    const a=p(cord[k-1]),b=p(cord[k]);
    streamers.line(...a,...b,ink,k>2 ? 3 : 4);
    streamers.line(...a,...b,i%2===0?red:redDark,k>2 ? 1 : 2);
    if (k===2) streamers.put(a[0],a[1]-1,redLight);
  }
  streamers.put(...p([0,1]),redLight);
  streamers.put(...p([-2,2]),thread);
  return {anchor:p([1,2]),tip:p([19,27]),layer:'front'};
}

function launcher(weapon, grip, tip, mode) {
  const d=[tip[0]-grip[0],tip[1]-grip[1]], length=Math.hypot(...d);
  const p=(x,y)=>[Math.round(grip[0]+(d[0]*x-d[1]*y)/length),Math.round(grip[1]+(d[1]*x+d[0]*y)/length)];
  const draw=(color,pts)=>weapon.poly(pts.map(([u,v])=>p(u,v)),color);
  weapon.line(...p(-4,0),...p(length,0),ink,5);
  weapon.line(...p(-3,0),...p(length-4,0),leather,3);
  weapon.line(...p(-3,-1),...p(length-4,-1),gold);
  for(const u of [2,7,length-12,length-5]) {
    weapon.line(...p(u,-2),...p(u+1,2),bronze,2);
    weapon.put(...p(u,-2),shine);
  }
  const L=length;
  if(mode==='folded') {
    draw(ink,[[L-11,-3],[L-6,-4],[L+3,0],[L-6,4],[L-11,2]]);
    draw(armor,[[L-10,-2],[L-6,-3],[L,0],[L-6,2],[L-10,1]]);
    weapon.line(...p(L-9,-2),...p(L-3,-1),0x87716d);
  } else {
    draw(ink,[[L-10,-5],[L-5,-7],[L+2,-4],[L+4,-1],[L+2,3],[L-2,4],[L-5,2],[L-11,4]]);
    draw(armor,[[L-10,-3],[L-5,-5],[L+1,-3],[L+2,0],[L,2],[L-3,2],[L-5,0],[L-10,2]]);
    weapon.line(...p(L-5,-4),...p(L-1,-3),bronze,2);
  }
  weapon.put(...tip,silver);
}

const poses={
  'recoil-shoulder':{upper:[-2,3], left:[0.12,0.95,0.91],right:[-0.09,0.94,0.97], feet:[[56,118],[84,131]],
    knees:[[58,105],[86,111]], grip:[65,83], tip:[41,80], ribbons:-0.27, orientation:'shoulder-launcher-recoils-into-strap'},
  'reload-catch':{upper:[-1,3], left:[0.25,0.89,0.84],right:[-0.20,0.93,0.93], feet:[[56,124],[81,132]],
    knees:[[58,104],[85,112]], grip:[74,84], tip:[61,97], ribbons:0.21, orientation:'shoulder-seat-catches-retracting-hook'},
  'reload-set':{upper:[0,2], left:[0.06,0.97,0.95],right:[0.02,0.95,0.97], feet:[[54,123],[80,133]],
    knees:[[54,104],[80,111]], grip:[72,90], tip:[51,91], ribbons:0.13, orientation:'tightens-launcher-latch-and-recovers'},
  'retreat-fold':{upper:[5,-1], left:[0.35,0.84,0.81],right:[0.10,0.94,1.01], feet:[[65,113],[94,124]],
    knees:[[68,101],[88,105]], grip:[75,84], tip:[56,88], ribbons:-0.35, orientation:'banked-tuck-on-backward-glide'},
  'retreat-brace':{upper:[6,3], left:[0.18,0.91,0.89],right:[-0.08,0.92,0.95], feet:[[66,124],[89,133]],
    knees:[[67,108],[90,112]], grip:[79,87], tip:[56,91], ribbons:-0.29, orientation:'legs-open-to-brake-backward-glide'},
  'hit-crown':{upper:[-1,3], left:[0.35,0.89,0.75],right:[-0.03,0.96,1], feet:[[55,119],[84,132]],
    knees:[[61,104],[85,113]], grip:[70,86], tip:[51,90], ribbons:0.24, hit:[71,47], orientation:'high-spar-folds-on-one-side'},
  'hit-waist':{upper:[5,7], left:[-0.11,0.97,0.92],right:[0.13,0.92,0.81], feet:[[66,119],[88,132]],
    knees:[[61,109],[83,116]], grip:[73,94], tip:[52,104], ribbons:-0.27, hit:[80,92], orientation:'center-harness-bends-back-with-the-mast'},
  'hit-shin':{upper:[2,5],left:[0.07,0.96,0.94],right:[0.03,0.95,0.95],feet:[[42,134],[94,134]],
    knees:[[51,113],[83,117]],grip:[71,91],tip:[47,92],ribbons:0.33,hit:[58,115],orientation:'forward-knee-drops-and-rear-talon-extends'},
  'stagger-bank':{upper:[-4,8],left:[-0.17,0.90,0.84],right:[0.26,0.92,0.91],feet:[[47,129],[85,136]],
    knees:[[56,110],[79,119]],grip:[66,92],tip:[48,112],ribbons:0.22,hit:[79,87],orientation:'opposing-banks-under-a-twisted-harness'},
  'break-spar':{upper:[0,8],left:[0.08,0.96,0.89],right:[0.38,0.79,0.83],feet:[[51,129],[89,135]],
    knees:[[56,111],[82,116]],grip:[68,95],tip:[51,113],ribbons:0.18,frayed:true,hit:[106,64],orientation:'outer-sail-stay-tears-at-the-hinge'},
  'broken-set':{upper:[1,4],left:[0.05,0.96,0.93],right:[0.31,0.78,0.88],feet:[[53,123],[84,132]],
    knees:[[54,109],[83,113]],grip:[71,93],tip:[50,102],ribbons:0.17,frayed:true,orientation:'torn-sail-leaf-stays-loose'},
};

function compose(name,spec,phase) {
  const folded=phase===2,shape=folded?furled:spread,image=folded?source.furled:source.spread;
  const body=plane(),weapon=plane(),left=plane(),right=plane(),aux=plane(),streamers=plane(),imageOut=plane();
  const [dx,dy]=spec.upper;
  const tilted=(anchor,[angle,x,y])=>joint(anchor,[dx,dy],angle*(folded?0.64:1),[x,y]);
  const sway=joint([76,81],[dx,dy],folded ? -0.025 : 0.025,[1,1]);
  const l=drawMembrane(body,left,image,shape,tilted(shape.anchor[0],spec.left),'left',false);
  const r=drawMembrane(body,right,image,shape,tilted(shape.anchor[1],spec.right),'right',spec.frayed);
  const auxMove=joint(shape.aux_anchor,[dx,dy],spec.right[0]*0.55);
  transfer(aux,image,shape.aux,auxMove,(rgb)=>sailColors.has(rgb) ? rgb : oliveDark);
  const auxAnchor=covered(aux,auxMove.point(shape.aux_anchor));
  const auxTip=covered(aux,auxMove.point(shape.aux_tip));
  rigidRod(body,[sway.point([96,folded?103:94]),auxAnchor,auxMove.point(shape.aux[2])]);
  for(let k=0;k<2;k++) {
    const hip=sway.point(shape.hips[k]);
    const knee=[spec.knees[k][0]+(folded?3:0),spec.knees[k][1]+(folded?7:0)];
    const foot=[spec.feet[k][0]+(folded?3:0),spec.feet[k][1]+(folded?4:0)];
    leg(body,hip,knee,foot);
  }
  transfer(body,image,shape.torso,sway);
  rigidRod(body,[sway.point([74,folded?85:66]),sway.point([82,folded?91:74]),sway.point([91,folded?99:82])]);
  const grip=[spec.grip[0]+(folded?9:0),spec.grip[1]+(folded?14:0)];
  const tip=[spec.tip[0]-(folded?8:0),spec.tip[1]+(folded?11:0)];
  body.line(...sway.point([71,folded?91:78]),...grip,ink,7);
  body.line(...sway.point([71,folded?91:78]),...grip,armor,5);
  body.ellipse(...grip,4,3,ink);body.ellipse(grip[0]-1,grip[1]-1,3,2,gold);
  body.put(grip[0]-2,grip[1]-2,shine);
  launcher(weapon,grip,tip,folded?'folded':'spread');
  const sash=waistStreamers(streamers,sway.point([79,folded?111:99]),spec.ribbons);
  for(const layer of [left,right,aux,body,weapon,streamers]) transfer(imageOut,layer.albedo);
  const hit=spec.hit ? [spec.hit[0],spec.hit[1]+(folded?12:0)] : undefined;
  return {name,pixels:Object.fromEntries(Object.entries({body,weapon,sail_left:left,sail_right:right,sail_aux:aux,streamers,composed:imageOut})
    .map(([key,p])=>[key,Buffer.from(p.albedo).toString('base64')])),
  rig:{phase,orientation:spec.orientation,grip,tip,hit,weapon_order:'front',
    hover_reference:[80,144],loose_layers:{sail_left:l,sail_right:r,
      sail_aux:{anchor:auxAnchor,tip:auxTip,layer:'back'},streamers:sash}}};
}

process.stdout.write(JSON.stringify(Object.entries(poses).flatMap(([name,spec])=>
  [compose(name,spec,1),compose(`phase2-${name}`,spec,2)])));
