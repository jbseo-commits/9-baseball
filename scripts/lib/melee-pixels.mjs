// Small indexed drawing surface for original game sprites. All coverage
// decisions are on the art grid. There is no scaled intermediate canvas.
import { encodePNG } from './png.mjs';

export const hash = (x,y) => {
  let n = Math.imul(19397*x+5077*y+827,0x62a9d9ed);
  n = Math.imul(n ^ n>>>16,0x6d2b79f5);
  return ((n ^ n>>>15) >>> 0)%100;
};

export function pixels(width,height) {
  const data=Buffer.alloc(width*height*4);
  const swatch = new Map();
  const dot=(x,y,c) => {
    x=Math.round(x); y=Math.round(y);
    if(x<0 || x>=width || y<0 || y>=height)return;
    if(!swatch.has(c)) {
      if(!/^[0-9a-f]{6}$/.test(c))throw Error('Missing pigment '+c);
      swatch.set(c, Number('0x'+c+'ff'));
    }
    data.writeUInt32BE(swatch.get(c),(y*width+x)*4);
  };
  function rect(x,y,w,h,c) {
    for(let j=0;j<h;j++)for(let i=0;i<w;i++) dot(x+i,y+j,c);
  }
  function disc(x,y,r,c) {
    for(let i=-Math.floor(r);i<=r;i++){
      const k=Math.floor(Math.sqrt(r*r-i*i)+.1);
      rect(x-k,y+i,2*k+1,1,c);
    }
  }
  function line(x0,y0,x1,y1,c,d=1) {
    const steps=Math.max(1,Math.ceil(Math.abs(x1-x0)),Math.ceil(Math.abs(y1-y0)));
    for(let i=0;i<=steps;i++){
      const x=x0+(x1-x0)*i/steps;
      const y=y0+(y1-y0)*i/steps;
      if(d===1) dot(x,y,c);
      else if(d===2) rect(x,y,2,2,c);
      else disc(x,y,d/2,c);
    }
  }
  function path(points,c,d=1) {
    for(let i=1;i<points.length;i++)line(...points[i-1],...points[i],c,d);
  }
  function fill(points,c) {
    const ys=points.map(p=>p[1]);
    for(let y=Math.floor(Math.min(...ys));y<=Math.max(...ys);y++){
      const cuts=[];
      let a=points.at(-1);
      for(const b of points){
        if((a[1]>y)!==(b[1]>y)) cuts.push(Math.round(a[0]+(b[0]-a[0])*(y-a[1])/(b[1]-a[1])));
        a=b;
      }
      cuts.sort((a,b)=>a-b);
      for(let j=0;j<cuts.length;j+=2)rect(cuts[j],y,cuts[j+1]-cuts[j]+1,1,c);
    }
    path([...points,points[0]],c);
  }
  function curve(a,b,c,t0=0,t1=1) {
    return Array.from({length:25},(_,i)=>{
      const t=t0+(t1-t0)*i/24;
      return a.map((v,j)=>Math.round(v*(1-t)**2+2*b[j]*t*(1-t)+c[j]*t**2));
    });
  }
  const png = () => encodePNG({width,height,data});
  return {width,height,data,dot,rect,disc,line,path,fill,curve,png};
}
