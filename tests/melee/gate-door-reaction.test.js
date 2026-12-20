import { readFileSync } from 'node:fs';
import { describe, it, expect } from 'vitest';
import { TextureSource } from 'pixi.js';
import { decodePNG } from '../../scripts/lib/png.mjs';
import sheet from '../../assets/melee/prologue/yeon-at-door.json';
import { doorMoment, doorScale, makeDoorReaction } from '../../src/melee/stage/prologue/door-reaction.js';
import { gateShot, gateSubject, gateZoom, WARNING } from '../../src/melee/stage/prologue/direction.js';

const picture = decodePNG(readFileSync('assets/melee/prologue/yeon-at-door.png'));

describe('Yeon behind the retaining block', () => {
  it('leaves an open slip for the actor, but wood behind the exact arrow point', () => {
    expect([picture.width,picture.height]).toEqual([sheet.width,sheet.height]);
    const [x,y] = sheet.frames.door;
    const alpha = (u,v) => picture.data[4*((y+v-sheet.door[1])*picture.width+x+u-sheet.door[0])+3];
    expect(alpha(94,53)).toBe(0);
    expect(alpha(...sheet.impact)).toBe(255);
    // The first board begins at -4,-84 and matches the 48×97 world door.
    expect(sheet.impact.map((v,i) => (v+[4,84][i])/4)).toEqual([91-57,159-116]);
  });
  it('uses different poses, a fixed tip and complete, unfiltered cells', () => {
    const seen = new Uint8Array(picture.width * picture.height);
    const masks = new Set();
    const pixels = Buffer.from(picture.data);
    for (const [id,[x,y,w,h,n]] of Object.entries(sheet.frames)) {
      expect(n).toBe(id==='door'?1:8);
      expect(x+(w+2)*n-2).toBeLessThanOrEqual(picture.width);
      expect(y+h).toBeLessThanOrEqual(picture.height);
      for(let i=0;i<n;i++){
        const colors = new Set(), mask = Buffer.alloc(w*h);
        const left = x+(w+2)*i;
        for(let v=0;v<h;v++)for(let u=0;u<w;u++){
          const key=(v+y)*picture.width+left+u;
          if (seen[key]) throw Error(id+' overlaps another layer');
          seen[key]=1;
          const value=pixels.readUInt32BE(key*4);
          if((value&255)!==0&&(value&255)!==255)throw Error('soft pixel');
          if(value&255)colors.add(value);
          mask[v*w+u]=value&255;
        }
        expect(colors.size).toBeLessThanOrEqual(48);
        if (id==='arrow') expect(mask[sheet.tip[1]*w+sheet.tip[0]]).toBe(255);
        if (id==='yeon') masks.add(mask.toString('latin1'));
      }
    }
    expect(masks.size).toBe(8);
  });
  it('synchronizes the split wood and the shot on the same clock', () => {
    const events=gateShot('warning').events;
    const at=t=>events.filter(c=>c.at===t).map(c=>c.value);
    expect(at(WARNING.loose)).toContain('loose');
    expect(at(WARNING.hit)).toContain('woodHit');
    expect(events.find(c=>c.type==='arrowLanded').at).toBe(WARNING.hit);
    expect(doorMoment(WARNING.loose)).toBeNull();
    expect(doorMoment(WARNING.hit-.01)).toMatchObject({chips:null});
    expect(doorMoment(WARNING.hit-.01).x).toBeGreaterThan(sheet.impact[0]);
    expect(doorMoment(WARNING.hit)).toEqual({x:132,y:88,pose:2,chips:0,flex:0});
    const poses=new Set();
    for(let i=0;i<350;i++){
      const m=doorMoment(i/100);
      if (!m) continue;
      if (i>=258) expect([m.x,m.y]).toEqual(sheet.impact);
      poses.add(m.pose);
    }
    expect(poses.size).toBe(8);
    expect(doorMoment(WARNING.end)).toBeNull();
  });
  it('does not show a second hand or an unanchored point during a skip', () => {
    const source=new TextureSource({width:sheet.width,height:sheet.height});
    const {layer,draw,release}=makeDoorReaction(source);
    expect(layer.visible).toBe(false);
    for(const at of [2.44,2.55,2.58,2.82,3.2]) {
      draw(doorMoment(at),320,530);
      const [room,yeon,door,hand,arrow,chips]=layer.children;
      expect(room.visible && yeon.visible && door.visible && hand.visible && arrow.visible).toBe(true);
      expect([arrow.pivot.x,arrow.pivot.y]).toEqual(sheet.tip);
      expect(chips.visible).toBe(at>=WARNING.hit);
      if(at>=WARNING.hit)expect([arrow.x,arrow.y]).toEqual(sheet.impact);
    }
    draw(null);
    expect(layer.visible).toBe(false);
    release();
    expect(layer.destroyed).toBe(true);
    source.destroy();
  });
  it.each([[256,260],[390,545],[342,274],[320,256],[320,680],[1280,430],[1440,586]])(
    'keeps her eyes and the bolt in shot on a %dx%d surface with or without the insert', (w,h) => {
      const s=doorScale(w,h);
      const [cx,cy]=sheet.centre;
      for(const [x,y] of [[43,121],[105,56],[152,104],sheet.impact]) {
        expect(Math.abs(x-cx)*s).toBeLessThan(w/2);
        expect(Math.abs(y-cy)*s).toBeLessThan(h/2);
      }
      expect(2*Math.min(cx+150,350-cx)*s).toBeGreaterThan(w);
      expect(2*Math.min(cy+130,278-cy)*s).toBeGreaterThan(h);
      const scale=Math.max(w/480,h/270);
      const last=gateShot('warning').events.filter(c=>c.type==='camera').at(-1).value;
      const target=gateSubject('warning',last,w,scale);
      const z=gateZoom('warning',target,w,h,scale);
      for(const [x,y] of [[78,143],[91,159],[172,110],[175,231]]) {
        expect(Math.abs(target.x-x)*z*scale).toBeLessThan(w/2);
        expect(Math.abs(target.y-y)*z*scale).toBeLessThan(h/2);
      }
    });
});
