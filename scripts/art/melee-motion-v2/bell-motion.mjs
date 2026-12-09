import {line,pivot} from './motion-pixels.mjs';

export const brass={
  ink:0x231c25, seam:0x322329, shadow:0x432d2d, hide:0x554038, umber:0x694d3a, bronze:0x79583e,
  ridge:0x936a49, warm:0xa67c52, bright:0xba8c5e, pale:0xd9c5a6, edge:0xc2ae96, silver:0x9b827a,
  slate:0x47383b, gray:0x645152, soot:0x2b2229, ox:0x66363c, red:0x834644, lacquer:0xa25d58
};

export function follow(point,shift,[dx,dy,angle]) {
  const [x,y]=shift.to(point);
  return pivot(point,[x-point[0]+dx,y-point[1]+dy,angle]);
}

export function beam(image,a,b,width,base,highlight) {
  line(image,a,b,brass.ink,width);
  line(image,a,b,base,width-2);
  if(width>=5) line(image,[a[0]-1,a[1]-1],[b[0]-1,b[1]-1],highlight,1);
}

export function texture(image,source,from,to,donorFrom,donorTo,width) {
  function axis(a,b) {
    const dx=b[0]-a[0],dy=b[1]-a[1],l=Math.hypot(dx,dy);
    return {a,dx,dy,l,nx:-dy/l,ny:dx/l};
  }
  const h=axis(from,to),s=axis(donorFrom,donorTo);
  for(let y=Math.min(from[1],to[1])-width;y<=Math.max(from[1],to[1])+width;y++) {
    for(let x=Math.min(from[0],to[0])-width;x<=Math.max(from[0],to[0])+width;x++) {
      if(!image.has(x,y)) continue;
      const u=x-h.a[0],v=y-h.a[1],t=(u*h.dx+v*h.dy)/(h.l*h.l),n=u*h.nx+v*h.ny;
      if(t<0||t>1||Math.abs(n)>width) continue;
      const xx=Math.round(s.a[0]+t*s.dx+n*s.nx), yy=Math.round(s.a[1]+t*s.dy+n*s.ny);
      const i=(yy*160+xx)*4;
      if(source[i+3]) image.put(x,y,(source[i]<<16)|(source[i+1]<<8)|source[i+2]);
    }
  }
}
