import {line, pivot} from './motion-pixels.mjs';

export const clay={
  ink:0x231c25, deep:0x3a2629, shadow:0x4e3130, burnt:0x613831, outer:0x76473d,
  face:0x895342, fired:0xa1654a, ochre:0xc8865a, lip:0xdb9e68, bone:0xe0b47e,
  tan:0x936a49, leather:0x554038,
};

export function seam(layer,a,b,width,base=clay.outer,edge=clay.ochre) {
  line(layer,a,b,clay.ink,width);
  line(layer,a,b,base,width-2);
  if (width>=4) line(layer,[a[0]-1,a[1]-1],[b[0]-1,b[1]-1],edge,1);
}

export function follow(origin,base,[dx,dy,angle]) {
  const [x,y]=base.to(origin);
  return pivot(origin,[x-origin[0]+dx,y-origin[1]+dy,angle]);
}

// Fit source detail along a drawn limb while keeping widths on the native grid.
export function fit([a,b],[c,d]) {
  const sx=b[0]-a[0],sy=b[1]-a[1],dx=d[0]-c[0],dy=d[1]-c[1];
  const sourceLength=Math.hypot(sx,sy),length=Math.hypot(dx,dy);
  if (length<2) throw new Error('A pose needs distinct endpoints');
  return {from(x,y) {
    const u=x-c[0],v=y-c[1],t=(u*dx+v*dy)/(length*length),w=(-u*dy+v*dx)/length;
    return [Math.round(a[0]+sx*t-sy*w/sourceLength),Math.round(a[1]+sy*t+sx*w/sourceLength)];
  }};
}
