// Native 64 × 48 card plates. All primitives, including arcs, ornaments,
// texture and rotated tools, are rasterised directly on the art grid.
import { pixels, hash } from './melee-pixels.mjs';

export const ink = '1a1218';
const set = hues => [ink, ...hues.split(' ')];
export const stone = set('0f101c 181928 222337 333248 4a4254');
export const steel = set('292635 47455a 807e90 bbb7b9 f3e5d2');
export const bronze = set('382025 74402b b67340 e5a952 ffdd94');
export const hide = set('211823 392331 61373b 975744 d79061');
export const moss = set('1c2021 313734 4f5647 808563 bcb177');
export const red = set('2e1525 571627 8d1e2e c23a34 f86e40');
export const leaf = set('172528 283d31 466435 6a9a4a bdd96b');
export const swatches = {
  tide: set('121d31 1b3847 205d69 46a6a0 8eedd3'),
  blood: set('321322 5d1428 932739 cd3f3b ff7e43'),
  spark: set('331821 632832 ac4d2d eb8c38 ffd779'),
  iron: set('13182a 243958 3e657e 6e9cbb 8fb4d8'),
  sap: leaf,
  hook: set('251d21 503225 805333 b07a3a f4c55d'),
  oath: red,
  bone: set('22202c 514050 827180 bba398 e8e0cc'),
  frost: set('152136 293251 40558b 778bd4 b9d1ff'),
};
export const sun = 'ffefb6';
export const hot = 'fff9e3';

function transform(x,y,angle,scale) {
  const a = Math.PI*angle/180;
  const c = scale*Math.cos(a), s = scale*Math.sin(a);
  return ([u,v]) => [Math.round(x+c*u-s*v), Math.round(y+s*u+c*v)];
}

const pigments = { ink, stone, bronze, hide, steel, sun, hot };
export function canvas(accent, sky = 'court', seed = 0, palette = pigments) {
  const { ink, stone, bronze, hide, steel, sun, hot } = palette;
  const g = pixels(64,48), { dot, line, path, fill, disc, rect, curve } = g;
  const p = Array.isArray(accent) ? accent : swatches[accent];
  if (!p) throw Error('Unspecified card pigment '+accent);
  function at(x,y,angle=0,scale=1) {
    const pt=transform(x,y,angle,scale);
    return {
      pt, dot:(x,y,c)=>dot(...pt([x,y]),c),
      line:(x,y,u,v,c,d)=>line(...pt([x,y]),...pt([u,v]),c,d),
      path:(ps,c,d)=>path(ps.map(pt),c,d),
      fill:(ps,c)=>fill(ps.map(pt),c),
      disc:(x,y,r,c)=>disc(...pt([x,y]),Math.max(.6,r*scale),c),
    };
  }
  function scene() {
    // Large stepped blocks leave the lowest twelve rows quiet beneath badges.
    rect(0,0,64,48,stone[1]);
    fill([[0,2],[13,-2],[34,0],[57,8],[63,24],[53,34],[0,39]],stone[2]);
    fill([[0,0],[18,0],[39,10],[55,20],[32,28],[0,29]],p[1]);
    const light=(seed*7)%40+6;
    if (sky==='court'||sky==='belfry') {
      const high=sky==='belfry';
      for(let n=-1;n<4;n++) {
        const x=n*24+light%24, y=high?1:8;
        fill([[x,y+9],[x+6,y+2],[x+11,y-1],[x+17,y+4],[x+21,y+11],[x+21,33],[x,33]],stone[3]);
        fill([[x+1,y+14],[x+7,y+6],[x+11,y+3],[x+16,y+8],[x+19,y+15],[x+19,34],[x+1,34]],p[2]);
        rect(x+9,y+4,2,29,p[1]);
        rect(x+4,y+13,1,19,p[1]);
        rect(x+15,y+11,1,25,p[1]);
        path([[x+6,y+7],[x+11,y+11],[x+15,y+6]],stone[3]);
        rect(x+20,y+8,6,30,stone[1]);rect(x+19,y+9,2,26,stone[3]);
        rect(x+18,y+7,7,2,stone[2]);rect(x+19,y+7,3,1,stone[4]);
        for(let k=0;k<3;k++)rect(x+3+k*5,y+16+hash(x,k)%7,2,8,p[1]);
      }
      for(let i=0;i<20;i++){
        const x=i*4-5,y=28+hash(i,seed)%7;
        rect(x,y,4,15,stone[1]);rect(x+1,y-3,1,6,stone[2]);
        if(i%3===0)dot(x+1,y+2,bronze[2]);
      }
    } else if(sky==='stair'||sky==='river'){
      fill([[0,-2],[35,-2],[60,8],[45,13],[0,24]],p[2]);
      for(let i=0;i<14;i++) {
        const x=i*6-6,y=11+hash(i,seed)%9;
        rect(x,y,8,15,stone[2]);rect(x+4,y-3,2,6,stone[2]);
        fill([[x-1,y],[x+3,y-4],[x+8,y]],stone[2]);
        dot(x+1,y+1,bronze[2]);
      }
      for(let k=0;k<5;k++) {
        const y=21+4*k;
        if(sky==='river') {
          for(let j=0;j<7;j++){
            const x=j*11-6+hash(k,j)%6;
            rect(x,y+hash(k,seed+j)%3,5+hash(j,k)%7,1,hash(k,j)>64?p[2]:stone[3]);
          }
        } else {
          fill([[0,y],[64,y-6],[64,y-4],[0,y+2]],stone[k>2?1:2]);
          line(-3,y+2,64,y-4,stone[k>2?2:4]);
          line(light,y-1,light+8,y-2,p[k>2?1:3]);
        }
      }
    } else if(sky==='vault'){
      for(let k=-1;k<5;k++) {
        const x=light%19+k*19;
        rect(x,-1,12,41,stone[2]);
        rect(x+1,0,1,29,stone[4]);rect(x+3,1,3,35,p[2]);
        rect(x-2,16,14,5,stone[1]);rect(x-2,16,13,1,stone[3]);
        rect(x-3,25,17,17,stone[1]);rect(x-3,25,15,1,stone[3]);
        line(x,4,x+5,3,stone[2]);
      }
    } else if(sky==='wild'){
      fill([[0,3],[50,1],[59,9],[24,21],[0,16]],p[2]);
      for(let i=0;i<11;i++){
        const x=i*8-7+hash(i,seed)%4;
        const trunk=i%3===0?stone[1]:stone[2];
        line(x,38,x+3,-4,trunk,3);
        path([[x-6,4],[x+1,14],[x+5,12],[x+13,-3]],trunk);
        line(x,17,x-2,23,stone[3]);
        fill([[x-3,34],[x+1,22],[x+3,31],[x+4,17],[x+5,24],[x+8,20],[x+8,37]],stone[1]);
      }
    } else {
      // Wind, a further, darker ridge and stones crossing the vanishing line.
      fill([[0,0],[55,0],[41,6],[15,11],[0,11]],p[2]);
      fill([[0,5],[12,7],[21,13],[35,11],[63,21],[63,11],[48,11],[35,7],[0,8]],p[1]);
      for(let i=0;i<24;i++){
        const x=hash(i,seed)%63,y=hash(seed+37,i)%32;
        line(x,y,x+6+hash(x,y)%14,y-3,p[2]);
      }
    }
    for(let i=0;i<38;i++) {
      const x=hash(i,seed+97)%64, y=hash(seed,i+1)%44;
      if(i%4===0)line(x,y,x-1,y+3,stone[y>29?2:4]);
      else dot(x,y,stone[1+i%3]);
    }
    for(let i=0;i<12;i++){
      const x=i*7-6, y=37+hash(seed,20+i)%6;
      fill([[x,y],[x+7,y-2],[x+16,y+3],[x+16,48],[x,48]],stone[1]);
      line(x,y,x+7,y-2,stone[2]);
      dot(x+3,y+1,stone[3]);
    }
  }
  scene();

  function flash(x,y,r=5,color=p,tilt=0){
    const a=at(x,y,tilt);
    // A single hot fragment with four uneven, chromatic chips.
    a.fill([[-r*2,0],[-2,-1],[0,-r],[1,-1],[r*2,0],[1,1],[0,r],[-1,1]],color[4]);
    a.line(-r,0,r,0,color[5]);a.line(0,-r+1,0,r-1,color[5]);
    disc(x,y,1.5,sun);dot(x,y,hot);
  }
  function spray(x,y,ends,color=p){
    for(const [dx,dy] of ends) {
      line(x,y,x+dx*.82,y+dy*.82,color[3]);
      line(x,y,x+dx*.6,y+dy*.6,color[5]);
      line(x,y,x+dx*.26,y+dy*.26,sun);
      dot(x+dx,y+dy,color[4]);dot(x+dx*1.23+1,y+dy*1.23,color[3]);
    }
  }
  function arc(a,b,c,strength=4,color=p) {
    const ribbon=curve(a,b,c);
    path(ribbon,color[2],strength);
    path(ribbon.slice(1,23),color[4],Math.max(1,strength-2));
    path(ribbon.slice(6,22),color[5]);path(ribbon.slice(14,21),sun);
  }
  function chips(x,y,angle,reach=22,color=p,n=10) {
    const t=at(x,y,angle);
    for(let i=1;i<=n;i++) {
      const u=3+hash(i,seed+3)%reach,v=(i%2?1:-1)*(2+hash(seed+20,i)%12);
      const k=hash(v,i)%4;
      if(k>1)t.fill([[u-2,v],[u+k,v-2],[u+1,v+1]],color[i%3+2]);
      else t.line(u,v,u+2+k,v-1,color[3]);
      if(!(i%3))t.dot(u,v-1,color[5]);
    }
  }
  function bolt(x,y,angle,len=36,metal=steel) {
    const t=at(x,y,angle);
    t.line(6,0,len,0,ink,3); t.line(6,0,len,0,hide[4]); t.line(7,-1,len,-1,bronze[4]);
    t.fill([[0,0],[9,-4],[7,0],[10,4]],ink);
    t.fill([[2,0],[8,-3],[6,0],[8,2]],metal[3]);
    t.line(1,0,7,-2,metal[5]); t.line(3,0,6,0,metal[4]);
    for(let u=9;u<13;u+=2)t.line(u,-1,u+1,1,metal[2]);
  }
  return { ...g, p, at, flash, spray, arc, chips, bolt };
}

// Weapon coordinates run from the centre of the grip towards the edge.
// Fingers curl over the grip and the thumb crosses them from the near side.
export function tools(g) {
  const { at, dot, line, path, fill, disc, p } = g;
  function cuff(t,armor=steel,y=7,length=25) {
    const end=y+length;
    t.fill([[-9,y],[-4,y-3],[7,y-2],[12,y+2],[11,end],[-10,end]],ink);
    t.fill([[-7,y],[-3,y-2],[6,y-1],[10,y+3],[9,end],[-9,end]],armor[1]);
    t.fill([[-7,y],[-4,y-2],[3,y-1],[-3,end],[-9,end]],armor[2]);
    for(let k=0;k<3;k++) {
      const v=y+5*k;
      t.fill([[-9,v+1],[-5,v-2],[6,v],[10,v+2],[9,v+7],[-5,v+3],[-9,v+6]],ink);
      t.fill([[-8,v+1],[-4,v-1],[6,v+1],[9,v+2],[8,v+5],[-5,v+2],[-8,v+5]],armor[2]);
      t.path([[-8,v+1],[-4,v-1],[4,v+1]],armor[4]);
      t.line(-6,v,-4,v-1,armor[5]);t.line(-5,v+1,0,v+2,armor[3]);
      t.dot(6,v+3,bronze[4]); t.dot(-7,v+2,armor[4]);
    }
    t.line(-6,y+14,-7,end,armor[3]);
  }

  function fist(t,leather=hide,guard=steel){
    // palm, stacked plates on four phalanges and bent thumb
    t.fill([[-9,-4],[-5,-7],[4,-7],[9,-4],[10,1],[6,8],[1,10],[-6,7],[-9,2]],ink);
    t.fill([[-8,-2],[-5,-5],[7,-3],[8,2],[5,6],[0,8],[-6,6]],leather[2]);
    for(let i=0;i<4;i++){
      const u=-8+i*4,v=[-4,-6,-6,-5][i], h=i?7:6;
      t.fill([[u,v],[u+1,v-1],[u+3,v],[u+4,v+3],[u+3,v+h],[u+1,v+h+1],[u-1,v+h-1]],ink);
      t.fill([[u,v+1],[u+1,v],[u+2,v],[u+3,v+3],[u+2,v+h-1],[u,v+h-1]],leather[3]);
      t.line(u,v+1,u+1,v,guard[5]);t.dot(u+2,v+1,guard[4]);
      t.line(u,v+2,u+2,v+2,guard[3]);t.dot(u,v+3,guard[2]);
      t.line(u,v+4,u+1,v+4,leather[5]);t.dot(u+1,v+5,leather[4]);
      t.line(u+2,v+5,u+2,v+h-1,leather[1]);
    }
    t.fill([[-8,3],[-3,4],[0,2],[5,2],[7,5],[5,8],[0,9],[-6,7]],ink);
    t.fill([[-7,4],[-3,5],[1,3],[4,3],[6,5],[4,7],[1,8],[-5,6]],leather[3]);
    t.path([[-5,4],[-2,5],[1,3],[4,3]],leather[5]);
    t.line(-1,5,3,4,leather[4]);t.line(0,7,3,6,leather[2]);t.dot(3,3,guard[5]);
  }

  function knot(t,x,y,size=2) {
    t.disc(x,y,size+.9,ink); t.disc(x,y,size,bronze[3]);
    t.line(x-size,y,x,y-size,bronze[5]);
    t.dot(x,y,bronze[1]); t.dot(x+1,y+1,bronze[4]);
  }
  function haft(t,x=-45,end=42,gilt=true) {
    t.fill([[x,-3],[end,-3],[end,3],[x,3]],ink);
    t.fill([[x+1,-2],[end-1,-2],[end-1,2],[x+1,2]],hide[2]);
    t.line(x+1,-2,end-1,-2,hide[4]);t.line(x+2,-1,end-2,-1,hide[3]);
    for(let u=x+3;u<end-1;u+=6)t.line(u,-2,u+3,2,hide[1]);
    if(gilt) for(const u of [x+4,x+7,end-9,end-7]){
      t.line(u,-3,u,3,ink,2);t.line(u,-2,u,2,bronze[3]);
      t.line(u,-2,u,-1,bronze[5]);t.dot(u,2,bronze[1]);
    }
    t.line(x+8,-2,x+12,-2,bronze[4]);
  }
  function edge(t,x0,x1,w=3,curve=2,metal=steel) {
    const d=x1-x0;
    const m=x0+Math.round(d*.62), z=x1-Math.max(w*1.6,5);
    t.fill([[x0-1,-w],[m,-w],[z,-w-curve*.6],[x1,-curve],[z,w-curve],[m,w],[x0-1,w]],ink);
    t.fill([[x0,-w+1],[m,-w+1],[z,1-w-curve*.6],[x1-1,-curve],[z,w-curve-1],[m,w-1],[x0,w-1]],metal[3]);
    t.fill([[x0,-w+1],[m,-w+1],[z,1-w-curve*.6],[x1-1,-curve],[z,-curve],[m,0],[x0,0]],metal[4]);
    t.line(x0,1,m,1,metal[2]);
    t.path([[x0,0],[m,0],[z,-curve],[x1-1,-curve]],metal[5]);
    t.path([[x0,1-w],[m,1-w],[z,1-w-curve*.6],[x1-1,-curve]],metal[5]);
    if(d>14){
      t.line(m-5,1-w,m-8,w-2,metal[4]);t.line(m-2,1-w,m-5,w-2,metal[5]);
      t.line(m-1,2-w,m-3,w-2,metal[4]);t.dot(m-5,1-w,hot);
    }
  }
  function guard(t){
    t.fill([[7,-11],[11,-12],[11,-7],[14,-2],[13,6],[11,11],[8,11],[10,5],[10,-4]],ink);
    t.path([[8,-10],[10,-6],[12,-2],[12,5],[10,10]],bronze[3],2);
    t.path([[8,-10],[10,-6],[11,-2],[11,4],[9,9]],bronze[5]);
    t.line(10,-10,10,-8,bronze[4]);t.line(13,4,11,9,bronze[2]);
    t.dot(9,10,bronze[4]);t.dot(8,-11,bronze[5]);knot(t,12,0,3);
    t.dot(12,0,p[5]);t.dot(11,0,sun);
  }
  function blade(x,y,angle,length=49,scale=1,armor=steel,curve=2) {
    const t=at(x,y,angle,scale);
    cuff(t,armor);haft(t,-17,13,false);
    for(let n=-13;n<=-9;n+=3) t.line(n,-2,n+2,2,bronze[4]);
    knot(t,-17,0,3);
    edge(t,13,length,3,curve);guard(t);fist(t,hide,armor);
    return t;
  }
  function crescent(t,x=26,mirror=1){
    const crown=ps=>ps.map(([u,v])=>[x+u,v*mirror]);
    t.fill(crown([[-6,3],[-6,-6],[-3,-13],[-4,-19],[0,-17],[6,-12],[9,-5],[10,3],[8,11],[3,16],[-4,19],[0,13],[1,8],[-1,4]]),ink);
    t.fill(crown([[-5,2],[-5,-6],[-2,-12],[-3,-17],[0,-15],[5,-11],[8,-5],[9,2],[7,10],[3,15],[-2,17],[1,13],[2,8],[0,3]]),steel[3]);
    t.fill(crown([[-3,-17],[1,-14],[5,-10],[8,-4],[9,3],[7,9],[4,14],[-1,16],[3,11],[5,4],[4,-4],[1,-10]]),steel[4]);
    t.path(crown([[-3,-17],[1,-14],[5,-10],[8,-4],[9,3],[7,9],[4,14],[-2,17]]),steel[5]);
    t.path(crown([[-5,-2],[-2,-7],[-1,-10],[2,-4],[3,0],[1,4]]),steel[2]);
    t.path(crown([[-3,-14],[0,-8],[1,-4]]),sun);
    t.line(x+4,-4*mirror,x+8,-1*mirror,steel[5]);t.dot(x+8,-3*mirror,hot);
    t.line(x+7,3*mirror,x+4,6*mirror,steel[5]);t.line(x-7,-3,x-7,3,bronze[5]);
    t.line(x-10,-3,x-10,3,bronze[3]); knot(t,x-3,0,3);t.dot(x-3,0,p[5]);
  }
  function hook(x,y,angle,length=26,scale=1,mirror=1){
    const t=at(x,y,angle,scale);
    cuff(t,moss);haft(t,-55,length);crescent(t,length,mirror);fist(t,moss,bronze);
    return t;
  }
  function bead(x,y,k=3,dye=red){
    fill([[x,y-k*2],[x+k,y],[x+k-1,y+k-1],[x,y+k],[x-k+1,y+k-1],[x-k,y]],ink);
    fill([[x,y-k*1.7],[x+k-1,y],[x,y+k-1],[x-k+1,y]],dye[3]);
    line(x-1,y-1,x-1,y+1,dye[5]);dot(x-1,y-1,sun);dot(x,y+k-1,dye[4]);
  }
  function feather(x,y,angle,color=p,scale=1) {
    // cloth ties the oath blade, a leaf hangs from the hook
    const t=at(x,y,angle,scale);
    t.fill([[-1,0],[6,-4],[13,-3],[19,-7],[18,-2],[11,4],[5,5]],ink);
    t.fill([[1,0],[7,-3],[13,-2],[18,-6],[16,0],[10,3],[6,4]],color[3]);
    t.path([[2,0],[7,-3],[13,-2],[16,-4]],color[5]);
    t.path([[-3,1],[6,0],[12,-1],[17,-4]],color[2]);
    t.line(2,0,11,-1,color[4]);t.line(6,-1,9,-3,color[4]);
    t.dot(10,2,color[4]);
  }
  function strand(steps,color=red,w=5) {
    path(steps,ink,w+2);path(steps,color[2],w);
    path(steps.map(([x,y])=>[x,y-(w>>1)+1]),color[4],Math.max(1,w>>1));
    path(steps.slice(1,4).map(([x,y])=>[x,y-(w>>1)]),color[5]);
  }
  function eyelet(x,y,color=bronze) {
    disc(x,y,3,ink);disc(x,y,2.3,color[3]);disc(x,y,1.2,ink);
    line(x-2,y,x,y-2,color[5]);dot(x+1,y+1,color[4]);
  }
  return { ...g, cuff, fist, knot, haft, edge, blade, guard, crescent, hook, bead, feather, strand, eyelet };
}

// A cupped palm, seen from the thumb side. The fingers have individual
// knuckles instead of a mirrored fist. Forearm falls out of frame at left.
export function palm(g,x,y,angle=0,scale=1,leather=hide,rim=steel){
  const t=g.at(x,y,angle,scale);
  t.fill([[-25,4],[-11,-1],[-6,-5],[-1,-6],[6,-7],[15,-14],[19,-13],[18,-9],[9,2],[1,9],[-8,9],[-23,17]],ink);
  t.fill([[-21,5],[-9,-1],[-6,-4],[4,-4],[12,-7],[7,1],[0,7],[-9,7],[-23,15]],leather[2]);
  const fingers=[[[0,-5],[8,-7],[12,-12],[15,-15]],[[1,-3],[9,-6],[14,-10],[19,-13]],[[3,-1],[11,-3],[17,-7],[21,-9]],[[5,1],[13,0],[16,-3],[20,-5]]];
  for(const pts of fingers){
    t.path(pts,ink,5);t.path(pts,leather[3],3);
    const [a,b,c,d]=pts;
    t.line(...b,...c,leather[4]);
    t.line(c[0]+1,c[1]-1,d[0],d[1]-1,rim[4]);t.dot(...d,rim[5]);
    t.dot(c[0],c[1]+1,leather[1]);t.dot(b[0],b[1]+1,leather[1]);
    t.line(a[0]+1,a[1]-1,b[0]-1,b[1]-1,leather[5]);
    t.dot(...b,rim[4]);
  }
  t.fill([[-12,0],[-5,-5],[4,-5],[6,3],[0,6],[-7,5]],leather[3]);
  t.path([[-9,-1],[-5,-5],[4,-5]],leather[5]);
  t.path([[0,-3],[5,-3],[10,-1]],leather[4]);
  t.line(0,5,8,1,leather[2]);t.dot(1,5,leather[4]);
  t.fill([[-10,0],[-9,-5],[-4,-9],[-2,-14],[2,-14],[3,-10],[0,-6],[-2,0],[-4,3],[-8,3]],ink);
  t.fill([[-9,0],[-7,-5],[-3,-8],[-1,-13],[1,-13],[2,-10],[-1,-6],[-3,0],[-7,2]],leather[3]);
  t.path([[-9,-2],[-4,-7],[-1,-12],[1,-13]],leather[5]);t.line(-7,-2,-4,-4,leather[4]);
  t.line(-2,-10,1,-9,leather[2]);t.dot(0,-12,steel[5]);t.dot(-1,-8,leather[4]);
  t.fill([[-33,4],[-14,-3],[-9,-2],[-6,5],[-9,12],[-29,18]],ink);
  t.fill([[-32,5],[-15,-1],[-11,0],[-8,5],[-10,10],[-30,16]],rim[2]);
  t.path([[-31,6],[-15,-1],[-11,0]],rim[4]);
  for(let offset=0;offset<3;offset++){
    const u=-13-offset*5,v=offset*2;
    t.path([[u,v-1],[u+3,v+4],[u+3,v+9]],rim[1],3);
    t.path([[u-1,v-1],[u+2,v+4],[u+2,v+7]],rim[3]);
    t.dot(u,v,rim[5]);t.dot(u+2,v+4,bronze[4]);
  }
  return t;
}

export function wisp(g,x,y,color,scale=1,angle=0) {
  const t=g.at(x,y,angle,scale);
  t.fill([[-7,-3],[-7,-9],[-10,-12],[-6,-11],[-4,-8],[-4,-16],[1,-21],[5,-27],[4,-18],[2,-16],[5,-10],[8,-13],[7,-10],[9,-7],[6,0],[1,2],[-3,1]],color[2]);
  t.fill([[-6,-6],[-7,-10],[-4,-7],[-2,-13],[-3,-15],[2,-20],[4,-24],[3,-17],[1,-15],[5,-7],[7,-11],[6,-3],[2,0],[-4,-1]],color[4]);
  t.fill([[-4,-3],[-3,-6],[0,-9],[-1,-13],[1,-17],[1,-13],[4,-8],[4,-4],[1,0]],color[5]);
  t.fill([[-2,-3],[0,-6],[1,-10],[2,-4],[1,-2]],sun);t.dot(0,-3,hot);
  t.dot(4,-29,color[4]);t.dot(-6,-17,color[4]);t.line(-7,-14,-8,-16,color[5]);
}

export const skin = set('58303c 925053 c37a66 e9a37d ffcd98');
export const night = set('1f1423 392035 583047 86505d d08a73');
export const blond = set('472535 844b48 b47656 e8ae6d ffe3a4');

// A braided lock winds alternately in front of and behind the previous lock.
export function braid(t,n=5) {
  for (let i=n-1;i>=0;i--) {
    const x=i*6, top=(i%2?1:-1), y=top*2;
    const mark=points=>points.map(([u,v])=>[x+u,y+top*v]);
    t.fill(mark([[-4,-2],[-2,-5],[3,-5],[8,-2],[12,4],[9,7],[3,5],[-2,2]]),ink);
    t.fill(mark([[-3,-2],[-1,-4],[3,-4],[7,-1],[10,4],[9,5],[4,4],[-1,1]]),blond[2]);
    t.fill(mark([[-2,-2],[2,-4],[5,-2],[10,4],[5,2],[1,-1]]),blond[4]);
    t.path(mark([[-2,-2],[3,-3],[5,-1]]),top<0?blond[3]:blond[5]);
    t.path(mark([[-1,0],[3,1],[7,4]]),top<0?blond[4]:blond[3]);
    t.dot(x+1,y-2*top,blond[5]);
  }
}
export function boot(g,x,y,angle=0,scale=1,armor=steel) {
  const t=g.at(x,y,angle,scale);
  t.fill([[-16,-29],[2,-30],[0,-11],[4,-6],[13,-1],[18,0],[20,3],[18,6],[-3,6],[-5,4],[-7,6],[-13,6],[-11,-7]],ink);
  t.fill([[-14,-28],[0,-30],[-2,-11],[2,-5],[12,0],[18,2],[17,4],[-4,4],[-7,2],[-11,4],[-10,-8]],hide[2]);
  t.fill([[-12,-28],[-5,-30],[-4,-12],[-7,-6],[-9,-9]],hide[3]);
  t.line(-13,-30,-10,-15,hide[4]); t.line(-11,-18,-6,-14,hide[4]);
  t.line(-4,-11,1,-4,hide[3]);t.line(-6,-2,6,1,hide[4]);
  t.line(-8,1,3,3,hide[3]);t.line(8,0,12,1,bronze[4]);
  for(let v=0;v<2;v++) {
    const h=-13+4*v;
    t.fill([[-13,h],[-8,h+2],[2,h-2],[3,h+2],[-7,h+6],[-12,h+4]],ink);
    t.fill([[-12,h+1],[-7,h+3],[1,h],[2,h+2],[-8,h+5],[-11,h+3]],armor[3]);
    t.path([[-12,h+1],[-7,h+3],[1,h]],armor[5]);t.dot(-2,h+3,bronze[5]);
  }
  t.fill([[7,4],[10,-2],[15,-1],[19,1],[18,4]],armor[2]);
  t.path([[7,2],[10,-2],[15,-1],[19,1]],armor[4]);t.line(10,-1,13,-1,armor[5]);
  t.line(-3,4,17,4,armor[1]);
  return t;
}

// Narrow gaze, cropped behind a single weapon. Upper-left gold reflected
// under the brow, the small wet highlight stays within the dark iris.
export function gaze(t,hue,locks) {
  t.fill([[-31,-22],[7,-18],[10,-9],[9,3],[13,9],[11,12],[9,12],[9,16],[5,22],[-5,20],[-26,14]],ink);
  t.fill([[-29,-21],[5,-16],[8,-10],[7,3],[12,9],[9,11],[6,18],[-4,18],[-27,12]],skin[2]);
  t.fill([[-20,-21],[4,-15],[6,-8],[6,1],[9,7],[11,9],[6,10],[6,15],[-8,14],[-16,8]],skin[3]);
  t.fill([[-13,-12],[4,-14],[6,-7],[-3,-8],[-12,-4]],skin[4]);
  t.fill([[-14,2],[-10,1],[0,4],[5,3],[8,8],[3,12],[-7,10],[-12,7]],skin[4]);
  t.fill([[-14,-5],[-5,-4],[3,0],[4,3],[0,4],[-11,1]],skin[1]);
  t.fill([[-12,-1],[-6,-2],[3,1],[2,3],[-4,3],[-10,1]],ink);
  t.fill([[-10,-1],[-3,0],[1,2],[-4,2],[-7,1]],steel[4]);
  t.line(-7,1,-4,2,steel[5]);t.line(1,2,3,2,skin[5]);
  t.disc(-1,1,2.6,ink);t.disc(-1,1,1.8,hue[3]);t.dot(-1,1,ink);t.dot(-2,2,hue[5]);
  t.line(0,2,1,1,hue[4]);
  t.path([[-15,-5],[-11,-3],[-7,-3],[-1,-1],[4,2]],ink,2);
  t.line(-13,-1,-10,0,ink);t.dot(-2,0,hot);
  t.path([[-13,-8],[-6,-7],[0,-5],[5,-2]],locks[2],2);
  t.line(-11,-7,-6,-6,locks[1]);t.line(3,-3,5,-2,ink);
  t.line(-7,6,-3,7,skin[5]);t.line(6,2,9,7,skin[5]);t.dot(10,8,skin[5]);
  t.line(6,10,8,10,skin[1]);t.line(3,13,8,13,skin[1]);t.dot(6,14,skin[4]);
}
export function thorn(t,x,y,k=1) {
  const points=ps=>ps.map(([u,v])=>[x+u,y+k*v]);
  t.fill(points([[-4,1],[-1,-6],[1,-7],[4,-11],[4,-1],[2,2]]),ink);
  t.fill(points([[-2,1],[1,-5],[3,-8],[3,-1],[1,1]]),leaf[3]);
  t.path(points([[-2,0],[1,-5],[3,-8]]),leaf[5]);t.dot(x+1,y,leaf[4]);
}
