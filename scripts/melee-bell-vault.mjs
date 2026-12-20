// A sight up into the tower before the bell rings, and down to the wet stones.
// Original prologue art at its native resolution. node scripts/melee-bell-vault.mjs
import { writeFileSync } from 'node:fs';
import { hash, pixels } from './lib/melee-pixels.mjs';

const out = 'assets/melee/prologue/';
const coal = '080d16';
const wall = [coal,'0f1520','151e2c','1d293a','28384a','354d60','526e80','7492a1'];
const cold = ['0a1623','112135','17334b','24445b','315e70','478397','73b4bb','b7e0d0'];
const oak = [coal,'191621','261e28','342630','523435','684437','935f40','c08a50'];
const metal = ['1a1218','291923','45252a','65352b','894b32','b6723f','dea158','f1cb8a'];
const tie = ['1a1218','2c1724','451928','6c2730','983641','bd594a','d88755'];
const stone = [coal,'141723','212433','353849','4f5059','6c655e','98866b','cdb07b'];
const bright = 'ffe6a4';
const clip = (n,min,max) => Math.min(max,Math.max(min,n));

function ring(g, x, y, rx, ry, color, start=0, end=2*Math.PI, d=1) {
  const pts = [];
  const n = Math.max(5, 5*(rx+ry));
  for (let i=0; i<=n; i++) {
    const a = start+(end-start)*i/n;
    pts.push([x+rx*Math.cos(a),y+ry*Math.sin(a)]);
  }
  g.path(pts,color,d);
}

function chain(g, x, y, dx, dy, links, p=stone) {
  for (let i=0;i<links;i++) {
    const cx=Math.round(x+i*dx), cy=Math.round(y+i*dy);
    if (i%2===0) {
      ring(g,cx,cy,3,5,p[0],0,2*Math.PI,3);
      ring(g,cx,cy,3,5,p[3]);
      g.path([[cx-3,cy],[cx-3,cy-3],[cx-1,cy-5]],p[5]);
      g.dot(cx-2,cy-4,p[6]);
      g.dot(cx+2,cy+4,p[4]);
    } else {
      g.line(cx-dx/2,cy-5,cx+dx/2,cy+5,p[0],4);
      g.line(cx-dx/2,cy-4,cx+dx/2,cy+4,p[3],2);
      g.line(cx-1,cy-3,cx,cy,p[5]);
    }
  }
}

function rib(g, x, floor, rise, radius, p=wall) {
  for (const side of [-1,1]) {
    const stoneAt = (t,r) => [x+side*(r*(1-(1-t)**2.3)),floor-rise*(1-t)+t*t*rise*.17];
    for(let i=0;i<15;i++) {
      const a=i/15,b=(i+1)/15,lo=radius-6,hi=radius+7;
      const face = [stoneAt(a,lo),stoneAt(a,hi),stoneAt(b,hi),stoneAt(b,lo)];
      g.fill(face,p[0]);
      g.fill(face.map(([u,v])=>[u,v+1]),p[1+hash(i,x)%2]);
      g.line(...stoneAt(a,lo),...stoneAt(a,hi),p[0]);
      if (i%3) g.line(...stoneAt(a,lo+2),...stoneAt(b,lo+2),p[4]);
    }
    for(const [r,c,d] of [[-7,0,3],[-5,3,2],[-4,4,1],[0,1,1],[4,3,2],[6,0,1]]) {
      g.path(Array.from({length:43},(_,i)=>stoneAt(i/42,radius+r)),p[c],d);
    }
  }
}

function glass(g,x,base,r,h) {
  // Pointed arches and lead diamonds. Keep them cooler and dimmer than
  // the restrained brass at centre.
  const {line,path,rect,dot} = g;
  for(let u=-r;u<=r;u++) {
    const k = Math.abs(u)/r;
    const t = base-h+h*.38*(1-Math.sqrt(1-k)) + k*11;
    for(let y=Math.round(t);y<base;y++) {
      const grille = Math.abs(y+u*2)%25<2 || Math.abs(y-u*2)%25<2;
      const flame = hash(Math.floor((y+u*2)/25),Math.floor((y-u*2)/25));
      const c = Math.round(4.3 - k*1.2 - (base-y)/h*1.6 - (flame<35 ? 1 : 0) + (hash(u,y)<12?.5:0));
      dot(x+u,y,cold[grille?1:clip(c,1,5)]);
      if (!grille && hash(x+u,y)<3) dot(x+u,y,cold[5]);
    }
  }
  for(const side of [-1,1]){
    const edge=x+side*r;
    const apex=[x,base-h-1];
    for(const [d,c] of [[6,0],[4,3],[2,2]]){
      const pts = [apex];
      for(let i=0;i<=r;i++)pts.push([x+i*side,base-h+h*.38*(1-Math.sqrt(1-i/r))+i/r*11]);
      path([...pts,[edge,base]],wall[c],d);
    }
    line(edge-3*side,base-h*.45,edge-3*side,base-2,wall[5]);
  }
  rect(x-2,base-h+4,4,h,wall[1]);
  line(x-1,base-h+8,x-1,base,wall[3]);
  for (const y of [base-78,base-34]) rect(x-r,y,r*2,3,wall[1]);
}

function stonePier(g,x,start,w,p) {
  const {rect,line,dot} = g;
  rect(x-w/2-1,start,w+3,364,p[0]);
  for(let u=-w/2;u<w/2;u++) {
    const value = 1.6+Math.cos((u+4)*Math.PI/6)*1.05+Math.cos(u*Math.PI/w)*1.65;
    for(let y=start;y<g.height;y++) {
      const k=hash(u,y);
      dot(x+u,y,p[clip(Math.floor(value+(k<6?1:0)-(k>90?1:0)),1,5)]);
    }
  }
  for(let y=start+6;y<g.height;y+=30) {
    line(x-w/2,y,x+w/2,y-1,p[0]);
    line(x-w/2+4,y+1,x,y,p[3]);
  }
  for(const y of [start,start+78,start+166,start+218]) {
    for(let j=0;j<11;j++){
      const extra=[3,3,0,0,2,3,1,0,1,2,1][j];
      rect(x-w/2-extra,y+j,w+2*extra,1,p[[0,4,2,3,1,0,4,3,2,1,0][j]]);
    }
  }
}

function canopy() {
  const g=pixels(384,332);
  const {dot,line,path,fill,rect} = g;
  rect(0,0,384,332,coal);
  for(let j=0;j<21;j++) for(let i=-1;i<15;i++) {
    const x=i*30+(j%2)*15,y=j*17;
    rect(x+1,y+1,29,16,wall[hash(i,j)%2+1]);
    line(x+3,y+2,x+27,y+2,wall[2]);
    for (let k=0;k<7;k++) {
      const u=x+3+hash(i+k,j)%22,v=y+4+hash(i*k,j+1)%12;
      line(u,v,u+hash(k,j)%4,v,wall[(k%3)+1]);
    }
  }
  for(const [x,r,h] of [[192,40,267],[122,22,211],[262,22,211],[60,18,146],[324,18,146]])glass(g,x,315,r,h);
  for(const [h,r] of [[277,151],[248,136],[191,94]])rib(g,192,300,h,r);
  for(const x of [24,85,299,360])stonePier(g,x,121,22,wall);
  for(const dir of [-1,1]) {
    const x=192;
    const pt=(u,v)=>[x+dir*u,v];
    fill([pt(194,192),pt(177,192),pt(152,221),pt(136,267),pt(129,332),pt(200,332)],coal);
    for(const [add,c,w] of [[0,1,12],[4,2,7],[8,4,2],[11,1,3],[15,3,2],[20,1,2]]) {
      path([pt(192+add,175),pt(158+add,218),pt(141+add,252),pt(131+add,282),pt(126+add,331)],wall[c],w);
    }
    // Diagonal yokes follow the same vanishing point as the floor.
    for(const y of [224,268]) {
      fill([pt(191,y-40),pt(44,y+1),pt(44,y+8),pt(191,y-16)],oak[1]);
      line(...pt(191,y-38),...pt(44,y+3),oak[3],2);
      line(...pt(191,y-36),...pt(44,y+4),oak[2],3);
      line(...pt(140,y-21),...pt(106,y-13),oak[4]);
    }
    stonePier(g,192+152*dir,230,21,wall);
    stonePier(g,192+179*dir,201,17,stone);
    const cx=192+dir*60;
    chain(g,cx,190,dir*.4,8,16);
    chain(g,192+dir*122,211,-dir*2.1,8,15,wall);
    path([pt(180,190),pt(156,201),pt(115,215),pt(47,224),pt(0,227)],coal,5);
    path([pt(180,189),pt(156,200),pt(115,214),pt(47,223),pt(0,226)],stone[3],2);
    for(const u of [75,77]) line(...pt(u,216),...pt(u-2,310),oak[u===75?2:4]);
    // Torn pennants, glazed in the cold light from the slit behind.
    const flag=[pt(91,199),pt(117,199),pt(117,269),pt(110,259),pt(110,275),pt(102,285),pt(100,261),pt(94,275),pt(91,273)];
    fill(flag,tie[2]); path(flag,tie[0],2);
    fill([pt(94,203),pt(99,203),pt(96,264)],tie[3]);
    fill([pt(105,201),pt(112,201),pt(112,246),pt(108,260)],tie[1]);
    line(...pt(92,207),...pt(92,250),tie[4]);
    path([pt(94,211),pt(103,233),pt(114,209)],metal[3],2);
    line(...pt(97,213),...pt(103,227),metal[4]);
    for (let i=0;i<10;i++) {
      const u=46+hash(i,0)%90,v=251+hash(i,54)%50;
      line(...pt(u,v),...pt(u+1,v-5),wall[4]);
      dot(...pt(u,v+1),wall[5]);
    }
  }
  // Gantry. Cropped windows still see the lower row of carved stone.
  for(const [y,h] of [[173,19],[226,14]]) {
    rect(28,y,327,h,oak[0]);
    for(let j=2;j<h-3;j++) {
      rect(29,y+j,325,1,oak[2+(j%4===0)]);
      for(let n=0;n<11;n++)rect(30+hash(j*n,y)*3,y+j,hash(n,j)%20,1,oak[hash(n,j)%3+1]);
    }
    line(31,y+h-3,350,y+h-3,oak[3]);
    for(const x of [39,84,130,177,207,254,300,345]) {
      rect(x-5,y-1,10,h+2,coal);rect(x-3,y,6,h-1,stone[2]);
      rect(x-3,y,1,h-3,stone[4]);
      for(const v of [3,h-4]) g.disc(x,y+v,1,stone[5]);
    }
  }
  // A leaded rosette in the masonry. The only bell hangs on the playable stage.
  const cx=192,cy=272;
  const petal=(a,r,v=0)=>[cx+r*Math.cos(a)-v*Math.sin(a), cy+r*Math.sin(a)+v*Math.cos(a)];
  for (const [r,c] of [[33,0],[32,4],[31,2],[29,3],[28,1]])g.disc(cx,cy,r,wall[c]);
  for (let n=0;n<12;n++) {
    const a=n*Math.PI/6;
    const cut=(r,v)=>petal(a,r,v);
    const panel=[cut(6,0),cut(18,-4),cut(24,-4),cut(26,0),cut(24,4),cut(18,4)];
    fill(panel,cold[n%3?3:4]);
    fill([cut(8,0),cut(19,-3),cut(25,0),cut(19,2)],cold[n%3?4:3]);
    path([cut(19,-3),cut(24,0),cut(19,3)],cold[n<8?4:5]);
    path([cut(15,-3),cut(21,0),cut(15,3)],cold[1]);
    path([...panel,panel[0]],coal);
    dot(...cut(23,0),wall[6]);
    const m=a+Math.PI/12;
    g.disc(...petal(m,30),1,stone[4]);
    if (n>5) dot(...petal(m,31),stone[5]);
  }
  for (const [r,c] of [[6,coal],[5,stone[3]],[4,coal],[3,cold[4]]]) g.disc(cx,cy,r,c);
  path([[190,272],[192,270],[193,271]],wall[6]);
  ring(g,cx,cy,32,32,wall[5],3.5,5.05);
  // Weathered cornice joining the dark silhouette of the live stage.
  rect(0,306,384,26,coal);
  for(let i=-1;i<15;i++) {
    const x=i*30, edge=hash(i,17)%3;
    rect(x+1,307+edge,29,15,wall[i%4?2:1]);
    rect(x+2,307+edge,26,1,wall[4]);
    rect(x+2,309+edge,18,2,wall[3]);
    path([[x+14,312],[x+17,316],[x+15,322]],wall[1]);
    rect(x+1,319,29,1,wall[1]);
    rect(x+1,322,28,2,wall[2]);
    for(let k=0;k<9;k++)dot(x+hash(i,k)%28,311+hash(i+k,k)%8,wall[k%3+1]);
  }
  for(let x=0;x<384;x++) {
    const j=hash(x,177);
    rect(x,325,1,j%8,wall[1]);
    if(j<13)dot(x,324,wall[3]);
  }
  return g;
}

function bell() {
  const g=pixels(120,100);
  const {rect,disc,path,line,fill,dot}=g;
  chain(g,60,-2,0,7,4);
  for(const side of [-1,1]) {
    const x=60+side*7;
    ring(g,x,21,7,9,metal[0],0,Math.PI*2,6);
    ring(g,x,21,7,9,metal[3],0,Math.PI*2,4);
    ring(g,x,21,7,9,metal[5],Math.PI*.93,Math.PI*1.7,2);
    line(x-5,15,x-3,13,metal[7]);
    ring(g,x,21,4,6,metal[1],.2*Math.PI,Math.PI*1.25);
  }
  for(const [size,b,c] of [[14,23,0],[13,24,4],[12,25,2],[14,27,0]])rect(60-size,b,size*2+1,2,metal[c]);
  line(49,24,53,24,metal[7]);
  // Turned bronze. Bands follow the curvature seen from the gatehouse floor.
  const radius = [[27,13],[29,17],[31,18],[32,22],[33,22],[34,21],
    [35,25],[38,27],[43,28],[53,30],[59,32],[64,35],[67,39],[70,41],[71,43],[74,43],[75,41],[76,38]];
  const rim = y=>{
    const i=radius.findIndex(([v])=>v>=y);
    if(i===0)return radius[0][1];
    const [v,r]=radius[i], [v0,r0]=radius[i-1];
    return Math.round(r0+(y-v0)/(v-v0)*(r-r0));
  };
  for(let y=27;y<=76;y++) {
    const r = rim(y);
    for(let u=-r;u<=r;u++) {
      const a=u/r,t=Math.round(y-(1-a*a)*4.3*(y-28)/48), h=hash(Math.floor(u/3),Math.floor(y/4));
      const z=hash(u,y);
      const band = [29,32,36,40,59,63,68,72].includes(y);
      const dark = [31,34,39,58,60,64,69,74].includes(y);
      let k=a<-.87?4:a<-.69?5:a<-.43?6:a<-.2?5:a<.1?4:a<.32?3:a<.74?2:1;
      if(a>.86)k=3;
      if((y>41 && y<58 && a>-.72 && a<-.57) || h<22 || z<7)k--;
      if((a<-.12 && h>88) || band)k++;
      if(dark)k-=2;
      if(y===35||y===28||y>73)k-=2;
      dot(60+u,t,metal[!u && t===27 || Math.abs(u)===r || y===27?0:clip(k,1,7)]);
      if(Math.abs(u)===r-1 && u>0 && t%4!==0)dot(60+u,t,stone[4]);
      if(a<-.67 && a>-.74 && band)dot(60+u,t,bright);
      if(y>42 && y<59 && z<5)dot(60+u,t,a<-.1?stone[5]:wall[2]);
    }
  }
  // Cast shoulder ornaments, a cold reflection and a scar in the bronze.
  for(const k of [-2,-1,0,1,2]) {
    const x=58+k*11,y=40+k*k*.63;
    const drop=[[x-5,y],[x-2,y+4],[x,y+10],[x+2,y+4],[x+5,y]];
    path(drop,k<=-1?metal[3]:metal[1],2);
    line(x-4,y+1,x,y+8,k<1?metal[6]:metal[3]);
    dot(x,y+9,k<1?metal[7]:metal[4]);
  }
  ring(g,60,74,41,6,metal[0],0,2*Math.PI,3);
  for(let j=0;j<=6;j++){
    const l=Math.round(40*Math.sqrt(1-j*j/40));
    line(60-l,74+j,60+l,74+j,metal[1]);
    line(60-l,74-j,60+l,74-j,metal[0]);
  }
  ring(g,60,74,41,6,metal[3],.27*Math.PI,Math.PI*.94);
  ring(g,60,74,42,7,metal[5],.47*Math.PI,Math.PI*.9);
  ring(g,60,74,42,7,metal[7],.69*Math.PI,.78*Math.PI);
  path([[86,70],[78,61],[79,58],[75,54],[76,49],[70,44]],metal[0],2);
  path([[85,70],[77,61],[78,59],[74,55]],metal[4]);
  path([[79,61],[86,57],[88,51]],metal[1]);
  path([[30,60],[37,60],[39,59],[44,59]],metal[6]);
  line(39,59,42,59,bright);
  // The clapper hangs still. A narrow sash twists against the darker hollow.
  rect(56,69,8,20,metal[0]); rect(58,71,4,14,metal[3]);
  for(const [x,y,r,c] of [[60,88,7,0],[60,87,6,2],[59,86,5,3],[57,85,3,4],[56,85,2,5],[55,85,1,7]])disc(x,y,r,metal[c]);
  for(let i=0;i<3;i++) {
    line(55,74+3*i,65,72+3*i,tie[0],4);
    line(55,73+3*i,65,71+3*i,tie[3+i%2],2);
    line(56,73+3*i,59,72+3*i,tie[5]);
  }
  const hem = [[63,76],[71,76],[76,82],[87,84],[96,90],[107,91],[100,93],[103,96],
    [94,96],[88,93],[80,90],[73,89],[67,85],[63,78]];
  fill(hem,tie[0]); path(hem,tie[0],2);
  fill([[64,77],[71,78],[75,83],[86,85],[96,91],[103,92],[94,93],[86,90],[74,88],[69,84]],tie[3]);
  path([[65,77],[68,78],[73,84],[85,86],[93,91]],tie[4],2);
  line(75,84,81,85,tie[5]);dot(76,84,tie[6]);
  return g;
}

// Foreshortened slabs. Reflections have two broken vanishing paths. The one
// under the brazier on the far bank is considerably dimmer than the flame.
function pavement() {
  const g=pixels(384,332);
  const {rect,path,dot,fill,line}=g;
  const p=['060b12','090f18','0c141e','121e2a','1b2a38','213a4e','36576b','548498','95b6bd'];
  rect(0,0,384,332,p[0]);
  let y=0;
  for(let j=0;y<332;j++){
    const h=7+Math.floor((y+5)*.2), w=34+(y+8)*.39;
    const van=(i,v)=>Math.round(191+i*w*(1+v/(y+80)));
    for(let i=-8;i<9;i++) {
      const t=i+(j%2 ? -.47 : 0)+.09*Math.sin(j);
      if(van(t,0)>384||van(t+1,0)<0)continue;
      const shade=hash(i,j)%6;
      const nose=hash(i+5,j)%4;
      for(let v=0;v<h-1;v++) {
        const left=van(t,v), right=van(t+1,v);
        const edge=1+(v===0?1:0)+(hash(i+3,v)<22?1:0);
        for(let x=left+edge;x<right;x++) {
          const k=hash(x,y+v), h1=hash(Math.floor(x/7),Math.floor((y+v)/3));
          let col=2+(shade>2)-(y>136)-(Math.abs(193-x)>159)+(h1<14 || k<5)-(k>95);
          if(v===0 || (v===2 && x-left<12+nose))col++;
          if(v>h-4 || x===left+edge || right-x<2)col--;
          const water=Math.abs(x-111+Math.round(Math.sin(v)*13+6*Math.cos(y+v)));
          if (water<38 && k<85 && v<h-3) col+=h1%3;
          dot(x,y+v,p[clip(col,1,6)]);
        }
      }
      const x=van(t+.1,h/2);
      if(shade===3||h>23) {
        path([[x+2,y],[x+11,y+h/4],[x+9,y+3+h/3],[x+18,y+h*.63],[x+18,y+h*.86]],p[0]);
        line(x+3,y+2,x+9,y+1+h/4,p[4]);
        line(x+9,y+2+h/3,x+6,y+h*.7,p[1]);
      }
      if(shade===4)for(let k=0;k<6;k++){
        const x1=x+hash(i,k)%15, y1=y+h-3+hash(i+2,k)%3;
        line(x1,y1,x1+k%3,y1-hash(i+k,j)%5, ['1d3435','182927','233934'][k%3]);
      }
    }
    y+=h;
  }
  const flame = [p[1],oak[1],oak[2],'35272b','4d3431','634539','936344','bc8656'];
  for(let j=0;j<298;j++) {
    const shift=hash(j,1);
    for(const [x0,col] of [[107,p],[260,flame]]) {
      const t=13+j*.18;
      const cx=x0+(shift-50)*t*.01+(x0<150?-1:1)*j*.15;
      for(let k=0;k<5;k++) {
        const x=cx+(hash(k,j)-50)*t*.033;
        if(hash(k,2*j)>60-j*.132) continue;
        let n=clip(Math.floor(6.4-Math.abs(x-cx)/t*1.6 - j/65 - hash(k+3,j)*.031),1,7);
        if(hash(k,j)>94)n=clip(n+2,1,7);
        if(n>2)rect(x,j,2+hash(shift,k)%10,1,col[n]);
      }
    }
  }
  // Raindrops meeting standing water and the last shaft that fell short.
  for(const [x1,y1,r] of [[76,20,9],[245,34,10],[125,74,17],[54,91,14],[331,62,12],[229,138,26],[79,177,22]]) {
    ring(g,x1,y1,r,r/5,p[2]);
    ring(g,x1,y1,r,r/5,p[5],-.23,1.47);
    ring(g,x1,y1,r-1,r/5,p[6],2.56,3.45);
    rect(x1-2,y1,4,1,p[7]);dot(x1+1,y1-2,p[6]);
  }
  line(111,36,210,53,p[0],4);
  line(111,33,210,49,oak[0],3);
  line(111,32,209,48,oak[4]);
  line(135,36,155,39,oak[5]);
  fill([[101,30],[118,29],[113,33],[112,36]],coal);
  fill([[102,30],[117,29],[112,32]],stone[4]);
  line(104,30,115,29,cold[6]);dot(106,30,cold[7]);
  for(let i=0;i<4;i++)line(116+i*2,31,115+i*2,34,stone[3+i%2]);
  fill([[181,43],[192,39],[209,42],[203,47]],tie[1]);
  fill([[183,42],[194,40],[206,43],[202,46]],tie[3]);
  line(182,42,194,40,tie[4]);line(190,41,195,40,tie[5]);
  fill([[181,46],[199,49],[206,56],[190,53]],tie[2]);
  for(let i=0;i<4;i++) {
    line(187+i*4,48+i*.65,190+i*4,52+i*.65,tie[3]);
    line(189+i*4,43+i*.62,193+i*4,40+i*.62,tie[2]);
  }
  line(211,47,210,50,metal[5]);
  return g;
}

// Close, dark jambs frame the playable width. The right pier catches the fire
// on the bank and the left catches the window. Neither occludes the 16:9 playfield.
function wing(west) {
  const g=pixels(138,270);
  const {line,path,rect,dot,fill}=g;
  const p=west?wall:[coal,'14131d','211c27','35282d','543733','7e5034','ad7340','dfaa5f'];
  const x=u=>west?137-u:u;
  rect(0,0,138,270,coal);
  for(let i=-1;i<15;i++) {
    const v=i*21, len=36+hash(i,107)%13;
    for(let j=-1;j<5;j++) {
      const u=j*len+(i%2)*16;
      rect(u,v+1,len-1,20,wall[hash(i,j)%2+1]);
      line(u+1,v+2,u+len-3,v+2,wall[3]);
      path([[u+11,v+1],[u+16,v+5],[u+15,v+11],[u+24,v+19]],wall[1]);
      for(let k=0;k<11;k++) {
        const m=u+hash(k,j)%28,n=v+3+hash(i,k)%16;
        line(m,n,m+hash(k,i)%6,n,wall[k%3+1]);
      }
    }
  }
  const pnt=(u,v)=>[x(u),v];
  stonePier(g,x(105),-8,36,wall);
  const flag=[[46,4],[83,8],[85,190],[78,179],[79,220],[65,191],[64,165],[59,185],[60,207],[45,176]].map(([u,v])=>pnt(u,v));
  fill(flag,tie[2]); path(flag,tie[0],3);
  fill([pnt(49,0),pnt(61,3),pnt(58,103),pnt(51,180)],tie[3]);
  fill([pnt(69,3),pnt(79,4),pnt(74,106),pnt(69,180)],tie[1]);
  for(const u of [52,55,75]) line(x(u),24,x(u),145,u===52?tie[4]:metal[2]);
  path([pnt(51,77),pnt(66,105),pnt(78,77)],metal[3],3);
  line(x(52),78,x(66),103,metal[4]);
  chain(g,x(45),-2,west?-.16:.16,8,24,wall);
  chain(g,x(87),-8,west?.4:-.4,8,32,stone);
  stonePier(g,x(23),-13,30,p);
  for(let u=0;u<7;u++) line(x(u),0,x(u),270,p[[0,1,0,2,3,3,0][u]]);
  const lamp=(u,y)=>{
    const a=(s,t)=>pnt(u+s,y+t);
    const edge=west?cold:metal;
    for(const [k,c] of [[8,0],[6,2],[3,3]])path([a(15,28),a(3,24),a(0,14),a(0,2)],stone[c],k);
    fill([a(-10,-16),a(-6,-28),a(-3,-22),a(2,-41),a(7,-26),a(9,-23),a(11,-14)],edge[3]);
    fill([a(-9,-16),a(-2,-31),a(-1,-24),a(5,-33),a(5,-21),a(8,-16)],edge[4]);
    fill([a(-6,-16),a(-2,-24),a(1,-21),a(4,-26),a(6,-16)],edge[5]);
    fill([a(-2,-16),a(2,-21),a(4,-16)],edge[7]);
    for(let j=0;j<15;j++){
      const r=16-Math.floor(j*1.2);
      line(...a(-r,-16+j),...a(r,-16+j),p[[0,6,4,3,0,1,2,3,3,4,2,1,0,4,1][j]]);
    }
    for(const sign of [-1,1])path([a(11*sign,-20),a(6*sign,-6),a(0,-3)],p[1],2);
    for(const [s,t] of [[5,-44],[-6,-35],[-7,-30],[1,-49],[4,-56]])line(...a(s,t),...a(s-1,t+2),edge[5]);
  };
  if(!west)lamp(25,153);
  else chain(g,x(11),8,.5,8,19,stone);
  for(let j=0;j<9;j++) {
    const y=215+j*5;
    line(x(4),y,x(44-j*2),y,p[j%3+1],4);
    line(x(5),y-2,x(28),y-2,p[j%4+1]);
  }
  for(let v=0;v<270;v++) {
    const inset=clip(Math.round(6+(v-108)**2*.0014),0,45);
    for(let u=0;u<138;u++) {
      if(u>inset && u<99 && v<240)continue;
      const distance=Math.max(0,inset-u,u-98,(v-236)*1.42);
      if(hash(u,v)<distance*2.3)dot(x(u),v,coal);
    }
  }
  return g;
}

for (const [name, panel] of Object.entries({
  canopy:canopy(),bell:bell(),stone:pavement(),west:wing(true),east:wing(false),
})) {
  writeFileSync(out+'vault-'+name+'.png',panel.png());
}
