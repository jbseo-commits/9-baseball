import {line, pivot} from './motion-pixels.mjs';

export const parchment={ink:0x231c25, shade:0x322329, fold:0x47383b, raised:0x645152,
  wood:0x554038, tan:0x936a49, gold:0xba8c5e, pale:0xc2ae96};
export const leather={ink:0x211a23, shade:0x312229, fold:0x4b3a3e, raised:0x645055,
  wood:0x584137, tan:0x926e59, gold:0xb89679, pale:0xc5b4a8};

export function seam(layer,a,b,width,p,base=p.fold,edge=p.raised) {
  line(layer,a,b,p.ink,width);
  line(layer,a,b,base,width-2);
  if(width>=4) line(layer,[a[0]-1,a[1]-1],[b[0]-1,b[1]-1],edge,1);
}

export function attach(root,shift,[dx,dy,angle]) {
  const [x,y]=shift.to(root);
  return pivot(root,[x-root[0]+dx,y-root[1]+dy,angle]);
}

export function fit([a,b],[c,d]) {
  const sx=b[0]-a[0],sy=b[1]-a[1],dx=d[0]-c[0],dy=d[1]-c[1],sl=Math.hypot(sx,sy),dl=Math.hypot(dx,dy);
  if(dl<2) throw new Error('A sleeve segment needs two distinct points');
  return {from(x,y) {
    const u=x-c[0],v=y-c[1],t=(u*dx+v*dy)/(dl*dl),w=(-u*dy+v*dx)/dl;
    return [Math.round(a[0]+sx*t-sy*w/sl),Math.round(a[1]+sy*t+sx*w/sl)];
  }};
}
