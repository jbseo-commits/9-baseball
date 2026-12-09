import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { pathToFileURL } from 'node:url';

const { PixelBuf } = await import(pathToFileURL(resolve(process.argv[2], 'assets/engine/gfx/pixelbuf.js')));
export const CELL=160;
export const GROUND=144;
export const sources=Object.fromEntries(Object.entries(JSON.parse(readFileSync(0,'utf8')))
  .map(([name,rgba])=>[name,Buffer.from(rgba,'base64')]));

export function plane() {
  const image=new PixelBuf(CELL,CELL);
  image.brush({occ:255,ztest:false});
  return image;
}

export function pivot([x,y],[dx,dy,angle]) {
  const c=Math.cos(angle),s=Math.sin(angle);
  return {
    to([u,v]) {
      return [Math.round(x+dx+(u-x)*c-(v-y)*s),Math.round(y+dy+(u-x)*s+(v-y)*c)];
    },
    from(u,v) {
      return [Math.round(x+(u-x-dx)*c+(v-y-dy)*s),Math.round(y-(u-x-dx)*s+(v-y-dy)*c)];
    },
  };
}

export function transfer(target,source,outline,motion,excluded) {
  const mask=outline?plane():null, omit=excluded?plane():null;
  mask?.poly(outline,0xffffff);
  omit?.poly(excluded,0xffffff);
  for (let y=0;y<GROUND;y++) for (let x=0;x<CELL;x++) {
    const [u,v]=motion?motion.from(x,y):[x,y];
    if (u<0||v<0||u>=CELL||v>=CELL||(mask&&!mask.has(u,v))||omit?.has(u,v)) continue;
    const i=(v*CELL+u)*4;
    if (source[i+3]) target.put(x,y,(source[i]<<16)|(source[i+1]<<8)|source[i+2]);
  }
}

export function line(image,a,b,color,width) {
  image.line(...a,...b,color,width);
}

export function groundLayers(layers) {
  for (const layer of layers) for (let y=GROUND;y<CELL;y++) for (let x=0;x<CELL;x++) layer.erase(x,y);
}

export function solidPoint(image,[x,y],radius=3) {
  for (let d=0;d<=radius;d++) for (let v=-d;v<=d;v++) for (let u=-d;u<=d;u++) {
    if (u*u+v*v<=d*d&&image.has(x+u,y+v)) return [x+u,y+v];
  }
  throw new Error(`No visible art at the ${x},${y} anchor`);
}

export function exportPose(name,layers,rig) {
  return {name,pixels:Object.fromEntries(Object.entries(layers).map(([id,image])=>
    [id,Buffer.from(image.albedo).toString('base64')])),rig};
}
