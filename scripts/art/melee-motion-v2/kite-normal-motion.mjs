import {line,pivot} from './motion-pixels.mjs';

export const kite={
  ink:0x231c25, seam:0x322329, shade:0x432d2d, bark:0x554038, umber:0x694d3a, bronze:0x79583e,
  ridge:0x936a49, tan:0xa67c52, pale:0xd9c5a6, flax:0xc2ae96, silver:0x9b827a, gray:0x645152,
  steel:0x47383b, moss:0x57574a, olive:0x686756, light:0x92937f, red:0xa96e75, edge:0x2b2229,
};

export function follow(point,shift,[dx,dy,angle]) {
  const [x,y]=shift.to(point);
  return pivot(point,[x-point[0]+dx,y-point[1]+dy,angle]);
}

export function seam(image,a,b,width,base,highlight) {
  line(image,a,b,kite.ink,width);
  line(image,a,b,base,width-2);
  if(width>3) line(image,[a[0]-1,a[1]-1],[b[0]-1,b[1]-1],highlight,1);
}

export function material(image,source,a,b,from,to,width) {
  function axis(a0,b0) {
    const dx=b0[0]-a0[0],dy=b0[1]-a0[1],len=Math.hypot(dx,dy);
    return {a:a0,dx,dy,len,nx:-dy/len,ny:dx/len};
  }
  const target=axis(a,b),donor=axis(from,to);
  for(let y=Math.min(a[1],b[1])-width;y<=Math.max(a[1],b[1])+width;y++) {
    for(let x=Math.min(a[0],b[0])-width;x<=Math.max(a[0],b[0])+width;x++) {
      if(!image.has(x,y)) continue;
      const u=x-target.a[0],v=y-target.a[1],f=(u*target.dx+v*target.dy)/(target.len*target.len),n=u*target.nx+v*target.ny;
      if(f<0||f>1||Math.abs(n)>width) continue;
      const xx=Math.round(donor.a[0]+f*donor.dx+n*donor.nx),yy=Math.round(donor.a[1]+f*donor.dy+n*donor.ny);
      const i=(yy*160+xx)*4;
      if(source[i+3]) image.put(x,y,(source[i]<<16)|(source[i+1]<<8)|source[i+2]);
    }
  }
}
