import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import { decodePNG } from '../../scripts/lib/png.mjs';
import traces from '../../assets/melee/prologue/gate-traces.json';
import { traceLayout } from '../../src/melee/art/gate-traces.js';
import { gateShot, gateSubject, gateZoom } from '../../src/melee/stage/prologue/direction.js';

const source = decodePNG(readFileSync('assets/melee/prologue/gate-traces.png'));
const rgba = Buffer.from(source.data);
const ink = (x, y) => rgba.readUInt32BE((y*source.width + x)*4);

describe('the two pieces of evidence in the gate courtyard', () => {
  it('draws all 24 hand drawings at native scale, with no fractional alpha or repeated cells', () => {
    expect([source.width, source.height]).toEqual([traces.width, traces.height]);
    const active = new Uint8Array(source.width * source.height);
    const keys = new Set();
    for (const [name,[left,top,w,h,count]] of Object.entries(traces.frames)) {
      const wall = ['chalk','paving'].includes(name);
      expect(count).toBe(wall ? 1 : 6);
      for (let n=0; n<count; n++) {
        const palette = new Set(), alphas = new Set();
        const shape = Buffer.alloc(w*h);
        const start = left + (w+2)*n;
        expect(start+w <= source.width && top+h <= source.height).toBe(true);
        for (let y=0; y<h; y++) for (let x=0; x<w; x++) {
          const k = (top+y)*source.width+start+x;
          if (active[k]) throw Error(name+' overlaps an earlier cel');
          active[k] = 1;
          const color = ink(start+x,top+y);
          alphas.add(color & 255);
          if (color & 255) palette.add(color);
          shape[y*w+x] = color & 255;
        }
        expect(palette.size).toBeLessThanOrEqual(48);
        expect(palette.size).toBeGreaterThan(12);
        expect(alphas).toEqual(new Set(wall ? [255] : [0,255]));
        if (!wall) keys.add(shape.toString('latin1'));
      }
    }
    expect(keys.size).toBe(24);
  });
  it('puts a fingertip just below the chalk line and an exposed point beyond the glove', () => {
    for (const id of ['hero','liv']) {
      const [x,y,w,h] = traces.frames[id+'-marks'];
      const occupied = (v, part) => {
        const [left,top] = traces.frames[id+'-'+part];
        for(let i=0;i<w;i++) if (ink(left+5*(w+2)+i,top+v)&255) return true;
        return false;
      };
      const first = Array.from({length:h}, (_,i) => i).find(i=>occupied(i,'marks'));
      const wallY = first+194-78;
      expect(wallY).toBeGreaterThan(174);
      expect(wallY).toBeLessThan(185);
      const [a,b] = traces.frames[id+'-arrows'];
      const tip = Array.from({length:60},(_,i)=> ink(a+5*(w+2)+187,b+20+i) & 255);
      expect(tip).toContain(255);
      expect(ink(x,y)).toBe(0);
    }
  });
  it('keeps both objects on the art board in tall or wide compositions', () => {
    for(const [width,height] of [[280,236],[320,314],[390,571],[375,692],[530,294],[940,360],[1280,432],[1640,480]]) {
      const { scale,w,h,hand:[x,y],floor:[sx,sy] } = traceLayout(width,height);
      expect(w*scale).toBeGreaterThanOrEqual(width-.01);
      expect(h*scale).toBeGreaterThanOrEqual(height-.01);
      expect(sx<=0 && sx+610>=w && sy<=0 && sy+390>=h).toBe(true);
      expect(x+17>0 && x+190<w && y+38>0 && y+109<h).toBe(true);
      expect(y+278).toBeGreaterThan(h);
    }
  });
});

describe('story framing, independent of planning coordinates', () => {
  it('includes both speakers when wide enough and keeps the archer framed in portrait', () => {
    const shot = gateShot('ankle').events.filter(c=>c.type==='camera').at(-1).value;
    for (const [w,h,extents] of [[342,273,[75,363]], [390,530,[213,363]], [1280,429,[75,363]]]) {
      const scale = Math.max(w/480,h/270);
      const subject = gateSubject('ankle',shot,w,scale);
      const z = gateZoom('ankle',subject,w,h,scale);
      for (const x of extents) expect(Math.abs(x-subject.x)*z*scale).toBeLessThan(w/2);
    }
  });
  it.each(['door','water','knock','ankle'])('keeps the key physical detail in %s outside the conversation', id => {
    const camera = gateShot(id).events.filter(c=>c.type==='camera').at(-1).value;
    const points = id === 'ankle' ? [[216,211],[290,218],[297,128]] : [[82,156],[102,169],[172,100],[174,232]];
    for(const [w,h] of [[276,273],[320,247],[390,530],[340,273],[1280,429],[1440,650]]) {
      const scale = Math.max(w/480,h/270);
      const z = gateZoom(id,camera,w,h,scale);
      for (const [x,y] of points) {
        expect(Math.abs(x-camera.x)*z*scale).toBeLessThan(w/2);
        expect(Math.abs(y-camera.y)*z*scale).toBeLessThan(h/2);
      }
    }
  });
});
